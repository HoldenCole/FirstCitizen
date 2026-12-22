import { Rail } from './rail';
import { LifeStrip } from './lifeStrip';
import { PageBand } from './pageBand';
import { sceneDate } from '../engine/sceneDate';
import { consulship, indiction } from '../engine/fasti';
import { placeLine } from '../engine/place';
import { imperialNames } from '../engine/factionNames';
import { upcoming, whenText } from '../engine/calendar';
import { useEffect, useRef, useState } from 'preact/hooks';

import { World } from './world';
import { noteTime, store, useStore, type Tab, type Toast } from './store';
import type { GameState } from '../engine/game';
import type { Person } from '../engine/types';
import { TitleScreen } from './title';
import { enterWorksIt, lastBy, moveFocus, scrollPane, setBy, tabForKey, tabKey, toggleFull, topWindow, typing, TAB_GROUPS, TAB_ORDER } from './keys';
import { watchPad } from './pad';
import { accounts } from './accounts';
import { eraFactionWords } from '../engine/factionNames';
import { rulerWords } from '../engine/rulerWords';
import { choiceLine } from './hintWords';
import { headOf } from '../engine/rivalState';
import { pledgeOf } from '../engine/bonds';
import { courtier, type CourtRole } from '../engine/courtiers';
import { focusAction } from '../engine/focus';
import { endMonth } from '../engine/game';
import { talkMark } from '../engine/sermo';
import { traitMark } from '../engine/nature';
import { highPoints } from '../engine/highPoints';
import { EVENTS, cleanPending, resolveEvent, optionLabel, talkGoesOn } from '../engine/events';
import { monthsFor } from '../data/world';
import { festivalOf } from '../engine/religionState';
import { auc, fmtMoney, player, yearLabel, influenceCap, dignitasFloor, popularityRest, shortName, age } from '../engine/util';
import { MONTHS } from '../data/world';
import { ARCS } from '../engine/arcs';
import { Modal, Portrait, Marked, EventText, useHeightVar } from './common';
import { AskWindow, KeysWindow, SavesWindow } from './windows';
import { Lexed, LexiconPanel } from './lexicon';
import { vignetteFor } from './vignettes';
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
import { Tutorial, closeTutorial, startTutorial, tutorialActive } from './tutorial';
import { cheatsUsed } from '../engine/cheats';
import { CharacterWindow } from './character';
import { MapWindow } from './provinceMap';
import { kindFor, kindForEvent, moodFor, play, setMood } from './sound';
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
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && document.activeElement?.closest('.title-menu, .menu-list, .modal .opts, .modal-stage')) { e.preventDefault(); moveFocus(e.key === 'ArrowUp' ? 'up' : 'down'); }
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
  return <div ref={ref} class={`toasts at-${st.prefs.notePlace}`} role="status">{!st.notesWait && st.toasts.map((t) => <Note t={t} key={t.id} secs={noteTime(t.text, st.prefs.noteSecs)} />)}</div>;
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
  const [resultPrefs, setResultPrefs] = useState(false);
  cleanPending(s);
  const staged = onStage(s); // a big moment takes the whole window (ui/stage.tsx)
  const pending = staged ? undefined : s.pending[0];
  // with actions left, the first click asks (on the button itself) and the second ends the month
  const [armed, setArmed] = useState(false);
  const doEnd = () => {
    if (s.pending.length) return;
    if (p.actionsLeft > 0 && !(p.focus && focusAction(s, p.focus)) && !tutorialActive() && !armed) { setArmed(true); setTimeout(() => setArmed(false), 4000); return; }
    setArmed(false);
    const before = p.money;
    const focusName = p.focus && p.actionsLeft > 0 ? focusAction(s, p.focus) : undefined;
    const rep = endMonth(s, st.vote === 'unset' ? pledgeOf(s)?.stance ?? 'abstain' : st.vote); // a promised vote is cast unless you choose otherwise
    st.vote = 'unset';
    play(s.gameOver ? 'death' : 'turn');
    if (!s.gameOver) st.tablet(`${monthsFor(s.year)[s.month]} ${yearLabel(s.year)}. ${accounts(before, p.money, rep.income, rep.upkeep, focusName)}${focusName ? ' Your unused actions went to your focus: see the log.' : ''}`);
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
        if (top) { if (top.querySelector('[data-result]')) { e.preventDefault(); st.lastResult = undefined; st.emit(); } return; } // Enter dismisses a result
        e.preventDefault();
        if (pop) { const b = pop.querySelector<HTMLElement>('.btn.primary:not([disabled])'); if (b) { setBy('keys'); b.focus(); } return; } // first to the button, then through it
        endRef.current();
        return;
      }
      if (top || pop) return;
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
        <button type="button" class="brand" onClick={() => setMenu(true)} title="Menu (Escape)" aria-label="Menu"><svg class="brand-bars" viewBox="0 0 20 16" width="20" height="16" aria-hidden="true"><path d="M0 1.5H20M0 8H20M0 14.5H20" stroke="currentColor" stroke-width="1.6" /></svg><span class="brand-name">First Citizen</span></button>
        <span class="date">{monthsFor(s.year)[sceneDate(s)[1]]} {yearLabel(sceneDate(s)[0])} <span class="auc">{indiction(s) ? `indiction ${indiction(s)}` : `AUC ${auc(s.year)}`}</span>{(() => { const l = placeLine(s); return l ? <span class="place" data-tip={`Where you are: ${l}`}>{l}</span> : null; })()}{consulship(s) ? <span class="cos" title={`Romans named each year after its two consuls: ${consulship(s)}`}>{cap(consulship(s))}</span> : null}<Ahead s={s} /></span>
        <div class="res">
          <Res lbl="Denarii" val={fmtMoney(p.money)} tip="Your cash. Income and upkeep are settled at the end of each month." bad={p.money < 0} />
          <Res lbl="Dignitas" val={String(pc.dignitas)} tip={`Prestige: your standing among the Roman elite. Your offices and triumphs guarantee ${dignitasFloor(s)}; anything above that fades by about 1% of the excess each month${pc.dignitas > dignitasFloor(s) ? ` (about −${Math.max(1, Math.round((pc.dignitas - dignitasFloor(s)) * 0.01))} a month now)` : ''}. Hold office to raise the floor.`} />
          <Res lbl="Influence" val={String(p.influence)} tip={`Political capital to spend on lobbying, laws and favours. The most you can hold now is ${influenceCap(s)}: it rises with your rank (office) and your dignitas.`} />
          <Res lbl="Popularity" val={String(Math.round(p.popularity))} tip={`Favour of the common people. Left alone it drifts back towards ${popularityRest(s)} (a little each month); higher office raises that level.`} />
          <Res lbl="Health" val={String(Math.round(pc.health))} tip="If it reaches zero, you die." bad={pc.health < 30} />
          <Res lbl="Stress" val={String(Math.round(p.stress))} tip="High stress harms health and costs actions." bad={p.stress > 70} />
        </div>
        <div class="pips" title="Actions left this month">{Array.from({ length: Math.max(3, p.actionsLeft) }, (_, i) => <span class={`pip ${i < p.actionsLeft ? 'on' : ''}`} key={i} />)}</div>
        <SoundToggle />
        <button class={`end-btn ${armed ? 'armed' : ''}`} onClick={doEnd} disabled={!!s.pending.length || !!s.gameOver}>{armed ? `${p.actionsLeft} action${p.actionsLeft > 1 ? 's' : ''} unused. End anyway?` : 'End Month'}<kbd class="key">{st.pad ? 'X' : 'Enter'}</kbd></button>
      </div>
      <div class="body">
        <nav class="nav">
          {TAB_ORDER.map((id) => (
            <button class={`${st.tab === id ? 'active' : ''} ${TAB_GROUPS.some((g, i) => i > 0 && g[0] === id) ? 'nav-first' : ''}`} aria-current={st.tab === id ? 'page' : undefined} data-tab={id} data-key={tabKey(id)} onClick={() => st.setTab(id)} key={id}>
              <span class="nav-name">{id === 'republic' && imperialNames(s) ? 'Empire' : NAMES[id]}</span>
              {badges[id] ? <span class="badge">{badges[id]}</span> : null}
            </button>
          ))}
        </nav>
        <main class="main" tabIndex={-1}>
          <PageBand s={s} tab={st.tab} />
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
        <aside class="side"><Rail s={s} /></aside>
      </div>
      {/* the map stays open under events and results, so an order given from it keeps your place */}
      {!st.personId && st.mapView && !s.gameOver && <MapWindow s={s} v={st.mapView} />}
      {staged && <StageWindow s={s} />}
      {pending && !s.gameOver && <EventModal s={s} />}
      {!pending && !staged && !st.lastResult && st.personId && !s.gameOver && <CharacterWindow s={s} id={st.personId} />}
      {menu && <GameMenu s={s} onClose={() => setMenu(false)} />}
      {resultPrefs && <SettingsWindow onClose={() => setResultPrefs(false)} />}
      {!pending && !staged && st.lastResult && !s.gameOver && (
        <Modal onClose={() => { st.lastResult = undefined; st.emit(); }}>
          <h2>{st.lastResult.title}</h2>
          <div class="result"><Lexed text={st.lastResult.text} year={s.year} marked /></div>
          <div style={{ textAlign: 'center' }} data-result><button class="btn primary" data-first onClick={() => { st.lastResult = undefined; st.emit(); }}>Continue</button></div>
          <div class="result-foot"><button class="linkish small" onClick={() => { st.lastResult = undefined; setResultPrefs(true); st.emit(); }}>Choose how results are shown</button></div>
        </Modal>
      )}
      {s.gameOver && !staged && <GameOver s={s} />}
      <Tutorial s={s} />
    </div>
  );
}

