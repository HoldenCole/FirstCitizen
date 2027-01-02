import { AlwaysPicker } from './mos';
import { mosDid } from '../engine/mos';
import { BANK, monthGives, nPoints, points, wouldLose } from '../engine/puncta';
import './vocatio.css';
import './alumnus.css';
import { DayWindow, onDay } from './alumnus';
import { coins } from './coins';
import { Rail, nextFeast } from './rail';
import { PageBand } from './pageBand';
import { Business } from './business';
import { RingLayer } from './ring';
import { Continue, EventWindow, Outcome } from './eventWindow';
import { sceneDate } from '../engine/sceneDate';
import { consulship, indiction } from '../engine/fasti';
import { placeLine } from '../engine/place';
import { imperialNames } from '../engine/factionNames';
import { upcoming, whenComing } from '../engine/calendar';
import { useEffect, useRef, useState } from 'preact/hooks';

import { World } from './world';
import { noteTime, store, useStore, type Tab, type Toast } from './store';
import type { GameState } from '../engine/game';
import { TitleScreen } from './title';
import { enterWorksIt, lastBy, choicesInView, moveFocus, scrollPane, setBy, tabForKey, tabKey, toggleFull, topWindow, typing, TAB_ORDER } from './keys';
import { calledFor, headsGroup, isNew, pagesShown, stepPage, WHAT_FOR } from './pages';
import { watchPad } from './pad';
import { atMap, VitaWar } from './vitaWar';
import { purseTip } from './purse';
import { accounts, monthNews, worthTelling, yearBehind } from './accounts';
import { monthAhead, monthSaid, toldLine } from './monthSaid';
import { seasonPlate } from './pageBand';
import { pledgeOf } from '../engine/bonds';
import { focusAction } from '../engine/focus';
import { endMonth } from '../engine/game';
import { MonthTurn } from './monthTurn';
import { cleanPending } from '../engine/events';
import { monthsFor } from '../data/world';
import { magistratesTurn } from '../engine/romanYear';
import { auc, player, yearLabel, influenceCap, dignitasFloor, popularityRest } from '../engine/util';
import { Modal, Marked, useHeightVar } from './common';
import { AskWindow, KeysWindow, SavesWindow } from './windows';
import { LexiconPanel } from './lexicon';
import { Actions, AnnalsView, Career, Chronicle, Estates, Overview } from './panels';
import { Senate } from './senate';
import { Gods } from './gods';
import { Family, Help, People, Republic } from './family';
import { HouseEnd } from './houseEnd';
import { onStage, StageWindow } from './stage';
import { onFloor, OratioWindow } from './oratio';
import { atPoll, ComitiaWindow, usePetitio } from './comitia';
import { FieldWindow, onField } from './fieldGame';
import { atPlot, PlotWindow } from './plotGame';
import { atOpus, OpusWindow } from './opusGame';
import { atPalus } from '../engine/palus';
import { PalusWindow } from './palus';
import { atStreet, LudusWindow, monthOn, monthWord, useStreet } from './vicus';
import { atCircus, CircusWindow } from './circusGame';
import { Decisions, newDecisions } from './decisions';
import { TooltipLayer } from './floating';
import { CheatMenu } from './cheats';
import { SettingsWindow } from './settings';
import { Tutorial, startTutorial, tutorialActive } from './tutorial';
import { cheatsUsed } from '../engine/cheats';
import { ViaWindow } from './via';
import { AmorWindow, COURTING } from './amor';
import { CharacterWindow } from './character';
import { MapWindow } from './provinceMap';
import { moodFor, play, setMood } from './sound';
import { SoundToggle } from './soundToggle';
import { rulesLine, rulesTip } from './rulesText';
import { plays } from './playing';

/** the contents list as it stands, for the keys and the controller that step through it */
const pagesNow = (s: GameState): readonly Tab[] => pagesShown(s, store.prefs, [store.tab]);
const NAMES: Record<Tab, string> = { overview: 'Overview', actions: 'Actions', decisions: 'Decisions', career: 'Career', senate: 'Senate', family: 'Family', estates: 'Estates', business: 'Business', people: 'Houses', republic: 'Republic', world: 'World', gods: 'Gods', chronicle: 'Chronicle', annals: 'Annals', help: 'Guide' };

