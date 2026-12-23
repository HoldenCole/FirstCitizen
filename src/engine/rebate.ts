// The Asian rebate. In 61 BC the companies that had bought the right to collect the taxes of Asia found they had bid
// too high, and asked the Senate to cancel a third of the contract. Crassus, their friend, backed them; Cato talked
// the motion to death for months, and the knights never forgave the Senate. Caesar gave them the rebate as consul in
// 59. Whichever side a senator took, the tax companies remembered, and a man who bought their shares cheap while the
// motion hung could make a fortune when it passed.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { age, log, player } from './util';
import * as fx from './effects';

export const BET = 5000;
export const PAYOUT = 12000;
export const PASSES = 0.5;
export const KNIGHTS_SULK = 0.3;
export const GIFT = 2000;

/** The years a company farmed the taxes of Asia: from Gaius Gracchus's law (123/122 BC) until Caesar took the tithe
 *  of Asia away from the publicani (48/47 BC). */
export const rebateYears = (s: GameState): boolean => s.year >= -122 && s.year <= -48;

export function rebateMonthly(s: GameState): void {
  // a bet on the motion pays (or not) a year later
  if (s.flags.rebateBetDue !== undefined && s.stats.monthsPlayed >= s.flags.rebateBetDue) {
    delete s.flags.rebateBetDue;
    if (chance(s, PASSES)) { s.player.money += PAYOUT; log(s, `The Senate grants the tax companies their rebate, and the shares you bought cheap are worth ${PAYOUT.toLocaleString()} denarii.`, 'good'); }
    else log(s, 'The rebate motion dies in the Senate, and the shares you bought on it are worth nothing.', 'bad');
  }
  const pc = player(s);
  if (!rebateYears(s)) return;
  if (s.flags.rebateSeen || s.gameOver || pc.exiled || s.pending.length || !s.player.inRome || !pc.senator || imperialNames(s) || age(s, pc) < 30 || !chance(s, 0.004)) return;
  s.flags.rebateSeen = 1;
  s.pending.push({ eventId: 'asian_rebate', ctx: {} });
}

const EV: Record<string, EventDef> = {
  asian_rebate: {
    id: 'asian_rebate', image: '📊', title: () => 'The Tax Companies Ask for a Third',
    text: () => 'The companies that collect the taxes of Asia bid too much for the contract, and the province has given them less than they promised the treasury. Their spokesmen stand at the Senate door in their narrow purple stripes, asking the Fathers to cancel a third of what they owe.\n\nThe great friends of the knights are for it. The strict men are against it, and one of them has sworn to speak until sunset every day the motion is put. The shares of the companies fall every time he does.',
    options: [
      { label: 'Speak for the rebate.', hint: () => `Populares +4, Optimates −4; the companies send a gift of ${GIFT.toLocaleString()}`,
        effect: (s) => fx.join('You speak of the knights as the sinews of the state, and of contracts as things made by men, not gods.', fx.standing(s, 'populares', 4), fx.standing(s, 'optimates', -4), fx.money(s, GIFT)) },
      { label: 'Oppose it: a contract is a contract.', hint: () => `Optimates +4, Populares −2; ${Math.round(KNIGHTS_SULK * 100)}% the knights remember it (clients −5)`,
        effect: (s) => {
          const out = [fx.standing(s, 'optimates', 4), fx.standing(s, 'populares', -2)];
          if (chance(s, KNIGHTS_SULK)) out.push(fx.clients(s, -5));
          return fx.join('You remind the House that the companies did not offer to pay a third more when the harvest was good.', ...out);
        } },
      { label: 'Say nothing, and buy their shares while they are cheap.', hint: () => `Money −${BET.toLocaleString()} now; in a year, ${Math.round(PASSES * 100)}% the rebate passes and the shares pay ${PAYOUT.toLocaleString()}, otherwise nothing`,
        blocked: (s) => (s.player.money < BET ? 'You cannot afford it' : null),
        effect: (s) => { s.flags.rebateBetDue = s.stats.monthsPlayed + 12; return fx.join('Your agent buys quietly, through a freedman, in small lots.', fx.money(s, -BET)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
