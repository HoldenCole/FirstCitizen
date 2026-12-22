// The month a scene is headed with. What happens in the working of a month is put before the player when the calendar has
// already turned, so a battle of 2 August came to him under "September". A scene may say when it happened: the pending
// event by `at`, or the event itself by `date` where history fixes the day. The heading, the bar above it and the line it
// leaves in the log all go by that. And a line of news that tells how the day came out is kept back until the day has
// been lived (`then` on the pending event).
import type { GameState, LogEntry, PendingEvent } from './types';
import { EVENTS } from './events';

export type MonthDate = [year: number, month: number];
const ord = (y: number, m: number) => y * 12 + m;

/** The month this scene happens in: never later than now. */
export function sceneDate(s: GameState, pe: PendingEvent | undefined = s.pending[0]): MonthDate {
  const d = pe?.at ?? (pe ? EVENTS[pe.eventId]?.date : undefined);
  return d && ord(...d) <= ord(s.year, s.month) ? d : [s.year, s.month];
}

/** Put lines in the log at their own month, before what has been written since. */
export function fileLines(s: GameState, lines: LogEntry[]): void {
  for (const l of lines) {
    let i = s.log.length;
    while (i > 0 && ord(s.log[i - 1].year, s.log[i - 1].month) > ord(l.year, l.month)) i--;
    s.log.splice(i, 0, l);
  }
}

/** What was written while a scene was answered belongs to the scene's month. `from`: how many lines there were before. */
export function fileUnder(s: GameState, [year, month]: MonthDate, from: number): void {
  if (year === s.year && month === s.month) return;
  const mine = s.log.splice(Math.min(from, s.log.length)).map((l) => (l.year === s.year && l.month === s.month ? { ...l, year, month } : l));
  fileLines(s, mine);
}

/** Keep back the lines of a month that tell how a day came out, until the last of its scenes has been answered. */
export function holdOutcome(s: GameState, at: MonthDate, last: string, tells: RegExp): void {
  const pe = s.pending.find((e) => e.eventId === last);
  if (!pe) return;
  const kept = s.log.filter((l) => l.year === at[0] && l.month === at[1] && tells.test(l.text));
  if (!kept.length) return;
  s.log = s.log.filter((l) => !kept.includes(l));
  pe.then = [...(pe.then ?? []), ...kept];
}
