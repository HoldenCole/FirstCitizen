import { coins } from './coins';
import type { GameState, LogEntry } from '../engine/types';
import { weightOf } from '../engine/highPoints';
import { greatDay } from '../data/histwars';
import { yearLabel } from '../engine/util';
import { CERT_LINE } from '../data/certamina';

const signed = (n: number): string => `${n > 0 ? '+' : n < 0 ? '−' : ''}${coins(Math.abs(n))}`;
/** The month's accounts in one line whose sums add up: what came in, what the house cost, whatever else moved the purse, and the net. */
export function accounts(before: number, after: number, income: number, upkeep: number, focus?: string): string {
  const net = Math.round(after - before), rest = net - (Math.round(income) - Math.round(upkeep));
  const parts = [`Income ${signed(Math.round(income))}`, `upkeep ${signed(-Math.round(upkeep))}`];
  if (rest) parts.push(`${focus ? 'your focus and all else' : 'all else'} ${signed(rest)}`);
  return `${parts.join(', ')}: net ${signed(net)}.`;
}

/** What January brought was read on the first of January, beside the year before it, and is not told again a year later (R835).
 *  The year just ended, as his house would tell it: at most three lines, the weightiest, in the order they came. Read on the
 *  first of January; what this month's own news says already is left out. */
export function yearBehind(s: GameState, news: string[]): string[] {
  const y = s.year === 1 ? -1 : s.year - 1, seen = new Set(news);
  // a line of the calendar or the Senate is not his year
  const his = s.log.filter((l) => l.year === y && l.month !== 0 && (l.kind === 'family' || l.kind === 'good' || l.kind === 'bad') && l.text.length <= 150 && !greatDay(l.text) && !/ — |^The annals|^A new year|deaths this month|^Your (?:steward|accounts)|disrepair|Manage Your Affairs|company's year|the year's accounts|exceed what you can manage/.test(l.text));
  // where the year did little to his house, the one great thing it did to Rome
  // a day of history comes first, won or lost, and beside what he did in that year (R837)
  const day = s.log.filter((l) => l.year === y && greatDay(l.text) && l.text.length <= 240 && !seen.has(l.text)).map((l) => l.text).pop();
  const rome = day ?? s.log.filter((l) => l.year === y && l.kind === 'war' && l.text.length <= 150 && !/ — |^You |^The .* begins$/.test(l.text)).map((l) => l.text).sort((a, b) => weightOf(b) - weightOf(a))[0];
  // his quarrels ended are in the annals of his house; lessons are the year only when there was nothing else (R728)
  const feuds = s.player.houseHistory.filter((l) => l.startsWith(`${yearLabel(y)}: `) && (/ (won his case against|lost to|made peace with) /.test(l) || CERT_LINE.test(l))).map((l) => ({ t: l.slice(yearLabel(y).length + 2), w: 90, i: -1 }));
  const own = [...feuds, ...his.map((l, i) => ({ t: l.text, w: /^You (finish|begin) |begins? [A-Z][a-z]+ \(/.test(l.text) ? -50 : weightOf(l.text) + (l.kind === 'family' ? 25 : 0), i }))]
    .filter((x) => !seen.has(x.t) && !!seen.add(x.t))
    .sort((a, b) => b.w - a.w || a.i - b.i).slice(0, day ? 2 : 3).sort((a, b) => a.i - b.i).map((x) => x.t);
  // a year of which the day-book says little is told from the annals of his house: what he carried, lost, was chosen for (R824)
  if (own.length < 2) for (const l of [...s.player.houseHistory].reverse()) { const at = `${yearLabel(y)}: `, x = l.slice(at.length); if (own.length > 1) break; if (l.startsWith(at) && x.length <= 150 && !seen.has(x) && !!seen.add(x)) own.unshift(x); }
  return (day ? [day, ...own] : rome && own.length < 2 && !seen.has(rome) ? [...own, rome] : own).map((t) => t.replace(/ \(A guard against it[^)]*\)/, '')); // advice is for the month it came in
}
/** Whether the news of a month is worth stopping for: something in the house or against it, or more than one thing. */
export const worthTelling = (s: GameState, news: string[]): boolean => news.length > 1 || s.log.slice(-60).some((l) => news.includes(l.text) && (l.kind === 'family' || l.kind === 'bad'));

/** What the turn of the month brought that touches him: a rival's hand, a death in the house, a law carried, a war. At most three
 *  lines, the ones about his own house first; what has a window of its own is told there. */
export function monthNews(s: GameState, last: LogEntry | undefined): string[] {
  const from = last ? s.log.lastIndexOf(last) + 1 : 0;
  const rank = (l: LogEntry): number => (l.kind === 'family' ? 5 : l.kind === 'bad' ? 4 : l.kind === 'war' ? 3 : l.kind === 'good' ? 2 : 0);
  return s.log.slice(from).map((l, i) => ({ t: l.text, r: rank(l), i }))
    .filter((x) => x.r > 0 && x.t.length <= 150 && !/ — /.test(x.t))
    .sort((a, b) => b.r - a.r || a.i - b.i).slice(0, 3).sort((a, b) => a.i - b.i).map((x) => x.t);
}
