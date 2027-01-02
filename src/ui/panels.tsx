import { isReal } from '../engine/magnus';
import { apOf, MOST_PUSH, nPoints, points, PUSH } from '../engine/puncta';
import { Folk } from './alumnus';
import { RoadBox, Takes } from './vocatio';
import { pushedOdds } from '../engine/actions';
import * as fx from '../engine/effects';
import { Schooling } from './province';
import { namesOf, tallyOf } from '../engine/manus';
import { doorsNow } from '../engine/ianuae';
import { dictatorNow } from '../engine/util';
import { openContio } from '../engine/oratio';
import { settleTold } from '../engine/race';
import { toCircus } from './circusGame';
import { PetitioBoard } from './comitia';
import { shutIn } from '../engine/malaTempora';
import { WHY_SHORT } from '../data/malaTempora';
import { sentences } from '../engine/brevis';
import { coins, stateCoins } from './coins';
import { purseLines } from './purse';
import { noteOf, sourceOf } from '../data/sources';
import { onThrone } from '../engine/whoNow';
import { inExileCamp } from '../engine/exsiliumState';
import { declareClosed, declareMonths, declaring, entryMonth, marchYear, pollMonth, pollYear, toPolls, votedYear } from '../engine/romanYear';
import { libertusRung } from '../engine/libertus';
import { imperialNames } from '../engine/factionNames';
import { isFreedman } from '../engine/libertusState';
import { ForumTalk, Contemporaries } from './forum';
import { humbleRung } from '../engine/humiles';
import { provinceNameIn } from '../data/world';
import { DECORATIONS } from '../data/histwars';
import { promotionBlock, rankIn } from '../engine/soldier';
import { inCohort } from '../engine/castellumState';
import { InTheLine, ProvincePanel } from './province';
import { MOVED_ACTIONS } from '../engine/decisions';
import { ImperialService, CourtPanel, FamePanel } from './imperial';
import { Threads } from './threads';
import { Certamen, Wish } from './certamen';
import { HonosCount } from './honos';
import { TentBoard } from './papilio';
import { Bouts } from './palus';
import { play } from './sound';
import { Owed } from './castra';
import { OldGeneral, Place } from './officium';
import { startBout } from '../engine/palus';
import { Answer } from './answer';
import { Hall, HallFace, RoundHim } from './hall';
import { clientsWord, dignitasWord, giftWord, grainWord, healthWord, influenceWord, popularityWord, sideWord, stabilityWord, stressWord, unrestWord } from './standing';
import { ACHIEVEMENTS, ACHIEVEMENT_BY_ID, ACHIEVEMENT_SEGMENTS, type AchievementDef } from '../engine/achievements';
import { annalsForView, praenomenOf, type AnnalView } from '../engine/annals';
import { proseText, yearProse } from '../engine/annalsProse';
import { byDate, chronicleItems } from './logFold';
import { LogItem } from './logItem';
import { MonthLog, Rail } from './rail';
import { inStages, laterOn, stagesLeft } from '../engine/gradusState';
import { counsel, foundFeet, isNew, keepOpen, loadOpen, loadSeen, markSeen, showAll, waitFor } from './counsel';
import { Intro } from './intros';
import { Fragment, type ComponentChildren } from 'preact';
import { useEffect, useCallback, useMemo, useRef, useState } from 'preact/hooks';
import { Popover } from './floating';
import type { GameState, Property } from '../engine/types';
import { type Tab, deedMonth, store } from './store';
import { PageLink } from './pageLink';
import { Sign, propertySign } from './signs';
import { About, Fold, Bar, Picker, Section, Traits, oddsClass, pct } from './common';
import { ACTIONS, actionBlocked, actionDesc, actionName, actionShown, performAction, declareCandidacy, withdrawCandidacy, buyProperty, canBuyProperty, sellProperty, repairProperty, repairCost, type ActionCategory, type ActionDef } from '../engine/actions';
import { EVENTS } from '../engine/events';
import { STAT_KEYS, STAT_NAMES, STAT_LATIN, addYears, age, auc, fullName, player, rankOf, stat, netWorth, hasHeld, estateValue, strippedOf, seatsFor, yearLabel, signed, gentes } from '../engine/util';
import { staffWord } from '../engine/station';
import { yearConsuls } from '../engine/fasti';
import { ELECTED_OFFICES, FOREIGN_RANK, OFFICES, RANKS, type RankDef } from '../data/offices';
import { monthsFor, PROPERTY_TYPES, propertyWords } from '../data/world';
import { CALLINGS, CALLING_XP, VENTURES } from '../data/trades';
import { callingPay, callingRank, rankPhrase, commodityOf, cropOf, improveBlocked, improveCost, improveProperty, labourOf, marketCauses, marketLine, MAX_LEVEL, MAX_VENTURES, practising, propertyUpkeep, ventureLeft, ventureReturn, SAILING_CLOSED } from '../engine/commerce';
import { ahead } from '../engine/professio';
import { SideCard } from './side';
import { schoolLine } from '../engine/professioState';
import { houseExpectation, nemesis, nemesisHead } from '../engine/houses';
import { emperorNames } from '../engine/historyLock';
import { isCaptive } from '../engine/captiveState';
import { dayChance } from '../engine/comitia';
import { candidateScore, eligibility, gone, imperialTribunes, ladder, ladderNote, leastAge, listed, needsLine, projectedWinChance, whyBehind, projectRace, quaestorAge, rungsNow, threeHold, winChance } from '../engine/elections';
import { isPatrician } from '../engine/decisionState';
import { praeturaLine } from '../engine/praetura';
import { tresviriLine } from '../engine/tresviri';
import { expectedIncome, forecast, propertyCapacity, propertyTotals, stabilityTarget } from '../engine/turn';
import { absMonth, trialIs } from '../engine/courts';
import { currentHeir, standingTitle, legacyScore } from '../engine/family';
import { Who } from './character';
import { ERA_NAMES } from '../engine/era';
import { factionName } from '../engine/senate';
import { dayYear, rung } from '../engine/cotidieState';
import { priceTalk } from '../data/periodWords';
import { healthCeiling } from '../engine/oldAgeState';
import { influenceCap, lawEnacted, lastHeld, shortName, yearsBetween } from '../engine/util';
import { isWard, TOGA_AGE } from '../engine/childState';
import { orphanBoy, payerOf, schoolPaid } from '../engine/solusState';
import { SEEN } from '../data/solus';
import { NAME_IS, TENT_AGE } from '../data/tabernaculum';
import { aideWord, armyName } from '../engine/tabernaculumState';
import { boyPrinceps } from '../engine/puerState';
import { puerGoals } from '../engine/puerAugustus';
import { isProdigy, studied } from '../engine/education';
import { COURSES } from '../data/schools';
import { FocusBar } from './focus';
import { Always, AlwaysList } from './mos';
import { Street, streetGoal } from './vicus';
import { Procul } from './procul';
import { Plebs } from './plebs';
import { Cella } from './cella';
import { Exul } from './exul';
import { onStreet } from '../engine/vicusState';
import { City } from './city';
import { followedOf, patron } from '../engine/tiroPatronus';
import { BOARD_BY_ID } from '../engine/boards';
import { dated } from '../data/datedThings';
import { westTroubles } from '../engine/galliae';
import { vowLine } from '../engine/propositumState';
import { MAX_FRIENDS, playWith } from '../engine/childhood';
import { plays } from './playing';

// ————————————————— Overview —————————————————
/** the ladder of offices at a glance: each one held (with its years), held now, open to him this year, or the year he
 *  is old enough to stand; and the highest office of the head of the rival house */
