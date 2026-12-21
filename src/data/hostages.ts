// The peoples who gave Rome hostages, and the names their chiefs' sons bore (engine/hostage.ts). Every name below is a
// man of that people attested in the ancient writers; most are the very chiefs, princes and hostages Rome dealt with.
// Rome took the sons of the beaten as pledges as a matter of course: Caesar took hostages from almost every Gallic
// people he fought (Gallic War 1.14, 2.5, 2.15, 5.4), Augustus received kings' sons from the Britons and the Germans
// (Res Gestae 32), and Constantine held the son of the Gothic king Ariaric (Anonymus Valesianus 6.31).

/** A people whose names a chief's son takes, and the men of it the writers name. */
export const NAME_POOLS: Record<string, readonly string[]> = {
  // Gaul: Cingetorix and Indutiomarus of the Treveri (Caesar, Gallic War 5.3), Litaviccus, Eporedorix and Viridomarus
  // of the Aedui (7.37–39), Casticus son of Catamantaloedes of the Sequani (1.3), Commius of the Atrebates (4.21),
  // Lucterius of the Cadurci (7.5), Dumnorix of the Aedui (1.3)
  celtic: ['Cingetorix', 'Indutiomarus', 'Litaviccus', 'Eporedorix', 'Viridomarus', 'Casticus', 'Commius', 'Lucterius', 'Dumnorix'],
  // Britain: Mandubracius of the Trinovantes, who came to Caesar for help (Gallic War 5.20); Adminius son of
  // Cunobelinus, who fled to Gaius (Suetonius, Gaius 44); Togodumnus and Caratacus, his brothers (Dio 60.20);
  // Tincomarus, who fled to Augustus (Res Gestae 32); Cogidubnus (Tacitus, Agricola 14); Venutius (Annals 12.40)
  british: ['Mandubracius', 'Adminius', 'Togodumnus', 'Caratacus', 'Tincomarus', 'Cogidubnus', 'Venutius'],
  // the far north of Britain: Calgacus (Tacitus, Agricola 29) and Argentocoxus, whose wife spoke to Julia Domna (Dio 77.16)
  caledonian: ['Calgacus', 'Argentocoxus'],
  // the Germans: Segimundus son of Segestes (Tacitus, Annals 1.57), Flavus the brother of Arminius, who served Rome
  // (Annals 2.9), Inguiomerus (1.60), Catumerus of the Chatti (11.16), Chariovalda of the Batavi (2.11), Maroboduus,
  // who spent his youth in Rome (Strabo 7.1.3), Segimer (Velleius 2.118); Sesithacus son of Segimer, Ucromirus of the
  // Chatti and Deudorix of the Sugambri, led in Germanicus' triumph (Strabo 7.1.4)
  germanic: ['Segimundus', 'Flavus', 'Inguiomerus', 'Catumerus', 'Chariovalda', 'Maroboduus', 'Segimer', 'Sesithacus', 'Ucromirus', 'Deudorix'],
  // the Cimbri and Teutones: Boiorix (Livy, Periochae 67; Plutarch, Marius 25), Lugius and Claodicus (Orosius 5.16)
  cimbric: ['Boiorix', 'Lugius', 'Claodicus'],
  // the Alamanni: Agenarichus, son of Mederichus, renamed Serapio because his father had been a hostage in Gaul;
  // Vadomarius, Gundomadus, Hortarius, Vestralpus, Suomarius, Urius (Ammianus 16.12.1, 16.12.25, 14.10.1, 17.10)
  alamannic: ['Agenarichus', 'Vadomarius', 'Gundomadus', 'Hortarius', 'Vestralpus', 'Suomarius', 'Urius'],
  // the Franks: Ascaric and Merogaisus, kings put to death by Constantine (Panegyrici Latini 6(7).10–11; Eutropius
  // 10.3), Gennobaudes (Panegyrici Latini 10(2).10), Mallobaudes (Ammianus 31.10.6)
  frankish: ['Ascaric', 'Merogaisus', 'Gennobaudes', 'Mallobaudes'],
  // the Goths: Argaith and Guntheric, who led the Goths over the Danube under Philip (Jordanes, Getica 91); Respa, Veduc
  // and Thuruar, who led the sea raid that burned the temple at Ephesus (Getica 107); Aoric son of Ariaric, a hostage at
  // Constantine's court (Anonymus Valesianus 6.31; Jordanes, Getica 112), Alavivus (Ammianus 31.4.1), Munderic (31.3.5),
  // Colias and Sueridus (31.6.1), Fritigern (31.4.8)
  gothic: ['Argaith', 'Guntheric', 'Respa', 'Veduc', 'Thuruar', 'Aoric', 'Alavivus', 'Munderic', 'Colias', 'Sueridus', 'Fritigern'],
  // Spain: Allucius the Celtiberian (Livy 26.50), Indibilis and Mandonius of the Ilergetes (Livy 22.21, 28.24),
  // Retogenes (Appian, Iberica 94), Olyndicus (Florus 1.33.14), Thurrus (Livy 40.49), Audax and Ditalcus, Viriathus'
  // friends (Appian, Iberica 74), Corocotta the Cantabrian (Dio 56.43); and five of the Spanish horsemen whom Pompeius
  // Strabo made citizens before Asculum in 89 BC, plain men of no fame, for the years between (the bronze of the Turma
  // Salluitana, CIL I² 709; engine/hospites.ts has them too)
  iberian: ['Allucius', 'Indibilis', 'Mandonius', 'Retogenes', 'Olyndicus', 'Thurrus', 'Audax', 'Ditalcus', 'Corocotta', 'Sosimilus', 'Urgidar', 'Illurtibas', 'Estopeles', 'Turtumelis'],
  // Numidia: Gulussa and Mastanabal, Masinissa's sons, and Adherbal, Hiempsal and Massiva of his house (Sallust,
  // Jugurtha 5, 35); Oxyntas son of Jugurtha (Appian, Civil Wars 1.42); Tacfarinas (Tacitus, Annals 2.52)
  numidian: ['Gulussa', 'Mastanabal', 'Adherbal', 'Hiempsal', 'Massiva', 'Oxyntas', 'Tacfarinas'],
  // the Moors: Baga (Livy 29.30), Volux son of Bocchus (Sallust, Jugurtha 101, 105), Bogud (Caesar, African War 23),
  // Mastanesosus (Cicero, Against Vatinius 12)
  moorish: ['Baga', 'Volux', 'Bogud', 'Mastanesosus'],
  // the Moors under the emperors: Mazippa, Tacfarinas' Moorish ally (Tacitus, Annals 2.52), Aedemon, who rose to avenge
  // King Ptolemy (Pliny, Natural History 5.11), Salabus (Cassius Dio 60.9), Faraxen, taken near Auzia in AD 260 (an
  // inscription of Auzia), and Nubel's house, Firmus, Gildo, Mascezel, Zammac, Mazuca and Dius (Ammianus 29.5.2–15;
  // Orosius 7.36), so a boy of AD 346 is not called by the name of a king of 38 BC (consultant 37, L13)
  mauretanian: ['Mazippa', 'Aedemon', 'Salabus', 'Faraxen', 'Nubel', 'Firmus', 'Gildo', 'Mascezel', 'Zammac', 'Mazuca', 'Dius'],
  // Thrace: Bitis son of Cotys, a hostage in Rome in 168 BC (Livy 45.42), Sadalas son of Cotys (Caesar, Civil War 3.4),
  // Rhoemetalces and Rhescuporis (Tacitus, Annals 2.64), Diegylis and his son Zibelmius (Diodorus 33.14–15)
  thracian: ['Bitis', 'Sadalas', 'Rhoemetalces', 'Rhescuporis', 'Diegylis', 'Zibelmius', 'Cotys'],
  // Dacians and Getae: Cotiso (Suetonius, Augustus 63), Scorilo (Frontinus, Stratagems 1.10.4), Dicomes (Plutarch,
  // Antony 63), Rholes, Dapyx and Zyraxes (Dio 51.24–26), Vezinas (Dio 67.10), Diurpaneus (Orosius 7.10)
  dacian: ['Cotiso', 'Scorilo', 'Dicomes', 'Rholes', 'Dapyx', 'Zyraxes', 'Vezinas', 'Diurpaneus'],
  // Illyria: Pleuratus and Caravantius, Genthius' kin (Livy 44.30), Pinnes (Dio 55.34), Monunius and Longarus of the
  // Dardani (Livy 31.28, 44.30), Bato (Dio 55.29)
  illyrian: ['Pleuratus', 'Caravantius', 'Pinnes', 'Monunius', 'Longarus', 'Bato'],
  // the Sarmatians: Zanticus and Banadaspus of the Iazyges (Dio 72.16), Zizais, Rumo, Zinafer and Fragiledus (Ammianus
  // 17.12.9–11)
  sarmatian: ['Zanticus', 'Banadaspus', 'Zizais', 'Rumo', 'Zinafer', 'Fragiledus'],
  // Parthia and Armenia: Pacorus son of Orodes (Plutarch, Crassus 33), Vardanes (Tacitus, Annals 11.8), Meherdates,
  // raised in Rome (Annals 12.10), Monaeses (Plutarch, Antony 37), Orobazus (Plutarch, Sulla 5), Sinnaces and
  // Abdagaeses (Annals 6.31, 6.36), Artavasdes and Tigranes of Armenia (Plutarch, Crassus 19; Annals 2.3)
  iranian: ['Pacorus', 'Vardanes', 'Meherdates', 'Monaeses', 'Orobazus', 'Sinnaces', 'Abdagaeses', 'Artavasdes', 'Tigranes'],
  // Persia under the Sasanians: Narseh, who fought Galerius (Eutropius 9.24–25), Hormizd, Shapur II's brother (Zosimus
  // 2.27), Nohodares (Ammianus 14.3.1), Tamsapor (16.9.3), Merena (25.1.11)
  persian: ['Narseh', 'Hormizd', 'Nohodares', 'Tamsapor', 'Merena'],
  // the Arabs of the desert edge: Syllaeus the Nabataean (Strabo 16.4.23), Obodas and Aretas (Josephus, Antiquities
  // 16.220, 16.294), Iamblichus and Sampsigeramus of Emesa (Cicero, Letters to Friends 15.1; Strabo 16.2.10),
  // Alchaudonius (Dio 40.20)
  arab: ['Syllaeus', 'Obodas', 'Aretas', 'Iamblichus', 'Sampsigeramus', 'Alchaudonius'],
  // Carthage, whose hostages Rome took in 201 and 149 BC (Livy 30.37; Polybius 36.4): names of its great houses (Hanno,
  // Livy 21.3; Mago, Hannibal's brother, Livy 23.11; Himilco, Livy 24.35; Bomilcar, Livy 23.41; Gisgo, Polybius 1.66;
  // Hasdrubal, Livy 21.2)
  punic: ['Hanno', 'Mago', 'Himilco', 'Bomilcar', 'Gisgo', 'Hasdrubal'],
  // Palmyra: Vaballathus, Zenobia's son (Historia Augusta, Aurelian 38), Hairan, Odaenathus' son (a Palmyrene
  // inscription; Herodes in Historia Augusta, Thirty Tyrants 16), Zabdas, Zenobia's general (Zosimus 1.51)
  palmyrene: ['Vaballathus', 'Hairan', 'Zabdas'],
};

