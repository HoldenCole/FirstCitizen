import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { botMonth } from '../src/sim/bots';
import { headOf, remember, rivals, rivalsMonthly } from '../src/engine/rivals';
import { grievanceText } from '../src/engine/rivalState';
import { EVENTS } from '../src/engine/events';
import { playerDies } from '../src/engine/family';
import { isWard } from '../src/engine/childState';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

/** A house set against you with a prosecution ready to strike, over something you did this year. */
function hated(seed: number): { s: GameState; famId: string } {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'social' });
  s.pending = [];
  const f = Object.values(s.families).find((x) => !x.isPlayer && headOf(s, x))!;
  f.relation = -40;
  s.rivals = [{ famId: f.id, plan: 'prosecution', progress: 99, since: -1e9, memory: [], tags: [] }];
  remember(s, f.id, 'you prosecuted Ser. Licinius', 'court');
  return { s, famId: f.id };
}
/** The head of the house dies, and his son of `sonAge` takes it over (under sixteen, as a ward). */
function sonInherits(s: GameState, sonAge: number): void {
  const pc = player(s);
  pc.birthYear = s.year - 60;
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - sonAge, nomen: pc.nomen, fatherId: pc.id });
  pc.childrenIds.push(son.id);
  playerDies(s, 'of a fever');
  s.pending = [];
}

it('a boy heir is no house\'s target; a grown heir hears of his father\'s deeds as his father\'s', () => {
  const boy = hated(41);
  sonInherits(boy.s, 9);
  expect(isWard(boy.s)).toBe(true);
  for (let m = 0; m < 6; m++) rivalsMonthly(boy.s);
  // (a ripe plan now lands in the log, not in a one-button scene: engine/rivals.ts planLanded)
  expect(boy.s.pending.some((e) => e.eventId === 'rival_plan_done')).toBe(false);
  expect(boy.s.log.some((l) => l.text.includes('has finished what he started'))).toBe(false);
  expect(EVENTS.rival_plan_done.valid!(boy.s, { fam: boy.famId, plan: 'prosecution' })).toBe(false);
  const man = hated(41);
  sonInherits(man.s, 30);
  rivalsMonthly(man.s);
  const line = man.s.log.find((l) => l.text.includes('has finished what he started'));
  expect(line).toBeTruthy();
  expect(line!.text).toContain('They have not forgotten: your father prosecuted Ser. Licinius.');
  // what the heir does himself, after his father's year, is his own
  man.s.year += 1;
  remember(man.s, man.famId, 'you prosecuted Ser. Licinius again', 'court');
  expect(grievanceText(man.s, rivals(man.s)[0].memory.slice(-1)[0])).toBe('you prosecuted Ser. Licinius again');
});

describe('rival houses', () => {
  it('rivals form, plan, and act over a career', () => {
    let formed = 0, fired = 0, withMemory = 0;
    const plans: Record<string, number> = {};
    for (let seed = 1; seed <= 8; seed++) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: seed % 2 ? 'nobilis' : 'novus', seed: 40 + seed });
      const seen = new Set<string>();
      const landed = new Set<string>(); // a ripe plan lands in the log (engine/rivals.ts planLanded)
      for (let m = 0; m < 12 * 30 && !s.gameOver; m++) {
        for (const r of rivals(s)) if (r.progress > 90) plans[r.plan] = (plans[r.plan] ?? 0) + 1;
        for (const l of s.log) if (l.text.includes('has finished what he started') && !landed.has(`${l.year}:${l.month}:${l.text}`)) { landed.add(`${l.year}:${l.month}:${l.text}`); fired++; }
        botMonth(s, 'careerist');
        for (const r of rivals(s)) { if (!seen.has(r.famId)) { seen.add(r.famId); formed++; } if (r.memory.length) withMemory++; }
      }
    }
    console.log(`rivals formed ${formed}, plans fired ${fired}`, plans, `rival-months with memory ${withMemory}`);
    expect(formed).toBeGreaterThan(4);
    expect(fired).toBeGreaterThan(0);
  }, 400_000);
});
