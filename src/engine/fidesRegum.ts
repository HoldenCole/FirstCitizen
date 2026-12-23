// Kings caught between Rome and its enemy (Round 427; what binds them, Round 436). When Rome goes to war with a power (a
// war under its name, a great war, or a power that has entered a great war on its dated day: data/histwars.ts
// `allies`), each court bound to that enemy or standing beside the war must choose, once for the war: keep faith with
// Rome, sit still, or go over.
// - The courts caught: those a bond binds to one of the war's enemies (data/alliances.ts `binds`), in any war: kin and
//   sworn allies who fight beside it, from the year history dates their coming in (Tigranes only after Cabira and the
//   refusal at Antioch, 70 BC: Plutarch, Lucullus 19–22), or the one who sends men (the Roxolani to Decebalus), and
//   only once the bond's own line has been told; never a pact against others or a bare contact (Decebalus' gift of a
//   Roman prisoner bound Pacorus of Parthia to nothing: Pliny, Letters 10.74). And Rome's own client and allied kingdoms
//   on the border of the war's province, in a great war or a grave one (severity 3: a raid does not make kings choose).
// - A court chooses only while it can: it stands, a king of its own rules it, its kingdom does not fall this year (Dacia
//   in AD 106), no new king's accession waits to be told (engine/foreign.ts successions), it is not at war with Rome and
//   has not been for QUIET_MONTHS (a king just beaten chooses nothing), and it is not named in the war's own name or its
//   list of dated allies: Tigranes never "sits still" in the war of Mithridates and Tigranes, he enters it on its day.
// - A king's history (data/alliances.ts KING_HOLDS): a king Rome's arms put on his throne, or a Roman garrison keeps
//   there, does not go over (Ptolemy XII, restored by Gabinius, whose men stayed in Alexandria: Caesar, Civil War
//   3.110), nor a people before the year history dates its going over (the Nabataeans, 40 BC: Dio 48.41.5); that share
//   of his chance goes to sitting still.
// - A court that chose as a neighbour chooses again, once, if a bond comes to bind it to the enemy in the same war
//   (Artavasdes, who offered Crassus his horsemen, married his sister to Pacorus in 53 BC: Plutarch, Crassus 19, 33).
// Bocchus weighed Jugurtha against Rome for three years (Sallust, Jugurtha 80–113); Appius Claudius waited at Antioch to
// demand that Tigranes give up Mithridates (Plutarch, Lucullus 21); Deiotarus had to answer to Caesar for having chosen
// Pompey (Cicero, For King Deiotarus).
// - Most courts choose off-screen, by the rule in faithOdds, with a world line that names what they did and why.
// - When the player is the court's Roman patron (his client king, engine/kings.ts; his guest-friend at the court,
//   foreignOf(s, id).friend; or he governs a province the court borders), the choice comes to him first as a scene, at
//   most once per war per court (fides_regum), and his answer moves the odds before the king chooses.
// - The choice: keep faith (gifts and tribute go on; attitude to Rome +5, and a patron's regard +5); sit still (no gifts
//   or tribute to any Roman while the war lasts: foreignState.ts sitsStill; attitude −5, a patron's regard −5); go over
//   (his people are at war with Rome until the war ends: foreignState.ts atWarWithRome; tribute stops; the war's enemy
//   strength rises by overStrength; attitude −25, a patron's regard −10).
// The state is in sflags: fides_<war>_<power> ('asked', then 'keep', 'still', 'over' or 'ally' for a great war's dated ally,
// whose entry is told here once), fides_<war>_<power>_nb (it chose as a neighbour), frOver_<power> and frStill_<power>
// (the war's id); all are cleared when the war ends. In flags, frWar_<power> is the last month (year × 12 + month) the
// court was at war with Rome, cleared in the first January after QUIET_MONTHS have passed.
import type { GameState, War } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { bordersIn, footingIn, POWER_DEFS, powerExists, rulerIn, seatIn } from '../data/powers';
import { HIST_BY_ID } from '../data/histwars';
import { KING_HOLDS, bindsAgainstRome, type BondDef, type KingHold } from '../data/alliances';
import { PROVINCES } from '../data/world';
import {
  allyHolds, atWarWithRome, choiceKey, foreignOf, foreignView, overKey, powersNow, rulerNow, stillKey, warEnemies,
} from './foreignState';
import { bondsOf, partnerOf } from './foreignBonds';
import { clamp, rand } from './rng';
import { log, player } from './util';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
export type Choice = 'keep' | 'still' | 'over';
type Patron = 'client' | 'friend' | 'governor';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const poss = (n: string) => (n.endsWith('s') ? `${n}'` : `${n}'s`);
const name = (id: string) => POWER_DEFS[id]?.name ?? id;
const people = (id: string) => POWER_DEFS[id]?.people ?? id;
/** "Tigranes II of Armenia", or the people when no one rules them alone */
const who = (s: GameState, id: string) => { const r = rulerNow(s, id); return r ? `${r} of ${name(id)}` : people(id); };
const verb = (s: GameState, id: string, one: string, many: string) => (rulerNow(s, id) ? one : many);
/** a queen on the throne (Cleopatra) is "she" */
const queen = (s: GameState, id: string) => { const r = POWER_DEFS[id] ? rulerIn(POWER_DEFS[id], s.year, s.month) : undefined; return !!r?.queen && r.name === rulerNow(s, id); };
const he = (s: GameState, id: string) => (queen(s, id) ? 'she' : 'he');
const his = (s: GameState, id: string) => (queen(s, id) ? 'her' : 'his');
/** the power stands this year and has not been broken or absorbed */
const standsNow = (s: GameState, id: string) => { const d = POWER_DEFS[id]; return !!d && powerExists(d, s.year) && !s.foreign?.[id]?.gone; };
/** the month as one number, year × 12 + month (as engine/courts.ts absMonth, which this module does not import) */
const monthNo = (s: GameState) => s.year * 12 + s.month;
const warKey = (pid: string) => `frWar_${pid}`;
const nbKey = (warId: string, pid: string) => `${choiceKey(warId, pid)}_nb`;