/** The years a pool's names belong to: the men it lists lived then, and the peoples they led stood then. A war outside
 *  them takes its names from another people of the same power whose years fit, so the Germans of 113–101 BC are the
 *  Cimbri and Teutones and not the Cherusci, whom no writer names before Caesar (Gallic War 6.10). A pool not listed
 *  serves every age. */
export const POOL_YEARS: Partial<Record<string, [from: number, until: number]>> = {
  cimbric: [-120, -100],
  germanic: [-58, 200],
  alamannic: [213, 500],
  frankish: [256, 500],
  gothic: [238, 500],
  palmyrene: [200, 273],
  persian: [224, 700],
  moorish: [-220, 0],
  mauretanian: [1, 500],
};

/** The years of a man the writers date, where a pool spans centuries: a boy is given his name only within NAME_SPAN
 *  years of them (engine/hostage.ts), so a Spanish chief's son of 63 BC is not called Indibilis, who died fighting in
 *  205 BC. A name not listed serves every age of its pool. */
export const NAME_YEARS: Record<string, [from: number, to: number]> = {
  Allucius: [-209, -209], Indibilis: [-218, -205], Mandonius: [-218, -205], Thurrus: [-179, -179], Olyndicus: [-170, -170],
  Audax: [-139, -139], Ditalcus: [-139, -139], Retogenes: [-133, -133], Corocotta: [-26, -19],
  // the Goths each in their own years (R524, consultant review 38 L13: Colias and Sueridus, officers at Adrianople in
  // 376, are not hostages of AD 250)
  Argaith: [248, 248], Guntheric: [248, 248], Respa: [262, 268], Veduc: [262, 268], Thuruar: [262, 268],
  Aoric: [332, 332], Alavivus: [376, 376], Munderic: [376, 377], Colias: [376, 377], Sueridus: [376, 377], Fritigern: [376, 380],
};
/** A generation either side of a dated man's years. */
export const NAME_SPAN = 30;

