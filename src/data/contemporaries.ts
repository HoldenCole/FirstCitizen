// Named contemporaries: the men a history reader expects to meet in each start date.
// `held` is the career already behind them at the start; `fate` is the career history gave them,
// which the game treats as a strong default (they stand for office in those years with the weight of
// their fame) but not a script: they can lose, die early, or be ruined by you. `dies` is the year of a
// death history recorded; it comes with high odds, not certainty.
import type { Faction, GameState, Person } from '../engine/types';
import { addYears } from '../engine/util';
import { EARLY_IMPERIAL_GENTES, GENTES, LATE_GENTES } from './names';
import { INTERLUDES, INTERLUDE_FIGURES } from './interludes';

export type Career = [office: string, year: number][];

export interface Figure {
  key: string;
  praenomen: string;
  nomen: string;
  cognomen?: string;
  born: number;
  faction: Faction;
  /** oratory, martial, intrigue, stewardship, learning */
  stats: [number, number, number, number, number];
  traits: string[];
  bio: string;
  held?: Career;
  fate?: Career;
  dies?: number;
  /** the month of his death (0-11), where history gives it (engine/contemporaries.ts): he does not die before it, and a told
   *  death comes in it */
  deathMonth?: number;
  /** a chapter of a great war ('sertorius_perperna') whose winning tells his death: he lives until it is fought, and dies in it */
  falls?: string;
  death?: string;
  /** a dated line of world news (its id in data/foreignNews.ts) after which his `death` is told, the month after it at
   *  the latest, even if he never reigned: once Valerian's capture has been told, he dies a captive, whoever reigns */
  toldAfter?: string;
  /** dies in a battle of a great war ('hannibal_cannae'): spared if that battle is won, and not killed before it is fought */
  diesIn?: string;
  /** he led that battle himself: if you fought it in his place, he was not there, and lives on as if it were won */
  diesLed?: boolean;
  /** for a house the game does not already have */
  house?: { patrician: boolean; prestige: number; wealth: number };
  /** seated by the scenario as Princeps or pretender, not here: only his death comes from this list */
  ruler?: boolean;
  /** a later emperor whose reign is scripted (engine/imperialBeats): ordinary illness cannot take him before his year */
  scripted?: boolean;
  /** a churchman, not a magistrate */
  cleric?: boolean;
  /** the year history made him Princeps: when the throne falls empty near then, it goes to him (engine/era.ts) */
  reign?: number;
}

