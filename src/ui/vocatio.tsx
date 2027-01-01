// The road of his life on his own page (R888; the rules are engine/vocatio.ts): what draws him, and once he is on a road, the step
// he is at, what is paid for it, and the way off it. And how a number of action points is shown everywhere.
import { useState } from 'preact/hooks';
import { ROADS, ROAD_KEYS } from '../data/vocatio';
import { nPoints, points } from '../engine/puncta';
import { isWard } from '../engine/childState';
import { leans, leaveRoad, roadSteps, TURN_OFF, wayIn } from '../engine/vocatio';
import { vocOf } from '../engine/vocatioState';
import type { GameState } from '../engine/types';
import { age, player } from '../engine/util';
import { onThrone } from '../engine/whoNow';
import { play } from './sound';
import { store } from './store';

const list = (l: string[]): string => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);
export function RoadBox({ s }: { s: GameState }) {
  const [turning, setTurning] = useState(false), v = vocOf(s), r = roadSteps(s);
  if (!v || onThrone(s)) return null;
  if (!r) {
    const l = leans(s); if (!l.length) return null;
    return <section class="rd" aria-label="What draws you"><p><b>What draws you:</b> {list(l.slice(0, 2).map((k) => ROADS[k].name))}. <span class="muted">{isWard(s) ? 'At fifteen somebody will ask you what you mean to be.' : 'Somebody may come and ask you.'}</span></p></section>;
  }
  const d = ROADS[r.road], x = r.steps[r.at], can = s.player.actionsLeft >= TURN_OFF && !s.pending.length && !(isWard(s) && age(s, player(s)) < 15);
  return (
    <section class="rd" aria-label="Your road">
      <h3>Your road: {d.name}</h3>
      {v.news && <p class="rd-news" role="status">{v.news}</p>}
      {x ? <><p><b>{x.what}</b>{x.goal > 1 ? `: ${Math.max(0, x.now).toLocaleString('en-US')} of ${x.goal.toLocaleString('en-US')}` : ''}. {x.how}</p>
        <p class="muted">Step {r.at + 1} of 3. It pays {x.pays}. {v.way ? `The way in costs you nothing: ${wayIn(s, r.road)}.` : 'What belongs to your road costs a point less.'}</p></>
        : <p>You have come to the end of it. What belongs to it still costs a point less.</p>}
      {turning ? <p class="rd-turn">{ROAD_KEYS.filter((k) => k !== r.road).map((k) => <button key={k} class="linkish" disabled={!can} onClick={() => { if (leaveRoad(s, k)) { play('choose'); setTurning(false); store.commit(); } }}>{ROADS[k].name}</button>)}<button class="linkish" onClick={() => setTurning(false)}>Stay on it</button>{!can && <span class="muted">It takes {points(TURN_OFF)} points.</span>}</p>
        : <button class="linkish" onClick={() => setTurning(true)}>Take another road ({nPoints(TURN_OFF)})</button>}
    </section>
  );
}
/** What a thing takes, in a row of the list. */
export const Takes = ({ days }: { days: number }) => <span class="act-ap">{days ? points(days) : 'free'}<i>{days ? ` point${points(days) === 1 ? '' : 's'}` : ''}</i></span>;
