import { imperialNames } from './factionNames';
import { femaleName } from '../data/names';
// Rival houses with plans of their own. Up to two houses set themselves against you, each with a
// visible ambition that ripens month by month: the consulship, a prosecution, a marriage against you,
// a coalition in the Senate. They remember what you did to them, and what they remember shapes what
// they plan. You can see the plan coming, and spend influence to spoil it.
import type { Family, GameState, Rival, RivalPlan } from './types';
import { PLANS, caesarsHouse, grievanceText, headOf, planDone, remember, rivals } from './rivalState';
export { PLANS, headOf, remember, rivals };
import { isWard } from './childState';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, pick, rand } from './rng';
import { addRelation, age, hasHeld, log, player, shortName, stat, gentes } from './util';
import { absMonth, chargeable, scheduleTrial } from './courts';
import { nemesis } from './houses';
import * as fx from './effects';
import { ruleScale } from './rules';

/** Years between civil suits brought by any rival house (R531). */
export const SUIT_ANY_GAP = 4;

function choosePlan(s: GameState, r: Rival): RivalPlan {
  const head = headOf(s, s.families[r.famId]);
  if (!head) return r.plan ?? 'coalition'; // the house has no head just now
  const w: Record<RivalPlan, number> = { consulship: 1, prosecution: 1, marriage: 1, coalition: 1 };
  for (const t of r.tags) { if (t === 'court') w.prosecution += 3; if (t === 'election') { w.consulship += 2; w.coalition += 1; } if (t === 'law') w.coalition += 3; if (t === 'insult') { w.prosecution += 1; w.marriage += 2; } }
  if (head.traits.includes('ambitious')) w.consulship += 2;
  if (head.traits.includes('deceitful') || head.traits.includes('wrathful')) w.prosecution += 2;
  if (!hasHeld(head, 'praetor') || hasHeld(head, 'consul') || age(s, head) < 38) w.consulship = 0;
  if (!player(s).senator) { w.prosecution *= 0.3; w.coalition = 0; }
  // he took you to court a while ago, and found no crime: he does not go to the same witnesses again at once (R849)
  if (s.flags[`suit_${r.famId}`] !== undefined && s.year - s.flags[`suit_${r.famId}`] < SUIT_ANY_GAP && Math.max(s.player.repetundaeRisk, s.player.bribeRisk) < 15) w.prosecution = 0;
  if (r.plan) w[r.plan] *= 0.3; // not the same plan twice running
  const total = Object.values(w).reduce((a, b) => a + b, 0);
  let x = rand(s) * total;
  for (const k of Object.keys(w) as RivalPlan[]) { x -= w[k]; if (x <= 0) return k; }
  return 'coalition';
}

function newRival(s: GameState, f: Family): Rival {
  const grudge = (s.sflags[`grudge_${f.id}`] ?? '').split('|').filter(Boolean);
  delete s.sflags[`grudge_${f.id}`];
  const r: Rival = { famId: f.id, plan: 'coalition', progress: 0, since: absMonth(s), memory: grudge.map((g) => g.slice(g.indexOf(':') + 1)), tags: grudge.map((g) => g.split(':')[0] as Rival['tags'][number]) };
  r.plan = choosePlan(s, r);
  return r;
}

export function rivalsMonthly(s: GameState): void {
  // a boy under a guardian is no one's rival: the houses wait until he takes the toga
  if (s.gameOver || isWard(s) || (imperialNames(s) && s.princepsId === s.playerId) || s.player.soldier) return;
  const list = (s.rivals ??= []);
  // Caesar's own house is no rival house scheming against a private man: if its man takes the purple, its plots end
  const caesars = caesarsHouse(s);
  const risen = list.find((r) => r.famId === caesars);
  if (risen) log(s, `The ${gentes(s.families[risen.famId].nomen)} are Caesar's own house now. They no longer plot against you as one house among others; what Caesar thinks of you is another matter.`, 'politics');
  // houses that have made peace, or died out, drop away
  s.rivals = list.filter((r) => { const f = s.families[r.famId]; return f && f.id !== caesars && f.relation < -5 && headOf(s, f); });
  // up to two houses that hate you, the nemesis first
  if (s.rivals.length < 2 && s.month % 3 === 0) {
    const nem = nemesis(s);
    const cands = Object.values(s.families)
      .filter((f) => !f.isPlayer && f.id !== caesars && f.relation < -15 && !s.rivals!.some((r) => r.famId === f.id) && headOf(s, f))
      .sort((a, b) => (b.id === nem?.id ? 1 : 0) - (a.id === nem?.id ? 1 : 0) || a.relation - b.relation);
    if (cands[0]) {
      const r = newRival(s, cands[0]);
      s.rivals.push(r);
      log(s, `The ${gentes(cands[0].nomen)} set themselves against you. Their plan: ${PLANS[r.plan].name.toLowerCase()}.`, 'politics');
    }
  }
  for (const r of s.rivals) {
    const f = s.families[r.famId];
    const head = headOf(s, f)!;
    if (absMonth(s) < r.since) continue; // resting after the last blow
    const pace = 100 / PLANS[r.plan].months * (0.7 + stat(head, 'intrigue') / 25 + Math.min(0.4, -f.relation / 150)) * ruleScale(s, 'rivals'); // the Rivals dial (engine/rules.ts)
    r.progress = clamp(r.progress + pace, 0, 100);
    // a ripe plan simply happens (you saw it coming, and could have spoiled it): the log says what it cost you
    if (r.progress >= 100) log(s, planLanded(s, r), 'bad');
  }
}

