// The trust. The lex Voconia of 169 BC forbade a man of the first census class to make a woman his heir. So a father
// who wanted his daughter to have his estate named a friend as heir instead, and asked him, as a matter of honour only,
// to hand it on to her. Sextus Peducaeus gave a widow everything though no one could have proved he was asked; Quintus
// Fadius Gallus kept his friend's estate for himself, and Cicero thought it vile, though perfectly legal (de finibus
// 2.55–58). Augustus at last made such trusts binding in law.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { age, player } from './util';
import { freshName } from './acquaintances';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const ESTATE = 20000;
export const KEEP_HALF = ESTATE / 2;
export const KNOWN = 0.4;

export function fideicommissumMonthly(s: GameState): void {
  const pc = player(s);
  if (s.year < -169 || s.year > 0 || s.gameOver || pc.exiled || s.pending.length || age(s, pc) < 30) return;
  if (s.stats.monthsPlayed - (s.flags.trustAt ?? -999) < 180 || !chance(s, 0.005)) return;
  s.flags.trustAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'fideicommissum', ctx: { friend: freshName(s) } });
}

const EV: Record<string, EventDef> = {
  fideicommissum: {
    id: 'fideicommissum', image: '📜', title: () => 'A Friend\'s Trust',
    text: (_s, c) => `${String(c.friend)}, a friend of many years, has died, and his will names you as his heir: ${ESTATE.toLocaleString()} denarii, his house and his farm. Everyone knows why. The Voconian law forbids a rich man to leave his estate to a woman, and he had only a daughter. He asked you once, over dinner, with no witnesses, to hand it all on to her.\n\nNo court can make you. The law says it is yours.`,
    options: [
      { label: 'Hand it all to his daughter, as you promised.', hint: () => 'Dignitas +6: men will say you are another Peducaeus',
        effect: (s) => fx.join('You go to the girl\'s mother the day the will is read, and give her the keys. The story goes round the Forum by the evening.', fx.dignitas(s, 6)) },
      { label: 'Give her half, and keep half for the trouble.', hint: () => `+${KEEP_HALF.toLocaleString()}; ${pct(KNOWN)} the bargain becomes known (dignitas −4)`,
        effect: (s) => fx.join('You explain to the girl\'s mother that the law is complicated, and that half is generous.', fx.money(s, KEEP_HALF), chance(s, KNOWN) ? fx.join('She tells everyone exactly how generous', fx.dignitas(s, -4)) : '') },
      { label: 'Keep it all: the law says it is yours.', hint: () => `+${ESTATE.toLocaleString()}; dignitas −10, popularity −3: men will say you are another Fadius Gallus`,
        effect: (s) => fx.join('You keep the estate. Nobody can touch you for it, and nobody will dine with you for a year.', fx.money(s, ESTATE), fx.dignitas(s, -10), fx.popularity(s, -3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
