// The face editor as lines of words: everything that could be chosen from the old boxes can still be reached with the
// arrows, what age or sex rules out has no line, and the six suggestions differ from each other.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createNewGame } from '../src/engine/newgame';
import type { GameState, Look, Person } from '../src/engine/types';
import { BARE, BEARDS, bloodOf, CLOTHS, DRESSES, EYES, faceIndex, FACES_F, FACES_M, HAIRS, HUES, lookLines, MEN, portray, setLook, sixLooks, SKINS, WALLS, WOMEN } from '../src/ui/looks';

const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 5 }) as GameState;
const person = (age: number, gender: 'm' | 'f' = 'm', look?: Look): Person => ({ ...s.people[s.playerId], gender, birthYear: s.year - age, birthMonth: 0, look });
const ids = (p: Person) => lookLines(s, p).map((l) => l.id);
const line = (p: Person, id: string) => lookLines(s, p).find((l) => l.id === id)!;

describe('the lines of the face editor', () => {
  it('reach every choice there is, each once', () => {
    const p = person(40, 'm', { dress: 'cloak' });
    const all = (id: keyof Look, q = p) => line(q, id).options.map((o) => o.look[id]);
    expect([...all('face')].sort((a, b) => Number(a) - Number(b))).toEqual(Array.from({ length: MEN }, (_, i) => i));
    expect([...all('face', person(30, 'f'))].sort((a, b) => Number(a) - Number(b))).toEqual(Array.from({ length: WOMEN }, (_, i) => i));
    expect(new Set(all('hair'))).toEqual(new Set([undefined, ...HAIRS.m.map((x) => x[0])]));
    expect(new Set(all('beard'))).toEqual(new Set([undefined, ...BEARDS.map((x) => x[0])]));
    expect(new Set(all('dress'))).toEqual(new Set([undefined, ...DRESSES.m.map((x) => x[0])]));
    expect(all('hue')).toEqual(HUES.map((x) => x.id)); expect(all('eyes')).toEqual(EYES.map((x) => x.id));
    expect(all('skin')).toHaveLength(SKINS.length); expect(all('wall')).toHaveLength(WALLS.length);
    expect(all('cloth')).toHaveLength(CLOTHS.length); expect(all('wrap')).toHaveLength(CLOTHS.length);
    expect(all('dyed')).toEqual([undefined, true]);
  });
  it('stand on what was chosen, and one step always goes to the next', () => {
    for (const [a, g] of [[2, 'm'], [9, 'f'], [16, 'm'], [40, 'm'], [45, 'f']] as const) for (const id of ids(person(a, g))) {
      const p = person(a, g), n = line(p, id).options.length, seen = new Set<number>();
      for (let i = 0; i < n; i++) { const l = line(p, id); seen.add(l.at); const to = (l.at + 1) % n; setLook(p, l.options[to].look); expect(line(p, id).at, `${a}${g} ${id}`).toBe(to); }
      expect(seen.size, id).toBe(n);
    }
  });
  it('the first step away from fashion changes the portrait', () => {
    for (const id of ['hair', 'beard', 'dress'] as const) for (const by of [1]) {
      const p = person(40), was = JSON.stringify(portray(s, p)), l = line(p, id);
      expect(l.at).toBe(0); setLook(p, l.options[by].look);
      expect(JSON.stringify(portray(s, p)), id).not.toBe(was);
    }
  });
  it('leave out what age, sex or dress rules out', () => {
    expect(ids(person(2))).toEqual(['face', 'hue', 'eyes', 'skin', 'cloth', 'wall']);
    expect(ids(person(10))).not.toContain('beard'); expect(ids(person(10))).not.toContain('dress'); expect(line(person(10), 'hair').options).toHaveLength(3);
    expect(ids(person(16))).toContain('beard'); expect(ids(person(16))).not.toContain('dyed');
    expect(ids(person(40, 'f'))).not.toContain('beard');
    expect(ids(person(40))).not.toContain('cloth'); expect(ids(person(40, 'm', { dress: 'tunic' }))).toContain('cloth'); expect(ids(person(40, 'm', { dress: 'tunic' }))).not.toContain('wrap');
  });
  it('have different words for every face', () => {
    expect(new Set(FACES_M).size).toBe(MEN); expect(new Set(FACES_F).size).toBe(WOMEN);
    const p = person(30, 'm', { face: 21 }); expect(line(p, 'face').options[line(p, 'face').at].words).toBe(FACES_M[21]); expect(faceIndex(s, p)).toBe(21);
  });
});

