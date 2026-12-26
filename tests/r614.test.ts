// R614: the House as a drawing with the men on its benches, a man's own page with his hall and words for how he stands, and
// the answer to an action with its picture, whose figures go up to the bar and which "Of late" does not repeat.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createNewGame, type GameState } from '../src/engine/game';
import { ACTIONS } from '../src/engine/actions';
import { STAT_KEYS, log } from '../src/engine/util';
import { barOf, placeOfDeed } from '../src/ui/answer';
import { MOST, houseFor, perMan, roomPlate, sidesFor } from '../src/ui/curiaArt';
import { tall } from '../src/ui/hall';
import { hallPlate, type Guest, type HallView } from '../src/ui/hallArt';
import { PLACES } from '../src/ui/placeArt';
import * as W from '../src/ui/standing';
import { DEFAULT_PREFS, store } from '../src/ui/store';

const game = (seed = 6141): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'gracchi' });
const css = (f: string): string => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8');
beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
  store.toasts = []; store.prefs = { ...DEFAULT_PREFS }; store.lastResult = undefined; store.waiting = []; store.deed = undefined; store.answered = []; store.game = game(); store.game.pending = [];
});

describe('the House', () => {
  it('has a seat for every man drawn, in his own block, and no two in one place', () => {
    for (const w of [760, 1200]) for (const counts of [[60, 140, 100], [0, 30, 270], [200, 200, 200], [90, 210, 340]]) {
      const hall = houseFor(counts, w);
      counts.forEach((n, b) => expect(hall.seats.filter((x) => x.block === b).length, `${counts} ${b}`).toBe(n));
      expect(new Set(hall.seats.map((x) => `${x.x.toFixed(1)},${x.y.toFixed(1)}`)).size).toBe(hall.seats.length);
      expect(roomPlate(hall, -120)).not.toMatch(/NaN|undefined/);
    }
  });
  it('stands the ayes on one side and the noes on the other', () => {
    const hall = houseFor([60, 140, 100], 1200), [yes, no] = sidesFor(180, 120, hall);
    expect([yes.length, no.length]).toEqual([180, 120]);
    expect(Math.max(...yes.map((p) => p.x))).toBeLessThan(Math.min(...no.map((p) => p.x)));
  });
  it('draws one man for several when the House is very large', () => {
    expect(perMan(300)).toBe(1); expect(perMan(600)).toBe(1);
    for (const n of [900, 2000, 5000]) expect(n / perMan(n)).toBeLessThanOrEqual(MOST);
  });
});

describe('his hall', () => {
  const V: HallView = { kind: 'atrium', big: true, masks: true, trophy: true, lictors: 4, season: 'winter', year: -60, books: true, cradle: true };
  const who = (id: string, tie: string, x: Partial<Guest> = {}): Guest => ({ id, tie, draw: `<path d="M 0 0"/>`, tint: {}, k: 1, ...x });
  it('is whole in every kind of house, with him in the middle and his enemies at the door', () => {
    const seen = new Set<string>();
    for (const kind of ['tenement', 'rooms', 'atrium', 'palace'] as const) {
      const svg = hallPlate({ ...V, kind }, [who('me', '', { me: true }), who('w', 'wife'), who('r', 'rival', { foe: true }), who('e', 'enemy', { foe: true })]);
      expect(svg).not.toMatch(/NaN|undefined|null|\{door\}/);
      expect((svg.match(/<g\b/g) ?? []).length).toBe((svg.match(/<\/g>/g) ?? []).length);
      for (const id of ['me', 'w', 'r', 'e']) expect(svg).toContain(`data-who="${id}"`);
      expect(svg).toContain('rival and enemy'); expect(svg.match(/class="hall-line"/g)).toHaveLength(1);
      seen.add(svg);
    }
    expect(seen.size).toBe(4);
  });
  it('draws a child smaller than a man', () => { expect(tall(4)).toBeLessThan(tall(12)); expect(tall(12)).toBeLessThan(1); expect(tall(40)).toBe(1); });
});

