import { WHAT_FOR } from './pages';
import { newArtes, whereOf } from '../engine/artes';
import { useEffect, useState } from 'preact/hooks';
import type { GameState } from '../engine/game';
import { forget } from '../engine/memo';
import type { SampleId } from '../engine/samples';
import { autosaveText, describeSave, loadFromStorage, saveToStorage } from '../engine/game';
import { log, yearLabel } from '../engine/util';
import { monthsFor } from '../data/world';
import { hasSteward } from '../engine/house';
import { beginFortuna } from '../engine/fortuna';
import { beginIanua } from '../engine/ianua';
import { setQuiet } from '../engine/quies';
import { tentBegin } from '../engine/papilio';
import { keepBlood } from './looks';
import type { EventScene } from './eventWindow';
import type { MonthTurnPage } from './monthTurn';
import type { Deed as Doing, Spot } from '../engine/ring';
import { handAt, topWindow } from './keys';

type Listener = () => void;

export type Tab = 'overview' | 'actions' | 'decisions' | 'career' | 'senate' | 'family' | 'estates' | 'business' | 'people' | 'republic' | 'world' | 'gods' | 'chronicle' | 'annals' | 'help';

/** An open province map, or the map of your estates. */
export type MapView = { kind: 'province'; id: string } | { kind: 'estates' };

export interface Toast {
  id: number;
  text: string;
  /** a result note has a title; a plain notice has none */
  title?: string;
  /** the month's accounts come on the steward's wax tablet */
  tablet?: boolean;
}

/** An outcome to be read. One that came of an event keeps the event's scene, and is told in its window. */
export interface Shown { title: string; text: string; scene?: EventScene }

/** How the outcome of something you did is shown: a window to close, a note that fades, or nothing (the Chronicle keeps it). */
export type ShowMode = 'window' | 'note' | 'quiet';
export interface Prefs {
  /** actions, decisions and the Senate */
  results: ShowMode;
  /** what came of your choice in an event */
  events: ShowMode;
  /** in note mode, a long result (several sentences) still opens a window */
  longAsWindow: boolean;
  /** how long a note stays: seconds, or 0 = until clicked */
  noteSecs: number;
  notePlace: 'bottom-right' | 'top-right' | 'bottom-left' | 'top-center';
  /** small notices: purchases, repairs, amendments */
  notices: boolean;
  /** the page that names the new month and what it brought */
  monthPage: boolean;
  /** the line under a scene that names the ancient writer it comes from */
  sources: boolean;
  /** how many notes may stand at once */
  noteStack: number;
  /** short synthesized sounds */
  sound: boolean;
  /** 0..1 */
  volume: number;
  /** Conquest, and battles: his next move is shown before you give your orders (off unless it is asked for) */
  nextMove: boolean;
  /** the colours of the page: pale stone (the default) or a dark room */
  theme: 'light' | 'dark';
  /** how people are shown: living faces, or struck on coins */
  portraits: 'cast' | 'paint' | 'coin';
  /** the size of the letters, in parts of a hundred */
  textSize: number;
  /** what a choice in an event will do: told in words, or with every figure (odds and money always keep theirs) */
  effects: 'words' | 'figures';
  /** moving pictures and sliding windows held still */
  still: boolean;
  /** marks that do not lean on red and green alone */
  marks: boolean;
  /** debates and trials: played, or settled at once with the odds they always had */
  games: 'play' | 'quick';
  /** a window opens with the whole of its telling; else with the heart of it, and the rest behind "More" (ui/telling.tsx) */
  longTellings: boolean;
  /** few windows open by themselves (engine/quies.ts); else they come as they come */
  fewWindows: boolean;
  /** battles: played on the field, or settled at once by the dice (ui/fieldGame.tsx) */
  battles: 'play' | 'settle';
  /** a hand points at a thing of war the first time that it turns up (ui/conquestLearn.tsx) */
  showHow: boolean;
  /** a kind of game chosen by itself, in a life and in Conquest (ui/playing.ts) */
  each?: Partial<Record<string, 'play' | 'settle'>>;
  eachWar?: Partial<Record<string, 'play' | 'settle'>>;
  /** a war he commands: month by month as it always was, or on the map of Conquest, asked or at once (ui/vitaWar.tsx) */
  wars?: 'months' | 'ask' | 'map';
  /** the contents list: a newcomer's four pages and one more each month, or all of them (ui/pages.ts) */
  pages?: 'few' | 'all';
  /** those a newcomer has looked at */
  opened?: Tab[];
  /** those that something called for before their month */
  called?: Tab[];
  /** these settings were kept since events tell their outcome in their own window (asChosen) */
  told?: 1;
}
export const TEXT_SIZES = [100, 115, 130, 150] as const;
export const DEFAULT_PREFS: Prefs = { results: 'note', events: 'window', told: 1, longAsWindow: true, noteSecs: 6, notePlace: 'bottom-right', notices: true, monthPage: true, sources: true, longTellings: false, fewWindows: true, noteStack: 3, sound: true, volume: 0.6, theme: 'light', portraits: 'cast', textSize: 100, effects: 'words', still: false, marks: false, nextMove: false, games: 'play', battles: 'play', showHow: true };
const PREFS_KEY = 'first-citizen-prefs-v1';
const HEARD_KEY = 'first-citizen-heard-v1';
/** What this player has been told in all his games (engine/told.ts): one number for each list, kept beside the saves, so
 *  that a new life begins with what he has not yet read. */
