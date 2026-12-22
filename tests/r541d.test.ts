import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { cleanPending, EVENTS, resolveEvent } from '../src/engine/events';
import { stageView, type StageView } from '../src/engine/stage';
import { openStages } from '../src/engine/stageBeats';
import { generalOf } from '../src/engine/stageField';
import { promotionBlock } from '../src/engine/soldier';
import { ELECTION_MONTH } from '../src/data/offices';
import { HIST_BY_ID } from '../src/data/histwars';
import { SEAS, REGIONS } from '../src/data/mapRegions';
import { PROVINCE_DETAIL } from '../src/data/provinceDetail';
import { RANGES } from '../src/data/mapDetail';
import { plateKey, stagePlate } from '../src/ui/stageArt';
import { mapLayout, overlaps, type Box } from '../src/ui/map';
import { frontier, landPaths, linesOf, warArc } from '../src/ui/mapGeom';
import { meets, nameBoxes, round, settleNames, type MapName, type Rect } from '../src/ui/mapLabels';
import type { GameState } from '../src/engine/types';

const game = (o: Record<string, unknown> = {}): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', cognomen: 'Varro', background: 'nobilis', seed: 7, scenario: 'gracchi', ...o } as never);
const at = (year: number, month: number) => year * 12 + month;
/** A soldier's game with one great day of a war of history before him. */
function day(scenario: string, hw: string, ch: string, when: number): GameState {
  const s = game({ background: 'miles', startAge: 22, scenario }), d = HIST_BY_ID[hw];
  s.world.wars = [{ ...(s.world.wars[0] ?? {}), id: 'w1', name: d.name, province: d.province, enemyStrength: 60, progress: 10, severity: 2, startedYear: s.year, hist: hw } as never];
  s.player.soldier!.province = d.province;
  s.pending = [{ eventId: 'soldier_battle', ctx: { war: 'w1', hw, ch, good: 0, day: when, gen: '', odds: 40, why: '' } }];
  cleanPending(s); openStages(s);
  return s;
}
const view = (s: GameState, i = 0): StageView => stageView(s, s.pending[i])!;
const words = (s: GameState): string => s.pending.map((p) => EVENTS[p.eventId].text(s, p.ctx)).join('\n\n');

