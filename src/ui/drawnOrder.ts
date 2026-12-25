// An order drawn on the field (R755): what a line means that is drawn from a body of men. Forward into those before it is a press,
// back is to give ground, into the next of theirs is a wheel, along their own front is to hold; from the men behind the line, the
// general, the slingers and the elephants it says where they go. A longer line says more than one thing, one after the other: what
// comes after the first is for the turns that follow. Nothing here is a rule of the battle: a line gives the orders that the keys
// give, and costs what they cost.
import type { Acies, Order } from '../engine/acies';
import type { Navalia, Signal } from '../engine/navalia';
import type { Move, Obsidio } from '../engine/obsidio';
import type { Plan } from './fieldArt';

export interface Pt { x: number; y: number }
export type From = { k: 'body'; lane: number } | { k: 'reserve' | 'ride' | 'volley' | 'loose' | /** open ground (ui/lineMoves.tsx) */ 'line' };
/** one thing that the line says, and how far along the line it has been said */
export interface Step { act: 'hold' | 'press' | 'give' | 'wheel'; to?: number; end: number }
export interface Said<O> { /** what is done this turn */ now?: O; /** what is done in the turns after it */ then: Step[]; /** why it cannot be done now */ no?: string }
export type Read = Said<Order>;

/** as many turns as a line may speak of */
export const LEGS = 3;
/** a press that slips is no line */
export const SLIP = 16;

const mineY = (p: Plan, a: Acies, i: number): number => p.my - a.mine[i].pos * p.step;
const foeY = (p: Plan, a: Acies, i: number): number => p.fy + a.foe[i].pos * p.step;
/** the body whose place is nearest to it, and no farther off than half the space between two */
function near(p: Plan, n: number, x: number, foe: boolean): number {
  let best = 0; for (let i = 1; i < n; i++) if (Math.abs(p.cx(i, foe) - x) < Math.abs(p.cx(best, foe) - x)) best = i;
  return Math.abs(p.cx(best, foe) - x) <= Math.abs(p.cx(1, foe) - p.cx(0, foe)) * 0.62 ? best : -1;
}
/** free horse may go behind their line to any of them; the rules say so again when the turn comes */
const mayReach = (a: Acies, lane: number, to: number): boolean => Math.abs(to - lane) === 1 || (!!a.sweep && to !== lane && !!a.mine[lane].horse && !a.foe[lane].up);

/** What the line of a body says, in its order. */
export function legs(p: Plan, a: Acies, lane: number, line: readonly Pt[]): Step[] {
  const out: Step[] = [], y0 = mineY(p, a, lane), back = y0 + p.bh * 0.7, last = (): Step['act'] | undefined => out[out.length - 1]?.act;
  const add = (act: Step['act'], end: number, to?: number) => { if (out.length < LEGS) out.push({ act, end, ...(to === undefined ? {} : { to }) }); };
  let was = -2, deep = false; // where the line is now: -2 in the open, -1 behind its own place, or in a body of theirs
  line.forEach((q, i) => {
    let at = q.y > back ? -1 : -2;
    a.foe.forEach((f, j) => { if (f.up && Math.abs(q.x - p.cx(j, true)) < p.bw * 0.5 && Math.abs(q.y - foeY(p, a, j)) < p.bh * 0.62) at = j; });
    if (at !== was) {
      if (at === -1 && last() !== 'give') add('give', i);
      else if (at === lane) add('press', i);
      else if (at >= 0 && mayReach(a, lane, at)) add('wheel', i, at);
      if (at !== -2) deep = false; was = at;
    }
    // through them and out behind: on, and on again
    if (last() === 'press' && !deep && q.y < foeY(p, a, lane) - p.bh * 0.95 && Math.abs(q.x - p.cx(lane, true)) < p.bw * 0.6) { deep = true; add('press', i); }
  });
  if (out.length || line.length < 2) return out;
  // a short line: where it points
  const e = line[line.length - 1], dx = e.x - line[0].x, dy = line[0].y - e.y, end = line.length - 1, gap = p.my - p.fy;
  if (dy > gap * 0.16) {
    const to = near(p, a.foe.length, line[0].x + dx * Math.max(1, (y0 - p.fy) / dy), true);
    if (to === lane && a.foe[lane].up) add('press', end); else if (to >= 0 && a.foe[to].up && mayReach(a, lane, to)) add('wheel', end, to);
  } else if (dy < -p.bh * 0.35 && Math.abs(dx) < p.bw) add('give', end);
  else if (Math.abs(dx) > p.bw * 0.4 && Math.abs(dy) < p.bh * 0.6) add('hold', end);
  return out;
}