/** The rule every court chooses by: the chance it keeps faith with Rome is FAITH.base, plus its people's attitude to
 *  Rome × FAITH.attitude (a client at 50: +0.25), plus the war's progress × FAITH.progress (−100..100: ±0.25), less
 *  FAITH.kin for kin or a sworn ally of the enemy it is bound to, less FAITH.fear for each point of that enemy's might
 *  above 50 (Pontus at 80: −0.12), within FAITH.min..FAITH.max. Of the rest, OVER_SHARE go over (kin more often than
 *  Rome's own clients) and the others sit still; a king whose history holds him (KING_HOLDS) does not go over at all. */
export const FAITH = { base: 0.5, attitude: 1 / 200, progress: 1 / 400, kin: 0.2, fear: 1 / 250, min: 0.1, max: 0.9 } as const;
export const OVER_SHARE = { kin: 0.6, other: 0.15 } as const;
/** What each choice does to the court's attitude to Rome, and (only when the player is its patron) its regard for him. */
export const OUTCOME = { keep: { attitude: 5, regard: 5 }, still: { attitude: -5, regard: -5 }, over: { attitude: -25, regard: -10 } } as const;
/** The patron's answers: a letter in his own name (influence), the Senate asked to send money or a legate (an oratory
 *  check; a refusal costs dignitas), a reward in Rome promised (paid if he keeps faith; dignitas lost if he goes over). */
export const LETTER = { influence: 3, add: 0.15 } as const;
export const SENATE = { diff: 10, add: 0.3, failDignitas: -1 } as const;
export const PROMISE = { money: 5_000, add: 0.25, overDignitas: -3 } as const;
/** A court that has been at war with Rome chooses nothing in another war of Rome's for this many months after. */
export const QUIET_MONTHS = 12;

/** The war's enemy grows by this when a court goes over: an eighth of its might, 2 to 10. */
export function overStrength(s: GameState, pid: string): number {
  return clamp(Math.round((foreignView(s, pid)?.might ?? 0) / 8), 2, 10);
}

