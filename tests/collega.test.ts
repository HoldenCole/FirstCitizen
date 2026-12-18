import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { collegaMonthly, hostileColleague } from '../src/engine/collega';

it('a hostile colleague watches the skies, and the year after moves that your law is void', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 33, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.currentOffice = 'consul'; pc.senator = true;
  const foe = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  foe.opinion = -40;
  s.magistrates.consul = [s.playerId, foe.id];
  expect(hostileColleague(s)?.id).toBe(foe.id);
  s.month = 0; s.pending = []; s.senate.motion = undefined;
  collegaMonthly(s);
  const start = s.pending.find((p) => p.eventId === 'collega_start')!;
  expect(start).toBeTruthy();
  EVENTS.collega_start.options[1].effect(s, start.ctx); // let him do his worst
  s.pending = [];
  // propose a law: he watches the skies
  const act = ACTIONS.find((a) => a.id === 'propose_law')!;
  s.player.influence = 50; s.player.inRome = true;
  const law = act.arg!.options(s).find((o) => !o.disabled && !String(o.value).startsWith('repeal:'))!;
  act.run(s, String(law.value));
  const sky = s.pending.find((p) => p.eventId === 'collega_sky')!;
  expect(sky).toBeTruthy();
  EVENTS.collega_sky.options[0].effect(s, sky.ctx); // hold the vote anyway
  expect(s.sflags.collegaVoid).toBe(String(law.value));
  // December: the last day
  s.pending = []; s.month = 11; collegaMonthly(s);
  const oath = s.pending.find((p) => p.eventId === 'collega_oath')!;
  expect(oath).toBeTruthy();
  EVENTS.collega_oath.options[1].effect(s, oath.ctx);
  expect(s.sflags.collegaId).toBeUndefined();
  // next year, the law is on the books and he moves to void it
  pc.currentOffice = undefined; s.year += 1; s.month = 2; s.pending = [];
  s.laws.push({ id: String(law.value) } as never);
  s.senate.motion = undefined;
  for (let k = 0; k < 60 && !s.senate.motion; k++) collegaMonthly(s);
  const m = (s.senate as { motion?: { kind: string; proposerId: string } }).motion;
  expect(m?.kind).toBe('repeal');
  expect(m?.proposerId).toBe(foe.id);
});
