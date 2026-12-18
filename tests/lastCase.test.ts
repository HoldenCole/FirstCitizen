import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { lastCaseMonthly, lastChance } from '../src/engine/lastCase';

it('an old consular is asked to take one last case; age lowers his odds', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Porcius', background: 'novus', seed: 33, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 72; s.player.inRome = true; pc.offices.push({ office: 'consul', year: s.year - 30 });
  const foe = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId)!; foe.opinion = -60;
  const young = lastChance(s); pc.birthYear -= 15; expect(lastChance(s)).toBeLessThan(young); pc.birthYear += 15;
  let e;
  for (let k = 0; k < 2000 && !e; k++) { s.pending = []; lastCaseMonthly(s); e = s.pending.find((p) => p.eventId === 'last_case'); }
  expect(e).toBeTruthy();
  const a = s.people[String(e!.ctx.aid)]; const before = a.opinion;
  expect(typeof EVENTS.last_case.options[0].effect(s, e!.ctx)).toBe('string');
  expect(a.opinion).toBeLessThan(before);
});
