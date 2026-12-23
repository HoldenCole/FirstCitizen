// Gout (podagra), the rich man's disease. Seneca says the women of his day had lost their privilege and got gout like
// men, from living like men (Letters 95.20-21); Pliny the Younger's friend Corellius Rufus, crippled by it for decades,
// starved himself to death rather than go on (Letters 1.12). The cures were abstinence, the hot springs of Baiae, or
// nothing.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { aetasQuiet } from './oldAgeState';
import * as fx from './effects';
import { age, log, player } from './util';

export const BAIAE = 3000;
export const FLARE = 0.1;
export const ABSTAIN_MONTHS = 12;

export function podagraMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled) return;
  if (s.flags.gout === 2 && chance(s, FLARE)) log(s, fx.join(`Your foot swells in the night; ${s.player.inRome ? 'you are carried to the Forum in a litter' : 'you do your day\'s work with it up on a stool'}`, fx.health(s, -3), fx.stress(s, 2)), 'bad');
  if (s.flags.goutUntil !== undefined && s.stats.monthsPlayed >= s.flags.goutUntil) {
    delete s.flags.goutUntil; s.flags.gout = 3; fx.removeTrait(s, 'gouty');
    log(s, 'A year of water and barley bread: the swelling has gone down, and your physician is insufferable about it.', 'good');
  }
  if (!aetasQuiet(s) || s.pending.length || s.flags.gout || age(s, pc) < 55 || s.player.money < 20_000 || !chance(s, 0.008)) return;
  s.flags.gout = 1;
  s.pending.push({ eventId: 'podagra', ctx: {} });
}

const EV: Record<string, EventDef> = {
  podagra: {
    id: 'podagra', image: '🦶', title: () => 'Gout',
    text: () => `You wake in the night with your great toe on fire; by morning the foot is red and swollen and you cannot bear the sheet on it. Your Greek physician calls it podagra, the snare of the foot, and blames forty years of Falernian and peacock. He has three remedies, and two of them you will hate.`,
    options: [
      { label: 'Water, barley and no more feasts, for a year.', hint: () => `Stress +5; you are Gouty (martial −2) until it clears in ${ABSTAIN_MONTHS} months`, effect: (s) => { s.flags.goutUntil = s.stats.monthsPlayed + ABSTAIN_MONTHS; return fx.join('You give your cook a long holiday', fx.addTrait(s, 'gouty'), fx.stress(s, 5)); } },
      { label: `Take the hot springs at Baiae (${BAIAE.toLocaleString('en-US')} denarii).`, hint: () => `−${BAIAE.toLocaleString('en-US')} denarii; health +5; the gout eases for good`, blocked: (s) => (s.player.money < BAIAE ? `You need ${BAIAE.toLocaleString('en-US')} denarii` : null),
        effect: (s) => { s.flags.gout = 3; return fx.join('A month of sulphur baths and sea air on the Bay of Naples, among half the Senate with the same complaint', fx.money(s, -BAIAE), fx.health(s, 5)); } },
      { label: 'Live as you always have.', hint: () => `Each month from now, a ${Math.round(FLARE * 100)}% chance of a flare (health −3, stress +2); you are Gouty (martial −2), and no one sends you to an army`, effect: (s) => { s.flags.gout = 2; return fx.join('You send the physician away and call for the Falernian', fx.addTrait(s, 'gouty')); } },
    ],
  },
};
Object.assign(EVENTS, EV);
