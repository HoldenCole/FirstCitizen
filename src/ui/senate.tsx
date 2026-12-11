import { useState } from 'preact/hooks';
import type { Faction, GameState } from '../engine/types';
import { store } from './store';
import { Section, oddsClass, pct } from './common';
import {
  ARGUMENTS, FACTIONS, FACTION_NAMES, LOBBY_COST, canVeto, filibuster, filibusterChance, lobby, motionStance, projectedVotes, speak, speechChance, veto, type Argument,
} from '../engine/senate';
import { DECREES, LAWS } from '../data/laws';
import { MONTHS } from '../data/world';
import { debtorSenators, player, shortName, yearLabel, rankOf, stat } from '../engine/util';
import { OFFICES } from '../data/offices';

function stanceWord(v: number): string {
  return v > 0.6 ? 'strongly for' : v > 0.2 ? 'for' : v > -0.2 ? 'divided' : v > -0.6 ? 'against' : 'strongly against';
}

export function Senate({ s }: { s: GameState }) {
  const pc = player(s);
  const m = s.senate.motion;
  const [stance, setStance] = useState<'for' | 'against'>('for');
  const seats = s.senate.seats;
  const total = seats.optimates + seats.moderates + seats.populares;
  const canAttend = pc.senator && s.player.inRome && !pc.exiled;
  const tribune = pc.currentOffice === 'tribune_plebs';
  return (
    <div>
      <Section title="The Senate of Rome" latin="Senatus Populusque Romanus" />
      <div class="card">
        <div class="spread"><h3>Composition of the House</h3><span class="small muted">{total} senators</span></div>
        <div class="hemicycle">
          {FACTIONS.map((f) => (
            <div class={`f-${f}`} style={{ width: `${(seats[f] / total) * 100}%` }} key={f} data-tip={factionDesc(f)}>{FACTION_NAMES[f]} {seats[f]}</div>
          ))}
        </div>
        <div class="small muted" style={{ marginTop: 6 }}>
          Princeps Senatus: {s.senate.princepsSenatus ? shortName(s.people[s.senate.princepsSenatus]) : '—'} · Presiding consuls: {(s.magistrates.consul ?? []).map((id) => shortName(s.people[id])).join(', ') || '—'}
        </div>
      </div>

      {!pc.senator && !tribune && (
        <div class="card"><p>You are not a senator. Win the <b>quaestorship</b> (age 30) to take a seat in the Senate for life. Until then you may watch the debates from the doors of the Curia, like every ambitious young Roman.</p></div>
      )}
      {pc.senator && !s.player.inRome && <div class="card"><p>You are away from Rome and cannot attend the Senate.</p></div>}

      {m ? (
        <div class="card hl">
          <div class="spread">
            <div>
              <div class="small muted">{MONTHS[s.month]} {yearLabel(s.year)} · {m.route === 'tribal' ? 'Before the Plebeian Council' : 'Before the Senate'}</div>
              <h3 style={{ fontSize: '1.15rem', marginBottom: 2 }}>{m.title}</h3>
              <div class="small">Proposed by {m.proposerId === s.playerId ? <b>you</b> : shortName(s.people[m.proposerId])}{s.people[m.proposerId] && m.proposerId !== s.playerId ? ` (${FACTION_NAMES[s.people[m.proposerId].faction]})` : ''}</div>
            </div>
          </div>
          <p class="small">{m.kind === 'decree' ? DECREES[m.decreeId!].desc : LAWS[m.lawId!].desc}</p>
          {m.params?.effects && <p class="small"><b>If passed:</b> {String(m.params.effects)}</p>}
          {m.lawId && <p class="small"><b>Effects:</b> {m.kind === 'repeal' ? 'Reverses: ' : ''}{LAWS[m.lawId].effectsText}</p>}
          <MotionSupport s={s} />
          {canAttend || (tribune && s.player.inRome) ? (
            <>
              <h3 style={{ marginTop: 12 }}>Your sententia</h3>
              <div class="row" style={{ marginBottom: 8 }}>
                <span class="small">I speak</span>
                <button class={`btn small ${stance === 'for' ? 'primary' : ''}`} onClick={() => setStance('for')}>In favour</button>
                <button class={`btn small ${stance === 'against' ? 'primary' : ''}`} onClick={() => setStance('against')}>Against</button>
                <span class="small muted">Rank {rankOf(s, pc)} — senior men speak earlier and carry more weight.</span>
              </div>
              <div class="grid2">
                {(Object.keys(ARGUMENTS) as Argument[]).map((a) => {
                  const ch = speechChance(s, a);
                  const blocked = m.playerSpoke ? 'You have already spoken.' : s.player.actionsLeft < 1 ? 'No actions left this month.' : s.pending.length ? 'Resolve the pending event first.' : !canAttend ? 'Only senators may speak in the Senate.' : null;
                  return (
                    <button class="btn action" disabled={!!blocked} key={a} onClick={() => {
                      s.player.actionsLeft--;
                      const r = speak(s, stance, a);
                      store.lastResult = { title: `Your speech: ${ARGUMENTS[a].name}`, text: `${r.text}\n\nShift in support: ${FACTIONS.map((f) => `${FACTION_NAMES[f]} ${r.shift[f] >= 0 ? '+' : ''}${Math.round(r.shift[f] * seats[f])}`).join(', ')} senators.` };
                      store.vote = stance;
                      store.commit();
                    }}>
                      <span class="name">{ARGUMENTS[a].name}</span>
                      <span class="desc">{ARGUMENTS[a].desc}</span>
                      <span class="meta"><span class={`tag ${oddsClass(ch)}`}>{pct(ch)} to persuade</span><span class="tag">1 action</span></span>
                      {blocked && <span class="why">{blocked}</span>}
                    </button>
                  );
                })}
              </div>
              <h3 style={{ marginTop: 12 }}>Work the benches</h3>
              <div class="row">
                {FACTIONS.map((f) => (
                  <button class="btn small" key={f} disabled={s.player.influence < LOBBY_COST || !canAttend} onClick={() => { store.toast(lobby(s, f, stance)); store.commit(); }}
                    data-tip={`Spend ${LOBBY_COST} Influence calling in favours. Effect grows with Intrigue (${stat(pc, 'intrigue')}) and standing with the faction.`}>
                    Lobby the {FACTION_NAMES[f]} ({stance}) · {LOBBY_COST} inf.
                  </button>
                ))}
              </div>
              <div class="row" style={{ marginTop: 8 }}>
                {canAttend && (
                  <button class="btn small" disabled={s.player.actionsLeft < 1 || !!m.vetoed || m.route === 'tribal'} onClick={() => {
                    s.player.actionsLeft--;
                    const r = filibuster(s);
                    store.lastResult = { title: r.ok ? 'Filibuster!' : 'Filibuster fails', text: r.text };
                    store.commit();
                  }} data-tip="Talk until sunset so no vote can be taken. Success depends on oratory and seniority.">
                    Filibuster · {pct(filibusterChance(s))} · 1 action
                  </button>
                )}
                {canVeto(s) && (
                  <button class="btn small primary" disabled={!!m.vetoed} onClick={() => {
                    const t = veto(s);
                    store.lastResult = { title: 'Intercessio', text: t };
                    store.commit();
                  }} data-tip="As tribune of the plebs you may veto any motion. The faction that wanted it will be furious.">
                    VETO
                  </button>
                )}
              </div>
              {canAttend && (
                <>
                  <h3 style={{ marginTop: 12 }}>Your vote</h3>
                  <div class="row">
                    {(['for', 'abstain', 'against'] as const).map((v) => (
                      <button key={v} class={`btn ${store.vote === v ? 'primary' : ''}`} onClick={() => { store.vote = v; store.emit(); }}>
                        {v === 'for' ? 'Aye — walk to the right' : v === 'against' ? 'Nay — walk to the left' : 'Abstain'}
                      </button>
                    ))}
                  </div>
                  <p class="small muted">{m.vetoed ? 'The motion has been blocked and will lapse.' : 'The division is taken at the end of the month.'} {s.flags.mustVoteAgainst ? 'You have taken money to vote against this motion.' : ''}</p>
                </>
              )}
            </>
          ) : null}
        </div>
      ) : (
        <div class="card"><p class="muted">No motion is before the House this month.{pc.currentOffice && OFFICES[pc.currentOffice]?.canPropose ? ' As a magistrate you may propose one (Actions → Propose a Law).' : ''}</p></div>
      )}

      <div class="card">
        <h3>Recent Business</h3>
        <table>
          <thead><tr><th>Date</th><th>Motion</th><th>Result</th></tr></thead>
          <tbody>
            {s.senate.history.slice(0, 20).map((h, i) => (
              <tr key={i}><td class="small">{MONTHS[h.month].slice(0, 3)} {yearLabel(h.year)}</td><td>{h.title}</td><td class={h.passed ? 'good' : 'bad'}>{h.passed ? 'Passed' : 'Failed'} {h.votes[0] + h.votes[1] > 0 ? `${h.votes[0]}–${h.votes[1]}` : ''}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MotionSupport({ s }: { s: GameState }) {
  const m = s.senate.motion!;
  const [yes, no] = projectedVotes(s, m);
  const st = motionStance(m);
  const total = yes + no;
  return (
    <div>
      {m.route === 'senate' ? (
        <>
          <div class="spread small"><span>Projected: <b class="good">{yes} aye</b> · <b class="bad">{no} nay</b></span><span>{yes > no ? 'Likely to pass' : 'Likely to fail'}</span></div>
          <div class="vote-bar"><div class="yes" style={{ width: `${(yes / total) * 100}%` }} /><div class="no" style={{ width: `${(no / total) * 100}%` }} /><div class="mid" /></div>
        </>
      ) : (
        <p class="small">A tribune has taken this bill straight to the Plebeian Council. The people vote at the end of the month — the Senate can only watch (or a tribune can veto).</p>
      )}
      <table style={{ marginTop: 6 }}>
        <tbody>
          {FACTIONS.map((f: Faction) => (
            <tr key={f}><td>{FACTION_NAMES[f]}</td><td class="small">{stanceWord(st[f])}</td><td class="small">{Math.round(m.support[f] * 100)}% support</td></tr>
          ))}
          {debtorSenators(s) > 0 && <tr><td>Your debtors</td><td class="small">{debtorSenators(s)} senators</td><td class="small">{m.playerStance || m.proposerId === s.playerId ? `vote ${m.playerStance ?? 'for'} with you (counted above)` : 'will vote as you vote'}</td></tr>}
          {m.lawId && <tr><td>The People</td><td class="small">{stanceWord(m.kind === 'repeal' ? -LAWS[m.lawId].plebs : LAWS[m.lawId].plebs)}</td><td class="small">must also approve in the assembly</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function factionDesc(f: Faction): string {
  return {
    optimates: 'The "best men": defenders of senatorial authority, tradition and property.',
    moderates: 'The pragmatic middle: equestrian interests, order, and the treasury.',
    populares: 'Those who work through the people and the tribunes: land, grain, citizenship, reform.',
  }[f];
}
