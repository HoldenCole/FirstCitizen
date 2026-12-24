// What Conquest adds to the field (R736): an enemy general with a design for the day that can be seen in how his line stands,
// bands that fight as their people do, ground that is worth having, and help that comes up the road. All of it comes into
// engine/acies.ts through optional fields; a life gives none of them, and its battles are what they were.
//
// Every design has an answer. A crescent wants you in its middle: leave the middle alone and be strong on the wings. A line
// that comes with one wing has nothing on the other. A wedge has two bare sides. A flight is a trick if they run too well. A
// ditch has two ends. A rush has one breath (tests/r736.test.ts).
import type { Acies, Act, Body, FoeAct, FoePlan, Land } from './acies';
import { clamp, rand } from './rng';
import type { GameState } from './types';

export type Design = 'line' | 'envelop' | 'oblique' | 'wedge' | 'feign' | 'ditch' | 'rush' | 'harass';
/** How a body fights: old soldiers, a drilled line that is relieved from behind, a first rush, the long spears, light horse, mailed horse. */
export type Kin = 'steady' | 'drill' | 'wild' | 'pike' | 'swift' | 'mailed';
/** Something on the field that is worth having. */
export interface Prize { lane: number; k: 'hill' | 'ford' | 'camp'; by?: 'mine' | 'foe' }
/** Help on the road: the turn on which it is there, and the end of the line that it comes to. */
export interface Aid { on: number; mine?: { lane: number; name: string }; foe?: { lane: number; name: string } }

const goes = (x: Act | FoeAct): boolean => x === 'press' || x === 'charge' || x === 'wheel';
/** What a band is worth when it strikes, by what it is. */
export function kinAtk(b: Body, act: Act | FoeAct, l: Land, turn: number): number {
  switch (b.kin) {
    case 'wild': return goes(act) ? (turn <= 2 ? 1.22 : b.tired > 40 ? 0.9 : 1) : 0.96;
    case 'pike': return l === 'open' || l === 'bridge' ? 1.08 : 0.84;
    case 'mailed': return goes(act) && (l === 'open' || l === 'bridge') ? 1.24 : 1;
    case 'swift': return act === 'wheel' || act === 'flank' ? 1.25 : 0.95;
    default: return 1;
  }
}
/** ...and when it is struck. */
export function kinVul(b: Body, act: Act | FoeAct, l: Land): number {
  switch (b.kin) {
    case 'steady': return 0.86;
    case 'pike': return goes(act) || l !== 'open' && l !== 'bridge' ? 1 : 0.88;
    case 'swift': return act === 'give' || act === 'feign' ? 0.55 : 1;
    default: return 1;
  }
}
export const kinTire = (b: Body, act: Act | FoeAct): number => (b.kin === 'wild' && goes(act) ? 4 : b.kin === 'mailed' && goes(act) ? 5 : b.kin === 'drill' && (act === 'hold' || act === 'rest') ? -4 : 0);
/** A line that walks back in good order keeps its heart. */
export const backs = (b: Body): number => (b.kin === 'steady' || b.kin === 'swift' ? 0 : 1);
/** Where a line has not come up yet, there is only shouting. */
export const farOff = (a: Acies, i: number, my: Act, his: FoeAct): number => (a.late && a.turn <= (a.late[i] ?? 0) && my !== 'press' && !goes(his) && his !== 'close' ? 0.4 : 1);

