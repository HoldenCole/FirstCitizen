// The turn of the month: its name, and what it brought, for as long as it takes to read. Any key or click goes on at once.
// It is shown only when something happened that touches the house, and in January, when the consuls change.
import { useEffect } from 'preact/hooks';
import { store, useStore } from './store';
import { Marked, Portrait } from './common';
import { weightOf } from '../engine/highPoints';
import type { Said } from './monthSaid';

export interface MonthTurnPage { month: string; year: string; under?: string; lines: string[]; /** the year just ended, on the first of January */ behind?: string[]; /** the season, drawn */ art?: string; /** one of his own on the news of it */ said?: Said; /** the one thing to look forward to */ ahead?: string }

/** Seconds on the screen: time to see the name, and time to read each line. */
export const turnSecs = (lines: string[]): number => 1.3 + lines.reduce((n, l) => n + 0.5 + l.length / 45, 0);

export function MonthTurn() {
  const st = useStore(), t = st.turned;
  useEffect(() => {
    if (!t) return;
    const go = () => store.pageTurned(t), h = setTimeout(go, turnSecs([...t.lines, ...(t.behind ?? []), ...(t.said ? [t.said.words] : []), ...(t.ahead ? [t.ahead] : [])]) * 1000);
    const key = (e: KeyboardEvent) => { if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) go(); };
    window.addEventListener('keydown', key, true);
    return () => { clearTimeout(h); window.removeEventListener('keydown', key, true); };
  }, [t]);
  if (!t) return null;
  // the year's one great event stands first and large, when the year had one
  const great = t.behind?.length ? t.behind.reduce((a, b) => (weightOf(b) > weightOf(a) ? b : a)) : undefined;
  return (
    <div class="month-turn" role="status" onClick={() => store.pageTurned(t)}>
      {t.art && <div class="month-turn-art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: t.art }} />}
      <div class="month-turn-page">
        <div class="month-turn-name">{t.month}</div>
        <div class="month-turn-year">{t.year}{t.under ? <span>{t.under}</span> : null}</div>
        {great && <div class="month-turn-lines"><h3>The year behind you</h3><p class="month-turn-great"><Marked text={great} /></p>{t.behind!.filter((l) => l !== great).map((l, i) => <p key={i}><Marked text={l} /></p>)}</div>}
        {t.lines.length > 0 && <div class="month-turn-lines">{great && <h3>This month</h3>}{t.lines.map((l, i) => <p key={i}><Marked text={l} /></p>)}</div>}
        {t.said && <figure class="month-turn-said">{t.said.who && store.game ? <Portrait p={t.said.who} s={store.game} tiny /> : null}<blockquote>“{t.said.words}”<cite>{t.said.name}</cite></blockquote></figure>}
        {t.ahead && <p class="month-turn-ahead"><span>Ahead</span> {t.ahead}</p>}
      </div>
    </div>
  );
}
