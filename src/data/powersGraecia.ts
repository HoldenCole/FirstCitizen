// The Greek world on the map (Round 471): the free Greek cities and leagues Rome dealt with as powers of their own,
// from the Phocaean colony at the mouth of the Rhone to the island republic off Caria. Merged into POWER_DEFS in
// data/powers.ts; the map paints each in its colour (data/mapRegions.ts), the World tab gives each a card, and
// engine/graecia.ts opens each one door for the player.
// A league's general served a year from one autumn (the Aetolians, at the Thermika) or one assembly (the Achaeans) to
// the next: each is listed under the year in which most of his term fell, and a year whose general no source names is
// left empty, so that the council speaks for the league that year (ui/world.tsx).
import type { PowerDef } from './powers';

export const GREEK_POWERS: Record<string, PowerDef> = {
  massilia: {
    id: 'massilia', name: 'Massilia', people: 'the Massiliots', kind: 'city', title: 'magistrate', from: -227, to: -49,
    // Rome's friend since Tarquinius Priscus, by a treaty "on equal terms" (Justin 43.3.4, 43.5.3); Caesar took the
    // city after a siege of six months in 49 BC and left it its name of freedom and little else: its arms, ships and
    // treasure surrendered, its lands cut down (Caesar, Civil War 2.22; Dio 41.25; Strabo 4.1.5).
    capital: { name: 'Massilia', lon: 5.37, lat: 43.3 },
    // no kings: a council of six hundred timouchoi who sit for life, fifteen of them presiding and three of the fifteen
    // holding the chief power (Strabo 4.1.5), so no one man's name stands for the city in any year
    rulers: [],
    // the friend of every Roman war against Carthage and the Gauls (Polybius 3.95; Livy 21.20, 21.26); it shut its gates
    // to Caesar in April 49 BC and took Domitius in (Caesar, Civil War 1.34–36)
    footing: [[-227, 'ally'], [-49, 'hostile']],
    strength: [[-227, 30], [-218, 30], [-125, 25], [-60, 25], [-49, 20]],
    // its land runs into the Roman province of Transalpine Gaul, Roman from 121 BC (data/world.ts)
    borders: ['gallia_transalpina'],
    // the Ephesium and the Delphinium on the headland (Strabo 4.1.4)
    gods: 'Artemis of Ephesus, whose image the founders brought with them from Ionia, and Apollo of Delphi',
    goods: ['wine and oil from the stony hills behind the city', 'tin from Britain, carried overland across Gaul on horseback', 'red coral from the Stoechades islands'], // Strabo 4.1.5; Diodorus 5.22.4, 5.38.5; Pliny, Natural History 32.21
    army: 'a fleet of fast ships and the walls, engines and stores of a city that has held off every Gallic tribe around it', // Strabo 4.1.5
    sketch: 'A Greek city on the coast of Gaul, founded by seafarers from Phocaea in Ionia and governed by a council of six hundred who sit for life, with its laws posted in public for anyone to read. It has been Rome\'s friend since the days of the kings, and when the Gauls took Rome it sent gold towards the ransom.', // Strabo 4.1.5; Justin 43.5.8–10
    lore: [
      // M. Fulvius Flaccus, sent to help the Massiliots against the Salluvii (Livy, Periochae 60)
      { from: -125, text: 'The Salluvii are raiding the city\'s land, and a Roman consul has come over the Alps with an army to fight them for it.' },
      // C. Sextius Calvinus founded Aquae Sextiae and gave the coast to the Massiliots (Livy, Periochae 61; Strabo 4.1.5)
      { from: -122, text: 'Rome has planted a fort of its own at the hot springs of Aquae Sextiae, a day\'s march inland, and given the coast road back to the Massiliots.' }, // Strabo 4.1.5
      // Marius' victory near Aquae Sextiae, 102 BC (Plutarch, Marius 21.3; Strabo 4.1.8)
      { from: -101, text: 'After Marius destroyed the Teutones near Aquae Sextiae, the Massiliots fenced their vineyards with the bones, and Marius gave them the canal his soldiers had dug at the mouth of the Rhone.', // Plutarch, Marius 21; Strabo 4.1.8
        retold: { war: 'cimbri', chapter: 'aquae', yours: 'After {you} destroyed the Teutones near Aquae Sextiae, the Massiliots fenced their vineyards with the bones, and Marius gave them the canal his soldiers had dug at the mouth of the Rhone.', other: 'The Teutones beat a Roman army near Aquae Sextiae, a day\'s march from the walls of Massilia.' } },
      // Milo in exile at Massilia, 52 BC (Dio 40.54.3)
      { from: -52, text: 'Roman exiles live here at their ease: Milo, condemned for Clodius\' murder, wrote that he was glad of it, since otherwise he would never have eaten the mullets of Massilia.' }, // Dio 40.54.3
    ],
  },

  syracuse: {
    id: 'syracuse', name: 'Syracuse', people: 'the Syracusans', kind: 'city', title: 'king', from: -227, to: -212,
    // Marcellus took the city by storm in the autumn of 212 BC (Livy 25.23–31; Polybius 8.37; Plutarch, Marcellus 18–19)
    capital: { name: 'Syracuse', lon: 15.29, lat: 37.08 },
    rulers: [
      // king for fifty-four years, dead past ninety in 215 BC (Polybius 7.8.4–7; Livy 24.4.1)
      { name: 'Hiero II', from: -269, to: -215, note: 'king since he beat the Mamertines, and Rome\'s friend since the first year of its first war with Carthage (Polybius 1.9, 1.16.9–10, 7.8)' },
      // his grandson, fifteen when he came to the throne; murdered at Leontini after thirteen months (Polybius 7.7;
      // Livy 24.4–7)
      { name: 'Hieronymus', from: -215, to: -214, note: 'Hiero\'s grandson, a boy of fifteen who took to the purple and the diadem his grandfather never wore (Livy 24.5; Polybius 7.7)' },
      // Hippocrates and Epicydes, Syracusans of Carthage sent by Hannibal, were made the city's generals late in 214 BC
      // (Livy 24.6.2, 24.32.9); Epicydes held the city through the siege while his brother fought in the field (Livy 24.35,
      // 25.26)
      { name: 'Epicydes', from: -213, to: -212, livedOn: true, title: 'general', note: 'Hannibal\'s officer, made the city\'s general with his brother Hippocrates (Livy 24.6.2, 24.32.9)' },
    ],
    // Hieronymus treats with Carthage and mocks Rome's envoys (Polybius 7.2–5; Livy 24.6–7); the brothers close the
    // city (Livy 24.29–32); Marcellus' siege by land and sea from 213 BC (Polybius 8.3–7; Livy 24.33–34)
    footing: [[-227, 'ally'], [-215, 'wary'], [-214, 'hostile'], [-213, 'war']],
    strength: [[-227, 35], [-218, 35], [-213, 40], [-212, 15]],
    borders: ['sicilia'],
    // the Olympieum (Livy 24.33.3) and the three days' feast of Artemis (Livy 25.23.14)
    gods: 'Olympian Zeus, whose temple stands outside the walls, Athena, and Artemis, whose festival the city keeps for three days with wine and feasting',
    goods: ['wheat and barley from the king\'s fields, which he sends to Rome\'s armies in time of war', 'the thyme honey of Hybla'], // Polybius 1.18.11; Strabo 6.2.2
    army: 'citizen spearmen and hired soldiers behind the strongest walls in Sicily, with engines that the king\'s kinsman Archimedes built for him', // Plutarch, Marcellus 14.7–9
    sketch: 'The greatest Greek city of the West, five towns within one ring of walls, with two harbours and the island of Ortygia at its heart. Its king Hiero kept faith with Rome through the whole of the first war against Carthage, and his kinsman Archimedes is the wonder of the age.', // Strabo 6.2.4; Plutarch, Marcellus 14
    lore: [
      { from: -215, text: 'Hiero is dead past ninety, and his grandson Hieronymus, a boy of fifteen, rules in his place.' }, // Livy 24.4
      { from: -214, text: 'The young king has sworn a treaty with Carthage and sent Rome\'s envoys home with mockery about Cannae.', // Polybius 7.3; Livy 24.6–7
        retold: { war: 'hannibal', chapter: 'cannae', other: 'The young king has sworn a treaty with Carthage and sent Rome\'s envoys home with mockery.' } },
      { from: -213, text: 'Hieronymus was murdered at Leontini, and Hannibal\'s men Hippocrates and Epicydes hold the city. A Roman army and fleet under Marcellus lie before the walls, and the engines of Archimedes keep them out.' }, // Polybius 8.3–7; Livy 24.32–34
    ],
  },

  aetolians: {
    id: 'aetolians', name: 'the Aetolian League', people: 'the Aetolians', kind: 'league', title: 'general', from: -227, to: -167,
    // after Pydna the Aetolians who had favoured Perseus were butchered, five hundred and fifty of their leading men,
    // with a Roman garrison standing by (Livy 45.28.6–7, 45.31.1–2): what was left was Rome's (Polybius 30.11)
    capital: { name: 'Thermum', lon: 21.66, lat: 38.57 },
    rulers: [
      // elected in the autumn of 219 BC; he sacked Dodona (Polybius 4.67.1–4)
      { name: 'Dorimachus', from: -218, to: -218, note: 'who led the raids that began the war of the allies against Philip, and burned the colonnades of Dodona (Polybius 4.3–6, 4.67)' },
      // general for 218/217 BC (Polybius 5.91.1, 5.96.1)
      { name: 'Agetas', from: -217, to: -217, note: 'who raided Acarnania and Epirus while Philip was in the Peloponnese (Polybius 5.91, 5.96)' },
      // elected after the peace of Naupactus, 217 BC (Polybius 5.107.5); his speech at Naupactus: 5.104
      { name: 'Agelaus', from: -216, to: -216, note: 'of Naupactus, who told the Greeks at the peace to watch the cloud rising in the west (Polybius 5.104)' },
      // general when the treaty with Rome was sworn (Livy 26.24.7)
      { name: 'Scopas', from: -212, to: -211, note: 'who swore the League\'s treaty with Laevinus (Livy 26.24.7)' },
      // general at the Panaetolian council that heard Philip's, Athens' and Rome's envoys (Livy 31.29–32, 31.40.9–41.1)
      { name: 'Damocritus', from: -199, to: -199, note: 'who held the League back from Rome\'s war until Philip was seen to be losing it (Livy 31.32, 31.40–41)' },
      // general at the conference of Nicaea and at Tempe (Polybius 18.1.4, 18.38.7; Livy 32.32.11, 33.12–13)
      { name: 'Phaeneas', from: -197, to: -197, note: 'who spoke for the League at the conferences of Nicaea and Tempe (Polybius 18.1, 18.38)' },
      // general when the League sent envoys to Antiochus (Livy 35.12.4–6)
      { name: 'Thoas', from: -193, to: -193, note: 'who went to Antiochus to tell him all Greece waited for him (Livy 35.12, 35.32)' },
      // general when the League voted to call in Antiochus to free Greece (Livy 35.33.8–11)
      { name: 'Damocritus', from: -192, to: -192, note: 'who told Flamininus he would deliver the League\'s answer on the bank of the Tiber (Livy 35.33.10)' },
      // general when the League gave itself into the consul Glabrio's "faith" (Polybius 20.9–10; Livy 36.27–29)
      { name: 'Phaeneas', from: -191, to: -191, note: 'general in the year of Thermopylae, who went to Glabrio to ask for terms (Polybius 20.9; Livy 36.27)' },
    ],
    // envoys from Postumius after the Illyrian war, 228 BC (Polybius 2.12.4); Laevinus' treaty, 211 BC (Livy 26.24);
    // their separate peace with Philip, 206 BC (Livy 29.12.1; Appian, Macedonian Wars 3); back in Rome's war, 199 BC
    // (Livy 31.40–41); aggrieved at the settlement of 196 BC (Polybius 18.45.6); Thoas' embassy to Antiochus, 193 BC
    // (Livy 35.12); Glabrio's war, 191 BC (Livy 36.15–35); the peace of 189 BC (Polybius 21.32; Livy 38.11)
    footing: [[-227, 'neutral'], [-211, 'ally'], [-206, 'wary'], [-199, 'ally'], [-196, 'wary'], [-193, 'hostile'], [-191, 'war'], [-189, 'client']],
    strength: [[-227, 40], [-218, 40], [-206, 40], [-192, 45], [-189, 20], [-167, 10]],
    // no Roman province touched them while they stood: Macedonia was made one only in 146 BC (data/world.ts)
    borders: [],
    // the Thermika, fair and elections at the autumn equinox (Polybius 5.8.5)
    gods: 'Apollo of Thermum, at whose sanctuary the League meets every autumn to feast, trade and choose its general',
    goods: ['hired soldiers, who serve any king who pays them', 'horses and cattle from the upland pastures'], // Polybius 15.25.16
    army: 'the best horsemen in Greece, and light-armed men who raid by land and sea and fight best in broken country', // Livy 33.7.13
    sketch: 'A league of mountain cantons and towns north of the Gulf of Corinth, whose assembly meets at Thermum to choose a general each autumn. The other Greeks call them brigands, for they claim the right to take spoil from spoil, plundering both sides of any war but their own.', // Polybius 4.3, 18.4–5
    lore: [
      { from: -211, text: 'They have sworn a treaty with Rome against Philip of Macedon: the land and towns taken are to be theirs, the captives and the spoil Rome\'s.' }, // Livy 26.24
      { from: -206, text: 'Left to fight Philip alone, they made a peace of their own with him, and Rome has not forgotten it.' }, // Livy 29.12
      { from: -196, text: 'They fought beside Rome against Philip and claim the victory, and they say the Greeks have not been freed but have only changed masters.' }, // Polybius 18.34, 18.45.6
      { from: -189, text: 'Beaten, they have sworn to uphold the majesty of the Roman people, to have Rome\'s friends and enemies for their own, and to pay five hundred talents.' }, // Polybius 21.32; Livy 38.11
    ],
  },

  achaeans: {
    id: 'achaeans', name: 'the Achaean League', people: 'the Achaeans', kind: 'league', title: 'general', from: -227, to: -146,
    // Mummius beat Diaeus at Leucopetra and razed Corinth in 146 BC, and the leagues of Greece were broken up
    // (Polybius 39.2–5; Pausanias 7.16.7–10)
    capital: { name: 'Aegium', lon: 22.08, lat: 38.25 },
    rulers: [
      { name: 'Aratus', from: -227, to: -227, note: 'Aratus of Sicyon, who took the League from a handful of small towns to the first power in the Peloponnese (Polybius 2.43; Plutarch, Aratus 24)' },
      { name: 'Aratus', from: -224, to: -224, note: 'Aratus of Sicyon, who called in the king of Macedon against Sparta (Polybius 2.52; Plutarch, Aratus 38, 41)' },
      { name: 'Eperatus', from: -218, to: -218, note: 'a weak general whom the troops despised (Polybius 4.82.8, 5.30.1)' },
      { name: 'Aratus', from: -217, to: -217, note: 'Aratus of Sicyon, who made the League what it is and served as its general every other year (Polybius 5.30.7, 5.91; Plutarch, Aratus 24)' },
      // his first generalship and the battle of Mantinea, 207 BC (Polybius 11.9–18; Plutarch, Philopoemen 10)
      { name: 'Philopoemen', from: -207, to: -207, note: 'of Megalopolis, who drilled the League\'s infantry for the close fight with long spears and shields (Polybius 11.9–10; Plutarch, Philopoemen 9)' },
      { name: 'Philopoemen', from: -201, to: -201, note: 'general again against Nabis of Sparta (Polybius 16.36–37)' },
      { name: 'Cycliadas', from: -200, to: -200, note: 'a friend of Philip, who presided at Argos when the king came offering help against Nabis (Livy 31.25.3)' },
      // the vote at Sicyon that took the League over to Rome, 198 BC (Livy 32.19–23)
      { name: 'Aristaenus', from: -198, to: -198, note: 'who argued the League over from Philip to Rome at Sicyon (Livy 32.19–21)' },
      { name: 'Nicostratus', from: -197, to: -197, note: 'who beat Philip\'s garrison of Corinth in the field (Livy 33.14–15)' },
      { name: 'Aristaenus', from: -195, to: -195, note: 'who led the League\'s men in Flamininus\' war on Nabis (Livy 34.24–25)' },
      { name: 'Philopoemen', from: -192, to: -192, note: 'who lost a sea fight to Nabis and then beat him on land (Livy 35.25–30)' },
      { name: 'Diophanes', from: -191, to: -191, note: 'who brought Messene into the League (Livy 36.31)' },
      // he took Sparta and pulled down its walls (Livy 38.30–34; Plutarch, Philopoemen 16)
      { name: 'Philopoemen', from: -188, to: -188, note: 'who took Sparta into the League by force (Livy 38.30–34)' },
      { name: 'Aristaenus', from: -185, to: -185, note: 'who met the Roman envoy Metellus at Argos (Polybius 22.10)' },
      { name: 'Lycortas', from: -184, to: -184, note: 'Philopoemen\'s friend, who answered the Roman Appius Claudius before the League (Livy 39.35–37)' },
      // taken by the Messenians and given poison (Polybius 23.12; Livy 39.49–50; Plutarch, Philopoemen 18–20)
      { name: 'Philopoemen', from: -183, to: -183, died: -183, note: 'general in his old age against the rebel Messenians (Livy 39.49)' },
      { name: 'Lycortas', from: -182, to: -182, note: 'who avenged his friend on Messene (Polybius 23.16)' },
      // home from his embassy to Rome, where he had told the Senate to back its friends in Greece (Polybius 24.8–10)
      { name: 'Callicrates', from: -180, to: -179, note: 'who told the Senate that its friends in Greece would rule if it backed them (Polybius 24.9–10)' },
      { name: 'Xenarchus', from: -174, to: -174, note: 'who put Perseus\' letter before the League (Livy 41.23–24)' },
      // with Polybius as his master of horse (Polybius 28.6.9)
      { name: 'Archon', from: -170, to: -169, note: 'who steered the League between Rome and Perseus (Polybius 28.6–7, 28.12)' },
      // the general of the year whose bribe from Oropus began the last quarrel with Sparta (Pausanias 7.11.7–7.12.2)
      { name: 'Menalcidas', from: -151, to: -151, note: 'a Spartan, general of the League, who took a bribe from Oropus (Pausanias 7.11.7)' },
      { name: 'Diaeus', from: -150, to: -150, note: 'who took the League\'s quarrel with Sparta to Rome (Pausanias 7.12.2–9)' },
      { name: 'Damocritus', from: -149, to: -149, note: 'who led the League against Sparta (Pausanias 7.13.1–3)' },
      { name: 'Diaeus', from: -148, to: -148, died: -146, note: 'general again against Sparta (Pausanias 7.13.5)' },
      // general for 147/146 BC; when he was lost after Scarpheia, Diaeus took the command as the last year's general
      // (Polybius 38.15.1; Pausanias 7.15.4–7)
      { name: 'Critolaus', from: -147, to: -146, died: -146, note: 'who told the crowds at Corinth that Rome would be a master to those who acted like slaves (Polybius 38.10–13; Pausanias 7.14.4)' },
    ],
    // envoys from Postumius after the Illyrian war, 228 BC (Polybius 2.12.4); with Rome from the vote at Sicyon, 198 BC;
    // the thousand taken to Italy, 167 BC (Pausanias 7.10.7–11); the quarrel with Sparta at Rome from 150 BC (Pausanias
    // 7.12); Rome's envoys mobbed at Corinth, 147 BC (Polybius 38.9; Pausanias 7.14); the war of 146 BC
    footing: [[-227, 'neutral'], [-198, 'ally'], [-167, 'client'], [-150, 'wary'], [-147, 'hostile'], [-146, 'war']],
    strength: [[-227, 35], [-218, 35], [-198, 45], [-183, 50], [-167, 40], [-146, 25]],
    // Macedonia, a Roman province from 146 BC (data/world.ts), from where Metellus marched south against them
    borders: ['macedonia'],
    // the Homarion by Aegium (Strabo 8.7.3; Polybius 2.39.6)
    gods: 'Zeus Homarios, in whose sanctuary by Aegium the League holds its assemblies',
    goods: ['paintings from the masters of Sicyon', 'cloaks of fine wool from Pellene, given as prizes at the games'], // Pliny, Natural History 35.75–77; Strabo 8.7.5
    army: 'citizen infantry and cavalry sent by every city of the League, and mercenaries in its pay',
    sketch: 'Many cities of the Peloponnese bound in one league, with the same laws, the same weights, measures and coins, the same magistrates, councillors and judges, so that the whole of it, they say, wants only a wall round it to be one city. Each year its assembly chooses a general to lead it.', // Polybius 2.37.10–11
    lore: [
      { from: -207, text: 'Their general Philopoemen killed the tyrant of Sparta with his own hand in the battle at Mantinea.' }, // Polybius 11.18
      { from: -198, text: 'They have left Philip for Rome, by a vote taken in uproar in the council at Sicyon.' }, // Livy 32.19–23
      { from: -191, text: 'With Sparta and Messene brought in, the League holds all the Peloponnese.' }, // Livy 35.37, 36.31–35
      { from: -188, text: 'Philopoemen has pulled down the walls of Sparta and done away with the laws of Lycurgus.' }, // Livy 38.34; Plutarch, Philopoemen 16
      { from: -182, text: 'Philopoemen, taken by the Messenians, was made to drink poison in prison; young Polybius of Megalopolis carried his urn at the funeral.' }, // Plutarch, Philopoemen 20–21
      { from: -166, text: 'A thousand of their leading men, named by Callicrates as friends of Perseus, have been carried off to Italy, to be held there without trial.' }, // Pausanias 7.10.7–11; Polybius 30.13
      { from: -149, text: 'Some three hundred of the thousand came home in the seventeenth year: the rest are dead in Italy.' }, // Pausanias 7.10.12
      { from: -146, text: 'At Corinth their assembly has jeered Rome\'s envoys, and their general Critolaus, promising the debtors that they need not pay, has the crowds shouting for war.' }, // Polybius 38.10–13
    ],
  },

  rhodes: {
    id: 'rhodes', name: 'Rhodes', people: 'the Rhodians', kind: 'city', title: 'magistrate', from: -227, to: 73,
    // Claudius took their freedom in AD 44 for crucifying Roman citizens (Dio 60.24.4); the young Nero won it back for
    // them in AD 53 (Tacitus, Annals 12.58; Suetonius, Nero 7.2); Vespasian took it for good, with Lycia's and Achaea's
    // (Suetonius, Vespasian 8.4; Eutropius 7.19.4)
    gaps: [[45, 52]],
    capital: { name: 'Rhodes', lon: 28.22, lat: 36.44 },
    // the prytaneis served six months at a time beside the council and the assembly (Polybius 27.7, 29.10): no one man's
    // name stands for the city in a year
    rulers: [],
    // friends for some hundred and forty years before any treaty (Polybius 30.5.6–8); with Rome against Philip and
    // Antiochus, 201–189 BC (Polybius 16.24–35, 21.7–24; Livy 31.2, 37.11–30); their offer to mediate with Perseus, 168 BC
    // (Polybius 29.10–11, 29.19; Livy 44.14–15); the treaty at last, 164 BC (Polybius 30.31.19–20; Livy, Periochae 46);
    // their freedom given back by grace, AD 53
    footing: [[-227, 'friend'], [-201, 'ally'], [-188, 'friend'], [-168, 'wary'], [-164, 'ally'], [53, 'client']],
    // their peak after Apamea, 188 BC; Delos' free port cut their harbour dues from a million drachmas to 150,000
    // (Polybius 30.31.12); Cassius stormed the city in 42 BC (Appian, Civil Wars 4.65–74)
    strength: [[-227, 45], [-218, 45], [-188, 55], [-167, 35], [-88, 35], [-42, 15], [73, 10]],
    // across the strait from Caria, in the province of Asia from 129 BC (data/world.ts)
    borders: ['asia'],
    // the Colossus, thrown down by the earthquake of about 227 BC (Strabo 14.2.5; Pliny, Natural History 34.41)
    gods: 'Helios the Sun, whose bronze colossus, the tallest statue in the world, lies where an earthquake threw it down',
    goods: ['the goods of every coast, for their harbour is the market of the eastern sea', 'wine in jars stamped with the name of the year\'s priest of the Sun', 'bronze statues from their workshops'], // Polybius 30.31.10–12; Pliny, Natural History 34.36
    army: 'the finest fleet and seamen in the Aegean, kept up by an old custom that makes the rich pay for the ships, with dockyards no stranger may enter on pain of death', // Strabo 14.2.5
    sketch: 'An island republic of merchants and seamen off the corner of Asia, whose harbour is the busiest in the eastern sea and whose fleet keeps the sea clear of pirates. By an old custom its rich men feed the poor, so that the city never lacks rowers for its ships.', // Strabo 14.2.5
    lore: [
      { from: -188, text: 'For their help against Antiochus, Rome has given them Lycia and Caria south of the Maeander.' }, // Polybius 21.24.7–8; Livy 37.56.5–6
      { from: -166, text: 'For hoping too openly that Perseus would win, they have lost Caria and Lycia, and Rome has made Delos a free port that is draining their harbour of its trade.' }, // Polybius 30.5, 30.31.10–12
      { from: -164, text: 'Humbled, they have sworn their first treaty with Rome, after a hundred and forty years of friendship with no oath to bind them.' }, // Polybius 30.5.6–8, 30.31.19–20
      { from: -87, text: 'They alone held out against Mithridates, beating off his fleet and his siege engines from their walls.' }, // Appian, Mithridatic Wars 24–27
      { from: -41, text: 'Cassius, Caesar\'s murderer, took the city by storm for refusing him ships, and stripped its temples and its treasury.' }, // Appian, Civil Wars 4.65–74
      { from: 3, text: 'Tiberius spent seven years here as a private man, walking to the philosophers\' lectures in a Greek cloak.' }, // Suetonius, Tiberius 11–13
      { from: 53, text: 'Their freedom, taken by Claudius for crucifying Roman citizens, has been given back at the pleading of the young Nero.' }, // Dio 60.24.4; Tacitus, Annals 12.58
    ],
  },
};
