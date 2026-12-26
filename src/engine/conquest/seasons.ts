// Conquest: the year (R735). Winter is the season that a general decides by: an army in a town of its own is made whole again
// for nothing, one that marches pays in men, the passes are shut and the sea is not safe. In autumn the harvest pays.
import { rand } from '../rng';
import { cornAt, giver, newSeason } from './boons';
import { armiesOf, CAP, dice, fed, has, near, placeOf, seasonAt, sideOf, steps, war, wintry, type Army, type Conquest, type News, type Who } from './state';

export const COLD = 0.1, STORM = 0.3, REST = 18;
/** Winter is felt there. */
export const coldAt = (c: Conquest, at: string): boolean => wintry(c) && !placeOf(c, at).dry;
/** The share of the men that a march there costs now. */
export const tollOf = (c: Conquest, a: Army, to: string): number => (coldAt(c, to) && !has(a, 'store') && !cornAt(c, a.side) ? ((war(c).pace ?? 4) > 4 ? COLD / 2 : COLD) : 0);
export const overSea = (c: Conquest, from: string, to: string): boolean => near(c, from).some((n) => n.to === to && n.sea);
/** The chance that a crossing is blown back. */
export const stormOn = (c: Conquest, from: string, to: string): number => (wintry(c) && overSea(c, from, to) ? STORM : 0);
export function thin(a: Army, share: number): void { for (const u of a.units) u.men = Math.max(Math.min(30, u.men), Math.round(u.men * (1 - share))); }
/** In a town of its own that bread reaches: quarters. */
export const quartered = (c: Conquest, a: Army, f = fed(c, a.side)): boolean => c.towns[a.at].owner === a.side && f.has(a.at);

/** What a side finds of the season when its turn begins, before its armies are given their steps. */
export function dawn(c: Conquest, side: Who, say: (c: Conquest, n: News) => void): void {
  const f = fed(c, side), me = side === c.me, spring = c.turn > 1 && wintry(c, c.turn - 1) && !wintry(c), s = seasonAt(c);
  for (const a of armiesOf(c, side)) {
    if (spring && !a.marched && quartered(c, a, f)) for (const u of a.units) u.men = Math.min(100, u.men + REST);
    if (spring && !quartered(c, a, f) && !has(a, 'store') && !placeOf(c, a.at).dry && !cornAt(c, side)) { thin(a, 0.08); say(c, { at: a.at, by: side, kind: 'snow', text: `The winter in the open had cost ${a.chief.name} men`, good: !me }); }
    if (a.shaken && a.shaken <= c.turn) delete a.shaken;
    if (a.marched) delete a.sat; else a.sat = (a.sat ?? 0) + 1;
    delete a.tired; delete a.watch; delete a.marched; delete a.back;
  }
  // the young men of a crowded country, twice a year
  const k = (s === 'Spring' || s === 'Autumn') && c.turn > 1 && newSeason(c) ? giver(c, side, 'recruits') : undefined;
  if (k) {
    const d = steps(c, k), a = armiesOf(c, side).filter((x) => x.units.length < CAP && f.has(x.at)).sort((x, y) => (d[x.at] ?? 99) - (d[y.at] ?? 99))[0];
    if (a) { a.units.push({ k: 'foot', men: 100, vet: 0 }); say(c, { at: k, by: side, kind: 'join', text: `The young men of ${placeOf(c, k).name.replace(/^The /, 'the ')} join ${me ? a.chief.name : sideOf(c, side).name}`, good: me }); }
  }
}
/** Does the sea let them over? One ship and one man in seven are the price of a storm. */
export function blown(c: Conquest, a: Army, to: string): boolean {
  const p = stormOn(c, a.at, to); if (!p || rand(dice(c)) >= p) return false;
  thin(a, 0.14); c.ships[a.side] = Math.max(0, c.ships[a.side] - 1); return true;
}
