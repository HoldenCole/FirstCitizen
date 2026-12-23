import { deathTold, lifeTold } from '../engine/lastPage';
import { Rail, nextFeast } from './rail';
import { LifeStrip } from './lifeStrip';
import { PageBand } from './pageBand';
import { Continue, EventWindow, Outcome } from './eventWindow';
import { sceneDate } from '../engine/sceneDate';
import { consulship, indiction } from '../engine/fasti';
import { placeLine } from '../engine/place';
import { imperialNames } from '../engine/factionNames';
import { upcoming, whenText } from '../engine/calendar';
import { useEffect, useRef, useState } from 'preact/hooks';

import { World } from './world';
import { noteTime, store, useStore, type Tab, type Toast } from './store';
import type { GameState } from '../engine/game';
import { TitleScreen } from './title';
import { enterWorksIt, lastBy, choicesInView, moveFocus, scrollPane, setBy, tabForKey, tabKey, toggleFull, topWindow, typing, TAB_GROUPS, TAB_ORDER } from './keys';
import { watchPad } from './pad';
import { accounts, monthNews, worthTelling, yearBehind } from './accounts';
import { seasonPlate } from './pageBand';
import { pledgeOf } from '../engine/bonds';
import { focusAction } from '../engine/focus';
import { endMonth } from '../engine/game';
import { MonthTurn } from './monthTurn';
import { highPoints } from '../engine/highPoints';
import { cleanPending } from '../engine/events';
import { monthsFor } from '../data/world';
import { magistratesTurn } from '../engine/romanYear';
import { auc, fmtMoney, player, yearLabel, influenceCap, dignitasFloor, popularityRest, age } from '../engine/util';
import { Modal, Marked, useHeightVar } from './common';
import { AskWindow, KeysWindow, SavesWindow } from './windows';
import { LexiconPanel } from './lexicon';
import { Actions, Annals, AnnalsView, Career, Chronicle, Estates, Overview } from './panels';
import { Senate } from './senate';
import { Gods } from './gods';
import { Family, Help, People, Republic } from './family';
import { legacyScore } from '../engine/family';
import { onStage, StageWindow } from './stage';
import { Procession } from './scenes';
import { Decisions, newDecisions } from './decisions';
import { TooltipLayer } from './floating';
import { CheatMenu } from './cheats';
import { SettingsWindow } from './settings';
import { Tutorial, startTutorial, tutorialActive } from './tutorial';
import { cheatsUsed } from '../engine/cheats';
import { CharacterWindow } from './character';
import { MapWindow } from './provinceMap';
import { moodFor, play, setMood } from './sound';
import { SoundToggle } from './soundToggle';
import { legacyLines } from '../engine/legacyLines';
import { abroadLegacy } from '../engine/famaExterna';
import { rulesLine, rulesTip } from './rulesText';

const NAMES: Record<Tab, string> = { overview: 'Overview', actions: 'Actions', decisions: 'Decisions', career: 'Career', senate: 'Senate', family: 'Family', estates: 'Estates', people: 'Houses', republic: 'Republic', world: 'World', gods: 'Gods', chronicle: 'Chronicle', annals: 'Annals', help: 'Guide' };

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
      <TooltipLayer />
      <Notes />
    </>
  );
}

/** The map, the tree and the chamber are the pages they stand on: no strip over them and nothing at their side. The chronicle
 *  and the annals would find their own lines again at the side. */
const OWN_ROOM: ReadonlySet<Tab> = new Set<Tab>(['world', 'family', 'senate']), NO_RAIL: ReadonlySet<Tab> = new Set<Tab>([...OWN_ROOM, 'chronicle', 'annals']);

