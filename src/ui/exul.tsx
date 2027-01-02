// An exile's section (R894), on his page: what he may do with the month in the place he was sent to, and what he may ask of Rome.
// The rules are engine/exul.ts.
import { useState } from 'preact/hooks';
import { performAction } from '../engine/actions';
import { exileAsks, exileWays, exul, exulAt, fama } from '../engine/exul';
import type { Way } from '../engine/papilio';
import type { GameState } from '../engine/types';
import { Facts } from './factList';
import { readResult } from './facts';
import { Ways } from './papilio';
import { play } from './sound';
import { store } from './store';

export function Exul({ s }: { s: GameState }) {
  const [said, setSaid] = useState(''), r = readResult(said);
  if (!exul(s)) return null;
  const full = s.player.actionsLeft < 1 ? 'No time left this month' : s.pending.length ? 'Something is waiting for you' : undefined;
  const shut = (l: Way[]): Way[] => l.map((w) => ({ ...w, why: w.why ?? full })), go = (act: string) => (w: Way) => { const t = performAction(s, act, w.id); play('choose'); setSaid(t); store.commit(); };
  return <section class="ow" aria-label="Your exile"><h3>In exile, {exulAt(s)}</h3>
    <p>Rome speaks of you: <b>{fama(s)}</b> of 100. The more it does, the more you may ask of it. Asking takes nothing from it.</p>
    {said && <p class="ow-said" role="status">{r.prose} <Facts facts={r.facts} /></p>}
    <div class="ow-two"><div><h4>This month, here</h4><Ways of="exul_day" list={shut(exileWays(s))} run={go('exul_day')} /></div><div><h4>What you can ask of Rome</h4><Ways list={shut(exileAsks(s))} run={go('exul_ask')} /></div></div>
  </section>;
}
