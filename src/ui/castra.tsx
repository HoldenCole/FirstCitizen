// What the good word of his officers, his tent, or the general's camp will bring him (R892), on his own page: each thing in one press,
// with what it wants, and what came of it read where it was asked. The rules are engine/castra.ts and engine/tabernaculum.ts.
import { useState } from 'preact/hooks';
import { performAction } from '../engine/actions';
import { owed } from '../engine/castra';
import { staffOf } from '../engine/officiumState';
import type { Way } from '../engine/papilio';
import { promotionBlock, rankIn } from '../engine/soldier';
import { tentOwed } from '../engine/tabernaculum';
import { armyName } from '../engine/tabernaculumState';
import type { GameState } from '../engine/types';
import { Facts } from './factList';
import { readResult } from './facts';
import { Ways } from './papilio';
import { play } from './sound';
import { store } from './store';

export function Owed({ s }: { s: GameState }) {
  const [said, setSaid] = useState(''), sol = s.player.soldier, key = `${s.playerId}:${sol ? 'r' : 't'}`, full = s.player.actionsLeft < 1 ? 'No time left this month' : s.pending.length ? 'Something is waiting for you' : undefined;
  if (!sol && !staffOf(s)) return null;
  const shut = (l: Way[]): Way[] => l.map((w) => ({ ...w, why: w.why ?? full })), go = (act: string) => (w: Way) => { const t = performAction(s, act, w.id); play('choose'); setSaid(t); store.commit(); };
  const r = readResult(said), block = sol && sol.rank < 5 ? promotionBlock(s) : undefined;
  return <section key={key} class="ow" aria-label="What you can ask for"><h3>{sol ? 'What you can ask for' : 'What your name is worth'}</h3>
    {sol ? <p>{block ? <>To be {rankIn(sol, sol.rank + 1).name.toLowerCase()}: <b>{block}</b>. </> : null}The better they think of you, the more you may ask. Asking takes nothing from it.</p> : <p>The army has your name at <b>{armyName(s)}</b> of 100. The better it is known, the more you may ask. Asking takes nothing from it.</p>}
    {said && <p class="ow-said" role="status">{r.prose} <Facts facts={r.facts} /></p>}
    {sol ? <div class="ow-two"><div><h4>Your officers' regard, {Math.round(sol.regard)}</h4><Ways list={shut(owed(s, 'regard'))} run={go('camp_ask')} /></div><div><h4>The bond of your tent, {Math.round(sol.bond)}</h4><Ways list={shut(owed(s, 'bond'))} run={go('camp_ask')} /></div></div>
      : <div class="ow-two"><div><Ways list={shut(tentOwed(s))} run={go('tent_spend')} /></div></div>}
  </section>;
}
