// The friend's god (R456). A guest-friend abroad sent more than gold: the gods of a friend's people travelled with his
// gifts, and Rome took in foreign gods on every road, by vote (Aesculapius from Epidaurus in 291 BC, Livy 10.47.7; the
// Great Mother's stone from Pessinus in 204 BC, Livy 29.11–14) and by private devotion (the Isis altars the Senate kept
// pulling down from the Capitol, Dio 40.47.3–4, 42.26.2; Valerius Maximus 1.3.4, until the triumvirs voted her and
// Serapis a temple in 43 BC, Dio 47.15.4). Until now the house's friends abroad sent crowns and horses, never their gods.
//  - Once in a friendship, a guest-friend at a court at peace with Rome sends his people's god: when he hears the head of
//    your house is gravely ill (a healer first, where his people have one), or years into the friendship, at his
//    people's feast. Each people sends its own god for its own age, from Asclepius of Pergamon to the Druids'
//    mistletoe, the Nabataeans' faceless stone and the Germans' boar (sources by each below).
//  - Set it up in your household shrine (a healer, at a sickbed, with its remedy, gives health), give it to the Roman
//    temple of the god the Greeks or Romans take it to be (Isis on the Capitol before 43 BC costs the optimates'
//    good opinion), or thank him and put it in a chest. A Jew sends no image: his God has none (Tacitus, Histories
//    5.5); he writes instead that a Roman friend's gift would be received at the Temple in Jerusalem, as the gifts of
//    foreign kings had always been (Josephus, Jewish War 2.412–413).
//  - When he dies, his heir's letter remembers where his god went (engine/senectus.ts).
// No scene for a Christian head of house, or after 391, when the law forbade the old worship even at home (Theodosian
// Code 16.10.12); the temples are shut to a dedication from 356 (Theodosian Code 16.10.4).
import type { Exterus, GameState } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { clamp, rand } from './rng';
import { age, player } from './util';
import * as fx from './effects';
import { atWarWithRome, foreignOf, foreignView, powersNow } from './foreignState';
import { exterKey, exterus, isWoman } from './exteri';
import { hostTown } from './hospites';
import { giftFriends } from './xenia';
import { isChristian, rel } from './religionState';

type Ctx = Record<string, string | number>;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** What the scene does. `sickBelow`: health under which the friend hears you are gravely ill; `sickP`: the odds a
 *  month that his god comes then; `years`/`plainP`: otherwise, years into the friendship and the odds a month; `gap`:
 *  months between two such scenes in one house. */
export const DEUS = {
  sickBelow: 40, sickP: 0.25, years: 6, plainP: 0.015, gap: 36,
  homeRegard: 2, homeStress: -4, healHealth: 3,
  templeCost: 200, templePietas: 2, templePop: 2, templeRegard: 3, suspectStanding: -3,
  chestRegard: 1, jerusalemRegard: 4, thanksRegard: 1,
  giftMin: 100, giftMax: 1500,
} as const;
/** A gift to the Temple in Jerusalem: a thirtieth of the purse, rounded to 50, between 100 and 1,500 denarii. */
export const templeGift = (s: GameState): number => clamp(Math.round(s.player.money / 30 / 50) * 50, DEUS.giftMin, DEUS.giftMax);
/** The year the temples were shut to the old worship (Theodosian Code 16.10.4) and the year it was forbidden even at
 *  home (16.10.12). */
const TEMPLES_SHUT = 356;
const OLD_GODS_BANNED = 392;

/** A people's god for an age. `short` names the gift in labels ("the bronze Ma"); `roman` is the Roman temple that
 *  would take it, or none, and `noRoman` why not; `suspect` is why the Senate frowns on the god that year; `home`
 *  changes the set-up option for a gift that is not an image; `temple`: no image at all (the Temple in Jerusalem). */
interface Deus {
  from?: number;
  to?: number;
  god: string;
  short: string;
  thing: string;
  note: (y: number) => string;
  heals?: 1;
  remedy?: string;
  roman?: (y: number) => string | undefined;
  noRoman?: (y: number) => string;
  suspect?: (y: number) => string | undefined;
  home?: (sick: boolean) => { label: string; text: string };
  temple?: 1;
}

