// The people nearest to you live their own lives, told in a few scenes over years (review, change 4): your mother, your
// wife, a grown son, a grown daughter, the man who keeps your books, the man in the next blanket. Each has a want, a
// quarrel with you, a turning point and an end, and each scene remembers what you did in the one before.
//
// This file holds the thread and says when the next scene is due; the scenes are in suiMater.ts, suiUxor.ts,
// suiFilius.ts, suiFilia.ts, suiServus.ts and contubernales.ts, and what an old choice brings back is in echo.ts.
// A scene of a life comes in a month with nothing else in it, before any chance scene, and at most one in six months,
// those of coniunx.ts counted in; after nine months without one it may share its month with one other scene.
// No dice are thrown here. The thread moves on in the effect of the choice, never when the scene is put before you, so a
// scene that is dropped (he left Rome, a war came) comes again.
import type { GameState, Person } from './types';
import type { EventDef, EventOption } from './events';
import { isWard } from './childState';
import { steady } from './intima';
import { inWords } from './house';
import { player } from './util';

export type Ctx = Record<string, string | number>;
/** One life as far as it has been told. `w`: whose (a person, a servant, a tentmate's name); `st`: the scene that comes
 *  next, '' when it is over; `at`: the month it is due; `did`: what you chose; `n`: a name the scenes use. */
export interface LifeArc { w: string; st: string; at: number; did: string[]; n?: string; last?: Chosen }
/** What an old choice brings: the scene, the month it is due, and what it needs to know. */
export interface Echo { ev: string; at: number; ctx: Ctx; from?: Chosen }
/** What you said when it was last before you: the scene's title, your answer, and when. */
export interface Chosen { t: string; l: string; y: number; m: number }

export interface ArcDef {
  key: string;
  /** where its scenes are played */
  place: 'rome' | 'camp';
  /** whose life could begin to be told now, and with which scene */
  start: (s: GameState) => { w: string; ev: string; n?: string } | undefined;
  /** is it still true? Otherwise the thread is over */
  holds: (s: GameState, a: LifeArc) => boolean;
  /** a turn that life takes by itself (a death, a parting), read each month */
  turn?: (s: GameState, a: LifeArc) => void;
}
export const ARC_DEFS: ArcDef[] = [];

/** The secrets of the house, by thread, in the order in which the memory of other games counts them (a bit each): only add
 *  at the end. A life has at most MOST of them. The rest are in engine/arcana.ts. */
export const HOUSE_SECRETS: string[] = ['mater', 'uxor', 'filius', 'filia', 'servus'];
export const MOST = 3;
export const SHARED = new Set<string>(['arcanum']);

const now = (s: GameState) => s.stats.monthsPlayed;
export const arcOf = (s: GameState, key: string): LifeArc | undefined => s.player.arcs?.[key];
/** Did he choose this, in this life? */
export const chose = (s: GameState, key: string, ...what: string[]): boolean => what.some((x) => arcOf(s, key)?.did.includes(x));
/** Read before an answer is carried out; what it gives back, called after, writes the answer into every thread that it moved
 *  and every echo that it woke, so that the next scene can say what you did in the one before (the reader's window, and the
 *  list of what is still open). */
