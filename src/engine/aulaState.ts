// The people of a foreign court, read without the scenes (R492): which court of a power has its cast this year, who of
// them is there, and the man your house backs there, whom the dying-king letter (engine/regisMors.ts) takes as the
// friend who writes. Registers no events and imports no module that does, so regisMors can call it without a cycle;
// the scenes are engine/aula.ts, the people data/aulici.ts.
import type { AulaState, Exterus, GameState } from './types';
import { AULAE, AULICI, endYear, recOf, type Aula, type Aulicus } from '../data/aulici';
import { rulerNow } from './foreignState';
import { exterus, plainName, regardOf } from './exteri';

export const AULA_STATE = {
  /** a courtier's own regard for your house at which he writes when his king is dying, as a guest-friend would */
  writes: 20,
  /** the fewest named people a court needs to count as a court with a cast */
  cast: 3,
};

/** The house's record of the courts it has been at, made the first time it is needed. */
export const aulaOf = (s: GameState): AulaState => (s.aula ??= { met: {}, backs: {}, heard: {} });
/** His record in the house's book of people abroad, if the house knows him. Pure. */
export const recordOf = (s: GameState, m: Aulicus): Exterus | undefined => exterus(s, m.power, recOf(m));
/** Dead or gone from his court, by his record (history's end told, or a succession that drove him out). Pure. */
export const goneFrom = (s: GameState, m: Aulicus): boolean => { const x = recordOf(s, m); return !!x && (x.at === 'dead' || x.at === 'gone'); };

/** The court of this power with its cast in the year (this one by default), under the ruler who reigns: the court and
 *  the people there who are not dead or gone. A court counts while history puts three of its people there, whatever
 *  has befallen one of them in this game. Pure. */
export function courtNow(s: GameState, pid: string, year = s.year): { a: Aula; men: Aulicus[] } | undefined {
  const king = plainName(rulerNow(s, pid) ?? '');
  for (const a of AULAE) {
    if (a.power !== pid || year < a.from || year > a.to || !a.kings.some((k) => plainName(k) === king)) continue;
    const there = a.men.filter((m) => year >= m.from && year <= m.to);
    if (there.length >= AULA_STATE.cast) return { a, men: there.filter((m) => !goneFrom(s, m)) };
  }
  return undefined;
}

/** The man your house backs at this power's court, if he is there this year and lives. Pure. */
export function backedNow(s: GameState, pid: string): Aulicus | undefined {
  const key = s.aula?.backs?.[pid];
  const m = key ? AULICI[key] : undefined;
  const c = m ? courtNow(s, pid) : undefined;
  return m && c?.men.includes(m) ? m : undefined;
}

/** The courtier your house backed, as the friend who writes when the king is dying (engine/regisMors.ts): he is at
 *  court under that king this year, his own regard for your house is warm enough, he is neither the king nor the heir,
 *  and history keeps him alive and at court until the new reign (a man whose end comes before it cannot speak at the
 *  new court). His record's name, as a guest-friend's would be, and the town he writes from. Pure. */
export function backedWriter(s: GameState, pid: string, king: string, heir: string, T: number): { name: string; at: string } | undefined {
  const m = backedNow(s, pid);
  if (!m || plainName(rulerNow(s, pid) ?? '') !== plainName(king)) return undefined;
  if (m.end && m.end.how !== 'keeps' && endYear(m) <= T) return undefined;
  const n = plainName(recOf(m));
  if (n === plainName(king) || n === plainName(heir)) return undefined;
  const x = recordOf(s, m);
  if (!x || regardOf(s, x) < AULA_STATE.writes) return undefined;
  const c = courtNow(s, pid);
  return c ? { name: recOf(m), at: c.a.at } : undefined;
}
