import { coins, stateCoins } from './coins';
import { ageOf } from '../engine/vernaState';
import { onThrone } from '../engine/whoNow';
import { marchYear, pollYear } from '../engine/romanYear';
import { addYears } from '../engine/util';
import { noMatch, wasSlave } from '../engine/libertusState';
import { enslaved } from '../engine/libertus';
import { hasAtrium } from '../engine/house';
import { ACTIONS, actionBlocked } from '../engine/actions';
import { runAction } from './panels';
import { dowryBack } from '../engine/family';
import { treeRole } from './treeWords';
import { Atrium, ForumView } from './scenes';
import { RoadLink, TheYoung, viaNow } from './via';
import { AmorCard } from './amor';
import { betroth } from '../engine/amor';
import { betrothed } from '../engine/amorState';
import { theYoung, yoursToRaise } from '../engine/via';
import { FamilyTree } from './familyTree';
import { clericHouse } from '../data/contemporaries';
import { ownMatches } from '../engine/ownClass';
import { Who } from './character';
import { warStory } from './province';
import { COURSES } from '../data/schools';
import { childCourseBlocked, childDiplomas, isProdigy, SCHOOL_UNTIL } from '../engine/education';
import { CALLINGS } from '../data/trades';
import { callingRank } from '../engine/commerce';
import { friendsOf, guardianOf, isWard, TOGA_AGE } from '../engine/childState';
import { boyPrinceps, danger, dangerWord, grip, gripWord, regent, regentTitle } from '../engine/puerState';
import { MAX_FRIENDS } from '../engine/childhood';
import { RivalHouses } from './rivals';
import { ROLES, household, isVestal, schoolStage } from '../engine/householdState';
import { WorldMap } from './map';
import { useState } from 'preact/hooks';
import type { Faction, Family as House, GameState, Person, StatKey } from '../engine/types';
import { store } from './store';
import { PageLink } from './pageLink';
import { About, Modal, Portrait, Section, Traits, oddsClass, pct, Meter } from './common';
import { Sign } from './signs';
import { imperialNames } from '../engine/factionNames';
import { PageGuide } from './intros';
import { kinsfolk } from '../engine/kinState';
import { canMarry } from '../engine/ring';
import { contestedBy } from '../engine/certamen';
import { knownHouse, metBefore, YOUNG_BRIDE, YOUNG_MAN } from '../engine/sponsae';
import { type Match, kinTie, adopt, adoptionCandidates, currentHeir, divorce, heirCandidates, marriageCandidates, matchBar, refusedLately, proposeMarriage, relationLabel } from '../engine/family';
import { STAT_KEYS, STAT_NAMES, age, fullName, minus, player, playerFamilyMembers, shortName, stat, yearLabel, signed, gentes, opinionTip, WED_AGE } from '../engine/util';
import { factionName } from '../engine/senate';
import { OFFICES } from '../data/offices';
import { stabilityParts, stabilityTarget } from '../engine/turn';
import { LAWS, OLD_LAWS, lawOfAge, stillNamed } from '../data/laws';
import { ladderNote, listed, threeHold } from '../engine/elections';
import { praeturaLine } from '../engine/praetura';
import { tresviriLine } from '../engine/tresviri';
import { lawAvailable } from '../engine/senate';
import { commanderOf } from '../engine/military';
import { provinceNameIn } from '../data/world';
import { ERA_NAMES } from '../engine/era';
import { westTroubles } from '../engine/galliae';
import { beyondLine } from './mapTemper';
import { shownRuler } from '../engine/throneNews';
import { heirAuctoritas, isPrinceps, prefect, reigningPrinceps, successionChance } from '../engine/court';

/** The one he said was his own, while she is another man's slave (R900): what she costs, and the day he pays it. */
function StillSlave({ s }: { s: GameState }) {
  const k = enslaved(s), buy = ACTIONS.find((a) => a.id === 'lib_redime')!;
  if (!k) return null;
  const why = s.pending.length ? 'Something is waiting for you.' : s.player.actionsLeft < 1 ? 'It takes 2 action points.' : actionBlocked(s, buy);
  return (
    <><Section title="Still a slave" latin="Serva" />
      <p><b>{k.name}</b>, {k.is}, is a slave {k.where}. They ask {coins(k.price)} denarii for her, and you have {coins(s.player.money)}.{' '}
        {buy.visible?.(s) ? <button class="linkish" disabled={!!why} onClick={() => runAction(s, buy)}>Buy her, and free her</button> : null}{why && <span class="muted"> {why}</span>}</p></>
  );
}
function useAction(s: GameState): [boolean, () => void] {
  const ok = s.player.actionsLeft >= 1 && !s.pending.length;
  return [ok, () => { s.player.actionsLeft--; }];
}

/** A ward's card: his guardian, what he can prove against him, and the friends he has made. */
/** The boy on the throne: who rules for him, how much of it is his, and how near the danger stands (engine/puerAugustus.ts). */
function BoyOnTheThrone({ s }: { s: GameState }) {
  const p = regent(s), toGo = TOGA_AGE - age(s, player(s));
  return (
    <div class="card">
      <h3>The boy on the throne <span class="small muted">Princeps puer</span></h3>
      <div>In your name rules {p ? <><b><Who s={s} p={p} /></b>, <span data-tip={opinionTip(p)}>opinion {signed(p.opinion)}</span></> : <b>{regentTitle(s)}</b>}</div>
      <Meter label="Your own hand on affairs" value={grip(s)} tip={`How much of what is decided you decide: ${gripWord(grip(s))}. It rises when you sit in the Council and say something; it makes it likelier that you are obeyed.`} />
      <Meter label="Danger at court" value={danger(s)} tip={`How things are: ${dangerWord(danger(s))}. It rises while the soldiers are unsure of you, and falls when they see you in their camp.`} />
      <div class="small muted">{toGo > 0 ? `In ${toGo} year${toGo > 1 ? 's' : ''}, in March, you put on the toga of a man, and the keys are yours.` : 'In March the keys are yours.'}</div>
    </div>
  );
}

function Boyhood({ s }: { s: GameState }) {
  if (boyPrinceps(s)) return <BoyOnTheThrone s={s} />;
  const friends = friendsOf(s);
  if (!isWard(s) && !friends.length) return null;
  const g = guardianOf(s);
  const toGo = TOGA_AGE - age(s, player(s));
  return (
    <div class="card">
      <h3>{isWard(s) ? 'Boyhood' : 'Boyhood friends'} <span class="small muted">{isWard(s) ? 'Pueritia' : 'Amici'}</span></h3>
      {isWard(s) && <>
        <div>Guardian (tutor): {g?.alive ? <><b><Who s={s} p={g} /></b>, {age(s, g)} · <span data-tip={opinionTip(g)}>opinion {signed(g.opinion)}</span></> : <span class="muted">to be named by the praetor</span>}</div>
        <div class="small muted">He manages the estate: you cannot buy, sell or improve property, stand for office or act in public until you take the toga of manhood{toGo > 0 ? `, ${toGo} year${toGo > 1 ? 's' : ''} from now (the Liberalia, in March)` : ' this March'}.</div>
        {isProdigy(s) ? <div class="small good">Your teachers call you a prodigy: you may ask to take the toga early, at 14 or 15 (Decisions).</div> : <div class="small muted">A prodigy (Grammar done, learning or oratory 9+) may come of age at 14 or 15.</div>}
        <div class="small">{s.flags.guardianFound ? <span class="bad">You can prove he has taken {coins(s.flags.guardianFound)} denarii.</span> : 'You can prove nothing against him. Once you can read, look into the accounts.'}</div>
      </>}
      <div class="small" style={{ marginTop: 4 }} data-tip="Boys you befriend now (Boyhood: Play with Other Boys) canvass for you when you stand for office, up to +4.">
        Friends ({friends.length}/{MAX_FRIENDS}): {friends.length ? friends.map((f, i) => <span key={f.id}>{i ? ', ' : ''}<Who s={s} p={f} /> ({age(s, f)})</span>) : <span class="muted">none yet</span>}
      </div>
    </div>
  );
}