export function noteChoice(s: GameState): (title: string, label: string) => void {
  const had = Object.fromEntries(Object.entries(s.player.arcs ?? {}).map(([k, a]) => [k, a.did.length])), echoes = new Set(s.player.echoes ?? []), who = s.playerId, y = s.year, m = now(s);
  return (t, l) => {
    if (s.playerId !== who) return;
    for (const [k, a] of Object.entries(s.player.arcs ?? {})) if (a.did.length > (had[k] ?? 0)) a.last = { t, l, y, m };
    for (const e of s.player.echoes ?? []) if (!echoes.has(e)) e.from = { t, l, y, m };
  };
}
/** What you did when this was last before you, for the scene now open. */
export function lastChosen(s: GameState, id: string, c: Ctx): Chosen | undefined {
  if (c.fromT) return { t: String(c.fromT), l: String(c.fromL), y: Number(c.fromY), m: Number(c.fromM) };
  return Object.entries(s.player.arcs ?? {}).find(([k, a]) => a.st === id && a.last && (c.k === undefined || id !== 'arcanum' || c.k === k))?.[1].last;
}
/** "Two years ago", "last year", "earlier this year": how long since that answer. */
export function longAgo(s: GameState, c: Chosen): string {
  const n = now(s) - c.m, y = Math.round(n / 12);
  return n < 2 ? 'A little while ago' : n < 11 ? `${inWords(n)[0].toUpperCase()}${inWords(n).slice(1)} months ago` : y <= 1 ? 'A year ago' : `${inWords(y)[0].toUpperCase()}${inWords(y).slice(1)} years ago`;
}
/** The matters of the house that are not finished, oldest first: those whose next scene is still to come. */
export function unfinished(s: GameState): { w?: Person; last: Chosen }[] {
  const open = Object.entries(s.player.arcs ?? {}).filter(([k, a]) => a.st && a.last && a.at < 1e6 && ARC_DEFS.find((d) => d.key === k)?.holds(s, a)).map(([, a]) => ({ w: s.people[a.w], last: a.last! }));
  const echoes = (s.player.echoes ?? []).filter((e) => e.from).map((e) => ({ w: s.people[String(e.ctx.pid ?? '')], last: e.from! }));
  return [...open, ...echoes].sort((a, b) => a.last.m - b.last.m);
}
/** The thread moves on: what he chose, the scene that follows, and in how many months. */
export function onward(s: GameState, key: string, what: string, next: string, months: number): void {
  const a = arcOf(s, key);
  if (!a) return;
  a.did.push(what);
  a.st = next;
  a.at = now(s) + months;
}
export const finish = (s: GameState, key: string, what: string): void => onward(s, key, what, '', 0);
export function begin(s: GameState, key: string, w: string, ev: string, n?: string): LifeArc {
  tellOnce(s, key);
  return ((s.player.arcs ??= {})[key] = { w, st: ev, at: now(s), did: [], ...(n ? { n } : {}) });
}
/** This scene is the next of its thread: the `valid` of every scene of a life. */
export const due = (key: string, ev: string) => (s: GameState): boolean => { const a = arcOf(s, key), d = ARC_DEFS.find((x) => x.key === key); return !!a && a.st === ev && !!d && d.holds(s, a); };
/** The person whose life it is. */
export const whose = (s: GameState, key: string): Person | undefined => { const a = arcOf(s, key); return a ? s.people[a.w] : undefined; };

/** A house does not live the same life twice: a thread told in one generation is left alone in the next. */
function tellOnce(s: GameState, key: string): void {
  if (s.heard && HOUSE_SECRETS.includes(key)) s.heard.arcana = (s.heard.arcana ?? 0) | (1 << HOUSE_SECRETS.indexOf(key));
  const kept = (s.sflags.suiTold ?? '').split('|').filter((x) => x && !x.startsWith(`${key}:`));
  s.sflags.suiTold = [...kept, `${key}:${s.player.generation}`].join('|');
}
const toldLately = (s: GameState, key: string): boolean => { const x = (s.sflags.suiTold ?? '').split('|').find((y) => y.startsWith(`${key}:`)); return !!x && s.player.generation - Number(x.split(':')[1]) < 2; };

/** Months between two scenes of those nearest to him (the clock is shared with coniunx.ts nearScene). */
const EVERY = 6;
/** Months of a life before the first of these begins. */
const SETTLED = 8;
const placeNow = (s: GameState): 'rome' | 'camp' | undefined => (player(s).exiled || isWard(s) || s.sflags.capt ? undefined : s.player.soldier ? 'camp' : s.player.inRome && !s.player.command ? 'rome' : undefined);
const free = (s: GameState) => now(s) - (s.flags.nearAt ?? -99) >= EVERY;
/** So long without one that the next may share its month with another scene. */
const WAITED = 9;
export const keptWaiting = (s: GameState): boolean => now(s) - (s.flags.nearAt ?? 0) >= WAITED;
type Scene = { eventId: string; ctx: Ctx };
const shown = (s: GameState, eventId: string, ctx: Ctx): Scene => { s.flags.nearAt = now(s); return { eventId, ctx }; };

