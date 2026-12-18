import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { theatreMonthly, SHRINE } from '../src/engine/theatre';

it('a rich consular may build a theatre of stone behind a temple, and it stands', () => {
  const s = createNewGame({ praenomen: 'Gnaeus', nomen: 'Pompeius', background: 'nobilis', seed: 29, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 50; s.player.inRome = true; s.player.money = 700_000;
  pc.offices.push({ office: 'consul', year: s.year - 5 });
  let e;
  for (let k = 0; k < 2000 && !e; k++) { s.pending = []; theatreMonthly(s); e = s.pending.find((p) => p.eventId === 'stone_theatre'); }
  expect(e).toBeTruthy();
  EVENTS.stone_theatre.options[0].effect(s, e!.ctx);
  expect(s.player.money).toBe(700_000 - SHRINE);
  expect(s.player.works?.some((w) => w.name === 'Theatre of Pompeius')).toBe(true);
});
