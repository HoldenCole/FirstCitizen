import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { addBond, bonds } from '../src/engine/bonds';
import { defendEnemyMonthly } from '../src/engine/defendEnemy';

it('the great man you owe asks you to defend your enemy; refusing breaks the bond', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 14, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.senator = true; pc.birthYear = s.year - 40; s.player.inRome = true;
  const sen = Object.values(s.people).filter((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId);
  const cr = sen[0]; cr.dignitas = 400; const foe = sen.find((p) => p.familyId !== cr.familyId)!;
  addBond(s, 'gratia', cr.id, 'he lent you his name');
  foe.opinion = -60;
  let e;
  for (let k = 0; k < 3000 && !e; k++) { s.pending = []; delete s.flags.defendEnemyAt; defendEnemyMonthly(s); e = s.pending.find((p) => p.eventId === 'defend_enemy'); }
  expect(e).toBeTruthy();
  expect(e!.ctx.cid).toBe(cr.id);
  EVENTS.defend_enemy.options[2].effect(s, e!.ctx);
  expect(bonds(s).some((b) => b.pid === cr.id && b.kind === 'gratia' && b.broken === undefined)).toBe(false);
});
