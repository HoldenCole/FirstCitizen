import type { GameState } from '../engine/game';
import { Meter } from './common';
import { store } from './store';
import { MONTHS } from '../data/world';
import { COLLEGES, CULTS, FESTIVALS, battleReligion, collegeOf, electionReligion, isChristian, paxLabel, rel } from '../engine/religionState';
import { player, shortName } from '../engine/util';
import { CHURCH_AGE, CHURCH_MERIT, CHURCH_RANKS, bishopOdds, christianEmperor, churchRank } from '../engine/christianEmpire';

export function Gods({ s }: { s: GameState }) {
  const r = rel(s);
  const pc = player(s);
  const college = collegeOf(s);
  const br = battleReligion(s);
  const er = electionReligion(s);
  const pm = s.magistrates.pontifex_maximus?.[0];
  return (
    <div>
      <h2 class="page-title">The Gods of Rome <span class="small muted">Religio</span></h2>
      <div class="grid2">
        <div class="card">
          <h3>Rome and her gods</h3>
          <Meter label={`Peace with the gods (pax deorum): ${paxLabel(r.pax)}`} value={r.pax} tip="A matter of state. Prodigies erode it; expiations, sacrifices and a dutiful Pontifex Maximus restore it. It adds to or takes from the Republic's stability, and when it falls low, plague follows." />
          <div class="small muted">Stability effect: {r.pax >= 50 ? '+' : ''}{Math.round((r.pax - 50) * 1.2) / 10}</div>
          {pm && s.people[pm] && <p class="small"><b>Pontifex Maximus:</b> {pm === s.playerId ? 'you' : shortName(s.people[pm])}</p>}
          {r.christians > 0.005 && <p class="small"><b>Christians:</b> about {r.christians < 1 ? r.christians.toFixed(2) : Math.round(r.christians)}% of the Empire{s.flags.persecution ? ', under persecution' : ''}.</p>}
        </div>
        <div class="card">
          <h3>Your piety</h3>
          <Meter label="Pietas" value={r.pietas} tip="Your reputation for keeping faith with the gods. It fades each month unless renewed by sacrifice, festivals and vows kept. It sways votes (below 20 it costs you; from 50 it helps) and the auspices." />
          {er.map(([l, v]) => <div class="small" key={l}>{l}: <b class={v > 0 ? 'good' : 'bad'}>{v > 0 ? '+' : ''}{v}</b> in elections</div>)}
          {r.omen && r.omen.year === s.year && <div class="small">This year's omens: {r.omen.good ? 'favourable' : 'dark'}</div>}
          <p class="small"><b>Priesthood:</b> {college ? `${COLLEGES[college].member}. ${COLLEGES[college].power}` : isChristian(s) ? 'none: a Christian cannot hold one' : pc.senator ? 'none yet (Actions → The Gods → Seek a Priesthood, needs 60 dignitas)' : 'none (senators only)'}</p>
          <p class="small"><b>Mysteries:</b> {r.cults.length ? r.cults.map((c) => CULTS[c]?.name ?? c).join(', ') : 'none'}</p>
          {r.vow && <p class="small"><b>Vow:</b> a temple to {r.vow.god}, {r.vow.cost.toLocaleString()} denarii{r.vow.won ? ' (due: the war is won)' : ', if this war is won'}</p>}
          {br.parts.length > 0 && <p class="small"><b>In battle:</b> {br.parts.map(([l, v]) => `${l} ${v > 0 ? '+' : ''}${Math.round(v * 100)}%`).join('; ')}</p>}
        </div>
      </div>
      {r.christians >= 0.5 && s.era !== 'republic' && <Church s={s} />}
      <div class="card">
        <h3>The festival year</h3>
        <div class="festivals">{MONTHS.map((m, i) => <span key={m} class={`fest ${i === s.month ? 'now' : ''}`}><b>{m}</b> {FESTIVALS[i] ?? '—'}</span>)}</div>
      </div>
      <div class="card">
        <h3>The priestly colleges</h3>
        <table class="small"><tbody>{Object.entries(COLLEGES).map(([id, c]) => <tr key={id}><td><b>{c.name}</b>{college === id ? ' (you)' : ''}</td><td>{c.power}</td></tr>)}</tbody></table>
        <button class="btn small" onClick={() => store.setTab('actions')}>Religious actions →</button>
      </div>
    </div>
  );
}

function Church({ s }: { s: GameState }) {
  const r = rel(s);
  const rank = churchRank(s);
  const merit = Math.round(s.flags.churchMerit ?? 0);
  const next = CHURCH_MERIT[rank + 1];
  const climate = s.flags.persecution ? 'Persecution: informers are paid, the commissions sit, and those who will not sacrifice die.'
    : christianEmperor(s) ? 'The emperor is a Christian in all but baptism. Bishops dine at court, and the old priesthoods are going out of fashion.'
    : s.flags.toleration ? 'Toleration: the churches stand in the open, but the law that made the Christians criminals could return with the next emperor.'
    : 'The Christians are tolerated in practice and illegal in law: anyone may denounce them, and the governors mostly look away.';
  return (
    <div class="card">
      <h3>The Church <span class="small muted">Ecclesia</span></h3>
      <p class="small">About {r.christians < 1 ? r.christians.toFixed(1) : Math.round(r.christians)}% of the Empire is Christian. {climate}</p>
      {isChristian(s) ? (
        <>
          <p class="small"><b>Your place:</b> {rank ? CHURCH_RANKS[rank] : 'one of the faithful'}{s.flags.confessor ? ', a confessor of the persecution' : ''}{s.flags.traditor ? ' (some call you a traditor)' : ''}</p>
          <Meter label={`Standing in the Church: ${merit}${next !== undefined ? ` / ${next} to be ${CHURCH_RANKS[rank + 1].toLowerCase()} (from age ${CHURCH_AGE[rank + 1]})` : ''}`} value={Math.min(100, next ? (merit / next) * 100 : 100)} tip="Earned by serving the Church (Actions → The Gods), by standing firm in persecution and by generosity. When it is high enough, the congregation may choose you for ordination. A bishop is chosen by the people of the city." />
          {rank === 3 && <div class="small">Chance to be chosen bishop if the see falls vacant: {Math.round(bishopOdds(s) * 100)}%</div>}
          <p class="small muted">Lector → Deacon → Presbyter → Bishop. Clergy are the first to be arrested in a persecution.</p>
        </>
      ) : s.flags.lapsed ? <p class="small">You sacrificed in the persecution. The Church counts you among the lapsed.</p>
        : <p class="small muted">{s.flags.heardGospel ? 'You have heard what the Christians teach. You could ask to be baptised (Actions → The Gods → Seek Initiation).' : 'You know little of what they believe.'}</p>}
    </div>
  );
}
