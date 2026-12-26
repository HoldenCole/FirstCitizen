// R812: a man with a war on his hands is not asked about his barber: small scenes come less often, and those of the road come first.
import { expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { FILES } from '../src/data/fortuna/index';
import { beginFortuna, openNow } from '../src/engine/fortuna';
import { IN_COMMAND } from '../src/engine/inOffice';
import { createNewGame } from '../src/engine/newgame';

it('in a war the road and the camp come before the house', () => {
  const road = new Set([...FILES.dux, ...FILES.province, ...FILES.viator].map((f) => f.id)); let war = 0, all = 0, peace = 0, all2 = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi', startAge: IN_COMMAND }); beginFortuna(s); s.stats.monthsPlayed = 5;
    for (const [f, p] of openNow(s)) { all += p; if (road.has(f.id)) war += p; }
    delete s.player.command!.war; s.world.wars = []; for (const [f, p] of openNow(s)) { all2 += p; if (road.has(f.id)) peace += p; }
  }
  expect(all).toBeGreaterThan(0); expect(war / all).toBeGreaterThan(peace / all2 + 0.2); expect(war / all).toBeGreaterThan(0.7); expect(all).toBeLessThan(all2);
});
