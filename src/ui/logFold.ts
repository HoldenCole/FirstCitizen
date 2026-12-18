// The side log's folding (panels.tsx, SideLog): a month's run of small notices of one kind is one line, opened on a click.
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
  const head = l.text.split(':')[0];
  if (l.kind === 'info' && head !== l.text && head.length <= 60 && !/[.!?]/.test(head)) return `head:${head}`;
  return null;
}

export type SideItem = { key: string; l: LogLine; fold?: { kind: string; items: LogLine[] } };

/** the newest entries, with each month's runs of minor notices folded into one line (newest first) */
export function sideItems(log: LogLine[], limit = 30): SideItem[] {
  const raw = log.slice(-200);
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

/** the one line a fold shows before it is opened */
export function foldSummary(kind: string, items: LogLine[]): string {
  const n = items.length;
  if (kind === 'death') {
    const names = items.map((l) => l.text.match(DEATH_NOTICE)?.[1] ?? l.text);
    const more = n - 2;
    return `${capWord(countWord(n))} deaths this month: ${names.slice(0, 2).join(', ')}${more > 0 ? ` and ${countWord(more)} more` : ''}.`;
  }
  if (kind === 'vote') {
    const passed = items.filter((l) => l.text.startsWith('PASSED')).length;
    return `${capWord(countWord(n))} votes in the Senate this month: ${countWord(passed)} passed, ${countWord(n - passed)} rejected.`;
  }
  return '';
}