/** Kin in other houses: in-laws and your mother's family, who canvass, ask, quarrel and help. */
function KinElsewhere({ s }: { s: GameState }) {
  const kin = kinsfolk(s, { minAge: 14, outside: true }).sort((a, b) => b.opinion - a.opinion);
  if (!kin.length) return null;
  return (
    <div class="card">
      <h3>Kin in other houses <span class="small muted">Adfines</span></h3>
      <About>Your in-laws and your mother's family. Kin in the Senate canvass for you if they like you (+2 each, up to +4) and against you if they don't. They will ask for money, places, your help in their feuds and trials. <PageLink t="Ask them for help (Decisions: Call on Your Kin)." /></About>
      <table class="small" style={{ width: '100%' }}>
        <tbody>
          {kin.slice(0, 12).map((p) => (
            <tr key={p.id}>
              <td><Who s={s} p={p} short={false} /></td>
              <td class="muted">your {kinTie(s, p)}{p.senator ? ' · senator' : ''}</td>
              <td style={{ textAlign: 'right' }} class={p.opinion >= 30 ? 'good' : p.opinion <= -30 ? 'bad' : ''} data-tip={opinionTip(p)}>{signed(p.opinion)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Family({ s }: { s: GameState }) {
  const pc = player(s);
  const members = playerFamilyMembers(s).filter((p) => p.id !== pc.id);
  const heir = currentHeir(s);
  const [matchFor, setMatchFor] = useState<string | null>(null);
  const [adopting, setAdopting] = useState(false);
  const [canAct, spend] = useAction(s), noMatchNow = matchBar(s, pc.id);
  return (
    <div>
      <Section title={`The House of the ${gentes(s.families[s.playerFamilyId].nomen)}`} latin="Domus" />
      <Boyhood s={s} />
      <FamilyTree s={s} onMatch={(p) => (canMarry(s, p) ? () => setMatchFor(p.id) : undefined)} />
      <div class="fam-acts">
      <div class="card">
        <div class="spread">
          <h3>Heir</h3>
          <span>{heir ? <><b><Who s={s} p={heir} short={false} /></b>, {age(s, heir)} ({relationLabel(s, heir)})</> : <span class={age(s, pc) >= 30 ? 'bad' : 'muted'}>None yet. If you die without one, the house ends with you.</span>}</span>
        </div>
        <div class="row small">
          {heirCandidates(s).length > 1 && (
            <>Designate heir: <select value={heir?.id} onChange={(e) => { s.player.heirId = (e.target as HTMLSelectElement).value; store.commit(); }}>
              {heirCandidates(s).map((p) => <option value={p.id} key={p.id}>{fullName(p)} ({age(s, p)})</option>)}
            </select></>
          )}
          <button class="btn small" disabled={!canAct} onClick={() => setAdopting(true)} data-tip="Romans adopted adult heirs from allied houses. It takes 2 action points.">Adopt an heir…</button>
        </div>
      </div>
      {!pc.spouseId && age(s, pc) >= WED_AGE && (
        <div class="card hl"><div class="spread"><h3>Marriage</h3><button class="btn primary" disabled={!canAct || !!noMatchNow} onClick={() => setMatchFor(pc.id)}>Seek a wife</button></div><div class="small">{(betrothed(s) ? '' : noMatchNow) ?? 'You are unmarried. A marriage brings a dowry, an alliance with another house, and heirs.'}</div><AmorCard s={s} /></div>
      )}
      {!pc.spouseId && age(s, pc) < WED_AGE && (
        <p class="small muted">Nobody will talk to you about a wife yet. The houses begin to listen when you are {WED_AGE}, in {yearLabel(addYears(s.year, WED_AGE - age(s, pc)))}.</p>
      )}
      </div>
      <StillSlave s={s} />
      {theYoung(s).some((p) => age(s, p) <= 40) && <><Section title="The young of the house" latin="Liberi" /><TheYoung s={s} /></>}
      <Section title="The living" latin="Familia" />
      <div class="people-grid">
        <PersonCard s={s} p={pc} me />
        {members.map((p) => (
          <PersonCard s={s} p={p} key={p.id}
            onMatch={canMarry(s, p) ? () => setMatchFor(p.id) : undefined} />
        ))}
      </div>
      <KinElsewhere s={s} />
      <Household s={s} />
      <Atrium s={s} />
      {matchFor && <MatchModal s={s} forId={matchFor} onClose={() => setMatchFor(null)} spend={spend} />}
      {adopting && (
        <Modal onClose={() => setAdopting(false)}>
          <h2>Adopt an Heir</h2>
          <p class="small">Choose a young man from a house that thinks well of you (relation 25+). He will take your name and become your heir.</p>
          <div class="picker-list">
            {adoptionCandidates(s).length === 0 && <p class="muted">No house likes you enough to give you a son. Improve your relations first.</p>}
            {adoptionCandidates(s).map((p) => (
              <button class="btn" key={p.id} onClick={() => { spend(); store.report('Adoption', adopt(s, p.id)); setAdopting(false); store.commit(); }}>
                <span>{fullName(p)}, {age(s, p)}</span><span class="small muted">{STAT_KEYS.map((k) => `${STAT_NAMES[k].slice(0, 3)} ${stat(p, k)}`).join(' · ')}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}

/** While his father lives a Roman is a son in his father's power, whatever offices he holds. */
export function fatherLives(s: GameState): boolean {
  const pc = player(s), f = pc.fatherId ? s.people[pc.fatherId] : undefined;
  return !!f?.alive && f.familyId === pc.familyId;
}

function PersonCard({ s, p, me, onMatch }: { s: GameState; p: Person; me?: boolean; onMatch?: () => void }) {
  const a = age(s, p);
  const child = a < 18; // taught at home until he is a man of seventeen (family.ts educationTick)
  return (
    <div class={`card ${me ? 'hl' : ''}`}>
      <div class="row">
        <Portrait p={p} s={s} />
        <div style={{ flex: 1 }}>
          <div><b><Who s={s} p={p} short={false} /></b> · {a}</div>
          {isVestal(s, p) && <span class="tag gold" data-tip="A Vestal Virgin keeps the sacred fire for thirty years and cannot marry. She can intercede for you (Actions: Society).">Vestal Virgin</span>}
          {!me && schoolStage(s, p) && !p.studying && !p.diplomas?.length && <div class="small muted">Schooling: {schoolStage(s, p)}</div>}
          {!me && (p.diplomas?.length || p.studying) ? <div class="small muted" data-tip="Each child climbs the ladder of learning at the house's expense: letters from 7, grammar from 11, rhetoric for sons from 14, then a specialisation you choose.">Learning: {childDiplomas(p).map((d) => COURSES[d]?.name).filter(Boolean).join(', ') || 'none yet'}{p.studying ? ` · studying ${COURSES[p.studying.course].name}${COURSES[p.studying.course].abroad ? ` in ${COURSES[p.studying.course].abroad}` : ''} (${Math.floor(p.studying.months)}/${COURSES[p.studying.course].months}, ${coins(COURSES[p.studying.course].fee)}/mo)` : ''}</div> : null}
          {me && <div class="small muted" data-tip="The ladder of learning: Actions: Self & Household, Enrol in a Course.">Learning: {(s.player.diplomas ?? []).map((d) => COURSES[d]?.name).filter(Boolean).join(', ') || (s.player.schooling ? 'none finished yet' : 'none — you cannot read')}{s.player.schooling ? ` · studying ${COURSES[s.player.schooling.course].name} (${s.player.schooling.months}/${COURSES[s.player.schooling.course].months})` : ''}{s.player.calling ? ` · ${CALLINGS[s.player.calling.id].ranks[callingRank(s.player.calling.xp)]}` : ''}</div>}
          <div class="small muted">{me ? (fatherLives(s) ? 'You, heir of the house' : 'You, head of the house') : `${treeRole(s, p, p.spouseId)}${p.id === player(s).fatherId ? ', head of the house' : ''}`}{p.spouseId && s.people[p.spouseId] ? ` · married to ${fullName(s.people[p.spouseId])}` : ''}</div>
          <Traits p={p} />
        </div>
      </div>
      <div class="small row" style={{ marginTop: 6, gap: 12 }}>{STAT_KEYS.map((k) => <span key={k} data-tip={STAT_NAMES[k]}>{STAT_NAMES[k].slice(0, 3)} <b>{stat(p, k)}</b></span>)}</div>
      {!me && yoursToRaise(s, p) && a <= 40 && <p class="via-card">{viaNow(s, p) && <span>{viaNow(s, p)}.</span>}<RoadLink s={s} p={p} /></p>}
      {!me && child && a >= 5 && !yoursToRaise(s, p) && (
        <div class="small row" style={{ marginTop: 6 }}>
          <span data-tip="The skill this child practises at home each year, besides the courses below.">Upbringing:</span>
          <select value={p.education ?? ''} onChange={(e) => { p.education = ((e.target as HTMLSelectElement).value || undefined) as StatKey | undefined; store.commit(); }}>
            <option value="">A bit of everything</option>
            {STAT_KEYS.map((k) => <option value={k} key={k}>{STAT_NAMES[k]}</option>)}
          </select>
        </div>
      )}
      {!me && !p.spouseId && a >= 6 && a <= SCHOOL_UNTIL && !isVestal(s, p) && !yoursToRaise(s, p) && (
        <div class="small row" style={{ marginTop: 6 }}>
          <span data-tip="The next course at school, paid monthly by the house.">Next course:</span>
          <select value={p.schoolPlan ?? 'auto'} onChange={(e) => { p.schoolPlan = (e.target as HTMLSelectElement).value; store.commit(); }}>
            <option value="auto">The usual: letters, grammar, rhetoric</option>
            <option value="none">No more schooling (save the fees)</option>
            {Object.values(COURSES).filter((c) => c.tier >= 3 && !childDiplomas(p).includes(c.id) && !(p.gender === 'f')).map((c) => {
              const why = childCourseBlocked(s, p, c.id);
              return <option value={c.id} key={c.id}>{c.name}{c.abroad ? ` (in ${c.abroad})` : ''} — {coins(c.fee)}/mo{why && !/^(From the age|First:)/.test(why) ? ` · ${why}` : why ? ' · later' : ''}</option>;
            })}
          </select>
        </div>
      )}
      <div class="row" style={{ marginTop: 6 }}>
        {onMatch && <button class="btn small" onClick={onMatch}>Arrange a marriage…</button>}
        {me && p.spouseId && <button class="btn small" onClick={() => store.ask({ title: `Divorce ${shortName(s.people[p.spouseId!])}?`, text: `Her dowry goes back with her (−${dowryBack(s).toLocaleString()} denarii), her family is offended, and if her house was bound to you by the marriage you break faith with its head.`, yes: 'Divorce her', run: () => { store.toast(divorce(s, p.id)); store.commit(); } })}>Divorce</button>}
      </div>
    </div>
  );
}

type MatchSort = 'house' | 'odds' | 'dowry' | 'age';
const MATCH_SORTS: Record<MatchSort, string> = { house: 'Greatest house', odds: 'Likeliest', dowry: 'Largest dowry', age: 'Youngest' };

/** What is said of the one with the best head on her shoulders, or on his. */
const GIFTED: Record<StatKey, string> = { oratory: 'Never at a loss for a word', martial: 'Afraid of nothing', intrigue: 'Sees through people', stewardship: 'Keeps good accounts', learning: 'Has read everything' };
/** Of all who could be asked for, the few worth a second look, and what speaks for each. */
function suitors(s: GameState, offers: Match[], bride: boolean, his: number): { m: Match; why: string }[] {
  const out: { m: Match; why: string }[] = [];
  // a couple near in age first: the bride no older than he by more than two years
  // (fewer than three: whoever comes closest to that, so that a man of nineteen is not shown a widow of thirty-six)
  const off = (m: Match) => { if (bride && his <= YOUNG_MAN) return Math.max(0, age(s, m.person) - YOUNG_BRIDE); const gap = (his - age(s, m.person)) * (bride ? 1 : -1); return gap < -2 ? -2 - gap : Math.max(0, gap - 15); };
  const near = offers.filter((m) => off(m) === 0);
  const all = near.length >= 3 ? near : [...offers].sort((a, b) => off(a) - off(b)).slice(0, 3);
  const house = (m: Match) => s.families[m.houseId ?? m.person.familyId];
  const best = (why: string | ((m: Match) => string), score: (m: Match) => number, least = -Infinity, most = false) => {
    // the best of all may be on the list already for something else: then it is said of that one too, and of nobody else
    if (most) {
      const top = all.filter((x) => score(x) > least).sort((a, b) => score(b) - score(a))[0], had = top && out.find((o) => o.m === top);
      if (had) { had.why += `, and ${(why as string).replace(/^The/, 'the')}`; return; }
    }
    const m = all.filter((x) => !out.some((o) => o.m === x) && score(x) > least).sort((a, b) => score(b) - score(a))[0];
    if (m) out.push({ m, why: typeof why === 'string' ? why : why(m) });
  };
  const wits = (m: Match) => Math.max(...STAT_KEYS.map((k) => stat(m.person, k)));
  // whoever knows him already comes first, then a house where he is known (R728)
  if (bride) best('You have met her before', (m) => (metBefore(s, m.person) ? 100 + m.person.opinion : -Infinity));
  if (bride) best('A house where they know you', (m) => (!m.station && house(m) && knownHouse(s, house(m)) ? (house(m)?.relation ?? 0) + m.acceptChance : -Infinity));
  best('The greatest house that might say yes', (m) => (m.station || m.acceptChance < 0.15 ? -Infinity : house(m)?.prestige ?? 0));
  best('The likeliest to say yes', (m) => m.acceptChance, -Infinity, true);
  if (bride) best('The largest dowry within reach', (m) => (m.acceptChance < 0.15 ? 0 : m.dowry), 0, true);
  best((m) => GIFTED[STAT_KEYS.find((k) => stat(m.person, k) === wits(m))!], (m) => wits(m) + m.acceptChance, 6);
  best('A match to end a quarrel', (m) => (m.station ? 0 : -(house(m)?.relation ?? 0)), 15);
  return out;
}

/** The matches on offer, each with a face, the house behind it, what it brings and the odds of a yes. */
function MatchModal({ s, forId, onClose, spend }: { s: GameState; forId: string; onClose: () => void; spend: () => void }) {
  const who = s.people[forId];
  const own = ownMatches(s, forId);
  const [sort, setSort] = useState<MatchSort>('house');
  const matches = [...own, ...marriageCandidates(s, forId)];
  const [all, setAll] = useState(false);
  const hooks = suitors(s, matches, who.gender === 'm', age(s, who));
  if (sort === 'odds') matches.sort((a, b) => b.acceptChance - a.acceptChance);
  if (sort === 'dowry') matches.sort((a, b) => b.dowry - a.dowry);
  if (sort === 'age') matches.sort((a, b) => age(s, a.person) - age(s, b.person));
  const sorts = (Object.keys(MATCH_SORTS) as MatchSort[]).filter((k) => k !== 'dowry' || who.gender === 'm');
  return (
    <Modal onClose={onClose} wide>
      <h2>A Match for {fullName(who)}</h2>
      <p class="small">Marriage is politics. An alliance makes the other house friendly (+30 relation) and binds it to yours: its <b>senators vote with you</b>, its clients <b>canvass for you</b> at elections, its men <b>sit on your juries</b>, and it endorses you far more readily. A clever wife also has a circle of her own, where politics are talked. Proposing takes 2 action points.{who.gender === 'f' ? ` Her dowry is yours to pay: about ${coins(Math.round(Math.max(1000, s.player.money * 0.05)))} denarii.` : ''}</p>
      {(all || matches.length <= 6) && matches.length > 1 && <div class="list-tools"><label>In order of <select value={sort} onChange={(e) => setSort((e.target as HTMLSelectElement).value as MatchSort)}>{sorts.map((k) => <option value={k} key={k}>{MATCH_SORTS[k]}</option>)}</select></label></div>}
      {matches.length === 0 && <p class="muted">{matchBar(s, forId) ?? (wasSlave(s, forId) ? noMatch(s) : 'No house has anyone of the right age to give just now. Look again next year.')}</p>}
      <div class="matches">
        {(all || matches.length <= 6 ? matches : hooks.map((x) => x.m)).map((m) => {
          const p = m.person, hook = hooks.find((x) => x.m === m)?.why, no = contestedBy(s, p.id) ?? refusedLately(s, p.id), fam = s.families[m.houseId ?? p.familyId];
          const senators = m.station ? 0 : Object.values(s.people).filter((x) => x.familyId === fam.id && x.alive && x.senator).length;
          const gifts = STAT_KEYS.filter((k) => stat(p, k) >= 7).map((k) => `${STAT_NAMES[k]} ${stat(p, k)}`);
          return (
            <div class="match" key={p.id}>
              <Portrait p={p} s={s} />
              <div class="match-who">
                {hook && <div class="match-hook">{hook}</div>}<div class="match-name"><b>{fullName(p)}</b>, {age(s, p)}</div>
                {m.station ? <div class="small">{m.widow ? 'A widow, daughter' : 'Daughter'} of {m.station}</div> : <div class="small">Of the {gentes(fam.nomen)}{fam.cognomen ? ` ${gentes(fam.cognomen)}` : ''}, {factionName(s, fam.faction)}</div>}
                {m.station ? <div class="small muted">Of your own station · no house, no senators</div> : <div class="small muted">Prestige {Math.round(fam.prestige)} · relation {signed(fam.relation)} · {senators === 1 ? '1 senator' : `${senators || 'no'} senators`}</div>}
                {gifts.length > 0 && <div class="small muted">{gifts.join(' · ')}</div>}
                <Traits p={p} />
              </div>
              <dl class="match-terms">
                {who.gender === 'm' && <div><dt>Dowry</dt><dd>{coins(m.dowry)}</dd></div>}
                <div data-tip={m.why}><dt>Chance of a yes</dt><dd class={oddsClass(m.acceptChance)}>{pct(m.acceptChance)}</dd></div>
              </dl>
              <button class="btn primary" disabled={s.player.actionsLeft < 1 || !!no} aria-label={`Propose ${fullName(p)}`} title={no ?? (s.player.actionsLeft < 1 ? 'Not enough action points: it takes 2.' : undefined)} onClick={() => {
                spend();
                const r = proposeMarriage(s, forId, p.id, forId === s.playerId ? (x) => betroth(s, x) : undefined); // his own is a ring first, and a wedding in some months (R874)
                store.report(r.open ? 'They say yes' : r.ok ? 'Betrothal agreed' : 'Proposal declined', r.text.replace(/^Agreed! /, ''), 'result', true);
                onClose();
                store.commit();
              }}>{no ? 'Refused' : 'Propose'}</button>
            </div>
          );
        })}
      </div>
      {matches.length > 6 && <p><button class="linkish" onClick={() => setAll(!all)}>{all ? 'Show only those worth a second look' : `Show all ${matches.length}`}</button></p>}
    </Modal>
  );
}

// ————————————————— People —————————————————
type HouseSort = 'prestige' | 'wealth' | 'relation' | 'foe' | 'name';
const HOUSE_SORTS: Record<HouseSort, string> = { prestige: 'Prestige', wealth: 'Wealth', relation: 'Friendliest', foe: 'Most hostile', name: 'Name' };
const HOUSE_ORDER: Record<HouseSort, (a: House, b: House) => number> = {
  prestige: (a, b) => b.prestige - a.prestige,
  wealth: (a, b) => b.wealth - a.wealth,
  relation: (a, b) => b.relation - a.relation,
  foe: (a, b) => a.relation - b.relation,
  name: (a, b) => a.nomen.localeCompare(b.nomen) || (a.cognomen ?? '').localeCompare(b.cognomen ?? ''),
};

export function People({ s }: { s: GameState }) {
  const [sel, setSel] = useState<string | null>(null);
  const [sort, setSort] = useState<HouseSort>('prestige');
  const [side, setSide] = useState<Faction | ''>('');
  const [find, setFind] = useState('');
  const all = Object.values(s.families).filter((f) => !f.isPlayer && !clericHouse(f));
  const word = find.trim().toLowerCase();
  const fams = all.filter((f) => (!side || f.faction === side) && (!word || `${f.nomen} ${f.cognomen ?? ''}`.toLowerCase().includes(word))).sort(HOUSE_ORDER[sort]);
  const fam = sel ? s.families[sel] : undefined;
  const members = fam ? Object.values(s.people).filter((p) => p.alive && p.familyId === fam.id && age(s, p) >= 0 /* a child of this year, not born yet */).sort((a, b) => b.dignitas - a.dignitas) : [];
  return (
    <div>
      <Section title="The Great Houses" latin="Gentes" />
      <RivalHouses s={s} />
      <div class="card">
        <div class="list-tools">
          <label>In order of <select value={sort} onChange={(e) => setSort((e.target as HTMLSelectElement).value as HouseSort)}>{(Object.keys(HOUSE_SORTS) as HouseSort[]).map((k) => <option value={k} key={k}>{HOUSE_SORTS[k]}</option>)}</select></label>
          <label>Faction <select value={side} onChange={(e) => setSide((e.target as HTMLSelectElement).value as Faction | '')}><option value="">All</option>{(['optimates', 'moderates', 'populares'] as const).map((f) => <option value={f} key={f}>{factionName(s, f)}</option>)}</select></label>
          <input type="search" value={find} placeholder="Find a house" aria-label="Find a house" onInput={(e) => setFind((e.target as HTMLInputElement).value)} />
          <span class="small muted">{fams.length === all.length ? `${all.length} houses` : `${fams.length} of ${all.length}`}</span>
        </div>
        {fams.length === 0 && <p class="muted">No house answers to that.</p>}
        <table class="houses">
          <thead><tr><th>House</th><th>Faction</th><th>Prestige</th><th>Wealth</th><th>Relation</th><th></th></tr></thead>
          <tbody>
            {fams.map((f) => (
              <tr key={f.id} class={sel === f.id ? 'me' : ''}>
                <td><span class="house-cell">{(() => { const h = s.people[f.headId ?? '']; return h?.alive ? <Portrait p={h} s={s} tiny /> : null; })()}<span><b>{f.nomen}</b> {f.cognomen ?? ''} {f.patrician && <span class="tag purple">patrician</span>} {f.alliance && <span class="tag gold">allied</span>}</span></span></td>
                <td class="small">{factionName(s, f.faction)}</td>
                <td data-lbl="Prestige">{Math.round(f.prestige)}</td>
                <td data-lbl="Wealth">{coins(f.wealth)}</td>
                <td data-lbl="Relation" class={f.relation >= 20 ? 'good' : f.relation <= -20 ? 'bad' : ''}>{signed(f.relation)}</td>
                <td><button class="btn small" onClick={() => setSel(sel === f.id ? null : f.id)}>{sel === f.id ? 'Hide' : 'Members'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {fam && (
        <Modal onClose={() => setSel(null)} wide>
          <h2>The {gentes(fam.nomen)}{fam.cognomen ? ` ${gentes(fam.cognomen)}` : ''}</h2>
          <table class="house-men">
            <thead><tr><th>Name</th><th>Age</th><th>Office / career</th><th>Faction</th><th>Dignitas</th><th>Opinion of you</th></tr></thead>
            <tbody>
              {members.map((p) => (
                <tr key={p.id}>
                  <td class="with-face"><Portrait p={p} s={s} tiny /><Who s={s} p={p} short={false} />{fam.headId === p.id ? ' (head)' : ''}{p.exiled ? ' — exiled' : ''}<Traits p={p} /></td>
                  <td>{age(s, p)}</td>
                  <td class="small">{p.currentOffice ? <b>{OFFICES[p.currentOffice]?.name}</b> : ''} {p.offices.filter((o) => o.office !== 'military_tribune').map((o) => `${OFFICES[o.office]?.name ?? o.office} ${yearLabel(o.year)}`).join(', ')}</td>
                  <td class="small">{p.gender === 'm' ? factionName(s, p.faction) : ''}</td>
                  <td>{p.gender === 'm' ? p.dignitas : ''}</td>
                  <td class={p.opinion >= 20 ? 'good' : p.opinion <= -20 ? 'bad' : ''} data-tip={opinionTip(p)}>{signed(p.opinion)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Modal>
      )}
    </div>
  );
}

// ————————————————— Republic —————————————————
export function Republic({ s }: { s: GameState }) {
  const w = s.world;
  const named = s.laws.filter((l) => stillNamed(l.id, s.year, imperialNames(s))), old = OLD_LAWS.filter((l) => imperialNames(s) && s.year >= l.from);
  const target = stabilityTarget(s);
  return (
    <div>
      <Section title={`State of the ${imperialNames(s) ? 'Empire' : 'Republic'}`} latin={imperialNames(s) ? 'Imperium Romanum' : 'Res Publica'} right={<span class="tag gold">{ERA_NAMES[s.era]}</span>} />
      <div class="card"><h3>The Forum <span class="small muted">Forum Romanum</span></h3><ForumView s={s} /></div>
      <div class="card"><h3>The Roman World</h3><WorldMap s={s} /></div>
      <div class="grid2">
        <div class="card">
          <h3>Condition</h3>
          <Meter label="Stability" value={w.stability} tip="Below 33: crisis. Below ~16: civil war." />
          <Meter label="Plebeian unrest" value={w.plebUnrest} invert />
          <Meter label="Allies' discontent" value={w.alliesDiscontent} invert />
          <Meter label="Corruption" value={w.corruption} invert />
          <Meter label="Slave unrest" value={w.slaveUnrest} invert />
          <Meter label="Grain supply" value={w.grain} />
          <Meter label="Military strength" value={w.militaryStrength} />
          <div class="meter sum"><span>Treasury</span><b>{stateCoins(w.treasury)}</b></div>
          {s.era === 'principate' && s.princepsId === s.playerId && (
            <>
              <Meter label="Legions' loyalty" value={s.flags.legionLoyalty ?? 60} />
              <Meter label="Senate's favour" value={s.flags.senateFavour ?? 40} />
            </>
          )}
        </div>
        <div class="card">
          <h3>Forces on stability <span class="small muted">(trend → {Math.round(target)})</span></h3>
          <table><tbody>
            {stabilityParts(s).map((p) => <tr key={p.label}><td class="small">{p.label}</td><td class={`small ${p.value >= 0 ? 'good' : 'bad'}`} style={{ textAlign: 'right' }}>{signed(p.value)}</td></tr>)}
          </tbody></table>
          <p class="small muted">Laws, wars and your own deeds move these forces. Left alone, the strains of empire grow every year.</p>
        </div>
      </div>
      {s.era === 'principate' && <CourtCard s={s} />}
      <div class="card">
        <h3>Wars</h3>
        {westTroubles(s).map((x) => <p class="small" key={x.line}>{x.line}</p>)}
        {w.wars.length === 0 ? (westTroubles(s).length ? null : <p class="muted small">{beyondLine(s) ? `The provinces are at peace. ${beyondLine(s)}` : 'Rome is at peace — for now.'}</p>) : (
          <table><thead><tr><th>Enemy</th><th>Province</th><th>Severity</th><th>Progress</th><th>Commander</th></tr></thead><tbody>
            {w.wars.map((x) => <tr key={x.id}><td>{x.name}{x.hist ? <div class="small muted">{warStory(x)}</div> : null}</td><td>{provinceNameIn(x.province, s.year)}</td><td class="signs" title={['', 'A small war', 'A serious war', 'A great war'][x.severity] ?? 'A great war'}>{Array.from({ length: x.severity }, (_, i) => <Sign name="swords" key={i} />)}</td><td class={x.progress >= 0 ? 'good' : 'bad'}>{Math.round(x.progress)}</td><td>{s.player.command?.war === x.id ? <b>You</b> : commanderOf(s, x.id).replace(/^t/, 'T')}</td></tr>)}
          </tbody></table>
        )}
      </div>
      <div class="card">
        <h3>Laws in Force</h3>
        {named.length + old.length === 0 ? <p class="muted small">No major reforms have been carried yet.</p> : (
          <table><tbody>
            {named.map((l) => <tr key={l.id}><td><b>{LAWS[l.id].name}</b><div class="small muted">{LAWS[l.id].short} · {l.id === 'lex_de_imperio' ? 'voted anew to each emperor' : yearLabel(l.enactedYear)}{l.proposerId === s.playerId ? ' · proposed by you' : s.people[l.proposerId] ? ` · proposed by ${shortName(s.people[l.proposerId])}` : ''}</div></td><td class="small">{LAWS[l.id].effectsText}</td></tr>)}
            {old.map((l) => <tr key={l.name}><td><b>{l.name}</b><div class="small muted">{l.short} · {yearLabel(l.year)}</div></td><td class="small">{l.text}</td></tr>)}
          </tbody></table>
        )}
      </div>
      <div class="card">
        <h3>Possible Legislation</h3>
        <p class="small muted">Laws a consul, praetor or tribune may bring forward. How each side of the House takes them, and the people.</p>
        <table class="laws"><thead><tr><th>Law</th>{(['optimates', 'moderates', 'populares'] as const).map((f) => <th key={f} title={factionName(s, f)}>{factionName(s, f)}</th>)}<th>People</th><th>Status</th></tr></thead><tbody>
          {!Object.values(LAWS).some((l) => !s.laws.some((x) => x.id === l.id) && lawOfAge(l, s.year, s.era)) && <tr><td colSpan={6} class="muted">None now: every law this age knows is carried, or is the emperor's to give.</td></tr>}
          {Object.values(LAWS).filter((l) => !s.laws.some((x) => x.id === l.id) && lawOfAge(l, s.year, s.era)).map((l) => {
            const a = lawAvailable(s, l.id);
            const f = (v: number, lbl: string) => <td data-lbl={lbl} class={v > 0.2 ? 'good' : v < -0.2 ? 'bad' : ''}>{v > 0 ? '+' : ''}{Math.round(v * 10)}</td>;
            return <tr key={l.id}><td><b data-tip={`${l.desc}\n\n${l.effectsText}${l.history ? `\n\n${l.history}` : ''}`}>{l.name}</b>{(l.years || l.eras) && ' '}{(l.years || l.eras) && <span class="tag gold small" data-tip="A law of this particular age">of the age</span>}<div class="small muted">{l.short}</div></td>{(['optimates', 'moderates', 'populares'] as const).map((x) => f(l.stance[x], factionName(s, x)))}{f(l.plebs, 'People')}<td class="small">{a.ok ? 'Available' : a.why}</td></tr>;
          })}
        </tbody></table>
      </div>
    </div>
  );
}

// ————————————————— Help —————————————————
export function Help({ s }: { s: GameState }) {
  const caesars = imperialNames(s); // no Republic is left to fall (R848)
  const old = marchYear(addYears(pollYear(s), 1)); // before 153 BC the consuls' year began in March (engine/romanYear.ts)
  return (
    <div>
      <Section title="How to Play" latin="Praecepta" />
      <div class="card">
        <h3>The goal</h3>
        <p>Raise your house to glory across generations. Climb the <b>cursus honorum</b> — military tribune, quaestor, aedile, praetor, consul, censor — shape Rome with laws, win wars and triumphs, and perhaps{caesars ? ', one day,' : ', when the Republic falls,'} become its <b>First Citizen</b>. Your <b>legacy score</b> measures the glory of your house.</p>
        <h3>Each month</h3>
        <ul>
          <li>You have <b>{s.difficulty === 'easy' ? 8 : 6} action points</b> (no more than 4 while your stress is above 90, and fewer after a month lost to illness or a journey). Use them on the <b>Actions</b> page: study, plead cases, give speeches, host banquets, canvass, govern.</li>
          <li>Every action has an <b>always</b> switch beside it. With it on, the thing is done each month by itself, whenever it is open and you have the points for it. What you always do is listed at the top of the Actions page, with a way to stop it.</li>
          <li>Events will interrupt you with choices. Options show their odds and costs. Rest the pointer on any action, decision, office or answer to see what it does and what its odds rest on; on a phone, hold your finger on it.</li>
          <li>Press <b>End Month</b> to move time forward. Income arrives, the Senate votes, and the world moves on.</li>
        </ul>
        <h3>What the pages are for</h3>
        <PageGuide />
        <h3>Elections</h3>
        {threeHold(s) || listed(s, 'praetor') ? <p>{praeturaLine(s) ?? tresviriLine(s) ?? ''} {ladderNote(s)}</p> : <p>{old ? 'From Quintilis (July) to December you may declare candidacy (Career page) for any office you are eligible for. Elections are held in January, when the campaigns are over; you take office on the Ides of March, and hold it for a year.' : `From January to ${s.year === -59 ? 'September' : 'June'} you may declare candidacy (Career page) for any office you are eligible for. Elections are held in ${s.year === -59 ? 'October this year, by the edict of the consul Bibulus' : s.year < -44 ? 'Quintilis (July)' : 'July'}; you take office in January.`} {ladderNote(s)} Your electoral strength combines dignitas, ancestry, oratory, popularity, clients, canvassing, largesse (bribery — risky!) and endorsements from great houses. The Career page shows your projected win chance.</p>}
        <h3>The Senate</h3>
        <p>{s.year < -81 ? 'A man who has been quaestor sits in the Senate for life, once the censors have written him in.' : 'Holding the quaestorship makes you a senator for life.'} Each month a motion comes before the House. Speak (choosing your argument to sway particular factions), lobby with influence, filibuster, or — as tribune — veto. Then vote. As consul, praetor or tribune you may propose your own laws. Laws change {caesars ? 'the state' : 'the Republic'}: unrest, grain, the treasury, stability.</p>
        <h3>Family</h3>
        <p>Marry to gain a dowry and an allied house. Have sons — or adopt one — so that when you die, you continue as your heir. Educate your children. A house with no heir ends the game.</p>
        <h3>Tutorial and cheats</h3>
        <p>The <b>menu</b> (the three lines at the top left, or Escape) can replay the <b>tutorial</b>, a two-minute guided first month. It also has <b>cheats</b>: money, skills, a past office to skip ahead on the ladder, becoming Princeps, skipping a year. A game that uses cheats is marked as cheated, in the menu and on its final legacy.</p>
        <h3>Courts</h3>
        <p>Pleading cases is how young Romans make their name. Prosecuting a senator can make you famous — or give you a mortal enemy. Governors who plunder their provinces, and candidates who bribe, risk prosecution themselves.</p>
        <p>On the day you argue your case before five benches, turn by turn, against the other side's speaker. If you would rather settle it quickly (Settings), a trial takes three scenes in one month. First the <b>witnesses</b>: call your own (better the more you prepared), break theirs, or read out letters you bought. Then the <b>speech</b>: argue the law, move their hearts, or pay an advocate to speak for you. Then the <b>verdict</b>: await it, have friends call on the jurors' patrons, or bribe them. Every bought jury makes the next one dearer and more talked of. The greater the man you accuse, the better his advocates and the dearer yours. No one can be charged while he holds office or governs a province. Bring four prosecutions in ten years and the Forum calls you a <i>delator</i>, an informer: juries trust you less, and each conviction earns less. A condemned man loses his seat in the Senate and goes into exile for years.</p>
        <p>In the weeks before a trial, something happens out of court: the other side gets at your witness, someone offers terms to make the case go away, or the jury is drawn and you may strike your opponent's friends. What you win or lose there carries onto the day. Now and then a <b>case all Rome will watch</b> comes to you: a friend's son accused, and a great man's money behind the charge. Name him and win, and you are famous.</p>
        <h3>Greatness</h3>
        <p>A man of rare talent may be noticed young, win a crown in battle, raise legions of his own, take a name from the land he conquered, or have the age laws set aside for him. Once your fame (dignitas, plus 80 for each triumph) passes 350, or you have triumphed twice, the Republic grows afraid. The <b>boni</b> combine to block you, and the Senate moves to recall you from your army. The other great men may offer a <b>pact</b>: +8 at every election while it lasts. But they will want provinces, votes and marriages, and its strain (0–100) rises month by month. When it breaks, a partner goes over to your enemies, and a man with an army must choose between the Senate and the river.</p>
        <p>When a great man's command ends, his <b>veterans want land</b>: pass a bill, use a tribune, buy farms yourself or ask your partners. Settled colonies come back to the standards if you march; landless veterans will not. Kings may ask to be your <b>clients</b>: gold every January and cavalry if you need it, but you must speak for them when the Senate questions their thrones.</p>
        <p>A <b>civil war</b> is fought in the campaigning season (March to October), theatre by theatre, from Italy to Spain, Greece and Africa. It takes many battles, not three.</p>
        <h3>Your house and your people</h3>
        <ul>
          <li><b>The salutatio.</b> Now and then at dawn a client asks for help: a lawsuit, a loan, a post, a dowry. Men you help or refuse may be remembered by name, and come back years later.</li>
          <li><b>At table.</b> Hosting a banquet opens a scene. Give the place of honour, seat two enemies together and let the wine work, or keep the cups full and listen for secrets.</li>
          <li><b>Rivals</b> have a temperament (shown on their card): venal, ambitious, vindictive or proud. Halfway through a plan one may send terms that fit the man, and he will tell you what he remembers.</li>
          <li><b>Your will</b> can name your heir, disinherit a son (he may contest it in court after your death), and leave legacies to friends. At a death, the heir chooses the funeral: a plain rite, his own laudatio, a great man's, or funeral games. A sonless man of 50+ with no friendly house can buy an adoption.</li>
          <li><b>Children</b> have wills of their own. A daughter may love a lesser man than the one who asks for her. A son may love a freedwoman.</li>
          <li><b>In old age</b> a former praetor or consul may take pupils, who later help him in elections, and be asked to arbitrate between great houses.</li>
          <li><b>As Princeps</b> you rule through a court of five: your freedman secretary, the prefect of the Guard, your wife, your heir and the voice of the Senate. Each has power and a rival. At your death the Senate's favour makes you a god, or condemns your memory.</li>
        </ul>
        <h3>The people in your life</h3>
        <p>You can <b>look for a wife yourself</b>, from the Marriage part of the Family page: at the races, at dinner or at a temple. Speak to a woman there and you may call on her, write, bring her things, and sit with her father. She loves two subjects and cannot bear one, and you find out which. What she feels changes the odds when you ask, and is what she thinks of you once she is your wife. Another man may be after her. A yes is a ring, and the wedding comes some months later. <b>Seek a wife</b> asks a house outright, before you have met her.</p>
        <p>Your <b>wife</b> has a mind and a family of her own: her counsel can be sharper than your friends', her brother may quarrel with you over the dowry, and a rumour about her can cost you more than any vote. When a <b>child</b> falls ill you choose the remedy: a Greek physician, a night on Tiber Island, a vow, or a search for the curse someone hid. The <b>boys you swore brotherhood with</b> come back as men, each once. A <b>friend abroad</b> writes every year or so, and each letter remembers what you did with the last. On campaign your <b>legates</b> act on their own, and you decide whose glory, or whose fault, it was.</p>
        <p>People remember. A man you wronged may come forward at your trial to testify against you, and a man you helped may stand by you. In the Senate the presiding consul asks for opinions in order of rank: once you are among the most senior men he may ask you <b>first</b>, and what you say frames the debate; until then, when the House divides you show your vote by crossing the floor to stand beside a speaker, and he notices. Your <b>wife</b> keeps her own account of you: if she loves you she will plead for you with the jurors' families when you stand trial, and if she comes to hate you she can divorce you and take her dowry home. Long years abroad wear at a marriage, and so does a whole year at home without an evening, a present or a word asked of her. A vow made in fear falls due a year after the god answers it: pay, beg the priests for time, or refuse and wait for the sign in your house. In war, beaten chiefs may give you a son as a <b>hostage</b>: how you raise him decides whether he comes home a friend of Rome or its enemy. Some choices make a <b>bond</b> with a man: <i>amicitia</i> (sworn friendship), <i>gratia</i> (a service you owe him) or <i>fides</i> (your word given). Each shows on his page. Sworn friends canvass for you and stand by you at trial; a debt of gratia is repaid when you do him a service; and voting against, prosecuting or savaging a man you are bound to breaks faith, which costs you with him, his house, and every other man bound to you. Once Rome knows your name it pairs you with a <b>rival</b> of your own age and stature, who keeps pace with you. A rival may attack you by name; on a jury, a purse may come to your door; every five years the <b>censors</b> read out your debts and your luxury, and may strike you from the Senate. In old age you can write your <b>memoirs</b>, which are read at your funeral.</p>
        <h3>Money</h3>
        <p><b>Set Your Household</b> (it takes no action) chooses how your house lives. Frugal is cheap and costs you dignitas each year, unless you are a Stoic. Fitting is what your rank expects. Splendid is dear, and buys dignitas and popularity. The Estates panel shows what a month should bring in and cost, line by line, before chance. The small men you help remember it: <b>Call In a Favour</b> asks one of them to canvass, write, stand for you or find dirt, likelier the more he owes. Now and then one asks something back; refuse a man who owes you little, and he turns against you.</p>
        <p><b>Run Your Estates</b> gives orders for each property:</p>
        <ul>
          <li>Work the land with slaves (more money; they run off) or let it to tenants (less, but steady).</li>
          <li>Turn a farm or estate over to grain, vines, olives or pasture. The new crop pays half until it comes in.</li>
          <li>Pay for a guard against the property's disaster (a fire watch, a sea-wall, armed overseers). It makes the disaster about a third as likely.</li>
        </ul>
        <p>A bailiff may be honest or a thief. <b>Manage Your Affairs</b> may catch a thief.</p>
        <p>Prices move with the harvest, the grain supply, wars, and sudden gluts and shortages. In a famine, grain in your barns can be sold fairly, hoarded for a fortune, or given to the people.</p>
        <p>A venture at sea or on the road may need a decision halfway: a storm, pirates, a crash in the price, a partner who wants more money.</p>
        <p><b>Lend to a Senator:</b> a man in your debt votes with you and pays 6% a year. <b>Call In a Loan</b> when he cannot pay, and he is struck from the Senate. Great works in Rome add dignitas and popularity every year for a generation.</p>
        <h3>War</h3>
        <p>As a young man serve as a <b>military tribune</b>: in wartime you choose whose army to join and hold part of the line in his battles; in peace there is the levy, the watch, the roads and the quarrels of the camp. A former praetor or consul need not wait for the lot: <b>Ask the Senate for a War</b> (Optimate standing, dignitas, influence) or <b>Have a Tribune Give You a War</b> (popularity, the Populares, and the Optimates' lasting anger).</p>
        <p>You fight a battle by giving orders, turn by turn, to your left, your centre and your right. <b>Practice</b>, on the title page, teaches you to read one. If you would rather settle your battles (Settings), a battle takes three scenes. <b>The ground:</b> until you have advanced into enemy country the enemy chooses it; after that your scouts offer two or three places. <b>The deployment:</b> charge, hold the line or fortify a camp. What works depends on the enemy: horsemen ride down a slow line on an open plain, a tribal war-host breaks on a camp and is deadly in the woods, a phalanx cannot fight on broken ground, raiders vanish into the hills unless caught in the open. <b>The crisis of the day:</b> send in the reserve, lead them yourself (at a risk to your life), send a legate round the flank, or trust your veterans' drill. Every choice shows its odds.</p>
        <p>One battle does not win a war. When they are beaten often enough their envoys come to ask for terms; otherwise the war ends when you take one of their strongholds by siege. You may <b>Lay Down Your Command</b> at any time to come home and stand for office, but leaving a war unfinished costs dignitas.</p>
        <h3>{caesars ? 'When the peace breaks' : 'The fall of the Republic'}</h3>
        <p>Watch <b>stability</b>. Unrest, discontent, corruption and the slow strain of empire drag it down. Below 33 {caesars ? 'the empire' : 'the Republic'} is in crisis; deeper still, men with loyal legions march on Rome. {caesars ? 'Choose your side, or march yourself.' : 'Choose your side — or cross the Rubicon yourself.'}</p>
        <h3>Saving</h3>
        <p>The game saves itself after every action. The menu (the three lines at the top left, or Escape) opens <b>Saved games</b>: six places to keep a life, with its name, date and rank, and a code or a file to carry it to another machine.</p>
      </div>
    </div>
  );
}

function CourtCard({ s }: { s: GameState }) {
  if (isPrinceps(s)) {
    const heir = currentHeir(s);
    const pf = prefect(s);
    const p = successionChance(s);
    return (
      <div class="card">
        <h3>The Imperial Court <span class="small muted">· Aula Caesaris</span></h3>
        <table><tbody>
          <tr><td class="small">Praetorian Prefect</td><td class="small">{pf ? <>{shortName(pf)} <span class={pf.opinion > 0 ? 'good' : 'bad'}>(loyalty {pf.opinion})</span></> : <span class="bad">none — plots go undetected</span>}</td></tr>
          <tr><td class="small">Heir</td><td class="small">{heir ? <>{shortName(heir)}, aged {age(s, heir)} · auctoritas {heirAuctoritas(s)}/60</> : <span class="bad">none</span>}</td></tr>
          <tr><td class="small">Peaceful succession</td><td class={`small ${p >= 0.6 ? 'good' : 'bad'}`}>{Math.round(p * 100)}%</td></tr>
          <tr><td class="small">Plots caught early</td><td class="small">{Math.round((s.flags.plotGuard ?? 0) * 100)}%</td></tr>
        </tbody></table>
        <p class="small muted">If you die and the succession fails, a consular general will contest it — buy the legions, fight, or yield. Raise your heir, keep the legions paid and the guard loyal. Each season your council may meet: two courtiers who resent each other argue a matter of state, and the one you overrule loses power and remembers it.</p>
      </div>
    );
  }
  const now = reigningPrinceps(s), pr = now && (shownRuler(s) ?? now);
  if (!pr) return null;
  if (!pr.alive) return (
    <div class="card">
      <h3>The Imperial Court <span class="small muted">· Aula Caesaris</span></h3>
      <p class="small"><b>{shortName(pr)}</b> is dead, and Rome is waiting to be told who comes after him.</p>
    </div>
  );
  return (
    <div class="card">
      <h3>The Imperial Court <span class="small muted">· Aula Caesaris</span></h3>
      <p class="small"><b>{shortName(pr)}</b> rules as Princeps, aged {age(s, pr)}. His opinion of you: <b class={pr.opinion >= 0 ? 'good' : 'bad'}>{minus(pr.opinion)}</b>
        {' '}(worth {signed(Math.max(-15, Math.min(12, Math.round(pr.opinion / 5))))} in every election){s.flags.amicus && s.sflags.amicusOf === pr.id ? ' · you are among his friends (+5)' : ''}.</p>
      <About>Attend his morning reception to win his favour. Fall too far from it and his agents will watch you — and others who hate him may come to you.</About>
    </div>
  );
}

/** The slaves and freedmen of the house. */
function Household({ s }: { s: GameState }) {
  const staff = household(s);
  return (
    <div class="card">
      <h3>The Household <span class="latin small">familia</span></h3>
      <About>Skilled slaves and freedmen run a great house. <PageLink t="Buy them, or free the loyal ones (Actions: Self)." /> A freedman takes your name and stays in your service.</About>
      {staff.length === 0 ? onThrone(s) ? <p class="small">The palace has several hundred servants, who were here before you, and none of them is yours. A man of your own choosing can still be bought.</p> : !hasAtrium(s) ? <p class="small">You have no servants: there is not room for them where you live.</p> : <p class="small">No skilled servants yet: your house is run by {player(s).spouseId && s.people[player(s).spouseId!]?.alive ? 'your wife' : s.people[player(s).motherId ?? '']?.alive ? 'your mother' : 'your steward'} and a few household slaves.</p> : (
        <table class="ladder-table"><tbody>
          {staff.map((x) => (
            <tr key={x.id}>
              <td><b>{x.name}</b><div class="small muted">{x.freed ? 'freedman' : 'slave'}, {ageOf(s, x)}</div></td>
              <td>{ROLES[x.role].name}<div class="small muted latin">{ROLES[x.role].latin}</div></td>
              <td class="small">Skill {x.skill}/10 · loyalty {Math.round(x.loyalty)}</td>
              <td class="small">{ROLES[x.role].effect(x.skill)}</td>
            </tr>
          ))}
        </tbody></table>
      )}
    </div>
  );
}