/** Each man's own tribe, where his people was a land of many tribes: a boy drawn for the Gauls or the Germans takes
 *  his tribe with his name (Chariovalda was a Batavian, Catumerus a Chattan; Maroboduus' Marcomanni were Suebi,
 *  Tacitus, Germania 42). */
export const NAME_TRIBE: Record<string, string> = {
  Cingetorix: 'Treveran', Indutiomarus: 'Treveran', Litaviccus: 'Aeduan', Eporedorix: 'Aeduan', Viridomarus: 'Aeduan',
  Dumnorix: 'Aeduan', Casticus: 'Sequanian', Commius: 'Atrebatan', Lucterius: 'Cadurcan',
  Segimundus: 'Cheruscan', Flavus: 'Cheruscan', Inguiomerus: 'Cheruscan', Segimer: 'Cheruscan', Sesithacus: 'Cheruscan',
  Catumerus: 'Chattan', Ucromirus: 'Chattan', Chariovalda: 'Batavian', Maroboduus: 'Suebian', Deudorix: 'Sugambrian',
};

/** A people Rome fought and took hostages from: the word for one of them, the power it belongs to (data/powers.ts) if
 *  any, and its pool of names. */
export interface HostagePeople {
  adj: string;
  power?: string;
  pool: keyof typeof NAME_POOLS;
  /** what the father is called: 'chief' unless given ('noble' at a king's court, 'sheikh' in the desert) */
  lord?: string;
  /** the peoples of a land of many tribes, one of which is named for the boy instead of adj */
  tribes?: string[];
}

