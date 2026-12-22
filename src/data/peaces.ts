// Peace that holds (Round 437): the dated peaces Rome kept with the powers beyond its frontiers, and the dates by which
// the great wars of data/histwars.ts were over.
//
// A held peace stops the random wars under the power's name: its raids across the frontier (engine/foreign.ts
// raidChance, which the envoys' hints read) and its rising in a province's yearly draw (engine/military.ts yearlyWars,
// through engine/foreignState.ts warTemper). A war Rome votes itself (engine/bellum.ts) and a great war of
// data/histwars.ts are not random: they keep their own rules. Only peaces the sources date are here. A window runs from
// the year the peace was made, or from the January after it where its war was still being fought that year (the year's
// random wars are drawn in January), to the last year before the war that broke it, both inclusive.
import type { GameState } from '../engine/types';
import { imperialNames } from '../engine/factionNames';
import { POWER_DEFS } from './powers';

export interface PeaceDef {
  id: string;
  /** The power (data/powers.ts) the peace binds: the enemy name it stops is the power's warName. */
  power?: string;
  /** Enemy names of data/world.ts that the peace binds and no power owns (the Marcomanni and the Quadi). */
  foes?: string[];
  /** The first and the last year the peace holds, both inclusive. */
  from: number;
  to: number;
  /** The peace in a sentence. */
  text: string;
  /** The ancient sources for the peace and for the war that ended it. */
  source: string;
  /** The condition in this game's history that made the peace (none: it holds by its dates alone). */
  made?: (s: GameState) => boolean;
}

/** The emperors made these peaces: a game whose Republic never became the Principate has none of them. */
const principate = (s: GameState): boolean => imperialNames(s);
/** Dardanus was sworn in this game: the first war with Mithridates (data/histwars.ts mithridates) ended with its last
 *  chapter won, or it never broke out in this game and history's peace stands. */
const dardanusSworn = (s: GameState): boolean => {
  const began = s.sflags.hw_mithridates;
  return !began || began === 'missed' || s.sflags.hwc_mithridates_dardanus === 'won';
};
/** Decebalus took Trajan's terms in this game: the first Dacian war ended at its peace (data/histwars.ts dacia `truce`,
 *  engine/histwars.ts truceMonthly), or it never broke out in this game and history's peace stands. */
const decebalusKnelt = (s: GameState): boolean => {
  const began = s.sflags.hw_dacia;
  return imperialNames(s) && (!began || began === 'missed' || s.sflags.hwt_dacia !== undefined);
};

