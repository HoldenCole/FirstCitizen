// The October Horse. On the Ides of October a chariot race was run on the Field of Mars, and the right-hand horse of
// the winning team was speared and sacrificed to Mars. Its tail was rushed to the Regia so that the blood dripped on
// the hearth; its head was fought for by two neighbourhoods, the men of the Sacred Way and the men of the Subura. If
// the Sacred Way won, the head was nailed to the wall of the Regia; if the Subura, to the Mamilian Tower (Festus 190L).
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { age, player } from './util';
import { isWard } from './childState';
import * as fx from './effects';

export const WINE = 500;
export const WIN = 0.5;
const GAP = 4;

export function octoberHorseMonthly(s: GameState): void {
  const pc = player(s);
  if (s.month !== 9 || s.year >= 390 || s.gameOver || pc.exiled || s.pending.length || !s.player.inRome || isWard(s) || age(s, pc) < 18) return;
  if (s.era === 'principate' && s.princepsId === s.playerId) return; // the emperor does not stand the Subura its wine
  if (s.year - (s.flags.octoberAt ?? -9999) < GAP) return;
  s.flags.octoberAt = s.year;
  s.pending.push({ eventId: 'october_horse', ctx: {} });
}

const EV: Record<string, EventDef> = {
  october_horse: {
    id: 'october_horse', image: '🐎', title: () => 'The October Horse',
    text: () => 'On the Ides the chariots race on the Field of Mars, and the right-hand horse of the winning team is speared at the altar of Mars. Its tail is run to the Regia so the blood can drip on the sacred hearth; its head belongs to whichever neighbourhood can take it.\n\nThe men of the Sacred Way, where the great houses are, want it nailed to the Regia. The men of the Subura, where the tenements are, want it on the Mamilian Tower. Both sides are drinking already, and both have come to ask a man of your standing for wine.',
    options: [
      { label: 'Stand the Subura its wine.', hint: () => `−${WINE}; ${Math.round(WIN * 100)}% they carry off the head: popularity +4, the Populares' regard +3; if not, popularity +1 for trying`,
        blocked: (s) => (s.player.money < WINE ? 'Not enough money' : null),
        effect: (s) => {
          if (chance(s, WIN)) return fx.join('The Subura comes down the Sacred Way like a flood, and the head goes up on the Mamilian Tower with your name shouted under it.', fx.money(s, -WINE), fx.popularity(s, 4), fx.standing(s, 'populares', 3));
          return fx.join('The Sacred Way holds the street. The Subura limps home, and drinks your health anyway.', fx.money(s, -WINE), fx.popularity(s, 1));
        } },
      { label: 'Stand the Sacred Way its wine.', hint: () => `−${WINE}; ${Math.round(WIN * 100)}% the head goes up on the Regia: dignitas +2, the Optimates' regard +3; if not, dignitas −1`,
        blocked: (s) => (s.player.money < WINE ? 'Not enough money' : null),
        effect: (s) => {
          if (chance(s, WIN)) return fx.join('The doorkeepers and cooks of the great houses fight like legionaries, and the head is nailed to the Regia. The pontiff thanks you himself.', fx.money(s, -WINE), fx.dignitas(s, 2), fx.standing(s, 'optimates', 3));
          return fx.join('The Subura takes the head. Your neighbours on the Sacred Way think you might have paid for better wine.', fx.money(s, -WINE), fx.dignitas(s, -1));
        } },
      { label: 'Watch from the steps, and keep your purse shut.', hint: () => 'Nothing changes',
        effect: () => 'You watch three hundred men fight over a horse\'s head in the mud. A Greek beside you asks what it means, and you find you do not know.' },
    ],
  },
};
Object.assign(EVENTS, EV);
