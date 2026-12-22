import { useEffect, useState } from 'preact/hooks';
import type { GameState } from '../engine/game';
import { saveToStorage } from '../engine/game';
import { log } from '../engine/util';

type Listener = () => void;

export type Tab = 'overview' | 'actions' | 'decisions' | 'career' | 'senate' | 'family' | 'estates' | 'people' | 'republic' | 'world' | 'gods' | 'chronicle' | 'annals' | 'help';

/** An open province map, or the map of your estates. */
export type MapView = { kind: 'province'; id: string } | { kind: 'estates' };

interface Toast {
  id: number;
  text: string;
  /** a result note has a title; a plain notice has none */
  title?: string;
  /** the month's accounts come on the steward's wax tablet */
  tablet?: boolean;
}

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
  /** how many notes may stand at once */
  noteStack: number;
  /** short synthesized sounds */
  sound: boolean;
  /** 0..1 */
  volume: number;
  /** the colours of the page: pale stone (the default) or a dark room */
  theme: 'light' | 'dark';
  /** how people are shown: living faces, or struck on coins */
  portraits: 'cast' | 'coin';
}
export const DEFAULT_PREFS: Prefs = { results: 'window', events: 'window', longAsWindow: true, noteSecs: 6, notePlace: 'bottom-right', notices: true, noteStack: 3, sound: true, volume: 0.6, theme: 'light', portraits: 'cast' };
const PREFS_KEY = 'first-citizen-prefs-v1';
function loadPrefs(): Prefs {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(PREFS_KEY) : null;
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : { ...DEFAULT_PREFS };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}
/** put the chosen colours on the page (styles.css reads html[data-theme]) */
export function applyTheme(theme: Prefs['theme']) {
  if (typeof document !== 'undefined') document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
}
/** a result worth a window even in note mode: long, or in paragraphs */
export const isLongResult = (text: string): boolean => text.length > 280 || text.includes('\n');

/** A question put in the game's own window (ui/windows.tsx). */
export interface Question { title: string; text: string; yes: string; no?: string; run: () => void; alt?: { label: string; run: () => void } }

class Store {
  game?: GameState;
  /** counts the games opened, so that a new one starts with every window of the old one shut */
  gameNo = 0;
  question?: Question;
  tab: Tab = 'overview';
  toasts: Toast[] = [];
  prefs: Prefs = loadPrefs();
  lastResult?: { title: string; text: string };
  /** The person whose character window is open. */
  personId?: string;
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
  emit() {
    for (const l of this.listeners) l();
  }
  /** Call after mutating the game: re-renders now and autosaves a moment later (a late-game save takes tens of
   *  milliseconds to compress, so a burst of clicks is saved once). Closing or hiding the page saves at once. */
  commit() {
    if (this.game) this.scheduleSave();
    this.emit();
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
    if (!this.game) return;
    const ok = saveToStorage(this.game);
    if (!ok && !this.saveWarned) {
      this.saveWarned = true;
      this.toast('Autosave failed: the browser will not store this game. Export your save from the menu to keep it.', true);
    } else if (ok) this.saveWarned = false;
  }
  setGame(g: GameState | undefined) {
    this.game = g;
    this.gameNo++;
    this.tab = 'overview';
    this.mapView = undefined;
    this.personId = undefined;
    this.lastResult = undefined;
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
  showPerson(id: string) {
    this.personId = id;
    this.emit();
  }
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
    this.tab = t;
    this.emit();
    document.querySelector('.main')?.scrollTo(0, 0);
  }
  setPrefs(p: Partial<Prefs>) {
    this.prefs = { ...this.prefs, ...p };
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(this.prefs)); } catch { /* the setting lasts this session */ }
    applyTheme(this.prefs.theme);
    this.emit();
  }
  /** Show what came of something the player did, as the player has asked results to be shown. */
  /** set by sound.ts: a cue for an action's result */
  onResult?: (text: string) => void;
  report(title: string, text: string, kind: 'result' | 'event' = 'result', chronicle = false) {
    if (!text) return;
    if (kind === 'result') this.onResult?.(text);
    // things the engine does not log itself go into the Chronicle, so that nothing is lost when results are not shown
    if (chronicle && this.game) log(this.game, `${title}: ${text}`, 'politics');
    const mode = kind === 'event' ? this.prefs.events : this.prefs.results;
    if (mode === 'quiet') return;
    if (mode === 'window' || (this.prefs.longAsWindow && isLongResult(text))) {
      this.lastResult = { title, text };
      return;
    }
    this.note(text, title);
  }
  /** A small notice (a purchase, a repair). `force` shows it even when notices are off: warnings the player must see. */
  toast(text: string, force = false) {
    if (!text || (!force && !this.prefs.notices)) return;
    this.note(text);
  }
  /** the month's accounts, scratched on the steward's wax tablet */
  tablet(text: string) {
    if (!text || !this.prefs.notices) return;
    this.note(text, 'Your steward’s accounts', true);
  }
  private note(text: string, title?: string, tablet = false) {
    const id = ++this.toastId;
    this.toasts = [...this.toasts, { id, text, title, tablet }].slice(-Math.max(1, this.prefs.noteStack));
    this.emit();
    const secs = this.prefs.noteSecs;
    // a note with more to read stays a little longer
    if (secs > 0) setTimeout(() => this.dismiss(id), (secs + Math.min(6, Math.floor(text.length / 120) * 2)) * 1000);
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
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') store.saveNow(); });
}

export function useStore(): Store {
  const [, set] = useState(0);
  useEffect(() => store.subscribe(() => set((x) => x + 1)) as () => void, []);
  return store;
}
