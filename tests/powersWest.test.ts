import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { WEST_POWERS } from '../src/data/powersWest';
import { footingIn, powerExists, rulerIn, strengthIn, type Stance } from '../src/data/powers';
import { PROVINCES, isRomanIn } from '../src/data/world';

const WEST = ['carthage', 'gauls', 'germans', 'iberians', 'mauri', 'macedon', 'illyrians', 'thracians', 'dacians', 'britons',
  'caledonians', 'celts', 'sarmatians', 'goths'];
/** the game's earliest start (the Hannibal scenario) and a year past its latest end */
const FIRST_YEAR = -218, LAST_YEAR = 400;
const STANCES: Stance[] = ['ally', 'client', 'friend', 'neutral', 'wary', 'hostile', 'war'];
const ENEMIES = new Set(Object.values(PROVINCES).flatMap((p) => p.enemies));
const defs = () => WEST.map((id) => WEST_POWERS[id]);

describe('the powers of the West and the North', () => {
  it('has every Western power from the brief, keyed by its own id', () => {
    for (const id of WEST) {
      expect(WEST_POWERS[id], id).toBeDefined();
      expect(WEST_POWERS[id].id).toBe(id);
    }
    expect(Object.keys(WEST_POWERS).sort()).toEqual([...WEST].sort());
  });

  it('lists its rulers in order of reign, inside the years the power stands', () => {
    for (const d of defs()) {
      expect(d.to === undefined || d.from <= d.to, d.id).toBe(true);
      let last = -Infinity;
      for (const r of d.rulers) {
        const who = `${d.id}: ${r.name}`;
        expect(r.from, who).toBeGreaterThanOrEqual(last);
        last = r.from;
        expect(r.from <= r.to, who).toBe(true);
        // a reign may have begun before the power's first year only when that is the game's first year
        if (d.from !== FIRST_YEAR) expect(r.from, who).toBeGreaterThanOrEqual(d.from);
        expect(r.to, who).toBeGreaterThanOrEqual(d.from);
        if (d.to !== undefined) expect(r.to, who).toBeLessThanOrEqual(d.to);
      }
    }
  });

  it('dates footing and strength in rising years, from the power\'s first year, with strength 0–100', () => {
    for (const d of defs()) {
      expect(d.footing.length, d.id).toBeGreaterThan(0);
      expect(d.strength.length, d.id).toBeGreaterThan(0);
      expect(d.footing[0][0], d.id).toBe(d.from);
      expect(d.strength[0][0], d.id).toBe(d.from);
      for (let i = 1; i < d.footing.length; i++) expect(d.footing[i][0], `${d.id} footing ${i}`).toBeGreaterThan(d.footing[i - 1][0]);
      for (let i = 1; i < d.strength.length; i++) expect(d.strength[i][0], `${d.id} strength ${i}`).toBeGreaterThan(d.strength[i - 1][0]);
      for (const [y, st] of d.footing) {
        expect(STANCES, `${d.id} ${y}`).toContain(st);
        if (d.to !== undefined) expect(y, `${d.id} footing ${y}`).toBeLessThanOrEqual(d.to);
      }
      for (const [y, m] of d.strength) {
        expect(m, `${d.id} ${y}`).toBeGreaterThanOrEqual(0);
        expect(m, `${d.id} ${y}`).toBeLessThanOrEqual(100);
        if (d.to !== undefined) expect(y, `${d.id} strength ${y}`).toBeLessThanOrEqual(d.to);
      }
    }
  });

  it('borders only real provinces, each Roman at some time while the power stands', () => {
    for (const d of defs()) {
      for (const b of d.borders) {
        const p = PROVINCES[b];
        expect(p, `${d.id} borders ${b}`).toBeDefined();
        let touches = false;
        for (let y = Math.max(d.from, FIRST_YEAR); y <= (d.to ?? LAST_YEAR); y++) if (isRomanIn(p, y)) { touches = true; break; }
        expect(touches, `${d.id} borders ${b}, never Roman while ${d.id} stands`).toBe(true);
      }
    }
  });

  it('fights under an enemy name the provinces already know', () => {
    for (const d of defs()) if (d.warName !== undefined) expect(ENEMIES.has(d.warName), `${d.id}: ${d.warName}`).toBe(true);
  });

  it('puts every capital on the map, and fills in its card', () => {
    for (const d of defs()) {
      const { lon, lat, name } = d.capital;
      expect(name.length, d.id).toBeGreaterThan(0);
      expect(lon, d.id).toBeGreaterThanOrEqual(-15);
      expect(lon, d.id).toBeLessThanOrEqual(65);
      expect(lat, d.id).toBeGreaterThanOrEqual(10);
      expect(lat, d.id).toBeLessThanOrEqual(60);
      for (const text of [d.name, d.people, d.title, d.gods, d.army, d.sketch]) expect(text.trim().length, d.id).toBeGreaterThan(0);
      expect(d.goods.length, d.id).toBeGreaterThan(0);
      for (const r of d.rulers) expect(r.name.trim().length, d.id).toBeGreaterThan(0);
    }
  });

  it('never calls anyone an emperor on a card shown before there were emperors', () => {
    for (const d of defs()) if (d.from < -31) expect(/\bemperors?\b/i.test(`${d.sketch} ${d.gods} ${d.army} ${d.goods.join(' ')}`), d.id).toBe(false);
  });

  it('answers dated questions as history does', () => {
    const P = WEST_POWERS;
    expect(rulerIn(P.dacians, 100)?.name).toBe('Decebalus');
    expect(rulerIn(P.dacians, -60)?.name).toBe('Burebista');
    expect(footingIn(P.carthage, -218)).toBe('war');
    expect(footingIn(P.carthage, -180)).toBe('wary');
    expect(footingIn(P.carthage, -147)).toBe('war');
    expect(rulerIn(P.carthage, -216)?.name).toBe('Hannibal');
    expect(rulerIn(P.britons, 61)?.name).toBe('Boudica');
    expect(rulerIn(P.britons, 61)?.queen).toBe(true);
    expect(rulerIn(P.britons, 45)?.name).toBe('Caratacus');
    expect(rulerIn(P.gauls, -52)?.name).toBe('Vercingetorix');
    expect(rulerIn(P.gauls, -100)).toBeUndefined();
    expect(footingIn(P.gauls, -123)).toBe('war');
    expect(footingIn(P.gauls, -55)).toBe('war');
    expect(footingIn(P.gauls, -80)).toBe('wary');
    expect(rulerIn(P.germans, -60)?.name).toBe('Ariovistus');
    expect(rulerIn(P.germans, 0)?.name).toBe('Maroboduus');
    expect(rulerIn(P.germans, 9)?.name).toBe('Arminius');
    // Vannius holds the Suebi to AD 50 and Civilis rises in AD 69 (R485): between them no chief is named
    expect(rulerIn(P.germans, 50)?.name).toBe('Vannius');
    expect(rulerIn(P.germans, 60)).toBeUndefined();
    expect(rulerIn(P.germans, 357)?.name).toBe('Chnodomar');
    expect(footingIn(P.germans, 9)).toBe('war');
    expect(rulerIn(P.iberians, -140)?.name).toBe('Viriathus');
    expect(footingIn(P.iberians, -25)).toBe('war');
    expect(rulerIn(P.mauri, 0)?.name).toBe('Juba II');
    expect(rulerIn(P.mauri, 30)?.name).toBe('Ptolemy');
    expect(footingIn(P.mauri, 10)).toBe('client');
    expect(rulerIn(P.macedon, -200)?.name).toBe('Philip V');
    expect(rulerIn(P.macedon, -168)?.name).toBe('Perseus');
    expect(rulerIn(P.macedon, -160)).toBeUndefined();
    expect(footingIn(P.macedon, -198)).toBe('war');
    expect(footingIn(P.macedon, -170)).toBe('war');
    expect(footingIn(P.macedon, -160)).toBe('client');
    expect(footingIn(P.macedon, -148)).toBe('war');
    expect(rulerIn(P.illyrians, -170)?.name).toBe('Genthius');
    expect(rulerIn(P.illyrians, 9)?.name).toBe('Bato of the Daesitiates');
    expect(rulerIn(P.thracians, 0)?.name).toBe('Rhoemetalces');
    expect(rulerIn(P.thracians, 40)?.name).toBe('Rhoemetalces III');
    expect(rulerIn(P.caledonians, 83)?.name).toBe('Calgacus');
    expect(rulerIn(P.sarmatians, 175)?.name).toBe('Zanticus');
    expect(rulerIn(P.goths, 251)?.name).toBe('Cniva');
    expect(rulerIn(P.goths, 378)?.name).toBe('Fritigern');
    expect(footingIn(P.goths, 378)).toBe('war');

    // honest strength curves: Carthage strong until Zama and broken after; Dacia at its height under Burebista and
    // Decebalus; the Germans growing stronger as the centuries pass
    expect(strengthIn(P.carthage, -210)).toBeGreaterThanOrEqual(60);
    expect(strengthIn(P.carthage, -190)).toBeLessThanOrEqual(25);
    expect(strengthIn(P.dacians, -50)).toBeGreaterThan(strengthIn(P.dacians, 0));
    expect(strengthIn(P.dacians, 100)).toBeGreaterThan(strengthIn(P.dacians, 50));
    expect(strengthIn(P.germans, 260)).toBeGreaterThan(strengthIn(P.germans, -150));

    expect(powerExists(P.carthage, -146)).toBe(true);
    expect(powerExists(P.carthage, -145)).toBe(false);
    expect(powerExists(P.mauri, 41)).toBe(false);
    expect(powerExists(P.caledonians, 78)).toBe(false);
    expect(powerExists(P.goths, 237)).toBe(false);
    expect(powerExists(P.goths, 380)).toBe(true);
    expect(powerExists(P.germans, LAST_YEAR)).toBe(true);
  });
});
