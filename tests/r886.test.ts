import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import * as V from '../src/engine/vicus';
import * as L from '../src/engine/ludi';
import { REGIONS } from '../src/data/vicus';
import { isWard } from '../src/engine/childState';
import { fociOf } from '../src/engine/focus';
import type { GameState } from '../src/engine/types';
import type { Vicus } from '../src/engine/vicusState';

// The streets of a boyhood (R886): four games in which choosing well wins, and nine years that come to an end
const boyOf7 = (seed: number, o = {}) => createNewGame({ praenomen: 'Marcus', nomen: 'Gavius', background: 'plebs', scenario: 'hannibal', seed, startAge: 7, ...o } as never);
function dice(seed: number) { let x = seed; return () => { x = (x * 48271) % 2147483647; return x / 2147483647; }; }
function playOut(s: GameState, v: Vicus, r?: () => number): string {
  for (let n = 0; v.game && !v.game.over; n++) {
    expect(n).toBeLessThan(80);
    const g = v.game, h = L.handOf(s, v);
    if (!r && n === 2) { const m = v.band.find((x) => !x.hurt); if (m) L.callOn(s, v, g, m.n); }
    if (g.kind === 'race') { const w = g.me!.wind, left = L.STRETCHES - g.round; L.goRace(s, v, r ? (['easy', 'run', 'sprint', 'short'] as const)[Math.floor(r() * 4)] : L.shortOdds(g, h) > 0.62 && w >= 1 ? 'short' : left === 1 ? (w >= 4 ? 'sprint' : w ? 'run' : 'easy') : w >= 7 ? 'sprint' : w ? 'run' : 'easy'); }
    else if (g.kind === 'dare') { const a = g.a!, b = g.b!; L.goDare(s, v, r ? (['care', 'bold', 'stay'] as const)[Math.floor(r() * 2.4)] : b.out && a.h > (b.out === 'fell' ? 0 : b.h) ? 'stay' : (b.out === 'stays' && b.h + 1 - a.h > L.GOES - g.round) || (a.h < 2 && L.climbOdds(g, h, 'bold') > 0.84) ? 'bold' : 'care'); }
    else if (g.kind === 'fight') L.goFight(s, v, r ? L.BLOWS[Math.floor(r() * 3)] : g.sign === 'rush' ? 'stand' : g.sign === 'throw' ? 'rush' : 'throw');
    else if (r ? r() < 0.5 : !g.throws || L.countOf(g.mine!) > L.countOf(g.his!)) L.letStand(s, v);
    else { const u = new Set(g.mine).size; g.mine!.forEach((x, i) => { g.keep![i] = u === 3 ? g.mine!.indexOf(x) === i : x === 6; }); if (g.throws) L.throwAgain(s, v); else L.letStand(s, v); }
  }
  return v.game!.over!;
}
const shareWon = (at: number, region: number, random: boolean): number => {
  let won = 0; const N = 160, made = [0, 1, 2, 3].map((i) => JSON.stringify(boyOf7(500 + i)));
  for (let i = 0; i < N; i++) { const s = JSON.parse(made[i % 4]) as GameState, v = V.openStreet(s)!; s.rng = 1000 + i * 77; v.region = region; v.own = [1, 0, 0, 0, 0, 0]; s.player.actionsLeft = 5; V.goOut(s, at); if (playOut(s, v, random ? dice(i + 3) : undefined) === 'won') won++; }
  return won / N;
};
function answer(s: GameState): void { for (let k = 0; s.pending.length && k < 60; k++) { const pe = s.pending[0], d = EVENTS[pe.eventId]; if (d && (!d.valid || d.valid(s, pe.ctx))) resolveEvent(s, Math.max(0, d.options.findIndex((o) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx)))); if (s.pending[0] === pe) s.pending.shift(); } }

