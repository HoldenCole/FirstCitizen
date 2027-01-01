// Conquest: what the staff say (R736). A battle that has begun is played out some scores of times in the head of a man of
// ordinary sense, who looks at what can be seen of the enemy and gives the plain answer to it, and does not know his plan any better than you: the share of them that he wins
// is the chance that is shown, and that is rolled when the rest is left to the staff. Before the first blow the same man
// weighs the enemy, so that a siege or a sea fight begins from the odds of the map with the real garrison on the wall.
// It has dice of its own: to ask is not to move the war's.
import { ordersFor, ordersLeft, giveOrder, seesPlan, takeTurn as fieldTurn, turnsBack, type Acies, type Order } from '../acies';
import { near } from '../mens';
import { unknown } from '../consulta';
import { access, BREACH, giveMove, OWN as WALLS, STAFF as MASONS, movesFor, movesLeft, seesMine, takeTurn as siegeTurn, watched, yieldOdds, type Move, type Obsidio } from '../obsidio';
import { giveSignal, OWN as SEAS, STAFF as CAPTAINS, signalsFor, signalsLeft, takeTurn as seaTurn, type Navalia, type Signal } from '../navalia';
import { rand } from '../rng';
import type { GameState } from '../types';
import type { Level } from './state';
import type { Design } from '../consilia';

type Want<T> = [number, T];
const top = <T>(l: Want<T>[]): T[] => l.sort((x, y) => y[0] - x[0]).map((x) => x[1]);

/** What each order is worth to a man of plain sense, by what he can see of those opposite: ranks that close up are met standing or let run
 *  themselves out, men who stand easy are gone for, and gaps are left alone, for they may be a trick. */