/** What a line says, of what may be ordered now (`can`, the orders for a body). */
export function readLine(p: Plan, a: Acies, from: From, line: readonly Pt[], can: (lane: number) => readonly Order[], more: boolean): Read {
  const e = line[line.length - 1]; if (!e) return { then: [] };
  if (from.k === 'line') return { then: [] };
  if (from.k !== 'body') {
    const lane = near(p, a.mine.length, e.x, from.k === 'volley' || from.k === 'loose'), far = e.y < line[0].y - p.bh * 0.5 || Math.abs(e.x - line[0].x) > p.bw * 0.6;
    return { ...(lane >= 0 && far ? { now: can(lane).find((o) => o.act === from.k) } : {}), then: [] };
  }
  const l = legs(p, a, from.lane, line), first = more ? l[0] : l[l.length - 1] /* one turn only: what the hand came to at last */, now = first && can(from.lane).find((o) => o.act === first.act && o.to === first.to);
  return { ...(now ? { now } : {}), then: now && more ? l.slice(1) : [] };
}

/** What a line says at sea (R757), of the signals that can be made now: into them is a ram, past their side to the open water behind them
 *  shears their oars, into them and back again hauls them alongside, into the next of theirs falls on its side, back is back water. Of two that are
 *  grappled a line over is over the side, and back is cut loose. It speaks of this turn only: at sea nobody keeps a plan for three. */
export function readSea(p: Plan, n: Navalia, from: From, line: readonly Pt[], can: (lane: number) => readonly Signal[], y: (i: number, foe: boolean) => number): Said<Signal> {
  const e = line[line.length - 1]; if (!e) return { then: [] };
  const find = (lane: number, act: Signal['act'], to?: number): Said<Signal> => { const now = can(lane).find((o) => o.act === act && o.to === to); return { ...(now ? { now } : {}), then: [] }; };
  if (from.k !== 'body') { const lane = near(p, n.mine.length, e.x, false); return from.k === 'reserve' && lane >= 0 && e.y < line[0].y - p.bh * 0.5 ? find(lane, 'reserve') : { then: [] }; }
  const i = from.lane, y0 = y(i, false), dy = line[0].y - e.y, held = n.locked[i];
  if (held) return dy > p.bh * 0.35 ? find(i, 'board') : dy < -p.bh * 0.35 ? find(i, 'cut') : { then: [] };
  const inside = (q: Pt, j: number): boolean => !!n.foe[j]?.up && Math.abs(q.x - p.cx(j, true)) < p.bw * 0.36 && Math.abs(q.y - y(j, true)) < p.bh * 0.7;
  let act: 'ram' | 'board' | 'shear' | 'back' | undefined, to: number | undefined;
  for (const q of line) {
    const j = [i, i - 1, i + 1].find((k) => inside(q, k));
    if (j === i) { act = 'ram'; to = undefined; } else if (j !== undefined) { act = undefined; to = j; }
    else if (act === 'ram' && q.y > y(i, true) + p.bh * 1.05) act = 'board';
    else if (act !== 'ram' && act !== 'board' && to === undefined && n.foe[i].up && q.y < y(i, true) - p.bh * 0.2 && Math.abs(q.x - p.cx(i, true)) < Math.abs(p.cx(1, true) - p.cx(0, true))) act = 'shear';
    else if (act === undefined && to === undefined && q.y > y0 + p.bh * 0.8) act = 'back';
  }
  if (act === 'back' && dy > -p.bh * 0.35) act = undefined;
  if (act) return find(i, act); if (to !== undefined) return find(i, 'round', to);
  // a short line: where it points
  if (dy < -p.bh * 0.35 && Math.abs(e.x - line[0].x) < p.bw) return find(i, 'back');
  if (dy > (p.my - p.fy) * 0.16) { const j = near(p, n.foe.length, line[0].x + (e.x - line[0].x) * Math.max(1, (y0 - p.fy) / dy), true); return j === i ? find(i, 'ram') : Math.abs(j - i) === 1 ? find(i, 'round', j) : { then: [] }; }
  return { then: [] };
}

