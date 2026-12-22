import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { deleteSlot, describeSave, loadFromStorage, SAVE_SLOTS, saveToSlot, slotInfo } from '../src/engine/game';
import { annalsForView, annalsYearly, consulsLine } from '../src/engine/annals';
import { EVENTS } from '../src/engine/events';
import { houseExpectation } from '../src/engine/houses';
import { createNewGame } from '../src/engine/newgame';
import { forecast, propertyNet, propertyTotals } from '../src/engine/turn';
import type { GameState } from '../src/engine/types';
import { shortName } from '../src/engine/util';
import { PROPERTY_TYPES } from '../src/data/world';
import { fatherLives } from '../src/ui/family';
import { estateList, nextOffice } from '../src/ui/panels';
import { propertySign, SIGN_NAMES } from '../src/ui/signs';
import { hasVignette } from '../src/ui/vignettes';

const game = (scenario = 'gracchi', seed = 7): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario });
const plain = (g: GameState): GameState => JSON.parse(JSON.stringify(g));

describe('saved games', () => {
  const had = globalThis.localStorage;
  beforeEach(() => {
    const m = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } });
  });
  afterEach(() => { Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: had }); });

  it('a place keeps the game, says whose it is, and is emptied', () => {
    const s = game();
    const [a, b] = SAVE_SLOTS;
    expect(slotInfo(a)).toBeUndefined();
    expect(saveToSlot(s, a)).toBe(true);
    expect(slotInfo(a)).toEqual(describeSave(s));
    expect(slotInfo(a)!.name).toContain('Marcus Tullius');
    expect(slotInfo(a)!.year).toBe(s.year);
    expect(slotInfo(b)).toBeUndefined();
    expect(plain(loadFromStorage(a)!).people).toEqual(plain(s).people);
    deleteSlot(a);
    expect(slotInfo(a)).toBeUndefined();
    expect(loadFromStorage(a)).toBeFalsy();
  });
});

describe('the sums and names on Estates', () => {
  const s = game();
  s.player.properties = ['farm', 'insula', 'farm', 'farm'].map((type, i) => ({ ...s.player.properties[0], id: `t${i}`, type, condition: 80 }) as GameState['player']['properties'][number]);

  it('every page adds the land up alike', () => {
    const t = propertyTotals(s), f = forecast(s);
    expect(t.income).toBe(f.income.find(([k]) => k === 'Property')?.[1] ?? 0);
    expect(Math.abs(s.player.properties.reduce((a, pr) => a + propertyNet(s, pr), 0) - t.net)).toBeLessThanOrEqual(1);
  });
  it('two farms of one kind have names of their own', () => {
    const names = estateList(s).map((x) => x.name);
    expect(new Set(names).size).toBe(4);
    expect(names.slice(0, 3).every((n) => n.startsWith(PROPERTY_TYPES.farm.name))).toBe(true);
  });
  it('every kind of property has a drawn sign', () => {
    for (const type of Object.keys(PROPERTY_TYPES)) expect(SIGN_NAMES, type).toContain(propertySign(type));
  });
});

it('the annals name both consuls when January had only one', () => {
  const s = game();
  const [a, b] = s.magistrates.consul!.map((id) => s.people[id]);
  for (const p of [a, b]) if (!p.offices.some((o) => o.office === 'consul' && o.year === s.year)) p.offices.push({ office: 'consul', year: s.year });
  s.log = s.log.filter((e) => !e.text.startsWith('A new year begins'));
  s.log.push({ year: s.year, month: 0, kind: 'politics', text: `A new year begins: 140 BC, the consulship of ${shortName(a)}.` });
  expect(consulsLine(s, s.year)).toBe(`In the consulship of ${shortName(a)} and ${shortName(b)}.`);
  annalsYearly(s);
  expect(annalsForView(s).find((x) => x.year === s.year)!.consuls).toContain(shortName(b));
});

describe('what the pages say of you', () => {
  it('the head of the house is your father while he lives', () => {
    const s = game(), pc = s.people[s.playerId];
    expect(fatherLives(s)).toBe(!!(pc.fatherId && s.people[pc.fatherId]?.alive));
    const f = Object.values(s.people).find((p) => p.gender === 'm' && p.id !== pc.id)!;
    pc.fatherId = f.id; f.familyId = pc.familyId; f.alive = true;
    expect(fatherLives(s)).toBe(true);
    f.alive = false;
    expect(fatherLives(s)).toBe(false);
  });
  it('the next office is never a lower one, and an emperor has none and owes his house none', () => {
    const s = game(), pc = s.people[s.playerId];
    pc.birthYear = s.year - 45;
    pc.offices = [{ office: 'quaestor', year: s.year - 14 }, { office: 'praetor', year: s.year - 5 }];
    expect(nextOffice(s)?.office).toBe('consul');
    s.princepsId = s.playerId;
    expect(nextOffice(s)).toBeUndefined();
    expect(houseExpectation(s)).toMatchObject({ met: true, why: 'No ancestor of yours stood so high.' });
  });
});

describe('no emoji and no browser windows', () => {
  const files = readdirSync('src/ui').filter((f) => /\.tsx?$/.test(f)).map((f) => [f, readFileSync(`src/ui/${f}`, 'utf8')] as const);
  it('every event has a relief of its own', () => {
    expect(Object.entries(EVENTS).filter(([, e]) => e.image && !hasVignette(e.image)).map(([id, e]) => `${id} ${e.image}`)).toEqual([]);
  });
  it('the pages draw their signs', () => {
    // allowed: an emoji that is only the key of a drawing or a sound, and the war's name on the map, whose sign is stripped when shown
    const key = /vignetteFor\(|SCEN_EMBLEM|<CastStrip|image === |`⚔ \$\{war\.name|replace\(|^\s*(\/\/|\*|\/\*)/;
    const found = files.filter(([f]) => !['vignettes.ts', 'marks.ts'].includes(f))
      .flatMap(([f, t]) => t.split('\n').filter((l) => /[\u{1F300}-\u{1FAFF}\u{2694}\u{26A0}]/u.test(l) && !key.test(l)).map((l) => `${f}: ${l.trim().slice(0, 100)}`));
    expect(found).toEqual([]);
  });
  it('questions are asked in the game, not by the browser', () => {
    for (const [f, t] of files) expect(t.match(/(?<![\w.])(?:window\.)?(?:confirm|prompt|alert)\(/g), f).toBeNull();
  });
});