const SEEMS: Record<string, [press: number, hold: number, give: number]> = { close: [-1.5, 5.3, 5.6], stir: [1.6, 2.2, 0.6], gaps: [-2, -3.2, -3], still: [2.2, -2.6, -3], column: [4, 3, -4], loose: [2.6, -2.2, -3], '': [0.6, 0.9, -1.5] };
/** ...but where a right answer counts for more (KEEN), men who shoot through the gaps are gone for: it pays oftener than it is a trick (R880). */
const GAPS: [number, number, number] = [1.9, -3.2, -3];
export function plainOrders(a: Acies, rough = false): Order[] {
  const want: Want<Order>[] = [], last = a.turn >= a.of, signs = a.foe.map((_e, i) => (a.mind && (seesPlan(a, i) || near(a, i)) ? a.mind.sign[i] : ''));
  a.mine.forEach((b, i) => {
    const e = a.foe[i], sign = signs[i], can = ordersFor(a, i), put = (v: number, act: Order['act'], to?: number) => { const o = can.find((x) => x.act === act && (to === undefined || x.to === to)); if (o) want.push([v, o]); };
    if (a.reserve) put(!b.up ? 12 : last ? 9 - b.nerve / 50 : b.nerve < 46 && a.turn > 1 ? 9 - b.nerve / 20 : -9, 'reserve');
    if (!b.up) return;
    if (!e.up) { for (const to of [i - 1, i + 1]) if (a.foe[to]?.up) put(9 - a.foe[to].nerve / 50, 'wheel', to); return; }
    if (rough) { put(2 + (b.nerve - e.nerve) / 60 + b.q - e.q - b.tired / 60, b.tired > 60 ? 'hold' : 'press'); return; } // he looks at his own men only
    const s = a.keen && sign === 'gaps' ? GAPS : SEEMS[sign] ?? SEEMS[''], spent = e.tired > 45 ? 2.4 : 0, weak = e.nerve < 36 ? 3.5 : 0;
    put(s[0] + (b.q - e.q) * 5 + spent + weak - b.tired / 14 + (last ? 1.5 : 0) + (sign === 'gaps' && b.horse ? 3 : 0), 'press');
    put(s[1] + (b.nerve < 45 ? 1.5 : 0), 'hold'); if (b.pos > -1) put(s[2] + (near(a, i) ? 1.5 : 0) - (b.nerve < 30 ? 2 : 0), 'give');
    for (const to of [i - 1, i + 1]) { const x = a.foe[to]; if (x?.up) put(-0.6 + (sign === 'close' || sign === 'stir' ? -4 : 1.2) + (x.nerve < 36 ? 3.5 : 0) + (signs[to] === 'close' || signs[to] === 'stir' ? 1.8 : 0) + (b.horse ? 1 : 0) - b.tired / 25, 'wheel', to); }
    if (b.nerve < 52 && !a.seen.includes(i)) put(3.2 + (52 - b.nerve) / 12, 'ride');
    if (a.volleys && (sign === 'close' || sign === 'stir')) put(3.6, 'volley');
    if (a.tusks && turnsBack(a, i) < 0.3) put(e.horse ? 4.5 : 3.5, 'loose');
  });
  let out: Order[] = []; for (const [v, o] of want.sort((x, y) => y[0] - x[0])) { if (ordersLeft(a, out) <= 0 || v <= 0) break; if (!out.some((x) => x.lane === o.lane && x.act !== 'reserve' && o.act !== 'reserve')) out = giveOrder(a, out, o); }
  return out;
}
/** what a thing that they may do looks like, to him */
const LIKE: Record<string, string[]> = { sally: ['gate'], counter: ['hammers'], fire: ['torches'], storm: ['ladders'], guard: ['watch'], shoot: ['engines'] };
/** ...and at a wall, from either side of it. */
export function plainMoves(o: Obsidio, rough = false, /** of every place, and not only as many as he can order */ every = false): Move[] {
  const want: Want<Move>[] = [], sign = o.mind?.sign ?? [], his = (i: number, act: string) => (LIKE[act] ?? []).includes(sign[i]), all = [0, 1, 2], rule = o.rule ? WALLS[o.rule] : undefined, put = (v: number, at: number, act: string) => { const m = movesFor(o, at < 0 ? 1 : at).find((x) => x.act === act && (act !== 'own' || x.at === at)); if (m) want.push([v + (rule?.wants?.(o, m) ?? 0), m]); };
  if (rule?.wants) for (const i of [-1, ...all]) put(0, i, 'own'); // the one thing that a great siege has of its own: he knows of it as you do
  if (o.side === 'out') {
    const need = (i: number) => o.posts[i].men / (34 * access(o, i) * Math.max(0.3, o.out.q * (0.45 + 0.0055 * o.out.men) * (0.6 + 0.004 * o.out.heart))), best = [...all].sort((x, y) => need(x) - need(y))[0], late = o.turn >= o.of - 1, works = o.posts.filter((p) => p.work).length;
    if (rough) { if (need(best) < 2.6 || late) put(9, best, 'storm'); for (const i of [1, 0, 2]) if (!o.posts[i].work && o.posts[i].wall > BREACH) put(6 - i / 9, i, 'ram'); for (const i of all) put(i === best ? 5 : 2, i, 'shoot'); }
    else if (access(o, best) >= 0.85 || need(best) <= 1.4 || late) { put(9, best, 'storm'); put(7, best, 'shoot'); const next = all.filter((i) => i !== best && access(o, i) >= 0.85).sort((x, y) => need(x) - need(y))[0]; if (next !== undefined && need(best) < 0.8) put(7.5, next, 'storm'); }
    if (!rough) {
    if (yieldOdds(o) >= 0.3) put(8 + yieldOdds(o), -1, 'herald');
    for (const i of all) if (o.posts[i].work) { if (his(i, 'sally') || his(i, 'counter')) put(6, i, 'guard'); if (his(i, 'fire')) put(5.5, i, 'shoot'); }
    if (works < 2 && !late) for (const i of all) if (!o.posts[i].work && o.posts[i].wall > BREACH) put((works ? 4 : 6.6) - o.posts[i].wall / 60, i, 'ram');
    if (o.turn < o.of - 3) put(3, -1, 'ring'); for (const i of all) put(2 + (o.posts[i].work ? 1 : 0), i, 'shoot');
    }
  } else if (rough) { for (const i of all) { put(his(i, 'storm') ? 9 : 1, i, 'man'); put(6 - o.posts[i].wall / 20, i, 'mend'); if (o.posts[i].work && seesMine(o, i)) put(4, i, 'fire'); } } else {
    const fo = o.out.q * (0.45 + 0.0055 * o.out.men) * (0.6 + 0.004 * o.out.heart), storms = all.filter((i) => his(i, 'storm'));
    for (const i of storms) { const hit = 34 * access(o, i) * fo; put(hit * 1.25 > o.posts[i].men ? 9 : hit * 2.2 > o.posts[i].men ? 5 : 1, i, 'man'); if (hit * 0.95 > o.posts[i].men) put(9.5, -1, 'treat'); }
    for (const i of all) {
      const w = o.posts[i].work, near = w ? w.done : 0; if (w && !seesMine(o, i)) continue;
      if (w?.kind === 'mine') put(6 + near * 0.4, i, 'counter'); else if (w) { put(5.4 + near * 0.3 - (his(i, 'guard') || his(i, 'shoot') ? 1 : 0), i, 'fire'); if (!his(i, 'guard') && !watched(o, i) && o.posts[i].men > 40) put(5.8 + near * 0.3, i, 'sally'); }
      if (o.posts[i].wall < 60 && !his(i, 'storm')) put(o.posts[i].wall <= BREACH + 12 ? 6.5 : 3.4, i, 'mend');
      if (!his(i, 'guard') && !watched(o, i) && o.posts[i].men > 55) put(2, i, 'sally');
      put(access(o, i) > 0.8 ? 4 : 1.2 - o.posts[i].men / 200, i, 'man');
    }
    if (o.food < 2) put(4.2, -1, 'ration');
  }
  if (every) return top(want.filter(([v]) => v > 1.5));
  let out: Move[] = []; for (const m of top(want)) { if (movesLeft(out) <= 0) break; if (!out.some((x) => x.at === m.at && x.act === m.act)) out = giveMove(out, m); }
  return out;
}
/** ...and at sea. */
export function plainSignals(n: Navalia, rough = false, every = false): Signal[] {
  const want: Want<Signal>[] = [], last = n.turn >= n.of;
  n.mine.forEach((b, i) => {
    const e = n.foe[i], sign = n.mind?.sign[i], can = signalsFor(n, i), put = (v: number, act: string, to?: number) => { const o = can.find((x) => x.act === act && (to === undefined || x.to === to)); if (o) want.push([v, o]); };
    if (n.rule && SEAS[n.rule]?.wants) { const o = can.find((x) => x.act === 'own'); if (o) want.push([SEAS[n.rule].wants!(n, o), o]); }
    if (n.reserve) put(!b.up ? 9 : b.hull < 38 || b.men < 32 ? 7 : last ? 5 : -9, 'reserve');
    if (!b.up) return;
    if (!e.up) { for (const to of [i - 1, i + 1]) if (n.foe[to]?.up) put(6.5 + (n.locked[to] ? 1 : 0), 'round', to); return; }
    if (n.locked[i]) { if (b.men >= e.men * 0.75) put(4.5, 'board'); else put(4, 'cut'); return; }
    if (n.crow && sign !== 'swing' && b.men * 1.1 > e.men) put(rough ? 4.2 : 5.4 + (b.men - e.men) / 90, 'board'); // he has the bridge, and knows what it is for
    if (rough) { put(2 + (b.hull - e.hull) / 80 + b.q - e.q, 'ram'); return; }
    if (e.oars < 36) put(6, 'ram');
    if (n.wind === 'ours') put(4.2, 'fire');
    if (sign === 'swing' || sign === 'quiet') put(sign === 'swing' ? 4.4 : 3, 'ram'); else if (sign === 'oars') { put(b.hull < 45 ? 3.8 : 2.4, 'back'); put(2.6, 'ram'); }
    if ((b.kind === 'heavy' || n.crow || e.oars < 55) && sign !== 'swing' && b.men * (b.kind === 'heavy' ? 1.2 : 0.86) * b.q > e.men * (e.kind === 'heavy' ? 1.2 : 0.86) * e.q) put(3.4, 'board');
    if (b.oars > 60 && e.oars > 45 && sign !== 'oars') put(b.kind === 'light' ? 3.2 : 2.2, 'shear');
    put(1.6 + (b.hull - e.hull) / 80, 'ram');
  });
  if (every) { const all: Signal[] = []; for (const o of top(want)) if (o.act !== 'fire' && o.act !== 'reserve' && !all.some((x) => x.lane === o.lane)) all.push(o); return all; }
  let out: Signal[] = []; for (const o of top(want)) { if (signalsLeft(out) <= 0) break; if (!out.some((x) => x.lane === o.lane)) out = giveSignal(out, o); }
  return out;
}

