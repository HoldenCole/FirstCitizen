// R497: the gods of the known world. The World map's Gods view draws the great sanctuaries Rome knew, each with what
// befell it in the year shown (in ash while it lies burned, sacked or banned), and the roads by which foreign gods came to
// Rome: solid for public worship, dashed for private devotion, grey and dotted while Rome bans the rites. The hover tells
// each story with its years, and what you did there yourself.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { rel } from '../src/engine/religionState';
import { GOD_ROADS, SACRA, inRuin, roadShown, roadState, sacrumLines } from '../src/data/sacra';
import { SEAS } from '../src/data/mapRegions';
import { project } from '../src/data/mapPath';
import { ROME_LONLAT } from '../src/data/world';
import { godRoadLine, godRoadsNow, godsSummary, sacraNow, sacrumLine, toldLines } from '../src/ui/mapGods';
import { mapLayout, type MapView } from '../src/ui/map';
import type { GameState } from '../src/engine/types';

const game = (scenario: string, year: number, month = 4): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 497, scenario } as never);
  s.pending = []; s.year = year; s.month = month;
  return s;
};
const ids = (xs: { id: string }[]): string[] => xs.map((x) => x.id).sort();
const sac = (id: string) => SACRA.find((x) => x.id === id)!;
const road = (id: string) => GOD_ROADS.find((x) => x.id === id)!;
type Box = [number, number, number, number];
const overlaps = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const textBox = (x: number, y: number, text: string, size: number, anchor: string, k: number): Box => {
  const w = text.length * size * k;
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return [x0, y - size * 0.75, x0 + w, y + size * 0.2];
};

describe('R497: the sanctuaries, by year', () => {
  it('a sanctuary stands from its year, and only once Rome knows of it', () => {
    const early = ids(sacraNow(game('hannibal', -218)));
    for (const id of ['delphi', 'delos', 'ephesus', 'pessinus', 'epidaurus', 'olympia', 'eleusis', 'ilium', 'jerusalem', 'serapeum', 'pergamon', 'eryx']) expect(early, id).toContain(id);
    // no druids before Caesar's Gaul, no Mona before Claudius' Britain, no altar at Lugdunum before 12 BC, no churches
    for (const id of ['carnutes', 'mona', 'lugdunum', 'antioch', 'smyrna', 'carthage', 'nicomedia', 'palmyra', 'emesa']) expect(early, id).not.toContain(id);
    expect(ids(sacraNow(game('catiline', -58)))).toContain('carnutes');
    expect(ids(sacraNow(game('nero', 68)))).toEqual(expect.arrayContaining(['mona', 'lugdunum', 'antioch', 'palmyra', 'emesa']));
    expect(ids(sacraNow(game('diocletian', 303, 0)))).not.toContain('nicomedia');
    expect(ids(sacraNow(game('diocletian', 303, 1)))).toContain('nicomedia');
  });
  it('a sanctuary lies in ash from the month it was sacked, burned or banned, and until it rose again', () => {
    expect(inRuin(sac('delos'), -70, 11)).toBe(false);
    expect(inRuin(sac('delos'), -69, 0)).toBe(true);
    expect(inRuin(sac('jerusalem'), 70, 6)).toBe(false);
    expect(inRuin(sac('jerusalem'), 70, 7)).toBe(true);
    expect(inRuin(sac('eleusis'), 170, 0)).toBe(true);
    expect(inRuin(sac('eleusis'), 176, 0)).toBe(false);
    expect(inRuin(sac('nicomedia'), 303, 1)).toBe(true);
    expect(inRuin(sac('nicomedia'), 311, 3)).toBe(false);
    expect(inRuin(sac('mona'), 59, 11)).toBe(false);
    expect(inRuin(sac('mona'), 60, 0)).toBe(true);
    expect(inRuin(sac('carnutes'), 43, 0)).toBe(true);
  });
  it('every sanctuary and road has a line from its first year', () => {
    for (const x of SACRA) expect(sacrumLines(x.lines, x.from, x.fromMonth ?? 0).length, x.id).toBeGreaterThan(0);
    for (const r of GOD_ROADS) expect(sacrumLines(r.lines, r.year, r.month ?? 0).length, r.id).toBeGreaterThan(0);
  });
});

