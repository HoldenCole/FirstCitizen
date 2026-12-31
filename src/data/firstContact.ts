// The year Rome first dealt with each power beyond the frontier (R418): by embassy, treaty or battle, as the sources
// tell it. A people Rome has not yet met is offered neither an embassy of friendship nor a war (engine/bellum.ts), and
// a meeting that falls inside the game (from 227 BC, the first start) is told by a world line in its year
// (engine/firstContact.ts), unless a dated line of data/foreignNews.ts tells it already (`told`). Peoples Rome met
// before the first start keep their old year without a line. A meeting may come before the power's own years
// (data/powers*.ts `from`): Rome knew the Jews, the Numidians and Palmyra before they stood as the powers the map
// shows. Years are BC negative.
import type { GameState } from '../engine/types';

export interface FirstContact {
  /** the year Rome first dealt with them */
  year: number;
  /** the month of the world line (0 January … 11 December); without one, a month fixed by the power's id */
  month?: number;
  /** how it came about: the world line itself for a meeting inside the game, a short note for an older one */
  how: string;
  /** the sources, with any doubt */
  source: string;
  /** a meeting inside the game told elsewhere, and where: no line of its own */
  quiet?: string;
  /** the year from which everybody in Rome could have named their king, though no envoy had gone to him yet (R852) */
  known?: number;
  /** ids of dated lines in data/foreignNews.ts that tell the meeting: the line waits for them, and is not logged once one is heard */
  told?: string[];
  /** ids of dated lines in data/foreignNews.ts the meeting follows: the line waits until they are heard (never, if they are not heard that year) */
  waits?: string[];
  /** the great war's chapter the meeting follows (data/histwars.ts): while that war burns and the chapter has not been
   *  won, the line waits; if the war ends without it, the line is not told (a war that never began does not hold it) */
  after?: { war: string; chapter: string };
  /** a friendship Rome made with them before data/powers*.ts gives them a friendly footing */
  friend?: { year: number; source: string };
  /** how the news names them while Rome has not dealt with them, when a power Rome knows is at war with them: a
   *  rumour of a people, not a court with its king's name (R461: engine/foreignWars.ts, engine/foreign.ts worldNews).
   *  A plural ("the horsemen from beyond the Euphrates") */
  rumour?: string;
  /** the quarrel of data/rivalries.ts whose war the meeting's own line answers (Rome's envoys sent to make peace between
   *  the kings): in its year no plea about that war is heard or answered beside it (engine/foreignWars.ts answered) */
  answers?: string;
  /** the meeting is Antony's or Augustus' doing: not told where Caesar lost his war or outlived the Ides (engine/timeline.ts heirsHistory) */
  heirs?: true;
}

/** The first year a game can start in (data/scenarios.ts, Hannibal at the Gates, a boy's start): older meetings carry no line. */
export const FIRST_START = -227;

