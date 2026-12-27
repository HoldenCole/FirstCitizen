// Conquest: the known world (R763). The countries from Britain to Media, and who held them in three years when nobody held them
// all. A country is one place on the map and one battle: the town that stands for it, the ground men fight on there, whether it
// has walls, and what it gives to whoever has it. The rules are in engine/conquest/orbis.ts.
import type { Style } from '../../engine/acies';
import type { FoeLook } from '../../engine/stage';
import type { Folk } from '../../engine/stageField';
import type { Boon, Chief, Field, Gift, Kind } from './shape';

export interface Land { name: string; /** the town, where the name of the country is not one */ town?: string; at: [number, number]; worth: number; ground: Field; walls?: true; port?: true; dry?: true; gives?: Boon; tag?: 'l' | 'r' | 't' | 'b';
  /** who lives there, when it is nobody's, and how they fight */ folk: string; look: FoeLook; style: Style }
export interface Power { id: string; name: string; /** as in "a ... country" */ people: string; colour: string; dark: string; look: FoeLook; folk?: Folk; style: Style;
  seat: string; lands: string[]; silver: number; ships: number; men: [Kind, number][]; units: Partial<Record<Kind, string>>; general: Chief; chiefs: Chief[]; minor: string; /** one line on the page of choosing */ say: string }
export interface Era { id: string; name: string; year: number; age: 'manipular' | 'cohort' | 'late'; say: string; powers: Power[]; /** what was called otherwise, or lived in otherwise, in that year */ other?: Record<string, Partial<Land>> }

const m = (name: string, gift: Gift): Chief => ({ name, gift });
const T = { look: 'tribes', style: 'host' } as const, G = { look: 'pikes', style: 'pikes' } as const, N = { look: 'riders', style: 'riders' } as const, R = { look: 'romans', style: 'romans' } as const, H = { look: 'hillmen', style: 'hillmen' } as const, M = { look: 'mailed', style: 'mailed' } as const;

