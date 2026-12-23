// The standing focus and "pass the time": the routine runs itself, and quiet years go by in one click.
import { coins } from './coins';
import type { GameState } from '../engine/types';
import { store } from './store';
import { FOCI, FOCUS_BY_ID, focusAction, focusDesc, focusPaused } from '../engine/focus';
import { passBlocked, passTime } from '../engine/passtime';
import { ACTIONS, actionName } from '../engine/actions';
import { EVENTS } from '../engine/events';
import { signed } from '../engine/util';
import { OFFICES } from '../data/offices';

const SPANS: [number, string][] = [[6, 'Half a year'], [12, 'A year'], [24, 'Two years']];

/** The month (counted from the start of the game) that the player asked to be left alone until, when something stopped the clock. */
let until: { house: string; month: number } | undefined;
const monthsLeft = (s: GameState): number => (until?.house === s.playerId ? Math.max(0, until.month - s.stats.monthsPlayed) : 0);

function passAndReport(s: GameState, months: number) {
  const end = s.stats.monthsPlayed + months;
  const sum = passTime(s, months);
  until = sum.months < months && !s.gameOver ? { house: s.playerId, month: end } : undefined;
  const ev = sum.stoppedBy ? EVENTS[sum.stoppedBy] : undefined;
  const title = ev ? ev.title(s, s.pending[0]?.ctx ?? {}) : '';
  const lines = [
    sum.told,
    `${sum.months} month${sum.months === 1 ? '' : 's'} pass${sum.months === 1 ? 'es' : ''}${s.player.focus ? ' on your focus' : ''}${sum.months < months ? '' : ', quietly'}.`,
    `Denarii ${sum.money >= 0 ? '+' : '−'}${coins(Math.abs(sum.money))}, dignitas ${signed(sum.dignitas)}, popularity ${signed(sum.popularity)}, influence ${signed(sum.influence)}, clients ${signed(sum.clients)}.`,
    !sum.told && Object.keys(sum.seen).length ? `Your household saw to the small things: ${Object.entries(sum.seen).map(([k, n]) => (n > 1 ? `${k} (${n})` : k)).join(', ')}.` : '',
    sum.opened ? `You may stand for ${OFFICES[sum.opened].name} this year. Declare on the Career page.` : '',
    sum.waited ? (sum.waited === 1 ? 'One thing has waited for you.' : `${sum.waited === 2 ? 'Two' : sum.waited === 3 ? 'Three' : 'Some'} things have waited for you.`) : '',
    sum.settled ? `Your household settled ${sum.settled === 1 ? 'one more matter' : `${sum.settled} more matters`} without you.` : '',
    s.gameOver || (sum.opened && !ev) ? '' : ev && sum.waited && s.pending.length === sum.waited ? '' : ev ? `The clock stops: ${title || 'something needs your answer'}.` : sum.months < months ? 'The clock stops: something needs your attention.' : '',
  ].filter(Boolean);
  store.report('The time passes', lines.join('\n\n'));
  store.commit();
}

export function FocusBar({ s }: { s: GameState }) {
  if (s.player.soldier || s.gameOver) return null;
  const cur = s.player.focus ?? '';
  const next = cur ? focusAction(s, cur) : undefined;
  const nextDef = next ? ACTIONS.find((a) => a.id === next) : undefined;
  const nextName = nextDef && actionName(s, nextDef);
  const why = passBlocked(s);
  const left = monthsLeft(s);
  return (
    <div class="focus-bar">
      <label class="small">
        <b>Focus</b>{' '}
        <select value={cur} onChange={(e) => { const v = (e.target as HTMLSelectElement).value; if (v) s.player.focus = v; else delete s.player.focus; store.commit(); }}>
          <option value="">None</option>
          {FOCI.map((f) => <option value={f.id} key={f.id}>{f.name}</option>)}
        </select>
      </label>
      <span class="small muted focus-note">
        {cur && focusPaused(s) ? `Your household holds the routine back: ${focusPaused(s)}. ${nextName ? `Unused actions go to ${nextName} until you recover.` : 'Unused actions are left unspent until you recover.'}` : cur ? (nextName ? `Actions you leave unused go to ${nextName}. ${focusDesc(s, FOCUS_BY_ID[cur])}` : s.pending.length ? focusDesc(s, FOCUS_BY_ID[cur]) : `${focusDesc(s, FOCUS_BY_ID[cur])} Nothing in it is open to you this month.`) : 'Choose a routine, and the actions you leave unused at the month\'s end are spent on it.'}
      </span>
      <span class="focus-pass">
        <span class="small muted">Pass the time:</span>
        {left > 0 && <button class="btn small primary" disabled={!!why} data-tip={why ?? 'Something stopped the clock. Let the rest of the time go by as you asked.'} onClick={() => passAndReport(s, left)}>Go on: {left} month{left === 1 ? '' : 's'} left</button>}
        <span class="seg">{SPANS.map(([m, name]) => (
          <button class="btn small" key={m} disabled={!!why} data-tip={why ?? `Let ${m} months go by${cur ? ' on your focus' : ''}; your household sees to callers, market days and feasts. The clock stops when an office opens to you. Births, deaths, elections, wars and the crises of the age still stop the clock. You abstain in the Senate meanwhile.`} onClick={() => passAndReport(s, m)}>{name}</button>
        ))}</span>
      </span>
    </div>
  );
}
