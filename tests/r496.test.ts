// R496: the raiders' seas on the world map. In the pirates' years (100–67 BC: the eastern seas, then from 75 BC every
// sea, until Pompey's sweep in the spring of 67) and the Goths' (AD 256–268: the Euxine, then the Propontis, the coast of
// Asia and the Aegean), the Wars, Trade and Your life views hatch the waters the raiders hunted, write their name where
// it stands clear, mark their havens and the towns they took, and tell on hover what Rome knew of them that year and a
// crossing's odds, the same odds engine/praedones.ts rolls.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { PRAEDO, markTakenAtSea } from '../src/engine/praedones';
import { RAIDER_MARKS, RAIDER_SEAS, raidShown } from '../src/data/raiderSeas';
import { SEAS } from '../src/data/mapRegions';
import { project } from '../src/data/mapPath';
import { raidMarkLine, raidMarksNow, seaLine, seasNow } from '../src/ui/mapSeas';
import { mapLayout, type MapView } from '../src/ui/map';
import type { GameState } from '../src/engine/types';

const game = (scenario: string, year: number, month = 4): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 496, scenario } as never);
  s.pending = []; s.year = year; s.month = month;
  return s;
};
const ids = (xs: { id: string }[]): string[] => xs.map((x) => x.id).sort();
const pct = (p: number): string => `${Math.round(p * 100)}%`;
type Box = [number, number, number, number];
const overlaps = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const textBox = (x: number, y: number, text: string, size: number, anchor: string, k: number): Box => {
  const w = text.length * size * k;
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return [x0, y - size * 0.75, x0 + w, y + size * 0.2];
};

describe('R496: which seas and marks stand, by year and month', () => {
  it('none before 100 BC, the eastern seas until 76 BC, every sea from 75 BC', () => {
    // R502: the Cilicians' first years (140–101 BC) have a sea of their own (pirates_cilicia); before them, none
    expect(seasNow(game('social', -141))).toEqual([]);
    expect(raidMarksNow(game('social', -141))).toEqual([]);
    const e = game('social', -90);
    expect(ids(seasNow(e))).toEqual(['pirates_east']);
    expect(ids(raidMarksNow(e))).toEqual(['coracesium', 'crete', 'olympus', 'side']);
    const w = game('social', -72);
    expect(ids(seasNow(w))).toEqual(['pirates_all']);
    // Olympus fell to Servilius Isauricus in 78 BC; Caesar's islet stands from 75 BC
    expect(ids(raidMarksNow(w))).toEqual(['coracesium', 'crete', 'pharmacussa', 'side']);
    expect(ids(raidMarksNow(game('social', -68)))).toContain('ostia');
  });
  it('Pompey\'s sweep ends them in the spring of 67 BC, and his pirate-farmers stand until 50 BC', () => {
    const feb = game('social', -67, 2);
    expect(ids(seasNow(feb))).toEqual(['pirates_all']);
    expect(ids(raidMarksNow(feb))).not.toContain('pompeiopolis');
    const mar = game('social', -67, 3);
    expect(seasNow(mar)).toEqual([]);
    expect(ids(raidMarksNow(mar))).toEqual(['pompeiopolis']);
    expect(ids(raidMarksNow(game('social', -50, 11)))).toEqual(['pompeiopolis']);
    expect(raidMarksNow(game('social', -49, 0))).toEqual([]);
  });
  it('the Goths: the Euxine from 256, the Propontis from 258, the coast of Asia 262–266, the Aegean with the Heruli 267–268', () => {
    expect(seasNow(game('decius', 255))).toEqual([]);
    expect(ids(seasNow(game('decius', 256)))).toEqual(['goths_euxine']);
    expect(ids(raidMarksNow(game('decius', 256)))).toEqual(['bosporus', 'pityus']);
    expect(ids(seasNow(game('decius', 262)))).toEqual(['goths_asia', 'goths_euxine', 'goths_propontis']);
    expect(ids(raidMarksNow(game('decius', 262)))).toEqual(['bosporus', 'ephesus', 'nicomedia', 'pityus', 'trapezus']);
    expect(ids(seasNow(game('decius', 267)))).toEqual(['goths_aegean', 'goths_euxine', 'goths_propontis']);
    expect(ids(raidMarksNow(game('decius', 267)))).toContain('athens');
    // R502: the great fleet of 269–270 keeps the Euxine and the Propontis hunted, and the Maeotic raid comes in 275–276
    expect(seasNow(game('decius', 271))).toEqual([]);
    expect(raidMarksNow(game('decius', 271))).toEqual([]);
  });
  it('every sea and mark has lines from its first year, and a name to stand somewhere when it is named', () => {
    for (const x of [...RAIDER_SEAS, ...RAIDER_MARKS]) {
      expect(x.lines[0].from, x.id).toBe(x.from);
      expect(raidShown(x, x.from, x.fromMonth ?? 0), x.id).toBe(true);
      expect(raidShown(x, x.to, x.toMonth ?? 11), x.id).toBe(true);
    }
    for (const sea of RAIDER_SEAS) if (sea.name) expect(sea.labels?.length, sea.id).toBeGreaterThan(0);
  });
});

