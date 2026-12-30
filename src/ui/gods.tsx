import { useState } from 'preact/hooks';
import { coins } from './coins';
import type { GameState } from '../engine/game';
import { Meter, Section } from './common';
import { store } from './store';
import { PageLink } from './pageLink';
import { monthsFor } from '../data/world';
import { COLLEGES, CULTS, feastOf, battleReligion, collegeOf, collegeTitle, type College, electionReligion, isChristian, paxLabel, rel } from '../engine/religionState';
import { player, shortName, yearLabel } from '../engine/util';
import { imperialNames } from '../engine/factionNames';
import { homeRitesBanned, ritesBanned } from '../engine/riteLaw';
import { endedNow, layPlaces } from '../engine/deorumFinis';
import { LAY_PLACES, endingOf } from '../data/deorumFinis';
import { PATRONS, STATUS_NAMES, patronsFor, STATUS_SAID, christianStatus, policyStability, regionalShare, shareAbout, shareText, statusDesc } from '../engine/faithState';
import { bishopOfRome, lastBishop } from '../engine/episcopi';
import { lawMaker, lawPeace, lawsInForce } from '../engine/legesSacrae';
import { nearFaith } from '../engine/conversio';
import { foretoldLine, vatesHere } from '../engine/vates';
import { Who } from './character';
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
      <Section title="The Gods of Rome" latin="Religio" />
      <div class="grid2">
        <div class="card">
          <h3>Rome and her gods</h3>
          <Meter label={`Pax deorum: ${paxLabel(r.pax).replace(/^[AT]/, (c) => c.toLowerCase())}`} value={r.pax} tip="A matter of state. Prodigies erode it; expiations, sacrifices and a dutiful Pontifex Maximus restore it. It adds to or takes from the Republic's stability, and when it falls low, plague follows." />
          <div class="small muted">Stability effect: {r.pax >= 50 ? '+' : ''}{Math.round((r.pax - 50) * 1.2) / 10}</div>
          {pm && s.people[pm] && <p class="small"><b>Pontifex Maximus:</b> {pm === s.playerId ? 'you' : shortName(s.people[pm])}</p>}
          {r.christians > 0.005 && <p class="small"><b>Christians:</b> {shareAbout(r.christians)} of the Empire{s.flags.persecution ? ', under persecution' : ''}.</p>}
        </div>
        <div class="card">
          <h3>Your piety</h3>
          <Meter label="Pietas" value={r.pietas} tip="Your reputation for keeping faith with the gods. It fades each month unless renewed by sacrifice, festivals and vows kept. It sways votes (below 20 it costs you; from 50 it helps) and the auspices." />
          {er.map(([l, v]) => <div class="small" key={l}>{l}: <b class={v > 0 ? 'good' : 'bad'}>{v > 0 ? '+' : ''}{v}</b> in elections</div>)}
          {r.omen && r.omen.year === s.year && <div class="small">This year's omens: {r.omen.good ? 'favourable' : 'dark'}</div>}
          <p class="small"><b>Priesthood:</b> {pm === s.playerId && !college ? 'Pontifex Maximus, the head of them all' : college ? `${collegeTitle(s.year, college).member}. ${COLLEGES[college].power}` : isChristian(s) ? 'none: a Christian cannot hold one' : ritesBanned(s) ? 'none: the colleges are coming to an end, and take nobody new' : pc.senator ? <PageLink t="none yet (Actions: The Gods, Seek a Priesthood; it needs 60 dignitas)" /> : 'none (senators only)'}</p>
          <p class="small"><b>Mysteries:</b> {r.cults.length ? r.cults.map((c) => CULTS[c]?.name ?? c).join(', ') : 'none'}</p>
          {r.vow && <p class="small"><b>Vow:</b> a temple to {r.vow.god}, {coins(r.vow.cost)} denarii{r.vow.won ? ' (due: the war is won)' : ', if this war is won'}</p>}
          {br.parts.length > 0 && <p class="small"><b>In battle:</b> {br.parts.map(([l, v]) => `${l} ${v > 0 ? '+' : ''}${Math.round(v * 100)}%`).join('; ')}</p>}
        </div>
      </div>
      {s.era !== 'republic' && s.year >= 40 && <FaithAndState s={s} />}
      {(r.christians >= 0.5 || (r.christians > 0 && (isChristian(s) || !!s.flags.heardGospel || !!s.flags.catechumen))) && s.era !== 'republic' && <Church s={s} />}
      <Laws s={s} />
      <Voices s={s} />
      <PatronCard s={s} />
      <div class="card">
        <h3>The festival year</h3>
        <div class="festivals">{monthsFor(s.year).map((m, i) => <span key={m} class={`fest ${i === s.month ? 'now' : ''}`}><b>{m}</b> {feastOf(s.year, i) ?? '—'}</span>)}</div>
        {isChristian(s) && s.year < 391 && <p class="small"><b>The brethren keep</b> {s.year < 258 ? 'the day of the Sun, and Easter with its vigil' : s.year < 336 ? 'the day of the Sun, Easter with its vigil, Peter and Paul on 29 June, and Laurence on 10 August' : 'the day of the Sun, Easter with its vigil, Peter and Paul on 29 June, Laurence on 10 August, and the birth of Christ on 25 December'}.</p>}
      </div>
      <div class="card">
        <h3>The priestly colleges</h3>
        {endedNow(s, 'robe') && <p class="small muted">{endingOf('robe').why} {endingOf('games').why}</p>}
        <table class="small"><tbody>{Object.entries(COLLEGES).filter(([id]) => id !== 'epulo' || s.year >= -196).map(([id, c]) => { const gone = endedNow(s, id); return <tr key={id} class={gone ? 'muted' : ''}><td><b>{collegeTitle(s.year, id as College).name}</b>{college === id ? ' (you)' : ''}</td><td>{gone ? gone.why : id === 'augur' && imperialNames(s) ? 'Watch the skies, and say whether the gods allow what is to be done.' : c.power}</td></tr>; })}</tbody></table>
        <button class="btn small" onClick={() => store.setTab('actions')}>Religious actions</button>
      </div>
      {ritesBanned(s) && <LayPlaces s={s} />}
    </div>
  );
}