export function App() {
  const st = useStore();
  const g = st.game;
  useEffect(() => { setMood(g ? moodFor(g) : 'peace'); }); // the music follows the house: war, mourning, a triumph
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || typing(e)) return;
      if ((e.key === 'f' || e.key === 'F') && !e.repeat) { e.preventDefault(); void toggleFull(); }
      // the arrows walk down a list of choices
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && (document.activeElement?.closest('.title-menu, .menu-list, .picker-list, .modal .opts, .modal-stage') || choicesInView())) { e.preventDefault(); moveFocus(e.key === 'ArrowUp' ? 'up' : 'down'); }
      // left and right walk along a row of words to choose from
      const row = (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && document.activeElement?.closest('.seg, .look-row .row, .ng-body .row');
      if (row) { e.preventDefault(); const all = [...row.querySelectorAll<HTMLElement>('button:not([disabled])')], i = all.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowLeft' ? -1 : 1); all[(i + all.length) % all.length]?.focus(); }
    };
    document.addEventListener('keydown', key);
    watchPad(padAct, () => { if (!store.pad) { store.pad = true; store.emit(); } });
    return () => document.removeEventListener('keydown', key);
  }, []);
  return (
    <>
      {g ? <GameScreen s={g} key={st.gameNo} /> : <TitleScreen key={st.gameNo} />}
      <AskWindow />
      {st.game && st.always && <AlwaysPicker s={st.game} />}
      <TooltipLayer />
      <Notes />
    </>
  );
}

/** The map, the tree and the chamber are the pages they stand on: no strip over them and nothing at their side. The chronicle
 *  and the annals would find their own lines again at the side. His own page has the hall across all of it, and the column under it. */
const OWN_ROOM: ReadonlySet<Tab> = new Set<Tab>(['world', 'family', 'senate', 'business']), NO_RAIL: ReadonlySet<Tab> = new Set<Tab>([...OWN_ROOM, 'overview', 'actions', 'chronicle', 'annals']);

/** What the controller's other buttons do: back, the tabs, the month's end, the menu. */
function padAct(a: 'back' | 'end' | 'prev' | 'next' | 'menu') {
  const press = (sel: string) => document.querySelector<HTMLElement>(sel)?.click();
  const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  const shut = document.querySelector('.fpop, .sound-toggle--open') ?? topWindow();
  if (a === 'back') {
    if (shut) { if (!(shut === topWindow() && !shut.querySelector('.modal-close'))) escape(); return; }
    if (!store.game || atMap(store.game)) { press('[data-back]'); return; }
    document.querySelector<HTMLElement>('.nav .active')?.focus();
  } else if (a === 'menu') { if (topWindow()?.querySelector('.menu-list')) escape(); else if (!store.game && !store.onMenu) press('[data-back]'); else store.onMenu?.(); }
  else if (shut) return;
  else if (!store.game) { if (a === 'prev') press('[data-back]'); if (a === 'next') press('.ng-next'); if (a === 'end') store.onEnd?.(); }
  else if (a === 'end') store.onEnd?.();
  else { store.setTab(stepPage(pagesNow(store.game), store.tab, a === 'next' ? 1 : -1)); requestAnimationFrame(() => { const n = document.querySelector<HTMLElement>('.nav .active'); n?.focus({ preventScroll: true }); n?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }); }
}

