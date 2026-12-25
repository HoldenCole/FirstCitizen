// R769: every battle of the known world can be drawn: the line before it was described by dice that could be less than nothing, and
// then the whole page went blank.
import { expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { WARS } from '../src/data/conquest';
import { newAcies, type Order } from '../src/engine/acies';
import { didWords, usualFor } from '../src/engine/conquest/drill';
import { ageIn, canServe, newHouse, whoGoes } from '../src/engine/conquest/dux';
import { endTurn, evening, go, goodOrbis, hostsOf, newOrbis, seatOf, stage, unmarch, waysOf, type Orbis } from '../src/engine/conquest/orbis';
import { autoTurn } from '../src/engine/conquest/orbisMind';
import { settleFight } from '../src/engine/conquest/rules';
import { playField, readsNow, rowsNow, type Teller } from '../src/engine/conquest/tale';
import type { GameState } from '../src/engine/types';
import '../src/ui/conquest';
import { clueOf } from '../src/ui/conquestLineup';
import { readsLine } from '../src/ui/readMark';

const fight = (o: Orbis): void => { for (let i = 0; i < 6 && o.fight; i++) { if (o.fight.c.fight) settleFight(o.fight.c); evening(o); } };

it('how he stands can be said before every battle of the known world', () => {
  let n = 0;
  for (let s = 0; s < 40; s++) for (let me = 0; me < 5; me++) { const o = newOrbis('five', me, 'easy', s * 991 + me), h = hostsOf(o, me)[0]; for (const { to } of waysOf(o, h)) { const c = stage(o, h, to)?.c, f = c?.fight; if (!c || !f?.his) continue; n++; expect(c.seed).toBeGreaterThanOrEqual(0); for (const seed of [c.seed, -7, -8, -9]) expect(clueOf({ ...c, seed }, f, f.his).length).toBeGreaterThan(10); } }
  expect(n).toBeGreaterThan(100);
});

it('a power whose seat is taken moves it once, and only the second time does it fall', () => {
  let moved = 0, fell = 0;
  for (let s = 0; s < 10; s++) {
    const o = newOrbis('five', s % 5, 'even', s * 29 + 4), had = new Map<number, string>(); for (let t = 0; t < 45 && o.phase !== 'over'; t++) {
      autoTurn(o, fight); expect(goodOrbis(JSON.parse(JSON.stringify(o)))).toBe(true);
      for (const [p, r] of o.realms.entries()) { if (r.moved && !had.has(p)) { had.set(p, seatOf(o, p)); moved++; } if (r.fell) fell++; else { expect(o.owner[seatOf(o, p)]).toBe(p); expect(r.silver).toBeGreaterThanOrEqual(0); } }
    }
  }
  expect(moved).toBeGreaterThan(8); expect(fell).toBeGreaterThan(5);
});
it('a march at home is taken back, and no other', () => {
  const o = newOrbis('five', 0, 'even', 3), h = hostsOf(o, 0)[0], from = h.at, way = waysOf(o, h).find((x) => x.way === 'move'); if (!way) throw new Error('no road at home');
  const was = JSON.stringify(o); go(o, h, way.to); expect(unmarch(o, h, from)).toBe(true); expect(JSON.stringify(o)).toBe(was); expect(unmarch(o, h, from)).toBe(false); go(o, h, way.to); expect(unmarch(o, h, 'media')).toBe(false); endTurn(o); expect(unmarch(o, h, from)).toBe(false);
});
it('nobody is offered to a war that he cannot have lived to see', () => {
  for (const a of WARS) for (const b of WARS) for (const me of [0, 1] as const) { const h = newHouse(77, a, me), can = canServe(h, b, me); if (!can) continue; const old = ageIn(whoGoes(h, b, me), b.year); expect(old, `${a.id} to ${b.id}`).toBeGreaterThanOrEqual(18); expect(old).toBeLessThanOrEqual(62); }
});
it('the usual answer is no misreading, and a turn is told place by place', () => {
  expect(readsLine([[1, false, 'usual']])).toMatch(/usual answer/); expect(readsLine([[1, false, 'usual'], [2, false]])).toBe('You misread one of two signs.'); expect(readsLine([[1, false]])).toBe('You misread that sign.');
  let rows = 0, bare = 0, usual = 0;
  for (let s = 0; s < 40; s++) {
    const g = { rng: s * 101 + 7 } as unknown as GameState, a = newAcies(g, { p: 0.5, style: 'punic', ground: 'plain' }), f: Teller = {};
    for (let i = 0; i < 6 && !a.over; i++) { const l = a.mine.flatMap((b, lane) => { const act = b.up && a.foe[lane].up && lane < 2 ? usualFor('field', a.mind!.sign[lane]) : ''; return act ? [{ lane, act } as Order] : []; }), t = a.turn; playField(f, g, a, l, () => 0.5); if (a.over) { expect(rowsNow(f, a)).toBeUndefined(); break; }
      const r = rowsNow(f, a)!; expect(r.t).toBe(t); for (const [, act, mine, better] of r.l) { rows++; if (!mine && better) bare++; expect(better).not.toBe(mine || 'x'); expect(didWords('field', act).length).toBeGreaterThan(5); }
      for (const [, ok, how] of readsNow(f, a) ?? []) if (!ok) { expect(how).toBe('usual'); usual++; } }
  }
  expect(rows).toBeGreaterThan(300); expect(bare).toBeGreaterThan(20); expect(usual).toBeGreaterThan(3);
});