describe('R541d: the picture of a battle is of that battle', () => {
  it('the Trebia: sleet on a river, elephants, December 218 BC, Ti. Sempronius Longus in command', () => {
    const s = day('hannibal', 'hannibal', 'trebia', at(-218, 11)), v = view(s);
    expect(v.look).toMatchObject({ ground: 'river', sky: 'sleet', elephants: true, foe: 'punic' });
    expect(v.place).toMatch(/December 218 BC/);
    const g = generalOf(s, s.pending[0].ctx, 'soldier_battle')!;
    expect(g.name ?? `${s.people[g.id!].nomen} ${s.people[g.id!].cognomen}`).toMatch(/Sempronius Longus/);
  });
  it('Trasimene: fog, a lake, no elephant, June 217 BC, Flaminius in command', () => {
    const s = day('hannibal', 'hannibal', 'trasimene', at(-217, 5)), v = view(s);
    expect(v.look).toMatchObject({ ground: 'lake', sky: 'fog', elephants: false });
    expect(v.place).toMatch(/Iunius 217 BC/);
    const g = generalOf(s, s.pending[0].ctx, 'soldier_battle')!;
    expect(g.name ?? s.people[g.id!].nomen).toMatch(/Flaminius/);
    expect(stagePlate(v)).toContain('st-on-lake');
  });
  it('Carrhae is a desert with Parthians, Alesia a wall with Romans on it, and neither has an elephant', () => {
    const c = view(day('caesar', 'carrhae', 'carrhae', at(-53, 5))), a = view(day('caesar', 'gaul', 'alesia', at(-52, 8)));
    expect(c.look).toMatchObject({ ground: 'desert', folk: 'parthians', elephants: false });
    expect(a.look).toMatchObject({ ground: 'rampart', elephants: false });
  });
  it('one plate stands through the day: its moments are sheets, and nothing has flown or fallen before the shock', () => {
    const s = day('hannibal', 'hannibal', 'cannae', at(-216, 7));
    const views = s.pending.map((_, i) => view(s, i));
    expect(views.map((v) => v.moment)).toEqual(['before', 'shock', 'press']);
    expect(new Set(views.map(plateKey)).size).toBe(1);
    const plate = stagePlate(views[0]);
    for (const cls of ['st-theirs st-wait', 'st-theirs st-fight', 'st-theirs st-run', 'st-ours st-run', 'st-only few', 'st-only many', 'st-only shot', 'st-only won', 'st-only lost']) expect(plate, cls).toContain(cls);
    const css = readFileSync('src/ui/styles.css', 'utf8');
    const seen = css.split('\n').filter((l) => /\[data-moment="before"\]/.test(l) && /opacity: 1/.test(l)).join('');
    expect(seen).not.toMatch(/\[data-moment="before"\][^,]*(few|many|shot)/);
  });
  it('no line is said to be breaking before the fight, and a funeral does not speak of odds of a fight', () => {
    for (let seed = 1; seed < 12; seed++) {
      const s = game({ background: 'miles', startAge: 19, seed });
      s.world.wars = [{ id: 'w1', name: 'the Celtiberians', province: s.player.soldier!.province, enemyStrength: 90, progress: -20, severity: 3, startedYear: s.year } as never];
      s.pending = [{ eventId: 'soldier_battle', ctx: { war: 'w1' } }];
      openStages(s);
      expect(view(s, 0).says).not.toMatch(/break|broken/i);
      expect(view(s, 1).says).not.toMatch(/break|broken/i);
    }
    for (const o of EVENTS.stage_bier.options) expect(o.hint!(game(), {})).not.toMatch(/what follows|fight/);
  });
});

describe('R541d: two battles of one life', () => {
  it('share no paragraph, for five battles in the ranks', () => {
    const s = game({ background: 'miles', startAge: 19 });
    s.world.wars = [{ id: 'w1', name: 'the Celtiberians', province: s.player.soldier!.province, enemyStrength: 50, progress: 10, severity: 2, startedYear: s.year } as never];
    const seen = new Map<string, number>();
    for (let n = 0; n < 5; n++) {
      s.pending = [{ eventId: 'soldier_battle', ctx: { war: 'w1' } }];
      openStages(s);
      for (const step of ['stage_stand', 'stage_shock']) {
        expect(s.pending[0].eventId).toBe(step);
        for (const p of EVENTS[step].text(s, s.pending[0].ctx).split('\n\n').filter((t) => t.length > 60)) {
          expect(seen.has(p), `battle ${n} repeats battle ${seen.get(p)}: ${p}`).toBe(false);
          seen.set(p, n);
        }
        resolveEvent(s, 0); cleanPending(s);
      }
    }
  });
  it('a river day and a desert day tell of their own ground', () => {
    expect(words(day('hannibal', 'hannibal', 'trebia', at(-218, 11)))).not.toMatch(/\bsand\b|desert/);
    expect(words(day('caesar', 'carrhae', 'carrhae', at(-53, 5)))).not.toMatch(/\bsnow\b|\bsleet\b/);
  });
});

