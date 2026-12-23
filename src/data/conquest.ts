// The wars of Conquest (R731): the military game beside the life. Each war is a map of real places joined by roads and sea
// lanes, two sides that can both be played, and one or more places that belong to neither and may be won over. The rules are
// in engine/conquest/; nothing here is ever read by a life.
import type { Style } from '../engine/acies';
import type { FoeLook } from '../engine/stage';
import type { Folk } from '../engine/stageField';

export type WarId = 'hannibal' | 'gaul' | 'pharsalus' | 'mithridates' | 'aurelian';
/** an open town falls to whoever marches in; walls must be stormed or starved; with the seat of a side the war is over */
export type Rank = 'open' | 'walls' | 'seat';
export type Field = 'plain' | 'hills' | 'river' | 'forest';
export interface Place { name: string; at: [number, number]; rank: Rank; worth: number; ground: Field; port?: true; dry?: true;
  /** whose it is when the war begins: a side, or nobody's */ of: 0 | 1 | 2;
  /** a side is fed from here as from its own seat */ feeds?: 0 | 1;
  /** where its name stands: left, right, above or below the town */ tag?: 'l' | 'r' | 't' | 'b';
  /** a place of neither side: whose people they are, what men it sends to whoever wins it over */ folk?: string; sends?: [Kind, string]; look?: FoeLook; style?: Style }
/** heavy foot, picked foot, horse, men who shoot, elephants */
export type Kind = 'foot' | 'guard' | 'horse' | 'light' | 'beasts';
/** What a man brings to an army he leads or serves in: better horse, better foot, less trouble with walls, a longer march, no hunger, a feared voice. */
export type Gift = 'horse' | 'foot' | 'walls' | 'march' | 'store' | 'voice';
export interface Chief { name: string; gift: Gift; /** not before this year */ from?: number }
export interface Start { at: string; /** he may begin here instead */ or?: string; chief: string; units: [Kind, number][] }
export interface Side { name: string; /** short, for the map */ people: string; colour: string; dark: string; look: FoeLook; folk?: Folk; style: Style; general: Chief; chiefs: Chief[]; armies: Start[]; silver: number; ships: number;
  units: Partial<Record<Kind, string>>; /** one line on the page of choosing */ say: string }
export interface War { id: WarId; name: string; year: number; /** the first season: 0 spring, 1 summer, 2 autumn, 3 winter */ season: number; of: number; frame: [number, number, number, number]; age: 'manipular' | 'cohort' | 'late'; sides: [Side, Side]; places: Record<string, Place>; roads: [string, string][]; lanes: [string, string][]; third: string; /** the side that has the harder war of it */ weaker: 0 | 1;
  /** country that nobody in this war holds: it stays bare on the map */ bare: [number, number][] }

const c = (name: string, gift: Gift, from?: number): Chief => ({ name, gift, ...(from !== undefined ? { from } : {}) });

