import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { familyVoicesMonthly } from '../src/engine/familyVoices';
import { currentHeir } from '../src/engine/family';

function house() {
  const s = createNewGame({ praenomen: 'Appius', nomen: 'Claudius', background: 'patrician', seed: 71, scenario: 'social' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 50;
  s.pending = []; s.player.money = 100_000;
  return { s, pc };
}

it('a daughter who loves a lesser man can be let marry him', () => {
  const { s, pc } = house();
  const d = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 18, nomen: 'Claudia' });
  d.fatherId = pc.id; s.people[d.id] = d;
  for (let i = 0; i < 2000 && !s.pending.length; i++) { s.flags.voiceAt = -99; familyVoicesMonthly(s); }
  const ev = s.pending[0];
  expect(ev?.eventId).toBe('daughter_heart');
  resolveEvent(s, 1);
  expect(d.spouseId).toBe(String(ev.ctx.love));
  expect(d.opinion).toBeGreaterThan(0);
});

it('a son in love with a freedwoman can be emancipated, and leaves the line of heirs', () => {
  const { s, pc } = house();
  for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId && p.gender === 'f' && p.id !== pc.id) p.alive = false;
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 24, nomen: 'Claudius' });
  son.fatherId = pc.id; s.people[son.id] = son;
  for (let i = 0; i < 2000 && !s.pending.length; i++) { s.flags.voiceAt = -99; familyVoicesMonthly(s); }
  const ev = s.pending[0];
  expect(ev?.eventId).toBe('son_freedwoman');
  const target = s.people[String(ev.ctx.pid)];
  resolveEvent(s, 2);
  expect(currentHeir(s)?.id).not.toBe(target.id);
});
