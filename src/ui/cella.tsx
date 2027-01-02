// A prisoner's section (R893), on his page: what he may do with the month, each in one press. The rules are engine/cella.ts.
import { useState } from 'preact/hooks';
import { performAction } from '../engine/actions';
import { cellaEdge, cellaWays } from '../engine/cella';
import { isCaptive } from '../engine/captiveState';
import type { GameState } from '../engine/types';
import { Facts } from './factList';
import { readResult } from './facts';
import { Ways } from './papilio';
import { play } from './sound';
import { store } from './store';

export function Cella({ s }: { s: GameState }) {
  const [said, setSaid] = useState(''), r = readResult(said);
  if (!isCaptive(s)) return said ? <section class="ow" aria-label="Your captivity"><p class="ow-said" role="status">{r.prose} <Facts facts={r.facts} /></p></section> : null;
  const full = s.player.actionsLeft < 1 ? 'No time left this month' : s.pending.length ? 'Something is waiting for you' : undefined;
  return <section class="ow" aria-label="Your captivity"><h3>A prisoner of {s.sflags.captWho ?? 'the enemy'}</h3>
    <p>What you have made ready adds <b>{cellaEdge(s)}%</b> to the odds of an escape.</p>
    {said && <p class="ow-said" role="status">{r.prose} <Facts facts={r.facts} /></p>}
    <Ways of="capt_day" list={cellaWays(s).map((w) => ({ ...w, why: w.why ?? full }))} run={(w) => { const t = performAction(s, 'capt_day', w.id); play('choose'); setSaid(t); store.commit(); }} />
  </section>;
}