export function loadHeard(): Record<string, number> | undefined {
  let raw: string | null;
  try { if (typeof localStorage === 'undefined') return undefined; raw = localStorage.getItem(HEARD_KEY); } catch { return undefined; }
  try {
    const o: unknown = JSON.parse(raw ?? '{}');
    return o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([, n]) => Number.isSafeInteger(n) && n >= 0)) as Record<string, number> : {};
  } catch { return {}; } // spoilt: begin again
}
function keepHeard(h: Record<string, number> | undefined): void {
  if (!h) return;
  try { localStorage.setItem(HEARD_KEY, JSON.stringify(h)); } catch { /* the next game may repeat something */ }
}
/** Settings kept before what came of a choice was told in the event's own window: the whole list was written down whenever
 *  one of them changed, so notes for events are taken as a choice only where some setting of the notes was changed too. */
export function asChosen(kept: Partial<Prefs>): Prefs {
  const p: Prefs = { ...DEFAULT_PREFS, ...kept, told: 1 };
  if (!kept.told && kept.events === 'note' && (['results', 'longAsWindow', 'noteSecs', 'notePlace', 'noteStack', 'notices'] as const).every((k) => p[k] === DEFAULT_PREFS[k])) p.events = 'window';
  return p;
}
function loadPrefs(): Prefs {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(PREFS_KEY) : null;
    return raw ? asChosen(JSON.parse(raw) as Partial<Prefs>) : { ...DEFAULT_PREFS };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}
/** put the chosen colours and size of letters on the page (styles.css reads html[data-theme], and sizes its text in rem) */
export function applyLook(p: Pick<Prefs, 'theme' | 'textSize' | 'still' | 'marks'>) {
  if (typeof document === 'undefined') return;
  document.documentElement.toggleAttribute('data-still', !!p.still);
  document.documentElement.toggleAttribute('data-marks', !!p.marks);
  document.documentElement.dataset.theme = p.theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.text = String(p.textSize ?? 100);
  document.documentElement.style.fontSize = p.textSize === 100 ? '' : `${p.textSize}%`;
}
/** a result worth a window even in note mode: long, or in paragraphs */
export const isLongResult = (text: string): boolean => text.length > 280 || text.includes('\n');
/** what came of a choice in a scene, told in words and not only in figures: it is read where the scene was */
export const isTold = (text: string): boolean => text.replace(/[+−-]?\d[\d,.%]*[^,.;]*/g, '').trim().length > 60;

