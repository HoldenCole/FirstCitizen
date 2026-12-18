// The Compitalia. Every January the neighbourhoods of Rome honoured the Lares of the crossroads at their little
// shrines: the street clubs (collegia) that kept them held games and a feast, and freedmen and slaves wore the
// magistrates' purple for a day. The clubs were also the street gangs' recruiting halls: the Senate banned them in
// 64 BC, Clodius restored them in 58, and Augustus at last made them his own, with the Lares Augusti at every corner.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { isWard } from './childState';
import { age, player } from './util';
import * as fx from './effects';

export const GAMES = 300;
export const CLUB = 1000;

/** The clubs were banned between the decree of 64 BC and Clodius' law of 58. */
export const clubsBanned = (s: GameState) => s.year >= -64 && s.year < -58;
const gangWar = (s: GameState) => !!s.sflags.gangLead;

export function compitaliaMonthly(s: GameState): void {
  const pc = player(s);
  if (s.month > 1 || s.flags.compitaliaYear === s.year || s.gameOver || pc.exiled || s.pending.length || !s.player.inRome || isWard(s) || age(s, pc) < 20) return;
  if (s.era === 'principate' && s.princepsId === s.playerId) return; // the street shrines are not the emperor's business
  s.flags.compitaliaYear = s.year;
  s.pending.push({ eventId: 'compitalia', ctx: {} });
}

const EV: Record<string, EventDef> = {
  compitalia: {
    id: 'compitalia', image: '🏮', title: () => 'The Compitalia',
    text: (s) => {
      const base = s.era === 'principate'
        ? 'It is the feast of the crossroads. At the shrine on your corner the street\'s officers, freedmen in borrowed purple, have set up the new Lares of Augustus beside the old ones, and hung a woollen doll for every free person in the street and a woollen ball for every slave.'
        : 'It is the feast of the crossroads. At the little shrine where your street meets the next, the street club hangs a woollen doll for every free person in the houses around it and a woollen ball for every slave, and its officers, freedmen and shopkeepers, walk about in purple for a day.';
      const ban = clubsBanned(s) ? ' This year the clubs are banned by decree of the Senate, and the shrine is kept by a few old men who say they are only neighbours.' : '';
      const war = gangWar(s) ? ` The club's young men have been seen with ${s.sflags.gangLead}'s people. He pays better than the Lares.` : '';
      return `${base}${ban}${war} The officers have come to ask whether the great house on the street will help with the games.`;
    },
    options: [
      { label: 'Pay for the street\'s games and feast.', hint: () => `Money −${GAMES}; popularity +1, clients +1`, blocked: (s) => (s.player.money < GAMES ? 'Not enough money' : null),
        effect: (s) => fx.join('There are boxers at the crossroads, a feast laid on trestles, and your name on everyone\'s lips until the wine runs out.', fx.money(s, -GAMES), fx.popularity(s, 1), fx.clients(s, 1)) },
      { label: 'Take the club under your wing, and its young men with it.', hint: () => `Money −${CLUB.toLocaleString()}; clients +3; the gang leader's men −1`,
        hidden: (s) => !gangWar(s), blocked: (s) => (!gangWar(s) ? 'There is no street war' : s.player.money < CLUB ? 'Not enough money' : null),
        effect: (s) => { s.flags.gangFoe = Math.max(0, (s.flags.gangFoe ?? 0) - 1); return fx.join('You pay the club\'s debts, roof its hall and see that its young men eat at your kitchen door. They stop going to the other side of the hill.', fx.money(s, -CLUB), fx.clients(s, 3), 'His men −1'); } },
      { label: 'Send a jar of wine, and your good wishes.', hint: () => 'Nothing gained or lost', effect: () => 'The officers drink your health, with moderate enthusiasm.' },
    ],
  },
};
Object.assign(EVENTS, EV);
