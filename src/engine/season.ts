// A soldier's campaigning season, kept high-level: a handful of real decisions a year rather than a
// blow-by-blow. In spring you choose your post; through the summer, small fights resolve by your
// stance (or one by one, if you switch on detailed fights), while the war's great chapters always
// come to you as a decision; at midsummer your post brings a choice of its own; in autumn come
// the spoils and the credit; in winter, offers that can make a career: follow a general to
// another war, join a crack legion, take an officer's post, or become a great man's client.
// Young nobles get the same kind of choice as military tribunes: whose army to serve in.
import { termLeft } from './romanYear';
import { isCitizen } from './citizenState';
import { factionName } from './factionNames';
import type { GameState, Person, Soldier, War } from './types';
import { recordOf } from './military';
import { enemyHere, leaveCamp } from './soldierState';
import { sullaOutlawed } from './sullaAway';
import { EVENTS, type EventDef } from './events';
import { PROVINCES } from '../data/world';
import { chance, clamp, pick, shuffle } from './rng';
import { addOpinion, addRelation, addStanding, log, player, shortName, stat, gentes, vary } from './util';
import { absMonth } from './courts';
import { governorOf, npcGovernors } from './provstate';
import { comradeMid, decreeHolds, dischargeHint, doFight, endService, keptFromItaly, makeComrade, stanceKind, skirmishSay, skirmishText } from './soldier';
import { noteJourney } from './iterVitae';
import { midsummerOf } from './medioAestate';
import { joinStaff } from './provinces';
import * as fx from './effects';
import { crossingHint } from './praedones';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const provName = (id: string) => PROVINCES[id]?.name ?? id;

export interface RoleDef {
  name: string;
  desc: string;
  /** chance of a fight in a campaigning month */
  fight: number;
  /** skirmish scenes this post sees */
  scenes: number[];
  /** monthly extra pay */
  money: number;
  need?: (s: GameState, sol: Soldier) => string | null;
}

export const ROLES: Record<string, RoleDef> = {
  line: { name: 'With your century', desc: 'The ordinary soldier\'s war: the line, the march and the spade.', fight: 0.3, scenes: [0, 1, 3, 5, 7], money: 0 },
  scouts: {
    name: 'With the scouts', desc: 'Ride ahead of the army. More fights, more renown (+1 a fight), more danger.', fight: 0.45, scenes: [0, 2, 3, 4], money: 0,
    need: (s) => (stat(player(s), 'martial') < 6 ? 'Needs Martial 6.' : null),
  },
  engineers: {
    name: 'With the engineers', desc: 'Excused fatigues (immunis): siege works, bridges and artillery. Fewer fights, but you are first at the wall.', fight: 0.2, scenes: [6, 6, 3], money: 4,
    need: (s) => (stat(player(s), 'learning') < 4 && stat(player(s), 'stewardship') < 5 ? 'Needs Learning 4 or Stewardship 5.' : null),
  },
  guard: {
    name: 'In the general\'s guard', desc: 'At the general\'s side. Few fights, but he learns your name: regard rises fast, and he may become your patron.', fight: 0.15, scenes: [1, 5], money: 2,
    need: (_s, sol) => (sol.regard < 50 ? 'Needs officers\' regard 50.' : null),
  },
  supply: {
    name: 'With the quartermaster', desc: 'Grain, mules and accounts. Safe, a little extra pay, and temptations.', fight: 0.08, scenes: [4], money: 8,
    need: (s) => (stat(player(s), 'learning') < 3 ? 'Needs Learning 3.' : null),
  },
};
const ROLE_IDS = Object.keys(ROLES);

const warHere = (s: GameState, sol: Soldier) => s.world.wars.find((w) => w.province === sol.province && enemyHere(s, w));
const pending = (s: GameState, id: string) => s.pending.some((p) => p.eventId === id);

export function setStance(s: GameState, st: 'careful' | 'steady' | 'bold'): void {
  if (s.player.soldier) s.player.soldier.stance = st;
}
export function setFightDetail(s: GameState, on: boolean): void {
  if (on) s.flags.fightDetail = 1;
  else delete s.flags.fightDetail;
}

