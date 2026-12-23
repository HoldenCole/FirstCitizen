import { expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { STAFF_DAYS } from '../src/data/staffDays';
import { stageView } from '../src/engine/stage';
import { shortName } from '../src/engine/util';

const serving = (year: number, seed = 3) => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'hannibal' as never });
  s.year = year; s.people[s.playerId].birthYear = year - 24; delete s.sflags.ward; s.player.inRome = false;
  const g = Object.values(s.people).find((p) => p.senator && p.alive && p.id !== s.playerId)!;
  s.player.staffPost = { governorId: g.id, province: 'italia', role: 'tribune', untilYear: year + 2 } as never;
  if (!s.world.wars.some((w) => w.hist === 'hannibal')) s.world.wars.push({ id: 'h', name: 'Hannibal of Carthage', province: 'italia', hist: 'hannibal', enemyStrength: 80, startedYear: -218, progress: 0, severity: 3 } as never);
  return { s, g };
};
const show = (year: number, won = false) => { const { s } = serving(year); if (won) s.sflags.hwc_hannibal_cannae = 'won'; return EVENTS.staff_battle.text(s, { walls: 0, say: 0 }); };

it('every year from Nola to the Metaurus is its own battle, and names the general', () => {
  const texts = new Set<string>();
  for (const y of Object.keys(STAFF_DAYS).map(Number)) {
    const { s, g } = serving(y), e = EVENTS.staff_battle, t = e.text(s, { walls: 0, say: 0 });
    expect(e.title(s, {})).toBe(STAFF_DAYS[y].title);
    expect(t).toContain(shortName(g));
    expect(t).not.toMatch(/\bHE\b|\bMINE\b|undefined/);
    texts.add(t);
    for (let seed = 1; seed < 9; seed++) for (const opt of [0, 1]) {
      const r = serving(y, seed);
      r.s.pending = [{ eventId: 'staff_battle', ctx: { walls: 0, say: 0 } }];
      expect(resolveEvent(r.s, opt)).not.toMatch(/\bHE\b|\bMINE\b|undefined|NaN|cohorts hold where others/);
    }
  }
  expect(texts.size).toBe(9);
});
it('where Cannae was won there are no bought legions and no dead men\'s mail; elsewhere the staff fights as before', () => {
  expect(show(-214)).toContain('bought'); expect(show(-214, true)).not.toContain('bought');
  expect(show(-207, true)).toContain('two trumpets');
  expect(show(-203)).not.toContain('trumpets');
});
it('each year has its own ground, and its three answers in that day\'s words', () => {
  const seen = new Set<string>();
  for (const y of Object.keys(STAFF_DAYS).map(Number)) {
    const { s } = serving(y); s.pending = [{ eventId: 'staff_battle', ctx: { walls: 0, say: 0, led: 1 } }];
    const v = stageView(s, s.pending[0])!, d = STAFF_DAYS[y];
    expect(v.look.ground).toBe(d.field.ground); expect(v.look.elephants).toBe(!!d.field.elephants);
    for (const o of EVENTS.staff_battle.options) seen.add(o.labelFn!(s, {}));
  }
  expect(seen.size).toBe(27);
});