/** labels that fit a sixth of a phone's width */
const SHORT_LBL: Record<string, string> = { Influence: 'Influ.', Popularity: 'Popul.', Dignitas: 'Dignit.' };

function Res({ lbl, val, tip, bad }: { lbl: string; val: string; tip: string; bad?: boolean }) {
  return (
    <div class="res-item" data-tip={tip}>
      <span class="lbl"><span class="lbl-long">{lbl}</span><span class="lbl-short">{SHORT_LBL[lbl] ?? lbl}</span></span>
      <span class="val" style={bad ? { color: '#ff9b84' } : undefined}>{val}</span>
    </div>
  );
}

/** The head of a crisis scene: the sky over the city, the arc and its stages, the date. */
function SceneHead({ s, arc, title }: { s: GameState; arc: { id: string; stage: number; of: number }; title: string }) {
  return (
    <div class="scene-head">
      <div class="scene-sky" aria-hidden="true"><i class="scene-temple" /></div>
      <div class="scene-words">
        {/* the story's name over the scene's, unless they are the same words or it is a story of one scene */}
        {arc.of > 1 && ARCS[arc.id]?.title !== title && <div class="scene-arc">{ARCS[arc.id]?.title ?? ''}</div>}
        <h2 class="scene-title">{title}</h2>
        <div class="scene-date">{MONTHS[sceneDate(s)[1]]} {yearLabel(sceneDate(s)[0])}</div>
        {arc.of > 1 && (
          <ol class="scene-steps" aria-label={`Stage ${arc.stage} of ${arc.of}`}>
            {Array.from({ length: arc.of }, (_, i) => <li key={i} class={i + 1 < arc.stage ? 'past' : i + 1 === arc.stage ? 'now' : ''} />)}
          </ol>
        )}
      </div>
    </div>
  );
}