/** What the controller's other buttons do: back, the tabs, the month's end, the menu. */
function padAct(a: 'back' | 'end' | 'prev' | 'next' | 'menu') {
  const press = (sel: string) => document.querySelector<HTMLElement>(sel)?.click();
  const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  const shut = document.querySelector('.fpop, .sound-toggle--open') ?? topWindow();
  if (a === 'back') {
    if (shut) { if (!(shut === topWindow() && !shut.querySelector('.modal-close'))) escape(); return; }
    if (!store.game) { press('[data-back]'); return; }
    document.querySelector<HTMLElement>('.nav .active')?.focus();
  } else if (a === 'menu') { if (topWindow()?.querySelector('.menu-list')) escape(); else store.onMenu?.(); }
  else if (shut) return;
  else if (!store.game) { if (a === 'prev') press('[data-back]'); if (a === 'next') press('.ng-next'); }
  else if (a === 'end') store.onEnd?.();
  else { store.setTab(tabForKey(a === 'next' ? ']' : '[', store.tab)!); requestAnimationFrame(() => { const n = document.querySelector<HTMLElement>('.nav .active'); n?.focus({ preventScroll: true }); n?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }); }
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
  const staged = onStage(s); // a big moment takes the whole window (ui/stage.tsx)
  const told = !!st.lastResult && !(staged && st.stageSaid) && !s.gameOver;
  const pending = staged ? undefined : s.pending[0];
  // on a phone the row of pages runs off the screen: it follows the page, however that was opened
  useEffect(() => { if (innerWidth < 721) document.querySelector<HTMLElement>('.nav .active')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [st.tab]);
  // with actions left, the first click asks (on the button itself) and the second ends the month
  const [armed, setArmed] = useState(false);
  const doEnd = () => {
    if (s.pending.length) return;
    if (p.actionsLeft > 0 && !(p.focus && focusAction(s, p.focus)) && !tutorialActive() && !armed) { setArmed(true); setTimeout(() => setArmed(false), 4000); return; }
    setArmed(false);
    const before = p.money, told = s.log.length ? s.log[s.log.length - 1] : undefined;
    st.toasts = []; // last month's notes are last month's
    const focusName = p.focus && p.actionsLeft > 0 ? focusAction(s, p.focus) : undefined;
    const rep = endMonth(s, st.vote === 'unset' ? pledgeOf(s)?.stance ?? 'abstain' : st.vote); // a promised vote is cast unless you choose otherwise
    st.vote = 'unset';
    play(s.gameOver ? 'death' : 'turn');
    const news = s.gameOver ? [] : monthNews(s, told), worth = worthTelling(s, news), page = st.prefs.monthPage && worth;
    if (!s.gameOver) st.turnPage({ month: monthsFor(s.year)[s.month], year: yearLabel(s.year), under: magistratesTurn(s) && consulship(s) ? cap(consulship(s)) : undefined, lines: worth ? news : [], behind: s.month === 0 ? yearBehind(s, news) : [], art: seasonPlate(s) });
    // on a small screen the note would lie over the page every month: the purse at the top says it, unless money was lost
    if (!s.gameOver && (innerWidth > 720 || rep.income < rep.upkeep)) st.tablet(`${monthsFor(s.year)[s.month]} ${yearLabel(s.year)}`, `${accounts(before, p.money, rep.income, rep.upkeep, focusName)}${focusName ? ' Your unused actions went to your focus.' : ''}`, page ? [] : news);
    st.commit();
  };
  // Enter ends the month (twice with actions left, as the button does) when no window is open
  const endRef = useRef(doEnd); endRef.current = doEnd;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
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
        const first = document.querySelector<HTMLElement>('.main .act-row, .main .drow');
        if (first) { e.preventDefault(); setBy('keys'); first.focus({ preventScroll: true }); first.scrollIntoView({ block: 'nearest' }); return; }
      }
      const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (step && document.activeElement?.matches('.drow')) { // and then from one decision to the next
        const all = [...document.querySelectorAll<HTMLElement>('.main .drow')], next = all[all.indexOf(document.activeElement as HTMLElement) + step];
        e.preventDefault(); if (next) { next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest' }); } return;
      }
      const to = tabForKey(e.key, st.tab);
      if (to) { e.preventDefault(); st.setTab(to); }
    };
    document.addEventListener('keydown', key);
    st.onEnd = () => endRef.current();
    st.onMenu = () => setMenu(true);
    return () => { st.onEnd = st.onMenu = undefined; document.removeEventListener('keydown', key); };
  }, []);
  const badges: Partial<Record<Tab, number>> = {
    senate: s.senate.motion && pc.senator && p.inRome && !s.senate.motion.playerSpoke ? 1 : 0,
    actions: p.actionsLeft,
    decisions: newDecisions(s),
  };
  return (
    <div class="app" data-era={eraDress(s)}>
      <div class="topbar">
        <button type="button" class="brand" onClick={() => setMenu(true)} title="Menu (Escape)" aria-label="Menu"><svg class="brand-bars" viewBox="0 0 20 16" width="20" height="16" aria-hidden="true"><path d="M0 1.5H20M0 8H20M0 14.5H20" stroke="currentColor" stroke-width="1.6" /></svg><span class="brand-name">{'First '}{'Citizen'}</span></button>
        <span class="date">{monthsFor(s.year)[sceneDate(s)[1]]} {yearLabel(sceneDate(s)[0])} <span class="auc">{indiction(s) ? `indiction ${indiction(s)}` : `AUC ${auc(s.year)}`}</span>{(() => { const l = placeLine(s); return l ? <span class="place" data-tip={`Where you are: ${l}`}>{l}</span> : null; })()}{consulship(s) ? <span class="cos" title={`Romans named each year after its two consuls: ${consulship(s)}`}>{cap(consulship(s))}</span> : null}<Ahead s={s} /></span>
        <div class="res">
          <Res lbl="Denarii" n={p.money} val={fmtMoney(p.money)} tip="Your cash. Income and upkeep are settled at the end of each month." bad={p.money < 0} />
          <Res lbl="Dignitas" n={pc.dignitas} val={String(pc.dignitas)} tip={`Prestige: your standing among the Roman elite. Your offices and triumphs guarantee ${dignitasFloor(s)}; anything above that fades by about 1% of the excess each month${pc.dignitas > dignitasFloor(s) ? ` (about −${Math.max(1, Math.round((pc.dignitas - dignitasFloor(s)) * 0.01))} a month now)` : ''}. Hold office to raise the floor.`} />
          <Res lbl="Influence" n={p.influence} val={String(p.influence)} tip={`Political capital to spend on lobbying, laws and favours. The most you can hold now is ${influenceCap(s)}: it rises with your rank (office) and your dignitas.`} />
          <Res lbl="Popularity" n={Math.round(p.popularity)} val={String(Math.round(p.popularity))} tip={`Favour of the common people. Left alone it drifts back towards ${popularityRest(s)} (a little each month); higher office raises that level.`} />
          <Res lbl="Health" n={Math.round(pc.health)} val={String(Math.round(pc.health))} tip="If it reaches zero, you die." bad={pc.health < 30} />
          <Res lbl="Stress" n={Math.round(p.stress)} worse val={String(Math.round(p.stress))} tip="High stress harms health and costs actions." bad={p.stress > 70} />
        </div>
        <div class="pips" title="Actions left this month">{Array.from({ length: Math.max(3, p.actionsLeft) }, (_, i) => <span class={`pip ${i < p.actionsLeft ? 'on' : ''}`} key={i} />)}</div>
        <SoundToggle />
        <button class={`end-btn ${armed ? 'armed' : ''}`} onClick={doEnd} disabled={!!s.pending.length || !!s.gameOver}>{armed ? `${p.actionsLeft > 0 ? `${p.actionsLeft} action${p.actionsLeft > 1 ? 's' : ''} unused. ` : ''}End anyway?` : 'End Month'}<kbd class="key">{st.pad ? 'X' : 'Enter'}</kbd></button>
      </div>
      <div class={`body ${NO_RAIL.has(st.tab) ? 'no-rail' : ''}`}>
        <nav class="nav">
          {TAB_ORDER.map((id) => (
            <button class={`${st.tab === id ? 'active' : ''} ${TAB_GROUPS.some((g, i) => i > 0 && g[0] === id) ? 'nav-first' : ''}`} aria-current={st.tab === id ? 'page' : undefined} data-tab={id} data-key={tabKey(id)} onClick={() => st.setTab(id)} key={id}>
              <span class="nav-name">{id === 'republic' && imperialNames(s) ? 'Empire' : NAMES[id]}</span>
              {badges[id] ? <span class="badge">{badges[id]}</span> : null}
            </button>
          ))}
        </nav>
        <main class="main" tabIndex={-1}>
          {!OWN_ROOM.has(st.tab) && <PageBand s={s} tab={st.tab} />}
          {st.tab === 'overview' && <Overview s={s} />}
          {st.tab === 'actions' && <Actions s={s} />}
          {st.tab === 'decisions' && <Decisions s={s} />}
          {st.tab === 'career' && <Career s={s} />}
          {st.tab === 'senate' && <Senate s={s} />}
          {st.tab === 'family' && <Family s={s} />}
          {st.tab === 'estates' && <Estates s={s} />}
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
      {!st.personId && st.mapView && !s.gameOver && <MapWindow s={s} v={st.mapView} />}
      {/* what came of the last answer is read before the next question is put */}
      {staged && !told && <StageWindow s={s} />}
      {(told ? st.lastResult?.scene : pending) && !s.gameOver && <EventWindow s={s} told={told ? st.lastResult : undefined} />}
      {!pending && !staged && !told && st.personId && !s.gameOver && <CharacterWindow s={s} id={st.personId} />}
      {menu && <GameMenu s={s} onClose={() => setMenu(false)} />}
      {told && st.lastResult && !st.lastResult.scene && (
        <Modal onClose={() => st.readResult()}>
          <h2>{st.lastResult.title}</h2>
          <Outcome s={s} text={st.lastResult.text} />
          <Continue />
        </Modal>
      )}
      {s.gameOver && !staged && <GameOver s={s} />}
      <MonthTurn />
      <Tutorial s={s} />
    </div>
  );
}