const HANNIBAL: War = {
  id: 'hannibal', name: 'Hannibal\'s war', year: -218, season: 2, of: 24, frame: [-7.6, 35.2, 19.2, 46], age: 'manipular', weaker: 1, third: 'Syracuse and the Numidians',
  sides: [
    { name: 'Rome', people: 'Roman', colour: '#a3301f', dark: '#c4442f', look: 'romans', style: 'romans', silver: 6, ships: 3, general: c('Publius Scipio', 'foot'),
      chiefs: [c('Sempronius Longus', 'voice'), c('Marcellus', 'walls'), c('Fabius Maximus', 'store'), c('Claudius Nero', 'march'), c('Gnaeus Scipio', 'horse'), c('Livius Salinator', 'foot'), c('Gaius Laelius', 'horse', -210)],
      armies: [{ at: 'placentia', chief: 'Publius Scipio', units: [['foot', 4], ['horse', 1], ['light', 1]] }, { at: 'lilybaeum', or: 'capua', chief: 'Sempronius Longus', units: [['foot', 3], ['horse', 1]] }],
      units: { foot: 'Legionaries', guard: 'Triarii', horse: 'Roman horse', light: 'Velites' }, say: 'More towns, more silver, and Hannibal already over the Alps.' },
    { name: 'Carthage', people: 'Punic', colour: '#5c3f86', dark: '#9d7fd0', look: 'punic', style: 'punic', silver: 5, ships: 2, general: c('Hannibal', 'voice'),
      chiefs: [c('Hasdrubal Barca', 'march'), c('Maharbal', 'horse'), c('Mago Barca', 'foot'), c('Hanno', 'horse'), c('Himilco', 'walls'), c('Hasdrubal Gisco', 'store', -214)],
      armies: [{ at: 'taurini', chief: 'Hannibal', units: [['guard', 2], ['foot', 3], ['horse', 2], ['beasts', 1]] }, { at: 'carthago_nova', or: 'saguntum', chief: 'Hasdrubal Barca', units: [['foot', 2], ['horse', 1], ['light', 1]] }],
      units: { foot: 'Spaniards and Gauls', guard: 'Libyan foot', horse: 'Numidian horse', light: 'Balearic slingers', beasts: 'Elephants' }, say: 'Fewer towns, and the best army in the world.' },
  ],
  places: {
    roma: { name: 'Roma', at: [12.48, 41.9], rank: 'seat', worth: 3, ground: 'plain', of: 0, port: true, tag: 'l' },
    capua: { name: 'Capua', at: [14.25, 41.1], rank: 'walls', worth: 2, ground: 'plain', of: 0, tag: 'b' },
    cannae: { name: 'Cannae', at: [16.15, 41.3], rank: 'open', worth: 1, ground: 'plain', of: 0, tag: 't' },
    tarentum: { name: 'Tarentum', at: [17.24, 40.47], rank: 'walls', worth: 2, ground: 'plain', of: 0, port: true, tag: 'r' },
    arretium: { name: 'Arretium', at: [11.88, 43.46], rank: 'open', worth: 1, ground: 'hills', of: 0, tag: 'r' },
    placentia: { name: 'Placentia', at: [9.7, 45.05], rank: 'walls', worth: 1, ground: 'river', of: 0, tag: 't' },
    lilybaeum: { name: 'Lilybaeum', at: [12.44, 37.8], rank: 'walls', worth: 2, ground: 'plain', of: 0, port: true, tag: 't' },
    carales: { name: 'Carales', at: [9.11, 39.25], rank: 'open', worth: 1, ground: 'hills', of: 0, port: true, tag: 'r' },
    massilia: { name: 'Massilia', at: [5.37, 43.3], rank: 'walls', worth: 1, ground: 'hills', of: 0, port: true, tag: 't' },
    emporiae: { name: 'Emporiae', at: [3.1, 42.1], rank: 'open', worth: 1, ground: 'hills', of: 0, port: true, tag: 't' },
    taurini: { name: 'Taurini', at: [7.7, 45.05], rank: 'open', worth: 1, ground: 'hills', of: 1, feeds: 1, tag: 't' },
    saguntum: { name: 'Saguntum', at: [-0.28, 39.68], rank: 'walls', worth: 1, ground: 'hills', of: 1, port: true, tag: 'l' },
    carthago_nova: { name: 'New Carthage', at: [-0.98, 37.6], rank: 'walls', worth: 3, ground: 'hills', of: 1, port: true, feeds: 1, tag: 'l' },
    gades: { name: 'Gades', at: [-6.1, 36.6], rank: 'open', worth: 2, ground: 'plain', of: 1, port: true, tag: 'r' },
    carthago: { name: 'Carthago', at: [10.25, 36.8], rank: 'seat', worth: 3, ground: 'plain', of: 1, port: true, tag: 'b' },
    cirta: { name: 'Cirta', at: [6.6, 36.35], rank: 'open', worth: 1, ground: 'hills', of: 2, folk: 'The Numidians', sends: ['horse', 'Numidian horse'], look: 'riders', style: 'riders', dry: true, tag: 'b' },
    syracusae: { name: 'Syracusae', at: [15.2, 37.1], rank: 'walls', worth: 2, ground: 'hills', of: 2, port: true, folk: 'Syracuse', sends: ['light', 'Cretan archers'], look: 'pikes', style: 'pikes', tag: 'r' },
  },
  roads: [['roma', 'capua'], ['capua', 'cannae'], ['cannae', 'tarentum'], ['capua', 'tarentum'], ['roma', 'arretium'], ['arretium', 'placentia'], ['placentia', 'taurini'], ['taurini', 'massilia'], ['massilia', 'emporiae'], ['emporiae', 'saguntum'], ['saguntum', 'carthago_nova'], ['carthago_nova', 'gades'], ['lilybaeum', 'syracusae'], ['carthago', 'cirta'], ['roma', 'cannae']],
  lanes: [['lilybaeum', 'carthago'], ['carales', 'roma'], ['carales', 'carthago'], ['syracusae', 'tarentum'], ['massilia', 'roma'], ['carthago_nova', 'cirta'], ['lilybaeum', 'roma'], ['gades', 'cirta']],
  bare: [[8.5, 47.2], [13.5, 46.6], [15.5, 44.6], [19, 43.5], [20.5, 41], [2, 45.6], [-5, 43], [-6.5, 40.2], [-2.5, 41.6], [2.5, 34.6], [-3, 34.3], [12, 33.6], [9.1, 42.1]],
};

