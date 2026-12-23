// The consuls' year. From 153 BC they entered office on the first of January (Livy, Periochae 47: the consuls "began to
// enter office on the first of January" because of the war in Spain). Before that, through the war with Hannibal and
// after it, the day was the Ides of March (Livy 21.63, 22.1), and they were elected late in the old consuls' year, when
// one of them could be spared from the army to hold the vote: early in our own year (the consuls of 215 BC after Cannae,
// Livy 23.24; the Senate asks for the elections "in the month of January", Livy 43.11.3).
//
// The civil year (births, ages, accounts, the wars' own calendar) still turns in January in every age: only the
// magistrates' year moves. `s.year` is always the year the present month is in, so in January and February 216 BC the
// consuls of 217 are still in office. An election is named, as everywhere in the game, by the year before the term it
// fills (elections.ts `electionYear`): pollYear(s) is that name for the vote now ahead.
import type { GameState } from './types';
import { DECLARE_BY_MONTH, ELECTION_MONTH } from '../data/offices';

type Clock = Pick<GameState, 'year' | 'month'>;

/** The first year whose consuls entered office in January. */
export const JANUARY_CONSULS = -153;
/** The consuls of this year enter office on the Ides of March. */
export const marchYear = (year: number): boolean => year < JANUARY_CONSULS;
/** The month (0 to 11) the magistrates of a year enter office. */
export const entryMonth = (year: number): number => (marchYear(year) ? 2 : 0);
/** The month the magistrates of a year of the old kind are elected: January, two months before the Ides of March. */
const OLD_POLL = 0;

/** The month the votes of a year were held from 153 BC on: Quintilis, but in 59 BC the consul Bibulus put them off by edict until
 *  the eighteenth of October (Cicero, Letters to Atticus 2.20.6, 2.21.5). */
const pollsIn = (year: number): number => (year === -59 ? 9 : ELECTION_MONTH);

/** Months from now to the next election; below 0 once this year's has been held (none is ahead before the new year). */
export function toPolls(s: Clock): number {
  if (marchYear(s.year) && s.month <= OLD_POLL) return OLD_POLL - s.month;
  return marchYear(s.year + 1) ? 12 + OLD_POLL - s.month : pollsIn(s.year) - s.month;
}
/** The year that names the election now ahead (or just held): the year before the magistrates it makes take office. */
export const pollYear = (s: Clock): number => (marchYear(s.year) && s.month <= OLD_POLL ? s.year - 1 : s.year);
/** The month (0 to 11) of the election now ahead, or of this year's if it has been held. */
export const pollMonth = (s: Clock): number => (((s.month + toPolls(s)) % 12) + 12) % 12;
/** How long a candidate has to canvass: he gives in his name from six months before the vote to the month before it. */
const CANVASS = ELECTION_MONTH;
export const LAST_DECLARE = ELECTION_MONTH - DECLARE_BY_MONTH;
/** Are the names being taken now? */
export const declaring = (s: Clock): boolean => toPolls(s) >= LAST_DECLARE && toPolls(s) <= CANVASS;
/** The names for the last election have been taken, and none are asked for yet. */
export const declareClosed = (s: Clock): boolean => toPolls(s) < LAST_DECLARE;
/** The first and the last month (0 to 11) in which names are taken for the election ahead. */
export const declareMonths = (s: Clock): [number, number] => {
  const old = marchYear(s.year + 1);
  const at = old ? 12 + OLD_POLL : pollsIn(s.year);
  return [at - CANVASS, at - LAST_DECLARE];
};
/** When the men elected at the last vote enter office. */

export const nextEntryText = (s: Clock): string => (marchYear(votedYear(s) + 1) ? 'on the Ides of March' : 'in January');
/** The vote ahead is one of the old kind, in January. */
export const winterPolls = (s: Clock): boolean => marchYear(pollYear(s) + 1);

/** The turn of the magistrates' year, once the calendar has moved on: this month they lay down office and enter it. */
export const magistratesTurn = (s: Clock): boolean => s.month === entryMonth(s.year);
/** The magistrates of this year already hold office. A game saved before the old calendar was kept has no mark of it: there it
 *  is read from the consuls' own records, until its first March. */
export const oldSave = (s: GameState): boolean => s.flags.seatedYear === undefined;
export const seated = (s: GameState): boolean => (!oldSave(s) ? s.flags.seatedYear === s.year : (s.magistrates.consul ?? []).some((id) => s.people[id]?.offices.some((o) => o.office === 'consul' && o.year === s.year)));

/** The last month of a magistrate's or a governor's year, as "the end of 91 BC" or "the Ides of March, 216 BC". */
export function termEnd(untilYear: number): string {
  const label = (y: number) => (y < 0 ? `${-y} BC` : `AD ${y}`);
  const next = untilYear === -1 ? 1 : untilYear + 1;
  return marchYear(next) ? `the Ides of March, ${label(next)}` : `the end of ${label(untilYear)}`;
}
/** The year whose magistrates are in office this month: the year itself, or the one before it until the Ides of March. */
export const magYear = (s: Clock): number => (s.month < entryMonth(s.year) ? s.year - 1 : s.year);
/** Months until this year's magistrates lay down office (1 in their last month). */
export const termLeft = (s: Clock): number =>
  (s.month < entryMonth(s.year) ? entryMonth(s.year) - s.month : 12 - s.month + entryMonth(s.year === -1 ? 1 : s.year + 1));
/** Months since they entered it (0 in their first month). */
export const termSpent = (s: Clock): number => (s.month < entryMonth(s.year) ? 12 : 0) + s.month - entryMonth(magYear(s));
/** Months since the last election (0 in its own month, before it is held), and the year that names it. */
export const sincePolls = (s: Clock): number => s.month - (byOldPoll(s) ? OLD_POLL : pollsIn(s.year));
export const votedYear = (s: Clock): number => (byOldPoll(s) ? s.year - 1 : s.year);
/** Was the last election one of the old kind, in January of this year? */
function byOldPoll(s: Clock): boolean { return marchYear(s.year) && (s.month < ELECTION_MONTH || marchYear(s.year + 1)); }
