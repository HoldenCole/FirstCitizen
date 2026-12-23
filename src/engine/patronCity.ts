// The patron of a city. A governor who had ruled well might be offered the patronage of a provincial city or a whole
// people: the envoys brought a bronze tablet (tabula patronatus) recording that they took him and his descendants as
// patron, and he them as clients. The Marcelli were patrons of Sicily for two centuries after Marcellus took Syracuse
// (Cicero, Verrines 2.2.122). The city came to him with its quarrels and petitions, and stood by him in court.
import { obeysRome } from './galliae';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { player } from './util';
import { PROVINCES } from '../data/world';
import { provState } from './provstate';
import * as fx from './effects';
import { ancestorsMasked } from './station';

export const GIFT = 2000;
/** Ruled well: not much squeezed out of them. */
export function offerPatronage(s: GameState, province: string, extorted: number): void {
  if (s.sflags.patronOf || extorted > 20_000 || !PROVINCES[province] || province === 'italia') return;
  // already your clients by the older tie (a legate's service): the tablet is theirs already, and its petitions come to you
  if (provState(s, province).patron) { s.sflags.patronOf = province; return; }
  if (!chance(s, 0.4)) return;
  s.pending.push({ eventId: 'patron_city', ctx: { prov: province } });
}

export function patronCityMonthly(s: GameState): void {
  const pc = player(s);
  if (!s.sflags.patronOf || pc.exiled || !s.player.inRome || s.gameOver || s.pending.length || !obeysRome(s, s.sflags.patronOf)) return; // nobody comes over from a land that is lost (R709)
  if (s.stats.monthsPlayed - (s.flags.patronAskAt ?? s.stats.monthsPlayed) < 60) { s.flags.patronAskAt ??= s.stats.monthsPlayed; return; }
  if (!chance(s, 0.05)) return;
  s.flags.patronAskAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'patron_petition', ctx: {} });
}

const pname = (s: GameState) => PROVINCES[s.sflags.patronOf ?? '']?.name ?? 'the province';

const EV: Record<string, EventDef> = {
  patron_city: {
    id: 'patron_city', image: '🛡', title: () => 'A Bronze Tablet',
    text: (_s, c) => `Envoys have followed you home from ${PROVINCES[String(c.prov)]?.name ?? 'your province'}: grave old men in their finest cloaks, with a bronze tablet wrapped in linen. On it, in Latin and their own tongue, their council records that they take you and your children and your children's children as their patron, and themselves as your clients, for ever.\n\nA patron of a people must speak for them in the Senate when they need it, and receive their embassies, and they will stand by him when he needs them.`,
    options: [
      { label: 'Accept the tablet, and hang it in your atrium.', hint: () => 'Clients +10, dignitas +4; their petitions will come to you, and the tie passes to your heirs',
        effect: (s, c) => { s.sflags.patronOf = String(c.prov); provState(s, String(c.prov)).patron = true; s.flags.patronAskAt = s.stats.monthsPlayed; s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: the people of ${PROVINCES[String(c.prov)]?.name} took ${player(s).praenomen} and his descendants as their patrons.`); return fx.join(`The tablet goes up ${ancestorsMasked(s) ? 'beside the masks of your ancestors' : 'in your atrium'}, where every morning caller can read it.`, fx.clients(s, 10), fx.dignitas(s, 4)); } },
      { label: 'Thank them, and decline: you served Rome, not them.', hint: () => 'Dignitas +2', effect: (s) => fx.join('The old men bow, a little hurt, and take their bronze home.', fx.dignitas(s, 2)) },
    ],
  },
  patron_petition: {
    id: 'patron_petition', image: '🛡', title: () => 'Your Clients Abroad',
    valid: (s) => !!s.sflags.patronOf,
    text: (s) => `An embassy from ${pname(s)}, your clients, has come to Rome. The new governor has quartered troops on them for the winter and is asking for a "gift" to move them; their harbour dues are being farmed by a company of publicani who take twice the legal rate. They have come to their patron, as is their right, to ask you to raise it in the Senate.`,
    options: [
      { label: 'Raise their case in the Senate.', hint: () => 'Influence −3; clients +5, dignitas +2; the governor and the publicani will not thank you', blocked: (s) => (s.player.influence < 3 ? 'Not enough influence' : null),
        effect: (s) => fx.join('You read their petition to the Senate yourself, with the envoys standing at the doors. The Senate sends the governor a sharp letter.', fx.influence(s, -3), fx.clients(s, 5), fx.dignitas(s, 2)) },
      { label: 'Receive them kindly, and send them home with a gift.', hint: () => `−${GIFT.toLocaleString()}; their loyalty holds for now`, blocked: (s) => (s.player.money < GIFT ? 'Not enough money' : null),
        effect: (s) => fx.join('You dine them, give them silver cups for their council, and promise to keep an eye on the governor.', fx.money(s, -GIFT)) },
      { label: 'Tell them you cannot help.', hint: () => 'They will look for another patron: the tie is broken (clients −10)',
        effect: (s) => { provState(s, s.sflags.patronOf ?? '').patron = false; delete s.sflags.patronOf; return fx.join('The envoys leave without a word. Within the year, they have a new tablet hanging in another man\'s atrium.', fx.clients(s, -10)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
