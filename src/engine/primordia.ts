// The first months of a life (R575). Every life used to open with the same year: the February runners, a great man to follow,
// the Great Mother's week, the letter of the friend abroad and his nephew at the door, what the mother wished for. Now a house
// draws two or three of these for its first eighteen months, and the rest come in later years; and two threads of its own
// birth come first (data/primordia.ts and the two after it): a scene at once, one in the spring of it, and what came of each
// before two years are out.
//
// What is drawn depends on the birth, the year and the seed of the game, and not on its dice: nothing here calls rand but the
// odds of a choice. What the player's earlier games opened with (GameState.heard, kept by the page) goes to the end of the row.
import type { Background, GameState, Person } from './types';
import { DOMI, type PrimPart, type PrimT, type PrimThread } from '../data/primordia';
import { URBS } from '../data/primordiaUrbs';
import { CASTRA } from '../data/primordiaCastra';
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
/** The first scene of the second thread, and what comes of either, in months. */
const SECOND = 4, RETURN = 6;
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
const FEASTS: ReadonlySet<Common> = new Set(['februa', 'megalesia', 'saturnalia']);
/** The freedman's first year, but for the oath, the one he left behind, and the day it is a year. */
export const LIB_YEAR = ['lib_cena', 'lib_negotium', 'lib_balneum', 'lib_tessera', 'lib_sepulcrum', 'lib_iuvenis'] as const;
/** The recruit's (data/novicius.ts): the salt, the watch and the two lines are one story. */
export const TIRO_YEAR = ['march', 'tent', 'pay', 'theft', 'river', 'corn', 'winter', 'novus'] as const;
/** These may come in his second year or his third; the others are a new man's, and keep for another life. */
const NOT_ONLY_NEW: ReadonlySet<string> = new Set(['theft', 'river']);
const NEVER = 9999;
/** What comes to a birth or a place by itself, one thing at a time, and how many lives in a hundred open with it: the yoke
 *  sent from the farm and the man with the belt in the ranks, the vows and the crossroads of the first January, the man on
 *  the corner and the girl from the street. */
const TOSSED: readonly (readonly [string, number])[] = [['mule', 0.35], ['yoke', 0.35], ['vows', 0.4], ['compitalia', 0.5], ['hum_patronus', 0.4], ['hum_sponsa', 0.4]];
const inRanks = (s: GameState): boolean => !!s.player.soldier;

function putOffTheRest(s: GameState): void {
  const hold: string[] = [];
  const later = (rest: readonly string[], step: number, never: (k: string) => boolean = () => false) => rest.forEach((k, i) => hold.push(`${k}:${never(k) ? NEVER : OPENING + i * step + Math.floor(lot(s, `${k} later`) * 4)}`));
  const lean = LEAN[s.sflags.background as Background] ?? {};
  if (inRanks(s)) {
    // the friend abroad finds one recruit in three; the camp has the rest of the year
    if (lot(s, 'tie') > 1 / 3) later(['tie'], 0);
    let n = 0;
    const r = drawn(s, TIRO_YEAR, () => 1, TIRO_YEAR, 'primTiro', (row) => { let k = 0; while (k < row.length && n < 3) n += row[k++] === 'theft' ? 3 : 1; return k; });
    later(r.row.slice(r.n), 3, (k) => !NOT_ONLY_NEW.has(k));
  } else if (isWard(s)) {
    const r = drawn(s, COMMON, (k) => (FEASTS.has(k) ? 1 : 0), COMMON, 'primWard', () => 1);
    later(r.row.slice(r.n), 8);
  } else {
    const r = drawn(s, COMMON, (k) => (FEASTS.has(k) && isChristian(s) ? 0 : lean[k] ?? 0), COMMON, 'primCommon', () => (lot(s, 'how many') < 0.4 ? 3 : 2));
    later(r.row.slice(r.n), 6);
    if (s.sflags.background === 'libertus') { const l = drawn(s, LIB_YEAR, () => 1, LIB_YEAR, 'primLib', () => 2); later(l.row.slice(l.n), 2); }
  }
  for (const [k, p] of TOSSED) if (lot(s, `${k} at all`) >= p) later([k], 0);
  s.sflags.primHold = hold.join('|');
}

// ——— what only this birth can open with ———
const who = (s: GameState, k: PrimThread['needs']): Person | undefined => {
  const id = k === 'mother' ? player(s).motherId : k === 'father' ? s.sflags.heirFather ?? player(s).fatherId : k === 'patron' ? s.sflags.libPatron : undefined;
  const p = s.people[id ?? ''];
  return p?.alive && !p.exiled ? p : undefined;
};
const fits = (s: GameState, t: PrimThread): boolean => t.births.includes(s.sflags.background as Background) && (!t.years || (s.year >= t.years[0] && s.year <= t.years[1]))
  && (!t.christian || isChristian(s)) && (!t.needs || !!who(s, t.needs));