/** A fight this month: brief mode resolves it by your stance and writes it to the log. */
function scheduleFight(s: GameState, sol: Soldier): void {
  const war = warHere(s, sol);
  if (!war) return;
  const role = ROLES[sol.role ?? 'line'] ?? ROLES.line;
  const scene = pick(s, role.scenes.length ? role.scenes : [0]);
  const ctx = { war: war.id, scene, say: skirmishSay(s, scene) };
  // every fight of his first summer is told, and one in each summer after it (R599); the switch on his page tells them all
  // and none is settled behind his back when it is three months since he fought one himself (R892)
  const long = absMonth(s) - (s.flags.casSaw ?? -1e9) >= 3;
  if (s.flags.fightDetail || long || sol.campaigns === 0 || Number(s.flags.fightTold ?? -9999) !== s.year) {
    s.flags.fightTold = s.year;
    if (!pending(s, 'soldier_fight')) { s.flags.casSaw = absMonth(s); s.pending.push({ eventId: 'soldier_fight', ctx: long ? { ...ctx, mine: 1 } : ctx }); }
    return;
  }
  const text = doFight(s, ctx, stanceKind(s));
  log(s, `${skirmishText(ctx)} ${text}`, 'war');
}

export function seasonMonthly(s: GameState): void {
  const sol = s.player.soldier;
  if (sol && player(s).alive) soldierSeason(s, sol);
  tribuneSeason(s);
}

function soldierSeason(s: GameState, sol: Soldier): void {
  const war = warHere(s, sol);
  const role = ROLES[sol.role ?? 'line'] ?? ROLES.line;
  if (role.money) s.player.money += role.money;
  // spring: choose your post
  if (s.month === 2 && war && !pending(s, 'season_muster')) {
    sol.season = { fights: 0, won: 0, renown: 0, wounds: 0, year: s.year, from: sol.renown };
    if (sol.warId !== war.id) { sol.warId = war.id; sol.warYear = s.year; } // the first of his seasons against this enemy
    s.pending.push({ eventId: 'season_muster', ctx: {} });
  }
  // summer: fights
  if (war && s.month >= 3 && s.month <= 8 && absMonth(s) - sol.lastFight >= 2 && chance(s, role.fight)) scheduleFight(s, sol);
  // midsummer: your post brings a decision of its own
  if (war && s.month === 5 && chance(s, 0.8)) {
    // what comes to a man at his post, one he has not seen before if there is one: none of them twice within six years
    const free = midsummerOf(sol.role ?? 'line').filter((id) => !pending(s, id) && s.year - (sol.moments?.[id] ?? -9999) >= 6);
    const fresh = free.filter((id) => sol.moments?.[id] === undefined);
    if (free.length) {
      const id = pick(s, fresh.length ? fresh : free);
      (sol.moments ??= {})[id] = s.year;
      s.pending.push({ eventId: id, ctx: { war: war.id } });
    }
  }
  // autumn: spoils and credit
  if (s.month === 9 && sol.season?.year === s.year && !pending(s, 'season_end')) s.pending.push({ eventId: 'season_end', ctx: {} });
  // winter: an offer
  if (s.month === 11 && chance(s, 0.7)) {
    const offer = pickOffer(s, sol);
    if (offer) s.pending.push(offer);
  }
}

// ——— spring muster ———
/** Who leads them this spring. A war of the record or of the books has its own general, named where he was the only one;
 *  beside him the game's own governor would be an invention. */
function whoCommands(s: GameState, war: War | undefined, gov: Person | undefined): string {
  if (!war || (!war.hist && !recordOf(s, war))) return gov ? ` ${shortName(gov)} commands.` : '';
  const his = recordOf(s, war)?.commander;
  return his && !/,| and | then /.test(his) ? ` ${his} commands.` : '';
}
const muster: EventDef = {
  id: 'season_muster', image: '🦅', title: () => 'Spring Muster',
  valid: (s) => !!s.player.soldier,
  text: (s) => {
    const sol = s.player.soldier!;
    const war = warHere(s, sol);
    const gov = governorOf(s, sol.province);
    return `The legion breaks winter quarters in ${provName(sol.province)}${war ? ` for ${sol.warYear !== undefined && sol.warId === war.id && sol.warYear < s.year ? 'another season' : 'a season'} against ${war.name}` : ''}.${whoCommands(s, war, gov)} The posts for the season are being filled: where will you serve?\n\nYour post decides how often you fight, what you are known for, and what decisions come your way. Small fights will be fought ${s.flags.fightDetail ? 'one by one (detailed fights are on)' : `by your stance (${sol.stance ?? 'steady'}); change it, or switch on detailed fights, in the legion panel`}.`;
  },
  options: ROLE_IDS.map((id) => ({
    label: `${ROLES[id].name}.`,
    hint: (s: GameState) => `${ROLES[id].desc} Fights: ${ROLES[id].fight >= 0.4 ? 'often' : ROLES[id].fight >= 0.25 ? 'regularly' : ROLES[id].fight >= 0.15 ? 'sometimes' : 'rarely'}${ROLES[id].money ? `; +${ROLES[id].money} denarii a month` : ''}.${s.player.soldier?.role === id ? ' (your post last season)' : ''}`,
    blocked: (s: GameState) => ROLES[id].need?.(s, s.player.soldier!) ?? null,
    effect: (s: GameState) => {
      const sol = s.player.soldier!;
      sol.role = id;
      if (id === 'guard') { const g = governorOf(s, sol.province); if (g) { addOpinion(g, 5); sol.patronId = g.id; } }
      return `You serve this season ${ROLES[id].name.toLowerCase()}.`;
    },
  })),
};