export const FIRST_CONTACT: Record<string, FirstContact> = {
  // ————— the West (data/powersWest.ts) —————
  carthage: {
    year: -509, how: 'The first treaty, made in the first year after the kings were driven out.',
    source: 'Polybius 3.22.1–4 ("there shall be friendship between the Romans and the Carthaginians")',
    friend: { year: -509, source: 'Polybius 3.22.4' },
  },
  gauls: {
    year: -390, how: 'The Senones at the Allia, who went on to take Rome.',
    source: 'Livy 5.35–38; Polybius 1.6.2, 2.18.2 (who dates the sack to 387/386 BC)',
    // the Aedui, "brothers and kinsmen of the Roman people", allies when the Allobroges ravaged their land in 122/121 BC
    friend: { year: -121, source: 'Livy, Periochae 61; Caesar, Gallic War 1.33.2; Strabo 4.3.2' },
  },
  germans: {
    rumour: 'the peoples beyond the Rhine',
    // data/powers counts the Cimbri as Germans (engine/foreignState.ts HIST_WAR_POWER)
    year: -113, how: 'The Cimbri at Noreia, where they cut a consul\'s army to pieces.',
    source: 'Appian, Celtica 13; Livy, Periochae 63',
    quiet: 'the Cimbric War of data/histwars.ts (cimbri, with Noreia) tells their coming',
  },
  iberians: {
    year: -226, how: 'The Ebro treaty, and the friendship of Saguntum that Rome had taken up some years before Hannibal.',
    source: 'Polybius 2.13.7, 3.30.1',
    quiet: 'the treaty is told in its month (data/historyLock.ts DATED_NEWS ebro)',
  },
  mauri: {
    rumour: 'the Moors beyond Numidia',
    year: -111,
    how: 'Envoys of Bocchus, king of the Moors, have come to Rome to ask for a treaty and the friendship of the Roman people. Until now the Moors were a name to Rome and nothing more, and a few senators who would sell anything are keeping the envoys from an answer.',
    source: 'Sallust, Jugurtha 19.7 ("known to us neither in war nor in peace"), 80.4 ("at the beginning of this war")',
  },
  macedon: {
    rumour: 'the Macedonians',
    // after Trasimene, among the embassies that closed the year; Demetrius had run to Philip two years before (Polybius 3.19.8)
    year: -217, month: 9, known: -219,
    how: 'The Senate has sent envoys to King Philip of Macedon, to demand that he give up Demetrius of Pharos, who fled to his court when Rome beat him in Illyria.',
    source: 'Livy 22.33.3',
  },
  illyrians: {
    year: -230, how: 'The envoys sent to Queen Teuta over the pirates, one of whom was murdered on his way home.',
    source: 'Polybius 2.8; Appian, Illyrian Wars 7',
  },
  thracians: {
    rumour: 'the Thracian tribes',
    // Thracians had fought in Philip's armies before, but this is the first meeting with their own peoples
    year: -188,
    how: 'Thracian tribesmen have fallen on a Roman army in a wooded pass as it marched home from Asia through their country, and carried off part of its baggage.',
    source: 'Livy 38.40–41',
  },
  dacians: {
    rumour: 'the tribes beyond the Danube',
    year: -74,
    how: 'The proconsul of Macedonia has marched as far as the Danube and looked across the river at the dark forests of the Dacians, but he would not lead his army into them.',
    source: 'Florus 1.39.6 ("Curio came as far as Dacia, but shrank from the darkness of its forests"); Eutropius 6.2.2',
  },
  britons: {
    rumour: 'the Britons beyond the Ocean',
    year: -55, month: 6,
    how: 'Envoys from several states of Britain, the island beyond the Ocean, have crossed to the Roman commander in Gaul to promise hostages and obedience. It is the first time the Britons have dealt with Rome.',
    source: 'Caesar, Gallic War 4.20–21 (the crossing, 4.22–36)',
  },
  caledonians: {
    rumour: 'the tribes of the far north of Britain',
    // the power's own first year (data/powersWest.ts); Agricola's third summer, AD 79 if he came to Britain in 77
    year: 79,
    how: 'In Britain, the governor\'s army has marched north into country no Roman had seen, and wasted the lands of new peoples as far as the estuary of the Tay.',
    source: 'Tacitus, Agricola 22.1 ("the third year of campaigns opened up new peoples"), 25–38',
  },
  celts: {
    year: -225, how: 'The Gaesatae, spearmen from the Alps and the Rhône, beaten at Telamon.',
    source: 'Polybius 2.22.1–2, 2.28–31',
    quiet: 'the battle is told in its month (data/historyLock.ts DATED_NEWS telamon)',
  },
  sarmatians: {
    rumour: 'the horsemen of the steppe',
    year: -74, how: 'The Royal Sarmatians and the Iazyges among the allies Mithridates gathered against Rome.',
    source: 'Appian, Mithridatic Wars 69; their kings later sought Rome\'s friendship by envoys (Res Gestae 31.2)',
    quiet: 'the war with Mithridates and Tigranes (data/histwars.ts lucullus) tells the war they came to',
  },
  goths: {
    rumour: 'the peoples beyond the Danube',
    // the Gutones of Pliny (4.99) and Tacitus (Germania 44) were a name; the first dealings are the raid of 238
    year: 238,
    how: 'The Goths, a people from beyond the Danube whose name is new in Rome, have crossed the river and fallen on the cities of the Black Sea.',
    source: 'Historia Augusta, Maximus and Balbinus 16.3; Dexippus, fragment 20 (Jacoby)',
    told: ['histria'],
  },

  // ————— the East (data/powersEast.ts) —————
  pergamon: {
    rumour: 'the men of Pergamon',
    year: -211,
    how: 'Rome has made a treaty with the Aetolians against King Philip, and King Attalus of Pergamon is named in it as a friend who may share its terms.',
    source: 'Livy 26.24.9',
  },
  seleucids: {
    rumour: 'the Syrians',
    // the envoys met King Attalus at Athens in the spring and sailed on to Antiochus and Ptolemy (Polybius 16.25–27),
    // months before Antiochus beat the Egyptians at Panium (data/foreignNews.ts panium)
    year: -200, month: 3, answers: 'syria_egypt',
    how: 'Roman envoys bound for the East are to make peace between King Antiochus of Syria and the boy king of Egypt, whose lands Antiochus has been taking.',
    source: 'Polybius 16.27.5; Livy 31.2.3–4 (a letter of the Senate to "King Seleucus", Suetonius, Claudius 25.3, is doubted)',
    friend: { year: -188, source: 'the peace of Apamea: "there shall be friendship between Antiochus and the Romans for all time" (Polybius 21.42.1; Livy 38.38.2)' },
  },
  ptolemies: {
    year: -273, how: 'The embassy of Ptolemy Philadelphus, and the friendship made that year.',
    source: 'Livy, Periochae 14; Dionysius 20.14; Justin 18.2.9',
  },
  pontus: {
    rumour: 'the men of Pontus on the Black Sea',
    year: -183, answers: 'pontus_pergamon',
    how: 'Envoys of King Pharnaces of Pontus and of King Eumenes of Pergamon have come before the Senate, each accusing the other in their war, and the Senate is sending envoys of its own to look into it.',
    source: 'Polybius 23.9.1–3, 24.1.1–3',
  },
  bithynia: {
    rumour: 'the Bithynians',
    year: -205,
    how: 'King Prusias of Bithynia is written into the peace Rome has made with King Philip at Phoenice, on Philip\'s side.',
    source: 'Livy 29.12.14 (the Scipios\' letter to Prusias in 190 BC: Polybius 21.11; Livy 37.25.4–14)',
  },
  galatians: {
    rumour: 'the Gauls of Asia',
    // Magnesia, December 190 or January 189 BC
    year: -190, month: 11,
    how: 'At Magnesia the Galatians of Asia, horse and foot, stood in King Antiochus\' line against the Roman legions.',
    source: 'Livy 37.40.5–10; Appian, Syrian Wars 32',
  },
  cappadocia: {
    rumour: 'the Cappadocians',
    year: -190, month: 11,
    how: 'Two thousand Cappadocians sent by King Ariarathes fought for King Antiochus at Magnesia, and the king must now answer to Rome for them.',
    source: 'Livy 37.40.10 ("duo milia Cappadocum, ab Ariarathe missi"), 38.37.5–6',
  },
  commagene: {
    rumour: 'the men of Commagene on the Euphrates',
    year: -64, after: { war: 'lucullus', chapter: 'lycus' },
    how: 'Antiochus of Commagene, whose small kingdom lies on the Euphrates, has made his peace with the Roman commander in the East and is counted a friend of the Roman people.',
    source: 'Appian, Mithridatic Wars 106, 117',
  },
  armenia: {
    rumour: 'the Armenians',
    // the power's own first year (data/powersEast.ts); Rome dealt with Armenia again only under Lucullus
    year: -189,
    how: 'Artaxias and Zariadris, who governed Armenia for King Antiochus, have gone over to Rome since his defeat, and Rome lets them call themselves kings.',
    source: 'Strabo 11.14.5, 11.14.15',
  },
  caucasus: {
    rumour: 'the peoples of the Caucasus',
    // Iberia, in the spring after Pompey's winter on the Cyrus, once he had won by the Lycus (data/histwars.ts lucullus,
    // lycus) and followed Mithridates north: King Artoces sent envoys with words of friendship while he made ready to
    // attack, and Pompey struck first, seized the pass and drove him across the Cyrus (Dio 37.1.1–4; Plutarch, Pompey
    // 34.4–5). The Saturnalia attack of 66 BC was the Albanians' (albania, below); no source has Rome deal with the
    // Iberians before this spring.
    year: -65, month: 3, after: { war: 'lucullus', chapter: 'lycus' },
    how: 'Artoces, king of the Iberians of the Caucasus, sent envoys to Pompey with words of friendship while he made ready to fall on him. Pompey struck first, seized the pass and drove the king across the river Cyrus.',
    source: 'Dio 37.1.1–4; Plutarch, Pompey 34.4–5',
  },
  albania: {
    rumour: 'the herdsmen by the Caspian Sea',
    // after Pompey's night victory by the Lycus (data/histwars.ts lucullus, lycus), as he followed Mithridates north
    // and wintered on the Cyrus; the Albanians had first let him pass (Plutarch, Pompey 34.1)
    year: -66, month: 11, after: { war: 'lucullus', chapter: 'lycus' },
    how: 'In the Saturnalia, Oroeses, king of the Albanians beyond the Caucasus, fell on the Roman army in its winter camps with forty thousand men, and was beaten off.',
    source: 'Dio 36.54.1–2; Plutarch, Pompey 34.1',
  },
  bosporus: {
    rumour: 'the Greeks of the Bosporus',
    // after Mithridates' death (data/foreignNews.ts mithridates_dies, month 4)
    year: -63, month: 6, waits: ['mithridates_dies'],
    how: 'Pharnaces, the son who turned the army against Mithridates, has sent his father\'s body to the Roman commander with gifts and asked to keep the Bosporan kingdom; he has been granted it, and named a friend and ally of the Roman people.',
    source: 'Appian, Mithridatic Wars 113; Plutarch, Pompey 42; Dio 37.14.1–2',
  },
  judaea: {
    rumour: 'the Jews',
    // before the power's own years: Judaea stands as a kingdom from 140 BC (data/powersEast.ts)
    year: -161,
    how: 'Envoys of Judas Maccabaeus, who leads the Jews against the Seleucid king, have come to Rome, and the Senate has made a treaty of friendship and alliance with the nation of the Jews.',
    source: '1 Maccabees 8.17–32; Josephus, Jewish Antiquities 12.414–419; Justin 36.3.9',
  },
  nabataeans: {
    rumour: 'the Arabs of the desert',
    year: -65, after: { war: 'lucullus', chapter: 'lycus' }, answers: 'nabataea_judaea',
    how: 'A Roman legate come down to Damascus has ordered Aretas, king of the Nabataean Arabs, to raise his siege of Jerusalem or be counted an enemy of the Roman people, and the king has marched away.',
    source: 'Josephus, Jewish War 1.127–128; Jewish Antiquities 14.29–33',
  },
  arabia_felix: {
    rumour: 'the Arabs of the incense country',
    year: -26, heirs: true,
    how: 'The prefect of Egypt, Aelius Gallus, is building ships on the Arabian Gulf to carry an army to Arabia Felix, the incense country of the Sabaeans, to win its kings as friends or conquer them.',
    source: 'Strabo 16.4.22–23; Res Gestae 26.5; Dio 53.29.3–8',
  },
  kush: {
    rumour: 'the Aethiopians beyond Egypt',
    // the stele is dated 16 April 29 BC; Petronius' war with the Candace followed in 25–21 BC (Strabo 17.1.54)
    year: -29, month: 3, heirs: true,
    how: 'At Philae, by the First Cataract, the prefect of Egypt has heard envoys of the Aethiopians of Meroë, and boasts on a stone he has set up there that he has taken their king under the protection of the Roman people.',
    source: 'the Philae stele of Cornelius Gallus (ILS 8995; OGIS 654)',
  },
  cretans: {
    rumour: 'the Cretans',
    year: -189,
    how: 'A Roman praetor with the fleet has called at Crete and ordered its cities to stop their wars and give back the Roman and Italian captives held in their towns and fields. Only Gortyn has given any back.',
    source: 'Livy 37.60.3–6 ("captivos praeter Gortynios nulli reddiderunt")',
  },
  palmyra: {
    rumour: 'the merchants of Palmyra',
    // before the power's own years: Palmyra stands as a power from AD 260 (data/powersEast.ts)
    year: -41, heirs: true,
    how: 'Roman horsemen sent from Syria have ridden on Palmyra, a town of rich merchants in the desert between Rome and Parthia; its people carried their goods across the Euphrates and left the horsemen an empty town.',
    source: 'Appian, Civil Wars 5.9',
  },
  persia: {
    rumour: 'the Persians',
    year: 230,
    how: 'Letters from the governors of Syria and Mesopotamia: Ardashir, the Persian who overthrew the Parthian kings, has crossed the Tigris with a great army, and is overrunning Roman Mesopotamia and threatening Syria.',
    source: 'Herodian 6.2.1–2; Dio 80.3.1–4.1',
  },
  india: {
    rumour: 'the Indians',
    // the embassy that reached Caesar at Samos in 20 BC is data/foreignNews.ts india_samos
    year: -25, heirs: true,
    how: 'Envoys from a king of India have reached Tarraco in Spain to seek the friendship of the Roman people. No Roman general has seen an embassy from India before.',
    source: 'Orosius 6.21.19; Res Gestae 31.1 ("never seen before with any Roman general"); Suetonius, Augustus 21.3',
  },

  // ————— the Greeks (data/powersGraecia.ts, R471) —————
  massilia: {
    year: -390, how: 'Friends since the days of the kings, the Massiliots sent gold towards the ransom when the Gauls took Rome.',
    source: 'Justin 43.3.4, 43.5.3, 43.5.8–10 (the friendship from Tarquinius Priscus, the treaty on equal terms, the gold for the ransom)',
    friend: { year: -390, source: 'Justin 43.5.3, 43.5.10' },
  },
  syracuse: {
    year: -263, how: 'King Hiero made peace and friendship with the consuls in the second year of the first war with Carthage, and has kept it since.',
    source: 'Polybius 1.16.5–10; Diodorus 23.4.1; Zonaras 8.16 (made perpetual in 248 BC)',
    friend: { year: -263, source: 'Polybius 1.16.9–10' },
  },
  aetolians: {
    year: -228, how: 'Envoys of the consul Postumius told the League why Rome had crossed the sea against the Illyrian queen.',
    source: 'Polybius 2.12.4 (Postumius\' envoys to the Aetolians and the Achaeans after the Illyrian war)',
  },
  achaeans: {
    year: -228, how: 'Envoys of the consul Postumius told the League why Rome had crossed the sea against the Illyrian queen.',
    source: 'Polybius 2.12.4–6 (the Achaeans welcomed the envoys; Corinth then admitted Romans to the Isthmian games)',
  },
  rhodes: {
    year: -306, how: 'Friends of Rome for generations, the Rhodians have never sworn a treaty with it, so as to keep their hands free.',
    source: 'Polybius 30.5.6–8 (some hundred and forty years of friendship without a treaty by 167 BC)',
    friend: { year: -306, source: 'Polybius 30.5.6' },
  },
  // ————— the two in data/powers.ts —————
  numidia: {
    rumour: 'the Numidians',
    // before the power's own years: Masinissa's kingdom stands from 206 BC (data/powers.ts)
    year: -213,
    how: 'The Roman generals in Spain have sent centurions to Syphax, king of the Numidians, to win his friendship against Carthage, and one of them stays at his court to drill his foot soldiers in the Roman way.',
    source: 'Livy 24.48.2–13',
  },
  parthia: {
    rumour: 'the horsemen from beyond the Euphrates',
    year: -96,
    how: 'On the bank of the Euphrates a Roman governor has received Orobazus, envoy of the Parthian king, who came to ask for the friendship and alliance of the Roman people: the first time the Parthians have dealt with Rome.',
    source: 'Plutarch, Sulla 5.4–5; Livy, Periochae 70 (1 Maccabees 15.22 has a consul write to "Arsaces" in 139 BC, but Plutarch makes Sulla the first Roman to deal with the Parthians)',
    told: ['orobazus'],
  },
};