/** One thread as it stands: "o" is still to open, "r" waits for what comes of it; the month it is due; what he chose. */
interface Strand { id: string; step: 'o' | 'r'; due: number; did: string }
const strands = (s: GameState): Strand[] => (s.sflags.prim ?? '').split('|').filter(Boolean).map((x) => { const [id, step, due, did] = x.split(':'); return { id, step: step as 'o' | 'r', due: Number(due), did: did ?? '' }; });
const keep = (s: GameState, l: Strand[]): void => { if (l.length) s.sflags.prim = l.map((x) => [x.id, x.step, x.due, x.did].join(':')).join('|'); else delete s.sflags.prim; };

function drawThreads(s: GameState): void {
  if (isWard(s) || age(s, player(s)) < 16) return;
  const ids = PRIMORDIA.map((t) => t.id), own = PRIMORDIA.filter((t) => fits(s, t));
  // a house of the church has one of the church's; no house has two
  const pick = (list: PrimThread[], n: number) => { const r = drawn(s, list.map((t) => t.id), () => 1, ids, list[0]?.christian ? 'primChurch' : 'primOwn', (row) => Math.min(n, row.length)); return r.row.slice(0, r.n); };
  const church = pick(own.filter((t) => t.christian), 1), birth = pick(own.filter((t) => !t.christian), 2 - church.length);
  const row = lot(s, 'which first') < 0.5 ? [...church, ...birth] : [...birth, ...church];
  keep(s, row.map((id, i) => ({ id, step: 'o', due: i ? SECOND + Math.floor(lot(s, 'second') * 4) : 0, did: '' })));
}

function toldTo(s: GameState, did: string): PrimT {
  const sol = s.player.soldier, n = sol ? nickOf(sol.comrades[0] ?? comrade(s)) : '', o = sol ? nickOf(sol.comrades[1] ?? sol.comrades[0] ?? comrade(s)) : '';
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1), a = age(s, player(s));
  return {
    n, N: cap(n), o, O: cap(o), did, odds: (st, dc) => fx.checkChance(s, st, dc),
    fell: s.year < -200 ? 'at Drepana' : s.year < -120 ? 'at Cannae' : s.year < 0 ? 'at Numantia' : 'on the Rhine',
    years: a < 26 ? 'Twenty or a little over' : a < 36 ? 'About thirty' : 'About forty',
  };
}
/** The camp's are the recruit's (engine/novicius.ts), and are named with them. */
export const primId = (t: PrimThread, step: 'o' | 'r'): string => `${CASTRA.includes(t) ? 'novicius' : 'prim'}_${t.id}${step === 'r' ? '_2' : ''}`;
const here = (s: GameState, t: PrimThread): boolean => !s.gameOver && !player(s).exiled && !isCaptive(s) && (CASTRA.includes(t) ? inRanks(s) : s.player.inRome && !inRanks(s)) && (!t.needs || !!who(s, t.needs));

for (const t of PRIMORDIA) for (const step of ['o', 'r'] as const) {
  const part: PrimPart = step === 'o' ? t.first : t.then, id = primId(t, step);
  EVENTS[id] = told({ id, image: part.image, title: () => part.title, valid: (s) => here(s, t) && strands(s).some((x) => x.id === t.id && x.step === step) }, {
    acts: 1,
    who: (s) => who(s, t.who),
    beat: (s) => part.beat(toldTo(s, step === 'o' ? '' : strands(s).find((x) => x.id === t.id)?.did ?? '')),
    then: (s, _c, i, x, _out, ok) => {
      const rest = strands(s).filter((y) => y.id !== t.id);
      if (step === 'o') rest.push({ id: t.id, step: 'r', due: now(s) + RETURN + Math.floor(lot(s, `${t.id} after`) * 5), did: `${x.k ?? i}${x.p === undefined ? '' : ok ? '+' : '-'}` });
      keep(s, rest);
    },
  });
}

// a man with nothing to give has said that he can do nothing (engine/lastAnswer.ts): that is an end of it
answered.push((s, id, opt) => {
  const t = opt >= 3 && s.sflags.prim ? PRIMORDIA.find((x) => primId(x, 'o') === id || primId(x, 'r') === id) : undefined;
  if (t) keep(s, strands(s).filter((x) => x.id !== t.id));
});

/** When the first month of the first life is played of the first life: what it opens with, and what it keeps for later. */
export function primordiaBegin(s: GameState): void {
  if (now(s) !== 0 || s.player.generation !== 1 || s.sflags.primHold !== undefined || s.gameOver) return;
  putOffTheRest(s);
  drawThreads(s);
}
/** Each month, after the dated scenes and before the rest: one that is due takes a month that has nothing in it, or, when it
 *  has been kept waiting for two, comes with what there is. */
export function primordiaMonthly(s: GameState): void {
  const l = strands(s);
  if (!l.length || s.gameOver) return;
  if (l.some((x) => now(s) - x.due > LAPSED)) { keep(s, l.filter((x) => now(s) - x.due <= LAPSED)); return; }
  const next = l.filter((x) => now(s) >= x.due).sort((a, b) => a.due - b.due).find((x) => { const t = PRIMORDIA.find((y) => y.id === x.id); return !!t && here(s, t); });
  if (!next || (s.pending.length && now(s) < next.due + 2)) return;
  const id = primId(PRIMORDIA.find((y) => y.id === next.id)!, next.step);
  if (!s.pending.some((p) => p.eventId === id)) s.pending.push({ eventId: id, ctx: {} });
}
