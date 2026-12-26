// R802: a life can begin on another man's staff, in his war, with the offer of a column on the first day.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { IN_STAFF, legateStart, STAFFS } from '../src/engine/inOffice';
import { SCENARIOS } from '../src/data/scenarios';
import { ownColumn } from '../src/engine/conquest/legatus';
import { terms, warOfStaff } from '../src/engine/conquest/vita';
import { EVENTS } from '../src/engine/events';
import { resolveEvent } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { Background, GameState } from '../src/engine/types';
import { age, player } from '../src/engine/util';
import { simulate } from '../src/sim/bots';

const STARTS = SCENARIOS.flatMap((sc) => sc.backgrounds.map((bg) => ({ sc: sc.id, year: sc.year, bg: bg as Background }))).filter((x) => legateStart(x.year, x.bg));
const born = (sc: string, background: Background, seed: number): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background, seed, scenario: sc, startAge: IN_STAFF });

describe('R802: a life that begins on a staff', () => {
  it('is there at Numantia, in Africa and on the Danube, for the births that came to it', () => {
    expect(new Set(STARTS.map((x) => x.sc))).toEqual(new Set(['gracchi', 'tiberius', 'nero', 'decius'])); expect(Object.keys(STAFFS)).toHaveLength(4);
    for (const x of STARTS) expect(['heir', 'patrician', 'nobilis', 'novus']).toContain(x.bg);
  });
  it('he is thirty-one, a senator, and legate to a man who has been praetor; the war has a map, and he is offered his column', () => {
    for (const x of STARTS) for (const seed of [2, 5, 11]) {
      const s = born(x.sc, x.bg, seed), pc = player(s), at = `${x.sc} ${x.bg} ${seed}`, sp = s.player.staffPost!;
      expect(age(s, pc), at).toBe(31); expect(pc.senator, at).toBe(true); expect(pc.currentOffice, at).toBeUndefined(); expect(s.player.command, at).toBeUndefined();
      expect([sp.province, sp.role, s.player.inRome], at).toEqual([STAFFS[x.year], 'legate', false]);
      const g = s.people[sp.governorId]; expect(g.offices.some((o) => o.office === 'praetor' || o.office === 'consul'), at).toBe(true); expect(age(s, g), at).toBeGreaterThanOrEqual(40);
      expect(warOfStaff(s), at).toBeTruthy(); expect(terms(s)?.bands, at).toBe(5); expect(s.pending.map((p) => p.eventId), at).toEqual(['column_offer']);
      const t = (EVENTS.column_offer.text as (g: GameState, c: Record<string, unknown>) => string)(s, s.pending[0].ctx); expect(t, at).toMatch(/Numantia|Tacfarinas|Vespasian|Goths/); expect(t, at).toMatch(/five bands/);
    }
  });
  it('the first answer opens the map with his five bands on it, and the second leaves him at the table', () => {
    for (const x of STARTS) { const s = born(x.sc, x.bg, 7), t = structuredClone(s); resolveEvent(s, 0); expect(ownColumn(s.vita!.c)?.units.length).toBe(5); resolveEvent(t, 1); expect(t.vita).toBeUndefined(); expect(t.player.staffPost).toBeTruthy(); }
  });
  it.each(['gracchi', 'tiberius', 'decius'])('such a life goes on for ten years from %s', (sc) => { for (const p of ['careerist', 'warlord', 'random'] as const) expect(simulate(p, 'nobilis', 21, 120, sc, IN_STAFF)).toBeTruthy(); });
});
