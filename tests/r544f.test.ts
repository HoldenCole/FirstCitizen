// Round 544: one man leads one bloc and only from a seat; the emperor is nobody's rival.
import { expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { FACTIONS } from '../src/engine/senate';
import { factionLeader } from '../src/engine/senate';
import { aemulus, choose } from '../src/engine/aemulus';

const life = (scenario: string) => createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 4, scenario } as Parameters<typeof createNewGame>[0]);

it('a man in favour with every bloc leads the one that thinks most of him, and none without a seat', () => {
  const s = life('gracchi'), me = s.people[s.playerId];
  me.senator = true; me.dignitas = 9000; me.offices = [{ office: 'consul', year: s.year - 2 }];
  s.player.standing = { optimates: 90, moderates: 80, populares: 90 };
  expect(FACTIONS.filter((f) => factionLeader(s, f)?.id === s.playerId)).toHaveLength(1);
  s.player.standing = { optimates: 70, moderates: 80, populares: 60 };
  expect(FACTIONS.filter((f) => factionLeader(s, f)?.id === s.playerId)).toEqual(['moderates']);
  me.senator = false;
  expect(FACTIONS.some((f) => factionLeader(s, f)?.id === s.playerId)).toBe(false);
});
it('a rival who takes the purple is a rival no longer, and is never chosen', () => {
  const s = life('trajan'), r = choose(s)!;
  s.sflags.aemulus = r.id;
  expect(aemulus(s)?.id).toBe(r.id);
  s.princepsId = r.id;
  expect(aemulus(s)).toBeUndefined();
  expect(choose(s)?.id).not.toBe(r.id);
});
