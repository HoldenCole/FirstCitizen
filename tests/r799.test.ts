// R799: a life can begin with an army (engine/inCastris.ts): forty, praetor last year, and a war that is his from the first day, on the
// map of Conquest or month by month. Two of three buyers of price check 9 asked for it: they never found the war from inside a life.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { ARMIES, commandStart, IN_COMMAND } from '../src/engine/inOffice';
import { SCENARIOS } from '../src/data/scenarios';
import { WARS } from '../src/data/conquest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { resolveEvent } from '../src/engine/game';
import { doorOf } from '../src/engine/conquest/door';
import { offered, openMap, terms } from '../src/engine/conquest/vita';
import { age, player } from '../src/engine/util';
import { simulate } from '../src/sim/bots';
import type { Background, GameState } from '../src/engine/types';

const STARTS = SCENARIOS.flatMap((sc) => sc.backgrounds.map((bg) => ({ sc: sc.id, year: sc.year, bg: bg as Background }))).filter((x) => commandStart(x.year, x.bg));
const born = (sc: string, background: Background, seed: number): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background, seed, scenario: sc, startAge: IN_COMMAND });

describe('R799: a life that begins with an army', () => {
  it('is there in each age that has a war with a map, for the births that came to command', () => {
    expect(new Set(STARTS.map((x) => x.sc))).toEqual(new Set(['hannibal', 'gracchi', 'decius']));
    expect(Object.keys(ARMIES)).toHaveLength(3);
    for (const x of STARTS) expect(['heir', 'patrician', 'nobilis', 'novus']).toContain(x.bg);
  });
  it('he is forty, has been praetor, and stands in the province with four legions; the first scene is his camp', () => {
    for (const x of STARTS) for (const seed of [2, 5, 11]) {
      const s = born(x.sc, x.bg, seed), pc = player(s), c = s.player.command!, at = `${x.sc} ${x.bg} ${seed}`;
      expect(age(s, pc), at).toBe(40); expect(pc.currentOffice, at).toBeUndefined(); expect(pc.offices.some((o) => o.office === 'praetor'), at).toBe(true); expect(pc.senator, at).toBe(true);
      expect([c.province, c.legions, s.player.inRome], at).toEqual([ARMIES[x.year], 4, false]);
      expect(s.pending[0].eventId, at).toBe('intro_castra'); expect(offered(s), at).toBe(true);
      expect(terms(s)!.p, at).toBeGreaterThan(0.4); expect(terms(s)!.p, at).toBeLessThan(0.8);
    }
  });
  it('the first answer opens the map, and the second leaves the war to the months, where the map is still offered', () => {
    for (const x of STARTS) {
      const s = born(x.sc, x.bg, 7), t = structuredClone(s);
      expect((EVENTS.intro_castra.options[0].hint as (g: GameState) => string)(s)).toMatch(/a map of \d+ places; a turn is 2 months, and you have \d+/);
      resolveEvent(s, 0); expect(openMap(s)!.c.armies.filter((a) => a.side === 0).length).toBeGreaterThan(0);
      resolveEvent(t, 1); expect(t.vita).toBeUndefined(); expect(offered(t)).toBe(true);
    }
  });
  it('a war of Conquest that breaks out as an age begins is entered in command of it', () => {
    const l = WARS.map(doorOf).filter((d) => d.startAge === IN_COMMAND); expect(l.length).toBeGreaterThan(0);
    for (const d of l) { expect(d.say).toMatch(/four legions/); expect(born(d.scenario, d.background, 3).player.command?.legions).toBe(4); }
  });
  it.each(['hannibal', 'gracchi', 'decius'])('such a life goes on for ten years from %s', (sc) => { for (const p of ['careerist', 'warlord', 'random'] as const) expect(simulate(p, 'nobilis', 21, 120, sc, IN_COMMAND)).toBeTruthy(); });
});
