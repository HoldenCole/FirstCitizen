import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { AEVI, OF_THE_START, primId, primordiaMonthly } from '../src/engine/primordia';
import { waits } from '../src/engine/primordiaState';
import { RANKS_AEVI } from '../src/data/aeviCastra';
import { SCENARIOS } from '../src/data/scenarios';
import { HA_WARNING, noteOf, SOURCES } from '../src/data/sources';
import { answered, EVENTS, optionLabel } from '../src/engine/events';
import { resolveEvent } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { botMonth } from '../src/sim/bots';
import { build, type Recipe } from './fixtures/eventStates';
import type { Background, GameState } from '../src/engine/types';

const make = (scenario: string, background: Background, seed: number, heard?: GameState['heard']) =>
  createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed, scenario, ...(heard ? { heard } : {}) } as Parameters<typeof createNewGame>[0]);
const RECIPES = JSON.parse(readFileSync('tests/fixtures/allEvents.json', 'utf8')) as Recipe[];
const at = (id: string) => build(RECIPES.find((r) => r.id === id)!);
/** The ids of the scenes that a life meets in so many months; those of the state and its dates left out. */
const PUBLIC = /^(intro|hg_|hw|election|court|day_|war_|clades|cg_|fe_|gr_|pg_|vis_|casus_|season_|moment_|price_|purp|comes_)/;
function met(s: GameState, months: number): Set<string> {
  const out = new Set<string>(), f = (_s: GameState, id: string) => { if (!PUBLIC.test(id)) out.add(id); };
  answered.push(f);
  for (let m = 0; m < months && !s.gameOver; m++) botMonth(s, 'careerist');
  answered.splice(answered.indexOf(f), 1);
  return out;
}
const share = (a: Set<string>, b: Set<string>) => (a.size + b.size ? (2 * [...a].filter((x) => b.has(x)).length) / (a.size + b.size) : 0);
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;

