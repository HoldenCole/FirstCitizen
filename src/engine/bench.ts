// A civil suit is heard by one judge with his advisers; only a criminal charge has a jury. The scenes on the eve of a
// trial are written for a jury: in a civil suit their words are turned to the judge.
import type { GameState } from './types';
import type { EventDef, EventOption } from './events';

/** The standing courts and their juries are last heard of under the Severans; after them a criminal charge at Rome came before
 *  the prefect of the city, who sat with his advisers and gave judgment alone. */
export const lateCourt = (s: GameState): boolean => s.year >= 230;
/** One judge decides: a civil suit at any time, or any charge once the juries are gone. */
export const oneJudge = (s: GameState): boolean => s.player.trial?.charge === 'civil' || (!!s.player.trial && lateCourt(s));
const civil = oneJudge;
const WORDS: [RegExp, string][] = [
  [/\b(E|e)very juror\b/g, '$1very man on the judge\'s bench'],
  [/\b(A|a) juror's\b/g, '$1 judge\'s'],
  [/\bA juror\b/g, 'One of the judge\'s advisers'],
  [/\ba juror\b/g, 'one of the judge\'s advisers'],
  [/\b(T|t)he jurors\b/g, '$1he judge and his advisers'],
  [/\bjurors\b/g, 'the judge and his advisers'],
  [/\b(T|t)he jury\b/g, '$1he judge'],
];
/** The same words, said of one judge if the trial waiting is a civil suit. */
export const benchWords = (s: GameState, t: string): string => (civil(s) ? WORDS.reduce((a, [re, to]) => a.replace(re, to), t) : t);

/** Turn the text, hints and results of these scenes to the judge when the suit is civil. */
export function forBench(defs: Record<string, EventDef>): void {
  for (const d of Object.values(defs)) {
    const text = d.text;
    d.text = (s, c) => benchWords(s, text(s, c));
    for (const o of d.options as EventOption[]) {
      const { hint, effect } = o;
      if (hint) o.hint = (s, c) => { const h = hint(s, c); return typeof h === 'string' ? benchWords(s, h) : h; };
      o.effect = (s, c) => { const was = civil(s); const r = effect(s, c); return was && typeof r === 'string' ? WORDS.reduce((a, [re, to]) => a.replace(re, to), r) : r; };
    }
  }
}
