// What an answer changed and its telling did not say. A result always states its numbers (CLAUDE.md); where a scene ends in
// a sentence alone ("He leaves stiffly."), the change in what a man or a house thinks of you is read from the state and
// added. Only scenes that touch one or two people are treated so: a purge or a succession is told in its own words.
import type { GameState } from './types';
import { gentes, shortName } from './util';

export interface Regard { who: string; people: Map<string, number>; houses: Map<string, number> }
/** What everybody thinks of you now. Pure. */
export function regardNow(s: GameState): Regard {
  return {
    who: s.playerId,
    people: new Map(Object.values(s.people).filter((p) => p.alive && p.id !== s.playerId).map((p) => [p.id, p.opinion])),
    houses: new Map(Object.values(s.families).filter((f) => !f.isPlayer).map((f) => [f.id, f.relation])),
  };
}
const signed = (n: number): string => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;

/** The telling with what it left out. A telling that has a figure of its own, or none at all, stays as it is. Pure. */
export function withUnsaid(s: GameState, was: Regard, told: string): string {
  if (!told || /\d/.test(told) || s.gameOver || s.playerId !== was.who || !s.people[s.playerId]?.alive) return told;
  const people = [...was.people].map(([id, n]) => ({ p: s.people[id], d: Math.round((s.people[id]?.opinion ?? n) - n) })).filter((x) => x.p?.alive && x.d);
  const houses = [...was.houses].map(([id, n]) => ({ f: s.families[id], d: Math.round((s.families[id]?.relation ?? n) - n) })).filter((x) => x.f && x.d);
  if (people.length > 2 || houses.length > 2 || !(people.length + houses.length)) return told;
  const facts = [
    ...people.map(({ p, d }) => `${people.length === 1 ? (p.gender === 'f' ? 'her' : 'his') : `${shortName(p)}'s`} opinion ${signed(d)}`),
    ...houses.map(({ f, d }) => `relation with the ${gentes(f.nomen)} ${signed(d)}`),
  ];
  const line = facts.join(', ');
  return `${told.replace(/\s+$/, '')}${/[.!?”"]$/.test(told.trim()) ? ' ' : '. '}${line[0].toUpperCase()}${line.slice(1)}`;
}
