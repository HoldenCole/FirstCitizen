import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { iuventusMonthly, SURETY } from '../src/engine/iuventus';

it('a young man loves an actress and stands surety for a friend', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 369, scenario: 'social' });
  s.pending = []; s.player.money = 20_000;
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 18; pc.spouseId = undefined;
  const seen: string[] = [];
  for (let k = 0; k < 6000 && seen.length < 2; k++) { iuventusMonthly(s); if (s.pending.length) { seen.push(s.pending[0].eventId); if (s.pending[0].eventId === 'youth_surety') EVENTS.youth_surety.options[0].effect(s, s.pending[0].ctx); s.pending = []; } }
  expect(seen.sort()).toEqual(['youth_love', 'youth_surety']);
  const m = s.player.money;
  s.stats.monthsPlayed += 18; iuventusMonthly(s);
  expect([m, m - SURETY]).toContain(s.player.money);
  expect(s.flags.suretyAt).toBeUndefined();
});