// —— the enemy's design ——
export interface Tools { mid: number; foot: number[]; horse: number[]; fresh: (i: number) => boolean; inner: (i: number) => number; set: (i: number, act: FoeAct, to?: number) => void; hit: (k: number, act: FoeAct) => void; ride: (p: number) => void }
/** One turn of the design. False when it has run its course, and he fights on in the way of his people. */
export function planDesign(s: GameState, a: Acies, plan: FoePlan[], t: Tools): boolean {
  const { d, at } = a.design!, up = (i: number) => !!a.foe[i]?.up, c = t.mid;
  const go = (i: number, act: FoeAct) => { if (up(i) && a.mine[i].up) t.set(i, a.foe[i].tired > 66 ? 'rest' : act); };
  switch (d) {
    case 'envelop': { // the middle steps back, and the ends come in
      if (a.turn > 5) return false;
      if (a.mine[c].up && a.mine[c].pos >= 1) { for (const i of [c - 1, c + 1]) if (up(i)) t.set(i, 'close', c); } else if (up(c) && a.mine[c].up) { t.set(c, rand(s) < 0.8 ? 'feign' : 'press'); go(rand(s) < 0.5 ? c - 1 : c + 1, 'press'); }
      t.ride(a.turn >= 2 ? 0.8 : 0.35);
      return true;
    }
    case 'oblique': { // one wing does the work of the day, and the other is kept out of it
      if (a.turn > 5 || !up(at) && !up(t.inner(at))) return false;
      const near = t.inner(at);
      go(near, a.turn % 2 ? 'charge' : 'press'); if (a.turn >= 3 || rand(s) < 0.35) go(c, 'press');
      if (up(at)) t.set(at, a.mine[near]?.up && (a.turn >= 2 || !a.mine[at].up) ? 'flank' : 'press', a.mine[near]?.up && (a.turn >= 2 || !a.mine[at].up) ? near : undefined);
      return true;
    }
    case 'wedge': { // all of them behind one point
      if (a.turn > 5 || !up(at) || !a.mine[at].up) return false;
      t.set(at, a.foe[at].tired > 78 ? 'press' : 'charge'); if (a.turn >= 3) t.ride(0.4);
      return true;
    }
    case 'feign': { // a flight, and what waits behind it
      if (a.turn > 5) return false;
      const deep = t.foot.filter((i) => a.mine[i].up && a.mine[i].pos >= 1);
      for (const i of t.foot) if (deep.includes(i)) for (const j of [i - 1, i + 1]) if (up(j) && !deep.includes(j)) t.set(j, 'close', i);
      for (const i of t.foot) if (plan[i].act !== 'close' && (a.turn <= 2 ? i !== (at || c) || rand(s) < 0.4 : i === (a.turn + at) % 3 + 1)) t.set(i, 'feign');
      t.hit(a.turn >= 3 ? 2 : 1, a.turn === 3 ? 'charge' : 'press');
      t.ride(0.6);
      return true;
    }
    case 'ditch': { // he need only stand there till it is dark
      for (const i of t.foot) if (a.foe[i].tired > 30) t.set(i, 'rest'); else if (a.mine[i].tired > 52 && rand(s) < 0.6) go(i, 'press');
      t.ride(0.35);
      return true;
    }
    case 'rush': // everything at once, and then nothing
      if (a.turn > 4) return false;
      if (a.turn <= 2) { for (const i of t.foot) if (t.fresh(i)) go(i, rand(s) < 0.75 ? 'charge' : 'press'); t.ride(0.6); } else t.hit(1, 'press');
      return true;
    default: return false;
  }
}

/** What the turn has done to the ground, and who has come up the road. */
export function fieldAfter(a: Acies, says: string[], join: (b: Body) => void): void {
  const p = a.prize;
  if (p) {
    const m = a.mine[p.lane], f = a.foe[p.lane], had = p.by;
    if (m.up && (!f.up || m.pos >= 1 && m.pos + f.pos >= 1)) p.by = 'mine'; else if (f.up && (!m.up || f.pos >= 1 && m.pos + f.pos >= 1)) p.by = 'foe';
    if (p.by !== had && p.by) {
      says.push(p.by === 'mine' ? TAKEN[p.k] : LOST[p.k]);
      if (p.k === 'camp') for (const b of p.by === 'mine' ? a.foe : a.mine) if (b.up) b.nerve = clamp(b.nerve - CAMP, 1, 100);
    }
  }
  if (a.aid && a.turn === a.aid.on) for (const [who, l] of [['mine', a.mine], ['foe', a.foe]] as const) {
    const h = a.aid[who]; if (!h) continue;
    join(l[h.lane]); for (const b of l) if (b.up) b.nerve = Math.min(100, b.nerve + 6);
    says.push(who === 'mine' ? `${h.name} is here` : `${h.name} has come up against you`);
  }
}
/** what a hill costs those who stand beside it below, in heart a turn, and what the loss of a camp costs an army */
export const HILL = 5, CAMP = 9;
const TAKEN = { hill: 'The hill is yours', ford: 'The crossing is yours: their second line must stay behind', camp: 'You are in their camp, and they can see it' }, LOST = { hill: 'They have the hill', ford: 'They hold the crossing', camp: 'They are in your camp' };
/** Javelins and stones from the hill, on the bodies next to it. */
export function fromHill(a: Acies, mine: number[], foe: number[]): void {
  const p = a.prize; if (p?.k !== 'hill' || !p.by) return;
  for (const j of [p.lane - 1, p.lane, p.lane + 1]) { if (p.by === 'mine' && a.foe[j]?.up) foe[j] += HILL; if (p.by === 'foe' && a.mine[j]?.up) mine[j] += HILL; }
}
/** With the crossing in other hands nothing comes over it behind them. */
export const shut = (a: Acies, who: 'mine' | 'foe'): boolean => a.prize?.k === 'ford' && !!a.prize.by && a.prize.by !== who;
