// The news from beyond the frontier that a Roman would hear in the Forum, dated: kings beaten, captured or killed by
// their neighbours, embassies from the ends of the earth, a disaster in the German forests. Only what the game does not
// already tell (the great wars of data/histwars.ts, the return of the standards in engine/standard.ts, the Asian
// Vespers, Zenobia's triumph). engine/foreign.ts logs each line once, in its year, while its power still stands.
// Years are BC negative. Valerian's capture is told here in its month, while he reigns, and his death as a captive
// later that year in his own death line (data/contemporaries.ts).
// R461: a war line is war news only when Rome is a party to the war (`party`); the wars of kings among themselves are
// world news, for the World tab's strip. And the world tells only what Rome knew when Rome knew it: a line about a
// court Rome has not met yet is told as a rumour of a people, or not at all (engine/foreign.ts worldNews).
import type { GameState } from '../engine/types';
import type { Retold } from './histwars';

export interface ForeignNews {
  id: string;
  year: number;
  /** month it is heard (0 January … 11 December); without one, a month fixed by the id */
  month?: number;
  /** a key of POWER_DEFS: the line is heard only while that power stands */
  power: string;
  text: string;
  kind: 'war' | 'politics';
  /** what it does to the power: its attitude to Rome and its might */
  attitude?: number;
  might?: number;
  /** the line tells the power's end: the plain "is a kingdom no longer" line is not logged after it */
  ends?: boolean;
  /** a man of the game (his `hist` key) who must be alive for the line to be true */
  needs?: string;
  /** the line has Caesar act: not heard when the player himself holds the throne */
  notPrinceps?: boolean;
  /** the line belongs to Caesar's civil war: not heard in a game where he never marched (engine/timeline.ts caesarsWar) */
  caesarsWar?: boolean;
  /** the line rests on Caesar's murder and his heirs (Antony's East, Augustus' Rome): not heard where he lost his war or
   *  outlived the Ides (engine/timeline.ts heirsHistory) */
  heirs?: true;
  /** a man of the game (his `hist` key) who must hold the throne for the line to be true (Valerian taken at Edessa) */
  reigns?: string;
  /** the great war's beat the line follows (data/histwars.ts): while that war burns and the beat has not come, the line
   *  waits, and is told unchanged in the month it comes (or never, if the war ends without it; engine/histwars.ts beatDue) */
  after?: { war: string; chapter: string };
  /** the war between two powers the line tells of (a quarrel of data/rivalries.ts, Round 452): while the wars beyond the
   *  frontier are being run (engine/foreignWars.ts, flags fwYear this year or last) and that war is neither being fought
   *  nor ended in a peace this year, the line waits, for its battle was never fought (engine/foreign.ts worldNews) */
  war?: string;
  /** a province (data/world.ts) whose governor the line names: not heard while the player governs it himself */
  notIn?: string;
  /** a war line's parties (R461): Rome's own war, logged as war news, or a war of kings Rome took no part in, logged as
   *  world news for the World tab's strip. Without it, Rome's if Rome is at war with the power when it is heard */
  party?: 'rome' | 'kings';
  /** other powers the line tells of besides its own: while Rome does not know one of them, the line is told as `rumour` */
  also?: string[];
  /** the line as a rumour, told while Rome does not know the power (or one of `also`) but knows the other side: no king's
   *  name for a court Rome has never dealt with. Without one, such a line is not told at all, though it still changes
   *  the world (data/firstContact.ts knownToRome) */
  rumour?: string;
  /** the line told otherwise where the day of a dated great war it names went otherwise in this game (Round 495) */
  retold?: Retold;
}

/** The line's emperor, if it names one, holds the throne now (a man the throne passed by is never taken at Edessa). */
export function reignsNow(s: GameState, n: ForeignNews): boolean {
  if (!n.reigns) return true;
  const pr = s.princepsId ? s.people[s.princepsId] : undefined;
  return !!pr && pr.alive && pr.hist === n.reigns && pr.id !== s.playerId;
}

