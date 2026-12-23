// The ovation. A general whose victory was real but not worth a triumph (a war not properly declared, an enemy of slaves
// or pirates, too little blood shed, or simply too many enemies in the Senate) might be voted an ovatio instead: he
// entered the city on foot or on horseback rather than in the four-horse chariot, in the purple-bordered toga rather than
// the embroidered one, crowned with myrtle rather than laurel, and sacrificed a sheep rather than a bull (Gellius 5.6).
// Marcellus had one for Syracuse, and Crassus one for Spartacus, and Crassus bribed the Senate for a laurel crown.
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { player } from './util';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const LAUREL = 10_000;
export const LAUREL_OK = 0.5;

const EV: Record<string, EventDef> = {
  ovation: {
    id: 'ovation', image: '🌿', title: () => 'An Ovation Instead',
    text: () => 'The Senate will not vote you a triumph. But your friends have found the votes for the lesser honour: an ovation. You may enter the city in procession, but on horseback, not in the four-horse chariot; in the plain bordered toga, not the purple and gold; with a crown of myrtle, not of laurel; and at the end you will sacrifice a sheep, not a bull.\n\nMarcellus took one for Syracuse and was not ashamed. Crassus took one for Spartacus, and paid the Senate to let him wear laurel instead of myrtle.',
    options: [
      { label: 'Accept the ovation, and wear the myrtle proudly.', hint: () => 'Dignitas +20, popularity +6',
        effect: (s) => {
          s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${player(s).praenomen} entered Rome in an ovation, crowned with myrtle.`);
          return fx.join('You ride up the Sacred Way with the myrtle on your head and your soldiers behind you, singing. It is not a triumph. It is very nearly as loud.', fx.dignitas(s, 20), fx.popularity(s, 6));
        } },
      { label: 'Pay for the right to wear laurel, as Crassus did.', labelFn: (s) => (s.year >= -70 ? 'Pay for the right to wear laurel, as Crassus did.' : 'Pay for the right to wear laurel.'), hint: () => `−${LAUREL.toLocaleString()}; ${pct(LAUREL_OK)} the Senate agrees: dignitas +34, popularity +6; if not, the ovation goes ahead in myrtle and the city knows you tried (dignitas +16, popularity +4)`,
        blocked: (s) => (s.player.money < LAUREL ? 'Not enough money' : null),
        effect: (s) => {
          s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${player(s).praenomen} entered Rome in an ovation.`);
          if (chance(s, LAUREL_OK)) return fx.join('The Senate votes you the laurel, after some private conversations. You ride in looking almost like a triumphator.', fx.money(s, -LAUREL), fx.dignitas(s, 34), fx.popularity(s, 6));
          return fx.join('The motion for laurel fails, and the story of the money goes round. You ride in myrtle.', fx.money(s, -LAUREL), fx.dignitas(s, 16), fx.popularity(s, 4));
        } },
      { label: 'Refuse it: a triumph or nothing.', hint: () => 'Dignitas −2; the Optimates\' regard +2, for your pride is a Roman pride',
        effect: (s) => fx.join('You send word that you will wait for a Senate that knows a victory when it sees one.', fx.dignitas(s, -2), fx.standing(s, 'optimates', 2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
