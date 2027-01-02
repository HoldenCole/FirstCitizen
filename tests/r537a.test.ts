import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/engine/game';
import { SCENARIOS } from '../src/data/scenarios';
import { accounts } from '../src/ui/accounts';
import { opensLarge } from '../src/ui/common';
import { enterWorksIt, nextInDirection, tabForKey, tabKey, TAB_ORDER, type Box } from '../src/ui/keys';
import { markup } from '../src/ui/marks';
import { heldActs, padReader, type PadState } from '../src/ui/pad';
import { DEFAULT_PREFS, isLongResult, noteTime, store } from '../src/ui/store';
import { titleScene } from '../src/ui/titleScene';
import type { GameState } from '../src/engine/types';

const box = (left: number, top: number, w = 100, h = 30): Box => ({ left, top, right: left + w, bottom: top + h });

describe('the title plate', () => {
  const s = titleScene();
  it('is the same every time, and well made', () => {
    expect(titleScene()).toBe(s);
    expect(s).not.toMatch(/NaN|undefined|Infinity/);
    expect(s.match(/<svg/g)!.length).toBe(5);
    expect(s.match(/<svg/g)!.length).toBe(s.match(/<\/svg>/g)!.length);
    const ids = [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, ref] of s.matchAll(/url\(#([^)]+)\)/g)) expect(ids, ref).toContain(ref);
  });
  it('names only colours that both themes give, and stands still when motion is not wanted', () => {
    const css = readFileSync('src/ui/styles.css', 'utf8');
    const light = css.match(/:root \{\s*--ts-ink[^}]*\}/)![0], dark = css.match(/html\[data-theme="dark"\] \{\s*--ts-ink[^}]*\}/)![0];
    for (const c of new Set([...s.matchAll(/var\((--ts-[\w]+)\)/g)].map((m) => m[1]))) { expect(light).toContain(`${c}:`); expect(dark).toContain(`${c}:`); }
    const still = css.match(/@media \(prefers-reduced-motion: reduce\) \{ \.ts-clouds[^}]*\}/)![0];
    for (const [, cls] of css.matchAll(/^(?:html\[[^\]]*\] )?(\.ts-[a-z]+) \{[^}]*animation: ts-/gm)) expect(still).toContain(cls);
  });
  it('promises no more centuries than the game has', () => {
    const years = SCENARIOS.map((x) => x.year);
    expect(Math.max(...years) - Math.min(...years)).toBeGreaterThanOrEqual(500);
  });
});

describe('keys', () => {
  it('ten tabs have a number, and the brackets go round them all', () => {
    expect(TAB_ORDER.map(tabKey).join('')).toBe('123456B7890GCAH');
    for (const t of TAB_ORDER) if (tabKey(t)) expect(tabForKey(tabKey(t), 'help')).toBe(t);
    let at = TAB_ORDER[0];
    for (let i = 0; i < TAB_ORDER.length; i++) at = tabForKey(']', at)!;
    expect(at).toBe(TAB_ORDER[0]);
    expect(tabForKey('[', 'overview')).toBe('help');
    expect(tabForKey('x', 'overview')).toBeUndefined();
  });
  it('Enter works a button reached by the keyboard, and ends the month from one only clicked', () => {
    expect(enterWorksIt(true, 'keys')).toBe(true);
    expect(enterWorksIt(true, 'pad')).toBe(true);
    expect(enterWorksIt(true, 'pointer')).toBe(false);
    expect(enterWorksIt(false, 'keys')).toBe(false);
  });
  it('the focus goes to the neighbour that lies that way', () => {
    const all = [box(0, 0), box(0, 40), box(0, 80), box(200, 40), box(600, 45)];
    expect(nextInDirection(all[0], all, 'down')).toBe(1);
    expect(nextInDirection(all[2], all, 'up')).toBe(1);
    expect(nextInDirection(all[1], all, 'right')).toBe(3);
    expect(nextInDirection(all[4], all, 'left')).toBe(3);
    expect(nextInDirection(all[0], all, 'up')).toBe(-1);
  });
});