/** labels that fit a sixth of a phone's width */
const SHORT_LBL: Record<string, string> = { Influence: 'Influ.', Popularity: 'Popul.', Dignitas: 'Dignit.' };

/** What a figure at the top has changed by, shown under it for a few seconds: it waits while a window is read, so that the
 *  change is seen when the page is. */
function useChange(n: number): number {
  const st = useStore(), was = useRef(n), [d, setD] = useState(0), waits = st.notesWait;
  useEffect(() => { const by = n - was.current; was.current = n; if (by) setD((x) => x + by); }, [n]);
  useEffect(() => { if (!d || waits) return; const h = setTimeout(() => setD(0), 5000); return () => clearTimeout(h); }, [d, waits]);
  return waits ? 0 : d;
}
function Res({ lbl, val, tip, bad, n, worse }: { lbl: string; val: string; tip: string; bad?: boolean; n: number; worse?: boolean }) {
  const d = useChange(n);
  return (
    <div class="res-item" data-tip={tip}>
      <span class="lbl"><span class="lbl-long">{lbl}</span><span class="lbl-short">{SHORT_LBL[lbl] ?? lbl}</span></span>
      <span class="val" style={bad ? { color: '#ff9b84' } : undefined}>{val}</span>
      {d ? <span class={`res-by ${(d > 0) !== !!worse ? 'up' : 'down'}`} key={`${n}`}>{d > 0 ? '+' : '−'}{fmtMoney(Math.abs(d))}</span> : null}
    </div>
  );
}