/** The bond's beginning has been told: engine/foreignBonds.ts sets fbOn_<bond> in its first year, in its turn after this
 *  module's, and a bond whose beginning is a dated line of world news (`news`) waits for that line too. Until then
 *  nothing it binds moves a court, so its consequence never comes before it in the log. */
const told = (s: GameState, b: BondDef) => b.from < s.year || (s.flags[`fbOn_${b.id}`] !== undefined && (!b.news || s.flags[`fn_${b.news}`] !== undefined));

/** The bond that binds the court to this enemy in Rome's war now, if any (data/alliances.ts `binds`, `bindsFrom`,
 *  `comes`): kin or sworn allies who fight, or the one who sends men, once the bond's line has been told. */
export function binding(s: GameState, pid: string, foe: string): BondDef | undefined {
  return bondsOf(s, pid).find((b) => partnerOf(b, pid) === foe && bindsAgainstRome(b, pid, s.year) && told(s, b));
}

/** The history that holds the court back from going over this year (data/alliances.ts KING_HOLDS), if any. */
export function holdOf(s: GameState, pid: string): KingHold | undefined {
  return KING_HOLDS.find((h) => h.power === pid && h.from <= s.year && s.year <= h.to);
}

const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hasWord = (text: string, w: string) => new RegExp(`(^|[^A-Za-z])${esc(w)}([^A-Za-z]|$)`).test(text);

/** The power is one the war itself names: in its list of dated allies (data/histwars.ts `allies`), or in its name, by
 *  its own name or its king's (the king of the war's own foe aside: "Mithridates" names Pontus, not Parthia). `foes`:
 *  the war's enemies, when the caller has them (warEnemies). */
export function namedIn(s: GameState, war: War, pid: string, foes: string[] = warEnemies(s, war)): boolean {
  if ((war.hist ? HIST_BY_ID[war.hist]?.allies : undefined)?.some((a) => a.power === pid)) return true;
  const d = POWER_DEFS[pid];
  if (!d) return false;
  if (hasWord(war.name, d.name)) return true;
  const king = rulerNow(s, pid)?.split(' ')[0];
  const main = foes[0];
  const mainKing = main && main !== pid ? rulerNow(s, main)?.split(' ')[0] : undefined;
  return !!king && king !== mainKing && hasWord(war.name, king);
}

/** The court can choose now: it stands and a king of its own rules it; its kingdom does not fall this year (its last
 *  year in data/powers*.ts); no new king's accession waits to be told (a king dead, his heir not yet heard of); and it
 *  is not at war with Rome, nor has been for QUIET_MONTHS (flags frWar_<power>, kept each month by fidesRegumMonthly). */
export function canChoose(s: GameState, pid: string): boolean {
  const d = POWER_DEFS[pid];
  const r = rulerNow(s, pid);
  if (!d || !standsNow(s, pid) || !r) return false;
  if (d.to !== undefined && s.year >= d.to) return false;
  const seen = s.foreign?.[pid]?.rulerSeen;
  if (seen !== undefined && seen !== r) return false;
  if (atWarWithRome(s, pid)) return false;
  const last = s.flags[warKey(pid)];
  return last === undefined || monthNo(s) - last > QUIET_MONTHS;
}

/** A court caught by Rome's war: the court, the enemy it is tied to (or the war's own foe), and whether a bond binds it
 *  to that enemy (kin or a sworn ally; false for a neighbour of the war). */
export interface Caught { pid: string; foe: string; kin: boolean }

/** The courts a war catches now (see the head of this file). */
export function caught(s: GameState, war: War): Caught[] {
  const foes = warEnemies(s, war);
  if (!foes.length) return [];
  const out: Caught[] = [];
  for (const d of powersNow(s)) {
    if (foes.includes(d.id)) continue;
    const bound = foes.find((f) => !!binding(s, d.id, f));
    const border = !bound && (!!war.hist || war.severity >= 3) && bordersIn(d, s.year).includes(war.province) && ['client', 'ally'].includes(footingIn(d, s.year));
    if ((!bound && !border) || !canChoose(s, d.id) || namedIn(s, war, d.id, foes)) continue;
    out.push(bound ? { pid: d.id, foe: bound, kin: true } : { pid: d.id, foe: foes[0], kin: false });
  }
  return out;
}

