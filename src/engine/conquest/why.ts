// "Why 45%?" (R733): a chance taken apart into what it is made of, by the same sums that made it (proelium.ts leanFor). One thing
// after another is taken away from both sides, and what the sum loses by it is the share of that thing; what is left at the end is
// the foot in the middle of the line. The shares are given as points of a hundred, from an even fight: 50 and all the shares make
// the number on the screen (tests/r733.test.ts). A thing that is new in leanFor wants a line of its own in `split`.
import type { Kind } from '../../data/conquest';
import { aidEdge, aidFor, lineEdge } from './line';
import { sally } from './orders';
import { leanFor } from './proelium';
import { chilled, oddsAt, seaSharp, watched, wooChance } from './rules';
import { twistOf } from './twists';
import { taughtLean, taughtSea } from './usus';
import { armyAt, near, other, placeOf, sideOf, worthOf, shortOf, type Army, type Conquest, type Fight, type FightKind, type Intent, type Strat, type Who } from './state';

export type Cause = 'foot' | 'horse' | 'light' | 'beasts' | 'ranks' | 'proved' | 'officer' | 'hunger' | 'wall' | 'trick' | 'ships' | 'lands' | 'fame' | 'wrong' | 'crews' | 'line' | 'road' | 'post' | /** the level: on Hard he reads you */ 'sharp' | /** what your battles have taught you (usus.ts) */ 'usus';
export interface Reason { what: Cause; /** points of a hundred, for you or against you */ pts: number; /** how many of it you have, and he */ mine?: number; his?: number; /** a name: the officer, the trick */ who?: string }
export interface Why { p: number; /** where the counting begins: an even fight, or what anybody could hope for */ from: number; l: Reason[] }

const bands = (a: Army | undefined, k: (x: Kind) => boolean): number => a?.units.filter((u) => k(u.k)).length ?? 0;
const plain = (a: Army): Army => { const { aide: _a, ...r } = a; return { ...r, chief: { name: a.chief.name, health: a.chief.health } }; };
const map = (a: Army | undefined, f: (a: Army) => Army): Army | undefined => a && f(a);
const raw = (x: Army): Army => ({ ...x, units: x.units.map(({ title: _t, ...u }) => ({ ...u, vet: 0 })) });
const footOf = (k: Kind): boolean => k === 'foot' || k === 'guard';