/** how many seconds a note stays: one with more to read a little longer; 0 is until it is clicked */
export const noteTime = (text: string, secs: number): number => (secs > 0 ? secs + Math.min(8, Math.floor(text.length / 80) * 2) : 0);

/** A question put in the game's own window (ui/windows.tsx). */
export interface Question { title: string; text: string; yes: string; /** the yes destroys something for good */ grave?: boolean; /** it tells of another tab (tellOvertaken) */ tab?: true; no?: string; run: () => void; alt?: { label: string; run: () => void } }

/** What an action came to, and the row it was taken from: its list, and its place there. */
export interface Deed { id: string; /** the choice that was made in it */ arg?: string; /** the person it was done to */ who?: string; title: string; text: string; list: string; at: number; mk: string; /** what it changed of the figures in the bar */ moved?: Figures }
/** the figures that stand in the bar at the head of the window */
export type Figures = Partial<Record<'money' | 'dignitas' | 'influence' | 'popularity' | 'health' | 'stress', number>>;
const figuresOf = (s: GameState): Figures => { const p = s.player, pc = s.people?.[s.playerId]; return !p || !pc ? {} : { money: p.money, dignitas: pc.dignitas, influence: p.influence, popularity: Math.round(p.popularity), health: Math.round(pc.health), stress: Math.round(p.stress) }; };
export const deedMonth = (s: GameState): string => `${s.seed}:${s.year * 12 + s.month}`;

class Store {
  game?: GameState;
  /** counts the games opened, so that a new one starts with every window of the old one shut */
  gameNo = 0;
  question?: Question;
  /** the title screen opens on the new life, not on its first page (the menu's "Begin another life") */
  wantsNew = false;
  /** a scene tried from the title (engine/samples.ts): it is never written over the player's own game */
  sample?: SampleId;
  /** a controller is in the player's hands: the buttons are named for it */
  pad = false;
  /** what the page in play does when a controller asks (App.tsx) */
  onEnd?: () => void;
  onMenu?: () => void;
  tab: Tab = 'overview';
  /** the page a newcomer sees for the first time: it says what it is for */
  firstLook?: Tab;
  toasts: Toast[] = [];
  prefs: Prefs = loadPrefs();
  lastResult?: Shown;
  /** outcomes that came while another was being read (store.readResult brings the next) */
  waiting: Shown[] = [];
  /** what the last answer on the stage came to (ui/stage.tsx) */
  stageSaid?: import('./stage').StageSaid;
  /** the end of a trial, a debate or a speech that was played, till it is read (ui/oratio.tsx) */
  oratioEnd?: import('./oratio').OratioEnd;
  /** the end of an election that was played, till it is read (ui/comitia.tsx) */
  comitiaEnd?: import('./comitia').ComitiaEnd;
  /** a battle that is over, until it is read (ui/fieldGame.tsx) */
  fieldEnd?: import('./fieldGame').FieldEnd;
  /** The ring of deeds that is open (ui/ring.tsx): round a person or a place, and where on the screen. */
  /** the action whose kept choice is being asked for (ui/mos.tsx) */
  always?: string;
  /** an action or a decision to open on the page that has just been gone to (R895) */
  goTo?: { tab: string; id: string };
  ring?: { who?: string; spot?: Spot; x: number; y: number; /** pressed already, on the page of the person */ start?: Doing };
  /** how those he dealt with this month took it: a mark stands over them till it is out */
  marks: Record<string, { good: boolean; mk: string }> = {};
  /** The person whose character window is open. */
  personId?: string;
  /** the child whose road is open (ui/via.tsx) */
  roadId?: string;
  /** the window of his own plot stands open (ui/plotGame.tsx) */
  plot = false;
  /** the page of his great work stands open (ui/opusGame.tsx), and what came of its opening day */
  opus = false;
  opusEnd?: import('./opusGame').OpusEnd;
  /** the street of a boy (ui/vicus.tsx, R886): what the last month brought; and the new boy for whom another must make room */
  monthGot: Record<string, number> = {};
  newMate?: number;
  /** ends the month without a page turned over it (App.tsx), for a window that goes from month to month */
  endNow?: () => void;
  /** The zoomed-in map that is open. */
  mapView?: MapView;
  vote: 'for' | 'against' | 'abstain' | 'unset' = 'unset'; // unset: no choice made (a promised vote is then cast)
  private listeners = new Set<Listener>();
  private toastId = 0;
  private saveWarned = false;