// Where the months of deaths come from (0 = January); the famous dates (the Ides of March, Pompey, Cicero) need no note.
// Marcellus: late in the campaign of 208 BC, before Crispinus died of the same ambush at the year's end and a dictator was
// named to hold the vote, November in this game (Livy 27.26-29, 27.33). Strabo: in the siege of Rome, before Octavius fell
// and Cinna came in, November (Appian, Civil Wars 1.66-71). Otho 16 April, Vitellius 20 December 69; Vespasian 23 June 79;
// Titus 13 September 81 (Suetonius); the elder Pliny on the second day of the eruption, 25 August (Pliny, Letters 6.16, 6.20).
// Tigellinus: while Otho was still in Rome, before he marched on 14 March 69 (Tacitus, Histories 1.72, 1.90). In
// data/interludes.ts: Saturninus and Glaucia about the day the new tribunes entered office, 10 December (Appian, Civil Wars
// 1.32-33); Corbulo when Nero wintered in Greece (Dio 63.17), the month of the scene at Cenchreae (data/itinera.ts); Claudius
// II in August 270 (Kienast, Römische Kaisertabelle), so that Aurelian is emperor for the war with the Iuthungi that autumn.
export const CONTEMPORARIES: Record<string, Figure[]> = {
  hannibal: [
    { key: 'scipio_p', praenomen: 'Publius', nomen: 'Cornelius', cognomen: 'Scipio', born: -260, faction: 'optimates', stats: [9, 12, 7, 9, 9], traits: ['brave', 'honest'],
      bio: 'Consul this year. The Senate sends him this year to stop Hannibal before the Alps, and he comes too late.', held: [['quaestor', -230], ['praetor', -222], ['consul', -218]], dies: -211, death: 'killed in Spain, fighting the Carthaginians on the upper Baetis' },
    { key: 'longus', praenomen: 'Tiberius', nomen: 'Sempronius', cognomen: 'Longus', born: -262, faction: 'moderates', stats: [8, 9, 6, 8, 6], traits: ['ambitious'],
      bio: 'The other consul, sent to Sicily to invade Africa. He is in more of a hurry than his orders are.', held: [['aedile', -222], ['praetor', -221], ['consul', -218]], dies: -210 },
    { key: 'fabius', praenomen: 'Quintus', nomen: 'Fabius', cognomen: 'Maximus', born: -280, faction: 'optimates', stats: [11, 13, 10, 12, 10], traits: ['stoic', 'pious', 'veteran'],
      bio: 'Twice consul, an old augur, slow and patient. They call him Verrucosus, "Warty", and his enemies call him slow.', held: [['quaestor', -248], ['consul', -233], ['censor', -230], ['consul', -228]], fate: [['dictator', -217], ['consul', -215], ['consul', -214], ['consul', -209]], dies: -203, death: 'in his bed, at a great age, before the end of the war he saved' },
    { key: 'marcellus', praenomen: 'Marcus', nomen: 'Claudius', cognomen: 'Marcellus', born: -268, faction: 'optimates', stats: [7, 16, 6, 7, 6], traits: ['brave', 'wrathful', 'veteran'],
      bio: 'Consul in 222, when he killed a Gallic king with his own hand and dedicated the spoils of honour, the third Roman ever to do so. The Sword of Rome.', held: [['aedile', -226], ['praetor', -224], ['consul', -222]], fate: [['consul', -214], ['consul', -210], ['consul', -208]], dies: -208, deathMonth: 9, death: 'killed in an ambush near Venusia, scouting a hill' },
    { key: 'flaminius', praenomen: 'Gaius', nomen: 'Flaminius', born: -275, faction: 'populares', stats: [11, 9, 7, 9, 6], traits: ['ambitious', 'wrathful'],
      bio: 'The people\'s man: he gave the Gallic lands to the poor and built a road and a circus. The Senate loathes him.', held: [['tribune_plebs', -232], ['praetor', -227], ['consul', -223], ['censor', -220]], fate: [['consul', -217]], dies: -217, death: 'killed with his army in the fog by Lake Trasimene', diesIn: 'hannibal_trasimene', house: { patrician: false, prestige: 20, wealth: 200_000 } },
    { key: 'paullus', praenomen: 'Lucius', nomen: 'Aemilius', cognomen: 'Paullus', born: -265, faction: 'optimates', stats: [9, 11, 6, 9, 8], traits: ['honest'],
      bio: 'Consul in 219, when he beat the Illyrians. A careful patrician of the old school.', held: [['praetor', -222], ['consul', -219]], fate: [['consul', -216]], dies: -216, death: 'killed at Cannae, refusing a horse to escape', diesIn: 'hannibal_cannae' },
    { key: 'varro', praenomen: 'Gaius', nomen: 'Terentius', cognomen: 'Varro', born: -260, faction: 'populares', stats: [10, 6, 7, 8, 5], traits: ['ambitious'],
      bio: 'A butcher\'s son, they say, risen by his tongue. He promises to end the war the day he sees the enemy.', held: [['quaestor', -230], ['aedile', -221], ['praetor', -218]], fate: [['consul', -216]], house: { patrician: false, prestige: 15, wealth: 250_000 } },
    { key: 'africanus', praenomen: 'Publius', nomen: 'Cornelius', cognomen: 'Scipio', born: -236, faction: 'optimates', stats: [12, 18, 11, 10, 12], traits: ['brave', 'ambitious', 'pious'],
      bio: 'The son of the consul of 218. He goes to war at seventeen, at his father\'s side.', fate: [['aedile', -213], ['consul', -205], ['censor', -199], ['consul', -194]], dies: -183, death: 'in bitter retirement at Liternum, having asked that his bones not lie in an ungrateful city' },
    { key: 'cato_e', praenomen: 'Marcus', nomen: 'Porcius', cognomen: 'Cato', born: -234, faction: 'optimates', stats: [14, 11, 9, 13, 10], traits: ['stoic', 'honest', 'greedy'],
      bio: 'A farmer\'s son from Tusculum, sharp-tongued. He will hate luxury, Greeks and Carthage for eighty years.', fate: [['quaestor', -204], ['aedile', -199], ['praetor', -198], ['consul', -195], ['censor', -184]], dies: -149 },
  ],
  gracchi: [
    { key: 'laelius', praenomen: 'Gaius', nomen: 'Laelius', cognomen: 'Sapiens', born: -188, faction: 'moderates', stats: [12, 8, 7, 9, 14], traits: ['stoic', 'honest'],
      bio: 'Consul this year, Scipio Aemilianus\' oldest friend, a philosopher in a toga. He floated a land law, then dropped it when the nobles frowned: hence "the Wise".', held: [['tribune_plebs', -151], ['praetor', -145], ['consul', -140]], house: { patrician: false, prestige: 35, wealth: 300_000 } },
    { key: 'caepio_140', praenomen: 'Quintus', nomen: 'Servilius', cognomen: 'Caepio', born: -183, faction: 'optimates', stats: [8, 11, 13, 9, 8], traits: ['deceitful', 'ambitious'],
      bio: 'Laelius\' colleague this year, a patrician of the Servilii. Next year in Further Spain he will buy Viriathus\' death from three of the Lusitanian\'s own friends, and refuse them their pay: Rome, he will say, does not reward men who kill their general.', held: [['praetor', -143], ['consul', -140]], house: { patrician: true, prestige: 40, wealth: 400_000 } },
    { key: 'aemilianus', praenomen: 'Publius', nomen: 'Cornelius', cognomen: 'Scipio Aemilianus', born: -185, faction: 'optimates', stats: [12, 16, 9, 10, 14], traits: ['brave', 'stoic', 'veteran'],
      bio: 'The destroyer of Carthage, censor two years ago, the first man in Rome. He is married to the Gracchi\'s sister.', held: [['military_tribune', -151], ['consul', -147], ['censor', -142]], fate: [['consul', -134]], dies: -129, death: 'found dead in his bed the morning he was to speak against the land commission; no inquiry was held' },
    { key: 'tiberius', praenomen: 'Tiberius', nomen: 'Sempronius', cognomen: 'Gracchus', born: -163, faction: 'populares', stats: [15, 9, 9, 10, 12], traits: ['honest', 'ambitious'],
      bio: 'Grandson of Scipio Africanus, a quaestor-to-be. He has heard his elders complain that the free farmers of Italy are vanishing.', fate: [['quaestor', -137], ['tribune_plebs', -133]], dies: -133, death: 'clubbed to death on the Capitol with three hundred of his followers, by senators led by the Pontifex Maximus' },
    { key: 'gaius_g', praenomen: 'Gaius', nomen: 'Sempronius', cognomen: 'Gracchus', born: -154, faction: 'populares', stats: [18, 9, 10, 12, 11], traits: ['ambitious', 'wrathful'],
      bio: 'Tiberius\' younger brother, already the better speaker.', fate: [['quaestor', -126], ['tribune_plebs', -123], ['tribune_plebs', -122]], dies: -121, death: 'killed on the Aventine, by his own slave at his order, as the consul\'s men closed in' },
    { key: 'macedonicus', praenomen: 'Quintus', nomen: 'Caecilius', cognomen: 'Metellus Macedonicus', born: -210, faction: 'optimates', stats: [10, 13, 8, 11, 9], traits: ['stoic'],
      bio: 'Conqueror of Macedonia, consul in 143, father of four sons, and he has a consulship in mind for each of them. An enemy of Aemilianus.', held: [['praetor', -148], ['consul', -143]], fate: [['censor', -131]], dies: -115 },
    { key: 'pulcher', praenomen: 'Appius', nomen: 'Claudius', cognomen: 'Pulcher', born: -185, faction: 'populares', stats: [11, 8, 10, 9, 8], traits: ['ambitious', 'deceitful'],
      bio: 'Consul in 143. He triumphed against the Senate\'s will with his Vestal daughter in the chariot so no tribune dared stop it. Tiberius Gracchus\' father-in-law.', held: [['consul', -143]], fate: [['censor', -136]], dies: -130 },
    { key: 'nasica', praenomen: 'Publius', nomen: 'Cornelius', cognomen: 'Scipio Nasica', born: -183, faction: 'optimates', stats: [9, 8, 10, 8, 8], traits: ['wrathful', 'pious'],
      bio: 'A hard old-family noble with a coarse tongue. Pontifex Maximus, and consul-to-be in 138.', held: [['praetor', -141], ['pontifex_maximus', -141]], fate: [['consul', -138]], dies: -132, death: 'in Pergamum, sent abroad on an embassy because Rome could not bear to see him' },
    { key: 'scaevola', praenomen: 'Publius', nomen: 'Mucius', cognomen: 'Scaevola', born: -180, faction: 'moderates', stats: [13, 5, 8, 10, 15], traits: ['honest'],
      bio: 'The greatest jurist of his day. He drafts law in his head over the dinner table.', held: [['tribune_plebs', -141]], fate: [['praetor', -136], ['consul', -133]], dies: -115 },
    { key: 'opimius', praenomen: 'Lucius', nomen: 'Opimius', born: -165, faction: 'optimates', stats: [9, 11, 9, 8, 6], traits: ['wrathful', 'ambitious'],
      bio: 'A young officer, a consul\'s son, very correct, who thinks of a law as a thing with an edge.', fate: [['praetor', -125], ['consul', -121]], dies: -100 },
    { key: 'popillius', praenomen: 'Publius', nomen: 'Popillius', cognomen: 'Laenas', born: -175, faction: 'optimates', stats: [9, 8, 10, 9, 8], traits: ['stoic', 'wrathful'],
      bio: 'A hard man of a hard house: his father drew a circle in the sand round a Syrian king, and told him to answer before he stepped out of it.', fate: [['praetor', -135], ['consul', -132]], dies: -110 },
  ],
  social: [
    { key: 'philippus', praenomen: 'Lucius', nomen: 'Marcius', cognomen: 'Philippus', born: -136, faction: 'optimates', stats: [12, 8, 10, 9, 9], traits: ['deceitful', 'ambitious'],
      bio: 'Consul this year and Drusus\' bitterest enemy. He says he cannot govern with this Senate.', held: [['tribune_plebs', -104], ['praetor', -96], ['consul', -91]], fate: [['censor', -86]], dies: -73 },
    { key: 'sex_caesar_91', praenomen: 'Sextus', nomen: 'Julius', cognomen: 'Caesar', born: -135, faction: 'moderates', stats: [9, 12, 7, 10, 9], traits: ['honest'],
      bio: 'Philippus\' colleague this year, a quiet patrician of the Julii; his young kinsman Gaius is nine. Next year he will command against the Italians.', held: [['praetor', -94], ['consul', -91]], dies: -89, death: 'of a fever in the siege lines before Asculum', house: { patrician: true, prestige: 30, wealth: 250_000 } },
    { key: 'drusus', praenomen: 'Marcus', nomen: 'Livius', cognomen: 'Drusus', born: -124, faction: 'moderates', stats: [16, 6, 11, 11, 12], traits: ['ambitious', 'honest'],
      bio: 'Tribune of the plebs, rich, proud and tireless. He promises the citizenship to the Italians, the courts to the Senate, and land and grain to everyone. Everyone now hates him.', held: [['quaestor', -102], ['aedile', -94], ['tribune_plebs', -91]], dies: -91, deathMonth: 9, death: 'stabbed with a shoemaker\'s knife in the atrium of his own house; the killer was never found' },
    { key: 'marius', praenomen: 'Gaius', nomen: 'Marius', born: -157, faction: 'populares', stats: [9, 18, 8, 10, 5], traits: ['brave', 'ambitious', 'veteran', 'wrathful'],
      bio: 'Six times consul, conqueror of Jugurtha and the Cimbri, a new man from Arpinum. Old, fat, and furious that no one remembers.', held: [['tribune_plebs', -119], ['praetor', -115], ['consul', -107], ['consul', -104], ['consul', -103], ['consul', -102], ['consul', -101], ['consul', -100]], fate: [['consul', -86]], dies: -86, deathMonth: 0, death: 'in his bed, seventeen days into his seventh consulship, after a month of killing', house: { patrician: false, prestige: 35, wealth: 1_200_000 } },
    { key: 'sulla', praenomen: 'Lucius', nomen: 'Cornelius', cognomen: 'Sulla', born: -138, faction: 'optimates', stats: [12, 17, 15, 9, 13], traits: ['ambitious', 'deceitful', 'epicurean', 'veteran'],
      bio: 'An ex-praetor of a poor patrician line, with a face like a mulberry sprinkled with meal. He captured Jugurtha and Marius never forgave him for saying so.', held: [['quaestor', -107], ['praetor', -97]], fate: [['consul', -88], ['dictator', -82], ['consul', -80]], dies: -78, death: 'in retirement at Puteoli, writing his memoirs' },
    { key: 'strabo', praenomen: 'Gnaeus', nomen: 'Pompeius', cognomen: 'Strabo', born: -135, faction: 'moderates', stats: [7, 14, 11, 9, 6], traits: ['greedy', 'deceitful'],
      bio: 'A Picene landowner with an army of his own clients. Cross-eyed, grasping, and very dangerous.', held: [['quaestor', -104], ['praetor', -92]], fate: [['consul', -89]], dies: -87, deathMonth: 9, death: 'killed by lightning in his camp, they say, and his body dragged from the bier by the people' },
    { key: 'pompey', praenomen: 'Gnaeus', nomen: 'Pompeius', cognomen: 'Magnus', born: -106, faction: 'moderates', stats: [10, 17, 11, 12, 9], traits: ['ambitious', 'brave'],
      bio: 'Strabo\'s son, handsome and already in his father\'s camp.', fate: [['consul', -70], ['consul', -55], ['consul', -52]], dies: -48, deathMonth: 8 },
    { key: 'crassus_o', praenomen: 'Lucius', nomen: 'Licinius', cognomen: 'Crassus', born: -140, faction: 'optimates', stats: [18, 5, 9, 10, 14], traits: ['epicurean'],
      bio: 'The greatest orator alive, ex-consul and ex-censor, and Drusus\' chief backer in the Senate.', held: [['quaestor', -110], ['tribune_plebs', -107], ['aedile', -100], ['consul', -95], ['censor', -92]], dies: -91, deathMonth: 8, death: 'of a fever, a week after his last great speech for Drusus in the Senate' },
    { key: 'scaurus', praenomen: 'Marcus', nomen: 'Aemilius', cognomen: 'Scaurus', born: -163, faction: 'optimates', stats: [14, 9, 13, 11, 10], traits: ['greedy', 'stoic'],
      bio: 'Leader of the Senate (princeps senatus) these twenty years, consul in 115. Bribed by Jugurtha, everyone says; it has never been proved.', held: [['aedile', -122], ['praetor', -119], ['consul', -115], ['censor', -109]], dies: -89 },
    { key: 'sertorius', praenomen: 'Quintus', nomen: 'Sertorius', born: -123, faction: 'populares', stats: [10, 16, 10, 12, 9], traits: ['brave', 'honest', 'veteran'],
      bio: 'A Sabine new man who scouted the camp of the Cimbri disguised as a Gaul and has just lost an eye fighting the Marsi. Quaestor this year.', held: [['quaestor', -91]], fate: [['praetor', -83]], dies: -72, falls: 'sertorius_perperna', death: 'murdered at a banquet in Spain by his own officers', house: { patrician: false, prestige: 10, wealth: 120_000 } },
    { key: 'cicero_y', praenomen: 'Marcus', nomen: 'Tullius', cognomen: 'Cicero', born: -106, faction: 'moderates', stats: [19, 4, 10, 9, 18], traits: ['ambitious', 'craven'],
      bio: 'A boy of fifteen from Arpinum, Marius\' town, sent to Rome to learn law at Scaevola\'s feet.', fate: [['quaestor', -75], ['aedile', -69], ['praetor', -66], ['consul', -63]], dies: -43, deathMonth: 11, house: { patrician: false, prestige: 5, wealth: 180_000 } },
  ],
  catiline: [
    { key: 'cicero', praenomen: 'Marcus', nomen: 'Tullius', cognomen: 'Cicero', born: -106, faction: 'moderates', stats: [20, 4, 12, 10, 19], traits: ['ambitious', 'craven'],
      bio: 'Consul this year, the first new man in thirty years, and the greatest speaker in Rome. He knows Catiline is planning something.', held: [['quaestor', -75], ['aedile', -69], ['praetor', -66], ['consul', -63]], dies: -43, deathMonth: 11, death: 'killed on Antony\'s orders on the road to the sea; his head and hands were nailed to the Rostra', house: { patrician: false, prestige: 15, wealth: 400_000 } },
    { key: 'hybrida', praenomen: 'Gaius', nomen: 'Antonius', cognomen: 'Hybrida', born: -106, faction: 'populares', stats: [7, 7, 8, 5, 5], traits: ['greedy', 'epicurean'],
      bio: 'Cicero\'s colleague, bought off with the promise of Macedonia. Expelled from the Senate once for debt; Catiline\'s friend.', held: [['tribune_plebs', -71], ['praetor', -66], ['consul', -63]], dies: -42 },
    { key: 'caesar', praenomen: 'Gaius', nomen: 'Julius', cognomen: 'Caesar', born: -100, faction: 'populares', stats: [17, 18, 16, 12, 15], traits: ['ambitious', 'brave', 'epicurean'],
      bio: 'Buried in debt from his games as aedile, and borrowing more: he means to be Pontifex Maximus this year, against two consulars.', held: [['military_tribune', -71], ['quaestor', -69], ['aedile', -65]], fate: [['praetor', -62], ['consul', -59], ['dictator', -49], ['consul', -48]], dies: -44, deathMonth: 2, death: 'stabbed twenty-three times at the foot of Pompey\'s statue, on the Ides of March' },
    { key: 'pompey_m', praenomen: 'Gnaeus', nomen: 'Pompeius', cognomen: 'Magnus', born: -106, faction: 'moderates', stats: [10, 17, 11, 13, 9], traits: ['ambitious', 'brave', 'veteran'],
      bio: 'In the East with the greatest army Rome has ever sent, settling kings and founding cities. When he comes home, what will he want?', held: [['consul', -70]], fate: [['consul', -55], ['consul', -52]], dies: -48, deathMonth: 8, death: 'stabbed on a beach in Egypt, stepping from a boat, by order of a boy king' },
    { key: 'crassus', praenomen: 'Marcus', nomen: 'Licinius', cognomen: 'Crassus', born: -115, faction: 'moderates', stats: [12, 12, 14, 16, 9], traits: ['greedy', 'ambitious'],
      bio: 'The richest man in Rome, who crushed Spartacus and was robbed of the credit. Half the Senate owes him money.', held: [['praetor', -73], ['consul', -70], ['censor', -65]], fate: [['consul', -55]], dies: -53, diesIn: 'carrhae_carrhae', diesLed: true, death: 'killed at a parley after the disaster of Carrhae; the Parthians poured molten gold down his throat, they say' },
    { key: 'cato', praenomen: 'Marcus', nomen: 'Porcius', cognomen: 'Cato', born: -95, faction: 'optimates', stats: [15, 9, 6, 11, 14], traits: ['stoic', 'honest'],
      bio: 'The great Cato\'s great-grandson, who goes barefoot and drinks at dawn. As quaestor he made the treasury clerks honest.', held: [['military_tribune', -67], ['quaestor', -64]], fate: [['tribune_plebs', -62], ['praetor', -54]], dies: -46, deathMonth: 3, death: 'by his own hand at Utica, rather than accept Caesar\'s pardon' },
    { key: 'catiline', praenomen: 'Lucius', nomen: 'Sergius', cognomen: 'Catilina', born: -108, faction: 'populares', stats: [13, 14, 14, 6, 9], traits: ['ambitious', 'deceitful', 'brave'],
      bio: 'A patrician of an old and broken house, ex-praetor, twice refused the consulship. He promises the indebted a clean slate.', held: [['quaestor', -78], ['praetor', -68]], dies: -62, deathMonth: 0, death: 'fighting in the front rank at Pistoria, the last of his army, among his enemies\' dead' },
    { key: 'clodius', praenomen: 'Publius', nomen: 'Clodius', cognomen: 'Pulcher', house: { patrician: false, prestige: 45, wealth: 500_000 }, born: -93, faction: 'populares', stats: [14, 6, 15, 7, 8], traits: ['deceitful', 'ambitious', 'epicurean'],
      bio: 'The wildest of the Claudii, who spells his name the common way and means to be adopted into the plebs to become a tribune. There is nothing he would not do for a joke, and nobody is sure which things are jokes.', fate: [['quaestor', -61], ['tribune_plebs', -58], ['aedile', -56]], dies: -52, deathMonth: 0, death: 'killed in a brawl on the Appian Way by the gangs of Milo' },
    { key: 'bibulus', praenomen: 'Marcus', nomen: 'Calpurnius', cognomen: 'Bibulus', born: -102, faction: 'optimates', stats: [9, 8, 7, 9, 8], traits: ['stoic'],
      bio: 'Cato\'s son-in-law, always a step behind Caesar: aedile with him, praetor with him. "The temple of Castor and Pollux is called Castor\'s," he complains.', held: [['aedile', -65]], fate: [['praetor', -62], ['consul', -59]], dies: -48 },
    { key: 'brutus', praenomen: 'Marcus', nomen: 'Junius', cognomen: 'Brutus', born: -85, faction: 'optimates', stats: [12, 8, 9, 9, 14], traits: ['honest', 'stoic'],
      bio: 'Cato\'s nephew, studying philosophy. They say Caesar loved his mother.', fate: [['quaestor', -53], ['praetor', -44]], dies: -42 },
    { key: 'antony', praenomen: 'Marcus', nomen: 'Antonius', born: -83, faction: 'populares', stats: [13, 15, 10, 6, 7], traits: ['brave', 'epicurean'],
      bio: 'Hybrida\'s nephew, handsome, in debt and in trouble.', fate: [['quaestor', -51], ['tribune_plebs', -49], ['consul', -44]], dies: -30 },
  ],
  // Rome under Tiberius, AD 19 (Tacitus, Annals 1-6). Offices given are those the sources record. The list belongs to its own
  // start (OWN_LIST): a game begun earlier does not seat it, so that nothing in the older starts moved when it came.
  tiberius: [
    { key: 'drusus_c', praenomen: 'Drusus', nomen: 'Julius', cognomen: 'Caesar', born: -14, faction: 'moderates', stats: [10, 13, 8, 10, 7], traits: ['brave', 'wrathful', 'epicurean'],
      bio: 'Caesar\'s only son, with the army in Illyricum. He likes the arena more than his father thinks decent, and drinks. He and his cousin Germanicus are friends, which disappoints a good many people.', held: [['quaestor', 11], ['consul', 15]], fate: [['consul', 21]], dies: 23, deathMonth: 8, death: 'after a long sickness that nobody could put a name to' }, // Annals 1.76, 2.43, 4.8
    { key: 'piso_cn', praenomen: 'Gnaeus', nomen: 'Calpurnius', cognomen: 'Piso', born: -44, faction: 'optimates', stats: [11, 9, 8, 9, 10], traits: ['wrathful', 'ambitious'],
      bio: 'Governor of Syria. He was consul with Tiberius twenty-five years ago, gives way to him with difficulty and looks down on his sons. He and Germanicus are no longer on speaking terms.', held: [['consul', -7]], dies: 20, deathMonth: 4, death: 'before the Senate had voted. They found him at first light with his throat cut, and his sword on the floor' }, // Annals 2.43, 2.57, 3.15
    { key: 'lepidus_m', praenomen: 'Marcus', nomen: 'Aemilius', cognomen: 'Lepidus', born: -30, faction: 'moderates', stats: [13, 13, 9, 12, 12], traits: ['honest', 'stoic'],
      bio: 'Consul in AD 6. Augustus on his deathbed is said to have gone through the men who could rule in Tiberius\' place, and to have said of Lepidus that he was equal to it and did not want it.', held: [['consul', 6]], dies: 33 }, // Annals 1.13, 4.20, 6.27
    { key: 'arruntius', praenomen: 'Lucius', nomen: 'Arruntius', born: -28, faction: 'optimates', stats: [14, 9, 11, 12, 13], traits: ['honest', 'ambitious'],
      bio: 'Consul in AD 6: rich, quick and well spoken of, which Tiberius does not hold in his favour. The same deathbed list is said to have had him down as a man who would dare, if he were given the chance.', held: [['consul', 6]], dies: 37, deathMonth: 2, death: 'opening his own veins. His friends wanted him to wait, since Caesar was dying. He said that he had been under one master and could see what was coming in the next' }, // Annals 1.13, 6.48
    { key: 'asinius_g', praenomen: 'Gaius', nomen: 'Asinius', cognomen: 'Gallus', born: -41, faction: 'optimates', stats: [14, 6, 11, 10, 15], traits: ['ambitious', 'deceitful'],
      bio: 'Pollio\'s son, who has written a book to show that his father was a better speaker than Cicero. He married Vipsania, whom Tiberius had been made to divorce, and Tiberius has not forgotten it.', held: [['consul', -8]], dies: 33, death: 'of hunger, in his third year under guard. Nobody knows if he had been refused food or had refused it' }, // Annals 1.12, 6.23; Pliny, Letters 7.4
    { key: 'haterius', praenomen: 'Quintus', nomen: 'Haterius', born: -64, faction: 'moderates', stats: [15, 2, 7, 8, 12], traits: ['craven', 'charismatic'],
      bio: 'A very old man, who speaks faster than anyone in the Senate. Augustus used to say that he needed a brake. He once went down on his knees to beg Tiberius\' pardon, and got hold of them, and brought him down on the floor.', held: [['consul', -5]], dies: 26 }, // Annals 1.13, 4.61; Seneca, Controversies 4 pref. 7
    { key: 'silius_c', praenomen: 'Gaius', nomen: 'Silius', born: -26, faction: 'moderates', stats: [9, 16, 7, 10, 7], traits: ['brave', 'veteran', 'greedy'],
      bio: 'Commander on the upper Rhine these five years, with the triumphal ornaments. He says, too often, that his legions stayed quiet when the others mutinied. His wife Sosia is a friend of Agrippina.', held: [['consul', 13]], dies: 24, death: 'by his own hand, with the Senate sitting to condemn him' }, // Annals 1.31, 4.18-19
    { key: 'cremutius', praenomen: 'Aulus', nomen: 'Cremutius', cognomen: 'Cordus', born: -40, faction: 'optimates', stats: [12, 3, 5, 8, 17], traits: ['honest', 'stoic', 'scholarly'],
      bio: 'A senator who has written the history of the civil wars and of Augustus, and read some of it to Augustus. He praises Brutus in it. He has a daughter, Marcia, who keeps his books in order.', held: [['quaestor', -12]], dies: 25, deathMonth: 1, death: 'of hunger, by his own choice, before the Senate could vote on him' }, // Annals 4.34-35; Dio 57.24; Seneca, To Marcia 1, 22. A senator had been quaestor; the year is a guess
    { key: 'afer', praenomen: 'Gnaeus', nomen: 'Domitius', cognomen: 'Afer', born: -16, faction: 'moderates', stats: [17, 2, 13, 9, 12], traits: ['ambitious', 'greedy', 'famed_orator'],
      bio: 'From Nemausus in Gaul, with no family worth a mention and the best delivery of any man of his age at the bar. He is short of money and does not care much whose brief he takes.', fate: [['praetor', 25], ['consul', 39]], dies: 59, house: { patrician: false, prestige: 5, wealth: 120_000 } }, // Annals 4.52, 14.19
    { key: 'regulus_m', praenomen: 'Publius', nomen: 'Memmius', cognomen: 'Regulus', born: -9, faction: 'moderates', stats: [9, 10, 8, 13, 9], traits: ['honest', 'stoic'],
      bio: 'A new man with friends in Narbonese Gaul. He is steady and says little, and is hard to make a story about.', fate: [['praetor', 28], ['consul', 31]], dies: 61, house: { patrician: false, prestige: 5, wealth: 200_000 } }, // Annals 5.11, 14.47
    { key: 'macro', praenomen: 'Quintus', nomen: 'Naevius', cognomen: 'Sutorius Macro', born: -21, faction: 'moderates', stats: [7, 11, 15, 12, 5], traits: ['ambitious', 'deceitful'],
      bio: 'A knight from Alba Fucens, who does what he is told promptly and has been noticed for it.', dies: 38, death: 'by his own hand, with his wife, when Gaius had no more use for him', house: { patrician: false, prestige: 5, wealth: 200_000 } }, // his inscription at Alba Fucens; Dio 59.10
  ],
  nero: [
    { key: 'silius_italicus', praenomen: 'Tiberius', nomen: 'Catius', cognomen: 'Silius Italicus', born: 26, faction: 'populares', stats: [12, 4, 11, 9, 15], traits: ['deceitful', 'scholarly'],
      bio: 'Consul this year. Men say that under Nero he prosecuted for the emperor of his own accord. In old age he will write seventeen books of verse on Hannibal, buy Cicero\'s villa and Virgil\'s tomb, and keep Virgil\'s birthday as a holy day.', held: [['praetor', 63], ['consul', 68]], dies: 102, death: 'starving himself at his villa near Naples, at seventy-five, of a tumour no doctor could cure' }, // Pliny, Letters 3.7
    { key: 'trachalus', praenomen: 'Publius', nomen: 'Galerius', cognomen: 'Trachalus', born: 25, faction: 'moderates', stats: [15, 3, 9, 8, 12], traits: ['charismatic', 'famed_orator'],
      bio: 'Silius\' colleague this year, with the finest voice in the courts: Quintilian says it filled the basilica over four courts at once. If a new emperor needs speeches written, he will write them.', held: [['praetor', 63], ['consul', 68]] },
    { key: 'vespasian', scripted: true, praenomen: 'Titus', nomen: 'Flavius', cognomen: 'Vespasianus', born: 9, faction: 'moderates', stats: [9, 15, 11, 14, 8], traits: ['honest', 'veteran', 'greedy'],
      bio: 'A tax-collector\'s son from Reate, consul in 51, disgraced for nodding off during one of Nero\'s recitals. Now he is crushing the Jewish revolt with three legions.', held: [['quaestor', 36], ['aedile', 38], ['praetor', 40], ['consul', 51]], dies: 79, deathMonth: 5, house: { patrician: false, prestige: 20, wealth: 400_000 } },
    { key: 'titus', scripted: true, praenomen: 'Titus', nomen: 'Flavius', cognomen: 'Vespasianus', born: 39, faction: 'moderates', stats: [12, 14, 9, 10, 11], traits: ['brave', 'ambitious'],
      bio: 'Vespasian\'s son, commanding a legion in Judaea. Raised at court with Nero\'s brother Britannicus, who died at his side.', held: [['military_tribune', 60], ['quaestor', 64]], dies: 81, deathMonth: 8 },
    { key: 'vitellius', scripted: true, praenomen: 'Aulus', nomen: 'Vitellius', born: 15, faction: 'moderates', stats: [8, 6, 9, 6, 7], traits: ['epicurean', 'greedy'],
      bio: 'Consul in 48, a famous glutton, a favourite of three emperors in turn for his skill at dice and chariots.', held: [['consul', 48]], dies: 69, deathMonth: 11, death: 'dragged through the Forum by a rope round his neck and thrown into the Tiber', house: { patrician: false, prestige: 30, wealth: 300_000 } },
    { key: 'otho', scripted: true, praenomen: 'Marcus', nomen: 'Salvius', cognomen: 'Otho', born: 32, faction: 'populares', stats: [10, 8, 12, 9, 7], traits: ['epicurean', 'ambitious'],
      bio: 'Nero\'s old companion in pleasure, whose wife Poppaea Nero took. Sent off to govern Lusitania these ten years, where he has been, to everyone\'s surprise, a good governor.', held: [['quaestor', 58]], dies: 69, deathMonth: 3, death: 'by his own hand, after one lost battle, to spare Rome a longer war', house: { patrician: false, prestige: 25, wealth: 500_000 } },
    { key: 'verginius', praenomen: 'Lucius', nomen: 'Verginius', cognomen: 'Rufus', born: 14, faction: 'optimates', stats: [9, 13, 6, 10, 9], traits: ['honest', 'stoic'],
      bio: 'Governor of Upper Germany, a knight\'s son, consul in 63. His legions will offer him the purple more than once; he will refuse it every time.', held: [['consul', 63]], dies: 97, house: { patrician: false, prestige: 20, wealth: 300_000 } },
    { key: 'mucianus', praenomen: 'Gaius', nomen: 'Licinius', cognomen: 'Mucianus', born: 15, faction: 'moderates', stats: [13, 10, 14, 11, 13], traits: ['deceitful', 'epicurean'],
      bio: 'Governor of Syria, a writer on the wonders of the East, a man of pleasure and of intrigue. He and Vespasian dislike each other.', held: [['consul', 64]], dies: 76 },
    { key: 'pliny_e', praenomen: 'Gaius', nomen: 'Plinius', cognomen: 'Secundus', born: 23, faction: 'moderates', stats: [10, 9, 7, 13, 18], traits: ['honest'],
      bio: 'A knight from Comum, cavalry officer, writing an encyclopaedia of everything in nature. He works by lamplight and has a slave read to him in the bath.', dies: 79, deathMonth: 7, death: 'on the beach at Stabiae, leading the fleet to rescue the people under Vesuvius', house: { patrician: false, prestige: 10, wealth: 250_000 } },
    { key: 'tigellinus', praenomen: 'Gaius', nomen: 'Ofonius', cognomen: 'Tigellinus', born: 10, faction: 'moderates', stats: [6, 6, 15, 8, 5], traits: ['deceitful', 'greedy', 'wrathful'],
      bio: 'Prefect of the Praetorian Guard, the son of an exile, who trained horses before he trained informers. He will desert Nero in his last hours.', dies: 69, deathMonth: 1, death: 'by his own hand, cutting his throat with a razor among his concubines, on Otho\'s order', house: { patrician: false, prestige: 5, wealth: 600_000 } },
  ],
  trajan: [
    { key: 'hadrian', reign: 117, praenomen: 'Publius', nomen: 'Aelius', cognomen: 'Hadrianus', born: 76, faction: 'moderates', stats: [14, 13, 13, 14, 17], traits: ['ambitious', 'deceitful'],
      bio: 'Trajan\'s cousin and ward, who rode to Germany to bring him the news of his accession. A Greekling, they call him, for his beard and his poetry.', held: [['military_tribune', 95]], fate: [['quaestor', 101], ['tribune_plebs', 105], ['praetor', 106], ['consul', 108]], dies: 138, deathMonth: 6, house: { patrician: false, prestige: 30, wealth: 900_000 } },
    { key: 'pliny', praenomen: 'Gaius', nomen: 'Plinius', cognomen: 'Caecilius Secundus', born: 61, faction: 'moderates', stats: [16, 5, 7, 13, 16], traits: ['honest', 'craven'],
      bio: 'The Elder Pliny\'s nephew, a careful advocate in the Centumviral court, writing polished letters he means to publish.', held: [['quaestor', 89], ['tribune_plebs', 91], ['praetor', 93]], fate: [['consul', 100]], dies: 113, death: 'in Bithynia, as Trajan\'s special legate, after asking him what to do about the Christians', house: { patrician: false, prestige: 15, wealth: 1_000_000 } },
    { key: 'tacitus', praenomen: 'Publius', nomen: 'Cornelius', cognomen: 'Tacitus', born: 56, faction: 'optimates', stats: [17, 8, 10, 10, 19], traits: ['stoic', 'honest'],
      bio: 'Consul last year, the best speaker in the Senate, son-in-law of Agricola. He is writing about the years of Domitian, which he survived in silence and does not forgive himself.', held: [['quaestor', 81], ['praetor', 88], ['consul', 97]], dies: 120 },
    { key: 'frontinus', praenomen: 'Sextus', nomen: 'Julius', cognomen: 'Frontinus', born: 40, faction: 'moderates', stats: [11, 14, 8, 15, 14], traits: ['honest', 'veteran'],
      bio: 'Consul this year with the Princeps, conqueror of the Silures, now curator of Rome\'s aqueducts and writing a book on them.', held: [['praetor', 70], ['consul', 73], ['consul', 98]], fate: [['consul', 100]], dies: 103 },
    { key: 'spurinna', praenomen: 'Titus', nomen: 'Vestricius', cognomen: 'Spurinna', born: 24, faction: 'moderates', stats: [11, 13, 8, 11, 12], traits: ['stoic', 'veteran'],
      bio: 'Consul again this year at seventy-four. He held Placentia for Otho in the year of four emperors. At seventy-seven he still walks three miles before his books, plays ball before his bath and writes lyric verse in Greek and Latin.', held: [['praetor', 66], ['consul', 73], ['consul', 98]], dies: 106 }, // Pliny, Letters 3.1
    { key: 'sura', praenomen: 'Lucius', nomen: 'Licinius', cognomen: 'Sura', born: 40, faction: 'moderates', stats: [12, 12, 13, 12, 11], traits: ['generous', 'epicurean'],
      bio: 'A Spaniard from Tarraco, Trajan\'s closest friend and kingmaker, who persuaded Nerva to adopt him.', held: [['consul', 93]], fate: [['consul', 102], ['consul', 107]], dies: 108 },
    { key: 'senecio', praenomen: 'Quintus', nomen: 'Sosius', cognomen: 'Senecio', born: 66, faction: 'moderates', stats: [10, 13, 9, 10, 12], traits: ['brave'],
      bio: 'A rising general and Plutarch\'s friend; Plutarch is dedicating his Parallel Lives to him.', fate: [['consul', 99], ['consul', 107]], dies: 117, house: { patrician: false, prestige: 15, wealth: 500_000 } },
    { key: 'suetonius', praenomen: 'Gaius', nomen: 'Suetonius', cognomen: 'Tranquillus', born: 69, faction: 'moderates', stats: [9, 3, 9, 11, 16], traits: ['craven'],
      bio: 'A knight and scholar, Pliny\'s protégé, who collects gossip about the Caesars and has no wish for a career in arms.', dies: 122, house: { patrician: false, prestige: 5, wealth: 150_000 } },
  ],
  decius: [
    { key: 'decius', ruler: true, reign: 249, praenomen: 'Gaius', nomen: 'Messius', cognomen: 'Decius', born: 201, faction: 'optimates', stats: [9, 12, 7, 10, 9], traits: ['pious', 'stoic'],
      bio: 'The Princeps, a senator from Pannonia who wants the old gods back.', dies: 251, deathMonth: 5, diesIn: 'goths_abritus', death: 'killed with his son in a Gothic ambush in the marshes at Abritus, the first emperor to die fighting a foreign enemy' },
    { key: 'etruscus', praenomen: 'Quintus', nomen: 'Herennius', cognomen: 'Etruscus', born: 227, faction: 'optimates', stats: [8, 10, 6, 7, 7], traits: ['brave'],
      bio: 'Decius\' elder son, made Caesar and sent ahead to the Danube.', dies: 251, deathMonth: 5, diesIn: 'goths_abritus', death: 'killed by a Gothic arrow at Abritus, before his father\'s eyes', house: { patrician: false, prestige: 40, wealth: 500_000 } },
    { key: 'vettius_gratus', praenomen: 'Gaius', nomen: 'Vettius', cognomen: 'Gratus', born: 205, faction: 'optimates', stats: [9, 6, 8, 10, 9], traits: ['pious'],
      bio: 'Consul this year with the emperor himself. Decius has ordered every man in the empire to sacrifice before witnesses and take a certificate; the consul must be seen to sacrifice first.', held: [['praetor', 243], ['consul', 250]], house: { patrician: false, prestige: 30, wealth: 400_000 } },
    { key: 'gallus', reign: 251, praenomen: 'Gaius', nomen: 'Vibius', cognomen: 'Trebonianus Gallus', born: 206, faction: 'moderates', stats: [9, 11, 11, 8, 7], traits: ['ambitious', 'deceitful'],
      bio: 'Governor of Moesia on the Danube front. Some will say he betrayed his emperor at Abritus.', held: [['consul', 245]], dies: 253, deathMonth: 7, death: 'murdered by his own soldiers at Interamna, as Aemilius Aemilianus marched on Rome with the legions of Moesia', house: { patrician: false, prestige: 20, wealth: 300_000 } },
    { key: 'valerian', reign: 253, praenomen: 'Publius', nomen: 'Licinius', cognomen: 'Valerianus', born: 199, faction: 'optimates', stats: [11, 10, 8, 11, 10], traits: ['pious', 'stoic'],
      bio: 'An old consular of the best family, whom Decius wants to make censor. Nobody has ever heard anything against him, which in these years takes some doing.', held: [['consul', 238]], dies: 260, death: 'a captive of the Persians, or so Rome must count him: King Shapur has him, no one will buy him back, and when he dies, and how, nobody here will ever be told. They say that the king uses his back as a step to mount his horse', toldAfter: 'valerian_taken' },
    { key: 'gallienus', reign: 260, praenomen: 'Publius', nomen: 'Licinius', cognomen: 'Egnatius Gallienus', born: 218, faction: 'moderates', stats: [12, 13, 10, 10, 14], traits: ['scholarly', 'brave'],
      bio: 'Valerian\'s son, a friend of philosophers, who collects fine cups and answers a joke with a better one.', dies: 268, deathMonth: 8, death: 'murdered by his own officers in the camp before Milan, where he had Aureolus shut up' },
    { key: 'cyprian', cleric: true, praenomen: 'Thascius', nomen: 'Caecilius', cognomen: 'Cyprianus', born: 210, faction: 'moderates', stats: [16, 2, 10, 13, 16], traits: ['honest', 'charismatic'],
      bio: 'Bishop of Carthage, a rich rhetor converted in middle age. He has gone into hiding to run his church from outside the city.', dies: 258, deathMonth: 8, death: 'beheaded at Carthage under Valerian, the first bishop of Africa to die a martyr', house: { patrician: false, prestige: 15, wealth: 400_000 } },
  ],
  diocletian: [
    { key: 'diocletian', ruler: true, praenomen: 'Gaius', nomen: 'Aurelius Valerius', cognomen: 'Diocletianus', born: 244, faction: 'optimates', stats: [10, 12, 14, 17, 9], traits: ['shrewd'],
      bio: 'The senior Augustus, born a freedman\'s son in Dalmatia.', dies: 311, deathMonth: 11, death: 'in his palace at Spalatum, where he grew cabbages and told the colleagues who begged him to take up the purple again to come and see them' },
    { key: 'galerius', scripted: true, praenomen: 'Gaius', nomen: 'Galerius Valerius', cognomen: 'Maximianus', born: 258, faction: 'optimates', stats: [7, 15, 11, 9, 5], traits: ['wrathful', 'pious', 'veteran'],
      bio: 'Diocletian\'s Caesar and son-in-law, a herdsman\'s son who hates the Christians. It was he who urged the persecution.', dies: 311, deathMonth: 4, death: 'of a hideous wasting disease, days after granting the Christians toleration and asking them to pray for him', house: { patrician: false, prestige: 40, wealth: 800_000 } },
    { key: 'constantius', praenomen: 'Marcus', nomen: 'Flavius Valerius', cognomen: 'Constantius', born: 250, faction: 'moderates', stats: [10, 14, 10, 12, 9], traits: ['honest', 'generous'],
      bio: 'Caesar in the West, called Chlorus, "the Pale". In his provinces the persecution goes no further than pulling down a few churches.', dies: 306, deathMonth: 6, death: 'at York, with his son Constantine at his side, who was hailed emperor by the army the same day', house: { patrician: false, prestige: 40, wealth: 700_000 } },
    { key: 'constantine_y', scripted: true, praenomen: 'Flavius', nomen: 'Valerius', cognomen: 'Constantinus', born: 272, faction: 'moderates', stats: [13, 17, 13, 13, 10], traits: ['brave', 'ambitious', 'charismatic'],
      bio: 'Constantius\' son, kept at Diocletian\'s court in Nicomedia as a pledge for his father\'s loyalty.', dies: 337, deathMonth: 4 },
    { key: 'maxentius_y', scripted: true, praenomen: 'Marcus', nomen: 'Aurelius Valerius', cognomen: 'Maxentius', born: 278, faction: 'populares', stats: [10, 8, 10, 9, 8], traits: ['epicurean', 'generous'],
      bio: 'Son of the Augustus Maximian and son-in-law of the Caesar Galerius, living on his estates near Rome and waiting to be named Caesar.', dies: 312, deathMonth: 9, death: 'drowned in the Tiber when the bridge of boats gave way under his fleeing army, at the Milvian Bridge' },
    { key: 'lactantius', cleric: true, praenomen: 'Lucius', nomen: 'Caecilius Firmianus', cognomen: 'Lactantius', born: 250, faction: 'moderates', stats: [17, 2, 6, 7, 18], traits: ['scholarly', 'honest'],
      bio: 'The professor of Latin rhetoric at Nicomedia, a Christian who has just lost his chair. He writes on the true worship of God, and watches the persecutors.', dies: 325, house: { patrician: false, prestige: 5, wealth: 100_000 } },
  ],
  constantine: [
    { key: 'maxentius', ruler: true, praenomen: 'Marcus', nomen: 'Aurelius Valerius', cognomen: 'Maxentius', born: 278, faction: 'populares', stats: [10, 8, 10, 9, 8], traits: ['epicurean'],
      bio: 'Princeps in Rome these six years. He has built more than anyone since Severus, and he does not leave the city.' },
    { key: 'constantine', ruler: true, praenomen: 'Flavius', nomen: 'Valerius', cognomen: 'Constantinus', born: 272, faction: 'moderates', stats: [13, 17, 13, 13, 10], traits: ['brave'],
      bio: 'Emperor in Gaul and Britain, marching on Rome.', dies: 337, deathMonth: 4, death: 'at Nicomedia, baptised on his deathbed in a white robe' },
    { key: 'licinius', scripted: true, praenomen: 'Valerius', nomen: 'Licinianus', cognomen: 'Licinius', born: 265, faction: 'moderates', stats: [8, 13, 12, 10, 4], traits: ['greedy', 'veteran'],
      bio: 'Emperor in the Balkans, Galerius\' old comrade, a farmer\'s son who hates a courtier and calls letters a public poison. He is to marry Constantine\'s sister.', dies: 325, death: 'strangled at Thessalonica, a year after Constantine broke him at Chrysopolis', house: { patrician: false, prestige: 30, wealth: 900_000 } },
    { key: 'hosius', cleric: true, praenomen: 'Hosius', nomen: 'Cordubensis', born: 256, faction: 'moderates', stats: [14, 2, 12, 10, 14], traits: ['honest', 'stoic'],
      bio: 'Bishop of Corduba, a confessor of the persecution, who travels with Constantine as his adviser on the Church.', dies: 359, house: { patrician: false, prestige: 10, wealth: 100_000 } },
    { key: 'eusebius', cleric: true, praenomen: 'Eusebius', nomen: 'Pamphili', born: 263, faction: 'moderates', stats: [13, 1, 9, 9, 19], traits: ['scholarly'],
      bio: 'A scholar at Caesarea in Palestine, writing the first history of the Church.', dies: 339, deathMonth: 4, house: { patrician: false, prestige: 5, wealth: 80_000 } },
    { key: 'arius', cleric: true, praenomen: 'Arius', nomen: 'Alexandrinus', born: 256, faction: 'populares', stats: [15, 1, 10, 8, 16], traits: ['charismatic', 'ambitious'],
      bio: 'A popular presbyter at Alexandria who teaches that the Son was created by the Father: "there was when He was not". The dockworkers sing his songs.', dies: 336, death: 'suddenly, in a public latrine in Constantinople, on the eve of his readmission to the Church', house: { patrician: false, prestige: 5, wealth: 50_000 } },
  ],
};

