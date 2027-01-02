import { cannotRise, openCuria } from '../engine/oratio';
import { bonded, boundSenators, pledgeOf } from '../engine/bonds';
import { eraFactionWords, imperialNames } from '../engine/factionNames';
import { ACTIONS } from '../engine/actions';
import { useState } from 'preact/hooks';
import { Who } from './character';
import type { Faction, GameState } from '../engine/types';
import { Answer } from './answer';
import { deedMonth, store } from './store';
import { About, Portrait, Section, oddsClass, pct } from './common';
import {
  ARGUMENTS, FACTIONS, factionName, LOBBY_COST, amendMotion, factionLeader, playerLeads, whipVotes, bargain, motionPlebs, bargainChance, bargainPartners, bargainVotes, canVeto, filibuster, filibusterChance, lobby, motionStance, projectedVotes, speak, speechChance, tribesChance, veto, type Argument,
} from '../engine/senate';
import { DECREES, LAWS } from '../data/laws';
import { CLAUSES, clausesFor } from '../data/clauses';
import { monthsFor } from '../data/world';
import { debtorSenators, kinSenators, player, shortName, yearLabel, rankOf, stat, opinionTip } from '../engine/util';
import { yearConsuls } from '../engine/fasti';
import { OFFICES } from '../data/offices';
import { quaestorAge, threeHold } from '../engine/elections';
import { Magistrates, SenateSeats } from './curia';
import { awayFromRome } from '../engine/presence';
import { People } from './people';
import { SEND_ROUND, askedLine, headsHere, inHouse, notAsked, powerLine, remitOf, sendRound, tooFew } from '../engine/curiaDay';
import { libertusRung } from '../engine/libertus';
import { isFreedman } from '../engine/libertusState';
import { humbleRung } from '../engine/humiles';
import { praeturaLine } from '../engine/praetura';
import { followers } from '../engine/followingState';
import { plays } from './playing';
import { PageLink } from './pageLink';

function stanceWord(v: number): string {
  return v > 0.6 ? 'strongly for' : v > 0.2 ? 'for' : v > -0.2 ? 'divided' : v > -0.6 ? 'against' : 'strongly against';
}

/** What you do in the House is answered under the benches, and goes into the day-book. */
const say = (id: string, title: string, text: string): void => store.answerIn({ id, title, text, list: 'senate', at: 0 }, false, true);

/** What stands between him and the benches, where it is not an election: the same words as on his own page (engine/libertus.ts, humiles.ts, praetura.ts). */
export const wayIn = (s: GameState): string | undefined => s.flags.peregrinus ? 'You are not a Roman citizen, and only a citizen can stand for office or sit in the House.' : libertusRung(s) ?? praeturaLine(s) ?? (isFreedman(s) ? 'No magistracy and no Senate is open to a man born a slave.' : humbleRung(s));