/** What stands behind the chance of `a`, who comes on. `me`: whose eyes it is seen with. */
function split(c: Conquest, a: Army | undefined, foe: Army | undefined, garr: number, at: string, kind: FightKind, used: readonly Strat[], hisUsed: readonly Strat[], garrA: number, me: Who, p: number, /** help on the road, and how the two lines stand to each other (line.ts), for `a` */ road = 0, lines = 0): Why {
  const l: Reason[] = [], mineIsA = (a?.side ?? other(foe?.side ?? c.me)) === me, sign = mineIsA ? 1 : -1;
  let A = a, B = foe, U = used, H = hisUsed, bare = false, sharp = true, beside = road + lines, was = leanFor(c, A, B, garr, at, kind, U, H, garrA, false, beside);
  const all = was, take = (what: Cause, more: Omit<Reason, 'what' | 'pts'> = {}) => { const now = leanFor(c, A, B, garr, at, kind, U, H, garrA, bare, beside, sharp); if (Math.abs(was - now) > 1e-9) l.push({ what, pts: (was - now) * sign, ...more }); was = now; };
  const count = (k: (x: Kind) => boolean): Pick<Reason, 'mine' | 'his'> => { const x = bands(a, k), y = bands(foe, k); return mineIsA ? { mine: x, his: y } : { mine: y, his: x }; };
  const school = taughtLean(c, a, foe, at); if (school) { l.push({ what: 'usus', pts: school * sign }); was -= school; }
  sharp = false; take('sharp'); beside = road; take('line'); beside = 0; take('road');
  U = []; take('trick', { who: used[0] }); H = []; take('trick', { who: hisUsed[0] });
  // officers first, because one of them may be good at walls
  for (const s of ['A', 'B'] as const) { const x = s === 'A' ? a : foe; if (!x) continue; const who = [x.chief, x.aide].filter((o) => o?.gift && ['foot', 'horse', 'walls'].includes(o.gift)).map((o) => o!.name)[0]; if (s === 'A') A = map(A, plain); else B = map(B, plain); take('officer', who ? { who } : {}); }
  bare = true; take('wall');
  // dug in, tired from the road, or shaken (orders.ts bearing); the bands with a name are with the old ones
  const still = (x: Army): Army => { const y = { ...x }; delete y.dug; delete y.tired; delete y.shaken; return y; }; A = map(A, still); B = map(B, still); take('post');
  A = map(A, (x) => ({ ...x, hungry: 0 })); B = map(B, (x) => ({ ...x, hungry: 0 })); take('hunger');
  A = map(A, raw); B = map(B, raw); take('proved');
  A = map(A, (x) => ({ ...x, units: x.units.map((u) => ({ ...u, men: 100 })) })); B = map(B, (x) => ({ ...x, units: x.units.map((u) => ({ ...u, men: 100 })) })); take('ranks');
  for (const k of ['light', 'beasts', 'horse'] as const) { const off = (x: Army): Army => ({ ...x, units: x.units.filter((u) => u.k !== k) }); A = map(A, off); B = map(B, off); take(k, count((x) => x === k)); }
  if (Math.abs(was) > 1e-9) { const n = count(footOf), g = mineIsA ? [garrA, garr] : [garr, garrA]; l.push({ what: 'foot', pts: was * sign, mine: n.mine! + g[0], his: n.his! + g[1] }); }
  // from the sum to points of a hundred: the slope of the straight line from even to where it stands
  const L = all * sign, k = Math.abs(L) < 1e-6 ? 25 : ((p - 0.5) * 100) / L;
  return { p, from: 50, l: l.map((r) => ({ ...r, pts: r.pts * k })).sort((x, y) => Math.abs(y.pts) - Math.abs(x.pts)) };
}
/** The ships by their number, and what a war gives to the crews of one side beside it (the raven, Agrippa). */
function seaWhy(c: Conquest, side: Who, p: number): Why {
  const crews = twistOf(c)?.sea?.(c, side) ?? 0, ships = (c.ships[side] - c.ships[other(side)]) * 0.11, sharp = seaSharp(c, side), school = taughtSea(c, side), sum = crews + ships + sharp + school, k = Math.abs(sum) < 1e-9 ? 0 : ((p - 0.5) * 100) / sum, l: Reason[] = [];
  if (ships || !crews) l.push({ what: 'ships', pts: ships * k, mine: c.ships[side], his: c.ships[other(side)] }); if (crews) l.push({ what: 'crews', pts: crews * k }); if (sharp) l.push({ what: 'sharp', pts: sharp * k }); if (school) l.push({ what: 'usus', pts: school * k });
  return { p, from: 50, l: l.sort((x, y) => Math.abs(y.pts) - Math.abs(x.pts)) };
}

