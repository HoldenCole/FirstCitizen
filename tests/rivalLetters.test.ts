import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { rivalLettersMonthly, PRICE } from '../src/engine/rivalLetters';

it('a rival\'s secretary sells his letters; reading them out costs the rival dignitas', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 39, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.senator = true; pc.birthYear = s.year - 40; s.player.inRome = true; s.player.money = 10000;
  const foe = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && !p.hist && p.familyId !== s.playerFamilyId)!; foe.opinion = -50; foe.dignitas = 100;
  let e;
  for (let k = 0; k < 5000 && !e; k++) { s.pending = []; delete s.flags.rivalLettersAt; rivalLettersMonthly(s); e = s.pending.find((p) => p.eventId === 'rival_letters'); }
  expect(e).toBeTruthy();
  const r = s.people[String(e!.ctx.rid)]; const d0 = r.dignitas;
  EVENTS.rival_letters.options[0].effect(s, e!.ctx);
  expect(r.dignitas).toBe(Math.max(0, d0 - 30));
  expect(s.player.money).toBe(10000 - PRICE);
});