export const PEACES: PeaceDef[] = [
  // Sulla sends Aulus Gabinius to tell Murena not to fight Mithridates, who has kept the treaty of Dardanus, and makes
  // the king friends with Ariobarzanes again (Appian, Mithridatic Wars 64–66). The king's envoys never get the treaty in
  // writing, and he arms (Appian, Mithridatic Wars 67–69; Plutarch, Lucullus 7). The third war begins when Nicomedes
  // dies and leaves Bithynia to Rome (Appian, Mithridatic Wars 70–71).
  { id: 'pontus_dardanus', power: 'pontus', from: -81, to: -75, made: dardanusSworn,
    text: 'Since Sulla called Murena off, the peace of Dardanus has held: Mithridates arms in Pontus but keeps out of the Roman province.',
    source: 'Appian, Mithridatic Wars 64–71; Plutarch, Lucullus 7' },
  // Tigranes the Great (Strabo 11.14.15) never fights a Roman army until Appius Claudius demands that he give up
  // Mithridates and Lucullus crosses the Euphrates, 69 BC (Plutarch, Lucullus 21–24; Appian, Mithridatic Wars 84).
  // Armenia has no warName (data/powersEast.ts), so no random war bears its name: this entry is for any system that
  // asks whether Tigranes is at peace with Rome.
  { id: 'tigranes', power: 'armenia', from: -95, to: -70,
    text: 'Tigranes of Armenia has never met a Roman army in the field.',
    source: 'Strabo 11.14.15; Plutarch, Lucullus 21–24; Appian, Mithridatic Wars 84' },
  // The standards and prisoners of Carrhae and of Antony's war given back, 20 BC (Res Gestae 29; Suetonius, Augustus
  // 21.3; Dio 54.8.1–2). Phraates sends his sons and grandsons to Rome (Res Gestae 32; Strabo 16.1.28). Gaius Caesar and
  // Phraataces meet on an island in the Euphrates, AD 2 (Velleius 2.101). The peace ends when Artabanus sets his son
  // Arsaces on the throne of Armenia, AD 35 (Tacitus, Annals 6.31).
  { id: 'augustus_phraates', power: 'parthia', from: -20, to: 34, made: principate,
    text: 'Since the standards lost at Carrhae came home, the King of Kings has kept the peace with Rome.',
    source: 'Res Gestae 29, 32; Strabo 16.1.28; Suetonius, Augustus 21.3; Dio 54.8; Velleius 2.101; Tacitus, Annals 6.31' },
  // Lucius Vitellius, legate of Syria, and Artabanus meet on a bridge over the Euphrates; the king honours the eagles and
  // the Caesars' images and gives his son Darius as a hostage (Suetonius, Gaius 14.3; Dio 59.27.3; Josephus, Jewish
  // Antiquities 18.101–105 puts it in AD 36, and the game in July 37: engine/colloquia.ts colq_bridge). The peace ends
  // when Vologaeses sends his brother Tiridates into Armenia, AD 51–52 (Tacitus, Annals 12.50).
  { id: 'euphrates_bridge', power: 'parthia', from: 37, to: 51, made: principate,
    text: 'Artabanus has honoured the eagles on a bridge over the Euphrates, and Parthia keeps the peace.',
    source: 'Suetonius, Gaius 14.3; Dio 59.27.3; Josephus, Jewish Antiquities 18.101–105; Tacitus, Annals 12.50' },
  // After Paetus' surrender at Rhandeia, Corbulo and Tiridates agree that Tiridates lays his diadem before Nero's image
  // and takes Armenia back from Nero's hand (Tacitus, Annals 15.28–31); he is crowned in Rome, AD 66 (Suetonius, Nero 13;
  // Dio 63.1–6). Vologaeses offers Vespasian forty thousand horsemen, AD 70 (Tacitus, Histories 4.51). The peace ends
  // with Trajan's war over Armenia (Dio 68.17.1), which begins late in 113 (data/histwars.ts parthia2). Corbulo is
  // still harrying Armenia in 63 before the meeting (Tacitus, Annals 15.27), so the peace holds from 64.
  { id: 'rhandeia', power: 'parthia', from: 64, to: 112, made: principate,
    text: 'Since Rhandeia, where Tiridates agreed to take the crown of Armenia from Nero\'s hand, Rome and Parthia have kept the peace.',
    source: 'Tacitus, Annals 15.28–31; Suetonius, Nero 13; Dio 63.1–6; Tacitus, Histories 4.51; Dio 68.17.1' },
  // Hadrian gives up Trajan's conquests beyond the Euphrates and the Tigris, AD 117 (Historia Augusta, Hadrian 5.3, 9.1;
  // Eutropius 8.6.2). A Parthian war still in the preparing is stopped when he talks with Osroes, AD 123 (Historia
  // Augusta, Hadrian 12.8; engine/colloquia.ts colq_osroes, which happens only where Trajan took Ctesiphon), and he keeps
  // the Parthians friends all his reign (Historia Augusta, Hadrian 21.10–14). Antoninus holds their king back from
  // Armenia with letters alone (Historia Augusta, Antoninus Pius 9.6). The peace ends when Vologaeses invades Armenia and
  // Syria, AD 161 (Historia Augusta, Marcus 8.6; Dio 71.2.1). It holds from the January after Trajan's death whether or
  // not the summit of 123 happens in this game: the peace was Hadrian's policy before it was Osroes' word.
  { id: 'hadrian_osroes', power: 'parthia', from: 118, to: 160, made: principate,
    text: 'Since Hadrian made the Euphrates the frontier again, Rome and Parthia have kept the peace.',
    source: 'Historia Augusta, Hadrian 5.3, 9.1, 12.8, 21.10–14; Antoninus Pius 9.6; Marcus 8.6; Eutropius 8.6.2; Dio 71.2.1' },
  // After the drawn battle at Nisibis Macrinus buys peace from Artabanus with gifts and money (Dio 78.26–27; Herodian
  // 4.15). The Arsacids fall to Ardashir, AD 224 (Dio 80.3).
  { id: 'macrinus', power: 'parthia', from: 218, to: 224, made: principate,
    text: 'Since Macrinus bought peace from Artabanus after the drawn battle at Nisibis, Parthia has kept it.',
    source: 'Dio 78.26–27; Herodian 4.15; Dio 80.3' },
  // After Gordian's death early in 244 Philip buys peace from Shapur for half a million denarii (Res Gestae Divi Saporis;
  // Zosimus 1.19), so the peace holds from 245. Shapur's second campaign, for the wrong done to Armenia, comes about 252
  // and takes Antioch (Res Gestae Divi Saporis).
  { id: 'philip_shapur', power: 'persia', from: 245, to: 251, made: principate,
    text: 'Since Philip bought peace from Shapur for half a million denarii, the Persians have kept it.',
    source: 'Res Gestae Divi Saporis; Zosimus 1.19' },
  // Galerius beats Narseh in 298, and the peace of Nisibis gives Rome five provinces beyond the Tigris, the crowning of
  // Iberia's king and all trade through Nisibis (Peter the Patrician, fragments 13–14; Eutropius 9.25;
  // engine/colloquia.ts colq_nisibis), from the January after the war. It holds until Constantine's last year, when he
  // is preparing a Persian war (Eusebius, Life of Constantine 4.56–57). Shapur II's wars come after him
  // (data/powersEast.ts), the third siege of Nisibis in 350 among them (Julian, Orations 1–2).
  { id: 'nisibis', power: 'persia', from: 299, to: 335, made: principate,
    text: 'The peace of Nisibis holds: the Tigris is the frontier, and all trade between the two empires passes through Nisibis.',
    source: 'Peter the Patrician, fragments 13–14; Eutropius 9.25; Eusebius, Life of Constantine 4.56–57' },
  // Jovian's peace of thirty years, made as Julian's war ends in 363, gives up Nisibis, Singara and the five provinces,
  // and binds Rome not to help Armenia (Ammianus 25.7.9–14). Shapur's moves in Armenia bring Valens' generals against the
  // Persians in 371 (Ammianus 27.12, 29.1.1–3).
  { id: 'jovian', power: 'persia', from: 364, to: 370, made: (s) => principate(s) && s.sflags.lr_persia363 !== undefined, // no peace without Julian's march (engine/military.ts)
    text: 'Jovian\'s peace of thirty years holds: Nisibis is Persian, and Rome has promised not to help Armenia.',
    source: 'Ammianus 25.7.9–14, 27.12, 29.1.1–3' },
  // Persian envoys come to Theodosius at Constantinople to ask for peace, 384 (Orosius 7.34.8). Arcadius makes
  // Yazdegerd the guardian of his son, and the king keeps the peace all his life (Procopius, Wars 1.2.1–10). The next war
  // comes in 421 (Socrates, Church History 7.18), past the game's years.
  { id: 'theodosius', power: 'persia', from: 384, to: 420, made: principate,
    text: 'Since the Persian envoys came to Theodosius to ask for peace, the two empires have kept it.',
    source: 'Orosius 7.34.8; Procopius, Wars 1.2.1–10; Socrates, Church History 7.18' },
  // Beaten by the Marcomanni, Domitian makes peace with Decebalus in 89, who sends his brother Diegis and is given money
  // and craftsmen of every trade (Dio 67.7.1–4); the yearly payments gall Trajan, whose first war comes in 101 (Dio
  // 68.6.1). The sources do not say in which month of 89: the game holds the peace from that January, as
  // data/powersWest.ts makes Dacia Rome's client from 89.
  { id: 'domitian_decebalus', power: 'dacians', from: 89, to: 100, made: principate,
    text: 'Since Domitian made peace with Decebalus, who is paid a yearly sum, the Dacians have kept it.',
    source: 'Dio 67.7.1–4, 68.6.1' },
  // Trajan's first war ends in 102: Decebalus, his sister taken and his capital in danger, comes before Trajan, throws
  // away his arms and takes the terms, and a garrison is left at Sarmizegetusa (Dio 68.9.4–7). The peace holds from the
  // month it is made in this game (decebalusKnelt: the first war is over in September 102) to the end of 104. He breaks
  // it, the Senate declares him an enemy again (Dio 68.10.3–4), and the second war comes in 105 (data/histwars.ts dacia
  // `truce`).
  { id: 'trajan_decebalus', power: 'dacians', from: 102, to: 104, made: decebalusKnelt,
    text: 'Since Decebalus knelt before Trajan in his camp and took his terms, the Dacians have kept the peace.',
    source: 'Dio 68.9.4–7, 68.10.3–4' },
  // On his father's death Commodus makes peace with the Marcomanni and the Quadi: captives and deserters given back, grain
  // and soldiers sent each year, and their assemblies held only under a centurion's eye (Dio 73.2.1–4); bought with
  // money, says Herodian (1.6.8–9). No new war with either is recorded for the rest of his reign, to the end of 192.
  // Marcus' war still burns in January 180, so the peace holds from 181.
  { id: 'commodus_180', foes: ['the Marcomanni', 'the Quadi'], from: 181, to: 192, made: principate,
    text: 'Since Commodus made peace on his father\'s death, the Marcomanni and the Quadi have kept it.',
    source: 'Dio 73.2.1–4; Herodian 1.6.8–9' },
  // Constantine's war in 332 ends with a treaty and King Ariaric's son as a hostage (Origo Constantini 31; Eusebius, Life
  // of Constantine 4.5); the war is fought early that year, so the peace holds from 333. The Goths keep it until they
  // send men to the usurper Procopius and Valens makes war on them, 367 (Ammianus 26.10.3, 27.5.1).
  { id: 'constantine_goths', power: 'goths', from: 333, to: 366, made: principate,
    text: 'The Goths keep the treaty they swore to Constantine, with a king\'s son as a hostage.',
    source: 'Origo Constantini 31; Eusebius, Life of Constantine 4.5; Ammianus 26.10.3, 27.5.1' },
];