describe('the controller', () => {
  const pad = (down: number[], axes = [0, 0]): PadState => ({ buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i) })), axes });
  it('reads the standard buttons and the stick', () => {
    expect(heldActs(pad([0]))).toEqual(['ok']);
    expect(heldActs(pad([1, 2]))).toEqual(['back', 'end']);
    expect(heldActs(pad([4]))).toEqual(['prev']);
    expect(heldActs(pad([5]))).toEqual(['next']);
    expect(heldActs(pad([], [0.2, 0.9]))).toEqual(['down']);
    expect(heldActs(pad([], [0.3, 0.3]))).toEqual([]);
  });
  it('a held direction repeats; a held End Month does not run the months away', () => {
    const read = padReader();
    expect(read(['down', 'end'], 0)).toEqual(['down', 'end']);
    expect(read(['down', 'end'], 100)).toEqual([]);
    expect(read(['down', 'end'], 400)).toEqual(['down']);
    expect(read([], 420)).toEqual([]);
    expect(read(['end'], 440)).toEqual(['end']);
  });
});

describe('notes', () => {
  beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined }); store.toasts = []; store.prefs = { ...DEFAULT_PREFS }; store.lastResult = undefined; store.game = undefined; });
  it('a short result is a note by default and a long one a window; who chose windows keeps them', () => {
    store.report('Train', 'You are quicker. +1 Martial.');
    expect(store.lastResult).toBeUndefined();
    expect(store.toasts).toHaveLength(1);
    const long = 'A word. '.repeat(50);
    expect(isLongResult(long)).toBe(true);
    store.report('Speech', long);
    expect(store.lastResult?.title).toBe('Speech');
    store.lastResult = undefined;
    store.prefs = { ...DEFAULT_PREFS, results: 'window' };
    store.report('Train', 'You are quicker.');
    expect((store.lastResult as { title: string } | undefined)?.title).toBe('Train');
  });
  it('the steward has one tablet', () => {
    store.tablet('January', 'Net +5.'); store.toast('Bought a vineyard.'); store.tablet('February', 'Net +7.');
    expect(store.toasts.map((t) => t.title ?? t.text)).toEqual(['Bought a vineyard.', 'February']);
  });
  it('wait while an event or a result is on the table', () => {
    expect(store.notesWait).toBe(false);
    store.game = { pending: [{}] } as unknown as GameState;
    expect(store.notesWait).toBe(true);
    store.game = { pending: [] } as unknown as GameState;
    expect(store.notesWait).toBe(false);
    store.lastResult = { title: 'x', text: 'y' };
    expect(store.notesWait).toBe(true);
    store.game = undefined;
  });
  it('stay longer when there is more to read, and for good at 0', () => {
    expect(noteTime('x', 6)).toBe(6);
    expect(noteTime('x'.repeat(250), 6)).toBeGreaterThan(6);
    expect(noteTime('x'.repeat(250), 0)).toBe(0);
  });
});

describe('small things on the page', () => {
  it('the steward\'s sums add up when the focus has cost money', () => {
    expect(accounts(1000, 1033, 1853, 320, 'Your clients')).toBe('Income +1,853, upkeep −320, your focus and all else −1,500: net +33.');
    expect(accounts(0, 80, 500, 420)).toBe('Income +500, upkeep −420: net +80.');
  });
  it('a gain is green though the next clause speaks of stress', () => {
    expect(markup('+4 Popularity. Pietas +3, −5 Stress. Paid −1,200, then +7%.').filter((x) => x.cls)).toEqual([{ t: '+4', cls: 'up' }, { t: '+3', cls: 'up' }, { t: '−5', cls: 'up' }, { t: '−1,200', cls: 'down' }, { t: '+7%', cls: 'up' }]);
  });
  it('a large capital opens only a paragraph with lines enough to stand beside it', () => {
    expect(opensLarge('He is dead.')).toBe(false);
    expect(opensLarge('The recruiting officers came to the hill villages with a list, and your name was on it. Your father is dead and the farm will not feed another mouth.')).toBe(true);
  });
  it('no screen speaks of the browser or of save versions', () => {
    for (const f of ['App', 'settings', 'store', 'windows', 'title', 'tutorial']) {
      const t = readFileSync(`src/ui/${f}.${f === 'store' ? 'ts' : 'tsx'}`, 'utf8').replace(/^\s*(\/\/|\/?\*).*$/gm, '');
      expect(t, f).not.toMatch(/[Bb]rowser|Save version/);
    }
  });
  it('every choice of the old form is on the new pages', () => {
    const t = readFileSync('src/ui/title.tsx', 'utf8');
    for (const x of ['SCENARIOS.map', 'sc.backgrounds.map', 'PRAENOMINA_M.map', 'setNomen', 'setCognomen', 'NATURES.map', 'setFaith', 'setStartAge', '<LookEditor', 'setDiff', 'RULE_KEYS.map']) expect(t, x).toContain(x);
  });
});
