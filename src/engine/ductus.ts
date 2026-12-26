// A move of the whole line (R783): an enclosure, a turned flank, a wing held back, a wedge, a line fanned out. It is one word of the
// general, and every body does its own part of it, turn after turn, until it is done, called back, or broken. It takes one
// of his orders, on every turn that it lasts; the other is for the place where it goes wrong. What each move is good against is what
// these moves were good against: nothing here is right against everything. The other general has eyes too: he may see it for what it
// is, by dice, and then he answers it. A life has none of it: whoever gives no such word plays the battle that he always played.
import type { Acies, Act, FoeAct, FoePlan, Order } from './acies';
import { ends, says, type Mind } from './mens';
import { rand } from './rng';
import type { GameState } from './types';

export const FIGURES = ['jaws', 'hook0', 'hook4', 'slant0', 'slant4', 'wedge', 'wide', 'all', 'back'] as const;
export type Figure = typeof FIGURES[number];
export interface Ductus { k: Figure; /** the turn it was begun */ on: number; /** the turn on which the other side saw it for what it is */ seen?: number; /** that they are in the hollow has been said */ told?: true }

const acts = (o: Order): boolean => ['stand', 'hold', 'press', 'give', 'wheel'].includes(o.act);
const last = (a: Acies): number => a.mine.length - 1;
/** What the line is about when these orders are given: a move that was begun before, one that begins now, or none any more. */
export const manOf = (a: Acies, given: readonly Order[]): Ductus | undefined => { const o = given.find((x) => x.act === 'move'); return o?.fig ? { k: o.fig, on: a.turn } : given.some((x) => x.act === 'recall') ? undefined : a.man; };
export const under = (a: Acies, given: readonly Order[]): Acies => { const man = manOf(a, given); return man === a.man ? a : { ...a, man }; };
/** the same move from the other hand */
const turned = (a: Acies, k: Figure, i: number): number => (k.endsWith('4') ? last(a) - i : i);