/** The notes in their corner. They wait while a window needs an answer, and stand above the tour's card. */
function Notes() {
  const st = useStore();
  const ref = useRef<HTMLDivElement>(null);
  useHeightVar(ref, '--notes-h');
  return <div ref={ref} class={`toasts at-${st.prefs.notePlace}`} role="status">{!st.notesWait && st.toasts.slice(0, Math.max(1, st.prefs.noteStack)).map((t) => <Note t={t} key={t.id} secs={noteTime(t.text, st.prefs.noteSecs)} />)}</div>;
}
function Note({ t, secs }: { t: Toast; secs: number }) {
  useEffect(() => {
    if (!secs) return;
    const h = setTimeout(() => store.dismiss(t.id), secs * 1000);
    return () => clearTimeout(h);
  }, [secs]);
  return (
    <div class={`toast ${t.tablet ? 'tablet' : t.title ? 'note' : ''}`} onClick={() => store.dismiss(t.id)} title="Click to dismiss">
      {t.title && <b class="toast-title">{t.title}</b>}
      <Marked text={t.text} />
    </div>
  );
}

// ————————————————— Game —————————————————
/** The colours of the age: the Republic's red, the Caesars' purple, the late empire's blue and gold. */
function eraDress(s: GameState): 'republic' | 'empire' | 'late' {
  return !imperialNames(s) ? 'republic' : s.year >= 284 ? 'late' : 'empire';
}