/** What a line says at a wall (R781), of what may be ordered now. Outside: up to the wall is a storm, towards it and no farther is shooting, along the
 *  whole of the town is the ring, and beside your own camp is to stand guard. Inside: out to their camp is a sally, to their engine is fire (or a mine of
 *  your own), and along the wall or behind it is to man it. Of which place it speaks is told by where it ends. */
export function readWall(p: Plan, o: Obsidio, lay: { foot: number; camp: number }, line: readonly Pt[], can: (at: number) => readonly Move[]): Said<{ lane: number; m: Move }> {
  const a = line[0], e = line[line.length - 1]; if (!e) return { then: [] };
  const lane = near(p, o.posts.length, e.x, false), pitch = p.cx(1) - p.cx(0), /** 0 at the camp, 1 at the foot of the wall */ far = (q: Pt): number => (q.y - lay.camp) / (lay.foot - lay.camp), t0 = far(a), t = far(e), went = t - t0, wide = Math.abs(e.x - a.x);
  if (lane < 0) return { then: [] };
  const find = (...acts: Move['act'][]): Said<{ lane: number; m: Move }> => { const l = can(lane); for (const x of acts) { const m = l.find((q) => q.act === x); if (m) return { now: { lane, m }, then: [] }; } return { then: [] }; };
  if (o.side === 'out') {
    if (went > 0.12 && t > 0.8) return find('storm');
    if (wide > pitch * 1.3) return find('ring');
    if (went > 0.12) return find('shoot');
    return went < -0.12 || wide > pitch * 0.2 ? find('guard') : { then: [] };
  }
  if (went < -0.12) return t > 0.3 && o.posts[lane].work ? find('fire', 'counter', 'sally') : find('sally');
  return went > 0.12 || wide > pitch * 0.2 ? find('man') : { then: [] };
}

/** what is still to be done of a line: the men, what they do next, and the line itself for the picture */
export interface Intent { lane: number; line: Pt[]; /** how much of the line has been done */ done: number; /** what it is doing this turn: if that is taken back, so is the rest */ now?: Order; steps: Step[] }
/** The next thing of each line, as far as it can be ordered now. One that cannot be done any more is over; one for which there is no order left waits. */
export function comeUp(a: Acies, all: readonly Intent[], can: (lane: number) => readonly Order[], room: number): { orders: Order[]; left: Intent[]; lost: Intent[] } {
  const orders: Order[] = [], left: Intent[] = [], lost: Intent[] = [];
  for (const q of all) {
    const s = q.steps[0], o = s && a.mine[q.lane].up && can(q.lane).find((x) => x.act === s.act && x.to === s.to);
    if (!o) { lost.push(q); continue; }
    if (orders.length >= room) { const { now: _was, ...rest } = q; left.push(rest); continue; }
    orders.push(o); if (q.steps.length > 1) left.push({ ...q, done: s.end, now: o, steps: q.steps.slice(1) });
  }
  return { orders, left, lost };
}
/** Points so near one another that they say the same are left out. */
export function thin(l: readonly Pt[], by = 9): Pt[] { const out: Pt[] = []; for (const q of l) { const z = out[out.length - 1]; if (!z || Math.hypot(q.x - z.x, q.y - z.y) >= by) out.push(q); } return out; }