/** What a body does in it now. `i` is counted from the wing that strikes. */
function part(a: Acies, k: Figure, i: number, t: number, at: (j: number) => number): [Act, number?] {
  const c = 2, me = a.mine[at(i)], foe = (j: number) => a.foe[at(j)];
  switch (k) {
    case 'jaws': { // the middle gives; when they are in the hollow the sides turn in upon them, and the horse if it is free
      const drawn = inside(a);
      if (i === c) return me.pos > (a.rule ? -1 : -2) && !(drawn && t >= 2) ? ['give'] : ['hold'];
      if (i === 1 || i === 3) return drawn ? ['wheel', c] : ['hold'];
      return foe(i).up ? ['press'] : ['wheel', i ? 3 : 1];
    }
    case 'hook0': case 'hook4': // one wing goes round, and the rest hold them where they are
      if (i === 0) return t >= 1 && foe(1).up ? ['wheel', 1] : foe(0).up ? ['press'] : ['wheel', 1];
      return i === 1 ? ['hold'] : i === 4 && foe(4).up ? ['hold'] : ['stand'];
    case 'slant0': case 'slant4': // the weight on one side, and the other kept out of it
      return i <= 1 ? (foe(i).up ? ['press'] : ['wheel', i + 1]) : i === c ? ['stand'] : me.pos > (i === 4 ? -2 : -1) ? ['give'] : ['hold'];
    case 'wedge': // through the middle, and out to both sides behind them
      return i === c ? (foe(c).up ? ['press'] : ['wheel', foe(1).up ? 1 : 3]) : i === 1 || i === 3 ? (foe(c).up && t >= 1 ? ['wheel', c] : ['hold']) : ['hold'];
    case 'wide': return i === 0 || i === 4 ? (foe(i).up ? ['press'] : ['wheel', i ? 3 : 1]) : ['stand'];
    case 'all': return foe(i).up ? ['press'] : ['wheel', i < c ? i + 1 : i - 1];
    default: return me.pos > -1 && t < 2 ? ['give'] : ['hold'];
  }
}
/** What every body does in the move now, where nothing else was ordered. */
export function partsOf(a: Acies): Order[] {
  const m = a.man; if (!m || a.mine.length !== 5) return []; const at = (j: number) => turned(a, m.k, j), out: Order[] = [];
  for (let i = 0; i < 5; i++) {
    const lane = at(i), b = a.mine[lane]; if (!b.up) continue;
    let [act, to] = part(a, m.k, i, a.turn - m.on, at); if (to !== undefined) to = at(to);
    if (act === 'wheel' && !(to !== undefined && a.foe[to]?.up)) { act = a.foe[lane].up ? 'press' : 'stand'; to = undefined; }
    if (act !== 'wheel' && act !== 'stand' && !a.foe[lane].up) act = 'stand';
    if (b.tired > 72 && act === 'press') act = 'hold'; // nobody runs who cannot stand
    out.push({ lane, act, ...(to === undefined ? {} : { to }) });
  }
  return out;
}
/** The orders of a turn: what he gave, and the parts of the move for all others. */
export function whole(b: Acies, given: readonly Order[]): readonly Order[] { const a = under(b, given); if (!a.man) return given; const l = partsOf(a).filter((o) => !given.some((q) => q.lane === o.lane && acts(q))); return l.length ? [...given, ...l] : given; }
const at0 = (a: Acies, i: number): number => (a.man!.k.endsWith('4') ? last(a) - i : i);
/** They have come into the hollow after a middle that went back. */
export const inside = (a: Acies): boolean => a.man?.k === 'jaws' && a.mine[2].up && a.foe[2].up && a.mine[2].pos <= -1 && a.foe[2].pos >= 1;
/** What the shape itself does, whatever the orders are: a thin line is hard to go round, a thick one hard to break. Strikes, and what is taken. */
export function shape(a: Acies, lane: number): [atk: number, vul: number] {
  if (a.rule && a.man!.k !== 'all') return [1, 1]; // a famous day has rules of its own for what a shape is worth (R829)
  const m = a.man!, i = at0(a, lane), wing = i === 0 || i === last(a);
  switch (m.k) {
    case 'jaws': return i === 2 ? [inside(a) ? 1.15 : 1, 0.82] : [1, 1]; // they go back because they were told to, and nobody runs
    case 'hook0': case 'hook4': return i === 0 ? [m.seen ? 1.02 : 1.08, 1] : i === 1 ? [1, 0.88] : [1, 1];
    case 'slant0': case 'slant4': return i <= 1 ? [m.seen ? 1.05 : 1.12, 1] : i >= 3 ? [1, m.seen ? 0.92 : 0.84] : [1, 1];
    case 'wedge': return i === 2 ? (a.turn === m.on ? [1.08, 0.9] /* it has to gather way */ : [m.seen ? 1.24 : 1.42, m.seen ? 0.82 : 0.73]) : wing ? [1, 1.08] : [1, 0.9];
    case 'wide': return wing ? [1.15, 0.9] : [0.92, 1.12];
    case 'all': return a.turn === m.on ? [1.08, 1] : [0.96, 1.05];
    default: return [1, 0.9];
  }
}
/** What a turn upon a neighbour's enemy is worth more in it: men who are packed in a hollow, or who only stand and look the other way. */
export function beside(a: Acies, to: number): number {
  const k = a.man!.k; if (a.rule) return 1; if (k === 'jaws') return to === 2 && inside(a) ? 1.5 : 1;
  if (k.startsWith('hook')) return a.man!.seen ? 1 : ['stand', 'rest', 'shoot'].includes(a.plan[to]?.act ?? '') ? 1.38 : 1;
  return k === 'wedge' ? 1.15 : 1;
}
/** The sides of the hollow stand before their middle on purpose, with their shields to it. */
export const drawnIn = (a: Acies, j: number): boolean => a.man?.k === 'jaws' && j === 2 && a.mine[2].up;
/** how much of a ride round the end gets home */
export const aroundEnd = (a: Acies): number => (a.man?.k === 'wide' ? 0.45 : 1);

/** It is over when nothing is left of it to be done. */
export function doneWith(a: Acies): boolean { const m = a.man; if (!m) return false; const t = a.turn - m.on, c = 2, f = (j: number) => a.foe[turned(a, m.k, j)]; return m.k === 'jaws' ? !f(c).up || !a.mine[2].up : m.k.startsWith('hook') ? !f(0).up && !f(1).up : m.k.startsWith('slant') ? !f(0).up && !f(1).up && !f(2).up : m.k === 'wedge' ? !f(c).up && t >= 2 || !a.mine[2].up : m.k === 'all' ? t >= 3 : m.k === 'back' ? t >= 3 : false; }

