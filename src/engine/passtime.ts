// Passing quiet years: let months go by on your focus, with no chance events. Anything that comes
// anyway (a birth, a death, an election, a war, a crisis of the age) stops the clock, to be answered.
// You abstain in the Senate while the months pass.
import type { GameState } from './types';
import { endMonth } from './turn';
import { absMonth } from './courts';
import { player } from './util';
import { FOCUS_BY_ID } from './focus';

export interface PassSummary {
  months: number;
  /** what stopped the clock early, if anything (the event's id) */
  stoppedBy?: string;
  money: number;
  dignitas: number;
  popularity: number;
  influence: number;
  clients: number;
}

/** Why time cannot be passed now, or null. */
export function passBlocked(s: GameState): string | null {
  if (s.gameOver) return 'The game is over.';
  if (s.pending.length) return 'Answer what is waiting first.';
  if (!s.player.focus || !FOCUS_BY_ID[s.player.focus]) return 'Choose a focus first: the months are spent on it.';
  if (s.player.candidacy) return 'Not while you are standing for office.';
  if (s.player.trial) return 'Not while you face a trial.';
  return null;
}

/** Let up to `months` months pass on the focus. Stops at the first event that needs an answer. */
export function passTime(s: GameState, months: number): PassSummary {
  const pc = player(s);
  const start = { money: s.player.money, dignitas: pc.dignitas, popularity: s.player.popularity, influence: s.player.influence, clients: s.player.clients };
  const sum: PassSummary = { months: 0, money: 0, dignitas: 0, popularity: 0, influence: 0, clients: 0 };
  if (passBlocked(s)) return sum;
  s.player.quietUntil = absMonth(s) + months;
  const firstId = s.playerId;
  for (let m = 0; m < months; m++) {
    endMonth(s);
    sum.months++;
    if (s.gameOver || s.playerId !== firstId) break;
    if (s.pending.length) { sum.stoppedBy = s.pending[0].eventId; break; }
    if (s.player.candidacy || s.player.trial) break;
  }
  delete s.player.quietUntil;
  const now = player(s);
  if (s.playerId === firstId) {
    sum.money = Math.round(s.player.money - start.money);
    sum.dignitas = Math.round(now.dignitas - start.dignitas);
    sum.popularity = Math.round(s.player.popularity - start.popularity);
    sum.influence = Math.round(s.player.influence - start.influence);
    sum.clients = Math.round(s.player.clients - start.clients);
  }
  return sum;
}