/** Generals who are seated only where a life begins on their staff (engine/columna.ts, R806): the war was theirs in that year. */
const ON_CAMPAIGN: Figure[] = [
  // Appian, Iberica 76-79 (consul in 141, before Numantia until Popillius came in 139; the treaty that he made and then denied); Livy, Per. 54, 59; Cicero, Brutus 96
  { key: 'pompeius_q', praenomen: 'Quintus', nomen: 'Pompeius', born: -184, faction: 'populares', stats: [13, 7, 11, 8, 9], traits: ['ambitious', 'deceitful'],
    bio: 'Consul last year, the first of his family, and he has the war before Numantia. He talks well. He lost a good many men in the ditches there, and he would like to have a peace, and not to be asked about it.', held: [['praetor', -144], ['consul', -141]], fate: [['censor', -131]], house: { patrician: false, prestige: 22, wealth: 250_000 } },
  // Tacitus, Annals 3.21, 4.13, 6.30 (proconsul of Africa from AD 18; one man in ten of a cohort that had run); 1.56 with Germanicus
  { key: 'apronius_l', praenomen: 'Lucius', nomen: 'Apronius', born: -30, faction: 'moderates', stats: [8, 12, 7, 10, 7], traits: ['wrathful', 'veteran'],
    bio: 'Governor of Africa. He held the roads and the bridges for Germanicus on the Rhine, and got the triumphal ornaments for it. He is of the old school, and people stop talking when he says so.', held: [['consul', 8]], house: { patrician: false, prestige: 25, wealth: 300_000 } },
];

