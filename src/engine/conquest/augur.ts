// Conquest: what the staff say (R736). A battle that has begun is played out some scores of times in the head of a man of
// ordinary sense, who looks at what the enemy is about to do and gives the plain answer to it: the share of them that he wins
// is the chance that is shown, and that is rolled when the rest is left to the staff. Before the first blow the same man
// weighs the enemy, so that a siege or a sea fight begins from the odds of the map with the real garrison on the wall.
// It has dice of its own: to ask is not to move the war's.
import { ordersFor, ordersLeft, giveOrder, takeTurn as fieldTurn, turnsBack, type Acies, type Order } from '../acies';
import { access, BREACH, giveMove, movesFor, movesLeft, seesMine, takeTurn as siegeTurn, watched, yieldOdds, type Move, type Obsidio } from '../obsidio';
import { giveSignal, gripOf, signalsFor, signalsLeft, takeTurn as seaTurn, type Navalia, type Signal } from '../navalia';
import { rand } from '../rng';
import type { GameState } from '../types';

type Want<T> = [number, T];
const top = <T>(l: Want<T>[]): T[] => l.sort((x, y) => y[0] - x[0]).map((x) => x[1]);

/** The plain answers on the field: hold where they come on, press where they are spent, fill the hole. */
export function plainOrders(a: Acies, rough = false): Order[] {
  const want: Want<Order>[] = [], last = a.turn >= a.of;
  a.mine.forEach((b, i) => {
    const e = a.foe[i], his = a.plan[i]?.act ?? 'stand', can = ordersFor(a, i), put = (v: number, act: Order['act'], to?: number) => { const o = can.find((x) => x.act === act && (to === undefined || x.to === to)); if (o) want.push([v, o]); };
    if (a.reserve) put(!b.up ? 10 : b.nerve < 34 ? 8 : last ? 6 - b.nerve / 50 : a.turn > a.of - 2 && b.nerve < 60 ? 5.5 : -9, 'reserve');
    if (!b.up) return;
    if (!e.up) { for (const to of [i - 1, i + 1]) if (a.foe[to]?.up) put(7 - a.foe[to].nerve / 100, 'wheel', to); return; }
    if (rough) { put(2 + (b.nerve - e.nerve) / 60 + b.q - e.q - b.tired / 60, b.tired > 60 ? 'hold' : 'press'); return; } // he looks at his own men only
    if (his === 'beasts') put(6.5, 'give');
    if (his === 'charge') put(b.nerve < 45 || b.tired > 50 ? 5 : 4.4, b.nerve < 60 ? 'give' : 'hold');
    if (a.volleys && (his === 'charge' || his === 'press')) put(3.6, 'volley');
    if (a.tusks && turnsBack(a, i) < 0.3) put(e.horse ? 4 : 3, 'loose');
    if (his === 'rest') put(5 + (e.nerve < 50 ? 1 : 0), 'press');
    else if (his === 'shoot' && b.horse) put(4.5, 'press');
    else if (his === 'feign' && a.eye) put(b.tired > 20 ? 1.5 : 0.5, 'hold');
    else if (e.nerve < 36) put(5.2, 'press');
    else if (b.tired > 52 || his === 'flank') put(3, 'hold');
    else if (his !== 'charge') put(2 + (b.nerve - e.nerve) / 60 + (b.q - e.q) - b.tired / 40 + (last ? 1 : 0), 'press');
  });
  let out: Order[] = []; for (const o of top(want)) { if (ordersLeft(a, out) <= 0) break; if (!out.some((x) => x.lane === o.lane && x.act !== 'reserve' && o.act !== 'reserve')) out = giveOrder(a, out, o); }
  return out;
}
/** ...and at a wall, from either side of it. */
export function plainMoves(o: Obsidio, rough = false): Move[] {
  const want: Want<Move>[] = [], his = (i: number, act: string) => o.plan.some((m) => m.at === i && m.act === act), all = [0, 1, 2], put = (v: number, at: number, act: string) => { const m = movesFor(o, at < 0 ? 1 : at).find((x) => x.act === act); if (m) want.push([v, m]); };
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
  let out: Move[] = []; for (const m of top(want)) { if (movesLeft(out) <= 0) break; if (!out.some((x) => x.at === m.at && x.act === m.act)) out = giveMove(out, m); }
  return out;
}
/** ...and at sea. */
export function plainSignals(n: Navalia, rough = false): Signal[] {
  const want: Want<Signal>[] = [], last = n.turn >= n.of;
  n.mine.forEach((b, i) => {
    const e = n.foe[i], his = n.plan.find((x) => x.lane === i)?.act ?? 'stand', can = signalsFor(n, i), put = (v: number, act: string, to?: number) => { const o = can.find((x) => x.act === act && (to === undefined || x.to === to)); if (o) want.push([v, o]); };
    if (n.reserve) put(!b.up ? 9 : b.hull < 38 || b.men < 32 ? 7 : last ? 5 : -9, 'reserve');
    if (!b.up) return;
    if (!e.up) { for (const to of [i - 1, i + 1]) if (n.foe[to]?.up) put(6.5 + (n.locked[to] ? 1 : 0), 'round', to); return; }
    if (n.locked[i]) { if (b.men >= e.men * 0.75) put(4.5, 'board'); else put(4, 'cut'); return; }
    if (n.crow && his !== 'back' && b.men * 1.1 > e.men) put(rough ? 4.2 : 5.4 + (b.men - e.men) / 90, 'board'); // he has the bridge, and knows what it is for
    if (rough) { put(2 + (b.hull - e.hull) / 80 + b.q - e.q, 'ram'); return; }
    if (e.oars < 36) put(6, 'ram');
    if (n.wind === 'ours') put(4.2, 'fire');
    if (his === 'shear' || his === 'round') put(4.6, 'ram'); else if (his === 'ram') put(b.hull < 45 ? 3.6 : 1, 'back');
    if (gripOf(n, i) >= 0.5 && b.men * (b.kind === 'heavy' ? 1.2 : 0.86) * b.q > e.men * (e.kind === 'heavy' ? 1.2 : 0.86) * e.q) put(3.4, 'board');
    if (b.oars > 60 && e.oars > 45 && his !== 'ram') put(b.kind === 'light' ? 3.2 : 2.2, 'shear');
    put(1.6 + (b.hull - e.hull) / 80, 'ram');
  });
  let out: Signal[] = []; for (const o of top(want)) { if (signalsLeft(out) <= 0) break; if (!out.some((x) => x.lane === o.lane)) out = giveSignal(out, o); }
  return out;
}

