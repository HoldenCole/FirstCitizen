// The opening of the Flavian Amphitheatre, AD 80. Titus dedicated it with a hundred days of games: nine thousand
// beasts killed, a sea-fight on the flooded arena, and wooden balls thrown into the crowd that could be exchanged
// for food, clothes, slaves or houses (Suetonius, Titus 7; Dio 66.25). Martial wrote a book of epigrams for it.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import * as fx from './effects';
import { addOpinion, player, shortName } from './util';
import { reigningPrinceps } from './court';

export const SPONSOR = 10_000;

export function amphitheatrumMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled || !s.player.inRome || s.princepsId === s.playerId) return;
  if (s.year !== 80 || s.month < 5 || s.flags.amphi80) return;
  s.flags.amphi80 = 1;
  s.pending.push({ eventId: 'amphitheatrum', ctx: {} });
}

const emp = (s: GameState) => reigningPrinceps(s);
const EV: Record<string, EventDef> = {
  amphitheatrum: {
    id: 'amphitheatrum', image: '🏟', title: () => 'A Hundred Days of Games',
    text: (s) => `Where Nero's lake stood, ${emp(s) ? shortName(emp(s)!) : 'the emperor'} opens the great amphitheatre ${emp(s)?.hist === 'titus' ? 'his father' : 'an emperor before him'} began: four storeys of travertine, fifty thousand seats, an awning worked by sailors from the fleet. The games will last a hundred days. On the first, five thousand beasts die; later they will flood the arena for a sea-fight. ${player(s).senator ? 'The senators sit in the front rows in their togas, where the emperor can see who came and who did not.' : 'The tickets are free, and the crowd fights for them.'}`,
    options: [
      { label: 'Go every day you can.', hint: (s) => `Stress −5; popularity +1${emp(s) ? `; ${shortName(emp(s)!)} +5 (he sees you there)` : ''}`,
        effect: (s) => { const e = emp(s); if (e) addOpinion(e, 5, 'He came to my games'); return fx.join('You watch the sea-fight from the front row, wet with spray', fx.stress(s, -5), fx.popularity(s, 1), e ? `${shortName(e)} +5` : ''); } },
      { label: `Pay for one day's games yourself (${SPONSOR.toLocaleString('en-US')} denarii).`, hint: (s) => `−${SPONSOR.toLocaleString('en-US')} denarii; popularity +5; dignitas +2${emp(s) ? `; ${shortName(emp(s)!)} +10` : ''}`,
        hidden: (s) => !player(s).senator, blocked: (s) => (!player(s).senator ? 'Only a senator may give a day' : s.player.money < SPONSOR ? `You need ${SPONSOR.toLocaleString('en-US')} denarii` : null),
        effect: (s) => { const e = emp(s); if (e) addOpinion(e, 10, 'He gave a day of my games'); return fx.join('Your name is cried from the arena and the tokens you throw buy a hundred families a winter\'s bread', fx.money(s, -SPONSOR), fx.popularity(s, 5), fx.dignitas(s, 2), e ? `${shortName(e)} +10` : ''); } },
      { label: 'Stay away: the blood bores you.', hint: (s) => (player(s).senator && emp(s) ? `${shortName(emp(s)!)} −5 (an empty seat in the front row is noticed)` : 'No effect'),
        effect: (s) => { const e = emp(s); if (player(s).senator && e) { addOpinion(e, -5, 'He stayed away from my games'); return fx.join('You read Seneca at home while Rome roars', `${shortName(e)} −5`); } return 'You read Seneca at home while Rome roars.'; } },
    ],
  },
};
Object.assign(EVENTS, EV);
