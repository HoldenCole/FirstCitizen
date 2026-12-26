// R811: a general's first war on the map has a small fight before it, as a legate's has (R806), and "Begin with an army" gives him his own.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { SCENARIOS } from '../src/data/scenarios';
import { commandStart, IN_COMMAND } from '../src/engine/inOffice';
import { createNewGame } from '../src/engine/newgame';
import { firstDay } from '../src/engine/conquest/firstDay';
import { reachOf } from '../src/engine/conquest/read';
import { march, settleFight } from '../src/engine/conquest/rules';
import { armiesOf, armyAt, green, greenAt, hisOwn, near } from '../src/engine/conquest/state';
import { openMap, openWar } from '../src/engine/conquest/vita';
import { sane } from '../src/engine/conquest/factumWard';
import type { Background } from '../src/engine/types';

const STARTS = SCENARIOS.flatMap((sc) => sc.backgrounds.map((bg) => ({ sc: sc.id, year: sc.year, bg: bg as Background }))).filter((x) => commandStart(x.year, x.bg));
const war = (sc: string, background: Background, seed: number) => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background, seed, scenario: sc, startAge: IN_COMMAND }); openWar(s); return { s, c: openMap(s)!.c }; };

describe('R811: the first fight of a general', () => {
  it('is a small one, a march away, and he stands next to it', () => {
    for (const x of STARTS) for (const seed of [1, 4, 9]) {
      const { c } = war(x.sc, x.bg, seed), at = greenAt(c)!, me = hisOwn(c)!, k = `${x.sc} ${x.bg} ${seed}`;
      expect(at, k).toBeTruthy(); expect(green(c), k).toBe(true); expect(near(c, me.at).some((n) => n.to === at && !n.sea), k).toBe(true);
      const foe = armyAt(c, at)!; expect(foe.side, k).toBe(1); expect(foe.units.length, k).toBeLessThan(me.units.length); expect(reachOf(c, me.at), k).toBeUndefined();
      expect(new Set(c.armies.map((a) => a.at)).size, k).toBe(c.armies.length); expect(armiesOf(c, 0).filter((a) => a.chief.general), k).toHaveLength(1);
    }
  });
  it('is fought without drawing up, once; and the war after it is the war', () => {
    const { c } = war('gracchi', 'nobilis', 1); march(c, hisOwn(c)!, greenAt(c)!);
    expect(c.fight).toBeTruthy(); expect(firstDay(c)).toBe(true); expect(c.fight!.p).toBeGreaterThan(0.8);
    settleFight(c); expect(green(c)).toBe(false); expect(firstDay(c)).toBe(false);
  });
  it('and a saved map with it opens again', () => { const { s, c } = war('decius', 'nobilis', 2); const t = JSON.parse(JSON.stringify(c)); expect(t.first).toBe(c.first); expect(sane(t, s.vita!.map)).toBe(true); expect(sane({ ...t, first: 'nowhere' }, s.vita!.map)).toBe(false); });
});
