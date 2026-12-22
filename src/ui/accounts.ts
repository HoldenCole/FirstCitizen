import type { GameState, LogEntry } from '../engine/types';
import { fmtMoney } from '../engine/util';

const signed = (n: number): string => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmtMoney(Math.abs(n))}`;
/** The month's accounts in one line whose sums add up: what came in, what the house cost, whatever else moved the purse, and the net. */
export function accounts(before: number, after: number, income: number, upkeep: number, focus?: string): string {
  const net = Math.round(after - before), rest = net - (Math.round(income) - Math.round(upkeep));
  const parts = [`Income ${signed(Math.round(income))}`, `upkeep ${signed(-Math.round(upkeep))}`];
  if (rest) parts.push(`${focus ? 'your focus and all else' : 'all else'} ${signed(rest)}`);
  return `${parts.join(', ')}: net ${signed(net)}.`;
}

/** What the turn of the month brought that touches him: a rival's hand, a death in the house, a law carried, a war. At most three
 *  lines, the ones about his own house first; what has a window of its own is told there. */
export function monthNews(s: GameState, last: LogEntry | undefined): string[] {
  const from = last ? s.log.lastIndexOf(last) + 1 : 0;
  const rank = (l: LogEntry): number => (l.kind === 'family' ? 5 : l.kind === 'bad' ? 4 : l.kind === 'war' ? 3 : l.kind === 'good' ? 2 : 0);
  return s.log.slice(from).map((l, i) => ({ t: l.text, r: rank(l), i }))
    .filter((x) => x.r > 0 && x.t.length <= 150 && !/ — /.test(x.t))
    .sort((a, b) => b.r - a.r || a.i - b.i).slice(0, 3).sort((a, b) => a.i - b.i).map((x) => x.t);
}
