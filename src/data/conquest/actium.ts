import { c, type War } from './shape';

// The last war of the Republic, from the summer of 32 BC. Plutarch, Antony 56-77; Dio 50 and 51: Agrippa takes Methone, the
// Greek ports are cut off, the kings and the senators go over one after another, and Egypt pays for it all.
export const ACTIUM: War = {
  id: 'actium', name: 'Antony and Cleopatra', year: -32, season: 1, of: 20, frame: [10.8, 30.2, 37.2, 45.2], age: 'cohort', weaker: 0, third: 'Epirus, Cyrene, Galatia and Judaea',
  sides: [
    { name: 'Octavian', people: 'Octavian\'s', colour: '#27466f', dark: '#8eabd6', look: 'romans', style: 'romans', silver: 18, ships: 6, general: c('Octavian', 'voice'),
      chiefs: [c('Marcus Agrippa', 'march'), c('Statilius Taurus', 'foot'), c('Lucius Arruntius', 'horse'), c('Marcus Titius', 'walls'), c('Valerius Messalla', 'horse', -31), c('Cornelius Gallus', 'store', -30)],
      armies: [{ at: 'brundisium', chief: 'Octavian', units: [['guard', 1], ['foot', 4], ['horse', 1]] }, { at: 'messana', chief: 'Marcus Agrippa', units: [['foot', 4], ['light', 1]] }],
      units: { foot: 'Legionaries', guard: 'Praetorians', horse: 'Gallic horse', light: 'Slingers' }, say: 'Fewer lands, all Italy sworn, and Agrippa\'s better odds at sea.' },
    { name: 'Antony', people: 'Antony\'s', colour: '#6d5614', dark: '#c9a052', look: 'romans', style: 'romans', silver: 4, ships: 6, general: c('Mark Antony', 'horse'),
      chiefs: [c('Canidius Crassus', 'foot'), c('Gaius Sosius', 'walls'), c('Domitius Ahenobarbus', 'voice'), c('Gellius Publicola', 'march'), c('Quintus Dellius', 'store')],
      armies: [{ at: 'athenae', or: 'actium', chief: 'Mark Antony', units: [['guard', 1], ['foot', 3], ['horse', 2]] }, { at: 'ephesus', chief: 'Canidius Crassus', units: [['foot', 3], ['light', 1]] }],
      units: { foot: 'Legionaries', guard: 'Veterans of Philippi', horse: 'The kings\' horse', light: 'Archers of the East' }, say: 'Egypt\'s gold, the kings of the East, and Romans who count victories.' },
  ],
  places: {
    roma: { name: 'Roma', at: [12.48, 41.9], rank: 'seat', worth: 3, ground: 'plain', of: 0, port: true, gives: 'recruits', tag: 'r' },
    ravenna: { name: 'Ravenna', at: [12.2, 44.42], rank: 'open', worth: 2, ground: 'river', of: 0, port: true, tag: 'r' },
    brundisium: { name: 'Brundisium', at: [17.94, 40.63], rank: 'walls', worth: 2, ground: 'plain', of: 0, port: true, gives: 'docks', tag: 'b' },
    messana: { name: 'Messana', at: [15.55, 38.19], rank: 'walls', worth: 2, ground: 'hills', of: 0, port: true, tag: 'l' },
    salonae: { name: 'Salonae', at: [16.48, 43.54], rank: 'open', worth: 1, ground: 'hills', of: 0, port: true, tag: 'r' },
    dyrrachium: { name: 'Dyrrachium', at: [19.45, 41.32], rank: 'open', worth: 1, ground: 'hills', of: 2, port: true, folk: 'The towns of Epirus', sends: ['light', 'Epirot javelins'], look: 'hillmen', style: 'hillmen', tag: 'r' },
    actium: { name: 'Actium', at: [20.75, 38.95], rank: 'walls', worth: 1, ground: 'plain', of: 1, port: true, tag: 'l' },
    methone: { name: 'Methone', at: [21.7, 36.82], rank: 'walls', worth: 1, ground: 'hills', of: 1, port: true, tag: 'b' },
    athenae: { name: 'Athenae', at: [23.73, 37.98], rank: 'open', worth: 2, ground: 'hills', of: 1, port: true, tag: 'r' },
    thessalonica: { name: 'Thessalonica', at: [22.94, 40.64], rank: 'open', worth: 2, ground: 'plain', of: 1, port: true, gives: 'recruits', tag: 'r' },
    ephesus: { name: 'Ephesus', at: [27.34, 37.94], rank: 'open', worth: 2, ground: 'hills', of: 1, port: true, tag: 'r' },
    ancyra: { name: 'Ancyra', at: [32.86, 39.93], rank: 'open', worth: 1, ground: 'hills', of: 2, folk: 'Amyntas of Galatia', sends: ['horse', 'Galatian horse'], look: 'tribes', style: 'host', gives: 'stud', tag: 'b' },
    antiochia: { name: 'Antiochia', at: [36.16, 36.2], rank: 'walls', worth: 2, ground: 'river', of: 1, port: true, gives: 'archers', tag: 'l' },
    hierosolyma: { name: 'Hierosolyma', at: [35.23, 31.78], rank: 'walls', worth: 1, ground: 'hills', of: 2, dry: true, folk: 'Herod of Judaea', sends: ['foot', 'Herod\'s foot'], look: 'pikes', style: 'pikes', tag: 't' },
    alexandria: { name: 'Alexandria', at: [29.9, 31.2], rank: 'seat', worth: 3, ground: 'plain', of: 1, port: true, dry: true, gives: 'corn', tag: 't' },
    cyrene: { name: 'Cyrene', at: [21.86, 32.82], rank: 'open', worth: 1, ground: 'hills', of: 2, port: true, dry: true, folk: 'The legions of Cyrene', sends: ['foot', 'Legionaries of Cyrene'], look: 'romans', style: 'romans', tag: 't' },
  },
  roads: [['roma', 'brundisium'], ['roma', 'ravenna'], ['ravenna', 'salonae'], ['salonae', 'dyrrachium'], ['dyrrachium', 'actium'], ['dyrrachium', 'thessalonica'], ['actium', 'athenae'], ['actium', 'thessalonica'], ['athenae', 'thessalonica'], ['athenae', 'methone'], ['thessalonica', 'ephesus'], ['ephesus', 'ancyra'], ['ancyra', 'antiochia'], ['ephesus', 'antiochia'], ['antiochia', 'hierosolyma'], ['hierosolyma', 'alexandria'], ['alexandria', 'cyrene']],
  lanes: [['roma', 'messana'], ['messana', 'brundisium'], ['brundisium', 'dyrrachium'], ['brundisium', 'actium'], ['messana', 'methone'], ['messana', 'cyrene'], ['methone', 'cyrene'], ['athenae', 'ephesus'], ['ephesus', 'alexandria'], ['antiochia', 'alexandria'], ['methone', 'alexandria']],
  bare: [[14.4, 46.8], [9.4, 44], [20, 45.4], [26.5, 44], [27.5, 41.6], [34, 43.6], [39, 40.5], [39.5, 34], [33, 28.6], [24, 29], [15.5, 30.5], [9, 35], [8.5, 40], [31.6, 37.2]],
};
