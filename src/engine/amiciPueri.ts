// How each boy of his own choosing became a friend, and what table he has at home (R609): the words are data/amiciPueri.ts.
// Which way and which table a boy has is settled once and kept, and the house counts on from son to son, so that ten friends
// have ten ways. No dice.
import type { GameState, Person } from './types';
import { TABLES, WAYS, WAYS_BIG, type Table, type Way } from '../data/amiciPueri';
import { age, player, shortName } from './util';

/** The next of the list that nobody of this house has had; it begins at another place in each game. */
/** The ways of small boys are the first ten; a boy of twelve or more has the rest (R878). */
const YOUNG = WAYS.length - WAYS_BIG, BIG = 12;
function own(s: GameState, key: 'pue_way_' | 'pue_cena_', count: 'boyWays' | 'boyTables', id: string, n: number): number {
  const k = `${key}${id}`;
  const got = s.flags[k];
  if (got !== undefined) return got;
  const used = s.flags[count] ?? 0;
  s.flags[count] = used + 1;
  const big = key === 'pue_way_' && age(s, player(s)) >= BIG;
  const v = big ? YOUNG + (Math.abs(s.seed) + used) % WAYS_BIG : (Math.abs(s.seed) + used * 3) % n; // 3 has no factor in common with 8 or 10
  s.flags[k] = v;
  return v;
}
/** `n` is what lies between them after this meeting: 1 and 2 are meetings, 3 is for life. */
export function meeting(s: GameState, p: Person, n: number): string {
  const fresh = s.flags[`pue_way_${p.id}`] === undefined, w = WAYS[own(s, 'pue_way_', 'boyWays', p.id, YOUNG)];
  // friends at the first game, as a joke may make them (child_bully): the beginning is told with the end
  return (n >= 3 ? (fresh ? `${w.first}\n\n${w.sworn}` : w.sworn) : n === 2 ? w.second : w.first).replace(/\bN\b/g, p.praenomen || shortName(p));
}
/** What he and you remember of it as men; nothing for a friend made before this was kept. */
export const remembered = (s: GameState, id: string): string | undefined => { const w: Way | undefined = WAYS[s.flags[`pue_way_${id}`] ?? -1]; return w?.memory; };
export const dined = (s: GameState, id: string): boolean => s.flags[`pue_cena_${id}`] !== undefined;
export const tableOf = (s: GameState, id: string): number => own(s, 'pue_cena_', 'boyTables', id, TABLES.length);
export function table(s: GameState, p: Person, v: unknown): Omit<Table, 'text'> & { text: () => string } {
  const t = TABLES[Math.abs(Math.trunc(Number(v) || 0)) % TABLES.length], f = s.people[p.fatherId ?? ''], named = (x: string) => x.replace(/\bN\b/g, p.praenomen || shortName(p));
  const who = f && !f.alive ? 'N\'s uncle' : 'N\'s father';
  return { text: () => named(t.text(who)), say: named(t.say), win: named(t.win), lose: named(t.lose), other: named(t.other), then: named(t.then) };
}
