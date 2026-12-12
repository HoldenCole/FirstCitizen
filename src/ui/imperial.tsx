import type { GameState } from '../engine/types';
import { Meter } from './common';
import { POSTS, POST_BY_ID, careerTrack, postOdds } from '../engine/imperial';
import { PROVINCES } from '../data/world';
import { absMonth } from '../engine/courts';

/** The two ladders of imperial appointment, your current post and your record. */
export function ImperialService({ s }: { s: GameState }) {
  if (s.era !== 'principate' && !s.player.post && !(s.player.postsHeld ?? []).length) return null;
  const post = s.player.post;
  const def = post ? POST_BY_ID[post.id] : undefined;
  const track = careerTrack(s);
  const held = s.player.postsHeld ?? [];
  return (
    <div class="card imperial-service">
      <h3>Imperial service <span class="small muted">· the {track} career</span></h3>
      {post && def ? (
        <div>
          <div><b>{def.name}</b> <span class="muted small">({def.latin}){post.province ? ` · ${PROVINCES[post.province]?.name}` : ''}</span></div>
          <div class="small">Salary {def.salary.toLocaleString()} a month · {Math.max(0, Math.ceil((post.until - absMonth(s)) / 12 * 10) / 10)} years left</div>
          <Meter label="Merit" value={post.merit} tip="Built by attending to your post and handling its crises well; it fades a little each month. When the post ends, merit sets the Princeps' opinion of you. Below 15 he may recall you." />
        </div>
      ) : <p class="small muted">No post. The Princeps may offer one; or petition him (Actions → Politics).</p>}
      <table class="small ladder-table"><tbody>
        {POSTS.filter((p) => p.track === track).map((p) => {
          const why = p.needs(s);
          const status = post?.id === p.id ? 'now' : held.includes(p.id) ? 'held' : why ? 'locked' : 'open';
          return <tr key={p.id} class={status}><td><b>{p.name}</b><div class="muted">{p.latin}</div></td><td>{status === 'now' ? 'serving' : status === 'held' ? 'held ✓' : why ? <span class="muted">{why}</span> : <span class="good">eligible · odds {Math.round(postOdds(s, p) * 100)}%</span>}</td><td>{p.salary.toLocaleString()}/mo</td></tr>;
        })}
      </tbody></table>
    </div>
  );
}