const holdsNow = (s: GameState, p: PeaceDef): boolean => s.year >= p.from && s.year <= p.to && (!p.made || p.made(s));

/** The dated peace that holds with the power this year, if any. */
export function peaceWith(s: GameState, power: string): PeaceDef | undefined {
  return PEACES.find((p) => p.power === power && holdsNow(s, p));
}

/** The dated peace that binds an enemy name of data/world.ts this year (a power's warName, or a people no power owns). */
export function peaceOver(s: GameState, foe: string): PeaceDef | undefined {
  return PEACES.find((p) => (p.foes?.includes(foe) || (!!p.power && POWER_DEFS[p.power]?.warName === foe)) && holdsNow(s, p));
}

// ————— the great wars end by their dates —————

export interface WarEnd {
  /** The last year the war may still burn: at the end of that year's campaigning (October) it is over. */
  by: number;
  /** How history ended it: Rome won the last battle, or lost it (Carrhae, Abritus). */
  won: boolean;
  /** The ancient sources for the end. */
  source: string;
}

/** October: the end of the campaigning season (engine/histwars.ts fights chapters from March to October). */
export const END_MONTH = 9;

/** A great war of data/histwars.ts that runs late is ended in October of `by` with its own last chapter, fought as
 *  history fought it (engine/histwars.ts). `by` is two years after the last battle's year, so a war that broke out late
 *  in its window still has time to reach it; the slave war is ended a year after the Silarus, for Crassus and Pompey are
 *  consuls in 70 BC with the war behind them (Plutarch, Crassus 12.1; Appian, Civil Wars 1.121); and the Dacian war,
 *  whose two wars break out on their own dates, in the year of Sarmizegetusa (Round 479). */