/** A battle that waits. */
export function whyFight(c: Conquest, f: Fight): Why {
  if (f.kind === 'sea') return seaWhy(c, c.me, f.p);
  const me = c.armies.find((x) => x.id === f.mine), he = c.armies.find((x) => x.id === f.foe), t = c.towns[f.at];
  const road = f.kind === 'field' ? aidEdge(c, me, f.at) - aidEdge(c, he, f.at) : f.attack ? aidFor(c, me, f.at, f.kind) : -aidFor(c, he, f.at, f.kind), e = lineEdge(c, f), lines = e.reduce((n, [x, w]) => n + x * w, 0);
  return f.attack ? split(c, me, he, f.garr ?? 0, f.at, f.kind, f.used, f.hisUsed, he ? sally(c, c.me, f.at) : 0, c.me, f.p, road, lines)
    : split(c, he, me, t.owner === c.me || !me ? (me ? Math.min(2, t.garr) : t.garr) : 0, f.at, f.kind, f.hisUsed, f.used, me ? sally(c, other(c.me), f.at) : 0, c.me, f.p, -road, -lines);
}
/** A march, or a storm, as the map gives the chance of it (rules.ts oddsAt). `p` is always yours. */
export function whyAt(c: Conquest, a: Army, at: string, used: readonly Strat[] = []): Why | undefined {
  a = chilled(c, a, at); const x = oddsAt(c, a, at, used); if (x === undefined) return undefined;
  const p = a.side === c.me ? x : 1 - x, t = c.towns[at], he = armyAt(c, at, other(a.side));
  if (a.at !== at && near(c, a.at).some((n) => n.to === at && n.sea) && watched(c, a.side, at)) return seaWhy(c, c.me, p);
  if (he) return split(c, a, he, t.owner === other(a.side) ? Math.min(2, t.garr) : 0, at, 'field', used, [], sally(c, a.side, at), c.me, p, aidEdge(c, a, at) - aidEdge(c, he, at));
  const field = placeOf(c, at).rank === 'open'; return split(c, a, undefined, t.garr, at, field ? 'field' : 'siege', used, [], 0, c.me, p, aidFor(c, a, at, field ? 'field' : 'siege'));
}
/** What he means to do, with your chance in it. */
export function whyPlan(c: Conquest, i: Intent): Why | undefined {
  const a = c.armies.find((x) => x.id === i.army); if (!a || i.p === undefined) return undefined;
  const s = c.strat[a.side], kind = a.at === i.to ? 'siege' : 'field', used = s && s !== 'night' && ((s === 'ambush' && kind === 'field') || (s === 'gate' && kind === 'siege') || s === 'fresh' || s === 'omen') ? [s] : [];
  const w = whyAt(c, a, i.to, used); return w && Math.abs(w.p - i.p) < 0.005 ? w : whyAt(c, a, i.to);
}
/** The chance that those of neither side come over (rules.ts wooChance). */
export function whyWoo(c: Conquest, side: Who = c.me): Why {
  const p = wooChance(c, side), l: Reason[] = [], put = (what: Cause, pts: number, more: Partial<Reason> = {}) => { if (Math.abs(pts) > 0.01) l.push({ what, pts, ...more }); };
  const mine = worthOf(c, side), his = worthOf(c, other(side)), won = side === c.me ? c.tally.won - c.tally.lost : c.tally.lost - c.tally.won;
  put('lands', (mine - his) * 1.2, { mine, his }); put('fame', won * 4, { mine: c.tally.won, his: c.tally.lost }); put('wrong', -c.ill[side] * 25);
  // nobody is ever sure of a town, and it is never quite in vain: at either end what speaks for and against is worth that much less, and still adds up (R752)
  const sum = l.reduce((n, r) => n + r.pts, 0), k = Math.abs(sum) < 1e-9 ? 1 : (p * 100 - 40) / sum; return { p, from: 40, l: Math.abs(k - 1) < 1e-6 ? l : l.map((r) => ({ ...r, pts: r.pts * k })) };
}
/** What weighs most, for a line of advice: the heaviest thing that speaks against you, or for you. */
export const heaviest = (w: Why, against: boolean): Reason | undefined => w.l.filter((r) => (against ? r.pts <= -2 : r.pts >= 2))[0];
/** What a thing that can be bought would change: the chance of this army in the battle that lies nearest, before and after. */
export function whyBuy(c: Conquest, a: Army, b: { what: string; kind?: Kind; name?: string; strat?: Strat }): { who: string; from: Why; to: Why } | undefined {
  const spots = [a.at, ...near(c, a.at).map((n) => n.to)].filter((k) => c.towns[k].owner !== a.side && (c.towns[k].garr > 0 || armyAt(c, k, other(a.side))) || (k !== a.at && armyAt(c, k, other(a.side))));
  const at = spots.sort((x, y) => Number(!!armyAt(c, y, other(a.side))) - Number(!!armyAt(c, x, other(a.side))) || Number(c.towns[x].owner === 2) - Number(c.towns[y].owner === 2) || placeOf(c, y).worth - placeOf(c, x).worth)[0]; if (!at) return undefined;
  const he = armyAt(c, at, other(a.side)), aide = b.what === 'aide' ? sideOf(c, a.side).chiefs.find((x) => x.name === b.name) : undefined;
  const then: Army = b.what === 'band' && b.kind ? { ...a, units: [...a.units, { k: b.kind, men: 100, vet: 0 }] } : b.what === 'fill' ? { ...a, units: a.units.map((u) => ({ ...u, men: 100 })) } : aide ? { ...a, aide } : a;
  if (then === a && b.what !== 'strat') return undefined;
  const siege = !he && placeOf(c, at).rank !== 'open', used = b.strat && b.strat !== 'night' && !(b.strat === 'gate' && !siege) && !(b.strat === 'ambush' && siege) ? [b.strat] : []; if (b.what === 'strat' && !used.length) return undefined;
  // before walls that he has not reached yet, the chance is that of the day when he stands there
  const from = whyAt(c, siege ? { ...a, at } : a, at), to = whyAt(c, siege ? { ...then, at } : then, at, used); if (!from || !to || Math.abs(from.p - to.p) < 0.005) return undefined;
  return { who: he ? shortOf(he.chief.name) : `${siege ? 'the walls of ' : ''}${placeOf(c, at).name}`, from, to };
}