const INDEX: Record<string, Figure> = Object.fromEntries([...Object.values(CONTEMPORARIES), ...Object.values(INTERLUDE_FIGURES), ON_CAMPAIGN].flat().map((f) => [f.key, f]));

/** "Gaius|Julius|Caesar" for each famous man living in a year: an ordinary boy is not given one of these names. */
/** One name, two spellings: Julius and Iulius, Junius and Iunius are the same house in every comparison of names. */
export const nomenKey = (nomen: string): string => nomen.replace(/\bJ/g, 'I');

/** A start whose famous men are its own: they are seated, and their names kept, in no game begun at another date. */
export const OWN_LIST = 'tiberius';
const OWN_KEYS = new Set(CONTEMPORARIES[OWN_LIST].map((f) => f.key));
const inStart = (f: Figure, start?: string): boolean => start === OWN_LIST || !OWN_KEYS.has(f.key);
const FAMOUS: Record<string, Set<string>> = {};
/** Every famous man's full name, in any era: a random Roman never borrows one (no 'Cornelius Tacitus' senator before Tacitus is grown). */
export function famousNames(start?: string): Set<string> {
  return (FAMOUS[start === OWN_LIST ? OWN_LIST : ''] ??= new Set(Object.values(INDEX).filter((f) => inStart(f, start)).map((f) => `${f.praenomen}|${nomenKey(f.nomen)}|${f.cognomen ?? ''}`)));
}

