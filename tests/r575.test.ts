// R575: no two lives begin alike. A house draws two or three of the scenes that any life may open with and keeps the rest
// for later years; two threads of its own birth come first, and what was done in them comes back within two years.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { SCENARIOS } from '../src/data/scenarios';
import { botMonth } from '../src/sim/bots';
import { answered, EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { endMonth } from '../src/engine/turn';
import { OPENING, PRIMORDIA, primId } from '../src/engine/primordia';
import { putOff, waits } from '../src/engine/primordiaState';
import { dropPersonal } from '../src/engine/successionKeys';
import { rel } from '../src/engine/religionState';
import type { Background, GameState } from '../src/engine/types';

const BIRTHS: Background[] = ['patrician', 'nobilis', 'novus', 'heir', 'plebs', 'libertus', 'miles', 'socius', 'provincial'];
const make = (scenario: string, background: Background, seed: number): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed, scenario });
/** What a life has met in its first months, and when. */
function live(s: GameState, months: number): [string, number][] {
  const met: [string, number][] = [], note = (_s: GameState, id: string) => { met.push([id, s.stats.monthsPlayed]); };
  answered.push(note);
  try { for (let m = 0; m < months && !s.gameOver; m++) botMonth(s, 'careerist'); } finally { answered.splice(answered.indexOf(note), 1); }
  return met;
}
const shared = (a: Set<string>, b: Set<string>) => (2 * [...a].filter((x) => b.has(x)).length) / (a.size + b.size);
const mean = (l: number[]) => l.reduce((x, y) => x + y, 0) / l.length;
const COMMON = ['tie', 'februa', 'megalesia', 'saturnalia', 'near', 'tiro'];
const isPrim = (id: string) => PRIMORDIA.some((t) => primId(t, 'o') === id || primId(t, 'r') === id);

describe('what a life opens with', () => {
  it('two lives of a start share under a third of their scenes, and two of one birth under half', () => {
    const cross: number[] = [], same: number[] = [], elsewhere: number[] = [], all: { sc: string; b: string; met: Set<string> }[] = [];
    // the plague years, the war and the quiet reign; the dated news of a start, and the scene of the birth itself, are every man's,
    // and a recruit's fights are told anew each time under one name (R599)
    for (const sc of ['gracchi', 'tiberius', 'trajan']) {
      const here: { b: string; met: Set<string> }[] = [];
      for (const b of SCENARIOS.find((x) => x.id === sc)!.backgrounds) for (const seed of [11, 512, 7001]) here.push({ b, met: new Set(live(make(sc, b, seed), OPENING).map((x) => x[0]).filter((x) => !x.startsWith('intro') && x !== 'soldier_fight')) });
      const everywhere = new Set([...new Set(here.flatMap((x) => [...x.met]))].filter((id) => !isPrim(id) && here.filter((x) => x.met.has(id)).length > here.length / 2));
      for (const x of here) for (const id of everywhere) x.met.delete(id);
      expect([...everywhere].filter((id) => /^(fest_|tie_|tiro_|near_)/.test(id)), sc).toEqual([]);
      here.forEach((x, i) => here.slice(i + 1).forEach((y) => (x.b === y.b ? same : cross).push(shared(x.met, y.met))));
      all.push(...here.map((x) => ({ sc, ...x })));
    }
    all.forEach((x, i) => all.slice(i + 1).forEach((y) => { if (x.b === y.b && x.sc !== y.sc) elsewhere.push(shared(x.met, y.met)); }));
    expect(mean(cross)).toBeLessThan(1 / 3);
    expect(mean(same)).toBeLessThan(0.5);
    expect(mean(elsewhere)).toBeLessThan(0.4);
  }, 120_000);
  it('each opens with a scene of its own birth, and what came of it is told within two years', () => {
    for (const sc of ['social', 'nero']) for (const b of SCENARIOS.find((x) => x.id === sc)!.backgrounds) {
      const own = PRIMORDIA.filter((t) => t.births.includes(b)), s = make(sc, b, 77), met = live(s, 27);
      const at = (id: string) => met.find(([x]) => x === id)?.[1];
      const opened = own.filter((t) => at(primId(t, 'o')) !== undefined);
      expect(opened.length, `${sc} ${b}`).toBeGreaterThan(0);
      expect(Math.min(...opened.map((t) => at(primId(t, 'o'))!)), `${sc} ${b}`).toBeLessThanOrEqual(4);
      // a man on a staff in Syria hears of it when he is home
      if (s.player.inRome || s.player.soldier) expect(opened.some((t) => (at(primId(t, 'r')) ?? 99) <= 24), `${sc} ${b}`).toBe(true);
      expect(met.filter(([id]) => isPrim(id)).every(([id], i, l) => l.findIndex(([x]) => x === id) === i), `${sc} ${b} twice`).toBe(true);
    }
  }, 120_000);
  it('keeps the rest for later, and nothing for ever that is not a recruit\'s', () => {
    const orders = new Set<string>();
    for (let seed = 1; seed <= 12; seed++) {
      const s = make('gracchi', 'nobilis', seed); endMonth(s);
      const kept = COMMON.filter((k) => putOff(s, k));
      expect(COMMON.length - kept.length).toBeGreaterThanOrEqual(2);
      expect(COMMON.length - kept.length).toBeLessThanOrEqual(3);
      orders.add(s.sflags.primHold);
      for (const k of kept) expect(waits(s, k), k).toBe(true);
      s.stats.monthsPlayed = 60;
      for (const k of kept) { expect(waits(s, k), k).toBe(false); expect(putOff(s, k)).toBe(true); }
    }
    expect(orders.size).toBeGreaterThan(8);
  });
  it('the friend abroad who was put off writes in a later year', () => {
    let seen = 0;
    for (let seed = 1; seed < 12 && seen < 2; seed++) {
      const s = make('tiberius', 'novus', seed); endMonth(s);
      if (!putOff(s, 'tie')) continue;
      seen++;
      const at = live(s, 70).find(([id]) => id === 'tie_letter')?.[1];
      expect(at, `seed ${seed}`).toBeGreaterThanOrEqual(OPENING);
    }
    expect(seen).toBe(2);
  }, 60_000);
  it('an old save has nothing put off, and an heir draws nothing again', () => {
    const old = make('gracchi', 'plebs', 3); old.stats.monthsPlayed = 40; endMonth(old);
    expect(old.sflags.primHold).toBeUndefined(); expect(old.sflags.prim).toBeUndefined();
    const s = make('gracchi', 'plebs', 3); endMonth(s);
    expect(s.sflags.prim).toBeTruthy();
    dropPersonal(s, s.playerId, s.people[s.playerId]);
    expect(s.sflags.prim).toBeUndefined(); expect(s.sflags.primHold).toBeUndefined();
    s.player.generation = 2; endMonth(s);
    expect(s.sflags.prim).toBeUndefined();
  });
  it('a player who has opened with one thread is given the others first', () => {
    const heard: Record<string, number> = {}, first: string[] = [];
    for (let game = 0; game < 2; game++) { const s = make('social', 'miles', 5); s.heard = heard; endMonth(s); first.push(...s.sflags.prim.split('|').map((x) => x.split(':')[0])); }
    expect(new Set(first).size).toBe(4); // the same seed twice, and four different threads
  });
  it('takes no dice of the game: the same draw whatever the dice', () => {
    const a = make('social', 'novus', 9), b = make('social', 'novus', 9); b.rng = (b.rng ^ 0x5bd1e995) >>> 0; endMonth(a); endMonth(b);
    expect(a.sflags.primHold).toBe(b.sflags.primHold);
    const ids = (s: GameState) => s.sflags.prim.split('|').map((x) => x.split(':')[0]);
    expect(ids(a)).toEqual(ids(b));
  });
});

