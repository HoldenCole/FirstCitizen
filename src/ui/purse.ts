// What a man should know of his money before it is gone (R822): the month in which it runs out at this rate, and what he owes and when.
import { forecast } from '../engine/turn';
import { monthsFor } from '../data/world';
import { absMonth } from '../engine/courts';
import { shortName, yearLabel } from '../engine/util';
import type { GameState } from '../engine/types';
import { coins } from './coins';

/** How far ahead his steward looks. */
const AHEAD = 9;
/** In how many months the strongbox is empty, if nothing changes; nothing, where it is not in sight. */
export function runsOut(s: GameState, net = forecast(s).net): number | undefined {
  if (net >= 0 || s.player.money < 0) return undefined; const n = Math.floor(s.player.money / -net) + 1; return n <= AHEAD ? n : undefined;
}
const monthIn = (s: GameState, n: number): string => { const m = s.month + n; return `${monthsFor(s.year)[((m % 12) + 12) % 12]}${m >= 12 ? ' of next year' : ''}`; };

export function purseLines(s: GameState): string[] {
  const p = s.player, out: string[] = [], net = Math.round(forecast(s).net), n = runsOut(s, net);
  if (n) out.push(`Your money runs out in ${monthIn(s, n)}: the house costs ${coins(-net)} a month more than it brings in. What it costs is on the Estates tab.`);
  const owed = [...(p.debts ?? [])].sort((a, b) => a.due - b.due), d = owed[0];
  if (d) {
    const m = d.due - absMonth(s), who = s.people[d.personId] ? shortName(s.people[d.personId]) : 'a man who is dead', all = owed.reduce((a, x) => a + x.amount, 0);
    if (m <= 12) out.push(`You owe ${who} ${coins(d.amount)}, ${m <= 0 ? 'due now' : m < 12 ? `due in ${monthIn(s, m)}` : `due in ${yearLabel(s.year + 1 || 1)}`}${p.money < d.amount ? `, and you have ${coins(Math.max(0, p.money))}` : ''}. ${owed.length > 1 ? `In all you owe ${coins(all)}. ` : ''}Pay it back under Actions, in Society.`);
  }
  return out;
}
/** For the figure at the top of the page. */
export const purseTip = (s: GameState): string => { const net = Math.round(forecast(s).net), n = runsOut(s, net); return `As things are, ${net >= 0 ? `+${coins(net)}` : `−${coins(-net)}`} a month${n ? `: it is gone in ${monthIn(s, n)}` : ''}.`; };