const APOLLO = 'the temple of Apollo the Healer by the Circus Flaminius'; // vowed in 433 BC, dedicated in 431 (Livy 4.25.3, 4.29.7)
const AESCULAPIUS = 'the temple of Aesculapius on the Tiber Island'; // the god came from Epidaurus in 291 BC (Livy 10.47.7; Periochae 11)
const HERCULES = 'the Great Altar of Hercules in the Cattle Market'; // Livy 1.7.10–15; Tacitus, Annals 12.24
const JUPITER = 'the temple of Jupiter Best and Greatest on the Capitol';
const LUNA = 'the temple of the Moon on the Aventine'; // its doors blown off in the storm of 182 BC (Livy 40.2.2)
const MERCURY = 'the temple of Mercury by the Circus Maximus'; // dedicated in 495 BC (Livy 2.21.7, 2.27.5)
const RIDER = 'a little stone relief of the Rider, the hero on horseback whom the Thracians pray to, his spear raised against a boar';
const MISTLETOE: Deus = {
  // Pliny, Natural History 16.249–251: cut from the oak with a golden sickle on the sixth day of the moon, received on a
  // white cloak, called in their tongue the all-healer, and taken in drink against every poison
  god: 'the Druids\' mistletoe', short: 'the mistletoe', heals: 1,
  thing: 'a sprig of mistletoe wrapped in white cloth, cut from an oak with a golden sickle on the sixth day of the moon',
  note: () => 'The Druids call it by a name that means the all-healer, and give it in drink against every poison.',
  remedy: 'The letter says it should be steeped in wine and drunk.',
  noRoman: () => 'No Roman temple would take a Druid\'s mistletoe.',
  home: (sick) => (sick
    ? { label: 'Drink the mistletoe steeped in wine, as the Druids prescribe.', text: 'You drink it steeped in wine, as the letter says, and hang what is left over the shrine of the Lares' }
    : { label: 'Hang the mistletoe over your household shrine.', text: 'You hang it over the shrine of the Lares, and the household is told not to touch it' }),
};
const GAUL_MERCURY: Deus = {
  // Caesar, Gallic War 6.17.1: the Gauls worship Mercury most of all the gods and have very many images of him, the
  // inventor of all the arts, the guide of roads and journeys, the god of gain and trade
  god: 'the Mercury of the Gauls', short: 'the bronze Mercury',
  thing: 'a bronze Mercury of the Gauls, with his purse in his hand and a cockerel at his feet',
  note: () => 'The Gauls worship Mercury above all their gods and make many images of him: the inventor of every art, the guide of every road, the god of money and trade.',
  roman: () => MERCURY,
};
/** Isis, by the year: her altars on the Capitol before 43 BC, the triumvirs' temple after, and none while Tiberius
 *  had it pulled down and her priests crucified (Josephus, Jewish Antiquities 18.65–80; Tacitus, Annals 2.85). */
const isisTemple = (y: number) => (y < -43 ? 'the altars of Isis on the Capitol, which her worshippers keep putting up again' : y >= 19 && y < 38 ? undefined : 'the temple of Isis and Serapis in the Campus Martius');
const isisNo = () => 'Tiberius has had the temple of Isis pulled down and her priests crucified.';
const isisSuspect = (y: number) => (y < -43 ? 'the Senate has had the altars of Isis on the Capitol pulled down before now' : undefined);

