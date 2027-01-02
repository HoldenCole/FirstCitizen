// A plain man's own section (R893), on his page: the work that there is this month, and what his street will do for him, each in
// one press and answered where it stands. The rules are engine/plebs.ts.
import { useState } from 'preact/hooks';
import { performAction } from '../engine/actions';
import type { Way } from '../engine/papilio';
import { askWays, dayWays, nearly, plain, streetName } from '../engine/plebs';
import type { GameState } from '../engine/types';
import { Facts } from './factList';
import { readResult } from './facts';
import { Ways } from './papilio';
import { play } from './sound';
import { store } from './store';

export function Plebs({ s }: { s: GameState }) {
  const [said, setSaid] = useState(''), r = readResult(said);
  if (!plain(s)) return null;
  const full = s.player.actionsLeft < 1 ? 'No time left this month' : s.pending.length ? 'Something is waiting for you' : undefined, near = nearly(s);
  const shut = (l: Way[]): Way[] => l.map((w) => ({ ...w, why: w.why ?? full })), go = (act: string) => (w: Way) => { const t = performAction(s, act, w.id); play('choose'); setSaid(t); store.commit(); };
  return <section class="ow" aria-label="Your street"><h3>Your street</h3>
    <p>The street has your name at <b>{streetName(s)}</b> of 100. The better it knows you, the better you are paid, and the more you may ask. Asking takes nothing from it.{near && ` One more good day, and you will be better at it: ${near}.`}</p>
    {said && <p class="ow-said" role="status">{r.prose} <Facts facts={r.facts} /></p>}
    <div class="ow-two"><div><h4>Work this month</h4><Ways of="plebs_day" list={shut(dayWays(s))} run={go('plebs_day')} /></div><div><h4>What you can ask for</h4><Ways list={shut(askWays(s))} run={go('plebs_ask')} /></div></div>
  </section>;
}