describe('six to begin from', () => {
  it('are of six bloodlines and six heads of hair, mostly Italian, and ten turns show all twelve bloodlines', () => {
    for (const female of [false, true]) {
      const per = (female ? WOMEN : MEN) / 12, seen = new Set<number>();
      for (let t = 0; t < 10; t++) {
        const six = sixLooks('x', t, female, Array(6).fill(30), true), lines = six.map((x) => Math.floor(x.face! / per));
        for (const k of ['face', 'hair', 'wall'] as const) expect(new Set(six.map((x) => x[k])).size, `${female} ${t} ${k}`).toBe(6);
        expect(new Set(lines).size).toBe(6); expect(new Set(six.map((x) => x.skin)).size).toBeGreaterThanOrEqual(3);
        expect(six.filter((x) => x.skin! >= 4).length).toBeLessThanOrEqual(t % 3 === 2 ? 1 : 0);
        for (const l of lines) seen.add(l);
        for (const x of six) expect(x.dress).toBeUndefined();
      }
      expect(seen.size).toBe(12);
    }
  });
  it('give a youth no thin hair, no full beard and no dye, and stay the same until turned over', () => {
    for (let t = 0; t < 40; t++) {
      const six = sixLooks('y', t, false, [16, 45, 30, 16, 57, 30], false);
      expect(sixLooks('y', t, false, [16, 45, 30, 16, 57, 30], false)).toEqual(six);
      for (const x of six) { expect(['receding', 'bald', 'none']).not.toContain(x.hair); expect(['full', 'long']).not.toContain(x.beard); expect(x.dyed).toBeUndefined(); }
      expect(six[0].beard).toBeUndefined();
      for (const x of sixLooks('y', t, false, Array(6).fill(8), true)) expect(HAIRS.b.map((h) => h[0])).toContain(x.hair);
    }
  });
  it('replace all that was chosen before but the dress', () => {
    const p = person(50, 'm', { beard: 'long', dyed: true, dress: 'cloak' }), x: Look = { face: 3, skin: 1 };
    setLook(p, { ...BARE, ...x }); expect(p.look).toEqual({ ...x, dress: 'cloak' });
  });
});

it('no page of a new life has a row of boxed buttons', () => {
  const t = readFileSync('src/ui/title.tsx', 'utf8');
  for (const m of t.matchAll(/class=\{`btn ([^`]*)`\}/g)) expect(m[1]).toMatch(/^small /);
});

describe('the faces of Rome', () => {
  it('are Italian for nearly everybody, and always for the men of history', () => {
    let dark = 0; const n = 6000, lines = new Set<number>();
    for (let i = 0; i < n; i++) { const b = bloodOf(s, { ...person(30, i % 2 ? 'f' : 'm'), id: `q${i}`, familyId: 'none', fatherId: undefined, motherId: undefined }); lines.add(b.line); if (b.skin >= 4) dark++; }
    expect(dark / n).toBeGreaterThan(0.005); expect(dark / n).toBeLessThan(0.03); expect(lines.size).toBe(12);
    for (let i = 0; i < 1000; i++) { const b = bloodOf(s, { ...person(30, 'm'), id: `q${i}`, fatherId: undefined, motherId: undefined, hist: `man${i}` }); expect([4, 8]).not.toContain(b.line); expect(b.skin).toBeLessThanOrEqual(2); }
  });
});