/** Men of an earlier list whom a start seats itself, with what is said of them in its own year. The first key is the ruler. */
export const START_BIOS: Record<string, Record<string, string>> = {
  tiberius: {
    tiberius_c: 'Princeps for five years, and nearly sixty: tall, stooped, and slow to speak, the best general of his age. He asks the Senate for its opinion and lets it see that he has one. He will not be called master.',
    germanicus: 'Caesar\'s nephew and adopted son, thirty-three this year. He is with his wife Agrippina in the East, settling kingdoms. The whole city loves him, and says so within Tiberius\' hearing.',
    sejanus: 'Prefect of the Guard, a knight from Volsinii, tireless and modest. Caesar has asked nothing of him yet that was not done by the evening.',
    claudius_e: 'Germanicus\' brother, lame and stammering, twenty-eight this year. The family does not let him stand for anything. He is writing a history, and plays dice.',
  },
};
/** What is said of a famous man in this game, and the year it was written for. */
export const bioIn = (s: GameState, f: Figure): { bio: string; list: string } => {
  const own = START_BIOS[s.sflags.scenario ?? '']?.[f.key];
  return own ? { bio: own, list: s.sflags.scenario } : { bio: f.bio, list: BIO_SCENARIO[f.key] ?? '' };
};
/** A start date's famous men, or an interlude's (data/interludes.ts), with the men it seats early. */
export const figuresFor = (id: string): Figure[] => [...(CONTEMPORARIES[id] ?? INTERLUDE_FIGURES[id] ?? []), ...(INTERLUDES[id]?.early ?? (id === OWN_LIST ? Object.keys(START_BIOS[id]).filter((k) => k !== 'tiberius_c') : [])).map((k) => INDEX[k]).filter(Boolean)];
/** Every list of famous men after the start date, in the order history brings them forward. */
/** Famous men wanted on the scene before their own list is seated, and the January they come forward: Crassus, praetor in
 *  73 BC, takes the war with Spartacus in the autumn of 72 (engine/historyDays.ts). */
