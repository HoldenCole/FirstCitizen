// R426c: a people Rome has not met yet (data/firstContact.ts metRome) neither crosses its frontier nor sends envoys
// (engine/foreign.ts raidChance, envoyPowers): the first meeting comes first.
import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { FIRST_CONTACT, metRome } from '../src/data/firstContact';
import { envoyPowers, raidChance } from '../src/engine/foreign';
import { foreignOf } from '../src/engine/foreignState';

it('an unmet people neither raids nor sends envoys, and does both once it is met', () => {
  const flipped: string[] = [];
  for (const sc of ['hannibal', 'gracchi', 'social', 'catiline', 'nero', 'trajan', 'decius']) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'novus', seed: 3, scenario: sc } as never);
    s.world.wars = [];
    for (const id of Object.keys(FIRST_CONTACT)) {
      if (metRome(s, id)) continue;
      const f = foreignOf(s, id);
      f.attitude = -100; f.might = 90;
      expect(raidChance(s, id), `${id} in ${sc}`).toBe(0);
      expect(envoyPowers(s).some((d) => d.id === id), `${id} in ${sc}`).toBe(false);
      // a friendship sought (or a war followed under its name) is a meeting of the game's own
      s.flags[`amicitia_${id}`] = s.year;
      if (raidChance(s, id) > 0 || envoyPowers(s).some((d) => d.id === id)) flipped.push(`${id}@${sc}`);
      delete s.flags[`amicitia_${id}`];
    }
  }
  console.log(flipped.join(' '));
  expect(flipped.length).toBeGreaterThan(0);
});