/** The enemies of data/world.ts by name (a war takes its enemy's name), and the people each was. */
export const ENEMY_PEOPLE: Record<string, HostagePeople> = {
  'the Celtiberians': { adj: 'Celtiberian', power: 'iberians', pool: 'iberian' },
  'the Vaccaei': { adj: 'Vaccaean', power: 'iberians', pool: 'iberian' },
  'the Cantabri': { adj: 'Cantabrian', power: 'iberians', pool: 'iberian' },
  'the Astures': { adj: 'Asturian', power: 'iberians', pool: 'iberian' },
  'the Lusitanians': { adj: 'Lusitanian', power: 'iberians', pool: 'iberian' },
  'Moorish raiders': { adj: 'Moorish', power: 'mauri', pool: 'mauretanian' },
  'the Moorish tribes': { adj: 'Moorish', power: 'mauri', pool: 'moorish' },
  'Frankish sea-raiders': { adj: 'Frankish', power: 'germans', pool: 'frankish' },
  'the Franks': { adj: 'Frankish', power: 'germans', pool: 'frankish' },
  'Alpine tribes': { adj: 'Alpine', power: 'celts', pool: 'celtic' },
  'the Alamanni': { adj: 'Alamannic', power: 'germans', pool: 'alamannic' },
  'the Iuthungi': { adj: 'Iuthungian', power: 'germans', pool: 'alamannic' },
  // the Scordisci were Celts settled on the Danube (Strabo 7.5.2), with no kingdom of their own in data/powers.ts
  'the Scordisci': { adj: 'Scordiscan', pool: 'celtic' },
  'the Thracians': { adj: 'Thracian', power: 'thracians', pool: 'thracian' },
  'the Dardani': { adj: 'Dardanian', power: 'illyrians', pool: 'illyrian' },
  // the Costoboci and the Carpi were Dacian peoples outside the province (Ptolemy, Geography 3.5; Zosimus 1.20)
  'the Costoboci': { adj: 'Costobocan', pool: 'dacian' },
  'the Carpi': { adj: 'Carpian', pool: 'dacian' },
  'the Goths': { adj: 'Gothic', power: 'goths', pool: 'gothic' },
  'Gothic sea-raiders': { adj: 'Gothic', power: 'goths', pool: 'gothic' },
  'Numidian raiders': { adj: 'Numidian', power: 'numidia', pool: 'numidian' },
  // the Gaetuli lived south of Numidia and Mauretania (Sallust, Jugurtha 19)
  'the Gaetuli': { adj: 'Gaetulian', pool: 'numidian' },
  'Pontic armies': { adj: 'Pontic', power: 'pontus', pool: 'iranian', lord: 'noble' },
  'the Arverni': { adj: 'Arvernian', power: 'gauls', pool: 'celtic' },
  'the Allobroges': { adj: 'Allobrogian', power: 'gauls', pool: 'celtic' },
  'the Cimbri': { adj: 'Cimbrian', power: 'germans', pool: 'cimbric' },
  'the Germans across the Rhine': { adj: 'German', power: 'germans', pool: 'germanic', tribes: ['Cheruscan', 'Chattan', 'Sugambrian', 'Suebian'] },
  'Parthian raiders': { adj: 'Parthian', power: 'parthia', pool: 'iranian', lord: 'noble' },
  'Arab sheikhs': { adj: 'Arab', power: 'nabataeans', pool: 'arab', lord: 'sheikh' },
  'the Persians': { adj: 'Persian', power: 'persia', pool: 'persian', lord: 'noble' },
  'the Palmyrenes': { adj: 'Palmyrene', power: 'palmyra', pool: 'palmyrene', lord: 'noble' },
  'the Marcomanni': { adj: 'Marcomannic', power: 'germans', pool: 'germanic' },
  'the Quadi': { adj: 'Quadian', power: 'germans', pool: 'germanic' },
  'the Vandals': { adj: 'Vandal', power: 'germans', pool: 'germanic' },
  'the Iazyges': { adj: 'Iazygian', power: 'sarmatians', pool: 'sarmatian' },
  'the Sarmatians': { adj: 'Sarmatian', power: 'sarmatians', pool: 'sarmatian' },
  'the Roxolani': { adj: 'Roxolanian', power: 'sarmatians', pool: 'sarmatian' },
  'the Brigantes': { adj: 'Brigantian', power: 'britons', pool: 'british' },
  'the Silures': { adj: 'Silurian', power: 'britons', pool: 'british' },
  'the Iceni': { adj: 'Icenian', power: 'britons', pool: 'british' },
  'the Caledonians': { adj: 'Caledonian', power: 'caledonians', pool: 'caledonian' },
  'the Picts': { adj: 'Pictish', power: 'caledonians', pool: 'caledonian' },
  'the free Dacians': { adj: 'Dacian', power: 'dacians', pool: 'dacian' },
};

