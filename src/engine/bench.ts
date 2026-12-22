// A civil suit is heard by one judge with his advisers; a criminal charge had a jury from 149 BC to the third century, and
// before that went to the people or to a board of recoverers. The scenes on the eve of a trial are written for a jury:
// their words are turned to the court that hears the case.
import type { GameState } from './types';
import type { EventDef, EventOption } from './events';

/** The standing courts and their juries are last heard of under the Severans; after them a criminal charge at Rome came before
 *  the prefect of the city, who sat with his advisers and gave judgment alone. */
export const lateCourt = (s: GameState): boolean => s.year >= 230;
/** One judge decides: a civil suit at any time, or any charge once the juries are gone. */
export const oneJudge = (s: GameState): boolean => s.player.trial?.charge === 'civil' || (!!s.player.trial && lateCourt(s));
const civil = oneJudge;

/** The first standing jury court is the lex Calpurnia's of 149 BC (Cicero, Brutus 106). Before it a great man was accused by
 *  a tribune or an aedile before the people: he was given a day, the charge was gone over in three hearings, and then the
 *  tribes voted, by word of mouth (Livy 26.3, 37.57-58, 43.16; Cicero, On his House 45; the ballot came to such trials
 *  in 137 BC, Cicero, Laws 3.36). He could go into exile before the last tribe had voted (Polybius 6.14.7). A governor's
 *  victims were given a board of recoverers, senators, by the Senate (Livy 43.2, 171 BC). */
export const JURIES_FROM = -149;
export type CourtKind = 'judge' | 'people' | 'recoverers' | 'jury' | 'prefect';
export const courtKind = (s: GameState, charge = s.player.trial?.charge ?? ''): CourtKind =>
  (charge === 'civil' ? 'judge' : lateCourt(s) ? 'prefect' : s.year >= JURIES_FROM ? 'jury' : charge === 'repetundae' ? 'recoverers' : 'people');
const PEOPLE_WORDS: [RegExp, string][] = [
  [/\bjury benches\b/g, 'steps'], [/\bjurors' patrons\b/g, 'heads of the tribes'],
  [/\ba juror's\b/g, 'a citizen\'s'], [/\b(E|e)very juror\b/g, '$1very man in the crowd'], [/\bA juror\b/g, 'A man in the crowd'], [/\ba juror\b/g, 'a man in the crowd'],
  [/\b(T|t)he jurors\b/g, '$1he citizens'], [/\bJurors\b/g, 'Citizens'], [/\bjurors\b/g, 'citizens'],
  [/\b(T|t)he jury\b/g, '$1he assembly'], [/\ba jury\b/g, 'an assembly'], [/\bjury\b/g, 'assembly'],
];
const BOARD_WORDS: [RegExp, string][] = [
  [/\bjurors' patrons\b/g, 'recoverers\' friends'], [/\bjuror\b/g, 'recoverer'], [/\bjurors\b/g, 'recoverers'], [/\bJurors\b/g, 'Recoverers'],
  [/\bjury benches\b/g, 'recoverers\' bench'], [/\bjury\b/g, 'board'],
];
/** Who decides, as a scene names them. */
export const DECIDERS: Record<CourtKind, string> = { judge: 'the judge', prefect: 'the judge', jury: 'the jury', people: 'the assembly', recoverers: 'the board' };
const WORDS: [RegExp, string][] = [
  [/\b(E|e)very juror\b/g, '$1very man on the judge\'s bench'],
  [/\b(A|a) juror's\b/g, '$1 judge\'s'],
  [/\bA juror\b/g, 'One of the judge\'s advisers'],
  [/\ba juror\b/g, 'one of the judge\'s advisers'],
  [/\b(T|t)he jurors\b/g, '$1he judge and his advisers'],
  [/\bjurors\b/g, 'the judge and his advisers'],
  [/\b(T|t)he jury\b/g, '$1he judge'],
];
/** The words a scene written for a jury needs in the court that hears this trial. */
function wordsFor(s: GameState): [RegExp, string][] | undefined {
  if (!s.player.trial) return undefined;
  const k = courtKind(s);
  return k === 'people' ? PEOPLE_WORDS : k === 'recoverers' ? BOARD_WORDS : civil(s) ? WORDS : undefined;
}
/** The same words, said of the court that hears the trial waiting. */
export const benchWords = (s: GameState, t: string): string => turn(wordsFor(s), t);
const turn = (w: [RegExp, string][] | undefined, t: string): string => (w ? w.reduce((a, [re, to]) => a.replace(re, to), t) : t);

/** Turn the text, hints and results of these scenes to the judge when the suit is civil. */
export function forBench(defs: Record<string, EventDef>): void {
  for (const d of Object.values(defs)) {
    const text = d.text;
    d.text = (s, c) => benchWords(s, text(s, c));
    for (const o of d.options as EventOption[]) {
      const { hint, effect } = o;
      if (hint) o.hint = (s, c) => { const h = hint(s, c); return typeof h === 'string' ? benchWords(s, h) : h; };
      o.effect = (s, c) => { const was = wordsFor(s); const r = effect(s, c); return typeof r === 'string' ? turn(was, r) : r; };
    }
  }
}
