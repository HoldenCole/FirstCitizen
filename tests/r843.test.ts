// R843: his own place in the line of a great battle. One body is his and no other; whose day it is stays as it was settled;
// what he does decides what becomes of his men; and whoever answers the scene in words has it as it always was.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ordersFor, rashOrders, wiseOrders } from '../src/engine/acies';
import { deathAt, postFor, stoodAt } from '../src/engine/locus';
import { battleKind, beginPost, beginPugna, endPugna, leavePost, orderPugna, pugnaOver, settlePugna } from '../src/engine/pugna';
import type { GameState } from '../src/engine/types';

const DAYS: Record<string, [number, number, number, string?]> = { hg_cann_horse: [-216, 7, 4], hg_zam_lanes: [-202, 9, 1], hg_fin_fourth: [-48, 7, 4], metaurus: [-207, 5, 3, 'hannibal'], aquae: [-102, 8, 3, 'cimbri'], carrhae: [-53, 5, 3, 'carrhae'] };
function day(id: string, seed = 7, over: Record<string, unknown> = {}): GameState {
  const [y, m, , war] = DAYS[id], s = createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', cognomen: 'Varro', background: 'nobilis', seed, scenario: 'gracchi' } as never), p = s.people[s.playerId];
  s.year = y; s.month = m; p.birthYear = y - 30;
  if (war) {
    s.player.staffPost = { province: 'italia', governorId: Object.keys(s.people)[3], untilYear: y + 1, role: 'legate' } as never;
    s.world.wars = [{ id: 'w', name: 'x', province: 'italia', enemyStrength: 50, progress: 10, severity: 2, startedYear: y, hist: war } as never];
  }
  s.pending = [{ eventId: war ? 'staff_battle' : id, ctx: war ? { war: 'w', hw: war, ch: id, good: id === 'carrhae' ? 0 : 1, walls: 0, wn: 'x', ...over } : {} }];
  return s;
}
const fight = (s: GameState, how: 'wise' | 'rash' | 'none') => { const g = beginPost(s)!; while (!pugnaOver(g)) orderPugna(s, how === 'wise' ? wiseOrders(g.a!) : how === 'rash' ? rashOrders(s, g.a!) : []); return g.a!; };

describe('R843: his own place in the line', () => {
  it('one body is his to order, and one order a turn; the scene is only a scene until he goes', () => {
    for (const id of Object.keys(DAYS)) {
      const s = day(id), lane = DAYS[id][2], kind = battleKind(s);
      expect(kind, id).toBe(DAYS[id][3] ? 'cohorts' : undefined);
      const a = (DAYS[id][3] ? beginPugna(s) : beginPost(s))!.a!;
      expect(a.post!.lane, id).toBe(lane);
      for (let i = 0; i < 5; i++) expect(ordersFor(a, i).length > 0, `${id} ${i}`).toBe(i === lane);
      expect(ordersFor(a, lane).some((o) => o.act === 'own'), id).toBe(['hg_zam_lanes', 'hg_fin_fourth'].includes(id));
      expect(JSON.parse(JSON.stringify(s)).pugna.a.post.lane).toBe(lane);
    }
  });
  it('whose day it is does not hang on him, and what becomes of his men does', () => {
    for (const id of Object.keys(DAYS)) {
      const ran = { wise: 0, none: 0 };
      for (const how of ['wise', 'none'] as const) for (let k = 0; k < 14; k++) {
        const s = day(id, 40 + k), a = fight(s, how); expect(a.over, id).toBe(id === 'hg_cann_horse' || id === 'carrhae' ? 'lost' : 'won');
        if (stoodAt(a) === 'thrown') ran[how]++;
        const alive = deathAt(a) === 0, e = endPugna(s)!; expect(e.head, id).toBeTruthy(); expect(s.pugna).toBeUndefined();
        if (alive) expect(s.people[s.playerId].alive, id).toBe(true);
      }
      expect(ran.none, id).toBeGreaterThan(ran.wise + 1);
    }
  });
  it('before the first trumpet he may go back to the answers, and they are the same ones', () => {
    const s = day('hg_cann_horse'); beginPost(s); expect(battleKind(s)).toBe('post');
    leavePost(s); expect(battleKind(s)).toBeUndefined(); expect(s.pending[0].eventId).toBe('hg_cann_horse'); expect(EVENTS.hg_cann_horse.options.length).toBe(3);
    const t = day('hg_cann_horse'); beginPost(t); orderPugna(t, []); leavePost(t); expect(battleKind(t)).toBe('post'); // it has begun
  });
  it('the rest of it can be left, and Zama goes on to its last scene', () => {
    for (let k = 0; k < 6; k++) {
      const s = day('hg_zam_lanes', 60 + k); beginPost(s); orderPugna(s, []); const e = settlePugna(s)!;
      expect(e.told).toBeTruthy(); if (s.people[s.playerId].alive) expect(s.pending[0]?.eventId).toBe('hg_zam_line');
    }
  });
  it('nobody of seventeen leads, no general is under a general, and a wall is no field', () => {
    const s = day('hg_cann_horse'); s.people[s.playerId].birthYear = s.year - 17; expect(postFor(s)).toBeUndefined();
    expect(postFor(day('metaurus', 7, { walls: 1 }))).toBeUndefined(); expect(postFor(day('metaurus', 7, { ch: 'delay' }))).toBeUndefined();
  });
});