// ——— midsummer moments, one per post ———
const moments: Record<string, EventDef> = {
  moment_line: {
    id: 'moment_line', image: '🛡', title: () => 'The Centurion Falls',
    valid: (s) => s.player.soldier?.role === 'line' || (!!s.player.soldier && !s.player.soldier.role),
    text: (s) => `In a sharp fight at a river crossing your ${s.player.soldier!.rank >= 3 ? 'neighbouring centurion' : 'centurion'} goes down with a javelin through the thigh. The century wavers. Someone has to take charge.`,
    options: [
      { label: 'Take command until the fight is over.', hint: (s) => `Oratory or Martial: ${pct(Math.max(fx.checkChance(s, 'martial', 8), fx.checkChance(s, 'oratory', 8)))}: the century rallies (renown +6, officers' regard +6); otherwise the line gives way (renown +1, stress +6)`, effect: (s) => {
        const sol = s.player.soldier!;
        if (fx.roll(s, Math.max(fx.checkChance(s, 'martial', 8), fx.checkChance(s, 'oratory', 8)))) { sol.renown += 6; if (sol.season) sol.season.crossing = 1; sol.regard = clamp(sol.regard + 6, 0, 100); return 'The century rallies on your voice and holds the crossing. Renown +6, officers\' regard +6.'; }
        sol.renown += 1; if (sol.season) sol.season.crossing = 2; return `They hear you, but the line gives way all the same. Renown +1. ${fx.stress(s, 6)}.`;
      } },
      { label: 'Get him to the surgeons.', hint: () => 'Officers\' regard +3', effect: (s) => { const sol = s.player.soldier!; sol.regard = clamp(sol.regard + 3, 0, 100); return 'He lives, and he will not forget it. Officers\' regard +3.'; } },
      { label: 'Keep your place and let the optio deal with it.', hint: () => 'Nothing', effect: () => 'Not your business. Nothing gained, nothing lost.' },
    ],
  },
  moment_scouts: {
    id: 'moment_scouts', image: '🐎', title: () => 'The Enemy Column',
    valid: (s) => s.player.soldier?.role === 'scouts',
    text: () => 'From a ridge you spot the enemy army on the march, much closer than anyone thinks. You could ride back with the news now, or shadow them a day longer to learn their numbers and route.',
    options: [
      { label: 'Ride back at once.', hint: () => 'Officers\' regard +4; war +2', effect: (s, c) => { const sol = s.player.soldier!; sol.regard = clamp(sol.regard + 4, 0, 100); const w = s.world.wars.find((x) => x.id === c.war); if (w) w.progress = Math.min(w.hist ? 90 : 100, w.progress + 2); return 'The general has a day\'s warning. Officers\' regard +4, war +2.'; } },
      { label: 'Shadow them a day longer.', hint: (s) => `Martial check ${pct(fx.checkChance(s, 'martial', 9))}: full intelligence (renown +7, officers' regard +8, war +5); otherwise a chase (health −12 at most, never below 20)`, effect: (s, c) => {
        const sol = s.player.soldier!;
        if (fx.roll(s, fx.checkChance(s, 'martial', 9))) { sol.renown += 7; sol.regard = clamp(sol.regard + 8, 0, 100); const w = s.world.wars.find((x) => x.id === c.war); if (w) w.progress = Math.min(w.hist ? 90 : 100, w.progress + 5); return 'You bring back their numbers, their route and their camp. Renown +7, officers\' regard +8, war +5.'; }
        const h = Math.min(12, player(s).health - 20);
        return `Their horsemen spot you; you get away, barely, and late. ${h > 0 ? fx.health(s, -h) : ''}`;
      } },
    ],
  },
  moment_engineers: {
    id: 'moment_engineers', image: '🏗', title: () => 'The Siege Ramp',
    valid: (s) => s.player.soldier?.role === 'engineers',
    text: () => 'The general wants the siege ramp finished in ten days. Done properly it takes twenty. The chief engineer asks your opinion in front of the officers.',
    options: [
      { label: 'Say it can be done in ten, and drive the men.', hint: (s) => `Stewardship check ${pct(fx.checkChance(s, 'stewardship', 9))}: the ramp reaches the wall (renown +5, officers' regard +8, war +4); otherwise it collapses (officers' regard −6)`, effect: (s, c) => {
        const sol = s.player.soldier!;
        if (fx.roll(s, fx.checkChance(s, 'stewardship', 9))) { sol.renown += 5; sol.regard = clamp(sol.regard + 8, 0, 100); const w = s.world.wars.find((x) => x.id === c.war); if (w) w.progress = Math.min(w.hist ? 90 : 100, w.progress + 4); return 'The ramp reaches the wall on the tenth day. Renown +5, officers\' regard +8, war +4.'; }
        sol.regard = clamp(sol.regard - 6, 0, 100); return 'The ramp collapses in the rain, with men on it. Officers\' regard −6.';
      } },
      { label: 'Tell the truth: twenty days.', hint: () => 'Officers\' regard +2; stewardship +1', effect: (s) => { const sol = s.player.soldier!; sol.regard = clamp(sol.regard + 2, 0, 100); return `The general is not pleased, but the ramp holds. Officers' regard +2. ${fx.improve(s, 'stewardship')}.`; } },
    ],
  },
  moment_guard: {
    id: 'moment_guard', image: '⚜', title: () => 'The General Asks',
    valid: (s) => s.player.soldier?.role === 'guard',
    text: (s) => { const g = governorOf(s, s.player.soldier!.province), who = g ? shortName(g) : 'the general'; return `${vary(s, [`Late at night, ${who} looks up from his maps`, `${who[0].toUpperCase()}${who.slice(1)} cannot sleep. He walks the rampart in his cloak with you two steps behind him, and stops,`, `The last of the tribunes has gone, and the lamp is nearly out. ${who[0].toUpperCase()}${who.slice(1)} pushes a cup across the table`, `It is raining on the leather, and ${who} has read the same letter three times. He puts it down`, `On the march back from the outposts ${who} lets his horse fall in beside you`])} and asks you, ${(s.player.soldier?.rank ?? 0) >= 3 ? 'a centurion' : (s.player.soldier?.rank ?? 0) >= 1 ? 'one of the under-officers' : 'a common soldier'}, what the men are saying about him.`; },
    options: [
      { label: 'Tell him the truth: they think he is too careful.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 8))}: a friend in a high place (the general's opinion +12, officers' regard +6); otherwise he goes cold (his opinion −8)`, effect: (s) => {
        const sol = s.player.soldier!; const g = governorOf(s, sol.province);
        if (fx.roll(s, fx.checkChance(s, 'oratory', 8))) { if (g) { addOpinion(g, 12); sol.patronId = g.id; } sol.regard = clamp(sol.regard + 6, 0, 100); return `He laughs and pours you wine. You have a friend in a high place. ${g ? `${shortName(g)}'s opinion +12, ` : ''}officers' regard +6.`; }
        if (g) addOpinion(g, -8); return vary(s, ['He goes cold. You are back on night watch tomorrow.', 'He thanks you, and does not look at you again. Your name is on the list for the latrines.', '"Too careful," he says. He says it twice more before morning, and never to you.']);
      } },
      { label: 'Tell him what he wants to hear.', hint: (s) => (s.player.soldier && governorOf(s, s.player.soldier.province) ? 'The general\'s opinion +4' : 'Nothing'), effect: (s) => { const g = governorOf(s, s.player.soldier!.province); if (g) addOpinion(g, 4); return `${vary(s, ['He nods, pleased.', '"Good," he says. "Good." He would like to believe it, and by the end of the cup he does.', 'He asks for it again in other words, and you give it to him again.'])} ${g ? `${shortName(g)}'s opinion +4.` : ''}`; } },
    ],
  },
  moment_supply: {
    id: 'moment_supply', image: '🌾', title: () => 'Short Grain',
    valid: (s) => s.player.soldier?.role === 'supply',
    text: () => 'The grain is short. The quartermaster has been selling army grain to the locals and offers you a cut to keep your mouth shut. Meanwhile the men are on half rations.',
    options: [
      { label: 'Take the cut.', hint: () => '+150 denarii; 30% it comes out and you are flogged (officers\' regard −25, renown −5)', effect: (s) => {
        const sol = s.player.soldier!; fx.money(s, 150);
        if (chance(s, 0.3)) { sol.regard = clamp(sol.regard - 25, 0, 100); sol.renown = Math.max(0, sol.renown - 5); return `It comes out. You are flogged in front of the legion. +150 denarii, officers' regard −25, renown −5.`; }
        return '+150 denarii, and nobody knows.';
      } },
      { label: 'Report him to the tribune.', hint: () => 'Officers\' regard +8; renown +3', effect: (s) => { const sol = s.player.soldier!; sol.regard = clamp(sol.regard + 8, 0, 100); sol.renown += 3; return 'The quartermaster is broken to the ranks; the men eat. Officers\' regard +8, renown +3.'; } },
      { label: 'Requisition grain from the villages.', hint: (s) => `Stewardship check ${pct(fx.checkChance(s, 'stewardship', 7))}: full rations again (bond +6, officers' regard +4); otherwise the villages have nothing left`, effect: (s) => {
        const sol = s.player.soldier!;
        if (fx.roll(s, fx.checkChance(s, 'stewardship', 7))) { sol.bond = clamp(sol.bond + 6, 0, 100); sol.regard = clamp(sol.regard + 4, 0, 100); return 'Full rations again. Bond +6, officers\' regard +4.'; }
        return 'The villages have nothing left to give.';
      } },
    ],
  },
};