function GameOver({ s }: { s: GameState }) {
  const [annals, setAnnals] = useState(false), g = s.gameOver!, told = highPoints(s);
  return (
    <Modal>
      <Procession s={s} />
      <h2>{s.gameOver!.title ?? 'The End of a House'}</h2>
      {s.people[s.playerId] && <LifeStrip s={s} dead={s.people[s.playerId]} last={age(s, s.people[s.playerId])} />}
      {g.cause && !g.title && <div class="text last-told">{deathTold(s, g.cause).split('\n\n').map((p, i) => <p key={i}>{p}</p>)}</div>}
      {s.people[s.playerId] && !s.people[s.playerId].alive && <div class="text last-told">{lifeTold(s).map((p, i) => <p key={i}>{p}</p>)}</div>}
      <div class="text" style={{ whiteSpace: 'pre-line' }}>{g.cause && !g.title ? g.reason.replace(/^.*? died without an heir/, 'He left no heir') : g.reason}</div>
      {s.sflags.epitaph ? <div class="text" style={{ textAlign: 'center', fontStyle: 'italic' }}>On the stone by the road: “{s.sflags.epitaph}”</div> : null}
      {s.sflags.portrait ? <div class="text" style={{ textAlign: 'center', fontStyle: 'italic' }}>In the atrium his bust stands, {s.sflags.portrait}.</div> : null}
      <div class="card">
        <div><b>Legacy score: {legacyScore(s).toLocaleString()}</b></div>
        {cheatsUsed(s) > 0 && <div class="small muted">Cheats were used in this game ({cheatsUsed(s)}).</div>}
        <div class="small">Generations: {s.player.generation} · Triumphs: {s.player.triumphs} · Laws carried: {s.stats.lawsPassed} · Years played: {Math.round(s.stats.monthsPlayed / 12)}</div>
        {legacyLines(s).length > 0 && <div class="small" style={{ marginTop: 6 }}><b>What he left</b><ul>{legacyLines(s).map((l, i) => <li key={i}>{l}</li>)}</ul></div>}
        {abroadLegacy(s).length > 0 && <div class="small" style={{ marginTop: 6 }}><b>His name abroad</b><ul>{abroadLegacy(s).map((l, i) => <li key={i}>{l}</li>)}</ul></div>}
        {told.length > 1 && <><div class="small" style={{ marginTop: 6 }}><b>What the house remembers</b></div>
        <ul class="small">{told.map((h, i) => <li key={i}>{h}</li>)}</ul></>}
      </div>
      {annals ? <div class="annals-scroll" ref={(el) => { if (el && !el.dataset.met) { el.dataset.met = '1'; requestAnimationFrame(() => el.scrollIntoView({ block: 'start' })); } }}><Annals s={s} /></div> : null}
      <div style={{ textAlign: 'center', display: 'flex', gap: 8, justifyContent: 'center' }}>
        <button class="btn" onClick={() => setAnnals(!annals)}>{annals ? 'Close the annals' : 'Read the annals of the house'}</button>
        <button class="btn primary" data-first onClick={() => { store.saveNow(); store.wantsNew = true; store.setGame(undefined); }}>Begin a new house</button>
        <button class="btn" onClick={() => { store.saveNow(); store.wantsNew = false; store.setGame(undefined); }}>Title</button>
      </div>
    </Modal>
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
        {go('keys', 'Keys and controller', 'what each key and button does')}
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
  const own = coming[0];
  const feast = nextFeast(s), fest = feast ? `${feast.text} ${whenText(feast.months)}` : '';
  const parts = [own && `${own.text} ${whenText(own.months)}`, fest].filter((x): x is string => !!x);
  if (!parts.length) return null;
  const tip = [...coming.map((c) => `${cap(c.text)}: ${whenText(c.months)}`), 'The festivals of the year: Lupercalia and Parentalia (Feb), Megalesia (Apr), Floralia (May), Ludi Romani (Sep), Ludi Plebeii (Nov), Saturnalia (Dec). You keep them only when in Rome.'].join('\n');
  return <span class="next-fest" data-tip={tip}>{cap(parts.join('; '))}</span>;
}
