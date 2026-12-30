import { coins } from './coins';
import type { GameState } from '../engine/types';
import { Meter } from './common';
import { PageLink } from './pageLink';
import { POSTS, POST_BY_ID, postTitle, careerTrack, postOdds } from '../engine/imperial';
import { provinceNameIn } from '../data/world';
import { absMonth } from '../engine/courts';
import { fame, isGreat, pactPartners } from '../engine/greatness';
import { imperialNames } from '../engine/factionNames';
import { aemulus } from '../engine/aemulus';
import { shortName, yearLabel } from '../engine/util';
import { presentRoles, courtierName, power, ROLE_NAME, RIVAL_OF } from '../engine/courtiers';

const leftOf = (m: number): string => (m <= 1 ? 'a month' : m < 24 ? `${m} months` : `${Math.round(m / 12)} years`);
/** The two ladders of imperial appointment, your current post and your record. */
export function ImperialService({ s }: { s: GameState }) {
  if (s.era !== 'principate' && !s.player.post && !(s.player.postsHeld ?? []).length) return null;
  // the man who gives the posts holds none, and where no man gives them there are none to ask for
  if (s.princepsId === s.playerId || (!s.player.post && !imperialNames(s))) return null;
  const post = s.player.post;
  const def = post ? POST_BY_ID[post.id] : undefined;
  const track = careerTrack(s);
  const held = s.player.postsHeld ?? [];
  return (
    <div class="card imperial-service">
      <h3>Imperial service <span class="small muted">· {track === 'humble' ? 'the places a man of the street may have' : `the ${track} career`}</span></h3>
      {post && def ? (
        <div>
          <div><b>{postTitle(s, def).name}</b> <span class="muted small">({postTitle(s, def).latin}){post.province ? ` · ${provinceNameIn(post.province, s.year)}` : ''}</span></div>
          <div class="small">Salary {coins(def.salary)} a month · {leftOf(post.until - absMonth(s))} left</div>
          <Meter label="Merit" value={post.merit} tip="Built by attending to your post and handling its crises well; it fades a little each month. When the post ends, merit sets the Princeps' opinion of you. Below 15 he may recall you." />
        </div>
      ) : <p class="small muted"><PageLink t={track === 'humble' ? 'No place. One may be offered you; or petition for one (Actions: Politics).' : 'No post. The Princeps may offer one; or petition him (Actions: Politics).'} /></p>}
      <table class="small ladder-table"><tbody>
        {POSTS.filter((p) => p.track === track).map((p) => {
          const why = p.needs(s);
          const status = post?.id === p.id ? 'now' : held.includes(p.id) ? 'held' : why ? 'locked' : 'open';
          return <tr key={p.id} class={status}><td><b>{postTitle(s, p).name}</b><div class="muted">{postTitle(s, p).latin}</div></td><td>{status === 'now' ? 'serving' : status === 'held' ? 'held ✓' : why ? <span class="muted">{why}</span> : <span class="good">eligible · odds {Math.round(postOdds(s, p) * 100)}%</span>}</td><td>{coins(p.salary)}/mo</td></tr>;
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

/** Fame and its price (engine/greatness.ts), and the record of watched skies (engine/religionPolitics.ts). */
export function FamePanel({ s }: { s: GameState }) {
  const f = fame(s);
  const partners = pactPartners(s);
  const omens = s.flags.falseOmens ?? 0;
  const boni = (s.flags.boniUntil ?? -9999) >= s.year;
  const colonies = s.flags.colonies ?? 0;
  const angry = (s.flags.veteransAngry ?? 0) > 0;
  const kingC = s.sflags.kingClient;
  const rival = aemulus(s);
  if (f < 150 && !partners.length && !omens && !boni && !colonies && !angry && !kingC && !rival) return null;
  const free = s.era === 'republic' || s.era === 'crisis'; // only a free Senate combines against a great man
  return (
    <div class="card fame-panel">
      <h3>Your fame <span class="latin small">gloria</span></h3>
      <Meter label="Fame" value={Math.min(f, 500)} max={500} shown={`${f}`} tip={!free ? 'Dignitas, plus 80 for each triumph.' : "Dignitas, plus 80 for each triumph. At 350, or after two triumphs, the Republic grows afraid of you: the boni combine, the Senate moves to recall you, and the great men may offer a pact."} />
      <div class="small">{s.princepsId === s.playerId ? 'No man in Rome stands above you.' : !free ? 'Under an emperor a great name is his to use, and his to fear.' : isGreat(s) ? <b>Too great for the Republic to sit easy with.</b> : `${Math.max(0, 350 - f)} more and Rome will fear you.`}</div>
      {boni ? <div class="small bad">The boni combine against you until {yearLabel(s.flags.boniUntil!)} (−5 at elections).</div> : null}
      {partners.length ? <div style="margin-top:6px"><div class="small">Your pact with {partners.map(shortName).join(' and ')} (+8 at elections).</div>
        <Meter label="Strain" value={Math.round(s.flags.pactStrain ?? 0)} invert tip="Rises half a point a month and with every refusal. At 100 the pact breaks." /></div> : null}
      {rival ? <div class="small" data-tip="Rome speaks of the two of you in one breath. He gains 10 dignitas each January while he trails you by less than 60, and his deeds, jokes and offers come to you as events.">Your rival: {shortName(rival)} (dignitas {Math.round(rival.dignitas)}, opinion of you {Math.round(rival.opinion)}).</div> : null}
      {colonies ? <div class="small good" data-tip="Veterans you settled on land come back to the standards if you call: each legion settled adds to your army's strength in a civil war (up to five).">Colonies of your veterans: {colonies} legion{colonies === 1 ? '' : 's'} settled.</div> : null}
      {kingC ? <div class="small" data-tip="A client king sends 15,000 denarii every January and his cavalry would ride with you if you marched. Every few years he needs you in the Senate.">Your client: King {kingC}.</div> : null}
      {angry ? <div class="small bad">Your veterans are angry that they got no land, and would not follow you now.</div> : null}
      {omens ? <div class="small" data-tip="Each time you watch the skies against a law it is remembered. The more often, the likelier you are asked how the gods came to agree with you, and the likelier a sacrilege trial.">Skies watched: {omens}. Questions grow likelier with each.</div> : null}
    </div>
  );
}