/** the rival's highest office and what he holds now, said once ("consul now", "praetor 101 BC, tribune of the plebs now") */
function foeLine(foe: { currentOffice?: string }, top: { office: string; year: number } | undefined): string {
  const name = (o: string) => OFFICES[o].name.toLowerCase();
  const cur = foe.currentOffice && OFFICES[foe.currentOffice] ? foe.currentOffice : undefined;
  if (top && cur === top.office) return `${name(cur)} now`;
  return `${top ? `${name(top.office)} ${yearLabel(top.year)}` : 'no office yet'}${cur ? `, ${name(cur)} now` : ''}`;
}
/** The ladder of rank, with the first rung in the words that fit him: a man who is no citizen is no private citizen (R611). */
export const ranksOf = (s: GameState): RankDef[] => (s.flags.peregrinus ? [FOREIGN_RANK[s.sflags.origin === 'socius' ? 'socius' : 'provincial'], ...RANKS.slice(1)] : RANKS);
/** The office he has been elected to and has not entered yet. */
const electedTo = (s: GameState): string | undefined => Object.entries(s.electedNext ?? {}).find(([, ids]) => ids.includes(s.playerId))?.[0];
const entersIn = (s: GameState): string => monthsFor(s.year)[entryMonth(addYears(votedYear(s), 1))];
/** The next office of the ladder he has not held and the first year he may stand for it; undefined when nothing is left. */
export function nextOffice(s: GameState): { office: string; year: number } | undefined {
  const pc = player(s);
  if (s.flags.peregrinus || isFreedman(s)) return undefined; // no rung of Rome's is his: the citizenship comes first
  if (pc.offices.some((o) => o.office === 'princeps') || s.princepsId === s.playerId) return undefined;
  const CURSUS = rungsNow(s);
  if (electedTo(s)) return undefined; // he has won one, and has not sat in it yet
  if (threeHold(s)) return undefined; // the Three promise an office, and the year with it (engine/tresviri.ts)
  const top = Math.max(-1, ...CURSUS.map((o, i) => (hasHeld(pc, o) || pc.currentOffice === o ? i : -1)));
  /** the first year in which neither his age nor a wait bars him, as years from now */
  const wait = (office: string): number | undefined => {
    for (let n = declareClosed(s) ? 1 : 0; n <= 40; n++) if (!eligibility(s, pc, office, addYears(pollYear(s), n)).reasons.some((x) => /^(Minimum age|Must wait|Two years must)/.test(x))) return n;
    return undefined;
  };
  let shut = false; // a rung below that he can no longer reach shuts the ones that ask for it
  for (const office of CURSUS.slice(top + 1)) {
    if (office === 'censor') return undefined; // chosen every five years, and not at all under the emperors
    if (listed(s, office)) return undefined; // the Senate says when (engine/praetura.ts)
    // under the emperors a patrician goes from quaestor to praetor, and a tribune need not be aedile too
    if (office === 'aedile' && ladder(s).plebeianAlso && (isPatrician(s, pc) || hasHeld(pc, 'tribune_plebs') || pc.currentOffice === 'tribune_plebs')) continue;
    const n = wait(office);
    if (n === undefined) continue; // what must be held first is the rung before it
    const why = eligibility(s, pc, office, addYears(pollYear(s), n)).reasons;
    if (why.some((x) => /^A young man's office/.test(x))) { shut = true; continue; }
    if (shut && why.some((x) => /^Requires/.test(x))) continue;
    // a man with no office yet may be a military tribune first, years before he is old enough for quaestor
    if (top < 0 && !hasHeld(pc, 'military_tribune') && pc.currentOffice !== 'military_tribune') {
      const m = wait('military_tribune');
      if (m !== undefined && m < n && eligibility(s, pc, 'military_tribune', addYears(pollYear(s), m)).ok) return { office: 'military_tribune', year: addYears(pollYear(s), m) };
    }
    return { office, year: addYears(pollYear(s), n) };
  }
  return undefined;
}
function CursusRibbon({ s }: { s: GameState }) {
  const pc = player(s);
  if (pc.offices.some((o) => o.office === 'princeps') || s.princepsId === s.playerId) return null;
  if (isFreedman(s)) return null; // no rung is his, and the list above has said so
  // the first election year in which the age law no longer bars him (the scan stops after forty years)
  const standsIn = (o: string): number | undefined => {
    for (let n = 0; n <= 40; n++) {
      const y = addYears(s.year, n);
      if (!eligibility(s, pc, o, y).reasons.some((x) => x.startsWith('Minimum age'))) return y;
    }
    return undefined;
  };
  const won = electedTo(s);
  const steps = rungsNow(s).map((o) => {
    const held = pc.offices.filter((x) => x.office === o).map((x) => x.year);
    if (pc.currentOffice === o) return { o, cls: 'now', note: `holding it now${held.length > 1 ? ` (and ${held.slice(0, -1).map(yearLabel).join(', ')})` : ''}` };
    if (held.length) return { o, cls: 'done', note: held.map(yearLabel).join(', ') };
    if (won === o) return { o, cls: 'open', note: `elected: you take office in ${entersIn(s)}` };
    const el = eligibility(s, pc, o);
    if (won) return { o, cls: '', note: '' };
    if (el.ok) return { o, cls: 'open', note: declareClosed(s) ? 'you may stand next year' : `you may stand this year: ${Math.round(winChance(s, o) * 100)}% as things are` };
    const y = standsIn(o);
    const aged = y !== undefined && y !== s.year && !listed(s, o) && !threeHold(s);
    return { o, cls: '', note: aged ? `from ${yearLabel(y!)}` : el.reasons[0]?.replace(/\.$/, '') ?? '' };
  });
  // one reason that shuts every rung is said once
  const same = steps.every((x) => !x.cls && x.note && x.note === steps[0].note) ? steps[0].note : '';
  const foe = nemesisHead(s);
  const foeTop = foe ? [...foe.offices].filter((x) => OFFICES[x.office]).sort((a, b) => (OFFICES[b.office].rank ?? 0) - (OFFICES[a.office].rank ?? 0) || b.year - a.year)[0] : undefined;
  return (
    <div class="cursus" aria-label="Your course of honours">
      {same ? <p class="small" style={{ margin: 0 }}>{same}.</p> : steps.map((x) => (
        <div class={`step ${x.cls}`} key={x.o} data-tip={rung(s, 'office', OFFICES[x.o]).desc}>
          <b>{x.cls === 'done' ? '✓ ' : x.cls === 'now' ? '★ ' : ''}{OFFICES[x.o].name}</b>
          <span>{x.note}</span>
        </div>
      ))}
      {foe && !nemesis(s) && <div class="rival">The {gentes(s.families[foe.familyId]?.nomen ?? foe.nomen)} are your enemies. Their head is {shortName(foe)}: {foeLine(foe, foeTop)}.</div>}
    </div>
  );
}

const cap = (t: string) => t.replace(/^./, (c) => c.toUpperCase());

/** The page a line of advice sends him to, as the line names it: the first name of a page in it is a link there. */
const GOAL_PAGES: [RegExp, Tab][] = [[/Career page|\(Career\)/, 'career'], [/Senate page/, 'senate'], [/Family page/, 'family'], [/Estates tab/, 'estates'], [/Decisions(?: tab)?/, 'decisions'], [/\bActions\b/, 'actions']];
export function goalLink(text: string): { at: number; words: string; tab: Tab } | undefined {
  return GOAL_PAGES.map(([re, tab]) => { const m = re.exec(text); return m ? { at: m.index, words: m[0], tab } : undefined; }).filter((x) => !!x).sort((a, b) => a.at - b.at)[0];
}
/** One line of advice as short as it can be: what to do, any chance in it, and the page it is done on. The rest is on pointing. */
export function goalShort(text: string): string {
  const all = sentences(text), cutAt = /^((?:\S+ ){3,}?\S+)(?:: | — ).{30,}$/.exec(all[0]);
  const out = [cutAt && !goalLink(cutAt[0]) ? `${cutAt[1]}.` : all[0], ...all.slice(1).filter((x) => /\d%/.test(x)).map((x) => cap(x.replace(/^.*?(Win chance)/, '$1')))].join(' ');
  const l = goalLink(text);
  return l && !goalLink(out) ? `${out.replace(/\.$/, '')} (${l.words}).` : out;
}
function Goal({ text }: { text: string }) {
  const l = goalLink(text);
  if (!l) return <>{text}</>;
  // the bracket or stop beside the link stays with it at a line's end
  const before = text.slice(0, l.at), after = text.slice(l.at + l.words.length), open = before.endsWith('(') ? '(' : '', shut = /^[).,;:]*/.exec(after)![0];
  return <>{before.slice(0, before.length - open.length)}<span class="keep">{open}<button class="linkish" onClick={() => store.setTab(l.tab)}>{l.words}</button>{shut}</span>{after.slice(shut.length)}</>;
}

/** One line of how he stands: what it is called and what is said of it; the figure on pointing, or beside it where figures were asked for. */
function Said({ name, latin, word, n, tip, ill, link }: { name: string; latin?: string; word: string; n: string; tip: string; ill?: boolean; link?: () => void }) {
  return (
    <div class={`said ${ill ? 'ill' : ''}`} data-tip={`${name}: ${n}. ${tip}`}>
      <dt>{name}{latin && <i> {latin}</i>}</dt>
      <dd>{link ? <button class="as-name" onClick={link}>{word}</button> : word}{store.prefs.effects === 'figures' ? <b>{n}</b> : <span class="sr-only"> ({n})</span>}</dd>
    </div>
  );
}

/** What is most pressing, in a few plain lines; the rest a click away. */
const SHOWN_GOALS = 1; // the one thing that presses (R904); the rest are a press away
function Next({ s }: { s: GameState }) {
  const long = store.prefs.longTellings, goals = nextGoals(s), [all, setAll] = useState(false), more = goals.length - SHOWN_GOALS;
  return (
    <div class="ov-next">
      <h3>What next?</h3>
      {doorsNow(s).slice(0, 2).map((o) => <p key={o.door.id}>{o.door.news}. <button class="as-text" onClick={() => store.showPerson(o.man.id)}>{o.why ? `Win over ${shortName(o.man)}` : o.door.name}</button> ({o.left === 1 ? 'the last month' : `${o.left} months`}).</p>)}
      {goals.slice(0, all ? undefined : SHOWN_GOALS).map((g, i) => <p key={i} data-tip={!long && goalShort(g) !== g ? g : undefined}><Goal text={long ? g : goalShort(g)} /></p>)}
      {more > 0 && <button class="curia-do" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Only what presses' : more === 1 ? 'And one thing more' : `And ${['', '', 'two', 'three', 'four', 'five'][more] ?? more} things more`}</button>}
    </div>
  );
}

/** The man's own page: his hall and those who stand round him in it, his face, who he is, what he wants, what is next, what
 *  he is good for and how he stands. */
export function Overview({ s }: { s: GameState }) {
  const pc = player(s);
  const p = s.player;
  const fam = s.families[s.playerFamilyId];
  const r = rankOf(s, pc);
  const heir = currentHeir(s);
  const vow = vowLine(s), empire = imperialNames(s), w = s.world, years = age(s, pc);
  const title = pc.currentOffice ? OFFICES[pc.currentOffice].name : cap(standingTitle(s, pc));
  return (
    <div>
      <PetitioBoard s={s} />
      {onStreet(s) ? <Street s={s} /> : <><Hall s={s} /><Folk s={s} /></>}
      <div class="ov-under"><div>
      <HonosCount s={s} />
      <RoadBox s={s} />
      <Certamen s={s} />
      <TentBoard s={s} />
      <Place s={s} />
      <Owed s={s} />
      <OldGeneral s={s} />
      <Plebs s={s} />
      <Cella s={s} />
      <Exul s={s} />
      {(s.player.soldier || s.player.aide) && <Bouts s={s} />}
      <div class="ov-head">
        <HallFace s={s} />
        <div class="ov-who">
          <h2>{fullName(pc)}</h2>
          <div class="ov-title">{title}</div>
          <div>{isWard(s) ? <>A boy <span class="latin">Puer</span></> : <>{ranksOf(s)[r].name}{ranksOf(s)[r].latin !== ranksOf(s)[r].name && <> <span class="latin">{ranksOf(s)[r].latin}</span></>}</>}, aged {years}, {fam.patrician ? 'patrician' : 'plebeian'}, of the {gentes(fam.nomen)}</div>
          <div class="muted">{p.generation === 1 && s.sflags.background === 'nobilis' && !pc.offices.length ? 'Grandson of a consul. ' : ''}Generation {p.generation} of the house{isWard(s) && !heir ? '' : <>. Heir: {heir ? <Who s={s} p={heir} /> : 'none yet'}</>}</div>
          {p.deeds && tallyOf(p.deeds) && <div class="muted">In the line: {tallyOf(p.deeds)}{namesOf(s).length ? <>. The men call you <b>{namesOf(s).map((n) => n.name).join(' and ')}</b></> : null}</div>}
          <Schooling s={s} brief />
          <Traits p={pc} />
          <RoundHim s={s} />
        </div>
      </div>
      <div class="ov-mind">
        {vow && <div class="ov-want"><h3>What you want</h3><p class="ov-vow">{vow.head}</p><Wish s={s} /><p class="small muted ov-vow-state">{vow.state}{vow.settle}</p></div>}
        <Next s={s} />
      </div>
      {!p.soldier && !isWard(s) && <CursusRibbon s={s} />}
      <Fold id="stands" name="What you are good for, and how you stand" note={pc.health < 35 ? healthWord(pc.health) : p.stress > 70 ? stressWord(p.stress) : w.plebUnrest > 50 ? unrestWord(w.plebUnrest) : w.stability <= 33 ? stabilityWord(w.stability) : ''}><div class="ov-stands">
        <section>
          <h3>What you are good for</h3>
          <dl>
            {STAT_KEYS.map((k) => <Said key={k} name={STAT_NAMES[k]} latin={STAT_LATIN[k]} word={giftWord(k, stat(pc, k))} n={`${stat(pc, k)}`} tip={statTip(k)} />)}
            <Said name="Health" word={healthWord(pc.health)} n={`${Math.round(pc.health)}`} ill={pc.health < 35} tip={`Low health weakens you and can kill you. Rest restores it.${years >= 60 ? ` At ${years} it cannot rise above ${healthCeiling(s)}: the limit falls every year, and with each lasting infirmity.` : ''}`} />
            <Said name="Stress" word={stressWord(p.stress)} n={`${Math.round(p.stress)}`} ill={p.stress > 70} tip="Too much stress harms health, causes vices and costs action points. Rest, philosophy, banquets reduce it." />
          </dl>
        </section>
        <section>
          <h3>How you stand</h3>
          <dl>
            <Said name="Dignitas" word={dignitasWord(pc.dignitas)} n={`${pc.dignitas}`} tip="Your accumulated prestige. Wins elections and debates. Fades slowly above what your offices guarantee." />
            <Said name="Popularity" word={popularityWord(p.popularity)} n={`${Math.round(p.popularity)}`} tip="The favour of the common people. Decays toward a baseline." />
            <Said name="Influence" word={influenceWord(p.influence, influenceCap(s))} n={p.influence > influenceCap(s) ? `${Math.floor(p.influence)}, above the ${influenceCap(s)} you can keep` : `${Math.floor(p.influence)} of ${influenceCap(s)}`} tip="Political capital: spent on lobbying, laws and favours. Earned from office, clients, rank. The second figure is the most a man of your rank can hold." />
            <Said name="Clients" word={clientsWord(p.clients)} n={`${p.clients}`} tip="Clients greet you each morning, vote as you ask and give you influence." />
            {(['optimates', 'moderates', 'populares'] as const).map((f) => <Said key={f} name={factionName(s, f)} word={sideWord(p.standing[f])} n={signed(p.standing[f])} ill={p.standing[f] <= -25} tip="How this side of the Senate looks on you, from −100 to +100." />)}
          </dl>
        </section>
        <section class="ov-state">
          <h3>{ERA_NAMES[s.era]}</h3>
          <dl>
            <Said name="Stability" word={stabilityWord(w.stability)} n={`${Math.round(w.stability)}`} ill={w.stability <= 33} tip={`Trending toward ${Math.round(stabilityTarget(s))}. ${empire ? 'A restless empire loosens Caesar\'s hold on the throne, and the legions look for an emperor of their own.' : 'Below 33 the Republic enters crisis; civil war becomes possible.'}`} />
            <Said name="Plebeian unrest" word={unrestWord(w.plebUnrest)} n={`${Math.round(w.plebUnrest)}`} ill={w.plebUnrest > 50} tip="How near the common people are to a riot." />
            <Said name="Grain supply" word={grainWord(w.grain)} n={`${Math.round(w.grain)}`} ill={w.grain <= 33} tip="What stands in the granaries of the city." />
          </dl>
          <p class="small">Treasury <b>{w.treasury < 0 ? '−' : ''}{stateCoins(Math.abs(w.treasury))}</b>. {w.wars.length ? <><b>{w.wars.length}</b> {w.wars.length === 1 ? 'war' : 'wars'}</> : westTroubles(s).length ? westTroubles(s).map((x) => x.line.replace(/\.$/, '')).join('. ') : 'Peace'}. <b>{s.laws.length}</b> {s.laws.length === 1 ? 'law' : 'laws'} in force. <button class="curia-do" onClick={() => store.setTab('republic')}>{empire ? 'The Empire' : 'The Republic'}</button></p>
        </section>
      </div></Fold>
      <Fold id="talk" name="What is still open, and the talk of the Forum" note=""><div class="ov-pair">
        <Threads s={s} />
        <ForumTalk s={s} />
      </div></Fold>
      <Contemporaries s={s} />
      {!(onStreet(s) && p.generation === 1) && <Fold id="legacy" name="Legacy of the house" note={`score ${legacyScore(s).toLocaleString()}, ${p.triumphs === 1 ? '1 triumph' : `${p.triumphs || 'no'} triumphs`}`}><div class="card">
        <div class="small muted">Prestige of the house: {Math.round(fam.prestige)} · Triumphs: {p.triumphs} · Laws carried: {s.stats.lawsPassed} · Elections won/lost: {s.stats.electionsWon}/{s.stats.electionsLost}</div>
        <HouseAmbitions s={s} />
        <Honours s={s} />
        <InTheLine s={s} brief />
        {(p.decorations?.length ?? 0) > 0 && (
          <div class="small decorations" style={{ marginTop: 6 }}>
            <b>Decorations for valour:</b> {p.decorations!.map((d) => <span key={d} class="tag gold" data-tip={DECORATIONS[d]?.desc}>{DECORATIONS[d]?.name}</span>)} <span class="muted">(+{Math.min(8, p.decorations!.length * 2)} in every election)</span>
          </div>
        )}
        {p.houseHistory.length > 0 && (
          <ul class="small" style={{ margin: '6px 0 0', paddingLeft: 18 }}>
            {p.houseHistory.slice(-8).reverse().map((h, i) => <li key={i}>{h}</li>)}
          </ul>
        )}
      </div></Fold>}
      <div class="card mobile-log"><MonthLog s={s} /></div>
      </div><aside class="ov-side"><Rail s={s} /></aside></div>
    </div>
  );
}

/** The honours of the house, grouped by the part of the game they belong to: won ones first in each group, hidden ones
 *  shown as "???" until won. The summary line names the three most recently won. */
function Honours({ s }: { s: GameState }) {
  const won = new Set(s.player.achievements);
  const got = [...won].map((id) => ACHIEVEMENT_BY_ID[id]).filter((a): a is AchievementDef => !!a);
  return (
    <details class="small" style={{ marginTop: 6 }}>
      <summary>Honours of the house: <b>{got.length}</b> of {ACHIEVEMENTS.length}{got.length ? ` — ${got.slice(-3).map((a) => a.name).join(', ')}` : ''}</summary>
      <div class="honours">
        {ACHIEVEMENT_SEGMENTS.map((g) => {
          const all = ACHIEVEMENTS.filter((a) => a.segment === g.id);
          if (!all.length) return null;
          const mine = all.filter((a) => won.has(a.id));
          return (
            <div key={g.id} class="honours-group">
              <div class="honours-head">{g.name} <span class="honours-count">{mine.length}/{all.length}</span></div>
              <ul>
                {mine.map((a) => <li key={a.id} class="honour-won">★ <b>{a.name}</b> — {a.desc}</li>)}
                {all.filter((a) => !won.has(a.id)).map((a) => (a.hidden
                  ? <li key={a.id} class="muted">☆ <b>???</b> — A hidden honour, revealed when won.</li>
                  : <li key={a.id} class="muted">☆ <b>{a.name}</b> — {a.desc}</li>))}
              </ul>
            </div>
          );
        })}
      </div>
    </details>
  );
}

function HouseAmbitions({ s }: { s: GameState }) {
  const e = houseExpectation(s);
  const foe = nemesis(s);
  const head = nemesisHead(s);
  const a = age(s, player(s));
  return (
    <div class="grid2" style={{ marginTop: 8 }}>
      {e && (
        <div class="small" data-tip={e.why}>
          <b>The ancestors expect:</b> {e.met ? 'nothing more — you have surpassed them all.' : `${OFFICES[e.office].name} by age ${e.byAge}`}{' '}
          {!e.met && <span class={a > e.byAge ? 'tag red' : a > e.byAge - 4 ? 'tag gold' : 'tag green'}>{a > e.byAge ? 'overdue' : a > e.byAge - 4 ? 'not long left' : 'in good time'}</span>}
          <div class="muted">{e.why}</div>
        </div>
      )}
      <div class="small">
        <b>Blood feud:</b> {foe ? <><span class="bad">the {gentes(foe.nomen)}</span>{head ? `, led by ${shortName(head)}` : ''} (relation {signed(Math.round(foe.relation))}). They scheme against you; reconcile or dig for dirt (Actions).</> : <span class="muted">none. A house that comes to hate you (relation below −30) may swear a feud.</span>}
      </div>
    </div>
  );
}

function statTip(k: string): string {
  return {
    oratory: 'Speeches, trials, elections, Senate debate.',
    martial: 'Battles, military command, personal courage.',
    intrigue: 'Informants, scheming, invective, uncovering plots.',
    stewardship: 'Income, managing estates, how many properties you can run, governing.',
    learning: 'Religion, philosophy, self-control, priesthoods.',
  }[k] ?? '';
}

/** What a young man in a general's tent is there for (engine/tabernaculum.ts, R876). */
function tentGoals(s: GameState): string[] {
  const n = armyName(s), boy = isWard(s);
  return [`You are ${aideWord(s)} in ${provinceNameIn(s.player.aide!.province, s.year)}. Do Something for Him, once a month: the army has your name at ${n} of 100. ${s.flags.tab_offer && !boy ? 'He has a post for you whenever you ask for it.' : n < NAME_IS.charge && !s.flags.tab_did_munus ? `At ${NAME_IS.charge} you are given a charge of your own, and from ${NAME_IS.ask} you may ask for a real post.` : boy ? `At ${NAME_IS.offer}, from ${TENT_AGE.toga} years old, he gives you your toga himself, and after that you may have a real post.` : n < NAME_IS.ask ? `From ${NAME_IS.ask} you may ask for a real post.` : 'You may ask him now for a real post; the higher it stands, the likelier he is to say yes.'}`];
}
export function nextGoals(s: GameState): string[] {
  const pc = player(s);
  const out: string[] = [];
  const a = age(s, pc);
  const p = s.player;
  if (s.pending.length) out.push('An event awaits your decision.');
  if (boyPrinceps(s)) { out.push(...puerGoals(s)); return out; } // the boy on the throne is no ordinary ward (engine/puerAugustus.ts)
  if (p.aide) out.push(...tentGoals(s));
  if (isWard(s) && p.aide) { out.push(`You come of age at ${TOGA_AGE}, in March. There is nobody to give you a toga here but the general.`); return out; }
  if (isWard(s)) {
    const street = streetGoal(s); if (street) out.push(street);
    if (a < 3) out.push('You are still a baby. Rest, and grow.');
    else {
      if (orphanBoy(s) && a >= 7 && !payerOf(s) && !s.flags.solAsked) out.push(`Be noticed: Actions: Make Yourself Stand Out, once a month. At ${SEEN.asks} of 100 somebody of rank asks who you are, and he may pay for your schooling. You have ${s.flags.solSeen ?? 0}.`);
      const unpaid = orphanBoy(s) && !schoolPaid(s, 'letters') && p.money < COURSES.letters.fee * COURSES.letters.months;
      if (!studied(s, 'letters') && !p.schooling) out.push(unpaid && a >= 7 ? `Letters costs ${COURSES.letters.fee} denarii a month, for ${COURSES.letters.months} months, and nobody pays it for you yet. Earn a Few Coins, or find somebody who will.` : a < 5 ? 'Listen to your nurse\'s stories and play in the atrium. A quick child (learning 5+) may start Letters at 5; everyone else at 7.' : 'Learn to read: Actions: Self & Household, Enrol in a Course (Letters).');
      else if (p.schooling) out.push(`Go to school: Attend Your Course (${COURSES[p.schooling.course].name}).`);
      if (orphanBoy(s) && a >= TENT_AGE.orphan) out.push('You need not wait to be a man: a general will take a boy of twelve to hold his horse, if there is nobody at home to mind. Actions: Join a General’s Staff.');
      if (a >= 5 && (p.friends?.length ?? 0) < MAX_FRIENDS) out.push(`Make friends of the boys of good houses (Play with Other Boys): they will canvass for you as men. ${p.friends?.length ?? 0}/${MAX_FRIENDS}.`);
      if (studied(s, 'letters') && a >= 7 && !s.flags.guardianFound && !orphanBoy(s)) out.push('Look into the accounts: a guardian may be helping himself to your estate.');
      if (a >= 12 && !isProdigy(s)) out.push('A prodigy (Grammar done, learning or oratory 9+) may take the toga early, at 14 or 15.');
      else if (isProdigy(s) && a >= 14) out.push('You are a prodigy: Decisions: Take the Toga Early.');
    }
    out.push(`You come of age at ${TOGA_AGE}, in March. ${orphanBoy(s) ? 'There is no estate waiting for you: what you have then is what you have earned.' : 'Until then your guardian runs the estate.'}`);
    return out;
  }
  if (p.trial) out.push(`Your trial ${trialIs(s)}: use "Prepare Your Case" (${p.trial.prepared}/3).`);
  if (p.command) out.push(`You govern ${provinceNameIn(p.command.province, s.year)}. ${p.command.war ? 'Advance, keep the army fed, besiege his strongholds or seek battle — a victory may earn you a triumph.' : 'Hold the assizes, build, govern justly — or squeeze the province.'}`);
  if (p.soldier) {
    const sol = p.soldier;
    const block = promotionBlock(s);
    out.push(`You serve as ${rankIn(sol).name} in ${provinceNameIn(sol.province, s.year)}. ${sol.rank < 5 ? `Next rank: ${rankIn(sol, sol.rank + 1).name}${block ? ` (${block.replace(/\.$/, '')})` : ' (due soon)'}. ` : ''}Use The ${inCohort(s) ? 'Cohort' : 'Legion'} actions${p.soldier.tent ? '.' : '; when you fight, holding the line is always safe.'}`);
  }
  if (s.flags.peregrinus) out.push(p.soldier
    ? (p.soldier.unit === 'auxilia' ? 'You are not a Roman citizen. Six campaigns earn the citizenship, or twenty-five years; a centurion\'s staff earns it sooner, and a crown for valour may.' : 'You are not a Roman citizen. Four campaigns as a centurion earn it; a crown for valour may; so might a law, or a war.')
    : 'You are not a Roman citizen, so you cannot stand for office. Petition for the citizenship (Actions, Self) with a great patron behind you.');
  if (p.staffPost) out.push(`You serve abroad as ${p.staffPost.role === 'tribune' ? 'military tribune' : p.staffPost.role === 'legate' ? staffWord(s, 'legate') : p.staffPost.role} in ${provinceNameIn(p.staffPost.province, s.year)}. Serve the governor, ride the frontier, court the provincials, write home; you return in ${monthsFor(s.year)[entryMonth(addYears(p.staffPost.untilYear, 1))]}.`);
  if (inExileCamp(s)) out.push(`You left Rome for the war of your own will${s.flags.exileUntil !== undefined ? `, and will not be home before ${yearLabel(s.flags.exileUntil)} unless it is decided sooner` : ''}: no office, no Senate, no Forum until then. The Decisions tab has what a man may still settle from a camp.`);
  else if (pc.exiled) out.push(s.flags.refugeStay
    ? 'You have refused the recall and live out your life abroad: no office, no Senate, no Forum. Your house goes on, and a change of heart is still in the Decisions tab.'
    : s.flags.withdrawn ? `You have left Rome of your own will${s.flags.exileUntil !== undefined ? ` until ${yearLabel(s.flags.exileUntil)}` : ''}: no office, no Senate, no Forum until you are home.`
    : `You are in exile${s.flags.exileUntil !== undefined ? ` until ${yearLabel(s.flags.exileUntil)} at the earliest` : ''}: no office, no Senate, no Forum. What you can do here, and ask of Rome, is above; your letters for a recall are in the Decisions tab.`);
  const caesar = onThrone(s); // nothing here is advice for a man with an election before him
  // the road leads upward: an office below the highest you have held is not advice (a former aedile does not need the military tribunate)
  const rung = (o: string) => ELECTED_OFFICES.indexOf(o);
  const top = Math.min(...ELECTED_OFFICES.filter((o) => hasHeld(pc, o)).map(rung), 99);
  const onward = (o: string) => rung(o) <= top || (!hasHeld(pc, o) && o !== 'military_tribune' && top > rung('aedile'));
  const curb = s.laws.find((l) => l.id === 'lex_tribunicia_limit');
  if (curb && (lastHeld(pc, 'tribune_plebs') ?? -9999) >= curb.enactedYear) out.push('As a former tribune you are barred from every higher office by the Lex de Tribunicia Potestate: your road through the magistracies is closed unless the law is repealed. Influence, wealth, the courts, your heirs and the Decisions tab are still open to you.');
  const curbBites = !!curb && !hasHeld(pc, 'tribune_plebs');
  if (p.candidacy?.office === 'tribune_plebs' && curbBites) out.push('Under the Lex de Tribunicia Potestate a former tribune is barred from every higher office. If you mean to rise, withdraw your candidacy on the Career page before the election.');
  const elect = electedTo(s);
  if (elect && !p.candidacy) out.push(`You were elected ${OFFICES[elect]?.name ?? elect} and take office in ${entersIn(s)}.`);
  const placeLine = praeturaLine(s) ?? tresviriLine(s);
  if (placeLine) out.push(placeLine);
  if (p.candidacy) out.push(`You are standing for ${OFFICES[p.candidacy.office].name}. Election in ${monthsFor(s.year)[pollMonth(s)]} — canvass, win endorsements, maybe spread some silver. Win chance ≈ ${pct(p.candidacy.play?.day ? dayChance(s) : winChance(s, p.candidacy.office))}.`);
  else if (caesar) { /* he gives the offices */ } else if (declaring(s) && !pc.exiled && !p.command) {
    // the tribunate under Sulla's law closes the road: never suggest it to a man who means to rise
    const el = ELECTED_OFFICES.filter((o) => eligibility(s, pc, o).ok && !(o === 'tribune_plebs' && curbBites) && onward(o));
    if (el.length && !(age(s, pc) < 25 && netWorth(s) < 20_000)) // the late age lets a boy of sixteen stand; nobody tells a poor one to (R831)
      out.push(`You may declare candidacy for ${el.map((o) => OFFICES[o].name).join(', ')} (Career page) before ${monthsFor(s.year)[pollMonth(s)]}.`);
  } else if (!pc.exiled && !p.command && !elect && !isCaptive(s)) {
    const next = ELECTED_OFFICES.filter((o) => eligibility(s, pc, o, declareClosed(s) ? addYears(pollYear(s), 1) : pollYear(s)).ok && !(o === 'tribune_plebs' && curbBites) && onward(o));
    if (next.length) out.push(`${declareClosed(s) ? 'Next year' : 'At the next elections'} you may stand for ${next.map((o) => OFFICES[o].name).join(', ')}. Declare on the Career page between ${declareMonths(s).map((m) => monthsFor(s.year)[m]).join(' and ')}; build dignitas and clients meanwhile.`);
  }
  // the man of the street under the emperors has a ladder of his own, and no other he can climb (engine/humiles.ts)
  const street = libertusRung(s) ?? humbleRung(s);
  if (street) out.push(street);
  // nothing to stand for yet: say what the next rung is and when
  else if (!caesar && !p.soldier && !p.candidacy && !elect && !pc.exiled && !isCaptive(s) && !out.some((x) => x.startsWith('You may declare') || x.startsWith('Next year you may'))) {
    const step = nextOffice(s); // the Career page says the same office and the same year
    const n = step ? yearsBetween(s.year, step.year) : 0;
    if (step && n > 0) out.push(`Your next rung is ${OFFICES[step.office].name}: you may stand in ${yearLabel(step.year)}, ${n === 1 ? 'next year' : `${n} years from now`}.`);
  }
  if (pc.senator && s.senate.motion && p.inRome) out.push(s.senate.motion.route === 'senate' ? `The Senate is debating "${s.senate.motion.title}". Speak and vote on the Senate page.` : `"${s.senate.motion.title}" goes to the people at the end of the month. The Senate page says how the tribes stand.`);
  if (!pc.spouseId && a >= 18 && !isFreedman(s)) out.push('You are unmarried. A good marriage brings a dowry, an alliance and heirs (Family page).');
  if (pc.spouseId && !currentHeir(s) && !pc.childrenIds.some((id) => s.people[id]?.alive && s.people[id].gender === 'm') && a > 30) out.push('You have no living son. Without an heir your house will die with you — ' + (isFreedman(s) ? 'the law gives your patron a part of what you leave, too.' : 'consider adoption.'));
  if (isCaptive(s) || p.soldier || p.aide) { /* the legion is your school, and a prison is none */ } else if (isFreedman(s) || caesar || s.flags.peregrinus) { /* his ladder is libertusRung; Caesar's has no more rungs */ } else if (a < 20 && !patron(s) && !Object.keys(followedOf(s)).length) out.push(`A young man learns from an old one: Follow a Great Man${a >= 17 ? ', or Join a General’s Staff,' : ''} is under Actions, in Society.`);
  else if (a < quaestorAge(s) && !caesar && !street && !hasHeld(pc, 'quaestor') && !placeLine) out.push(`Build your name for the quaestorship${eligibility(s, pc, 'quaestor', s.year).ok || eligibility(s, pc, 'quaestor', s.year + 1).ok ? '' : ladder(s).floor ? ', which men seek at about ' + quaestorAge(s) : ` at ${quaestorAge(s)}`}: plead cases (oratory, clients), study, ${hasHeld(pc, 'military_tribune') ? 'and keep your patrons close' : imperialTribunes(s) ? 'and ask for a tribune\'s commission among the imperial posts (Career)' : 'and stand for military tribune (Career)'}.`);
  // a house ends without grandchildren: name the eldest son (25) or daughter (20) nobody has married off
  const single = p.soldier || pc.exiled ? undefined : pc.childrenIds.map((id) => s.people[id]).filter((k) => k?.alive && !k.exiled && !k.spouseId && k.familyId === pc.familyId && age(s, k) >= (k.gender === 'm' ? 25 : 20) && k.vestal === undefined && !k.betrothedTo)
    .sort((x, y) => (x.gender === y.gender ? x.birthYear - y.birthYear : x.gender === 'm' ? -1 : 1))[0];
  if (single) out.push(`Your ${single.gender === 'm' ? 'son' : 'daughter'} ${shortName(single)} is ${age(s, single)} and unmarried. Arrange a match on the Family page${single.gender === 'm' ? ': a house without grandsons ends with its sons' : ''}.`);
  const exp = houseExpectation(s);
  if (exp && !caesar && !exp.met && a >= exp.byAge - 6 && (a <= exp.byAge || nextOffice(s))) out.push(`Your house expects you to be ${OFFICES[exp.office].name} by ${exp.byAge}${a > exp.byAge ? ' — you are overdue' : ''}.`);
  const foe = nemesis(s);
  if (foe) out.push(caesar ? `The ${gentes(foe.nomen)} have hated your house since before you were Caesar. They bow lower than anyone.` : `You are in a blood feud with the ${gentes(foe.nomen)}. Expect sabotage at elections and in the Senate.`);
  if (p.stress > 70) out.push('Your stress is dangerously high. Rest in the country.');
  if (p.money < 0) out.unshift(caesar ? 'The privy purse is overdrawn. The Estates tab shows what comes in and what goes out.' : 'You are in debt! Sell property or cut costs before creditors act: the Estates tab shows your income and upkeep.');
  if (pc.currentOffice && OFFICES[pc.currentOffice]?.canPropose) out.push('Your office lets you propose laws (Actions: Propose a Law).');
  if (s.era === 'crisis' && p.command?.legions) out.push('The Republic is in crisis, and you have legions... ');
  if (!isWard(s) && !caesar) out.unshift(...purseLines(s));
  if (isCaptive(s)) return ['You are a prisoner. Somebody at home may pay for you; until then, what you make ready each month adds to the odds of getting out yourself.'];
  if (!out.length) out.push(s.princepsId === s.playerId ? 'Rome is quiet. Keep the legions paid, the grain coming and your heir known to both.' : 'Strengthen your house: invest in estates, cultivate allies, and prepare for the next election.');
  return out.slice(0, 6);
}

// ————————————————— Actions —————————————————
const CATS: { id: ActionCategory; name: string; latin: string }[] = [
  { id: 'boyhood', name: 'Boyhood', latin: 'Pueritia' },
  { id: 'camp', name: 'The Legion', latin: 'Castra' },
  { id: 'office', name: 'Duties of Office', latin: 'Officia' },
  { id: 'command', name: 'Command', latin: 'Imperium' },
  { id: 'politics', name: 'Politics', latin: 'Res Publica' },
  { id: 'law', name: 'The Courts', latin: 'Iudicia' },
  { id: 'social', name: 'Society', latin: 'Amicitia' },
  { id: 'religion', name: 'The Gods', latin: 'Religio' },
  { id: 'trade', name: 'Trade & Business', latin: 'Negotium' },
  { id: 'self', name: 'Self & Household', latin: 'Otium' },
];

// What the player did each month (UI memory only, not saved), for "Repeat last month".
const done: { mk: string; id: string; arg?: string }[] = [];
const monthKey = (s: GameState, back = 0) => { const m = s.year * 12 + s.month - back; return `${s.seed}:${m}`; };
const lastMonth = (s: GameState) => done.filter((d) => d.mk === monthKey(s, 1));

/** `from`: the row it was taken from, on the page of actions; the answer is then read there. */
export function runAction(s: GameState, a: ActionDef, arg?: string, from?: { list: string; at: number }, push = 0) {
  // a candidate's one great speech from the Rostra is given, bench by bench, unless he wants it settled (ui/oratio.tsx)
  if (a.id === 'speech_rostra' && plays('speech') && !actionBlocked(s, a) && openContio(s)) { s.player.actionsLeft -= apOf(s, a); store.commit(); return; }
  if (a.id === 'palus_bout' && startBout(s)) { play('choose'); store.commit(); return; } // ...and so are the wooden swords (ui/palus.tsx)
  if (a.id === 'go_races' && toCircus(s)) return; // the races are played (ui/circusGame.tsx)
  const before = s.player.actionsLeft;
  let text = performAction(s, a.id, arg, push);
  if (a.id === 'go_races') text = [settleTold(s), text].filter(Boolean).join(' '); // ...or told out at once
  if (s.player.actionsLeft < before) { done.push({ mk: monthKey(s), id: a.id, arg }); if (done.length > 40) done.splice(0, done.length - 40); }
  if (a.id === 'great_work' && s.player.opus && !s.player.opus.site) { store.opus = true; store.commit(); return; } // the page is the answer (ui/opusGame.tsx)
  // what you did opens a talk: the talk is the answer, and the line about the month stays in the log
  // a talk follows it: the scene comes first, and what the hour was worth is read when the talk is over
  const late = s.pending.some((e) => EVENTS[e.eventId]?.goesOn), title = actionName(s, a);
  if (a.id === 'near_talk' && s.pending[0]?.eventId === 'sessio') { store.commit(); return; } // the scene tells it, and what it was worth, at its end
  if (from) store.answerIn({ id: a.id, title, text, ...(arg !== undefined ? { arg } : {}), ...(arg && s.people[arg] ? { who: arg } : {}), ...from }, late); else if (late) store.after(title, text); else store.report(title, text);
  store.commit();
}

/** Do again what you did last month, as far as it is still open; one report for all of it. */
function repeatLastMonth(s: GameState) {
  const parts: string[] = [];
  for (const d of lastMonth(s)) {
    if (s.player.actionsLeft <= 0 || s.pending.length) break;
    const a = ACTIONS.find((x) => x.id === d.id);
    if (!a || !actionShown(s, a) || uiBlocked(s, a)) { if (a) parts.push(`${actionName(s, a)}: not open this month.`); continue; }
    if (a.arg && !a.arg.options(s).some((o) => o.value === d.arg && !o.disabled)) { parts.push(`${actionName(s, a)}: that choice is not open this month.`); continue; }
    const before = s.player.actionsLeft;
    const text = performAction(s, a.id, d.arg);
    if (s.player.actionsLeft < before) done.push({ mk: monthKey(s), id: a.id, arg: d.arg });
    parts.push(`${actionName(s, a)}: ${text}`);
  }
  store.answerIn({ id: '', title: 'Last month again', text: parts.join('\n\n') || 'Nothing from last month can be done again now.', list: 'best', at: 0 });
  store.commit();
}

function RepeatButton({ s }: { s: GameState }) {
  const last = lastMonth(s).filter((d) => { const a = ACTIONS.find((x) => x.id === d.id); return a && actionShown(s, a) && !uiBlocked(s, a); });
  if (!last.length || s.player.actionsLeft <= 0) return null;
  const names = last.map((d) => { const a = ACTIONS.find((x) => x.id === d.id); return a ? actionName(s, a) : d.id; });
  return <button class="btn small" data-tip={`Do again, in order: ${names.join(', ')}. Anything no longer open is skipped.`} onClick={() => repeatLastMonth(s)}>↻ Repeat last month</button>;
}

/** Blocked, or open with nothing to choose (every option disabled): the picker would be a dead end. */
export function uiBlocked(s: GameState, a: ActionDef): string | null {
  const why = actionBlocked(s, a);
  if (why || !a.arg) return why;
  const opts = a.arg.options(s);
  return opts.some((o) => !o.disabled) ? null : opts[0]?.disabled ?? 'Nothing to choose from now.';
}

/** The odds with 2, 4 and 6 points more in it, as far as he has them and they help (engine/puncta.ts, R888). */
function pushWays(s: GameState, a: ActionDef): number[] {
  if (!a.odds || (a.id === 'speech_rostra' && plays('speech'))) return [];
  const out: number[] = []; for (let i = 1; i <= MOST_PUSH && s.player.actionsLeft >= apOf(s, a) + i; i++) { const p = pushedOdds(s, a, undefined, i); if (p === undefined || p <= (out[i - 2] ?? 0)) break; out.push(p); } return out;
}
/** The details of an action, in a popover when its row is clicked. */
function ActionDetail({ s, a, onAct }: { s: GameState; a: ActionDef; onAct: (push: number) => void }) {
  const [push, setPush] = useState(0), ap = apOf(s, a), ways = pushWays(s, a);
  const why = uiBlocked(s, a);
  const cost = a.cost?.(s) ?? 0;
  const odds = (push && ways[push - 1]) || a.odds?.(s);
  return (
    <div class="decision-detail">
      <div class="decision-head"><b>{actionName(s, a)}</b><span class="act-takes">{ap + push ? nPoints(ap + push) : 'no points'}</span></div>
      <p class="small">{actionDesc(s, a)}</p>
      {!!a.gain?.(s) && <p class="small muted">{a.gain(s)}</p>}
      {why && <p class="small bad">✗ {why}</p>}
      {!why && ways.length > 0 && <div class="act-push" role="group" aria-label="How much you put into it">{[a.odds!(s) ?? 0, ...ways].map((p, i) => <button key={i} aria-pressed={push === i} class={push === i ? 'on' : ''} onClick={() => setPush(i)}>{nPoints(ap + i)}: {pct(p)}</button>)}</div>}
      <div class="decision-foot">
        <Always s={s} id={a.id} plain />
        {cost > 0 && <span class="tag gold">{coins(cost)} den.</span>}
        {odds !== undefined && !why && <span class={`tag ${oddsClass(odds)}`}>{pct(odds)} success</span>}
        <button class="btn small primary" style={{ marginLeft: 'auto' }} disabled={!!why} onClick={() => onAct(push)}>{a.arg && !(a.id === 'go_races' && s.plays) ? `${a.arg.label.replace(/[?…:]+$/, '')}…` : 'Do it'}</button>
      </div>
    </div>
  );
}

/** One line of the page of actions: what it is, why now (in "This month"), its cost and its odds. */
/** What a boy's press does at once: no window over it, and nobody to choose but where the choice is the thing (R887). */
const atOnce = (s: GameState, a: ActionDef): { arg?: string; who?: string } | undefined => {
  if (!isWard(s) || uiBlocked(s, a)) return undefined;
  if (!a.arg) return {};
  if (a.id === 'child_play') { const w = playWith(s); return w && { arg: w.value, who: w.name }; }
  const o = a.arg.options(s).filter((x) => !x.disabled); return o.length === 1 ? { arg: o[0].value } : undefined;
};
function ActionRow({ s, a, why, fresh, best, sel, pick }: { s: GameState; a: ActionDef; why?: string; fresh?: boolean; best?: boolean; sel: boolean; pick: (el: HTMLElement) => void }) {
  const shut = uiBlocked(s, a), cost = a.cost?.(s) ?? 0, odds = shut ? undefined : a.odds?.(s), once = atOnce(s, a);
  return (<div class="act-line">
    <button class={`act-row ${shut ? 'locked' : 'open'} ${sel ? 'active' : ''}`} data-id={a.id} data-best={best ? '1' : undefined} aria-expanded={once ? undefined : sel} data-card={`act:${a.id}`} onClick={(e) => pick(e.currentTarget as HTMLElement)}>
      <span class="act-name">{actionName(s, a)}{once?.who ? `: ${once.who}` : ''}{fresh && <i class="act-new">new</i>}</span>
      {why && <span class="act-why">{why}</span>}
      <span class="act-cost">{cost > 0 ? <>{coins(cost)}<i>{coins(cost) === '1\u2060' ? ' solidus' : ' den.'}</i></> : ''}</span>
      <span class={`act-odds ${odds === undefined ? '' : oddsClass(odds)}`}>{odds === undefined ? '' : pct(odds)}</span>
      <Takes days={apOf(s, a)} />
    </button>
    <Always s={s} id={a.id} />
  </div>);
}

/** A list of rows with the answer to the last action in it: under its row, which keeps its place in the list; where the action is
 *  no longer open its name stands there alone. */
function ActList({ s, list, rows, best, row }: { s: GameState; list: string; rows: ActionDef[]; best?: boolean; row: (a: ActionDef) => ComponentChildren }) {
  const d = store.deed?.list === list && store.deed.mk === deedMonth(s) ? store.deed : undefined;
  const own = d && rows.find((a) => a.id === d.id), rest = own ? rows.filter((a) => a !== own) : rows, i = d ? Math.min(d.at, rest.length) : rest.length;
  return (
    <div class={`act-list ${best ? 'act-best' : ''}`} data-list={list}>
      {rest.slice(0, i).map(row)}
      {d && <div class="act-done" key="done">
        {own ? row(own) : <p class="act-was">{d.title}</p>}
        <Answer s={s} d={d} />
      </div>}
      {rest.slice(i).map(row)}
    </div>
  );
}

const LIST = 'first-citizen-action-list';
const listOpen = (): boolean => { try { return localStorage.getItem(LIST) === '1'; } catch { return false; } };
const keepList = (on: boolean): void => { try { localStorage.setItem(LIST, on ? '1' : '0'); } catch { /* no storage: it folds again */ } };
export function Actions({ s }: { s: GameState }) {
  const [picking, setPicking] = useState<ActionDef | null>(null), pushing = useRef(0);
  const [openLocked, setOpenLocked] = useState<Record<string, boolean>>({});
  const [opened, setOpened] = useState(loadOpen);
  const [sel, setSel] = useState<{ a: ActionDef; el: HTMLElement } | null>(null), from = useRef({ list: 'best', at: 0 });
  const close = useCallback(() => setSel(null), []);
  const [listed, setListed] = useState(() => isWard(s) || listOpen()), [find, setFind] = useState('');
  const ready = foundFeet(s), month = s.stats.monthsPlayed;
  const every = ACTIONS.filter((a) => !MOVED_ACTIONS.has(a.id) && actionShown(s, a));
  const staged = stagesLeft(s), visible = staged.length ? every.filter((a) => !laterOn(s, a.id)) : ready || inStages(s) ? every : every.filter((a) => !waitFor(s, a));
  const ids = visible.map((a) => a.id).join();
  const seen = useMemo(() => markSeen(loadSeen(), ids.split(','), month), [ids, month]);
  const spent = s.player.actionsLeft < 0.5;
  const best = !spent && !s.pending.length ? counsel(s, visible.filter((a) => !uiBlocked(s, a))) : [];
  /** One press plays with the nearest of them; this is for the others (R887). */
  const other = (a: ActionDef) => atOnce(s, a)?.who ? <button class="linkish act-else" onClick={(e) => { pushing.current = 0; const row = e.currentTarget.previousElementSibling?.querySelector('.act-row') ?? null, l = e.currentTarget.closest<HTMLElement>('.act-list'); from.current = { list: l?.dataset.list ?? a.category, at: Math.max(0, [...(l?.querySelectorAll('.act-row') ?? [])].indexOf(row!)) }; setPicking(a); }}>With somebody else</button> : null;
  const act = (a: ActionDef, el = sel?.el, push = 0) => {
    setSel(null); pushing.current = push; const once = atOnce(s, a);
    from.current = { list: el?.closest<HTMLElement>('.act-list')?.dataset.list ?? a.category, at: el ? Math.max(0, [...(el.closest('.act-list')?.querySelectorAll('.act-row') ?? [])].indexOf(el)) : 0 };
    if (once) runAction(s, a, once.arg, from.current); else if (a.arg && !(a.id === 'go_races' && s.plays)) setPicking(a); else runAction(s, a, undefined, from.current, push);
  };
  const told = store.deed?.list === 'best' && store.deed.mk === deedMonth(s), foundTold = store.deed?.list === 'found' && store.deed.mk === deedMonth(s);
  const pick = (a: ActionDef) => (el: HTMLElement) => atOnce(s, a) || (isWard(s) && a.arg && !uiBlocked(s, a)) ? act(a, el) : setSel(sel && sel.a.id === a.id && sel.el === el ? null : { a, el });
  // the window that told of it may lead straight to it (engine/ianua.ts, R895)
  useEffect(() => {
    const a = store.goTo?.tab === 'actions' ? ACTIONS.find((x) => x.id === store.goTo!.id) : undefined; if (!a) return; store.goTo = undefined;
    setListed(true); setOpened((o) => (o.includes(a.category) ? o : [...o, a.category]));
    requestAnimationFrame(() => requestAnimationFrame(() => { const all = document.querySelectorAll<HTMLElement>(`.act-row[data-id="${a.id}"]`), el = all[all.length - 1]; if (el) { el.scrollIntoView({ block: 'center' }); setSel({ a, el }); } }));
  }, [store.goTo]);
  const fold = (id: string) => { const next = opened.includes(id) ? opened.filter((x) => x !== id) : [...opened, id]; setOpened(next); keepOpen(next); setSel(null); };
  // up and down go through the list and its headings, whatever stands between them
  const step = (e: KeyboardEvent) => {
    const to = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0, box = e.currentTarget as HTMLElement;
    if (!to || !(e.target as HTMLElement).matches('.act-row, .act-head')) return;
    const rows = [...box.querySelectorAll<HTMLElement>('.act-row, .act-head')], next = rows[rows.indexOf(e.target as HTMLElement) + to];
    e.preventDefault(); e.stopPropagation();
    if (next) { setSel(null); next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest' }); }
  };
  const sought = find.trim().toLowerCase(), found = sought ? visible.filter((a) => `${actionName(s, a)} ${actionDesc(s, a)}`.toLowerCase().includes(sought)) : [];
  return (
    <div class="acts" onKeyDown={step}>
      <City s={s} />
      <div class="ov-under"><div>
      <FocusBar s={s} />
      <AlwaysList s={s} />
      <ProvincePanel s={s} />
      <button class="act-head" aria-expanded={listed} onClick={() => { setListed(!listed); keepList(!listed); setSel(null); }}><span class="act-sign" aria-hidden="true" /><span class="act-cat">Everything as a list</span><span class="act-count">{nPoints(s.player.actionsLeft)}</span></button>
      {listed && <>
      <Section title="This Month" latin="Negotia" right={<span class="small">{!s.player.soldier && <RepeatButton s={s} />} Action points: <b>{points(s.player.actionsLeft)}</b></span>}>
        <Intro s={s} tab="actions" />
        {shutIn(s) && <p class="act-none" data-tip={WHY_SHORT[shutIn(s)!.kind]}>{sentences(WHY_SHORT[shutIn(s)!.kind])[0]}</p>}
        {(best.length > 0 || told) && <ActList s={s} list="best" best rows={best.map((b) => b.a)} row={(a) => <><ActionRow key={a.id} s={s} a={a} why={best.find((b) => b.a === a)?.why} best fresh={isNew(seen, a.id, month)} sel={sel?.a.id === a.id && !!sel.el.dataset.best} pick={pick(a)} />{other(a)}</>} />}
        {!best.length && <p class="act-none">{spent ? 'Your action points are spent. End the month.' : s.pending.length ? 'Something waits for your answer first.' : 'Nothing presses this month.'}</p>}
      </Section>
      {s.player.soldier && <p class="small muted">In the ranks only camp life is open to you.</p>}
      <input class="act-find" type="search" value={find} placeholder="Search by name" aria-label="Search the actions" onInput={(e) => { setFind(e.currentTarget.value); setSel(null); }} />
      {sought ? <div class="act-all">{found.length || foundTold ? <ActList s={s} list="found" rows={found} row={(a) => <><ActionRow key={a.id} s={s} a={a} fresh={false} sel={sel?.a.id === a.id} pick={pick(a)} />{other(a)}</>} /> : <p class="act-none">Nothing by that name.</p>}</div> : <div class="act-all">
        {CATS.filter((c) => !s.player.soldier || c.id === 'camp').map((c) => {
          const all = visible.filter((a) => a.category === c.id);
          if (!all.length || (!ready && all.every((a) => uiBlocked(s, a)) && !spent && !s.pending.length)) return null;
          // what can be done now comes first; the rest folds away behind a line
          const open = all.filter((a) => !uiBlocked(s, a)), shut = all.filter((a) => uiBlocked(s, a)), on = opened.includes(c.id), news = open.filter((a) => isNew(seen, a.id, month)).length;
          return (
            <section class="act-group" key={c.id}>
              <button class="act-head" data-cat={c.id} aria-expanded={on} onClick={() => fold(c.id)}>
                <span class="act-sign" aria-hidden="true" />
                <span class="act-cat">{c.id === 'camp' && inCohort(s) ? 'The Cohort' : c.name} <i>{c.latin}</i></span>
                <span class="act-count">{news > 0 && <b>{news} new, </b>}{open.length ? `${open.length} open` : 'none open now'}</span>
              </button>
              {on && (
                <>
                  <ActList s={s} list={c.id} rows={openLocked[c.id] ? [...open, ...shut] : open} row={(a) => <><ActionRow key={a.id} s={s} a={a} fresh={isNew(seen, a.id, month)} sel={sel?.a.id === a.id && !sel.el.dataset.best} pick={pick(a)} />{other(a)}</>} />
                  {shut.length > 0 && <button class="act-row act-more" aria-expanded={!!openLocked[c.id]} onClick={() => setOpenLocked({ ...openLocked, [c.id]: !openLocked[c.id] })}><span class="act-name">{openLocked[c.id] ? 'Hide what is not open now' : `${shut.length} not open now`}</span></button>}
                </>
              )}
            </section>
          );
        })}
      </div>}
      {staged.length > 0 && <div class="small muted more-later"><p>Still to come:</p><ul class="stage-list">{staged.map((x) => <li key={x.id}>{x.name.charAt(0).toUpperCase() + x.name.slice(1)}: {x.door}, or at {['eighteen', 'nineteen', 'twenty'][x.from - 18]}</li>)}</ul><p><button class="linkish" onClick={() => { delete s.flags.stagesOn; store.commit(); }}>Show all {every.length} now</button></p></div>}
      {!staged.length && visible.length < every.length && <p class="small muted more-later">More ways to spend a month open over your first half-year. <button class="linkish" onClick={() => { showAll(); store.emit(); }}>Show all {every.length} now</button></p>}
      </>}
      </div><aside class="ov-side"><Rail s={s} /></aside></div>
      {sel && (
        <Popover anchor={sel.el} onClose={close} label={actionName(s, sel.a)}>
          <ActionDetail s={s} a={sel.a} onAct={(push) => act(sel.a, sel.el, push)} />
        </Popover>
      )}
      {picking && picking.arg && (
        <Picker spec={pushing.current ? { ...picking.arg, options: (g) => fx.withPush(pushing.current * PUSH, () => picking.arg!.options(g)) } : picking.arg} s={s} onClose={() => setPicking(null)} onPick={(v) => { const a = picking; setPicking(null); runAction(s, a, v, from.current, pushing.current); }} />
      )}
    </div>
  );
}

// ————————————————— Career —————————————————
/** How a man comes to the consulship from AD 284: there is no vote (engine/historyLock.ts emperorNames). */
const NAMED_NOTE = 'The emperors name the consuls now, and the Senate does not vote on them. To stand for consul is to have your name put before the court: your rank, your friends and the emperor\'s opinion of you decide it.';
export function Career({ s }: { s: GameState }) {
  const pc = player(s);
  const r = rankOf(s, pc);
  const cand = s.player.candidacy;
  const canDeclare = declaring(s) && !cand && !pc.exiled && !s.player.command;
  const throne = s.princepsId === s.playerId || pc.offices.some((o) => o.office === 'princeps');
  const next = nextOffice(s);
  const suffects = new Set(yearConsuls(s).suffects.map((p) => p.id));
  const go = (o: string) => { store.toast(declareCandidacy(s, o)); store.commit(); };
  const stand = (o: string) => {
    const full = o === 'censor' ? 1 : projectedWinChance(s, o);
    if (o === 'tribune_plebs' && lawEnacted(s, 'lex_tribunicia_limit')) store.ask({ title: 'Stand for tribune?', text: 'The Lex de Tribunicia Potestate is in force: if you serve as tribune, you can never hold a higher office (quaestor, aedile, praetor, consul).', yes: 'Stand anyway', run: () => go(o) });
    else if (full < 0.2) store.ask({ title: `Stand for ${OFFICES[o].name}?`, text: `Your chance is ${pct(winChance(s, o))} as things stand, and about ${pct(full)} after a full campaign. ${whyBehind(s, o)} A lost election is remembered.`, yes: 'Stand anyway', run: () => go(o) });
    else go(o);
  };
  const mayStand = canDeclare ? [...ELECTED_OFFICES].reverse().concat(['censor']).filter((o) => eligibility(s, pc, o).ok) : [];
  // an office below the highest he has held or holds is no step for him: it stays open, in a quiet line (but one he never held, and must hold next, is)
  const top = Math.max(-1, ...[...pc.offices.map((o) => o.office), pc.currentOffice ?? ''].map((o) => OFFICES[o]?.rank ?? -1));
  const back = mayStand.filter((o) => (OFFICES[o].rank ?? 0) < top && o !== next?.office), onward = mayStand.filter((o) => !back.includes(o));
  // old enough this year, and kept from it by something else (a post abroad, a season in the ranks)
  const kept = next && next.year === s.year && declaring(s) ? eligibility(s, pc, next.office).reasons[0] : undefined;
  const nextLine = throne ? 'You stand above the ladder: other men ask you for these offices.'
    : s.flags.peregrinus ? 'Only a Roman citizen may stand for these.'
    : pc.exiled ? 'Exiles may not stand for office.'
    : s.player.command ? 'You cannot canvass while governing a province.'
    : praeturaLine(s) ?? tresviriLine(s) ? `${praeturaLine(s) ?? tresviriLine(s)}`
    : electedTo(s) ? `You were elected ${OFFICES[electedTo(s)!]?.name ?? electedTo(s)}, and take office in ${entersIn(s)}.`
    : onward.length ? `You may declare your candidacy. Candidates must declare by the end of ${monthsFor(s.year)[declareMonths(s)[1]]}.`
    : `${!declaring(s) ? `${declareClosed(s) ? 'Declarations for this year have closed. They open again' : 'The names of candidates are taken'} from ${monthsFor(s.year)[declareMonths(s)[0]]}.` : back.length ? 'No higher office is open to you this year.' : 'No office is open to you this year.'}${kept ? ` ${kept} Otherwise you could stand for ${OFFICES[next!.office].name}.` : next ? ` The next you may stand for is ${OFFICES[next.office].name}, in ${yearLabel(next.year)}.` : ''}`;
  return (
    <div>
      <Section title="The Course of Honours" latin="Cursus Honorum" />
      <div class="card">
        <h3>Elections — {monthsFor(s.year)[pollMonth(s)]} {yearLabel(marchYear(addYears(pollYear(s), 1)) || toPolls(s) < 0 ? addYears(pollYear(s), 1) : s.year)}</h3>
        {cand ? (
          <>{cand.play && <PetitioBoard s={s} />}<ElectionRace s={s} office={cand.office} /></>
        ) : (
          <>
            <p>{nextLine}</p>
            {emperorNames(s, 'consul') && !throne && <p class="small muted">{NAMED_NOTE}</p>}
            {onward.length > 0 && <div class="stand-row">{onward.map((o) => <button class="btn small primary" key={o} data-card={`off:${o}`} onClick={() => stand(o)}>Stand for {OFFICES[o].name}{o === 'censor' ? '' : `, ${pct(winChance(s, o))}`}</button>)}</div>}
            {onward.filter((o) => o !== 'censor' && projectedWinChance(s, o) < 0.25).map((o) => [o, whyBehind(s, o)]).filter(([, y]) => y).map(([o, y]) => <p class="small" key={o}><b>{OFFICES[o].name}.</b> {y}</p>)}
            {back.length > 0 && <p class="small muted">Behind you, but still open: {back.map((o, i) => <span key={o}>{i ? ', ' : ''}<button class="linkish" onClick={() => stand(o)}>{OFFICES[o].name}, {pct(winChance(s, o))}</button></span>)}.</p>}
          </>
        )}
      </div>
      <SideCard s={s} />
      <ImperialService s={s} />
      <CourtPanel s={s} />
      {s.player.board && BOARD_BY_ID[s.player.board.id] && (
        <div class="card">
          <h3>{BOARD_BY_ID[s.player.board.id].name} <span class="latin">{BOARD_BY_ID[s.player.board.id].latin}</span></h3>
          <p class="small">{BOARD_BY_ID[s.player.board.id].desc} Your year on the board ends in {Math.max(1, s.player.board.until - (s.year * 12 + s.month))} month{s.player.board.until - (s.year * 12 + s.month) === 1 ? '' : 's'}: its own work is on the Actions tab, and dignitas +5 waits at the end.</p>
        </div>
      )}
      <div class="career-top">
        <div class="card">
          <h3>Social Rank</h3>
          <div class="ladder">
            {ranksOf(s).map((r0) => rung(s, 'rank', r0)).map((rk, i) => (
              <div class={`rung ${i < r ? 'done' : ''} ${i === r ? 'current' : ''}`} key={rk.id} data-tip={`${rk.desc}\nRequirement: ${rk.requirement}`}>
                <span class="ico">{i < r ? '✓' : i === r ? '★' : '·'}</span>
                <span>{rk.name} <span class="latin small">{rk.latin}</span></span>
              </div>
            ))}
          </div>
        </div>
        <div>
        <div class="card">
          <h3>Current Magistrates of Rome</h3>
          <table class="magistrates">
            <tbody>
              {dictatorNow(s) && <tr><td><b>Dictator</b></td><td class="small"><Who s={s} p={dictatorNow(s)!} short={false} /></td></tr>}
              {['consul', 'censor', 'praetor', 'aedile', 'tribune_plebs', 'pontifex_maximus'].map((o) => (s.magistrates[o]?.length ? (
                <tr key={o}><td><b>{OFFICES[o].name}</b></td><td class="small">{s.magistrates[o].map((id) => s.people[id]).filter(Boolean).map((p, i) => <span key={p.id}>{i ? ' · ' : ''}{isReal(s, p) ? <Who s={s} p={p} short={false} /> : <i><Who s={s} p={p} short={false} /></i>}{o === 'consul' && suffects.has(p.id) ? ' (suffect)' : ''}</span>)}{o === 'consul' && suffects.size ? <div class="muted">The year is {yearConsuls(s).named}.</div> : null}</td></tr>
              ) : null))}
            </tbody>
          </table>
          {Object.entries(s.magistrates).some(([o, l]) => o !== 'military_tribune' && o !== 'quaestor' && l.some((id) => s.people[id] && isReal(s, s.people[id]))) && <p class="small muted">Upright: men the old books name. <i>Slanted:</i> men this game has made, where no book names the holder.</p>}
        </div>
        </div>
      </div>
      <FamePanel s={s} />
      <div class="card">
        <h3>Offices</h3>
        <table class="offices">
          <thead><tr><th>Office</th><th>{ladder(s).floor ? 'Usual age' : 'Min. age'}</th><th>Seats</th><th>Requires</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {[...ELECTED_OFFICES].reverse().concat(['censor']).map((o) => {
              const d = rung(s, 'office', OFFICES[o]);
              const el = eligibility(s, pc, o);
              const held = pc.offices.filter((x) => x.office === o).map((x) => yearLabel(x.year));
              const tribTrap = o === 'tribune_plebs' && lawEnacted(s, 'lex_tribunicia_limit');
              return (
                <tr key={o} class={pc.currentOffice === o ? 'me' : ''}>
                  <td><b data-tip={`${d.desc}\n\nDuties: ${d.duties}`}>{d.name}</b><div class="latin small">{d.latin}</div></td>
                  <td>{leastAge(s, pc, o, undefined, true)}</td>
                  <td>{gone(o, addYears(pollYear(s), 1)) || (o === 'censor' && imperialNames(s)) ? 'none' : o === 'censor' ? '2 / 5 yrs' : seatsFor(s, o)}</td>
                  <td class="small">{needsLine(s, pc, o) || '—'}{d.plebeianOnly ? ' (plebeians only)' : ''}</td>
                  <td class="small">{pc.currentOffice === o ? <span class="tag gold">Holding now</span> : electedTo(s) === o ? <span class="tag gold">Elected</span> : held.length ? <span class="tag green">Held {held.join(', ')}</span> : electedTo(s) ? <span class="muted">—</span> : el.ok ? (declareClosed(s) ? <span class="tag" data-tip="Declarations for this year closed at the end of the month before the election.">Eligible next year</span> : <span class="tag green">Eligible</span>) : <span class="muted">{el.reasons[0]}</span>}
                    {tribTrap && <div class="bad small">Warning: under the law curbing the tribunes, ex-tribunes are barred from higher office.</div>}</td>
                  <td>{canDeclare && el.ok && o !== 'censor' && (
                    <button class="btn small primary" data-card={`off:${o}`} onClick={() => stand(o)}>Stand · {pct(winChance(s, o))} now, {pct(projectedWinChance(s, o))} if you campaign</button>
                  )}{canDeclare && el.ok && o === 'censor' && <button class="btn small primary" onClick={() => stand(o)}>Stand</button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p class="small muted">{ladderNote(s)}</p>
      </div>
    </div>
  );
}

/** "A new man from the towns of Italy", nine of them. */
const unnamedMany = (name: string, n: number): string => `${n} ${name.replace(/^An? /, '').replace(/^new man/, 'new men').replace(/^ex-quaestor/, 'ex-quaestors')}`;
function ElectionRace({ s, office }: { s: GameState; office: string }) {
  const cand = s.player.candidacy!;
  const race = projectRace(s, office);
  // the men nobody can name yet stand together on one line, each side of the last seat
  const field: { r: (typeof race)[number]; i: number; n: number }[] = [];
  race.forEach((r, i) => {
    const last = field[field.length - 1];
    if (last && !s.people[r.id] && last.r.name === r.name && i !== seatsFor(s, office)) last.n++;
    else field.push({ r, i, n: 1 });
  });
  const rivalId = s.player.candidacy?.office === office && !s.player.candidacy.rival?.withdrawn ? s.player.candidacy.rival?.id : undefined;
  const seats = seatsFor(s, office);
  const sc = candidateScore(s, player(s), office);
  const small = sc.parts.filter(([, v]) => v !== 0 && Math.abs(v) < 3); // tribe, freedmen, friends: shown folded so the big levers stand out
  const wc = winChance(s, office);
  return (
    <div>
      <div class="spread">
        <div><b>Standing for {OFFICES[office].name}</b> · {seats} seat{seats > 1 ? 's' : ''}</div>
        <span class={`tag ${oddsClass(wc)}`}>Win chance ≈ {pct(wc)}</span>
      </div>
      <div class="small muted">Canvassing {cand.effort} · Largesse {coins(cand.spent)} · Endorsements {cand.endorsements.length}</div>
      <table style={{ marginTop: 6 }}>
        <tbody>
          {sc.parts.filter(([, v]) => Math.abs(v) >= 3).map(([k, v]) => <tr key={k}><td class="small">{k}</td><td class="small" style={{ textAlign: 'right' }}>{signed(v)}</td></tr>)}
          {small.length > 0 && <tr><td class="small muted">{small.length === 1 ? 'One smaller factor' : `${small.length} smaller factors`} (below)</td><td class="small muted" style={{ textAlign: 'right' }}>{signed(small.reduce((a, [, v]) => a + v, 0))}</td></tr>}
          <tr><td><b>Your strength</b></td><td style={{ textAlign: 'right' }}><b>{sc.total}</b></td></tr>
        </tbody>
      </table>
      {small.length > 0 && <details><summary class="small">The smaller factors</summary><table><tbody>{small.map(([k, v]) => <tr key={k}><td class="small">{k}</td><td class="small" style={{ textAlign: 'right' }}>{signed(v)}</td></tr>)}</tbody></table></details>}
      <details style={{ marginTop: 6 }}>
        <summary class="small">Projected field ({race.length} names so far)</summary>
        <table>
          <tbody>
            {field.map(({ r, i, n }) => <tr key={r.id} class={r.isPlayer ? 'me' : i < seats ? 'win' : ''}><td>{n > 1 ? `${i + 1} to ${i + n}` : i + 1}.</td><td>{n > 1 ? unnamedMany(r.name, n) : r.name}{r.id === rivalId ? ' ' : ''}{r.id === rivalId ? <span class="tag red" data-tip={`Your chief rival: his own campaign has added ${s.player.candidacy?.rival?.push ?? 0} to his score. Answer his moves, prosecute him if he buys votes, or treat with him (Actions: Politics).`} style={{ marginLeft: 6 }}>rival</span> : null}</td><td>{r.score}</td></tr>)}
          </tbody>
        </table>
        <p class="small muted">Rivals' strength is estimated; on the day, fortune adds or subtracts several points.</p>
      </details>
      <div class="row" style={{ marginTop: 8 }}>
        <button class="btn small" onClick={() => store.setTab('actions')}>Campaign actions</button>
        <button class="btn small" onClick={() => { withdrawCandidacy(s); store.commit(); }}>Withdraw</button>
      </div>
    </div>
  );
}

// ————————————————— Estates —————————————————
const NTH = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X', ' XI', ' XII'];
/** Your properties with like beside like, each with a name that tells it from its fellows (Farm, Farm II). */
export function estateList(s: GameState): { pr: Property; name: string }[] {
  const kinds = Object.keys(PROPERTY_TYPES), seen: Record<string, number> = {};
  return [...s.player.properties].sort((a, b) => kinds.indexOf(a.type) - kinds.indexOf(b.type)).map((pr) => {
    const n = seen[pr.type] = (seen[pr.type] ?? 0) + 1;
    return { pr, name: `${propertyWords(pr.type, s.year).name}${NTH[n - 1] ?? ` ${n}`}` };
  });
}
/** Ask before a property is sold, saying what it brings. */
export function askSale(s: GameState, pr: Property, name = propertyWords(pr.type, s.year).name) {
  store.ask({
    title: `Sell the ${name.replace(/^./, (c) => c.toLowerCase())}?`,
    text: `It fetches ${estateValue(pr).toLocaleString()} denarii as it stands${strippedOf(pr) ? ', priced without its slaves' : ''}. Its income goes with it (about ${coins(expectedIncome(s, pr))} a month).`,
    yes: 'Sell it', run: () => { store.toast(sellProperty(s, pr.id)); store.commit(); },
  });
}
export function Estates({ s }: { s: GameState }) {
  const p = s.player;
  // a purchase of a fifth of your cash or more asks once more, on the card itself
  const [arm, setArm] = useState<string | null>(null);
  const cap = propertyCapacity(s);
  const fc = forecast(s);
  const sums = propertyTotals(s);
  const income = fc.income.reduce((a, x) => a + x[1], 0);
  const upkeep = fc.upkeep.reduce((a, x) => a + x[1], 0);
  const cl = p.calling;
  const cdef = cl ? rung(s, 'calling', CALLINGS[cl.id]) : undefined;
  const crank = cl ? callingRank(cl.xp) : 0;
  const mode = practising(s);
  return (
    <div>
      <Section title="Estates & Fortune" latin="Res Familiaris" />
      <div class="estate-top">
        <div class="card">
          <h3>Finances</h3>
          <table><tbody>
            <tr><td>Cash</td><td style={{ textAlign: 'right' }}><b>{coins(p.money)}</b> den.</td></tr>
            <tr><td>Net worth</td><td style={{ textAlign: 'right' }}>{coins(netWorth(s))} den.</td></tr>
            <tr><td data-tip={fc.income.map(([k, v]) => `${k}: +${coins(v)}`).join('\n') || 'Nothing'}>Expected income / month</td><td style={{ textAlign: 'right' }} class="good">+{coins(income)}</td></tr>
            {fc.income.map(([k, v]) => <tr key={k} class="small muted"><td style={{ paddingLeft: 14 }}>{k}</td><td style={{ textAlign: 'right' }}>+{coins(v)}</td></tr>)}
            <tr><td data-tip="Your household, slaves, toga, dinners — a man of rank must live like one (Actions: Set Your Household). Includes your children's teachers.">Upkeep / month</td><td style={{ textAlign: 'right' }} class="bad">−{coins(upkeep)}</td></tr>
            {fc.upkeep.map(([k, v]) => <tr key={k} class="small muted"><td style={{ paddingLeft: 14 }}>{k}</td><td style={{ textAlign: 'right' }}>−{coins(v)}</td></tr>)}
            <tr><td><b>Net / month</b></td><td style={{ textAlign: 'right' }} class={fc.net >= 0 ? 'good' : 'bad'}><b>{fc.net >= 0 ? '+' : '−'}{coins(Math.abs(fc.net))}</b></td></tr>
          </tbody></table>
          <p class="small muted">You can manage <b>{cap}</b> properties well (2 + Stewardship/3, plus your spouse's help). Beyond that, income suffers and buildings decay.</p>
          {(p.debts ?? []).length ? <div style={{ marginTop: 6 }}><b class="small">What you owe</b>
            <table class="small"><tbody>{(p.debts ?? []).map((d) => { const m = d.due - absMonth(s); return <tr key={d.personId}><td>{s.people[d.personId] ? shortName(s.people[d.personId]) : '—'}</td><td style={{ textAlign: 'right' }}>{coins(d.amount)}</td><td class={m <= 6 ? 'bad' : 'muted'} style={{ textAlign: 'right' }}>{m <= 0 ? 'due now' : `due in ${m} months`}</td></tr>; })}</tbody></table>
            <About>When a debt falls due its creditor wants money, your votes for his kin, or more time at a price. A creditor owed 100,000 or more may stop you at the gate when you leave for a province.</About></div> : null}
        </div>
        <div class="card">
          <h3>Your Calling</h3>
          {!cl || !cdef ? (
            <p class="small muted">You have no trade or profession. A man of leisure lives on his land; a man without land needs a calling. Choose one under <PageLink t="Actions: Trade & Business" />.</p>
          ) : (
            <div>
              <p><b>{cdef.name}</b> <span class="muted">({cdef.latin})</span> — {cdef.ranks[crank]}, rank {crank + 1} of 5</p>
              <Bar value={crank >= 4 ? 100 : ((cl.xp - CALLING_XP[crank]) / (CALLING_XP[crank + 1] - CALLING_XP[crank])) * 100} />
              <p class="small muted">{crank < 4 ? `${Math.floor(cl.xp)}/${CALLING_XP[crank + 1]} experience to become ${rankPhrase(cdef.ranks[crank + 1])}.` : 'The top of your trade.'} {cdef.perk}</p>
              <p class="small">{schoolLine(s, cl.id).trim()}</p>
              <p class="small">{mode === 'self' ? `You practise it yourself: ~${coins(callingPay(s))}/month.` : mode === 'agent' ? `A freedman runs it for you at 40%: ~${coins(callingPay(s))}/month, and you gain no experience.` : 'Nobody can do this work for you: while you are away it pays nothing.'}</p>
              {ahead(s).length ? <div class="career"><b class="small">Your career</b>
                <ul class="small">{ahead(s).map((x) => <li key={x.id} class={x.held ? 'career-held' : x.why ? 'career-far' : undefined}>{x.name}: {x.held ? <span>yours{x.keep ? `. ${x.keep}` : ''}</span> : x.why ? `needs ${x.why}` : 'will be offered to you'}.</li>)}</ul></div> : null}
            </div>
          )}
        </div>
        <div class="card estate-ships">
          <h3>Ventures ({p.ventures?.length ?? 0}/{MAX_VENTURES})</h3>
          {!p.ventures?.length && <p class="small muted">No cargoes at sea. <PageLink t="Finance one (Actions: Trade & Business); ships sail April to October." /></p>}
          <table><tbody>
            {(p.ventures ?? []).map((v, i) => (
              <tr key={i}><td><b>{VENTURES[v.kind].name}</b><div class="small muted">staked {coins(v.stake)} · {Math.round(v.odds * 100)}% to return ~{coins(ventureReturn(s, v.kind, v.stake))}</div></td><td class="small" style={{ textAlign: 'right' }}>{ventureLeft(s, v.due) ? `${ventureLeft(s, v.due)} mo` : VENTURES[v.kind].sea && SAILING_CLOSED.has(s.month) ? <span data-tip="The sea is closed from November to March: the cargo waits in port until April.">in port till April</span> : 'due'}</td></tr>
            ))}
          </tbody></table>
          <p class="small">{priceTalk(dayYear(s) ?? s.year)}</p>
          <p class="small muted" data-tip="100 is a normal price. Grain is dear before the harvest and when the supply is short; farms and grain cargoes follow it, bakeries suffer from it.">Market prices: {marketLine(s)}{marketCauses(s).length ? ` — ${marketCauses(s).join(', ')}` : ''}</p>
        </div>
      </div>
      <Procul s={s} />
      <div class="card">
        <div class="spread"><h3>Your Properties ({p.properties.length}/{cap})</h3>{p.properties.length > 0 && <button class="btn small" onClick={() => store.showMap({ kind: 'estates' })}>See them on the map</button>}</div>
        {p.properties.length === 0 && <p class="muted small">You own no property.</p>}
        {p.properties.length > 0 && <p class="small muted">Together they should bring in +{coins(sums.income)} a month and cost −{coins(sums.upkeep)}: <span class={sums.net >= 0 ? 'good' : 'bad'}>{sums.net >= 0 ? '+' : '−'}{coins(Math.abs(sums.net))}</span> net.</p>}
        <div class="props">
          {estateList(s).map(({ pr, name }) => {
            const t = PROPERTY_TYPES[pr.type];
            const no = improveBlocked(s, pr);
            return (
              <div class="prop" key={pr.id}>
                <Sign name={propertySign(pr.type)} size={22} />
                <div class="prop-what">
                  <b>{name}</b>{pr.level ? <span class="tag gold" data-tip="Improvements: each adds a third to its income">improved{pr.level > 1 ? ` ×${pr.level}` : ''}</span> : null}
                  <div class="small muted">about {coins(expectedIncome(s, pr))} a month · upkeep {coins(propertyUpkeep(pr))}{commodityOf(pr) ? ` · ${t.inverse ? 'buys' : 'sells'} ${commodityOf(pr)}` : cropOf(pr) === 'pasture' ? ' · pasture' : ''}{labourOf(pr) ? ` · ${labourOf(pr)}` : ''}{pr.guarded ? ' · guarded' : ''}{pr.replantedUntil !== undefined && absMonth(s) < pr.replantedUntil ? ` · new crop coming in (${pr.replantedUntil - absMonth(s)} mo)` : ''}</div>
                </div>
                <div class="prop-cond" data-tip="Its condition. In disrepair it earns less, and is worth less.">
                  <Bar value={pr.condition} color={pr.condition > 50 ? 'var(--green)' : 'var(--red-2)'} /><span class="small">{Math.round(pr.condition)}%</span>
                </div>
                <div class="prop-do">
                  {pr.condition < 95 && <button class="btn small" disabled={s.player.money < repairCost(pr.type, pr.condition)} data-tip={s.player.money < repairCost(pr.type, pr.condition) ? `You have ${coins(s.player.money)}.` : undefined} onClick={() => { store.toast(repairProperty(s, pr.id)); store.commit(); }}>Repair {coins(repairCost(pr.type, pr.condition))}</button>}
                  {t.income > 0 && (pr.level ?? 0) < MAX_LEVEL && <button class="btn small" disabled={!!no} data-tip={no ?? 'Each improvement adds a third of the base income.'} onClick={() => { store.toast(improveProperty(s, pr.id)); store.commit(); }}>Improve {coins(improveCost(pr))}</button>}
                  <button class="btn small" onClick={() => askSale(s, pr, name)}>Sell</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div class="card">
        <h3>Market</h3>
        <div class="props market">
          {Object.values(PROPERTY_TYPES).map((t) => {
            const why = canBuyProperty(s, t.id);
            return (
              <div class={`prop ${why ? 'shut' : ''}`} key={t.id}>
                <Sign name={propertySign(t.id)} size={22} />
                <div class="prop-what">
                  <b>{propertyWords(t.id, s.year).name}</b>
                  <div class="small muted">{propertyWords(t.id, s.year).desc}</div>
                </div>
                <div class="small">{t.income > 0 ? <>about <span class="good">+{coins(t.income)}</span> a month, upkeep {coins(t.upkeep)}</> : <>upkeep {coins(t.upkeep)}</>}{t.dignitas > 0 && <>, dignitas +{t.dignitas}</>}{t.risk >= 0.01 && <span class="bad">, risky</span>}{why && <div class="muted">{why}</div>}</div>
                <div class="prop-do">
                  <button class="btn small" disabled={!!why} data-tip={why} aria-label={`Buy: ${t.name}, ${coins(t.cost)} denarii`} onClick={() => {
                    if (t.cost >= Math.max(10_000, p.money * 0.2) && arm !== t.id) { setArm(t.id); setTimeout(() => setArm((a) => (a === t.id ? null : a)), 4000); return; }
                    setArm(null); store.toast(buyProperty(s, t.id)); store.commit();
                  }}>{arm === t.id ? 'Click again to buy' : `Buy ${coins(t.cost)}`}</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ————————————————— Chronicle —————————————————
/** a new head of the house: the age starts again, or the name changes (an earned surname alone does not count) */
function newHead(a: AnnalView, b: AnnalView): boolean {
  if (!a.who || !b.who) return false;
  const two = (w: string) => w.split(' ').slice(0, 2).join(' ');
  return (b.age > 0 && a.age > 0 && b.age < a.age) || two(a.who) !== two(b.who);
}
const aucLabel = (y: number) => `AUC ${auc(y)}`;

/** The annals as plain text, oldest year first, to copy and share: headed, as on the page, by each year's consuls. */
export function annalsText(s: GameState): string {
  const fam = s.families[s.playerFamilyId];
  const head = `The Annals of the House of the ${fam ? gentes(fam.nomen) : 'house'}`;
  const years = annalsForView(s);
  const body = years.map((a, i) => {
    const gen = i > 0 && newHead(years[i - 1], a) ? `— The house passes from ${years[i - 1].who} to ${a.who} —\n\n` : '';
    const title = `${yearLabel(a.year)} (${aucLabel(a.year)})${a.open ? ', the year so far' : ''}`;
    const who = a.who ? `${a.who}${a.age > 0 ? `, aged ${a.age}` : ''}` : '';
    return `${gen}${[title, a.consuls, who].filter(Boolean).join('\n')}\n${proseText(yearProse(a.lines, a.who, praenomenOf(a.who)))}`;
  }).join('\n\n');
  return dated(`${head}\n\n${body}\n`, s.year); // as the page itself is turned (ui/datedWords.ts)
}

/** A button that puts a page's plain text on the clipboard, or in a file where there is no clipboard. */
export function CopyText({ text: write, label, file }: { text: () => string; label: string; file: string }) {
  const [done, setDone] = useState('');
  const copy = () => {
    const text = write();
    const save = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = file; a.click(); setDone(`Saved as ${file}`); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => setDone('Copied: paste it anywhere'), save);
    else save();
  };
  return <div class="annals-share"><button class="btn small" onClick={copy}>{label}</button>{done ? <span class="small muted"> {done}</span> : null}</div>;
}

/** a year as it would be told: what it is remembered for, and then the rest of it (engine/annalsProse.ts) */
function YearWords({ a }: { a: AnnalView }) {
  const y = yearProse(a.lines, a.who, praenomenOf(a.who)), title = (t?: string) => t && <><i>{t}</i>{/[?!]$/.test(t) ? ' ' : ': '}</>;
  return <>
    {y.lead && <p class="annal-lead">{title(y.leadTitle)}{y.lead}</p>}
    {y.rest.length > 0 && <p class="annal-rest">{y.rest.map((r, i) => <Fragment key={i}>{i ? ' ' : ''}{title(r.title)}{r.text}</Fragment>)}</p>}
  </>;
}
/** the annals of the house, year by year (engine/annals.ts): each year under its consuls, a rule where a new head takes over */
export function Annals({ s, newestFirst = false }: { s: GameState; newestFirst?: boolean }) {
  const years = annalsForView(s);
  if (!years.length) return <div class="card small muted">Nothing has been written in the annals yet. Each year's milestones and turning points are written up when the year ends.</div>;
  const shown = newestFirst ? [...years].reverse() : years;
  return (
    <div class="card annals">
      <CopyText text={() => annalsText(s)} label="Copy the annals as text" file="annals.txt" />
      {shown.map((a, i) => {
        // between two heads of the house, the rule names the one whose years come next in reading order
        const prev = shown[i - 1];
        const turn = prev && (newestFirst ? newHead(a, prev) : newHead(prev, a));
        return (
          <Fragment key={a.year}>
            {turn ? <div class="annal-gen"><span>The house passes from {newestFirst ? a.who : prev.who} to {newestFirst ? prev.who : a.who}</span></div> : null}
            <article class={`annal${a.open ? ' open' : ''}`}>
              <div class="annal-date">
                <div class="annal-year">{yearLabel(a.year)}</div>
                <div class="annal-auc">{aucLabel(a.year)}</div>
              </div>
              <div class="annal-body">
                {a.consuls ? <div class="annal-consuls">{a.consuls}</div> : null}
                {a.who || a.open ? <div class="annal-who">{a.who}{a.age > 0 ? `, ${a.age}` : ''}{a.open ? <span class="annal-open">{a.who ? ' · ' : ''}the year so far</span> : null}</div> : null}
                <YearWords a={a} />
              </div>
            </article>
          </Fragment>
        );
      })}
    </div>
  );
}

/** the Annals tab: the house's chronicle that outlives the log */
export function AnnalsView({ s }: { s: GameState }) {
  const [oldest, setOldest] = useState(false);
  return (
    <div>
      <Section title="Annals of the House" latin="Annales" right={<button class="btn small" onClick={() => setOldest(!oldest)}>{oldest ? 'Newest year first' : 'Oldest year first'}</button>} />
      <Intro s={s} tab="annals" />
      <Annals s={s} newestFirst={!oldest} />
      <WhatHappened s={s} />
    </div>
  );
}

/** What really happened (R705): the scenes he has lived through that an ancient writer tells, with the writer, and where the
 *  game goes its own way. Only what is behind him is here, so that it gives nothing away. */
export function WhatHappened({ s }: { s: GameState }) {
  const [all, setAll] = useState(false);
  const rows = [...(s.noted ?? [])].reverse();
  if (!rows.length) return null;
  const shown = all ? rows : rows.slice(0, 12);
  return (
    <>
      <Section title="What Really Happened" latin="Fontes" />
      <p class="small muted">The scenes you have lived through that come from an ancient writer, and what the game made up. {s.gameOver ? '' : ' What is still to come is not here.'}</p>
      <dl class="card fontes">
        {shown.map((n) => {
          const x = sourceOf(n.id, n.year);
          return x ? <Fragment key={n.id}><dt>{n.title}<span>{yearLabel(n.year)}</span></dt><dd>{x.src}.{noteOf(x) ? ` ${noteOf(x)}` : ''}</dd></Fragment> : null;
        })}
      </dl>
      {rows.length > shown.length ? <button class="btn small" onClick={() => setAll(true)}>Show all {rows.length}</button> : null}
    </>
  );
}

export function Chronicle({ s }: { s: GameState }) {
  const [filter, setFilter] = useState<string>('story'), [upTo, setUpTo] = useState(80); // a long life is a hundred screens of it on a phone: some at a time (R905)
  // the month-by-month results of routine actions ("Study Rhetoric: ...") are hidden unless asked for
  const actionNames = new Set(ACTIONS.flatMap((x) => [x.name, actionName(s, x)]));
  const routine = (l: (typeof s.log)[number]) => l.kind === 'info' && actionNames.has(l.text.split(':')[0]);
  const entries = [...byDate(s.log)].reverse().filter((l) => (filter === 'story' ? !routine(l) : filter === 'all' || l.kind === filter));
  // a word is underlined only the first time it appears on the page
  const seen = new Set<string>();
  const items = chronicleItems(entries.slice(0, 1200)).slice(0, 400);
  return (
    <div>
      <Section title="Chronicle" latin="Acta" right={
        <select value={filter} onChange={(e) => setFilter((e.target as HTMLSelectElement).value)}>
          {['story', 'all', 'event', 'politics', 'world', 'family', 'war', 'good', 'bad', 'info'].map((k) => <option value={k} key={k}>{k === 'story' ? 'the story (no routine)' : k === 'all' ? 'everything' : k === 'world' ? 'beyond the frontier' : k}</option>)}
        </select>
      } />
      <p class="small muted">The house's day-book, month by month. The years it remembers are kept in the <a href="#" onClick={(e) => { e.preventDefault(); store.setTab('annals'); }}>Annals</a>.</p>
      <div class="card">
        {/* a run of the same notice (an action's monthly results, a plague year's deaths) folds into one line */}
        {items.slice(0, upTo).map((it) => <LogItem it={it} seen={seen} key={it.key} />)}
        {items.length > upTo && <p><button class="btn" onClick={() => setUpTo(upTo + 120)}>Show what came before</button></p>}
      </div>
    </div>
  );
}

