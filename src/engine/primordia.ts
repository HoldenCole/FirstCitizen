// The first months of a life (R575). Every life used to open with the same year: the February runners, a great man to follow,
// the Great Mother's week, the letter of the friend abroad and his nephew at the door, what the mother wished for. Now a house
// draws two or three of these for its first eighteen months, and the rest come in later years; and two threads of its own
// birth come first (data/primordia.ts and the two after it): a scene at once, one in the spring of it, and what came of each
// before two years are out.
//
// Since R585 the start decides as well. Threads of its own (data/aevi.ts) come first, and a scene that any life may open with
// belongs to two, three or four of the ten starts for the first two years, and in the others comes later (OF_THE_START): a
// second game in another century is another life from the first month.
//
// What is drawn depends on the birth, the year and the seed of the game, and not on its dice: nothing here calls rand but the
// odds of a choice. What the player's earlier games opened with (GameState.heard, kept by the page) goes to the end of the row.
import { orphan } from './solusState';
import { beganInOffice } from './honosState';
import type { Background, GameState, Person } from './types';
import { scenarioOf } from '../data/scenarios';
import { DOMI, type PrimPart, type PrimT, type PrimThread } from '../data/primordia';
import { URBS } from '../data/primordiaUrbs';
import { CASTRA } from '../data/primordiaCastra';
import { LIBERA, type AevumThread } from '../data/aevi';
import { CAESARUM } from '../data/aeviCaesarum';
import { URBIS } from '../data/aeviUrbis';
import { RANKS_AEVI } from '../data/aeviCastra';
import { answered, EVENTS } from './events';
import { told } from './scenae';
import { comrade } from './soldier';
import { nickOf } from './soldierState';
import { isCaptive } from './captiveState';
import { isWard } from './childState';
import { isChristian } from './religionState';
import { age, player } from './util';
import * as fx from './effects';

export const PRIMORDIA: PrimThread[] = [...DOMI, ...URBS, ...CASTRA];
/** The months that count as the opening of a life. */
export const OPENING = 18;
/** Nothing that was put off comes before this month. */
export const HELD = 24;
export const AEVI: AevumThread[] = [...LIBERA, ...CAESARUM, ...URBIS, ...RANKS_AEVI];
/** The first scene of the first thread of his birth and of the second, and what comes of either, in months. */
const FIRST = 1, SECOND = 14, RETURN = 6;
/** A thread that could not go on for so long (he is abroad, a prisoner) is let go. */
const LAPSED = 30;
const now = (s: GameState): number => s.stats.monthsPlayed;

