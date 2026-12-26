// One line of the house's log, or a fold of like ones: on the Chronicle page and in the column beside every page.
import type { GameState } from '../engine/types';
import { yearLabel } from '../engine/util';
import { monthsFor } from '../data/world';
import { firstSentence, foldSummary, oneMonth, stopped, type SideItem } from './logFold';
import { Lexed } from './lexicon';

type LogLine = GameState['log'][number];

const logDate = (l: LogLine) => <span class="d">{monthsFor(l.year)[l.month].slice(0, 3)} {yearLabel(l.year)}</span>;

/** one line of a log: plain, or a fold of like notices opened on a click (the side log folds a month's; the Chronicle a run's) */
export function LogItem({ it: { l, fold }, seen }: { it: SideItem; seen: Set<string> }) {
  if (!fold) return <div class={`log-entry ${l.kind}`}>{logDate(l)}<Lexed text={stopped(l.text)} year={l.year} seen={seen} /></div>;
  const { kind, items } = fold;
  const head = l.text.split(':')[0];
  // the latest result, to its first sentence: the rest is a click away
  const latest = l.text.slice(head.length + 1).trim();
  const first = items[items.length - 1];
  const since = oneMonth(items) ? '' : `, since ${monthsFor(first.year)[first.month].slice(0, 3)} ${yearLabel(first.year)}`;
  const summary = kind.startsWith('head:')
    ? <><b>×{items.length} </b>{head}{since} <span class="muted">(latest: {firstSentence(latest)})</span></>
    : foldSummary(kind, items);
  return (
    <details class={`log-entry log-fold ${l.kind}`}>
      <summary>{logDate(l)}{summary}</summary>
      <ul>{items.map((x, i) => <li key={i}>{oneMonth(items) ? null : <span class="d">{monthsFor(x.year)[x.month].slice(0, 3)} {yearLabel(x.year)} </span>}<Lexed text={stopped(kind.startsWith('head:') ? x.text.slice(head.length + 1).trim() : x.text)} year={x.year} seen={seen} /></li>)}</ul>
    </details>
  );
}
