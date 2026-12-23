// The portrait. A Roman of the Republic wanted his face in marble as it was: the bald head, the sagging cheeks, the
// mouth set by forty years of the Forum. The wrinkles were the point, the record of service and gravity. Augustus
// changed the fashion: his statues stayed thirty for forty years. Hadrian grew a beard like a Greek philosopher, and
// for a century every senator who could afford a sculptor did the same.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { age, hasWife, player } from './util';

export const FEE = 3000;
const style = (s: GameState) => (s.year < -27 ? 'republic' : s.year < 117 ? 'augustan' : 'bearded');

export function portraitMonthly(s: GameState): void {
  const pc = player(s);
  if (s.flags.portraitSeen || age(s, pc) < 55 || pc.exiled || s.player.money < FEE || s.gameOver || s.pending.length || !chance(s, 0.01)) return;
  s.flags.portraitSeen = 1;
  s.pending.push({ eventId: 'portrait', ctx: {} });
}

const poor = (s: GameState) => (s.player.money < FEE ? `You need ${FEE} denarii.` : null);
const done = (s: GameState, how: string) => { s.sflags.portrait = how; return fx.money(s, -FEE); };

const EV: Record<string, EventDef> = {
  portrait: {
    id: 'portrait', image: '🗿', title: () => 'Your Face in Marble',
    text: (s) => `The sculptor is a Greek from ${s.year < -60 ? 'Athens' : 'Aphrodisias'} with clay under his nails, and he has been walking round you for an hour, measuring your skull with his fingers. ${style(s) === 'republic' ? 'Every senator of your age wants the truth in marble, he says: the years, the cares of the Republic, all of it.' : style(s) === 'augustan' ? 'Most of his patrons now, he says, prefer to be shown as the Princeps is, as they were at thirty, or as they should have been.' : s.year >= 312 ? 'Since Constantine, he says, nobody of substance has had a beard: the chin bare, the hair combed forward, the eyes large and looking at something over your head.' : `Since ${s.year > 138 ? 'the divine Hadrian' : 'Hadrian came to the throne'}, he says, every man of substance has a beard like Plato's; he can give you a beard.`} How does ${player(s).praenomen} wish to be remembered? The fee is ${FEE.toLocaleString()} denarii.`,
    options: [
      { label: 'Every wrinkle, every year: the truth.', blocked: poor, hint: (s) => `−${FEE}; dignitas +${style(s) === 'republic' ? 4 : 2}${style(s) === 'republic' ? ', the optimates +2' : ''}; the bust stands in your atrium for your heirs`,
        effect: (s) => fx.join(`He gives you the furrows, the jowls, the bald crown and a look of terrible patience. ${hasWife(s) ? 'Your wife says it is cruel' : 'Your steward says it is cruel'}. Your grandsons will say it is you.`, done(s, 'carved with every wrinkle and every year of service'), fx.dignitas(s, style(s) === 'republic' ? 4 : 2), style(s) === 'republic' ? fx.standing(s, 'optimates', 2) : '') },
      { label: 'Young again, as the Princeps is shown.', labelFn: (s) => (s.year < -27 ? 'Young again, like a Hellenistic king.' : 'Young again, as the Princeps is shown.'), blocked: poor, hint: (s) => `−${FEE}; ${style(s) === 'republic' ? 'popularity +1 but dignitas −2: a Greek vanity' : 'popularity +2, stress −3: the fashion'}`,
        effect: (s) => fx.join('The marble has your nose and your ears and the face you had at thirty, smooth as a boy\'s. It is very handsome. Visitors are polite.', done(s, 'carved as he was at thirty, smooth and serene'), style(s) === 'republic' ? fx.join(fx.popularity(s, 1), fx.dignitas(s, -2)) : fx.join(fx.popularity(s, 2), fx.stress(s, -3))) },
      { label: 'Bearded, like a philosopher.', blocked: poor, hint: (s) => `−${FEE}; ${style(s) === 'bearded' ? 'learning +1, dignitas +2: the fashion of the age' : 'learning +1; dignitas −1, for men laugh at a senator dressed as a Greek'}`,
        effect: (s) => fx.join('He gives you a thick curled beard and a gaze fixed on something beyond the room, perhaps the Ideas.', done(s, 'carved with a philosopher\'s beard'), fx.improve(s, 'learning'), fx.dignitas(s, style(s) === 'bearded' ? 2 : -1)) },
      { label: 'Send him away: the masks of the ancestors are enough.', hint: () => 'No cost', effect: () => 'The Greek shrugs and goes to the next house on the street.' },
    ],
  },
};
Object.assign(EVENTS, EV);
