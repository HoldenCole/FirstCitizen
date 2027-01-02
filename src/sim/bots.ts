// Headless bot players. Each persona plays like a different kind of strategy gamer, so
// balance can be checked automatically across thousands of games (npm run sim).
import { notAsked } from '../engine/curiaDay';
import { declaring } from '../engine/romanYear';
import '../engine/game';
import type { GameState } from '../engine/types';
import { createNewGame } from '../engine/newgame';
import { endMonth } from '../engine/turn';
import { full as firmFull, growBar, growCost, growFirm, hire, offersFor, takeBar, takeJob } from '../engine/societas';
import { firmsOf } from '../engine/societasState';
import { takeMark } from '../engine/fortuna';
import { isWard } from '../engine/childState';
import { playmates } from '../engine/childhood';
import { ACTIONS, actionBlocked, actionShown, buyProperty, canBuyProperty, declareCandidacy, performAction } from '../engine/actions';
import { VENTURES } from '../data/trades';
import { courseBlocked } from '../engine/education';
import { callingBlocked, ventureAvailable, ventureBlocked, ventureOdds, ventureReturn } from '../engine/commerce';
import { bestGroundIndex, bestTacticIndex } from '../engine/battle';
import { bestPurpleTactic, throneOdds, PURPLE_FROM } from '../engine/purple';
import { civilBattleOdds, civilWarOdds } from '../engine/era';
import { TACTICS } from '../engine/military';
import { EVENTS, cleanPending, resolveEvent } from '../engine/events';
import { eligibility, projectedWinChance } from '../engine/elections';
import { ELECTED_OFFICES, OFFICES } from '../data/offices';
import { amendMotion, bargain, bargainChance, bargainPartners, lobby, LOBBY_COST, motionStance, speak, speechChance, type Argument } from '../engine/senate';
import { clausesFor } from '../data/clauses';
import { marriageCandidates, proposeMarriage } from '../engine/family';
import { askBar, askForHer, askOdds, faceBar, faceHim, giftBar, giftsLeft, giveHer, goOut, letterBar, lookBar, lookInto, mayCourt, placesNow, seenNow, sitBar, sitWith, speakTo, visit, visitBar, write } from '../engine/amor';
import { amorOf } from '../engine/amorState';
import { TOPIC_KEYS } from '../data/amores';
import { age, player, rankOf } from '../engine/util';
import { PROPERTY_TYPES } from '../data/world';
import { rand } from '../engine/rng';
import type { Background } from '../engine/types';
import { auxOdds, bestAuxCourt } from '../engine/auxiliaRegum';

export type Persona = 'careerist' | 'demagogue' | 'merchant' | 'warlord' | 'random';

function tryAct(s: GameState, id: string, arg?: string): boolean {
  const a = ACTIONS.find((x) => x.id === id);
  if (!a) return false;
  if (!actionShown(s, a)) return false;
  if (actionBlocked(s, a)) return false;
  if (a.arg && arg === undefined) {
    const opts = a.arg.options(s).filter((o) => !o.disabled);
    if (!opts.length) return false;
    arg = opts[0].value;
  }
  // a refused choice (closed or no longer offered) costs nothing: count it as not done, so the plan moves on
  const before = s.player.actionsLeft;
  performAction(s, id, arg);
  return s.player.actionsLeft < before || !!s.gameOver;
}

/** Told of every window a bot is shown, before it answers, and of what came of the answer (sim/meter.ts). */
export const watch: { shown?: (s: GameState) => void; told?: (s: GameState, text: string) => void } = {};

