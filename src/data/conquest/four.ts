import { c, type War } from './shape';

// AD 69 from the summer: Otho is dead, Vitellius is in Rome, and the legions of the East and the Danube have sworn to
// Vespasian. A turn is three weeks. Tacitus, Histories 2.74-101 and 3; Bassus and the fleet of Ravenna, Caecina at Hostilia.
export const FOUR: War = {
  id: 'four', name: 'The four emperors', year: 69, season: 1, of: 16, pace: 16, frame: [3, 40.2, 30.4, 52], age: 'cohort', weaker: 0, third: 'Dalmatia, southern Gaul and the Batavians',
  sides: [
    { name: 'Vespasian', people: 'Vespasian\'s', colour: '#27466f', dark: '#8eabd6', look: 'romans', style: 'romans', silver: 12, ships: 2, general: c('Antonius Primus', 'march'),
      chiefs: [c('Licinius Mucianus', 'store'), c('Arrius Varus', 'horse'), c('Cornelius Fuscus', 'voice'), c('Vipstanus Messalla', 'foot'), c('Dillius Aponianus', 'walls'), c('Aponius Saturninus', 'foot')],
      armies: [{ at: 'poetovio', chief: 'Antonius Primus', units: [['foot', 4], ['horse', 2]] }, { at: 'byzantium', chief: 'Licinius Mucianus', units: [['guard', 1], ['foot', 3], ['light', 1]] }, { at: 'novae', chief: 'Aponius Saturninus', units: [['foot', 3]] }],
      units: { foot: 'Legionaries', guard: 'The Third Gallica', horse: 'Danube horse', light: 'Archers' }, say: 'The Danube marches first. Mucianus and the East come after.' },
    { name: 'Vitellius', people: 'Vitellian', colour: '#a3301f', dark: '#c4442f', look: 'romans', style: 'romans', silver: 3, ships: 3, general: c('Fabius Valens', 'foot'),
      chiefs: [c('Caecina Alienus', 'horse'), c('Alfenus Varus', 'foot'), c('Lucius Vitellius', 'walls'), c('Fabius Fabullus', 'voice'), c('Julius Priscus', 'store'), c('Dillius Vocula', 'march')],
      armies: [{ at: 'cremona', chief: 'Caecina Alienus', units: [['guard', 1], ['foot', 3], ['horse', 1]] }, { at: 'roma', or: 'mogontiacum', chief: 'Fabius Valens', units: [['guard', 1], ['foot', 3]] }],
      units: { foot: 'Legionaries', guard: 'The Rapax', horse: 'Gallic horse', light: 'German javelins' }, say: 'Rome, the Rhine and the best soldiers, grown soft in the city.' },
  ],
  places: {
    byzantium: { name: 'Byzantium', at: [28.95, 41.02], rank: 'seat', worth: 3, ground: 'hills', of: 0, port: true, tag: 'l' },
    novae: { name: 'Novae', at: [25.39, 43.61], rank: 'walls', worth: 1, ground: 'river', of: 0, tag: 't' },
    sirmium: { name: 'Sirmium', at: [19.61, 44.97], rank: 'open', worth: 2, ground: 'river', of: 0, tag: 'r' },
    poetovio: { name: 'Poetovio', at: [15.87, 46.42], rank: 'open', worth: 2, ground: 'river', of: 0, feeds: 0, tag: 'r' },
    carnuntum: { name: 'Carnuntum', at: [16.86, 48.11], rank: 'walls', worth: 1, ground: 'river', of: 0, tag: 'r' },
    salonae: { name: 'Salonae', at: [16.48, 43.54], rank: 'open', worth: 1, ground: 'hills', of: 2, port: true, folk: 'The Dalmatian legion', sends: ['foot', 'The Eleventh Claudia'], look: 'romans', style: 'romans', gives: 'mines', tag: 'r' },
    aquileia: { name: 'Aquileia', at: [13.37, 45.77], rank: 'open', worth: 1, ground: 'river', of: 1, port: true, tag: 't' },
    cremona: { name: 'Cremona', at: [10.02, 45.13], rank: 'walls', worth: 2, ground: 'plain', of: 1, tag: 'l' },
    ravenna: { name: 'Ravenna', at: [12.2, 44.42], rank: 'open', worth: 1, ground: 'river', of: 1, port: true, gives: 'docks', tag: 'r' },
    roma: { name: 'Roma', at: [12.48, 41.9], rank: 'seat', worth: 3, ground: 'plain', of: 1, port: true, tag: 'l' },
    capua: { name: 'Capua', at: [14.21, 41.1], rank: 'open', worth: 1, ground: 'plain', of: 1, port: true, gives: 'corn', tag: 'r' },
    lugdunum: { name: 'Lugdunum', at: [4.83, 45.76], rank: 'open', worth: 2, ground: 'river', of: 1, tag: 'r' },
    forum_iulii: { name: 'Forum Julii', at: [6.74, 43.43], rank: 'open', worth: 1, ground: 'hills', of: 2, port: true, folk: 'Southern Gaul', sends: ['foot', 'Old praetorians'], look: 'romans', style: 'romans', tag: 'b' },
    augusta: { name: 'Augusta Vindelicum', at: [10.9, 48.37], rank: 'open', worth: 1, ground: 'river', of: 1, tag: 'r' },
    mogontiacum: { name: 'Mogontiacum', at: [8.27, 50.0], rank: 'walls', worth: 2, ground: 'river', of: 1, gives: 'arms', tag: 'r' },
    vetera: { name: 'The Batavians', at: [6.45, 51.66], rank: 'open', worth: 1, ground: 'river', of: 2, folk: 'Civilis and the Batavians', sends: ['horse', 'Batavian horse'], look: 'tribes', style: 'host', gives: 'recruits', tag: 'r' },
  },
  roads: [['byzantium', 'novae'], ['byzantium', 'sirmium'], ['novae', 'sirmium'], ['sirmium', 'poetovio'], ['sirmium', 'salonae'], ['sirmium', 'carnuntum'], ['carnuntum', 'poetovio'], ['carnuntum', 'augusta'], ['poetovio', 'aquileia'], ['salonae', 'aquileia'], ['aquileia', 'ravenna'], ['aquileia', 'cremona'], ['cremona', 'ravenna'], ['cremona', 'augusta'], ['cremona', 'lugdunum'], ['cremona', 'forum_iulii'], ['forum_iulii', 'lugdunum'], ['ravenna', 'roma'], ['cremona', 'roma'], ['roma', 'capua'], ['lugdunum', 'mogontiacum'], ['mogontiacum', 'augusta'], ['mogontiacum', 'vetera'], ['lugdunum', 'vetera']],
  lanes: [['salonae', 'ravenna'], ['roma', 'forum_iulii'], ['salonae', 'capua']],
  bare: [[-1, 47], [1.4, 43.6], [2.4, 49.6], [13, 51.5], [18.6, 50.6], [21.5, 47.6], [26, 46.6], [30.5, 45], [22, 41], [32, 39.6], [23, 38], [9, 41], [1, 52.4]],
};
