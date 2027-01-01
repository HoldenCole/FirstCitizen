// R881: in the front rank it is plain who you are, and what you are doing. Three men stood there alike, the red line under the player's
// feet lay hidden behind the man beside him, and what he did was never seen: the next turn's picture came at once.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { newOrdo, type Deed, type Ordo } from '../src/engine/ordo';
import { POSE, rankFront, spot } from '../src/ui/rankArt';
import { VIEW } from '../src/ui/practiceArt';
import type { GameState } from '../src/engine/types';

const row = (n: number, war?: Partial<NonNullable<Ordo['war']>>): Ordo => newOrdo({ rng: n } as GameState, { sword: 0.6, pull: 0.5, health: 90, tide: 0, names: ['Titus', 'Vibius'], ...(war ? { war: { told: 0, paid: { foe: 0, mine: 0 }, ...war } as never } : {}) });
const DEEDS: Deed[] = ['shield', 'shove', 'left', 'right', 'foe0', 'foe1', 'foe2', 'gap', 'standard', 'drag', 'lead', 'back'];
describe('who you are', () => {
  it('one ring lies under one man, and nobody is drawn in front of him', () => {
    for (let k = 1; k < 30; k++) for (const now of [undefined, ...DEEDS]) {
      const o = row(k * 31); if (now === 'drag') o.left.hp = 0; const t = rankFront(VIEW, o, 'x', false, now && { d: now, ok: true, blows: [] });
      expect(t.split('class="fg-ring"')).toHaveLength(2); expect(t.indexOf('class="fg-ring"')).toBeLessThan(t.indexOf('class="st-me"'));
      expect(t.slice(t.indexOf('class="st-me"')), String(now)).not.toMatch(/href="#xf(u\d|f\d|g\d|w\d)/);
    }
  });
  it('he stands a step before the two beside him, and larger', () => {
    for (const war of [undefined, { deck: true as const }]) { const o = row(5, war), me = spot(o, 'me'); for (const k of ['left', 'right'] as const) { expect(me.x).toBeGreaterThan(spot(o, k).x + 20); expect(me.k).toBeGreaterThan(spot(o, k).k); } for (const i of [0, 1, 2]) expect(spot(o, i).x).toBeGreaterThan(me.x + 80); }
  });
});
describe('what you are doing', () => {
  it('every deed has its own picture, and is done where it is done', () => {
    const o = row(9), me = spot(o, 'me'), seen = new Set(DEEDS.filter((d) => d !== 'lead').map((d) => JSON.stringify(POSE(o, d)))); expect(seen.size).toBe(DEEDS.length - 1);
    for (const d of ['foe0', 'foe1', 'foe2', 'shove', 'gap'] as const) expect(POSE(o, d).x, d).toBeGreaterThan(me.x); expect(POSE(o, 'back').x).toBeLessThan(me.x);
    for (const k of ['left', 'right'] as const) { const p = POSE(o, k), q = spot(o, k); expect(Math.abs(p.y - q.y)).toBeLessThan(40); expect(p.x).toBeGreaterThan(q.x); }
  });
  it('his blow is red when it comes home, and only then', () => {
    const o = row(9), blow = (ok: boolean) => rankFront(VIEW, o, 'x', false, { d: 'foe1', ok, blows: [] }); expect(blow(true)).not.toBe(blow(false));
  });
  it('the page says who he is, and what he did, in words', () => {
    const t = readFileSync('src/ui/fieldGame.tsx', 'utf8'); for (const x of ['You are the one in the red ring', 'You strike at ', 'You keep behind your shield', 'You cover ', 'Your task']) expect(t).toContain(x);
  });
});