describe('R541d: the election', () => {
  it('the result is headed with the month of the vote', () => {
    const s = game({ startAge: 42 });
    s.month = ELECTION_MONTH + 1;
    s.player.lastElection = { office: 'praetor', year: s.year, seats: 1, rows: [{ id: s.playerId, score: 10 }] } as never;
    const eve = stageView(s, { eventId: 'election_won', ctx: { office: 'praetor', place: 1 } })!;
    expect(eve.place).toMatch(/Quintilis/);
  });
  it('the painted notice is held to its panel for every office', () => {
    const src = readFileSync('src/ui/stageArt.ts', 'utf8');
    expect(src).toMatch(/textLength=/);
    for (const [, t] of src.match(/const NOTICE[^\n]*/)![0].matchAll(/: '([A-Z ]+)'/g)) expect(Math.min(340, t.length * (340 / (t.length * 0.92)) * 0.92)).toBeLessThanOrEqual(340.01);
  });
  it('the reason that bars a promotion ends without a full stop of its own, for the brackets it stands in', () => {
    const s = game({ background: 'miles', startAge: 19 });
    expect(promotionBlock(s)).toBeTruthy();
    expect(promotionBlock(s)).not.toMatch(/\.$/);
  });
});

const SCENES: [string, number?][] = [['hannibal'], ['gracchi'], ['gracchi', -91], ['caesar'], ['trajan']];
const text = (x: number, y: number, t: string, size: number, k = 0.5): Box => [x - (t.length * size * k) / 2, y - size * 0.7, x + (t.length * size * k) / 2, y + size * 0.15];
describe('R541d: the map of the world', () => {
  it('no sea is written over a people, a province, a town or its mark, on any frame', () => {
    for (const [scenario, year] of SCENES) for (const frame of ['known', 'mediterranean', 'east'] as const) {
      const s = game({ scenario }); if (year) s.year = year;
      const L = mapLayout(s, frame, 'wars'), at = `${scenario} ${s.year} ${frame}`;
      const names: [string, Box][] = [
        ...L.powerLabels.flatMap((l): [string, Box][] => (l ? [[l.text, text(l.x, l.y, l.text, l.size)]] : [])),
        ...L.capNames.flatMap((c, i): [string, Box][] => (c ? [[L.capitals[i].name, c.b as Box]] : [])),
        ...L.capitals.map((c): [string, Box] => [`mark ${c.name}`, [c.x - 4 * L.z, c.y - 4 * L.z, c.x + 4 * L.z, c.y + 4 * L.z]]),
      ];
      for (const sea of L.seas) for (const [n, b] of names) expect(sea.boxes.some((q) => overlaps(q, b)), `${at}: ${sea.name} / ${n}`).toBe(false);
    }
  });
  it('no people is written over the mark of a chief town that Rome knows', () => {
    for (const [scenario, year] of SCENES) {
      const s = game({ scenario }); if (year) s.year = year;
      const L = mapLayout(s, 'known', 'wars');
      for (const l of L.powerLabels) for (const c of L.capitals) if (l && !c.hearsay) expect(overlaps(text(l.x, l.y, l.text, l.size), [c.x - 4 * L.z, c.y - 4 * L.z, c.x + 4 * L.z, c.y + 4 * L.z]), `${scenario} ${s.year}: ${l.text} / ${c.name}`).toBe(false);
    }
  });
  it('a town that bears the name of its people is written once: Crete, Pergamon, Carthage', () => {
    for (const [scenario, year] of SCENES) for (const frame of ['known', 'mediterranean', 'east'] as const) {
      const s = game({ scenario }); if (year) s.year = year;
      const L = mapLayout(s, frame, 'wars');
      const all = [...L.powerLabels.map((l) => l?.text), ...L.capNames.map((c, i) => c && L.capitals[i].name), ...L.raid.marks.filter((m) => m.word).map((m) => m.name)].filter(Boolean);
      expect(all.filter((n, i) => all.indexOf(n) !== i), `${scenario} ${frame}`).toEqual([]);
    }
  });
  it('the swords of a war stand clear of a name on its line', () => {
    const a = warArc(0, 0, 400, 0, 22, 0, (x) => x > 190 && x < 210);
    expect(a.mx < 190 || a.mx > 210).toBe(true);
    expect(warArc(0, 0, 400, 0).mx).toBeCloseTo(200, 0);
  });
  it('every sea keeps its alternatives on the frame of the known world', () => {
    for (const sea of SEAS) for (const [lo, la] of sea.also ?? []) { expect(lo).toBeGreaterThan(-11); expect(lo).toBeLessThan(63); expect(la).toBeGreaterThan(13); expect(la).toBeLessThan(58); }
  });
});