export const GODS: Record<string, Deus[]> = {
  ptolemies: [{
    // Strabo 17.1.17 (the sick sleep in the Serapeum at Canopus and are healed); Diodorus 1.25.2–5 (Isis heals in dreams)
    god: 'Isis and Serapis', short: 'the bronze Isis', heals: 1,
    thing: 'a bronze Isis nursing the child Horus, with a little Serapis in black stone, a corn-measure on his head',
    note: () => 'Isis and Serapis heal, the Alexandrians say: the sick sleep in their temples, and the gods tell them in dreams what will cure them.',
    roman: isisTemple, noRoman: isisNo, suspect: isisSuspect,
  }],
  seleucids: [{
    // Justin 15.4.3–9 (Apollo the father of Seleucus); Strabo 16.2.6 (the grove of Daphne)
    god: 'Apollo of Daphne', short: 'the gilt Apollo', heals: 1,
    thing: 'a gilt Apollo with his lyre, a copy of the great statue in the grove of Daphne outside Antioch',
    note: () => 'The kings of Syria call Apollo the father of their line, and in Rome he is the Healer.',
    roman: () => APOLLO,
  }],
  pergamon: [{
    // Pausanias 2.26.8 (Pergamon's sanctuary of Asclepius founded from Epidaurus)
    god: 'Asclepius', short: 'the marble Asclepius', heals: 1,
    thing: 'a marble Asclepius leaning on his staff, the serpent coiled round it, from the god\'s sanctuary below the city',
    note: () => 'The sick come from everywhere to sleep in his sanctuary at Pergamon, and the god tells them in their dreams what will cure them.',
    roman: () => AESCULAPIUS,
  }],
  pontus: [{
    // Strabo 12.3.31: the kings swear their royal oath by the Fortune of the King and by Men of Pharnaces
    god: 'Men of Pharnaces', short: 'the silver Men',
    thing: 'a silver Men, the moon god of Cabeira, with the crescent rising behind his shoulders',
    note: () => 'The kings of Pontus swear their great oath by the Fortune of the King and by Men of Pharnaces.',
    roman: () => LUNA,
  }],
  bithynia: [{
    // Herodotus 7.75 (the Bithynians came from Thrace); the Thracian Rider of the votive reliefs
    god: 'the Thracian Rider', short: 'the Rider', thing: RIDER,
    note: () => 'The Bithynians brought him over the Bosporus from Thrace, with their other old gods.',
  }],
  thracians: [{
    god: 'the Thracian Rider', short: 'the Rider', thing: RIDER,
    note: () => 'Every Thracian village prays to him, for its health, its horses and its hunting.',
  }],
  galatians: [{
    // Livy 29.11.7, 29.14.14 (Rome fetched her stone from Pessinus and kept it in the temple of Victory), 36.36.3–4 (her
    // temple, 191 BC); Dionysius of Halicarnassus 2.19.4–5 (no Roman may be one of her eunuch priests)
    god: 'the Great Mother', short: 'the Great Mother',
    thing: 'a clay Great Mother on her throne between two lions, from her sanctuary at Pessinus',
    note: (y) => (y < -204
      ? 'Her sanctuary at Pessinus is the holiest place in the Galatians\' country, and her priests are eunuchs.'
      : 'Rome fetched her sacred stone from Pessinus when Hannibal was in Italy, but no Roman may be one of her eunuch priests.'),
    roman: (y) => (y < -204 ? undefined : y < -191 ? 'the temple of Victory on the Palatine, where her sacred stone waits for a temple of its own' : 'the temple of the Great Mother on the Palatine'),
    noRoman: () => 'Rome has no temple of the Great Mother yet.',
  }],
  cappadocia: [{
    // Strabo 12.2.3 (six thousand temple servants at Comana, the priest second to the king); Plutarch, Sulla 9.4 (the
    // goddess the Romans learned from the Cappadocians); Livy 10.19.17 (the temple of Bellona, 296 BC)
    god: 'Ma of Comana', short: 'the bronze Ma',
    thing: 'a bronze Ma, the war goddess of Comana, with spear and shield',
    note: () => 'Six thousand sacred servants keep her temple at Comana, and her priest is second only to the king.',
    roman: () => 'the temple of Bellona by the Circus Flaminius, the goddess Romans take her to be',
  }],
  commagene: [{
    // OGIS 383 (the Nemrud Dağ inscription of Antiochus I, c. 70–36 BC); Plutarch, Sulla 6.1 (King Bocchus' gilded
    // figures on the Capitol)
    from: -70,
    god: 'Zeus-Oromasdes', short: 'the bronze Zeus-Oromasdes',
    thing: 'a bronze Zeus-Oromasdes in a Persian cap, the Greek and the Persian god made one',
    note: () => 'King Antiochus set the colossal statues of his gods beside his own on his mountain tomb, and the kingdom keeps their feasts every month.',
    roman: () => `${JUPITER}, where foreign kings have set up their gifts before`,
  }],
  armenia: [{
    // Strabo 11.14.16 (Anaitis above all; daughters given to her temple in Acilisene); Pliny 33.82–83 (her gold statue
    // broken up by Antony's soldiers); Plutarch, Lucullus 24.4 (the Persian Artemis)
    to: 300,
    god: 'Anahit', short: 'the gilt Anahit',
    thing: 'a little gilt Anahit, the goddess of Acilisene',
    note: (y) => (y < -36
      ? 'The Armenians honour her above all their gods, and the great families give their daughters to her temple.'
      : 'The Armenians honour her above all their gods; Antony\'s soldiers broke up her golden statue in his war.'),
    roman: () => 'the temple of Diana on the Aventine, the goddess the Greeks call the Persian Artemis',
  }],
  caucasus: [{
    // Strabo 11.4.7: the Albanians honour the Moon most, and her priest ranks next to the king
    to: 333,
    god: 'the Moon', short: 'the silver crescent',
    thing: 'a silver crescent of the Moon on a chain',
    note: () => 'Among the Albanians the high priest of the Moon ranks next to the king.',
    roman: () => LUNA,
  }],
  bosporus: [{
    // Strabo 11.2.10 (Aphrodite Apaturos and the Giants); Livy 23.31.9 (Venus of Eryx on the Capitol, 215 BC);
    // Appian, Civil Wars 2.102 (Venus the Mother, 46 BC)
    god: 'Aphrodite of Apaturum', short: 'the gold Aphrodite',
    thing: 'a small gold Aphrodite, as she stands in her temple at Apaturum',
    note: () => 'She guards the strait, and the Bosporans say she tricked the Giants there, handing them one by one to Heracles.',
    roman: (y) => (y < -46 ? 'the temple of Venus of Eryx on the Capitol' : 'the temple of Venus the Mother in Caesar\'s forum'),
  }],
  judaea: [{
    // Tacitus, Histories 5.5 (one God, conceived by the mind alone; no images); Josephus, Jewish War 2.412–413 (the
    // Temple had always taken the gifts of foreigners); Philo, Embassy to Gaius 157, 319 (Augustus' offerings)
    to: 65, temple: 1,
    god: 'the God of the Jews', short: 'the gift', thing: '',
    note: () => '',
  }],
  nabataeans: [{
    // Strabo 16.4.26 (altars to the Sun on the roofs); the Nabataean betyls, squared stones for Dusares
    god: 'Dusares', short: 'the stone',
    thing: 'a block of dark stone the height of a hand, squared and smooth, without a face: Dusares, lord of the mountain, as the Nabataeans show him',
    note: () => 'They give their god no human shape: their holy places keep squared stones, and on the roofs of their houses they build altars to the Sun.',
  }],
  arabia_felix: [{
    // the Sabaeans' bronze dedications to Almaqah in the temple of Awwam outside Marib; monotheism from c. AD 384
    to: 383,
    god: 'Almaqah', short: 'the bronze ibex',
    thing: 'a bronze ibex, the beast of Almaqah, the moon god of Mariba',
    note: () => 'The Sabaeans dedicate bronze ibexes in his great temple outside Mariba, where the incense roads begin.',
  }],
  kush: [{
    // the Lion Temples of Musawwarat es-Sufra and Naqa
    god: 'Apedemak', short: 'the bronze Apedemak',
    thing: 'a little bronze Apedemak, the lion-headed war god of Meroë',
    note: () => 'The kings of Meroë build him temples on the edge of the desert, with lions carved on the walls.',
  }],
  cretans: [{
    // Callimachus, Hymn to Zeus 8–9
    god: 'Zeus of Ida', short: 'the boy Zeus',
    thing: 'a bronze Zeus as a beardless boy, the god the Cretans say was born in a cave on their mountain',
    note: () => 'The Cretans also show his tomb, which is why other Greeks call them liars.',
    roman: () => JUPITER,
  }],
  palmyra: [{
    // their own inscriptions: Bel with Yarhibol and Aglibol; the temple of Bel, dedicated in AD 32
    god: 'Bel', short: 'the relief of Bel',
    thing: 'a little stone relief of Bel, with the sun god Yarhibol and the moon god Aglibol in armour at his sides',
    note: () => 'Bel\'s great temple stands at the heart of Palmyra, and the caravans set out under his protection.',
  }],
  persia: [{
    // Agathias 2.24–26 (the magi and the sacred fire); the fire altar between two attendants on the Sasanian coins
    to: 391,
    god: 'Ohrmazd', short: 'the silver dish',
    thing: 'a silver dish chased with a fire altar between two priests, as on the King of Kings\' coins',
    note: () => 'The Persians make no image of Ohrmazd: they worship him in the fire the magi keep burning in his temples.',
  }],
  parthia: [{
    // Mithra, the god of the contract and the oath (the Avestan hymn to Mithra), from whom the kings Mithradates are named
    god: 'Mithra', short: 'the silver bowl',
    thing: 'a silver bowl chased with Mithra, the god of oaths and covenants, the sun behind his head',
    note: () => 'A friendship sworn before Mithra binds, the Parthians say, and their kings take their names from him.',
  }],
  numidia: [{
    // the Numidian kings' cult beside Baal Hammon (the temple of Masinissa at Thugga, 139 BC)
    god: 'Baal Hammon', short: 'the stele',
    thing: 'a little stone stele of Baal Hammon, the lord of the Numidian kings, with his ram',
    note: () => 'The Numidians worship him as the Carthaginians do, and honour their dead kings beside him.',
  }],
  mauri: [{
    to: -26,
    god: 'Baal Hammon', short: 'the stele',
    thing: 'a little stone stele of Baal Hammon with his ram',
    note: () => 'The Moors worship him as the Carthaginians taught them, on the high places of their country.',
  }, {
    // Juba II and Cleopatra Selene, Cleopatra's daughter, married c. 25 BC: Isis on their coins, her shrine at Caesarea
    from: -25, to: 40,
    god: 'Isis', short: 'the bronze Isis', heals: 1,
    thing: 'a bronze Isis with the sun between the horns of her crown, from the shrine of Isis at Caesarea',
    note: (y) => (y < -5
      ? 'Queen Cleopatra Selene, a daughter of Egypt, keeps the shrine, and Isis heals, her priests say.'
      : 'The late queen, a daughter of Egypt, built the shrine, and Isis heals, her priests say.'),
    roman: isisTemple, noRoman: isisNo, suspect: isisSuspect,
  }],
  carthage: [{
    // Polybius 31.12.11–12 (the first-fruits still sent to Tyre, 162 BC); Diodorus 20.14.1–2
    god: 'Melqart', short: 'the bronze Melqart',
    thing: 'a bronze Melqart of Tyre in his lion skin',
    note: () => 'Carthage still sends the first-fruits of its harvest to his temple at Tyre every year, and the Greeks call him Heracles.',
    roman: () => HERCULES,
  }, {
    // Appian, Punic Wars 130 and Strabo 17.3.14 (the temple of Eshmun, Asclepius to the Greeks, on the Byrsa)
    god: 'Eshmun', short: 'the bronze Eshmun', heals: 1,
    thing: 'a little bronze Eshmun, the healer, whose temple crowns the citadel of Carthage',
    note: () => 'The Greeks call him Asclepius, and the Carthaginians climb sixty steps to his temple to pray for the sick.',
    roman: () => AESCULAPIUS,
  }],
  germans: [{
    // Tacitus, Germania 9.3 (no temples, no human likeness: they hallow woods and groves) and 45.2 (the boar of the Mother
    // of the Gods, which keeps the man who wears it safe even among his enemies)
    god: 'the Mother of the Gods', short: 'the bronze boar',
    thing: 'a little bronze boar on a thong, the sign of the Mother of the Gods',
    note: () => 'The Germans keep their gods in groves, not in temples, and give them no human face; the boar, they say, keeps the man who wears it safe even among his enemies.',
    noRoman: () => 'No Roman temple has a place for a German charm.',
    home: () => ({ label: 'Wear the bronze boar on its thong, as the Germans do.', text: 'You wear it under your tunic, and it is a comfort, though you would not say so in the Senate' }),
  }],
  gauls: [GAUL_MERCURY, MISTLETOE],
  celts: [GAUL_MERCURY, MISTLETOE],
  britons: [{
    // Camulodunum, the fortress of Camulos (Tacitus, Annals 12.32), taken in AD 43; Caesar, Gallic War 6.13.11 (the
    // Druids' teaching began in Britain)
    from: -50, to: 43,
    god: 'Camulos', short: 'the bronze Camulos',
    thing: 'a bronze Camulos, the war god whose name the Britons\' royal fortress at Camulodunum bears',
    note: () => 'The Britons say the Druids\' teaching began in their island, and the Gauls still cross the sea to learn it there.',
    roman: (y) => (y < -2 ? 'the altar of Mars on the Campus Martius' : 'the temple of Mars the Avenger in the forum of Augustus'),
  }, { ...MISTLETOE, to: 61 }],
  dacians: [{
    // Herodotus 4.94 (they go to Zalmoxis when they die); Strabo 7.3.5, 7.3.11 (his priest beside King Burebista)
    god: 'Zalmoxis', short: 'the silver cup',
    thing: 'a silver cup from the treasury of a temple of Zalmoxis',
    note: () => 'The Getae and the Dacians say that they do not die but go to Zalmoxis, and their kings keep a priest of his at their side.',
  }],
  iberians: [{
    // Strabo 3.4.16: the Celtiberians sacrifice to a nameless god at the full moon, dancing before their doors all night
    god: 'the nameless god', short: 'the crescent brooch',
    thing: 'a silver brooch in the shape of a crescent moon',
    note: () => 'The Celtiberians sacrifice to a god without a name on the nights of the full moon, and dance before their doors till morning with all their households.',
    noRoman: () => 'A god without a name has no temple in Rome.',
    home: () => ({ label: 'Wear the crescent brooch, and keep the nights of the full moon.', text: 'At the next full moon you wear it to dinner, and tell your guests about the god without a name' }),
  }],
  illyrians: [{
    // CIL VIII 2581: Medaurus, the god of Risinium on the gulf of Rhizon, a horseman with a lance
    god: 'Medaurus', short: 'the bronze Medaurus',
    thing: 'a bronze Medaurus, the horseman god of Rhizon, with his lance',
    note: () => 'The Illyrians of the gulf of Rhizon pray to him as the guardian of their walls.',
  }],
  sarmatians: [{
    // Herodotus 4.62 (the Scythians worship a sword as Ares); Ammianus 31.2.23 (the Alans)
    god: 'the war god of the Sarmatians', short: 'the sword',
    thing: 'a short iron sword with a gold hilt',
    note: () => 'The Sarmatians, like the Scythians before them, drive a sword into the ground and worship it as their god of war.',
    roman: (y) => (y < -2 ? 'the altar of Mars on the Campus Martius' : 'the temple of Mars the Avenger in the forum of Augustus'),
  }],
  macedon: [{
    // the Argead and Antigonid kings' descent from Heracles, and his head on their coins
    god: 'Heracles', short: 'the bronze Heracles',
    thing: 'a bronze Heracles with his club and lion skin',
    note: () => 'The kings of Macedon count Heracles among their ancestors, and put his head on their coins.',
    roman: () => HERCULES,
  }],
  india: [{
    // Strabo 15.1.73 (the envoys and the holy man who burned himself at Athens); an Indian ivory goddess of this kind
    // was found at Pompeii
    god: 'a goddess of the Indians', short: 'the ivory goddess',
    thing: 'an ivory goddess carved in India, heavy with jewels at her neck and hips, with two little attendants at her feet',
    note: () => 'The Indians have many gods, the traders say, and holy men who go naked and despise pain and death.',
    noRoman: () => 'Rome has no temple for the gods of the Indians.',
  }],
};

