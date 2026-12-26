import { c, type War } from './shape';

export const MITHRIDATES: War = {
  id: 'mithridates', name: 'Rome and Mithridates', year: -87, season: 0, of: 24, frame: [18.2, 34.6, 40.6, 44.2], age: 'manipular', weaker: 0, third: 'Rhodes, Bithynia, Galatia, Cappadocia and Boeotia',
  sides: [
    { name: 'Rome', people: 'Roman', colour: '#a3301f', dark: '#c4442f', look: 'romans', style: 'romans', silver: 14, ships: 3, general: c('Cornelius Sulla', 'walls'),
      chiefs: [c('Bruttius Sura', 'march'), c('Lucius Lucullus', 'store'), c('Licinius Murena', 'foot'), c('Lucius Hortensius', 'horse'), c('Servius Galba', 'foot'), c('Flavius Fimbria', 'voice', -86)],
      armies: [{ at: 'dyrrachium', chief: 'Cornelius Sulla', units: [['guard', 2], ['foot', 4], ['horse', 1]] }, { at: 'thessalonica', or: 'delphi', chief: 'Bruttius Sura', units: [['guard', 1], ['foot', 4], ['light', 1], ['horse', 1]] }],
      units: { foot: 'Legionaries', guard: 'Veterans of the Social War', horse: 'Thracian horse', light: 'Slingers' }, say: 'Five legions, an empty chest, and all Asia lost.' },
    { name: 'Pontus', people: 'Pontic', colour: '#6d5614', dark: '#c9a052', look: 'pikes', style: 'pikes', silver: 14, ships: 3, general: c('Mithridates', 'store'),
      chiefs: [c('Archelaus', 'walls'), c('Neoptolemus', 'horse'), c('Arcathias', 'march'), c('Taxiles', 'foot', -87), c('Dorylaus', 'horse', -86), c('Metrophanes', 'voice')],
      armies: [{ at: 'pergamum', or: 'ephesus', chief: 'Mithridates', units: [['foot', 4], ['horse', 2]] }, { at: 'athenae', chief: 'Archelaus', units: [['foot', 3], ['light', 1], ['horse', 1]] }],
      units: { foot: 'The phalanx', guard: 'Bronze Shields', horse: 'Armenian horse', light: 'Archers of the steppe' }, say: 'Asia, the sea and its gold, against better soldiers.' },
  ],
  places: {
    dyrrachium: { name: 'Dyrrachium', at: [19.45, 41.32], rank: 'seat', worth: 3, ground: 'hills', of: 0, port: true, tag: 'r' },
    thessalonica: { name: 'Thessalonica', at: [22.94, 40.64], rank: 'walls', worth: 2, ground: 'plain', of: 0, port: true, tag: 't' },
    delphi: { name: 'Delphi', at: [22.5, 38.48], rank: 'open', worth: 1, ground: 'hills', of: 0, tag: 'l' },
    // Corinth lay in ruins from 146 to 44 BC; its land and its games had gone to Sicyon (Strabo 8.6.23)
    corinthus: { name: 'Sicyon', at: [22.5, 37.85], rank: 'open', worth: 1, ground: 'hills', of: 0, port: true, tag: 'l' },
    chaeronea: { name: 'Chaeronea', at: [23.1, 39.0], rank: 'open', worth: 1, ground: 'plain', of: 2, folk: 'Boeotia', sends: ['foot', 'Theban foot'], look: 'pikes', style: 'pikes', tag: 'r' },
    athenae: { name: 'Athens', at: [23.73, 37.98], rank: 'walls', worth: 2, ground: 'hills', of: 1, port: true, feeds: 1, tag: 'r' },
    byzantium: { name: 'Byzantium', at: [28.95, 41.02], rank: 'walls', worth: 2, ground: 'hills', of: 0, port: true, tag: 't', gives: 'corn' },
    pergamum: { name: 'Pergamum', at: [27.18, 39.13], rank: 'walls', worth: 3, ground: 'hills', of: 1, port: true, tag: 'r', gives: 'arms' },
    ephesus: { name: 'Ephesus', at: [27.34, 37.94], rank: 'open', worth: 2, ground: 'hills', of: 1, port: true, tag: 'r' },
    nicomedia: { name: 'Nicomedia', at: [29.92, 40.6], rank: 'open', worth: 1, ground: 'hills', of: 2, port: true, folk: 'Bithynia', sends: ['horse', 'Bithynian horse'], look: 'pikes', style: 'pikes', tag: 'r' },
    rhodus: { name: 'Rhodes', at: [28.22, 36.44], rank: 'walls', worth: 2, ground: 'hills', of: 2, port: true, folk: 'Rhodes', sends: ['light', 'Rhodian slingers'], look: 'pikes', style: 'pikes', tag: 'l', gives: 'docks' },
    ancyra: { name: 'Ancyra', at: [32.86, 39.93], rank: 'open', worth: 1, ground: 'hills', of: 2, folk: 'The Galatians', sends: ['foot', 'Galatian swordsmen'], look: 'tribes', style: 'host', tag: 'b', gives: 'recruits' },
    // Cappadocia: he had put a son of his own upon its throne (Appian, Mithr. 15)
    mazaca: { name: 'Mazaca', at: [35.48, 38.72], rank: 'open', worth: 1, ground: 'plain', of: 1, tag: 'b', gives: 'stud' },
    sinope: { name: 'Sinope', at: [35.15, 42.03], rank: 'seat', worth: 3, ground: 'hills', of: 1, port: true, tag: 'l' },
    amaseia: { name: 'Amaseia', at: [35.83, 40.65], rank: 'walls', worth: 2, ground: 'hills', of: 1, tag: 'r' },
  },
  roads: [['dyrrachium', 'thessalonica'], ['dyrrachium', 'delphi'], ['thessalonica', 'chaeronea'], ['delphi', 'chaeronea'], ['chaeronea', 'athenae'], ['athenae', 'corinthus'], ['corinthus', 'delphi'], ['thessalonica', 'byzantium'], ['pergamum', 'ephesus'], ['pergamum', 'nicomedia'], ['nicomedia', 'ancyra'], ['ancyra', 'amaseia'], ['ancyra', 'mazaca'], ['mazaca', 'amaseia'], ['amaseia', 'sinope'], ['ephesus', 'ancyra'], ['nicomedia', 'sinope']],
  lanes: [['athenae', 'pergamum'], ['ephesus', 'rhodus'], ['byzantium', 'nicomedia'], ['byzantium', 'sinope'], ['corinthus', 'ephesus'], ['thessalonica', 'pergamum']],
  bare: [[21, 43.6], [25, 43.8], [32, 45], [30, 34.2], [35.5, 36.5], [41, 41], [40.5, 38], [24.5, 35.2], [31.5, 37.4], [38, 44.6]],
};