/** A power's own people, for a war fought against it under another name (a great war of data/histwars.ts, or a border
 *  people found by the province). */
export const POWER_PEOPLE: Record<string, HostagePeople> = {
  carthage: { adj: 'Carthaginian', power: 'carthage', pool: 'punic', lord: 'noble' },
  // the peoples Caesar fought and dealt in hostages with (Gallic War 1.27 Helvetii, 2.28 Nervii, 5.4 Treveri, whose
  // Indutiomarus gave two hundred hostages and his son among them, 7.90 Aedui and Arverni, 7.3 Carnutes, 4.21
  // Atrebates, 1.31 Sequani)
  gauls: { adj: 'Gallic', power: 'gauls', pool: 'celtic', tribes: ['Aeduan', 'Arvernian', 'Nervian', 'Treveran', 'Sequanian', 'Helvetian', 'Atrebatan', 'Carnutian'] },
  // the peoples across the Rhine of Caesar's and Augustus' wars (Gallic War 4.16–19 Sugambri, 6.10 Suebi and Cherusci;
  // Tacitus, Annals 1.55–56 Chatti and Cherusci)
  germans: { adj: 'German', power: 'germans', pool: 'germanic', tribes: ['Cheruscan', 'Chattan', 'Sugambrian', 'Suebian'] },
  iberians: { adj: 'Iberian', power: 'iberians', pool: 'iberian' },
  mauri: { adj: 'Moorish', power: 'mauri', pool: 'moorish' },
  illyrians: { adj: 'Illyrian', power: 'illyrians', pool: 'illyrian' },
  thracians: { adj: 'Thracian', power: 'thracians', pool: 'thracian' },
  dacians: { adj: 'Dacian', power: 'dacians', pool: 'dacian' },
  britons: { adj: 'British', power: 'britons', pool: 'british' },
  caledonians: { adj: 'Caledonian', power: 'caledonians', pool: 'caledonian' },
  celts: { adj: 'Alpine', power: 'celts', pool: 'celtic' },
  sarmatians: { adj: 'Sarmatian', power: 'sarmatians', pool: 'sarmatian' },
  goths: { adj: 'Gothic', power: 'goths', pool: 'gothic' },
  numidia: { adj: 'Numidian', power: 'numidia', pool: 'numidian' },
  parthia: { adj: 'Parthian', power: 'parthia', pool: 'iranian', lord: 'noble' },
  armenia: { adj: 'Armenian', power: 'armenia', pool: 'iranian', lord: 'noble' },
  persia: { adj: 'Persian', power: 'persia', pool: 'persian', lord: 'noble' },
  pontus: { adj: 'Pontic', power: 'pontus', pool: 'iranian', lord: 'noble' },
  bosporus: { adj: 'Bosporan', power: 'bosporus', pool: 'iranian', lord: 'noble' },
  nabataeans: { adj: 'Nabataean', power: 'nabataeans', pool: 'arab', lord: 'sheikh' },
  palmyra: { adj: 'Palmyrene', power: 'palmyra', pool: 'palmyrene', lord: 'noble' },
};
