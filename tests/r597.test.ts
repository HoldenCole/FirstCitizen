import { describe, it, expect } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { plotScene } from '../src/engine/insidiae';
import { PLOTS, TALES, type PlotId } from '../src/data/insidiae';
import type { GameState } from '../src/engine/types';

const game = (background = 'nobilis', seed = 5, scenario = 'gracchi'): GameState => { const s = createNewGame({ seed, scenario, background, praenomen: 'Marcus', nomen: 'Vibius' } as never); s.pending = []; return s; };
/** a year of it: what came, with the answers given */
function year(s: GameState, picks: number[]): string[] {
  const out: string[] = [];
  for (let m = 1; m < 22; m++) {
    s.stats.monthsPlayed = m; s.pending = [];
    const e = plotScene(s);
    if (!e) continue;
    s.pending.push(e);
    const o = EVENTS.insidiae.options[picks[out.length]], h = String(o.hint!(s, e.ctx)), r = resolveEvent(s, picks[out.length]);
    out.push(`${EVENTS.insidiae.title(s, { n: out.length })} # ${h} # ${r}`);
  }
  return out;
}
describe('R597: somebody means him harm', () => {
  it('comes in three scenes in the first year, and is over', () => {
    for (const bg of ['patrician', 'nobilis', 'novus', 'plebs', 'socius', 'miles', 'provincial', 'heir']) {
      const s = game(bg); s.player.money = Math.max(s.player.money, 900);
      expect(year(s, [0, 1, 0]).length, bg).toBe(3);
      expect(s.sflags.insKind).toBeUndefined(); expect(s.flags.insOver).toBe(1);
    }
  });
  it('is harder to meet for one who did nothing', () => {
    const odds = (picks: number[]) => { const t = year(game(), picks)[2]; return Number(/(\d+)%/.exec(t.split('#')[1])![1]); };
    expect(odds([1, 1, 0])).toBeGreaterThan(odds([2, 2, 0]) + 20);
  });
  it('shuts a door when it goes against him, and the hint said so', () => {
    let lost = 0;
    for (let seed = 1; seed < 40 && !lost; seed++) {
      const s = game('nobilis', seed), t = year(s, [2, 2, 0])[2];
      if (!t || !/offers to take you for a year\.$/.test(t)) continue;
      lost = 1; expect(t.split('#')[1]).toContain('no great man offers to take you for a year'); expect(s.flags.tiroNext).toBeGreaterThan(s.stats.monthsPlayed - 12);
    }
    expect(lost).toBe(1);
  });
  it('is whole in every line', () => {
    for (const k of Object.keys(PLOTS) as PlotId[]) for (const a of ['', 'look', 'laugh']) for (const b of ['', 'man', 'friend', 'save', 'stay']) for (const tale of Object.values(TALES)) {
      const all = PLOTS[k]({ foe: 'C. Varius', tale, name: 'Marcus', steward: 'Philo', mother: 'Aurelia', friend: 'Cotta', odds: 0.5, sum: 900, find: 0.4, did: (n) => [a, b][n] ?? '', door: 'x', rome: 'Rome' });
      for (const x of all) for (const w of [x.text, ...x.opts.flatMap((o) => [o.say, o.then, o.bad ?? ''])]) expect(w).not.toMatch(/undefined|\$\{|—|–/);
    }
  });
});