// ——— autumn: the season ends ———
const seasonEnd: EventDef = {
  id: 'season_end', image: '🍂', title: () => 'The Campaign Ends',
  valid: (s) => !!s.player.soldier && s.month >= 9, // kept back while he was a prisoner, it told of ice in May (R848)
  text: (s) => {
    if (lostAll(s)) return 'The leaves are turning and what is left of the legion goes into winter quarters. The baggage, the tents and the season\'s takings are with the enemy. There is nothing to share out but the men\'s own savings in the strongbox under the standards, and a dead man\'s part goes to his tent.';
    const sol = s.player.soldier!;
    const se = sol.season;
    const war = warHere(s, sol);
    // all the season's renown and all its fighting, and not only what the skirmishes brought
    const fights = (se?.fights ?? 0) + (se?.crossing ? 1 : 0), won = (se?.won ?? 0) + (se?.crossing === 1 ? 1 : 0);
    const got = se ? (se.from !== undefined ? sol.renown - se.from : se.renown) : 0;
    const days = se?.days ? ` ${se.days === 1 ? 'One great battle was' : `${se.days} great battles were`} Rome's, and you were in ${se.days === 1 ? 'it' : 'them'}.` : '';
    const tally = se && fights ? `This season you fought ${fights === 1 ? 'once' : fights === 2 ? 'twice' : `${fights} times`} (your own part ${fights === 1 ? (won ? 'went well' : 'went badly') : won === 0 ? 'went badly each time' : won === fights ? 'went well each time' : `went well ${won === 1 ? 'once' : won === 2 ? 'twice' : `${won} times`}`}), took ${se.wounds} wound${se.wounds === 1 ? '' : 's'} and ${got < 0 ? `lost ${-got}` : `gained ${got}`} renown.${days}` : 'A quiet season: marching, digging and waiting.';
    return `The leaves are turning and the legion goes into winter quarters. ${tally}${war ? ` The war against ${war.name} stands at ${Math.round(war.progress)}.` : ' The war here is over.'}\n\nThe spoils of the season are being shared out.`;
  },
  options: [
    { label: 'Take your fair share.', labelFn: (s) => (lostAll(s) ? 'Draw your bread, and wait for the pay.' : 'Take your fair share.'), hint: (s) => (lostAll(s) ? 'Nothing to share' : `+${spoils(s)} denarii`), effect: (s) => (lostAll(s) ? 'You draw your bread with the rest. Nobody talks about the summer.' : fx.money(s, spoils(s))) },
    { label: 'Take more than your share.', hidden: lostAll, blocked: (s) => (lostAll(s) ? 'There is nothing to take.' : null), hint: (s) => `+${spoils(s) * 3} denarii; 30% chance you are caught (regard −15, bond −10)`, effect: (s) => {
      const sol = s.player.soldier!;
      const m = fx.money(s, spoils(s) * 3);
      if (chance(s, 0.3)) { sol.regard = clamp(sol.regard - 15, 0, 100); sol.bond = clamp(sol.bond - 10, 0, 100); return `${m}. You are caught: officers' regard −15, bond −10.`; }
      return m;
    } },
    { label: 'Give your share to the widows of the century.', hint: () => 'Bond +12; renown +2; popularity +1', effect: (s) => { const sol = s.player.soldier!; sol.bond = clamp(sol.bond + 12, 0, 100); sol.renown += 2; return `The century will not forget it. Bond +12, renown +2, ${fx.popularity(s, 1)}.`; } },
  ],
};

