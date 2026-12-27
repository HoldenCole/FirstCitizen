// Conquest: no war begins as the last one did (R743). Officers have changed places, an army has other men in it, there is a
// little more silver or a little less for both, the peoples of neither side lean this way or that, and in one of the first turns
// something happens that nobody looked for. Whatever it is falls on both sides alike.
import type { Kind, WarId } from '../../data/conquest';
import type { Habit } from '../../data/conquest/strategies';
import { rand, shuffle } from '../rng';
import type { Habits } from './habits';
import { knownFor } from './habits';
import { thin } from './seasons';
import { look } from './sight';
import { newConquest, offered, say, seatOf, thirds } from './rules';
import { setOut } from './strategy';
import { armiesOf, CAP, dice, held, other, placeOf, sideOf, steps, war, type Army, type Conquest, type Level, type Who } from './state';

export const LEANS = 0.12;
/** A war as it is begun from its page. (newConquest alone sets the pieces as they are always set: for the lesson, and for the tests.) */
export function openWar(id: WarId, me: Who, level: Level, seed: number, habits?: Habits): Conquest { const c = newConquest(id, me, level, seed); vary(c, habits); look(c); return c; }
/** Hiero was Rome's friend until he died, in 215 BC. */
const hiero = (c: Conquest): boolean => c.war === 'hannibal';
export function vary(c: Conquest, habits?: Habits): void {
  const s = dice(c), extra = Math.floor(rand(s) * 5) - 1; c.silver = [Math.max(1, c.silver[0] + extra), Math.max(1, c.silver[1] + extra)];
  for (const side of [0, 1] as const) {
    const l = armiesOf(c, side), under = l.filter((a) => !a.chief.general);
    // the general keeps his army; the others are sent where they are sent
    for (const a of under) if (rand(s) < 0.4) { const x = offered(c, side)[0]; if (x) { c.hired = c.hired.filter((n) => n !== a.chief.name); a.chief = { name: x.name, gift: x.gift, health: 100 }; c.hired.push(x.name); } }
    if (under.length > 1 && rand(s) < 0.5) { const [a, b] = shuffle(s, [...under]); [a.chief, b.chief] = [b.chief, a.chief]; }
    for (const a of l) if (rand(s) < 0.45) { const u = a.units.find((x) => x.k === 'foot' && !x.name), kinds = (['horse', 'light', 'guard'] as Kind[]).filter((k) => sideOf(c, side).units[k]); if (u && a.units.length > 3 && kinds.length) u.k = kinds[Math.floor(rand(s) * kinds.length)]; }
  }
  const t = thirds(c); if (t.length) { c.lean = {}; for (const k of t) { const r = rand(s); if (r < 0.6) c.lean[k] = r < 0.3 || (hiero(c) && k === 'syracusae') ? 0 : 1; } }
  c.luck = { turn: 2 + Math.floor(rand(s) * 4), id: Math.floor(rand(s) * 1000) };
  if (habits) c.habits = habits;
  const h = c.level === 'easy' ? undefined : knownFor(c), he = other(c.me);
  if (h) ready(c, he, h, ((habits?.run?.[h] ?? 2) > 3 ? 2 : 1) + (c.level === 'hard' ? 1 : 0));
  setOut(c, he);
}
/** He has heard of you, and has had the winter to think about it: what you did most in your last wars finds him prepared, and the better the longer you have done it. */
function ready(c: Conquest, he: Who, h: Habit, much: number): void {
  const seat = seatOf(c, he), walls = held(c, he).filter((x) => placeOf(c, x).rank !== 'open'), mine = armiesOf(c, he);
  const more = (a: Army, k: Kind = 'foot'): void => { for (let i = 0; i < much; i++) { const u = a.units.length < CAP ? undefined : a.units.find((x) => x.k !== 'guard' && !x.vet); if (u) u.vet = 1; else if (a.units.length < CAP) a.units.push({ k, men: 100, vet: 0 }); } };
  if (h === 'storm') for (const k of walls) c.towns[k].garr += much + (k === seat ? 0 : 1);
  if (h === 'dash') { c.towns[seat].garr += 1 + much; c.silver[he] += 2 * much; const d = steps(c, seat), a = mine.slice().sort((x, y) => (d[x.at] ?? 99) - (d[y.at] ?? 99)).slice(0, 2); for (const x of a) { x.dug = true; more(x, sideOf(c, he).units.guard ? 'guard' : 'foot'); } }
  if (h === 'field') for (const a of mine) { a.dug = true; a.units.filter((u) => u.k === 'foot').slice(0, 2 + much).forEach((u) => { u.vet = Math.min(2, u.vet + 1); }); more(a, sideOf(c, he).units.guard ? 'guard' : 'foot'); }
  if (h === 'ships') c.ships[he] += much;
  if (h === 'burn') { c.silver[he] += 2 + 3 * much; for (const a of mine) more(a); }
  if (h === 'sit') { c.silver[he] += 2 + 2 * much; for (const a of mine) more(a, sideOf(c, he).units.horse ? 'horse' : 'foot'); }
  if (h === 'court') for (const k of thirds(c)) (c.lean ??= {})[k] = he;
}
type Luck = { ok?: (c: Conquest) => boolean; text: string; run: (c: Conquest) => void };
const both = (f: (side: Who) => void): void => { f(0); f(1); };
const big = (c: Conquest, side: Who) => armiesOf(c, side).sort((x, y) => y.units.length - x.units.length || x.id - y.id);
export const LUCK: Luck[] = [
  { text: 'An early harvest: 3 silver for each side', run: (c) => both((w) => { c.silver[w] += 3; }) },
  { ok: (c) => !!big(c, 0).length && !!big(c, 1).length, text: 'Fever in both camps: the largest armies lose one man in six', run: (c) => both((w) => { const a = big(c, w)[0]; if (a) thin(a, 0.16); }) },
  { ok: (c) => war(c).lanes.length > 0 && c.ships[0] > 1 && c.ships[1] > 1, text: 'A storm at sea: each side loses a ship', run: (c) => both((w) => { c.ships[w]--; }) },
  { ok: (c) => [0, 1].every((w) => big(c, w as Who).some((a) => a.units.length < CAP)), text: 'Word of plunder goes round: each side is joined by a band', run: (c) => both((w) => { const a = big(c, w).filter((x) => x.units.length < CAP).pop(); a?.units.push({ k: 'foot', men: 100, vet: 0 }); }) },
  { ok: (c) => [0, 1].every((w) => held(c, w as Who).some((k) => c.towns[k].garr > 1)), text: 'The earth shakes: on each side a wall loses a band', run: (c) => both((w) => { const k = held(c, w).filter((x) => c.towns[x].garr > 1 && placeOf(c, x).rank === 'walls')[0] ?? held(c, w).find((x) => c.towns[x].garr > 1); if (k) c.towns[k].garr--; }) },
  { ok: (c) => c.silver[0] > 1 && c.silver[1] > 1, text: 'The harvest fails: each side pays 2 silver for corn', run: (c) => both((w) => { c.silver[w] = Math.max(0, c.silver[w] - 2); }) },
];
/** The one thing that nobody looked for, on its turn. */
export function befall(c: Conquest): void {
  const l = c.luck; if (!l || l.turn !== c.turn) return; const can = LUCK.filter((x) => !x.ok || x.ok(c)), x = can[l.id % can.length]; delete c.luck; x.run(c); say(c, { at: held(c, c.me)[0], by: 2, kind: 'word', text: x.text, good: true });
}