export type Kind = 'field' | 'siege' | 'sea';
type Any = Acies | Obsidio | Navalia;
/** how often he does the first thing that comes to him */
export const ROUGH: Record<Kind, number> = { field: 0.35, siege: 0.5, sea: 0.2 };
/** The staff's man fights it to the end. */
export function playPlain(kind: Kind, x: Any, s: GameState): boolean {
  const rough = () => rand(s) < ROUGH[kind];
  if (kind === 'field') { const a = x as Acies; while (!a.over) fieldTurn(s, a, plainOrders(a, rough())); } else if (kind === 'siege') { const o = x as Obsidio; while (!o.over) siegeTurn(s, o, plainMoves(o, rough())); } else { const n = x as Navalia; while (!n.over) seaTurn(s, n, plainSignals(n, rough())); }
  return x.over === 'won';
}
/** Dice for one try: from the battle itself and the number of the try, so that no two battles share a run of luck. */
const hash = (text: string): number => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); return h | 0; };
const diceOf = (h: number, k: number): GameState => { let x = Math.imul(h ^ Math.imul(k + 1, 0x9e3779b1), 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return { rng: (x ^ (x >>> 16)) | 0 } as unknown as GameState; };
/** the last answer: the window asks more than once a turn */
let said: { key: string; p: number } | undefined;
/** Of so many ends that this battle can come to, how many are his. */
export function foretold(kind: Kind, x: Any, n = kind === 'sea' ? 64 : 96): number {
  if (x.over) return x.over === 'won' ? 1 : 0;
  const text = JSON.stringify({ ...x, last: undefined }), key = kind + n + text, h = hash(text); let won = 0;
  if (said?.key === key) return said.p;
  for (let k = 0; k < n; k++) if (playPlain(kind, JSON.parse(text) as Any, diceOf(h, k))) won++;
  said = { key, p: (won + 0.5) / (n + 1) }; return said.p;
}
/** Makes the enemy as good as the odds say: `set` puts his worth into the battle, and the staff try it. After every try he is made
 *  a little better or a little worse, by less and less, and what counts is where that settles: no try is wasted. */
export function weighFoe<T extends Any>(kind: Kind, p: number, make: (q: number) => T): T {
  const lo = Math.log(0.3), hi = Math.log(3.6), n = kind === 'sea' ? 260 : 380, h = hash(JSON.stringify(make(1))), gain = (kind === 'siege' ? 2.6 : 1.4) / (9.5 * p * (1 - p)); let at = 0, sum = 0, m = 0;
  for (let k = 0; k < n; k++) { at = Math.max(lo, Math.min(hi, at + (gain / (k + 4)) * ((playPlain(kind, make(Math.exp(at)), diceOf(h, k)) ? 1 : 0) - p))); if (k >= n * 0.5) { sum += at; m++; } }
  return make(Math.exp(sum / m));
}