describe('R496: what the hover tells', () => {
  it('a crossing\'s odds are the ones praedones rolls: 4% east and 2% west before 75 BC, 10% at the worst, 8% for the Goths', () => {
    const e = seaLine(game('social', -85), 'pirates_east');
    expect(e).toContain('The pirates of Rough Cilicia and Crete hunt the eastern seas');
    expect(e).toContain('since King Mithridates\' war they sail as his allies');
    expect(e).toContain(`A crossing of these waters this year: ${pct(PRAEDO.eastBefore)} to fall to them (${pct(PRAEDO.westBefore)} in the western sea).`);
    // before Mithridates' war (88 BC) the line does not yet tell of it
    expect(seaLine(game('social', -90), 'pirates_east')).not.toContain('Mithridates');
    const w = seaLine(game('social', -72), 'pirates_all');
    expect(w).toContain('more than a thousand ships');
    expect(w).not.toContain('Ostia');
    expect(w).toContain(`A crossing of these waters this year: ${pct(PRAEDO.peak)} to fall to them.`);
    expect(seaLine(game('social', -68), 'pirates_all')).toContain('a consul\'s fleet in the harbour of Ostia');
    for (const [y, id] of [[256, 'goths_euxine'], [258, 'goths_propontis'], [262, 'goths_asia'], [267, 'goths_aegean']] as const)
      expect(seaLine(game('decius', y), id), id).toContain(`${pct(PRAEDO.goths)} to fall to them.`);
  });
  it('a man once taken is told so, without odds (it happens once in a life)', () => {
    const s = game('social', -72);
    markTakenAtSea(s);
    const line = seaLine(s, 'pirates_all');
    expect(line).toContain('You have been their captive once.');
    expect(line).not.toContain('%');
  });
  it('a mark\'s lines grow with the years: Crete before and after Antonius, and Metellus\' war', () => {
    expect(raidMarkLine(game('social', -72), 'crete')).toBe('Crete, whose cities give the pirates harbour and buy what they take.');
    const a = raidMarkLine(game('social', -70), 'crete');
    expect(a).toContain('"Creticus" in mockery');
    expect(a).not.toContain('Metellus');
    expect(raidMarkLine(game('social', -68), 'crete')).toContain('Metellus has landed with three legions');
    expect(raidMarkLine(game('decius', 256), 'pityus')).not.toContain('second voyage');
    expect(raidMarkLine(game('decius', 257), 'pityus')).toContain('they came back and took it on their second voyage');
  });
});

describe('R496: the map draws them only in their views, and writes nothing over anything', () => {
  const cases: [string, number, number][] = [['social', -90, 4], ['social', -72, 4], ['social', -68, 8], ['decius', 262, 5], ['decius', 267, 7]];
  it('Wars, Trade and Your life draw them; the other views do not', () => {
    for (const [scen, y, m] of cases) {
      const s = game(scen, y, m);
      for (const view of ['wars', 'trade', 'life'] as MapView[]) {
        const L = mapLayout(s, 'known', view, undefined, y);
        expect(L.raid.seas.length, `${y} ${view}`).toBeGreaterThan(0);
        expect(L.raid.marks.length, `${y} ${view}`).toBeGreaterThan(0);
      }
      for (const view of ['temper', 'prosperity', 'unrest', 'regard'] as MapView[]) {
        const L = mapLayout(s, 'known', view);
        expect(L.raid.seas, `${y} ${view}`).toEqual([]);
        expect(L.raid.marks, `${y} ${view}`).toEqual([]);
      }
    }
  });
  it('Your life shows the raiders of the year its slider shows', () => {
    const s = game('social', -64);
    expect(mapLayout(s, 'known', 'life', undefined, -64).raid.seas).toEqual([]);
    expect(ids(mapLayout(s, 'known', 'life', undefined, -72).raid.seas)).toEqual(['pirates_all']);
  });
  it('each named sea finds a place in every frame, clear of the seas\' own names and of every mark\'s name', () => {
    for (const [scen, y, m] of cases) for (const frame of ['known', 'mediterranean', 'east'] as const) {
      const s = game(scen, y, m);
      const L = mapLayout(s, frame, 'wars');
      const known = frame !== 'mediterranean', z = frame === 'east' ? 0.5 : 1;
      const seaNames: Box[] = SEAS.filter((n) => (known || !n.wide) && !n.rotate).map((n) => { const [x, yy] = project(...n.at); return textBox(x, yy, n.name, known ? Math.round(n.size * 1.3 * z) : n.size, 'middle', 0.62); });
      const words: Box[] = L.raid.marks.filter((mk) => mk.word).map((mk) => textBox(mk.word!.x, mk.word!.y, mk.name, mk.fs, mk.word!.a, 0.55));
      for (const sea of L.raid.seas) {
        const def = RAIDER_SEAS.find((x) => x.id === sea.id)!;
        if (!def.name) continue;
        expect(sea.name, `${y} ${frame} ${sea.id}`).toBe(def.name);
        const b = textBox(sea.x, sea.y, def.name, sea.fs * 1.05, 'middle', 0.58);
        for (const q of [...seaNames, ...words]) expect(overlaps(b, q), `${y} ${frame} ${sea.id}`).toBe(false);
      }
      for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) expect(overlaps(words[i], words[j]), `${y} ${frame}`).toBe(false);
    }
  });
  it('a town the map already names is not named twice', () => {
    // Ephesus, Athens and Nicomedia are capitals in some years; whichever the map names, the raid mark does not repeat
    for (const [scen, y, m] of cases) {
      const L = mapLayout(game(scen, y, m), 'known', 'wars');
      for (const mk of L.raid.marks) if (mk.word) expect(L.capitals.some((c, i) => c.name === mk.name && !!L.capNames[i]), `${y} ${mk.id}`).toBe(false);
    }
  });
});
