// The first three times that you sit down with your mother, your wife or a child, it is a scene (R545). The action itself
// (coniunx.ts near_talk) does what it always did; this gives the evening its words, and the wish that it may bring out is
// told at the end of it. No dice: engine/told.ts keeps two of your children from saying the same thing.
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { SESSION_TITLES, SESSIONS, type SatWith, type SessionKind } from '../data/sessions';
import { nameOf } from './intima';
import { satWithFirst } from './coniunx';
import { tellIndex } from './told';
import { told, type Ctx } from './scenae';
import { age, player } from './util';

export const FIRST_TALKS = 3;
const kindOf = (s: GameState, p: Person): SessionKind | undefined => {
  const me = player(s);
  if (me.spouseId === p.id) return 'uxor';
  if (me.motherId === p.id) return 'mater';
  return me.childrenIds.includes(p.id) ? (age(s, p) < 13 ? 'parvus' : 'grandis') : undefined;
};
const satWith = (s: GameState, p: Person): SatWith => {
  const f = p.gender === 'f', he = f ? 'she' : 'he';
  return { n: nameOf(p), f, he, He: f ? 'She' : 'He', his: f ? 'her' : 'his', him: f ? 'her' : 'him', age: age(s, p), father: !!player(s).fatherId, year: s.year };
};
/** Called when the evening has been chosen: opens the scene, if this is one of the first three, with what the talk itself
 *  brought out to be told at the end of it. */
export function openSession(s: GameState, p: Person, tail: string): boolean {
  const k = kindOf(s, p), key = `sat_${p.id}`, n = s.flags[key] ?? 0;
  if (!k || n >= FIRST_TALKS) return false;
  const list = SESSIONS[k];
  const i = tellIndex(s, `sat_${k}`, list.map((_x, j) => j));
  s.flags[key] = n + 1;
  s.pending.unshift({ eventId: 'sessio', ctx: { k, i, pid: p.id, tail } });
  return true;
}
satWithFirst(openSession);

Object.assign(EVENTS, {
  sessio: told({
    id: 'sessio', image: '🕯', goesOn: true, title: (_s, c) => SESSION_TITLES[String(c.k) as SessionKind]?.[Number(c.i)] ?? 'An Evening at Home',
    valid: (s, c) => !!s.people[String(c.pid)]?.alive,
  }, {
    beat: (s, c) => { const p = s.people[String(c.pid)]; return p && SESSIONS[String(c.k) as SessionKind]?.[Number(c.i)]?.(satWith(s, p)); },
    who: (s, c) => s.people[String(c.pid)],
    then: (_s: GameState, c: Ctx, _i, _x, out) => (c.tail ? `${out}\n\n${c.tail}` : out),
  }),
});
