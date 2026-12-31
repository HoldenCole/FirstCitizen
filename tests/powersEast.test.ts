import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { EAST_POWERS } from '../src/data/powersEast';
import { POWER_DEFS, footingIn, powerExists, rulerIn, strengthIn, type Stance } from '../src/data/powers';
import { PROVINCES } from '../src/data/world';
import { SCENARIOS } from '../src/data/scenarios';

const EAST_IDS = ['pergamon', 'seleucids', 'ptolemies', 'pontus', 'bithynia', 'galatians', 'cappadocia', 'commagene', 'armenia', 'caucasus', 'albania',
  'bosporus', 'judaea', 'nabataeans', 'arabia_felix', 'kush', 'cretans', 'palmyra', 'persia', 'india'];
const FIRST_YEAR = Math.min(...SCENARIOS.map((x) => x.boyhood?.year ?? x.year));
const STANCES: Stance[] = ['ally', 'client', 'friend', 'neutral', 'wary', 'hostile', 'war'];
const KINDS = ['kingdom', 'empire', 'tribes', 'city', 'league'];
const defs = Object.values(EAST_POWERS);

describe('the powers of the East and the South', () => {
  it('has every power of the brief, keyed by its own id, and merged into POWER_DEFS', () => {
    expect(Object.keys(EAST_POWERS).sort()).toEqual([...EAST_IDS].sort());
    for (const [key, d] of Object.entries(EAST_POWERS)) {
      expect(d.id).toBe(key);
      expect(POWER_DEFS[key]).toBe(d);
      expect(KINDS).toContain(d.kind);
      expect(d.name && d.people && d.title && d.gods && d.army).toBeTruthy();
      expect(d.goods.length, key).toBeGreaterThan(0);
      expect(d.sketch.length, key).toBeGreaterThan(80);
      if (d.to !== undefined) expect(d.from, key).toBeLessThan(d.to);
    }
  });

  it('lists rulers in order, each reign inside the years the power stands', () => {
    for (const d of defs) {
      let last = -Infinity;
      for (const r of d.rulers) {
        const at = `${d.id}: ${r.name}`;
        expect(r.from, at).toBeGreaterThanOrEqual(last);
        expect(r.from, at).toBeLessThanOrEqual(r.to);
        if (d.from !== FIRST_YEAR) expect(r.from, at).toBeGreaterThanOrEqual(d.from);
        if (d.to !== undefined) expect(r.to, at).toBeLessThanOrEqual(d.to);
        last = r.from;
      }
    }
  });

  it('dates its footing and strength in rising years from the power\'s first year, with strength 0–100', () => {
    for (const d of defs) {
      expect(d.footing[0][0], d.id).toBe(d.from);
      expect(d.strength[0][0], d.id).toBe(d.from);
      for (let i = 1; i < d.footing.length; i++) expect(d.footing[i][0], d.id).toBeGreaterThan(d.footing[i - 1][0]);
      for (let i = 1; i < d.strength.length; i++) expect(d.strength[i][0], d.id).toBeGreaterThan(d.strength[i - 1][0]);
      for (const [, st] of d.footing) expect(STANCES).toContain(st);
      for (const [, m] of d.strength) { expect(m, d.id).toBeGreaterThanOrEqual(0); expect(m, d.id).toBeLessThanOrEqual(100); }
      if (d.to !== undefined) {
        for (const [y] of d.footing) expect(y, d.id).toBeLessThanOrEqual(d.to);
        for (const [y] of d.strength) expect(y, d.id).toBeLessThanOrEqual(d.to);
      }
    }
  });

  it('borders only the game\'s provinces, takes a war name the provinces already know, and sits where its capital is', () => {
    const enemies = new Set(Object.values(PROVINCES).flatMap((p) => p.enemies));
    for (const d of defs) {
      for (const b of d.borders) expect(PROVINCES[b], `${d.id} borders ${b}`).toBeTruthy();
      if (d.warName) expect(enemies.has(d.warName), `${d.id}: ${d.warName}`).toBe(true);
      expect(d.capital.name).toBeTruthy();
      expect(d.capital.lon, d.id).toBeGreaterThanOrEqual(-15);
      expect(d.capital.lon, d.id).toBeLessThanOrEqual(80);
      expect(d.capital.lat, d.id).toBeGreaterThanOrEqual(0);
      expect(d.capital.lat, d.id).toBeLessThanOrEqual(60);
    }
    expect(EAST_POWERS.india.borders).toEqual([]);
  });

  it('keeps the lines shown in any year free of names a Roman of its first year could not know', () => {
    const rules: [RegExp, number][] = [[/\bemperors?\b/i, -31], [/\bAugustus\b/, -27], [/\bAugusta\b/, 14], [/\bChrist(ians?)?\b/, 33], [/\bTetrarch/i, 293],
      [/\bMithra(s|eum)\b/, 70], [/\bTrajan\b/, 53], [/\bVespasian\b/, 9], [/\bHadrian\b/, 76], [/\bCicero\b/, -106]];
    for (const d of defs) {
      const text = [d.name, d.people, d.gods, d.army, d.sketch, ...d.goods].join(' | ');
      for (const [re, y0] of rules) if (d.from < y0) expect(re.test(text), `${d.id}: ${re}`).toBe(false);
      expect(/[.!?]\s+[a-z][a-z]+\b/.test(text), `${d.id}: a sentence starts in lower case`).toBe(false);
      for (const r of d.rulers) if (r.note) expect(/[.!?]\s+[a-z][a-z]+\b/.test(r.note), `${d.id}: ${r.name}`).toBe(false);
    }
  });

  it('answers dated questions as history does', () => {
    const P = EAST_POWERS;
    expect(rulerIn(P.pontus, -88)?.name).toMatch(/Mithridates VI/);
    expect(rulerIn(P.palmyra, 270)?.name).toBe('Zenobia');
    expect(rulerIn(P.palmyra, 270)?.queen).toBe(true);
    expect(footingIn(P.persia, 260)).toBe('war');
    expect(rulerIn(P.ptolemies, -40)?.name).toMatch(/Cleopatra/);
    expect(rulerIn(P.ptolemies, -40)?.queen).toBe(true);
    expect(rulerIn(P.ptolemies, -48)?.name).toBe('Ptolemy XIII');
    expect(rulerIn(P.seleucids, -190)?.name).toBe('Antiochus III');
    expect(footingIn(P.seleucids, -190)).toBe('war');
    expect(rulerIn(P.bithynia, -183)?.name).toBe('Prusias I');
    expect(rulerIn(P.armenia, -70)?.name).toBe('Tigranes II');
    expect(rulerIn(P.armenia, 66)?.name).toBe('Tiridates I');
    expect(rulerIn(P.persia, 260)?.name).toBe('Shapur I');
    expect(rulerIn(P.persia, 298)?.name).toBe('Narseh');
    expect(rulerIn(P.persia, 359)?.name).toBe('Shapur II');
    expect(rulerIn(P.kush, -24)?.queen).toBe(true);
    // the years of Roman rule have no king
    expect(rulerIn(P.commagene, 25)).toBeUndefined();
    expect(footingIn(P.commagene, 25)).toBe('client');
    expect(rulerIn(P.commagene, 50)?.name).toBe('Antiochus IV');
    expect(rulerIn(P.judaea, 20)).toBeUndefined();
    expect(rulerIn(P.judaea, 42)?.name).toBe('Agrippa I');
    expect(footingIn(P.judaea, -63)).toBe('war');
    // the ends of the kingdoms Rome took or inherited
    expect(powerExists(P.pergamon, -133)).toBe(true);
    expect(powerExists(P.pergamon, -132)).toBe(false);
    expect(powerExists(P.bithynia, -73)).toBe(false);
    expect(powerExists(P.nabataeans, 107)).toBe(false);
    expect(powerExists(P.armenia, 380)).toBe(true);
    expect(powerExists(P.persia, 223)).toBe(false);
    expect(footingIn(P.india, 0)).toBe('friend');
    expect(footingIn(P.cretans, -68)).toBe('war');
  });

  it('gives each power its strength at the right time', () => {
    const P = EAST_POWERS;
    const peak = (id: string) => Math.max(...P[id].strength.map(([, m]) => m));
    expect(strengthIn(P.pontus, -89)).toBe(peak('pontus'));
    expect(strengthIn(P.pontus, -88)).toBeGreaterThan(strengthIn(P.pontus, -120));
    expect(strengthIn(P.armenia, -75)).toBeGreaterThanOrEqual(80);
    expect(strengthIn(P.armenia, -75)).toBeGreaterThan(strengthIn(P.armenia, -100));
    expect(strengthIn(P.armenia, -60)).toBeLessThan(strengthIn(P.armenia, -75));
    expect(strengthIn(P.persia, 260)).toBeGreaterThanOrEqual(80);
    expect(strengthIn(P.persia, 363)).toBeGreaterThanOrEqual(80);
    expect(strengthIn(P.persia, 298)).toBeLessThan(strengthIn(P.persia, 260));
    expect(strengthIn(P.seleucids, -200)).toBeGreaterThan(strengthIn(P.seleucids, -100));
    expect(strengthIn(P.palmyra, 271)).toBe(peak('palmyra'));
  });
});
