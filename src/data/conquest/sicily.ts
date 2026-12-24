import { c, type War } from './shape';

// The first war with Carthage, from the year of Duilius, his raven and Mylae. Polybius 1.20-39: ships from the Greek towns of
// the south, Gnaeus Scipio taken at Lipara (260), Corsica and Aleria (259), Melite (257), Ecnomus and Aspis (256).
export const SICILY: War = {
  id: 'sicily', name: 'The war for Sicily', year: -260, season: 0, of: 24, frame: [7.5, 35.3, 18.1, 42.7], age: 'manipular', weaker: 0, third: 'Hiero of Syracuse and the Numidians',
  sides: [
    { name: 'Rome', people: 'Roman', colour: '#a3301f', dark: '#c4442f', look: 'romans', style: 'romans', silver: 12, ships: 5, general: c('Gaius Duilius', 'voice'),
      chiefs: [c('Gnaeus Scipio Asina', 'march'), c('Lucius Scipio', 'walls', -259), c('Aquillius Florus', 'foot', -259), c('Atilius Calatinus', 'walls', -258), c('Atilius Regulus', 'foot', -256), c('Manlius Vulso', 'store', -256)],
      armies: [{ at: 'messana', or: 'agrigentum', chief: 'Gaius Duilius', units: [['guard', 1], ['foot', 4], ['horse', 1]] }, { at: 'neapolis', or: 'tarentum', chief: 'Gnaeus Scipio Asina', units: [['foot', 3], ['light', 1]] }],
      units: { foot: 'Legionaries', guard: 'Triarii', horse: 'Roman horse', light: 'Javelin men' }, say: 'The raven boards at sea, but winter storms sink Roman ships.' },
    { name: 'Carthage', people: 'Punic', colour: '#5c3f86', dark: '#9d7fd0', look: 'punic', style: 'punic', silver: 6, ships: 4, general: c('Hamilcar', 'store'),
      chiefs: [c('Hannibal, son of Gisco', 'march'), c('Boodes', 'march'), c('Hanno', 'horse'), c('Bostar', 'foot', -256), c('Hasdrubal, son of Hanno', 'horse', -256), c('Xanthippus the Spartan', 'voice', -255)],
      armies: [{ at: 'panormus', or: 'lilybaeum', chief: 'Hamilcar', units: [['guard', 1], ['foot', 4], ['horse', 1]] }, { at: 'carales', or: 'carthago', chief: 'Hanno', units: [['foot', 3], ['beasts', 1]] }],
      units: { foot: 'Gauls and Ligurians', guard: 'Libyan foot', horse: 'Numidian horse', light: 'Balearic slingers', beasts: 'Elephants' }, say: 'Old seamen and hired swords, and three islands to feed.' },
  ],
  places: {
    roma: { name: 'Roma', at: [12.48, 41.9], rank: 'seat', worth: 3, ground: 'plain', of: 0, port: true, tag: 'r' },
    neapolis: { name: 'Neapolis', at: [14.25, 40.85], rank: 'walls', worth: 2, ground: 'plain', of: 0, port: true, gives: 'docks', tag: 'r' },
    tarentum: { name: 'Tarentum', at: [17.24, 40.47], rank: 'walls', worth: 2, ground: 'plain', of: 0, port: true, tag: 'b' },
    messana: { name: 'Messana', at: [15.55, 38.19], rank: 'walls', worth: 1, ground: 'hills', of: 0, port: true, tag: 'r' },
    agrigentum: { name: 'Agrigentum', at: [13.59, 37.31], rank: 'walls', worth: 2, ground: 'hills', of: 0, port: true, tag: 'b' },
    syracusae: { name: 'Syracusae', at: [15.29, 37.06], rank: 'walls', worth: 2, ground: 'hills', of: 2, port: true, folk: 'Hiero of Syracuse', sends: ['light', 'Hiero\'s archers'], look: 'pikes', style: 'pikes', gives: 'corn', tag: 'r' },
    lipara: { name: 'Lipara', at: [14.95, 38.47], rank: 'open', worth: 1, ground: 'hills', of: 1, port: true, tag: 't' },
    panormus: { name: 'Panormus', at: [13.36, 38.12], rank: 'walls', worth: 2, ground: 'plain', of: 1, port: true, tag: 't' },
    lilybaeum: { name: 'Lilybaeum', at: [12.44, 37.8], rank: 'walls', worth: 2, ground: 'plain', of: 1, port: true, tag: 'l' },
    melite: { name: 'Melite', at: [14.4, 35.89], rank: 'open', worth: 1, ground: 'hills', of: 1, port: true, tag: 'r' },
    aleria: { name: 'Aleria', at: [9.51, 42.11], rank: 'open', worth: 1, ground: 'hills', of: 1, port: true, tag: 'l' },
    carales: { name: 'Carales', at: [9.11, 39.22], rank: 'walls', worth: 1, ground: 'hills', of: 1, port: true, gives: 'mines', tag: 'b' },
    carthago: { name: 'Carthago', at: [10.32, 36.85], rank: 'seat', worth: 3, ground: 'plain', of: 1, port: true, gives: 'docks', tag: 't' },
    aspis: { name: 'Aspis', at: [11.1, 36.85], rank: 'open', worth: 2, ground: 'plain', of: 1, port: true, tag: 'r' },
    sicca: { name: 'Sicca', at: [8.71, 36.17], rank: 'open', worth: 1, ground: 'hills', of: 2, dry: true, folk: 'The Numidians', sends: ['horse', 'Numidian horse'], look: 'riders', style: 'riders', gives: 'stud', tag: 'b' },
  },
  roads: [['roma', 'neapolis'], ['neapolis', 'tarentum'], ['messana', 'syracusae'], ['syracusae', 'agrigentum'], ['agrigentum', 'lilybaeum'], ['lilybaeum', 'panormus'], ['panormus', 'messana'], ['agrigentum', 'panormus'], ['carthago', 'aspis'], ['carthago', 'sicca']],
  lanes: [['neapolis', 'messana'], ['neapolis', 'lipara'], ['lipara', 'messana'], ['lipara', 'panormus'], ['roma', 'aleria'], ['aleria', 'carales'], ['carales', 'carthago'], ['lilybaeum', 'carthago'], ['aspis', 'melite'], ['melite', 'syracusae'], ['melite', 'agrigentum'], ['tarentum', 'syracusae'], ['lilybaeum', 'aspis']],
  bare: [[12.5, 44.2], [8.6, 44.6], [5.2, 43.8], [1.4, 41.6], [15.5, 43.6], [19.2, 42], [19, 39.6], [16.4, 39.4], [6.8, 35], [9.5, 34.6], [9.3, 40.6]],
};