export const COME_FORWARD: { key: string; year: number }[] = [{ key: 'crassus', year: -72 }];
export const figureByKey = (key: string): Figure | undefined => INDEX[key];

export const LATER_LISTS = (scenarioYears: { id: string; year: number }[]): { id: string; year: number }[] =>
  [...scenarioYears, ...Object.entries(INTERLUDES).map(([id, i]) => ({ id, year: i.year }))].sort((a, b) => a.year - b.year);

/** Two entries for one man: his age in one list and in a later one (Pompey and Cicero in 91 and 63 BC). */
export const sameMan = (a: Figure | undefined, b: Figure | undefined): boolean =>
  !!a && !!b && (a.key === b.key || (a.born === b.born && a.praenomen === b.praenomen && a.nomen === b.nomen && (a.cognomen ?? '') === (b.cognomen ?? '')));

/** The key the first list gives a man who comes in several (Pompey is 'pompey' in one and 'pompey_m' in the next). */
const FIRST: Record<string, string> = {};
export const firstKey = (key: string): string => (FIRST[key] ??= Object.values(INDEX).find((f) => sameMan(f, INDEX[key]))?.key ?? key);
/** What history still has for a man: his `fate`, and in a game begun before his own list's year (R879) the offices that
 *  list counts as held already, which there are still to come. */