function GameScreen({ s }: { s: GameState }) {
  const st = store;
  const p = s.player;
  const pc = player(s);
  const [menu, setMenu] = useState(false);
  cleanPending(s);
  if (plays('race')) s.plays = 1; else delete s.plays; // the windows that told the games of the city give way (engine/circus.ts)
  const races = atCircus(s); // a day at the Circus (ui/circusGame.tsx)
  usePetitio(s);
  const talk = !races && onFloor(s), voted = !races && !talk && atPoll(s); // a trial or a debate that is played (ui/oratio.tsx), or an election (ui/comitia.tsx)
  const spoken = talk || voted;
  const staged = !races && !spoken && onStage(s); // a big moment takes the whole window (ui/stage.tsx)
  const field = !races && !staged && !spoken && onField(s); // ...and a battle is played there (ui/fieldGame.tsx)
  const plot = !races && !spoken && !staged && !field && !st.lastResult && atPlot(s); // his own plot (ui/plotGame.tsx)
  const opus = !races && !spoken && !staged && !field && !plot && !st.lastResult && atOpus(s); // his great work (ui/opusGame.tsx)
  const ludus = !races && !spoken && !staged && !field && !st.lastResult && atStreet(s), dies = !races && !spoken && !staged && !field && !ludus && !st.lastResult && onDay(s), wood = !races && !spoken && !staged && !field && !ludus && !dies && !st.lastResult && !!atPalus(s), boyMonth = monthWord(s); // a game of his boyhood (ui/vicus.tsx)
  useStreet(s, !!s.pending.length || !!st.lastResult || ludus || dies || wood);
  const told = !!st.lastResult && !(staged && st.stageSaid) && !s.gameOver;
  const pending = races || staged || spoken || field ? undefined : s.pending[0];
  // on a phone the row of pages runs off the screen: it follows the page, however that was opened
  useEffect(() => { if (innerWidth < 721) document.querySelector<HTMLElement>('.nav .active')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [st.tab]);
  // with actions left, the first click asks (on the button itself) and the second ends the month
  const losing = wouldLose(s) > 0, [armed, setArmed] = useState(false), lean = useRef(false), pressed = useRef(0);
  const doEnd = (quiet?: true) => {
    const at = performance.now(), twice = at - pressed.current < 350; pressed.current = at;
    if (s.pending.length || twice) return; // a double click is one press (R831)
    if (monthWord(s)) { if (!atStreet(s) && !onDay(s)) monthOn(s); return; } // a boy's month (R891): what it came to is on his page, and no window is laid over it
    if (wouldLose(s) > 0 && !(p.focus && focusAction(s, p.focus)) && !tutorialActive() && !armed && !quiet) { setArmed(true); setTimeout(() => setArmed(false), 4000); return; }
    setArmed(false);
    const before = p.money, told = s.log.length ? s.log[s.log.length - 1] : undefined;
    st.toasts = []; // last month's notes are last month's
    const focusName = p.focus && p.actionsLeft > (p.reserve ?? 0) ? focusAction(s, p.focus) : undefined;
    const rep = endMonth(s, st.vote === 'unset' ? pledgeOf(s)?.stance ?? 'abstain' : st.vote); // a promised vote is cast unless you choose otherwise
    st.vote = 'unset';
    play(s.gameOver ? 'death' : 'turn');
    const news = s.gameOver ? [] : monthNews(s, told), worth = worthTelling(s, news), page = st.prefs.monthPage && worth;
    if (!s.gameOver && !quiet) st.turnPage({ month: monthsFor(s.year)[s.month], year: yearLabel(s.year), under: magistratesTurn(s) && consulship(s) ? cap(consulship(s)) : undefined, lines: worth ? [...news.map(toldLine), ...(mosDid(s).length ? [`As always: ${mosDid(s).join(', ')}.`] : [])] : [], behind: s.month === 0 ? yearBehind(s, news).map(toldLine) : [], art: seasonPlate(s), said: monthSaid(s, worth ? news : []), ahead: monthAhead(s) });
    // on a small screen the note would lie over the page every month: the purse at the top says it, unless money was lost
    // (and then once, not every month of a lean year: it lay over the right side of the page, R728)
    const short = rep.income < rep.upkeep, newly = short && !lean.current; lean.current = short;
    if (!s.gameOver && !quiet && (newly || (innerWidth > 720 && !st.prefs.monthPage && news.length > 0))) st.tablet(`${monthsFor(s.year)[s.month]} ${yearLabel(s.year)}`, `${accounts(before, p.money, rep.income, rep.upkeep, focusName)}${focusName ? ' Your unused actions went to your focus.' : ''}`, page ? [] : news);
    st.commit();
  };
  // Enter ends the month (twice with actions left, as the button does) when no window is open
  const endRef = useRef(doEnd); endRef.current = doEnd; st.endNow = () => doEnd(true);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || (atMap(s) && !topWindow())) return; // at the war on his map the keys are the map's (ui/vitaWar.tsx, R742)
      const top = topWindow(), pop = document.querySelector<HTMLElement>('.fpop');
      if (e.key === 'Escape') {
        // the window on top shuts itself; over an event, which cannot be shut, and over the bare page, the menu opens
        if (!top && typing(e)) { (e.target as HTMLElement).blur(); return; }
        if (top ? !top.querySelector('.modal-close') && !st.game?.gameOver : !pop && !document.querySelector('.sound-toggle--open')) { e.preventDefault(); setMenu(true); }
        return;
      }
      if (typing(e)) return;
      if (e.key === 'PageDown' || e.key === 'PageUp') { e.preventDefault(); scrollPane(e.key === 'PageDown' ? 0.85 : -0.85); return; }
      if (e.key === 'Enter') {
        if ((e.target as HTMLElement | null)?.closest?.('.lex') && lastBy() !== 'pointer') return; // a word being read about is not the end of the month
        if (e.repeat) { e.preventDefault(); return; } // a key held down does not run the months away
        const on = (e.target as HTMLElement | null)?.closest?.('button, a, summary, label, [role=button], [tabindex]:not([tabindex="-1"]):not(.lex)');
        if (enterWorksIt(!!on, lastBy())) return; // a control reached by the keyboard: Enter works it
        if (top) { if (top.querySelector('[data-result]')) { e.preventDefault(); st.readResult(); } return; } // Enter dismisses a result
        e.preventDefault();
        if (pop) { const b = pop.querySelector<HTMLElement>('.btn.primary:not([disabled])'); if (b) { setBy('keys'); b.focus(); } return; } // first to the button, then through it
        endRef.current();
        return;
      }
      if (top || pop) return;
      // from the page's name or the bare page, the down arrow goes to the first thing that can be done here
      if (e.key === 'ArrowDown' && (st.tab === 'actions' || st.tab === 'decisions') && !document.activeElement?.closest('.main > *')) {
        const first = document.querySelector<HTMLElement>('.main .ct [data-spot], .main .act-row, .main .drow');
        if (first) { e.preventDefault(); setBy('keys'); first.focus({ preventScroll: true }); first.scrollIntoView({ block: 'nearest' }); return; }
      }
      const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (step && document.activeElement?.matches('.drow')) { // and then from one decision to the next
        const all = [...document.querySelectorAll<HTMLElement>('.main .drow')], next = all[all.indexOf(document.activeElement as HTMLElement) + step];
        e.preventDefault(); if (next) { next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest' }); } return;
      }
      const to = e.key === ']' || e.key === '[' ? stepPage(pagesNow(st.game!), st.tab, e.key === ']' ? 1 : -1) : tabForKey(e.key, st.tab);
      if (to) { e.preventDefault(); st.setTab(to); }
    };
    document.addEventListener('keydown', key);
    st.onEnd = () => endRef.current();
    st.onMenu = () => setMenu(true);
    return () => { st.onEnd = st.onMenu = undefined; document.removeEventListener('keydown', key); };
  }, []);
  const badges: Partial<Record<Tab, number>> = {
    senate: s.senate.motion && pc.senator && p.inRome && !s.senate.motion.playerSpoke ? 1 : 0,
    decisions: newDecisions(s),
  };
  const asks = [st.tab, ...(['senate', 'decisions'] as const).filter((t) => badges[t])], pages = pagesShown(s, st.prefs, asks), calls = calledFor(s, st.prefs, asks).join(' ');
  useEffect(() => { if (calls) st.setPrefs({ called: [...(st.prefs.called ?? []), ...calls.split(' ') as Tab[]] }); }, [calls]);
  return (
    <div class="app" data-era={eraDress(s)}>
      <div class="topbar">
        <button type="button" class="brand" onClick={() => setMenu(true)} title="Menu (Escape)" aria-label="Menu"><svg class="brand-bars" viewBox="0 0 20 16" width="20" height="16" aria-hidden="true"><path d="M0 1.5H20M0 8H20M0 14.5H20" stroke="currentColor" stroke-width="1.6" /></svg><span class="brand-name">{'First '}{'Citizen'}</span></button>
        <span class="date">{monthsFor(s.year)[sceneDate(s)[1]]} {yearLabel(sceneDate(s)[0])} <span class="auc">{((d) => (indiction(d) ? `indiction ${indiction(d)}` : `AUC ${auc(d.year)}`))({ year: sceneDate(s)[0], month: sceneDate(s)[1] })}</span>{(() => { const l = placeLine(s); return l ? <span class="place" data-tip={`Where you are: ${l}`}>{l}</span> : null; })()}{consulship(s) ? <span class="cos" style={sceneDate(s)[0] !== s.year ? { visibility: 'hidden' } : undefined} title={`Romans named each year after its two consuls: ${consulship(s)}`}>{cap(consulship(s))}</span> : null}<Ahead s={s} /></span>
        <div class="res">
          <Res k="money" lbl="Denarii" n={p.money} val={coins(p.money)} tip={`Your cash. ${purseTip(s)}`} bad={p.money < 0} />
          <Res k="dignitas" lbl="Dignitas" n={pc.dignitas} val={String(pc.dignitas)} tip={`Prestige: your standing among the Roman elite. Your offices and triumphs guarantee ${dignitasFloor(s)}; anything above that fades by about 1% of the excess each month${pc.dignitas > dignitasFloor(s) ? ` (about −${Math.max(1, Math.round((pc.dignitas - dignitasFloor(s)) * 0.01))} a month now)` : ''}. Hold office to raise the floor.`} />
          <Res k="influence" lbl="Influence" n={p.influence} val={String(Math.floor(p.influence))} tip={`Political capital to spend on lobbying, laws and favours. The most you can hold now is ${influenceCap(s)}: it rises with your rank (office) and your dignitas.`} />
          <Res k="popularity" lbl="Popularity" n={Math.round(p.popularity)} val={String(Math.round(p.popularity))} tip={`Favour of the common people. Left alone it drifts back towards ${popularityRest(s)} (a little each month); higher office raises that level.`} />
          <Res k="health" lbl="Health" n={Math.round(pc.health)} val={String(Math.round(pc.health))} tip="If it reaches zero, you die." bad={pc.health < 30} />
          <Res k="stress" lbl="Stress" n={Math.round(p.stress)} worse val={String(Math.round(p.stress))} tip="High stress harms health and costs actions." bad={p.stress > 70} />
        </div>
        <div class="ap" tabIndex={0} data-tip={`What you can do now. Next month brings ${points(monthGives(s, s.flags.lostActions ?? 0))} more. What you do not use is kept, up to ${points(BANK)}. Small things take 1 point, a day's work 2, great ones up to 6.`}><b>{points(p.actionsLeft)}<i> of {points(BANK)}</i></b><span>action points</span></div>
        <SoundToggle />
        <button class={`end-btn ${armed && losing ? 'armed' : ''}`} onClick={() => doEnd()} disabled={!!s.pending.length || !!s.gameOver}>{/* both faces of the button lie in one place, so that it keeps its width and the bar does not move */}<span class="end-faces"><span aria-hidden={armed && losing}>{boyMonth ?? 'End Month'}</span><span aria-hidden={!armed || !losing}>End anyway?</span></span><kbd class="key">{st.pad ? 'X' : 'Enter'}</kbd></button>
        {armed && losing && <span class="end-ask" role="status">You can keep {points(BANK)}: {nPoints(wouldLose(s))} will be lost</span>}
      </div>
      <div class={`body ${NO_RAIL.has(st.tab) ? 'no-rail' : ''}`}>
        <nav class="nav">
          {pages.map((id) => (
            <button class={`${st.tab === id ? 'active' : ''} ${headsGroup(pages, id) ? 'nav-first' : ''}`} aria-current={st.tab === id ? 'page' : undefined} data-tab={id} data-key={tabKey(id)} onClick={() => st.setTab(id)} key={id}>
              <span class="nav-name">{id === 'republic' && imperialNames(s) ? 'Empire' : NAMES[id]}</span>
              {badges[id] ? <span class="badge">{badges[id]}</span> : isNew(st.prefs, id) ? <span class="badge nav-new">new</span> : null}
            </button>
          ))}
          {pages.length < TAB_ORDER.length && <button class="nav-more" onClick={() => st.setPrefs({ pages: 'all' })} data-tip="One more opens each month. This opens them all now."><span class="nav-name">All pages</span></button>}
        </nav>
        <main class="main" tabIndex={-1}>
          {!OWN_ROOM.has(st.tab) && st.tab !== 'overview' && st.tab !== 'actions' && <PageBand s={s} tab={st.tab} />}
          {st.firstLook === st.tab && <p class="first-look">{WHAT_FOR[st.tab]}</p>}
          {st.tab === 'overview' && <Overview s={s} />}
          {st.tab === 'actions' && <Actions s={s} />}
          {st.tab === 'decisions' && <Decisions s={s} />}
          {st.tab === 'career' && <Career s={s} />}
          {st.tab === 'senate' && <Senate s={s} />}
          {st.tab === 'family' && <Family s={s} />}
          {st.tab === 'estates' && <Estates s={s} />}
          {st.tab === 'business' && <Business s={s} />}
          {st.tab === 'people' && <People s={s} />}
          {st.tab === 'republic' && <Republic s={s} />}
          {st.tab === 'world' && <World s={s} />}
          {st.tab === 'gods' && <Gods s={s} />}
          {st.tab === 'chronicle' && <Chronicle s={s} />}
          {st.tab === 'annals' && <AnnalsView s={s} />}
          {st.tab === 'help' && <Help s={s} />}
        </main>
        {!NO_RAIL.has(st.tab) && <aside class="side"><Rail s={s} /></aside>}
      </div>
      {/* the map stays open under events and results, so an order given from it keeps your place */}
      <RingLayer s={s} />
      {!st.personId && st.mapView && !s.gameOver && <MapWindow s={s} v={st.mapView} />}
      <VitaWar s={s} />
      {/* what came of the last answer is read before the next question is put */}
      {races && !told && <CircusWindow s={s} key={`${s.circus!.day!.y}-${s.circus!.day!.m}`} />}
      {opus && <OpusWindow s={s} />}
      {ludus && <LudusWindow s={s} />}
      {wood && <PalusWindow s={s} />}
      {dies && <DayWindow s={s} />}
      {plot && <PlotWindow s={s} key={`${s.machinae!.now!.who}-${s.machinae!.now!.at}`} />}
      {talk && !told && <OratioWindow s={s} />}
      {voted && !told && <ComitiaWindow s={s} />}
      {staged && !told && <StageWindow s={s} />}
      {field && !told && <FieldWindow s={s} />}
      {(told ? st.lastResult?.scene : pending) && !s.gameOver && <EventWindow s={s} told={told ? st.lastResult : undefined} />}
      {!pending && !races && !staged && !spoken && !field && !plot && !told && st.personId && !s.gameOver && <CharacterWindow s={s} id={st.personId} />}
      {!pending && !races && !staged && !spoken && !field && !plot && !told && !st.personId && st.roadId && !s.gameOver && (st.roadId === COURTING ? <AmorWindow s={s} /> : <ViaWindow s={s} id={st.roadId} key={st.roadId} />)}
      {menu && <GameMenu s={s} onClose={() => setMenu(false)} />}
      {told && st.lastResult && !st.lastResult.scene && (
        <Modal onClose={() => st.readResult()}>
          <h2>{st.lastResult.title}</h2>
          <Outcome s={s} text={st.lastResult.text} />
          <Continue />
        </Modal>
      )}
      {s.gameOver && !staged && !field && <HouseEnd s={s} />}
      <MonthTurn />
      {!atMap(s) && <Tutorial s={s} />}
    </div>
  );
}

