// R801: a man on another man's staff leads one column of the army on the war map. The general, and the others, march by themselves.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { ACTIONS } from '../src/engine/actions';
import { THEATRES } from '../src/data/conquest/theatres';
import { cleanPending, EVENTS, resolveEvent } from '../src/engine/events';
import { act, handOver } from '../src/engine/conquest/foe';
import { sane } from '../src/engine/conquest/factumWard';
import { mayOrder, orders, ownColumn, reveille, TERM } from '../src/engine/conquest/legatus';
import { canJoin, canSplit } from '../src/engine/conquest/orders';
import { settleFight } from '../src/engine/conquest/rules';
import { armiesOf, armyAt, near } from '../src/engine/conquest/state';
import { finishWar, hisTurn, openWar, passMonths, settleUp, STAFF, STAFF_MOST, terms, turnOver, warOfStaff } from '../src/engine/conquest/vita';
import { createNewGame, endMonth } from '../src/engine/game';
import type { GameState } from '../src/engine/types';
import { age, player } from '../src/engine/util';

const scene = (y: number): string => (y < -160 ? 'hannibal' : y < -100 ? 'gracchi' : y < -60 ? 'social' : y < 0 ? 'catiline' : y < 90 ? 'tiberius' : 'trajan');
/** A man of 26 on the staff of a province in which there is a war. */
function officer(prov: string, foe: string, year: number, seed: number, role: 'legate' | 'tribune' = 'legate', hist?: string, old = 26): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', background: 'nobilis', seed, scenario: scene(year) } as never);
  s.pending = []; const d = year - s.year; s.year = year; for (const p of Object.values(s.people)) p.birthYear += d;
  s.people[s.playerId].birthYear = year - old; s.month = 2;
  s.world.wars = s.world.wars.filter((w) => w.province !== prov);
  s.world.wars.push({ id: 'wx', name: foe, province: prov, enemyStrength: 50, startedYear: year, progress: 0, severity: 2, ...(hist ? { hist, chapter: 0 } : {}) } as never);
  const g = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.senator && p.id !== s.playerId && age(s, p) > 38)!;
  s.player.staffPost = { governorId: g.id, province: prov, role, untilYear: year + 1 } as never; s.player.inRome = false; return s;
}
const spain = (seed = 5, role: 'legate' | 'tribune' = 'legate', hist?: string, old?: number) => officer('hispania_citerior', 'the Celtiberians', -142, seed, role, hist, old);
const answer = (s: GameState): void => { cleanPending(s); for (let g = 0; s.pending.length && g < 25 && !s.gameOver; g++) { const pe = s.pending[0], i = EVENTS[pe.eventId].options.findIndex((o) => !o.blocked?.(s, pe.ctx)); resolveEvent(s, Math.max(0, i)); if (s.pending[0] === pe) s.pending.shift(); cleanPending(s); } };
const months = (s: GameState): void => { for (let q = 0; s.vita && s.vita.owe > 0 && q < 40 && !s.gameOver; q++) { passMonths(s, (x) => endMonth(x, 'abstain')); answer(s); } };
const turn = (s: GameState): void => { const c = s.vita!.c, a = ownColumn(c); if (a) for (let r = 0; r < 3 && c.phase === 'mine' && c.armies.includes(a); r++) { const did = act(c, a, 'even'); if (c.fight) settleFight(c); if (!did) break; } if (c.phase === 'mine') { handOver(c); hisTurn(c); } settleUp(s); if (s.vita) turnOver(s); };