const span = (d: Deus, y: number) => (d.from === undefined || y >= d.from) && (d.to === undefined || y <= d.to);
/** The god a people sends that year: a healer first to a sickbed, another god first otherwise. Index into GODS[pid]. */
export function godIndex(pid: string, y: number, sick: boolean): number {
  const list = GODS[pid] ?? [];
  const ok = list.map((d, i) => ({ d, i })).filter(({ d }) => span(d, y));
  if (!ok.length) return -1;
  const pref = ok.find(({ d }) => (sick ? !!d.heals : !d.heals));
  return (pref ?? ok[0]).i;
}

const nowAbs = (s: GameState) => s.year * 12 + s.month;
const stands = (s: GameState, id: string) => powersNow(s).some((d) => d.id === id);

/** Wire into turn.ts, after the gifts from abroad: once in a friendship, a guest-friend's god (one scene in DEUS.gap
 *  months at most; flags.deusAt). */
export function deusMonthly(s: GameState): void {
  if (s.gameOver || !s.exteri || s.year >= OLD_GODS_BANNED) return;
  const pc = player(s);
  if (!pc?.alive || age(s, pc) < 16 || isChristian(s)) return;
  if (s.pending.some((e) => e.eventId === 'deus_hospitis')) return;
  if (nowAbs(s) - (s.flags.deusAt ?? -1e6) < DEUS.gap) return;
  const sick = pc.health < DEUS.sickBelow;
  const cands = giftFriends(s)
    .map((f) => ({ ...f, x: exterus(s, f.pid, f.name) }))
    .filter((f): f is { pid: string; name: string; x: Exterus } => !!f.x && !f.x.deus && godIndex(f.pid, s.year, sick) >= 0);
  if (!cands.length) return;
  let pick: (typeof cands)[number] | undefined;
  if (sick) {
    if (rand(s) >= DEUS.sickP) return;
    pick = cands.find((f) => GODS[f.pid][godIndex(f.pid, s.year, true)].heals) ?? cands[0];
  } else {
    const old = cands.filter((f) => s.year - (f.x.since ?? s.year) >= DEUS.years);
    if (!old.length || rand(s) >= DEUS.plainP) return;
    pick = old[0];
  }
  const gi = godIndex(pick.pid, s.year, sick);
  const d = GODS[pick.pid][gi];
  pick.x.deus = { short: d.short, where: 'sent' };
  s.flags.deusAt = nowAbs(s);
  const c: Ctx = { pid: pick.pid, key: exterKey(pick.pid, pick.name), name: pick.name, she: isWoman(pick.x) ? 1 : 0, sick: sick ? 1 : 0, gi };
  if (d.temple) c.gift = templeGift(s);
  c.o = rollOpening(s, 'deus_hospitis', OPEN, c);
  s.pending.push({ eventId: 'deus_hospitis', ctx: c });
}