/** labels that fit a sixth of a phone's width */
const SHORT_LBL: Record<string, string> = { Influence: 'Influ.', Popularity: 'Popul.', Dignitas: 'Dignit.' };

/** What a figure at the top has changed by, shown under it for a few seconds: it waits while a window is read, so that the
 *  change is seen when the page is. */
/** What has changed, and over how many months: half a year passed at once is one figure (R849). */
function useChange(n: number): [by: number, months: number] {
  const st = useStore(), was = useRef(n), [d, setD] = useState(0), waits = st.notesWait, now = st.game?.stats.monthsPlayed ?? 0, seen = useRef(now), from = useRef(now);
  useEffect(() => { const by = n - was.current; was.current = n; if (by) { if (!d) from.current = seen.current; setD((x) => x + by); } seen.current = now; }, [n, now]);
  useEffect(() => { if (!d || waits) return; const h = setTimeout(() => setD(0), 5000); return () => clearTimeout(h); }, [d, waits]);
  return [waits ? 0 : d, now - from.current];
}
function Res({ k, lbl, val, tip, bad, n, worse }: { k: string; lbl: string; val: string; tip: string; bad?: boolean; n: number; worse?: boolean }) {
  const [d, over] = useChange(n);
  return (
    <div class="res-item" data-res={k} data-tip={tip}>
      <span class="lbl"><span class="lbl-long">{lbl}</span><span class="lbl-short">{SHORT_LBL[lbl] ?? lbl}</span></span>
      <span class="val" style={bad ? { color: '#ff9b84' } : undefined}>{val}</span>
      {d ? <span class={`res-by ${(d > 0) !== !!worse ? 'up' : 'down'}`} key={`${n}`}>{k === 'money' && over > 1 ? <small class="res-over">in {over} months</small> : null}{d > 0 ? '+' : '−'}{coins(Math.abs(d))}</span> : null}
    </div>
  );
}