/** The people an event is about, from its context: named persons, the heads of named houses, a courtier. */
function castOf(s: GameState, ctx: Record<string, string | number>): Person[] {
  const out: Person[] = [];
  const add = (p?: Person) => { if (p && p.alive && p.id !== s.playerId && !out.some((q) => q.id === p.id)) out.push(p); };
  for (const [k, v] of Object.entries(ctx)) {
    if (typeof v !== 'string' || !v) continue;
    if (s.people[v]) add(s.people[v]);
    else if (s.families[v] && !s.families[v].isPlayer && /^(fam|second|a|b|house)$/.test(k)) add(headOf(s, s.families[v]));
    else if (k === 'role') add(courtier(s, v as CourtRole));
  }
  return out.slice(0, 3);
}

/** A framed band of portraits for the people in the scene (their coins say who they are: no emoji beside them); with nobody
 * to show, the carved relief of the scene's emblem, or nothing where none is drawn. */
function CastStrip({ s, glyph, ctx }: { s: GameState; glyph: string; ctx: Record<string, string | number> }) {
  const cast = castOf(s, ctx);
  if (!cast.length) {
    const art = vignetteFor(glyph, s.year);
    return art ? <div class="vignette" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} /> : null;
  }
  return (
    <div class="cast-strip">
      {cast.map((p) => <div class="cast-member" key={p.id}><Portrait p={p} s={s} /><div class="cast-name">{shortName(p)}<span>{age(s, p)}</span></div></div>)}
    </div>
  );
}