interface Pro { he: string; him: string; his: string; He: string; His: string }
const MAN: Pro = { he: 'he', him: 'him', his: 'his', He: 'He', His: 'His' };
const WOMAN: Pro = { he: 'she', him: 'her', his: 'her', He: 'She', His: 'Her' };
const pro = (c: Ctx): Pro => (Number(c.she) ? WOMAN : MAN);
const pidOf = (c: Ctx) => String(c.pid);
const nameOf = (c: Ctx) => String(c.name);
const sickC = (c: Ctx) => !!Number(c.sick);
const deusOf = (c: Ctx): Deus => GODS[pidOf(c)]?.[Number(c.gi)] ?? GAUL_MERCURY;
const temple = (c: Ctx) => !!deusOf(c).temple;
const healing = (c: Ctx) => sickC(c) && !!deusOf(c).heals;
const town = (s: GameState, c: Ctx) => hostTown(pidOf(c), nameOf(c), s.year);
const recOf = (s: GameState, c: Ctx): Exterus | undefined => s.exteri?.[String(c.key)];
const giftOf = (c: Ctx) => Number(c.gift) || DEUS.giftMin;
const romanOf = (s: GameState, c: Ctx) => deusOf(c).roman?.(s.year);
const suspectOf = (s: GameState, c: Ctx) => deusOf(c).suspect?.(s.year);
const youNow = (s: GameState, c: Ctx) => foreignView(s, pidOf(c))?.you ?? 0;
const regardHint = (s: GameState, c: Ctx, d: number) => `their regard for you ${sg(d)} (${num(youNow(s, c))} → ${num(clamp(youNow(s, c) + d, -100, 100))})`;
function moveRegard(s: GameState, c: Ctx, d: number): string {
  const f = foreignOf(s, pidOf(c));
  const y0 = f.you ?? 0;
  f.you = clamp(y0 + d, -100, 100);
  return `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`;
}
function pietas(s: GameState, d: number): string {
  const r = rel(s);
  const b = r.pietas;
  r.pietas = clamp(r.pietas + d, 0, 100);
  const got = Math.round(r.pietas - b);
  return got ? `Pietas ${sg(got)}` : '';
}
function mark(s: GameState, c: Ctx, where: NonNullable<Exterus['deus']>['where'], at?: string): void {
  const x = recOf(s, c);
  if (x) x.deus = { short: deusOf(c).short, where, ...(at ? { at } : {}) };
}
const homeOf = (c: Ctx) => deusOf(c).home?.(sickC(c));

