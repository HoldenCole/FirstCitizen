// What he does on the side, on the Career page (R898): what is in hand and how good it is so far, one button to sit down to it,
// and what the finished ones give him. The rules are engine/parergon.ts.
import type { GameState } from '../engine/types';
import { SIDE } from '../data/parerga';
import { ACTIONS, actionBlocked, performAction } from '../engine/actions';
import { dropSide, edgeSaid, endOdds, perSitting, sideName, sideOf, sidesDone, stand } from '../engine/parergon';
import { age, player, shortName, yearLabel } from '../engine/util';
import { Bar } from './common';
import { PageLink } from './pageLink';
import { store } from './store';

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
export function SideCard({ s }: { s: GameState }) {
  const w = sideOf(s), done = sidesDone(s); if (!w && !done.length && (s.player.soldier || age(s, player(s)) < 12)) return null;
  const a = ACTIONS.find((x) => x.id === 'side_work')!, x = w && SIDE[w.id], why = w ? actionBlocked(s, a) : null;
  return (
    <div class="card">
      <h3>On the Side</h3>
      {w && x ? <div>
        <p>{cap(sideName(s, w))}.</p>
        <Bar value={(w.done / x.need) * 100} />
        <p class="small">{cap(stand(w))}. One sitting does {Math.round(perSitting(s, x) * 10) / 10}. {Math.round(endOdds(s, w) * 100)}% that it succeeds when it is finished. For good, it will give you: {edgeSaid(x.edge)}.</p>
        <p><button class="btn small primary" disabled={!!why} onClick={() => { store.toast(performAction(s, 'side_work')); store.commit(); }}>Sit down to it</button>{' '}
          <button class="linkish small" onClick={() => store.ask({ title: 'Give it up?', text: 'What you have done of it is lost.', yes: 'Give it up', run: () => { store.toast(dropSide(s)); store.commit(); } })}>Give it up</button></p>
        {why && <p class="small muted">{why}</p>}
      </div> : <p class="small muted">Nothing in hand. <PageLink t="Begin something (Actions: Self & Household)" />.</p>}
      {done.length > 0 && <ul class="small side-done">{done.map((d) => <li key={d.id}>{SIDE[d.id]?.name}, {yearLabel(d.year)}{d.who && s.people[d.who] ? `, for ${shortName(s.people[d.who])}` : ''}{d.x ? `: ${edgeSaid(SIDE[d.id].edge, d.x)}` : ''}.</li>)}</ul>}
    </div>
  );
}
