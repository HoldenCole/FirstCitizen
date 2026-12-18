import type { GameState } from '../engine/types';
import { Meter } from './common';
import { POSTS, POST_BY_ID, careerTrack, postOdds } from '../engine/imperial';
import { PROVINCES } from '../data/world';
import { absMonth } from '../engine/courts';
import { presentRoles, courtierName, power, ROLE_NAME, RIVAL_OF } from '../engine/courtiers';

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

/** The Princeps' court: five figures, their power, and who resents whom. */
export function CourtPanel({ s }: { s: GameState }) {
  if (s.era !== 'principate' || s.princepsId !== s.playerId) return null;
  const favour = Math.round(s.flags.senateFavour ?? 40);
  const verdict = favour >= 55 ? 'a god (Divus)' : favour <= 20 ? 'condemned, your name chiselled from the stones' : 'remembered, neither god nor tyrant';
  return (
    <div class="card court-panel">
      <h3>Your court</h3>
      <p class="small muted">Each month a courtier may petition you. Granting raises his power and lowers his rival's. Past 80 power he makes a move of his own.</p>
      <table class="small"><tbody>
        {presentRoles(s).map((r) => (
          <tr key={r}><td><b>{courtierName(s, r)}</b><div class="muted">{ROLE_NAME[r]} · resents {ROLE_NAME[RIVAL_OF[r]].toLowerCase()}</div></td>
            <td style="min-width:120px"><Meter label="Power" value={Math.round(power(s, r))} tip="0–100. Granted petitions raise it; refusals and a rival's gains lower it; it drifts toward 40." /></td></tr>
        ))}
      </tbody></table>
      <div class="small" data-tip="At your death the Senate votes: favour 55+ makes you a god, 20 or less condemns your memory.">Senate's favour {favour}: if you died today you would be {verdict}.</div>
    </div>
  );
}
