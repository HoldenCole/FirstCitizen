// R882: a man can be more than his age has seen, by the cheats, and by a boyhood that was not wasted.
import { describe, expect, it } from 'vitest';
import { endMonth } from '../src/engine/game';
import { ACTIONS, actionBlocked, actionShown, performAction } from '../src/engine/actions';
import { runCheat } from '../src/engine/cheats';
import { checkChance } from '../src/engine/effects';
import { resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import type { GameState, StatKey } from '../src/engine/types';
import { age, player, stat } from '../src/engine/util';

const ALL: StatKey[] = ['oratory', 'martial', 'intrigue', 'stewardship', 'learning'];
const answer = (s: GameState) => { for (let n = 0; n < 40 && s.pending.length && !s.gameOver; n++) { const was = s.pending.length, id = s.pending[0].eventId; for (let i = 0; i < 6 && s.pending[0]?.eventId === id && s.pending.length === was; i++) resolveEvent(s, i); } };
const act = (s: GameState, id: string) => { const a = ACTIONS.find((x) => x.id === id)!; if (s.player.actionsLeft > 0 && actionShown(s, a) && !actionBlocked(s, a)) performAction(s, id); };
const boy = (seed: number, works: boolean): number[] => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, startAge: 7 });
  for (let m = 0; m < 9 * 12 && !s.gameOver && age(s, player(s)) < 16; m++) { answer(s); if (works) { if (s.player.stress > 60) act(s, 'rest'); for (const id of ['child_campus', 'child_forum', 'child_mother']) act(s, id); } endMonth(s); }
  return ALL.map((k) => stat(player(s), k)).sort((a, b) => b - a);
};
describe('a man out of the common run', () => {
  it('by the cheats: every skill at its height, and a hard thing nearly sure', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'plebs', seed: 5 }); for (let i = 0; i < 5; i++) runCheat(s, 'skills');
    for (const k of ALL) { expect(player(s).stats[k]).toBe(25); expect(checkChance(s, k, 14)).toBeGreaterThanOrEqual(0.9); }
  });
  it('by his boyhood: who used his months is a master at sixteen, who wasted them is a boy like others', () => {
    for (const seed of [11, 12, 13]) { const a = boy(seed, true), b = boy(seed, false); expect(a[0], `${seed}: ${a} | ${b}`).toBeGreaterThanOrEqual(15); expect(a[0] + a[1] + a[2], `${seed}: ${a} | ${b}`).toBeGreaterThan(b[0] + b[1] + b[2] + 12); }
  });
});
