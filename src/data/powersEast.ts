// The powers of the East and the South (data/powers.ts has the shape and the rules): the Hellenistic kingdoms, Pontus
// and Bithynia, Galatia, Cappadocia and Commagene, Armenia, Iberia and Albania, the Bosporus, Judaea, the Nabataeans,
// Arabia Felix, Kush, Crete, Palmyra, Sasanian Persia and the kings of India.
// Powers that stood before the first year of the game (227 BC, for a boy: R879) start at -227, so a reign begun earlier may start before it.
// Borders count only while the province is Roman (data/world.ts); a warName is an enemy already in data/world.ts.
// The sketch, gods, goods and army lines are shown in any year, so they avoid names a Roman of the early years could
// not know (no emperors before Augustus, no Christians); dated facts go in the ruler notes, shown only in their reign.
import type { PowerDef } from './powers';

export const EAST_POWERS: Record<string, PowerDef> = {
  pergamon: {
    id: 'pergamon', name: 'Pergamon', people: 'the Pergamenes', kind: 'kingdom', title: 'king', from: -227, to: -133,
    // The Attalids took the royal title under Attalus I (Polybius 18.41); Attalus III left the kingdom to the Roman
    // people by will in 133 BC (Livy, Periochae 58; Plutarch, Tiberius Gracchus 14; Strabo 13.4.2).
    capital: { name: 'Pergamon', lon: 27.18, lat: 39.13 },
    // Reigns: Polybius 18.41 (Attalus I reigned 44 years, died 197 BC); Strabo 13.4.2.
    rulers: [
      { name: 'Attalus I', from: -241, to: -197, note: 'who beat the Galatians, took the title of king, and stood with Rome against Philip of Macedon (Polybius 18.41)' },
      { name: 'Eumenes II', from: -197, to: -159, note: 'who came to the Senate in person in 172 BC to denounce Perseus, and was struck down by boulders rolled on him at Delphi on the way home (Livy 42.11–16)' },
      { name: 'Attalus II', from: -159, to: -138, note: 'Eumenes\' brother, who would not take the hint of some senators to ask for part of his brother\'s kingdom (Livy 45.19–20)' },
      { name: 'Attalus III', from: -138, to: -133, note: 'who grew poisonous plants in the palace gardens (Plutarch, Demetrius 20) and left his kingdom to the Roman people in his will' },
    ],
    // No dealings with Rome until the alliance against Philip in 211 BC (Livy 26.24); the Senate turned against Eumenes
    // after Pydna and barred kings from Rome to keep him out (Polybius 30.19); Attalus II stood with Rome again.
    footing: [[-227, 'neutral'], [-211, 'ally'], [-167, 'wary'], [-159, 'ally']],
    // A small kingdom until the peace of Apamea gave Eumenes most of Seleucid Asia Minor (Polybius 21.46; Livy 38.39).
    strength: [[-227, 30], [-218, 30], [-189, 35], [-188, 55], [-160, 50], [-133, 40]],
    // No Roman province touched it while it stood: the province of Asia was made from it after 133 BC.
    borders: [],
    gods: 'Zeus, whose great altar crowns the citadel, Athena the Bringer of Victory, and Asclepius, whose sanctuary below the city draws the sick from everywhere',
    goods: ['parchment, the writing skins named after the city', 'cloth woven with gold thread, called Attalic after the king who first made it', 'bronze and marble statues'], // Pliny, Natural History 13.70; Pliny, Natural History 8.196
    army: 'Greek mercenaries and Mysian light troops round a small phalanx, and a fleet that sailed beside Rome\'s against Antiochus', // Livy 36.43–45
    sketch: 'The Attalid kings rule the richest small kingdom in Asia from their citadel above the river Caicus, and are Rome\'s most faithful friends in the East. Their library rivals the one at Alexandria, and when Egypt refused them papyrus they wrote on skins instead.', // Pliny, Natural History 13.70
  },

  seleucids: {
    id: 'seleucids', name: 'the Seleucid Kingdom', people: 'the Syrians', kind: 'kingdom', title: 'king', from: -227, to: -64,
    // Founded by Seleucus in 312 BC; Pompey would not restore Antiochus XIII and made Syria a province (Appian, Syrian
    // Wars 49–50, 70; Justin 40.2).
    capital: { name: 'Antioch', lon: 36.16, lat: 36.2 },
    // Reigns: Polybius; Appian, Syrian Wars 45–70; Justin 34–40. After 96 BC rival kings shared the land, so none is
    // listed until Tigranes (Appian, Syrian Wars 48: he ruled Syria fourteen years).
    rulers: [
      { name: 'Seleucus II', from: -246, to: -226, note: 'who lost half his kingdom to his brother and died of a fall from his horse (Justin 27.2–3)' },
      { name: 'Seleucus III', from: -225, to: -223, note: 'murdered by his own officers on the march against Attalus (Polybius 4.48; Appian, Syrian Wars 66)' },
      { name: 'Antiochus III', from: -222, to: -187, note: 'the Great, who marched to India and back, took Coele Syria from Egypt, sheltered Hannibal, and was beaten by the Scipios at Magnesia (Livy 37.38–44)' },
      { name: 'Seleucus IV', from: -187, to: -175, note: 'who paid Rome the yearly instalments of his father\'s war indemnity (Polybius 21.42)' },
      { name: 'Antiochus IV', from: -175, to: -164, note: 'Epiphanes, once a hostage in Rome, who left Egypt in 168 BC when Popillius Laenas drew a circle round him in the sand (Polybius 29.27)' },
      { name: 'Antiochus V', from: -164, to: -162 },
      { name: 'Demetrius I', from: -162, to: -150, note: 'a hostage in Rome who slipped away by ship, with Polybius\' help, to take his throne (Polybius 31.11–15)' },
      { name: 'Alexander Balas', from: -150, to: -145, note: 'a pretender who called himself the son of Antiochus IV, and had the Senate\'s blessing (Polybius 33.18)' },
      { name: 'Demetrius II', from: -145, to: -138, note: 'taken prisoner by the Parthians (Justin 36.1)' },
      { name: 'Antiochus VII', from: -138, to: -129, note: 'who died fighting the Parthians (Justin 38.10)' },
      { name: 'Demetrius II', from: -129, to: -125, note: 'sent home by the Parthians to reign again (Justin 38.10)' },
      { name: 'Antiochus VIII', from: -125, to: -96, note: 'Grypus, the Hook-nose, at war with his half-brother for most of his reign (Justin 39.3)' },
      // killed his uncle Antiochus IX in battle; burned to death at Mopsuestia (Josephus, Jewish Antiquities 13.366–368;
      // Appian, Syrian Wars 69)
      { name: 'Seleucus VI', from: -96, to: -95, note: 'who killed his uncle Antiochus IX in battle, and was burned to death at Mopsuestia when the city rose against his demands for money (Josephus, Jewish Antiquities 13.366–368; Appian, Syrian Wars 69)' },
      // king at Damascus: beat Jannaeus near Shechem, besieged his brother Philip at Beroea, died a prisoner in Parthia
      // (Josephus, Jewish Antiquities 13.376–386)
      { name: 'Demetrius III', from: -95, to: -88, note: 'king at Damascus, who came at the call of Alexander Jannaeus\' own subjects and beat him near Shechem, then besieged his brother Philip at Beroea and was handed over to the Parthians, dying their prisoner (Josephus, Jewish Antiquities 13.376–386)' },
      // burned Jannaeus' wall from Antipatris to the sea and fell against the Nabataeans (Josephus, Jewish Antiquities
      // 13.387–391)
      { name: 'Antiochus XII', from: -87, to: -84, note: 'the last of the brothers to hold Damascus, who burned Alexander Jannaeus\' wall from Antipatris to the sea on his march into Arabia and fell there in battle with the Nabataeans (Josephus, Jewish Antiquities 13.387–391)' },
      { name: 'Tigranes II', from: -83, to: -69, died: -55, note: 'the king of Armenia, whom the Syrians, worn out by their kings\' wars, called in to rule them (Justin 40.1; Appian, Syrian Wars 48)' },
      { name: 'Antiochus XIII', from: -69, to: -64, note: 'set on his throne by Lucullus and put off it by Pompey (Appian, Syrian Wars 49, 70)' },
    ],
    // Rome's envoys warned Antiochus off Europe at Lysimacheia in 196 BC (Polybius 18.49–52); he crossed to Greece in
    // 192 BC (Livy 35.43); peace of Apamea, 188 BC (Polybius 21.42); the Senate backed Balas (Polybius 33.18); Lucullus
    // restored Antiochus XIII in 69 BC (Appian, Syrian Wars 49).
    footing: [[-227, 'neutral'], [-196, 'wary'], [-192, 'war'], [-188, 'wary'], [-150, 'friend'], [-125, 'neutral'], [-69, 'client']],
    // Antiochus' march to the East ended in 205 BC (Polybius 11.34); Apamea took Asia Minor (Polybius 21.42); the
    // Parthians took Media and Babylonia about 141 BC (Justin 41.6); after 96 BC the kingdom split among rival kings.
    strength: [[-227, 65], [-218, 65], [-205, 80], [-192, 80], [-188, 55], [-168, 55], [-141, 35], [-129, 30], [-96, 15], [-69, 10], [-64, 5]],
    // Roman Cilicia (from 102 BC) faced what was left of the kingdom across the Amanus.
    borders: ['cilicia'],
    gods: 'Apollo, whom the kings call the father of their line, worshipped in the grove of Daphne outside Antioch, and Olympian Zeus', // Justin 15.4
    goods: ['glass from Sidon', 'dried plums of Damascus', 'cedar from the Lebanon'], // Pliny, Natural History 5.76; Pliny, Natural History 15.43
    army: 'a Macedonian phalanx of long pikes, mailed horsemen, Indian elephants and scythed chariots, which at Magnesia stampeded back through their own lines', // Livy 37.41–42
    sketch: 'The heirs of Seleucus, Alexander\'s general, rule from Antioch over Syria and, in their great days, everything as far as India: a court of Macedonian lords, Greek cities and elephant corps.',
    lore: [
      { from: -188, text: 'Antiochus the Great crossed into Greece with Hannibal at his court and was thrown back over the Taurus.' }, // Livy 38.38
      { from: -168, text: 'His son left Egypt when a Roman envoy drew a circle round him in the sand and told him to answer before he stepped out of it.' }, // Polybius 29.27
    ],
  },

  ptolemies: {
    id: 'ptolemies', name: 'Egypt', people: 'the Egyptians', kind: 'kingdom', title: 'king', from: -227, to: -30,
    // Octavian took Alexandria in 30 BC and Cleopatra died by her own hand (Plutarch, Antony 74–86; Dio 51.9–15).
    capital: { name: 'Alexandria', lon: 29.92, lat: 31.2 },
    // Reigns: Polybius, Justin 30–39, Strabo 17.1.11, Dio 39 and 42, Caesar's Civil War 3.103–112.
    rulers: [
      { name: 'Ptolemy III', from: -246, to: -222, note: 'Euergetes, the Benefactor, who marched as far as the Euphrates and brought home the gods of Egypt that the Persians had carried off (Polybius 5.58; Jerome, on Daniel 11.8)' },
      { name: 'Ptolemy IV', from: -221, to: -204, note: 'Philopator, who beat Antiochus at Raphia in 217 BC with a phalanx of native Egyptians (Polybius 5.79–86)' },
      { name: 'Ptolemy V', from: -204, to: -180, note: 'crowned a boy, while Philip and Antiochus agreed to share out his lands (Polybius 15.20)' },
      { name: 'Ptolemy VI', from: -180, to: -145, note: 'Philometor, whose kingdom Rome saved from Antiochus with a circle in the sand (Polybius 29.27)' },
      { name: 'Ptolemy VIII', from: -145, to: -116, note: 'whom the Alexandrians called Fat-belly; Scipio Aemilianus, visiting, made the gross king walk with him through the city (Diodorus 33.28b)' },
      { name: 'Ptolemy IX', from: -116, to: -107 },
      { name: 'Ptolemy X', from: -107, to: -88, note: 'driven out by the Alexandrians; a will of "King Alexander" was said to leave Egypt to Rome (Cicero, On the Agrarian Law 2.41)' },
      { name: 'Ptolemy IX', from: -88, to: -81, note: 'back on the throne after his brother\'s fall' },
      { name: 'Ptolemy XII', from: -80, to: -58, note: 'Auletes, the Piper, who paid Caesar and Pompey nearly six thousand talents to be named a friend and ally of the Roman people (Suetonius, Julius 54)' },
      { name: 'Berenice IV', from: -58, to: -55, queen: true, note: 'who took the throne when the Alexandrians drove out her father, and was put to death by him when Gabinius brought him back (Strabo 17.1.11; Dio 39.58)' },
      { name: 'Ptolemy XII', from: -55, to: -51, note: 'restored by Gabinius\' legions for a promised ten thousand talents (Plutarch, Antony 3; Dio 39.55–58)' },
      { name: 'Cleopatra VII', from: -51, to: -30, queen: true, note: 'who won back her throne from her brother with Caesar\'s help, joined her fortune to Antony\'s and lost it at Actium, and died by her own hand rather than walk in a Roman triumph (Plutarch, Antony 84–86; Horace, Odes 1.37)' },
      { name: 'Ptolemy XIII', from: -49, to: -48, died: -47, note: 'the boy king whose ministers drove out his sister Cleopatra and had Pompey murdered on the shore at Pelusium (Caesar, Civil War 3.103–104); he drowned in the Nile fleeing Caesar (Alexandrian War 31)' },
    ],
    // Friends since Ptolemy II's embassy of 273 BC (Livy, Periochae 14); Popillius saved the kingdom in 168 BC (Polybius
    // 29.27) and Rome was its guardian after; the Alexandrians drove out Auletes in 58 BC and Berenice's envoys were
    // murdered in Italy (Dio 39.12–14); Gabinius restored him in 55 BC (Dio 39.55–58); the Alexandrian War, 48–47 BC
    // (Caesar, Civil War 3.106–112); Cleopatra Caesar's and Antony's ally; war declared on her in 32 BC (Plutarch,
    // Antony 60; Dio 50.4).
    footing: [[-227, 'friend'], [-168, 'client'], [-58, 'wary'], [-55, 'client'], [-48, 'war'], [-47, 'ally'], [-32, 'war']],
    // Raphia, 217 BC (Polybius 5.79–86); Panium lost Coele Syria in 200 BC (Polybius 16.18–19); Antony's gifts of land to
    // Cleopatra, 34 BC (Plutarch, Antony 54; Dio 49.41).
    strength: [[-227, 60], [-218, 60], [-217, 70], [-200, 45], [-168, 35], [-145, 40], [-116, 35], [-80, 30], [-51, 35], [-34, 45], [-30, 20]],
    // Syria's southern towns ran to Egypt's frontier (Josephus, Antiquities 14.76); Cyprus, ruled from Cilicia 58–48 BC,
    // and parts of Cilicia went back and forth with Cleopatra (Plutarch, Antony 36, 54).
    // the coast road from Gaza to Pelusium joins Egypt to Roman Syria (Gabinius marched it in 55 BC: Plutarch, Antony 3);
    // Cilicia faced only the king's island of Cyprus, across the sea
    borders: ['syria'], warName: 'Alexandrian rioters',
    gods: 'Serapis and Isis, the gods the Ptolemies made Alexandria\'s own, the ancient animal-headed gods of the Nile, and the kings and queens themselves, worshipped as gods while they live',
    goods: ['wheat from the Nile valley, which Rome bought in the war with Hannibal', 'papyrus', 'fine linen', 'glass from Alexandria'], // Polybius 9.11a
    army: 'a phalanx of Macedonian settlers and, since Raphia, of Egyptians too, mercenaries from everywhere, a great war fleet, and the Gabinians, Roman soldiers left behind who married and went native', // Caesar, Civil War 3.110
    sketch: 'The house of Ptolemy, Alexander\'s general, rules Egypt from Alexandria: the richest kingdom in the world, with its lighthouse on the Pharos, its great Library and a royal family that marries brother to sister. Rome has been its friend since 273 BC, and the Senate is the judge of its family quarrels.', // Livy, Periochae 14
  },

  pontus: {
    id: 'pontus', name: 'Pontus', people: 'the men of Pontus', kind: 'kingdom', title: 'king', from: -227, to: -63,
    // A kingdom since about 281 BC; it fell with Mithridates VI, who died at Panticapaeum in 63 BC (Appian, Mithridatic
    // Wars 111; Dio 37.13).
    capital: { name: 'Sinope', lon: 35.15, lat: 42.03 },
    // Amaseia, the royal seat where the kings' tombs are cut in the rock (Strabo 12.3.39), until Pharnaces I took
    // Sinope in 183 BC and made it the capital (Strabo 12.3.11; Polybius 23.9)
    seats: [[-227, 'Amaseia', 35.83, 40.65], [-183, 'Sinope', 35.15, 42.03]],
    // Mithridates III's dates are too uncertain to give. Pharnaces I took Sinope in 183 BC (Strabo 12.3.11).
    rulers: [
      // his war on Sinope, 220 BC, when Rhodes sent the city money, wine, armour and catapults (Polybius 4.56)
      { name: 'Mithridates', from: -218, to: -190, note: 'the king of Pontus whose war on Sinope in 220 BC brought the Rhodians to the city\'s aid with money, wine, armour and catapults (Polybius 4.56)' },
      { name: 'Pharnaces I', from: -189, to: -159, note: 'who took Sinope and made it his capital (Strabo 12.3.11)' },
      { name: 'Mithridates IV', from: -159, to: -150, note: 'who sent help to Attalus of Pergamon against Prusias (Polybius 33.12)' },
      { name: 'Mithridates V', from: -150, to: -120, note: 'Euergetes, the first king of Pontus called a friend of the Romans, who sent ships against Carthage (Appian, Mithridatic Wars 10); murdered by his courtiers at Sinope (Strabo 10.4.10)' },
      { name: 'Mithridates VI', from: -120, to: -63, note: 'Eupator, who had every Roman and Italian in Asia killed on one day in 88 BC (Appian, Mithridatic Wars 22–23), fought Sulla, Lucullus and Pompey, and when poison would not kill him had a guard run him through (Appian, Mithridatic Wars 111)' },
    ],
    // Mithridates IV helped Attalus II, Rome's ally, in 154 BC (Polybius 33.12); Mithridates V a friend (Appian,
    // Mithridatic Wars 10); Sulla put Ariobarzanes back in Cappadocia against Mithridates' will about 96 BC (Plutarch,
    // Sulla 5); first war 89–85 BC (Appian, Mithridatic Wars 17–58); peace of Dardanus (Plutarch, Sulla 24); Murena's
    // war 83–81 BC (Appian, Mithridatic Wars 64–66); the last war from 74 BC (Appian, Mithridatic Wars 69–72; Plutarch,
    // Lucullus 7).
    footing: [[-227, 'neutral'], [-154, 'friend'], [-95, 'wary'], [-89, 'war'], [-85, 'hostile'], [-83, 'war'], [-81, 'hostile'], [-74, 'war']],
    // Mithridates took Colchis, the Bosporus and Lesser Armenia about 110 BC (Strabo 7.4.3; Justin 37.3), overran Asia
    // and Greece in 88 BC (Appian, Mithridatic Wars 21–29); Lucullus drove him out of Pontus by 71 BC (Plutarch,
    // Lucullus 15–19); Pompey beat him in 66 BC (Plutarch, Pompey 32).
    strength: [[-227, 25], [-218, 25], [-183, 30], [-150, 30], [-120, 35], [-107, 55], [-89, 85], [-85, 55], [-74, 70], [-71, 35], [-66, 20], [-63, 10]],
    borders: ['asia'], warName: 'Pontic armies',
    gods: 'Zeus Stratios, to whom the king burns great fires on the mountain tops, Men of Pharnaces, the moon god of Cabeira, and Ma, the war goddess of Comana', // Appian, Mithridatic Wars 66; Strabo 12.3.31; Strabo 12.3.32
    goods: ['tunny salted at Sinope', 'Pontic nuts', 'iron from the Chalybes', 'ship timber'], // Strabo 12.3.11; Pliny, Natural History 15.88; Strabo 12.3.19
    army: 'scythed chariots, Scythian and Sarmatian horsemen and a vast levy of many peoples glittering with gold and silver; after Sulla beat it the king drilled his infantry in the Roman manner', // Plutarch, Lucullus 7
    sketch: 'A royal line of Persian blood rules the Greek cities and the rich, wild hills along the southern shore of the Black Sea, where the timber, iron and horses of a whole coast feed its armies.',
    lore: [
      { from: -88, text: 'Its king Mithridates Eupator rules twenty-two peoples and can give judgment in all their tongues, and takes a little poison every day so that no poisoner can touch him.' }, // Pliny, Natural History 7.88; Pliny, Natural History 25.6
    ],
  },

  bithynia: {
    id: 'bithynia', name: 'Bithynia', people: 'the Bithynians', kind: 'kingdom', title: 'king', from: -227, to: -74,
    // Nicomedes IV left his kingdom to the Roman people in 74 BC (Livy, Periochae 93; Appian, Mithridatic Wars 71).
    capital: { name: 'Nicomedia', lon: 29.92, lat: 40.77 },
    // Reigns: Polybius, Livy, Appian, Mithridatic Wars 4–11; Hannibal died at Prusias' court in 183 BC (Livy 39.51).
    rulers: [
      { name: 'Prusias I', from: -228, to: -182, note: 'who took in Hannibal, and when Flamininus came to demand him let soldiers surround the house; Hannibal took poison (Livy 39.51)' },
      { name: 'Prusias II', from: -182, to: -149, note: 'who came to Rome with his head shaved and a freedman\'s cap, bowed at the door of the Senate house and hailed the senators as his saviour gods (Polybius 30.18; Livy 45.44)' },
      { name: 'Nicomedes II', from: -149, to: -127, note: 'who rose against his father with Attalus\' help; Cato mocked the embassy sent to stop it as having neither feet, head nor heart (Polybius 36.14)' },
      { name: 'Nicomedes III', from: -127, to: -94, note: 'who told Marius he had no men to send against the Cimbri, because Roman tax-farmers had carried off his subjects as slaves (Diodorus 36.3)' },
      { name: 'Nicomedes IV', from: -94, to: -74, note: 'twice driven out by Mithridates and twice put back by Rome; the young Caesar stayed so long at his court that Rome never stopped joking about it (Suetonius, Julius 2, 49). He left his kingdom to the Roman people (Appian, Mithridatic Wars 71)' },
    ],
    // Prusias stayed out of the war with Antiochus after the Scipios wrote to him (Polybius 21.11; Livy 37.25); he
    // fought Eumenes with Hannibal commanding his fleet about 184 BC (Nepos, Hannibal 10–11) and gave him up in 183 BC
    // (Livy 39.51); his son called himself Rome's freedman in 167 BC (Polybius 30.18); Nicomedes IV was put back on his
    // throne by Rome (Appian, Mithridatic Wars 11, 60).
    footing: [[-227, 'neutral'], [-190, 'friend'], [-184, 'wary'], [-183, 'friend'], [-167, 'client'], [-149, 'friend'], [-94, 'client']],
    strength: [[-227, 35], [-218, 35], [-183, 40], [-149, 35], [-110, 35], [-90, 20], [-74, 20]],
    borders: ['asia'],
    gods: 'the Greek gods of its cities, with the old gods of the Thracians, from whom the Bithynians came over the Bosporus', // Herodotus 7.75
    goods: ['timber and pitch for shipbuilding', 'tall slaves sold as litter-bearers', 'horses'],
    army: 'Thracian-style infantry with javelins and light shields, horsemen, hired Galatians, and a fleet on the Propontis; Hannibal won a sea fight for Prusias by throwing jars full of snakes onto the Pergamene ships', // Nepos, Hannibal 10–11
    sketch: 'A kingdom of Thracian stock on the Asian shore of the Bosporus, all forest, harbours and hill villages, ruled from Nicomedia by kings who build cities and name them after themselves.',
    lore: [
      { from: -183, text: 'One of its kings sheltered Hannibal and then gave him up.' }, // Livy 39.51
      { from: -167, text: 'Another greeted the Senate with a shaven head, like a freed slave. Its kings have learned that Rome\'s friendship is worth more than any army.' }, // Polybius 30.18
    ],
  },

  galatians: {
    id: 'galatians', name: 'Galatia', people: 'the Galatians', kind: 'tribes', title: 'king', from: -227, to: -25,
    // Gauls who crossed into Asia in 278 BC (Livy 38.16); Galatia became a province when Amyntas died in 25 BC (Dio 53.26.3).
    capital: { name: 'Ancyra', lon: 32.86, lat: 39.94 },
    // Until Deiotarus each tribe had its own chiefs and no one ruled them all; then three rulers, then two, then one
    // (Strabo 12.5.1). Deiotarus was made king in Pompey's settlement of 63 BC, with lands in Pontus (Strabo 12.3.13),
    // a title the Senate confirmed (Cicero, On the Responses of the Soothsayers 29), and died about 40 BC; Antony made
    // Amyntas king in 36 BC (Dio 49.32.3).
    rulers: [
      { name: 'Deiotarus', from: -63, to: -40, died: -40, note: 'who fought for Rome against Mithridates, was made king by Pompey, and was accused before Caesar in 45 BC of plotting to murder him while he was his guest (Cicero, For King Deiotarus 17–21)' },
      { name: 'Amyntas', from: -36, to: -25, note: 'once Deiotarus\' secretary, made king by Antony (Dio 49.32.3), who changed sides before Actium (Plutarch, Antony 63) and was killed fighting the hill tribes of the Taurus (Strabo 12.6.3)' },
    ],
    // They fought for Antiochus at Magnesia (Livy 37.40); Manlius Vulso's war, 189 BC (Livy 38.12–27); Mithridates
    // murdered their chiefs at a feast in 86 BC (Appian, Mithridatic Wars 46) and Deiotarus fought for Rome (Cicero,
    // Philippics 11.33–34); Pompey's settlement, 63 BC.
    footing: [[-227, 'neutral'], [-190, 'hostile'], [-189, 'war'], [-188, 'wary'], [-86, 'ally'], [-63, 'client']],
    // Amyntas ruled Lycaonia, Pisidia and Pamphylia as well (Strabo 12.6.1; Dio 49.32.3).
    strength: [[-227, 40], [-218, 40], [-189, 30], [-150, 35], [-86, 25], [-63, 40], [-40, 35], [-36, 50], [-25, 45]],
    borders: ['asia', 'cilicia'],
    gods: 'the gods they brought from Gaul, honoured by the council of the three tribes at the oak sanctuary they call Drynemetum, and the Great Mother of Pessinus, whose sacred stone Rome fetched from their land', // Strabo 12.5.1; Livy 29.11
    goods: ['scarlet dye from the kermes of the Galatian oaks', 'wool from the great flocks of the plateau', 'salt from Lake Tatta'], // Pliny, Natural History 16.32; Strabo 12.6.1; Strabo 12.5.4
    army: 'tall Gallic swordsmen with long shields, who charge naked and cannot bear missiles; Deiotarus drilled legions of his own in the Roman manner (Alexandrian War 34)', // Livy 38.17, 38.21
    sketch: 'The grandsons of the Gauls who crossed into Asia in the days of Pyrrhus hold the high plateau round Ancyra, three tribes that each divide into four under their own chiefs. They hire out their swords to any king who pays, and their women are as fierce as their men.', // Strabo 12.5.1
    lore: [
      { from: -189, text: 'Chiomara, wife of the chief Ortiagon, taken captive by a centurion in the consul Manlius\' war, had him beheaded and brought his head to her husband.' }, // Polybius 21.38
    ],
  },

  cappadocia: {
    id: 'cappadocia', name: 'Cappadocia', people: 'the Cappadocians', kind: 'kingdom', title: 'king', from: -227, to: 17,
    // Archelaus died in Rome and the kingdom became a province in AD 17 (Tacitus, Annals 2.42; Strabo 12.1.4; Dio 57.17).
    capital: { name: 'Mazaca', lon: 35.48, lat: 38.72 },
    // Reigns: Diodorus 31.19; Justin 37–38; Strabo 12.2.11; Appian, Mithridatic Wars 10–15, 105, 114; Dio 47.33, 49.32.
    rulers: [
      { name: 'Ariarathes III', from: -255, to: -221, note: 'the first of his house to call himself king (Diodorus 31.19; Strabo 12.1.2)' },
      { name: 'Ariarathes IV', from: -220, to: -163, note: 'who sent his men to fight for Antiochus at Magnesia, then bought peace with Rome (Livy 37.40; 38.37–39)' },
      { name: 'Ariarathes V', from: -163, to: -130, note: 'a philosopher-king schooled in Athens, who died fighting for Rome against Aristonicus (Strabo 14.1.38; Justin 37.1)' },
      { name: 'Ariarathes VI', from: -130, to: -116 },
      { name: 'Ariarathes VII', from: -116, to: -101, note: 'murdered by his uncle Mithridates of Pontus at a parley in front of both armies (Justin 38.1)' },
      { name: 'Ariarathes IX', from: -101, to: -96, note: 'a son of Mithridates, set on the throne as a boy of eight (Justin 38.1)' },
      { name: 'Ariobarzanes I', from: -95, to: -63, note: 'chosen king by the Cappadocians with the Senate\'s leave (Strabo 12.2.11), driven out by Mithridates time and again and always put back by Rome' },
      { name: 'Ariobarzanes II', from: -63, to: -52 },
      { name: 'Ariobarzanes III', from: -52, to: -42, note: 'so deep in debt to Pompey that his kingdom\'s revenues did not cover the interest (Cicero, Letters to Atticus 6.1.3); killed by Cassius (Dio 47.33)' },
      { name: 'Ariarathes X', from: -42, to: -36 },
      { name: 'Archelaus', from: -36, to: 17, note: 'made king by Antony; summoned to Rome by Tiberius and tried before the Senate, he died there and his kingdom became a province (Tacitus, Annals 2.42; Dio 57.17)' },
    ],
    // Fought for Antiochus at Magnesia (Livy 37.40) and made peace (Livy 38.37–39); Ariarathes V died for Rome in 130 BC
    // (Justin 37.1); Mithridates' puppets 101–96 BC (Justin 38.1–2); Ariobarzanes, Rome's man, from 95 BC (Strabo 12.2.11).
    footing: [[-227, 'neutral'], [-190, 'hostile'], [-188, 'friend'], [-163, 'ally'], [-101, 'wary'], [-95, 'client']],
    strength: [[-227, 35], [-218, 35], [-163, 40], [-130, 35], [-101, 20], [-95, 20], [-63, 30], [-36, 35], [17, 30]],
    borders: ['cilicia'],
    gods: 'Ma, the war goddess of Comana, whose temple keeps six thousand sacred servants under a priest second only to the king, and the Persian gods of the magi, who keep fires burning in their shrines', // Strabo 12.2.3; Strabo 15.3.15
    goods: ['horses', 'red earth for painters, mined here though called Sinopic after the port it ships from', 'clear window-stone'], // Strabo 11.13.8; Strabo 12.2.10; Pliny, Natural History 36.160
    army: 'horsemen from the plateau and a light-armed levy from the villages, never enough to stand against Pontus or Armenia without Rome behind them',
    sketch: 'A high, cold, treeless plateau of horse-breeders and villages, ruled from Mazaca under the snows of Mount Argaeus by kings of Persian descent who send the best horses in Asia to market.',
    lore: [
      { from: -95, text: 'Its kings are Rome\'s men and always in debt: Pontus and Armenia keep driving them out, and Rome keeps putting them back.' },
    ],
  },

  commagene: {
    id: 'commagene', name: 'Commagene', people: 'the Commagenians', kind: 'kingdom', title: 'king', from: -163, to: 72, gaps: [[18, 37]],
    // Ptolemaeus, the Seleucid governor, made himself king about 163 BC (Diodorus 31.19a); Caesennius Paetus took the
    // kingdom for Vespasian in AD 72 (Josephus, Jewish War 7.219–243).
    capital: { name: 'Samosata', lon: 38.53, lat: 37.52 },
    // Early reigns (approximate) from the royal inscriptions (OGIS 383) and coins. AD 17–38 it had no king: Tiberius
    // annexed it when Antiochus III died and Germanicus sent Q. Servaeus to govern it (Tacitus, Annals 2.42, 2.56);
    // Gaius gave it back to Antiochus IV (Dio 59.8.2).
    rulers: [
      { name: 'Ptolemaeus', from: -163, to: -130, note: 'the Seleucid governor who made himself king (Diodorus 31.19a)' },
      { name: 'Sames', from: -130, to: -109 },
      { name: 'Mithridates I', from: -109, to: -70 },
      { name: 'Antiochus I', from: -70, to: -38, note: 'Theos, who set his tomb among colossal gods on a mountain peak and wrote down the rites for them himself (OGIS 383); he bought off Antony\'s siege of Samosata (Plutarch, Antony 34)' },
      { name: 'Mithridates II', from: -38, to: -20, note: 'who led his men for Antony at Actium (Plutarch, Antony 61)' },
      { name: 'Mithridates III', from: -20, to: -12 },
      { name: 'Antiochus III', from: -12, to: 17, died: 17, note: 'whose death brought the kingdom under a Roman governor (Tacitus, Annals 2.42)' },
      { name: 'Antiochus IV', from: 38, to: 72, livedOn: true, note: 'given back his father\'s kingdom by Gaius, taken from it, and restored by Claudius (Dio 59.8.2, 60.8.1); the richest of the client kings (Tacitus, Histories 2.81); deposed by Vespasian on a charge of plotting with Parthia (Josephus, Jewish War 7.219–243)' },
    ],
    // Pompey made peace with Antiochus I in 64 BC (Appian, Mithridatic Wars 106, 114); Antony besieged Samosata in 38 BC
    // (Plutarch, Antony 34; Dio 49.20–22); AD 17–38 a Roman governor ruled it, which most of its people wanted (Tacitus,
    // Annals 2.42); Antiochus IV sent troops to Corbulo and Titus (Tacitus, Annals 13.7; Josephus, Jewish War 5.460–465);
    // Paetus invaded in AD 72 and the king's sons fought him (Josephus, Jewish War 7.225–237).
    footing: [[-163, 'neutral'], [-64, 'friend'], [-38, 'war'], [-37, 'client'], [17, 'client'], [38, 'ally'], [72, 'war']],
    // Pompey added Seleucia on the Euphrates to it (Appian, Mithridatic Wars 114); Gaius added the coast of Cilicia
    // (Dio 59.8.2).
    strength: [[-163, 15], [-100, 20], [-64, 30], [-38, 25], [17, 10], [38, 30], [72, 25]],
    borders: ['syria', 'cilicia'],
    gods: 'Greek and Persian gods made one, Zeus-Oromasdes, Apollo-Mithra-Helios and Heracles-Artagnes, whose colossal statues King Antiochus set up beside his own on his mountain tomb', // OGIS 383
    goods: ['the goose-fat salve called Commagenum', 'wine and fruit from the Euphrates valley'], // Pliny, Natural History 10.55
    army: 'horsemen and archers, and in the last years a corps of young men armed and drilled as Macedonians', // Josephus, Jewish War 5.460–465
    sketch: 'A small, rich kingdom at the Euphrates crossing, ruled from Samosata by kings who count both Darius and Alexander among their forefathers.', // OGIS 383
    lore: [
      { from: -38, text: 'They pay Rome well for the right to remain kings: Antiochus bought off Antony\'s siege of Samosata for three hundred talents.' }, // Plutarch, Antony 34
    ],
  },

  armenia: {
    id: 'armenia', name: 'Armenia', people: 'the Armenians', kind: 'kingdom', title: 'king', from: -189,
    // Artaxias, a general of Antiochus, made himself king after Magnesia with Rome's leave (Strabo 11.14.5, 11.14.15).
    // Trajan's province (R461): he kept Parthamasiris' diadem at Elegeia in AD 114 and made Armenia a province under a
    // legate (Dio 68.19–20; Eutropius 8.3.2), and Hadrian let the Armenians have a king again (Historia Augusta, Hadrian
    // 21.11). No king and no embassy of its own in those years; the year of the annexation stands, as Commagene's does.
    gaps: [[115, 117]],
    capital: { name: 'Artaxata', lon: 44.55, lat: 39.88 },
    // Artaxata, Artaxias' city on the Araxes (Strabo 11.14.6; Plutarch, Lucullus 31), but in Tigranes' years of empire
    // the new city he filled with Greeks and Cappadocians, Tigranocerta, until Lucullus took it in 69 BC (Appian,
    // Mithridatic Wars 67, 84–86; Strabo 11.14.15)
    seats: [[-189, 'Artaxata', 44.55, 39.88], [-77, 'Tigranocerta', 41.1, 38.1], [-69, 'Artaxata', 44.55, 39.88]],
    // Reigns where the sources date them; years with no sure king are left empty. Kings after Artaxias I are unknown
    // until Tigranes II (Strabo 11.14.15). Roman- and Parthian-made kings: Res Gestae 27; Tacitus, Annals 2–15; Dio 68,
    // 78; the fourth-century kings from Ammianus.
    rulers: [
      { name: 'Artaxias I', from: -189, to: -160, died: -160, note: 'who built Artaxata on a plan the exiled Hannibal drew for him (Plutarch, Lucullus 31; Strabo 11.14.6)' },
      // Mithridates II of Parthia made war on him (Justin 42.2.6); the young Tigranes, a hostage among the Parthians, was
      // let go home for seventy valleys of Armenia (Strabo 11.14.15)
      { name: 'Artavasdes I', from: -120, to: -96, note: 'the king on whom Mithridates of Parthia made war; the young Tigranes went to the Parthians as a hostage, and came home to the throne at the price of seventy valleys of Armenia (Justin 42.2.6; Strabo 11.14.15)' },
      { name: 'Tigranes II', from: -95, to: -55, note: 'the Great, King of Kings, who ruled from the Caspian to Syria and had four kings run beside his horse as servants (Plutarch, Lucullus 21), and lost all but Armenia to Lucullus and Pompey' },
      { name: 'Artavasdes II', from: -55, to: -34, died: -31, note: 'a king who wrote Greek tragedies; he was watching the Bacchae with the Parthian king when Crassus\' head was thrown onto the stage (Plutarch, Crassus 33). Antony carried him off to Alexandria in chains (Dio 49.39–40)' },
      { name: 'Artaxias II', from: -33, to: -20, note: 'killed by his own kinsmen as Tiberius came to set his brother on the throne (Res Gestae 27; Tacitus, Annals 2.3)' },
      { name: 'Tigranes III', from: -20, to: -8, note: 'crowned by Tiberius in Augustus\' name (Res Gestae 27; Suetonius, Tiberius 9)' },
      // reigned with his sister Erato as wife and queen against Augustus' wishes; died in a war with barbarians (Tacitus,
      // Annals 2.3–4; Dio 55.10a)
      { name: 'Tigranes IV', from: -7, to: 1, note: 'who reigned with his sister Erato as his wife and queen, against Augustus\' wishes, and died fighting a barbarian war (Tacitus, Annals 2.3–4; Dio 55.10a)' },
      // Augustus' king, "driven out, not without disaster to us" (Tacitus, Annals 2.4)
      { name: 'Artavasdes III', from: -5, to: -2, livedOn: true, note: 'the king Augustus set over Armenia, soon driven out again, and not without disaster to Rome (Tacitus, Annals 2.4)' },
      { name: 'Ariobarzanes', from: 2, to: 4, note: 'a Mede, made king by Gaius Caesar (Res Gestae 27; Tacitus, Annals 2.4)' },
      { name: 'Artavasdes', from: 4, to: 6, died: 6, note: 'Ariobarzanes\' son, soon killed (Res Gestae 27; Tacitus, Annals 2.4)' },
      { name: 'Vonones', from: 12, to: 16, died: 19, note: 'a Parthian king driven from his own throne, taken in by the Armenians and then removed by Rome (Tacitus, Annals 2.4, 2.68)' },
      { name: 'Artaxias III', from: 18, to: 34, note: 'Zeno, son of the king of Pontus, crowned by Germanicus at Artaxata (Tacitus, Annals 2.56)' },
      { name: 'Arsaces', from: 34, to: 35, note: 'a Parthian prince put on the throne by his father Artabanus and poisoned within the year (Tacitus, Annals 6.31–33)' },
      { name: 'Mithridates', from: 35, to: 37, note: 'brother of the king of Iberia, made king by Tiberius (Tacitus, Annals 6.32–33), then imprisoned by Gaius (Dio 60.8.1)' },
      { name: 'Mithridates', from: 42, to: 51, note: 'restored by Claudius (Dio 60.8.1; Tacitus, Annals 11.8–9) and murdered by his nephew Radamistus (Tacitus, Annals 12.44–47)' },
      { name: 'Radamistus', from: 51, to: 53, died: 58, note: 'who killed his uncle for the throne, and fled with his wife Zenobia, who begged him to kill her rather than let her be taken (Tacitus, Annals 12.51)' },
      { name: 'Tiridates I', from: 53, to: 58, note: 'the brother of the Parthian king, driven out by Corbulo (Tacitus, Annals 13.37–41)' },
      { name: 'Tigranes VI', from: 60, to: 61, livedOn: true, note: 'a prince raised in Rome, set up by Corbulo (Tacitus, Annals 14.26)' },
      { name: 'Tiridates I', from: 63, to: 72, note: 'who laid his diadem before Nero\'s statue and came to Rome in AD 66 to take it back from Nero\'s hand (Tacitus, Annals 15.29; Suetonius, Nero 13); the Alans nearly dragged him off his horse with a lasso (Josephus, Jewish War 7.249–250)' },
      // set up by the Parthian king Pacorus II and deposed by his successor Osroes without Rome's leave: the wrong Trajan
      // came east to right (Dio 68.17.2)
      { name: 'Exedares', from: 110, to: 112, livedOn: true, note: 'a Parthian prince on the Armenian throne, whom King Osroes deposed without asking Rome; Trajan made that his cause for war (Dio 68.17.2)' },
      { name: 'Parthamasiris', from: 113, to: 114, died: 114, note: 'a Parthian prince who laid his diadem at Trajan\'s feet and was killed after leaving his camp; Trajan made Armenia a province (Dio 68.19–20)' },
      // Hadrian gave up Trajan's province and let the Armenians have a king again (Historia Augusta, Hadrian 21.11): the
      // Vologaeses son of Sanatruces to whom Trajan's legate in Armenia, Catilius Severus, had yielded part of the country
      // for peace in 117 (Dio 68.30.3). His end is not dated; the usual reckoning gives him until about 140.
      { name: 'Vologaeses', from: 118, to: 139, note: 'son of the Sanatruces who rose against Trajan; Trajan\'s legate bought peace with part of Armenia, and Hadrian let the Armenians have a king of their own again instead of a Roman legate (Dio 68.30.3; Historia Augusta, Hadrian 21.11)' },
      // Antoninus Pius' coins of 140–144 show him crowning a king, REX ARMENIIS DATVS, taken to be Sohaemus. Iamblichus
      // called him an Achaemenid and an Arsacid, a king and son of kings, a Roman senator and consul, and king of Greater
      // Armenia a second time (Photius, Library 94).
      { name: 'Sohaemus', from: 140, to: 161, note: 'of the blood of the Achaemenids and the Arsacids, crowned in Antoninus Pius\' name and driven out when the Parthian king overran Armenia in 161; in Rome he sat in the Senate and was made consul (Photius, Library 94)' },
      // Vologaeses IV destroys Severianus' legion at Elegeia, 161 (Dio 71.2.1); Statius Priscus takes Artaxata, 163
      // (Historia Augusta, Marcus 9.1). Pacorus ended in Rome, where he buried his brother as "Aurelius Pacorus, king of
      // Great Armenia" (Inscriptiones Graecae XIV 1472).
      { name: 'Pacorus', from: 161, to: 163, livedOn: true, note: 'set on the throne by the Parthian king after his army destroyed a Roman legion at Elegeia (Dio 71.2.1); deposed when Statius Priscus took Artaxata, he ended his days in Rome, where he buried his brother as "Aurelius Pacorus, king of Great Armenia"' },
      // Martius Verus brings Sohaemus back and makes Priscus' new city, Caenepolis, the first in Armenia (Dio 71.3.1);
      // Lucius Verus' coins of 164, REX ARMENIIS DATVS. How long he reigned after is not known: the last sure years are
      // the 170s.
      { name: 'Sohaemus', from: 164, to: 175, note: 'brought back to his throne by Martius Verus, who made the new city Priscus had founded, Caenepolis, the first in Armenia (Dio 71.3.1)' },
      // Caracalla's trick (Dio 78.12.1); Dio leaves the king unnamed, and the Armenians remembered him as Khosrov. The
      // start of his reign is the usual reckoning.
      { name: 'Khosrov', from: 191, to: 216, livedOn: true, note: 'who was quarrelling with his own sons when Caracalla invited him with friendly letters to make peace among them, and threw him into prison; the Armenians took up arms rather than submit (Dio 78.12.1)' },
      { name: 'Tiridates II', from: 217, to: 252, livedOn: true, note: 'son of the king Caracalla threw into prison, crowned with Macrinus\' blessing (Dio 78.12, 78.27); he fled to Rome when Shapur took Armenia (Zonaras 12.21)' },
      // Shapur's son, "great king of Armenia" in his father's inscription at Naqsh-i Rustam
      { name: 'Hormizd-Ardashir', title: 'great king', from: 253, to: 271, note: 'a son of Shapur, set over Armenia when the Persians took it from its kings, and named its great king in his father\'s record of his reign (Shapur\'s inscription at Naqsh-i Rustam)' },
      // king of Armenia until he left it for the Persian throne (the Paikuli inscription)
      { name: 'Narseh', from: 272, to: 286, note: 'another son of Shapur, king of Armenia under his brothers, who left it to take the Persian throne himself (Narseh\'s inscription at Paikuli)' },
      { name: 'Tiridates III', from: 287, to: 330, note: 'set back on his family\'s throne by Rome; baptised by Gregory, he made Armenia a Christian kingdom (Agathangelos)' },
      // Tiridates' son and grandson (Faustus of Byzantium 3.3–21); the dates are the usual reckoning, about 330–338 and
      // 339–350
      { name: 'Khosrov III', from: 330, to: 338, note: 'Tiridates\' son, called the Short, whose general Vache Mamikonian threw back the horde King Sanesan led through the Caucasus against him (Faustus of Byzantium 3.7)' },
      { name: 'Tiran', from: 339, to: 349, livedOn: true, note: 'Khosrov\'s son, betrayed to the Persians by his own chamberlain and blinded; his son Arsaces was crowned in his place (Faustus of Byzantium 3.20–21)' },
      { name: 'Arsaces', from: 350, to: 368, note: 'Rome\'s ally, whom Shapur lured to his court, blinded and bound in silver chains (Ammianus 27.12.3)' },
      { name: 'Pap', from: 370, to: 374, died: 374, note: 'set on his father\'s throne by Roman soldiers, and murdered at a Roman general\'s banquet when he grew too independent (Ammianus 27.12.9–13; 30.1.18–21)' },
    ],
    // Strabo 11.14.15 (friends of Rome); Appius Claudius' demand for Mithridates in 71 BC (Plutarch, Lucullus 21);
    // Lucullus at Tigranocerta, 69 BC (Plutarch, Lucullus 24–29); Tigranes yields to Pompey, 66 BC (Plutarch, Pompey
    // 33); Artavasdes joins Parthia after Carrhae (Plutarch, Crassus 33), marches with Antony in 36 BC and deserts him
    // (Plutarch, Antony 39, 50); Antony seizes him in 34 BC (Dio 49.39); Artaxias II kills the Romans left there (Dio
    // 51.16); Tigranes III crowned 20 BC; revolt with Parthia and Gaius Caesar's mission (Res Gestae 27; Velleius
    // 2.100–102); Arsaces 34, Mithridates 35, Gaius' arrest of him 37, restored 42 (Tacitus, Annals 6.31–33, 11.8–9);
    // Radamistus and Tiridates 51 (Annals 12.44–51); Corbulo takes Artaxata 58 (Annals 13.39–41); Tigranes VI 60
    // (Annals 14.26); Paetus' surrender at Rhandeia 62 (Annals 15.7–17); Tiridates lays down his diadem 63 (Annals
    // 15.28–31), crowned in Rome 66 (Dio 63.1–7); Trajan's annexation 114 (Dio 68.19–20); Hadrian lets the Armenians
    // have a king (Historia Augusta, Hadrian 21.11); Vologaeses' invasion 161 (Dio 71.2.1) and Priscus' recovery 164
    // (Dio 71.3.1); Caracalla's war 216 (Dio 78.21) and Macrinus' settlement 218 (Dio 78.27); Persian conquest about
    // 252 (Zonaras 12.21); Tiridates III restored about 287; Jovian's peace abandons Armenia, 363 (Ammianus 25.7.12);
    // Pap restored 370 (Ammianus 27.12.13) and murdered 374 (Ammianus 30.1.18–21).
    footing: [[-189, 'friend'], [-95, 'neutral'], [-71, 'hostile'], [-69, 'war'], [-66, 'client'], [-53, 'hostile'], [-36, 'ally'], [-34, 'war'], [-33, 'hostile'],
      [-20, 'client'], [-1, 'hostile'], [2, 'client'], [34, 'hostile'], [35, 'client'], [37, 'wary'], [42, 'client'], [51, 'hostile'], [58, 'war'], [60, 'client'], [62, 'war'],
      [63, 'friend'], [66, 'client'], [114, 'war'], [117, 'client'], [161, 'war'], [164, 'client'], [216, 'war'], [218, 'client'], [252, 'hostile'], [287, 'client'],
      [363, 'wary'], [370, 'client'], [374, 'wary']],
    // Tigranes took Syria in 83 BC (Appian, Syrian Wars 48) and was at his height when Lucullus came (Plutarch,
    // Lucullus 21); Pompey left him only Armenia (Plutarch, Pompey 33).
    strength: [[-189, 25], [-100, 30], [-95, 40], [-83, 80], [-70, 85], [-66, 45], [-53, 40], [-34, 25], [0, 30], [58, 35], [66, 40], [114, 25], [164, 30],
      [216, 30], [252, 15], [287, 30], [330, 35], [363, 25], [374, 20]],
    borders: ['syria'],
    gods: 'Aramazd, father of the gods, and the goddess Anaitis, to whom the Armenians dedicate their daughters; Antony\'s soldiers carried off her golden statue', // Strabo 11.14.16; Pliny, Natural History 33.82–83
    goods: ['horses from the high pastures', 'the blue paint called armenium', 'apricots, the "Armenian plum"'], // Strabo 11.14.9; Pliny, Natural History 35.47; Pliny, Natural History 15.41
    army: 'mailed lancers and horse archers in the Parthian style, hill infantry from the valleys, and in Tigranes\' day a vast levy of many peoples', // Plutarch, Lucullus 26
    sketch: 'A kingdom of high valleys and snows between the Euphrates and the Caspian, which every great power on its borders wants for its own man. Its capital Artaxata was laid out for its first king by the exiled Hannibal.', // Plutarch, Lucullus 31
    lore: [
      { from: -69, text: 'Tigranes the Great, seeing Lucullus\' little army, said that if they came as envoys they were too many, and if as soldiers too few.' }, // Plutarch, Lucullus 27
      { from: -20, text: 'Now it lies between Rome and Parthia, and each side wants its own man on the throne.' },
    ],
  },

  caucasus: {
    id: 'caucasus', name: 'Iberia', people: 'the Iberians of the Caucasus', kind: 'kingdom', title: 'king', from: -227,
    // The Iberians of the upper Cyrus under the Caucasus (Strabo 11.3), in touch with Rome from Pompey's war of 65 BC.
    // Their people is "the Iberians of the Caucasus", never bare "the Iberians": Spain's peoples are "the Iberians" in
    // the same years (iberians, data/powersWest.ts, 218–19 BC), and a line must say whose envoys came (R515).
    // The id is the old one, kept so that old saves load: until Round 508 this power was Iberia and Albania together,
    // and Albania, east of it down to the Caspian Sea, is now a power of its own (albania, below).
    capital: { name: 'Harmozica', lon: 44.72, lat: 41.84 },
    // Only the kings the sources name and date. Pompey fought Artoces of Iberia in 65 BC (Dio 37.1–2; Plutarch, Pompey
    // 34); Canidius beat Pharnabazus of Iberia in 36 BC (Dio 49.24.1); Pharasmanes I of Iberia is in Tacitus from AD 35
    // to 60 (Annals 6.32–35, 12.44–48, 13.37, 14.26); Pharasmanes II under Hadrian and Antoninus (Historia Augusta,
    // Hadrian 13.9, 17.11–12, Antoninus 9.6; Dio 69.15.1). Mithridates from Vespasian's inscription at Harmozica (ILS
    // 8795); Mirian at the traditional dates of the Georgian chronicles, whose conversion Rufinus tells without naming
    // him (Church History 10.11); Sauromaces and Aspacures in Ammianus (27.12.4, 27.12.16–17). Oroeses, whom Pompey
    // fought in 66 and 65 BC, was the Albanians' king, and Zober, whom Canidius beat with Pharnabazus at his side, the
    // next Albanian king named (albania, below).
    rulers: [
      { name: 'Artoces', from: -65, to: -65, note: 'king of the Iberians, who fled before Pompey across the river Cyrus and gave his children as hostages (Dio 37.1–2; Plutarch, Pompey 34)' },
      { name: 'Pharnabazus', from: -36, to: -36, note: 'king of the Iberians, beaten by Antony\'s general Canidius and made to march with him against the Albanians (Dio 49.24.1)' },
      { name: 'Pharasmanes I', from: 35, to: 60, note: 'king of the Iberians, who won Armenia for his brother at Tiberius\' bidding and beat the Parthians (Tacitus, Annals 6.32–35), and later put his own son Radamistus to death to prove his loyalty to Rome (Tacitus, Annals 13.37)' },
      { name: 'Mithridates', from: 75, to: 75, note: 'son of Pharasmanes, "friend of Caesar and friend of the Romans", whose walls at Harmozica Vespasian\'s soldiers built for him in AD 75 (ILS 8795)' },
      { name: 'Pharasmanes II', from: 116, to: 140, note: 'king of the Iberians, who would not come when Hadrian called the kings of the East to him and sent cloaks of gold instead (Historia Augusta, Hadrian 13.9, 17.11–12), was said to have let the Alans through the Caucasus in AD 135 (Dio 69.15.1), and came to Rome under Antoninus with more deference than he had shown Hadrian (Historia Augusta, Antoninus 9.6)' },
      { name: 'Mirian', from: 284, to: 360, note: 'king of the Iberians, named Mirian in his people\'s own chronicles, whom a captive Christian woman brought to the faith with his queen; he sent to Constantine for priests (Rufinus, Church History 10.11; Socrates, Church History 1.20)' },
      { name: 'Sauromaces', from: 361, to: 378, note: 'Rome\'s king of the Iberians, whom Shapur drove out; Valens\' general Terentius brought him back with twelve legions, and the kingdom was split along the river Cyrus with Shapur\'s man Aspacures (Ammianus 27.12.4, 27.12.16–17)' },
    ],
    // Pompey's war with Artoces in the spring of 65 BC and the hostages (Dio 37.1–2; Plutarch, Pompey 34); Canidius 36 BC
    // (Dio 49.24.1); Pharasmanes for Tiberius AD 35 (Tacitus, Annals 6.32–35); Vespasian walled Harmozica for King
    // Mithridates, "friend of Caesar and of the Romans", in AD 75 (ILS 8795); the peace of Nisibis gave Rome the crowning
    // of Iberia's king (Peter the Patrician, fragment 14); after Jovian's peace Shapur drove out Rome's king Sauromaces
    // (Ammianus 27.12.4).
    footing: [[-227, 'neutral'], [-65, 'war'], [-64, 'client'], [-36, 'war'], [-35, 'client'], [35, 'ally'], [75, 'friend'], [298, 'client'], [363, 'wary']],
    strength: [[-227, 20], [-218, 20], [-66, 30], [-64, 20], [35, 35], [135, 35], [298, 25], [363, 20]],
    // No province of the game reaches the Caucasus.
    borders: [],
    // Armazi, the chief god of the Iberians in their own chronicles (the Conversion of Kartli), whose name the royal
    // fortress bears (Armaztsikhe, the Greeks' Harmozica: Strabo 11.3.5); the four orders of the Iberians, the second
    // the priests, who also settle the quarrels with their neighbours (Strabo 11.3.6).
    gods: 'gods of their own, above all Armazi, whose name the royal fortress of Harmozica bears; an order of priests keeps the worship and settles the quarrels with their neighbours',
    goods: ['gold washed down the mountain streams and caught in fleeces', 'horses'], // Strabo 11.2.19
    // Strabo 11.3.3: the plain is farmed by a peaceable people; the mountains are held by warriors who live like the
    // Scythians and Sarmatians, their neighbours and kin, and at need they muster many tens of thousands from their own
    // people and from those neighbours.
    army: 'peaceable farmers of the plain, and warriors of the mountains who live like the Scythians and Sarmatians, their neighbours and kin; at need they muster many tens of thousands, from their own people and from those neighbours',
    // Strabo 11.3.1 (towns, tiled roofs, market places and public buildings of skilled work), 11.3.5 (the passes from
    // the nomads of the north, which a few men can hold) and 11.3.6 (the four orders: the royal kin, the priests, the
    // soldiers and farmers, and the common people, who are the king's slaves).
    sketch: 'A kingdom of farmers and towns on the upper Cyrus, beyond Armenia under the snows of the Caucasus. Its towns have tiled roofs, market places and buildings of skilled work, and it holds the passes the horsemen of the north must take. Its people are ranked in four orders: the royal kin, the priests, the soldiers and farmers, and the king\'s bondsmen.',
    lore: [
      // Plutarch, Pompey 34; Dio 37.1–2 (Artoces' children as hostages); Strabo 11.3.5 (the passes)
      { from: -65, text: 'Pompey beat them in 65 BC and took their king\'s children as hostages, and Rome courts their kings still, to keep the mountain passes shut against the horsemen of the north.' },
      { from: 330, text: 'The Iberian king and queen have taken up the faith of Christ, taught by a captive woman, and sent to Constantine for priests.' }, // Rufinus, Church History 10.11
    ],
  },

  albania: {
    id: 'albania', name: 'Albania', people: 'the Albanians', kind: 'kingdom', title: 'king', from: -227,
    // Herdsmen of the lower Cyrus between Iberia and the Caspian Sea, with the Caucasus above them (Strabo 11.4.1–2): a
    // kingdom of its own beside Iberia (Round 508; until then the two shared the power caucasus, above). It outlasts the
    // game's years, under the Persian kings from the third century.
    // Cabalaca, the capital (Pliny, Natural History 6.29), at Qabala in the hills north of the Cyrus.
    capital: { name: 'Cabalaca', lon: 47.85, lat: 40.98 },
    // Only the kings the sources name and date: Oroeses in Pompey's war, who attacked in the Saturnalia of 66 BC (Dio
    // 36.54.1–2; Plutarch, Pompey 34.1–3) and was beaten by the Abas in 65 BC, where his brother Cosis fell to Pompey's
    // own spear (Plutarch, Pompey 35.1–3; Dio 37.3–5); Zober, beaten by Canidius in 36 BC with the Iberian king
    // Pharnabazus marching beside him, and won over (Dio 49.24.1). Augustus' Res Gestae (31) and Ammianus (18.6.22,
    // 19.2.3) speak of a king of the Albanians without his name.
    rulers: [
      { name: 'Oroeses', from: -66, to: -65, note: 'king of the Albanians, who fell on the Roman winter camps in the Saturnalia and was beaten off, and was beaten again by the river Abas, where his brother Cosis died on Pompey\'s own spear' },
      { name: 'Zober', from: -36, to: -36, note: 'king of the Albanians, beaten by Antony\'s general Canidius, who brought the Iberian king Pharnabazus with him, and won over to Rome' },
    ],
    // At war with Pompey from the Saturnalia of 66 BC to the battle by the Abas in 65, then at peace (Dio 36.54, 37.3–5;
    // Plutarch, Pompey 34–36); beaten by Canidius and won over, 36 BC (Dio 49.24.1); their king sought Augustus'
    // friendship by envoys (Res Gestae 31; data/foreignNews.ts albania_augustus); with Pharasmanes of Iberia against the
    // Parthians, AD 35, paid by Vitellius (Tacitus, Annals 6.33; Josephus, Antiquities 18.97); Trajan gave them a king,
    // AD 114 (Eutropius 8.3.1); Hadrian kept their kings friendly with gifts, though they would not come to him
    // (Historia Augusta, Hadrian 21.13); under the Persians, whose King of Kings Shapur counts Albania among his lands in
    // his inscription at Naqsh-i Rustam (Res Gestae Divi Saporis): the game dates it with Armenia's fall to him, about
    // 252 (Zonaras 12.21; armenia, above); their king and his men with Shapur II at Amida, AD 359 (Ammianus 18.6.22,
    // 19.2.3), until Jovian's peace of 363 (Ammianus 25.7).
    footing: [[-227, 'neutral'], [-66, 'war'], [-64, 'friend'], [-36, 'war'], [-35, 'friend'], [35, 'ally'], [37, 'friend'], [114, 'client'], [117, 'friend'], [252, 'wary'], [359, 'war'], [364, 'wary']],
    // A larger levy than the Iberians': sixty thousand foot and twenty-two thousand horse, the force they risked against
    // Pompey (Strabo 11.4.5); broken by the Abas (Plutarch, Pompey 35) and by Canidius (Dio 49.24.1); the Alans laid
    // Albania waste in AD 135 (Dio 69.15.1); a vassal of the Persians, whose king rode with Shapur II to Amida (Ammianus
    // 18.6.22, 19.2.3).
    strength: [[-227, 20], [-218, 20], [-66, 35], [-64, 20], [-36, 20], [-35, 15], [35, 25], [134, 25], [135, 15], [160, 20], [252, 25], [359, 30]],
    // No province of the game reaches the Caspian.
    borders: [],
    // Strabo 11.4.7: they worship the Sun, Zeus and the Moon, the Moon above all, whose temple is near Iberia; her priest
    // is the most honoured man after the king and rules the sacred land, wide and full of people, and the temple slaves,
    // many of whom fall into a god-sent frenzy and prophesy.
    gods: 'the Sun, Zeus and above all the Moon, whose temple stands near Iberia; her priest ranks next to the king and rules the temple\'s wide lands and its slaves, some of whom prophesy in a holy frenzy',
    // Strabo 11.4.3 (vines that are never dug and are pruned only every fifth year; rich plains and pastures); Pliny,
    // Natural History 8.149–150 (the great hound a king of the Albanians gave Alexander)
    goods: ['wine from vines they prune only once in five years', 'hounds of a great breed', 'horses and cattle from the plains'],
    // Strabo 11.4.5: javelins and bows, breastplates, long shields and helmets of the hides of wild beasts like the
    // Iberians', and a larger army than theirs, sixty thousand foot and twenty-two thousand horse.
    army: 'a larger levy than the Iberians can raise, up to sixty thousand foot and twenty-two thousand horse, with javelins and bows, breastplates, long shields and helmets of beast hide',
    // Strabo 11.4.1 (shepherds, between Iberia and the Caspian, the Caucasus above them), 11.4.3 (plains better watered
    // than Babylonia or Egypt), 11.4.4 (no coined money, no number above a hundred, trade by barter), 11.4.6 (twenty-six
    // tongues; one king over all, where once each tongue had its own).
    sketch: 'Herdsmen of the plains on the lower Cyrus, between Iberia and the Caspian Sea, with the Caucasus to the north. They speak twenty-six tongues and once had a king for each, but one king rules them all now. They use no coin, trade by barter and count no higher than a hundred, and their plains are better watered than Babylonia or Egypt.',
    lore: [
      // Plutarch, Pompey 35.1–36.1 (the Abas; Cosis; turned back three days short of the Caspian by the snakes); Dio 37.3–5
      { from: -65, text: 'Pompey beat them by the river Abas in 65 BC and killed the king\'s brother Cosis with his own spear. Then he marched for the Caspian Sea, and turned back three days short of it for fear of the snakes.' },
      // the rock inscription at Boyukdash in Gobustan, south of Baku (AE 1951, 263): Lucius Julius Maximus, centurion of
      // the Twelfth Legion Fulminata, under Domitian, whose title Germanicus dates it to AD 84–96. The year is not
      // known, so the line comes in 90.
      { from: 90, text: 'A centurion of the Twelfth Legion, the Thunderbolt, has cut his name and Caesar\'s into a rock near the Caspian shore.' },
      // Dio 69.15.1
      { from: 135, text: 'In AD 135 the Alans came south through the Caucasus and laid Albania waste, and Media after it.' },
      // Res Gestae Divi Saporis (Shapur's inscription at Naqsh-i Rustam, which lists Albania among his lands); dated with
      // Armenia's fall, as the footing. No king is named, so the line stays true under Shapur's heirs.
      { from: 252, text: 'They answer to the Persian King of Kings now, and Albania is counted among his lands.' },
      // Ammianus 18.6.22, 19.2.3
      { from: 359, text: 'Their king rode with Shapur to the siege of Amida in AD 359, and the Albanians took their place in the ring around its walls.' },
    ],
  },

  bosporus: {
    id: 'bosporus', name: 'the Bosporan Kingdom', people: 'the Bosporans', kind: 'kingdom', title: 'king', from: -63,
    // A Greek kingdom since the fifth century BC, part of Mithridates' realm from about 110 BC; Pompey gave it to Pharnaces
    // in 63 BC (Appian, Mithridatic Wars 113). It outlasts the game's years as Rome's client.
    capital: { name: 'Panticapaeum', lon: 36.47, lat: 45.35 },
    // Reigns: Appian, Mithridatic Wars 110–113; Dio 42.46–48, 54.24, 60.8; Strabo 11.2.11; Lucian, Long Lives 17;
    // Tacitus, Annals 12.15–21; the later Tiberii Julii from their dated coins and inscriptions.
    rulers: [
      { name: 'Pharnaces II', from: -63, to: -47, late: true, note: 'Mithridates\' son, who turned his father\'s army against him and was given the Bosporus by Pompey (Appian, Mithridatic Wars 110–113); he seized Pontus while Rome fought itself and was beaten by Caesar at Zela four hours after Caesar first saw him (Suetonius, Julius 35)' },
      { name: 'Asander', from: -46, to: -17, note: 'Pharnaces\' governor, who killed him and married his daughter Dynamis (Dio 42.46–47); still fighting on horseback at ninety, he starved himself to death at ninety-three (Lucian, Long Lives 17)' },
      { name: 'Dynamis', from: -17, to: -14, queen: true, note: 'Mithridates\' granddaughter, who married the adventurer Scribonius and then, at Agrippa\'s bidding, Polemon (Dio 54.24.4–6)' },
      { name: 'Polemon', from: -14, to: -8, note: 'king of Pontus, given the Bosporus by Agrippa and killed fighting the tribes of the Maeotic lake (Strabo 11.2.11; Dio 54.24.6)' },
      { name: 'Dynamis', from: -8, to: 7, queen: true, note: 'ruling alone, honoured on her inscriptions as a friend of the Romans' },
      { name: 'Aspurgus', from: 14, to: 37, note: 'a friend of the Romans on his inscriptions, whose heirs ruled as Rome\'s client kings under the names Tiberius Julius' },
      { name: 'Mithridates', from: 41, to: 45, died: 68, note: 'made king by Claudius (Dio 60.8.2), who rose against Rome, was beaten by Roman cohorts and surrendered on condition that he not be led in a triumph (Tacitus, Annals 12.15–21)' },
      { name: 'Cotys I', from: 45, to: 68, note: 'his brother, set up by Rome in his place (Tacitus, Annals 12.15, 12.18)' },
      { name: 'Rhescuporis I', from: 68, to: 90 },
      { name: 'Sauromates I', from: 93, to: 123, note: 'whose letters to Trajan passed through the hands of Pliny, governor of Bithynia (Pliny, Letters 10.63–67)' },
      { name: 'Cotys II', from: 123, to: 132, note: 'whose death Arrian reported to Hadrian from the Black Sea coast (Arrian, Voyage round the Black Sea 17)' },
      { name: 'Rhoemetalces', from: 131, to: 153, note: 'whom Antoninus sent home to his kingdom after hearing his quarrel with his guardian (Historia Augusta, Antoninus 9.8)' },
      { name: 'Eupator', from: 154, to: 170, note: 'whose envoys, sailing to Bithynia with the yearly payment, took the writer Lucian aboard after a ship\'s captain had refused to drown him (Lucian, Alexander 57)' },
      { name: 'Sauromates II', from: 174, to: 210 },
      // The third-century kings are known from their dated coins; Rome's writers do not name them.
      { name: 'Rhescuporis', from: 211, to: 226 },
      { name: 'Cotys III', from: 227, to: 234 },
      { name: 'Ininthimeus', from: 235, to: 239 },
      { name: 'Rhescuporis', from: 240, to: 275 },
      { name: 'Teiranes', from: 276, to: 279 },
      { name: 'Thothorses', from: 285, to: 308 },
      { name: 'Rhadamsades', from: 309, to: 322 },
      { name: 'Rhescuporis', from: 323, to: 341, note: 'the last of the kings whose coins are dated' },
    ],
    // Pompey named Pharnaces a friend and ally (Appian, Mithridatic Wars 113); his war with Caesar's legates and Caesar,
    // 48–47 BC (Alexandrian War 34–41, 65–77); Asander a usurper until Rome accepted him (Lucian, Long Lives 17);
    // Agrippa's settlement, 14 BC (Dio 54.24); Mithridates' war, AD 45–49 (Tacitus, Annals 12.15–21).
    footing: [[-63, 'friend'], [-48, 'war'], [-47, 'wary'], [-14, 'client'], [45, 'war'], [49, 'client']],
    strength: [[-63, 35], [-48, 45], [-47, 30], [-14, 30], [45, 25], [100, 30], [200, 30], [300, 20]],
    // No province of the game touches the Black Sea's northern shore.
    borders: [], warName: 'King Pharnaces’ armies',
    gods: 'Aphrodite of Apaturum, the protector of the strait, and the Greek gods of the cities, with Scythian and Sarmatian gods beside them', // Strabo 11.2.10
    goods: ['grain shipped out of Panticapaeum and Theodosia', 'salt fish from the Maeotic lake', 'hides and slaves from the steppe peoples, traded at Tanais'], // Strabo 7.4.6; Strabo 11.2.3
    army: 'Greek infantry from the cities and Sarmatian lancers hired or allied from the steppe, behind the wall Asander built across the isthmus', // Strabo 7.4.6
    sketch: 'A Greek kingdom on both shores of the strait into the Maeotic lake, ruled from Panticapaeum, which ships its grain and salt fish across the Black Sea and lives among Scythians and Sarmatians. Mithridates died here.',
    lore: [
      { from: -47, text: 'His son Pharnaces held it as Rome\'s friend until he went for Pontus and met Caesar at Zela: "I came, I saw, I conquered".' }, // Suetonius, Julius 37
      { from: 258, text: 'In Valerian\'s years the Borani and the Goths crossed the Black Sea in Bosporan ships: Zosimus says the old royal line had failed, and the men who ruled in its place gave the barbarians ships out of fear.' }, // Zosimus 1.31–32
    ],
  },

  judaea: {
    id: 'judaea', name: 'Judaea', people: 'the Jews', kind: 'kingdom', title: 'king', from: -140, to: 44, gaps: [[7, 40]],
    // Free under Simon from 141/140 BC (1 Maccabees 13.41–42, 14.27–49), allied to Rome since 161 BC (1 Maccabees 8);
    // a province under prefects AD 6–41 (Josephus, Antiquities 17.342–355, 18.1–2); Agrippa I died in AD 44 and it
    // became a province again (Josephus, Antiquities 19.343–363).
    capital: { name: 'Jerusalem', lon: 35.23, lat: 31.78 },
    // Reigns: 1 Maccabees 13–16; Josephus, Antiquities 13–19. AD 7–40 it had no king.
    rulers: [
      { name: 'Simon', from: -140, to: -135, title: 'high priest', note: 'the last of the Maccabee brothers, made high priest, general and leader by the people (1 Maccabees 14.41–47)' },
      { name: 'John Hyrcanus', from: -135, to: -104, title: 'high priest', note: 'who conquered Idumaea and made its people take up the Law (Josephus, Antiquities 13.257–258)' },
      { name: 'Aristobulus I', from: -104, to: -103, note: 'the first of them to put on a king\'s diadem (Josephus, Antiquities 13.301)' },
      { name: 'Alexander Jannaeus', from: -103, to: -76, note: 'a warrior high priest at war with his neighbours and his own people, who crucified eight hundred of his enemies (Josephus, Antiquities 13.380)' },
      { name: 'Salome Alexandra', from: -76, to: -67, queen: true, note: 'his widow, who ruled nine years in her own right and kept the peace (Josephus, Antiquities 13.405–432)' },
      { name: 'Aristobulus II', from: -67, to: -63, died: -49, note: 'who fought his brother for the throne until Pompey stormed the Temple and took him to Rome for his triumph (Josephus, Antiquities 14.54–79)' },
      // high priest by Pompey's settlement in 63 BC, without the diadem (Josephus, Antiquities 14.73); ethnarch as well only by
      // Caesar's decree of 47 BC (Antiquities 14.191–195)
      { name: 'Hyrcanus II', from: -63, to: -48, title: 'high priest', note: 'high priest by Pompey\'s grace, without a king\'s diadem, with Antipater the Idumaean as his minister (Josephus, Antiquities 14.73)' },
      { name: 'Hyrcanus II', from: -47, to: -40, died: -30, title: 'high priest and ethnarch', note: 'made ethnarch as well as high priest by Caesar\'s decree of 47 BC, for the men he and Antipater sent to Caesar at Alexandria (Josephus, Antiquities 14.127–139, 14.191–195)' },
      { name: 'Antigonus', from: -40, to: -37, note: 'the last Hasmonean king, put on the throne by the Parthians and beheaded at Antioch on Antony\'s orders (Josephus, Antiquities 15.8–10; Dio 49.22.6)' },
      { name: 'Herod', from: -37, to: -4, note: 'the Idumaean, made king by the Senate on Antony\'s motion in 40 BC (Josephus, Antiquities 14.381–389), who rebuilt the Temple in marble and gold (Josephus, Antiquities 15.380–425)' },
      { name: 'Archelaus', from: -4, to: 6, died: 18, title: 'ethnarch', note: 'Herod\'s son, ethnarch of Judaea, deposed by Augustus and banished to Vienna on the Rhone; Judaea became a province (Josephus, Antiquities 17.342–344)' },
      { name: 'Agrippa I', from: 41, to: 44, note: 'Herod\'s grandson, friend of Gaius and Claudius, who gave him his grandfather\'s kingdom (Josephus, Antiquities 19.274–275); he died suddenly at Caesarea (Josephus, Antiquities 19.343–350)' },
    ],
    // Allies since 161 BC (1 Maccabees 8); Pompey takes the Temple, 63 BC (Josephus, Antiquities 14.54–73; Tacitus,
    // Histories 5.9); Gabinius against Alexander son of Aristobulus, 57–55 BC (Josephus, Antiquities 14.82–102); the
    // Parthians crown Antigonus, 40 BC (Josephus, Antiquities 14.330–369); Herod and Sossius take Jerusalem 39–37 BC
    // (Josephus, Antiquities 14.394–491; Dio 49.22); Varus crushes the risings after Herod's death, 4 BC (Josephus,
    // Antiquities 17.250–298); AD 6–41 governed by Roman prefects; Agrippa I, Rome's client king, AD 41–44.
    footing: [[-140, 'friend'], [-63, 'war'], [-62, 'client'], [-57, 'war'], [-54, 'client'], [-40, 'hostile'], [-39, 'war'], [-37, 'client'], [-4, 'war'], [-3, 'client'],
      [6, 'client'], [41, 'client']],
    // Jannaeus' conquests (Josephus, Antiquities 13.395–397); Herod's kingdom at its widest after 30 BC (Josephus,
    // Antiquities 15.217); a province AD 6–41.
    strength: [[-140, 25], [-104, 35], [-80, 45], [-67, 40], [-63, 25], [-40, 30], [-20, 45], [-4, 40], [6, 20], [41, 40], [44, 35]],
    borders: ['syria', 'aegyptus'], warName: 'Jewish rebels',
    gods: 'one God, worshipped without any image in the Temple at Jerusalem; when Pompey went into its innermost shrine he found it empty', // Tacitus, Histories 5.9
    goods: ['balsam, the finest of all scents, which grows only in Judaea', 'dates of Jericho', 'bitumen from the Asphalt Lake'], // Pliny, Natural History 12.111; Pliny, Natural History 13.44; Tacitus, Histories 5.6
    army: 'a citizen levy that fights to the death for its Temple, with hired Greek and Thracian troops; it will not work on its holy seventh day, and Pompey raised his siege mounds on those days unopposed', // Dio 37.16
    sketch: 'A small and stubborn temple-state in the hills behind the coast of Syria, freed from the Seleucid kings by the Maccabee brothers and a friend of Rome since their day. Its people worship one God without an image, keep every seventh day holy and will die rather than see their Temple defiled.', // 1 Maccabees 8
  },

  nabataeans: {
    id: 'nabataeans', name: 'the Nabataeans', people: 'the Nabataeans', kind: 'kingdom', title: 'king', from: -227, to: 106,
    // Traders of the desert since before Alexander (Diodorus 19.94–100); when Rabbel II died, Cornelius Palma made the
    // kingdom the province of Arabia in AD 106 (Dio 68.14.5).
    capital: { name: 'Petra', lon: 35.44, lat: 30.33 },
    // Reigns: Josephus, Antiquities 13.375–392, 14.14–33, 14.80–81, 16.294–355, 18.109–125; Jewish War 3.68; Strabo
    // 16.4.21–26; their own dated inscriptions and coins. The kings before Obodas I are not safely dated.
    rulers: [
      // "Aretas, the ruler of the Arabs", 169/168 BC (2 Maccabees 5.8)
      { name: 'Aretas I', from: -169, to: -168, note: 'the first king of the Nabataeans known by name, the ruler of the Arabs with whom the fallen high priest Jason found no safety (2 Maccabees 5.8)' },
      // Gaza trusted in his help against Alexander Jannaeus, about 96 BC (Josephus, Jewish Antiquities 13.360)
      { name: 'Aretas II', from: -100, to: -97, note: 'an Arab king of great renown in his day, whose promise of help kept Gaza fighting Alexander Jannaeus, though the help never came (Josephus, Jewish Antiquities 13.360)' },
      { name: 'Obodas I', from: -96, to: -87, note: 'who ambushed Alexander Jannaeus among the hills of Gaulanitis (Josephus, Antiquities 13.375)' },
      { name: 'Aretas III', from: -87, to: -62, note: 'Philhellene on his coins, who held Damascus and besieged Jerusalem until Pompey\'s legate Scaurus ordered him off; Scaurus marched on Petra and took three hundred talents to leave (Josephus, Antiquities 14.29–33, 14.80–81)' },
      { name: 'Malichus I', from: -59, to: -30, note: 'from whom Antony took land to give to Cleopatra (Plutarch, Antony 36)' },
      { name: 'Obodas III', from: -30, to: -9, note: 'whose minister Syllaeus led Aelius Gallus\' army astray in Arabia (Strabo 16.4.23–24)' },
      { name: 'Aretas IV', from: -9, to: 40, note: 'who took the throne without asking Augustus first (Josephus, Antiquities 16.294–299), and routed Herod Antipas for putting away his daughter; Tiberius ordered war on him, but died before it began (Josephus, Antiquities 18.109–125)' },
      { name: 'Malichus II', from: 40, to: 70, note: 'who sent a thousand horse and five thousand foot to Vespasian against the Jews (Josephus, Jewish War 3.68)' },
      { name: 'Rabbel II', from: 70, to: 106, note: 'the last king; when he died, Trajan\'s legate Cornelius Palma made the kingdom the province of Arabia (Dio 68.14.5)' },
    ],
    // Aretas besieges Jerusalem until Scaurus orders him off, 65 BC (Josephus, Antiquities 14.29–33); Scaurus marches on
    // Petra, 62 BC (Antiquities 14.80–81); Gabinius beats them, 55 BC (Antiquities 14.103); Aretas IV crowned without
    // leave, then accepted (Antiquities 16.294–299, 16.353–355); war ordered in AD 36, dropped at Tiberius' death in 37
    // (Antiquities 18.115–125); Malichus II's troops with Vespasian, AD 67 (Jewish War 3.68).
    footing: [[-227, 'neutral'], [-65, 'hostile'], [-62, 'war'], [-61, 'client'], [-55, 'war'], [-54, 'client'], [-9, 'wary'], [-7, 'client'], [36, 'hostile'], [37, 'client'],
      [67, 'ally']],
    // Aretas III held Damascus from about 85 BC (Josephus, Antiquities 13.392).
    strength: [[-227, 20], [-218, 20], [-100, 30], [-85, 45], [-62, 40], [-30, 40], [0, 45], [40, 45], [106, 35]],
    borders: ['syria', 'aegyptus'], warName: 'Arab sheikhs',
    gods: 'Dusares, lord of the mountain, worshipped as an uncut stone, and the Sun, to whom they build altars on the roofs of their houses', // Strabo 16.4.26
    goods: ['frankincense and myrrh carried up from Arabia Felix by their camel trains', 'Indian goods landed at their port of Leuce Come and carried by camel to Petra'], // Strabo 16.4.24; Strabo 16.4.23–24
    army: 'camel riders and light horsemen who keep their cisterns secret and vanish into the desert when attacked', // Diodorus 19.94
    sketch: 'The Nabataeans grew rich carrying the incense of Arabia Felix to the sea, and keep their capital at Petra, a city cut into the rock inside a ring of cliffs. Their king is so much a man of the people that he waits on his guests himself and answers to the assembly for how he rules.', // Strabo 16.4.26
  },

  arabia_felix: {
    id: 'arabia_felix', name: 'Arabia Felix', people: 'the Sabaeans', kind: 'kingdom', title: 'king', from: -227,
    // The incense kingdoms of the south (Strabo 16.4.2–4, 16.4.19). Two kings are dated: Ilasarus, whose land Aelius
    // Gallus reached in 25 BC (Strabo 16.4.24), and Charibael, king at Saphar when the Periplus was written (23).
    capital: { name: 'Mariba', lon: 45.33, lat: 15.43 },
    // Mariba of the Sabaeans, until the kings of the Homerites and Sabaeans sat at Saphar (Periplus of the Erythraean
    // Sea 23, written about AD 50)
    seats: [[-227, 'Mariba', 45.33, 15.43], [50, 'Saphar', 44.4, 14.2]],
    rulers: [
      { name: 'Ilasarus', from: -26, to: -25, note: 'the king whose land Aelius Gallus\' army reached; Gallus besieged his city Marsiaba for six days and turned back for want of water (Strabo 16.4.24)' },
      // "Charibael, lawful king of two peoples, the Homerites and the Sabaeans", at Saphar, a friend of the emperors
      // through constant embassies and gifts (Periplus of the Erythraean Sea 23, about AD 50); how long he reigned is not
      // known
      { name: 'Charibael', from: 50, to: 60, note: 'lawful king of two peoples, the Homerites and the Sabaeans, who kept the emperors\' friendship with constant embassies and gifts (Periplus of the Erythraean Sea 23)' },
    ],
    // Aelius Gallus' expedition, 26–25 BC (Strabo 16.4.22–24; Res Gestae 26: "to the town of Mariba"); the Periplus
    // (23) calls the king of the Homerites and Sabaeans a friend of the emperors through constant embassies (about AD 50).
    footing: [[-227, 'neutral'], [-26, 'war'], [-24, 'neutral'], [50, 'friend']],
    strength: [[-227, 40], [-218, 40], [-25, 40], [100, 40], [300, 35]],
    // Across the Red Sea, far from Egypt: no border.
    borders: [],
    gods: 'the moon god Almaqah, lord of the great temple outside Mariba, and the gods of the incense roads',
    goods: ['frankincense, gathered by a few thousand families who keep themselves pure while they harvest it', 'myrrh', 'cinnamon and cassia, brought over the sea and sold with tall tales of where they grow'], // Pliny, Natural History 12.54; Pliny, Natural History 12.66; Pliny, Natural History 12.85–87
    army: 'tribesmen with slings, spears, swords and bows, who lost ten thousand dead to two Romans in their one battle with Gallus and let thirst and sickness beat him for them', // Strabo 16.4.24
    sketch: 'The incense lands at the far south of Arabia, where the Sabaeans grow rich on frankincense and myrrh and fill their houses with gold, silver and ivory.', // Strabo 16.4.19
    lore: [
      { from: -24, text: 'Aelius Gallus marched in with some ten thousand men to win its wealth; his Nabataean guide led him astray, and after six months on the road he turned back from its walls for want of water.' }, // Strabo 16.4.22–24
    ],
  },

  kush: {
    id: 'kush', name: 'Meroë', people: 'the Aethiopians', kind: 'kingdom', title: 'king', from: -227,
    // The kingdom of Kush beyond the cataracts, ruled from Meroë (Strabo 17.1.2–3; Diodorus 3.2–7).
    capital: { name: 'Meroë', lon: 33.75, lat: 16.94 },
    // Only the queen of the war with Petronius is dated safely; Strabo calls her Candace, the title of Meroë's queens,
    // and her own inscriptions name her Amanirenas.
    rulers: [
      { name: 'Amanirenas', from: -25, to: -21, queen: true, note: 'the one-eyed Candace, "a masculine sort of woman" (Strabo 17.1.54), whose army took Syene and threw down the statues of Caesar; her envoys went to Samos and won an end of the tribute' },
    ],
    // They attacked Syene and Elephantine in 25 BC; Petronius drove them back to Napata; their envoys made peace at
    // Samos in 21/20 BC and the tribute was remitted (Strabo 17.1.54; Res Gestae 26; Dio 54.5.4–6). Nero's explorers
    // had the king's help in AD 61–63 (Seneca, Natural Questions 6.8.3–4).
    footing: [[-227, 'neutral'], [-25, 'war'], [-20, 'friend']],
    strength: [[-227, 40], [-218, 40], [-25, 45], [-21, 35], [100, 40], [250, 30], [330, 20]],
    borders: ['aegyptus'],
    gods: 'Amun, whose priests once sent the kings word to die, until King Ergamenes went into their sanctuary with soldiers and killed them, and the lion-headed war god Apedemak', // Diodorus 3.6
    goods: ['ivory and ebony', 'gold', 'wild beasts for the games'], // Pliny, Natural History 12.17–20
    army: 'archers famous since the pharaohs, and in Petronius\' war a host with big oxhide shields, axes, pikes and swords', // Strabo 17.1.54
    sketch: 'The kingdom of the Aethiopians beyond the cataracts of the Nile, ruled from Meroë by kings and by queens who bear the title Candace, rich in gold, ebony, ivory and war elephants.',
    lore: [
      { from: -20, text: 'When Rome took Egypt their army came down the river, sacked Syene and threw down Caesar\'s statues; Petronius drove them back to Napata, and their queen\'s envoys won peace and an end of the tribute at Samos.' }, // Strabo 17.1.54
    ],
  },

  cretans: {
    id: 'cretans', name: 'Crete', people: 'the Cretans', kind: 'league', title: 'general', from: -227, to: -67,
    // Free cities, often at war with one another; Metellus conquered the island 69–67 BC (Livy, Periochae 98–100;
    // Velleius 2.34; Dio 36.17a–19).
    capital: { name: 'Cnossus', lon: 25.16, lat: 35.3 },
    // The cities had no king; Lasthenes led them in the last war (Dio 36.19; Velleius 2.34; Diodorus 40.1).
    rulers: [
      { name: 'Lasthenes', from: -69, to: -67, livedOn: true, note: 'the Cnossian who led the Cretans against Metellus, and whom Pompey tried to spare from walking in Metellus\' triumph (Dio 36.17a–19; Velleius 2.34)' },
    ],
    // Q. Fabius Labeo made them free their Roman and Italian captives in 189 BC (Livy 37.60); they sided with Mithridates
    // and the pirates, and M. Antonius was beaten off Crete about 72 BC; the Senate demanded hostages, ships and their
    // leaders (Diodorus 40.1; Livy, Periochae 97); Metellus' war, 69–67 BC.
    footing: [[-227, 'neutral'], [-189, 'wary'], [-74, 'hostile'], [-72, 'war'], [-70, 'hostile'], [-69, 'war']],
    strength: [[-227, 30], [-218, 30], [-100, 30], [-74, 35], [-69, 30], [-67, 10]],
    // Across the sea from Achaea (governed from Macedonia after 146 BC) and the coasts of Asia, which its ships raid.
    borders: ['macedonia', 'asia'],
    gods: 'Zeus, whom they say was born in a Cretan cave, and whose tomb they show, so that other Greeks call all Cretans liars (Callimachus, Hymn to Zeus 8–9)',
    goods: ['archers for hire, the best in the Greek world', 'dittany, the herb that draws out arrows', 'sweet raisin wine'], // Pliny, Natural History 25.92; Pliny, Natural History 14.81
    army: 'archers and light troops, unbeatable at ambushes, raids and night attacks but poor in a pitched battle, and fast ships that serve any pirate who pays', // Polybius 4.8.11
    sketch: 'A hundred cities on one long mountain island, forever at war with one another and united only against strangers. They hire out the best archers in the world, shelter the pirates of the Aegean, and say that Zeus was born in one of their caves.',
  },

  palmyra: {
    id: 'palmyra', name: 'Palmyra', people: 'the Palmyrenes', kind: 'city', title: 'king', from: 260, to: 273,
    // Odaenathus held the East after Valerian's capture in 260 (Historia Augusta, Gallienus 10; Zosimus 1.39); Aurelian
    // took Palmyra in 272 and sacked it when it rose again in 273 (Zosimus 1.50–61; Historia Augusta, Aurelian 22–31).
    capital: { name: 'Palmyra', lon: 38.27, lat: 34.55 },
    rulers: [
      { name: 'Odaenathus', from: 260, to: 267, note: 'the lord of Palmyra who chased Shapur back over the Euphrates after Valerian\'s capture, called himself King of Kings and was made commander of all the East; murdered with his eldest son (Historia Augusta, Gallienus 10, 13; Thirty Pretenders 15; Zosimus 1.39)' },
      { name: 'Zenobia', from: 267, to: 272, livedOn: true, queen: true, note: 'his widow, ruling for her son Vaballathus, who took Egypt and Asia as far as Ancyra and called herself Augusta, until Aurelian took her and led her in his triumph in golden chains (Zosimus 1.44–59; Historia Augusta, Thirty Pretenders 30)' },
      { name: 'Antiochus', from: 273, to: 273, livedOn: true, note: 'a kinsman of Zenobia whom the Palmyrenes made king when they rose again; Aurelian sacked the city and let him go as not worth punishing (Zosimus 1.60–61)' },
    ],
    // Odaenathus fights Persia for Rome from 260 (Historia Augusta, Gallienus 10; Zosimus 1.39); Zenobia seizes Egypt in
    // 270 (Zosimus 1.44); Aurelian's war 272 (Zosimus 1.50–56) and the second rising 273 (Zosimus 1.60–61).
    footing: [[260, 'ally'], [267, 'friend'], [270, 'hostile'], [272, 'war']],
    strength: [[260, 50], [263, 65], [267, 60], [271, 75], [272, 40], [273, 10]],
    borders: ['syria', 'aegyptus', 'cilicia'], warName: 'the Palmyrenes',
    gods: 'Bel, lord of the great temple at the heart of the city, with the sun god Yarhibol, the moon god Aglibol and Baalshamin, lord of the heavens',
    goods: ['silk, pepper and pearls carried in by their caravans from the Euphrates and the Gulf', 'perfumed oil and purple wool'],
    army: 'mailed horsemen on armoured horses and mounted archers; Aurelian beat them at Immae by having his cavalry give way until the heavy horse tired in the heat, then turning on them', // Zosimus 1.50
    sketch: 'An oasis city of caravan merchants between the Euphrates and the sea, rich on the trade between Rome and the East. When the Persians took Valerian prisoner, its lord Odaenathus held the East for Rome.', // Pliny, Natural History 5.88
    lore: [
      { from: 270, text: 'His widow Zenobia has taken the East for herself, from Egypt to Ancyra, in the name of her son Vaballathus.' },
      { from: 272, text: 'Aurelian has taken Palmyra, and Zenobia is his prisoner, kept for his triumph.' }, // Zosimus 1.55–56
    ],
  },

  persia: {
    id: 'persia', name: 'Persia', people: 'the Persians', kind: 'empire', title: 'King of Kings', from: 224,
    // Ardashir overthrew Artabanus IV, the last Arsacid, in 224 (Dio 80.3; Herodian 6.2); the Sasanian kings outlast the
    // game's years.
    capital: { name: 'Ctesiphon', lon: 44.58, lat: 33.09 },
    // Reigns: Agathias 4.24–26; Res Gestae Divi Saporis; Ammianus; Bahram III's few months in 293 are left out.
    rulers: [
      { name: 'Ardashir I', from: 224, to: 240, note: 'who overthrew the last Arsacid and claimed everything the Persian kings of old had ruled, as far as the Aegean (Herodian 6.2.2; Dio 80.4.1)' },
      { name: 'Shapur I', from: 240, to: 270, note: 'who saw Gordian\'s army beaten, made Philip pay half a million denarii for peace, and took the emperor Valerian prisoner near Edessa (Res Gestae Divi Saporis)' },
      { name: 'Hormizd I', from: 270, to: 271 },
      { name: 'Bahram I', from: 271, to: 274 },
      { name: 'Bahram II', from: 274, to: 293, note: 'whose capital Carus took in 283 before dying in his tent, struck by lightning, men said (Historia Augusta, Carus 8; Eutropius 9.18)' },
      { name: 'Narseh', from: 293, to: 303, note: 'beaten by Galerius in Armenia in 298, who took his wives and children; he gave up five provinces beyond the Tigris to get them back (Eutropius 9.25; Peter the Patrician, fragments 13–14)' },
      { name: 'Hormizd II', from: 303, to: 309 },
      { name: 'Shapur II', from: 309, to: 379, note: 'crowned, it is said, in his mother\'s womb (Agathias 4.25); he took Amida in 359 (Ammianus 19.1–9), outlasted Julian\'s invasion, and won Nisibis back from Jovian (Ammianus 25.7)' },
      { name: 'Ardashir II', from: 379, to: 383 },
      { name: 'Shapur III', from: 383, to: 388 },
      { name: 'Bahram IV', from: 388, to: 399 },
      { name: 'Yazdegerd I', from: 399, to: 420 },
    ],
    // Ardashir invades Mesopotamia; Severus Alexander's war 231–233 (Herodian 6.2–6; Dio 80.4.1); Ardashir takes Nisibis
    // and Carrhae about 238 (Zonaras 12.18) and the war runs to Gordian's death and Philip's peace in 244 (Res Gestae
    // Divi Saporis); Shapur's second and third campaigns, Antioch and Valerian, 252–260, and Odaenathus' counterstrokes
    // to 263 (Res Gestae Divi Saporis; Zosimus 1.39); Carus 283 (Historia Augusta, Carus 8); Narseh's war 296–298
    // (Lactantius, Deaths of the Persecutors 9; Eutropius 9.24–25) and the peace of Nisibis (Peter the Patrician,
    // fragment 14); Shapur II's wars from 337 and the third siege of Nisibis in 350 (Julian, Orations 1–2); Amida 359
    // and Julian's invasion 363 (Ammianus 19–25); Jovian's peace (Ammianus 25.7); the clash in Armenia in 371 (Ammianus
    // 29.1.1–3); Persian envoys sue for peace at Constantinople, 384 (Orosius 7.34.8).
    footing: [[224, 'wary'], [230, 'war'], [233, 'hostile'], [238, 'war'], [244, 'wary'], [252, 'war'], [264, 'hostile'], [283, 'war'], [284, 'hostile'],
      [296, 'war'], [299, 'wary'], [337, 'war'], [351, 'hostile'], [359, 'war'], [364, 'wary'], [371, 'war'], [372, 'hostile'], [384, 'wary']],
    // Strong under Shapur I (Res Gestae Divi Saporis) and Shapur II (Ammianus 19–25); weakened by Galerius' victory (298).
    strength: [[224, 55], [240, 65], [260, 85], [270, 70], [283, 50], [298, 45], [309, 50], [340, 75], [363, 85], [379, 70], [400, 60]],
    // the Persian frontier ran through Mesopotamia and Syria; Shapur reached Cilicia only by way of Syria (Res Gestae
    // Divi Saporis), as Parthia never touched it (data/powers.ts)
    borders: ['syria'], warName: 'the Persians',
    gods: 'Ohrmazd the Wise Lord and the sacred fires of the magi, whom the house of Sasan made the masters of law and worship throughout the realm', // Agathias 2.26
    // after the peace of 298 it was sold to Rome only at Nisibis (Peter the Patrician, fragment 14)
    goods: ['silk passed west from the Seres and sold at Nisibis', 'pearls from the Gulf', 'pepper and spices from India'],
    army: 'mailed horsemen sheathed in iron plates from head to foot, horse archers, and elephants whose look and smell terrify the legions', // Ammianus 25.1.12–14
    sketch: 'The kings of the house of Sasan threw down the Arsacids and claim everything the Persian kings of old once ruled, as far as the Aegean.', // Herodian 6.2.2
    lore: [
      { from: 260, text: 'They are harder enemies than the Parthians ever were: Shapur sacked Antioch and led the emperor Valerian away as his prisoner (Res Gestae Divi Saporis).' },
    ],
  },

  india: {
    id: 'india', name: 'India', people: 'the Indians', kind: 'kingdom', title: 'king', from: -227,
    // Embassies from Indian kings came to Augustus at Tarraco in 25 BC (Orosius 6.21.19) and at Samos in 20 BC (Dio
    // 54.9.8; Strabo 15.1.4, 15.1.73); "embassies of kings from India were often sent to me" (Res Gestae 31). The trade
    // by sea from Egypt: the Periplus of the Erythraean Sea 49–57; Pliny, Natural History 6.101–106.
    capital: { name: 'Modura', lon: 78.12, lat: 9.93 },
    // Pliny (Natural History 6.105) names Pandion as king at Modura; Strabo gives Pandion, or Porus, as the king who sent
    // the embassy of 20 BC (Strabo 15.1.4, 15.1.73).
    rulers: [
      { name: 'Pandion', from: -20, to: -20, note: 'the king (some said Porus) whose envoys reached Samos in 20 BC with a letter in Greek, tigers, and an armless boy who did everything with his feet (Strabo 15.1.4, 15.1.73; Dio 54.9.8)' },
    ],
    footing: [[-227, 'neutral'], [-25, 'friend']],
    strength: [[-227, 50], [-218, 50]],
    // Reached only by sea: no border.
    borders: [],
    gods: 'many gods, and naked holy men who despise pain and death; one who came with the envoys burned himself alive at Athens', // Strabo 15.1.73
    goods: ['pepper, shipped from Muziris', 'pearls', 'ivory', 'fine cotton cloth', 'beryls and other gems'], // Pliny, Natural History 6.104; Periplus 56; Periplus 56
    army: 'kings who go to war with elephants, chariots and archers whose cane bows stand as tall as the man', // Arrian, Indica 16
    sketch: 'The far land of pepper, pearls, ivory and holy men beyond Arabia, ruled by more kings than any Greek has counted, whose goods come west by sea to Egypt and by caravan to Syria.',
    lore: [
      { from: -118, text: 'Ships now cross the open sea to it from the Red Sea ports of Egypt on the summer wind the sailors call Hippalus.' }, // Periplus 57; Pliny, Natural History 6.104
      { from: -20, text: 'Its kings send embassies to Rome such as no Roman general had ever received.' }, // Res Gestae 31
      { from: 77, text: 'Pliny reckons that India drains fifty million sesterces a year from the Roman world.' }, // Natural History 6.101
    ],
  },
};