/** A rival's plan lands: apply it, start his next plan, and say what happened, with its numbers. */
export function planLanded(s: GameState, r: Rival): string {
  const f = s.families[r.famId];
  const head = headOf(s, f)!;
  const plan = r.plan;
  const why = r.memory.slice(-1)[0];
  const out = planOutcome(s, r.famId, plan);
  // a prosecution or a marriage says for itself what came of it (a charge, a suit, or nothing; a house turned, or none)
  const done = plan === 'consulship' || plan === 'coalition' ? ` ${planDone(s, plan)}.` : '';
  return `${shortName(head)} of the ${gentes(f.nomen)} has finished what he started.${done} ${out}.${why ? ` They have not forgotten: ${grievanceText(s, why)}.` : ''}`;
}

/** What a finished plan does to you; starts the house's next plan. */
function planOutcome(s: GameState, famId: string, plan: RivalPlan): string {
  const f = s.families[famId];
  const head = headOf(s, f)!;
  let out = '';
  if (plan === 'consulship') { s.flags[`rivalConsul_${head.id}`] = s.year; head.dignitas += 40; out = `${shortName(head)} gains +12 at the next consular election (dignitas +40)`; }
  else if (plan === 'prosecution') {
    const risk = Math.max(s.player.repetundaeRisk, s.player.bribeRisk);
    if (chargeable(s) && player(s).senator && risk >= 15) {
      const charge = s.player.repetundaeRisk > s.player.bribeRisk ? 'repetundae' : 'ambitus';
      scheduleTrial(s, { charge, prosecutorId: head.id, defendantId: s.playerId, playerRole: 'defendant', strength: clamp(35 + risk / 2, 20, 90) });
      out = `He lays a charge against you: ${charge === 'repetundae' ? 'extortion' : 'electoral bribery'}. The trial is next month (Actions, The Courts: prepare your case)`;
    } else if (chargeable(s) && !(s.flags[`suit_${famId}`] !== undefined && s.year - s.flags[`suit_${famId}`] < 5)
      // and not within four years of any rival's suit: three houses at feud took a man to court every other year (R531)
      && !(s.flags.suitAny !== undefined && s.year - s.flags.suitAny < SUIT_ANY_GAP)) {
      s.flags[`suit_${famId}`] = s.year;
      s.flags.suitAny = s.year;
      // a clean man is sued instead: no exile, but damages, and the whole Forum watching
      scheduleTrial(s, { charge: 'civil', prosecutorId: head.id, defendantId: s.playerId, playerRole: 'defendant', strength: 45 });
      out = `Finding no crime, he sues you instead, ${(s.player.trial as { claim?: string } | undefined)?.claim ?? 'over money and land'}. The hearing is next month (Actions, The Courts: prepare your case): if you lose, you pay damages`;
    } else { const lost = Math.min(6, Math.max(0, Math.round(s.player.influence))); s.player.influence -= lost; out = `He looks for a charge against you and finds none that will stick, this time${lost ? `. Influence −${lost}` : ''}`; }
  } else if (plan === 'marriage') {
    // a house your own wife was born into is bound to you by more than an alliance: they will not be turned; and a
    // house does not "marry into" itself, or into another branch of its own name
    const sp = player(s).spouseId ? s.people[player(s).spouseId!] : undefined;
    const kinName = (x: Family) => x.nomen.split(' ').some((w) => f.nomen.split(' ').includes(w)); // the Valerii and the Aurelii Valerii
    const other = (x: Family) => !x.isPlayer && x.id !== famId && !kinName(x) && x.id !== caesarsHouse(s);
    const allies = Object.values(s.families).filter((x) => x.alliance && other(x) && !(sp?.alive && sp.nomen === femaleName(x.nomen)));
    const wed = (x: { id: string }) => !!s.flags[`wed_${famId}_${x.id}`];
    const great = Object.values(s.families).filter((x) => other(x) && !wed(x)).sort((a, b) => b.prestige - a.prestige).slice(0, 5);
    const target = allies.length ? pick(s, allies) : great.length ? pick(s, great) : undefined;
    if (target) s.flags[`wed_${famId}_${target.id}`] = 1;
    if (target) { addRelation(s, target.id, -12); if (target.alliance) { target.alliance = false; delete s.flags[`alliance_${target.id}`]; } out = `The ${gentes(target.nomen)} marry into the ${gentes(f.nomen)}: relation with the ${gentes(target.nomen)} −12${allies.includes(target) ? '; your alliance with them is broken' : ''}`; } else out = `The ${gentes(f.nomen)} make a grand marriage, but no house that matters to you is turned`;
  } else { s.flags[`rivalBloc_${famId}`] = absMonth(s) + 12; out = 'Your motions in the Senate lose support for a year (−8% in every bloc)'; }
  nextPlan(s, famId);
  return out;
}

