// R768: a turn says what it cost, a good reading that lost says so, and a beaten man is not back within the hour.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { newAcies, type Order } from '../src/engine/acies';
import { newNavalia, type Signal } from '../src/engine/navalia';
import { movedNow, playField, playSea, readsNow, type Teller } from '../src/engine/conquest/tale';
import { WARS } from '../src/data/conquest';
import { newConquest } from '../src/engine/conquest/rules';
import { march, settleFight } from '../src/engine/conquest/rules';
import { TWISTS } from '../src/engine/conquest/twists';
import type { GameState } from '../src/engine/types';
import { fates } from '../src/ui/warStory';
import { readsLine } from '../src/ui/readMark';

const dice = (h: number): GameState => ({ rng: h, flags: {}, sflags: {} }) as unknown as GameState;
const words = (t: string): number => t.split(/\s+/).length;
describe('the account of a turn', () => {
  it('is never against the chance that it stands beside', () => {
    let told = 0;
    for (let k = 0; k < 120; k++) {
      const s = dice(k * 7919 + 3), a = newAcies(s, { p: k % 3 ? 0.5 : 0.85, style: 'romans', ground: 'plain', voice: 14 }), t: Teller = {}; let p = 0.5;
      for (let i = 0; i < 9 && !a.over; i++) { const o: Order[] = [{ lane: k % 5, act: (['hold', 'press', 'give'] as const)[(k + i) % 3] }]; playField(t, s, a, o.filter((x) => a.mine[x.lane].up), () => p, undefined); const x = t.told![t.told!.length - 1]; if (a.over) break
        x.b = Math.max(2, Math.min(98, x.a + ((k + i) % 2 ? 12 : -12))); if (Math.abs(x.b - x.a) < 5) continue; p = x.b / 100; const line = movedNow(t, a)!; expect(line).toContain(`and is ${x.b}%.`);
        const c = /The turn cost you (\d+)%, them (\d+)%\./.exec(line); if (c) { told++; expect(words(c[0])).toBeLessThanOrEqual(12); if (x.b < x.a) expect(Number(c[1])).toBeGreaterThan(Number(c[2])); else expect(Number(c[2])).toBeGreaterThan(Number(c[1])); } }
    }
    expect(told).toBeGreaterThan(40); expect(movedNow({ told: [{ t: 1, a: 41, b: 38, broke: true, cost: [20, 14] }] }, { turn: 2 })).toBe('Your chance was 41%, and is 38%. The turn cost you 20%, them 14%.');
  });
  it('at sea as well, and a small change with nobody broken is not told', () => {
    const s = dice(9), n = newNavalia(s, { p: 0.5, way: 'rowers', wind: 'still' }), t: Teller = {}; playSea(t, s, n, [{ lane: 1, act: 'ram' }] as Signal[], () => 0.5); const x = t.told![0]; expect(x.cost).toHaveLength(2); delete x.broke; x.a = 50; x.b = 48; expect(movedNow(t, n)).toBeUndefined();
  });
  it('a good reading that lost ground says that nothing was much better, and only then', () => {
    expect(readsLine([[1, true, true], [2, true, true]])).toBe('You read both signs well. No order did much better.'); expect(readsLine([[1, true, true], [2, true]])).toBe('You read both signs well.');
    let said = 0; for (let k = 0; k < 160; k++) { const s = dice(k * 31 + 7), a = newAcies(s, { p: 0.4, style: 'romans', ground: 'plain', voice: 14 }), t: Teller = {}; let q = 0.6; playField(t, s, a, [{ lane: 2, act: 'hold' }], () => { q -= 0.1; return q; }); const r = readsNow(t, a); if (r?.length && r.every((x) => x[2] === true)) { said++; expect(r.every((x) => x[1])).toBe(true); } }
    expect(said).toBeGreaterThan(10); expect(said).toBeLessThan(150);
  });
});
describe('who is in a war', () => {
  it('a beaten general does not lead the new army of the same day, unless the war is his own', () => {
    let called = 0; for (const w of WARS.filter((x) => !TWISTS[x.id]?.gone)) for (let k = 0; k < 6; k++) {
      const c = newConquest(w.id, 0, 'even', k * 97 + 5), g = w.sides[1].general.name, he = c.armies.find((a) => a.side === 1); if (!he) continue; c.turn = 3; c.armies = c.armies.filter((a) => a.side === 0 || a === he); he.units = he.units.slice(0, 1).map((u) => ({ ...u, men: 30 })); he.chief.name = g; he.chief.general = true;
      const me = c.armies.find((a) => a.side === 0)!, next = w.roads.find((r) => r.includes(he.at)); if (!next) continue; me.at = next[0] === he.at ? next[1] : next[0]; c.towns[me.at].owner = 0; me.steps = 1; me.units = Array.from({ length: 8 }, () => ({ k: 'foot' as const, men: 100, vet: 2 }));
      c.armies = [me, he]; c.silver[1] = 0; for (const q of Object.keys(w.places)) if (c.towns[q].owner === 1 && w.places[q].rank !== 'open') c.towns[q].owner = 2 as never; march(c, me, he.at); if (c.fight) settleFight(c, 1); const n = c.armies.find((a) => a.side === 1 && a.id !== he.id); if (!c.armies.includes(he) && n) { called++; if (c.held?.length === undefined || !c.held.some((h) => h.name === g)) expect(n.chief.name, w.id).not.toBe(g); }
    }
    expect(called).toBeGreaterThan(3);
  });
  it('and a man who was never there is not named among those who led', () => {
    const c = newConquest('hannibal', 0, 'even', 3); expect(fates(c).some((x) => x.name === 'Hannibal')).toBe(true); const g = c.armies.find((a) => a.chief.name === 'Hannibal')!; g.chief = { ...g.chief, name: 'Mago' }; expect(fates(c).some((x) => x.name === 'Hannibal')).toBe(false);
  });
});