export const FOREIGN_NEWS: ForeignNews[] = [
  // Polybius 2.36, 3.13; Livy 21.2–4 (it tells the new general too: engine/foreign.ts toldThisMonth)
  { id: 'hasdrubal_dead', year: -221, month: 5, power: 'carthage', kind: 'politics', party: 'kings', attitude: -5,
    text: 'Hasdrubal, who commanded for Carthage in Spain, has been murdered in his own house by a Celt whose master he had put to death. The army would not wait for orders from home. It has chosen Hamilcar\'s son, a man of twenty-six called Hannibal.' },
  // Livy 23.33–34, 23.38; Polybius 7.9 (the oath of the treaty)
  { id: 'philip_hannibal', year: -215, power: 'macedon', kind: 'war', party: 'rome', attitude: -20,
    text: 'A ship carrying envoys of King Philip of Macedon has been taken off the coast of Calabria, and on board was the treaty he has sworn with Hannibal. Macedon is Rome\'s enemy now.' },
  // Polybius 16.18–19; Josephus, Jewish Antiquities 12.132–133
  { id: 'panium', year: -200, power: 'seleucids', kind: 'war', party: 'kings', might: 5, war: 'syria_egypt',
    text: 'King Antiochus of Syria has beaten the Egyptian army at Panium, by the springs of the Jordan, and taken Coele-Syria and Judaea from the Ptolemies.' },
  // Livy 33.45–49; Nepos, Hannibal 7
  { id: 'hannibal_flees', year: -195, power: 'carthage', kind: 'politics', attitude: -5, after: { war: 'hannibal', chapter: 'zama' },
    text: 'Hannibal has slipped out of Carthage by night, as Roman envoys arrived to accuse him, and taken ship for the court of King Antiochus.' },
  // Diodorus 28.3, 29.15; Justin 32.2; Strabo 16.1.18
  { id: 'antiochus_bel', year: -187, power: 'seleucids', kind: 'politics', might: -5,
    text: 'King Antiochus the Great is dead. Short of silver to pay what he owes Rome, he went by night to plunder a temple of Bel in Elymais, and the hill people killed him and his men.' },
  // Livy 42.15–16
  { id: 'delphi_rocks', year: -172, power: 'macedon', kind: 'politics', attitude: -10,
    text: 'King Eumenes of Pergamum, on his way home from accusing Perseus before the Senate, has been struck down by boulders rolled onto the road near Delphi. He lives, and he swears Perseus\' men pushed the stones.' },
  // 1 Maccabees 1.54, 3.10–26; 2 Maccabees 8
  { id: 'judas_rises', year: -166, power: 'seleucids', kind: 'war', party: 'kings', also: ['judaea'], might: -5,
    text: 'The Jews of Judaea have risen against King Antiochus, who set up an altar of Zeus in their temple. They are led by a priest\'s son, Judas, called Maccabaeus, and he has beaten the king\'s generals twice.',
    rumour: 'The Jews of Judaea have risen against King Antiochus, who set up an altar of Zeus in their temple, and their rebels have beaten the king\'s generals twice.' },
  // Appian, Punica 70–74; Polybius 36.16 (Masinissa's vigour at ninety)
  { id: 'masinissa_carthage', year: -150, power: 'numidia', kind: 'war', party: 'kings', might: 5, war: 'numidia_carthage',
    text: 'King Masinissa, eighty-eight years old and still riding without a saddle at the head of his horsemen, has beaten a Carthaginian army. Carthage has made war on Rome\'s friend without Rome\'s leave, and the Senate talks of nothing else.' },
  // 1 Maccabees 11.13–18; Polybius 39.7
  { id: 'philometor', year: -145, power: 'ptolemies', kind: 'war', party: 'kings', might: -5, war: 'syria_egypt',
    text: 'King Ptolemy Philometor of Egypt has won a battle in Syria and died of his wounds. They say he lived long enough to see the head of his enemy Alexander, the Syrian king, brought to him.' },
  // Justin 41.6.6–8; the Babylonian astronomical diaries for 141 BC
  { id: 'babylon_falls', year: -141, power: 'parthia', kind: 'war', party: 'kings', might: 5, war: 'syria_parthia',
    text: 'News from the East: Mithridates, king of the Parthians, has taken Babylon and Seleucia on the Tigris from the Seleucid kings. The land between the rivers belongs to a kingdom of horsemen now.',
    rumour: 'News from the East: the Seleucid kings have lost Babylon and Seleucia on the Tigris to a people of horsemen from beyond the Euphrates, whose name is hardly known in Rome. The land between the rivers is theirs now.' },
  // Justin 36.1.5–6, 38.9.2–3; 1 Maccabees 14.1–3; Appian, Syrian Wars 67
  { id: 'demetrius_taken', year: -138, power: 'parthia', kind: 'war', party: 'kings', might: 5, war: 'syria_parthia',
    text: 'King Demetrius of Syria, who marched east to win back Babylon, has been taken prisoner by the Parthians. Their king keeps him in Hyrcania, and has given him a daughter to marry.',
    rumour: 'King Demetrius of Syria, who marched east to win back Babylon, has been taken prisoner by the horsemen of the East. Traders say their king keeps him in the far country by the Caspian Sea, and has given him a daughter to marry.' },
  // Justin 38.10; Diodorus 34/35.15–17
  { id: 'sidetes_falls', year: -129, power: 'parthia', kind: 'war', party: 'kings', might: 5, war: 'syria_parthia',
    text: 'King Antiochus of Syria, who led a great army east to free his captive brother, has been killed fighting the Parthians in Media, and his army is destroyed. No Seleucid king will cross the Euphrates again.',
    rumour: 'King Antiochus of Syria, who led a great army east to free his captive brother, has been killed fighting the horsemen of the East in Media, and his army is destroyed. No Seleucid king will cross the Euphrates again.' },
  // Justin 42.2.2
  { id: 'artabanus_arrow', year: -124, power: 'parthia', kind: 'war', party: 'kings', might: -5,
    text: 'King Artabanus of the Parthians is dead of an arrow in the arm, fighting the nomads of the steppe who have overrun his eastern lands.' },
  // Plutarch, Sulla 5.4–5
  { id: 'orobazus', year: -96, power: 'parthia', kind: 'politics', attitude: 10, needs: 'sulla',
    text: 'On the bank of the Euphrates, Lucius Sulla has received Orobazus, the first envoy the Parthians ever sent to Rome. Three chairs were set out, for the king of Cappadocia, the Parthian and himself, and Sulla took the middle one. They say the Parthian king has put Orobazus to death for allowing it.' },
  // Appian, Syrian Wars 48; Justin 40.1
  { id: 'tigranes_syria', year: -83, power: 'armenia', kind: 'war', party: 'kings', might: 10,
    text: 'Tigranes of Armenia, who calls himself King of Kings, has taken Syria: the Syrians, sick of the quarrels of the last Seleucids, offered him the crown.' },
  // Livy, Periochae 93; Appian, Mithridatic Wars 71; Eutropius 6.6
  // read out in Rome in the last month of 75 BC, before Mithridates' war broke out in the spring of 74 (engine/testamenta.ts tst_bithynia)
  { id: 'nicomedes_will', year: -75, month: 11, power: 'bithynia', kind: 'politics', ends: true,
    text: 'King Nicomedes of Bithynia is dead, and he has left his kingdom to the Roman people in his will.' },
  // The battle by the Abas, 65 BC: the Albanians rose again while Pompey was in Iberia, and he crossed the Cyrus and
  // beat them by the river Abas; Cosis, the king's brother, rode at Pompey and struck his breastplate with a javelin,
  // and Pompey ran him through with his spear (Plutarch, Pompey 35.1–3; Dio 37.3–5). Heard in Rome after the summer's
  // battle, and only after Pompey's victory by the Lycus, as the lines of 64 and 63 BC below. The text does not say
  // "again": where the Lycus is won late, the Saturnalia attack of 66 BC (data/firstContact.ts albania) is never told.
  // For the man on Pompey's road this line is the July scene engine/comitatusDuces.ts comes_caucasus (data/itinera.ts
  // it_pompeius, news), and is not told twice.
  { id: 'albania_abas', year: -65, month: 8, power: 'albania', kind: 'war', party: 'rome', after: { war: 'lucullus', chapter: 'lycus' },
    text: 'News from beyond the Caucasus: the Albanians took the field against Pompey, and he has beaten them by the river Abas. Cosis, their king\'s brother, rode at Pompey himself and struck his breastplate with a javelin, and Pompey ran him through with his spear.' },
  // Appian, Syrian Wars 49–50, 70; Justin 40.2.2–5
  { id: 'seleucids_end', year: -64, month: 7, power: 'seleucids', kind: 'politics', ends: true, after: { war: 'lucullus', chapter: 'lycus' },
    text: 'Pompey has refused King Antiochus his throne at Antioch, and Syria is a Roman province now. The house of Seleucus, which once ruled from the Aegean to India, is at an end.' },
  // Appian, Mithridatic Wars 107–111; Dio 37.12–14; Plutarch, Pompey 41
  { id: 'mithridates_dies', year: -63, month: 4, power: 'pontus', kind: 'politics', ends: true, after: { war: 'lucullus', chapter: 'lycus' },
    text: 'Mithridates Eupator is dead at Panticapaeum on the Bosporus. His son Pharnaces turned the army against him; the poison he had taken all his life would not kill him, and he had a Gallic officer, Bituitus, do it with a sword. Pontus is Pompey\'s to settle.' },
  // Josephus, Antiquities 14.61–72; Tacitus, Histories 5.9; Cicero, For Flaccus 67
  { id: 'pompey_temple', year: -63, month: 9, power: 'judaea', kind: 'war', party: 'rome', after: { war: 'lucullus', chapter: 'lycus' },
    text: 'Pompey has taken the Temple at Jerusalem after a siege of three months, and he walked into the Holy of Holies, where only the high priest may go. He found no image of any god there, and he left the Temple\'s gold untouched.' },
  // Caesar, Gallic War 1.35, 1.43
  { id: 'ariovistus', year: -59, power: 'germans', kind: 'politics', attitude: 10,
    text: 'The Senate has named Ariovistus, king of the Suebi across the Rhine, a king and friend of the Roman people, and sent him gifts.' },
  // Plutarch, Cato the Younger 36–39; Velleius 2.45.5 (the law that sent him: engine/testamenta.ts)
  { id: 'cato_cyprus', year: -56, month: 6, power: 'ptolemies', kind: 'politics', needs: 'cato',
    text: 'Cato is back from Cyprus with the dead king\'s treasure. He sold the royal goods himself, trusting no one, and the silver came up the Tiber in his ships; the magistrates and half the Senate went down to the river to meet him, and he did not stop until his ship reached the docks.' },
  // Strabo 7.3.5, 7.3.11
  { id: 'burebista', year: -44, power: 'dacians', kind: 'politics', might: -20,
    text: 'Burebista, the Dacian king who made his people feared from the Danube to the Black Sea, has been overthrown by his own nobles, and his kingdom has broken into pieces.' },
  // The Parthian invasion of 41–40 BC (Round 452): Labienus, sent by Brutus and Cassius to King Orodes, stayed after
  // Philippi and led the Parthians over the Euphrates with Pacorus while Antony was in Egypt; Decidius Saxa, Antony's
  // legate in Syria, was beaten, lost Apamea and Antioch, and was killed in Cilicia; Labienus overran Cilicia and Asia
  // (Dio 48.24.4–26.5; Plutarch, Antony 30.1–2; Velleius 2.78.1; Livy, Periochae 127; Florus 2.19.4)
  { id: 'pacorus_syria', heirs: true, year: -40, month: 2, power: 'parthia', kind: 'war', party: 'rome', attitude: -15, might: 5, notIn: 'syria',
    text: 'News from the East: the Parthians have crossed the Euphrates in force under Pacorus, the king\'s son, and with them Quintus Labienus, a Roman whom Brutus and Cassius sent to ask the Parthian king for help and who stayed at his court after Philippi. Decidius Saxa, the governor of Syria, has been beaten and killed, Antioch and Apamea are in their hands, and Labienus has crossed the Taurus into Asia.' },
  // Pacorus' men take Jerusalem for Antigonus, son of Aristobulus II; Hyrcanus II is carried off and maimed so that he
  // can never be high priest, Phasael dies, and Herod escapes by night and leaves his family at Masada, in the summer of
  // 40 BC (Josephus, Antiquities 14.330–369; Jewish War 1.248–273; Dio 48.26.2). Herod's crowning at Rome that winter is
  // engine/romeVisitors.ts vis_herod.
  { id: 'antigonus_jerusalem', heirs: true, year: -40, month: 6, power: 'judaea', kind: 'war', party: 'rome', attitude: -10,
    text: 'The Parthians have taken Jerusalem and made Antigonus, the son of Aristobulus, king and high priest of the Jews. They carried off old Hyrcanus a prisoner, and Antigonus cut off his ears, for a man with a blemish may not be high priest. Herod\'s brother Phasael is dead; Herod himself got away by night and has left his family in the fortress of Masada.' },
  // Canidius Crassus, whom Antony had left in Armenia, beat King Pharnabazus of the Iberians, then marched with him into
  // Albania and beat the Albanians and their king Zober and won them over, before Antony's Parthian march of 36 BC (Dio
  // 49.24.1; Plutarch, Antony 34). Antony must be alive for his general to be his.
  { id: 'zober', heirs: true, year: -36, month: 3, power: 'albania', kind: 'war', party: 'rome', also: ['caucasus'], needs: 'antony',
    text: 'Antony\'s general Canidius has beaten King Pharnabazus of the Iberians of the Caucasus and made him march at his side into Albania, where he has beaten the Albanians and their king, Zober, and won them over to Rome.' },
  // Dio 53.26.3; Strabo 12.6.3
  { id: 'amyntas', heirs: true, year: -25, power: 'galatians', kind: 'politics', ends: true, notPrinceps: true,
    text: 'King Amyntas of Galatia has been killed fighting the hill tribes of the Taurus, and his kingdom has not gone to his sons: Galatia is a Roman province now.' },
  // Strabo 17.1.54
  { id: 'kandake_syene', heirs: true, year: -25, power: 'kush', kind: 'war', party: 'rome', attitude: -20,
    text: 'The Kushites of Meroë, led by their one-eyed queen, the Kandake, have fallen on Syene and Elephantine at the edge of Egypt, enslaved the people and thrown down the statues of Caesar.' },
  // Strabo 17.1.54
  { id: 'kandake_samos', heirs: true, year: -21, power: 'kush', kind: 'politics', attitude: 20, notPrinceps: true,
    text: 'Envoys of the Kandake of Kush, sent to Caesar at Samos, have been granted all they asked, and the tribute laid on their country is remitted.' },
  // Dio 54.9.8–10; Strabo 15.1.73
  { id: 'india_samos', heirs: true, year: -20, power: 'india', kind: 'politics', attitude: 10, notPrinceps: true,
    text: 'An embassy from a king of India has reached Caesar at Samos, bringing tigers, the first the Romans have seen, and a boy born without arms who draws a bow with his feet. One of the envoys, a holy man, has burned himself alive at Athens.' },
  // Res Gestae 31: the kings of the Albanians, the Iberians and the Medes sought Augustus' friendship by envoys. He gives
  // no year. The game sets the embassy in 20 BC, while Augustus was in the East to settle Armenia and to take back the
  // standards from Parthia, and received the Indian king's envoys at Samos (Dio 54.7–9; india_samos above): the kings
  // beyond Armenia had most cause to seek him then, with a Roman army on their border.
  { id: 'albania_augustus', heirs: true, year: -20, month: 9, power: 'albania', kind: 'politics', attitude: 10, also: ['caucasus'], notPrinceps: true,
    text: 'Envoys of the king of the Albanians, from beyond the Caucasus by the Caspian Sea, have come to Caesar to ask for the friendship of the Roman people, and envoys of the king of the Iberians of the Caucasus with them.' },
  // Strabo 16.1.28; Res Gestae 32; Tacitus, Annals 2.1
  { id: 'phraates_sons', year: -10, power: 'parthia', kind: 'politics', attitude: 5,
    text: 'King Phraates of the Parthians has sent four of his sons, with their wives and children, to live in Rome. Hostages, the Romans say; the king says he wants them safe from his nobles\' plots.' },
  // Velleius 2.117–119; Dio 56.18–24; Suetonius, Augustus 23 (September, AD 9)
  { id: 'teutoburg', year: 9, month: 8, power: 'germans', kind: 'war', party: 'rome', attitude: -25, might: 10, notPrinceps: true,
    text: 'Disaster beyond the Rhine: Quinctilius Varus and three legions have been destroyed by the Germans in the Teutoburg forest, led by Arminius of the Cherusci, who served Rome and held its citizenship. They say Caesar beats his head against the doors, crying: "Quinctilius Varus, give me back my legions!"' },
  // Tacitus, Annals 2.88
  { id: 'arminius_dies', year: 19, power: 'germans', kind: 'politics', attitude: 5, might: -5,
    text: 'Arminius, who destroyed Varus\' legions, has been killed by his own kinsmen, who feared he meant to make himself king.' },
  // Tacitus, Annals 6.32–35
  { id: 'pharasmanes', year: 35, power: 'caucasus', kind: 'war', party: 'kings', might: 5, war: 'iberia_armenia',
    text: 'King Pharasmanes of Iberia, beyond the Caucasus, has set his brother Mithridates on the throne of Armenia and beaten the Parthian prince sent to take it back.' },
  // Aretas IV destroys the army of Herod Antipas, who put away Aretas' daughter to marry Herodias, his brother's wife;
  // Antipas writes to Tiberius, who orders Vitellius to make war on Aretas and bring him in chains or send his head
  // (Josephus, Antiquities 18.109–115). Judaea is no kingdom in these years (data/powersEast.ts), so the war is told
  // here, and the march on Petra it brings is engine/legatiRegum.ts lr_petra (Antiquities 18.120–125). The line names
  // no governor, for the player may hold Syria that year.
  { id: 'aretas_antipas', year: 36, month: 9, power: 'nabataeans', kind: 'war', party: 'rome', attitude: -10, might: 5, notPrinceps: true, reigns: 'tiberius_c',
    text: 'King Aretas of the Nabataeans has destroyed the army of Herod Antipas, the ruler of Galilee and Peraea, who put away Aretas\' daughter to marry Herodias, his brother\'s wife. Antipas has written to Tiberius, and Tiberius has ordered the governor of Syria to make war on Aretas and bring him back in chains, or send his head.' },
  // Tacitus, Annals 12.36 ("nono post anno")
  { id: 'caratacus', year: 51, power: 'britons', kind: 'war', party: 'rome', might: -10,
    text: 'Caratacus, the British king who has fought Rome for nine years, fled to Queen Cartimandua of the Brigantes, and she has handed him over in chains.' },
  // Suetonius, Nero 13; Dio 63.1–6
  { id: 'tiridates_rome', year: 66, power: 'armenia', kind: 'politics', attitude: 10, notPrinceps: true,
    text: 'Tiridates, brother of the Parthian king, has come to Rome with three thousand horsemen, knelt before Caesar in the Forum and received the diadem of Armenia from his hands.' },
  // Josephus, Jewish War 7.219–243
  { id: 'commagene_ends', year: 72, power: 'commagene', kind: 'politics', ends: true,
    text: 'King Antiochus of Commagene, accused by the governor of Syria of plotting with the Parthians, has fled before the legions, and Commagene is a province now.' },
  // Domitian's war on the Chatti, AD 83 (R473): the census of Gaul he gave out as the reason for his journey, and the
  // roads cut 120 miles through their forests (Frontinus, Stratagems 1.1.8, 1.3.10; Suetonius, Domitian 6.1). The
  // Senate's triumph for it in October is engine/curiaGentium.ts cg_chatti.
  { id: 'chatti_census', year: 83, month: 4, power: 'germans', kind: 'war', party: 'rome', might: -5, notPrinceps: true, reigns: 'domitian',
    text: 'Caesar left for Gaul this spring, men were told, to take a census of the province. He has crossed the Rhine instead and fallen on the Chatti before they could arm, and his soldiers are cutting roads a hundred and twenty miles into their forests, to leave them nowhere to hide.' },
  // Suetonius, Domitian 6.1; Eutropius 7.23.4; Jordanes, Getica 76–78. Winter 85, as Domitian's camp in Moesia
  // (data/itinera.ts CAESAR_YEARS, comes_sabinus) and the Dacians' record (data/powersWest.ts) have it (R506)
  { id: 'sabinus_killed', year: 85, power: 'dacians', kind: 'war', party: 'rome', attitude: -15, might: 5,
    text: 'The Dacians have crossed the Danube and killed Oppius Sabinus, the governor of Moesia, and scattered his army.' },
  // Domitian's Dacian war, after Sabinus (R473): Cornelius Fuscus killed beyond the Danube (Suetonius, Domitian 6.1;
  // Eutropius 7.23.4; Juvenal 4.111–112), his standard recovered by Trajan in AD 102 (Dio 68.9.3); Tettius Julianus at
  // Tapae in AD 88 (Dio 67.10.1–3). The peace of AD 89 and its yearly price are engine/romeVisitors.ts vis_diegis and
  // data/peaces.ts domitian_decebalus (Dio 67.7.2–4).
  { id: 'fuscus_killed', year: 86, month: 5, power: 'dacians', kind: 'war', party: 'rome', attitude: -10, might: 5,
    text: 'Cornelius Fuscus, the prefect of Caesar\'s guard, took an army over the Danube to punish the Dacians for Sabinus, and has been killed with most of it. A Roman standard is in Dacian hands.' },
  { id: 'tapae_julianus', year: 88, month: 8, power: 'dacians', kind: 'war', party: 'rome', might: -8,
    text: 'Tettius Julianus has beaten the Dacians at Tapae. He had every soldier write his own name and his centurion\'s on his shield, so that the brave and the cowards alike could be seen. Vezinas, the king\'s second man, got away by lying among the dead until dark, and Decebalus, afraid for his capital, has cut down the trees round it and hung armour on the trunks, so that the legions should take them for soldiers.' },
  // Domitian's Sarmatian war, AD 92 (R479): the Lugii, at war with the Suebi, asked Domitian for help and were sent a
  // hundred horsemen; the angry Suebi took the Iazyges with them over the Danube (Dio 67.5.2), and a legion was cut to
  // pieces with its legate (Suetonius, Domitian 6.1; Eutropius 7.23.4). Domitian went to the Danube in May and came home
  // in January 93 with a laurel for Jupiter and no triumph (Martial 7.5-8; Statius, Silvae 3.3.170-171).
  { id: 'iazyges_legion', year: 92, month: 4, power: 'sarmatians', kind: 'war', party: 'rome', attitude: -10, might: 5, notPrinceps: true, reigns: 'domitian',
    text: 'The Iazyges, the Sarmatians of the plain beyond Pannonia, have crossed the Danube with the Suebi and cut a legion to pieces, its legate with it. It began when the Lugii begged Caesar for help against the Suebi and were sent a hundred horsemen. Caesar has left Rome to take the war in hand himself.' },
  // Vologaeses' complaint against Pharasmanes, AD 136 (R479): the Alans he set on Albania and Media the year before
  // (data/rivalries.ts alani_media). Hadrian brought the envoys of Vologaeses and of the Iazyges, who came to confirm
  // their peace, before the Senate, which left the answers to him; he wrote them and read them out (Dio 69.15.2).
  { id: 'vologaeses_pharasmanes', year: 136, month: 3, power: 'parthia', kind: 'politics', also: ['caucasus', 'sarmatians'], notPrinceps: true, reigns: 'hadrian', war: 'alani_media',
    text: 'Envoys of King Vologaeses of Parthia have come to Caesar to complain of King Pharasmanes of Iberia, who let the Alans loose on Media last year, and envoys of the Iazyges have come to confirm their peace. Caesar brought both embassies before the Senate, which left the answers to him; he wrote them himself and read them out to the fathers.' },
  // Dio 78.13.4; Agathias 1.6.3, quoting Asinius Quadratus on the name
  { id: 'alamanni', year: 213, power: 'germans', kind: 'war', party: 'rome', might: 5,
    text: 'A new name is heard on the upper Rhine: the Alamanni, "all men", a league of German peoples, and the legions are marching against them.' },
  // Dio 80.3.1–3; Herodian 6.2.1
  { id: 'ardashir', year: 224, power: 'parthia', kind: 'war', party: 'kings', ends: true,
    text: 'News from beyond the Euphrates: Ardashir, a Persian prince, has beaten and killed Artabanus, the last Arsacid King of Kings. The Parthian kings who held the East for nearly five hundred years are gone; the Persians rule in their place.' },
  // Herodian 6.4.4–6
  { id: 'ardashir_demand', year: 231, power: 'persia', kind: 'war', party: 'rome', attitude: -15,
    text: 'Four hundred tall Persians in gold and fine clothes have come as envoys from King Ardashir: Rome is to leave Syria and all of Asia, which were the lands of the Persians of Cyrus and Darius.' },
  // Historia Augusta, Maximus and Balbinus 16.3; Dexippus, fragment 20 (Jacoby)
  { id: 'histria', year: 238, power: 'goths', kind: 'war', party: 'rome', might: 5,
    text: 'The Goths have crossed the Danube in force and sacked the city of Histria on the Black Sea.' },
  // Res Gestae Divi Saporis (the second campaign: the Roman army destroyed at Barbalissos, then Antioch and the cities of
  // Syria); Ammianus 23.5.3 (the actor's wife on the stage of Antioch's theatre). Dated 253 with most modern accounts;
  // others put it in 256.
  { id: 'antioch_sacked', year: 253, month: 4, power: 'persia', kind: 'war', party: 'rome', attitude: -10, might: 5,
    text: 'News from the East: King Shapur of the Persians has taken Antioch. The people were watching a mime in the theatre when the actor\'s wife on the stage cried out, "Is it a dream, or are the Persians here?", and the arrows began to fall on them. The Persians have burned the city and driven its people away into Persia.' },
  // Res Gestae Divi Saporis ("Valerian Caesar we took with our own hands"); Lactantius, On the Deaths of the Persecutors
  // 5; Zosimus 1.36 (plague in the army, taken at a parley near Edessa). Heard only while he reigns (`reigns`); he dies a
  // captive later in the year, as his death line tells (data/contemporaries.ts, engine/contemporaries.ts).
  { id: 'valerian_taken', year: 260, month: 5, power: 'persia', kind: 'war', party: 'rome', attitude: -15, might: 10, needs: 'valerian', reigns: 'valerian', notPrinceps: true,
    text: 'Disaster in the East: the emperor Valerian has been taken prisoner by King Shapur of the Persians. With plague in his army, he went to treat for peace near Edessa and was seized at the parley with his officers. No emperor of the Romans has ever been a captive before.' },
  // Historia Augusta, Gallieni 10, 12; Zosimus 1.39
  { id: 'odaenathus', year: 262, power: 'palmyra', kind: 'war', party: 'rome', attitude: 10, might: 15, war: 'palmyra_persia',
    text: 'Odaenathus of Palmyra has driven the Persians back across the Euphrates and chased them to the walls of Ctesiphon, in Rome\'s name. The East is held now by a prince of the desert.' },
  // Historia Augusta, Gallieni 13.8; Dexippus, fragment 28 (Jacoby)
  { id: 'athens_heruli', year: 267, power: 'goths', kind: 'war', party: 'rome', might: 5,
    text: 'Gothic sea-raiders, with the Heruli, have sailed through the Bosporus and sacked Athens. The historian Dexippus gathered two thousand Athenians in the hills and fell on them as they left.' },
  // Zosimus 1.44; Historia Augusta, Claudius 11.1–2
  { id: 'zenobia_egypt', year: 270, power: 'palmyra', kind: 'war', party: 'rome', attitude: -25, might: 10,
    text: 'Zenobia of Palmyra, who rules the East in her young son\'s name, has sent her army into Egypt and taken Alexandria.' },
  // Zosimus 1.55–56; Historia Augusta, Aurelian 26–28
  // September, after Aurelian's court at Emesa in August (engine/colloquia.ts colq_emesa, which tells the same day of
  // the queen taken at the Euphrates and the city's gates opened): where that court is held or told, this line is kept as
  // heard and not told again (R514)
  { id: 'palmyra_falls', year: 272, month: 8, power: 'palmyra', kind: 'war', party: 'rome', ends: true, notPrinceps: true,
    text: 'The legions have taken Palmyra. Queen Zenobia fled toward the Euphrates on a camel and was caught at the river; she is kept for the emperor\'s triumph.' },
  // Eutropius 9.25; Festus 25; Petrus Patricius, fragment 13 (Narseh's envoy)
  // in May, before the peace of Nisibis in October (engine/colloquia.ts colq_nisibis) (R514)
  { id: 'narseh', year: 298, month: 4, power: 'persia', kind: 'war', party: 'rome', attitude: 5, might: -15, needs: 'galerius', notPrinceps: true,
    text: 'Galerius Caesar has beaten King Narseh in Armenia and taken his camp, his treasure, and his wives and children. The king\'s envoys are already asking for terms.' },
  // Agathangelos, History of the Armenians; Sozomen, Ecclesiastical History 2.8. Tradition dates the baptism to AD 301;
  // most now put it about 314, which is used here.
  { id: 'armenia_baptism', year: 314, power: 'armenia', kind: 'politics', attitude: 10,
    text: 'News from Armenia: King Tiridates and his nobles have been baptised by Gregory, called the Illuminator, and the old temples of the kingdom are being pulled down. A king beyond the frontier has taken the faith of the Christians.' },
  // Julian, Orations 1.27–28 and 2.62–67; Zonaras 13.7
  { id: 'nisibis_flood', year: 350, power: 'persia', kind: 'war', party: 'rome', might: -5,
    text: 'King Shapur has besieged Nisibis for the third time, damming the river to break its walls with the flood. The city has held, and the Persians have gone home.' },
  // ————— the free Greek cities and leagues (data/powersGraecia.ts, R471); their envoys in Rome, the Aetolians' "faith",
  // the Achaean hostages and Rhodes in mourning are scenes of engine/graecia.ts and engine/patresGentes.ts —————
  // Livy 24.4–5; Polybius 7.2, 7.8
  { id: 'hiero_dies', year: -215, month: 2, power: 'syracuse', kind: 'politics', attitude: -10,
    text: 'King Hiero of Syracuse is dead, past ninety, after more than fifty years on his throne and nearly fifty of friendship with Rome. His grandson Hieronymus, a boy of fifteen, is king, and the uncles who govern for him are said to lean towards Carthage.' },
  // Polybius 7.2–5 (the boy's question about Cannae, 7.3.3–5); Livy 24.6–7
  // A Cannae Rome won in this game (data/histwars.ts dayStands, Round 495) leaves the boy no battle to laugh about: he
  // asks instead what Rome will pay for his friendship, as he asked the Carthaginians for all Sicily (Polybius 7.4.1–9).
  { id: 'hieronymus_turns', year: -214, month: 1, power: 'syracuse', kind: 'politics', attitude: -25, after: { war: 'hannibal', chapter: 'cannae' },
    text: 'The boy-king of Syracuse has sworn a treaty with Carthage. When the praetor\'s envoys came to renew his grandfather\'s friendship, Hieronymus asked them, laughing, how the battle at Cannae had gone, since Hannibal\'s men told such strange tales of it.',
    retold: { war: 'hannibal', chapter: 'cannae', other: 'The boy-king of Syracuse has sworn a treaty with Carthage. When the praetor\'s envoys came to renew his grandfather\'s friendship, Hieronymus asked them, laughing, what Rome would pay him for it, since Carthage had offered him half of Sicily.' } },
  // Livy 24.7, 24.21–26; Polybius 7.7
  { id: 'hieronymus_killed', year: -214, month: 7, power: 'syracuse', kind: 'politics',
    text: 'Hieronymus of Syracuse has been stabbed to death by his own guards in a narrow street of Leontini, after thirteen months as king. Syracuse has risen against his house and butchered his kin, and Hannibal\'s two officers, the brothers Hippocrates and Epicydes, are bidding for the city.' },
  // Livy 24.29–34 (Livy sets the first assault in this year; Polybius 8.3–7 in the next); Plutarch, Marcellus 14–17
  { id: 'syracuse_shut', year: -214, month: 11, power: 'syracuse', kind: 'war', party: 'rome', attitude: -30,
    text: 'Hippocrates and Epicydes have been made generals at Syracuse, after telling the people that Marcellus put every man in Leontini to the sword, and the city has shut its gates on Rome. Marcellus has attacked it by land and sea, and the engines on its walls have beaten him off.' },
  // Livy 25.23–31; Polybius 8.37; Plutarch, Marcellus 18–19
  { id: 'syracuse_falls', year: -212, month: 9, power: 'syracuse', kind: 'war', party: 'rome', ends: true,
    text: 'Syracuse has fallen. Marcellus\' men climbed the walls on a night when the city was feasting Artemis, and the last quarter was betrayed to him in the autumn; the soldiers have sacked it, and Archimedes was killed at his figures in the sand by a soldier who did not know who he was.' },
  // Livy 26.24; Polybius 9.39.1–3, 11.5.4–5
  { id: 'aetolian_treaty', year: -211, month: 4, power: 'aetolians', kind: 'politics', attitude: 20,
    text: 'The Aetolians have sworn a treaty with Rome against King Philip: the land and towns taken in the war are to be theirs, the captives and the movable spoil Rome\'s, and neither is to make peace with Philip without the other.' },
  // Livy 29.12.1; Appian, Macedonian Wars 3
  { id: 'aetolian_peace_philip', year: -206, month: 8, power: 'aetolians', kind: 'politics', attitude: -15,
    text: 'The Aetolians have made a peace of their own with King Philip, against their treaty with Rome: Rome left them to fight him alone, they say, while he burned their towns.' },
  // Polybius 18.46; Livy 33.32–33; Plutarch, Flamininus 10 (the crows)
  { id: 'isthmia_freedom', year: -196, month: 6, power: 'achaeans', kind: 'politics', attitude: 10,
    text: 'At the Isthmian games a herald has proclaimed in the Senate\'s name that the Corinthians, the Phocians, the Locrians, the Euboeans, the Thessalians and every other people King Philip held are free, without garrisons or tribute, under their own laws. The shout that went up from the stadium, men say, brought down crows flying over it.' },
  // Livy 35.43, 35.33.8–11 (Damocritus' answer)
  { id: 'aetolians_antiochus', year: -192, month: 9, power: 'seleucids', also: ['aetolians'], kind: 'politics', attitude: -10,
    text: 'King Antiochus has crossed to Greece and landed at Demetrias with ten thousand men, called in by the Aetolians to free the Greeks from Rome. When Rome\'s envoys asked their general Damocritus for the League\'s decree, he told them he would hand it to them in Italy, from his camp on the bank of the Tiber.' },
  // Polybius 21.32; Livy 38.3–11 (Ambracia); Ennius with Fulvius (Cicero, Tusculans 1.3)
  { id: 'aetolian_peace', year: -189, month: 8, power: 'aetolians', kind: 'politics', attitude: 10,
    text: 'The Aetolians have peace, on Rome\'s terms: they are to uphold the majesty of the Roman people, to have Rome\'s friends and enemies for their own and to pay five hundred talents, and to give up Ambracia, which the consul Fulvius took after a long siege and stripped of its statues, with the poet Ennius at his side.' },
  // Livy 45.28.6–7, 45.31.1–2; Polybius 30.11
  { id: 'aetolian_purge', year: -167, month: 6, power: 'aetolians', kind: 'politics', ends: true,
    text: 'In Aetolia, Lyciscus and the friends of Rome have had five hundred and fifty of the leading men who favoured Perseus cut down in their council, with Roman soldiers standing by, and the commissioners have let the killing stand. The League is Lyciscus\' now, and Rome\'s.' },
  // Pausanias 7.10.7–11; Polybius 30.13; Livy 45.31.9–11
  { id: 'achaean_thousand', year: -167, month: 8, power: 'achaeans', kind: 'politics', attitude: -15,
    text: 'Callicrates has given the Roman commissioners the names of the Achaeans he calls friends of Perseus, and a thousand of the League\'s leading men are being shipped to Italy, to be held there until they can be tried.' },
  // Polybius 30.31.10–12, 30.31.19–20; Livy, Periochae 46
  { id: 'rhodes_treaty', year: -164, month: 4, power: 'rhodes', kind: 'politics', attitude: 15,
    text: 'After three years of embassies, the Senate has granted the Rhodians the treaty they begged for, though it keeps Caria and Lycia free of them. Their envoy told the fathers that since Delos was made a free port their harbour dues have fallen from a million drachmas a year to a hundred and fifty thousand.' },
  // Pausanias 7.15–16; Polybius 38.15–18, 39.2 (the soldiers dicing on the paintings); Livy, Periochae 52
  { id: 'corinth_falls', year: -146, month: 8, power: 'achaeans', kind: 'war', party: 'rome', ends: true, needs: 'mummius',
    text: 'The consul Mummius has destroyed the Achaean army at Leucopetra on the Isthmus, and Corinth has fallen. Diaeus fled home and poisoned himself; the men of Corinth have been killed, its women and children sold, and the city burned and pulled down. Soldiers diced on its famous paintings.' },
  // Caesar, Civil War 2.1–16, 2.22; Dio 41.25
  { id: 'massilia_falls', year: -49, month: 9, power: 'massilia', kind: 'war', party: 'rome', ends: true, needs: 'caesar', caesarsWar: true,
    text: 'Massilia has surrendered to Caesar after a siege of six months, its fleet twice beaten by Decimus Brutus and its walls undermined by Trebonius\' siege works. Caesar has spared the city for its name and its age, but it has given up its arms, its ships and its treasury, and keeps two legions inside its walls.' },
  // Dio 60.24.4
  { id: 'rhodes_claudius', year: 44, month: 5, power: 'rhodes', kind: 'politics', attitude: -20, reigns: 'claudius_e', notPrinceps: true,
    text: 'Caesar has taken away the freedom of the Rhodians because they crucified some Roman citizens: Rhodes is to be governed as part of the province now.' },
  // Tacitus, Annals 12.58; Suetonius, Nero 7.2
  { id: 'rhodes_freed', year: 53, month: 3, power: 'rhodes', kind: 'politics', attitude: 20, needs: 'nero_f', notPrinceps: true,
    text: 'Young Nero, Caesar\'s adopted son, has pleaded the cause of the Rhodians before the Senate in Greek, and their freedom has been given back to them.' },
  // Suetonius, Vespasian 8.4; Pausanias 7.17.4 (the Greeks had forgotten how to be free)
  { id: 'rhodes_vespasian', year: 73, month: 6, power: 'rhodes', kind: 'politics', ends: true, reigns: 'vespasian', notPrinceps: true,
    text: 'Caesar has taken away the freedom of Rhodes, with that of Byzantium, Samos and Lycia, saying the Greeks have forgotten how to be free: they are to be governed and taxed as provinces.' },
];
