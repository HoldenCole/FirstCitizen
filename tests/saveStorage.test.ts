import { afterEach, beforeEach, expect, it } from 'vitest';
import { clearSave, createNewGame, exportSave, importSave, loadFromStorage, saveToStorage } from '../src/engine/game';
import { SAVE_MARKER } from '../src/engine/saveCodec';

// The game's saves go through localStorage; the test environment has none, so a plain in-memory one stands in.
let store: Map<string, string>;
beforeEach(() => {
  store = new Map();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
  };
});
afterEach(() => { delete (globalThis as { localStorage?: unknown }).localStorage; });

const game = () => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 77, scenario: 'gracchi' });

it('the autosave is stored compressed under the new key, and the old plain save is removed once it is written', () => {
  const s = game();
  store.set('first-citizen-save-v1', JSON.stringify(s));
  expect(saveToStorage(s)).toBe(true);
  const raw = store.get('first-citizen-save-v2')!;
  expect(raw.startsWith(SAVE_MARKER)).toBe(true);
  expect(raw.length * 4).toBeLessThan(JSON.stringify(s).length);
  expect(store.has('first-citizen-save-v1')).toBe(false);
  expect(JSON.stringify(loadFromStorage())).toBe(JSON.stringify(s));
});

it('an older build\'s plain save still loads, and Begin a new house clears both', () => {
  const s = game();
  store.set('first-citizen-save-v1', JSON.stringify(s));
  expect(loadFromStorage()?.playerId).toBe(s.playerId);
  saveToStorage(s);
  clearSave();
  expect(store.size).toBe(0);
  expect(loadFromStorage()).toBeUndefined();
});

it('a damaged save loads as nothing rather than as a broken game', () => {
  store.set('first-citizen-save-v2', SAVE_MARKER + 'garbage');
  expect(loadFromStorage()).toBeUndefined();
});

it('export codes are short, round-trip, and an old code still imports', () => {
  const s = game();
  const code = exportSave(s);
  expect(code.length * 3).toBeLessThan(JSON.stringify(s).length);
  expect(importSave(code).playerId).toBe(s.playerId);
  const old = btoa(unescape(encodeURIComponent(JSON.stringify(s))));
  expect(importSave(old).playerId).toBe(s.playerId);
  expect(() => importSave('not a save')).toThrow();
});

it('a full store makes the autosave report failure instead of throwing', () => {
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: () => null,
    setItem: () => { throw new Error('QuotaExceededError'); },
    removeItem: () => {},
  };
  expect(saveToStorage(game())).toBe(false);
});