/** A number from 0 to 1 that belongs to this game, this birth and this word. */
function lot(s: GameState, word: string): number {
  let h = (s.seed ^ Math.imul(s.year + 1000, 0x9e3779b1)) >>> 0;
  for (const ch of `${s.sflags.background}/${word}`) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
/** The words of the list in the order this game takes them: the heavier the sooner, and those that opened another game of
 *  this player last. `take` says how many are used, and those are remembered. */
function drawn<K extends string>(s: GameState, list: readonly K[], weight: (k: K) => number, all: readonly string[], memory: string, take: (row: K[]) => number): { row: K[]; n: number } {
  const heard = s.heard?.[memory] ?? 0, old = (k: K) => (heard >> all.indexOf(k)) & 1;
  const row = list.filter((k) => weight(k) > 0).map((k) => ({ k, at: -Math.log(lot(s, k) || 1e-9) / weight(k) + 1000 * old(k) })).sort((a, b) => a.at - b.at).map((x) => x.k);
  const n = take(row), used = row.slice(0, n);
  if (s.heard && row.length) {
    const bits = used.reduce((m, k) => m | (1 << all.indexOf(k)), 0);
    s.heard[memory] = row.every((k) => (heard | bits) & (1 << all.indexOf(k))) ? bits : heard | bits;
  }
  return { row, n };
}

// ——— what any life may open with ———
/** The scenes that belong to no birth, and how readily each house opens with them. */
const COMMON = ['tie', 'februa', 'megalesia', 'saturnalia', 'near', 'tiro'] as const;
type Common = (typeof COMMON)[number];
const LEAN: Partial<Record<Background, Partial<Record<Common, number>>>> = {
  patrician: { megalesia: 3, februa: 2, tiro: 2, near: 1, saturnalia: 1, tie: 1 },
  nobilis: { tiro: 2, near: 2, tie: 1, februa: 2, saturnalia: 1, megalesia: 1 },
  novus: { tie: 2, tiro: 2, saturnalia: 2, near: 1, megalesia: 1, februa: 1 },
  plebs: { saturnalia: 2, near: 2, megalesia: 2, februa: 1, tiro: 1, tie: 1 },
  heir: { februa: 2, tiro: 2, saturnalia: 1, tie: 2, megalesia: 1, near: 1 },
  libertus: { februa: 1, saturnalia: 1, megalesia: 1, near: 1, tie: 1 },
};
/** The start (data/scenarios.ts), and those of the common scenes that it opens with sooner than with the others. */
const start = (s: GameState): string => scenarioOf(s.sflags.scenario).id;
const COMMON_OF: Record<string, readonly Common[]> = {
  hannibal: ['februa', 'saturnalia', 'tiro'], gracchi: ['tie', 'saturnalia', 'tiro', 'near'], social: ['near', 'tiro', 'februa'], catiline: ['megalesia', 'tiro', 'februa'],
  tiberius: ['saturnalia', 'near', 'tiro', 'megalesia'], nero: ['megalesia', 'februa', 'near'], trajan: ['tie', 'near', 'megalesia', 'tiro'], decius: ['near', 'februa', 'tiro'],
  diocletian: ['tiro', 'saturnalia', 'megalesia'], constantine: ['near', 'saturnalia', 'tie'],
};
/** How much sooner (the friend abroad, who has five scenes, a little less than that). */
const OWN = 60;
/** What would come to any life by chance in its first two years, and the starts in which it still may. */
export const OF_THE_START: Record<string, readonly string[]> = {
  youth_love: ['gracchi', 'catiline', 'nero'], youth_surety: ['hannibal', 'social', 'trajan'],
  informer: ['tiberius', 'nero', 'constantine'], client: ['hannibal', 'trajan', 'decius'],
  inim: ['hannibal', 'catiline', 'trajan', 'diocletian'], court: ['social', 'catiline', 'tiberius'], honorarium: ['catiline', 'trajan'],
  balneae_cenipeta: ['nero', 'trajan'], balneae_veteranus: ['tiberius', 'constantine'], balneae_fur: ['social', 'decius', 'diocletian'],
  omen: ['hannibal', 'social', 'decius'], tribules: ['gracchi', 'nero'], circus: ['catiline', 'tiberius', 'constantine'], hum_libertus: ['tiberius', 'decius'],
};
const FEASTS: ReadonlySet<Common> = new Set(['februa', 'megalesia', 'saturnalia']);
/** The freedman's first year, but for the oath, the one he left behind, and the day it is a year. */
export const LIB_YEAR = ['lib_cena', 'lib_negotium', 'lib_balneum', 'lib_tessera', 'lib_sepulcrum', 'lib_iuvenis'] as const;
/** The recruit's (data/novicius.ts): the salt, the watch and the two lines are one story. */
export const TIRO_YEAR = ['march', 'tent', 'pay', 'theft', 'river', 'corn', 'winter', 'novus'] as const;
/** These may come in his second year or his third; the others are a new man's, and keep for another life. */
const NOT_ONLY_NEW: ReadonlySet<string> = new Set(['theft', 'river']);
const NEVER = 9999;
/** The recruit's year by start, in the same way. */
const TIRO_OF: Record<string, readonly string[]> = {
  hannibal: ['march', 'corn'], gracchi: ['winter', 'river'], social: ['tent', 'pay'], catiline: ['corn', 'novus'], tiberius: ['theft', 'pay', 'river'],
  nero: ['march', 'pay'], trajan: ['river', 'novus'], decius: ['winter', 'tent'], diocletian: ['theft', 'march', 'corn'], constantine: ['pay', 'corn'],
};
/** What comes to a birth or a place by itself, one thing at a time, the starts that open with it, and in how many lives: the yoke
 *  sent from the farm and the man with the belt in the ranks, the vows and the crossroads of the first January, the man on
 *  the corner and the girl from the street. */
const TOSSED: readonly (readonly [string, number, readonly string[]])[] = [
  ['mule', 0.5, ['gracchi', 'nero', 'constantine']], ['yoke', 0.5, ['hannibal', 'social', 'trajan']], ['vows', 0.5, ['catiline', 'tiberius', 'decius']],
  ['compitalia', 0.6, ['gracchi', 'catiline', 'diocletian']], ['hum_patronus', 0.6, ['hannibal', 'nero', 'constantine']], ['hum_sponsa', 0.6, ['social', 'trajan', 'diocletian']],
];
const inRanks = (s: GameState): boolean => !!s.player.soldier;

function putOffTheRest(s: GameState): void {
  const hold: string[] = [];
  const later = (rest: readonly string[], step: number, never: (k: string) => boolean = () => false) => rest.forEach((k, i) => hold.push(`${k}:${never(k) ? NEVER : HELD + i * step + Math.floor(lot(s, `${k} later`) * 4)}`));
  const lean = LEAN[s.sflags.background as Background] ?? {}, at = start(s), own = (of: Record<string, readonly string[]>, k: string): number => (of[at]?.includes(k) ? OWN : 1);
  if (inRanks(s)) {
    // the friend abroad finds one recruit in three; the camp has the rest of the year
    if (lot(s, 'tie') > 1 / 3) later(['tie'], 0);
    let n = 0;
    const r = drawn(s, TIRO_YEAR, (k) => (TIRO_OF[at].includes(k) ? 6 : 1), TIRO_YEAR, 'primTiro', (row) => { let k = 0; while (k < row.length && n < 3) n += row[k++] === 'theft' ? 3 : 1; return k; });
    later(r.row.slice(r.n), 3, (k) => !NOT_ONLY_NEW.has(k));
  } else if (isWard(s)) {
    const r = drawn(s, COMMON, (k) => (FEASTS.has(k) ? own(COMMON_OF, k) : 0), COMMON, 'primWard', () => 1);
    later(r.row.slice(r.n), 8);
  } else {
    const r = drawn(s, COMMON, (k) => (FEASTS.has(k) && isChristian(s) ? 0 : !lean[k] ? 0 : COMMON_OF[at].includes(k) ? OWN * (k === 'tie' ? 0.5 : 1) : lean[k]!), COMMON, 'primCommon', () => (lot(s, 'how many') < 0.15 ? 3 : 2));
    later(r.row.slice(r.n), 6);
    if (s.sflags.background === 'libertus') { const l = drawn(s, LIB_YEAR, () => 1, LIB_YEAR, 'primLib', () => 2); later(l.row.slice(l.n), 2); }
  }
  for (const [k, p, of] of TOSSED) if (!of.includes(at) || lot(s, `${k} at all`) >= p) later([k], 0);
  // and of those that may come here a life is spared one in three; they are spread over the two years after that
  for (const [k, of] of Object.entries(OF_THE_START)) if (!of.includes(at) || lot(s, `${k} at all`) > 2 / 3) hold.push(`${k}:${HELD + Math.floor(lot(s, `${k} later`) * 24)}`);
  s.sflags.primHold = hold.join('|');
}

// ——— what only this birth can open with ———
const who = (s: GameState, k: PrimThread['needs']): Person | undefined => {
  const id = k === 'mother' ? player(s).motherId : k === 'father' ? s.sflags.heirFather ?? player(s).fatherId : k === 'patron' ? s.sflags.libPatron : undefined;
  const p = s.people[id ?? ''];
  return p?.alive && !p.exiled ? p : undefined;
};
const fits = (s: GameState, t: PrimThread): boolean => t.births.includes(s.sflags.background as Background) && (!t.years || (s.year >= t.years[0] && s.year <= t.years[1]))
  && (!t.christian || isChristian(s)) && !(s.sflags.patria && t.id === (s.sflags.patria === 'roma' ? 'municipes' : 'vocales')) /* no cousins from a town he does not come from (R870), and his own town has its own first question */ && (!t.needs || !!who(s, t.needs));

/** One thread as it stands: "o" is still to open, "r" waits for what comes of it; the month it is due; what he chose. */
interface Strand { id: string; step: 'o' | 'r'; due: number; did: string }
/** Those of his birth are kept in s.sflags.prim, those of the start in s.sflags.aevi. */
type Row = 'prim' | 'aevi';
const strands = (s: GameState, r: Row): Strand[] => (s.sflags[r] ?? '').split('|').filter(Boolean).map((x) => { const [id, step, due, did] = x.split(':'); return { id, step: step as 'o' | 'r', due: Number(due), did: did ?? '' }; });
const keep = (s: GameState, r: Row, l: Strand[]): void => { if (l.length) s.sflags[r] = l.map((x) => [x.id, x.step, x.due, x.did].join(':')).join('|'); else delete s.sflags[r]; };

/** Threads about a house that somebody still has: not for the man who began with nobody (R875). */
const OF_A_HOUSE = ['paries', 'verbum', 'oratiuncula', 'vocales', 'signum', 'anulus', 'dilectus', 'nomen'];
function drawThreads(s: GameState): void {
  if (isWard(s) || age(s, player(s)) < 16) return;
  const ids = PRIMORDIA.map((t) => t.id), own = PRIMORDIA.filter((t) => fits(s, t) && !(orphan(s) && OF_A_HOUSE.includes(t.id)));
  // a house of the church has one of the church's; no house has two
  const pick = (list: PrimThread[], n: number) => { const r = drawn(s, list.map((t) => t.id), () => 1, ids, list[0]?.christian ? 'primChurch' : 'primOwn', (row) => Math.min(n, row.length)); return r.row.slice(0, r.n); };
  const church = pick(own.filter((t) => t.christian), 1), birth = pick(own.filter((t) => !t.christian), 2 - church.length);
  const row = lot(s, 'which first') < 0.5 ? [...church, ...birth] : [...birth, ...church];
  keep(s, 'prim', row.map((id, i) => ({ id, step: 'o', due: i ? SECOND + Math.floor(lot(s, 'second') * 4) : FIRST, did: '' })));
}
/** Two of the start's own, or the one that there is for the ranks: those tied to its first months before the others. */
function drawAevi(s: GameState): void {
  if (isWard(s) || age(s, player(s)) < 16) return;
  const of = AEVI.filter((t) => t.start === start(s) && !(orphan(s) && t.id === 'amita')), ids = of.map((t) => t.id), own = of.filter((t) => t.births.includes(s.sflags.background as Background));
  const r = drawn(s, own.map((t) => t.id), () => 1, ids, `aevi_${start(s)}`, (row) => Math.min(2, row.length));
  const rank = (t: AevumThread) => (t.when === 'soon' ? 0 : t.when === 'late' ? 2 : 1);
  const row = r.row.slice(0, r.n).map((id) => of.find((t) => t.id === id)!).sort((a, b) => rank(a) - rank(b));
  // the ranks have only the one, and it need not be the first thing that happens in the camp
  const put = inRanks(s) && lot(s, 'which half') < 0.5 ? AFTER : 0;
  keep(s, 'aevi', row.map((t, i) => ({ id: t.id, step: 'o', due: t.when === 'late' ? LATE : !i ? (t.when === 'soon' ? 0 : put) : t.when === 'soon' ? 3 : AFTER, did: '' })));
  if (s.princepsId) s.sflags.aeviCaesar = s.princepsId;
}
/** The month in which one that keeps for the late summer is due, and the last in which one of the first months may open. */
const LATE = 7, SOON = 8;
/** …and that in which the second is due when it is tied to no season. */
const AFTER = 11;
const underHim = (s: GameState): boolean => s.princepsId === s.sflags.aeviCaesar;

function toldTo(s: GameState, did: string): PrimT {
  const sol = s.player.soldier, n = sol ? nickOf(sol.comrades[0] ?? comrade(s)) : '', o = sol ? nickOf(sol.comrades[1] ?? sol.comrades[0] ?? comrade(s)) : '';
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1), a = age(s, player(s));
  return {
    n, N: cap(n), o, O: cap(o), did, odds: (st, dc) => fx.checkChance(s, st, dc),
    fell: s.year < -200 ? 'at Drepana' : s.year < -120 ? 'at Cannae' : s.year < 0 ? 'at Numantia' : 'on the Rhine',
    years: a < 26 ? 'Twenty or a little over' : a < 36 ? 'About thirty' : 'About forty',
  };
}
const rowOf = (t: PrimThread): Row => (AEVI.includes(t as AevumThread) ? 'aevi' : 'prim');
const ALL: PrimThread[] = [...PRIMORDIA, ...AEVI];
const ofCamp = (t: PrimThread): boolean => CASTRA.includes(t) || RANKS_AEVI.includes(t as AevumThread);
/** The camp's are the recruit's (engine/novicius.ts), and are named with them. */
export const primId = (t: PrimThread, step: 'o' | 'r'): string => `${rowOf(t) === 'aevi' ? 'aevi' : CASTRA.includes(t) ? 'novicius' : 'prim'}_${t.id}${step === 'r' ? '_2' : ''}`;
const here = (s: GameState, t: PrimThread): boolean => !s.gameOver && s.princepsId !== s.playerId && !player(s).exiled && !isCaptive(s) && (ofCamp(t) ? inRanks(s) : s.player.inRome && !inRanks(s)) && (!t.needs || !!who(s, t.needs));