export const fateOf = (s: GameState, f: Figure | undefined): Career => (!f ? [] : s.flags.boyhood ? [...(f.held ?? []), ...(f.fate ?? [])] : f.fate ?? []);
export const figureOf = (p: Person | undefined): Figure | undefined => (p?.hist ? INDEX[p.hist] : undefined);

/** The houses of the churchmen, as "nomen|surname": a bishop's name is his own or his city's (Hosius of Corduba, Arius of
 *  Alexandria, Eusebius the friend of Pamphilus), and founds no line of consuls. */
const CLERIC_HOUSES = new Set(Object.values(INDEX).filter((f) => f.cleric).map((f) => `${f.nomen}|${f.cognomen?.split(' ')[0] ?? ''}`));
/** A churchman's name, kept among the houses only to hold him: it has no cousins, no brides, no candidates and no head to
 *  court or to feud with. Every list of houses asks this. */
export const clericHouse = (f: { nomen: string; cognomen?: string } | undefined): boolean => !!f && CLERIC_HOUSES.has(`${f.nomen}|${f.cognomen ?? ''}`);
/** The names of the soldier emperors and their houses, and of a few men who rose alone: each came with one man (or with
 *  him and the sons history gives him, who are on the lists themselves), and no cousin of the game's making bears it. */
const ONE_MAN = new Set(Object.values(INDEX).filter((f) => (f.reign ?? 0) >= 193 || f.key === 'tigellinus' || /^(maximian|diocletian|constantius|galerius|constantine|licinius|maxentius)/.test(f.key)).map((f) => `${f.nomen}|${f.cognomen ?? ''}`));
export const oneManHouse = (f: { nomen: string; cognomen?: string } | undefined): boolean => clericHouse(f) || (!!f && ONE_MAN.has(`${f.nomen}|${f.cognomen ?? ''}`));
/** Two scholars whose surnames nobody of the game's making bears: a "P. Suetonius Tranquillus" with an army reads as the
 *  biographer. A cousin is plain Publius Suetonius, and they have no sons (Pliny, Letters 10.94, on Suetonius' childless marriage). */