/** The emperors' laws on religion that stand, the latest first (R862). */
const SHOWN = 3;
function Laws({ s }: { s: GameState }) {
  const [all, setAll] = useState(false);
  const list = lawsInForce(s).sort((a, b) => (lawMaker(s, b.id)?.y ?? 0) - (lawMaker(s, a.id)?.y ?? 0));
  if (!list.length) return null;
  return (
    <div class="card">
      <h3>The laws on religion</h3>
      {(all ? list : list.slice(0, SHOWN)).map((l) => { const by = lawMaker(s, l.id); return <p class="small" key={l.id} title={l.source}><b>{l.name}.</b> {l.what}{by ? <span class="muted"> {by.by}, {yearLabel(by.y)}.</span> : null}</p>; })}
      {list.length > SHOWN && <button class="linkish small" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Only the latest' : `All ${list.length} of them`}</button>}
      {s.princepsId === s.playerId ? <p class="small muted"><PageLink t="You can make and unmake them (Decisions: Make a Law on Religion)." /></p> : null}
    </div>
  );
}

/** Who can be heard where he is, and what he was told that has not come yet (R861). */
function Voices({ s }: { s: GameState }) {
  const list = vatesHere(s), said = foretoldLine(s);
  if (!list.length && !said) return null;
  return (
    <div class="card">
      <h3>Prophets and teachers</h3>
      {said && <p class="small"><b>You were told:</b> {said}</p>}
      {list.map((v) => <p class="small" key={v.id}><b>{v.name}.</b> {v.who}.</p>)}
      {list.length > 0 && <p class="small muted"><PageLink t="Go and hear one of them (Actions: The Gods)." /></p>}
    </div>
  );
}

/** What came in the place of the priesthoods for a man who is not a priest (R709). */
function LayPlaces({ s }: { s: GameState }) {
  const mine = layPlaces(s);
  return (
    <div class="card">
      <h3>What a layman may be <span class="small muted">in the Church</span></h3>
      <table class="small"><tbody>{LAY_PLACES.filter((x) => s.year >= x.from).map((x) => <tr key={x.name}><td><b>{x.name}</b></td><td>{x.power}</td></tr>)}</tbody></table>
      {mine.map((x) => <p class="small" key={x}>{x}</p>)}
      {!isChristian(s) && <p class="small muted">These are for the baptised.</p>}
    </div>
  );
}

function Church({ s }: { s: GameState }) {
  const r = rel(s);
  const rank = churchRank(s);
  const merit = Math.round(s.flags.churchMerit ?? 0);
  const next = CHURCH_MERIT[rank + 1];
  const pope = bishopOfRome(s), gone = lastBishop(s), near = nearFaith(s);
  const climate = ritesBanned(s) ? '' : christianEmperor(s) ? 'The emperor favours the Church. Bishops dine at court, and the old priesthoods are going out of fashion.' : '';
  return (
    <div class="card">
      <h3>The Church <span class="small muted">Ecclesia</span></h3>
      <p class="small">Of the Empire, {shareAbout(r.christians)} is Christian. {climate}</p>
      {s.year >= 64 && (pope ? <p class="small"><b>Bishop of Rome:</b> {pope.name}. {pope.who}</p> : <p class="small"><b>Bishop of Rome:</b> nobody. {gone ? `${gone.name} is dead, and the` : 'The'} clergy have not dared to choose another.</p>)}
      {isChristian(s) ? (
        <>
          <p class="small"><b>Your place:</b> {rank ? CHURCH_RANKS[rank] : 'one of the faithful'}{s.flags.confessor ? ', a confessor of the persecution' : ''}{s.flags.traditor ? ' (some call you a traditor)' : ''}</p>
          {next !== undefined ? <Meter label={`Standing in the Church: ${merit}${next !== undefined ? ` / ${next} to be ${CHURCH_RANKS[rank + 1].toLowerCase()} (from age ${CHURCH_AGE[rank + 1]})` : ''}`} value={Math.min(100, next ? (merit / next) * 100 : 100)} tip="Earned by serving the Church (Actions: The Gods), by standing firm in persecution and by generosity. When it is high enough, the congregation may choose you for ordination. A bishop is chosen by the people of the city." />
            : <p class="small"><b>Standing in the Church:</b> {merit}</p>}
          {s.flags.penitent ? <div class="small">You have done public penance, and can never be ordained.</div> : null}
          {rank === 4 && s.sflags.see ? <div class="small">Your see is {s.sflags.see}.</div> : null}
          {rank === 3 && !s.flags.penitent && <div class="small">Chance to be chosen bishop if the see falls vacant: {Math.round(bishopOdds(s) * 100)}%</div>}
          <p class="small muted">Lector → Deacon → Priest → Bishop → Bishop of Rome.{christianStatus(s) < 3 ? ' Clergy are the first to be arrested in a persecution.' : ''} <PageLink t="Serve the Church and pray at the tomb of Peter (Actions: The Gods)." /></p>
        </>
      ) : s.flags.lapsed ? <p class="small">You sacrificed in the persecution. The Church counts you among the lapsed.</p>
        : s.flags.catechumen ? <p class="small">You are a catechumen: {s.flags.instruction ?? 0}/4 lessons. <PageLink t="Attend instruction (Actions: The Gods); baptism comes at the Easter vigil in April." /></p>
        : <p class="small muted"><PageLink t={s.flags.heardGospel ? 'You have heard what the Christians teach. You could ask to be baptised (Actions: The Gods, Seek Initiation).' : 'You know little of what they believe.'} /></p>}
      {near.length > 0 && <p class="small"><b>Of yours:</b> {near.map((x, i) => <span key={x.p.id}>{i ? '; ' : ''}<Who s={s} p={x.p} />, {x.what}, {x.line}</span>)}.</p>}
    </div>
  );
}

function FaithAndState({ s }: { s: GameState }) {
  const r = rel(s);
  const st = christianStatus(s);
  const pol = policyStability(s) + lawPeace(s);
  const prov = s.player.command?.province;
  const fav = Math.round(r.favour ?? 0);
  const youRule = s.princepsId === s.playerId;
  const cult = { gods: 'Jupiter and the gods of the Capitol', isis: 'Isis, Queen of Heaven', sol: 'Sol Invictus, the Unconquered Sun', christ: 'Christ' }[ritesBanned(s) ? 'christ' : r.stateCult ?? 'gods'];
  const ladder = STATUS_NAMES.map((n, i) => <span key={n} class={`tag ${i === st ? 'gold' : ''}`}>{n}</span>);
  return (
    <div class="card">
      <h3>Faith and the State</h3>
      <div class="row small" style={{ flexWrap: 'wrap', gap: 4 }}>{ladder}</div>
      <p class="small"><b>The Christians are {STATUS_SAID[st]}.</b> {statusDesc(st, s.year)}</p>
      <p class="small"><b>High god of the state:</b> {cult}. <b>Christians:</b> {shareAbout(r.christians)} of the Empire{prov ? `, ${shareText(regionalShare(s, prov))} in your province` : ''}. <b>Effect on stability:</b> <span class={pol >= 0 ? 'good' : 'bad'}>{pol >= 0 ? '+' : ''}{Math.round(pol * 10) / 10}</span></p>
      <p class="small"><b>How the Christians regard you:</b> <span class={fav > 0 ? 'good' : fav < 0 ? 'bad' : ''}>{fav > 0 ? '+' : ''}{fav}</span>{r.christians >= 5 && st >= 2 ? ' (they vote for their friends)' : ''}{s.player.command?.enforce !== undefined ? ` · You enforce the edict in your province: ${['you shield them', 'you look the other way', 'by the letter', 'with zeal'][s.player.command.enforce]}` : ''}</p>
      {st < 4 && r.christians >= 0.2 && <p class="small muted"><PageLink t={youRule ? 'As Princeps you make the law of religion: Decisions: Edict on the Christians, and The High God of Rome. A Rome not ready for it will resist.' : player(s).senator ? `As a senator you can petition the Princeps for toleration or persecution (a consul's motion weighs more)${st <= 2 ? ', and anyone can help the Christians in secret' : ''} (Actions: The Gods).` : `${st <= 2 ? 'Anyone can help the Christians in secret (Actions: The Gods). ' : ''}As a senator you could petition the Princeps; as governor, you will decide how hard to enforce his edicts.`} /></p>}
    </div>
  );
}

function PatronCard({ s }: { s: GameState }) {
  const p = rel(s).patron ? PATRONS[rel(s).patron!] : undefined;
  return (
    <div class="card">
      <h3>Your Patron <span class="small muted">{isChristian(s) ? 'Sanctus patronus' : 'Deus patronus'}</span></h3>
      {p && !p.christian && homeRitesBanned(s) ? <p class="small">{p.name} was the patron of your house. {endingOf('patron').why} He does nothing for you now.{isChristian(s) ? '' : ' Only the baptised have patrons after that, and theirs are saints.'}</p>
        : p ? <p class="small"><b>{p.name}.</b> {p.desc} <b>Effect:</b> {p.effect}.</p>
        : !isChristian(s) && ritesBanned(s) ? <p class="small muted">Your house has no patron god, and the law of 391 lets it choose none.</p>
        : <p class="small muted">Your house has no patron {isChristian(s) ? 'saint' : 'god'}. <PageLink t="Choose one (Decisions: Choose a Patron)" /> for a lasting benefit: {isChristian(s) ? `${patronsFor(s).map((x) => x.name).join(', ').replace(/, ([^,]*)$/, ' or $1')}` : 'Mars in battle, Mercury in trade, Jupiter at elections'}.</p>}
    </div>
  );
}