const OPEN: Opening[] = [
  { ok: (_s, c) => sickC(c) && !temple(c), text: (s, c) => `Word of your illness has gone abroad with the traders, and from ${town(s, c)} comes ${nameOf(c)}'s answer: ${deusOf(c).thing}.` },
  { ok: (_s, c) => sickC(c) && !temple(c), text: (s, c) => `${nameOf(c)} has heard at ${town(s, c)} that you are ill. With a letter in ${pro(c).his} own hand, to say that ${pro(c).his} household prays for you, ${pro(c).he} sends ${deusOf(c).thing}.` },
  { ok: (_s, c) => !sickC(c) && !temple(c), text: (s, c) => `At the great feast of ${pro(c).his} people's gods, ${nameOf(c)} has remembered your house, and ${pro(c).his} messenger brings from ${town(s, c)} ${deusOf(c).thing}.` },
  { ok: (_s, c) => !sickC(c) && !temple(c), text: (s, c) => `A crate comes up from the harbour with a letter from ${nameOf(c)} at ${town(s, c)}. Inside, packed in straw, is ${deusOf(c).thing}.` },
  { ok: (_s, c) => !sickC(c) && !temple(c), text: (s, c) => `${nameOf(c)} writes from ${town(s, c)} that ${pro(c).he} has made an offering for your house to ${pro(c).his} people's god, and this year ${pro(c).he} sends you the god as well: ${deusOf(c).thing}.` },
  { ok: (_s, c) => sickC(c) && temple(c), text: (s, c) => `${nameOf(c)} has heard at ${town(s, c)} that you are ill, and writes that prayers have been said for you in Jerusalem.` },
  { ok: (_s, c) => !sickC(c) && temple(c), text: (s, c) => `${nameOf(c)} writes from ${town(s, c)} at the feast of Tabernacles, when the pilgrims crowd the courts of the Temple.` },
];