const CALLED: Record<string, string> = { jaws: 'The enclosure', hook: 'The turned flank', slant: 'The blow from one side', wedge: 'The wedge', wide: 'The long line', all: 'The advance', back: 'The step back' };
/** A move that ends by itself is said to have ended, once, and why: the order had stood there for three turns, was gone, and nobody had said a word (R789b). */
export const overSay = (a: Acies): string => { const m = a.man!, name = CALLED[m.k.replace(/\d/, '')]; return (m.k === 'jaws' || m.k === 'wedge') && !a.mine[2].up ? `${name} is over: your middle is broken` : `${name} is over: give new orders`; };
/** He had seen the hollow, and has come into it all the same: then he did not keep out of it. */
export function walkedIn(m: Mind): void { if (m.why === WORD.jaws) m.why = 'He saw the trap in your middle, and still came in.'; }

const WORD: Record<string, string> = { jaws: 'He saw the trap in your middle, and kept out of it.', hook: 'He saw your wing going round, and turned men to meet it.', slant: 'He saw which side you kept back, and went for it.', wedge: 'He saw the blow for his middle coming.', wide: 'He saw how thin your line was, and went for the middle.', all: 'He saw you come on all together, and let you tire.', back: 'He saw you go back, and let his men rest.' };
/** He may see it for what it is, the sooner the better he reads you and the oftener you have done it; and then he answers it, more often than not. */
export function answer(s: GameState, a: Acies, m: Mind): void {
  const d = a.man; if (!d || a.turn <= d.on) return;
  const key = `m${d.k.replace(/\d/, '')}`, known = m.ways?.k[key] ?? 0;
  if (d.seen === undefined) { if (rand(s) >= Math.min(0.75, 0.04 + 0.16 * m.w + 0.6 * known + 0.15 * ((a.moves ?? 1) - 1) + 0.04 * (d.on - 1) /* by then he knows how your line stands */)) return; a.man = { ...d, seen: a.turn }; says(m, a.turn, inside(a) || d.told ? 'He saw the trap in your middle when he was in it.' : WORD[d.k.replace(/\d/, '')], true); }
  const at = (j: number) => turned(a, d.k, j), set = (j: number, act: FoeAct, to?: number) => { const i = at(j); if (!a.foe[i].up || (act === 'charge' && a.foe[i].tired > 62) || (act === 'flank' && !ends(a, i)) || (act === 'shoot' && !(a.shots ?? 0)) || rand(s) > 0.72) return; const p: FoePlan = { act }; if (to !== undefined) p.to = at(to); a.plan[i] = p; }, send = (j: number) => { if (a.foeReserve && a.second === undefined && rand(s) < 0.6) a.second = at(j); };
  switch (d.k) {
    case 'jaws': set(2, a.foe[2].pos >= 1 ? 'feign' : a.shots ? 'shoot' : 'rest'); set(1, 'stand'); set(3, 'stand'); break; // out of it again, and nobody goes in
    case 'hook0': case 'hook4': set(0, 'press'); set(1, 'stand'); set(3, 'press'); send(1); break;
    case 'slant0': case 'slant4': set(3, 'press'); set(4, 'flank', 3); set(1, 'feign'); send(1); break;
    case 'wedge': set(2, 'feign'); set(1, 'press'); set(3, 'press'); send(2); break;
    case 'wide': set(2, 'charge'); set(1, 'press'); set(3, 'press'); break;
    case 'all': set(1, 'feign'); set(2, 'feign'); set(3, 'feign'); break;
    default: set(1, 'rest'); set(2, 'rest'); set(3, 'rest'); // whoever goes back is left to it
  }
}
/** On a famous day (Conquest's great battles) the word for all of them takes every order of the turn: with one more it was better play than any (R829). */
export const costs = (a: Acies): number => (a.rule ? 2 : 1);
/** Whether such a word can be given now: to five bodies, of which three still stand. While one is carried out there is no other; and it
 *  takes time: on the last turns, before anybody can answer it, it was five orders for one. */
export const NEEDS = 3;
export const canMove = (a: Acies): boolean => !a.over && !a.man && !a.small && a.mine.length === 5 && a.mine.filter((b) => b.up).length >= 3 && a.turn <= a.of - NEEDS;
/** It begins, or it is called back; the other things that he orders are for acies.ts. */
export function word(a: Acies, given: readonly Order[]): void { const man = manOf(a, given); if (man === a.man) return; if (man) { a.man = man; a.moves = (a.moves ?? 0) + 1; } else delete a.man; }