/** The army lost its camp and its baggage this year, with him in the line (engine/clades.ts). */
function lostAll(s: GameState): boolean { return s.flags.campLost === s.year; }
function spoils(s: GameState): number {
  const sol = s.player.soldier;
  if (!sol) return 0;
  const war = warHere(s, sol);
  const base = 40 + sol.rank * 60 + (sol.season?.won ?? 0) * 25;
  return Math.round(base * (war && war.progress > 30 ? 1.5 : 1));
}

// ——— winter: offers that can make a career ———
function otherWarGeneral(s: GameState, sol: Soldier): { gen: Person; province: string } | undefined {
  const govs = npcGovernors(s);
  const options = shuffle(s, s.world.wars.filter((w) => w.province !== sol.province && govs[w.province]?.alive && !sullaOutlawed(s, govs[w.province]) && !(w.hist === 'social' && keptFromItaly(s))));
  const great = options.find((w) => w.hist) ?? options[0];
  return great ? { gen: govs[great.province], province: great.province } : undefined;
}

/** A man of Cannae is held where the Senate's decree sent him (Round 503; engine/cannenses.ts): none of them was to be
 *  excused his service, given a gift for courage or brought back to Italy while the enemy was there (Livy 25.7.4), and
 *  they served on as the two legions of Cannae until Scipio took them to Africa (Livy 29.24.10–14). So no general takes
 *  him to another war, no veteran legion takes him out of those two, and no officer's post ends his service. Before, the
 *  decree barred his discharge and his legion's orders, and the winter's offers took him out all the same. */