/** The temper at work on a choice (engine/nature.ts): with you, against you, or a door only this man finds open or shut. */
const NATURE_WAY = { for: 'in your nature', against: 'against your nature', bar: 'beyond you', own: 'open to you alone' } as const;
function NatureMark({ s, id, i, ctx }: { s: GameState; id: string; i: number; ctx: Record<string, string | number> }) {
  const m = traitMark(s, id, i) ?? talkMark(s, id, i, ctx);
  return m ? <span class={`nature-mark way-${m.way}`} title={`${m.name}: ${NATURE_WAY[m.way]}`} aria-label={`${m.name}: ${NATURE_WAY[m.way]}`}>{m.name}</span> : null;
}

function EventModal({ s }: { s: GameState }) {
  const pe = s.pending[0];
  const ev = EVENTS[pe.eventId];
  // number keys choose among the options shown (1 is the first visible option)
  const choose = (i: number) => {
    const title = ev.title(s, pe.ctx);
    const text = resolveEvent(s, i);
    // a talk goes on in this window: what was said stands in its next turn, so no box comes between
    if (!talkGoesOn(s, pe.eventId)) { play(kindFor(text)); store.report(title, text, 'event'); }
    store.commit();
  };
  const chooseRef = useRef(choose); chooseRef.current = choose;
  useEffect(() => { if (!talkGoesOn(s, pe.eventId)) play(kindForEvent(pe.eventId, ev?.image)); }, [pe]); // a lyre as each event opens; a horn for a battle, the crowd for an election
  const shown = ev ? ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden?.(s, pe.ctx)) : [];
  const shownRef = useRef(shown); shownRef.current = shown;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || !/^[1-9]$/.test(e.key) || document.querySelectorAll('.modal').length > 1) return;
      const pick = shownRef.current[Number(e.key) - 1];
      if (!pick || pick.o.blocked?.(s, pe.ctx)) return;
      e.preventDefault(); chooseRef.current(pick.i);
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [pe]);
  if (!ev) {
    s.pending.shift();
    return null;
  }
  return (
    <Modal size={ev.arc ? 'scene' : undefined}>
      {ev.arc ? <SceneHead s={s} arc={ev.arc} title={rulerWords(s, ev.title(s, pe.ctx))} /> : <>
        <CastStrip s={s} glyph={ev.image ?? '🏛'} ctx={pe.ctx} />
        <h2>{rulerWords(s, ev.title(s, pe.ctx))}</h2>
      </>}
      {ev.image === '✉' ? <div class="letter-sheet"><EventText text={rulerWords(s, ev.text(s, pe.ctx))} year={s.year} /></div> : <EventText text={rulerWords(s, ev.text(s, pe.ctx))} year={s.year} />}
      <div class="opts">
        {shown.map(({ o, i }, n) => {
          const why = o.blocked?.(s, pe.ctx);
          return (
            <button class="btn opt" disabled={!!why} key={i} onClick={() => choose(i)}>
              {n < 9 && <kbd class="key">{n + 1}</kbd>}{optionLabel(s, o, pe.ctx)}<NatureMark s={s} id={pe.eventId} i={i} ctx={pe.ctx} />
              {(o.hint || why) && <span class="hint">{why ?? rulerWords(s, eraFactionWords(s, choiceLine(o.hint?.(s, pe.ctx) ?? '')))}</span>}
            </button>
          );
        })}
      </div>
      {tutorialActive() && <p class="tut-line small">The tour waits while you answer. Read what each choice may bring, then take one. <button class="linkish" onClick={closeTutorial}>Leave the tour</button></p>}
    </Modal>
  );
}