const rivalOf = (s: GameState, famId: string) => (s.rivals ?? []).find((r) => r.famId === famId);

function nextPlan(s: GameState, famId: string): void {
  const r = rivalOf(s, famId);
  if (r) { r.plan = choosePlan(s, r); r.progress = 0; r.since = absMonth(s) + 12; }
}

const EV: Record<string, EventDef> = {
  // no longer queued (a ripe plan lands in the log: planLanded); kept so a save with one waiting still resolves
  rival_plan_done: {
    id: 'rival_plan_done', image: '🦂', title: (s, c) => `The ${gentes(s.families[String(c.fam)]?.nomen ?? 'Rival')} Move`,
    valid: (s, c) => !isWard(s) && !!rivalOf(s, String(c.fam)) && !!s.families[String(c.fam)] && !!headOf(s, s.families[String(c.fam)]),
    text: (s, c) => {
      const f = s.families[String(c.fam)];
      const head = headOf(s, f)!;
      const why = rivalOf(s, f.id)!.memory.slice(-1)[0];
      return `${shortName(head)} of the ${gentes(f.nomen)} has finished what he started. ${planDone(s, c.plan as RivalPlan)}.${why ? `\n\nThey have not forgotten: ${grievanceText(s, why)}.` : ''}`;
    },
    options: [
      { label: 'So be it.', effect: (s, c) => planOutcome(s, String(c.fam), c.plan as RivalPlan) },
    ],
  },
};
Object.assign(EVENTS, EV);

/** Odds of spoiling a rival's plan. */
export function counterChance(s: GameState, r: Rival): number {
  const head = headOf(s, s.families[r.famId]);
  return clamp(0.4 + (stat(player(s), 'intrigue') - (head ? stat(head, 'intrigue') : 0)) * 0.04, 0.1, 0.85);
}

/** A plan that has not moved cannot be set back. */
const spoilable = (s: GameState) => rivals(s).filter((r) => r.progress >= 1);
ACTIONS.push({
  id: 'counter_rival', name: 'Spoil a Rival\'s Plan', category: 'social',
  desc: 'Bribe his agents, warn the house he courts, buy back his witnesses, or simply make sure everyone hears what he is up to. Costs 10 influence.',
  visible: (s) => rivals(s).length > 0,
  blocked: (s) => (s.player.influence < 10 ? 'You need 10 influence.' : spoilable(s).length ? null : 'No plan of theirs is far enough along to spoil.'),
  arg: { kind: 'route', label: 'Whose plan?', options: (s) => spoilable(s).map((r) => ({ value: r.famId, label: `The ${gentes(s.families[r.famId].nomen)}: ${PLANS[r.plan].name.toLowerCase()}`, detail: `${Math.round(r.progress)}% ready. Odds ${Math.round(counterChance(s, r) * 100)}%: success sets it back by 40 points; failure angers them (relation −5).` })) },
  odds: (s, arg) => { const r = arg ? rivalOf(s, arg) : undefined; return r ? counterChance(s, r) : Math.max(0, ...spoilable(s).map((x) => counterChance(s, x))); },
  run: (s, arg) => {
    const r = rivalOf(s, arg!)!;
    const f = s.families[r.famId];
    s.player.influence -= 10;
    if (chance(s, counterChance(s, r))) { r.progress = Math.max(0, r.progress - 40); return fx.join(`The plan of the ${gentes(f.nomen)} is set back (now ${Math.round(r.progress)}%)`, 'Influence −10'); }
    addRelation(s, f.id, -5);
    remember(s, f.id, 'you tried to sabotage them', 'insult');
    return fx.join(`They catch your agent. The ${gentes(f.nomen)}: relation −5`, 'Influence −10');
  },
});
