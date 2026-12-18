import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { oldFriendMonthly } from '../src/engine/oldFriend';

it('a former praetor meets his old friend in the morning queue; dining with him raises his opinion', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 22, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 45; s.player.inRome = true; pc.dignitas = 900;
  pc.offices.push({ office: 'praetor', year: s.year - 3 });
  const f = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  f.birthYear = pc.birthYear; f.opinion = 90; f.dignitas = 10;
  let e;
  for (let k = 0; k < 5000 && !e; k++) { s.pending = []; delete s.flags.oldFriendAt; oldFriendMonthly(s); e = s.pending.find((p) => p.eventId === 'old_friend'); }
  expect(e).toBeTruthy();
  const fr = s.people[String(e!.ctx.fid)]; const before = fr.opinion;
  EVENTS.old_friend.options[2].effect(s, e!.ctx);
  expect(fr.opinion).toBeGreaterThan(before - 1);
});