describe('the threads', () => {
  it('every birth has two at least, each with two scenes and somebody\'s name on it', () => {
    for (const b of BIRTHS) expect(PRIMORDIA.filter((t) => t.births.includes(b) && !t.christian).length, b).toBeGreaterThanOrEqual(2);
    expect(new Set(PRIMORDIA.map((t) => t.id)).size).toBe(PRIMORDIA.length);
  });
  it('what comes back knows every way that the first could go, in clean words with stated odds', () => {
    const penniless: string[] = [];
    const start: Partial<Record<Background, string>> = { socius: 'hannibal', provincial: 'trajan' };
    for (const t of PRIMORDIA) {
      const b = t.births[0], base = make(t.christian ? 'decius' : start[b] ?? 'gracchi', b, 21);
      base.pending = [];
      if (t.christian) rel(base).cults = ['christ'];
      base.sflags.prim = `${t.id}:o:0:`;
      const first = EVENTS[primId(t, 'o')], then = EVENTS[primId(t, 'r')], opens = { eventId: first.id, ctx: {} };
      expect(first.valid!(base, {}), t.id).toBe(true);
      expect(first.options.filter((o) => optionLabel(base, o, {})).length, t.id).toBeGreaterThanOrEqual(2);
      const ways = new Set<string>();
      first.options.forEach((o, i) => { for (let dice = 0; dice < 12; dice++) {
        const s = structuredClone(base); s.rng = (s.rng + dice * 7919) >>> 0; s.pending = [structuredClone(opens)];
        if (o.hidden?.(s, {}) || o.blocked?.(s, {})) continue; // the way out for a man without a coin is not one of them
        resolveEvent(s, i);
        const did = s.sflags.prim.split(':')[3], due = Number(s.sflags.prim.split(':')[2]);
        expect(did, `${t.id} ${i}`).toBeTruthy(); expect(due - s.stats.monthsPlayed, t.id).toBeLessThanOrEqual(12);
        if (ways.has(did)) continue;
        ways.add(did);
        const words = then.title(s, {}) + then.text(s, {}) + then.options.filter((x) => !x.hidden?.(s, {})).map((x) => optionLabel(s, x, {}) + x.hint!(s, {})).join(' ');
        expect(words, `${t.id} ${did}`).not.toMatch(/undefined|NaN|\[object|\w  +\w/);
        for (const x of then.options.slice(0, 3)) if (!x.hidden!(s, {})) expect(x.hint!(s, {}), `${t.id} ${did}: ${optionLabel(s, x, {})}`).toMatch(/\d/);
        const poor = structuredClone(s); poor.player.money = 0;
        if (!then.options.slice(0, 3).some((x) => !x.hidden!(poor, {}) && !x.blocked!(poor, {}))) penniless.push(`${t.id} ${did}`);
        s.pending = [{ eventId: then.id, ctx: {} }]; resolveEvent(s, then.options.findIndex((x) => !x.hidden!(s, {}) && !x.blocked!(s, {})));
        expect(s.sflags.prim, `${t.id} is over`).toBeUndefined();
      } });
      expect(ways.size, t.id).toBeGreaterThanOrEqual(2);
    }
    expect(penniless, 'a choice for a man without money').toEqual([]);
  });
});