/** The player is the court's Roman patron: its king is his client, his guest-friend lives there, or he governs a
 *  province it borders. */
export function patronOf(s: GameState, pid: string): Patron | undefined {
  const pc = player(s);
  if (!pc?.alive || pc.exiled || s.player.soldier || !POWER_DEFS[pid]) return undefined; // kings do not ask a man in the ranks
  if (s.sflags.kingClient && s.sflags.kingPid === pid) return 'client';
  if (s.foreign?.[pid]?.friend) return 'friend';
  const cmd = s.player.command;
  if (cmd && bordersIn(POWER_DEFS[pid], s.year).includes(cmd.province)) return 'governor';
  return undefined;
}

/** The odds of the three choices, with `add` added to the chance of keeping faith (the patron's answer). */
export function faithOdds(s: GameState, war: War | undefined, pid: string, foe: string, kin: boolean, add = 0): { keep: number; still: number; over: number } {
  const att = foreignView(s, pid)?.attitude ?? 0;
  const fear = Math.max(0, (foreignView(s, foe)?.might ?? 50) - 50) * FAITH.fear;
  const base = FAITH.base + att * FAITH.attitude + (war?.progress ?? 0) * FAITH.progress - (kin ? FAITH.kin : 0) - fear;
  const keep = clamp(base + add, FAITH.min, FAITH.max);
  const over = holdOf(s, pid) ? 0 : (1 - keep) * (kin ? OVER_SHARE.kin : OVER_SHARE.other);
  return { keep, still: 1 - keep - over, over };
}
const oddsLine = (o: { keep: number; still: number; over: number }, p = 'he') => `${p} keeps faith ${pct(o.keep)}, sits still ${pct(o.still)}, goes over ${pct(o.over)}`;

/** Why the court chose as it did, for its line. */
function why(s: GameState, war: War, c: Caught, choice: Choice): string {
  const att = foreignView(s, c.pid)?.attitude ?? 0;
  const b = c.kin ? binding(s, c.pid, c.foe) : undefined;
  const tie = b ? `${b.kind === 'kin' ? 'kin to' : 'the sworn ally of'} ${who(s, c.foe)}` : '';
  const p = he(s, c.pid);
  const h = holdOf(s, c.pid);
  if (choice === 'keep') return h ? h.why : att >= 30 ? `${people(c.pid)} are friends of the Roman people${tie ? `, though ${p} is ${tie}` : ''}` : war.progress > 20 ? 'the legions have the better of the war' : `${p} will not stake ${his(s, c.pid)} throne against Rome`;
  if (choice === 'over') return tie ? `${p} is ${tie}` : war.progress < -20 ? 'Rome\'s war goes badly' : `${p} fears ${who(s, c.foe)} more than Rome`;
  return tie ? `${p} is ${tie}, and will not fight ${rulerNow(s, c.foe) ? (queen(s, c.foe) ? 'her' : 'him') : 'them'}` : `${p} waits to see who wins`;
}

/** Move the court's attitude to Rome; the words, with the change that really happened. */
function attitude(s: GameState, pid: string, d: number): string {
  const f = foreignOf(s, pid);
  const a0 = f.attitude;
  f.attitude = clamp(a0 + d, -100, 100);
  return `${poss(name(pid))} attitude to Rome ${sg(f.attitude - a0)} (now ${num(f.attitude)})`;
}
/** Move the court's regard for you; the words, with the change that really happened. */
function regard(s: GameState, pid: string, d: number): string {
  const f = foreignOf(s, pid);
  const y0 = f.you ?? 0;
  f.you = clamp(y0 + d, -100, 100);
  return `${poss(name(pid))} regard for you ${sg(f.you - y0)} (now ${num(f.you)})`;
}