for (const t of ALL) for (const step of ['o', 'r'] as const) {
  const part: PrimPart = step === 'o' ? t.first : t.then, id = primId(t, step), row = rowOf(t), a = t as Partial<AevumThread>;
  EVENTS[id] = told({ id, image: part.image, title: () => part.title, valid: (s) => here(s, t) && (row === 'aevi' || t.births.includes(s.sflags.background as Background)) && strands(s, row).some((x) => x.id === t.id && x.step === step) }, {
    acts: 1,
    who: (s) => who(s, t.who),
    beat: (s) => part.beat(toldTo(s, step === 'o' ? '' : strands(s, row).find((x) => x.id === t.id)?.did ?? '')),
    then: (s, _c, i, x, _out, ok) => {
      const rest = strands(s, row).filter((y) => y.id !== t.id);
      if (step === 'o') rest.push({ id: t.id, step: 'r', due: now(s) + (a.back ?? RETURN) + Math.floor(lot(s, `${t.id} after`) * (a.when === 'soon' ? 3 : 5)), did: `${x.k ?? i}${x.p === undefined ? '' : ok ? '+' : '-'}` });
      keep(s, row, rest);
    },
  });
}

// a man with nothing to give has said that he can do nothing (engine/lastAnswer.ts): that is an end of it
answered.push((s, id, opt) => {
  const t = opt >= 3 && (s.sflags.prim || s.sflags.aevi) ? ALL.find((x) => primId(x, 'o') === id || primId(x, 'r') === id) : undefined;
  if (t) keep(s, rowOf(t), strands(s, rowOf(t)).filter((x) => x.id !== t.id));
});

