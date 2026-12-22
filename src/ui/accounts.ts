import { fmtMoney } from '../engine/util';

const signed = (n: number): string => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmtMoney(Math.abs(n))}`;
/** The month's accounts in one line whose sums add up: what came in, what the house cost, whatever else moved the purse, and the net. */
export function accounts(before: number, after: number, income: number, upkeep: number, focus?: string): string {
  const net = Math.round(after - before), rest = net - (Math.round(income) - Math.round(upkeep));
  const parts = [`Income ${signed(Math.round(income))}`, `upkeep ${signed(-Math.round(upkeep))}`];
  if (rest) parts.push(`${focus ? 'your focus and all else' : 'all else'} ${signed(rest)}`);
  return `${parts.join(', ')}: net ${signed(net)}.`;
}
