import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { silanianMonthly } from '../src/engine/silanian';

it('a consular is murdered by a slave; you speak in the House while your own household listens', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Cassius', background: 'nobilis', seed: 71, scenario: 'nero' });
  s.pending = []; s.player.inRome = true; s.people[s.playerId].senator = true;
  s.sflags.secretary = 'Tiro'; s.flags.secLoyal = 60;
  for (let i = 0; i < 5000 && !s.pending.length; i++) silanianMonthly(s);
  expect(s.pending[0]?.eventId).toBe('silanian');
  const v = s.people[String(s.pending[0].ctx.vid)];
  expect(v.alive).toBe(false);
  resolveEvent(s, 0);
  expect(s.flags.secLoyal).toBe(50);
  for (let i = 0; i < 500; i++) silanianMonthly(s);
  expect(s.pending.length).toBe(0); // once in a life
});
