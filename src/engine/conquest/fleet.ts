// Conquest: the ships by themselves (R735). Once in a turn a fleet goes out against a port: the stronger fleet burns it, the
// weaker one has to fight for it. While it is out it does not guard its own coast.
import { rand } from '../rng';
import { giver } from './boons';
import { MODULES } from './seam';
import { beatenAtSea, settleFight, seaChance } from './rules';
import { dice, did, held, near, other, placeOf, sideOf, wintry, type Conquest, type Fight, type News, type Who } from './state';
import type { Result } from './rules';

type Say = (c: Conquest, n: News) => void;
export const SAILS = 3, SEARAID = 2, /** a harbour that was burnt has nothing to take for so long: two of them in turn paid for a war (R779) */ EMPTY = 4, /** a harbour with walls has engines on them */ ENGINES = 0.2;
/** The chance that a raid costs a ship. */
export const riskAt = (c: Conquest, at: string): number => Math.max(wintry(c) ? 0.3 : 0, placeOf(c, at).rank === 'open' ? 0 : ENGINES);
/** The ports that a side's ships can reach from its own, along the lanes. */
export function shores(c: Conquest, side: Who): Set<string> {
  const q = held(c, side).filter((k) => placeOf(c, k).port), out = new Set(q);
  for (let k = q.shift(); k !== undefined; k = q.shift()) for (const n of near(c, k)) if (n.sea && !out.has(n.to)) { out.add(n.to); q.push(n.to); }
  return out;
}
/** What the ships can do there: burn the coast, or fight for it. */
export function sailTo(c: Conquest, side: Who, at: string): 'raid' | 'fight' | undefined {
  if (c.turn < SAILS || c.fight || c.sailed?.[side] || c.ships[side] < 1 || !placeOf(c, at).port || c.towns[at].owner === side || !shores(c, side).has(at)) return undefined;
  if (c.ships[side] > c.ships[other(side)]) return (c.towns[at].poor ?? 0) <= c.turn && !emptied(c, at) ? 'raid' : undefined;
  return c.towns[at].owner === 2 || c.ships[other(side)] < 1 ? undefined : 'fight';
}
export const emptied = (c: Conquest, at: string): boolean => (c.towns[at].bare ?? 0) > c.turn;
export function sail(c: Conquest, side: Who, at: string, say: Say): boolean {
  const way = sailTo(c, side, at); if (!way) return false;
  (c.sailed ??= [false, false])[side] = true; did(c, side, way === 'raid' ? 'searaid' : 'seek');
  if (way === 'raid') { plunder(c, side, at, say); return true; }
  const attack = side === c.me; c.fight = { kind: 'sea', at, from: at, mine: -1, attack, p: seaChance(c, c.me), garr: 0, used: [], hisUsed: [], fleet: true };
  if (!attack && !MODULES.sea) settleFight(c);
  return true;
}
function plunder(c: Conquest, side: Who, at: string, say: Say): number {
  const p = placeOf(c, at), mine = side === c.me;
  if (rand(dice(c)) < riskAt(c, at)) { c.ships[side]--; say(c, { at, by: side, kind: 'snow', text: `${mine ? 'You lose' : `${sideOf(c, side).name} ${/^The /.test(sideOf(c, side).name) ? 'lose' : 'loses'}`} a ship off ${p.name}`, good: !mine }); }
  const g = SEARAID + (giver(c, side, 'docks') ? 1 : 0); c.silver[side] += g; c.towns[at].poor = Math.max(c.towns[at].poor ?? 0, c.turn + 1); c.towns[at].bare = c.turn + EMPTY; if (c.towns[at].owner === 2) c.ill[side]++;
  say(c, { at, by: side, kind: 'raid', text: `${mine ? 'Your' : sideOf(c, side).people} ships burn the harbour of ${p.name}: ${g} silver`, good: mine });
  return g;
}
/** The end of a battle of fleets. */
export function fleetOver(c: Conquest, f: Fight, won: boolean, say: Say): Result {
  const he = other(c.me), loser = won ? he : c.me, came = f.attack ? c.me : he, sunk = Math.min(2, c.ships[loser]); c.ships[loser] -= sunk; beatenAtSea(c, loser);
  if (won) c.tally.won++; else c.tally.lost++;
  say(c, { at: f.at, by: won ? c.me : he, kind: 'battle', text: `${won ? 'You win' : 'You lose'} at sea off ${placeOf(c, f.at).name}`, good: won });
  const silver = loser !== came && c.phase !== 'over' ? plunder(c, came, f.at, say) : 0;
  return { won, at: f.at, kind: 'sea', bands: 0, hisBands: 0, men: 1, his: 1, silver: won ? silver : 0, sunk };
}