function GameOver({ s }: { s: GameState }) {
  const [annals, setAnnals] = useState(false);
  return (
    <Modal>
      <Procession s={s} />
      <h2>The End of a House</h2>
      {s.people[s.playerId] && <LifeStrip s={s} dead={s.people[s.playerId]} last={age(s, s.people[s.playerId])} />}
      <div class="text">{s.gameOver!.reason}</div>
      {s.sflags.epitaph ? <div class="text" style={{ textAlign: 'center', fontStyle: 'italic' }}>On the stone by the road: “{s.sflags.epitaph}”</div> : null}
      {s.sflags.portrait ? <div class="text" style={{ textAlign: 'center', fontStyle: 'italic' }}>In the atrium his bust stands, {s.sflags.portrait}.</div> : null}
      <div class="card">
        <div><b>Legacy score: {legacyScore(s).toLocaleString()}</b></div>
        {cheatsUsed(s) > 0 && <div class="small muted">Cheats were used in this game ({cheatsUsed(s)}).</div>}
        <div class="small">Generations: {s.player.generation} · Triumphs: {s.player.triumphs} · Laws carried: {s.stats.lawsPassed} · Years played: {Math.round(s.stats.monthsPlayed / 12)}</div>
        {legacyLines(s).length > 0 && <div class="small" style={{ marginTop: 6 }}><b>What he left</b><ul>{legacyLines(s).map((l, i) => <li key={i}>{l}</li>)}</ul></div>}
        {abroadLegacy(s).length > 0 && <div class="small" style={{ marginTop: 6 }}><b>His name abroad</b><ul>{abroadLegacy(s).map((l, i) => <li key={i}>{l}</li>)}</ul></div>}
        <div class="small" style={{ marginTop: 6 }}><b>What the house remembers</b></div>
        <ul class="small">{highPoints(s).map((h, i) => <li key={i}>{h}</li>)}</ul>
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
        {go('cheats', 'Cheats', cheatsUsed(s) ? `used ${cheatsUsed(s)}` : 'money, offices, years')}
        <button onClick={() => leave(true)}><b>Begin another life</b><span>this one is kept until the new one starts</span></button>
        <button onClick={() => leave(false)}><b>Title screen</b><span>this life is saved, and waits there</span></button>
      </div>
      <p class="small muted" style={{ marginTop: 12 }} data-tip={rulesTip(s)}>The rules of this world: {rulesLine(s)}.</p>
      <p class="small muted" style={{ marginTop: 4 }}>World number {s.seed}{cheatsUsed(s) ? '. Cheats used' : ''}</p>
    </Modal>
  );
}

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** What the calendar holds next, on one line under the date: the festival, and the nearest date of your own. */
function Ahead({ s }: { s: GameState }) {
  const coming = upcoming(s);
  const own = coming[0];
  let fest = '';
  for (let d = 0; d < 12 && !fest; d++) {
    const f = festivalOf(s.year, (s.month + d) % 12);
    if (f) fest = `${f} ${whenText(d)}`;
  }
  const parts = [own && `${own.text} ${whenText(own.months)}`, fest].filter((x): x is string => !!x);
  if (!parts.length) return null;
  const tip = [...coming.map((c) => `${cap(c.text)}: ${whenText(c.months)}`), 'The festivals of the year: Lupercalia and Parentalia (Feb), Megalesia (Apr), Floralia (May), Ludi Romani (Sep), Ludi Plebeii (Nov), Saturnalia (Dec). You keep them only when in Rome.'].join('\n');
  return <span class="next-fest" data-tip={tip}>{cap(parts.join('; '))}</span>;
}
