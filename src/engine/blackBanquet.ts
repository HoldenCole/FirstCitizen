// The black banquet. Once Domitian asked the first men of the Senate and the equites to dinner. The room was black
// from floor to ceiling, the couches black, and beside each guest stood a slab like a tombstone with his name on it;
// naked boys painted black danced about them like ghosts and served the foods of funerals, while the emperor talked
// only of death and slaughter. Every man expected to be killed. They were sent home in strange litters, and that
// night, as each waited for the knock, there came a messenger from the palace with the slab, now of silver, and
// the dishes, and the boy, washed (Cassius Dio 67.9).
import { caesarInRome } from './presence';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, player } from './util';
import { reigningPrinceps } from './court';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const jestOdds = (s: GameState) => fx.checkChance(s, 'oratory', 10);
export const GIFTS = 1500;

export function blackBanquetMonthly(s: GameState): void {
  if (s.flags.blackBanquetSeen || s.year < 85 || s.year > 96 || s.era !== 'principate' || !player(s).senator || s.princepsId === s.playerId || s.gameOver || s.pending.length || !s.player.inRome || !reigningPrinceps(s) || !caesarInRome(s, reigningPrinceps(s)!) || !chance(s, 0.03)) return;
  s.flags.blackBanquetSeen = 1;
  s.pending.push({ eventId: 'black_banquet', ctx: {} });
}

const princ = (s: GameState, d: number) => {
  const pr = reigningPrinceps(s); if (pr) addOpinion(pr, d);
  return `the Princeps' opinion ${d >= 0 ? '+' : '−'}${Math.abs(d)}`;
};
const home = 'Near midnight there is a knock. It is a slave from the palace with the slab, which is now of silver, the dishes, which are precious, and the dancing boy, washed. They are yours.';

const EV: Record<string, EventDef> = {
  black_banquet: {
    id: 'black_banquet', image: '⚱', title: () => 'Dinner on the Palatine',
    valid: (s) => s.era === 'principate' && !!reigningPrinceps(s),
    text: () => 'The invitation came from the Palace, and no one refuses the Palace. The room is black: walls, ceiling, floor, couches. Beside each guest stands a slab cut like a gravestone, with his name on it and a small lamp of the kind set in tombs. Boys painted black come in and dance among you like the shades, and serve the cakes and beans one leaves for the dead. Domitian talks all evening of murders and executions. No one else speaks. The man on the next couch has not touched his cup.',
    options: [
      { label: 'Answer him: say something dry about the cooking.', hint: (s) => `Oratory check (${pct(jestOdds(s))}): a jest that lands earns the emperor's notice (his opinion +10, dignitas +5); one that falls flat is remembered (his opinion −12, stress +15). Either way the gifts come at midnight (+${GIFTS})`,
        effect: (s) => {
          if (fx.roll(s, jestOdds(s))) return fx.join('Into the silence you remark that the beans at least are cooked better than at most funerals. There is a dreadful pause; then the emperor laughs, and so, at once, does everyone. ' + home, princ(s, 10), fx.dignitas(s, 5), fx.money(s, GIFTS));
          return fx.join('Your jest lands in the silence like a stone in a well. Domitian looks at you for a long moment and writes something on a tablet. ' + home, princ(s, -12), fx.stress(s, 15), fx.money(s, GIFTS));
        } },
      { label: 'Sit still, eat what you are given, and say nothing.', hint: () => `As everyone did: stress +20; the gifts come at midnight (+${GIFTS})`,
        effect: (s) => fx.join('You eat the food of the dead, slowly, and look at your own name in the lamplight. In the litter home you are sure the bearers are taking you somewhere else. ' + home, fx.stress(s, 20), fx.money(s, GIFTS)) },
      { label: 'Go home and write your will before the knock comes.', hint: () => `Stress +10; when it is only gifts, you laugh at yourself and give the silver to the temple of Jupiter (popularity +3, the gifts given away)`,
        effect: (s) => fx.join('You sit up writing your will by your own lamp, sealing it with shaking hands. ' + home + ' In the morning you give the silver slab to Jupiter, as a thank-offering for your life.', fx.stress(s, 10), fx.popularity(s, 3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