type Sub = 'saves' | 'settings' | 'keys' | 'lexicon' | 'cheats';
function GameMenu({ s, onClose }: { s: GameState; onClose: () => void }) {
  const [sub, setSub] = useState<Sub>();
  const last = useRef<Sub | undefined>(undefined);
  const list = useRef<HTMLDivElement>(null);
  const back = () => setSub(undefined);
  // back from one of its windows, the menu stands where you left it
  useEffect(() => { if (sub) last.current = sub; else if (last.current) list.current?.querySelector<HTMLElement>(`[data-sub="${last.current}"]`)?.focus(); }, [sub]);
  const leave = (anew: boolean) => { store.saveNow(); store.wantsNew = anew; store.setGame(undefined); };
  if (sub === 'saves') return <SavesWindow s={s} onClose={back} />;
  if (sub === 'lexicon') return <Modal onClose={back}><LexiconPanel year={s.year} /></Modal>;
  if (sub === 'cheats') return <CheatMenu s={s} onClose={() => { back(); onClose(); }} />;
  if (sub === 'settings') return <SettingsWindow onClose={back} />;
  if (sub === 'keys') return <KeysWindow onClose={back} />;
  const go = (id: Sub, name: string, what: string) => <button data-sub={id} onClick={() => setSub(id)}><b>{name}</b><span>{what}</span></button>;
  return (
    <Modal onClose={onClose}>
      <h2>Menu</h2>
      <div class="menu-list" ref={list}>
        <button data-first onClick={onClose}><b>Return to Rome</b></button>
        {go('saves', 'Saved games', 'keep this life, open another, carry one elsewhere')}
        {go('settings', 'Settings', 'the look, the size of the letters, sound, notes and windows')}
        {!matchMedia('(pointer: coarse) and (hover: none)').matches && go('keys', 'Keys and controller', 'what each key and button does')}{/* a phone has neither */}
        <button onClick={() => { store.setTab('help'); onClose(); }}><b>Guide</b><span>how the game is played</span></button>
        <button onClick={() => { startTutorial(); onClose(); }}><b>Tour</b><span>the guided first month again</span></button>
        {go('lexicon', 'Lexicon', 'the Roman words')}
        <button onClick={() => leave(true)}><b>Begin another life</b><span>this one is kept until the new one starts</span></button>
        <button onClick={() => leave(false)}><b>Title screen</b><span>this life is saved, and waits there</span></button>
      </div>
      <p class="small muted" style={{ marginTop: 12 }} data-tip={rulesTip(s)}>The rules of this world: {rulesLine(s)}.</p>
      <p class="small muted" style={{ marginTop: 4 }}>World number {s.seed}{cheatsUsed(s) ? `. Cheats used ${cheatsUsed(s)} times` : ''}. <button class="linky" data-sub="cheats" onClick={() => setSub('cheats')}>Cheats</button></p>
    </Modal>
  );
}

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** What the calendar holds next, on one line under the date: the festival, and the nearest date of your own. */
function Ahead({ s }: { s: GameState }) {
  const coming = upcoming(s);
  const own = coming[0], feast = nextFeast(s);
  // the nearer of the two first, since a narrow bar cuts the end of the line; and a feast that is both is named once
  // a scene of the month before is on the screen, and the bar gives its date: what this month holds waits until it is over (R842)
  const past = sceneDate(s)[0] !== s.year || sceneDate(s)[1] !== s.month;
  const parts = [...(own ? [own] : []), ...(feast && !own?.text.endsWith(feast.text) ? [feast] : [])].sort((a, b) => a.months - b.months).map((c) => `${c.text} ${whenComing(c)}`);
  if (!parts.length) return null;
  const tip = [...coming.map((c) => `${cap(c.text)}: ${whenComing(c)}`), 'The festivals of the year: Lupercalia and Parentalia (Feb), Megalesia (Apr), Floralia (May), Ludi Romani (Sep), the October Horse (Oct), Ludi Plebeii (Nov), Saturnalia (Dec). You keep them only when in Rome.'].join('\n');
  return <span class="next-fest" style={past ? { visibility: 'hidden' } : undefined} data-tip={tip}>{cap(parts.join('; '))}</span>;
}
