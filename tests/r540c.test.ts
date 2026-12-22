// The second cycle's faults of the screens: the family tree's mothers, the printer's quotes, the odds that are sure.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/game';
import { player } from '../src/engine/util';
import { stemma } from '../src/ui/stemma';
import { lexNodes } from '../src/ui/lexicon';
import { SUREST, winChance } from '../src/engine/elections';
import { chanceAfter } from '../src/engine/electionEve';
import { kinTie } from '../src/engine/family';

const start = (seed: number) => createNewGame({ praenomen: 'Marcus', nomen: 'Vettius', cognomen: 'Varro', background: 'novus', difficulty: 'normal', seed } as Parameters<typeof createNewGame>[0]);
const flat = (x: unknown): string => (Array.isArray(x) ? x.map(flat).join('') : typeof x === 'string' ? x : x && typeof x === 'object' ? flat((x as { props: { children: unknown } }).props.children) : '');

describe('the screens of the second cycle', () => {
  it('a mother stands a row above her son, and a line joins them', () => {
    let met = 0;
    for (let k = 1; k <= 12; k++) {
      const s = start(k), you = player(s), t = stemma(s);
      const me = t.nodes.find((n) => n.key === you.id)!, mum = t.nodes.find((n) => n.p.id === you.motherId);
      expect(Math.min(...t.nodes.map((n) => n.row))).toBeGreaterThanOrEqual(0);
      if (!mum) continue;
      met++;
      expect(mum.row, `seed ${k}`).toBe(me.row - 1);
      if (!mum.wed) expect(t.lines.some((l) => l.of.includes(mum.p.id) && l.of.includes(you.id)), `seed ${k}`).toBe(true);
      for (const a of t.nodes) for (const b of t.nodes) if (a !== b && a.row === b.row) expect(Math.abs(a.x - b.x)).toBeGreaterThan(100);
    }
    expect(met).toBeGreaterThan(0);
  });
  it('a word marked for the lexicon does not turn the quotes beside it', () => {
    const t = 'He spoke for "the consul\'s law", the Senate\'s own.';
    for (const marked of [false, true]) expect(flat(lexNodes(t, -100, { marked }))).toBe('He spoke for “the consul’s law”, the Senate’s own.');
  });
  it('an election is called certain only when no swing of the vote could lose it', () => {
    const s = start(3); s.player.candidacy = { office: 'quaestor', year: s.year, effort: 0, spent: 0, endorsements: [] };
    for (let x = 0; x < 80; x += 2) { const p = winChance(s, 'quaestor', x); expect(p === 1 || p <= SUREST).toBe(true); }
    expect(winChance(s, 'quaestor', 500)).toBe(1);
    expect(chanceAfter(SUREST, SUREST)).not.toContain('certain');
  });
  it('a wife of an earlier marriage is a former wife, not a kinswoman', () => {
    const s = start(4), you = player(s), other = Object.values(s.people).find((p) => p.gender === 'f' && p.alive && p.id !== you.motherId && p.id !== you.spouseId)!;
    const child = Object.values(s.people).find((p) => p.id !== you.id && p.id !== other.id)!;
    you.childrenIds.push(child.id); other.childrenIds.push(child.id);
    expect(kinTie(s, other)).toBe('former wife');
  });
});