function handleEvents(s: GameState, persona: Persona): void {
  let guard = 0;
  cleanPending(s);
  while (s.pending.length && guard++ < 20) {
    const pe = s.pending[0];
    const ev = EVENTS[pe.eventId];
    watch.shown?.(s);
    const allowed = ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.blocked?.(s, pe.ctx));
    let choice = allowed[0]?.i ?? 0;
    if (persona === 'random' && allowed.length) choice = allowed[Math.floor(rand(s) * allowed.length)].i;
    // in the age's crises a bot does not volunteer to die: it takes the first choice whose odds do not include its death
    if (ev.arc && persona !== 'random') {
      const lethal = (h: string) => /% you (die|are (cut down|killed|found and killed))/.test(h);
      const safe = allowed.find(({ o }) => !lethal(o.hint?.(s, pe.ctx) ?? ''));
      if (safe) choice = safe.i;
    }
    if (pe.eventId === 'trial_day') choice = (s.player.trial?.prepared ?? 0) >= 2 ? 0 : 1;
    if (pe.eventId === 'trial_speech') choice = s.player.money > 60_000 ? 2 : 1;
    if (pe.eventId === 'trial_verdict') choice = s.player.influence >= 30 ? 1 : 0;
    if (pe.eventId === 'cw_battle') choice = persona === 'warlord' ? 0 : 1;
    // a general picks the best ground and tactic the odds show; the warlord leads from the front, others commit the reserve
    if (pe.eventId === 'battle') choice = persona === 'random' ? choice : bestGroundIndex(s);
    if (pe.eventId === 'battle_deploy') choice = persona === 'random' ? choice : bestTacticIndex(s);
    if (pe.eventId === 'battle_crisis') choice = persona === 'warlord' ? 1 : persona === 'random' ? choice : 0;
    if (pe.eventId === 'battle_price' && persona !== 'random') choice = persona === 'warlord' ? 1 : 0;
    if (pe.eventId === 'civil_war') choice = persona === 'warlord' || persona === 'demagogue' ? 1 : 0;
    if (pe.eventId === 'rubicon_lost' || pe.eventId === 'purple_lost') choice = 1;
    if (pe.eventId === 'purple_battle' && persona !== 'random') choice = bestPurpleTactic(s);
    if (pe.eventId === 'triumph_request') choice = 0;
    if (pe.eventId === 'province_lots') {
      const war = (id: unknown) => s.world.wars.some((w) => w.province === String(id));
      // warlords want a war, merchants a quiet province to milk; nobody declines but the random bot
      const wantWar = persona === 'warlord' || persona === 'careerist';
      choice = persona !== 'random' && pe.ctx.alt && war(pe.ctx.drawn) !== wantWar && war(pe.ctx.alt) === wantWar ? 1 : persona === 'random' ? choice : 0;
    }
    if (pe.eventId === 'governor_arrival') choice = persona === 'merchant' ? 0 : persona === 'random' ? choice : persona === 'demagogue' ? 1 : 2;
    if (pe.eventId === 'extraordinary_offer' || pe.eventId === 'imperial_legate_offer') choice = persona === 'random' ? choice : 0;
    // a warlord takes the purple when the odds the scene shows are worth his life (paying if he can); others refuse.
    // Before 27 BC it is the Republic's march on Rome, and he accepts as he always did.
    if (pe.eventId === 'troops_acclaim') choice = persona !== 'warlord' ? 2 : s.year < PURPLE_FROM ? 1 : throneOdds(s) >= 0.25 ? 0 : 2;
    if (pe.eventId === 'purple_contested') choice = s.player.money > 300_000 ? 0 : persona === 'warlord' ? 1 : 2;
    if (pe.eventId === 'court_plot') choice = persona === 'warlord' ? 0 : 2;
    if (pe.eventId === 'soldier_fight') {
      const h = player(s).health;
      const rank = s.player.soldier?.rank ?? 0;
      choice = persona === 'random' ? choice : h < 40 ? 0 : rank >= 3 && persona === 'warlord' ? 3 : persona === 'merchant' ? 0 : h >= 60 ? 1 : 2;
    }
    if (pe.eventId === 'season_muster') {
      const want = persona === 'warlord' ? ['scouts', 'guard', 'line'] : persona === 'careerist' ? ['guard', 'engineers', 'line'] : persona === 'merchant' ? ['supply', 'engineers', 'line'] : [];
      const ids = ['line', 'scouts', 'engineers', 'guard', 'supply'];
      for (const w of want) { const i = ids.indexOf(w); if (allowed.some((a) => a.i === i)) { choice = i; break; } }
      if (s.player.soldier) s.player.soldier.stance = persona === 'warlord' ? 'bold' : persona === 'merchant' ? 'careful' : 'steady';
    }
    if (pe.eventId === 'offer_follow' || pe.eventId === 'offer_crack') choice = persona === 'warlord' || persona === 'careerist' ? 0 : 1;
    if (pe.eventId === 'season_end') choice = persona === 'merchant' ? 0 : persona === 'careerist' ? 2 : 0;
    if (pe.eventId === 'soldier_promotion') choice = 0;
    if (pe.eventId === 'soldier_discharge') choice = wouldLeave(s) ? 0 : 1;
    if (pe.eventId === 'cst_roll') choice = 0;
    if (pe.eventId === 'socius_rising') choice = 0;
    // a soldier whose cohort is chosen for the lot swears he held his place: the plea's odds of death are always the smaller
    if (pe.eventId === 'decimatio_lot' && persona !== 'random' && allowed.some((a) => a.i === 1)) choice = 1;
    // a special choice that is blocked (no money for the advocate) falls back to the first open one
    if (ev.options[choice]?.blocked?.(s, pe.ctx) && allowed.length) choice = allowed[0].i;
    const before = s.pending.length;
    if (pe.eventId === 'nubilis' && persona !== 'random') choice = 2; // a bot leaves its children's matches to the family rooms
    if (allowed.length && ev.options[choice]?.blocked?.(s, pe.ctx)) choice = allowed[0].i; // his temper bars it (engine/nature.ts)
    const told = resolveEvent(s, choice);
    watch.told?.(s, told);
    if (s.pending.length === before && s.pending[0] === pe) s.pending.shift(); // blocked option safety
    if (s.gameOver) return;
    cleanPending(s);
  }
}