function bodyOf(s: GameState, c: Ctx): string {
  const p = pro(c);
  if (temple(c)) return `${p.He} sends no image: ${p.his} God has none, and the Law forbids one. But ${p.he} writes that a gift from a Roman friend would be received at the Temple in Jerusalem, as the gifts of foreign kings have always been.`;
  const d = deusOf(c);
  return `${d.note(s.year)}${healing(c) ? ` ${d.remedy ?? 'With it comes a remedy written out by the god\'s priests.'}` : ''}`;
}

const homeHint = (c: Ctx) => (healing(c) ? `Health +${DEUS.healHealth}, stress ${sg(DEUS.homeStress)}: the god and the remedy at your bedside` : `Stress ${sg(DEUS.homeStress)}: the household is glad of a god from so far away`);

/** For the friend's obituary (engine/senectus.ts): where the god he sent your house went. */
export function deusLine(x: Exterus | undefined): string {
  const d = x?.deus;
  if (!x || !d) return '';
  const he = isWoman(x) ? 'she' : 'he';
  const his = isWoman(x) ? 'her' : 'his';
  switch (d.where) {
    case 'home': return `You still keep ${d.short} that ${he} sent your house.`;
    case 'temple': return `${cap(d.short)} that ${he} sent your house stands in ${d.at ?? 'a temple of Rome'}, with ${his} name on the base.`;
    case 'kept': return `${cap(d.short)} that ${he} sent your house is still in its chest.`;
    case 'jerusalem': return `Your house's gift to the Temple in Jerusalem was made in ${his} name.`;
    default: return '';
  }
}