const GAUL: War = {
  id: 'gaul', name: 'Caesar in Gaul', year: -58, season: 0, of: 24, frame: [-5.2, 42.5, 9.4, 51], age: 'cohort', weaker: 1, third: 'the Aedui and the Remi',
  sides: [
    { name: 'Rome', people: 'Roman', colour: '#a3301f', dark: '#c4442f', look: 'romans', style: 'romans', silver: 6, ships: 1, general: c('Julius Caesar', 'march'),
      chiefs: [c('Labienus', 'horse'), c('Publius Crassus', 'horse'), c('Decimus Brutus', 'store', -56), c('Quintus Cicero', 'foot', -54), c('Gaius Trebonius', 'walls', -54), c('Gaius Fabius', 'foot', -54), c('Mark Antony', 'voice', -52)],
      armies: [{ at: 'genava', chief: 'Julius Caesar', units: [['guard', 1], ['foot', 3], ['light', 1], ['horse', 1]] }, { at: 'vienna', or: 'tolosa', chief: 'Labienus', units: [['foot', 2], ['horse', 1]] }],
      units: { foot: 'Legionaries', guard: 'The Tenth', horse: 'German horse', light: 'Cretan archers' }, say: 'Few legions, good ones, and all Gaul before them.' },
    { name: 'The Gauls', people: 'Gallic', colour: '#33643c', dark: '#6fa860', look: 'tribes', style: 'host', silver: 6, ships: 1, general: c('Divico', 'voice'),
      chiefs: [c('Boduognatus', 'foot'), c('Commius', 'horse'), c('Dumnorix', 'horse'), c('Viridovix', 'store', -56), c('Ambiorix', 'march', -54), c('Vercingetorix', 'walls', -52), c('Lucterius', 'march', -52)],
      armies: [{ at: 'vesontio', chief: 'Divico', units: [['foot', 5], ['horse', 1]] }, { at: 'nervii', or: 'lutetia', chief: 'Boduognatus', units: [['foot', 3], ['guard', 1]] }],
      units: { foot: 'The levy', guard: 'Sworn men', horse: 'Gallic horse', light: 'Archers' }, say: 'More men than Caesar, more towns, and less silver in the hand.' },
  ],
  places: {
    narbo: { name: 'Narbo', at: [3.0, 43.18], rank: 'seat', worth: 3, ground: 'plain', of: 0, port: true, tag: 'b' },
    tolosa: { name: 'Tolosa', at: [1.44, 43.6], rank: 'open', worth: 2, ground: 'plain', of: 0, tag: 'b' },
    vienna: { name: 'Vienna', at: [4.87, 45.52], rank: 'walls', worth: 2, ground: 'river', of: 0, tag: 'r' },
    genava: { name: 'Genava', at: [6.14, 46.2], rank: 'open', worth: 1, ground: 'river', of: 0, feeds: 0, tag: 'r' },
    bibracte: { name: 'Bibracte', at: [4.04, 46.92], rank: 'walls', worth: 2, ground: 'hills', of: 2, folk: 'The Aedui', sends: ['horse', 'Aeduan horse'], look: 'tribes', style: 'host', tag: 'b' },
    vesontio: { name: 'Vesontio', at: [6.03, 47.24], rank: 'walls', worth: 1, ground: 'river', of: 1, tag: 'r' },
    alesia: { name: 'Alesia', at: [4.5, 47.75], rank: 'walls', worth: 1, ground: 'hills', of: 1, tag: 'r' },
    gergovia: { name: 'Gergovia', at: [3.12, 45.71], rank: 'seat', worth: 3, ground: 'hills', of: 1, tag: 'l' },
    avaricum: { name: 'Avaricum', at: [2.4, 47.08], rank: 'walls', worth: 2, ground: 'river', of: 1, tag: 'l' },
    cenabum: { name: 'Cenabum', at: [1.9, 47.9], rank: 'open', worth: 2, ground: 'river', of: 1, tag: 'l' },
    lutetia: { name: 'Lutetia', at: [2.35, 48.86], rank: 'open', worth: 1, ground: 'river', of: 1, tag: 'l' },
    remi: { name: 'Durocortorum', at: [4.03, 49.26], rank: 'open', worth: 1, ground: 'plain', of: 2, folk: 'The Remi', sends: ['foot', 'Reman foot'], look: 'tribes', style: 'host', tag: 'r' },
    nervii: { name: 'The Nervii', at: [3.8, 50.4], rank: 'open', worth: 1, ground: 'forest', of: 1, feeds: 1, tag: 'r' },
    samarobriva: { name: 'Samarobriva', at: [2.3, 49.9], rank: 'open', worth: 1, ground: 'river', of: 1, tag: 'l' },
    veneti: { name: 'The Veneti', at: [-2.76, 47.66], rank: 'walls', worth: 1, ground: 'hills', of: 1, port: true, tag: 't' },
    burdigala: { name: 'Burdigala', at: [-0.57, 44.84], rank: 'open', worth: 1, ground: 'river', of: 1, port: true, tag: 'l' },
  },
  roads: [['narbo', 'tolosa'], ['narbo', 'vienna'], ['vienna', 'genava'], ['genava', 'vesontio'], ['vienna', 'gergovia'], ['tolosa', 'gergovia'], ['tolosa', 'burdigala'], ['vienna', 'bibracte'], ['bibracte', 'vesontio'], ['bibracte', 'alesia'], ['bibracte', 'gergovia'], ['bibracte', 'avaricum'], ['gergovia', 'avaricum'], ['avaricum', 'cenabum'], ['cenabum', 'lutetia'], ['alesia', 'remi'], ['vesontio', 'alesia'], ['lutetia', 'remi'], ['lutetia', 'samarobriva'], ['samarobriva', 'nervii'], ['remi', 'nervii'], ['cenabum', 'veneti'], ['burdigala', 'avaricum'], ['alesia', 'lutetia']],
  lanes: [['burdigala', 'veneti'], ['veneti', 'samarobriva']],
  bare: [[-3, 42], [0, 42], [8, 44], [9.5, 45.5], [8.5, 47.5], [7.5, 49.5], [6.8, 51.6], [-1, 51.8], [-4.5, 50.8]],
};

