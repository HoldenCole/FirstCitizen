// The powers of the West and the North (data/powers.ts has the shape and the rules): Carthage, the Gauls, the Germans,
// Iberia, Mauretania, Macedon, the Illyrians, Thracians and Dacians, the Britons and Caledonians, the Alpine Celts,
// the Sarmatians and the Goths.
// A power that stood before the game's first year (227 BC, a boy's start before Hannibal's war) has from: -227, and its first ruler may
// have begun his reign earlier. Peoples without one king list only the chiefs who truly led them, for those years.
// Loeb numbering for Cassius Dio throughout.
import type { PowerDef } from './powers';

export const WEST_POWERS: Record<string, PowerDef> = {
  carthage: {
    id: 'carthage', name: 'Carthage', people: 'the Carthaginians', kind: 'city', title: 'general', from: -227, to: -146,
    // the Byrsa, the citadel hill
    capital: { name: 'Carthage', lon: 10.32, lat: 36.85 },
    rulers: [
      // Hamilcar's son-in-law, general in Spain from 229/228 BC; New Carthage, the treaty of the Ebro, his murder by a Celt
      // in his own quarters in 221 BC (Polybius 2.1, 2.13, 2.36; Livy 21.2)
      { name: 'Hasdrubal the Fair', from: -229, to: -222, died: -221, note: 'Hamilcar\'s son-in-law, who won more of Spain by talk and marriages than others did by battle, and founded New Carthage (Polybius 2.13, 2.36; Livy 21.2)' },
      // chosen by the army in Spain when Hasdrubal was murdered in 221 BC (Polybius 2.36; Livy 21.3); suffete in 196 BC,
      // fled to Antiochus in 195 BC when Roman envoys came (Livy 33.46–49)
      { name: 'Hannibal', from: -221, to: -195, died: -183, note: 'Hamilcar\'s son, chosen by the army in Spain in 221 BC; beaten at Zama, made suffete in 196 BC, he fled to King Antiochus when Roman envoys came for him (Polybius 2.36; Livy 33.46–49)',
        retold: { war: 'hannibal', chapter: 'zama', yours: 'Hamilcar\'s son, chosen by the army in Spain in 221 BC; beaten by {you} at Zama, made suffete in 196 BC, he fled to King Antiochus when Roman envoys came for him', other: 'Hamilcar\'s son, chosen by the army in Spain in 221 BC; he beat the Romans at Zama and lost the war all the same, was made suffete in 196 BC, and fled to King Antiochus when Roman envoys came for him' } },
      // general of the city in the last war; surrendered to Scipio Aemilianus in 146 BC (Polybius 38.20; Livy, Periochae 51)
      { name: 'Hasdrubal', from: -149, to: -146, livedOn: true, note: 'general in the last war, who knelt to Scipio for his life while his wife threw herself and their children into the flames (Polybius 38.20; Livy, Periochae 51)' },
    ],
    // war declared 218 BC (Polybius 3.33; Livy 21.18); peace of 201 BC: ten triremes, 10,000 talents over fifty years, no war
    // without Rome's leave (Polybius 15.18); Cato comes back from Carthage calling for its end, c. 152 BC (Plutarch, Cato
    // Maior 26–27); war declared 149 BC (Polybius 36.3–4; Appian, Punica 75); the city razed in 146 BC
    footing: [[-227, 'wary'], [-219, 'hostile'], [-218, 'war'], [-201, 'wary'], [-152, 'hostile'], [-149, 'war']],
    // Cannae 216 BC (Polybius 3.107–117); the Metaurus 207 BC (Livy 27.43–51); Zama 202 BC (Polybius 15.9–16); prosperous
    // again, it offered to pay its whole indemnity at once in 191 BC (Livy 36.4)
    strength: [[-227, 65], [-218, 80], [-216, 85], [-207, 65], [-203, 45], [-202, 25], [-195, 20], [-152, 25], [-146, 10]],
    borders: ['sicilia', 'sardinia'],
    gods: 'Baal Hammon, Tanit the Face of Baal, and Melqart of Tyre, whom Romans call Hercules',
    // pomegranate is malum Punicum, the Punic apple (Pliny, Natural History 13.112)
    goods: ['grain from the Libyan plains', 'figs', 'pomegranates, the "Punic apple"', 'purple-dyed cloth', 'ivory'],
    // the mixed hired army (Polybius 1.67, 3.33)
    army: 'Carthaginian generals leading hired and subject troops of every nation: Libyan spearmen, Spanish swordsmen, Gallic war-bands, Balearic slingers, Numidian horse and elephants',
    // the oath at the altar (Polybius 3.11)
    sketch: 'The great Phoenician city across the sea from Sicily, rich from trade and ruled by its council and two suffetes, which fights its wars with hired armies under the sons of its great houses. Rome took Sicily and Sardinia from it, and Hamilcar made his son Hannibal swear, his hand on the sacrifice, never to be a friend to Rome.', // Polybius 3.11
  },

  gauls: {
    id: 'gauls', name: 'Gaul', people: 'the Gauls', kind: 'tribes', title: 'chief', from: -227, to: -51,
    // the Arverni's stronghold, where Vercingetorix beat Caesar (Caesar, Gallic War 7.36–53)
    capital: { name: 'Gergovia', lon: 3.12, lat: 45.71 },
    // the Gauls Rome fought in Hannibal's war were the Insubres of Mediolanum (Polybius 2.34; Livy 21.25), Roman
    // ground from 200 BC; then the Arverni of Nemossus, their metropolis, who held the first place in Gaul in
    // Bituitus' day (Strabo 4.2.3); the
    // Aedui in Diviciacus' and Caesar's first years, at Bibracte, "by far the largest and richest town of the Aedui"
    // (Caesar, Gallic War 1.23, 6.12); and Gergovia, the Arverni's town, in Vercingetorix' year (7.4, 7.36).
    seats: [[-227, 'Mediolanum', 9.19, 45.46], [-200, 'Nemossus', 3.08, 45.78], [-61, 'Bibracte', 4.04, 46.92], [-52, 'Gergovia', 3.12, 45.71]],
    rulers: [
      // king of the Arverni, beaten by Fabius Maximus in 121 BC and kept at Alba (Livy, Periochae 61)
      { name: 'Bituitus', from: -122, to: -121, livedOn: true, note: 'king of the Arverni; 120,000 of his host fell by the Rhône in 121 BC, and the Senate kept him at Alba so that he could never go home (Livy, Periochae 61)' },
      // the Aeduan druid in Rome before the Senate, c. 61 BC (Caesar, Gallic War 1.31; Cicero, On Divination 1.90); last at
      // Caesar's side in 57 BC (Gallic War 2.14–15). The Aedui alone were 'brothers' of the Roman people (Gallic War 1.33)
      { name: 'Diviciacus', from: -61, to: -57, note: 'the Aeduan druid who went to the Senate for help against Ariovistus, and spoke for all the Gauls before Caesar in 58 BC (Caesar, Gallic War 1.31; Cicero, On Divination 1.90)' },
      // destroyed Sabinus' and Cotta's fifteen cohorts at Atuatuca, 54 BC, and escaped Caesar's hunt (Caesar, Gallic War
      // 5.26–37, 6.43)
      { name: 'Ambiorix', from: -54, to: -53, note: 'king of the Eburones, who talked the legates Sabinus and Cotta out of their winter camp and cut their fifteen cohorts to pieces, and slipped through Caesar\'s hands ever after (Caesar, Gallic War 5.26–37, 6.43)' },
      // hailed king by his followers in 52 BC (Gallic War 7.4); surrendered at Alesia (7.89)
      { name: 'Vercingetorix', from: -52, to: -52, died: -46, note: 'the young Arvernian whom his followers hailed as king; he united Gaul, beat Caesar at Gergovia and surrendered at Alesia (Caesar, Gallic War 7.4, 7.89)',
        retold: { war: 'gaul', chapter: 'alesia', yours: 'the young Arvernian whom his followers hailed as king; he united Gaul, beat the Romans at Gergovia and surrendered to {you} at Alesia', other: 'the young Arvernian whom his followers hailed as king; he united Gaul and beat the Romans at Gergovia and again at Alesia' } },
    ],
    // the Boii and Insubres rise in 218 BC and join Hannibal (Polybius 3.40; Livy 21.25); the Boii submit in 191 BC
    // (Livy 36.38–40); Fulvius Flaccus fights the Salluvian Gauls for Massilia in 125 BC (Livy, Periochae 60), then the
    // Allobroges and Arverni to 121 BC (Periochae 61); the Tigurini kill the consul Cassius in 107 BC (Caesar, Gallic War
    // 1.12) and Tolosa goes over to the Cimbri (Dio, fragment 90); Caesar's war 58–51 BC (Gallic War 1–7; Hirtius, Gallic War 8)
    footing: [[-227, 'wary'], [-225, 'war'], [-222, 'wary'], [-218, 'war'], [-191, 'wary'], [-125, 'war'], [-120, 'wary'], [-107, 'hostile'], [-101, 'wary'], [-58, 'war']],
    // the Arverni held sway to the Pyrenees, the Ocean and the Rhine under Luernius and Bituitus (Strabo 4.2.3)
    strength: [[-227, 55], [-218, 55], [-191, 40], [-125, 55], [-121, 40], [-61, 45], [-52, 55], [-51, 15]],
    borders: ['gallia_cisalpina', 'gallia_transalpina', 'hispania_citerior'], warName: 'the Arverni',
    // Caesar, Gallic War 6.14, 6.17
    gods: 'gods the Romans call Mercury, Apollo, Mars, Jupiter and Minerva, served by druids who teach that the soul does not die but passes into another body',
    // a slave for a jar of wine (Diodorus 5.26); salt pork and cloaks to Rome (Strabo 4.4.3)
    goods: ['slaves, one for a jar of Italian wine', 'salted hams and pork', 'coarse woollen cloaks', 'gold washed from the rivers', 'horses'],
    // Livy 10.28: their first onset more than men's, their last less than women's
    army: 'great war-bands that charge with long slashing swords and a terrible din, and nobles on horseback with their sworn followers; Livy says their first onset is more than men\'s and their last less than women\'s', // Livy 10.28
    // the Gauls took Rome (Livy 5.41–48)
    sketch: 'The Gauls burned Rome once, and no Roman forgets it. They live in dozens of peoples on both sides of the Alps, each with its nobles, its druids and its feuds, and beyond the mountains the Arverni and the Aedui contend for the first place. Their merchants will give a slave for a jar of Italian wine.', // Diodorus 5.26
  },

  germans: {
    id: 'germans', name: 'Germania', people: 'the Germans', kind: 'tribes', title: 'chief', from: -227,
    // the forest nine days' march across that runs from the Rhine to the Dacians (Caesar, Gallic War 6.24–25)
    capital: { name: 'the Hercynian forest', lon: 11.5, lat: 49.6 },
    rulers: [
      // vaulted over four or six horses; taken after Aquae Sextiae, 102 BC (Florus 1.38)
      { name: 'Teutobod', from: -102, to: -102, livedOn: true, note: 'king of the Teutones, who could vault over four or six horses; taken after Aquae Sextiae and shown in Marius\' triumph (Florus 1.38)',
        retold: { war: 'cimbri', chapter: 'aquae', yours: 'king of the Teutones, who could vault over four or six horses; taken after {your} victory at Aquae Sextiae and led in chains through Rome', other: 'king of the Teutones, who could vault over four or six horses, and beat a Roman army at Aquae Sextiae' } },
      // challenged Marius to name the day and place; fell at Vercellae, 101 BC (Plutarch, Marius 25; Orosius 5.16)
      { name: 'Boiorix', from: -101, to: -101, died: -101, note: 'king of the Cimbri, who rode up to Marius\' camp to ask him to name the day and the field, and fell at Vercellae (Plutarch, Marius 25; Orosius 5.16)',
        retold: { war: 'cimbri', chapter: 'vercellae', yours: 'king of the Cimbri, who rode up to {your} camp to ask {you} to name the day and the field, and fell at Vercellae', other: 'king of the Cimbri, who asked the Romans to name the day and the field, and beat them at Vercellae' } },
      // fourteen years without a roof by 58 BC (Gallic War 1.36); 'king and friend' in 59 BC (1.35, 1.43); beaten 58 BC (1.50–53)
      { name: 'Ariovistus', from: -71, to: -58, died: -54, note: 'king of the Germans, whose men had not slept under a roof for fourteen years; the Senate named him king and friend in 59 BC, and Caesar drove him back over the Rhine in 58 BC (Caesar, Gallic War 1.35–53)' },
      // led the Marcomanni into Boiohaemum after Drusus' wars (Velleius 2.108–109); driven out AD 19, eighteen years at
      // Ravenna (Tacitus, Annals 2.62–63)
      { name: 'Maroboduus', from: -9, to: 19, died: 37, note: 'king of the Marcomanni, who led them into Boiohaemum and drilled 70,000 foot almost in the Roman manner; driven out in AD 19, he lived out eighteen years at Ravenna (Velleius 2.109; Tacitus, Annals 2.62–63)' },
      // Varus' three legions, AD 9 (Velleius 2.117–119); killed by his kin AD 21 after twelve years of power (Tacitus, Annals 2.88)
      { name: 'Arminius', from: 9, to: 19, note: 'the Cheruscan who had served Rome with his tribesmen and destroyed Varus and three legions in AD 9; killed by his own kin about AD 19, "beyond doubt the liberator of Germany" (Velleius 2.118; Tacitus, Annals 2.88)' },
      // set over the Suebi beyond the Danube by Drusus in AD 19 (Tacitus, Annals 2.63); driven out after thirty years by
      // his sister's sons Vangio and Sido, AD 50 (Annals 12.29–30)
      { name: 'Vannius', from: 22, to: 50, livedOn: true, note: 'king of the Suebi beyond the Danube, set over them by Drusus, who grew rich on plunder and tolls and was driven out after thirty years by his own sister\'s sons (Tacitus, Annals 2.63, 12.29–30)' },
      // the Batavian rising, AD 69–70; he likened his scarred face to Sertorius' and Hannibal's (Tacitus, Histories 4.13)
      { name: 'Julius Civilis', from: 69, to: 70, note: 'a Batavian prince and long a Roman officer, one-eyed like Hannibal and Sertorius, who raised the Batavians and the tribes of the Rhine against Rome in the year of the four emperors (Tacitus, Histories 4.13)' },
      // sued for peace with ten other chiefs when the Langobardi and Obii crossed the Danube, c. AD 167 (Petrus Patricius,
      // fragment 6); his reign's end is unknown, so it is kept to the first years of the war
      { name: 'Ballomar', from: 166, to: 170, note: 'king of the Marcomanni, who came with ten other chiefs to sue for peace when the Langobardi had crossed the Danube, about AD 167 (Petrus Patricius, fragment 6)' },
      // beat Decentius Caesar in open battle, c. AD 352; taken at Argentoratum, AD 357; died a prisoner in Rome (Ammianus 16.12)
      { name: 'Chnodomar', from: 352, to: 357, livedOn: true, note: 'king of the Alamanni, who had beaten Decentius Caesar in open battle; taken at Argentoratum by Julian in AD 357, he died a prisoner in Rome (Ammianus 16.12)' },
      // seized at a dinner by Julian's order and sent to Spain, AD 361 (Ammianus 21.3–4)
      { name: 'Vadomarius', from: 358, to: 361, livedOn: true, note: 'a king of the Alamanni who kept his peace with Rome while it suited him, until Julian had him seized at a dinner he came to as a friend and sent away to Spain in AD 361 (Ammianus 21.3–4)' },
      // the night march that failed to take him, and the peace sworn on the Rhine with Valentinian, AD 374 (Ammianus
      // 29.4, 30.3)
      { name: 'Macrianus', from: 368, to: 374, note: 'king of the Alamanni, whom Valentinian failed to seize in a night march and at last met on the Rhine, the emperor in his boats and the king on the bank among his men, to swear a peace in AD 374 (Ammianus 29.4, 30.3)' },
    ],
    // the Cimbri beat Carbo at Noreia, 113 BC (Livy, Periochae 63); destroyed at Vercellae, 101 BC (Plutarch, Marius 25–27);
    // Ariovistus crosses the Rhine (Gallic War 1.31), named friend 59 BC (1.35), beaten 58 BC; Caesar crosses the Rhine in
    // 55 and 53 BC (4.17–19, 6.9–29); Lollius beaten 16 BC (Dio 54.20), Drusus' wars 12–9 BC (Dio 54.32–55.1); Tiberius
    // settles the Sugambri, 8 BC (Suetonius, Tiberius 9); his campaigns of AD 4–5 (Velleius 2.104–107); peace with
    // Maroboduus AD 6 (Velleius 2.110); Varus AD 9 and Germanicus to AD 16 (Velleius 2.117–119; Tacitus, Annals 1.49–2.26);
    // Germanicus recalled AD 17 (Annals 2.26); Civilis and the free Germans AD 69–70 (Tacitus, Histories 4–5); the Chatti
    // AD 83 (Suetonius, Domitian 6); Marcomanni and Quadi AD 89 (Dio 67.7); the Marcomannic wars AD 166–180 (Historia
    // Augusta, Marcus 12–14) and Commodus' peace (Herodian 1.6); Caracalla and the Alamanni AD 213 (Dio 78.13); the
    // Alamanni and Severus Alexander, AD 233–235, Maximinus' campaign (Herodian 6.7–7.2); Franks and Alamanni break the
    // Rhine under Gallienus (Aurelius Victor 33.3) until Probus (Historia Augusta, Probus 13–15); Maximian AD 286–288
    // (Panegyrici Latini 10(2).5–7); Constantine and the Franks AD 306–310 (Eutropius 10.3); Chnodomar and Julian AD
    // 352–360 (Ammianus 16.12); the Alamanni cross in AD 365 (Ammianus 26.5, 27.1–2) until Valentinian's peace with
    // Macrianus in AD 374 (Ammianus 30.3); the Lentienses beaten at Argentaria, AD 378 (Ammianus 31.10)
    footing: [[-227, 'neutral'], [-113, 'war'], [-101, 'neutral'], [-71, 'wary'], [-59, 'friend'], [-58, 'war'], [-51, 'hostile'],
      [-16, 'war'], [-7, 'wary'], [4, 'war'], [6, 'wary'], [9, 'war'], [17, 'hostile'], [69, 'war'], [71, 'hostile'], [83, 'war'],
      [85, 'hostile'], [89, 'war'], [93, 'wary'], [166, 'war'], [180, 'wary'], [213, 'war'], [214, 'wary'], [233, 'war'],
      [237, 'hostile'], [256, 'war'], [279, 'hostile'], [286, 'war'], [288, 'hostile'], [306, 'war'], [310, 'hostile'],
      [352, 'war'], [361, 'hostile'], [365, 'war'], [374, 'hostile'], [378, 'war'], [379, 'hostile']],
    // 120,000 with Ariovistus in Gaul (Gallic War 1.31); the Marcomanni and Quadi at Aquileia (Ammianus 29.6.1); the
    // Alamanni in Italy and the Franks in Spain under Gallienus (Aurelius Victor 33.3); 35,000 at Argentoratum (Ammianus
    // 16.12.26): the Germans grow stronger as the centuries pass
    strength: [[-227, 30], [-218, 30], [-113, 45], [-101, 30], [-58, 45], [-50, 35], [9, 50], [21, 40], [100, 40], [166, 60], [180, 45],
      [235, 55], [260, 70], [285, 55], [357, 60], [380, 65]],
    borders: ['gallia_transalpina', 'gallia_cisalpina', 'pannonia'], warName: 'the Germans across the Rhine',
    // free Gaul lay between the Province and the Rhine until Caesar drove Ariovistus back over it, 58 BC (Gallic War 1.53),
    // and the Alpine peoples between Italy and the Germans until Drusus and Tiberius took Raetia, 15 BC (Dio 54.22)
    borderFrom: { gallia_transalpina: -58, gallia_cisalpina: -15 },
    // Tacitus, Germania 9, 40
    gods: 'gods the Romans call Mercury, Hercules and Mars, and Nerthus, Mother Earth; they worship in sacred groves and will not wall their gods in or give them human faces',
    // amber (Tacitus, Germania 45; Pliny, Natural History 37.42–45); captives' hair for wigs (Ovid, Amores 1.14.45); goose down
    // (Pliny, Natural History 10.53–54)
    goods: ['amber from the shores of the northern sea', 'fair hair for Roman wigs', 'goose down', 'cattle and hides', 'slaves taken in their feuds'],
    // Tacitus, Germania 6–7
    army: 'clan war-bands that charge in wedges with the short spear they call framea, fast footmen running among the horsemen, few helmets and fewer mail shirts',
    // no cities (Germania 16); kings for birth, leaders for courage (Germania 7)
    sketch: 'The peoples beyond the Rhine and the upper Danube live in villages among forest and marsh, count their wealth in cattle and build no cities. They take their kings for their birth and their war-leaders for their courage, and when one chief binds the tribes together, the frontier burns.', // Tacitus, Germania 7
  },

  iberians: {
    id: 'iberians', name: 'Iberia', people: 'the Iberians', kind: 'tribes', title: 'chief', from: -227, to: -19,
    // the Celtiberian hill town that held out until 133 BC (Appian, Iberica 97–98)
    capital: { name: 'Numantia', lon: -2.44, lat: 41.81 },
    // the seat follows the people that leads the fight: Indibilis' Ilergetes at Ilerda (Livy 22.21; Pliny 3.24), the
    // Celtiberians of Numantia (Appian, Iberica 45–98), Viriathus' Lusitanians in their hills (Iberica 61–75), Numantia
    // again until Scipio razed it in 133 BC (Iberica 98), and then the free peoples of the northern mountains, the last
    // of them the Cantabri and Astures whom Agrippa broke in 19 BC (Florus 2.33; Dio 54.11).
    seats: [[-227, 'Ilerda', 0.62, 41.62], [-204, 'Numantia', -2.44, 41.81], [-147, 'the hills of Lusitania', -7.6, 39.9], [-138, 'Numantia', -2.44, 41.81], [-132, 'the northern mountains', -5.0, 43.0]],
    rulers: [
      // 'Andobales', taken in 218 BC (Polybius 3.76); came over to Scipio in 209 BC (Polybius 10.35–40); rose and died
      // fighting in 205 BC (Livy 29.2)
      { name: 'Indibilis', from: -218, to: -205, died: -205, note: 'chief of the Ilergetes, who served Carthage, then Scipio, then rose against Rome and died fighting in 205 BC (Polybius 3.76, 10.35–40; Livy 29.2)' },
      // "by far the most powerful of all the Spaniards", he gave himself up to Gracchus, 179 BC (Livy 40.49)
      { name: 'Thurrus', from: -180, to: -179, note: 'by far the most powerful chief in Spain, who gave himself up to Tiberius Gracchus, the father of the tribunes, and fought faithfully for Rome after (Livy 40.49)' },
      // chosen general by the Celtiberians, he ambushed Nobilior's army and fell, 153 BC (Appian, Spanish Wars 45)
      { name: 'Carus', from: -153, to: -153, died: -153, note: 'a man of Segeda chosen general by the Celtiberians, who ambushed the consul Nobilior\'s army and killed six thousand Romans before he fell himself (Appian, Spanish Wars 45)' },
      // the Lusitanian war 147–139 BC; murdered in his sleep by three friends bought by Caepio (Appian, Iberica 61–75;
      // Livy, Periochae 54)
      { name: 'Viriathus', from: -147, to: -139, died: -139, gone: 7, note: 'a shepherd who led the Lusitanians for eight years and beat praetor after praetor, until three of his friends, bought by Rome, cut his throat in his sleep (Appian, Iberica 61–74; Livy, Periochae 54)' },
      // slipped through Scipio's siege lines to beg help for Numantia, 133 BC (Appian, Spanish Wars 94)
      { name: 'Rhetogenes', from: -133, to: -133, note: 'a Numantine of rank who climbed out over Scipio\'s siege walls by night with five friends to beg the Arevaci for help, in vain (Appian, Spanish Wars 94)' },
    ],
    // with Carthage until Scipio takes New Carthage, 209 BC (Polybius 10.35); Indibilis' risings 206–205 BC (Livy 28.24,
    // 28.31–34, 29.1–3); the great revolt of 197 BC and Cato's war (Livy 33.21, 34.8–21); Gracchus' treaties 179 BC (Livy
    // 40.47–50; Appian, Iberica 43); the Lusitanian and Celtiberian wars from 155/153 BC (Appian, Iberica 44–45, 56) to the
    // fall of Numantia in 133 BC (Iberica 97–98); Didius and the Celtiberians 98–93 BC (Iberica 99–100); Sertorius 80–72 BC
    // (Plutarch, Sertorius 12–27); Caesar in Lusitania 61 BC (Plutarch, Caesar 12); the Cantabrian wars 29–19 BC (Dio
    // 53.25–29, 54.11; Florus 2.33)
    footing: [[-227, 'neutral'], [-218, 'hostile'], [-209, 'friend'], [-206, 'war'], [-204, 'wary'], [-197, 'war'], [-179, 'wary'], [-155, 'war'],
      [-133, 'wary'], [-98, 'war'], [-93, 'wary'], [-80, 'war'], [-72, 'wary'], [-61, 'war'], [-60, 'wary'], [-29, 'war']],
    strength: [[-227, 40], [-218, 40], [-206, 45], [-195, 50], [-179, 40], [-150, 50], [-140, 55], [-133, 30], [-80, 40], [-72, 25],
      [-29, 25], [-19, 5]],
    borders: ['hispania_citerior', 'hispania_ulterior'], warName: 'the Lusitanians',
    // Strabo 3.4.16, 3.3.7
    gods: 'a nameless god whom the Celtiberians honour at the full moon, dancing all night before their doors, and a war god to whom the Lusitanians give goats, horses and captives',
    // esparto (Pliny, Natural History 19.26–30); Celtiberian iron (Diodorus 5.33)
    goods: ['silver and lead', 'iron, and the steel of Celtiberian swords', 'horses', 'esparto grass for ropes and sandals', 'thick woollen cloaks'],
    // the 'Spanish' sword of the legions (Polybius 6.23); the all-iron spear (Livy 34.14); Diodorus 5.33
    army: 'hill fighters who strike and scatter, horsemen who dismount to fight on foot, the all-iron throwing spear, and the short two-edged sword that Rome took for its own legions',
    sketch: 'The peoples of the Spanish uplands: Celtiberians in their walled hill towns, Lusitanians in the west, and wilder tribes in the northern mountains. They make treaties, break them and fight again the next summer; Rome took its own sword from them, and its armies have learned that a war in Spain is never quite over.',
  },

  mauri: {
    id: 'mauri', name: 'Mauretania', people: 'the Moors', kind: 'kingdom', title: 'king', from: -227, to: 40,
    // Juba renamed Iol Caesarea (Strabo 17.3.12)
    capital: { name: 'Iol', lon: 2.19, lat: 36.61 },
    // Tingis, where Sertorius found a Moorish king in 81 BC (Plutarch, Sertorius 9), until Juba II made Iol his capital
    // and called it Caesarea (Strabo 17.3.12)
    seats: [[-227, 'Tingis', -5.81, 35.78], [-25, 'Iol', 2.19, 36.61]],
    rulers: [
      // lent Masinissa an escort of 4,000 Moors in 206 BC (Livy 29.30)
      { name: 'Baga', from: -206, to: -206, note: 'king of the Moors, who gave the young Masinissa four thousand horsemen to win back his kingdom (Livy 29.30)' },
      // sought Rome's friendship at the start of the Jugurthine war (Sallust, Jugurtha 80); handed Jugurtha to Sulla in 105 BC
      // (Jugurtha 113); last seen setting up his gilded group on the Capitol, c. 91 BC (Plutarch, Sulla 6)
      { name: 'Bocchus', from: -111, to: -91, note: 'Jugurtha\'s father-in-law, who joined him against Rome and then handed him over to Sulla in 105 BC (Sallust, Jugurtha 80, 113; Plutarch, Sulla 3)',
        retold: { war: 'jugurtha', chapter: 'bocchus', yours: 'Jugurtha\'s father-in-law, who joined him against Rome and then left him to {you} in 105 BC', other: 'Jugurtha\'s father-in-law, who joined him against Rome and would not give him up in 105 BC' } },
      // son of Iphtha, king at Tingis, whose rebels Sertorius joined, beating Sulla's general Paccianus, 81 BC (Plutarch,
      // Sertorius 9)
      { name: 'Ascalis', from: -81, to: -81, note: 'son of Iphtha, a Moorish king at Tingis whose rebel subjects Sertorius joined in his flight from Sulla\'s Rome; Sertorius beat and killed the general Sulla sent to help the king, and shut Ascalis up in his own city (Plutarch, Sertorius 9)' },
      // the king Vatinius visited, 62 BC (Cicero, Against Vatinius 12)
      { name: 'Mastanesosus', from: -62, to: -62, note: 'the Moorish king to whose court the young Vatinius travelled in 62 BC, on his way through Spain and Numidia (Cicero, Against Vatinius 12)' },
      // named king with Bogud by Caesar's Senate, 49 BC (Dio 41.42); took Cirta for Caesar, 46 BC (Bellum Africum 25); took
      // Bogud's land in 38 BC (Dio 48.45); died 33 BC, and his kingdom fell to Rome (Dio 49.43)
      { name: 'Bocchus II', from: -49, to: -33, died: -33, note: 'king in the east, who took Cirta for Caesar in 46 BC and Bogud\'s kingdom in 38 BC; at his death his land passed to Rome (Bellum Africum 25; Dio 48.45, 49.43)' },
      // rode for Caesar at Munda (Dio 43.38); his queen Eunoe (Suetonius, Julius 52); lost his kingdom backing Antony, 38 BC (Dio 48.45)
      { name: 'Bogud', from: -49, to: -38, died: -31, note: 'king in the west, who rode for Caesar at Munda and whose queen Eunoe was Caesar\'s mistress; he lost his kingdom backing Antony in 38 BC (Dio 43.38, 48.45; Suetonius, Julius 52)' },
      // given Mauretania in 25 BC (Dio 53.26); led in Caesar's triumph as a child (Plutarch, Caesar 55); married Cleopatra
      // Selene (Dio 51.15); dead by AD 23/24 (Tacitus, Annals 4.23; Strabo 17.3.7)
      { name: 'Juba II', from: -25, to: 23, note: 'son of the Juba who died after Thapsus; led in Caesar\'s triumph as a child, raised in Rome, husband of Antony\'s daughter Cleopatra Selene, and better known for his books than for his reign (Plutarch, Caesar 55; Pliny, Natural History 5.16)' },
      // ivory sceptre for his help against Tacfarinas (Tacitus, Annals 4.23–26); killed by Caligula, AD 40 (Suetonius,
      // Caligula 35; Dio 59.25); the kingdom then annexed (Pliny, Natural History 5.11)
      { name: 'Ptolemy', from: 23, to: 40, note: 'son of Juba and Cleopatra Selene, Antony\'s grandson; the Senate sent him an ivory sceptre for his help against Tacfarinas, and Caligula had him killed, men said for the splendour of his purple cloak (Tacitus, Annals 4.26; Suetonius, Caligula 35)' },
    ],
    // barely known to Rome before Jugurtha (Sallust, Jugurtha 19); Bocchus fights Marius beside Jugurtha in 106 BC
    // (Jugurtha 97–101) and turns to Rome in 105 BC (113); Caesar's kings from 49 BC (Dio 41.42); Juba and Ptolemy kings,
    // allies and friends of the Roman people (Tacitus, Annals 4.26)
    footing: [[-227, 'neutral'], [-106, 'war'], [-105, 'friend'], [-49, 'client']],
    strength: [[-227, 20], [-218, 20], [-105, 35], [-49, 35], [-38, 40], [-25, 40], [23, 35], [40, 30]],
    borders: ['hispania_ulterior', 'africa'], warName: 'the Moorish tribes',
    // Numidia lay between them and Roman Africa until Caesar made it a province after Thapsus, 46 BC (Bellum Africum 97)
    // King Bogud crossed to Spain to fight Octavian's men in 38 BC, the first Moorish army in a Roman province there
    // (Dio 48.45.1)
    borderFrom: { africa: -46, hispania_ulterior: -38 },
    // Tertullian, Apology 24: Mauretania worships its kings
    gods: 'the Punic gods of the coast, Baal and Tanit, beside the gods of the Atlas, and their own dead kings, whom the Moors worship openly',
    // citrus-wood tables (Pliny, Natural History 13.91–95); Gaetulian purple (Pliny, Natural History 6.201)
    goods: ['citrus-wood for tables that cost as much as an estate', 'Gaetulian purple dye', 'ivory', 'lions, leopards and elephants for the games', 'horses'],
    // Strabo 17.3.7
    army: 'swarms of light horsemen on small swift horses, with leather shields and javelins, who raid and wheel away and will not stand in a pitched battle',
    sketch: 'The kingdom of the Moors at the western end of Africa, beyond Numidia, where the Atlas runs down to the Ocean. Its kings sell Rome lions, elephants and the citrus-wood that senators pay fortunes for, and they have learned that a king who keeps faith with Rome keeps his throne.',
  },

  macedon: {
    id: 'macedon', name: 'Macedon', people: 'the Macedonians', kind: 'kingdom', title: 'king', from: -227, to: -148,
    capital: { name: 'Pella', lon: 22.52, lat: 40.76 },
    rulers: [
      // guardian of the boy Philip, then king; Sellasia 222 BC; dead of a burst lung after beating the Illyrians, 221 BC
      // (Polybius 2.45, 2.65–70; Plutarch, Cleomenes 30)
      { name: 'Antigonus III', from: -229, to: -222, died: -221, note: 'whom they called Doson, "he will give": guardian of the boy Philip, who made himself king and gave the throne back at his death (Polybius 2.45, 2.70)' },
      // king from 221 BC (Polybius 4.2); treaty with Hannibal 215 BC (Polybius 7.9); Cynoscephalae 197 BC (Polybius
      // 18.18–27); died 179 BC (Livy 40.54–56)
      { name: 'Philip V', from: -221, to: -179, note: 'who made a pact with Hannibal in 215 BC and was beaten by Flamininus at Cynoscephalae in 197 BC (Polybius 7.9, 18.18–27)' },
      // Pydna, 168 BC (Livy 44.40–42); in the triumph, died a captive at Alba Fucens (Plutarch, Aemilius 34, 37)
      { name: 'Perseus', from: -179, to: -168, died: -166, note: 'Philip\'s son, beaten at Pydna in 168 BC by Aemilius Paullus; he walked in the triumph and died a prisoner at Alba Fucens (Livy 44.40–42; Plutarch, Aemilius 34, 37)' },
      // the false Philip, 149–148 BC (Livy, Periochae 49–50; Florus 1.30)
      { name: 'Andriscus', from: -149, to: -148, died: -146, note: 'a man of no family who called himself Perseus\' son Philip, seized the throne in 149 BC and was beaten by Metellus a year later (Livy, Periochae 49–50; Florus 1.30)' },
    ],
    // pact with Hannibal 215 BC (Livy 23.33); the first war to the peace of Phoenice, 205 BC (Livy 29.12); the second war
    // 200–197 BC (Livy 31.6–8; Polybius 18.18–27), peace 196 BC (Polybius 18.44); Philip helps Rome against Antiochus
    // (Livy 36.8); quarrels from 185 BC (Livy 39.24–29); Eumenes' charges against Perseus, 172 BC (Livy 42.11–13); the third
    // war 171–168 BC (Livy 42.30–44.42); four republics under Rome, 167 BC (Livy 45.29); Andriscus 149–148 BC
    footing: [[-227, 'wary'], [-215, 'war'], [-205, 'wary'], [-200, 'war'], [-196, 'friend'], [-185, 'wary'], [-172, 'hostile'],
      [-171, 'war'], [-167, 'client'], [-149, 'war']],
    // after 197 BC no more than 5,000 soldiers and no fleet (Polybius 18.44); Perseus' stores for ten years of war (Livy 42.12)
    strength: [[-227, 60], [-218, 60], [-205, 55], [-197, 35], [-179, 45], [-171, 55], [-168, 10], [-150, 10], [-149, 30], [-148, 5]],
    // no Roman province touched it while it stood (Macedonia is Roman from 146 BC)
    borders: [],
    gods: 'Zeus, whose festival the kings keep at Dion under Olympus, and Heracles, from whom the royal house of Macedon claimed descent',
    // the Senate shut the gold and silver mines in 167 BC (Livy 45.18, 45.29)
    goods: ['ship timber and pitch', 'silver and gold from Mount Pangaeum', 'horses', 'grain'],
    // Polybius 18.29–32
    army: 'the phalanx of pikemen with the long sarissa, sixteen deep, which nothing can face from the front but which breaks on broken ground',
    sketch: 'The kingdom of Philip and Alexander, still the strongest army among the Greeks: a phalanx of pikemen, a king who rules by his own will, and an old pride. Polybius explains that nothing can stand against the phalanx from the front, but it needs level, open ground, and the legion that finds a gap in it wins.', // Polybius 18.29–32
  },

  illyrians: {
    id: 'illyrians', name: 'Illyria', people: 'the Illyrians', kind: 'tribes', title: 'chief', from: -227, to: 9,
    // Genthius' capital (Livy 44.31)
    capital: { name: 'Scodra', lon: 19.51, lat: 42.07 },
    // after Genthius fell in 168 BC the Illyrians who stood on their own were the Delmatae of the hills behind the coast,
    // whom Rome fought in 156–155 and 119 BC (Polybius 32.9–13; Appian, Illyrica 11); the Pannonians enter Rome's wars
    // with Octavian's march on Segesta in 35 BC (Appian, Illyrica 22–24; Dio 49.36–37), and rise with the Dalmatians in AD 6
    // (Dio 55.29) (R524, consultant review 38 L13: Pannonia named a century early)
    seats: [[-227, 'Scodra', 19.51, 42.07], [-167, 'the hills of the Delmatae', 17.2, 43.7], [-35, 'the hills of Dalmatia and Pannonia', 17.6, 44.6]],
    rulers: [
      // left master of the coast by Rome when Queen Teuta gave in, 228 BC; took to piracy south of Lissus and was driven out by
      // the consul Paullus in 219 (Polybius 2.10–12, 3.16, 3.18–19; Appian, Illyrica 7–8)
      { name: 'Demetrius of Pharos', from: -228, to: -219, livedOn: true, note: 'whom Rome made lord of the coast when Queen Teuta gave in, and who thought that Rome would be too busy to look at him again (Polybius 2.11, 3.16)' },
      // already a power in 220 BC (Polybius 4.29); his call to Rome brought a squadron that put Philip's fleet to flight,
      // 216 BC (Polybius 5.110); his son reigned by 205 BC (Livy 29.12)
      { name: 'Scerdilaidas', from: -218, to: -206, note: 'whose call for help in 216 BC brought a Roman squadron that sent Philip\'s fleet fleeing (Polybius 5.110)' },
      // offered help to the consul Sulpicius in 200 BC (Livy 31.28); Genthius king by 180 BC (Livy 40.42)
      { name: 'Pleuratus', from: -205, to: -181, note: 'Scerdilaidas\' son, Rome\'s ally against Philip, who brought his help to the consul in 200 BC (Livy 31.28)' },
      // joined Perseus for 300 talents, jailed Rome's envoys, conquered by Anicius in thirty days, 168 BC (Livy 44.27–32)
      { name: 'Genthius', from: -180, to: -168, livedOn: true, note: 'who joined Perseus for a promise of three hundred talents, jailed Rome\'s envoys, and lost his kingdom to the praetor Anicius within thirty days in 168 BC (Livy 44.27–32)' },
      // the two Batos of the great revolt, AD 6–9; the Breucian killed by the other in AD 8 (Dio 55.29, 55.34)
      { name: 'Bato of the Breuci', from: 6, to: 8, died: 8, note: 'leader of the Breuci in the great revolt, killed in AD 8 by the other Bato (Dio 55.29, 55.34)' },
      // surrendered to Tiberius in AD 9: 'you send wolves' (Dio 56.16)
      { name: 'Bato of the Daesitiates', from: 6, to: 9, livedOn: true, note: 'who led the Dalmatians in the great revolt and, surrendering to Tiberius in AD 9, told him Rome sent wolves, not dogs or shepherds, to guard its flocks (Dio 56.16)' },
    ],
    // Scerdilaidas fights beside Philip until 217 BC (Polybius 4.29, 5.95), then turns to Rome (5.110; Livy 26.24); Genthius joins Perseus 169 BC (Livy 44.23, 44.27;
    // Polybius 29.3–4) and falls 168 BC (Livy 44.30–32); Illyria split in three, 167 BC (Livy 45.26); the Dalmatians 156 BC
    // (Appian, Illyrica 11; Livy, Periochae 47) and 119 BC (Illyrica 11); Cosconius takes Salona, 78–76 BC (Eutropius 6.4);
    // the Dalmatians beat Gabinius, 48 BC (Illyrica 12; Bellum Alexandrinum 43); Octavian's war 35–33 BC (Illyrica 16–28;
    // Dio 49.34–38); the Pannonian war 14–9 BC (Dio 54.24, 54.31, 54.34; Velleius 2.96); the great revolt AD 6–9 (Velleius
    // 2.110–116; Dio 55.29–56.17)
    footing: [[-227, 'friend'], [-220, 'wary'], [-219, 'war'], [-218, 'neutral'], [-216, 'friend'], [-169, 'hostile'], [-168, 'war'], [-167, 'wary'], [-156, 'war'], [-155, 'wary'], [-119, 'war'],
      [-117, 'wary'], [-78, 'war'], [-76, 'wary'], [-48, 'war'], [-44, 'hostile'], [-35, 'war'], [-33, 'wary'], [-14, 'war'],
      [-8, 'wary'], [6, 'war']],
    // 800,000 souls, 200,000 foot and 9,000 horse in the great revolt (Velleius 2.110)
    strength: [[-227, 30], [-218, 30], [-181, 35], [-168, 10], [-150, 25], [-48, 35], [-33, 25], [-13, 35], [6, 55], [9, 10]],
    // an Illyrian people on the Macedonian border (Strabo 7.5.6–7)
    borders: ['gallia_cisalpina', 'macedonia'], warName: 'the Dardani',
    // Medaurus of Rhizon and Bindus of the Iapodes are known from their inscriptions
    gods: 'their own gods of springs, mountains and the sea, such as Medaurus, the armed horseman of Rhizon, and Bindus of the Iapodes, whom Romans call Neptune',
    // Illyrian iris the best (Pliny, Natural History 21.40)
    goods: ['slaves', 'cattle and hides', 'iris root, the best for perfume', 'wool'],
    // the liburnian galley (Appian, Illyrica 3); the hill wars (Illyrica 16–24)
    army: 'pirate galleys so swift that Rome copied them for its own fleets, and hillmen who hold every pass and stronghold',
    // Teuta and the murdered envoy, 230 BC (Polybius 2.8)
    sketch: 'Pirate kings on the far shore of the Adriatic, and behind them the hill peoples of Dalmatia and Pannonia, who fight for every valley. Rome first crossed the sea to stop their piracy, after their queen Teuta had a Roman envoy murdered.', // Polybius 2.8
  },

  thracians: {
    id: 'thracians', name: 'Thrace', people: 'the Thracians', kind: 'kingdom', title: 'king', from: -227, to: 46,
    // 'Bizye, the citadel of the kings of Thrace' (Pliny, Natural History 4.47)
    capital: { name: 'Bizye', lon: 27.73, lat: 41.57 },
    rulers: [
      // Perseus' ally; his captive son sent home without ransom (Livy 42.29, 42.51, 45.42; Polybius 30.17)
      { name: 'Cotys', from: -171, to: -167, note: 'king of the Odrysae and Perseus\' ally, whose captive son the Senate sent home without ransom (Livy 42.51, 45.42; Polybius 30.17)' },
      // sent his son Sadalas with 500 horse to Pompey, 48 BC (Caesar, Civil War 3.4)
      { name: 'Cotys', from: -48, to: -48, note: 'king in Thrace, who sent his son Sadalas with five hundred horsemen to Pompey (Caesar, Civil War 3.4)' },
      // led two hundred horse from Macedonia for Pompey (Caesar, Civil War 3.4); at Philippi he fought for Brutus and
      // Cassius while his brother Rhascus fought for Antony, each, men thought, to save the other (Appian, Civil Wars
      // 4.87, 4.136)
      { name: 'Rhascuporis', from: -47, to: -42, note: 'a Sapaean prince who led Thracian horse for Pompey and then for Brutus and Cassius at Philippi, while his brother Rhascus rode for Antony, so that whichever side won, one brother could save the other (Caesar, Civil War 3.4; Appian, Civil Wars 4.87, 4.136)' },
      // uncle and guardian of the sons of Cotys, whom Lollius helped against the Bessi, 16 BC (Dio 54.20)
      { name: 'Rhoemetalces', title: 'regent', from: -16, to: -13, note: 'uncle and guardian of the dead king Cotys\' young sons, whom Marcus Lollius came to help against the Bessi in 16 BC (Dio 54.20)' },
      // restored by Piso after the Bessi rose, 11 BC (Dio 54.34); fought for Rome in AD 7 (Velleius 2.112); died AD 12
      // (Tacitus, Annals 2.64)
      { name: 'Rhoemetalces', from: -12, to: 12, note: 'king of the Sapaei and Odrysae, whom Piso restored after the Bessi rose, and who fought for Rome in the great Illyrian revolt (Dio 54.34; Velleius 2.112)' },
      // murdered his nephew Cotys and was condemned in Rome, AD 19 (Tacitus, Annals 2.64–67)
      { name: 'Rhescuporis', from: 12, to: 19, note: 'Rhoemetalces\' brother, who murdered his nephew Cotys at a feast of friendship and was taken to Rome and condemned for it (Tacitus, Annals 2.64–67)' },
      // stood by Rome against the hill tribes, AD 26 (Tacitus, Annals 4.47)
      { name: 'Rhoemetalces II', from: 19, to: 38, note: 'Rhescuporis\' son, who stood by Rome when the hill tribes rose in AD 26 (Tacitus, Annals 4.47)' },
      // given all Cotys' realm by Caligula, AD 38 (Dio 59.12); Thrace a province from AD 46
      { name: 'Rhoemetalces III', from: 38, to: 46, note: 'son of the murdered Cotys, to whom Caligula gave all his father\'s kingdom in AD 38; after him Thrace became a province (Dio 59.12)' },
    ],
    // Cotys with Perseus 171–168 BC (Livy 42.29, 42.51); Thracian raids on Macedonia beaten back by its governors from
    // Minucius to Lucullus (Florus 1.39); Curio and Lucullus beat the Bessi, 75–72 BC (Eutropius 6.2, 6.10);
    // kings serving Rome's generals by 48 BC (Caesar, Civil War 3.4); the Bessi rise and Piso's three-year war, 11–9 BC
    // (Dio 54.34; Velleius 2.98)
    footing: [[-227, 'neutral'], [-171, 'war'], [-167, 'wary'], [-110, 'hostile'], [-75, 'war'], [-71, 'wary'], [-48, 'client'], [-11, 'war'], [-8, 'client']],
    strength: [[-227, 35], [-218, 35], [-171, 35], [-167, 25], [-88, 35], [-71, 25], [-48, 30], [-11, 30], [12, 30], [46, 20]],
    // between Macedonia and the Haemus, and from AD 6 the Moesian command beyond the mountains, whose legate put down the
    // Thracian rising of AD 26 (Tacitus, Annals 4.46–51); a province itself from AD 46, when the kingdom ends
    borders: ['macedonia', 'moesia'], warName: 'the Thracians',
    // Herodotus 5.7, 7.111
    gods: 'Ares, Artemis and Dionysus, whose oracle the Bessi keep on a mountain top; their kings swear by Hermes, from whom they claim descent',
    // Ismarian wine of Maronea (Pliny, Natural History 14.53–54)
    goods: ['slaves', 'horses', 'grain from the plain of the Hebrus', 'the strong black wine of Maronea'],
    // the long rhomphaia (Livy 31.39; Plutarch, Aemilius 18)
    army: 'light-armed peltasts with javelins and the curved sica, swordsmen with the long blade the Greeks call rhomphaia, and bold horsemen',
    // Herodotus 5.3
    sketch: 'A land of horse-breeders and hill peoples between the Danube and the Aegean, ruled by kings who drink deep, quarrel with their kin and sell their captives south. Herodotus called the Thracians the greatest people on earth after the Indians, and unconquerable, if only they would ever obey one man.', // Herodotus 5.3
  },

  dacians: {
    id: 'dacians', name: 'Dacia', people: 'the Dacians', kind: 'kingdom', title: 'king', from: -227, to: 106,
    // the royal seat in the mountains, taken by Trajan in AD 106 (Dio 68.14)
    capital: { name: 'Sarmizegetusa', lon: 23.31, lat: 45.62 },
    // the Getae of the plain by the Danube until Burebista made one kingdom of Getae and Dacians (Strabo 7.3.11), whose
    // royal seat in the mountains was Sarmizegetusa (Ptolemy, Geography 3.8.4)
    seats: [[-227, 'the land of the Getae', 25.6, 44.4], [-82, 'Sarmizegetusa', 23.31, 45.62]],
    rulers: [
      // in Sulla's time (Jordanes, Getica 67); united the Getae with the priest Decaeneus, raided to Macedonia and Illyria,
      // overthrown before Caesar's war could come (Strabo 7.3.5, 7.3.11)
      { name: 'Burebista', from: -82, to: -44, died: -44, note: 'who united the Getae and Dacians with the help of the priest Decaeneus, raided as far as Macedonia and Illyria, and fell to a rising of his nobles in 44 BC, before Caesar\'s war on him could come (Strabo 7.3.11)' },
      // promised Antony a great army before Actium (Plutarch, Antony 63)
      { name: 'Dicomes', from: -31, to: -31, note: 'king of the Getae, who promised Antony a great army if he would fight Octavian on land rather than at sea (Plutarch, Antony 63)' },
      // Antony wrote that Octavian had once promised him Julia (Suetonius, Augustus 63); his men came over the frozen
      // Danube until Lentulus drove them back (Florus 2.28); "the army of Dacian Cotiso has fallen" (Horace, Odes 3.8.18)
      { name: 'Cotiso', from: -30, to: -29, note: 'king of the Dacians, whose raiders came down whenever the Danube froze; Antony claimed that Octavian had once promised him his daughter Julia (Suetonius, Augustus 63; Florus 2.28)' },
      // gave up the kingship of his own will to Decebalus (Dio 67.6)
      { name: 'Duras', from: 85, to: 86, note: 'the king who gave up his throne of his own free will to Decebalus, the better man in war (Dio 67.6)' },
      // Duras gave up the kingship to him (Dio 67.6); Domitian's peace and yearly subsidy (Dio 67.7, 68.6); Trajan's wars, his death
      // in AD 106 (Dio 68.6–14)
      { name: 'Decebalus', from: 87, to: 106, note: 'shrewd in war, who made Domitian pay him yearly; when Trajan took his capital in AD 106 he killed himself (Dio 67.6–7, 68.6, 68.14)' },
    ],
    // Burebista's raids into Thrace and Illyria (Strabo 7.3.11); his kingdom split after 44 BC (Strabo 7.3.11); Crassus
    // fights the Getae, 29–28 BC (Dio 51.23–27); the Dacians cross the frozen Danube, 10 BC (Dio 54.36); and attack Moesia,
    // AD 69 (Tacitus, Histories 3.46); they kill the governor Oppius Sabinus, AD 85 (Suetonius, Domitian 6); Domitian's
    // paid peace, AD 89 (Dio 67.7); Trajan's wars AD 101–102 and 105–106, with the peace of 102 between (Dio 68.6–14)
    footing: [[-227, 'neutral'], [-60, 'hostile'], [-44, 'wary'], [-29, 'war'], [-27, 'hostile'], [-10, 'war'], [-9, 'hostile'],
      [69, 'war'], [70, 'hostile'], [85, 'war'], [89, 'client'], [101, 'war'], [102, 'client'], [105, 'war']],
    // once able to field 200,000 men, in Strabo's day 40,000 (Strabo 7.3.13): at their height under Burebista and Decebalus
    strength: [[-227, 20], [-218, 20], [-82, 30], [-50, 70], [-44, 30], [-10, 30], [85, 55], [100, 70], [102, 45], [105, 50], [106, 5]],
    // their wars with Rome are fought in Moesia (Tacitus, Histories 3.46; Suetonius, Domitian 6), under the name of
    // Moesia's enemies; after AD 106 the Dacians beyond the new province are 'the free Dacians' of data/world.ts
    borders: ['macedonia', 'pannonia', 'moesia'], warName: 'the Dacians',
    // Burebista crossed the Danube and laid Thrace waste as far as Macedonia and Illyria (Strabo 7.3.11): before him the
    // Dacians were no neighbours of the Roman province; from AD 6 Moesia, a command of its own (Dio 55.29.3), lies
    // between them and Macedonia, and they cross into Moesia (Dio 55.30.4)
    borderFrom: { macedonia: -60 },
    borderTo: { macedonia: 5 },
    // Herodotus 4.94; Strabo 7.3.11 (the vines cut down)
    gods: 'Zalmoxis, the god who promises them they will not die but go to him, and to whom they send a messenger every fifth year on the points of spears; his priests once made them cut down their vines',
    goods: ['gold and silver from the mountains', 'salt', 'slaves', 'cattle and hides'],
    // the falx and the dragon standards, as Trajan's Column shows them
    army: 'stone forts on every ridge, foot soldiers with the curved two-handed falx that can shear through a helmet, and dragon standards that hiss in the wind',
    sketch: 'The Dacians and their kin the Getae hold the mountains and plains north of the Danube, in stone forts around a sacred capital, and believe that death only sends them to their god. Most years they are many small kingdoms; when one great king unites them, they cross the frozen river in winter and raid deep into the provinces.',
  },

  britons: {
    id: 'britons', name: 'Britain', people: 'the Britons', kind: 'tribes', title: 'king', from: -227, to: 61,
    // Cunobelinus' town, taken by Claudius in AD 43 (Dio 60.21)
    capital: { name: 'Camulodunum', lon: 0.9, lat: 51.89 },
    // No town of the Britons was known before Cassivellaunus' stronghold "protected by woods and marshes" beyond the
    // Thames (Caesar, Gallic War 5.11, 5.21); Camulodunum from the kings who struck their coins there in the last years
    // BC, Cunobelinus' seat (Suetonius, Caligula 44), until Claudius took it in AD 43 and made it a colony of veterans
    // (Dio 60.21; Tacitus, Annals 12.32); then the free Britons are Caratacus' in the western hills (Annals 12.33) and,
    // in AD 60, Boudica's Iceni (Annals 14.31).
    seats: [[-227, 'the woods beyond the Tamesis', -0.3, 51.8], [-20, 'Camulodunum', 0.9, 51.89], [43, 'the western hills', -3.4, 52.3], [60, 'the land of the Iceni', 1.0, 52.6]],
    rulers: [
      // chosen to lead the war against Caesar, 54 BC; gave hostages and tribute (Caesar, Gallic War 5.11–22)
      { name: 'Cassivellaunus', from: -54, to: -54, note: 'chosen by the tribes to lead the war against Caesar in 54 BC; beaten at his stronghold, he gave hostages and promised tribute (Caesar, Gallic War 5.11–22)' },
      // 'king of the Britons', whose son Adminius fled to Caligula in AD 40 (Suetonius, Caligula 44); dead by AD 43 (Dio 60.20)
      { name: 'Cunobelinus', from: 9, to: 40, note: 'the king at Camulodunum whom Suetonius calls king of the Britons; his banished son Adminius fled to Caligula in AD 40 (Suetonius, Caligula 44)' },
      // Cunobelinus' son, beaten with his brother Caratacus by Plautius; he died soon after the crossing of the Thames
      // (Dio 60.20–21)
      { name: 'Togodumnus', from: 41, to: 42, note: 'son of Cunobelinus, who with his brother Caratacus met the army of Claudius and fell soon after it forced the Thames (Dio 60.20–21)' },
      // fought from AD 43 (Dio 60.20–21); handed over by Cartimandua in the ninth year of the war, AD 51 (Tacitus, Annals 12.33–37)
      { name: 'Caratacus', from: 43, to: 51, livedOn: true, note: 'Cunobelinus\' son, who fought on in the western hills for eight years until Cartimandua of the Brigantes handed him over in chains; his speech to Claudius won his life (Tacitus, Annals 12.33–37)' },
      // the revolt of AD 60–61 (Tacitus, Annals 14.31–37; Agricola 16; Dio 62.1–12)
      { name: 'Boudica', from: 60, to: 61, queen: true, note: 'queen of the Iceni, flogged by Roman officers and her daughters raped; she burned Camulodunum, Londinium and Verulamium before Suetonius Paulinus broke her army (Tacitus, Annals 14.31–37)' },
    ],
    // Caesar's crossings 55–54 BC (Gallic War 4.20–36, 5.8–23); chiefs who court Augustus and send back Germanicus' shipwrecked
    // men, AD 16 (Strabo 4.5.3; Tacitus, Annals 2.24); Caligula's threatened crossing, AD 40 (Suetonius, Caligula 44, 46);
    // Claudius' invasion AD 43 (Dio 60.19–23); the war in the west after Caratacus (Tacitus, Annals 12.38–40); Boudica AD 60–61
    footing: [[-227, 'neutral'], [-55, 'war'], [-53, 'wary'], [16, 'friend'], [40, 'hostile'], [43, 'war'], [52, 'hostile'], [60, 'war']],
    strength: [[-227, 30], [-218, 30], [-54, 40], [10, 40], [40, 45], [43, 40], [51, 25], [60, 45], [61, 10]],
    borders: ['britannia', 'gallia_transalpina'], warName: 'the Iceni',
    // the Province faced Britain across the Channel only once Caesar had the Belgae and the Veneti, 57–56 BC (Gallic War 2–3)
    borderFrom: { gallia_transalpina: -56 },
    // druidism thought to come from Britain (Caesar, Gallic War 6.13); Boudica's prayer to Andraste (Dio 62.6)
    gods: 'gods like those of the Gauls, served by druids, whose teaching Caesar heard began in Britain; and Andraste, the goddess of victory',
    // Strabo 4.5.2
    goods: ['grain and cattle', 'gold, silver and iron', 'hides', 'slaves', 'hunting dogs'],
    // Caesar, Gallic War 4.33
    army: 'war-chariots that race along the line hurling javelins and set their warriors down to fight on foot, and long-sworded infantry',
    // tin (Diodorus 5.22); chariots like the heroes' at Troy (Diodorus 5.21)
    sketch: 'An island at the edge of the world beyond Gaul, rich in tin, cattle and slaves, ruled by kings who fight each other as readily as strangers. Its warriors still ride to battle in chariots, as the heroes did at Troy.', // Diodorus 5.21
  },

  caledonians: {
    id: 'caledonians', name: 'Caledonia', people: 'the Caledonians', kind: 'tribes', title: 'chief', from: 79,
    // 'the Caledonian forest' (Pliny, Natural History 4.102)
    capital: { name: 'the Caledonian forest', lon: -4.2, lat: 56.9 },
    rulers: [
      // Mons Graupius, Agricola's seventh season, AD 83 or 84 (Tacitus, Agricola 29–38)
      { name: 'Calgacus', from: 83, to: 84, note: 'first among the many chiefs at Mons Graupius, to whom Tacitus gives the words "they make a desert and call it peace" (Tacitus, Agricola 29–30)' },
    ],
    // From AD 297 Roman writers call the peoples beyond the walls Picts (Panegyrici Latini 8(4).11.4); the game's enemy list
    // has 'the Picts' from that year, and this power stands for them too.
    // Agricola's campaigns AD 79–84 (Tacitus, Agricola 22–38) and recall (39–40); Hadrian's wall (Historia Augusta, Hadrian
    // 11.2); Lollius Urbicus and the Antonine wall AD 139–142 (Historia Augusta, Antoninus Pius 5.4); the tribes cross the wall
    // and kill a general, AD 180–184 (Dio 73.8); Lupus buys peace from the Maeatae, AD 197 (Dio 76.5); Severus' war AD 208–211
    // (Dio 77.11–15; Herodian 3.14–15) and Caracalla's withdrawal; Constantius against the Picts, AD 305 (Panegyrici Latini
    // 6(7).7); the Picts and Scots break the peace, AD 360 (Ammianus 20.1), and the great raid of AD 367 until Theodosius
    // restores the province (Ammianus 27.8, 28.3)
    footing: [[79, 'war'], [85, 'hostile'], [139, 'war'], [143, 'hostile'], [180, 'war'], [185, 'hostile'], [197, 'wary'],
      [208, 'war'], [211, 'hostile'], [305, 'war'], [306, 'hostile'], [360, 'war'], [370, 'hostile']],
    strength: [[79, 40], [84, 25], [120, 35], [180, 40], [210, 30], [297, 40], [367, 50]],
    borders: ['britannia'], warName: 'the Caledonians',
    // Tacitus, Agricola 11
    gods: 'the gods of the Britons and the Gauls, Tacitus believed, with the same rites and the same trust in them',
    // dusky British pearls (Tacitus, Agricola 12)
    goods: ['slaves', 'hides and furs', 'small dark pearls', 'hunting dogs'],
    // great pointless swords and small shields (Tacitus, Agricola 36); days in the bogs (Dio 77.12)
    army: 'swordsmen with huge blunt-tipped swords and small shields, war-chariots on the plain, and men who will stand in a bog up to their necks for days',
    // red hair and great limbs (Agricola 11); the boldest as leaders (Dio 77.12)
    sketch: 'The peoples of the far north of Britain, beyond the firths and the last forts: their red hair and great limbs made Tacitus think them Germans. They live by their herds and by raiding in hills no road has reached, and choose their boldest men to lead them.', // Tacitus, Agricola 11; Dio 77.12
  },

  celts: {
    id: 'celts', name: 'the Alps', people: 'the Alpine peoples', kind: 'tribes', title: 'chief', from: -227, to: -15,
    capital: { name: 'the Alps', lon: 10.0, lat: 46.5 },
    // no chief of theirs is known by name and year
    rulers: [],
    // they harry Hannibal in the passes, 218 BC (Polybius 3.50–53); Appius Claudius and the Salassi, 143 BC (Livy,
    // Periochae 53; Orosius 5.4.7); Marcius Rex and the Stoeni, 118 BC (Periochae 62; Orosius 5.14.5); the Salassi 35–34 BC
    // (Appian, Illyrica 17); Varro Murena sells 36,000 Salassi, 25 BC (Dio 53.25; Strabo 4.6.7); the Camunni and
    // Vennii, 16 BC (Dio 54.20); Drusus and Tiberius conquer the Raeti and Vindelici, 15 BC (Dio 54.22; Velleius 2.95); the
    // trophy at La Turbie names the conquered Alpine peoples (Pliny, Natural History 3.136–137)
    footing: [[-227, 'neutral'], [-225, 'wary'], [-143, 'war'], [-142, 'wary'], [-118, 'war'], [-117, 'wary'], [-35, 'war'], [-33, 'hostile'],
      [-25, 'war'], [-24, 'hostile'], [-16, 'war']],
    strength: [[-227, 30], [-218, 30], [-100, 30], [-25, 20], [-16, 20], [-15, 5]],
    borders: ['gallia_cisalpina', 'gallia_transalpina'], warName: 'Alpine tribes',
    // Poeninus on the summit of the pass (Livy 21.38)
    gods: 'Poeninus, whom the mountaineers worship on the summit of the pass, and the spirits of peaks, springs and passes',
    // Strabo 4.6.9; rock crystal (Pliny, Natural History 37.23–27)
    goods: ['cheese', 'resin and pitch', 'pine for torches', 'honey and wax', 'rock crystal'],
    // Polybius 3.51–53; Livy 21.33–35
    army: 'hillmen who roll boulders down from the heights and ambush columns in the defiles of their passes',
    // Decimus Brutus pays a drachma a head, 43 BC (Strabo 4.6.7)
    sketch: 'The peoples of the high Alps, the Salassi, the Raeti, the Vindelici and dozens of smaller valleys, live by their herds and by the tolls, or the plunder, they take from anyone who uses their passes. They harried Hannibal\'s army through the mountains, and they raid down into the plains whenever Rome looks away.', // Polybius 3.50–53
  },

  sarmatians: {
    id: 'sarmatians', name: 'Sarmatia', people: 'the Sarmatians', kind: 'tribes', title: 'king', from: -100,
    // the Iazyges hold the plains between the Danube and the Pathissus (Pliny, Natural History 4.80)
    capital: { name: 'the Iazygian plain', lon: 20.0, lat: 46.6 },
    rulers: [
      // the Iazyges chained their king Banadaspus for treating with Marcus (Dio 72.16)
      { name: 'Banadaspus', from: 173, to: 174, livedOn: true, note: 'a king of the Iazyges whom his own people put in chains for seeking terms from Marcus (Dio 72.16)' },
      // the Iazyges beaten; Zanticus comes as a suppliant, AD 175 (Dio 72.16)
      { name: 'Zanticus', from: 175, to: 175, note: 'king of the Iazyges, who came to Marcus as a suppliant in AD 175, gave back 100,000 captives and sent 8,000 horsemen, 5,500 of them to Britain (Dio 72.16)' },
      // crossed the Danube in boats, tried to burn a town's walls, and was killed beyond the river by Constantine
      // (Zosimus 2.21)
      { name: 'Rausimod', from: 322, to: 322, note: 'king of the Sarmatians, who crossed the Danube in boats and tried to burn the wooden upper walls of a Roman town, and whom Constantine hunted down and killed beyond the river (Zosimus 2.21)' },
      // made king of the free Sarmatians by Constantius II, AD 358 (Ammianus 17.12)
      { name: 'Zizais', from: 358, to: 358, note: 'a young prince whom Constantius made king of the free Sarmatians in AD 358, after their slaves had driven them out (Ammianus 17.12)' },
    ],
    // raids over the frozen Danube in Ovid's exile (Ovid, Tristia 3.10); the Roxolani in Moesia, AD 68–69 (Tacitus,
    // Histories 1.79); a legion lost, AD 92 (Suetonius, Domitian 6; Dio 67.5); Hadrian's war and subsidy to the Roxolani,
    // AD 117–118 (Historia Augusta, Hadrian 6.6–8); the Iazyges in the Marcomannic wars to Zanticus' peace (Dio 72.7, 72.16)
    // and again AD 178–179 (Dio 72.18–19); Maximinus (Historia Augusta, Maximini 13); Carus (Historia Augusta, Carus 9.4); Constantine, AD 322
    // (Zosimus 2.21); Constantius II and the Limigantes, AD 358–359 (Ammianus 17.12–13); Sarmatians and Quadi in Pannonia,
    // AD 374 (Ammianus 29.6); the Alans with the Goths at Adrianople, AD 378 (Ammianus 31.12)
    footing: [[-100, 'neutral'], [9, 'wary'], [68, 'war'], [70, 'wary'], [92, 'war'], [93, 'wary'], [117, 'war'], [118, 'client'],
      [169, 'war'], [175, 'client'], [178, 'war'], [180, 'wary'], [236, 'war'], [237, 'hostile'], [283, 'war'], [284, 'hostile'],
      [322, 'war'], [323, 'hostile'], [358, 'war'], [359, 'client'], [374, 'war'], [375, 'hostile'], [378, 'war'], [382, 'hostile']],
    strength: [[-100, 30], [69, 40], [100, 45], [170, 55], [175, 35], [250, 45], [358, 35], [378, 55]],
    // the Sarmatians first cross into Moesia with the Dacians in AD 6, while Tiberius is held in Pannonia (Dio 55.30.4),
    // the year Moesia became a command of its own (data/world.ts): they face Moesia, Pannonia and Dacia, never Macedonia
    borders: ['moesia', 'pannonia', 'dacia'], warName: 'the Sarmatians',
    // Ammianus 31.2.23–24
    gods: 'a naked sword fixed in the earth, which the Alans worship as their god of war, and bundles of willow rods by which they read the future',
    goods: ['horses', 'hides and furs', 'slaves', 'cattle'],
    // Tacitus, Histories 1.79; scale armour of horn (Pausanias 1.21.6)
    army: 'armoured lancers, men and horses covered in scales of horn or iron, who charge with long lances held in both hands; unstoppable on open ground and helpless when unhorsed',
    // kin of the Scythians, speaking a broken Scythian (Herodotus 4.117)
    sketch: 'Horse peoples of the steppe who speak a broken Scythian and drive their wagons westward, tribe by tribe, towards the Danube: the Iazyges, the Roxolani and others behind them. On open ground their armoured lancers break any line; in a marsh, or thrown from the saddle, they are nothing.', // Herodotus 4.117; Tacitus, Histories 1.79
  },

  goths: {
    id: 'goths', name: 'the Goths', people: 'the Goths', kind: 'tribes', title: 'king', from: 238,
    // the plains north of the lower Danube, where the Tervingi lived (Ammianus 31.3)
    capital: { name: 'the lands beyond the Danube', lon: 27.5, lat: 46.8 },
    // across the river in 376; given land in Moesia by the treaty of 382 (Consularia Constantinopolitana)
    seats: [[238, 'the lands beyond the Danube', 27.5, 46.8], [376, 'the country south of the Danube', 25.6, 43.4]],
    rulers: [
      // when Philip stopped their yearly payment, he crossed the Danube and laid Moesia waste (Jordanes, Getica 89–90)
      { name: 'Ostrogotha', from: 248, to: 249, note: 'the king who, Jordanes says, crossed the Danube and laid Moesia waste when the emperor Philip stopped the Goths\' yearly payment (Jordanes, Getica 89–90)' },
      // took Philippopolis; Decius killed at Abritus, AD 251 (Jordanes, Getica 101–103; Aurelius Victor 29)
      { name: 'Cniva', from: 250, to: 251, note: 'who took Philippopolis and trapped Decius and his son in the marshes at Abritus in AD 251, where both fell (Jordanes, Getica 101–103; Aurelius Victor 29)',
        retold: { war: 'goths', chapter: 'abritus', other: 'who took Philippopolis and was beaten by the Romans in the marshes at Abritus in AD 251' } },
      // killed by Aurelian beyond the Danube with 5,000 men, AD 271 (Historia Augusta, Aurelian 22)
      { name: 'Cannabaudes', from: 271, to: 271, note: 'the Gothic chief whom Aurelian killed beyond the Danube with five thousand of his men in AD 271 (Historia Augusta, Aurelian 22)' },
      // his son a hostage under the treaty of AD 332 (Origo Constantini 31)
      { name: 'Ariaric', from: 332, to: 332, note: 'the king who made peace with Constantine in AD 332 and gave his own son as a hostage (Origo Constantini 31)' },
      // after Ariaric and his son Aoric, he broke the Vandals of Visimar on the Marisia (Jordanes, Getica 113–115); his
      // years are guessed from Jordanes' order of kings
      { name: 'Geberic', from: 335, to: 350, note: 'who, Jordanes says, came after Ariaric and his son Aoric and broke the Vandals of King Visimar on the river Marisia, so that the survivors begged Constantine for land in Pannonia (Jordanes, Getica 113–115)' },
      // king of the Greuthungi, "a most warlike king"; his first years are not known, and when the Huns came he took his
      // own life (Ammianus 31.3.1–2)
      { name: 'Ermanaric', from: 351, to: 375, note: 'king of the Greuthungi, a most warlike king whose many deeds made all his neighbours fear him, and whose wide and fertile lands the Huns overran (Ammianus 31.3.1–2)' },
      // judge of the Tervingi; Valens' war AD 367–369 and the treaty on a boat mid-Danube (Ammianus 27.5); broken by the
      // Huns, AD 376 (Ammianus 31.3)
      { name: 'Athanaric', from: 367, to: 376, died: 381, note: 'judge of the Tervingi, who fought Valens for three years and would make peace only on a boat in mid-Danube, having sworn never to set foot on Roman soil (Ammianus 27.5)' },
      // across the Danube AD 376; Adrianople, 9 August 378 (Ammianus 31.4, 31.12–13)
      { name: 'Fritigern', from: 376, to: 378, note: 'who led the Tervingi across the Danube in AD 376, fleeing the Huns, and destroyed Valens and two-thirds of his army at Adrianople in AD 378 (Ammianus 31.4, 31.12–13)' },
      // in arms from AD 395 (Zosimus 5.5); died AD 410 (Jordanes, Getica 157–158)
      { name: 'Alaric', from: 395, to: 410, died: 410, note: 'who led the Goths in Rome\'s service and against it, and plundered Greece in AD 395–396 (Zosimus 5.5–6)' },
    ],
    // Histria sacked, AD 238 (Historia Augusta, Maximus and Balbinus 16.3), and paid a yearly subsidy that the Carpi envied (Petrus Patricius, fragment 8);
    // Cniva AD 250–251; Gallus pays them to go (Zosimus 1.24); the sea raids from AD 255 (Zosimus 1.31–35, 1.42–46); Aurelian
    // AD 271 and Dacia given up (Historia Augusta, Aurelian 22, 39); Constantine's wars, AD 323 (Origo Constantini 21) and
    // AD 332, and the treaty (Origo Constantini 31; Eusebius, Life of Constantine 4.5); Valens' war AD 367–369 (Ammianus
    // 27.5); the Tervingi admitted AD 376 (Ammianus 31.4); war AD 377–382 (Ammianus 31.5–16) until the treaty of 3 October
    // 382 (Consularia Constantinopolitana); Alaric's rising AD 395 (Zosimus 5.5) and his command in Illyricum, AD 397
    // (Claudian, Against Eutropius 2.214–218)
    footing: [[238, 'war'], [240, 'hostile'], [250, 'war'], [252, 'hostile'], [255, 'war'], [272, 'hostile'], [323, 'war'],
      [324, 'hostile'], [332, 'war'], [333, 'ally'], [367, 'war'], [370, 'wary'], [376, 'friend'], [377, 'war'], [382, 'ally'],
      [395, 'war'], [397, 'wary']],
    // Claudius beats them at Naissus, AD 268/269 (Historia Augusta, Claudius 6–12; Zosimus 1.43–45); the Huns break the
    // Greuthungi and Tervingi, AD 375–376 (Ammianus 31.3)
    strength: [[238, 40], [251, 60], [269, 50], [271, 45], [332, 50], [367, 60], [375, 45], [378, 75], [382, 60], [395, 65]],
    // over the lower Danube into Moesia (Zosimus 1.23–24; Jordanes, Getica 101–103) and by sea to Asia; their raid by sea
    // on Macedonia and Athens in 267–268 is Macedonia's 'Gothic sea-raiders' (data/world.ts), not a border. Asia lies on
    // no shore of theirs: their ships reached it only in the years of the sea raids, from the first through the Bosporus
    // (Zosimus 1.34–35) to the burning of the temple of Artemis at Ephesus (Jordanes, Getica 107) and Tacitus' war of
    // AD 275 (Zosimus 1.63), the years of Asia's 'Gothic sea-raiders' (data/world.ts) (consultant review 37)
    borders: ['moesia', 'dacia', 'asia'], borderFrom: { asia: 255 }, borderTo: { asia: 275 }, warName: 'the Goths',
    // Jordanes, Getica 41
    gods: 'their ancestral gods, chief among them a war god honoured with the blood of captives',
    goods: ['slaves', 'horses', 'furs', 'cattle and hides'],
    // the wagon-laager at Adrianople (Ammianus 31.12); the sea raids (Zosimus 1.34–35)
    army: 'great hosts of foot and horse that march with their families inside a ring of wagons, and long ships that raid the coasts of the Black Sea and the Aegean',
    sketch: 'A people from the far north who came down to the Black Sea and burst across the Danube, burning Histria. They come by land in wagon-trains with their families and by sea in long ships, and an emperor can buy a few years of peace from them with a battle or with gold.', // Historia Augusta, Maximus and Balbinus 16
  },
};