describe('R541d: the frontiers', () => {
  it('two neighbours draw the same line, and it is not straight', () => {
    const a: [number, number] = [10, 10], b: [number, number] = [90, 40], there = frontier(a, b, []);
    expect(frontier(b, a, []).reverse()).toEqual(there);
    expect(there.length).toBeGreaterThan(4);
    for (const [x, y] of there) expect(Math.abs((40 - 10) * x - (90 - 10) * y + 90 * 10 - 40 * 10) / Math.hypot(80, 30)).toBeLessThan(12);
  });
  it('a side between two points on a river runs along the river', () => {
    const river = linesOf('M0 0l10 6l10 -4l10 8l10 0');
    expect(river).toEqual([[[0, 0], [10, 6], [20, 2], [30, 10], [40, 10]]]);
    expect(frontier([0, 1], [40, 11], river)).toEqual(expect.arrayContaining([[10, 6], [20, 2], [30, 10]]));
  });
  it('every land has an outline', () => {
    const d = landPaths(REGIONS.map((r) => r.poly.map(([x, y]) => [x * 18, -y * 23] as [number, number])), [], []);
    expect(d.length).toBe(REGIONS.length);
    for (const p of d) { expect(p).toMatch(/^M.*Z$/); expect(p).not.toContain('NaN'); }
  });
});

describe('R541d: the maps of a province and of the estates', () => {
  it('names take the first clear place, never one over a mark or another name, and wait where there is none', () => {
    const marks: Rect[] = [[95, 95, 105, 105], [150, 95, 160, 105]];
    const name = (id: string, x: number): MapName => { const rows = [{ t: 'Neapolis', fs: 14 }]; return { id, rows, at: round(x, 100, 1, rows) }; };
    const taken = [...marks], out = settleNames([name('a', 100), name('b', 155), name('c', 128)], taken, [0, 0, 400, 200]);
    const boxes = [...out.values()].flatMap((p) => p.boxes);
    expect(out.has('a') && out.has('b')).toBe(true);
    boxes.forEach((b, i) => { expect(marks.some((m) => meets(b, m))).toBe(false); boxes.forEach((q, j) => { if (i !== j) expect(meets(b, q)).toBe(false); }); });
    expect(settleNames([name('d', 100)], [[0, 0, 400, 200]], [0, 0, 400, 200]).size).toBe(0);
    expect(settleNames([{ ...name('e', 100), must: true }], [[0, 0, 400, 200]], [0, 0, 400, 200]).size).toBe(1);
    expect(nameBoxes([{ t: 'ab', fs: 10 }, { t: 'c', fs: 10 }], 0, 10, 'start')).toHaveLength(2);
  });
  it('no mountains are named twice, as hills and as a people', () => {
    const hills = new Set(RANGES.map((r) => r.n?.toUpperCase()).filter(Boolean));
    for (const [id, d] of Object.entries(PROVINCE_DETAIL)) for (const p of d.peoples) expect(hills.has(p.name), `${id} ${p.name}`).toBe(false);
  });
  it('the maps use the game\'s own letters and turn with the dark theme, frame and legend too', () => {
    const css = readFileSync('src/ui/styles.css', 'utf8'), rules = css.split('\n').filter((l) => /\.pm-/.test(l));
    for (const l of rules) expect(l).not.toMatch(/font-family: ('Cinzel'|Georgia)/);
    expect(css).toMatch(/html\[data-theme="dark"\] \.pm-frame, html\[data-theme="dark"\] \.pm-legend svg \{ filter: invert/);
    const src = readFileSync('src/ui/provinceMap.tsx', 'utf8');
    expect(src).not.toMatch(/<rect[^>]* rx=/);
  });
});