const heldByDecree = (s: GameState): boolean => !!decreeHolds(s);

function pickOffer(s: GameState, sol: Soldier): { eventId: string; ctx: Record<string, string | number> } | undefined {
  const offers: { eventId: string; ctx: Record<string, string | number> }[] = [];
  const held = heldByDecree(s);
  const other = held ? undefined : otherWarGeneral(s, sol);
  if (other && sol.renown >= 10) offers.push({ eventId: 'offer_follow', ctx: { gen: other.gen.id, province: other.province } });
  if (!held && !sol.crack && sol.renown >= 20) offers.push({ eventId: 'offer_crack', ctx: {} });
  if (!held && isCitizen(s) && sol.rank >= 3 && sol.renown >= 50) {
    const g = governorOf(s, sol.province) ?? other?.gen;
    if (g) offers.push({ eventId: 'offer_prefect', ctx: { gen: g.id } });
  }
  if (sol.renown >= 25 && !s.sflags.soldierPatronFamily) {
    const fams = Object.values(s.families).filter((f) => !f.isPlayer && f.prestige >= 40 && f.headId && s.people[f.headId]?.alive && s.people[f.headId].senator);
    if (fams.length) offers.push({ eventId: 'offer_client', ctx: { fam: pick(s, fams).id } });
  }
  return offers.length ? pick(s, offers) : undefined;
}

