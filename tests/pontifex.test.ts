import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { performAction } from '../src/engine/actions';
import { pontifexMonthly, isPM, pmChance } from '../src/engine/pontifex';

function senator() {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Iulius', background: 'patrician', seed: 81, scenario: 'social' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 37; pc.senator = true; pc.dignitas = 300; pc.traits.push('pontifex'); // the tribes choose among the pontiffs
  s.player.popularity = 80; s.player.money = 100_000;
  s.era = 'republic'; s.pending = [];
  return s;
}

it('a vacant chief priesthood is a race; staking everything raises the odds; the winner keeps the calendar', () => {
  let won: ReturnType<typeof senator> | undefined;
  for (let k = 0; k < 30 && !won; k++) {
    const s = senator();
    s.year = -82; // the year Scaevola was killed: in the years about it a man outside the game holds the priesthood
    s.rng = (s.rng + k * 7919) >>> 0;
    s.magistrates.pontifex_maximus = [];
    pontifexMonthly(s);
    expect(s.pending[0]?.eventId).toBe('pm_race');
    expect(pmChance(s, true)).toBeGreaterThan(pmChance(s, false));
    resolveEvent(s, 0);
    expect(s.magistrates.pontifex_maximus?.length).toBe(1);
    if (isPM(s)) won = s;
  }
  expect(won).toBeTruthy();
  const s = won!;
  s.month = 1;
  const out = performAction(s, 'intercalate', 'honest');
  expect(out).toMatch(/honestly|sun requires/);
  s.flags.calendarDrift = 2; s.flags.intercalatedYear = undefined as unknown as number;
  const target = (s.magistrates.consul ?? []).find((id) => s.people[id]?.familyId !== s.playerFamilyId);
  if (target) {
    delete s.flags.intercalatedYear;
    performAction(s, 'intercalate', `for:${target}`);
    expect(s.pending.some((e) => e.eventId === 'calendar_reform')).toBe(true);
  }
});
