import { useEffect, useState } from 'preact/hooks';
import type { GameState } from '../engine/game';
import { saveToStorage } from '../engine/game';

type Listener = () => void;

export type Tab = 'overview' | 'actions' | 'decisions' | 'career' | 'senate' | 'family' | 'estates' | 'people' | 'republic' | 'gods' | 'chronicle' | 'help';

/** An open province map, or the map of your estates. */
export type MapView = { kind: 'province'; id: string } | { kind: 'estates' };

interface Toast {
  id: number;
  text: string;
}

class Store {
  game?: GameState;
  tab: Tab = 'overview';
  toasts: Toast[] = [];
  lastResult?: { title: string; text: string };
  /** The person whose character window is open. */
  personId?: string;
  /** The zoomed-in map that is open. */
  mapView?: MapView;
  vote: 'for' | 'against' | 'abstain' = 'abstain';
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
  /** Call after mutating the game: autosaves and re-renders. */
  commit() {
    if (this.game) {
      const ok = saveToStorage(this.game);
      if (!ok && !this.saveWarned) {
        this.saveWarned = true;
        this.toast('Autosave failed: the browser will not store this game. Export your save from the menu to keep it.');
      } else if (ok) this.saveWarned = false;
    }
    this.emit();
  }
  setGame(g: GameState | undefined) {
    this.game = g;
    this.tab = 'overview';
    this.mapView = undefined;
    this.vote = 'abstain';
    this.commit();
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
  toast(text: string) {
    const id = ++this.toastId;
    // one report at a time, so it never buries the page
    this.toasts = [{ id, text }];
    this.emit();
    setTimeout(() => {
      this.toasts = this.toasts.filter((t) => t.id !== id);
      this.emit();
    }, 3600);
  }
}

export const store = new Store();

export function useStore(): Store {
  const [, set] = useState(0);
  useEffect(() => store.subscribe(() => set((x) => x + 1)) as () => void, []);
  return store;
}
