// "First command" (R733): the small war that teaches the others. Scipio's march of 209 BC from the Ebro to New Carthage
// (Polybius 10.6-20; Livy 26.41-51): one army, one enemy who is far away, and a great town with few men on its wall. It stands
// first in the list for whoever has won no war yet, and only the Roman side is played. What is taught, and when, is in
// engine/conquest/lesson.ts.
import { c, type War } from './shape';

export const SCIPIO: War = {
  id: 'scipio', name: 'Scipio in Spain', year: -209, season: 0, of: 12, frame: [-4.9, 36.7, 4.1, 43.6], age: 'manipular', weaker: 1, third: 'the Edetani',
  sides: [
    { name: 'Rome', people: 'Roman', colour: '#a3301f', dark: '#c4442f', look: 'romans', style: 'romans', silver: 5, ships: 4, general: c('Publius Scipio', 'voice'),
      chiefs: [c('Gaius Laelius', 'horse'), c('Marcus Silanus', 'store'), c('Lucius Marcius', 'foot')],
      armies: [{ at: 'emporiae', chief: 'Publius Scipio', units: [['foot', 3], ['horse', 1], ['light', 1]] }],
      units: { foot: 'Legionaries', guard: 'Triarii', horse: 'Roman horse', light: 'Velites' }, say: 'His first army. Theirs are scattered over Spain. New Carthage is almost empty.' },
    { name: 'Carthage', people: 'Punic', colour: '#5c3f86', dark: '#9d7fd0', look: 'punic', style: 'punic', silver: 3, ships: 1, general: c('Hasdrubal Barca', 'march'),
      chiefs: [c('Mago Barca', 'foot'), c('Hasdrubal Gisco', 'store')],
      armies: [{ at: 'castulo', chief: 'Hasdrubal Barca', units: [['foot', 1], ['horse', 1]] }],
      units: { foot: 'Spanish foot', guard: 'Libyan foot', horse: 'Numidian horse', light: 'Balearic slingers', beasts: 'Elephants' }, say: 'Three armies, and all of them ten days from New Carthage.' },
  ],
  places: {
    emporiae: { name: 'Emporiae', at: [3.12, 42.13], rank: 'open', worth: 1, ground: 'plain', of: 0, port: true, tag: 'r' },
    tarraco: { name: 'Tarraco', at: [1.25, 41.12], rank: 'seat', worth: 3, ground: 'plain', of: 0, port: true, tag: 'r' },
    dertosa: { name: 'Dertosa', at: [0.52, 40.81], rank: 'open', worth: 2, ground: 'river', of: 1, tag: 'l' },
    edeta: { name: 'Edeta', at: [-0.6, 39.63], rank: 'open', worth: 2, ground: 'hills', of: 2, folk: 'The Edetani', sends: ['horse', 'Spanish horse'], look: 'tribes', style: 'host', tag: 'l' },
    castulo: { name: 'Castulo', at: [-3.62, 38.03], rank: 'walls', worth: 2, ground: 'hills', of: 1, feeds: 1, tag: 't', gives: 'mines' },
    carthago_nova: { name: 'New Carthage', at: [-0.98, 37.6], rank: 'seat', worth: 3, ground: 'plain', of: 1, port: true, tag: 'r', men: 2 },
  },
  roads: [['emporiae', 'tarraco'], ['tarraco', 'dertosa'], ['dertosa', 'edeta'], ['edeta', 'carthago_nova'], ['edeta', 'castulo'], ['castulo', 'carthago_nova']],
  lanes: [['tarraco', 'carthago_nova']],
  bare: [[-2, 42.6], [-3.5, 40.6], [0.6, 42.4], [-6, 38], [-4.6, 36.6], [-0.9, 41.6], [2.4, 44.4], [5.4, 43.8], [9.1, 42.1], [9, 40], [2.9, 39.6], [-0.6, 35.6], [3.4, 36.6], [7.4, 36.8]],
};
