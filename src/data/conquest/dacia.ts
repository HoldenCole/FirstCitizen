import { c, type War } from './shape';

// Trajan's Dacian wars, AD 101 to 106. Trajan's one line on them, "then we went on to Berzobim, then to Aizi" (Priscian), the
// battle at Tapae, the winter raid over the ice into Moesia, the bridges (Dio 68.6-14), and the relief of his column.
export const DACIA: War = {
  id: 'dacia', name: 'Trajan in Dacia', year: 101, season: 0, of: 24, frame: [19.2, 42.9, 29.5, 47], age: 'cohort', weaker: 1, third: 'the Iazyges and the Roxolani',
  sides: [
    { name: 'Trajan', people: 'Roman', colour: '#a3301f', dark: '#c4442f', look: 'romans', style: 'romans', silver: 12, ships: 0, general: c('Trajan', 'voice'),
      chiefs: [c('Laberius Maximus', 'foot'), c('Lusius Quietus', 'horse'), c('Licinius Sura', 'march'), c('Claudius Livianus', 'foot'), c('Sosius Senecio', 'store'), c('Pompeius Longinus', 'walls'), c('Hadrian', 'march', 105)],
      armies: [{ at: 'viminacium', chief: 'Trajan', units: [['guard', 1], ['foot', 4], ['horse', 1], ['light', 1]] }, { at: 'novae', or: 'oescus', chief: 'Laberius Maximus', units: [['foot', 4], ['horse', 1]] }, { at: 'ratiaria', chief: 'Claudius Livianus', units: [['guard', 1], ['foot', 3]] }],
      units: { foot: 'Legionaries', guard: 'Praetorians', horse: 'Moorish horse', light: 'Syrian archers' }, say: 'Build a bridge, climb to the passes, and mind your own bank.' },
    { name: 'Decebalus', minor: 'A Dacian noble', people: 'Dacian', colour: '#1c5a68', dark: '#6bb6c6', look: 'dacians', style: 'host', silver: 4, ships: 0, general: c('Decebalus', 'walls'),
      chiefs: [c('Susagus', 'march'), c('Diegis', 'foot'), c('Bicilis', 'store')],
      armies: [{ at: 'tapae', or: 'sarmizegetusa', chief: 'Decebalus', units: [['guard', 1], ['foot', 3], ['light', 1]] }, { at: 'buridava', or: 'piroboridava', chief: 'Susagus', units: [['foot', 3]] }],
      units: { foot: 'Dacian foot', guard: 'Falx men', horse: 'Sarmatian lancers', light: 'Dacian archers' }, say: 'Mountains and forts. In winter the whole river is a road.' },
  ],
  places: {
    viminacium: { name: 'Viminacium', at: [21.22, 44.74], rank: 'seat', worth: 3, ground: 'river', of: 0, tag: 'l' },
    naissus: { name: 'Naissus', at: [21.9, 43.32], rank: 'open', worth: 1, ground: 'hills', of: 0, tag: 'b' },
    ratiaria: { name: 'Ratiaria', at: [22.9, 43.82], rank: 'open', worth: 1, ground: 'river', of: 0, gives: 'arms', tag: 'r' },
    oescus: { name: 'Oescus', at: [24.46, 43.72], rank: 'walls', worth: 2, ground: 'river', of: 0, tag: 'b' },
    novae: { name: 'Novae', at: [25.39, 43.61], rank: 'walls', worth: 2, ground: 'river', of: 0, tag: 'b' },
    durostorum: { name: 'Durostorum', at: [27.26, 44.12], rank: 'walls', worth: 1, ground: 'river', of: 0, tag: 'b' },
    tomi: { name: 'Tomi', at: [28.66, 44.17], rank: 'open', worth: 2, ground: 'plain', of: 0, gives: 'corn', tag: 'b' },
    drobeta: { name: 'Drobeta', at: [22.66, 44.63], rank: 'open', worth: 1, ground: 'river', of: 1, tag: 'r' },
    berzobis: { name: 'Berzobis', at: [21.63, 45.42], rank: 'open', worth: 1, ground: 'forest', of: 1, tag: 'l' },
    tapae: { name: 'Tapae', at: [22.73, 45.5], rank: 'walls', worth: 1, ground: 'forest', of: 1, tag: 't' },
    sarmizegetusa: { name: 'Sarmizegetusa', at: [23.31, 45.62], rank: 'seat', worth: 3, ground: 'hills', of: 1, gives: 'engineers', tag: 'r' },
    apulum: { name: 'Apulum', at: [23.57, 46.07], rank: 'walls', worth: 2, ground: 'hills', of: 1, gives: 'mines', tag: 't' },
    buridava: { name: 'Buridava', at: [24.3, 45.08], rank: 'walls', worth: 1, ground: 'hills', of: 1, tag: 'r' },
    piroboridava: { name: 'Piroboridava', at: [27.2, 45.95], rank: 'open', worth: 1, ground: 'river', of: 1, tag: 't' },
    iazyges: { name: 'The Iazyges', at: [20.2, 46.3], rank: 'open', worth: 1, ground: 'plain', of: 2, folk: 'The Iazyges', sends: ['horse', 'Iazygian lancers'], look: 'mailed', style: 'riders', gives: 'stud', tag: 'b' },
    roxolani: { name: 'The Roxolani', at: [28.4, 45.7], rank: 'open', worth: 1, ground: 'plain', of: 2, folk: 'The Roxolani', sends: ['horse', 'Roxolan lancers'], look: 'mailed', style: 'riders', tag: 'b' },
  },
  roads: [['viminacium', 'naissus'], ['viminacium', 'ratiaria'], ['naissus', 'ratiaria'], ['ratiaria', 'oescus'], ['naissus', 'oescus'], ['oescus', 'novae'], ['novae', 'durostorum'], ['durostorum', 'tomi'], ['berzobis', 'tapae'], ['tapae', 'sarmizegetusa'], ['drobeta', 'tapae'], ['drobeta', 'berzobis'], ['drobeta', 'buridava'], ['buridava', 'apulum'], ['sarmizegetusa', 'apulum'], ['piroboridava', 'apulum'], ['piroboridava', 'buridava'], ['piroboridava', 'roxolani'], ['iazyges', 'berzobis'], ['iazyges', 'apulum'], ['viminacium', 'berzobis'], ['ratiaria', 'drobeta'], ['oescus', 'buridava'], ['durostorum', 'piroboridava'], ['tomi', 'roxolani'], ['viminacium', 'iazyges']],
  lanes: [],
  crossings: [['viminacium', 'berzobis'], ['ratiaria', 'drobeta'], ['oescus', 'buridava'], ['durostorum', 'piroboridava'], ['tomi', 'roxolani'], ['viminacium', 'iazyges']],
  bare: [[18, 44.5], [18.5, 47.8], [22.5, 47.9], [26, 47.8], [30.5, 47.2], [31, 44.5], [26.5, 42.2], [23.4, 42.3], [19.6, 43], [25.6, 46.6]],
};