/** The month a meeting falls in: its own, or one fixed by the power's id (as engine/foreign.ts newsMonth does). */
export function contactMonth(id: string): number {
  const c = FIRST_CONTACT[id];
  if (c?.month !== undefined) return c.month;
  const key = `fc_${id}`;
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % 12;
}

/** Has Rome dealt with this power by now: its year and month have come, or the game made a dealing of its own first (a
 *  friendship sought, a war followed under its name, a peace). A power with no entry counts as met. */
export function metRome(s: GameState, id: string): boolean {
  const c = FIRST_CONTACT[id];
  if (!c) return true;
  if (s.year > c.year || (s.year === c.year && s.month >= contactMonth(id))) return true;
  return s.flags[`amicitia_${id}`] !== undefined || s.sflags[`fw_${id}`] !== undefined || s.sflags[`peace_${id}`] !== undefined;
}

/** Rome knows this power now (R461): it has met it (metRome), the line telling the meeting has been told (fc_<id>, set by
 *  engine/firstContact.ts), or a dated line that tells the meeting has been heard (Orobazus on the Euphrates, told in
 *  its own month). The world's news names a power only once Rome knows it: no line of its rise, its wars or its kings
 *  before (engine/foreign.ts, engine/foreignWars.ts); a war of a power Rome knows against one it does not is told as a
 *  rumour of a people (`rumour`). The World tab can read the same to leave an unknown court off the map's names. */
export function knownToRome(s: GameState, id: string): boolean {
  if (metRome(s, id) || s.flags[`fc_${id}`] !== undefined || s.year >= (FIRST_CONTACT[id]?.known ?? Infinity)) return true;
  return !!FIRST_CONTACT[id]?.told?.some((n) => s.flags[`fn_${n}`] !== undefined);
}

/** How the news names a people Rome does not know yet: its rumour ("the horsemen from beyond the Euphrates"), else the
 *  people itself as given. */
export function rumourOf(id: string, people: string): string {
  return FIRST_CONTACT[id]?.rumour ?? people;
}