/** The court's choice takes effect: the state it leaves, and the words that tell it (with numbers). `patron`: the regard
 *  for you moves too. Returns the sentence (without a leading capital fix). */
export function applyChoice(s: GameState, war: War, c: Caught, choice: Choice, patron: boolean): string {
  s.sflags[choiceKey(war.id, c.pid)] = choice;
  // a neighbour that kept faith or sat still chooses again if a bond comes to bind it to the enemy in this war
  if (!c.kin && choice !== 'over') s.sflags[nbKey(war.id, c.pid)] = '1';
  else delete s.sflags[nbKey(war.id, c.pid)];
  const o = OUTCOME[choice];
  const r = patron ? regard(s, c.pid, o.regard) : '';
  const head = cap(who(s, c.pid));
  if (choice === 'keep') {
    if (s.sflags[stillKey(c.pid)] === war.id) delete s.sflags[stillKey(c.pid)];
    return fx.join(`${head} ${verb(s, c.pid, 'keeps', 'keep')} faith with Rome in the war with ${war.name}: ${why(s, war, c, choice)}. Gifts and tribute to Rome's friends go on as before`, attitude(s, c.pid, o.attitude), r);
  }
  if (choice === 'still') {
    s.sflags[stillKey(c.pid)] = war.id;
    return fx.join(`${head} ${verb(s, c.pid, 'sits', 'sit')} still in Rome's war with ${war.name}: ${why(s, war, c, choice)}. No gifts or tribute come from ${his(s, c.pid)} court to any Roman while the war lasts`, attitude(s, c.pid, o.attitude), r);
  }
  s.sflags[overKey(c.pid)] = war.id;
  delete s.sflags[stillKey(c.pid)];
  const e0 = war.enemyStrength;
  war.enemyStrength = clamp(e0 + overStrength(s, c.pid), 0, 100);
  return fx.join(`${head} ${verb(s, c.pid, 'goes', 'go')} over to ${who(s, c.foe)} against Rome: ${why(s, war, c, choice)}. ${cap(people(c.pid))} are at war with Rome until the war with ${war.name} ends, and send no gifts or tribute; the enemy's strength ${sg(war.enemyStrength - e0)} (now ${war.enemyStrength})`, attitude(s, c.pid, o.attitude), r);
}

/** Draw the court's choice from its odds (one roll). */
export function drawChoice(s: GameState, o: { keep: number; over: number }): Choice {
  const x = rand(s);
  return x < o.keep ? 'keep' : x < o.keep + o.over ? 'over' : 'still';
}

const burning = (s: GameState, warId: string) => s.world.wars.find((w) => w.id === warId);

/** A great war's dated ally comes in (data/histwars.ts `allies`): told once, as world news. */
function tellAllies(s: GameState, war: War): void {
  const def = war.hist ? HIST_BY_ID[war.hist] : undefined;
  for (const a of def?.allies ?? []) {
    const k = choiceKey(war.id, a.power);
    if (s.sflags[k] === 'ally' || !allyHolds(s, war, a)) continue;
    const wasTold = s.sflags[k] === 'over'; // its king went over already, with his own line
    s.sflags[k] = 'ally';
    delete s.sflags[stillKey(a.power)];
    if (!wasTold && a.how) log(s, a.how, 'world');
  }
}

/** Sweep the keys of wars that have ended, and the months at war that no longer keep a court quiet. */
function sweep(s: GameState): void {
  const live = new Set(s.world.wars.map((w) => w.id));
  for (const [k, v] of Object.entries(s.sflags)) {
    if ((k.startsWith('frOver_') || k.startsWith('frStill_')) && !live.has(v)) delete s.sflags[k];
    else if (k.startsWith('fides_') && ![...live].some((w) => k.startsWith(`fides_${w}_`))) delete s.sflags[k];
  }
  for (const [k, v] of Object.entries(s.flags)) if (k.startsWith('frWar_') && monthNo(s) - v > QUIET_MONTHS) delete s.flags[k];
}

/** Each month (from engine/foreignWars.ts, before the bonds and the January wars): the courts at war with Rome are
 *  marked, great wars' dated allies come in, caught courts choose (or their patron hears them first), and the keys of
 *  ended wars are swept. */
