// The auctions of the proscribed. When Sulla posted his lists in 82 BC the property of the dead was sold by the
// Treasury at auction, under the spear, and his friends bought it for a song: Crassus laid the foundation of his
// fortune that way, and Chrysogonus, Sulla's freedman, bought the estates of Sextus Roscius, worth six million, for
// two thousand (Cicero, pro Roscio 6). In 43 the triumvirs did it again, and found fewer buyers than they hoped.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import * as fx from './effects';
import { idesCame } from './timeline';
import { gentes, newId, player } from './util';
import { PROPERTY_TYPES } from '../data/world';

export const YEARS = [-82, -81, -43, -42];
export const PRICE = 4000;
const fam = (s: GameState, c: Record<string, unknown>) => s.families[String(c.fam)];

export function proscriptionSaleMonthly(s: GameState): void {
  const pc = player(s);
  if (!YEARS.includes(s.year) || (s.year > -50 && !idesCame(s)) || s.flags.proscSaleYear === s.year || !s.player.inRome || pc.exiled || s.player.money < PRICE || s.gameOver || s.pending.length || !chance(s, 0.08)) return;
  const victims = Object.values(s.families).filter((f) => !f.isPlayer && f.relation < 30 && !(s.rivals ?? []).some((r) => r.famId === f.id));
  if (!victims.length) return;
  s.flags.proscSaleYear = s.year;
  const v = victims[Math.abs(s.year * 31 + s.month * 7) % victims.length];
  s.pending.push({ eventId: 'proscription_sale', ctx: { fam: v.id } });
}

const buy = (s: GameState) => { s.player.properties.push({ id: newId(s, 'pr'), type: 'farm', name: '', condition: 75, boughtYear: s.year }); return `a farm worth ${PROPERTY_TYPES.farm.cost.toLocaleString()} is yours`; };
const rel = (s: GameState, c: Record<string, unknown>, d: number) => { const f = fam(s, c); if (!f) return ''; f.relation = clamp(f.relation + d, -100, 100); return `regard of the house of ${f.nomen} ${d >= 0 ? '+' : '−'}${Math.abs(d)}`; };

const EV: Record<string, EventDef> = {
  proscription_sale: {
    id: 'proscription_sale', image: '🔱', title: () => 'Under the Spear',
    valid: (s, c) => !!fam(s, c),
    text: (s, c) => `A spear is planted in the Forum, the sign of a sale by the state, and the auctioneer is selling the goods of the proscribed: a dead man's farms, his town house, his slaves, his silver, lot after lot, while ${s.year < -60 ? 'Sulla\'s' : 'the triumvirs\''} soldiers stand about the crowd. Few honest men have come. Now the auctioneer calls a farm in the Alban hills that belonged to a man of the ${gentes(fam(s, c)!.nomen)}, worth ${PROPERTY_TYPES.farm.cost.toLocaleString()}; his widow is standing at the back. The bidding has stopped at ${PRICE.toLocaleString()}. The auctioneer is looking at you.`,
    options: [
      { label: `Bid, and take it for ${PRICE.toLocaleString()}.`, hint: () => `−${PRICE.toLocaleString()}; a farm worth ${PROPERTY_TYPES.farm.cost.toLocaleString()}; popularity −3, and his house never forgives you (regard −30)`,
        blocked: (s) => (s.player.money < PRICE ? `You need ${PRICE} denarii.` : null),
        effect: (s, c) => fx.join('The hammer falls. A clerk takes your name; the widow turns and goes without a word.', fx.money(s, -PRICE), buy(s), fx.popularity(s, -3), rel(s, c, -30)) },
      { label: 'Buy it, and give it back to the widow.', hint: () => `−${PRICE.toLocaleString()}; popularity +3, dignitas +2; his house is yours for ever (regard +35); the men who buy cheaply resent the reproach (the optimates −2)`,
        blocked: (s) => (s.player.money < PRICE ? `You need ${PRICE} denarii.` : null),
        effect: (s, c) => fx.join('You take the deed from the clerk, walk to the back of the crowd, and put it in the widow\'s hands. The soldiers look at each other. It is all over Rome by night.', fx.money(s, -PRICE), fx.popularity(s, 3), fx.dignitas(s, 2), rel(s, c, 35), fx.standing(s, 'optimates', -2)) },
      { label: 'Turn away: you will not grow rich on murder.', hint: () => 'Dignitas +1', effect: (s) => fx.join('You walk out of the Forum with your hands empty. Behind you the bidding starts again, at two thousand.', fx.dignitas(s, 1)) },
    ],
  },
};
Object.assign(EVENTS, EV);
