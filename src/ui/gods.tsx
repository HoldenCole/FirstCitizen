import type { GameState } from '../engine/game';
import { Meter } from './common';
import { store } from './store';
import { MONTHS } from '../data/world';
import { COLLEGES, CULTS, FESTIVALS, battleReligion, collegeOf, electionReligion, isChristian, paxLabel, rel } from '../engine/religionState';
import { player, shortName } from '../engine/util';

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