function bestOffice(s: GameState, persona: Persona): string | undefined {
  const pc = player(s);
  const order = persona === 'demagogue' ? ['consul', 'praetor', 'tribune_plebs', 'aedile', 'quaestor', 'military_tribune'] : ELECTED_OFFICES;
  for (const o of order) {
    if (persona !== 'demagogue' && o === 'tribune_plebs' && (age(s, pc) < 33 || s.laws.some((l) => l.id === 'lex_tribunicia_limit'))) continue;
    if (o === 'military_tribune' && pc.offices.filter((x) => x.office === 'military_tribune').length >= 2) continue;
    if (eligibility(s, pc, o).ok) return o;
  }
  return undefined;
}

function senateTurn(s: GameState, persona: Persona): 'for' | 'against' | 'abstain' {
  const m = s.senate.motion;
  const pc = player(s);
  if (!m || !pc.senator || !s.player.inRome) return 'abstain';
  const st = motionStance(m);
  const myFaction = persona === 'demagogue' ? 'populares' : persona === 'careerist' ? 'optimates' : 'moderates';
  if (s.sflags.boundMotion === m.id) return s.sflags.boundVote as 'for' | 'against';
  const stance: 'for' | 'against' = m.proposerId === s.playerId || st[myFaction] >= 0 ? 'for' : 'against';
  // draft our own bills: add every clause that wins more votes than it loses
  if (m.proposerId === s.playerId && m.kind === 'law' && m.lawId) {
    for (const c of clausesFor(m.lawId)) {
      if (m.clauses?.includes(c.id)) continue;
      const net = (['optimates', 'moderates', 'populares'] as const).reduce((a, f) => a + (c.stance[f] ?? 0) * s.senate.seats[f], 0);
      if (net > 0 || c.id === 'commission') amendMotion(s, c.id);
    }
  }
  // strike a bargain on our own bills
  if (m.proposerId === s.playerId && !m.bargained && s.player.actionsLeft > 0) {
    const partner = bargainPartners(s).sort((a, b) => bargainChance(s, b) - bargainChance(s, a))[0];
    if (partner && bargainChance(s, partner) > 0.4) bargain(s, partner.id, 'for');
  }
  if (!m.playerSpoke && s.player.actionsLeft > 0 && !notAsked(s, m)) {
    const arg: Argument = myFaction === 'populares' ? 'people' : myFaction === 'optimates' ? 'tradition' : 'pragmatism';
    if (speechChance(s, arg, stance) > 0.4) {
      speak(s, stance, arg);
      s.player.actionsLeft--;
    }
  }
  if (m.proposerId === s.playerId && s.player.influence >= LOBBY_COST + 5) lobby(s, 'moderates', 'for');
  return stance;
}