describe('R497: the gods\' roads, and how Rome stands to each god', () => {
  it('each road is drawn from the god\'s coming, and an ended worship\'s road goes', () => {
    expect(roadShown(road('asclepius'), -292, 11)).toBe(false);
    expect(roadShown(road('asclepius'), -291, 0)).toBe(true);
    expect(roadShown(road('magna'), -204, 2)).toBe(false);
    expect(roadShown(road('magna'), -204, 3)).toBe(true);
    expect(roadShown(road('elagabal'), 218, 11)).toBe(false);
    expect(roadShown(road('elagabal'), 221, 11)).toBe(true);
    expect(roadShown(road('elagabal'), 222, 0)).toBe(false);
    expect(roadShown(road('bacchus'), -159, 0)).toBe(false);
  });
  it('public worship, private devotion and the years of a ban', () => {
    expect(roadState(road('bacchus'), -190)).toBe('devotion');
    expect(roadState(road('bacchus'), -186)).toBe('banned');
    expect([-80, -59].map((y) => roadState(road('isis'), y))).toEqual(['devotion', 'devotion']);
    expect([-58, -44].map((y) => roadState(road('isis'), y))).toEqual(['banned', 'banned']);
    expect([-43, 18, 19, 37, 38].map((y) => roadState(road('isis'), y))).toEqual(['vote', 'vote', 'banned', 'banned', 'vote']);
    expect([49, 64, 69, 250, 252, 257, 260, 303, 312, 313].map((y) => roadState(road('christ'), y)))
      .toEqual(['devotion', 'banned', 'devotion', 'banned', 'devotion', 'banned', 'devotion', 'banned', 'banned', 'vote']);
    expect(roadState(road('mithras'), 200)).toBe('devotion');
    expect(roadState(road('sol'), 274)).toBe('vote');
  });
  it('the line beneath the map names Rome\'s public gods, its private ones and its banned', () => {
    expect(godsSummary(game('hannibal', -186))).toBe('The gods of the known world in 186 BC. Rome keeps the public worship of Asclepius, Venus of Eryx and the Great Mother; the rites of Bacchus are banned. Hover over a sanctuary or a god\'s road for its story.');
    const d = godsSummary(game('diocletian', 303, 5));
    expect(d).toContain('Rome keeps the public worship of Asclepius, Venus of Eryx, the Great Mother, Isis and the Unconquered Sun');
    expect(d).toContain('Mithras is worshipped by private devotion');
    expect(d).toContain('the rites of Christ are banned');
    expect(godsSummary(game('constantine', 313))).toContain('Isis, the Unconquered Sun and Christ');
  });
});

describe('R497: what the hover tells', () => {
  it('each dated line carries its year; a timeless, bare or spanning line does not', () => {
    const d = toldLines(sac('delphi').lines, 100, 0);
    expect(d[0]).toBe('Apollo\'s oracle under Parnassus, where kings and cities send to ask the god what they should do');
    expect(d).toContain('Nero carried off five hundred of its bronze statues (AD 67)');
    expect(d).toContain('the god answers in plain prose now, and to fewer');
    expect(d).toContain('Plutarch of Chaeronea is one of its priests');
    expect(toldLines(sac('delphi').lines, 130, 0)).not.toContain('Plutarch of Chaeronea is one of its priests');
    // Delos' market is told while it stands, and not after its sack
    expect(toldLines(sac('delos').lines, -100, 0).join(' ')).toContain('ten thousand in a day');
    expect(toldLines(sac('delos').lines, -80, 0).join(' ')).not.toContain('ten thousand in a day');
  });
  it('the Temple at Jerusalem, as it stood and after Titus', () => {
    const before = sacrumLine(game('nero', 69), 'jerusalem');
    expect(before).toContain('Pompey walked into its inner room and found no image of any god; he left the Temple\'s gold untouched (63 BC)');
    expect(before).not.toContain('burned');
    const after = sacrumLine(game('nero', 71), 'jerusalem');
    expect(after).toContain('Titus\' soldiers burned the Temple (AD 70)');
    expect(after).toContain('Herod rebuilt it in white stone and gold');
    expect(after).not.toContain('masons are rebuilding');
  });
  it('a god\'s road tells its coming and its fortunes, and how Rome stands to it', () => {
    const m = godRoadLine(game('hannibal', -190), 'magna');
    expect(m).toMatch(/^The Great Mother came from Pessinus as a black stone/);
    expect(m).toContain('(204 BC)');
    expect(m).toContain('Rome worships this god publicly, at the state\'s cost.');
    expect(godRoadLine(game('hannibal', -186), 'bacchus')).toContain('Rome bans these rites this year.');
    expect(godRoadLine(game('trajan', 100), 'mithras')).toContain('those who worship do so privately');
    expect(godRoadLine(game('trajan', 100), 'mithras')).toContain('Cilician pirates');
    expect(godRoadLine(game('constantine', 313), 'christ')).toContain('The emperor himself builds his churches and honours his bishops.');
    expect(godRoadLine(game('decius', 220), 'elagabal')).toContain('The emperor has set this god over all the gods of Rome.');
  });
  it('what you did there yourself: initiated at Eleusis, a question at Delphi, and a Christian\'s own', () => {
    const s = game('catiline', -60);
    s.player.decisions = { ...(s.player.decisions ?? {}), [`${s.playerId}:eleusis`]: -79 * 12 + 8, [`${s.playerId}:delphi`]: -70 * 12 + 3 };
    expect(sacrumLine(s, 'eleusis')).toContain('You were initiated here in 79 BC.');
    expect(sacrumLine(s, 'delphi')).toContain('You last put a question to the god here in 70 BC.');
    // another head of the house's initiation is not his
    const heir = game('catiline', -60);
    heir.player.decisions = { 'someone_else:eleusis': -79 * 12 };
    expect(sacrumLine(heir, 'eleusis')).not.toContain('You were initiated');
    const c = game('constantine', 313);
    expect(sacrumLine(c, 'nicomedia')).not.toContain('You share their faith');
    rel(c).cults.push('christ');
    expect(sacrumLine(c, 'nicomedia')).toContain('You share their faith.');
    expect(godRoadLine(c, 'christ')).toContain('You are one of them.');
  });
});

