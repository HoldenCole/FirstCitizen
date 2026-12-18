import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { brides } from '../src/engine/nuptiae';
import { peaceMatch } from '../src/engine/rivalDeals';
import { VEILED, vowKey } from '../src/engine/virgoState';
import { age, player } from '../src/engine/util';
import type { Person } from '../src/engine/types';

it('a daughter vowed to Christ is offered to no suitor and seals no peace', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario: 'constantine' });
  const pc = player(s);
  pc.birthYear = s.year - 50;
  // a daughter of marrying age under his roof
  const d: Person = { ...JSON.parse(JSON.stringify(pc)), id: 'vd1', gender: 'f', fatherId: pc.id, birthYear: s.year - 17, spouseId: undefined, betrothedTo: undefined, childrenIds: [], offices: [], vestal: undefined, exiled: false, alive: true };
  s.people[d.id] = d;
  pc.childrenIds = [...(pc.childrenIds ?? []), d.id];
  expect(age(s, d)).toBe(17);
  expect(brides(s).map((p) => p.id)).toContain(d.id);
  const other = Object.values(s.families).find((f) => !f.isPlayer)!;
  const groom: Person = { ...JSON.parse(JSON.stringify(pc)), id: 'vg1', familyId: other.id, birthYear: s.year - 25, spouseId: undefined, childrenIds: [], offices: [], alive: true };
  s.people[groom.id] = groom;
  expect(peaceMatch(s, other.id)?.[0].id).toBe(d.id);
  s.flags[vowKey(d.id)] = VEILED;
  expect(brides(s).map((p) => p.id)).not.toContain(d.id);
  expect(peaceMatch(s, other.id)?.[0].id).not.toBe(d.id);
});