export function Senate({ s }: { s: GameState }) {
  const told = store.deed?.list === 'senate' && store.deed.mk === deedMonth(s) ? store.deed : undefined;
  const favours = s.player.favours.filter((f) => s.people[f.personId]?.alive); // a debt of honour dies with the man
  const pc = player(s);
  const m = s.senate.motion;
  const [stance, setStance] = useState<'for' | 'against'>('for');
  const seats = s.senate.seats;
  const total = seats.optimates + seats.moderates + seats.populares;
  const canAttend = pc.senator && s.player.inRome && !pc.exiled;
  const tribune = pc.currentOffice === 'tribune_plebs';
  const remit = remitOf(s), tribes = m ? tribesChance(s, m) : undefined; // the tribes decide it: nothing said to the benches moves them
  return (
    <div>
      <Section title="The Senate of Rome" latin="Senatus Populusque Romanus" />
      {!pc.senator && !tribune && (
        <div class="card"><p>You are not a senator. {wayIn(s) ?? <>Win the <b>quaestorship</b> ({threeHold(s) ? 'from one of the Three' : `age ${quaestorAge(s)}`}) to take a seat in the Senate for life.</>} {isFreedman(s) ? 'You' : 'Until then you'} may watch the debates from the doors of the Curia, like every ambitious young Roman.</p></div>
      )}
      {pc.senator && !s.player.inRome && <div class="card"><p>You are away from Rome and cannot attend the Senate.</p></div>}

      <div class={`house ${m ? 'has-motion' : ''}`}>
      {/* the chamber is the page; what is to be decided stands beside it, and before it on a narrow screen */}
      <div class="card house-seats">
        <div class="spread"><h3>{m ? 'How it stands' : 'No motion is before the House this month'}</h3><span class="small muted">{total} senators</span></div>
        <SenateSeats s={s} />
        <div class="bloc-heads">
          {(['populares', 'moderates', 'optimates'] as const).map((f) => {
            const l = factionLeader(s, f);
            return <div key={f} data-tip="To lead a bloc you need rank 3+ (praetorian), standing 60+ with the faction, and a stronger claim (dignitas, rank, standing) than its senior man. A leader's vote swings about 12% of the bloc, adds +3 at elections and 2 influence a month.">
              {l && <Portrait p={l} s={s} tiny />}
              <div>{l ? (l.id === s.playerId ? <b class="good">You</b> : <Who s={s} p={l} />) : 'Nobody'}<span class="small muted">{l?.id === s.playerId ? 'lead' : 'leads'} the {factionName(s, f)}{l && l.id !== s.playerId && awayFromRome(s, l) ? `, but is ${awayFromRome(s, l)}` : ''}</span></div>
            </div>;
          })}
        </div>
        <div class="small muted" style={{ marginTop: 2 }}>
          Princeps Senatus: {s.senate.princepsSenatus && s.people[s.senate.princepsSenatus]?.alive ? shortName(s.people[s.senate.princepsSenatus]) : s.princepsId && s.people[s.princepsId]?.alive && s.year < 284 ? shortName(s.people[s.princepsId]) : 'nobody, until the censors name one'} · {(() => { const y = yearConsuls(s); return y.suffects.length ? `The year is ${y.named}. In the chair at Rome as ${y.suffects.length === 1 ? 'suffect' : 'suffects'}: ${y.suffects.map(shortName).join(', ')}` : (() => { const all = (s.magistrates.consul ?? []).map((id) => s.people[id]), off = all.filter((p) => p.id !== s.playerId && awayFromRome(s, p)); return off.length && off.length === all.length ? `The consuls are away, and a praetor presides: ${off.map((p) => `${shortName(p)} is ${awayFromRome(s, p)}`).join(', and ')}` : `Presiding ${all.length === 1 ? 'consul' : 'consuls'}: ${all.map((p) => shortName(p) + (off.includes(p) ? ` (${awayFromRome(s, p)})` : '')).join(', ') || '—'}`; })(); })()}
        </div>
      </div>
      {m ? (
        <div class="card hl">
          <div class="spread">
            <div>
              <div class="small muted">{monthsFor(s.year)[s.month]} {yearLabel(s.year)} · {m.route === 'tribal' ? 'Before the Plebeian Council' : 'Before the Senate'}</div>
              <h3 style={{ fontSize: '1.15rem', marginBottom: 2 }}>{m.title}</h3>
              {pledgeOf(s) && <div class="small bad">You promised {shortName(s.people[pledgeOf(s)!.pid])} your vote {pledgeOf(s)!.stance === 'for' ? 'for' : 'against'} this motion. It is cast that way unless you choose otherwise; another vote or abstaining breaks faith.</div>}
              <div class="small">Proposed by {m.proposerId === s.playerId ? <b>you</b> : shortName(s.people[m.proposerId])}{s.people[m.proposerId] && m.proposerId !== s.playerId ? ` (${factionName(s, s.people[m.proposerId].faction)})` : ''}{bonded(s, m.proposerId) ? <span class="good" data-tip="He will remember your vote: for, his opinion +6; against, −8. Savaging his motion with invective breaks faith."> · bound to you</span> : null}</div>
            </div>
          </div>
          <p class="small">{m.kind === 'decree' ? m.params?.desc ?? DECREES[m.decreeId!].desc : LAWS[m.lawId!].desc}</p>
          {m.params?.effects && <p class="small"><b>If passed:</b> {String(m.params.effects)}</p>}
          {powerLine(m) && <p class="small">{powerLine(m)}</p>}
          {m.day && m.route === 'senate' && (
            <div class="sitting">
              <p>{m.day.present} of {total} are in the House. {m.day.why}{m.day.need ? ` The vote wants ${m.day.need} present${tooFew(m) ? ', and it will be held over.' : ', and has them.'}` : ''}</p>
              {(canAttend) && <p>{askedLine(s, m)}</p>}
              {tooFew(m) && canAttend && <button class="btn small" disabled={s.player.influence < SEND_ROUND || !!s.pending.length} onClick={() => { store.toast(sendRound(s)); store.commit(); }}>Send round to their doors · {SEND_ROUND} influence</button>}
            </div>
          )}
          {m.clauses && m.clauses.length > 0 && (
            <ul class="small" style={{ margin: '4px 0', paddingLeft: 18 }}>
              {m.clauses.map((c) => <li key={c}><b>Clause:</b> {CLAUSES[c].name}. <span class="muted">{CLAUSES[c].effectsText}</span></li>)}
            </ul>
          )}
          {m.kind === 'law' && m.proposerId === s.playerId && m.lawId && m.params?.canvass === undefined && clausesFor(m.lawId).some((c) => !m.clauses?.includes(c.id)) && (
            <details style={{ marginTop: 6 }} open>
              <summary class="small"><b>Draft the bill</b> — write clauses into your law to win over a faction ({tribes === undefined ? 'free, but each changes who supports it' : 'free, but the tribes may like it less'})</summary>
              <div class="grid2" style={{ marginTop: 6 }}>
                {clausesFor(m.lawId).filter((c) => !m.clauses?.includes(c.id)).map((c) => (
                  <button class="btn action" key={c.id} onClick={() => { store.toast(amendMotion(s, c.id)); store.commit(); }}>
                    <span class="name">{c.name}</span>
                    <span class="desc">{c.desc}</span>
                    <span class="meta">
                      {tribes === undefined && FACTIONS.filter((f) => c.stance[f]).map((f) => <span key={f} class={`tag ${(c.stance[f] ?? 0) > 0 ? 'green' : 'red'}`}>{factionName(s, f)} {(c.stance[f] ?? 0) > 0 ? '+' : ''}{Math.round((c.stance[f] ?? 0) * 0.42 * seats[f])}</span>)}
                      {c.plebs ? <span class={`tag ${c.plebs > 0 ? 'green' : 'red'}`}>People {c.plebs > 0 ? '+' : '−'}</span> : null}
                    </span>
                    <span class="why" style={{ color: 'inherit', fontStyle: 'italic' }}>{c.effectsText}</span>
                  </button>
                ))}
              </div>
            </details>
          )}
          {m.lawId && <p class="small"><b>Effects:</b> {m.kind === 'repeal' ? 'Reverses: ' : ''}{LAWS[m.lawId].effectsText}</p>}
          <MotionSupport s={s} />
          {told && <div class="act-done"><p class="act-was">{told.title}</p><Answer s={s} d={told} /></div>}
          {m.debate && m.debate.length > 0 && (
            <div class="debate">
              <h3 style={{ marginTop: 12 }}>The debate</h3>
              {m.debate.map((d, i) => {
                const p = s.people[d.speakerId];
                if (!p) return null;
                return (
                  <div class="speech" key={i}>
                    <div class="small"><b><Who s={s} p={p} you /></b> <span class="muted">({factionName(s, p.faction)}{s.senate.princepsSenatus === p.id ? ', Princeps Senatus' : ''}{p.id === m.proposerId ? ', proposer' : ''})</span> — <span class={d.hedge ? 'muted' : d.stance === 'for' ? 'good' : 'bad'}>{d.hedge ? `will not say, and leans ${d.stance}` : d.stance === 'for' ? 'for' : 'against'}</span>{d.moved ? <span class="muted"> · moved {Math.abs(d.moved)} {Math.abs(d.moved) === 1 ? 'vote' : 'votes'}</span> : null}</div>
                    {d.how && <div class="small how">{d.how}</div>}
                    <div class="quote">“{d.line}”</div>
                  </div>
                );
              })}
            </div>
          )}
          {s.sflags.boundMotion === m.id && (
            <p class="small warn-box">You have given your word to {shortName(s.people[s.sflags.boundTo])} to vote <b>{s.sflags.boundVote === 'for' ? 'AYE' : 'NAY'}</b>. Breaking it will cost you dignitas and his house's friendship.</p>
          )}
          {canAttend || (tribune && s.player.inRome) ? (
            <>
              {tribes === undefined && <>
              <h3 style={{ marginTop: 12 }}>Your sententia</h3>
              <div class="row" style={{ marginBottom: 8 }}>
                <span class="small">I speak</span>
                <button class={`btn small ${stance === 'for' ? 'primary' : ''}`} onClick={() => setStance('for')}>In favour</button>
                <button class={`btn small ${stance === 'against' ? 'primary' : ''}`} onClick={() => setStance('against')}>Against</button>
                <span class="small muted">Rank {rankOf(s, pc)}. Senior men are asked sooner, and carry more weight.</span>
              </div>
              {plays('senate') && (() => {
                const why = cannotRise(s) ?? (s.player.actionsLeft < 1 ? 'Not enough action points: it takes 2.' : s.pending.length ? 'Resolve the pending event first.' : null);
                return <p class="row"><button class="btn primary" disabled={!!why} onClick={() => { if (!openCuria(s, stance)) return; s.player.actionsLeft--; store.vote = stance; store.commit(); }}>{stance === 'for' ? 'Rise and speak for it' : 'Rise and speak against it'}</button><span class="small muted">{why ?? '2 points'}</span></p>;
              })()}
              <details open={!plays('senate')}>
                <summary class="small">Settle it quickly, with one argument</summary>
              <div class="grid2">
                {(Object.keys(ARGUMENTS) as Argument[]).map((a) => {
                  const ch = speechChance(s, a, stance);
                  const blocked = m.playerSpoke ? 'You have already spoken.' : s.player.actionsLeft < 1 ? 'Not enough action points: it takes 2.' : s.pending.length ? 'Resolve the pending event first.' : !canAttend ? 'Only senators may speak in the Senate.' : notAsked(s, m);
                  return (
                    <button class="btn action" disabled={!!blocked} key={a} onClick={() => {
                      s.player.actionsLeft--;
                      const r = speak(s, stance, a);
                      say('speech', `Your speech: ${ARGUMENTS[a].name}`, `${r.text} Shift in support: ${FACTIONS.map((f) => `${factionName(s, f)} ${r.shift[f] >= 0 ? '+' : ''}${headsHere(s, m, r.shift[f] * seats[f])}`).join(', ')} senators.`);
                      store.vote = stance;
                      store.commit();
                    }}>
                      <span class="name">{ARGUMENTS[a].name}</span>
                      <span class="desc">{eraFactionWords(s, ARGUMENTS[a].desc)}</span>
                      {a === 'invective' && stance === 'against' && m.proposerId !== s.playerId && bonded(s, m.proposerId) && <span class="desc" style={{ color: 'var(--bad, #b44)' }}>He is bound to you: savaging him breaks faith (his house −15, dignitas −4, your other bound men −5).</span>}
                      <span class="meta"><span class={`tag ${oddsClass(ch)}`}>{pct(ch)} to persuade</span><span class="tag">2 points</span></span>
                      {blocked && <span class="why">{blocked}</span>}
                    </button>
                  );
                })}
              </div>
              </details>
              <h3 style={{ marginTop: 12 }}>Work the benches</h3>
              <div class="row lobby">
                {FACTIONS.map((f) => (
                  <button class="btn small" key={f} disabled={s.player.influence < LOBBY_COST || !canAttend} onClick={() => { store.toast(lobby(s, f, stance)); store.commit(); }}
                    data-tip={`Spend ${LOBBY_COST} Influence calling in favours. Effect grows with Intrigue (${stat(pc, 'intrigue')}) and standing with the faction.`}>
                    Lobby the {factionName(s, f)} ({stance}) · {LOBBY_COST} inf.
                  </button>
                ))}
              </div>
              {canAttend && m.route === 'senate' && (
                <details style={{ marginTop: 8 }}>
                  <summary class="small"><b>Strike a bargain</b> — trade a future vote for a senior senator's support ({stance === 'for' ? 'aye' : 'nay'}){m.bargained ? ' · already done for this motion' : ''}</summary>
                  <div class="grid2" style={{ marginTop: 6 }}>
                    {bargainPartners(s).map((p) => {
                      const ch = bargainChance(s, p);
                      const due = s.player.favours.some((f) => f.personId === p.id && f.dir === 'due');
                      const blocked = m.bargained ? 'One bargain per motion.' : s.player.actionsLeft < 1 ? 'Not enough action points: it takes 2.' : s.pending.length ? 'Resolve the pending event first.' : null;
                      return (
                        <button class="btn action" key={p.id} disabled={!!blocked} onClick={() => {
                          const r = bargain(s, p.id, stance);
                          store.vote = stance;
                          say('befriend', `A bargain with ${shortName(p)}`, r);
                          store.commit();
                        }}>
                          <span class="name">{shortName(p)}</span>
                          <span class="desc">{factionName(s, p.faction)} · <span data-tip={opinionTip(p)}>opinion of you {p.opinion > 0 ? '+' : ''}{Math.round(p.opinion)}</span>{due ? ' · owes you a favour' : ''}</span>
                          <span class="meta"><span class={`tag ${oddsClass(ch)}`}>{pct(ch)}</span><span class="tag">~{headsHere(s, m, bargainVotes(s, p))} votes</span><span class="tag">{due ? 'calls in his debt' : 'you will owe him'}</span></span>
                          {blocked && <span class="why">{blocked}</span>}
                        </button>
                      );
                    })}
                  </div>
                </details>
              )}
              </>}
              <div class="row" style={{ marginTop: 8 }}>
                {canAttend && tribes === undefined && (
                  <button class="btn small" disabled={s.player.actionsLeft < 1 || !!m.vetoed || m.route === 'tribal' || !!notAsked(s, m)} onClick={() => {
                    s.player.actionsLeft--;
                    const r = filibuster(s);
                    say('speech', r.ok ? 'You Talked Until Sunset' : 'They Did Not Let You Finish', r.text);
                    store.commit();
                  }} data-tip="No vote can be taken after dark: hold the floor until then. Success depends on oratory and seniority.">
                    Talk until sunset · {pct(filibusterChance(s))} · 2 points
                  </button>
                )}
                {canVeto(s) && m.proposerId !== s.playerId && (
                  <button class="btn small primary" disabled={!!m.vetoed} onClick={() => {
                    const t = veto(s);
                    say('speech', 'Intercessio', t);
                    store.commit();
                  }} data-tip="As tribune of the plebs you may veto any motion. The faction that wanted it will be furious.">
                    VETO
                  </button>
                )}
              </div>
              {canAttend && !(m.route === 'tribal' && m.proposerId === s.playerId) && (
                <>
                  <h3 style={{ marginTop: 12 }}>{m.route === 'tribal' ? 'Where you stand' : 'Your vote'}</h3>
                  <div class="row">
                    {(['for', 'abstain', 'against'] as const).map((v) => (
                      <button key={v} class={`btn ${store.vote === v ? 'primary' : ''}`} onClick={() => { store.vote = v; store.emit(); }}>
                        {m.route === 'tribal' ? (v === 'for' ? 'For it' : v === 'against' ? 'Against it' : 'Say nothing') : v === 'for' ? 'Aye — walk to the left' : v === 'against' ? 'Nay — walk to the right' : 'Abstain'}
                      </button>
                    ))}
                  </div>
                  <p class="small muted">{m.vetoed ? 'The motion has been blocked and will lapse.' : m.route === 'tribal' ? 'The tribes decide it at the end of the month; men remember which side you were on.' : 'The division is taken at the end of the month.'} {s.flags.mustVoteAgainst ? 'You have taken money to vote against this motion.' : ''}</p>
                </>
              )}
            </>
          ) : null}
        </div>
      ) : (
        pc.currentOffice && OFFICES[pc.currentOffice]?.canPropose && ACTIONS.find((a) => a.id === 'propose_law')?.visible?.(s) !== false ? <p class="muted"><PageLink t="As a magistrate you may propose one (Actions: Propose a Law)." /></p> : null
      )}

      </div>
      <div class="remit">
        <About><i>The House still decides.</i> {remit.still}{remit.gone && <> <i>It does not decide.</i> {remit.gone}</>}</About>
      </div>
      <Magistrates s={s} />

      {favours.length > 0 && (
        <div class="card">
          <h3>Debts of honour</h3>
          <table><tbody>
            {favours.map((f, i) => {
              const p = s.people[f.personId];
              return <tr key={i}><td><Who s={s} p={p} /></td><td class={f.dir === 'due' ? 'good small' : 'bad small'}>{f.dir === 'due' ? 'owes you a favour' : 'you owe him a vote'}</td><td class="small muted">{f.reason} ({yearLabel(f.year)})</td></tr>;
            })}
          </tbody></table>
          <p class="small muted">A man you owe will call in his debt on a motion he cares about. A man who owes you will not refuse a bargain, and his debt is then paid.</p>
        </div>
      )}

      <div class="card">
        <h3>Recent Business</h3>
        <table>
          <thead><tr><th>Date</th><th>Motion</th><th>Result</th></tr></thead>
          <tbody>
            {s.senate.history.slice(0, 20).map((h, i) => (
              <tr key={i}><td class="small">{monthsFor(h.year)[h.month].slice(0, 3)} {yearLabel(h.year)}</td><td>{h.title}</td><td class={h.passed ? 'good' : 'bad'}>{h.body === 'people' ? 'Senate yes, people no' : h.passed ? 'Passed' : 'Failed'} {h.votes[0] + h.votes[1] > 0 ? <span class="small muted" data-tip={h.body === 'tribes' ? 'Tribes of the Plebeian Council, for and against' : 'Senators for and against'}>{`${h.votes[0]}–${h.votes[1]}`}{h.body === 'tribes' ? ' tribes' : ''}</span> : ''}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const senators = (n: number): string => (n === 1 ? '1 senator' : `${n} senators`);

function MotionSupport({ s }: { s: GameState }) {
  const m = s.senate.motion!;
  const [yes, no] = inHouse(m, projectedVotes(s, m));
  const whip = headsHere(s, m, whipVotes(s));
  const st = motionStance(m);
  const total = yes + no, tribes = tribesChance(s, m);
  return (
    <div>
      {m.route === 'senate' ? (
        <>
          <div class="spread small"><span>Projected: <b class="good">{yes} aye</b> · <b class="bad">{no} nay</b></span><span>{yes > no ? 'Likely to pass' : 'Likely to fail'}</span></div>
          <People vote mine={yes} all={total} label={`${yes} aye, ${no} nay`} />
        </>
      ) : (
        <p class="small">A tribune has taken this bill straight to the Plebeian Council. The people vote at the end of the month: the Senate can only watch, or a tribune can veto it.{tribes !== undefined && <> As the tribes stand{m.params?.canvass !== undefined ? ', if nobody goes round them again' : ''}, <b>{pct(tribes)}</b> that they carry it.{m.params?.canvass !== undefined && <> <PageLink t="You go round them on your Overview page." /></>}</>}</p>
      )}
      {tribes === undefined && <table style={{ marginTop: 6 }}>
        <tbody>
          {FACTIONS.map((f: Faction) => (
            <tr key={f}><td>{factionName(s, f)}</td><td class="small">{stanceWord(st[f])}</td><td class="small">{Math.round(m.support[f] * 100)}% support</td></tr>
          ))}
          {playerLeads(s) && <tr><td>Your bloc</td><td class="small">{factionName(s, playerLeads(s)!)} (you lead)</td><td class="small">{m.playerStance || m.proposerId === s.playerId ? `~${whip} follow your lead (counted above)` : `~${whip} will follow your vote`}</td></tr>}
          {kinSenators(s).length > 0 && <tr><td>Your kinsmen</td><td class="small">{senators(kinSenators(s).length)} by marriage</td><td class="small">{m.playerStance || m.proposerId === s.playerId ? 'vote with you (counted above)' : 'will vote as you vote'}</td></tr>}
          {followers(s).some((p) => p.senator) && <tr><td>Your following</td><td class="small">{senators(followers(s).filter((p) => p.senator).length)}</td><td class="small">{m.playerStance || m.proposerId === s.playerId ? 'cross the floor with you (counted above)' : 'will vote as you vote'}</td></tr>}
          {debtorSenators(s) > 0 && <tr><td>Your debtors</td><td class="small">{senators(debtorSenators(s))}</td><td class="small">{m.playerStance || m.proposerId === s.playerId ? 'vote with you (counted above)' : 'will vote as you vote'}</td></tr>}
          {boundSenators(s).length > 0 && <tr><td>Bound to you</td><td class="small" title={boundSenators(s).map(shortName).join(', ')}>{boundSenators(s).length === 1 ? '1 man sworn to you or in your debt' : `${boundSenators(s).length} men sworn to you or in your debt`}</td><td class="small">{m.playerStance || m.proposerId === s.playerId ? 'vote with you (counted above)' : 'will vote as you vote'}</td></tr>}
          {m.lawId && !imperialNames(s) && <tr><td>The People</td><td class="small">{stanceWord(motionPlebs(m))}</td><td class="small">must also approve in the assembly</td></tr>}
        </tbody>
      </table>}
    </div>
  );
}

