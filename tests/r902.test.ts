// R902: the lake and Cannae as scenes for a boy. R903: the people of his street come back when he is a man.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { REDEUNT } from '../src/data/vicusRediit';
import { createNewGame } from '../src/engine/newgame';
import { didAsBoy } from '../src/engine/childState';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { dealDays } from '../src/engine/noti';
import { openStreet, shutWhy, streetEnds } from '../src/engine/vicus';
import { griefNow } from '../src/engine/vicusState';
import { endMonth } from '../src/engine/turn';
import { age, player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const boy = (seed: number, startAge: number): GameState => createNewGame({ praenomen: 'Lucius', nomen: 'Gavius', background: 'plebs', scenario: 'hannibal', seed, startAge } as never);
function answer(s: GameState, seen: { id: string; y: number; m: number }[]): void {
  for (let g = 0; s.pending.length && g < 40; g++) {
    const e = s.pending[0], d = EVENTS[e.eventId];
    if (!d || (d.valid && !d.valid(s, e.ctx))) { s.pending.shift(); continue; }
    seen.push({ id: e.eventId, y: s.year, m: s.month });
    resolveEvent(s, Math.max(0, d.options.findIndex((o) => !o.hidden?.(s, e.ctx) && !o.blocked?.(s, e.ctx))));
    if (s.pending[0] === e) s.pending.shift();
  }
}
describe('R902', () => {
  it('a boy of ten has the day of each battle as it went in his game, once, and nobody plays that month', () => {
    let lost = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      const s = boy(seed, 10), seen: { id: string; y: number; m: number }[] = [];
      for (let m = 0; m < 36 && !s.gameOver; m++) {
        answer(s, seen); openStreet(s); dealDays(s);
        if (griefNow(s)) { lost++; expect(s.vicus!.noti!.now).toHaveLength(0); if (s.vicus!.raid === undefined) expect([1, 2, 3, 4, 5].every((i) => !!shutWhy(s, s.vicus!, i))).toBe(true); }
        endMonth(s);
      }
      const had = (id: string) => seen.filter((x) => x.id === id);
      expect(had('pue_cl_lake')).toHaveLength(s.sflags.hwc_hannibal_trasimene === 'lost' ? 1 : 0);
      expect(had('pue_cl_cannae')).toHaveLength(s.sflags.hwc_hannibal_cannae === 'lost' ? 1 : 0);
      expect(had('pue_cl_won')).toHaveLength(s.sflags.hwc_hannibal_cannae === 'won' ? 1 : 0);
      expect(had('pue_cl_arms')).toHaveLength(0); // he is twelve
      for (const x of had('pue_cl_cannae')) expect([x.y, x.m >= 7 && x.m <= 9]).toEqual([-216, true]);
    }
    expect(lost).toBeGreaterThan(3);
  }, 60_000);
});
describe('R903', () => {
  it('tells the boy that they will be back, and brings some of them, not the same in every life', () => {
    const who = new Set<string>(); let scenes = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = boy(seed, 15), seen: { id: string; y: number; m: number }[] = [];
      answer(s, seen); openStreet(s); dealDays(s); s.vicus!.noti!.bond.puella = 5; s.vicus!.won = 3;
      for (let m = 0; m < 30 && s.sflags.ward; m++) { endMonth(s); answer(s, seen); }
      expect(s.sflags.ward, 'he is a man').toBeFalsy();
      expect(streetEnds(s)).toMatch(/You have not seen the last of .+ Some of them will be back/);
      who.add(s.sflags.pue_old.split('|').map((x) => x.split('=')[0]).join());
      const he = s.playerId;
      for (let m = 0; m < 220 && !s.gameOver && s.playerId === he && age(s, player(s)) < 36; m++) { endMonth(s); answer(s, seen); }
      const back = seen.filter((x) => x.id.startsWith('pue_v_')); scenes += back.length;
      expect(new Set(back.map((x) => x.id)).size).toBe(back.length);
      for (const r of REDEUNT) if (s.playerId === he && r.after && back.some((x) => x.id === r.id)) expect(didAsBoy(s, r.after)).toBeTruthy();
    }
    expect(who.size).toBeGreaterThan(2);
    expect(scenes).toBeGreaterThan(8);
  }, 110_000);
});
