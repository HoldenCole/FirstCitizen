// Round 494: the house's men abroad on the world map. Each trading city where the house keeps a freedman, or once kept
// one (engine/institorState.ts agentMarks, R477), takes an amphora in the Your-house view and in Your life (from the
// year he set up there): full with a dashed road home to Rome where a man is there, faded where they are all gone; its
// hover names each man, his years there and how it ended (ui/mapAgents.tsx).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { agentLine, agentMarks, ik, manIn, type AgentMark } from '../src/engine/institorState';
import { EMPORIUM_BY_ID } from '../src/data/emporia';
import { player } from '../src/engine/util';
import { asOf, mapLayout, overlaps, type Box, type MapFrame } from '../src/ui/map';
import { truceYears, warBegan } from '../src/engine/histwars';
import { agentsAt } from '../src/ui/mapAgents';
import type { GameState } from '../src/engine/types';

const FRAMES: MapFrame[] = ['known', 'east', 'mediterranean'];

/** A head of house of forty in 100 BC, in Rome, at peace. */
function setup(year = -100): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 494, scenario: 'gracchi' } as never);
  s.pending = [];
  s.year = year; s.month = 3;
  player(s).birthYear = year - 40;
  s.world.wars = [];
  s.foreignWars = [];
  return s;
}
/** A man of the house set down at a city (as tests/r477.test.ts does), trading there since the year given. */
function place(s: GameState, n: 1 | 2, city: string, since: number, name = n === 1 ? 'Marcus Tullius Eros' : 'Marcus Tullius Hermias'): void {
  const id = (s.flags['inst:serial'] ?? 0) + 1;
  s.flags['inst:serial'] = id;
  Object.assign(s.flags, { [ik(n, 'id')]: id, [ik(n, 'since')]: since * 12, [ik(n, 'house')]: since, [ik(n, 'stake')]: EMPORIUM_BY_ID[city].stake, [ik(n, 'born')]: since - 30, [ik(n, 'regard')]: 60, [ik(n, 'gen')]: 1, [ik(n, 'letter')]: s.year * 12, [ik(n, 'earned')]: 0 });
  s.sflags[ik(n, 'city')] = city;
  s.sflags[ik(n, 'name')] = name;
  s.sflags[ik(n, 'pat')] = s.playerId;
  expect(manIn(s, n)).toBeDefined();
}
const mark = (over: Partial<AgentMark>): AgentMark => ({ city: 'delos', place: 'Delos', lon: 25.27, lat: 37.4, name: 'Marcus Tullius Eros', from: -120, now: false, ...over });
const names = (L: ReturnType<typeof mapLayout>): Box[] => [...L.capNames.flatMap((n) => (n ? [n.b] : [])), ...L.provLabels.flatMap((l) => (l ? [l.block] : []))];

describe('R494: the line of a man abroad', () => {
  it('gives where and since when for a man who is there, and his years and end for one who is gone', () => {
    expect(agentLine(mark({ now: true }))).toBe('Marcus Tullius Eros, the house\'s man at Delos since 120 BC');
    expect(agentLine(mark({ to: -88, fate: 'killed' }))).toBe('Marcus Tullius Eros, the house\'s man at Delos 120–88 BC; lost his life there');
    expect(agentLine(mark({ from: 10, to: 15, fate: 'home', place: 'Rhodes' }))).toBe('Marcus Tullius Eros, the house\'s man at Rhodes AD 10–15; came home');
    expect(agentLine(mark({ from: -5, to: 3, fate: 'son' }))).toBe('Marcus Tullius Eros, the house\'s man at Delos 5 BC–AD 3; handed the business to his son');
    expect(agentLine(mark({ from: -88, to: -88, fate: 'fled' }))).toBe('Marcus Tullius Eros, the house\'s man at Delos in 88 BC; got out when war came');
    for (const [fate, end] of [['died', 'died there'], ['lost', 'was never heard of again']] as const) expect(agentLine(mark({ to: -100, fate }))).toMatch(new RegExp(`; ${end}$`));
  });
});

