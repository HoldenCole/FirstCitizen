// R791: a man comes out before the enemy's line and asks whether Rome has anybody. The single combat of Conquest, in a life.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { EVENTS } from '../src/engine/events';
import { createNewGame, endMonth, resolveEvent } from '../src/engine/game';
import { battleKind, beginPugna, endPugna, foregone, pugnaNow, restOdds, settlePugna, singlePugna } from '../src/engine/pugna';
import { beginSingle, DEATH, provocatioMonthly, warOfHis, winOdds } from '../src/engine/provocatio';
import { byHand } from '../src/engine/quies';
import { sound, strike } from '../src/engine/conquest/duel';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const life = (seed: number, scenario = 'gracchi'): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'miles', seed, scenario });
/** month by month until he stands before the choice */
function called(seed: number, scenario = 'gracchi', months = 24): [GameState, number] | undefined {
  const s = life(seed, scenario); for (let m = 0; m < months && !s.gameOver; m++) { while (s.pending.length && !s.gameOver) { const p = s.pending[0], e = EVENTS[p.eventId]; if (p.eventId === 'prov_call') return [s, m]; resolveEvent(s, Math.max(0, e.options.findIndex((x) => !x.hidden?.(s, p.ctx) && !x.blocked?.(s, p.ctx)))); } endMonth(s, 'abstain'); } return undefined;
}
const out = (s: GameState): void => { resolveEvent(s, 1); expect(s.pending[0].eventId).toBe('prov_single'); };
const copy = (s: GameState): GameState => JSON.parse(JSON.stringify(s)) as GameState;