describe('the street', () => {
  it('each game is won more often by choosing well than by chance, and never for certain', () => {
    for (const at of [1, 2, 3, 4]) { const good = shareWon(at, 0, false), any = shareWon(at, 0, true); expect(good - any, REGIONS[0].places[at].kind).toBeGreaterThan(0.1); expect(good).toBeGreaterThan(0.45); expect(good).toBeLessThan(0.97); }
  });
  it('a sign is right more often than not, and the next move is never certain', () => {
    const s = boyOf7(5), v = V.openStreet(s)!; let right = 0, n = 0;
    for (let i = 0; i < 400; i++) { delete v.game; delete v.gone; s.player.actionsLeft = 5; v.own[4] = 0; V.goOut(s, 4); n++; if (v.game!.sign === v.game!.means) right++; }
    expect(right / n).toBeGreaterThan(0.45); expect(right / n).toBeLessThan(0.75);
  });
  it('he goes out twice a month for two points each time, and to the last place only with four', () => {
    const s = boyOf7(9), v = V.openStreet(s)!; s.player.actionsLeft = 5; expect(V.shutWhy(s, v, 5)).toMatch(/Hold 4/); expect(V.goOut(s, 0)).toBeUndefined(); // his own
    V.goOut(s, 1); expect(V.canLeave(v.game!)).toBe(true); playOut(s, v); V.closeGame(s); expect(v.game).toBeUndefined(); expect(s.player.actionsLeft).toBe(4); delete v.offer; expect(V.shutWhy(s, v, 3)).toBeUndefined();
    V.goOut(s, 3); playOut(s, v); V.closeGame(s); expect(s.player.actionsLeft).toBe(3); v.own[4] = -1; expect(V.shutWhy(s, v, 4)).toMatch(/been out twice/);
    answer(s); delete v.raid; const was = s.month; V.passMonth(s); answer(s); expect((s.month - was + 12) % 12).toBe(1); expect(v.gone).toBeUndefined(); expect(s.player.actionsLeft).toBe(8);
    delete v.raid; v.own[4] = -1; s.player.actionsLeft = 0.5; expect(V.shutWhy(s, v, 4)).toMatch(/takes 2 points, and you have 1/);
  });
  it('a band has five at most: with it full, one makes room', () => {
    const s = boyOf7(3), v = V.openStreet(s)!; v.band = ['a', 'b', 'c', 'd', 'e'].map((n) => ({ n, gift: 'sly' as const })); v.offer = [{ n: 'f', gift: 'loud' }, { n: 'g', gift: 'quick' }];
    V.takeIn(s, 0); expect(v.band.length).toBe(5); expect(v.offer).toBeDefined(); V.takeIn(s, 0, 2); expect(v.band.map((m) => m.n)).toEqual(['a', 'b', 'd', 'e', 'f']); expect(v.offer).toBeUndefined();
  });
  it('the days are a boy\'s days, and a grown man\'s are not his', () => {
    const s = boyOf7(4); V.openStreet(s); expect(fociOf(s).every((f) => f.id.startsWith('boy_'))).toBe(true); expect(s.player.focus).toBe('boy_school');
  });
  it('a boyhood is some hundred months, goes through the three parts of the city, is saved at any point, and ends with the toga', () => {
    for (const [seed, o] of [[1, {}], [2, { background: 'patrician' }], [3, { orphan: true }]] as const) {
      let s = boyOf7(seed, o), turns = 0, seen = new Set<number>();
      for (let k = 0; k < 400 && !s.gameOver; k++) {
        answer(s); if (!isWard(s)) break;
        const v = V.openStreet(s); if (!v) break; seen.add(v.region);
        for (let q = 0; q < 2 && V.canGoOut(s, v); q++) { const at = v.raid ?? [5, 4, 1, 2, 3, 0].find((i) => !V.shutWhy(s, v, i)); if (at === undefined) break; V.goOut(s, at); s = JSON.parse(JSON.stringify(s)); const w = s.vicus!; playOut(s, w); expect(V.settleGame(s)).not.toMatch(/undefined|NaN/); V.closeGame(s); if (w.offer) V.takeIn(s, 0, 0); break; }
        if (V.passMonth(s).months) turns++;
      }
      if (s.gameOver) continue;
      expect(isWard(s)).toBe(false); expect(turns).toBeGreaterThan(95); expect(turns).toBeLessThan(115); expect(seen.size).toBe(3); expect(s.player.focus ?? '').not.toMatch(/^boy_/);
      const t = V.streetEnds(s)!; expect(t).toMatch(/won and/); expect(t).not.toMatch(/undefined|NaN/); expect(s.vicus).toBeUndefined();
    }
  });
  it('nobody has a street before he asks for it, and who once lived by the month without it has it again', () => {
    const s = boyOf7(8); expect(V.onStreet(s)).toBeUndefined(); V.openStreet(s); s.vicus!.off = 1; expect(V.onStreet(s)).toBeUndefined(); expect(V.openStreet(s)).toBe(s.vicus); expect(V.onStreet(s)).toBeTruthy();
    const man = createNewGame({ praenomen: 'Marcus', nomen: 'Gavius', background: 'plebs', scenario: 'hannibal', seed: 8, startAge: 20 } as never); expect(V.openStreet(man)).toBeUndefined();
  });
});
