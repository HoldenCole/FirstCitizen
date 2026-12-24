import { c, type War } from './shape';

// The war of Spartacus, from the autumn of 73 BC, when he had beaten the praetors under Vesuvius and Thurii was his, to the
// summer of 71. A turn is half a season. Plutarch, Crassus 8-11; Appian, Civil Wars 1.116-120; Sallust, Histories 3 and 4.
export const SPARTACUS: War = {
  id: 'spartacus', name: 'Spartacus', year: -73, season: 2, of: 16, pace: 8, frame: [8.6, 37.8, 18.9, 45.3], age: 'cohort', weaker: 1, third: 'the herdsmen of Lucania',
  sides: [
    { name: 'Rome', people: 'Roman', colour: '#a3301f', dark: '#c4442f', look: 'romans', style: 'romans', silver: 6, ships: 2, general: c('Marcus Crassus', 'foot', -72),
      chiefs: [c('Publius Varinius', 'store'), c('Gaius Toranius', 'march'), c('Quintus Arrius', 'horse'), c('Gellius Publicola', 'foot', -72), c('Lentulus Clodianus', 'voice', -72), c('Cassius Longinus', 'walls', -72), c('Marcus Lucullus', 'horse', -71), c('Tremellius Scrofa', 'march', -71)],
      armies: [{ at: 'capua', chief: 'Publius Varinius', units: [['foot', 4], ['horse', 1]] }, { at: 'venusia', or: 'brundisium', chief: 'Gaius Toranius', units: [['foot', 3], ['light', 1]] }],
      units: { foot: 'Legionaries', guard: 'Sulla\'s veterans', horse: 'Italian horse', light: 'Slingers' }, say: 'Destroy Spartacus and his army before the summer of 71 ends.' },
    { name: 'Spartacus', minor: 'A Thracian', people: 'rebel', colour: '#6d5614', dark: '#c9a052', look: 'slaves', style: 'slaves', silver: 5, ships: 0, general: c('Spartacus', 'voice'),
      chiefs: [c('Crixus', 'foot'), c('Gannicus', 'horse', -72), c('Castus', 'march', -72)],
      armies: [{ at: 'vesuvius', chief: 'Spartacus', units: [['guard', 2], ['foot', 3], ['light', 1]] }, { at: 'thurii', chief: 'Crixus', units: [['guard', 1], ['foot', 3]] }],
      units: { foot: 'Freed men', guard: 'Gladiators', horse: 'Herdsmen on horseback', light: 'Javelins' }, say: 'Live until the summer of 71 ends, or take Rome.' },
  ],
  places: {
    roma: { name: 'Roma', at: [12.48, 41.9], rank: 'seat', worth: 3, ground: 'plain', of: 0, port: true, tag: 'l' },
    capua: { name: 'Capua', at: [14.21, 41.1], rank: 'walls', worth: 2, ground: 'plain', of: 0, gives: 'arms', tag: 't' },
    vesuvius: { name: 'Vesuvius', at: [14.43, 40.82], rank: 'seat', worth: 1, ground: 'hills', of: 1, camp: true, tag: 'l' },
    venusia: { name: 'Venusia', at: [15.82, 40.96], rank: 'walls', worth: 1, ground: 'hills', of: 0, tag: 't' },
    sipontum: { name: 'Sipontum', at: [15.9, 41.6], rank: 'open', worth: 1, ground: 'hills', of: 0, port: true, gives: 'corn', tag: 'r' },
    lucania: { name: 'Lucania', at: [15.9, 40.3], rank: 'open', worth: 1, ground: 'forest', of: 2, folk: 'The herdsmen of Lucania', sends: ['horse', 'Lucanian herdsmen'], look: 'hillmen', style: 'hillmen', gives: 'stud', tag: 'l' },
    thurii: { name: 'Thurii', at: [16.49, 39.72], rank: 'open', worth: 1, ground: 'plain', of: 1, port: true, tag: 'r' },
    brundisium: { name: 'Brundisium', at: [17.94, 40.63], rank: 'walls', worth: 2, ground: 'plain', of: 0, port: true, tag: 'r' },
    rhegium: { name: 'Rhegium', at: [15.65, 38.11], rank: 'walls', worth: 1, ground: 'hills', of: 0, port: true, tag: 'r' },
    asculum: { name: 'Asculum', at: [13.58, 42.85], rank: 'open', worth: 1, ground: 'hills', of: 0, tag: 'r' },
    arretium: { name: 'Arretium', at: [11.88, 43.46], rank: 'open', worth: 1, ground: 'hills', of: 0, tag: 'l' },
    ariminum: { name: 'Ariminum', at: [12.57, 44.06], rank: 'open', worth: 1, ground: 'river', of: 0, port: true, tag: 'r' },
    mutina: { name: 'Mutina', at: [10.93, 44.65], rank: 'walls', worth: 2, ground: 'plain', of: 0, tag: 't' },
    placentia: { name: 'Placentia', at: [9.7, 45.05], rank: 'open', worth: 1, ground: 'river', of: 0, gives: 'recruits', tag: 'b' },
  },
  roads: [['roma', 'capua'], ['capua', 'vesuvius'], ['capua', 'venusia'], ['vesuvius', 'lucania'], ['venusia', 'lucania'], ['venusia', 'sipontum'], ['venusia', 'brundisium'], ['lucania', 'thurii'], ['thurii', 'brundisium'], ['thurii', 'rhegium'], ['sipontum', 'asculum'], ['roma', 'asculum'], ['roma', 'arretium'], ['roma', 'ariminum'], ['asculum', 'ariminum'], ['arretium', 'mutina'], ['ariminum', 'mutina'], ['mutina', 'placentia'], ['capua', 'sipontum']],
  lanes: [['roma', 'rhegium'], ['brundisium', 'sipontum'], ['ariminum', 'sipontum']],
  bare: [[12, 46.6], [14, 45.3], [15.2, 37.8], [7.2, 44.6], [15.6, 45], [18, 43.2], [20, 40.6], [14, 37.4], [9, 42], [9, 40], [8, 46.6]],
};
