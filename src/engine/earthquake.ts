// The earth moves. Italy shakes often: in 362 BC a chasm opened in the Forum and would not close until, the seers
// said, Rome threw in what she valued most, and Marcus Curtius rode into it armed (Livy 7.6); in AD 17 twelve cities of
// Asia fell in one night and Tiberius remitted their taxes for five years and gave Sardis ten million (Tacitus, Annals
// 2.47); Pompeii was half-ruined in AD 62. After the shaking come the fires, the looters, and the bill.
import { isChristian } from './religionState';
import { ritesBanned, ritesShut } from './riteLaw';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import * as fx from './effects';
import { pietas } from './religion';

export const GIFT = 3000;
export const DAMAGE = 30;

export function earthquakeMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || !s.player.inRome || s.people[s.playerId].exiled || !s.player.properties.length || (s.flags.quakeYear && s.year - s.flags.quakeYear < 25) || !chance(s, 0.004)) return;
  s.flags.quakeYear = s.year;
  s.pending.push({ eventId: 'earthquake', ctx: {} });
}

const shake = (s: GameState) => {
  for (const p of s.player.properties) p.condition = clamp(p.condition - DAMAGE, 0, 100);
  return `every property's condition −${DAMAGE}`;
};

const EV: Record<string, EventDef> = {
  earthquake: {
    id: 'earthquake', image: '🏚', title: () => 'The Earth Moves',
    text: (s) => `It comes before dawn: a sound like carts on a bridge, then the bed walking across the floor and the lamp-oil on the wall. By daylight the street is full of plaster and people. Your own buildings have cracked like everything else (${s.player.properties.length} of them), and down in the poorer streets whole tenements are down with families under them. The pontiffs are already arguing about which god, and the crowd is already looking at the men with money.`,
    options: [
      { label: `Open your purse to the ruined streets (${GIFT}).`, hint: () => `Your own buildings wait: condition −${DAMAGE} each; −${GIFT}, popularity +8, the populares +6`,
        blocked: (s) => (s.player.money < GIFT ? `You need ${GIFT} denarii.` : null),
        effect: (s) => fx.join('Your freedmen go through the ruins with bread, blankets and silver for the families who dig out their dead. Your own roofs can wait; the city will remember who came first.', shake(s), fx.money(s, -GIFT), fx.popularity(s, 8), fx.standing(s, 'populares', 6)) },
      { label: 'Expiate the prodigy: pay for the rites the pontiffs prescribe.', hint: () => `Condition −${DAMAGE} each; −800, pietas +5, the optimates +3`,
        blocked: (s) => (ritesBanned(s) ? ritesShut(s) : isChristian(s) ? 'A Christian does not pay for the old rites.' : s.player.money < 800 ? 'You need 800 denarii.' : null),
        effect: (s) => fx.join('Three days of supplication at every shrine, a lectisternium for the gods of the underworld, and your name read out among the givers.', shake(s), fx.money(s, -800), pietas(s, 5), fx.standing(s, 'optimates', 3)) },
      { label: 'Shore up your own buildings before the looters come.', hint: () => `Condition −${Math.round(DAMAGE / 3)} each instead; costs 600; popularity −4`,
        blocked: (s) => (s.player.money < 600 ? 'You need 600 denarii.' : null),
        effect: (s) => {
          for (const p of s.player.properties) p.condition = clamp(p.condition - Math.round(DAMAGE / 3), 0, 100);
          return fx.join('Your slaves and hired men prop your walls and stand guard with cudgels while the rest of the street burns. It is noticed.', `every property's condition −${Math.round(DAMAGE / 3)}`, fx.money(s, -600), fx.popularity(s, -4));
        } },
      { label: 'Dig out your own household with your own hands.', hint: () => `Condition −${DAMAGE} each; stress +5`,
        effect: (s) => fx.join('You have nothing to give but your back. You and the slaves clear the rubble from your own door, and then from your neighbour\'s.', shake(s), fx.stress(s, 5)) },
    ],
  },
};
Object.assign(EVENTS, EV);
