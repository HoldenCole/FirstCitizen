// A scene waits until it is answered. Where every answer in it can be shut at once (no money, no slave, a temper that
// bars the third), a man could be left with a window he can never leave. Each such scene has one more answer, which is
// seen only when there is no other.
import { EVENTS, type EventOption } from './events';
import * as fx from './effects';
import type { GameState } from './types';

type Ctx = Parameters<EventOption['effect']>[1];
const PLAIN: [string, string] = ['Say that you can do nothing, and let it go by.', 'Nobody presses you. They look at your sleeves, and then at one another'];
/** where the plain words would leave something untold */
const OWN: Record<string, [string, string]> = {
  lib_ludus: ['There is no money for a master. Teach him his letters yourself.', 'You scratch the alphabet on a roof tile, and he copies it under yours until the light goes'],
  birth_nurse: ['Ask along the street for a woman with milk to spare.', 'The baker\'s wife has lost one of her own. She holds out her arms before you have finished asking, and will take nothing for it'],
  matrons_appeal: ['Tell the committee that there is nothing in the chest.', 'They had heard that already. They are kind about it, which is worse'],
};

/** Laid over the events once all of them stand, and all that shuts an answer (engine/game.ts). */
export function layLastAnswer(): void {
  for (const ev of Object.values(EVENTS)) {
    const all = [...ev.options];
    if (!all.length || !all.every((o) => o.blocked)) continue;
    const stuck = (s: GameState, c: Ctx): boolean => all.every((o) => !!o.hidden?.(s, c) || !!o.blocked?.(s, c));
    const [label, told] = OWN[ev.id] ?? PLAIN;
    ev.options = [...all, {
      last: true, label, hint: () => 'Stress +2', hidden: (s, c) => !stuck(s, c), blocked: (s, c) => (stuck(s, c) ? null : 'You have other answers'),
      effect: (s) => fx.join(told, fx.stress(s, 2)),
    }];
  }
}
