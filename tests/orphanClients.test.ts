import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { exileNpc } from '../src/engine/courts';

it("an exiled rival's clients come to your door, and sending them back softens his house", () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 180, scenario: 'social' });
  s.pending = []; s.player.inRome = true;
  const p = Object.values(s.people).find((x) => x.alive && x.senator && x.familyId !== s.playerFamilyId && x.gender === 'm')!;
  s.rivals = [{ famId: p.familyId } as unknown as NonNullable<typeof s.rivals>[number]];
  const other = Object.values(s.people).find((x) => x.alive && x.familyId !== p.familyId && x.familyId !== s.playerFamilyId && x.gender === 'm')!;
  exileNpc(s, other); expect(s.pending.length).toBe(0);
  exileNpc(s, p);
  const e = s.pending.find((x) => x.eventId === 'clients_adrift')!;
  expect(e).toBeTruthy();
  const before = s.families[p.familyId].relation;
  EVENTS.clients_adrift.options[2].effect(s, e.ctx);
  expect(s.families[p.familyId].relation).toBe(Math.min(100, before + 20));
});
