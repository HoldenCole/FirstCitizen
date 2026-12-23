// Round 548: faults a tester found in ten long lives. Each test names the scene that went wrong and the state it went wrong in.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import '../src/engine/turn';
import { coniuratioMonthly } from '../src/engine/coniuratio';
import { birthTick, matchBar } from '../src/engine/family';
import { eligiblePosts, takePost } from '../src/engine/imperial';
import { npcGovernors } from '../src/engine/provstate';
import { openingPrinces } from '../src/engine/fasti';
import { commandTitle } from '../src/engine/military';
import { seaBetween } from '../src/engine/vicinus';
import { housesBefore } from '../src/engine/moments';
import { HOME_SCENES } from '../src/engine/homeScenes';
import { envoyYear } from '../src/engine/foreign';
import { newlyCrowned } from '../src/engine/timeline';
import { reigningPrinceps } from '../src/engine/court';
import { NOT_CAESAR } from '../src/data/ranks';
import { readChoice } from '../src/ui/facts';
import type { GameState } from '../src/engine/types';

const game = (scenario: string, background = 'nobilis', seed = 5): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed, scenario } as Parameters<typeof createNewGame>[0]);
  s.pending = []; s.player.inRome = true;
  return s;
};
const wed = (s: GameState) => {
  const pc = s.people[s.playerId];
  const w = Object.values(s.people).find((p) => p.gender === 'f' && p.alive && p.id !== pc.motherId && !p.spouseId && s.year - p.birthYear >= 16 && s.year - p.birthYear <= 30)!;
  w.spouseId = pc.id; pc.spouseId = w.id; w.familyId = s.playerFamilyId; w.childrenIds = [];
  return w;
};

describe('the plot', () => {
  it('does not wait for a man for ever', () => {
    const s = game('trajan');
    const pr = reigningPrinceps(s)!;
    s.sflags.coniOf = pr.id; s.flags.coniStep = 1; s.flags.coniAt = 0;
    s.player.inRome = false; s.player.staffPost = { governorId: pr.id, province: 'syria', role: 'legate', untilYear: s.year + 9 } as GameState['player']['staffPost'];
    for (let i = 0; i < 20 && s.sflags.coniOf; i++) { s.month = (s.month + 1) % 12; if (!s.month) s.year++; coniuratioMonthly(s); }
    expect(s.sflags.coniOf).toBeUndefined();
  });
  it('states the failure of the blow, and the execution with it, after the first "otherwise"', () => {
    const s = game('trajan');
    s.sflags.coniOf = reigningPrinceps(s)!.id; s.flags.coniStep = 4;
    const hint = EVENTS.coni_day.options[0].hint!(s, {});
    expect(hint.match(/otherwise/g)).toHaveLength(1);
    expect(hint.indexOf('executed')).toBeGreaterThan(hint.indexOf('otherwise it is betrayed'));
    expect(hint).toMatch(/exile/);
    const fork = readChoice(hint, 'words').find((p) => 'fork' in p) as { fork: { a: unknown[]; b: unknown[] } };
    expect(JSON.stringify(fork.fork.a)).not.toMatch(/executed/);
    expect(JSON.stringify(fork.fork.b)).toMatch(/executed/);
  });
});

describe('a man abroad', () => {
  it('is not called on by the neighbours, the bishop, the census or his father at home', () => {
    for (const id of ['rc_bribe', 'rc_slander', 'alimenta', 'episc_hearing', 'follis_census', 'treasure', 'father_match', 'father_line']) expect(HOME_SCENES.has(id), id).toBe(true);
  });
  it('gets no child nine months after a month he was away, though he has been home and gone again since', () => {
    let born = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = game('trajan', 'nobilis', seed); wed(s);
      const old = new Set(Object.keys(s.people)), was = new Map<number, boolean>();
      for (let i = 0; i < 60; i++) { // out in spring and out again in autumn, home between
        const now = s.year * 12 + s.month;
        s.player.inRome = ![2, 3, 4, 8, 9].includes(s.month);
        was.set(now, s.player.inRome);
        birthTick(s);
        s.month++; if (s.month > 11) { s.month = 0; s.year++; }
      }
      for (const k of Object.values(s.people)) {
        if (old.has(k.id) || k.fatherId !== s.playerId) continue;
        const got = k.birthYear * 12 + k.birthMonth! - 9;
        if (was.has(got)) { born++; expect(was.get(got), `${k.birthYear}:${k.birthMonth}`).toBe(true); }
      }
    }
    expect(born).toBeGreaterThan(0);
  });
});