const PHARSALUS: War = {
  id: 'pharsalus', name: 'Caesar and Pompey', year: -49, season: 0, of: 24, frame: [-6.8, 30.2, 38.2, 46.6], age: 'cohort', weaker: 0, third: 'Egypt, Greece, Asia and Massilia',
  sides: [
    { name: 'Caesar', people: 'Caesar\'s', colour: '#a3301f', dark: '#c4442f', look: 'romans', style: 'romans', silver: 8, ships: 2, general: c('Julius Caesar', 'march'),
      chiefs: [c('Gaius Curio', 'voice'), c('Mark Antony', 'horse'), c('Gaius Trebonius', 'walls'), c('Decimus Brutus', 'store'), c('Domitius Calvinus', 'foot'), c('Publius Sulla', 'foot', -48)],
      armies: [{ at: 'roma', chief: 'Julius Caesar', units: [['guard', 3], ['foot', 2], ['horse', 1], ['light', 1]] }, { at: 'narbo', chief: 'Gaius Trebonius', units: [['guard', 1], ['foot', 3], ['horse', 1]] }, { at: 'brundisium', or: 'carales', chief: 'Gaius Curio', units: [['foot', 3]] }],
      units: { foot: 'Legionaries', guard: 'The Tenth', horse: 'Gallic horse', light: 'Archers' }, say: 'Veterans, speed, and no ships to speak of.' },
    { name: 'Pompey', people: 'Pompey\'s', colour: '#27466f', dark: '#8eabd6', look: 'romans', style: 'romans', silver: 6, ships: 4, general: c('Pompey the Great', 'store'),
      chiefs: [c('Lucius Afranius', 'foot'), c('Titus Labienus', 'horse'), c('Marcus Petreius', 'foot'), c('Metellus Scipio', 'voice'), c('Domitius Ahenobarbus', 'walls'), c('Attius Varus', 'march')],
      armies: [{ at: 'thessalonica', or: 'dyrrachium', chief: 'Pompey the Great', units: [['foot', 4], ['horse', 1], ['light', 1]] }, { at: 'ilerda', chief: 'Lucius Afranius', units: [['foot', 3], ['horse', 1]] }],
      units: { foot: 'Legionaries', guard: 'Recalled veterans', horse: 'Noble horse', light: 'Cretan archers' }, say: 'The sea, the East and its silver, and green legions.' },
  ],
  places: {
    roma: { name: 'Roma', at: [12.48, 41.9], rank: 'seat', worth: 3, ground: 'plain', of: 0, port: true, tag: 't' },
    ravenna: { name: 'Ravenna', at: [12.2, 44.42], rank: 'open', worth: 1, ground: 'river', of: 0, tag: 'r' },
    brundisium: { name: 'Brundisium', at: [17.94, 40.63], rank: 'walls', worth: 1, ground: 'plain', of: 0, port: true, tag: 't' },
    narbo: { name: 'Narbo', at: [3.0, 43.18], rank: 'open', worth: 2, ground: 'plain', of: 0, port: true, feeds: 0, tag: 't' },
    carales: { name: 'Carales', at: [9.11, 39.25], rank: 'open', worth: 1, ground: 'hills', of: 0, port: true, tag: 't' },
    massilia: { name: 'Massilia', at: [5.37, 43.3], rank: 'walls', worth: 2, ground: 'hills', of: 2, port: true, folk: 'Massilia', sends: ['light', 'Massiliot bowmen'], look: 'pikes', style: 'pikes', tag: 'r' },
    ilerda: { name: 'Ilerda', at: [0.62, 41.61], rank: 'walls', worth: 1, ground: 'river', of: 1, feeds: 1, tag: 'l' },
    corduba: { name: 'Corduba', at: [-4.78, 37.88], rank: 'open', worth: 2, ground: 'river', of: 1, tag: 'r' },
    utica: { name: 'Utica', at: [10.06, 37.05], rank: 'walls', worth: 2, ground: 'plain', of: 1, port: true, dry: true, tag: 'b' },
    dyrrachium: { name: 'Dyrrachium', at: [19.45, 41.32], rank: 'walls', worth: 1, ground: 'hills', of: 1, port: true, tag: 't' },
    pharsalus: { name: 'Pharsalus', at: [22.38, 39.3], rank: 'open', worth: 1, ground: 'plain', of: 1, tag: 'l' },
    athenae: { name: 'Athenae', at: [23.73, 37.98], rank: 'open', worth: 1, ground: 'hills', of: 2, port: true, folk: 'Achaea', sends: ['foot', 'Greek foot'], look: 'pikes', style: 'pikes', tag: 'l' },
    thessalonica: { name: 'Thessalonica', at: [22.94, 40.64], rank: 'seat', worth: 3, ground: 'plain', of: 1, port: true, tag: 't' },
    ephesus: { name: 'Ephesus', at: [27.34, 37.94], rank: 'open', worth: 2, ground: 'hills', of: 2, port: true, folk: 'Asia', sends: ['light', 'Asian slingers'], look: 'pikes', style: 'pikes', tag: 't' },
    antiochia: { name: 'Antiochia', at: [36.16, 36.2], rank: 'walls', worth: 2, ground: 'river', of: 1, port: true, tag: 't' },
    alexandria: { name: 'Alexandria', at: [29.9, 31.2], rank: 'walls', worth: 3, ground: 'plain', of: 2, port: true, dry: true, folk: 'Egypt', sends: ['foot', 'Gabinius\' old soldiers'], look: 'pikes', style: 'pikes', tag: 'b' },
  },
  roads: [['roma', 'ravenna'], ['roma', 'brundisium'], ['ravenna', 'massilia'], ['massilia', 'narbo'], ['narbo', 'ilerda'], ['ilerda', 'corduba'], ['dyrrachium', 'thessalonica'], ['dyrrachium', 'pharsalus'], ['pharsalus', 'thessalonica'], ['pharsalus', 'athenae'], ['thessalonica', 'ephesus'], ['ephesus', 'antiochia'], ['antiochia', 'alexandria'], ['ravenna', 'dyrrachium']],
  lanes: [['brundisium', 'dyrrachium'], ['roma', 'carales'], ['carales', 'utica'], ['corduba', 'utica'], ['athenae', 'ephesus'], ['utica', 'athenae'], ['ephesus', 'alexandria'], ['utica', 'alexandria'], ['brundisium', 'athenae'], ['carales', 'narbo']],
  bare: [[-3, 45], [2, 47], [9, 47.5], [15, 47], [21, 45], [27, 45], [28, 42.2], [35, 45], [34, 41.8], [38, 40], [40, 33], [35, 30], [22, 29.5], [12, 30.5], [3, 33], [-4, 33.4], [-7, 41.5], [16, 44]],
};

