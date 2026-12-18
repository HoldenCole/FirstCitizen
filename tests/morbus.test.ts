import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { morbusMonthly, CANVASS_LOSS, FIT_TREATED, fitChance } from '../src/engine/morbus';

it('the falling sickness: onset, a cure that halves the fits, a fit on the Campus that costs votes', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 12, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.senator = true; pc.birthYear = s.year - 40;
  let k = 0;
  for (; k < 20000 && !s.flags.morbus; k++) { s.pending = []; morbusMonthly(s); }
  expect(s.flags.morbus).toBe(1);
  const onset = s.pending.find((p) => p.eventId === 'morbus_onset')!;
  expect(onset).toBeTruthy();
  EVENTS.morbus_onset.options[0].effect(s, onset.ctx);
  expect(fitChance(s)).toBe(FIT_TREATED);
  // a candidacy: the fit comes on the Campus
  s.player.candidacy = { office: 'praetor', year: s.year } as never;
  let campus;
  for (let j = 0; j < 5000 && !campus; j++) { s.pending = []; s.stats.monthsPlayed += 1; morbusMonthly(s); campus = s.pending.find((p) => p.eventId === 'morbus_campus'); }
  expect(campus).toBeTruthy();
  EVENTS.morbus_campus.options[1].effect(s, campus!.ctx);
  expect(s.flags.morbusVotes).toBe(-CANVASS_LOSS);
  expect(s.flags.morbusVotesYear).toBe(s.year);
});