describe('his page in words', () => {
  it('has a word for every value, and another as it rises', () => {
    for (const k of STAT_KEYS) { const l = new Set(Array.from({ length: 31 }, (_, v) => W.giftWord(k, v))); expect(l.size, k).toBe(6); }
    for (const f of [W.healthWord, W.stressWord, W.popularityWord, W.stabilityWord, W.unrestWord, W.grainWord]) expect(new Set(Array.from({ length: 101 }, (_, v) => f(v))).size).toBeGreaterThanOrEqual(5);
    expect(W.sideWord(-100)).not.toBe(W.sideWord(0)); expect(W.sideWord(100)).not.toBe(W.sideWord(0));
    expect(W.influenceWord(0, 30)).not.toBe(W.influenceWord(30, 30)); expect(W.influenceWord(5, 0)).toBeTruthy(); expect(W.clientsWord(0)).toBe('Nobody waits at your door');
  });
  it('keeps every figure to be had: on pointing always, and in print for those who asked for figures', () => {
    const t = css('panels.tsx'), said = t.slice(t.indexOf('function Said('), t.indexOf('const SHOWN_GOALS')), page = t.slice(t.indexOf('export function Overview('), t.indexOf('<div class="ov-pair">'));
    expect(said).toContain('data-tip={`${name}: ${n}. ${tip}`}'); expect(said).toMatch(/effects === 'figures' \? <b>\{n\}<\/b>/);
    for (const n of ['Health', 'Stress', 'Dignitas', 'Popularity', 'Influence', 'Clients', 'Stability', 'Plebeian unrest', 'Grain supply']) expect(page, n).toMatch(new RegExp(`<Said name="${n}"[^\\n]* n=`));
    expect(page).toContain('STAT_KEYS.map((k) => <Said'); expect(page).not.toMatch(/<Meter|<Bar|<li/);
  });
});

describe('what came of it', () => {
  it('knows a drawn place for every action in every age', () => {
    for (const a of ACTIONS) for (const y of [-218, -60, 128, 347, 450]) expect(PLACES, a.id).toContain(placeOfDeed(a.id, y));
    expect(placeOfDeed('plead_case', -120)).toBe('basilica'); expect(placeOfDeed('plead_case', -218)).toBe('court');
    expect(placeOfDeed('speech_rostra', -60)).toBe('rostra');
  });
  it('finds the place in the bar for a figure by its name', () => {
    expect(['Money', 'denarii', 'Dignitas', 'Influence', 'Stress', 'Clients'].map(barOf)).toEqual(['money', 'money', 'dignitas', 'influence', 'stress', undefined]);
  });
  it('knows what the action itself changed', () => {
    const s = store.game!; store.emit(); s.player.money -= 25; s.player.stress += 4;
    store.answerIn({ id: 'go_baths', title: 'The Baths', text: 'Steam and gossip.', list: 'best', at: 0 });
    expect(store.deed!.moved).toEqual({ money: -25, stress: 4 });
  });
  it('is not told again beside it, that month or the next, and nothing else is left out', () => {
    const s = store.game!, text = 'The crowd applauds until the pigeons leave.';
    log(s, `Speak from the Rostra: ${text}`, 'info'); log(s, 'Your aunt has bought a parrot.', 'info');
    const [told, aunt] = s.log.slice(-2);
    expect(store.readAlready(told)).toBe(false);
    store.answerIn({ id: 'speech_rostra', title: 'Speak from the Rostra', text, list: 'best', at: 0 });
    expect([store.readAlready(told), store.readAlready(aunt)]).toEqual([true, false]);
    s.month = (s.month + 1) % 12; if (!s.month) s.year++;
    expect([store.readAlready(told), store.readAlready(aunt)]).toEqual([true, false]);
    expect(css('rail.tsx')).toContain('!store.readAlready(l)');
  });
  it('writes what was done in the House into the day-book once', () => {
    const s = store.game!, n = s.log.length;
    store.answerIn({ id: 'speech', title: 'Your speech', text: 'The benches roar.', list: 'senate', at: 0 }, false, true); expect(s.log.length).toBe(n + 1);
    store.prefs = { ...DEFAULT_PREFS, results: 'quiet' };
    store.answerIn({ id: 'speech', title: 'Your speech', text: 'The benches sleep.', list: 'senate', at: 0 }, false, true); expect(s.log.length).toBe(n + 2);
  });
  it('keeps still where motion is off', () => { expect(css('answer.tsx')).toMatch(/data-still/); expect(css('answer.tsx')).toMatch(/prefers-reduced-motion/); expect(css('rooms.css')).toMatch(/data-still/); });
});