export const COUNTRIES: Record<string, Land> = {
  italia: { name: 'Italy', town: 'Rome', at: [12.6, 42], worth: 3, ground: 'plain', walls: true, port: true, gives: 'recruits', tag: 'l', folk: 'The Italians', ...R },
  padus: { name: 'The Po', at: [9.6, 45.2], worth: 2, ground: 'river', tag: 't', folk: 'The Insubres', ...T },
  magna: { name: 'Tarentum', at: [17.1, 40.5], worth: 2, ground: 'plain', walls: true, port: true, tag: 'b', folk: 'Tarentum', ...G },
  sicilia: { name: 'Sicily', town: 'Syracuse', at: [14.6, 37.4], worth: 2, ground: 'plain', walls: true, port: true, gives: 'corn', tag: 'b', folk: 'Syracuse', ...G },
  sardinia: { name: 'Sardinia', at: [9, 40], worth: 1, ground: 'hills', port: true, tag: 'l', folk: 'The Sardinians', ...H },
  massilia: { name: 'Massilia', at: [5.2, 43.7], worth: 2, ground: 'hills', walls: true, port: true, gives: 'engineers', tag: 'b', folk: 'Massilia', ...G },
  gallia: { name: 'Gaul', at: [3.4, 47], worth: 2, ground: 'forest', gives: 'stud', tag: 't', folk: 'The Arverni', ...T },
  belgae: { name: 'The Belgae', at: [4.2, 50.4], worth: 1, ground: 'forest', port: true, tag: 'r', folk: 'The Belgae', ...T },
  britannia: { name: 'Britain', at: [-0.8, 51.8], worth: 1, ground: 'forest', port: true, tag: 't', folk: 'The Britons', ...T },
  germania: { name: 'Germany', at: [10, 50.4], worth: 1, ground: 'forest', gives: 'recruits', tag: 't', folk: 'The Suebi', ...T },
  hiberus: { name: 'The Ebro', at: [-0.6, 41.5], worth: 1, ground: 'river', port: true, tag: 't', folk: 'The Ilergetes', ...H },
  baetica: { name: 'New Carthage', at: [-2.6, 37.8], worth: 2, ground: 'plain', walls: true, port: true, gives: 'mines', tag: 'l', folk: 'New Carthage', look: 'punic', style: 'punic' },
  lusitania: { name: 'Lusitania', at: [-7.4, 39.4], worth: 1, ground: 'hills', tag: 't', folk: 'The Lusitanians', ...H },
  mauretania: { name: 'Mauretania', at: [-4.4, 34.6], worth: 1, ground: 'hills', port: true, dry: true, tag: 'b', folk: 'The Moors', ...N },
  numidia: { name: 'Numidia', at: [4.9, 36], worth: 1, ground: 'plain', dry: true, port: true, gives: 'stud', tag: 'b', folk: 'The Numidians', ...N },
  africa: { name: 'Carthage', at: [10.1, 36.6], worth: 3, ground: 'plain', walls: true, port: true, dry: true, gives: 'docks', tag: 'b', folk: 'Carthage', look: 'punic', style: 'punic' },
  tripolis: { name: 'Tripolis', at: [13.6, 32.6], worth: 1, ground: 'plain', port: true, dry: true, tag: 'b', folk: 'The Garamantes', ...N },
  cyrene: { name: 'Cyrene', at: [21.7, 32.4], worth: 1, ground: 'hills', port: true, dry: true, tag: 'b', folk: 'Cyrene', ...G },
  aegyptus: { name: 'Egypt', town: 'Alexandria', at: [30.4, 30.7], worth: 3, ground: 'river', walls: true, port: true, dry: true, gives: 'corn', tag: 'b', folk: 'The Egyptians', ...G },
  judaea: { name: 'Judaea', at: [35.1, 31.8], worth: 1, ground: 'hills', walls: true, port: true, dry: true, tag: 'r', folk: 'The Jews', ...G },
  syria: { name: 'Syria', town: 'Antioch', at: [36.6, 35.7], worth: 3, ground: 'river', walls: true, port: true, tag: 'l', folk: 'The Syrians', ...G },
  cyprus: { name: 'Cyprus', at: [33.1, 35], worth: 1, ground: 'plain', port: true, gives: 'docks', tag: 'b', folk: 'The Cypriots', ...G },
  babylonia: { name: 'Babylon', at: [44.2, 33], worth: 2, ground: 'river', walls: true, dry: true, tag: 'b', folk: 'Babylon', ...M },
  media: { name: 'Media', at: [48, 35.2], worth: 2, ground: 'hills', gives: 'stud', tag: 't', folk: 'The Medes', ...M },
  armenia: { name: 'Armenia', at: [43.4, 39.6], worth: 1, ground: 'hills', tag: 't', folk: 'The Armenians', ...M },
  cappadocia: { name: 'Cappadocia', at: [35.4, 38.8], worth: 1, ground: 'hills', tag: 't', folk: 'The Cappadocians', ...M },
  pontus: { name: 'Pontus', at: [36.4, 41], worth: 1, ground: 'hills', port: true, gives: 'arms', tag: 't', folk: 'Pontus', ...G },
  asia: { name: 'Asia', town: 'Pergamum', at: [28.4, 38.6], worth: 3, ground: 'hills', walls: true, port: true, tag: 'b', folk: 'Pergamum', ...G },
  bithynia: { name: 'Bithynia', at: [31, 40.6], worth: 1, ground: 'plain', port: true, tag: 't', folk: 'The Galatians', ...T },
  creta: { name: 'Crete', at: [24.9, 35.2], worth: 1, ground: 'hills', port: true, gives: 'archers', tag: 'b', folk: 'The Cretans', ...G },
  graecia: { name: 'Greece', town: 'Corinth', at: [22.4, 38], worth: 2, ground: 'hills', walls: true, port: true, tag: 'l', folk: 'The Greek leagues', ...G },
  macedonia: { name: 'Macedonia', town: 'Pella', at: [22.4, 40.9], worth: 2, ground: 'plain', walls: true, port: true, gives: 'arms', tag: 't', folk: 'The Macedonians', ...G },
  thracia: { name: 'Thrace', at: [26, 42], worth: 1, ground: 'forest', port: true, gives: 'recruits', tag: 'r', folk: 'The Thracians', ...T },
  illyria: { name: 'Illyria', at: [17.8, 43.9], worth: 1, ground: 'hills', port: true, gives: 'docks', tag: 'r', folk: 'The Illyrians', ...H },
  noricum: { name: 'Noricum', at: [14.6, 47.2], worth: 1, ground: 'hills', gives: 'mines', tag: 'r', folk: 'The Taurisci', ...T },
  dacia: { name: 'Dacia', at: [24, 45.7], worth: 2, ground: 'forest', gives: 'mines', tag: 't', folk: 'The Dacians', look: 'dacians', style: 'host' },
};
/** Who borders on whom, by land. */
export const BORDERS: [string, string][] = [
  ['italia', 'padus'], ['italia', 'magna'], ['padus', 'massilia'], ['padus', 'noricum'], ['padus', 'illyria'], ['massilia', 'gallia'], ['massilia', 'hiberus'], ['gallia', 'belgae'], ['gallia', 'germania'], ['belgae', 'germania'], ['germania', 'noricum'],
  ['hiberus', 'baetica'], ['hiberus', 'lusitania'], ['baetica', 'lusitania'], ['mauretania', 'numidia'], ['numidia', 'africa'], ['africa', 'tripolis'], ['tripolis', 'cyrene'], ['cyrene', 'aegyptus'], ['aegyptus', 'judaea'], ['judaea', 'syria'],
  ['syria', 'babylonia'], ['syria', 'cappadocia'], ['babylonia', 'media'], ['media', 'armenia'], ['armenia', 'cappadocia'], ['armenia', 'pontus'], ['cappadocia', 'pontus'], ['cappadocia', 'asia'], ['asia', 'bithynia'], ['bithynia', 'pontus'], ['armenia', 'syria'],
  ['graecia', 'macedonia'], ['macedonia', 'thracia'], ['macedonia', 'illyria'], ['illyria', 'noricum'], ['thracia', 'dacia'], ['dacia', 'illyria'], ['noricum', 'dacia'],
];
/** ...and by water. */
export const CROSSINGS: [string, string][] = [
  ['italia', 'sardinia'], ['sardinia', 'africa'], ['magna', 'sicilia'], ['sicilia', 'africa'], ['magna', 'graecia'], ['magna', 'illyria'], ['massilia', 'sardinia'], ['baetica', 'mauretania'], ['belgae', 'britannia'], ['graecia', 'creta'], ['graecia', 'asia'], ['creta', 'cyrene'],
  ['thracia', 'bithynia'], ['asia', 'cyprus'], ['cyprus', 'syria'], ['cyprus', 'aegyptus'], ['italia', 'massilia'], ['sicilia', 'tripolis'],
];
/** Country beyond: nobody goes there, and it stays bare. */
export const BEYOND: [number, number][] = [[-7.5, 53.5], [-3, 56], [16, 52.5], [24, 50.5], [33, 47.5], [41, 44.5], [52, 38.5], [51, 31.5], [43, 28.5], [36.5, 28], [29, 27.6], [21, 28.5], [11, 30], [2, 31.5], [-7, 31.5], [10, 55.5]];

