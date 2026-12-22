// What one of those nearest to you carries about you: the wish, the promise, the quarrel, what is remembered
// (engine/coniunx.ts). A card on the character page of a wife, a mother, a child and a sworn friend.
import type { GameState, Person } from '../engine/types';
import { nearLines } from '../engine/coniunx';
import { signed } from '../engine/util';

export function NearCard({ s, p }: { s: GameState; p: Person }) {
  const x = p.id === s.playerId ? undefined : nearLines(s, p);
  if (!x || !(x.lines.length || x.said.length)) return null;
  return (
    <div class="card">
      <h3>{x.head}</h3>
      {x.lines.map((l, i) => <p class="small" key={i} style={{ margin: '4px 0' }}>{l}</p>)}
      {x.said.length > 0 && <>
        <div class="small muted" style={{ marginTop: 6 }}>Remembered</div>
        <ul class="small">{x.said.map((r, i) => <li key={i}>{r.text} <span class={r.v >= 0 ? 'good' : 'bad'}>{signed(r.v)}</span></li>)}</ul>
      </>}
    </div>
  );
}