/** A soldier who would take his discharge now: old enough for the Forum, or, for a man who is no citizen, sure of the citizenship. */
function wouldLeave(s: GameState): boolean {
  const sol = s.player.soldier;
  if (!sol) return false;
  const years = age(s, player(s));
  if (!s.flags.peregrinus) return sol.rank >= 5 || years >= (sol.rank >= 4 ? 31 : 27);
  return (sol.rank >= 3 && (sol.unit === 'auxilia' || sol.campaigns >= 4)) || (sol.unit === 'auxilia' && sol.campaigns >= 6) || years >= 36;
}

/** One month of a courtship, by a man who goes through the subjects in turn. */
function court(s: GameState): void {
  const a = amorOf(s), k = TOPIC_KEYS[s.stats.monthsPlayed % TOPIC_KEYS.length];
  if (!a) { const p = placesNow(s).find((x) => !x.why); if (p) { goOut(s, p.key); const w = seenNow(s).sort((x, y) => y.acceptChance - x.acceptChance)[0]; if (w) speakTo(s, w.person.id); } return; }
  if (a.yes === undefined && !askBar(s) && askOdds(s).p > 0.55) { askForHer(s); return; }
  if (!letterBar(s)) write(s, k);
  const g = giftsLeft(s)[0]; if (g && !giftBar(s, g)) giveHer(s, g);
  if (a.riv && !lookBar(s)) lookInto(s); else if (a.riv && !faceBar(s)) faceHim(s); else if (!visitBar(s)) visit(s, k);
  if (a.yes === undefined && !sitBar(s) && rand(s) < 0.5) sitWith(s);
}

export function botMonth(s: GameState, persona: Persona): void {
  handleEvents(s, persona);
  if (takeMark(s)) handleEvents(s, persona); // a bot goes to see everything
  if (s.gameOver) return;
  const pc = player(s);
  const a = age(s, pc);

  // Declare candidacy
  if (!s.player.candidacy && declaring(s) && !pc.exiled && !s.player.command && s.princepsId !== s.playerId) {
    const o = bestOffice(s, persona);
    if (o && (o !== 'consul' || projectedWinChance(s, o) > 0.12 || persona === 'random')) declareCandidacy(s, o);
  }

  // Marriage: two of them court first (amor.ts), the rest ask outright
  if ((persona === 'demagogue' || persona === 'random') && a < 45 && mayCourt(s)) court(s);
  else if (!pc.spouseId && a >= 20 && rand(s) < 0.3) {
    const m = marriageCandidates(s, pc.id).sort((x, y) => y.acceptChance * (1 + y.dowry / 50000) - x.acceptChance * (1 + x.dowry / 50000))[0];
    if (m && m.acceptChance > 0.3) proposeMarriage(s, pc.id, m.person.id);
  }

  // Property investment
  if (persona === 'merchant' || persona === 'careerist' || persona === 'warlord') {
    const reserve = persona === 'merchant' ? 5_000 : 25_000;
    const prefs = ['mine', 'latifundium', 'insula', 'vineyard', 'workshop', 'farm', persona !== 'merchant' ? 'domus' : 'villa'];
    for (const t of prefs) {
      if (s.player.money - PROPERTY_TYPES[t].cost > reserve && !canBuyProperty(s, t) && s.player.properties.length < 2 + Math.floor(pc.stats.stewardship / 3)) {
        buyProperty(s, t);
        break;
      }
    }
  }

  const vote = senateTurn(s, persona);

  // Actions
  let guard = 0;
  while (s.player.actionsLeft > 0 && guard++ < 10 && !s.pending.length) {
    if (persona === 'random') {
      const avail = ACTIONS.filter((x) => actionShown(s, x) && !actionBlocked(s, x));
      if (!avail.length) break;
      const pick = avail[Math.floor(rand(s) * avail.length)];
      if (!tryAct(s, pick.id)) break;
      continue;
    }
    const plan = planFor(s, persona);
    let done = false;
    for (const entry of plan) {
      const [id, arg] = entry.split(':');
      if (tryAct(s, id, arg)) {
        done = true;
        break;
      }
    }
    if (!done) break;
  }
  handleEvents(s, persona);
  if (s.gameOver) return;
  if (persona === 'merchant' && s.stats.monthsPlayed % 3 === 0) for (const f of firmsOf(s)) { // his firms: people, work, a larger house (engine/societas.ts)
    for (const o of firmFull(f) ? [] : offersFor(s, f)) if (!o.why && !firmFull(f)) hire(s, f, o);
    if (f.offers.length && !takeBar(s, f)) takeJob(s, f, 0);
    if (!growBar(s, f) && s.player.money > growCost(f) * 2) growFirm(s, f);
  }
  endMonth(s, vote);
}