const SCHOLARS = new Set(['Suetonius|Tranquillus', 'Domitius|Ulpianus']);
export const scholarHouse = (f: { nomen: string; cognomen?: string } | undefined): boolean => !!f && SCHOLARS.has(`${f.nomen}|${f.cognomen ?? ''}`);
/** A surname that came into the game with one famous man, and belongs to no house of its gens (Aelius Seianus, Cremutius
 *  Cordus): a cousin of the game's making is plain Aelius. */
const HOUSE_NAMES = new Set([...GENTES, ...EARLY_IMPERIAL_GENTES, ...LATE_GENTES].flatMap((g) => g.cognomina.map((c) => `${g.nomen}|${c}`)));
const BEARERS = new Map<string, Set<string>>();
for (const f of Object.values(INDEX)) if (f.cognomen) { const k = `${f.nomen}|${f.cognomen}`; BEARERS.set(k, (BEARERS.get(k) ?? new Set()).add(`${f.praenomen}${f.born}`)); }
export const loneSurname = (f: { nomen: string; cognomen?: string }): boolean => { const k = `${f.nomen}|${f.cognomen ?? ''}`; return !HOUSE_NAMES.has(k) && BEARERS.get(k)?.size === 1; };
/** The scenario (and so the year) a figure's bio was written for: the first list he appears in. */
const BIO_SCENARIO: Record<string, string> = {};
for (const [sc, list] of [...Object.entries(CONTEMPORARIES), ...Object.entries(INTERLUDE_FIGURES)]) for (const f of list) BIO_SCENARIO[f.key] ??= sc;
/** The year an interlude's bios were written for. */
export const interludeYear = (id: string): number | undefined => INTERLUDES[id]?.year;
export const bioScenarioOf = (key: string): string | undefined => BIO_SCENARIO[key];

/** True if history gave this man this office in the year after an election held in `electionYear`. */
export function fated(p: Person, office: string, electionYear: number): boolean {
  const y = addYears(electionYear, 1);
  // a man seated between start dates (data/interludes.ts) still has part of his remembered career ahead of him
  const f = figureOf(p);
  return !!f && [...(f.held ?? []), ...(f.fate ?? [])].some(([o, yr]) => o === office && yr === y);
}

/** Mortality multiplier: famous men usually live to the year history gave them. */
export function fameMortality(s: GameState, p: Person): number {
  // a real consul of the fasti (engine/fasti.ts) lives to hold his consulship, while history runs on its rails
  const fasti = s.sflags[`fastiMan_${p.id}`];
  if (fasti !== undefined && Number(fasti) >= s.year && !s.flags.fasti_drift) return 0;
  const f = figureOf(p);
  if (!f) return 1;
  // a man history kills in a battle does not die in bed before it, and if Rome wins it his clock moves on eight years
  if (f.diesIn && f.dies !== undefined) {
    const battle = s.sflags[`hwc_${f.diesIn}`];
    const away = f.diesLed && s.sflags[`hwy_${f.diesIn}`]; // you led it in his place
    if (!battle && s.year <= addYears(f.dies, 2)) return 0;
    if ((battle === 'won' || away) && s.year <= addYears(f.dies, 8)) return 0.35;
  }
  // past his year he is mortal; a reigning Princeps keeps his last year too, for the history beats that end it (Galba on 15 January 69)
  // (a scripted man is not taken by the death clock in his year either: his end is told on its date, by the beats or contemporariesMonthly)
  if (f.dies !== undefined && (s.year > f.dies || (s.year === f.dies && !f.scripted && !(f.reign !== undefined && (s.princepsId === p.id || (f.reign === f.dies && s.month <= (f.deathMonth ?? 0))))))) return 1; // (nor in bed before a reign of three months: Aemilian)
  // a ruler, or a man with offices still ahead of him in history, lives to see them
  if (f.ruler || f.scripted || (f.reign !== undefined && f.reign >= s.year) || fateOf(s, f).some(([, y]) => y >= s.year)) return 0;
  // a reigning Princeps of history reigns until his year comes (murder and civil war can still end it)
  if (f.reign !== undefined && f.dies !== undefined && s.princepsId === p.id) return 0;
  return f.dies === undefined ? 1 : 0.35;
}

/** Houses whose name belongs to a span of years: before the first of the line or after the last, no Roman the game
 *  makes bears it (the Gracchi died out with Gaius in 121 BC; the Appuleii Saturnini with the tribune in 100 BC; the
 *  Calpurnii Bibuli begin with Caesar's colleague, born about 102 BC). Keyed 'Nomen Cognomen'. */
export const HOUSE_YEARS: Record<string, [from: number, to: number]> = {
  'Sempronius Gracchus': [-300, -121],
  'Appuleius Saturninus': [-160, -100],
  'Calpurnius Bibulus': [-110, -30],
  'Livius Drusus': [-160, -40],
  'Porcius Cato': [-234, -42],
  'Hortensius Hortalus': [-140, 20],
  // the early Empire (Prosopographia Imperii Romani, 2nd ed.): a house before its first senator is no house. A name only
  // one man ever bore is never given to another: Pliny the Younger's came of his adoption in AD 79 (Letters 5.8)
  'Plinius Caecilius': [1, 0], 'Junius Mauricus': [1, 0], 'Verginius Rufus': [1, 0], 'Licinius Mucianus': [1, 0], 'Licinius Sura': [1, 0],
  'Cocceius Nerva': [-45, 98], 'Salvius Otho': [10, 69], 'Annius Verus': [73, 180], 'Sosius Senecio': [90, 180], 'Calpurnius Agricola': [130, 200],
  'Neratius Priscus': [75, 200], 'Neratius Marcellus': [75, 200], 'Pompeius Falco': [95, 199], 'Bruttius Praesens': [85, 260],
  'Javolenus Priscus': [70, 200], 'Minicius Fundanus': [90, 200], 'Catilius Severus': [95, 200], 'Iulius Servianus': [85, 136],
  'Iulius Agricola': [1, 0],
  // the late Empire (A. H. M. Jones, J. R. Martindale, J. Morris, The Prosopography of the Later Roman Empire I, 1971)
  'Aurelius Symmachus': [318, 530], 'Flavius Ablabius': [315, 440], 'Flavius Philippus': [325, 420], 'Flavius Dalmatius': [300, 340],
  'Domitius Zenophilus': [300, 400], 'Septimius Acindynus': [285, 400], 'Vettius Praetextatus': [315, 400], 'Virius Nicomachus': [325, 450],
  'Amnius Manius': [305, 400], 'Locrius Verinus': [300, 400], 'Turcius Apronianus': [285, 450], 'Publilius Optatianus': [285, 400],
  'Junius Bassus': [285, 400], 'Ovinius Gallicanus': [285, 400],
};

/** May a man the game makes bear this house's name in this year? (data/names.ts lists the houses for whole eras.) */
export const houseNameOk = (nomen: string, cognomen: string | undefined, year: number): boolean => {
  const span = cognomen ? HOUSE_YEARS[`${nomen} ${cognomen.split(' ')[0]}`] : undefined;
  return !span || (year >= span[0] && year <= span[1]);
};

/** The years a famous man's name is his alone: from a generation before his birth to a generation after his death. */
const nameWindow = (f: Figure): [number, number] => [f.born - 45, (f.dies ?? f.born + 75) + 45];

/** Why a man the game made may not hold office in `year` under his name: he bears the full name of a famous man of
 *  that generation (a second M. Calpurnius Bibulus), or the name of a house that did not exist that year (a
 *  Saturninus thirty years after the last of them). Famous men themselves, and the real consuls the fasti seat
 *  (engine/fasti.ts marks them), are not namesakes. */
export function namesakeClash(p: Pick<Person, 'praenomen' | 'nomen' | 'cognomen' | 'hist' | 'gender'>, year: number, real = false, start?: string): string | undefined {
  if (p.hist || real || p.gender !== 'm') return undefined;
  for (const f of figuresNamed(p.praenomen, p.nomen, p.cognomen, start)) {
    const [a, b] = nameWindow(f);
    if (year >= a && year <= b) return `the name of ${f.praenomen} ${f.nomen}${f.cognomen ? ' ' + f.cognomen : ''}`;
  }
  if (!houseNameOk(p.nomen, p.cognomen, year)) return `the name of the ${p.nomen} ${p.cognomen} out of its years`;
  return undefined;
}
const NAMED = new Map<string, Figure[]>();
for (const f of Object.values(INDEX)) { const k = `${f.praenomen}|${nomenKey(f.nomen)}|${f.cognomen ?? ''}`; NAMED.set(k, [...(NAMED.get(k) ?? []), f]); }

/** Every famous man of this exact name (data/fasti.ts reads them to tell the famous man from his namesake). */
export const figuresNamed = (praenomen: string, nomen: string, cognomen?: string, start?: string): Figure[] => (NAMED.get(`${praenomen}|${nomenKey(nomen)}|${cognomen ?? ''}`) ?? []).filter((f) => inStart(f, start));
