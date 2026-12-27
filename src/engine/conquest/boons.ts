// Conquest: what a place gives beside its silver (R735, data/conquest/shape.ts Boon). It gives it to the side that holds it,
// as long as no enemy stands before it and it has not been burnt. Each is one thing that can be felt, and said in a line.
import { warOf, type Boon, type Kind } from '../../data/conquest';
import { isPass } from '../../data/conquest/passes';
import { exiled, seasonAt, seasonNo, type Conquest, type Who } from './state';

/** Which place of a side gives this now. */
export function giver(c: Conquest, side: Who, g: Boon): string | undefined {
  const p = warOf(c.war).places;
  for (const k in p) if (p[k].gives === g && c.own?.dead !== k && c.towns[k].owner === side && (c.towns[k].poor ?? 0) <= c.turn && !c.armies.some((a) => a.at === k && a.side !== side)) return k;
  return undefined;
}
export const MINED = 3;
export const mined = (c: Conquest, side: Who): number => (giver(c, side, 'mines') ? MINED : 0);
export const cornAt = (c: Conquest, side: Who): boolean => !!giver(c, side, 'corn');
/** In the first turn of autumn the open country is worth a silver a place. */
export const newSeason = (c: Conquest, turn = c.turn): boolean => turn <= 1 || seasonNo(c, turn) !== seasonNo(c, turn - 1);
export const harvest = (c: Conquest, paying: readonly string[], turn: number): number => { const w = warOf(c.war); return seasonAt(c, turn) === 'Autumn' && newSeason(c, turn) ? paying.filter((k) => w.places[k].rank === 'open').length : 0; };
/** A side that is left with a third of the places, or fewer: every man at home takes up arms, and foot is cheaper. */
export const pressed = (c: Conquest, side: Who): boolean => { let n = 0, all = 0; for (const k in c.towns) { all++; if (c.towns[k].owner === side) n++; } return n * 3 <= all; };
/** What a boon takes off a price. */
export function cheaper(c: Conquest, side: Who, what: Kind | 'fill' | 'ships', full: number): number {
  const price = what !== 'ships' && what !== 'fill' && exiled(c, side) ? full + 1 : full;
  if (what === 'foot' && pressed(c, side)) return price - 1;
  if (what === 'horse' && giver(c, side, 'stud')) return price - 2;
  if (what === 'light' && giver(c, side, 'archers')) return price - 1;
  if (what === 'fill' && giver(c, side, 'arms')) return Math.ceil(price / 2);
  if (what === 'ships' && giver(c, side, 'docks')) return price - 2;
  return price;
}
/** How much the staff want a place for what it gives. */
export const WANTED: Record<Boon, number> = { mines: 2.4, engineers: 1.5, recruits: 1.6, corn: 1.1, arms: 1.2, stud: 1, docks: 0.9, archers: 0.7 };
/** A road over the mountains is shut in winter, but for a man who marches as others do not; and a bridge can be down. */
export const shutRoad = (c: Conquest, a: string, b: string, hardy: boolean): 'snow' | 'bridge' | undefined => {
  const w = warOf(c.war), s = c.shut;
  if (c.asks?.some((k) => k.id === 'bridge' && ((k.at === a && k.who === b) || (k.at === b && k.who === a)))) return 'bridge'; // it is down until somebody has said what is to be done
  if (s && s.until > c.turn && ((s.a === a && s.b === b) || (s.a === b && s.b === a))) return 'bridge';
  return !hardy && seasonAt(c) === 'Winter' && isPass(w, a, b) ? 'snow' : undefined;
};
