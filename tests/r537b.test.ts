// The interface round: sums that agree wherever they are shown, the family tree, the target list, the Forum and the maps.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import { FOCI } from '../src/engine/focus';
import { divorce, dowryBack, killPerson, marry } from '../src/engine/family';
import { claimOf, dosMonthly, dowryEstimate } from '../src/engine/dos';
import { dowryOfWife } from '../src/engine/dowryState';
import { dowrySum } from '../src/engine/wife';
import { yearLabel } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';
import { SEAS } from '../src/data/mapRegions';
import { figuresOf, firstOrder, sortKeys, sortOptions } from '../src/ui/common';
import { openCount } from '../src/ui/decisions';
import { lifeYears } from '../src/ui/familyTree';
import { cityGrowth } from '../src/ui/forumArt';
import { seaSpot } from '../src/ui/map';
import { nextGoals, nextOffice } from '../src/ui/panels';
import { TREE_SIZE, stemma } from '../src/ui/stemma';

function game(seed = 5): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Livius', background: 'nobilis', seed, scenario: 'gracchi' });
  s.pending = [];
  return s;
}
function wed(seed = 5, dowry = 7_700): { s: GameState; pc: Person; wife: Person } {
  const s = game(seed);
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 30;
  if (pc.spouseId) divorce(s, s.playerId, 'kept');
  const wife = Object.values(s.people).find((p) => p.alive && p.gender === 'f' && !p.spouseId && !p.vestal && !s.families[p.familyId]?.isPlayer && !!p.fatherId && s.people[p.fatherId]?.alive)!;
  marry(s, pc, wife, dowry);
  return { s, pc, wife };
}

describe('the steward\'s sums (defect 10)', () => {
  it('income less upkeep is the whole change in the purse, whatever the routine', () => {
    let costed = 0;
    for (const focus of ['', ...FOCI.map((f) => f.id)]) {
      const s = game(3);
      s.people[s.playerId].birthYear = s.year - 30;
      s.player.money = 60_000;
      s.player.focus = focus || undefined;
      for (let i = 0; i < 2; i++) {
        s.pending = [];
        const before = s.player.money;
        const r = endMonth(s);
        expect(r.income - r.upkeep, `${focus} month ${i}`).toBe(s.player.money - before);
        if ((r.routine ?? 0) < 0) costed++;
      }
    }
    expect(costed).toBeGreaterThan(0);
  });
});

describe('one wife, one dowry (defect 11)', () => {
  it('is the sum noted at the wedding everywhere, rich or poor', () => {
    const { s, wife } = wed();
    for (const money of [0, 40_000, 900_000]) {
      s.player.money = money;
      expect(dowryBack(s)).toBe(7_700);
      expect(dowryEstimate(s, wife)).toBe(7_700);
      expect(dowryOfWife(s, wife)).toBe(7_700);
      expect(dowrySum(s)).toBeLessThanOrEqual(7_700);
    }
  });
  it('is one sum too for a marriage with none noted', () => {
    const { s, wife } = wed(5, 0);
    const sum = dowryBack(s);
    expect(sum).toBeGreaterThanOrEqual(2_000);
    s.player.money = 900_000;
    expect(dowryBack(s)).toBe(sum);
    expect(dowryEstimate(s, wife)).toBe(sum);
  });
  it('sent home at the funeral is that sum, and is not claimed again', () => {
    const { s, wife } = wed();
    s.player.money = 50_000;
    dosMonthly(s);
    killPerson(s, wife, 'a fever');
    const ev = EVENTS.contub_kin;
    const c = { pid: wife.id, rel: 'wife' };
    const opt = ev.options.find((o) => (typeof o.hint === 'function' ? o.hint(s, c) : o.hint ?? '').includes('7,700'))!;
    expect(opt).toBeTruthy();
    const before = s.player.money;
    opt.effect(s, c);
    expect(before - s.player.money).toBe(7_700);
    for (let i = 0; i < 24; i++) dosMonthly(s);
    expect(claimOf(s)).toBeFalsy();
  });
});

describe('the pages agree with each other', () => {
  it('the Overview names the office and the year the Career page does (defect 8)', () => {
    const s = game();
    const pc = s.people[s.playerId];
    pc.birthYear = s.year - 16;
    const n = nextOffice(s)!;
    expect(n.office).toBe('military_tribune');
    const line = nextGoals(s).find((g) => g.startsWith('Your next rung'))!;
    expect(line).toContain('Military Tribune');
    expect(line).toContain(yearLabel(n.year));
    pc.offices.push({ office: 'military_tribune', year: s.year } as never);
    expect(nextOffice(s)!.office).toBe('quaestor');
  });
  it('counts open decisions in words, never a 0 beside a circle (defect 16)', () => {
    expect(openCount(0, 3)).toBe('none open, 3 to work toward');
    for (const [o, a] of [[0, 1], [1, 1], [4, 4], [2, 5]]) expect(openCount(o, a)).not.toMatch(/\b0\b/);
  });
  it('a verdict is not a wine jar (defect 19)', () => {
    for (const id of ['trial_verdict', 'trial_jury', 'jury_duty', 'proconsul_lot']) expect(EVENTS[id].image, id).toBe('🗳');
  });
});

