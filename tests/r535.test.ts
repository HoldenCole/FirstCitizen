import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { exportSave, importSave } from '../src/engine/game';
import { hasArt } from '../src/ui/castArt';
import { BEARDS, bloodOf, DRESSES, fashion, faceIndex, HAIRS, JEWELS, MEN, portray, setLook, SKINS, WOMEN } from '../src/ui/looks';
import { SCENARIOS } from '../src/data/scenarios';
import type { GameState, Person } from '../src/engine/types';

const game = (o = {}) => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 535, ...o });
const parts = (s: GameState, p: Person) => { const q = portray(s, p); return [q.face, q.hair && `hair_${q.hair}`, q.beard && `beard_${q.beard}`, q.wreath && `wreath_m_${q.wreath}`, q.jewel && `jewel_f_${q.jewel}`, q.veil && 'clothes_f_mantle', ...q.dress.map((d) => `clothes_${d.part}`)].filter(Boolean) as string[]; };

describe('R535: living faces the player can make', () => {
  it('has a rendered layer for every person of every start, at every age', () => {
    const missing = new Set<string>();
    for (const { id: scenario } of SCENARIOS) {
      const s = game({ scenario });
      for (const p of Object.values(s.people)) for (const a of [0, 3, 10, 15, 20, 33, 45, 60, 80]) {
        for (const x of parts(s, { ...p, alive: true, birthYear: s.year - a })) if (!hasArt(x)) missing.add(x);
      }
    }
    expect([...missing]).toEqual([]);
  });
  it('has a layer for everything the editor offers', () => {
    const names = [...(['m', 'f', 'b', 'g'] as const).flatMap((w) => HAIRS[w].filter((x) => x[0] !== 'none').map((x) => `hair_${w}_${x[0]}`)), ...BEARDS.filter((x) => x[0] !== 'none').map((x) => `beard_m_${x[0]}`), ...DRESSES.f.map((x) => `clothes_f_${x[0]}`), ...DRESSES.m.map((x) => `clothes_m_${x[0]}`), ...JEWELS.filter((x) => x[0] !== 'none').map((x) => `jewel_f_${x[0]}`), 'clothes_m_praetexta', 'clothes_m_picta', 'clothes_b_tunic', 'clothes_b_praetexta', 'clothes_g_stola', 'wreath_m_laurel', 'wreath_m_gold'];
    for (let l = 0; l < 12; l++) { for (let k = 0; k < MEN / 12; k++) for (const a of 'cyabde') names.push(`m_${l}_${k}_${a}`); for (let k = 0; k < WOMEN / 12; k++) for (const a of 'cyabe') names.push(`f_${l}_${k}_${a}`); }
    for (let l = 0; l < 12; l++) names.push(`i_${l}_0_t`);
    expect(names.filter((n) => !hasArt(n))).toEqual([]);
  });
  it('keeps what was made on the new-game screen, through a save', () => {
    const s = game({ look: { face: 14, skin: 4, eyes: 'blue', hair: 'long', hue: 'red', beard: 'full', dress: 'tunic', cloth: 3 } });
    const back = importSave(exportSave(s)), p = back.people[back.playerId], q = portray(back, p);
    expect(p.look?.face).toBe(14);
    expect(q.face.startsWith('m_4_2_')).toBe(true);
    expect([q.eyes, q.hair, q.beard, q.dress[0].part]).toEqual(['blue', 'm_long', 'm_full', 'm_tunic']);
    expect(q.skin).toEqual(SKINS[4].rgb);
    expect(game({ look: {} }).people[game().playerId]?.look).toBeUndefined();
  });
  it('does not change the world that is made', () => {
    const a = game(), b = game({ look: { face: 3 } });
    delete b.people[b.playerId].look;
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
  });
  it('changes one part at a time, and gives it back to fashion', () => {
    const s = game(), p = s.people[s.playerId], was = JSON.stringify(portray(s, p));
    setLook(p, { hair: 'bald' }); expect(portray(s, p).hair).toBe('m_bald');
    setLook(p, { hair: undefined }); expect(p.look).toBeUndefined();
    expect(JSON.stringify(portray(s, p))).toBe(was);
  });
  it('passes a chosen face on to the children', () => {
    const s = game(), pc = s.people[s.playerId];
    setLook(pc, { face: 21, skin: 5, eyes: 'grey', hue: 'red' });
    const kids = Array.from({ length: 80 }, (_, i) => ({ ...pc, id: `kid${i}`, look: undefined, fatherId: pc.id, motherId: undefined }) as Person);
    for (const k of kids) expect(bloodOf(s, k)).toEqual({ line: 7, skin: 5, eyes: 'grey', hue: 'red' });
    const mother = { ...pc, id: 'mum', gender: 'f', look: { face: 2, skin: 0 }, fatherId: undefined, motherId: undefined, familyId: 'other' } as Person;
    s.people.mum = mother;
    const lines = new Set(kids.map((k) => bloodOf(s, { ...k, motherId: 'mum' }).line));
    expect([...lines].sort()).toEqual([1, 7]);
    for (const k of kids) expect(Math.floor(faceIndex(s, k) / 3)).toBe(7);
  });
  it('follows the fashion of the year unless told otherwise', () => {
    const s = game(), p = { ...s.people[s.playerId], look: undefined, birthYear: s.year - 40 } as Person;
    expect(fashion(s, p).beard).toBe('none');
    const late = { ...s, year: 150 } as GameState;
    expect(fashion(late, { ...p, birthYear: 110 } as Person).beard).not.toBe('none');
    expect(portray(late, { ...p, birthYear: 110, look: { beard: 'none' } } as Person).beard).toBeUndefined();
  });
});

describe('R602: women who can be told apart', () => {
  it('gives the women of one start several ways of doing their hair, and jewels to some', () => {
    for (const { id: scenario } of SCENARIOS) {
      const s = game({ scenario }), women = Object.values(s.people).filter((p) => p.gender === 'f' && p.alive && s.year - p.birthYear >= 16);
      const looks = women.map((p) => portray(s, p));
      expect(new Set(looks.map((q) => q.hair)).size, scenario).toBeGreaterThanOrEqual(4);
      expect(looks.some((q) => q.jewel) && looks.some((q) => !q.jewel), scenario).toBe(true);
    }
  });
  it('keeps Octavia\'s roll at the brow for her own time', () => {
    const s = game({ scenario: 'hannibal' });
    for (const p of Object.values(s.people)) if (p.gender === 'f') expect(fashion(s, p).hair).not.toBe('nodus');
  });
});
