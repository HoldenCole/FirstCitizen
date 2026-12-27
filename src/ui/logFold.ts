// The side log's folding (ui/rail.tsx): a month's run of small notices of one kind is one line, opened on a click.
// "Eleven deaths this month: …" instead of eleven "X has died." lines; an action's repeated results; the Senate's votes.
import type { LogEntry } from '../engine/types';

type LogLine = LogEntry;
/** a death notice of a man outside the house ("M. Pompeius Probus has died."): the kind the side log folds into one line */
export const DEATH_NOTICE = /^(.+?) has died\s*(.*?)\.$/;
const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const countWord = (n: number) => NUMBER_WORDS[n] ?? String(n);
const capWord = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** which minor notices of a month fold together: the deaths of other men, the results of one action, the Senate's votes */
export function foldKey(l: LogLine): string | null {
  if ((l.kind === 'info' || l.kind === 'politics') && DEATH_NOTICE.test(l.text)) return 'death';
  if (l.kind === 'politics' && /^(PASSED|REJECTED)\b/.test(l.text)) return 'vote';
  if (l.kind === 'world') return 'world';
  const head = l.text.split(':')[0];
  if (l.kind === 'info' && head !== l.text && head.length <= 60 && !/[.!?]/.test(head)) return `head:${head}`;
  return null;
}

/** The log in the order of its dates: a scene queued at a month's end can be written down under the next month before the
 *  last lines of this one are. Lines of one month keep the order they were written in. */
export const byDate = (log: LogLine[]): LogLine[] => {
  const at = (l: LogLine) => l.year * 12 + l.month;
  return log.every((l, i) => !i || at(log[i - 1]) <= at(l)) ? log : log.map((l, i) => ({ l, i })).sort((a, b) => at(a.l) - at(b.l) || a.i - b.i).map((x) => x.l);
};

export type SideItem = { key: string; l: LogLine; fold?: { kind: string; items: LogLine[] } };

/** The first sentence of a result (at least 24 letters of it), for a fold's line. The dot of a Roman first name is not
 *  the end of a sentence: "You spend an afternoon with Ti. Claudius Nero." is one, not two. */
export function firstSentence(t: string): string {
  const re = /[.!?](?=\s|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    if (m[0] === '.' && /(^|[\s(“"])(?:[A-Z]|Ti|Cn|Ser|Sex|Ap|Mam|Sp|Num|St|M')$/.test(t.slice(0, m.index))) continue;
    if (m.index >= 24) return t.slice(0, m.index + 1);
  }
  return t;
}

/** the newest entries, with each month's runs of minor notices folded into one line (newest first) */
export function sideItems(log: LogLine[], limit = 30): SideItem[] {
  const raw = byDate(log.slice(-200));
  // number each entry within its month, from the month's start: a stable key as later months arrive
  const seen = new Map<string, number>();
  const keyed = raw.map((l) => { const m = `${l.year}.${l.month}`; const n = (seen.get(m) ?? 0) + 1; seen.set(m, n); return { l, k: `${m}.${n}` }; });
  // a month's notices of one kind, counted first, so that a lone notice stays a plain line
  const count = new Map<string, number>();
  for (const { l } of keyed) { const f = foldKey(l); if (f) count.set(`${l.year}.${l.month}:${f}`, (count.get(`${l.year}.${l.month}:${f}`) ?? 0) + 1); }
  const out: SideItem[] = [];
  const folds = new Map<string, SideItem>();
  for (const { l, k } of keyed.reverse()) {
    const f = foldKey(l);
    const g = f ? `${l.year}.${l.month}:${f}` : '';
    if (f && (count.get(g) ?? 0) > 1) {
      const have = folds.get(g);
      if (have) { have.fold!.items.push(l); continue; }
      const item: SideItem = { key: g, l, fold: { kind: f, items: [l] } };
      folds.set(g, item);
      out.push(item);
    } else out.push({ key: k, l });
  }
  return out.slice(0, limit);
}

/** The Chronicle page (panels.tsx): a run of notices of one kind that follow each other is one line whatever the months
 *  (a governor's assizes month after month, the deaths of a plague year, a session of votes), opened on a click.
 *  `entries` come newest first; so do the items. A run of one stays a plain line. */
export function chronicleItems(entries: LogLine[]): SideItem[] {
  const out: SideItem[] = [];
  let run: SideItem | undefined;
  entries.forEach((l, i) => {
    const f = foldKey(l);
    if (f && run && run.fold!.kind === f) { run.fold!.items.push(l); return; }
    // keyed from the oldest end, so a line keeps its key as new months arrive on top
    const item: SideItem = { key: `c${entries.length - i}`, l };
    run = f ? (item.fold = { kind: f, items: [l] }, item) : undefined;
    out.push(item);
  });
  for (const it of out) if (it.fold && it.fold.items.length === 1) delete it.fold;
  return out;
}

/** true when a fold's notices all fall in one month */
export const oneMonth = (items: LogLine[]) => items.every((x) => x.year === items[0].year && x.month === items[0].month);

/** the one line a fold shows before it is opened ("this month" only when it is one month's) */
export function foldSummary(kind: string, items: LogLine[]): string {
  const n = items.length;
  const when = oneMonth(items) ? ' this month' : '';
  if (kind === 'death') {
    const names = items.map((l) => l.text.match(DEATH_NOTICE)?.[1] ?? l.text);
    const more = n - 2;
    return `${capWord(countWord(n))} deaths${when}: ${names.slice(0, 2).join(', ')}${more > 0 ? ` and ${countWord(more)} more` : ''}.`;
  }
  if (kind === 'vote') {
    const passed = items.filter((l) => l.text.startsWith('PASSED')).length;
    const all = n === 2 ? 'both' : 'all';
    return `${capWord(countWord(n))} votes in the Senate${when}: ${passed === n ? `${all} passed` : !passed ? `${all} rejected` : `${countWord(passed)} passed, ${countWord(n - passed)} rejected`}.`;
  }
  // the first is told, and the rest are a press away: "three reports from beyond the frontier" told nobody anything (R846)
  if (kind === 'world') return `${(items[0].text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? items[0].text).trim()} And ${countWord(n - 1)} more report${n > 2 ? 's' : ''} from beyond the frontier.`;
  return '';
}

/** a line of the chronicle as it is printed: a line that ends in its numbers gets its full stop */
export const stopped = (text: string): string => (!text || /[.!?…:]['"”’)]*$/.test(text) ? text : `${text}.`);
