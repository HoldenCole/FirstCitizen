// The throne after Valentinian (R556). While history runs on its rails the man whom Rome obeys is history's, year by year
// (data/interludes.ts, from i_368). Most changes are a death and an heir, and engine/era.ts makes them. This file
// holds what a death alone does not give: the months without an emperor at Rome, a boy driven out of Italy and
// brought back, and who follows a man whom no later reign answers for. If the player's house holds the throne, or history has left
// its rails, nothing here happens.
import { fastiOnRails } from './fasti';
import type { GameState, Person } from './types';
import { figure } from './timeline';

/** The months between one emperor and the next, by the dead man: until the calendar shows this month. Valentinian the
 *  younger died on 15 May 392, and Eugenius was hailed on 22 August; Honorius on 15 August 423, John on 20 November; John in
 *  the summer of 425, and the third Valentinian was made Augustus on 23 October. After Petronius Maximus (31 May 455) this book has no more emperors. */
const EMPTY: Record<string, [year: number, month: number]> = {
  valentinian_ii: [392, 8], honorius: [423, 11], johannes: [425, 10], petronius_maximus: [455, 12],
};
/** Rome is waiting for an emperor. */
export function lateInterregnum(s: GameState, last: Person): boolean {
  const e = last.hist ? EMPTY[last.hist] : undefined;
  return !!e && !last.alive && last.deathYear === e[0] && s.year === e[0] && s.month < e[1] && fastiOnRails(s);
}

/** The man who follows a dead emperor though his own reign began long before: the younger Valentinian, whom Theodosius put back in 388. */
export function lateHeir(s: GameState, dead: Person | undefined): Person | undefined {
  if (dead?.hist !== 'maximus_e' || dead.alive || !fastiOnRails(s)) return undefined;
  const v = figure(s, 'valentinian_ii');
  return v?.alive && !v.exiled ? v : undefined;
}

/** A change of ruler with no death: Maximus takes Italy in the autumn of 387, and the younger Valentinian flees to Thessalonica
 *  (Zosimus 4.42-43; his last law from Aquileia is of 8 September). The two men, or undefined. */
export function lateUsurper(s: GameState): { next: Person; gone: Person } | undefined {
  if (s.year !== 387 || s.month < 9 || !fastiOnRails(s)) return undefined;
  const gone = s.princepsId ? s.people[s.princepsId] : undefined;
  const next = figure(s, 'maximus_e');
  return gone?.hist === 'valentinian_ii' && gone.alive && next?.alive && !next.exiled ? { next, gone } : undefined;
}