const MITHRIDATES: War = {
  id: 'mithridates', name: 'Rome and Mithridates', year: -88, season: 1, of: 24, frame: [18.2, 34.6, 40.6, 44.2], age: 'manipular', weaker: 0, third: 'Rhodes, Bithynia, Galatia, Cappadocia and Boeotia',
  sides: [
    { name: 'Rome', people: 'Roman', colour: '#a3301f', dark: '#c4442f', look: 'romans', style: 'romans', silver: 8, ships: 2, general: c('Cornelius Sulla', 'walls'),
      chiefs: [c('Bruttius Sura', 'march'), c('Lucius Lucullus', 'store'), c('Licinius Murena', 'foot'), c('Lucius Hortensius', 'horse'), c('Servius Galba', 'foot'), c('Flavius Fimbria', 'voice', -86)],
      armies: [{ at: 'dyrrachium', chief: 'Cornelius Sulla', units: [['guard', 2], ['foot', 4], ['horse', 1]] }, { at: 'thessalonica', or: 'delphi', chief: 'Bruttius Sura', units: [['guard', 1], ['foot', 2], ['light', 1], ['horse', 1]] }],
      units: { foot: 'Legionaries', guard: 'Veterans of the Social War', horse: 'Thracian horse', light: 'Slingers' }, say: 'Five legions, an empty chest, and all Asia lost.' },
    { name: 'Pontus', people: 'Pontic', colour: '#6d5614', dark: '#c9a052', look: 'pikes', style: 'pikes', silver: 6, ships: 3, general: c('Mithridates', 'store'),
      chiefs: [c('Archelaus', 'walls'), c('Neoptolemus', 'horse'), c('Arcathias', 'march'), c('Taxiles', 'foot', -87), c('Dorylaus', 'horse', -86), c('Metrophanes', 'voice')],
      armies: [{ at: 'pergamum', or: 'ephesus', chief: 'Mithridates', units: [['foot', 4], ['horse', 2]] }, { at: 'athenae', chief: 'Archelaus', units: [['foot', 3], ['light', 1], ['horse', 1]] }],
      units: { foot: 'The phalanx', guard: 'Bronze Shields', horse: 'Armenian horse', light: 'Archers of the steppe' }, say: 'Asia, the sea and its gold, against better soldiers.' },
  ],
  places: {
    dyrrachium: { name: 'Dyrrachium', at: [19.45, 41.32], rank: 'seat', worth: 3, ground: 'hills', of: 0, port: true, tag: 'r' },
    thessalonica: { name: 'Thessalonica', at: [22.94, 40.64], rank: 'walls', worth: 2, ground: 'plain', of: 0, port: true, tag: 't' },
    delphi: { name: 'Delphi', at: [22.5, 38.48], rank: 'open', worth: 1, ground: 'hills', of: 0, tag: 'l' },
    corinthus: { name: 'Corinthus', at: [22.4, 37.7], rank: 'open', worth: 1, ground: 'hills', of: 0, port: true, tag: 'l' },
    chaeronea: { name: 'Chaeronea', at: [23.1, 39.0], rank: 'open', worth: 1, ground: 'plain', of: 2, folk: 'Boeotia', sends: ['foot', 'Theban foot'], look: 'pikes', style: 'pikes', tag: 'r' },
    athenae: { name: 'Athenae', at: [23.73, 37.98], rank: 'walls', worth: 2, ground: 'hills', of: 1, port: true, feeds: 1, tag: 'r' },
    byzantium: { name: 'Byzantium', at: [28.95, 41.02], rank: 'walls', worth: 2, ground: 'hills', of: 0, port: true, tag: 't' },
    pergamum: { name: 'Pergamum', at: [27.18, 39.13], rank: 'walls', worth: 3, ground: 'hills', of: 1, port: true, tag: 'r' },
    ephesus: { name: 'Ephesus', at: [27.34, 37.94], rank: 'open', worth: 2, ground: 'hills', of: 1, port: true, tag: 'r' },
    nicomedia: { name: 'Nicomedia', at: [29.92, 40.6], rank: 'open', worth: 1, ground: 'hills', of: 2, port: true, folk: 'Bithynia', sends: ['horse', 'Bithynian horse'], look: 'pikes', style: 'pikes', tag: 'r' },
    rhodus: { name: 'Rhodus', at: [28.22, 36.44], rank: 'walls', worth: 2, ground: 'hills', of: 2, port: true, folk: 'Rhodes', sends: ['light', 'Rhodian slingers'], look: 'pikes', style: 'pikes', tag: 'l' },
    ancyra: { name: 'Ancyra', at: [32.86, 39.93], rank: 'open', worth: 1, ground: 'hills', of: 2, folk: 'The Galatians', sends: ['foot', 'Galatian swordsmen'], look: 'tribes', style: 'host', tag: 'b' },
    mazaca: { name: 'Mazaca', at: [35.48, 38.72], rank: 'open', worth: 1, ground: 'plain', of: 2, folk: 'Cappadocia', sends: ['horse', 'Cappadocian horse'], look: 'mailed', style: 'riders', tag: 'b' },
    sinope: { name: 'Sinope', at: [35.15, 42.03], rank: 'seat', worth: 3, ground: 'hills', of: 1, port: true, tag: 'l' },
    amaseia: { name: 'Amaseia', at: [35.83, 40.65], rank: 'walls', worth: 2, ground: 'hills', of: 1, tag: 'r' },
  },
  roads: [['dyrrachium', 'thessalonica'], ['dyrrachium', 'delphi'], ['thessalonica', 'chaeronea'], ['delphi', 'chaeronea'], ['chaeronea', 'athenae'], ['athenae', 'corinthus'], ['corinthus', 'delphi'], ['thessalonica', 'byzantium'], ['pergamum', 'ephesus'], ['pergamum', 'nicomedia'], ['nicomedia', 'ancyra'], ['ancyra', 'amaseia'], ['ancyra', 'mazaca'], ['mazaca', 'amaseia'], ['amaseia', 'sinope'], ['ephesus', 'ancyra'], ['nicomedia', 'sinope']],
  lanes: [['athenae', 'pergamum'], ['ephesus', 'rhodus'], ['byzantium', 'nicomedia'], ['byzantium', 'sinope'], ['corinthus', 'ephesus'], ['thessalonica', 'pergamum']],
  bare: [[21, 43.6], [25, 43.8], [32, 45], [30, 34.2], [35.5, 36.5], [41, 41], [40.5, 38], [24.5, 35.2], [31.5, 37.4], [38, 44.6]],
};