/** When the first month of the first life is played: what it opens with, and what it keeps for later. */
export function primordiaBegin(s: GameState): void {
  if (now(s) !== 0 || s.player.generation !== 1 || s.sflags.primHold !== undefined || s.gameOver) return;
  // a man who begins at thirty is no recruit and has no first year of a boy's: his own year fills these months (R716)
  if (beganInOffice(s) || (s.player.soldier && s.player.soldier.enlistedYear !== s.year)) {
    const rest = (keys: readonly string[], from: number): string[] => keys.map((k, i) => `${k}:${k === 'tiro' ? NEVER : from + i * 5}`);
    s.sflags.primHold = [...rest(COMMON, HELD), ...TIRO_YEAR.map((k) => `${k}:${NEVER}`), ...rest(TOSSED.map(([k]) => k), HELD + 3), ...rest(Object.keys(OF_THE_START), HELD + 1)].join('|');
    return;
  }
  putOffTheRest(s);
  drawThreads(s);
  drawAevi(s);
}
/** Each month, after the dated scenes and before the rest: one that is due takes a month that has nothing in it, or, when it
 *  has been kept waiting for two, comes with what there is. */
export function primordiaMonthly(s: GameState): void {
  if (s.gameOver) return;
  // one of the start's that its months have gone by for is let go, and so is any that could not go on for too long
  const stale = (x: Strand): boolean => {
    const t = AEVI.find((y) => y.id === x.id);
    return now(s) - x.due > LAPSED || (x.step === 'o' && !!t && ((t.when === 'soon' && now(s) > SOON) || (!!t.over && !underHim(s))));
  };
  const ready: { x: Strand; t: PrimThread }[] = [];
  for (const r of ['aevi', 'prim'] as const) {
    const l = strands(s, r);
    if (!l.length) continue;
    const live = l.filter((x) => !stale(x));
    if (live.length < l.length) keep(s, r, live);
    for (const x of live) {
      const t = ALL.find((y) => y.id === x.id && rowOf(y) === r);
      if (t && now(s) >= x.due && here(s, t) && !(x.step === 'r' && (t as AevumThread).over && underHim(s))) ready.push({ x, t });
    }
  }
  const next = ready.sort((a, b) => a.x.due - b.x.due)[0];
  if (!next || (s.pending.length && now(s) < next.x.due + (next.x.due <= FIRST ? 1 : 2))) return;
  const id = primId(next.t, next.x.step);
  if (!s.pending.some((p) => p.eventId === id)) s.pending.push({ eventId: id, ctx: {} });
}