export function fidesRegumMonthly(s: GameState): void {
  if (s.gameOver) return;
  if (s.month === 0) sweep(s);
  const m = monthNo(s);
  for (const d of powersNow(s)) if (atWarWithRome(s, d.id)) s.flags[warKey(d.id)] = m;
  let scene = s.pending.some((p) => p.eventId === 'fides_regum');
  for (const war of s.world.wars) {
    tellAllies(s, war);
    for (const c of caught(s, war)) {
      const k = choiceKey(war.id, c.pid);
      const was = s.sflags[k];
      if (was === 'over' || was === 'ally') continue;
      // once per war, unless it chose as a neighbour and a bond binds it to the enemy now
      if ((was === 'keep' || was === 'still') && !(c.kin && s.sflags[nbKey(war.id, c.pid)] === '1')) continue;
      const waiting = was === 'asked' && s.pending.some((p) => p.eventId === 'fides_regum' && p.ctx.war === war.id && p.ctx.pid === c.pid);
      if (waiting) continue;
      const kind = was === 'asked' ? undefined : patronOf(s, c.pid);
      if (kind) {
        if (scene || s.pending.length >= 2) continue; // one such letter at a time, into a queue that is not full: the court waits a month for its patron
        s.sflags[k] = 'asked';
        const ctx: Ctx = { war: war.id, pid: c.pid, foe: c.foe, kin: c.kin ? 1 : 0, kind };
        ctx.o = rollOpening(s, 'fides_regum', OPENINGS, ctx);
        s.pending.push({ eventId: 'fides_regum', ctx });
        scene = true;
        continue;
      }
      // off-screen, or a patron's letter that never reached him (the scene lapsed): the court chooses by the rule
      log(s, applyChoice(s, war, c, drawChoice(s, faithOdds(s, war, c.pid, c.foe, c.kin)), false), 'world');
    }
  }
}

// —— the scene: the court's choice comes to its Roman patron first ——
const W = (s: GameState, c: Ctx) => burning(s, String(c.war));
const P = (c: Ctx) => String(c.pid ?? '');
const F = (c: Ctx) => String(c.foe ?? '');
const K = (c: Ctx) => Number(c.kin) === 1;
const C = (c: Ctx): Caught => ({ pid: P(c), foe: F(c), kin: K(c) });
const king = (s: GameState, c: Ctx) => rulerNow(s, P(c)) ?? `the ruler of ${name(P(c))}`;
const heC = (s: GameState, c: Ctx) => he(s, P(c));
const hisC = (s: GameState, c: Ctx) => his(s, P(c));
const himC = (s: GameState, c: Ctx) => (heC(s, c) === 'she' ? 'her' : 'him');
const title = (s: GameState, c: Ctx) => (queen(s, P(c)) ? 'queen' : 'king');
const capital = (s: GameState, c: Ctx) => { const d = POWER_DEFS[P(c)]; return d ? seatIn(d, s.year).name : name(P(c)); };
const odds = (s: GameState, c: Ctx, add = 0) => faithOdds(s, W(s, c), P(c), F(c), K(c), add);
const warName = (s: GameState, c: Ctx) => W(s, c)?.name ?? 'Rome\'s enemy';
const provName = (s: GameState) => { const p = s.player.command?.province; return (p && PROVINCES[p]?.name) || 'your province'; };

/** What each of the king's choices brings, told once in the letter (the answers' hints carry only their own odds and
 *  costs): his gifts, his court's regard for you and its attitude to Rome; or why he will not go over (KING_HOLDS). */
