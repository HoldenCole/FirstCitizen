import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { avusMonthly, grandsons } from '../src/engine/avus';

it('an old man teaches his grandson once, and it lasts', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 335, scenario: 'social' });
  s.pending = [];
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 60;
  const proto = Object.values(s.people).find((p) => p.gender === 'm' && p.id !== s.playerId)!;
  const son = { ...structuredClone(proto), id: 'sonX', gender: 'm' as const, alive: true, birthYear: s.year - 35, childrenIds: ['gsX'] };
  const gs = { ...structuredClone(proto), id: 'gsX', gender: 'm' as const, alive: true, birthYear: s.year - 8, childrenIds: [] as string[] };
  s.people.sonX = son; s.people.gsX = gs; pc.childrenIds = [...pc.childrenIds, 'sonX'];
  expect(grandsons(s).map((g) => g.id)).toContain('gsX');
  for (let k = 0; k < 3000 && !s.pending.length; k++) avusMonthly(s);
  const ev = s.pending[0];
  expect(ev?.eventId).toBe('avus_knee');
  const before = s.people[String(ev.ctx.pid)].stats.oratory;
  EVENTS.avus_knee.options[1].effect(s, ev.ctx);
  expect(s.people[String(ev.ctx.pid)].stats.oratory).toBe(Math.min(25, before + 1));
  expect(grandsons(s).map((g) => g.id)).not.toContain(String(ev.ctx.pid));
});