const EV: Record<string, EventDef> = {
  deus_hospitis: {
    id: 'deus_hospitis', image: '🎁', title: (s, c) => (temple(c) ? `A Letter from ${town(s, c)}` : `A God from ${town(s, c)}`),
    valid: (s, c) => { const x = recOf(s, c); return !!player(s)?.alive && !!x && !x.at && stands(s, pidOf(c)) && !atWarWithRome(s, pidOf(c)); },
    text: (s, c) => `${openingText(OPEN, s, c)} ${bodyOf(s, c)} Their regard for your house stands at ${num(youNow(s, c))}.`,
    options: [
      { label: 'Set it up in your household shrine, beside the Lares.',
        labelFn: (_s, c) => homeOf(c)?.label ?? `Set ${deusOf(c).short} up in your household shrine, beside the Lares.`,
        hidden: (_s, c) => temple(c),
        blocked: (_s, c) => (temple(c) ? 'There is no image to set up.' : null),
        hint: (s, c) => `Free. ${homeHint(c)}. ${cap(regardHint(s, c, DEUS.homeRegard))}`,
        effect: (s, c) => {
          const heal = healing(c);
          mark(s, c, 'home');
          const text = homeOf(c)?.text ?? (heal
            ? `You have ${deusOf(c).short} set up in your household shrine, beside the Lares, and the household prays before it for you; the remedy is made up and taken as the letter says`
            : `You set ${deusOf(c).short} up in your household shrine, beside the Lares and the Penates, and the household lights a lamp before it`);
          return fx.join(text, heal ? fx.health(s, DEUS.healHealth) : '', fx.stress(s, DEUS.homeStress), moveRegard(s, c, DEUS.homeRegard));
        } },
      { label: 'Give it to a temple of Rome, with both your names on the base.',
        labelFn: (s, c) => `Give ${deusOf(c).short} to ${romanOf(s, c) ?? 'a temple of Rome'}, with both your names on the base.`,
        hidden: (_s, c) => temple(c),
        blocked: (s, c) => {
          if (temple(c)) return 'There is no image to give.';
          if (!s.player.inRome) return 'You must be in Rome to dedicate it.';
          if (s.year >= TEMPLES_SHUT) return 'The law has shut the temples.';
          if (!romanOf(s, c)) return deusOf(c).noRoman?.(s.year) ?? `Rome has no temple of ${deusOf(c).god}.`;
          return s.player.money < DEUS.templeCost ? `You need ${den(DEUS.templeCost)} for the base and the inscription.` : null;
        },
        hint: (s, c) => {
          const sus = suspectOf(s, c);
          return `Costs ${den(DEUS.templeCost)}. Pietas +${DEUS.templePietas}, popularity +${DEUS.templePop}. ${cap(regardHint(s, c, DEUS.templeRegard))}: ${pro(c).his} god stands in Rome${sus ? `. ${sg(DEUS.suspectStanding)} standing with the optimates: ${sus}` : ''}`;
        },
        effect: (s, c) => {
          const where = romanOf(s, c) ?? 'a temple of Rome';
          const sus = suspectOf(s, c);
          mark(s, c, 'temple', where);
          return fx.join(`${cap(deusOf(c).short)} goes up in ${where}, with ${nameOf(c)}'s name cut on the base beside yours`, fx.money(s, -DEUS.templeCost), pietas(s, DEUS.templePietas), fx.popularity(s, DEUS.templePop), moveRegard(s, c, DEUS.templeRegard), sus ? fx.standing(s, 'optimates', DEUS.suspectStanding) : '');
        } },
      { label: 'Send a gift to the Temple in Jerusalem.',
        hidden: (_s, c) => !temple(c),
        blocked: (s, c) => (!temple(c) ? 'He asked for no gift to the Temple.' : s.player.money < giftOf(c) ? `You need ${den(giftOf(c))} for a gift worthy of the Temple.` : null),
        hint: (s, c) => `Costs ${den(giftOf(c))}. ${cap(regardHint(s, c, DEUS.jerusalemRegard))}: a Roman friend's gift is remembered at the Temple`,
        effect: (s, c) => {
          mark(s, c, 'jerusalem');
          return fx.join(`Your gift goes up to Jerusalem with ${nameOf(c)}'s next caravan, and the priests receive it as they receive the gifts of kings`, fx.money(s, -giftOf(c)), moveRegard(s, c, DEUS.jerusalemRegard));
        } },
      { label: 'Thank him, and put it away in a chest.',
        labelFn: (_s, c) => (temple(c) ? `Write to thank ${pro(c).him}.` : `Thank ${pro(c).him}, and put ${deusOf(c).short} away in a chest.`),
        hint: (s, c) => `Free. ${cap(regardHint(s, c, temple(c) ? DEUS.thanksRegard : DEUS.chestRegard))}`,
        effect: (s, c) => {
          if (temple(c)) {
            mark(s, c, 'thanks');
            return fx.join(`You write to thank ${nameOf(c)} for ${pro(c).his} prayers and ${pro(c).his} letter`, moveRegard(s, c, DEUS.thanksRegard));
          }
          mark(s, c, 'kept');
          return fx.join(`You write your thanks, and ${deusOf(c).short} goes into a chest in the storeroom`, moveRegard(s, c, DEUS.chestRegard));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