describe('the call', () => {
  it('comes to a soldier in his first months in the field, and not again for years', () => { for (const seed of [1, 2, 3]) { const [s, m] = called(seed)!; expect(m).toBeLessThanOrEqual(4); expect(warOfHis(s)).toBeDefined(); s.pending = []; s.month = 5; provocatioMonthly(s); expect(s.pending).toEqual([]); s.year += 6; provocatioMonthly(s); expect(s.pending[0].eventId).toBe('prov_call'); s.pending = []; s.flags.provN = 3; s.year += 9; provocatioMonthly(s); expect(s.pending).toEqual([]); } });
  it('does not come from Carthage, nor in winter, nor to a man who is hurt, nor where there is no war', () => { const s = called(1)![0]; s.pending = []; delete s.flags.provN; const w = warOfHis(s)!; for (const f of [(x: GameState) => { x.month = 11; }, (x: GameState) => { player(x).health = 40; }, (x: GameState) => { x.world.wars = []; }, (x: GameState) => { x.world.wars.find((y) => y.id === w.id)!.name = 'Carthage'; }, (x: GameState) => { x.player.soldier = undefined; }]) { const x = copy(s); f(x); provocatioMonthly(x); expect(x.pending).toEqual([]); } });
  it('has no answer that breaks for a man without tentmates, though that answer is hidden from him', () => { const s = called(1)![0], p = s.pending[0]; delete s.player.soldier; const o = EVENTS.prov_call.options[2]; expect(o.hidden!(s, p.ctx)).toBe(true); expect(o.effect(s, p.ctx)).toMatch(/^Nobody near you/); });
  it('is told in few words, with every odd on the button', () => { const s = called(1)![0], p = s.pending[0], e = EVENTS.prov_call, t = e.text(s, p.ctx); expect(byHand('prov_call', t)).toContain(String(p.ctx.foe)); for (const o of e.options.slice(0, 3)) expect(o.hint!(s, p.ctx)).toMatch(/\d+%/); expect(e.options[1].hint!(s, p.ctx)).toContain('officers\' regard −8'); });
});
describe('the fight', () => {
  it('is one of the played fights of a life, and is never settled by itself', () => { const s = called(1)![0]; out(s); expect(battleKind(s)).toBe('single'); expect(foregone(s)).toBe(false); const g = beginPugna(s)!; expect(g.d!.name).toBe(s.pending[0].ctx.foe); expect(pugnaNow(s)).toBe(g); expect(restOdds(s)).toBeUndefined(); singlePugna(s, 'guard'); if (!g.d!.over) { const p = restOdds(s)!; expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThanOrEqual(1); } });
  it('pays the same by hand as settled, and each ending has its own price', () => {
    const base = called(1)![0]; out(base);
    for (const over of ['won', 'drawn', 'fled', 'lost'] as const) { const s = copy(base), g = beginPugna(s)!, was = { d: player(s).dignitas, m: s.player.money, h: player(s).health, r: s.player.soldier!.renown }; g.d!.over = over; g.d!.me.hp = over === 'lost' ? 0 : 2; const e = endPugna(s)!; expect(s.pugna).toBeUndefined(); expect(s.pending.some((p) => p.eventId === 'prov_single')).toBe(false); expect(e.won).toBe(over === 'won' ? 'won' : over === 'drawn' ? 'over' : 'lost');
      if (over === 'won') { expect(player(s).dignitas).toBe(was.d + 6); expect(s.player.money).toBe(was.m + 250); expect(s.player.soldier!.renown).toBeGreaterThan(was.r + 5); expect(player(s).health).toBe(was.h - 6); expect(s.player.houseHistory.join()).toContain('between the two armies'); }
      if (over === 'lost' && s.people[base.playerId].alive) expect(player(s).health).toBe(was.h - 20); if (over === 'fled') expect(player(s).dignitas).toBeLessThanOrEqual(was.d); }
  });
  it('can be left in the middle, and is not rolled again', () => { const s = called(2)![0]; out(s); const g = beginPugna(s)!; g.d!.turn = 4; g.d!.me.hp = 1; g.d!.he.hp = 1; expect(settlePugna(s)).toBeDefined(); expect(s.pugna).toBeUndefined(); const x = called(2)![0]; out(x); beginPugna(x)!.d!.over = 'lost'; expect(settlePugna(x)!.won).toBe('lost'); });
  it('goes better for whoever reads the man than for whoever leaves it to the dice, and is never sure', () => { let hand = 0, n = 0, dice = 0; for (const seed of [1, 2, 3, 4]) { const s = called(seed)![0]; dice += winOdds(s) / 4; for (let k = 0; k < 90; k++) { const x = copy(s); x.rng = k * 99991 + seed; const d = beginSingle(x, x.pending[0].ctx); while (!d.over) strike(x, d, sound(d)); n++; hand += d.over === 'won' ? 1 : 0; } } expect(hand / n).toBeGreaterThan(dice); expect(hand / n).toBeLessThan(0.8); });
  it('kills nobody in his first two years, and does not threaten it', () => { const base = called(1)![0], p = base.pending[0], hint = EVENTS.prov_call.options[1].hint as (s: GameState, c: typeof p.ctx) => string; expect(hint(base, p.ctx)).not.toMatch(/die/); const late = copy(base); late.stats.monthsPlayed = 30; expect(hint(late, p.ctx)).toMatch(/15% that you die/); out(base); for (let k = 0; k < 120; k++) { const s = copy(base); s.rng = k * 7919 + 13; const g = beginPugna(s)!; g.d!.over = 'lost'; endPugna(s); expect(s.gameOver).toBeFalsy(); expect(s.pending.some((e) => e.eventId.startsWith('mors'))).toBe(false); expect(s.player.generation).toBe(1); } });
  it('kills some who lose it, as it says', () => { const base = called(1)![0]; base.stats.monthsPlayed = 30; out(base); let dead = 0; for (let k = 0; k < 200; k++) { const s = copy(base); s.rng = k * 7919 + 13; const g = beginPugna(s)!; g.d!.over = 'lost'; endPugna(s); if (!s.people[base.playerId].alive) dead++; } expect(dead / 200).toBeGreaterThan(DEATH - 0.08); expect(dead / 200).toBeLessThan(DEATH + 0.08); });
});