describe('every age its own first two years (R585)', () => {
  it('has five stories of its own in each start, and every birth there has one of them at least', () => {
    expect(new Set(AEVI.map((t) => t.id)).size).toBe(AEVI.length);
    for (const sc of SCENARIOS) {
      const own = AEVI.filter((t) => t.start === sc.id);
      expect(own.length, sc.id).toBeGreaterThanOrEqual(5);
      for (const b of sc.backgrounds) expect(own.filter((t) => t.births.includes(b)).length, `${sc.id} ${b}`).toBeGreaterThanOrEqual(['miles', 'socius', 'provincial'].includes(b) ? 1 : 2);
    }
  });

  it('goes on from whatever was chosen, with a price on each answer and one for a man without a coin', () => {
    const penniless: string[] = [];
    for (const t of AEVI) {
      const first = EVENTS[primId(t, 'o')], then = EVENTS[primId(t, 'r')], ways = new Set<string>();
      for (let i = 0; i < 3; i++) for (let dice = 0; dice < 8; dice++) {
        const s = at(first.id); s.rng = (s.rng + dice * 7919) >>> 0;
        expect(first.valid!(s, {}), first.id).toBe(true);
        if (first.options[i].hidden?.(s, {}) || first.options[i].blocked?.(s, {})) continue;
        expect(first.options[i].hint!(s, {}), `${t.id} ${i}`).toMatch(/\d/);
        resolveEvent(s, i);
        const [, step, due, did] = s.sflags.aevi.split(':');
        expect([step, !!did, Number(due) - s.stats.monthsPlayed <= 24], `${t.id} ${i}`).toEqual(['r', true, true]);
        if (ways.has(did)) continue;
        ways.add(did);
        const seen = then.options.filter((o) => !o.hidden?.(s, {}));
        expect(then.text(s, {}) + seen.map((o) => optionLabel(s, o, {}) + o.hint!(s, {})).join(' '), `${t.id} ${did}`).not.toMatch(/undefined|NaN|\[object|\w  +\w/);
        const poor = structuredClone(s); poor.player.money = 0;
        if (!then.options.slice(0, 3).some((o) => !o.hidden?.(poor, {}) && !o.blocked?.(poor, {}))) penniless.push(`${t.id} ${did}`);
        s.pending = [{ eventId: then.id, ctx: {} }]; resolveEvent(s, then.options.findIndex((o) => !o.hidden?.(s, {}) && !o.blocked?.(s, {})));
        expect(s.sflags.aevi, `${t.id} is over`).toBeUndefined();
      }
      expect(ways.size, t.id).toBeGreaterThanOrEqual(2);
    }
    expect(penniless).toEqual([]);
  });

  it('opens a life with those of its own start, and with others the next time', () => {
    let two = 0;
    for (const sc of SCENARIOS) {
      const b = sc.backgrounds.includes('nobilis') ? 'nobilis' as const : sc.backgrounds[0];
      const a = make(sc.id, b, 41, {}); botMonth(a, 'careerist');
      const ids = (s: GameState) => (s.sflags.aevi ?? '').split('|').filter(Boolean).map((x) => x.split(':')[0]);
      const heard = ids(a);
      expect(heard.length, sc.id).toBeGreaterThan(0);
      for (const id of heard) expect(AEVI.find((t) => t.id === id)!.start).toBe(sc.id);
      const again = make(sc.id, b, 41, structuredClone(a.heard)); botMonth(again, 'careerist');
      const fresh = ids(again).filter((x) => !heard.includes(x));
      expect(fresh.length, `${sc.id}: ${heard} then ${ids(again)}`).toBeGreaterThan(0); two++;
    }
    expect(two).toBe(10);
  });

  it('two starts in different ages share at most about a quarter of their private scenes in the first two years', () => {
    const pairs: number[] = [];
    for (const b of ['nobilis', 'plebs'] as const) {
      const lives = ['hannibal', 'catiline', 'nero', 'decius', 'constantine'].filter((sc) => SCENARIOS.find((x) => x.id === sc)!.backgrounds.includes(b)).map((sc, i) => met(make(sc, b, 311 + i), 24));
      lives.forEach((x, i) => lives.slice(i + 1).forEach((y) => pairs.push(share(x, y))));
    }
    expect(pairs.length).toBeGreaterThan(10);
    expect(mean(pairs)).toBeLessThan(0.27);
  }, 120000);

  it('keeps a common story for the ages it belongs to, and for later in the rest', () => {
    const kept = new Map<string, Set<string>>();
    for (const sc of SCENARIOS) for (const seed of [3, 4]) {
      const s = make(sc.id, sc.backgrounds[0], seed); botMonth(s, 'careerist');
      for (const [k, of] of Object.entries(OF_THE_START)) {
        if (of.includes(sc.id)) continue;
        expect(waits(s, k as never), `${sc.id} ${k}`).toBe(true);
        const later = structuredClone(s); later.stats.monthsPlayed = 48;
        expect(waits(later, k as never), `${k} after four years`).toBe(false);
        kept.set(k, (kept.get(k) ?? new Set()).add(sc.id));
      }
    }
    for (const [k, l] of kept) expect(l.size, k).toBeGreaterThanOrEqual(4);
  });

  it('lets go of a story whose months are past, or whose emperor is', () => {
    const s = at('aevi_harena'); s.princepsId = s.princepsId ?? 'x'; s.pending = [];
    s.sflags.aevi = 'harena:o:0:'; s.sflags.aeviCaesar = 'somebody else';
    primordiaMonthly(s);
    expect([s.sflags.aevi, s.pending.length]).toEqual([undefined, 0]);
    // what comes of it waits for the end of him
    s.sflags.aevi = 'harena:r:0:x'; s.sflags.aeviCaesar = s.princepsId!;
    primordiaMonthly(s); expect(s.pending).toEqual([]);
    s.sflags.aeviCaesar = 'somebody else';
    primordiaMonthly(s); expect(s.pending.map((p) => p.eventId)).toEqual(['aevi_harena_2']);
    const late = at('aevi_vilicus'); late.pending = []; late.stats.monthsPlayed = 15;
    primordiaMonthly(late); expect(late.sflags.aevi).toBeUndefined();
  });

  it('draws none of it in the making of the world', () => {
    for (const sc of SCENARIOS) { const s = make(sc.id, sc.backgrounds[0], 77); expect([s.sflags.aevi, s.sflags.prim, s.sflags.primHold]).toEqual([undefined, undefined, undefined]); }
  });

  it('sends another present in every age', () => {
    const seen = new Map<string, string>();
    for (const sc of SCENARIOS) for (const b of sc.backgrounds) for (let seed = 1; seed < 6; seed++) {
      const s = make(sc.id, b, seed); if (s.pending[0]?.eventId !== 'intro') continue;
      const m = /have sent a present\. (.+?\.) The man who/.exec(EVENTS.intro.text(s, {}));
      if (m) seen.set(sc.id, m[1]);
    }
    expect(seen.size).toBeGreaterThanOrEqual(7);
    expect(new Set(seen.values()).size).toBe(seen.size);
  });

  it('says whose the borrowed scenes are, and warns of the Historia Augusta', () => {
    expect(SOURCES.balneae_cenipeta!.src).toMatch(/^Martial 12\.82/);
    expect(SOURCES.balneae_veteranus!.src).toBe('Historia Augusta, Hadrian 17');
    for (const [id, x] of Object.entries(SOURCES)) if (/Historia Augusta/.test(x!.src)) expect(noteOf(x!), id).toMatch(/invent|made up/);
    expect(noteOf(SOURCES.vis_zenobia!)).toContain(HA_WARNING);
    expect(noteOf(SOURCES.novicius_rounds!)).not.toContain(HA_WARNING);
    for (const t of AEVI) if (!RANKS_AEVI.includes(t)) expect(SOURCES[primId(t, 'o')] ?? SOURCES[primId(t, 'r')], t.id).toBeTruthy();
  });

  it('has the dinner-hunter in a small dark bath before there were great ones', () => {
    const s = at('balneae_cenipeta'), c = s.pending[0].ctx, text = (y: number) => EVENTS.balneae_cenipeta.text(Object.assign(structuredClone(s), { year: y }), c);
    expect(text(-140)).toMatch(/There is one bath/); expect(text(-140)).not.toMatch(/Whichever one you choose/);
    expect(text(98)).toMatch(/Whichever one you choose/);
  });
});
