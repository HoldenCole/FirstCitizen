// The standing focus and "pass the time": the routine runs itself, and quiet years go by in one click.
import { points } from '../engine/puncta';
import { coins } from './coins';
import type { GameState } from '../engine/types';
import { store } from './store';
import { fociOf, FOCUS_BY_ID, focusAction, focusDesc, focusPaused } from '../engine/focus';
import { passBlocked, passTime } from '../engine/passtime';
import { ACTIONS, actionName } from '../engine/actions';
import { EVENTS } from '../engine/events';
import { shortName, signed } from '../engine/util';
import { resultLine } from '../engine/brevis';
import { OFFICES } from '../data/offices';

/** What a new routine leaves alone, and what it may be told to, in days' work. */
const KEEP = 3, KEEPS = [0, 3, 6, 9];
const cap = (t: string) => t.replace(/^./, (c) => c.toUpperCase());
const SPANS: [number, string][] = [[6, 'Half a year'], [12, 'A year'], [24, 'Two years']];

/** The month (counted from the start of the game) that the player asked to be left alone until, when something stopped the clock. */
let until: { house: string; month: number } | undefined;
const monthsLeft = (s: GameState): number => (until?.house === s.playerId ? Math.max(0, until.month - s.stats.monthsPlayed) : 0);

function passAndReport(s: GameState, months: number) {
  const end = s.stats.monthsPlayed + months, head = s.people[s.playerId];
  store.toasts = []; // what an earlier matter came to does not stand over the next one (R831)
  const sum = passTime(s, months);
  until = sum.months < months && !s.gameOver ? { house: s.playerId, month: end } : undefined;
  const ev = sum.stoppedBy ? EVENTS[sum.stoppedBy] : undefined;
  const title = ev ? ev.title(s, s.pending[0]?.ctx ?? {}) : '';
  const parts = ([['denarii', sum.money, coins(Math.abs(sum.money))], ['dignitas', sum.dignitas], ['popularity', sum.popularity], ['influence', sum.influence], ['clients', sum.clients]] as [string, number, string?][]).filter(([, n]) => n);
  const lines = [
    store.prefs.longTellings ? sum.told : resultLine(sum.told, 34, false),
    `${sum.told && sum.months >= months ? '' : sum.months < months ? `That is ${sum.months} of the ${months} months. ` : `${sum.months} month${sum.months === 1 ? '' : 's'}. `}${parts.length ? `${cap(parts.map(([k, n, x]) => `${k} ${x ? (n > 0 ? '+' : '−') + x : signed(n)}`).join(', '))}.` : ''}`,
    sum.opened && !s.ianua ? `You may stand for ${OFFICES[sum.opened].name} this year.` : '',
    s.gameOver || (sum.opened && !ev) ? '' : ev && sum.waited && s.pending.length === sum.waited ? `Waiting for you: ${title}.` : ev ? `The clock stops: ${title || 'something needs your answer'}.` : sum.months < months ? s.playerId !== head.id ? `The clock stops: ${shortName(head)} is dead, and the house is yours.` : s.player.trial ? 'The clock stops: you have a trial to prepare.' : s.player.candidacy ? 'The clock stops: there is an election to fight.' : 'The clock stops: something needs your attention.' : '',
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
  const paused = cur && focusPaused(s), why = passBlocked(s);
  const note = cur ? `${focusDesc(s, FOCUS_BY_ID[cur])}${nextName ? ` Next: ${nextName}.` : ''}` : 'A routine that spends your action points for you at the month\'s end. Without one they are kept, up to 24.';
  const left = monthsLeft(s);
  return (
    <div class="focus-bar">
      <label class="small" data-tip={note}>
        <b>Focus</b>{' '}
        <select value={cur} onChange={(e) => { const v = (e.target as HTMLSelectElement).value; if (v) { s.player.focus = v; s.player.reserve ??= KEEP; } else { delete s.player.focus; delete s.player.reserve; } store.commit(); }}>
          <option value="">None</option>
          {fociOf(s).map((f) => <option value={f.id} key={f.id}>{f.name}</option>)}
        </select>
      </label>
      {cur && <label class="small" data-tip="Your routine leaves these for you, to put into something bigger."><b>Keep</b>{' '}
        <select value={String(s.player.reserve ?? 0)} onChange={(e) => { s.player.reserve = Number((e.target as HTMLSelectElement).value); store.commit(); }}>{KEEPS.map((n) => <option value={String(n)} key={n}>{n ? `${points(n)} points` : 'nothing'}</option>)}</select></label>}
      {/* one line at most, and only when the routine is not doing what it was set to do; what it does is on pointing */}
      {cur && (paused || (!nextName && !s.pending.length)) && <span class="small muted focus-note">{paused ? `Held back: ${paused}.` : 'Nothing in it is open this month.'}</span>}
      <span class="focus-pass">
        <span class="small muted">Pass the time:</span>
        {left > 0 && <button class="btn small primary" disabled={!!why} data-tip={why ?? 'Let the rest of the time go by.'} onClick={() => passAndReport(s, left)}>Go on: {left} month{left === 1 ? '' : 's'} left</button>}
        <span class="seg">{SPANS.map(([m, name]) => (
          <button class="btn small" key={m} disabled={!!why} data-tip={why ?? 'Stops for an office that opens, a birth or a death, a trial, your war, or a story you are in.'} onClick={() => passAndReport(s, m)}>{name}</button>
        ))}</span>
      </span>
    </div>
  );
}
