// A race in the Circus, lived from the bench (R574): seven laps told in three steps, with the money on them in play until the
// end. Here is the running of it; the scenes are in engine/race.ts and the picture in ui/raceArt.ts.
// How likely your colour is to win is one figure that moves from step to step, and what you see follows from it. It moves
// evenly up and down, so a bet kept to the end wins as often as the odds it was made at.
import type { GameState } from './types';
import { chance, pick, randInt } from './rng';
import { LOST_HOW } from '../data/toldTexts';
import { raceTale } from './told';

/** what an offer costs against the true odds */
export const BOOK = 0.9;
export const SALE = 0.85;
export const NEW_BET = 500;
export const SHOUT = -1;

/** The four chariots, in the order in which they were drawn for the gates: green, blue, red, white. */
export const TEAMS4 = ['green', 'blue', 'red', 'white'] as const;
export interface Bet { /** 0 to 3 */ mine: number; who: string; p: number; stake: number; gain: number; names: string[] }
type Ctx = Record<string, string | number>;

/** Your colour's place, for its chance of winning. */
const placeOf = (p: number, last: boolean): number => (p >= 0.5 ? 0 : p >= 0.27 ? 1 : p >= 0.11 || last ? 2 : 3);
/** The order on the sand: yours where the odds put it, the others as they were, with one of them perhaps gone past another. */
function run(s: GameState, was: string, mine: number, p: number, out: number): string {
  const rest = was.split('').map(Number).filter((x) => x !== mine && x !== out);
  if (rest.length > 1 && chance(s, 0.5)) { const i = randInt(s, 0, rest.length - 2); [rest[i], rest[i + 1]] = [rest[i + 1], rest[i]]; }
  rest.splice(Math.min(placeOf(p, out >= 0), rest.length), 0, mine);
  return [...rest, ...(out >= 0 ? [out] : [])].join('');
}
/** A step of a fair game: up or down by the same amount. */
export function step(s: GameState, p: number): number { const d = Math.min(p, 1 - p) * 0.55; return chance(s, 0.5) ? p + d : p - d; }

/** The chariots are off. The first scene is put in the queue; the money is paid at the finish. */
export function startRace(s: GameState, b: Bet): void {
  const p = step(s, b.p);
  s.pending.unshift({ eventId: 'race_laps', ctx: { p: Math.round(p * 1000), mine: b.mine, who: b.who, stake: b.stake, gain: b.gain, names: b.names.join('|'), out: -1, order: run(s, '0123', b.mine, p, -1), say: randInt(s, 0, 2) } });
}
/** On to the last turn: one of the others may be wrecked on the way. */
export function nextLap(s: GameState, c: Ctx): void {
  const p = step(s, Number(c.p) / 1000), mine = Number(c.mine), others = String(c.order).split('').map(Number).filter((x) => x !== mine);
  const out = chance(s, 0.55) ? pick(s, others) : -1;
  s.pending.unshift({ eventId: 'race_turn', ctx: { ...c, p: Math.round(p * 1000), out, order: run(s, String(c.order), mine, p, out), say: randInt(s, 0, 2) } });
}
/** The finish. */
export function finish(s: GameState, c: Ctx): void {
  const won = chance(s, Number(c.p) / 1000), mine = Number(c.mine), order = String(c.order).split('').map(Number); let out = Number(c.out);
  const tale = raceTale(s, won, String(c.who), order.indexOf(mine), out < 0), how = won ? 'first' : LOST_HOW[tale.n];
  const rest = order.filter((x) => x !== mine && x !== out);
  // the words say how it ended for him, and the picture and his place go by them
  if (how === 'out') { rest.push(mine); out = mine; } else { rest.splice(how === 'first' ? 0 : how === 'second' ? 1 : rest.length, 0, mine); if (out >= 0) rest.push(out); }
  s.pending.unshift({ eventId: 'race_end', ctx: { ...c, won: won ? 1 : 0, out, order: rest.join(''), line: tale.text.replace(/^./, (x) => x.toUpperCase()) } });
}

/** What the picture shows of it. */
export interface RaceLook { names: string[]; order: number[]; mine: number; out: number; lap: number; over: boolean }
export const raceLook = (c: Ctx, id: string): RaceLook => ({
  names: String(c.names ?? '').split('|'), order: String(c.order ?? '0123').split('').map(Number), mine: Number(c.mine ?? 0), out: Number(c.out ?? -1),
  lap: id === 'race_laps' ? 4 : id === 'race_turn' ? 6 : 7, over: id === 'race_end',
});
const NTH = ['first', 'second', 'third', 'last'];
/** Where yours stands, in words. */
export function standing(c: Ctx, over = false): string {
  const l = raceLook(c, 'race_laps'), at = l.order.indexOf(l.mine), n = l.order.length - (l.out >= 0 ? 1 : 0);
  if (l.out === l.mine) return 'Yours did not finish';
  const place = at === n - 1 && at > 0 ? 'last' : NTH[at];
  return `Yours ${over ? 'came' : 'are'} ${place}${over || at === 0 ? '' : `, behind ${l.names[l.order[at - 1]]}`}`;
}
