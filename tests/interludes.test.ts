import { it, expect } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import type { GameState } from '../src/engine/types';

const run = (s: GameState, months: number, each?: () => void) => {
  for (let m = 0; m < months && !s.gameOver; m++) {
    for (let k = 0; k < 30 && s.pending.length; k++) resolveEvent(s, 0);
    endMonth(s);
    each?.();
  }
};
const hist = (s: GameState) => new Set(Object.values(s.people).filter((p) => p.hist).map((p) => p.hist!));

it('the generation of Marius comes forward between the Gracchi and the Social War', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 3, scenario: 'gracchi' });
  run(s, 12 * 25);
  if (s.gameOver) return;
  const h = hist(s);
  for (const k of ['marius', 'sulla', 'numidicus', 'saturninus']) expect(h.has(k)).toBe(true);
});

it('the throne passes down the historical line from Trajan', () => {
  for (const seed of [1, 2]) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'trajan' });
    const reigns: string[] = [];
    run(s, 12 * 45, () => {
      const pr = s.princepsId ? s.people[s.princepsId] : undefined;
      const k = pr?.hist ?? '-';
      if (reigns[reigns.length - 1] !== k) reigns.push(k);
    });
    if (s.gameOver) continue;
    expect(reigns.slice(0, 3)).toEqual(['trajan_f', 'hadrian', 'antoninus']);
  }
}, 180_000); // runs decades of reigns: slow when the machine is busy