describe('R494: the house\'s men on the map', () => {
  it('marks a man who is there, full and with his road home, and a gone man faded with none, in the Your-house view', () => {
    const s = setup(-100);
    place(s, 1, 'delos', -110);
    s.sflags['inst:past'] = 'rhodes|Marcus Tullius Philo|-130|-112|died';
    expect(agentMarks(s).map((a) => a.city).sort()).toEqual(['delos', 'rhodes']);
    let seen = 0;
    for (const frame of FRAMES) {
      const L = mapLayout(s, frame, 'regard');
      const delos = L.agents.find((a) => a.key === 'delos');
      const rhodes = L.agents.find((a) => a.key === 'rhodes');
      if (frame === 'mediterranean' || frame === 'known') { expect(delos, frame).toBeDefined(); expect(rhodes, frame).toBeDefined(); }
      if (!delos || !rhodes) continue;
      seen++;
      expect(delos.there).toBe(true);
      expect(delos.road).toMatch(/^M[\d.-]+ [\d.-]+Q/);
      expect(rhodes.there).toBe(false);
      expect(rhodes.road).toBeUndefined();
      // an amphora stands clear of the names already written and of the other amphora
      const box = (a: typeof delos): Box => [a.x - 2.8 * a.k, a.y - 8.4 * a.k, a.x + 2.8 * a.k, a.y + 0.3 * a.k];
      for (const n of names(L)) for (const a of [delos, rhodes]) expect(overlaps(box(a), n), `${frame}: ${a.key}`).toBe(false);
      expect(overlaps(box(delos), box(rhodes)), frame).toBe(false);
    }
    expect(seen).toBeGreaterThanOrEqual(2);
  });

  it('draws them only in the Your-house and Your-life views', () => {
    const s = setup(-100);
    place(s, 1, 'delos', -110);
    for (const v of ['wars', 'temper', 'prosperity', 'unrest', 'trade'] as const) expect(mapLayout(s, 'known', v).agents, v).toEqual([]);
    expect(mapLayout(s, 'known', 'regard').agents).toHaveLength(1);
    expect(mapLayout(s, 'known', 'life').agents).toHaveLength(1);
  });

  it('follows the slider in Your life: not marked before he set up, full while he was there, faded after he was gone', () => {
    const s = setup(-100);
    place(s, 1, 'delos', -110);
    s.sflags['inst:past'] = 'rhodes|Marcus Tullius Philo|-130|-112|died';
    const at = (y: number) => mapLayout(s, 'known', 'life', undefined, y).agents;
    // 115 BC: Philo is at Rhodes, Eros not yet at Delos
    expect(at(-115).map((a) => a.key)).toEqual(['rhodes']);
    expect(at(-115)[0].there).toBe(true);
    expect(at(-115)[0].road).toBeDefined();
    // 105 BC: Eros at Delos, Philo gone
    const later = at(-105);
    expect(later.find((a) => a.key === 'delos')?.there).toBe(true);
    expect(later.find((a) => a.key === 'rhodes')?.there).toBe(false);
    // 135 BC: neither yet
    expect(at(-135)).toEqual([]);
  });

  it('keeps one mark for every man the house has had in one city, oldest first, and its hover tells each', () => {
    const s = setup(-100);
    place(s, 1, 'delos', -108, 'Marcus Tullius Eros');
    s.sflags['inst:past'] = 'delos|Marcus Tullius Philo|-140|-120|son';
    const L = mapLayout(s, 'known', 'regard');
    const d = L.agents.filter((a) => a.key === 'delos');
    expect(d).toHaveLength(1);
    expect(d[0].men.map((a) => a.name)).toEqual(['Marcus Tullius Philo', 'Marcus Tullius Eros']);
    expect(d[0].there).toBe(true);
    const lines = agentsAt(s, 'delos', false, s.year).map(agentLine);
    expect(lines).toEqual(['Marcus Tullius Philo, the house\'s man at Delos 140–120 BC; handed the business to his son', 'Marcus Tullius Eros, the house\'s man at Delos since 108 BC']);
    // in Your life before Eros set up, only Philo's line
    expect(agentsAt(s, 'delos', true, -115).map((a) => a.name)).toEqual(['Marcus Tullius Philo']);
  });

  it('opens the card of the people whose land the city lies in, and none for a city in a Roman province', () => {
    const s = setup(-100);
    place(s, 1, 'rhodes', -110);
    place(s, 2, 'ephesus', -105);
    const L = mapLayout(s, 'known', 'regard');
    expect(L.agents.find((a) => a.key === 'rhodes')?.power).toBe('rhodes');
    expect(L.agents.find((a) => a.key === 'ephesus')?.power).toBeUndefined();
  });

  it('writes the city\'s name beside its amphora where there is room, clear of the names already written', () => {
    const s = setup(-100);
    place(s, 1, 'massilia', -110);
    s.sflags['inst:past'] = 'gades|Marcus Tullius Philo|-130|-112|home';
    let written = 0;
    for (const frame of FRAMES) {
      const L = mapLayout(s, frame, 'regard');
      for (const a of L.agents) {
        if (!a.word) continue;
        written++;
        const w = a.place.length * a.fs * 0.55;
        const x0 = a.word.a === 'start' ? a.word.x : a.word.a === 'end' ? a.word.x - w : a.word.x - w / 2;
        const b: Box = [x0, a.word.y - a.fs * 0.75, x0 + w, a.word.y + a.fs * 0.2];
        for (const n of names(L)) expect(overlaps(b, n), `${frame}: ${a.place}`).toBe(false);
      }
    }
    expect(written).toBeGreaterThan(0);
  });
});