MASONS.moves = (o) => plainMoves(o, false, true); CAPTAINS.signals = (n) => plainSignals(n, false, true); // what the officers of a life go by (R880)

export type Kind = 'field' | 'siege' | 'sea';
type Any = Acies | Obsidio | Navalia;
/** how often he does the first thing that comes to him */
export const ROUGH: Record<Kind, number> = { field: 0.35, siege: 0.5, sea: 0.2 };
/** The staff's man fights it to the end. */
export function playPlain(kind: Kind, x: Any, s: GameState, /** he is only thinking of it, and what the other one means is not known to him */ thinks = false, /** so often he does the first thing that comes to him */ hasty = ROUGH[kind]): boolean {
  if (thinks) x = unknown(kind, s, x);
  const rough = () => hasty > 0 && rand(s) < hasty;
  if (kind === 'field') { const a = x as Acies; while (!a.over) fieldTurn(s, a, plainOrders(a, rough())); } else if (kind === 'siege') { const o = x as Obsidio; while (!o.over) siegeTurn(s, o, plainMoves(o, rough())); } else { const n = x as Navalia; while (!n.over) seaTurn(s, n, plainSignals(n, rough())); }
  return x.over === 'won';
}
/** Dice for one try: from the battle itself and the number of the try, so that no two battles share a run of luck. */
const hash = (text: string): number => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return h | 0; };
const diceOf = (h: number, k: number): GameState => { let x = Math.imul(h ^ Math.imul(k + 1, 0x9e3779b1), 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return { rng: (x ^ (x >>> 16)) | 0 } as unknown as GameState; };
/** The staff try a battle with a plain man of their own, and a fair general does better than he: he looks at the signs and answers them.
 *  The odds that are said are the fair general's, before the battle and in it, and by them it is settled too. How much better he does hangs on the
 *  enemy: `level` is it in log odds at an even day, and `slope` how much of the plain man's good or bad day is his as well. Measured on the field over ten
 *  thousand battles, of whole wars and of given armies: tests/r743d.test.ts. */
interface Better { level: Partial<Record<string, number>>; else: number; slope: number }
const BETTER: Record<'field' | 'out' | 'in' | 'sea', Better> = {
  field: { level: { host: 1.32, mailed: 1.3, pikes: 2.5, punic: 1.53, romans: 1.28, slaves: 1.35 }, else: 1.45, slope: 0.87 },
  out: { level: { bold: 0.89, cunning: 0.66, many: 1.41, stubborn: 1.78 }, else: 1.18, slope: 1.22 },
  in: { level: { host: 1.14, punic: 1.25, romans: 1.33 }, else: 1.24, slope: 1.23 },
  sea: { level: { raiders: 1.75, romans: 1.5, rowers: 1.76 }, else: 1.67, slope: 1.12 },
};
/** the ravens, on his own ships and on theirs: a man of sense makes more of the one, and minds the other less */
const RAVEN = { mine: 1.8, his: 0.43 };
/** ...and on a field, on what there is to be clever with. The better the enemy is man for man, the less it counts who is the better general; the further his voice
 *  carries, the more; a ford is a ford for the best man too; help on the road helps the plain man as much; and how the enemy has drawn up his line counts as well:
 *  whoever is clever sees that a ditch must be gone round, and he runs after men who only seem to run like anyone else. */
const GIFTS = 0.75, VOICE = 0.06, FORD = -0.32, HELP = 0.42, DRAWN: Partial<Record<Design, number>> = { ditch: 0.75, line: -0.37, oblique: -0.45, feign: -0.75, envelop: -0.8 };
const morning = (a: Acies): number => -GIFTS * Math.log(Math.max(0.2, Math.min(4, a.foe[2].q / a.mine[2].q))) + VOICE * (a.voice - 12) + (a.prize?.k === 'ford' ? FORD : 0) + HELP * (+!!a.aid?.foe - +!!a.aid?.mine) + (a.design ? DRAWN[a.design.d] ?? 0 : 0);
/** ...and nobody is as good as he (R765). The fair general weighs every pair of orders against ten plans that the enemy may have, by the numbers. Whoever read the signs
 *  and gave the plain answer to them won one battle in four where the staff had said even, and learnt that the button fights better than he does. So the odds that are said are
 *  now those of a man who reads well and is no reckoning machine: by so much, in log odds at an even day, they are below the fair general's. On Hard by three parts in four of it. */
export const HEAD: Record<'field' | 'out' | 'in' | 'sea', number> = { field: 0.95, out: 0.6, in: 0.7, sea: 1.15 };
const headOf = (kind: Kind, x: Any, hard: boolean): number => HEAD[kind === 'siege' ? (x as Obsidio).side : kind] * (hard ? 0.75 : 1);
const hardOne = (x: Any): boolean => !!x.mind && x.mind.w > 1;
/** On Easy they are modest: they say what their own rough man would do, so that whoever is still learning wins at least as often as they say. */
const easyOne = (x: Any): boolean => x.own !== undefined || (!!x.mind && x.mind.w < 0.4); // in a life's battle too, and in Practice, where a right answer counts for more than any fair general was ever measured with (R880)
const better = (kind: Kind, x: Any): { level: number; slope: number } => {
  const b = BETTER[kind === 'siege' ? (x as Obsidio).side : kind], n = x as Navalia;
  return { level: (b.level[kind === 'field' ? (x as Acies).style : (x as Obsidio | Navalia).way] ?? b.else) + (kind === 'sea' ? (n.crow ? RAVEN.mine : n.foeCrow ? RAVEN.his : 0) : kind === 'field' ? morning(x as Acies) : 0), slope: b.slope };
};
const logit = (p: number): number => { const q = Math.min(1 - 1e-6, Math.max(1e-6, p)); return Math.log(q / (1 - q)); }, from = (e: number): number => 1 / (1 + Math.exp(-e));
/** what the staff think too well of on the last round before a wall: men who hold a town to the end are readier than any guess at them */
const LAST = 0.35;
/** the last answer: the window asks more than once a turn */
let said: { key: string; p: number } | undefined;
/** All that is asked within one turn of one battle is tried with the same dice: tried with new ones, seventy ends of a day differ by five in a hundred from seventy others, and whoever had
 *  won a gate with his own hand saw his chance fall (R774). In a life the dice stay as they were. */
const sameDay = (kind: Kind, x: Any): string => { const q = x as { foe?: readonly { q: number }[]; in?: { q: number }; out?: { q: number } }; return JSON.stringify([kind, x.turn, x.of, q.foe?.map((b) => b.q), q.in?.q, q.out?.q]); };
/** Of so many ends that this battle can come to, how many are his. */
/** a rough look at many ends of one day: each is tried so many times at most (tale.ts worthOfTurn) */
let few = 0;
export function roughly<T>(tries: number, ask: () => T): T { few = tries; try { return ask(); } finally { few = 0; said = undefined; } }
export function foretold(kind: Kind, x: Any, n = kind === 'sea' ? 60 : kind === 'field' ? 144 : 120, /** by whom it is fought: by a man, or by the fair general (a life, whose battles are weighed by him) */ man = true): number {
  if (x.over) return x.over === 'won' ? 1 : 0;
  if (few) n = Math.min(n, few);
  const text = JSON.stringify({ ...x, last: undefined }), key = kind + n + man + text, h = hash(man ? sameDay(kind, x) : text), easy = easyOne(x); let won = 0;
  if (said?.key === key) return said.p;
  for (let k = 0; k < n; k++) if (playPlain(kind, JSON.parse(text) as Any, diceOf(h, k), true, easy ? ROUGH[kind] : 0)) won++;
  // what a fair general is better by is spread over the turns that are left
  const p = (won + 0.5) / (n + 1), rest0 = (x.of - x.turn + 1) / x.of, left = kind === 'sea' ? rest0 * (1.8 - 0.8 * rest0) /* a fleet is turned late: in the middle of the day the staff made too little of what is still to come (R747) */ : rest0, by = better(kind, x), head = man ? headOf(kind, x, hardOne(x)) : 0, out = kind === 'siege' && (x as Obsidio).side === 'out';
  // whoever is still before a whole wall on the last round is not saved by being clever: a siege that was failing could be left to the staff at ten in a hundred more than it had (R747)
  if (out) { const rest = Math.max(0, (x.of - x.turn) / (x.of - 1)); said = { key, p: easy ? p : from((by.level - head) * rest - LAST * (1 - rest) ** 2 + (1 + (by.slope - 1) * rest) * logit(p)) }; return said.p; }
  said = { key, p: easy ? p : from((by.level - head) * left + (1 + (by.slope - 1) * left) * logit(p)) }; return said.p;
}
/** On Hard he reads you and hides what he means: so much a fair general loses by it, which the plain man, who is tried against the common reader, does not feel */
const HARDER: Record<Kind, number> = { field: 0.6, siege: 0.55, sea: 0.17 };
/** how fast his chance falls as the enemy is made better, in log odds */
const STEEP: Record<Kind, number> = { field: 9.5, siege: 3.9, sea: 7.7 };
/** Makes the enemy as good as the odds say: `set` puts his worth into the battle, and the staff try it. After every try he is made
 *  a little better or a little worse, by less and less, and what counts is where that settles: no try is wasted. */
export function weighFoe<T extends Any>(kind: Kind, say: number, make: (q: number) => T, level: Level = 'even'): T {
  // a day that the plain man wins once in thirty tells too little: he is tried at a better one, and the rest is reckoned from there
  const easy = level === 'easy', by0 = better(kind, make(1)), by = { ...by0, level: by0.level - headOf(kind, make(1), level === 'hard') }, gifts = !easy && kind === 'field' ? GIFTS / by.slope : 0;
  // the better he is made, the less a fair general is better by, and the more the plain man himself must win: so what is wanted moves with him
  const want = (at: number): number => (easy ? logit(say) : (logit(say) - by.level + (level === 'hard' ? HARDER[kind] : 0)) / by.slope + gifts * at), tried = (w: number): number => Math.min(0.92, Math.max(0.08, from(w))), p0 = tried(want(0));
  const lo = Math.log(0.3), hi = Math.log(kind === 'siege' ? 8 : 3.6), n = kind === 'sea' ? 150 : 180, h = hash(JSON.stringify(make(1))), gain = (kind === 'siege' ? 2.6 : 1.4) / (9.5 * p0 * (1 - p0)); let at = 0, sum = 0, m = 0;
  for (let k = 0; k < n; k++) { at = Math.max(lo, Math.min(hi, at + (gain / (k + 4)) * ((playPlain(kind, make(Math.exp(at)), diceOf(h, k), false, easy ? ROUGH[kind] : 0) ? 1 : 0) - tried(want(at))))); if (k >= n * 0.5) { sum += at; m++; } }
  const e = sum / m, w = want(e); return make(Math.exp(Math.max(lo, Math.min(hi, e + (logit(tried(w)) - w) / (STEEP[kind] + gifts)))));
}