const AURELIAN: War = {
  id: 'aurelian', name: 'Aurelian\'s divided empire', year: 270, season: 2, of: 24, frame: [1.6, 30.2, 40.2, 50.7], age: 'late', weaker: 1, third: 'Gaul, the Rhine and Egypt',
  sides: [
    { name: 'Aurelian', people: 'Aurelian\'s', colour: '#a3301f', dark: '#c4442f', look: 'romans', style: 'romans', silver: 7, ships: 2, general: c('Aurelian', 'foot'),
      chiefs: [c('Probus', 'march'), c('Placidianus', 'walls'), c('Pompeianus the Frank', 'horse'), c('Marcellinus', 'store'), c('Mucapor', 'voice')],
      armies: [{ at: 'sirmium', chief: 'Aurelian', units: [['guard', 1], ['foot', 3], ['horse', 2]] }, { at: 'mediolanum', or: 'byzantium', chief: 'Probus', units: [['foot', 3], ['light', 1]] }],
      units: { foot: 'Legionaries', guard: 'The Praetorians', horse: 'Dalmatian horse', light: 'Moorish javelins' }, say: 'The middle of the world, with an enemy at each end.' },
    { name: 'Palmyra', people: 'Palmyrene', colour: '#5c3f86', dark: '#9d7fd0', look: 'mailed', style: 'mailed', silver: 8, ships: 2, general: c('Zabdas', 'horse'),
      chiefs: [c('Zabbai', 'horse'), c('Timagenes', 'store'), c('Septimius Antiochus', 'voice'), c('Apsaeus', 'walls')],
      armies: [{ at: 'antiochia', or: 'emesa', chief: 'Zabdas', units: [['horse', 3], ['foot', 2], ['light', 2]] }, { at: 'bostra', or: 'palmyra', chief: 'Zabbai', units: [['horse', 1], ['foot', 2], ['light', 1]] }],
      units: { foot: 'Syrian legionaries', guard: 'Temple guards of Bel', horse: 'Mailed horse', light: 'Palmyrene archers' }, say: 'Zenobia\'s horse and archers, and Egypt within reach.' },
  ],
  places: {
    roma: { name: 'Roma', at: [12.48, 41.9], rank: 'seat', worth: 3, ground: 'plain', of: 0, port: true, tag: 'l' },
    mediolanum: { name: 'Mediolanum', at: [9.19, 45.46], rank: 'walls', worth: 2, ground: 'plain', of: 0, tag: 'b' },
    aquileia: { name: 'Aquileia', at: [13.37, 45.77], rank: 'open', worth: 1, ground: 'river', of: 0, tag: 't' },
    sirmium: { name: 'Sirmium', at: [19.61, 44.97], rank: 'walls', worth: 2, ground: 'river', of: 0, feeds: 0, tag: 't' },
    serdica: { name: 'Serdica', at: [23.32, 42.7], rank: 'open', worth: 1, ground: 'hills', of: 0, tag: 't' },
    thessalonica: { name: 'Thessalonica', at: [22.94, 40.64], rank: 'open', worth: 1, ground: 'plain', of: 0, port: true, tag: 'b' },
    byzantium: { name: 'Byzantium', at: [28.95, 41.02], rank: 'walls', worth: 2, ground: 'hills', of: 0, port: true, tag: 't' },
    ancyra: { name: 'Ancyra', at: [32.86, 39.93], rank: 'open', worth: 1, ground: 'hills', of: 1, tag: 't' },
    tyana: { name: 'Tyana', at: [34.6, 37.85], rank: 'walls', worth: 1, ground: 'hills', of: 1, tag: 'l' },
    antiochia: { name: 'Antiochia', at: [36.16, 36.2], rank: 'walls', worth: 3, ground: 'river', of: 1, port: true, tag: 'l' },
    emesa: { name: 'Emesa', at: [36.71, 34.73], rank: 'open', worth: 1, ground: 'plain', of: 1, dry: true, tag: 'l' },
    palmyra: { name: 'Palmyra', at: [38.27, 34.55], rank: 'seat', worth: 3, ground: 'plain', of: 1, dry: true, tag: 'b' },
    bostra: { name: 'Bostra', at: [36.48, 32.52], rank: 'open', worth: 1, ground: 'plain', of: 1, dry: true, tag: 'r' },
    alexandria: { name: 'Alexandria', at: [29.9, 31.2], rank: 'walls', worth: 3, ground: 'plain', of: 2, port: true, dry: true, folk: 'Egypt', sends: ['light', 'Egyptian bowmen'], look: 'romans', style: 'romans', tag: 'l' },
    lugdunum: { name: 'Lugdunum', at: [4.83, 45.76], rank: 'open', worth: 2, ground: 'river', of: 2, folk: 'The cities of Gaul', sends: ['foot', 'Legions of the Rhine'], look: 'romans', style: 'romans', tag: 'l' },
    treveri: { name: 'Treveri', at: [6.64, 49.76], rank: 'walls', worth: 2, ground: 'river', of: 2, folk: 'The Rhine army', sends: ['guard', 'The Rhine guard'], look: 'romans', style: 'romans', tag: 'r' },
  },
  roads: [['roma', 'mediolanum'], ['roma', 'aquileia'], ['mediolanum', 'aquileia'], ['mediolanum', 'lugdunum'], ['lugdunum', 'treveri'], ['aquileia', 'sirmium'], ['sirmium', 'serdica'], ['serdica', 'thessalonica'], ['serdica', 'byzantium'], ['thessalonica', 'byzantium'], ['byzantium', 'ancyra'], ['ancyra', 'tyana'], ['tyana', 'antiochia'], ['antiochia', 'emesa'], ['emesa', 'palmyra'], ['emesa', 'bostra'], ['bostra', 'palmyra'], ['bostra', 'alexandria']],
  lanes: [['roma', 'alexandria'], ['thessalonica', 'antiochia'], ['alexandria', 'antiochia'], ['roma', 'thessalonica']],
  bare: [[-2, 46], [0, 50], [10, 50.5], [15, 50], [22, 48.5], [28, 46.5], [35, 47], [40, 40.5], [42, 36], [33, 29], [24, 30], [13, 31], [6, 34], [0, 34], [-2, 40]],
};

export const WARS: readonly War[] = [HANNIBAL, GAUL, PHARSALUS, MITHRIDATES, AURELIAN];
export const warOf = (id: WarId): War => WARS.find((w) => w.id === id)!;