const offers: Record<string, EventDef> = {
  offer_follow: {
    id: 'offer_follow', image: '🦅', title: () => 'Follow the General?',
    valid: (s, c) => !!s.player.soldier && !heldByDecree(s) && !!s.people[String(c.gen)]?.alive && s.world.wars.some((w) => w.province === c.province),
    text: (s, c) => {
      const g = s.people[String(c.gen)];
      const war = s.world.wars.find((w) => w.province === c.province)!;
      return `${shortName(g)} (${factionName(s, g.faction).toLowerCase()}, martial ${stat(g, 'martial')}) commands against ${war.name} in ${provName(String(c.province))} and is asking for veterans by name. Yours is on his list.\n\nFollow him and he becomes your general and patron: a new war, a new camp, a man who knows you. When it gets about the tent, ${s.player.soldier && s.player.soldier.comrades.length > 1 ? 'the others go to the centurion one after another, and give in their names as well' : 'nobody says anything'}. The rest of the century will not forgive any of you.`;
    },
    options: [
      { labelFn: (s, c) => `Follow ${shortName(s.people[String(c.gen)])} to ${provName(String(c.province))}.`, label: 'Follow him.', hint: () => 'He becomes your general and patron (his opinion +10); officers\' regard at least 50; bond −15 for the century you leave; your tentmates come with you', effect: (s, c) => {
        const sol = s.player.soldier!; const g = s.people[String(c.gen)];
        leaveCamp(s);
        sol.province = String(c.province); sol.patronId = g.id; sol.regard = Math.max(sol.regard, 50); sol.bond = clamp(sol.bond - 15, 0, 100);
        noteJourney(s, sol.province, 'ranks'); // the map of a life (engine/iterVitae.ts), as a legion's own march is
        // the men you chose at the levy stay the men in your tent: only a scene parts you (engine/contubernales.ts)
        while (sol.comrades.length < 3) sol.comrades.push(makeComrade(s));
        addOpinion(g, 10);
        log(s, `You follow ${shortName(g)} to ${provName(sol.province)}.`, 'war');
        return `You march with ${shortName(g)}. ${comradeMid(sol.comrades[0])} comes with you, and so do ${comradeMid(sol.comrades[1])} and ${sol.comrades[2]}. In the new camp nobody knows any of you, and you put up the tent with its door to the north, as you always have. Officers' regard at least 50, bond −15. He will remember who followed him.`;
      } },
      { label: 'Stay with your legion.', hint: () => 'Bond +5', effect: (s) => { const sol = s.player.soldier!; sol.bond = clamp(sol.bond + 5, 0, 100); return 'Your tentmates are glad. Bond +5.'; } },
    ],
  },
  offer_crack: {
    id: 'offer_crack', image: '⚔', title: (s) => (isCitizen(s) ? 'A Veteran Legion' : 'A Veteran Cohort'),
    valid: (s) => !!s.player.soldier && !heldByDecree(s),
    // a cohort of the auxilia, or a wing of the allies, for a man who is not a citizen: no legion would have him
    text: (s) => `The ${isCitizen(s) ? 'legion' : s.player.soldier?.unit === 'ala' ? 'wing of the allies' : 'cohort'} with the most battle honours in the army is short of men. Its centurions want proven soldiers. Its men fight more and are noticed more, but nobody there knows your name yet.`,
    options: [
      { label: 'Transfer.', hint: () => '+1 renown in every fight from now on; officers\' regard falls to 35', effect: (s) => { const sol = s.player.soldier!; leaveCamp(s); sol.crack = true; sol.regard = Math.min(sol.regard, 35); return 'You join the veterans. Renown +1 a fight; you must win your officers\' regard again.'; } },
      { label: 'Stay where you are known.', hint: () => 'Nothing', effect: () => 'You stay.' },
    ],
  },
  offer_prefect: {
    id: 'offer_prefect', image: '🏛', title: () => 'An Officer\'s Post',
    valid: (s, c) => !!s.player.soldier && isCitizen(s) && !heldByDecree(s) && !!s.people[String(c.gen)]?.alive,
    text: (s, c) => { const g = s.people[String(c.gen)]; return `${shortName(g)} offers you the post of praefectus fabrum, chief of engineers and works on his staff. It is an equestrian post: you would leave the ranks for good, ride with the officers, and enter the equestrian order. You would owe him everything.`; },
    options: [
      { labelFn: (s, c) => `Accept, and join ${shortName(s.people[String(c.gen)])}'s staff.`, label: 'Accept.', hint: (s, c) => { const g = s.people[String(c.gen)]; return `${dischargeHint(s, false)}; you become an eques; ${g ? shortName(g) : 'his'}'s opinion +35, his house +30`; }, effect: (s, c) => {
        const g = s.people[String(c.gen)];
        s.player.soldier!.patronId = g.id;
        s.player.soldier!.regard = Math.max(s.player.soldier!.regard, 60);
        const out = endService(s);
        s.flags.equestrian = 1;
        addOpinion(g, 15);
        addRelation(s, g.familyId, 15);
        return `${out} As his prefect you are now an eques, and ${shortName(g)}'s house is yours to call on (relation +15).`;
      } },
      { label: 'Decline: your place is with the men.', hint: () => 'Bond +8', effect: (s) => { const sol = s.player.soldier!; sol.bond = clamp(sol.bond + 8, 0, 100); return 'The men hear of it. Bond +8.'; } },
    ],
  },
  offer_client: {
    id: 'offer_client', image: '📜', title: () => 'A Great Man\'s Letter',
    valid: (s, c) => !!s.player.soldier && !!s.families[String(c.fam)],
    text: (s, c) => { const f = s.families[String(c.fam)]; const h = s.people[f.headId!]; return `A letter comes from Rome, from ${shortName(h)}, head of the ${gentes(f.nomen)}. He has heard of your deeds. He would like you as his client: when you come home, his house will open doors in the Forum for you, and expect your loyalty in return.`; },
    options: [
      { labelFn: (s, c) => `Accept the patronage of the ${gentes(s.families[String(c.fam)].nomen)}.`, label: 'Accept his patronage.', hint: (s, c) => { const f = s.families[String(c.fam)]; return `Their house +25, his opinion +20; ${f ? `${factionName(s, f.faction)} +6; ` : ''}+200 denarii`; }, effect: (s, c) => {
        const f = s.families[String(c.fam)]; const h = s.people[f.headId!];
        s.sflags.soldierPatronFamily = f.id;
        addRelation(s, f.id, 25); addOpinion(h, 20);
        return `You are a client of the ${gentes(f.nomen)}. Relation +25, ${fx.standing(s, f.faction, 6)}, and a purse for the journey: ${fx.money(s, 200)}.`;
      } },
      { label: 'Politely decline: you will owe no one.', hint: () => 'Dignitas +1', effect: (s) => fx.dignitas(s, 1) },
    ],
  },
};

