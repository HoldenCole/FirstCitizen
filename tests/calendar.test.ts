import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { upcoming } from '../src/engine/calendar';

it('the calendar ahead lists the fixed dates of the next six months, soonest first', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 45, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 35; s.player.inRome = true;
  s.month = 8; s.flags.compitaliaYear = s.year; s.flags.nundinaeAt = s.stats.monthsPlayed - 2;
  const cal = upcoming(s);
  const texts = cal.map((c) => c.text);
  expect(texts).toContain('market day');
  expect(cal.find((c) => c.text === 'market day')!.months).toBe(2);
  expect(cal.find((c) => c.text === 'the October Horse')!.months).toBe(1);
  expect(cal.find((c) => c.text === 'the Compitalia')!.months).toBe(4);
  for (let i = 1; i < cal.length; i++) expect(cal[i].months).toBeGreaterThanOrEqual(cal[i - 1].months);
  s.flags.seaLoanDue = s.stats.monthsPlayed + 3;
  expect(upcoming(s).some((c) => c.text.includes('grain ships') && c.months === 3)).toBe(true);
});
