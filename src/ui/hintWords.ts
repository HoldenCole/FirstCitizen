import { hintLine } from '../engine/effects';
import { store } from './store';

/** What a choice will do, in words. Odds, checks and money keep their figures, for a Roman could count a purse and
 *  weigh a chance; what men will think of him, and what it does to him, is told as a direction and a size. Settings
 *  has the full figures for whoever wants them. */

/** where a change of one size is small for one thing and great for another: [small up to, great from] */
const FINE: [number, number] = [2, 10]; // his name, his following, the gifts of his mind
const WIDE: [number, number] = [5, 20]; // what men think of him, his body, the course of a war
const fine = /(dignitas|popularity|influence|clients|martial|oratory|learning|intrigue|stewardship|pietas|piety|prestige)$/i;

const size = (what: string, n: number, up: boolean): string => {
  const [small, great] = fine.test(what) ? FINE : WIDE;
  const way = up ? 'up' : 'down';
  return n <= small ? `a little ${way}` : n >= great ? `far ${way}` : way;
};
const num = (t: string): number => Number(t.replace(/,/g, ''));

const N = '(\\d+(?:,\\d{3})*)(?![\\dk]|,\\d{3}|\\.\\d)';
/** figures that stay: money, odds, and anything counted in units of its own */
const UNIT = '(?!–|-\\d|\\s*(?:%|points?\\b|denarii\\b|a month\\b|a year\\b|a season\\b|each\\b|for (?:\\d|each|every)|to\\b|per\\b|now\\b|more\\b|months?\\b|years?\\b|men\\b|at (?:every|the|elections)\\b|in elections\\b))';
const AFTER = new RegExp(`([A-Za-z’'éë]+(?:\\s\\([A-Z][a-z]+\\))?) ([+−])${N}${UNIT}(?: \\(−?\\d+ → −?\\d+\\))?`, 'g');
const NOUN = 'dignitas|popularity|influence|stress|health|loyalty|opinion|clients|standing|regard|martial|oratory|learning|intrigue|stewardship|pietas|piety|house prestige|prestige|bond';
const BEFORE = new RegExp(`(?<![A-Za-z’'] )([+−])${N} (${NOUN})\\b((?: with the [A-Z][a-z]+)?)(?! [+−])`, 'gi');
const WITH = new RegExp(`([+−])${N} (with the [A-Z][a-z]+)`, 'g');
const BARE = / \([+−]\d+\)/g;
/** words after which a figure is a sum, a count or a chance */
const KEEP = /^(costs?|price|fine|debt|dowry|money|purse|income|upkeep|rent|fee|chance|odds|roll|bid|denarii|savings|treasury|share|of|by|and|or|is|a|to|otherwise|then|next|raid)$/i;

/** the line under a choice, as the player has asked to read it */
export const choiceLine = (raw: string): string => (store.prefs.effects === 'figures' ? hintLine(raw) : hintWords(hintLine(raw)));

export function hintWords(text: string): string {
  return text
    .replace(BEFORE, (_m, sign: string, n: string, noun: string, tail: string) => `${noun}${tail} ${size(noun, num(n), sign === '+')}`)
    .replace(WITH, (_m, sign: string, n: string, who: string) => `${size('standing', num(n), sign === '+')} ${who}`)
    .replace(AFTER, (m, word: string, sign: string, n: string) => (KEEP.test(word) || num(n) >= 200 ? m : `${word} ${size(word, num(n), sign === '+')}`))
    .replace(BARE, '')
    .replace(/\([+−]\d+, /g, '(')
    .replace(/^[a-z]/, (c) => c.toUpperCase());
}