/** A ward's month: school first, then friends, the library, the Forum steps and the Campus. */
function wardPlan(s: GameState): string[] {
  const m = s.stats.monthsPlayed;
  const mate = playmates(s)[0];
  const out = ['attend_course', 'enrol_course:letters', 'enrol_course:grammar', 'enrol_course:rhetoric'];
  if (s.player.stress > 60) out.push('rest');
  if (m % 4 === 1 && (s.flags.guardianSkim ?? 0) > (s.flags.guardianFound ?? 0)) out.push('child_accounts');
  const rota = [mate ? `child_play:${mate.id}` : 'child_play:street', 'child_library', 'child_forum', 'child_campus', 'child_mother', 'child_shrine', 'child_nurse', 'child_atrium', 'child_salutatio'];
  for (let i = 0; i < rota.length; i++) out.push(rota[(m + i) % rota.length]);
  out.push('rest');
  return out;
}

function planFor(s: GameState, persona: Persona): string[] {
  if (isWard(s)) return wardPlan(s);
  const pc = player(s);
  const p = s.player;
  const base: string[] = [];
  if (p.stress > 70) base.push('rest');
  if (s.flags.peregrinus && !p.soldier && p.money > 6000) base.push('petition_citizenship');
  if (p.post) base.push('post_duty', 'post_duty');
  else if (s.era === 'principate' && s.princepsId !== s.playerId && p.influence >= 15) base.push('petition_post');
  if (!p.soldier && p.inRome && p.money > 60_000 && (s.player.household?.length ?? 0) < 3 && (s.stats.monthsPlayed % 6) === 2) base.push('buy_servant');
  if (s.flags.vestalAskedAt === undefined && (s.stats.monthsPlayed % 12) === 7) base.push('vestal_intercede');
  if (!p.soldier && !p.command && (s.religion?.pietas ?? 50) < 30 && p.money > 15_000 && persona !== 'merchant') base.push('sacrifice');
  if (pc.senator && pc.dignitas >= 80 && p.money > 10_000 && (s.stats.monthsPlayed % 12) === 5) base.push('seek_priesthood', 'consult_haruspex');
  if (p.command) {
    const c = p.command.campaign;
    if (p.command.war) {
      if (c && c.supply < 30) base.push('campaign_forage');
      if (c?.siege) base.push('campaign_siege');
      if ((c?.advance ?? 0) < (persona === 'warlord' ? 55 : 25)) base.push('campaign_march');
      base.push('take_auspices', 'vow_temple', 'winter_quarters', 'give_battle', 'campaign_siege', 'campaign_march');
      if (persona === 'warlord' && p.money > 200_000) base.push('levy_auxiliaries');
      const king = bestAuxCourt(s); // the kings on the frontier, for men (R513)
      if (king && auxOdds(s, king) >= 0.5) base.push(`rex_auxilia:${king}`);
    }
    // a warlord crosses the Rubicon only when he has a real chance of winning the war (the odds the Decisions tab shows)
    if (persona === 'warlord' && civilWarOdds(civilBattleOdds(s, TACTICS.steady.bonus, TACTICS.steady.spread)) >= 0.25) base.push('cross_rubicon');
    if (persona === 'warlord') base.push('drill');
    if (persona === 'warlord' && s.era === 'principate' && s.princepsId !== s.playerId && throneOdds(s) >= 0.4) base.push('purple_bid');
    if ((p.command.docket ?? 0) >= 3) base.push('hold_assizes');
    if (p.money > 400_000 && persona !== 'merchant') base.push('provincial_works');
    base.push('seek_prorogation');
    base.push(persona === 'merchant' ? 'extort' : 'govern', 'hold_assizes', 'drill');
  }
  if (p.soldier) {
    const sol = p.soldier;
    // the offer comes only every third December (R586): a man who has said no to it asks for himself when his mind is made up
    if (s.flags.cst_stay !== undefined && sol.campaigns >= 6 && wouldLeave(s)) base.push('legion_leave');
    if (pc.stats.learning < 4) base.push('legion_letters');
    if (age(s, pc) >= (s.flags.peregrinus ? 36 : 30) && sol.rank < 4) base.push('legion_leave');
    if (pc.health >= 60 && persona !== 'merchant') base.push('legion_volunteer');
    base.push('legion_train', 'legion_drill', 'legion_tentmates', 'legion_letters');
  }
  if (p.staffPost) base.push('staff_duty');
  if (!p.command && !p.staffPost && !pc.currentOffice && !p.candidacy && s.month <= 2 && age(s, pc) < 30 && (persona === 'warlord' || persona === 'careerist')) base.push('seek_staff_post');
  if (s.princepsId === s.playerId) base.push('donative', 'flatter_senate', 'imperial_grain', 'appoint_prefect', 'appoint_guard_captain', 'groom_heir', 'commend_candidate', 'imperial_forum', 'imperial_tour');
  if (s.era === 'principate' && s.princepsId !== s.playerId) base.push('court_salutatio');
  if (p.trial) base.push('prepare_case');
  if (p.candidacy) {
    base.push('canvass', 'endorsement');
    if (persona === 'merchant' && p.money > 40_000) base.push('largitio');
  }
  if (pc.currentOffice && OFFICES[pc.currentOffice]?.canPropose && !s.senate.motion && p.influence > 20) base.push('propose_law');
  if (p.money > 100_000) base.push('aedile_games');
  base.push('praetor_edict', 'censor_princeps', 'censor_contracts');
  if (s.world.wars.length) base.push('consul_levy');
  base.push('serve_legions', 'audit_treasury', 'grain_supply', 'hold_court');
  // schooling: a course at a time, in the order a man of this kind would choose
  if (p.schooling) base.push('attend_course');
  else if (p.money > 5_000 && age(s, pc) < 45 && (s.stats.monthsPlayed % 6) === 3) {
    const want = (persona === 'warlord' ? ['letters', 'war', 'grammar', 'rhetoric'] : persona === 'merchant' ? ['letters', 'agronomy', 'grammar', 'philosophy_lyceum'] : ['letters', 'grammar', 'rhetoric', 'rhodes', 'law', 'actio', 'philosophy_academy'])
      .find((c) => !courseBlocked(s, c));
    if (want) base.push(`enrol_course:${want}`);
  }
  // a trade or profession, and (for the merchant) cargoes
  const want = botCalling(s, persona);
  if (want && !p.calling && !callingBlocked(s, want)) base.push(`take_calling:${want}`);
  if (persona === 'merchant') {
    const v = Object.values(VENTURES).filter((x) => ventureAvailable(s, x.id) && !ventureBlocked(s, x.id) && p.money > x.stake * 3)
      .sort((a, b) => ventureOdds(s, b.id) * ventureReturn(s, b.id, b.stake) / b.stake - ventureOdds(s, a.id) * ventureReturn(s, a.id, a.stake) / a.stake)[0];
    if (v && ventureOdds(s, v.id) * ventureReturn(s, v.id, v.stake) > v.stake * 1.1) base.push(`finance_venture:${v.id}`);
    base.push('practise_calling');
  }
  if (persona === 'demagogue') base.push('rouse_plebs', 'speech_rostra', 'study_rhetoric', 'private_games', 'patronage');
  if (persona === 'careerist') base.push('spouse_salon', 'plead_case', 'take_work', 'study_rhetoric', 'banquet', 'patronage', 'speech_rostra');
  if (persona === 'merchant') base.push('firm_day', 'firm_found', 'firm_rival', 'spouse_salon', 'side_work', 'side_begin', 'manage_estates', 'banquet', 'patronage', 'plead_case', 'take_work');
  if (persona === 'warlord') base.push('train_arms', 'plead_case', 'take_work', 'speech_rostra', 'study_rhetoric');
  if (rankOf(s, pc) >= 3 && p.money > 1_500_000) base.push('endow_building');
  if (pc.senator && p.money > (persona === 'merchant' ? 400_000 : 2_000_000)) base.unshift('lend_senators');
  base.push('practise_calling', 'study_philosophy', 'rest');
  return base;
}