describe('the list of targets (defect 17)', () => {
  const opts = [
    { value: 'a', label: 'P. Rufus', detail: 'Relation −12 · chance 40%' },
    { value: 'b', label: 'A. Varro', detail: 'Relation 5 · chance 65%', disabled: 'He is abroad.' },
    { value: 'c', label: 'C. Cotta', detail: 'Relation 1,200 · chance 10%' },
    { value: 'd', label: 'L. Bestia', detail: 'Relation 3 · chance 55%' },
  ];
  it('reads the figures and offers them as orders', () => {
    expect(figuresOf(opts[0].detail).get('relation')).toBe(-12);
    expect(figuresOf(opts[2].detail).get('relation')).toBe(1200);
    expect(sortKeys(opts)).toEqual(['relation', 'chance']);
  });
  it('sorts by name or by a figure, with the closed lines last', () => {
    expect(sortOptions(opts, 'name').map((o) => o.value)).toEqual(['c', 'd', 'a', 'b']);
    expect(sortOptions(opts, 'chance').map((o) => o.value)).toEqual(['d', 'a', 'c', 'b']);
  });
  it('opens a long list in an order it can name', () => {
    const long = Array.from({ length: 12 }, (_, i) => ({ value: `${i}`, label: `X${i}`, detail: `Relation ${(i * 7) % 12}` }));
    expect(firstOrder(long)).toBe('name');
    expect(firstOrder(sortOptions(long, 'relation'))).toBe('relation');
    expect(firstOrder(opts)).toBe('given');
  });
});

describe('the family tree', () => {
  function house(gens: number) {
    const { s, pc, wife } = wed();
    const fam = s.playerFamilyId;
    let f = pc, m: Person | undefined = wife;
    for (let g = 1; g < gens; g++) {
      const kids = [0, 1, 2].map((i) => {
        const k = makePerson(s, { familyId: fam, gender: i === 1 ? 'f' : 'm', birthYear: f.birthYear + 20 + i, nomen: pc.nomen, fatherId: f.id, motherId: m?.id });
        f.childrenIds.push(k.id); m?.childrenIds.push(k.id);
        return k;
      });
      kids[2].alive = false; kids[2].deathYear = kids[2].birthYear + 4;
      const bride = makePerson(s, { familyId: fam, gender: 'f', birthYear: kids[0].birthYear + 3, nomen: 'Cornelia' });
      kids[0].spouseId = bride.id; bride.spouseId = kids[0].id;
      f = kids[0]; m = bride;
    }
    s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
    return { s, pc, wife, last: f };
  }
  it('sets each generation on its own row, wives beside husbands, nobody on top of another', () => {
    const { s, pc, wife, last } = house(4);
    const t = stemma(s);
    const at = (id: string) => t.nodes.find((n) => n.p.id === id)!;
    expect(at(wife.id).row).toBe(at(pc.id).row);
    expect(at(wife.id).wed).toBe(true);
    expect(at(last.id).row).toBe(at(pc.id).row + 3);
    for (const a of t.nodes) for (const b of t.nodes) if (a !== b && a.row === b.row) expect(Math.abs(a.x - b.x), `${a.p.id} ${b.p.id}`).toBeGreaterThanOrEqual(TREE_SIZE.w);
    expect(t.nodes.some((n) => !n.p.alive)).toBe(true);
    expect(t.lines.some((l) => l.kind === 'wed')).toBe(true);
    expect(t.lines.some((l) => l.kind === 'child')).toBe(true);
  });
  it('folds to your own line without losing you, and holds one node a person', () => {
    const { s, pc } = house(5);
    const all = stemma(s), near = stemma(s, true);
    const ids = new Set(all.nodes.map((n) => n.key));
    expect(ids.size).toBe(all.nodes.length);
    expect(near.nodes.every((n) => ids.has(n.key))).toBe(true);
    expect(near.nodes.length).toBeLessThanOrEqual(all.nodes.length);
    expect(near.nodes.some((n) => n.p.id === pc.id)).toBe(true);
  });
  it('gives the years of the dead across the turn of the era', () => {
    expect(lifeYears({ birthYear: -186, deathYear: -126 })).toMatch(/BC$/);
    expect(lifeYears({ birthYear: 20, deathYear: 61 })).toMatch(/AD/);
    expect(lifeYears({ birthYear: -20, deathYear: 14 })).toMatch(/BC.*AD/);
  });
});

describe('the Forum and the maps', () => {
  it('the city grows with the years', () => {
    const g = [-300, -100, 20, 150].map(cityGrowth);
    for (let i = 1; i < g.length; i++) expect(g[i]).toBeGreaterThan(g[i - 1]);
  });
  it('a sea\'s name stays inside the frame, and a sea outside it is not named (defect 15)', () => {
    const box = { x: 0, y: 0, w: 1000, h: 600 };
    const name = ['Mare Erythraeum'], fs = 14, half = (name[0].length * fs * 0.72) / 2;
    for (const at of [[990, 300], [5, 300], [500, 598], [500, 2]] as [number, number][]) {
      const [x, y] = seaSpot(at, name, fs, box)!;
      expect(x - half).toBeGreaterThanOrEqual(0);
      expect(x + half).toBeLessThanOrEqual(1000);
      expect(y - fs).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(600);
    }
    expect(seaSpot([-200, 300], name, fs, box)).toBeNull();
    expect(seaSpot([985, 300], name, fs, box, 72)).toBeNull();
    expect(seaSpot([500, 300], name, fs, box, 41)).toEqual([500, 300]);
    expect(new Set(SEAS.map((x) => x.name)).size).toBe(SEAS.length);
  });
});