  subscribe(l: Listener) {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }
  /** the figures as they were last shown */
  private stood?: { of: GameState; was: Figures };
  emit() {
    this.stood = this.game && { of: this.game, was: figuresOf(this.game) };
    for (const l of this.listeners) l();
  }
  /** Call after mutating the game: re-renders now and autosaves a moment later (a late-game save takes tens of
   *  milliseconds to compress, so a burst of clicks is saved once). Closing or hiding the page saves at once. */
  commit() {
    forget();
    if (this.game) keepBlood(this.game); // whoever is new gets the face he will keep
    // a move his life has given him is told of once, on the day he has it (engine/artes.ts)
    if (this.game?.plays && !this.sample && !this.game.gameOver) for (const a of newArtes(this.game)) this.toast(`A new move: ${a.name}, ${whereOf(a)}`, true);
    if (this.game) { tentBegin(this.game); this.scheduleSave(); } // a man in the ranks has a tent (engine/papilio.ts)
    const go = this.game?.sflags.goTo;
    if (go) { delete this.game!.sflags.goTo; const [tab, id] = go.split(':'); this.goTo = id ? { tab, id } : undefined; this.setTab(tab as Tab); } else this.emit();
  }
  private saveTimer: ReturnType<typeof setTimeout> | undefined;
  private scheduleSave() {
    if (this.saveTimer !== undefined) return;
    if (typeof setTimeout === 'undefined') { this.saveNow(); return; }
    this.saveTimer = setTimeout(() => { this.saveTimer = undefined; this.saveNow(); }, 300);
  }
  /** Writes the autosave now (a pending one is folded in). */
  saveNow() {
    if (this.saveTimer !== undefined) { clearTimeout(this.saveTimer); this.saveTimer = undefined; }
    if (!this.game || this.sample) return;
    if (this.overtaken()) { this.tellOvertaken(); return; }
    keepHeard(this.game.heard);
    const ok = saveToStorage(this.game);
    if (ok) this.kept = autosaveText();
    if (!ok && !this.saveWarned) {
      this.saveWarned = true;
      this.toast('This game could not be kept: there is no room for it on this machine. Open Saved games in the menu and save it as a file.', true);
    } else if (ok) this.saveWarned = false;
  }
  /** The autosave as this tab last read or wrote it. Another text there was written by another tab: that game went on, and
   *  is not written over from here. It is the whole text and not a number beside it, so that an older build of the game open
   *  in the other tab is seen too, and a second tab that was only opened and shut is not taken for play. */
  private kept?: string;
  private toldOf?: string;
  overtaken(): boolean {
    if (!this.game || this.sample || this.kept === undefined) return false;
    const now = autosaveText();
    return !!now && now !== this.kept;
  }
  /** Says so in this tab, once it is looked at, and offers the game as it stands now. */
  tellOvertaken() {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    const mine = this.game, now = loadFromStorage();
    if (!mine || !now || (this.question && !this.question.tab)) return;
    // told once for each month the other tab reaches while this one stays where it is, and not at every save
    const news = `${this.gameNo}|${mine.year}|${mine.month}|${now.seed}|${now.year}|${now.month}`;
    if (this.toldOf === news && !this.question) return;
    this.toldOf = news;
    const when = (s: GameState): string => `${monthsFor(s.year)[s.month]} ${yearLabel(s.year)}`;
    const same = now.seed === mine.seed && now.playerFamilyId === mine.playerFamilyId;
    const theirs = describeSave(now).name;
    this.ask({
      tab: true,
      title: same ? 'The game went on in another tab' : 'Another game is open in another tab',
      text: `${same ? (when(now) === when(mine) ? `It is ${when(now)} in both, but the game there is the one that is kept.` : `There it is ${when(now)}, and that is the game that is kept. Here it is ${when(mine)}.`) : `There ${theirs} lives in ${when(now)}, and that is the game that is kept.`} Nothing more that is done in this tab will be kept. To save this one all the same, open Saved games in the menu and put it in a place of its own.`,
      yes: same ? `Go on from ${when(now)}` : 'Open that game here',
      no: 'Stay here',
      run: () => { const g = loadFromStorage(); if (g) this.setGame(g); },
    });
  }
  setGame(g: GameState | undefined, sample?: SampleId) {
    this.sample = g && sample;
    // a game is opened here by the player's own hand: from now on this tab keeps it
    this.kept = g ? autosaveText() : undefined;
    if (this.question?.tab) this.question = undefined;
    if (g) { const h = loadHeard(); if (h) g.heard = h; } // a save opened again knows what was read in the games since
    if (g) { setQuiet(g, this.prefs.fewWindows); tentBegin(g); }
    if (g && !sample) { beginFortuna(g); beginIanua(g); }
    this.game = g; this.turned = undefined; this.monthGot = {}; this.newMate = undefined;
    this.gameNo++;
    this.tab = 'overview';
    this.mapView = undefined;
    this.ring = undefined; this.marks = {};
    this.personId = undefined; this.roadId = undefined;
    this.lastResult = undefined; this.waiting = []; this.answered = [];
    this.stageSaid = undefined;
    this.oratioEnd = undefined; this.comitiaEnd = undefined; this.fieldEnd = undefined;
    this.toasts = [];
    this.vote = 'unset';
    this.commit();
  }
  ask(q: Question) {
    this.question = q;
    this.emit();
  }
  answer() {
    this.question = undefined;
    this.emit();
  }
  /** A name or a face was pressed: what can be done with him stands round him at once. The dead, and names inside a window,
   *  open the page of the person. */
  showPerson(id: string) {
    const hand = handAt(), p = this.game?.people[id];
    if (!hand || !p?.alive || this.personId || this.roadId || this.mapView || topWindow() || this.game!.pending.length) { this.showPage(id); return; }
    this.openRing({ who: id }, hand);
  }
  /** The whole page of a person: who he is, and all that lies between you. */
  showPage(id: string) {
    this.ring = undefined;
    this.personId = id;
    this.emit();
  }
  openRing(of: { who?: string; spot?: Spot; start?: Doing }, at = handAt() ?? { x: 0, y: 0 }) { this.ring = { ...of, ...at }; this.emit(); }
  closeRing() { if (this.ring) { this.ring = undefined; this.emit(); } }
  openRoad(id: string) { this.ring = undefined; this.personId = undefined; this.roadId = id; this.emit(); }
  closeRoad() { this.roadId = undefined; this.emit(); }
  closePerson() {
    this.personId = undefined;
    this.emit();
  }
  showMap(v: MapView) {
    this.mapView = v;
    this.emit();
  }
  closeMap() {
    this.mapView = undefined;
    this.emit();
  }
  setTab(t: Tab) {
    if (t !== this.tab && !this.notesWait && typeof innerWidth === 'number' && innerWidth <= 720) this.toasts = []; // on a phone a note covers the page: another page puts it away
    const first = this.prefs.pages === 'few' && !!WHAT_FOR[t] && !this.prefs.opened?.includes(t);
    if (t !== this.tab) this.firstLook = first ? t : undefined;
    this.tab = t; this.ring = undefined;
    if (first) this.setPrefs({ opened: [...(this.prefs.opened ?? []), t] }); else this.emit();
    document.querySelector('.main')?.scrollTo(0, 0);
  }
  setPrefs(p: Partial<Prefs>) {
    this.prefs = { ...this.prefs, ...p };
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(this.prefs)); } catch { /* the setting lasts this session */ }
    applyLook(this.prefs);
    if (this.game && p.fewWindows !== undefined) setQuiet(this.game, p.fewWindows);
    this.emit();
  }
  /** Show what came of something the player did, as the player has asked results to be shown. */
  /** set by sound.ts: a cue for an action's result */
  onResult?: (text: string) => void;
  report(title: string, text: string, kind: 'result' | 'event' = 'result', chronicle = false, scene?: EventScene) {
    if (!text) return;
    if (kind === 'result') this.onResult?.(text);
    // things the engine does not log itself go into the Chronicle, so that nothing is lost when results are not shown
    if (chronicle && this.game) log(this.game, `${title}: ${text}`, 'politics');
    const mode = kind === 'event' ? this.prefs.events : this.prefs.results;
    if (mode === 'quiet') return;
    this.read(text);
    if (mode === 'window' || (this.prefs.longAsWindow && (isLongResult(text) || (kind === 'event' && isTold(text))))) {
      // one that is still being read is never written over: the next waits its turn, and the same one is not told twice
      const last = this.waiting[this.waiting.length - 1] ?? this.lastResult, next: Shown = { title, text, ...(scene ? { scene } : {}) };
      if (!this.lastResult) this.lastResult = next; else if (last?.title !== title || last.text !== text) this.waiting.push(next);
      return;
    }
    this.note(text, title);
  }
  /** What the last thing done on the page of actions came to: it is read in that action's own row till the month ends
   *  (ui/panels.tsx). Not saved: the log has it. */
  deed?: Deed;
  /** The answer to an action taken on its own page. Under its row, where a note would have come; a long one that is to open a
   *  window still does, and what brings a matter to the door is read at the head of the matter. `late`: a scene comes first. */
  answerIn(d: Omit<Deed, 'mk'>, late = false, chronicle = false) {
    const s = this.game, note = d.list === 'ring' || this.prefs.results === 'note' && (late || !(this.prefs.longAsWindow && isLongResult(d.text)));
    if (!s || !d.text || !note || (!late && s.pending.length)) { this.deed = undefined; if (late) this.after(d.title, d.text); else this.report(d.title, d.text, 'result', chronicle); return; }
    if (!late) this.onResult?.(d.text);
    if (chronicle) log(s, `${d.title}: ${d.text}`, 'politics');
    const was = this.stood?.of === s ? this.stood.was : undefined, now = figuresOf(s), moved: Figures = {};
    if (was) for (const k of Object.keys(now) as (keyof Figures)[]) if (was[k] !== undefined && now[k] !== was[k]) moved[k] = now[k]! - was[k]!;
    this.deed = { ...d, mk: deedMonth(s), moved };
    this.read(d.text);
  }
  /** The answers that were read where the thing was done, in a window, a note or its own row: "Of late" never says them
   *  again (R800). The day-book on the Chronicle page has them all. Not saved: a game opened again begins with the day-book. */
  answered: string[] = [];
  read(text: string) { const t = text.replace(/\s+/g, ' ').trim(); if (t) this.answered = [...this.answered.filter((x) => x !== t), t].slice(-60); }
  readAlready(l: { text: string }): boolean {
    const t = l.text.replace(/\s+/g, ' ').trim();
    return this.answered.some((a) => t.endsWith(a) || (a.length > 20 && t.includes(a)) || a.includes(t));
  }
  /** Everything that `run` writes into the day-book is told by the scene it ends: a fight, a trial, a count, a day in the Forum. */
  toldHere<T>(s: GameState, run: () => T): T {
    const was = s.log[s.log.length - 1], got = run();
    if (this.prefs.events !== 'quiet') s.log.slice(s.log.lastIndexOf(was) + 1).forEach((l) => this.read(l.text));
    return got;
  }
  /** What an action was worth, kept for the corner until the scene it opened is over. */
  after(title: string, text: string) { if (text && this.prefs.results !== 'quiet') { this.read(text); this.note(text, title); } }
  /** What an action just did, where that action has also brought a matter to the door: it is read at the head of the matter,
   *  and not in a corner after it. */
  takeNotes(): Toast[] {
    const got = this.toasts.filter((t) => t.title && !t.tablet);
    if (got.length) this.toasts = this.toasts.filter((t) => !got.includes(t));
    return got;
  }
  /** The result on the table has been read: the next one that waited, if any, takes its place. */
  readResult() {
    this.lastResult = this.waiting.shift();
    this.emit();
  }
  /** A small notice (a purchase, a repair). `force` shows it even when notices are off: warnings the player must see. */
  toast(text: string, force = false) {
    if (!text || (!force && !this.prefs.notices)) return;
    this.note(text);
  }
  /** the page of the new month, while it is on the screen (ui/monthTurn.tsx) */
  turned?: MonthTurnPage;
  turnPage(t: MonthTurnPage) { if (this.prefs.monthPage && (t.lines.length || t.under || t.behind?.length)) this.turned = t; }
  pageTurned(t: MonthTurnPage) { if (this.turned === t) { this.turned = undefined; this.emit(); } }
  /** the month's accounts, scratched on the steward's wax tablet */
  tablet(month: string, text: string, news: string[] = []) {
    if (!text || !this.prefs.notices) return;
    const whose = this.game && !hasSteward(this.game) ? 'Your accounts' : 'Your steward’s accounts';
    this.note(`${news.length ? `${news.join('\n')}\n` : ''}${whose}: ${text[0].toLowerCase()}${text.slice(1)}`, month, true);
  }
  /** what a solemn moment did, told when it is over (ui/solemn.ts) */
  afterwards(title: string, text: string) { if (this.prefs.notices) this.note(text, title); }
  private note(text: string, title?: string, tablet = false) {
    const id = ++this.toastId;
    // the steward has one tablet: this month's accounts take the place of the last
    const kept = tablet ? this.toasts.filter((t) => !t.tablet) : this.toasts;
    // while notes wait behind a window nobody has seen them, so none is dropped for a newer one
    this.toasts = [...kept, { id, text, title, tablet }]; if (!this.notesWait && this.toasts.length > Math.max(1, this.prefs.noteStack)) this.toasts = this.toasts.slice(1);
    this.emit();
  }
  /** Notes wait while something needs an answer or a result is being read, and their time runs only once they are seen. */
  get notesWait(): boolean {
    return !!this.question || !!this.turned || !!this.game && (!!this.lastResult || !!this.stageSaid?.ended || !!this.fieldEnd || !!this.oratioEnd || !!this.comitiaEnd || !!this.game.player?.candidacy?.play?.day || !!this.game.oratio || !!this.game.circus?.day || this.plot || !!this.game.gameOver || this.game.pending.length > 0);
  }
  dismiss(id: number) {
    if (!this.toasts.some((t) => t.id === id)) return;
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.emit();
  }
}

export const store = new Store();
// A deferred autosave must not be lost when the tab is closed, hidden or reloaded.
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => store.saveNow());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') store.saveNow(); else if (store.overtaken()) store.tellOvertaken(); });
  // another tab wrote the autosave: this one says so at once, and the title shows the game as it stands
  window.addEventListener('storage', (e) => { if (store.overtaken()) store.tellOvertaken(); else if (!store.game && (e.key === null || e.key.startsWith('first-citizen-save'))) store.emit(); });
}

export function useStore(): Store {
  const [, set] = useState(0);
  useEffect(() => store.subscribe(() => set((x) => x + 1)) as () => void, []);
  return store;
}