// ——— the young noble's choice: whose army to serve in as military tribune ———
// (the choice itself is offered in January by engine/postings.ts, through tribuneChoiceCtx, and leads to the posting)
function tribuneSeason(s: GameState): void {
  if (termLeft(s) === 1 && s.sflags.tribuneWith) {
    const out = tribuneYearEnd(s);
    if (out) log(s, out, 'war');
  }
}

/** Up to three armies in the field for a military tribune to choose between, or null if there is no war. */
export function tribuneChoiceCtx(s: GameState): Record<string, string | number> | null {
  const govs = npcGovernors(s);
  const wars = s.world.wars.filter((w) => govs[w.province]?.alive && !govs[w.province].exiled && !sullaOutlawed(s, govs[w.province]));
  if (!wars.length) return null;
  const picks = shuffle(s, [...wars]).slice(0, 3);
  const ctx: Record<string, string | number> = {};
  picks.forEach((w, i) => { ctx[`g${i}`] = govs[w.province].id; ctx[`p${i}`] = w.province; });
  return ctx;
}

export function tribuneYearEnd(s: GameState): string | null {
  const gid = s.sflags.tribuneWith;
  if (!gid) return null;
  delete s.sflags.tribuneWith;
  const g = s.people[gid];
  const prov = s.sflags.tribuneProv;
  // his year is over: no later war in that province is his (a rout reads only the service he holds now, R480)
  delete s.sflags.tribuneProv;
  const war = s.world.wars.find((w) => w.province === prov);
  if (!g) return null;
  const won = !war || war.progress >= 30;
  addOpinion(g, won ? 10 : 3);
  addRelation(s, g.familyId, won ? 8 : 2);
  return won ? `You served ${shortName(g)} in a good year: ${fx.dignitas(s, 5)}, his house's relation +8.` : `A hard year with ${shortName(g)}, but he remembers who stood by him (relation +2).`;
}

const tribuneGeneral: EventDef = {
  id: 'tribune_general', image: '🦅', title: () => 'Whose Army?',
  valid: (s) => player(s).currentOffice === 'military_tribune' && !s.player.staffPost && !s.player.command,
  text: () => 'As military tribune you may ask to serve in any army in the field. The choice is political as much as military: a general who wins makes the careers of his officers, and his house will remember who stood beside him.',
  options: [...[0, 1, 2].map((i) => ({
    label: `Serve the ${['first', 'second', 'third'][i]} general.`,
    labelFn: (s: GameState, c: Record<string, string | number>) => {
      const g = s.people[String(c[`g${i}`])];
      return g ? `Serve with ${shortName(g)} in ${provName(String(c[`p${i}`]))}.` : 'No other army is in the field.';
    },
    blocked: (s: GameState, c: Record<string, string | number>) => (c[`g${i}`] && s.people[String(c[`g${i}`])]?.alive ? null : 'No other army is in the field.'),
    hidden: (_s: GameState, c: Record<string, string | number>) => !c[`g${i}`],
    hint: (s: GameState, c: Record<string, string | number>) => {
      const g = s.people[String(c[`g${i}`])];
      if (!g) return '';
      const war = s.world.wars.find((w) => w.province === c[`p${i}`]);
      const fam = s.families[g.familyId];
      return `${factionName(s, g.faction).toLowerCase()}, martial ${stat(g, 'martial')}; the ${gentes(fam.nomen)} (relation ${Math.round(fam.relation)}); against ${war?.name ?? 'rebels'}${war?.hist ? ', a great war' : ''}, war at ${Math.min(100, Math.round(war?.progress ?? 0))}/100${crossingHint(s, String(c[`p${i}`]), 'the crossing')}.`;
    },
    effect: (s: GameState, c: Record<string, string | number>) => {
      const g = s.people[String(c[`g${i}`])];
      s.sflags.tribuneWith = g.id;
      s.sflags.tribuneProv = String(c[`p${i}`]);
      addOpinion(g, 6);
      addStanding(s, g.faction, 3);
      const go = joinStaff(s, g, String(c[`p${i}`]), 'tribune');
      return `${go} His opinion +6, ${g.faction} standing +3. How his war goes this year will rub off on you.`;
    },
  })),
  { label: 'Serve with the legion kept in Italy.', hint: () => 'You stay in Rome; no posting', effect: () => 'You drill recruits on the Campus Martius and sleep in your own bed.' }],
};

Object.assign(EVENTS, { season_muster: muster, season_end: seasonEnd, tribune_general: tribuneGeneral }, moments, offers);

export { ROLE_IDS };