export const WAR_ENDS: Record<string, WarEnd> = {
  numantia: { by: -131, won: true, source: 'Appian, Iberica 97–98' },
  servile: { by: -132, won: true, source: 'Diodorus 34/35.2.20–23' },
  aristonicus: { by: -129, won: true, source: 'Strabo 14.1.38; Livy, Summary 59; Florus 1.35' },
  jugurtha: { by: -103, won: true, source: 'Sallust, Jugurtha 113; Plutarch, Marius 10' },
  cimbri: { by: -99, won: true, source: 'Plutarch, Marius 25–27' },
  mithridates: { by: -83, won: true, source: 'Plutarch, Sulla 22–24; Appian, Mithridatic Wars 54–58' },
  lucullus: { by: -64, won: true, source: 'Plutarch, Pompey 32; Appian, Mithridatic Wars 98–101' },
  gaul: { by: -50, won: true, source: 'Caesar, Gallic War 7.68–90' },
  hannibal: { by: -200, won: true, source: 'Polybius 15.9–16; Livy 30.32–35' },
  social: { by: -86, won: true, source: 'Appian, Civil Wars 1.53' },
  spartacus: { by: -70, won: true, source: 'Appian, Civil Wars 1.116–120; Plutarch, Crassus 10–11' },
  sertorius: { by: -71, won: true, source: 'Plutarch, Sertorius 26–27; Appian, Civil Wars 1.113–115' },
  jewish: { by: 75, won: true, source: 'Josephus, Jewish War 7.252–406' },
  batavi: { by: 72, won: true, source: 'Tacitus, Histories 5.14–26' },
  carrhae: { by: -51, won: false, source: 'Plutarch, Crassus 23–31; Dio 40.21–27' },
  // the Dacian war breaks out only in 101 and its second war only in 105 (data/histwars.ts dacia `truce`): no game
  // runs it late, and no life sees Decebalus in arms after the year his capital fell
  dacia: { by: 106, won: true, source: 'Dio 68.14' },
  parthia2: { by: 118, won: true, source: 'Dio 68.30–33; Historia Augusta, Hadrian 5.3, 6.3' },
  goths: { by: 253, won: false, source: 'Zosimus 1.23–24; Aurelius Victor 29' },
};