/** The scene of a life already begun, or what an old choice has brought: the longest due first. */
export function arcScene(s: GameState): Scene | undefined {
  const at = placeNow(s);
  for (const d of ARC_DEFS) {
    const a = arcOf(s, d.key);
    if (!a?.st) continue;
    d.turn?.(s, a);
    if (a.st && !d.holds(s, a)) a.st = '';
  }
  if (!at || !free(s)) return undefined;
  const open = ARC_DEFS.map((d) => ({ d, a: arcOf(s, d.key) })).filter((x): x is { d: ArcDef; a: LifeArc } => !!x.a?.st && x.d.place === at && x.a.at <= now(s)).sort((x, y) => x.a.at - y.a.at);
  if (open[0]) return shown(s, open[0].a.st, ctxOf(s, open[0].a));
  if (at !== 'rome') return undefined;
  const e = (s.player.echoes ?? []).filter((x) => x.at <= now(s)).sort((x, y) => x.at - y.at)[0];
  if (!e) return undefined;
  s.player.echoes = s.player.echoes!.filter((x) => x !== e);
  return shown(s, e.ev, e.from ? { ...e.ctx, fromT: e.from.t, fromL: e.from.l, fromY: e.from.y, fromM: e.from.m } : e.ctx);
}
/** Lives that share one event: its ctx says which of them, and which scene (engine/arcana.ts, tentLives.ts). */
const ctxOf = (s: GameState, a: LifeArc): Ctx => ({
  ...(s.people[a.w] ? { pid: a.w } : {}),
  ...(SHARED.has(a.st) ? { k: Object.entries(s.player.arcs ?? {}).find(([, x]) => x === a)?.[0] ?? '', n: a.did.length } : {}),
});
/** Which life is to begin: an old tentmate at the door before anything else; then the secrets of the house that no life of
 *  this player has met, in an order that is this man's own. */
function inTurn(s: GameState, defs: ArcDef[]): ArcDef[] {
  const heard = s.heard?.arcana ?? 0;
  const had = Object.keys(s.player.arcs ?? {}).filter((k) => HOUSE_SECRETS.includes(k)).length;
  const rank = (d: ArcDef): number => { const i = HOUSE_SECRETS.indexOf(d.key); return i < 0 ? -1 : (heard & (1 << i) ? 1 : 0) + steady(s.seed, s.playerId, d.key); };
  return defs.filter((d) => had < MOST || !HOUSE_SECRETS.includes(d.key)).sort((a, b) => rank(a) - rank(b));
}
/** A life that begins to be told, when nothing older is waiting. */
export function arcBegins(s: GameState): Scene | undefined {
  const at = placeNow(s);
  if (!at || !free(s) || now(s) < SETTLED) return undefined;
  // two at once are enough to keep in mind
  if (Object.values(s.player.arcs ?? {}).filter((a) => a.st).length >= 3) return undefined;
  for (const d of inTurn(s, ARC_DEFS.filter((x) => x.place === at && !arcOf(s, x.key) && !toldLately(s, x.key)))) {
    const x = d.start(s);
    if (x) return shown(s, x.ev, ctxOf(s, begin(s, d.key, x.w, x.ev, x.n)));
  }
  return undefined;
}

/** A scene of a life, with its `valid` made for it. */
export function scenes(key: string, defs: Record<string, Omit<EventDef, 'id' | 'valid'>>): Record<string, EventDef> {
  return Object.fromEntries(Object.entries(defs).map(([id, d]) => [id, { id, ...d, valid: due(key, id) }]));
}
export const needs = (cost: number): Pick<EventOption, 'blocked'> => ({ blocked: (s) => (s.player.money < cost ? `You need ${cost.toLocaleString('en-US')} denarii` : null) });