describe('R494: a great war broken off by its peace (the Dacian wars)', () => {
  /** AD 106, the second Dacian war burning: the first broke out in 101, its peace came in 102, the second in 105. */
  function dacia(resumed = true): GameState {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Ulpius', background: 'nobilis', seed: 4941, scenario: 'trajan' } as never);
    s.pending = [];
    s.year = 106; s.month = 2;
    s.world.wars = [];
    s.sflags.hw_dacia = '101';
    s.sflags.hwt_dacia = '102';
    s.sflags.hwc_dacia_tapae = '101';
    s.sflags.hwc_dacia_winter_raid = '102';
    if (resumed) {
      s.sflags.hwr_dacia = '105';
      s.world.wars.push({ id: 'w_dacia', name: 'Dacia', province: 'moesia', enemyStrength: 60, startedYear: 101, progress: 10, severity: 3, hist: 'dacia', chapter: 2 } as never);
    }
    return s;
  }
  const burning = (s: GameState, y: number) => asOf(s, y).world.wars.some((w) => w.hist === 'dacia');

  it('dates the second war from the year it broke out again, with the first war\'s years', () => {
    const s = dacia();
    expect(truceYears(s, 'dacia')).toEqual([102, 104]);
    expect(warBegan(s, s.world.wars[0])).toBe('AD 105, after the first war of AD 101–102');
    // a war with no peace in the middle keeps its own year
    expect(warBegan(s, { id: 'w2', name: 'the Moors', province: 'mauretania', enemyStrength: 20, startedYear: 104, progress: 0, severity: 1 } as never)).toBe('AD 104');
  });

  it('draws no Dacian war on the map of a life in the years of peace, and both wars around them', () => {
    const s = dacia();
    expect(burning(s, 101)).toBe(true);
    for (const y of [102, 103, 104]) expect(burning(s, y), String(y)).toBe(false);
    expect(burning(s, 105)).toBe(true);
  });

  it('draws none after the peace when the war never broke out again', () => {
    const s = dacia(false);
    expect(truceYears(s, 'dacia')).toEqual([102, Infinity]);
    expect(burning(s, 101)).toBe(true);
    for (const y of [102, 104, 105]) expect(burning(s, y), String(y)).toBe(false);
  });
});