function stakes(s: GameState, c: Ctx): string {
  const p = heC(s, c), q = hisC(s, c);
  const gifts = String(c.kind) === 'client' ? `${q} gifts to you each January go on (${q} court's` : `${q} court's gifts to Rome's friends go on (its`;
  const n = P(c) && POWER_DEFS[P(c)] ? overStrength(s, P(c)) : 2;
  const h = P(c) ? holdOf(s, P(c)) : undefined;
  const over = h ? `${cap(p)} will not go over: ${h.why}.` : `If ${p} goes over, ${q} people are at war with Rome until the war ends and the enemy's strength ${sg(n)} (regard ${sg(OUTCOME.over.regard)}, attitude ${sg(OUTCOME.over.attitude)}).`;
  return `If ${p} keeps faith, ${gifts} regard for you ${sg(OUTCOME.keep.regard)}, its attitude to Rome ${sg(OUTCOME.keep.attitude)}). If ${p} sits still, nothing comes from ${himC(s, c)} while the war lasts (regard ${sg(OUTCOME.still.regard)}, attitude ${sg(OUTCOME.still.attitude)}). ${over}`;
}

const OPENINGS: Opening[] = [
  // Bocchus' envoys to Marius and then to Sulla (Sallust, Jugurtha 102–104)
  { text: (s, c) => `Five envoys of ${king(s, c)} come to you, the first men of ${hisC(s, c)} court. Their ${queen(s, P(c)) ? 'mistress' : 'master'} has had envoys from ${who(s, F(c))} as well, with gold and the promise of a share of what is taken from Rome, and ${heC(s, c)} would know from you, ${hisC(s, c)} friend among the Romans, what Rome gives a ${title(s, c)} who keeps faith in the war with ${warName(s, c)}.` },
  // Appius Claudius kept waiting at Antioch to demand Mithridates of Tigranes (Plutarch, Lucullus 21)
  { ok: (s, c) => Number(c.kin) === 1 && binding(s, P(c), F(c))?.kind === 'kin', text: (s, c) => `A letter comes from ${capital(s, c)}. ${cap(who(s, F(c)))}, kin of its king, has asked him for men, and a Roman envoy who came to ask the opposite was kept waiting for days among the king's servants before he was heard. ${cap(king(s, c))} has given neither of them an answer yet: he writes to you first.` },
  // Deiotarus, who had to answer to Caesar for having chosen Pompey (Cicero, For King Deiotarus 10–14)
  { ok: (_s, c) => String(c.kind) === 'client', text: (s, c) => `King ${king(s, c)} writes to you in his own hand, as a client to his patron. Rome is at war with ${who(s, F(c))}, whose armies are not far from his frontier. He has kept faith with the Roman people all his life, he says, and he asks what it will be worth to him this time, if he chooses wrongly and Rome loses.` },
  { ok: (_s, c) => String(c.kind) === 'governor', text: (s, c) => `A rider comes in from the frontier of ${provName(s)}: ${king(s, c)}, the ${title(s, c)} beyond it, has had envoys of ${who(s, F(c))} at ${hisC(s, c)} court for a month. ${cap(hisC(s, c))} officers let it be known that ${heC(s, c)} waits to hear from the Roman governor before ${heC(s, c)} answers them.` },
  { ok: (s, c) => String(c.kind) === 'friend' && !!s.foreign?.[P(c)]?.friend, text: (s, c) => `Your guest-friend ${s.foreign?.[P(c)]?.friend ?? ''} writes from ${capital(s, c)}: ${who(s, F(c))} has asked the ${title(s, c)} for men and passage, and the court is divided. ${cap(king(s, c))} will hear a letter from you, he says, before ${heC(s, c)} decides.` },
];

/** The king chooses, with the odds the patron's answer gave him; the line that tells it (and the patron's own costs). */
function resolve(s: GameState, c: Ctx, add: number, extra: (ch: Choice) => string): string {
  const w = W(s, c);
  if (!w) return `The war is over before ${heC(s, c)} chooses.`;
  const ch = drawChoice(s, faithOdds(s, w, P(c), F(c), K(c), add));
  return fx.join(applyChoice(s, w, C(c), ch, true), extra(ch));
}