describe('R497: the Gods view on the map', () => {
  const cases: [string, number, number][] = [['hannibal', -186, 6], ['catiline', -58, 4], ['nero', 71, 4], ['diocletian', 303, 5], ['constantine', 313, 4]];
  it('draws the sanctuaries and roads only in its own view, and hides the wars between peoples there', () => {
    for (const [scen, y, m] of cases) {
      const s = game(scen, y, m);
      const L = mapLayout(s, 'known', 'gods');
      expect(L.gods.marks.length, `${y}`).toBeGreaterThan(8);
      expect(ids(L.gods.roads), `${y}`).toEqual(ids(godRoadsNow(s)));
      expect(L.warArcs.filter((a) => a.key.startsWith('f:')), `${y}`).toEqual([]);
      for (const view of ['wars', 'trade', 'temper', 'regard', 'life'] as MapView[]) {
        const o = mapLayout(s, 'known', view, undefined, y);
        expect(o.gods.marks, `${y} ${view}`).toEqual([]);
        expect(o.gods.roads, `${y} ${view}`).toEqual([]);
      }
    }
  });
  it('a ruined sanctuary is drawn in ash', () => {
    const L = mapLayout(game('nero', 71), 'known', 'gods');
    expect(L.gods.marks.find((x) => x.id === 'jerusalem')?.ruin).toBe(true);
    expect(L.gods.marks.find((x) => x.id === 'delphi')?.ruin).toBe(false);
  });
  it('every road runs from where the god came from towards Rome (or, R499, to the land beyond the frontier it reached)', () => {
    const L = mapLayout(game('diocletian', 303, 5), 'known', 'gods');
    const [rx, ry] = project(...ROME_LONLAT);
    for (const r of L.gods.roads) {
      const def = road(r.id);
      const [ax, ay] = project(...def.from);
      expect(r.d.startsWith(`M${ax.toFixed(1)} ${ay.toFixed(1)}Q`), r.id).toBe(true);
      const end = r.d.split(' ').slice(-2).map(Number);
      const [bx, by] = def.to ? project(...def.to) : [rx, ry];
      expect(Math.hypot(end[0] - bx, end[1] - by), r.id).toBeLessThan(12);
    }
  });
  it('the sanctuaries\' names stand clear of one another and of the seas\' names, in every frame', () => {
    for (const [scen, y, m] of cases) for (const frame of ['known', 'mediterranean', 'east'] as const) {
      const L = mapLayout(game(scen, y, m), frame, 'gods');
      const known = frame !== 'mediterranean', z = frame === 'east' ? 0.5 : 1;
      const seaNames: Box[] = SEAS.filter((n) => (known || !n.wide) && !n.rotate).map((n) => { const [x, yy] = project(...n.at); return textBox(x, yy, n.name, known ? Math.round(n.size * 1.3 * z) : n.size, 'middle', 0.62); });
      const words: Box[] = L.gods.marks.filter((mk) => mk.word).map((mk) => textBox(mk.word!.x, mk.word!.y, mk.name, mk.fs, mk.word!.a, 0.55));
      expect(words.length, `${y} ${frame}`).toBeGreaterThan(2);
      for (let i = 0; i < words.length; i++) {
        for (const q of seaNames) expect(overlaps(words[i], q), `${y} ${frame} ${L.gods.marks.filter((mk) => mk.word)[i].id}`).toBe(false);
        for (let j = i + 1; j < words.length; j++) expect(overlaps(words[i], words[j]), `${y} ${frame}`).toBe(false);
      }
    }
  });
});