describe('the dead', () => {
  it('no wedding in the month his wife is buried', () => {
    const s = game('trajan'); s.people[s.playerId].birthYear = s.year - 25; const w = wed(s);
    expect(matchBar(s, s.playerId)).toBeNull();
    w.alive = false; w.deathYear = s.year; w.diedMonth = s.month; s.people[s.playerId].spouseId = undefined;
    expect(matchBar(s, s.playerId)).toMatch(/hardly buried/);
    s.month += 3;
    expect(matchBar(s, s.playerId)).toBeNull();
  });
  it('envoys are not counted as a dead king\'s at the year\'s end', () => {
    const s = game('trajan');
    s.year = 106; s.month = 11; s.sflags.fenvHeard = 'Rabbel II of the Nabataeans'; s.flags.fenvHeardYear = 106;
    s.foreign = { ...s.foreign, nabataeans: { ...(s.foreign?.nabataeans ?? { attitude: 0 }), gone: true } } as GameState['foreign'];
    const line = envoyYear(s);
    expect(line).toMatch(/Nabataeans/);
    expect(line).not.toMatch(/Rabbel/);
  });
});

describe('posts and provinces', () => {
  it('a post just handed over is not offered again, and none in a year of office', () => {
    const s = game('trajan');
    const pc = s.people[s.playerId];
    pc.birthYear = s.year - 45; pc.senator = true; pc.offices = [{ office: 'quaestor', year: s.year - 18 }, { office: 'praetor', year: s.year - 8 }, { office: 'consul', year: s.year - 4 }] as typeof pc.offices;
    pc.currentOffice = undefined;
    const open = eligiblePosts(s).map((p) => p.id);
    expect(open.length).toBeGreaterThan(0);
    takePost(s, open[0]);
    s.player.post!.until = -1e9;
    EVENTS.post_ends.options[0].effect(s, { id: open[0], v: 0 });
    expect(eligiblePosts(s).map((p) => p.id)).not.toContain(open[0]);
    s.year += 2;
    expect(eligiblePosts(s).map((p) => p.id)).toContain(open[0]);
    pc.currentOffice = 'consul';
    expect(eligiblePosts(s)).toEqual([]);
  });
  it('Maxentius sends no governor to Spain or the East', () => {
    const s = game('constantine');
    const pr = reigningPrinceps(s)!;
    pr.hist = 'maxentius';
    s.world.wars = [];
    const p = Object.keys(npcGovernors(s));
    for (const id of p) expect(['italia', 'gallia_cisalpina', 'sicilia', 'sardinia', 'africa']).toContain(id);
  });
  it('Rhodes is an island', () => expect(seaBetween('rhodes', 'asia')).toMatch(/strait/));
});

describe('names in their years', () => {
  it('nobody is called Augustus in 28 BC', () => {
    const s = game('nero'); s.year = -28;
    expect(commandTitle(s, 'consul', 'syria', { imperial: true })).not.toMatch(/Augusti/);
    expect(openingPrinces(s, -27)?.join() ?? '').not.toMatch(/Augustus/);
  });
  it('a nobilis has a consul among his fathers', () => {
    const s = game('trajan'); s.player.houseHistory = [];
    expect(housesBefore(s, 'consul')).toBe(true);
    expect(housesBefore(s, 'censor')).toBe(false);
  });
});

describe('an emperor', () => {
  it('is not summoned as a private man', () => {
    for (const id of ['idom_*', 'adoptio_rogata']) expect(NOT_CAESAR.split(/\s+/), id).toContain(id);
  });
  it('is newly crowned for some months and settled after them', () => {
    const s = game('trajan');
    const pr = reigningPrinceps(s)!;
    s.sflags.tl_throne = pr.id; s.sflags.tl_throneAt = `${s.year}:${s.month}`;
    pr.offices = [{ office: 'princeps', year: s.year }] as typeof pr.offices;
    expect(newlyCrowned(s, 3)).toBe(true);
    s.year++;
    expect(newlyCrowned(s, 3)).toBe(false);
  });
});

it('the seat in the New Rome is taken for a summer, and he comes home', () => {
  const s = game('constantine');
  EVENTS.nova_roma.options[0].effect(s, {});
  expect(s.sflags.novaRoma).toBe('seat');
  expect(EVENTS.nova_roma.options[0].label).toMatch(/come home/);
});

it('a consul is not told that men of his rank are seldom asked', () => {
  const s = game('trajan');
  const pc = s.people[s.playerId];
  pc.offices = [{ office: 'praetor', year: s.year - 9 }] as typeof pc.offices;
  const [a, b] = Object.values(s.people).filter((p) => p.senator && p.alive && p.id !== s.playerId);
  const c = { forId: a.id, againstId: b.id };
  expect(EVENTS.pedarius_walk.text(s, c)).not.toMatch(/seldom/);
});