describe('a column of his own', () => {
  it('there is a map and a place for the column in every country with a war', () => {
    for (const t of THEATRES) { const y = Math.round((t.from + Math.min(t.to, t.from + 30)) / 2), s = officer(t.province, 'the enemy', y, 7); if (!warOfStaff(s) || !terms(s)) continue;
      const v = openWar(s); if (!v) continue; const a = ownColumn(v.c)!; expect(a, t.province).toBeTruthy(); expect(armiesOf(v.c, 0).length, t.province).toBeGreaterThan(1); expect(a.units.length, t.province).toBeGreaterThanOrEqual(4); }
  }, 60000);
  it('he orders his own men and nobody else\'s, and his column is neither split nor joined', () => {
    const s = spain(), c = openWar(s)!.c, a = ownColumn(c)!, big = armiesOf(c, 0).find((x) => x !== a)!;
    expect(mayOrder(c)).toEqual([a]); expect(orders(c, big)).toBe(false); expect(orders(c, armiesOf(c, 1)[0])).toBe(false);
    for (const n of near(c, a.at)) { expect(canSplit(c, a, n.to)).toBeFalsy(); expect(canJoin(c, a, n.to)).toBeFalsy(); }
    const at = big.at; let moved = false; for (let i = 0; i < 6 && c.phase === 'mine'; i++) { handOver(c); hisTurn(c); moved ||= big.at !== at; } expect(moved || !c.armies.includes(big)).toBe(true);
  });
  it('the general thanks him for the place that he asked for, and remembers one that he did not get', () => {
    const c = openWar(spain())!.c, a = ownColumn(c)!, k = c.column!, at = near(c, a.at)[0].to;
    k.want = { at, until: c.turn + TERM - 1 }; c.towns[at].owner = 0; const old = armyAt(c, at); if (old) c.armies.splice(c.armies.indexOf(old), 1); a.at = at; reveille(c); expect([k.kept, k.failed]).toEqual([1, 0]);
    const q = near(c, at).find((n) => n.to !== a.at)!.to; c.towns[q].owner = 1; k.want = { at: q, until: c.turn }; c.turn += 1; reveille(c); expect([k.kept, k.failed]).toEqual([1, 1]);
    // a place that somebody else took is neither
    c.towns[q].owner = 0; k.want = { at: q, until: c.turn + 1 }; reveille(c); expect([k.kept, k.failed]).toEqual([1, 1]);
  });
  it('a lost column is made up again once, and then he goes home', () => {
    const c = openWar(spain())!.c, k = c.column!; c.armies = c.armies.filter((x) => x.id !== k.id); for (const t of Object.values(c.towns)) if (t.owner === 1) { t.owner = 0; break; }
    reveille(c); expect(k.again).toBe(true); expect(ownColumn(c)?.units.length).toBe(3); expect(k.home).toBeUndefined();
    c.armies = c.armies.filter((x) => x.id !== k.id); reveille(c); expect(k.home).toBe(true);
  });
  it('what he earns has a limit, and what he loses is counted', () => {
    const s = spain(), v = openWar(s)!, d = player(s).dignitas, c = v.c; c.column!.won = 9; settleUp(s); expect(player(s).dignitas - d).toBe(STAFF_MOST); settleUp(s); expect(player(s).dignitas - d).toBe(STAFF_MOST);
    const z = spain(6), w = openWar(z)!, e = player(z).dignitas = 40; w.c.column!.lost = 1; settleUp(z); expect(player(z).dignitas).toBe(e - STAFF.lose);
  });
  it('a war of history is not ended by it; another war may be', () => {
    for (const hist of ['numantia', undefined]) { const s = spain(9, 'legate', hist), v = openWar(s); if (!v) continue; v.c.won = 0; v.c.phase = 'over'; const t = finishWar(s); expect(s.vita).toBeUndefined(); expect(s.world.wars.some((w) => w.id === 'wx')).toBe(!!hist); if (hist) expect(t).toMatch(/The war goes on\.$/); expect(openWar(s)).toBeFalsy(); }
  });
  it('a boy is not offered a column, nor is a man with nothing to lead', () => {
    expect(warOfStaff(spain(5, 'tribune', undefined, 17))).toBeUndefined(); const s = spain(); delete s.player.staffPost; expect(warOfStaff(s)).toBeUndefined();
    const h = spain(); h.people[h.player.staffPost!.governorId].alive = false; expect(warOfStaff(h)).toBeUndefined();
  });
  it('the general offers it once in a war, and he may ask for it later', () => {
    const s = spain(); endMonth(s, 'abstain'); expect(s.pending.filter((p) => p.eventId === 'column_offer')).toHaveLength(1);
    s.pending = s.pending.filter((p) => p.eventId === 'column_offer'); resolveEvent(s, 1); expect(s.vita).toBeUndefined();
    for (let i = 0; i < 2; i++) { answer(s); endMonth(s, 'abstain'); expect(s.pending.some((p) => p.eventId === 'column_offer')).toBe(false); }
    const a = ACTIONS.find((x) => x.id === 'lead_column')!; expect(a.visible!(s)).toBe(true); expect(a.blocked!(s)).toBeNull(); a.run(s); expect(s.vita?.c.column).toBeTruthy(); expect(a.visible!(s)).toBe(false);
  });
  it('a war is served to its end, saves and opens at every turn, and nothing of it is left', () => {
    for (const [seed, role] of [[3, 'legate'], [11, 'tribune'], [21, 'legate']] as const) { let s = spain(seed, role); openWar(s); let n = 0;
      for (; n < 30 && s.vita && !s.gameOver; n++) { turn(s); if (s.vita) { s = JSON.parse(JSON.stringify(s)); expect(sane(s.vita!.c, s.vita!.map)).toBe(true); if (s.vita!.c.phase === 'over') { finishWar(s); break; } months(s); } }
      expect(n, String(seed)).toBeLessThan(30); expect(s.vita, String(seed)).toBeUndefined(); }
  }, 110000);
  it('a place that the general takes is told as his', () => {
    for (let seed = 1; seed < 12; seed++) { const s = spain(seed), c = openWar(s)!.c, a = ownColumn(c)!; for (let i = 0; i < 5 && c.phase === 'mine'; i++) { const at = a.at; handOver(c); hisTurn(c); for (const n of c.news) if (n.kind === 'take' && n.by === 0 && n.at !== at && n.at !== a.at) expect(n.text).not.toMatch(/^You/); } }
  }, 60000);
});