const RED = { colour: '#a3301f', dark: '#c4442f' }, PURPLE = { colour: '#5c3f86', dark: '#9d7fd0' }, BLUE = { colour: '#27466f', dark: '#8eabd6' }, OCHRE = { colour: '#a87a12', dark: '#d9ac4a' }, GREEN = { colour: '#33643c', dark: '#6fa860' }, TEAL = { colour: '#17737a', dark: '#5fb7bd' };
const LEGION = { foot: 'Legionaries', horse: 'Allied horse', light: 'Slingers' } as const, PHALANX = { foot: 'The phalanx', light: 'Cretan archers' } as const;

export const ERAS: readonly Era[] = [
  { id: 'five', name: 'Five powers', year: -220, age: 'manipular', say: 'Hannibal has his father\'s army, and three young kings share the East.', powers: [
    { id: 'rome', name: 'Rome', people: 'Roman', ...RED, ...R, seat: 'italia', lands: ['italia', 'magna', 'sicilia', 'sardinia'], silver: 6, ships: 5, men: [['guard', 1], ['foot', 4], ['horse', 1]], units: { ...LEGION, guard: 'Triarii', horse: 'Roman horse', light: 'Velites' }, minor: 'a tribune',
      general: m('Aemilius Paullus', 'foot'), chiefs: [m('Marcellus', 'walls'), m('Publius Scipio', 'horse'), m('Fabius Maximus', 'store'), m('Claudius Nero', 'march')], say: 'Foot without end, and the best fleet of the West.' },
    { id: 'carthage', name: 'Carthage', people: 'Punic', ...PURPLE, look: 'punic', style: 'punic', seat: 'africa', lands: ['africa', 'numidia', 'tripolis', 'baetica'], silver: 8, ships: 4, men: [['guard', 1], ['foot', 3], ['horse', 2], ['beasts', 1]], units: { foot: 'Spaniards and Gauls', guard: 'Libyan foot', horse: 'Numidian horse', light: 'Balearic slingers', beasts: 'Elephants' }, minor: 'a captain',
      general: m('Hannibal', 'voice'), chiefs: [m('Hasdrubal Barca', 'march'), m('Maharbal', 'horse'), m('Hanno', 'store'), m('Mago Barca', 'foot')], say: 'Hannibal, elephants, and a sea between his two halves.' },
    { id: 'macedon', name: 'Macedon', people: 'Macedonian', ...BLUE, ...G, seat: 'macedonia', lands: ['macedonia', 'thracia', 'illyria'], silver: 7, ships: 2, men: [['guard', 2], ['foot', 4], ['horse', 1]], units: { ...PHALANX, guard: 'Shield-bearers', horse: 'The Companions' }, minor: 'a captain',
      general: m('King Philip', 'march'), chiefs: [m('Demetrius of Pharos', 'walls'), m('Taurion', 'foot'), m('Alexander the chamberlain', 'horse'), m('Leontius', 'voice')], say: 'Few lands, a king of eighteen, and the best phalanx.' },
    { id: 'egypt', name: 'Egypt', people: 'Egyptian', ...OCHRE, ...G, seat: 'aegyptus', lands: ['aegyptus', 'cyrene', 'cyprus', 'judaea'], silver: 14, ships: 5, men: [['guard', 1], ['foot', 4], ['light', 1], ['beasts', 1]], units: { ...PHALANX, guard: 'The royal guard', horse: 'Horse of the settlers', beasts: 'African elephants' }, minor: 'a captain',
      general: m('Sosibius', 'store'), chiefs: [m('Theodotus the Aetolian', 'march'), m('Polycrates of Argos', 'horse'), m('Andromachus', 'foot'), m('Nicolaus', 'walls')], say: 'The richest land there is, and hired men to hold it.' },
    { id: 'syria', name: 'Syria', people: 'Syrian', ...GREEN, ...G, seat: 'syria', lands: ['syria', 'babylonia', 'media'], silver: 8, ships: 2, men: [['guard', 1], ['foot', 3], ['horse', 2], ['beasts', 1]], units: { ...PHALANX, guard: 'Silver Shields', horse: 'Median horse', beasts: 'Indian elephants' }, minor: 'a captain',
      general: m('King Antiochus', 'horse'), chiefs: [m('Zeuxis', 'store'), m('Hermeias', 'voice'), m('Diognetus', 'march'), m('Lagoras', 'walls')], say: 'A long land of horses, with room to grow on every side.' },
  ] },
  { id: 'heirs', name: 'Caesar\'s heirs', year: -42, age: 'cohort', say: 'Caesar is dead, and everyone who has an army wants what he had.', other: {
    baetica: { name: 'Baetica', folk: 'Corduba', ...R }, africa: { name: 'Africa', town: 'Utica', folk: 'The men of Africa', ...R }, sicilia: { folk: 'The Sicilians' }, padus: { folk: 'The towns of the Po', ...R }, hiberus: { folk: 'The Ebro towns', ...R }, massilia: { folk: 'Massilia' }, gallia: { folk: 'The Aedui' }, tripolis: { name: 'Lepcis' }, asia: { town: 'Ephesus', folk: 'The cities of Asia' }, noricum: { folk: 'The Norici' }, dacia: { folk: 'The Dacians' }, magna: { folk: 'Tarentum', ...R }, graecia: { folk: 'The Greeks' }, thracia: { folk: 'The Thracians' }, lusitania: { folk: 'The Lusitanians' },
  }, powers: [
    { id: 'octavian', name: 'Octavian', people: 'Octavian\'s', ...RED, ...R, seat: 'italia', lands: ['italia', 'magna'], silver: 9, ships: 3, men: [['guard', 1], ['foot', 4], ['horse', 1]], units: { ...LEGION, guard: 'Praetorians', horse: 'Gallic horse' }, minor: 'a legate',
      general: m('Marcus Agrippa', 'march'), chiefs: [m('Salvidienus Rufus', 'foot'), m('Statilius Taurus', 'walls'), m('Domitius Calvinus', 'store'), m('Titus Peducaeus', 'horse')], say: 'Rome, Caesar\'s name, and enemies on every shore.' },
    { id: 'antony', name: 'Antony', people: 'Antony\'s', ...PURPLE, ...R, seat: 'gallia', lands: ['gallia', 'massilia', 'padus'], silver: 6, ships: 1, men: [['guard', 2], ['foot', 3], ['horse', 2]], units: { ...LEGION, guard: 'The Larks', horse: 'Horse of the Aedui' }, minor: 'a legate',
      general: m('Mark Antony', 'horse'), chiefs: [m('Ventidius Bassus', 'march'), m('Munatius Plancus', 'store'), m('Fufius Calenus', 'foot'), m('Canidius Crassus', 'walls')], say: 'Caesar\'s veterans and Gaul\'s horses, and no fleet.' },
    { id: 'sextus', name: 'Sextus Pompey', people: 'Pompey\'s', ...TEAL, ...R, seat: 'sicilia', lands: ['sicilia', 'sardinia', 'baetica'], silver: 7, ships: 7, men: [['guard', 1], ['foot', 3], ['light', 2]], units: { ...LEGION, guard: 'His father\'s men', horse: 'Spanish horse', light: 'Sailors with slings' }, minor: 'a captain',
      general: m('Sextus Pompey', 'voice'), chiefs: [m('Menas', 'march'), m('Menecrates', 'foot'), m('Demochares', 'walls'), m('Apollophanes', 'store')], say: 'The sea is his. The land is another matter.' },
    { id: 'brutus', name: 'Brutus and Cassius', people: 'their', ...BLUE, ...R, seat: 'macedonia', lands: ['macedonia', 'graecia', 'asia', 'syria'], silver: 5, ships: 4, men: [['guard', 1], ['foot', 4], ['horse', 1], ['light', 1]], units: { ...LEGION, guard: 'Pompey\'s old soldiers', horse: 'Thracian horse', light: 'Archers of the East' }, minor: 'a legate',
      general: m('Gaius Cassius', 'foot'), chiefs: [m('Marcus Brutus', 'voice'), m('Staius Murcus', 'walls'), m('Livius Drusus', 'horse'), m('Messalla Corvinus', 'march')], say: 'The daggers, half the East, and too long a frontier.' },
    { id: 'cleopatra', name: 'Cleopatra', people: 'Egyptian', ...OCHRE, ...G, seat: 'aegyptus', lands: ['aegyptus', 'cyprus', 'cyrene'], silver: 16, ships: 4, men: [['guard', 1], ['foot', 4], ['light', 1]], units: { ...PHALANX, guard: 'Gabinius\' old soldiers', horse: 'Arab horse', light: 'Nubian archers' }, minor: 'a captain',
      general: m('Serapion', 'store'), chiefs: [m('Seleucus', 'walls'), m('Apollodorus the Sicilian', 'foot'), m('Diomedes', 'march')], say: 'Gold for any war, and nobody yet to lead it.' },
    { id: 'parthia', name: 'Parthia', people: 'Parthian', ...GREEN, ...M, folk: 'parthians', seat: 'babylonia', lands: ['babylonia', 'media', 'armenia'], silver: 7, ships: 0, men: [['horse', 4], ['foot', 1], ['light', 2]], units: { foot: 'Hill foot', guard: 'Greek foot of Seleucia', horse: 'Mailed horse', light: 'Horse archers' }, minor: 'a captain',
      general: m('Pacorus', 'horse'), chiefs: [m('Barzaphranes', 'march'), m('Quintus Labienus', 'voice'), m('Phranipates', 'foot'), m('Monaeses', 'store')], say: 'Horses and arrows, and nobody behind them.' },
  ] },
  { id: 'pieces', name: 'An empire in pieces', year: 271, age: 'late', say: 'Gaul has its own emperor, the East has a queen, and the Goths are over the river.', other: {
    syria: { town: 'Palmyra', at: [38, 34.7], tag: 'r', dry: true }, belgae: { name: 'Belgica', town: 'Trier', folk: 'The Treveri' }, babylonia: { town: 'Ctesiphon' }, massilia: { folk: 'Massilia', ...R }, baetica: { name: 'Baetica', folk: 'Corduba', ...R }, hiberus: { folk: 'Tarraco', ...R }, lusitania: { folk: 'Emerita', ...R }, mauretania: { folk: 'The Moors' }, numidia: { folk: 'The camp at Lambaesis', ...R }, africa: { name: 'Africa', folk: 'The men of Africa', ...R }, tripolis: { name: 'Lepcis', folk: 'Lepcis', ...R }, cyrene: { folk: 'The men of Cyrene', ...R },
    sicilia: { folk: 'The Sicilians', ...R }, sardinia: { folk: 'The Sardinians', ...R }, creta: { folk: 'The Cretans', ...R }, cyprus: { folk: 'The Cypriots', ...R }, graecia: { town: 'Athens', folk: 'The Athenians', ...R }, macedonia: { folk: 'Thessalonica', ...R }, asia: { town: 'Ephesus', folk: 'The cities of Asia', ...R }, bithynia: { folk: 'The Bithynians', ...R }, pontus: { folk: 'The men of Pontus', ...R }, noricum: { folk: 'The Iuthungi' }, germania: { folk: 'The Alamanni' }, judaea: { name: 'Palestine', folk: 'Caesarea', ...R }, padus: { folk: 'Mediolanum', ...R }, magna: { folk: 'Tarentum', ...R }, illyria: { folk: 'The Illyrians', ...R }, gallia: { folk: 'The Gauls', ...R },
  }, powers: [
    { id: 'aurelian', name: 'Aurelian', people: 'Aurelian\'s', ...RED, ...R, seat: 'italia', lands: ['italia', 'magna', 'padus', 'illyria'], silver: 6, ships: 3, men: [['guard', 1], ['foot', 4], ['horse', 2]], units: { ...LEGION, guard: 'Praetorians', horse: 'Dalmatian horse', light: 'Moorish javelins' }, minor: 'a tribune',
      general: m('Aurelian', 'foot'), chiefs: [m('Probus', 'march'), m('Marcellinus', 'store'), m('Pompeianus the Frank', 'horse'), m('Julius Placidianus', 'walls')], say: 'Rome and the Danube, and a rival at either end.' },
    { id: 'tetricus', name: 'Tetricus', people: 'Tetricus\'', ...BLUE, ...R, seat: 'belgae', lands: ['belgae', 'gallia', 'britannia'], silver: 8, ships: 3, men: [['guard', 1], ['foot', 4], ['horse', 1], ['light', 1]], units: { ...LEGION, guard: 'Men of the Thirtieth', horse: 'Batavian horse', light: 'Archers of the Rhine' }, minor: 'a tribune',
      general: m('Tetricus', 'voice'), chiefs: [m('Faustinus', 'walls'), m('Bonosus', 'foot'), m('Proculus', 'march'), m('Domitianus', 'horse')], say: 'The legions of the Rhine, far from everybody.' },
    { id: 'zenobia', name: 'Palmyra', people: 'Palmyrene', ...PURPLE, ...M, seat: 'syria', lands: ['syria', 'judaea', 'aegyptus'], silver: 7, ships: 2, men: [['guard', 1], ['foot', 2], ['horse', 3], ['light', 1]], units: { foot: 'Syrian legionaries', guard: 'Temple guards of Bel', horse: 'Mailed horse', light: 'Palmyrene archers' }, minor: 'a captain',
      general: m('Zabdas', 'horse'), chiefs: [m('Zabbai', 'march'), m('Timagenes', 'store'), m('Apsaeus', 'foot'), m('Antiochus', 'voice')], say: 'Zenobia\'s horse, Egypt\'s corn, and Persia at the back door.' },
    { id: 'persia', name: 'Persia', people: 'Persian', ...GREEN, ...M, seat: 'babylonia', lands: ['babylonia', 'media', 'armenia'], silver: 7, ships: 0, men: [['guard', 1], ['foot', 1], ['horse', 3], ['light', 1], ['beasts', 1]], units: { foot: 'Hill foot', guard: 'The Immortals', horse: 'Mailed horse', light: 'Horse archers', beasts: 'Indian elephants' }, minor: 'a captain',
      general: m('King Bahram', 'horse'), chiefs: [m('Prince Narseh', 'march'), m('Papak', 'walls'), m('Ardashir of Adiabene', 'store')], say: 'Mailed horse, elephants, and one road to the sea.' },
    { id: 'goths', name: 'The Goths', people: 'Gothic', ...OCHRE, ...T, seat: 'dacia', lands: ['dacia', 'thracia'], silver: 7, ships: 4, men: [['guard', 1], ['foot', 5], ['horse', 2]], units: { foot: 'Spearmen', guard: 'The king\'s companions', horse: 'Gothic horse', light: 'Bowmen' }, minor: 'a chief',
      general: m('Cannabas', 'foot'), chiefs: [m('Respa', 'march'), m('Veduco', 'horse'), m('Guntheric', 'walls'), m('Argaith', 'voice')], say: 'Two poor countries, many men, and a stolen fleet.' },
  ] },
];
export const eraOf = (id: string): Era => ERAS.find((e) => e.id === id) ?? ERAS[0];
/** A country as it was in the year of an era. */
export const landIn = (e: Era, k: string): Land => ({ ...COUNTRIES[k], ...(e.other?.[k] ?? {}) });
