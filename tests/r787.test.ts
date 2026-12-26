import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { aftermath, bandsLeft, chased, closeUp } from '../src/engine/conquest/after';
import { cheaper } from '../src/engine/conquest/boons';
import { plainOrders, plainMoves, plainSignals } from '../src/engine/conquest/augur';
import { takeTurn } from '../src/engine/acies';
import { battleOf } from '../src/data/conquest/battles';
import { chanceOf, fieldTurn, newGreat, overOf, seaTurn, wallTurn } from '../src/engine/conquest/pugnae';
import { armyFell, canLevy, chanceNow, musters, newConquest, march, noLevy, openFight, seaToll, seatOf, settleFight, take, whyNot, type Result } from '../src/engine/conquest/rules';
import { armiesOf, exiled, fed, homeOf, placeOf, type Conquest, type Unit } from '../src/engine/conquest/state';
import { playField, playSea, playWall } from '../src/engine/conquest/tale';
import { sumOf, sumOfDay } from '../src/engine/conquest/worth';
import type { GameState } from '../src/engine/types';
import { truthOf } from '../src/ui/warStory';

// What the strategist of the sixth round of buyers named (R787).
const dice = (n: number): GameState => ({ rng: n }) as unknown as GameState;
describe('an army that goes down with its ships', () => {
  const beaten = (men: number): Conquest => {
    const c = newConquest('sicily', 0, 'even', 4); c.turn = 8; const [a] = armiesOf(c, 0); a.units = Array.from({ length: 7 }, () => ({ k: 'foot' as const, men, vet: 1 })); a.at = 'syracusae'; c.towns.syracusae.owner = 0; c.towns.melite.owner = 1; c.ships = [2, 3]; c.phase = 'mine';
    march(c, a, 'melite'); expect(c.fight?.kind).toBe('sea'); return c;
  };
  it('is counted, called lost, and the page said so before', () => {
    const c = beaten(34); const a = armiesOf(c, 0)[0], n = a.units.length, was = c.tally.bands; expect(seaToll(a)).toBe(n);
    settleFight(c, 0); expect(c.armies.includes(a)).toBe(false); expect(c.tally.bands - was).toBe(n); expect(c.news.some((x) => /at the bottom of the sea/.test(x.text))).toBe(true);
  });
  it('and a whole army loses men and no bands', () => {
    const c = beaten(100), a = armiesOf(c, 0)[0], was = c.tally.bands; expect(seaToll(a)).toBe(0); settleFight(c, 0); expect(c.armies.includes(a)).toBe(true); expect(a.units.length).toBe(7); expect(c.tally.bands).toBe(was); expect(a.units[0].men).toBeLessThan(80);
  });
});
describe('a side that has lost its seat', () => {
  it('raises its men from the best walled town that is left, a silver dearer, and is told', () => {
    for (const w of ['sicily', 'hannibal', 'gaul'] as const) for (const me of [0, 1] as const) {
      const c = newConquest(w, me, 'even', 9), seat = seatOf(c, me), price = cheaper(c, me, 'horse', 6); if (!seat) continue; c.armies = c.armies.filter((a) => a.at !== seat); c.towns[seat].garr = 0;
      const walls = Object.keys(c.towns).filter((k) => k !== seat && c.towns[k].owner === me && placeOf(c, k).rank !== 'open'); expect(homeOf(c, me)).toBe(seat); expect(exiled(c, me)).toBe(false);
      take(c, me ? 0 : 1, seat); if (c.phase === 'over') continue; const home = homeOf(c, me);
      if (!walls.length) { expect(home).toBeUndefined(); continue; }
      expect(walls).toContain(home); expect(fed(c, me).has(home!)).toBe(true); expect(cheaper(c, me, 'horse', 6)).toBe(price + 1); expect(c.news.some((n) => /^Men are raised from/.test(n.text))).toBe(true);
      const a = armiesOf(c, me)[0]; if (a) { a.at = home!; c.silver[me] = 60; a.units = a.units.slice(0, 2); expect(canLevy(c, a)).toBe(true); expect(whyNot(c, me, { what: 'band', kind: 'foot' }, a)).toBeUndefined(); }
      expect(musters(c, me).length).toBeGreaterThan(0);
    }
  });
  it('and whoever cannot buy is told why in words', () => {
    const c = newConquest('sicily', 0, 'even', 9), a = armiesOf(c, 0)[0]; const his = Object.keys(c.towns).find((k) => c.towns[k].owner === 1)!; a.at = his; expect(noLevy(c, a)).toBe('Only in a town of your own'); armyFell(c, 1);
  });
});
describe('the road home after a defeat', () => {
  const u = (men: number, k: 'foot' | 'horse' = 'foot', vet = 0): Unit => ({ k, men, vet });
  it('thin bands join each other, and no more men are lost than was said', () => {
    expect(closeUp([u(27), u(27), u(27), u(27), u(80)]).map((x) => x.men)).toEqual([54, 54, 80]); expect(closeUp([u(28), u(60)]).map((x) => x.men)).toEqual([88]); expect(closeUp([u(20), u(90)]).map((x) => x.men)).toEqual([90]); expect(closeUp([u(29, 'horse')])).toEqual([]); expect(closeUp([u(70), u(30)]).map((x) => x.men)).toEqual([70, 30]);
    const c = newConquest('sicily', 0, 'even', 4), a = armiesOf(c, 0)[0], h = armiesOf(c, 1)[0]; a.units = [...Array.from({ length: 7 }, () => u(32, 'foot', 1)), u(44, 'horse', 1)]; h.units = [u(80), u(80, 'horse'), u(80, 'horse')]; const r = { won: false, at: a.at, kind: 'field', bands: 0, hisBands: 0, men: 0.57, his: 0.8, silver: 0, mine: a.id, foe: h.id } as never as Result;
    const [n, of] = bandsLeft(c, r, 'walk'), was = a.units.reduce((s, x) => s + x.men, 0), lost = chased(c, r), tally = c.tally.bands; expect(lost).toBe(16); expect(of).toBe(8); expect(n).toBeGreaterThan(1); aftermath(c, r, 'walk');
    expect(a.units.length).toBe(n); expect(a.units.reduce((s, x) => s + x.men, 0)).toBeGreaterThan(was - 8 * lost - 32); expect(c.tally.bands - tally).toBe(of - n); expect(r.destroyed).toBeUndefined();
  });
});
describe('two men of one name', () => {
  it('are told apart by the year, in whatever war they are', () => { expect(truthOf(-49, 'Domitius Ahenobarbus')).toMatch(/Pharsalus/); expect(truthOf(-32, 'Domitius Ahenobarbus')).toMatch(/Octavian/); expect(truthOf(-218, 'Publius Scipio')).toMatch(/Spain/); expect(truthOf(-209, 'Publius Scipio')).toMatch(/Liternum/); expect(truthOf(-49, 'Nobody')).toBeUndefined(); });
});
describe('what each place was worth', () => {
  it('adds up to what the chance moved by, changes nothing, and tells apart the places', () => {
    let turns = 0, told = 0;
    for (const [id, seed] of [['zama', 5], ['metaurus', 8], ['cannae', 3], ['actium', 4], ['mylae', 6], ['alesia', 2], ['syracusae', 7]] as const) {
      const g = newGreat(id, battleOf(id)!.winner, 'even', seed), s = dice(seed + 40);
      while (!overOf(g)) {
        const c = () => chanceOf(g);
        if (g.a) { const o = plainOrders(g.a); playField(g, s, g.a, o, c, () => { fieldTurn(g, o); }); } else if (g.b) { const o = plainMoves(g.b); playWall(g, s, g.b, o, c, () => { wallTurn(g, o); }); } else { const o = plainSignals(g.n!); playSea(g, s, g.n!, o, c, () => { seaTurn(g, o); }); }
        if (overOf(g)) break; const bare = () => JSON.stringify({ ...g, told: undefined }), before = bare(), chance = c(), w = sumOf(g, true)!; turns++;
        expect(bare()).toBe(before); expect(c()).toBe(chance); const t = g.told![g.told!.length - 1]; expect(w.orders + w.luck + w.rest).toBe(t.b - t.a); expect(w.each.reduce((p, [, v]) => p + v, 0)).toBe(w.orders); expect(t.sum).toEqual([w.orders, w.luck, w.rest]); if (w.each.some(([, v]) => Math.abs(v) >= 3)) told++;
      }
      const day = sumOfDay(g)!; expect(day.orders).toBe(g.told!.reduce((p, q) => p + q.sum![0], 0));
    }
    expect(turns).toBeGreaterThan(25); expect(told / turns).toBeGreaterThan(0.5);
  }, 120_000);
  it('in a battle of a war as well, on its own scale', () => {
    const c = newConquest('sicily', 0, 'even', 4), a = armiesOf(c, 0)[0], h = armiesOf(c, 1)[0]; c.turn = 8; h.at = 'agrigentum'; c.towns.agrigentum.owner = 1; c.towns.agrigentum.garr = 0; a.at = 'syracusae'; c.towns.syracusae.owner = 0;
    c.phase = 'mine'; march(c, a, 'agrigentum'); expect(c.fight?.kind).toBe('field'); openFight(c); const f = c.fight!; expect(f.a).toBeDefined(); if (!f.a) return; const s = dice(12); let n = 0;
    while (!f.a.over && n++ < 3) { const o = plainOrders(f.a); playField(f, s, f.a, o, () => chanceNow(c), () => { takeTurn(s, f.a!, o); }); if (f.a.over) break; const w = sumOf(f, true)!, t = f.told![f.told!.length - 1]; expect(w.each.length).toBe(o.length); expect(w.orders + w.luck + w.rest).toBe(t.b - t.a); }
  });
});
