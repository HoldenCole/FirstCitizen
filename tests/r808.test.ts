// R808: the men who served under him in a war on the map come home with him, and come back.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { createNewGame, endMonth, resolveEvent } from '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { finishWar, leaveRest, openWar } from '../src/engine/conquest/vita';
import { LAST, menGoHome } from '../src/engine/commilitonesState';
import { MILITES_SCENES, militesMonthly, SILVER, stand } from '../src/engine/commilitones';
import { absMonth } from '../src/engine/courts';
import { age } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const scene = (y: number): string => (y < -100 ? 'gracchi' : 'tiberius');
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
const spain = (seed = 5): GameState => officer('hispania_citerior', 'the Celtiberians', -142, seed);
const home = (seed = 5, gov = true): GameState => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', background: 'nobilis', seed, scenario: 'gracchi' } as never); s.pending = []; const g = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.senator && p.id !== s.playerId)!; menGoHome(s, 'Numantia', gov ? g.id : undefined); return s; };
/** the scene that comes when its month is there */
const next = (s: GameState): string | undefined => { s.pending = []; s.milites!.at = absMonth(s); militesMonthly(s); return s.pending[0]?.eventId; };
const choose = (s: GameState, label: string): string => { const p = s.pending[0], i = EVENTS[p.eventId].options.findIndex((o) => o.label.startsWith(label)); expect(i, label).toBeGreaterThanOrEqual(0); expect(EVENTS[p.eventId].options[i].hidden?.(s, p.ctx) ?? false, label).toBe(false); return EVENTS[p.eventId].options[i].effect(s, p.ctx); };

describe('the men go home', () => {
  it('only from a war in which he fought, and without a die thrown', () => {
    const idle = spain(); openWar(idle); leaveRest(idle); expect(idle.milites).toBeUndefined();
    const s = spain(), v = openWar(s)!; v.c.column!.won = 2; v.c.phase = 'over'; v.c.won = 0; finishWar(s);
    expect(s.milites).toMatchObject({ war: 'the Celtiberians', who: s.playerId, gov: s.player.staffPost?.governorId ?? s.milites!.gov, next: 1, owe: 0 });
    const a = home(), r = a.rng; delete a.milites; menGoHome(a, 'Numantia'); expect(a.rng).toBe(r);
  });
  it('one story at a time, and none for his heir', () => {
    const s = home(), man = s.milites!.man; menGoHome(s, 'another people'); expect(s.milites!.war).toBe('Numantia'); expect(s.milites!.man).toBe(man);
    s.milites!.next = LAST + 1; menGoHome(s, 'another people'); expect(s.milites!.war).toBe('another people');
    s.milites!.who = 'somebody'; militesMonthly(s); expect(s.milites).toBeUndefined();
  });
});
describe('what he did for them comes back', () => {
  it('a man who stood by them is stood by, to the end', () => {
    const s = home(); s.player.money = 5000; expect(next(s)).toBe('com_box'); choose(s, 'Tell him that you saw a blanket'); expect(next(s)).toBe('com_land'); choose(s, 'Give them the stony end'); expect(s.player.money).toBe(4500);
    expect(s.milites!.owe).toBe(4); expect(stand(s)).toBeCloseTo(0.9); expect(next(s)).toBe('com_oath'); choose(s, 'Let the centurion speak'); expect(next(s)).toBe('com_street'); s.milites!.owe = 4; choose(s, 'Whistle'); s.milites!.owe = 4;
    expect(next(s)).toBe('com_whistle'); expect(EVENTS.com_whistle.text(s, {})).toContain('twenty-three'); choose(s, 'Take the son'); expect(s.milites!.next).toBe(LAST + 1); expect(next(s)).toBeUndefined();
  });
  it('a man who did not finds one of them with a bowl', () => {
    const s = home(); next(s); choose(s, 'Put it on the list'); next(s); choose(s, 'Say that you will see'); expect(stand(s)).toBeCloseTo(0.3); next(s);
    const o = EVENTS.com_oath.options.filter((x) => !x.hidden?.(s, {})); expect(o.map((x) => x.label)).not.toContain('Let the centurion speak instead.'); choose(s, 'Swear that the list is right'); next(s); s.milites!.owe = 0; choose(s, 'Go back'); expect(next(s)).toBe('com_whistle');
    expect(EVENTS.com_whistle.text(s, {})).toContain('bowl'); choose(s, 'Take him home');
  });
  it('who told of the box may swear to it without fear, and who did not is told the odds', () => {
    const s = home(); next(s); choose(s, 'Half for them'); s.milites!.next = 3; next(s); const o = EVENTS.com_oath.options.filter((x) => !x.hidden?.(s, {}) && x.label.startsWith('Swear')); expect(o).toHaveLength(1); expect((o[0].hint as (s: GameState, c: object) => string)(s, {})).toMatch(/^35% /);
    s.milites!.box = 'told'; const p = EVENTS.com_oath.options.filter((x) => !x.hidden?.(s, {}) && x.label.startsWith('Swear')); expect((p[0].hint as (s: GameState, c: object) => string)(s, {})).not.toMatch(/%/);
  });
  it('a general answers for himself, and nobody is tried for a dead man', () => {
    const s = home(5, false); s.milites!.next = 3; expect(next(s)).toBe('com_accused'); const t = home(6); t.people[t.milites!.gov!].alive = false; t.milites!.next = 3; expect(next(t)).toBeUndefined(); expect(t.milites!.next).toBe(4);
    expect(SILVER).toBe(900);
  });
  it('they come in their order in a life that goes on', () => {
    let far = 0; for (const seed of [3, 4, 5]) { const s = home(seed), seen: string[] = []; for (let i = 0; i < 130 && !s.gameOver && s.milites; i++) { while (s.pending.length && !s.gameOver) { const p = s.pending[0], e = EVENTS[p.eventId]; if (p.eventId.startsWith('com_') && e.arc?.id === 'hg_milites') seen.push(p.eventId); resolveEvent(s, Math.max(0, e.options.findIndex((o) => !o.hidden?.(s, p.ctx) && !o.blocked?.(s, p.ctx)))); if (s.pending[0] === p) s.pending.shift(); } endMonth(s, 'abstain'); }
      expect(seen).toEqual(MILITES_SCENES.filter((x) => seen.includes(x))); expect(new Set(seen).size).toBe(seen.length); far = Math.max(far, seen.length); }
    expect(far).toBeGreaterThanOrEqual(4);
  }, 60_000);
});