const fides: EventDef = {
  id: 'fides_regum', image: '👑',
  title: (_s, c) => `Envoys from ${name(P(c))}`,
  // the war must still burn, its answer still be waited for, and the court still be caught and able to choose (it
  // stands, its king lives and its kingdom does not fall this year, it is at peace with Rome: caught, canChoose)
  valid: (s, c) => { const w = W(s, c); return !!w && s.sflags[choiceKey(w.id, P(c))] === 'asked' && !!player(s)?.alive && caught(s, w).some((x) => x.pid === P(c)); },
  text: (s, c) => `${openingText(OPENINGS, s, c)}\n\nLeft to ${heC(s, c) === 'she' ? 'herself' : 'himself'}, ${oddsLine(odds(s, c), heC(s, c))}. ${stakes(s, c)}`,
  options: [
    {
      label: 'Write to him in your own name.',
      labelFn: (s, c) => `Write to ${himC(s, c)} in your own name.`,
      hint: (s, c) => `Influence −${LETTER.influence}: ${oddsLine(odds(s, c, LETTER.add), heC(s, c))}.`,
      blocked: (s) => (s.player.influence < LETTER.influence ? `You need ${LETTER.influence} influence.` : null),
      effect: (s, c) => {
        const cost = fx.influence(s, -LETTER.influence);
        return fx.join(`You write to ${king(s, c)} in your own name: Rome remembers its friends, and so do you.`, cost, resolve(s, c, LETTER.add, () => ''));
      },
    },
    {
      label: 'Ask the Senate to send money or a legate.',
      hint: (s, c) => `Oratory check ${pct(fx.checkChance(s, 'oratory', SENATE.diff))}: if the House sends a legate with money, ${oddsLine(odds(s, c, SENATE.add), heC(s, c))}; if it refuses, Dignitas ${sg(SENATE.failDignitas)}, and ${oddsLine(odds(s, c), heC(s, c))}.`,
      blocked: (s) => (s.era !== 'republic' && s.era !== 'crisis' ? 'Caesar, not the Senate, sends legates to kings now.' : player(s)?.senator ? null : 'Only a senator can move the House.'),
      effect: (s, c) => {
        if (fx.roll(s, fx.checkChance(s, 'oratory', SENATE.diff))) return fx.join('You move the House, and it votes a legate to go to the king with money and the Senate\'s thanks.', resolve(s, c, SENATE.add, () => ''));
        return fx.join('The House hears you out and votes nothing: Rome does not pay kings to keep their oaths.', fx.dignitas(s, SENATE.failDignitas), resolve(s, c, 0, () => ''));
      },
    },
    {
      label: 'Promise him a reward in Rome.',
      labelFn: (s, c) => `Promise ${himC(s, c)} a reward in Rome.`,
      hint: (s, c) => {
        const o = odds(s, c, PROMISE.add);
        return `${cap(oddsLine(o, heC(s, c)))}. If ${heC(s, c)} keeps faith you pay the reward, −${PROMISE.money.toLocaleString('en-US')} denarii${o.over > 0 ? `; if ${heC(s, c)} goes over, Dignitas ${sg(PROMISE.overDignitas)} for vouching for ${himC(s, c)}` : ''}.`;
      },
      blocked: (s) => (s.player.money < PROMISE.money ? `You need ${PROMISE.money.toLocaleString('en-US')} denarii.` : null),
      effect: (s, c) => fx.join(`You promise ${king(s, c)} a statue on the Capitol, the title of friend and ally of the Roman people, and a gift from your own purse.`,
        resolve(s, c, PROMISE.add, (ch) => (ch === 'keep' ? fx.join('You keep your word', fx.money(s, -PROMISE.money)) : ch === 'over' ? fx.join(`The House remembers who vouched for ${himC(s, c)}`, fx.dignitas(s, PROMISE.overDignitas)) : ''))),
    },
    {
      label: 'Leave him to choose.',
      labelFn: (s, c) => `Leave ${himC(s, c)} to choose.`,
      hint: (s, c) => `${cap(oddsLine(odds(s, c), heC(s, c)))}. It costs you nothing.`,
      effect: (s, c) => fx.join('You send the envoys home with courtesy and nothing else.', resolve(s, c, 0, () => '')),
    },
  ],
};

Object.assign(EVENTS, { fides_regum: fides });