/** The calling a bot would take up (none for a soldier, or a warlord with no land). */
function botCalling(s: GameState, persona: Persona): string | undefined {
  const pc = player(s);
  if (s.player.soldier || persona === 'random') return undefined;
  const rural = s.player.properties.some((x) => PROPERTY_TYPES[x.type].rural);
  if (persona === 'merchant') return !pc.senator && pc.stats.stewardship >= 5 ? 'negotiator' : rural ? 'agricola' : undefined;
  if (persona === 'warlord') return rural ? 'agricola' : undefined;
  if (pc.stats.oratory >= 6) return 'advocate';
  return !pc.senator && pc.stats.learning >= 4 ? 'scriba' : rural ? 'agricola' : undefined;
}

export interface SimResult {
  persona: Persona;
  background: Background;
  seed: number;
  yearsPlayed: number;
  maxRank: number;
  quaestorAge?: number;
  praetorAge?: number;
  consulAge?: number;
  money: number;
  generations: number;
  gameOver: boolean;
  lawsPassed: number;
  electionsWon: number;
  electionsLost: number;
  era: string;
  princeps: boolean;
  triumphs: number;
  laws: number;
  stability: number;
}

export function simulate(persona: Persona, background: Background, seed: number, months = 12 * 60, scenario?: string, startAge?: number): SimResult {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed, scenario, startAge });
  let maxRank = 0;
  const ages: Record<string, number> = {};
  const firstGen = s.playerId;
  for (let i = 0; i < months && !s.gameOver; i++) {
    botMonth(s, persona);
    const pc = player(s);
    maxRank = Math.max(maxRank, rankOf(s, pc));
    if (pc.id === firstGen) for (const o of pc.offices) if (ages[o.office] === undefined) ages[o.office] = age(s, pc);
  }
  return {
    persona, background, seed, yearsPlayed: Math.round(s.stats.monthsPlayed / 12), maxRank,
    quaestorAge: ages.quaestor, praetorAge: ages.praetor, consulAge: ages.consul,
    money: s.player.money, generations: s.player.generation, gameOver: !!s.gameOver, lawsPassed: s.stats.lawsPassed,
    electionsWon: s.stats.electionsWon, electionsLost: s.stats.electionsLost, era: s.era, princeps: s.princepsId === s.playerId,
    triumphs: s.player.triumphs, laws: s.laws.length, stability: Math.round(s.world.stability),
  };
}
