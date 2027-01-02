// What is known, and when (round 541): the men who filled an empty consulship, the censors, the first men of the Senate,
// the chief priests, the dictators and the deaths of real consuls; the laws and colonies with their years; the wars of
// the Republic's provinces. While a game's history runs on its rails (engine/fasti.ts fastiOnRails) engine/historyLock.ts
// holds the dice to these tables; the player's own acts are never held to them.
//
// Sources: T. R. S. Broughton, The Magistrates of the Roman Republic (1951-2), for every office and most deaths of the
// Republic, with the ancient author named beside an entry where he is the only witness; for the Empire A. Degrassi, I
// fasti consolari (1952), and the authors named. Months are 0 to 11. A year whose names or facts are in dispute is left
// out here, and the game then says nothing about it: the censors of 64 and 61 BC (names not preserved), the suffects of
// 162 and 130 BC, the first men of the Senate after 70 BC.
// Names are written as in data/fasti.ts, 'Praenomen|Nomen|Cognomen'; '@' and a year after one is the consulship by which
// the man is told from his namesakes.

/** Suffect consuls of the Republic, by the year and month they came in. Every other empty seat of the Republic stayed
 *  empty: none was chosen for Paullus in 216, for Marcellus and Crispinus in 208, for Metellus in 68 BC. */
export interface Suffect {
  month: number; name: string; instead: string;
  /** what must be so in this game for him to come in */
  after?: DatedDeath['after'];
  /** the man he follows lays the office down for him (43 BC); every other suffect fills a seat already empty */
  yields?: boolean;
}
export const SUFFECTS: Record<number, Suffect[]> = {
  [-217]: [{ month: 6, name: 'Marcus|Atilius|Regulus@-227', instead: 'Gaius|Flaminius|' }], // Livy 22.25.16
  [-180]: [{ month: 6, name: '!Quintus|Fulvius|Flaccus', instead: 'Gaius|Calpurnius|Piso' }], // Livy 40.37.6
  [-86]: [{ month: 1, name: '!Lucius|Valerius|Flaccus', instead: 'Gaius|Marius|' }], // Velleius 2.23.2; Appian, Civil Wars 1.75
  [-44]: [{ month: 3, name: 'Publius|Cornelius|Dolabella', instead: 'Gaius|Julius|Caesar' }], // Dio 44.22
  // Caesar's heir on 19 August with his cousin Pedius, in the places of the consuls dead at Mutina; after the triumvirate
  // was made in November he laid the office down, Pedius died, and two of Caesar's old officers had the last weeks of the
  // year (Appian, Civil Wars 3.94, 4.2, 4.6; Velleius 2.65; Dio 46.45, 47.15; the fasti)
  [-43]: [
    { month: 7, name: 'Gaius|Octavius|', instead: 'Gaius|Vibius|Pansa Caetronianus', after: 'ides' },
    { month: 7, name: 'Quintus|Pedius|', instead: 'Aulus|Hirtius|', after: 'ides' },
    { month: 11, name: 'Publius|Ventidius|', instead: 'Gaius|Octavius|', after: 'ides', yields: true },
    { month: 11, name: 'Gaius|Carrinas|', instead: 'Quintus|Pedius|', after: 'ides' },
  ],
};

/** Censors by the year they took office. No others were chosen in the Republic's years the game covers. */
export const CENSORS: Record<number, [string, string]> = {
  [-225]: ['Gaius|Claudius|Centho@-240', 'Marcus|Junius|Pera@-230'], // Fasti Capitolini
  [-220]: ['Lucius|Aemilius|Papus@-225', 'Gaius|Flaminius|@-223'], // Livy 23.22.3, 24.11.7
  [-214]: ['Marcus|Atilius|Regulus@-227', 'Publius|Furius|Philus@-223'], // Livy 24.11.6
  [-210]: ['!Lucius|Veturius|Philo@-220', 'Publius|Licinius|Crassus Dives'], // Livy 27.6.17
  [-209]: ['Marcus|Cornelius|Cethegus', 'Publius|Sempronius|Tuditanus'], // Livy 27.11.7
  [-204]: ['Marcus|Livius|Salinator', 'Gaius|Claudius|Nero'], // Livy 29.37
  [-199]: ['Publius|Cornelius|Scipio', 'Publius|Aelius|Paetus'], // Livy 32.7.1
  [-194]: ['Gaius|Cornelius|Cethegus', 'Sextus|Aelius|Paetus'], // Livy 34.44.4
  [-189]: ['Titus|Quinctius|Flamininus', 'Marcus|Claudius|Marcellus'], // Livy 37.58.2
  [-184]: ['Lucius|Valerius|Flaccus', 'Marcus|Porcius|Cato'], // Livy 39.41
  [-179]: ['Marcus|Aemilius|Lepidus', 'Marcus|Fulvius|Nobilior'], // Livy 40.45.6
  [-174]: ['Quintus|Fulvius|Flaccus@-179', 'Aulus|Postumius|Albinus Luscus'], // Livy 41.27.1
  [-142]: ['Publius|Cornelius|Scipio Aemilianus', 'Lucius|Mummius|'],
  [-136]: ['Appius|Claudius|Pulcher@-143', 'Quintus|Fulvius|Nobilior@-153'],
  [-131]: ['Quintus|Caecilius|Metellus Macedonicus@-143', 'Quintus|Pompeius|@-141'], // the first two plebeians together: Livy, Summary 59
  [-125]: ['Gnaeus|Servilius|Caepio', 'Lucius|Cassius|Longinus Ravilla'],
  [-120]: ['Quintus|Caecilius|Metellus Balearicus', 'Lucius|Calpurnius|Piso Frugi'],
  [-115]: ['Lucius|Caecilius|Metellus Diadematus', 'Gnaeus|Domitius|Ahenobarbus@-122'],
  [-109]: ['Marcus|Aemilius|Scaurus', 'Marcus|Livius|Drusus'],
  [-108]: ['Quintus|Fabius|Maximus Eburnus', 'Gaius|Licinius|Geta'],
  [-102]: ['Quintus|Caecilius|Metellus', 'Gaius|Caecilius|Metellus Caprarius'], // Numidicus and his cousin
  [-97]: ['Lucius|Valerius|Flaccus@-100', 'Marcus|Antonius|@-99'],
  [-92]: ['Gnaeus|Domitius|Ahenobarbus@-96', 'Lucius|Licinius|Crassus'],
  [-89]: ['Publius|Licinius|Crassus', 'Lucius|Julius|Caesar'],
  [-86]: ['Lucius|Marcius|Philippus', 'Marcus|Perperna|'],
  [-70]: ['Lucius|Gellius|Publicola', 'Gnaeus|Cornelius|Lentulus Clodianus'],
  [-65]: ['Quintus|Lutatius|Catulus', 'Marcus|Licinius|Crassus'],
  [-55]: ['Marcus|Valerius|Messalla Niger', 'Publius|Servilius|Vatia'],
  [-22]: ['Lucius|Munatius|Plancus@-42', 'Paullus|Aemilius|Lepidus@-34'], // the last two private men to hold it together: Velleius 2.95.3; Dio 54.2
  [-50]: ['Appius|Claudius|Pulcher@-54', 'Lucius|Calpurnius|Piso Caesoninus@-58'],
};
/** What a college that broke up left behind it, told once in its month. */
export const CENSOR_ENDS: { year: number; month: number; office: number; text: string }[] = [
  { year: -213, month: 0, office: -214, text: 'M. Atilius Regulus lays down the censorship, as custom asks of a man whose colleague is dead.' }, // Livy 24.43.4
  { year: -210, month: 9, office: -210, text: 'P. Licinius Crassus lays down the censorship with the rolls unread: his colleague is dead, and nobody serves alone.' }, // Livy 27.6.18
  { year: -109, month: 9, office: -109, text: 'The censor M. Livius Drusus is dead. His colleague Scaurus would not lay down the office until the tribunes threatened him with prison.' }, // Plutarch, Roman Questions 50
];

/** The first man of the Senate, by the year the censors named him (F. X. Ryan, Rank and Participation in the Republican
 *  Senate, 1998). Renamed at each lustrum while he lived. */
export const FIRST_MEN: Record<number, string> = {
  [-209]: 'Quintus|Fabius|Maximus', // Livy 27.11.9-12
  [-199]: 'Publius|Cornelius|Scipio', // Livy 34.44.4, 38.28.2
  [-184]: 'Lucius|Valerius|Flaccus', // Livy 39.52.1
  [-179]: 'Marcus|Aemilius|Lepidus', // Livy 40.51.1
  [-136]: 'Appius|Claudius|Pulcher@-143', // Plutarch, Tiberius Gracchus 4.1
  [-125]: 'Publius|Cornelius|Lentulus@-162', // the consul of 162 BC
  [-115]: 'Marcus|Aemilius|Scaurus', // Sallust, Jugurtha 25.4
  [-86]: 'Lucius|Valerius|Flaccus@-100', // the consul of 100 BC: Livy, Summary 83
  [-70]: 'Mamercus|Aemilius|Lepidus Livianus', // Valerius Maximus 7.7.6
};

/** The chief priests, by the year each came in; each held it till he died. (From 12 BC it goes with the throne.) */
export const CHIEF_PRIESTS: [from: number, name: string][] = [
  [-243, 'Lucius|Caecilius|Metellus@-251'], // blind, the story went, from carrying the Palladium out of the fire: Pliny, Natural History 7.139-141
  [-221, 'Lucius|Cornelius|Lentulus Caudinus@-237'], // Livy 22.10.1
  [-212, 'Publius|Licinius|Crassus Dives'], // Livy 25.5.2-4
  [-183, 'Gaius|Servilius|Geminus'], // Livy 39.46.1
  [-180, 'Marcus|Aemilius|Lepidus'], // Livy 40.42.12
  [-141, 'Publius|Cornelius|Scipio Nasica'],
  [-132, 'Publius|Licinius|Crassus Mucianus'],
  [-130, 'Publius|Mucius|Scaevola'],
  [-114, 'Lucius|Caecilius|Metellus Delmaticus'],
  [-103, 'Gnaeus|Domitius|Ahenobarbus@-96'], // the first the people chose under his own law: Livy, Summary 67
  [-89, 'Quintus|Mucius|Scaevola@-95'],
  [-81, 'Quintus|Caecilius|Metellus Pius@-80'],
  [-63, 'Gaius|Julius|Caesar'],
  [-44, 'Marcus|Aemilius|Lepidus'], // Dio 44.53.6
];

/** What a dated line rests on, where this game may have gone another way (engine/historyLock.ts asItWent): a day of a
 *  great war that Rome won or lost, famous men who must be alive, famous men who must be dead. `other`: what is said
 *  instead when it did not go so; without it nothing is said, and nothing done. */
export interface AsWent { day?: [battle: string, went: 'won' | 'lost']; needs?: string[]; gone?: string[]; other?: string }

/** Dictators after Fabius in 217 BC (engine/onTheDay.ts names him), named in their months: those named to hold the
 *  elections, as the elections come in the game's year. `rules`: he takes the field
 *  with the six months' power; the rest were named for one task and laid the office down when it was done. */
export const DICTATORS: ({ year: number; month: number; name: string; rules?: boolean; text: string } & AsWent)[] = [
  { year: -216, month: 8, name: 'Marcus|Junius|Pera', rules: true, day: ['hannibal_cannae', 'lost'], gone: ['paullus'], text: 'With one consul dead and the other gathering the survivors at Canusium, M. Junius Pera is named dictator. He arms eight thousand slaves, bought from their masters, and takes down the Gallic spoils from the temples for want of weapons.' }, // Livy 22.57.9-11, 23.14.2-4
  { year: -216, month: 10, name: 'Marcus|Fabius|Buteo', day: ['hannibal_cannae', 'lost'], text: 'So many senators died at Cannae that the oldest living censor, M. Fabius Buteo, is made a second dictator for one day\'s work. He reads out one hundred and seventy-seven new names, lays down his office on the Rostra and walks home.' }, // Livy 23.22.10-23.23
  { year: -213, month: 6, name: 'Gaius|Claudius|Centho', text: 'C. Claudius Centho is named dictator to hold the consular elections, and lays the office down when the votes are counted.' }, // Livy 25.2.3
  { year: -210, month: 6, name: 'Quintus|Fulvius|Flaccus', text: 'Q. Fulvius Flaccus is named dictator to hold the consular elections. The tribunes object that he comes out of them a consul himself, and the Senate lets it stand.' }, // Livy 27.5-6
  { year: -208, month: 10, name: 'Titus|Manlius|Torquatus', gone: ['marcellus'], text: 'Both consuls went down in one ambush, and Rome is left without either. T. Manlius Torquatus is named dictator, holds the great games, and lays the office down.' }, // Livy 27.33.6-8
  { year: -207, month: 6, name: 'Marcus|Livius|Salinator', day: ['hannibal_metaurus', 'won'], text: 'The consul M. Livius Salinator, home from the Metaurus, is named dictator to hold the consular elections.',
    other: 'The consul M. Livius Salinator is named dictator to hold the consular elections.' }, // Livy 28.10.1
  { year: -205, month: 6, name: 'Quintus|Caecilius|Metellus', text: 'Q. Caecilius Metellus is named dictator to hold the consular elections.' }, // Livy 29.10.2
  { year: -203, month: 6, name: 'Publius|Sulpicius|Galba', text: 'P. Sulpicius Galba is named dictator, to call the consul Servilius back from his plan of crossing to Africa and to hold the elections.' }, // Livy 30.24.1-4
  { year: -202, month: 6, name: 'Gaius|Servilius|Geminus', text: 'C. Servilius Geminus is named dictator to hold the consular elections. Storms break up one day named for them after another.' }, // Livy 30.39.4
];

export interface DatedDeath {
  name: string;
  /** a year he was consul or censor, by which the man is known among his namesakes */
  of: number;
  /** the year he died, and the month where it is known or the season allows one */
  dies: number;
  month?: number;
  how: string;
  /** `how` puts him in these provinces, or (none) at Rome: a man this game sent to govern another dies there instead */
  at?: string[];
  /** the world's news already tells it */
  quiet?: boolean;
  /** killed on a day of a great war (sflags hwc_<battle>): only if Rome lost it */
  battle?: string;
  /** only in a game that has had Caesar's war, or the murder of Caesar */
  after?: 'caesars_war' | 'ides' | 'four_emperors' | 'gaius_dead';
}
/** Real consuls of the fasti who have no entry of their own in data/contemporaries.ts, and the year they died. */
export const DEATHS: DatedDeath[] = [
  // ——— before Hannibal ———
  { name: 'Gaius|Atilius|Regulus', of: -225, dies: -225, month: 7, how: ', killed among the horsemen at Telamon', quiet: true }, // Polybius 2.28.10
  { name: 'Lucius|Caecilius|Metellus', of: -251, dies: -221, month: 3, how: ', blind, past ninety, chief priest of Rome for twenty-two years' }, // Pliny, Natural History 7.139-141, 7.157
  // ——— the war with Hannibal and after ———
  { name: 'Lucius|Cornelius|Lentulus Caudinus', of: -237, dies: -213, month: 9, how: ', chief priest of Rome' }, // Livy 25.2.2
  { name: 'Gnaeus|Servilius|Geminus', of: -217, dies: -216, month: 7, how: ', killed at Cannae in the middle of the line', battle: 'hannibal_cannae' }, // Livy 22.49.16
  { name: 'Lucius|Postumius|Albinus', of: -229, dies: -215, month: 2, how: ', consul-elect, killed with his army by the Boii in the Litana forest' }, // Livy 23.24.6-13
  { name: 'Publius|Furius|Philus', of: -214, dies: -213, month: 0, how: ', in his censorship' }, // Livy 24.43.4
  { name: 'Tiberius|Sempronius|Gracchus', of: -215, dies: -212, month: 3, how: ', killed in an ambush in Lucania' }, // Livy 25.15-17
  { name: 'Appius|Claudius|Pulcher', of: -212, dies: -211, month: 5, how: ', of the wound he took before Capua' }, // Livy 26.16.1
  { name: 'Gnaeus|Fulvius|Centumalus', of: -211, dies: -210, month: 6, how: ', killed with his army at Herdonea' }, // Livy 27.1
  { name: 'Lucius|Veturius|Philo', of: -210, dies: -210, month: 9, how: ', in his censorship' }, // Livy 27.6.18
  { name: 'Titus|Quinctius|Crispinus', of: -208, dies: -208, month: 11, how: ', of the wounds he took in the ambush at Venusia' }, // Livy 27.33.6
  // before his father, who spoke at his funeral (Cicero, Cato the Elder 12; Plutarch, Fabius 24); the year is not recorded
  { name: 'Quintus|Fabius|Maximus', of: -213, dies: -205, how: '. His father spoke at the funeral, and gave out copies of the speech' },
  { name: 'Marcus|Valerius|Laevinus', of: -210, dies: -200, how: '' }, // Livy 31.50.4
  { name: 'Marcus|Cornelius|Cethegus', of: -204, dies: -196, how: '' }, // Livy 33.42.5
  { name: 'Gnaeus|Cornelius|Lentulus', of: -201, dies: -184, how: '' }, // Livy 39.45.8
  { name: 'Publius|Licinius|Crassus Dives', of: -205, dies: -183, month: 1, how: ', chief priest of Rome' }, // Livy 39.46.1
  { name: 'Gaius|Servilius|Geminus', of: -203, dies: -180, month: 5, how: ', chief priest of Rome, of the plague' }, // Livy 40.42.11
  { name: 'Lucius|Valerius|Flaccus', of: -195, dies: -180, month: 5, how: ', of the plague' }, // Livy 40.42.6
  { name: 'Gaius|Calpurnius|Piso', of: -180, dies: -180, month: 5, how: ', in his consulship. Some say the plague, and some say his wife' }, // Livy 40.37.1-7
  { name: 'Marcus|Claudius|Marcellus', of: -196, dies: -177, how: '' }, // Livy 41.13.4
  { name: 'Gnaeus|Cornelius|Scipio Hispallus', of: -176, dies: -176, month: 5, how: ', in his consulship, after a stroke on the Alban Mount' }, // Livy 41.16.3
  { name: 'Quintus|Petillius|Spurinus', of: -176, dies: -176, month: 7, how: ', killed by the Ligurians in his consulship' }, // Livy 41.18.11
  { name: 'Gnaeus|Servilius|Caepio', of: -203, dies: -174, how: ', of the plague' }, // Livy 41.21.8
  { name: 'Publius|Aelius|Paetus', of: -201, dies: -174, how: ', of the plague' }, // Livy 41.21.8
  { name: 'Tiberius|Sempronius|Longus', of: -194, dies: -174, how: ', of the plague' }, // Livy 41.21.8
  { name: 'Quintus|Fulvius|Flaccus', of: -179, dies: -172, how: ', by his own hand' }, // Livy 42.28.10-12
  { name: 'Lucius|Quinctius|Flamininus', of: -192, dies: -170, how: '' }, // Livy 43.11.13
  { name: 'Gaius|Livius|Salinator', of: -188, dies: -170, how: '' }, // Livy 43.11.13
  { name: 'Gaius|Claudius|Pulcher', of: -177, dies: -167, how: '' }, // Livy 45.44.3
  { name: 'Marcus|Aemilius|Lepidus', of: -187, dies: -152, how: ', chief priest of Rome' }, // Livy, Summary 48
  // ——— the Gracchi to Marius ———
  { name: 'Publius|Licinius|Crassus Mucianus', of: -131, dies: -130, month: 0, battle: 'aristonicus_leucae', how: ', taken and killed in Asia in the war with Aristonicus' }, // Livy, Summary 59; Velleius 2.4.1
  { name: 'Marcus|Perperna|', of: -130, dies: -129, how: ', at Pergamum, on his way home from the victory over Aristonicus', at: ['asia'] }, // Strabo 14.1.38
  { name: 'Marcus|Fulvius|Flaccus', of: -125, dies: -121, month: 1, how: ', killed with his son in the fall of Gaius Gracchus', after: 'gaius_dead' }, // Plutarch, Gaius Gracchus 16
  { name: 'Gaius|Papirius|Carbo', of: -120, dies: -119, how: ', by his own hand, after young Crassus had him condemned', at: [] }, // Cicero, Letters to Friends 9.21.3
  { name: 'Marcus|Porcius|Cato', of: -118, dies: -118, month: 9, how: ', in Africa, in his consulship' }, // Gellius 13.20.10
  { name: 'Marcus|Livius|Drusus', of: -112, dies: -109, month: 9, how: ', in his censorship' }, // Plutarch, Roman Questions 50
  { name: 'Lucius|Cassius|Longinus', of: -107, dies: -107, month: 8, how: ', killed by the Tigurini in Gaul, in his consulship' }, // Caesar, Gallic War 1.7, 1.12; Livy, Summary 65
  { name: 'Marcus|Aurelius|Scaurus', of: -108, dies: -105, month: 9, how: ', killed by the Cimbri, whose prisoner he was, for telling them that Rome could not be beaten' }, // Livy, Summary 67
  { name: 'Lucius|Caecilius|Metellus Delmaticus', of: -119, dies: -103, month: 4, how: ', chief priest of Rome' },
  { name: 'Lucius|Aurelius|Orestes', of: -103, dies: -103, month: 7, how: ', in his consulship' }, // Plutarch, Marius 14.7
  // ——— the Social War and Sulla ———
  { name: 'Publius|Rutilius|Lupus', of: -90, dies: -90, month: 5, how: ', killed at the crossing of the Tolenus in his consulship', battle: 'social_consul_dead' }, // Ovid, Fasti 6.563-566; Appian, Civil Wars 1.43
  { name: 'Lucius|Porcius|Cato', of: -89, dies: -89, month: 1, how: ', killed fighting the Marsi by the Fucine Lake, in his consulship' }, // Appian, Civil Wars 1.50; Livy, Summary 75
  { name: 'Titus|Didius|', of: -98, dies: -89, month: 5, how: ', killed fighting the allies' }, // Ovid, Fasti 6.567-568
  { name: 'Aulus|Postumius|Albinus', of: -99, dies: -89, month: 4, how: ', stoned to death by his own soldiers' }, // Livy, Summary 75
  { name: 'Gnaeus|Domitius|Ahenobarbus', of: -96, dies: -89, month: 8, how: ', chief priest of Rome' },
  { name: 'Manius|Aquillius|', of: -101, dies: -88, month: 8, how: ', in Asia: Mithridates had molten gold poured down his throat', at: ['asia'] }, // Appian, Mithridatic Wars 21
  { name: 'Quintus|Pompeius|Rufus', of: -88, dies: -88, month: 11, how: ', cut down by the soldiers of Pompeius Strabo, whose army he had come to take over' }, // Appian, Civil Wars 1.63
  { name: 'Gnaeus|Octavius|', of: -87, dies: -87, month: 10, how: ', killed on the Janiculum in his consul\'s robes, and his head set up on the Rostra' }, // Appian, Civil Wars 1.71
  { name: 'Lucius|Julius|Caesar', of: -90, dies: -87, month: 10, how: ', killed by the men of Marius and Cinna' }, // Appian, Civil Wars 1.72
  { name: 'Marcus|Antonius|', of: -99, dies: -87, month: 10, how: ', found by the men of Marius in the house of a friend. The soldiers sent to kill him stood and listened to him until their officer did it himself' }, // Plutarch, Marius 44
  { name: 'Publius|Licinius|Crassus', of: -97, dies: -87, month: 10, how: ', by his own hand, when Marius and Cinna took Rome' }, // Livy, Summary 80
  { name: 'Lucius|Valerius|Flaccus', of: -86, dies: -85, month: 0, how: ', killed at Nicomedia by his own legate Fimbria', at: ['asia', 'bithynia'] }, // Appian, Mithridatic Wars 52
  { name: 'Lucius|Cornelius|Cinna', of: -87, dies: -84, month: 1, how: ', killed at Ancona by his own soldiers' }, // Appian, Civil Wars 1.78
  { name: 'Lucius|Domitius|Ahenobarbus', of: -94, dies: -82, month: 5, how: ', killed in the Senate House on the order of the younger Marius' }, // Appian, Civil Wars 1.88
  { name: 'Quintus|Mucius|Scaevola', of: -95, dies: -82, month: 5, how: ', chief priest of Rome, killed before the temple of Vesta on the order of the younger Marius' }, // Livy, Summary 86
  { name: 'Gaius|Marius|', of: -82, dies: -82, month: 10, how: ', by his own hand in a tunnel under Praeneste' }, // Livy, Summary 88
  { name: 'Gnaeus|Papirius|Carbo', of: -85, dies: -82, month: 11, how: ', in his third consulship, executed at Lilybaeum by young Pompey' }, // Livy, Summary 89
  { name: 'Gaius|Norbanus|', of: -83, dies: -82, month: 11, how: ', by his own hand in the market place of Rhodes' }, // Appian, Civil Wars 1.91
  { name: 'Marcus|Aemilius|Lepidus', of: -78, dies: -77, month: 7, how: ', in Sardinia, after his rising failed', at: ['sardinia'] }, // Plutarch, Pompey 16
  { name: 'Appius|Claudius|Pulcher', of: -79, dies: -76, how: ', in his province of Macedonia', at: ['macedonia'] }, // Sallust, Histories 2.80; Orosius 5.23.19
  { name: 'Lucius|Octavius|', of: -75, dies: -74, month: 2, how: ', in his province of Cilicia', at: ['cilicia'] }, // Plutarch, Lucullus 6.1
  { name: 'Gaius|Aurelius|Cotta', of: -75, dies: -74, month: 11, how: ', of an old wound, the day before his triumph', at: [] }, // Asconius 14 C
  // ——— the last years of the Republic ———
  { name: 'Lucius|Caecilius|Metellus', of: -68, dies: -68, month: 1, how: ', in the first weeks of his consulship' }, // Dio 36.4.1
  { name: 'Publius|Cornelius|Lentulus Sura', of: -71, dies: -63, month: 11, how: ', the first of Catiline\'s men to be put to death' }, // Sallust, Catiline 55 (the five in the Tullianum have a line of their own: engine/catilineDays.ts, arcCatiline.ts)
  { name: 'Quintus|Caecilius|Metellus Pius', of: -80, dies: -63, month: 6, how: ', chief priest of Rome' }, // Dio 37.37.1
  { name: 'Quintus|Marcius|Rex', of: -68, dies: -61, how: '' }, // Cicero, To Atticus 1.16.10
  { name: 'Quintus|Lutatius|Catulus', of: -78, dies: -60, month: 1, how: '' }, // Cicero, To Atticus 1.20.3
  { name: 'Quintus|Caecilius|Metellus Celer', of: -60, dies: -59, month: 3, how: ', so suddenly that the city talks of poison and of his wife', at: [] }, // Cicero, For Caelius 59
  { name: 'Lucius|Licinius|Lucullus', of: -74, dies: -56, month: 0, how: ', his mind gone before him' }, // Plutarch, Lucullus 43
  { name: 'Gaius|Scribonius|Curio', of: -76, dies: -53, how: '' }, // Cicero, Letters to Friends 2.2
  { name: 'Quintus|Hortensius|Hortalus', of: -69, dies: -50, month: 5, how: '' }, // Cicero, Letters to Friends 8.13.2
  { name: 'Lucius|Domitius|Ahenobarbus', of: -54, dies: -48, month: 7, how: ', killed in the flight from Pharsalus', after: 'caesars_war' }, // Caesar, Civil War 3.99
  { name: 'Appius|Claudius|Pulcher', of: -54, dies: -48, month: 5, how: ', in Euboea', after: 'caesars_war' }, // Lucan 5.194-236; Valerius Maximus 1.8.10
  { name: 'Lucius|Cornelius|Lentulus Crus', of: -49, dies: -48, month: 9, how: ', killed in Egypt the day after Pompey', after: 'caesars_war' }, // Caesar, Civil War 3.104
  { name: 'Aulus|Gabinius|', of: -58, dies: -47, month: 0, how: ', of sickness at Salona', after: 'caesars_war' }, // Alexandrian War 43
  { name: 'Lucius|Afranius|', of: -60, dies: -46, month: 3, how: ', killed after Thapsus', after: 'caesars_war' }, // African War 95
  { name: 'Quintus|Caecilius|Metellus Pius Scipio', of: -52, dies: -46, month: 3, how: ', by his own sword at sea after Thapsus', after: 'caesars_war' }, // African War 96; Livy, Summary 114
  { name: 'Marcus|Claudius|Marcellus', of: -51, dies: -45, month: 4, how: ', stabbed at Piraeus by one of his own friends', after: 'caesars_war' }, // Cicero, Letters to Friends 4.12
  { name: 'Publius|Servilius|Vatia', of: -79, dies: -44, how: ', at ninety' }, // Dio 45.16.1
  { name: 'Servius|Sulpicius|Rufus', of: -51, dies: -43, month: 0, how: ', on the Senate\'s embassy to Antony', after: 'ides' }, // Cicero, Philippics 9
  { name: 'Aulus|Hirtius|', of: -43, dies: -43, month: 3, how: ', killed in the camp of Antony before Mutina, in his consulship', after: 'ides' }, // Cicero, Letters to Friends 11.13.2
  { name: 'Gaius|Vibius|Pansa Caetronianus', of: -43, dies: -43, month: 3, how: ', of the wounds he took before Mutina, in his consulship', after: 'ides' }, // the same
  { name: 'Quintus|Pedius|', of: -43, dies: -43, month: 11, how: ', in his consulship, worn out by one night of quieting the city while the first men on the lists were hunted', after: 'ides' }, // Appian, Civil Wars 4.6
  { name: 'Gaius|Claudius|Marcellus', of: -50, dies: -40, how: '' }, // Plutarch, Antony 31
  { name: 'Marcus|Aemilius|Lepidus', of: -46, dies: -13, how: ', chief priest still, at Circeii, where he had been sent to live out of the way' }, // Dio 54.27.2; Suetonius, Augustus 16.4
  // ——— the Empire ———
  // the emperor: engine/imperialBeats.ts tells his end in January; this line keeps him alive until then in a game that met him as consul (R587)
  { name: 'Servius|Sulpicius|Galba', of: 33, dies: 69, month: 1, how: ', cut down by the Praetorians in the Forum', after: 'four_emperors' }, // Tacitus, Histories 1.41
  { name: 'Titus|Vinius|Rufinus', of: 69, dies: 69, month: 0, how: ', cut down beside the temple of Caesar an hour after Galba', after: 'four_emperors' }, // Tacitus, Histories 1.42
  { name: 'Gaius|Oppius|Sabinus', of: 84, dies: 85, month: 5, how: ', killed with his army by the Dacians in Moesia', quiet: true }, // Suetonius, Domitian 6; Jordanes, Getica 76
  { name: 'Lucius|Valerius|Catullus Messallinus', of: 73, dies: 95, how: ', blind and feared to the last' }, // alive in 93 (Tacitus, Agricola 45), dead before Nerva's dinner of 97 (Pliny, Letters 4.22)
  { name: 'Titus|Flavius|Clemens', of: 95, dies: 95, month: 4, how: ', put to death by Domitian almost before he had laid down his consulship' }, // Suetonius, Domitian 15; Dio 67.14
  { name: 'Manius|Acilius|Glabrio', of: 91, dies: 95, month: 8, how: ', put to death on Domitian\'s order' }, // Suetonius, Domitian 10; Dio 67.14
  { name: 'Aulus|Cornelius|Palma Frontonianus', of: 99, dies: 118, month: 5, how: ', put to death on the Senate\'s order as a conspirator against Hadrian' }, // Historia Augusta, Hadrian 7; Dio 69.2.5
  { name: 'Lucius|Publilius|Celsus', of: 113, dies: 118, month: 5, how: ', put to death on the Senate\'s order as a conspirator against Hadrian' }, // the same
  { name: 'Lucius|Julius|Ursus Servianus', of: 102, dies: 136, how: ', put to death by Hadrian in his ninetieth year' }, // Dio 69.17
  // ——— the last century (R556) ———
  { name: '|Virius|Nicomachus Flavianus', of: 394, dies: 394, month: 8, how: ', by his own sword, after the battle on the Frigidus', quiet: true }, // Rufinus 11.33
  { name: '|Flavius|Rufinus', of: 392, dies: 395, month: 10, how: ', killed by the soldiers at a parade before Arcadius', quiet: true }, // Zosimus 5.7
  { name: 'Quintus|Aurelius|Symmachus', of: 391, dies: 402, how: '' }, // his last letters
  { name: '|Flavius|Stilicho', of: 400, dies: 408, month: 7, how: ', beheaded at Ravenna', quiet: true }, // Zosimus 5.34
  { name: '|Flavius|Heraclianus', of: 413, dies: 413, month: 6, how: ', killed at Carthage', quiet: true }, // Hydatius 56
  { name: '|Flavius|Constantius', of: 414, dies: 421, month: 8, how: ', emperor for seven months beside Honorius', quiet: true }, // Olympiodorus fr. 33
  { name: '|Flavius|Felix', of: 428, dies: 430, month: 4, how: ', killed by the soldiers at Ravenna' }, // Prosper; Hydatius 94
  { name: '|Flavius|Aetius', of: 432, dies: 454, month: 8, how: ', killed by Valentinian over the accounts', quiet: true }, // Prosper; Marcellinus
];

/** Real men whose death no source dates, and the last year one shows them alive: they do not die in bed before it. */
export const LAST_SEEN: Record<string, number> = {
  'Gaius|Terentius|Varro': -200, // settling the colony of Venusia: Livy 31.49.6
  'Gaius|Laelius|': -170, // an envoy to the Gauls: Livy 43.5.10
  'Lucius|Veturius|Philo': -206, // consul
  'Quintus|Caecilius|Metellus': -185, // an envoy to Philip of Macedon: Livy 39.24.13
  'Marcus|Cocceius|Nerva': 90,
};

/** The Republic's laws that history dates, with the man who carried them. `act` 'end': the law ceased to be in force. */
export interface DatedLaw { id: string; year: number; month: number; act: 'law' | 'end'; by?: string; text: string; needs?: string[]; other?: string }
export const DATED_LAWS: DatedLaw[] = [
  { id: 'lex_claudia', year: -218, month: 2, act: 'law', text: 'The tribune Q. Claudius carries his law against the whole Senate: no senator, nor senator\'s son, may own a sea-going ship of more than three hundred amphorae. Of all the senators only Flaminius spoke for it.' }, // Livy 21.63.3-4
  { id: 'lex_oppia', year: -215, month: 1, act: 'law', text: 'The tribune C. Oppius carries a law for the length of the war: no woman may own more than half an ounce of gold, wear dyed clothes, or ride in a carriage in the city.' }, // Livy 34.1.3
  { id: 'lex_vectigalia', year: -199, month: 7, act: 'law', text: 'The censors Scipio and Aelius Paetus let out the harbour tolls of Capua, Puteoli and Castrum.' }, // Livy 32.7.3
  { id: 'lex_oppia', year: -195, month: 3, act: 'end', needs: ['cato_e'], text: 'The Lex Oppia is repealed. The women of Rome filled every street to the Forum until the tribunes who meant to forbid the vote gave way, and Cato\'s speech did not save the law.',
    other: 'The Lex Oppia is repealed. The women of Rome filled every street to the Forum until the tribunes who meant to forbid the vote gave way.' }, // Livy 34.1-8
  { id: 'lex_sumptuaria', year: -182, month: 4, act: 'law', text: 'The tribune C. Orchius carries a law on banquets: it sets how many guests a man may have at his table.' }, // Macrobius, Saturnalia 3.17.2
  { id: 'lex_ambitus', year: -181, month: 4, act: 'law', text: 'The consuls Cethegus and Baebius carry a law against the buying of votes, on the authority of the Senate.' }, // Livy 40.19.11
  { id: 'lex_tabellaria', year: -139, month: 4, act: 'law', text: 'The tribune A. Gabinius carries his ballot law: from now on the people elect their magistrates by written tablet, and no patron can see what is on it.' }, // Cicero, On the Laws 3.35
  { id: 'lex_publicani', year: -123, month: 8, act: 'law', by: 'gaius_g', text: 'The tribune Gaius Gracchus has the taxes of Asia let out at Rome, by the censors, to companies of knights.' }, // Cicero, Verrines 2.3.12; Appian, Civil Wars 5.4
  { id: 'lex_agraria', year: -111, month: 3, act: 'end', text: 'A tribune\'s law ends what Tiberius Gracchus began. The public land already held becomes the holders\' own, free of rent, and no more of it will be shared out.' }, // Appian, Civil Wars 1.27; the bronze law of 111 BC, CIL I2 585
  { id: 'lex_militaris', year: -107, month: 2, act: 'law', by: 'marius', text: 'The consul C. Marius enrols any citizen who will come, whether he owns anything or not. The propertyless crowd to his standards.' }, // Sallust, Jugurtha 86
  { id: 'lex_maiestas', year: -103, month: 6, act: 'law', by: 'saturninus', text: 'The tribune L. Appuleius Saturninus sets up a standing court for those who diminish the majesty of the Roman people.' }, // Cicero, On the Orator 2.107, 201
  { id: 'lex_frumentaria', year: -81, month: 2, act: 'end', by: 'sulla', text: 'The dictator Sulla ends the sale of cheap grain.' }, // Sallust, Histories 1.55.11
  { id: 'lex_judiciaria_senatus', year: -81, month: 2, act: 'law', by: 'sulla', text: 'The dictator Sulla gives the juries of the standing courts back to the senators.' }, // Velleius 2.32.3
  { id: 'lex_frumentaria', year: -73, month: 5, act: 'law', text: 'The consuls M. Lucullus and C. Cassius carry a law that brings back cheap grain, five measures a month, for a list of citizens.' }, // Cicero, Verrines 2.3.163, 2.5.52
  { id: 'lex_tribunicia_limit', year: -70, month: 1, act: 'end', by: 'pompey', needs: ['crassus'], text: 'The consuls Pompey and Crassus give the tribunes back all that Sulla took from them.',
    other: 'The consul Pompey gives the tribunes back all that Sulla took from them.' }, // Livy, Summary 97; Velleius 2.30.4
  { id: 'lex_judiciaria_senatus', year: -70, month: 8, act: 'end', text: 'The senators lose the juries that Sulla gave them.' },
  { id: 'lex_aurelia', year: -70, month: 8, act: 'law', text: 'The praetor L. Aurelius Cotta carries his law on the juries: a third from the senators, a third from the knights, a third from the treasury tribunes.' }, // Asconius 17 C; Velleius 2.32.3
  { id: 'lex_gabinia', year: -67, month: 1, act: 'law', by: 'pompey', text: 'The tribune A. Gabinius carries his law against the pirates, over a Senate that nearly killed him for it: one man is to command the whole sea, and every shore of it for fifty miles inland. Everyone knows the man is Pompey.' }, // Dio 36.23-37; Velleius 2.31
  { id: 'lex_papia', year: -65, month: 6, act: 'law', text: 'The tribune C. Papius carries a law that sends out of Rome everyone who is not a citizen and lives beyond Italy.' }, // Dio 37.9.5
  { id: 'lex_vectigalia', year: -60, month: 5, act: 'end', text: 'The praetor Metellus Nepos carries a law that ends the harbour tolls of Rome and Italy.' }, // Dio 37.51.3; Cicero, To Atticus 2.16.1
  { id: 'lex_frumentaria_gratis', year: -58, month: 0, act: 'law', by: 'clodius', text: 'The tribune P. Clodius makes the monthly grain free. It will cost a fifth of all the state takes in.' }, // Asconius 8 C; Cicero, For Sestius 55
  { id: 'lex_julia_maritandis', year: -18, month: 3, act: 'law', by: 'octavian', text: 'Augustus carries his law on marriage: bachelors may not inherit, and fathers of three children come first for office.' }, // Dio 54.16
];
/** Laws of a kind passed many times under many names: the dice may move one. Every other law in data/laws.ts is one
 *  history dates to a man and a year, and only its own day (or the player) carries it or takes it away. */
export const FREE_LAWS: ReadonlySet<string> = new Set(['lex_sumptuaria', 'lex_viae', 'lex_aqua', 'lex_ambitus', 'lex_coloniae']);

/** Citizen and Latin colonies by the years they were founded (Livy 21.25, 32.29, 34.45, 34.53, 35.40, 37.57, 39.44,
 *  39.55, 40.29, 40.34; Velleius 1.14-15; Plutarch, Gaius Gracchus 9-11). Dertona's year is not certain. */
export const COLONY_YEARS: [name: string, year: number][] = [
  ['Puteoli', -194], ['Salernum', -194], ['Buxentum', -194], ['Sipontum', -194], ['Croton', -194], ['Copia', -193], ['Vibo', -192], ['Bononia', -189],
  ['Pisaurum', -184], ['Potentia', -184], ['Parma', -183], ['Mutina', -183], ['Saturnia', -183], ['Aquileia', -181], ['Graviscae', -181], ['Luna', -177],
  ['Fabrateria', -124], ['Scolacium', -122], ['Neptunia at Tarentum', -122], ['Junonia at Carthage', -122], ['Narbo Martius', -118], ['Eporedia', -100],
];

/** The wars of the Republic's provinces that history records, by province and people (engine/military.ts yearlyWars).
 *  The great wars have their own chapters (data/histwars.ts). */
export const PROVINCE_WARS: { province: string; foe: string; from: number; to: number }[] = [
  // Livy 23.32-41, 40.34, 41.6-17; Livy, Summary 60; the triumphal fasti for 122 and 111 BC; Cicero, On the Consular Provinces 15
  { province: 'sardinia', foe: 'Sardinian hill tribes', from: -215, to: -215 }, { province: 'sardinia', foe: 'Sardinian hill tribes', from: -181, to: -181 },
  { province: 'sardinia', foe: 'Sardinian hill tribes', from: -178, to: -176 }, { province: 'sardinia', foe: 'Sardinian hill tribes', from: -126, to: -122 },
  { province: 'sardinia', foe: 'Sardinian hill tribes', from: -115, to: -111 },
  // Livy 33-41 and Summaries 47-57; Appian, Iberica 39-100; Dio 37.52-53, 39.54
  { province: 'hispania_citerior', foe: 'the Celtiberians', from: -197, to: -193 }, { province: 'hispania_citerior', foe: 'the Celtiberians', from: -187, to: -178 },
  { province: 'hispania_citerior', foe: 'the Celtiberians', from: -153, to: -151 }, { province: 'hispania_citerior', foe: 'the Vaccaei', from: -137, to: -136 },
  { province: 'hispania_citerior', foe: 'the Celtiberians', from: -98, to: -93 }, { province: 'hispania_citerior', foe: 'the Vaccaei', from: -56, to: -55 },
  { province: 'hispania_ulterior', foe: 'the Lusitanians', from: -194, to: -185 }, { province: 'hispania_ulterior', foe: 'the Lusitanians', from: -155, to: -150 },
  { province: 'hispania_ulterior', foe: 'the Lusitanians', from: -147, to: -138 }, { province: 'hispania_ulterior', foe: 'the Lusitanians', from: -114, to: -109 },
  { province: 'hispania_ulterior', foe: 'the Lusitanians', from: -101, to: -98 }, { province: 'hispania_ulterior', foe: 'the Lusitanians', from: -96, to: -93 },
  { province: 'hispania_ulterior', foe: 'the Lusitanians', from: -61, to: -60 },
  // Livy 32-42; the triumphal fasti for 158, 155 and 117 BC; Livy, Summary 62; Dio fragment 74; Dio 49.38, 53.25
  { province: 'gallia_cisalpina', foe: 'the Ligurians', from: -197, to: -197 }, { province: 'gallia_cisalpina', foe: 'the Ligurians', from: -193, to: -175 },
  { province: 'gallia_cisalpina', foe: 'the Ligurians', from: -166, to: -166 }, { province: 'gallia_cisalpina', foe: 'the Ligurians', from: -158, to: -154 },
  { province: 'gallia_cisalpina', foe: 'Alpine tribes', from: -143, to: -143 }, { province: 'gallia_cisalpina', foe: 'Alpine tribes', from: -118, to: -117 },
  { province: 'gallia_cisalpina', foe: 'Alpine tribes', from: -35, to: -34 }, { province: 'gallia_cisalpina', foe: 'Alpine tribes', from: -25, to: -25 },
  // Livy, Summaries 56, 62-65, 70, 91-97, 103; the inscription of M. Annius at Lete, SIG3 700; Eutropius 4.24, 6.2, 6.7-10;
  // Suetonius, Augustus 3; Dio 38.10; Cicero, Against Piso 38-40; Dio 51.23-27
  { province: 'macedonia', foe: 'the Scordisci', from: -135, to: -135 }, { province: 'macedonia', foe: 'the Scordisci', from: -119, to: -119 },
  { province: 'macedonia', foe: 'the Scordisci', from: -114, to: -107 }, { province: 'macedonia', foe: 'the Thracians', from: -101, to: -100 },
  { province: 'macedonia', foe: 'the Thracians', from: -92, to: -87 }, { province: 'macedonia', foe: 'the Scordisci', from: -85, to: -84 },
  { province: 'macedonia', foe: 'the Thracians', from: -77, to: -76 }, { province: 'macedonia', foe: 'the Dardani', from: -75, to: -73 },
  { province: 'macedonia', foe: 'the Thracians', from: -72, to: -71 }, { province: 'macedonia', foe: 'the Dardani', from: -62, to: -62 },
  { province: 'macedonia', foe: 'the Thracians', from: -60, to: -59 }, { province: 'macedonia', foe: 'the Thracians', from: -57, to: -55 },
  { province: 'macedonia', foe: 'the Thracians', from: -29, to: -28 },
  // Livy, Summaries 61, 103; the triumphal fasti for 120 BC; Dio 37.47-48
  { province: 'gallia_transalpina', foe: 'the Arverni', from: -121, to: -121 }, { province: 'gallia_transalpina', foe: 'the Allobroges', from: -121, to: -121 },
  { province: 'gallia_transalpina', foe: 'the Allobroges', from: -62, to: -61 },
  // Livy, Summaries 68, 90, 93; Orosius 5.23.21-22; Plutarch, Pompey 24
  { province: 'cilicia', foe: 'Cilician pirates', from: -102, to: -101 }, { province: 'cilicia', foe: 'Cilician pirates', from: -78, to: -77 },
  { province: 'cilicia', foe: 'Isaurian brigands', from: -76, to: -75 }, { province: 'cilicia', foe: 'Cilician pirates', from: -69, to: -67 },
  // Livy, Summary 89 (Pompey in Africa)
  { province: 'africa', foe: 'Numidian raiders', from: -82, to: -81 },
  // Josephus, Antiquities 14.80-104, 119-122; Dio 40.12-30, 48.24-41
  { province: 'syria', foe: 'Arab sheikhs', from: -62, to: -62 }, { province: 'syria', foe: 'Jewish rebels', from: -57, to: -55 },
  { province: 'syria', foe: 'Parthian raiders', from: -52, to: -50 }, { province: 'syria', foe: 'Parthian raiders', from: -40, to: -38 },
  // Strabo 17.1.53-54; Dio 51.17, 54.5
  { province: 'aegyptus', foe: 'the Ethiopians of Meroë', from: -25, to: -22 },
];

/** Dated news the chronicle has nowhere else, told once in its month while history runs on its rails. */
export const DATED_NEWS: ({ id: string; year: number; month: number; kind: 'war' | 'politics'; text: string; /** 1: older than the start of its year; only a life begun before it reads it (R879) */ early?: 1 } & AsWent)[] = [
  // ——— the nine years before Hannibal, for a life begun in 227 BC (R879) ———
  // Solinus 5.1; Livy, Summary 20; Digest 1.2.2.32
  { id: 'four_praetors', year: -227, month: 3, kind: 'politics', text: 'There used to be two praetors, and they stayed at home. This year there are four. C. Flaminius has sailed to govern Sicily and M. Valerius to govern Sardinia, and nobody has done either before.' },
  // Polybius 2.13, 3.27.9-10
  { id: 'ebro', year: -226, month: 5, kind: 'politics', text: 'The envoys are home from Spain. Hasdrubal, who commands for Carthage there, has given his word that he will not cross the river Ebro in arms. Not a syllable was said about the rest of Spain, and the Senate hopes that nobody will notice: it has the Gauls to think about.' },
  // Polybius 2.24
  { id: 'registers', year: -225, month: 4, kind: 'war', text: 'Every people in Italy has sent in its list of men who can bear arms. Added together, Romans and allies, they come to more than seven hundred thousand foot and seventy thousand horse. The Gauls have crossed the Apennines all the same.' },
  // Polybius 2.25-31
  { id: 'telamon', year: -225, month: 7, kind: 'war', text: 'At Telamon, on the coast of Etruria, the Gauls found one consul in front of them and the other behind, and fought back to back. Their front rank stood naked. Forty thousand of them are dead and ten thousand taken, with a king. The consul C. Atilius Regulus is dead too, and they had carried his head to their chiefs.' },
  // Polybius 2.31.5-6; the triumphal fasti for 225/4 BC
  { id: 'papus', year: -224, month: 2, kind: 'war', text: 'L. Aemilius Papus has triumphed over the Gauls. The Capitol is hung with their standards, and with the gold collars that they wore round their necks.' },
  // Polybius 2.31.8-10
  { id: 'boii', year: -224, month: 8, kind: 'war', text: 'The consuls Torquatus and Fulvius have frightened the Boii into submission. Then it rained for the rest of the summer, and there was sickness in the camp, and that was the war for this year.' },
  // Polybius 2.32-33; Plutarch, Marcellus 4; Livy 21.63
  { id: 'flaminius_won', year: -223, month: 7, kind: 'war', needs: ['flaminius'], text: 'The consul C. Flaminius has crossed the Po and beaten the Insubres. A letter from the Senate ordering him home, because of the omens, reached him before the battle. He says that he opened it after.' },
  // Polybius 2.34; Plutarch, Marcellus 6-7
  { id: 'clastidium', year: -222, month: 7, kind: 'war', needs: ['marcellus'], text: 'At Clastidium the consul M. Claudius Marcellus rode out in front of his cavalry and killed Viridomarus, king of the Gaesatae, with his own hand. His colleague Cn. Scipio has taken Mediolanum, and the Insubres have given themselves up. The Gallic war is over.' },
  // Livy, Summary 20; Festus p. 79; Cassiodorus under 220 BC
  { id: 'flaminian_way', year: -220, month: 2, kind: 'politics', needs: ['flaminius'], text: 'The censor C. Flaminius has let out the contracts for a road across the mountains to Ariminum, and for a second Circus on the flat ground by the river. Both are to have his name.' },
  // Polybius 3.16, 3.18-19; Appian, Illyrica 8; the triumphal fasti do not survive for the year
  { id: 'pharos', year: -219, month: 7, kind: 'war', needs: ['paullus'], text: 'The consul L. Aemilius Paullus has taken the island of Pharos in a morning. Demetrius, whom Rome made lord of that coast and who took to piracy on it, had a boat ready in a cove for himself, and has got away to the king of Macedon.' },
  // Polybius 3.17; Livy 21.14-16
  { id: 'saguntum', early: 1, year: -218, month: 1, kind: 'war', text: 'Saguntum has fallen. It held out for eight months. When the walls went the chief men lit a fire in the market and threw their gold into it, and then went in after it. The envoys whom Rome sent to forbid the siege are home again. They had been told to go and complain to Carthage.' },
  // the autumn of 218 BC, of which the day-book said nothing between the declaration and the Trebia (R852): Livy 21.26-29 and
  // Polybius 3.41-45 (the Rhone), Polybius 3.56.4 (what came down from the Alps), Livy 21.45-46 (the Ticinus)
  { id: 'rhone', year: -218, month: 8, kind: 'war', text: 'P. Scipio landed at the mouth of the Rhone on his way to Spain, and found Hannibal there before him. Their horsemen met, and ours had the better of it. When the legions had marched up the bank the camp was empty, and Hannibal was three days gone toward the Alps.' },
  { id: 'alps', year: -218, month: 9, kind: 'war', text: 'Hannibal has come down out of the Alps into Italy. The passes have cost him nearly half his army: he has twenty thousand foot left, and six thousand horse. The Senate has called the other consul home from Sicily.' },
  { id: 'ticinus', year: -218, month: 10, kind: 'war', text: 'The consul P. Scipio met Hannibal\'s horsemen by the Ticinus and was beaten. He is wounded, and they say that his son, a boy of seventeen, rode in and brought him out. He has gone back over the Po to Placentia.' },
  // Livy 23.24.3: named at the end of the year, before the news from Gaul
  { id: 'postumius_elected', year: -216, month: 10, kind: 'politics', text: 'The consuls elected for next year: L. Postumius Albinus and Ti. Sempronius Gracchus. Postumius is in Cisalpine Gaul with two legions, and was chosen in his absence.' },
  // Livy 23.24.6-13
  { id: 'litana', year: -216, month: 11, kind: 'war', text: 'The consul elect L. Postumius Albinus marched two legions into the Litana forest in Cisalpine Gaul. The Boii had sawn the trees almost through along the road, and pushed them over on the column. Of twenty-five thousand men not ten came out.' },
  // Livy 23.31.7-14
  { id: 'fabius_elected', year: -215, month: 2, kind: 'politics', needs: ['fabius', 'marcellus'], text: 'M. Claudius Marcellus was elected in the place of the dead Postumius. It thundered as he took office, the augurs found a fault in the vote, and he stood down. Q. Fabius Maximus is consul with Ti. Sempronius Gracchus.' },
  // Appian, Civil Wars 1.65; Velleius 2.22.2
  { id: 'cinna_deposed', year: -87, month: 6, kind: 'politics', needs: ['sulla'], text: 'The consuls have fought in the Forum over the new citizens\' votes. Cinna is driven out of Rome, the Senate declares that he is consul no longer, and L. Cornelius Merula, the priest of Jupiter, is made consul in his place. Cinna has gone to the army at Nola.' },
  { id: 'merula', year: -87, month: 11, kind: 'politics', needs: ['sulla'], text: 'L. Cornelius Merula has opened his veins at the altar of Jupiter, after laying aside his priest\'s cap so that the god should not be polluted. He had never asked to be consul in Cinna\'s place.' }, // Appian, Civil Wars 1.74
  // Dio 36.4.1
  { id: 'rex_alone', year: -68, month: 2, kind: 'politics', text: 'The man chosen consul in the place of the dead Metellus has died himself before he could take office. No third is elected, and Q. Marcius Rex is consul alone.' },
  // Anonymus Valesianus 5.16-19; Zosimus 2.18-20; Consularia Constantinopolitana, 8 October (316); peace at Serdica, 1 March 317 (Chronicon Paschale)
  { id: 'cibalae', year: 316, month: 9, kind: 'war', needs: ['constantine', 'licinius'], text: 'On the eighth of October Constantine and his brother-in-law Licinius met in battle near Cibalae in Pannonia. Constantine had twenty thousand men and Licinius thirty-five. They fought from morning until night, and Licinius fled in the dark with his wife and his son.' },
  { id: 'mardia', year: 316, month: 11, kind: 'war', needs: ['constantine', 'licinius'], text: 'Licinius has raised one of his generals, Valens, to share the purple, and has fought Constantine again on the plain of Mardia in Thrace. Night parted the armies with neither beaten.' },
  { id: 'serdica', year: 317, month: 2, kind: 'politics', needs: ['constantine', 'licinius'], text: 'On the first of March, at Serdica, Constantine and Licinius make peace. Valens is dead, Licinius keeps Thrace and the East, and Constantine has all the rest of Europe. Constantine\'s sons Crispus and Constantine and Licinius\' small son are named Caesars.' },
  // Anonymus Valesianus 5.23-29; Zosimus 2.22-28; Consularia Constantinopolitana (3 July, 18 September)
  { id: 'hadrianopolis', year: 324, month: 6, kind: 'war', needs: ['constantine', 'licinius'], text: 'War again between the two emperors. On the third of July Constantine broke the army of Licinius at Hadrianopolis in Thrace and shut him up in Byzantium, while Crispus beat his fleet in the straits.' },
  { id: 'chrysopolis', year: 324, month: 8, kind: 'war', needs: ['constantine', 'licinius'], text: 'On the eighteenth of September Constantine beat Licinius a last time at Chrysopolis, across the water from Byzantium. Licinius has laid down the purple and been sent to Thessalonica to live as a private man. The empire has one master.' },
  // Zosimus 2.41; Eutropius 10.9.2 (Constantine the younger, killed near Aquileia in the spring of 340)
  { id: 'constantine_ii', year: 340, month: 3, kind: 'war', needs: ['constans'], text: 'The younger Constantine, who had Gaul, Britain and Spain for his share, has come over the Alps into his brother\'s Italy and been killed in an ambush near Aquileia. Constans now rules the whole West.' },
  // Zosimus 2.45-53; Eutropius 10.12.1 (28 September 351)
  { id: 'mursa', year: 351, month: 9, kind: 'war', needs: ['magnentius', 'constantius_ii'], text: 'Constantius has beaten Magnentius at Mursa on the Drava, on the twenty-eighth of September, in a battle that ran on into the night. The dead of both sides are counted in tens of thousands. Magnentius has fallen back on Italy.' },
  // ——— After Constantine's house (R556): the emperor's colleagues, the wars, and the cities of the West ———
  // Ammianus 26.4.3, 26.5.1-5
  { id: 'valens', year: 364, month: 7, kind: 'politics', needs: ['valentinian'], text: 'Valentinian has shared the empire with his brother Valens. They have divided everything at Sirmium, the armies, the generals and the clerks, one for me and one for you. Valens has gone to Constantinople and has the East. Valentinian keeps Rome, and lives at Milan.' },
  // Ammianus 26.6-9 (28 September 365 to 27 May 366)
  { id: 'procopius', year: 366, month: 5, kind: 'war', needs: ['valentinian'], text: 'Procopius, a cousin of Julian, who had himself hailed emperor at Constantinople last September in a borrowed gold tunic, has been handed over to Valens by his own officers and beheaded.' },
  // Ammianus 27.3.11-13 (366)
  { id: 'damasus', year: 366, month: 9, kind: 'politics', text: 'Two men have been elected bishop of Rome, Damasus and Ursinus, and their people have fought for the churches. The prefect Viventius could not stop it, and went to his house outside the walls. A hundred and thirty-seven dead were carried out of the basilica of Sicininus in one day. Damasus is bishop.' },
  // Ammianus 27.6 (24 August 367)
  { id: 'gratian_aug', year: 367, month: 7, kind: 'politics', needs: ['valentinian', 'gratian'], text: 'Valentinian has been so ill that names were being mentioned. He is on his feet, and has shown his son Gratian to the army at Amiens, and put the purple on him. The boy is eight.' },
  // Ammianus 28.1; Jerome, Chronicle for 371
  { id: 'maximinus_pref', year: 370, month: 5, kind: 'politics', needs: ['valentinian'], text: 'There are trials in Rome, for poison, for adultery and for magic. The prefect of the corn supply, Maximinus, has them in hand. He has had leave from Valentinian to put senators to the torture, and men of old name have been beheaded.' },
  // Zosimus 4.24.4; Socrates 5.2; Consularia Constantinopolitana (19 January 379)
  { id: 'theodosius_aug', year: 379, month: 0, kind: 'politics', needs: ['gratian'], text: 'At Sirmium, on the nineteenth of January, Gratian has made a Spaniard named Theodosius emperor in the East, in the place of Valens. The man was living on his estates. Gratian had his father beheaded three years ago, and neither of them is known to have referred to it.' },
  // Socrates 5.8; Consularia Constantinopolitana; the date of 381
  { id: 'council381', year: 381, month: 6, kind: 'politics', needs: ['theodosius'], text: 'A hundred and fifty bishops have been sitting at Constantinople. They have settled the Creed again, and have voted that the bishop of that city comes next after the bishop of Rome, because it is the New Rome. The bishop of Rome was not there.' },
  // Ambrose, Letters 17-18, 57; Symmachus, Relatio 3; Codex Theodosianus 16.10.20; Zosimus 4.36
  { id: 'gratian_funds', year: 382, month: 10, kind: 'politics', needs: ['gratian'], text: 'Gratian has stopped the state\'s money for the old gods. The Vestals and the priests lose their stipends and their exemptions, and may no longer be left land. The altar of Victory is to go out of the Senate house for the second time. The senators who went to Milan to speak against it were not let in to see him.' },
  // Consularia Constantinopolitana (19 January 383)
  { id: 'arcadius_aug', year: 383, month: 0, kind: 'politics', needs: ['theodosius'], text: 'Theodosius has given the title of Augustus to his son Arcadius, who is six or so. Gratian was not asked before it was done.' },
  // Ambrose, Letters 20-21; Augustine, Confessions 9.7 (Easter 386)
  { id: 'portian', year: 386, month: 3, kind: 'politics', needs: ['valentinian_ii'], text: 'At Milan the emperor\'s mother asked for one church for her Arians, and sent soldiers to get it. Bishop Ambrose sat inside with his people and would not come out. They were in there for days, and he taught them to sing, one side and then the other, to keep them awake. The court has given way.' },
  // Libanius, Orations 19-23; John Chrysostom, On the Statues
  { id: 'antioch', year: 387, month: 2, kind: 'politics', needs: ['theodosius'], text: 'The people of Antioch have thrown down the statues of Theodosius and his family, over a tax, and dragged them through the streets. Now they are waiting to hear what he will do, and nobody there is sleeping.' },
  // Rufinus 11.18; Sozomen 7.25; Theodoret 5.17-18; Ambrose, Letters 51 (extra coll. 11)
  { id: 'thessalonica', year: 390, month: 5, kind: 'politics', needs: ['theodosius'], text: 'At Thessalonica the crowd lynched the general of the garrison, because he had locked up a charioteer. Theodosius, at Milan, lost his temper, and wrote an order, and then wrote another to stop it, which came too late. The people were asked to the circus as if for a race, and the soldiers went in. Seven thousand, some say. No one gives a number under a great many.' },
  // the same: Christmas 390
  { id: 'penance', year: 390, month: 11, kind: 'politics', needs: ['theodosius'], text: 'Theodosius has been let back into the church at Milan. Bishop Ambrose had written that he could not offer the sacrifice if he was there. For some months the master of the world has stood in his place without his purple, among the penitents, and wept where the congregation could see it.' },
  // Rufinus 11.22-30; Socrates 5.16-17
  { id: 'serapeum', year: 392, month: 2, kind: 'politics', needs: ['theodosius'], text: 'At Alexandria they have pulled down the temple of Serapis. A soldier put an axe into the great statue\'s jaw, and everyone waited for the sky to fall, and mice ran out of the head. The bishop had the pieces burned, one in each quarter of the city.' },
  // Consularia Constantinopolitana (23 January 393)
  { id: 'honorius_aug', year: 393, month: 0, kind: 'politics', needs: ['theodosius', 'honorius'], text: 'At Constantinople, on the twenty-third of January, Theodosius has made his younger son Honorius Augustus. He is eight. It is taken for an answer to Eugenius.' },
  // Zosimus 5.7; Claudian, Against Rufinus 2.366-427 (27 November 395)
  { id: 'rufinus', year: 395, month: 10, kind: 'politics', needs: ['honorius'], text: 'The army that Stilicho sent back to Constantinople drew up to be reviewed by Arcadius. While the minister Rufinus was going along the ranks the soldiers closed round him, and he was cut to pieces beside the emperor. They took his right hand from door to door, with the fingers open, asking for money.' },
  // Zosimus 5.5-6; Eunapius, Lives of the Sophists 476
  { id: 'alaric_greece', year: 396, month: 8, kind: 'war', needs: ['honorius'], text: 'The Goth Alaric has been through Greece for a year. Corinth, Argos and Sparta are taken. The sanctuary at Eleusis is burned. Athens paid him, and gave him a bath and a dinner.' },
  // Zosimus 5.18; John Chrysostom, On Eutropius; Claudian
  { id: 'eutropius', year: 399, month: 7, kind: 'politics', needs: ['honorius'], text: 'In the East the eunuch Eutropius, who was consul this year in spite of everything, has fallen in an afternoon. He ran to the altar whose right of refuge he had abolished. The West never owned his consulship. His name is being taken off the dates.' },
  // Claudian, Gothic War; Orosius 7.37.2; Prosper for 402 (Easter, 6 April)
  { id: 'pollentia', year: 402, month: 3, kind: 'war', needs: ['honorius'], text: 'Stilicho has beaten Alaric at Pollentia. He attacked on Easter Sunday, while the Goths were at their prayers, and took their camp, and Alaric\'s wife with it. Alaric himself has got away with his horse. All winter people had been mending the walls of Rome, and looking north.' },
  // the laws dated at Ravenna from December 402
  { id: 'ravenna', year: 402, month: 11, kind: 'politics', needs: ['honorius'], text: 'Honorius and his court have moved to Ravenna, which has a marsh on three sides and the sea on the fourth. The laws are dated from there now.' },
  // Claudian, On the Sixth Consulship of Honorius; Prudentius, Against Symmachus 2.1124-1129; Theodoret 5.26
  { id: 'telemachus', year: 404, month: 0, kind: 'politics', needs: ['honorius'], text: 'Honorius has come to Rome to be consul for the sixth time, and rides in with Stilicho beside him. Rome has not seen an emperor for a good many years. There are games. It is told that a monk from the East, one Telemachus, climbed down into the sand to part two gladiators, and that the crowd stoned him, and that the emperor means to have no more of it.' },
  // Orosius 7.37; Zosimus 5.26; Prosper; the Chronicle of 452 (23 August 406)
  { id: 'radagaisus', year: 406, month: 7, kind: 'war', needs: ['honorius'], text: 'Radagaisus, a Goth who worships the old gods, brought the largest host yet over the Alps and got as far as Faesulae. Stilicho shut it up in the hills until it starved. On the twenty-third of August Radagaisus was taken and beheaded. There were so many prisoners that they went for one gold piece each.' },
  // Prosper (31 December 406); Jerome, Letters 123.15; Orosius 7.38, 7.40
  { id: 'rhine', year: 407, month: 0, kind: 'war', needs: ['honorius'], text: 'On the last day of the old year the Vandals, the Alans and the Suebi crossed the Rhine near Mogontiacum. There was nobody on the bank, for Stilicho had needed the men for Italy. Mogontiacum has been taken, and thousands killed in the church. All Gaul is said to be smoking like one pyre.' },
  // Orosius 7.40.4; Zosimus 6.2-3; Olympiodorus fr. 13
  { id: 'constantine_iii', year: 407, month: 5, kind: 'politics', needs: ['honorius'], text: 'The army in Britain has made an emperor of a common soldier, for the sake of his name, which is Constantine. He has crossed to Gaul with every man he could find. No one can say who is left in Britain.' },
  // Socrates 6.23; Zosimus 5.31-32; (1 May 408)
  { id: 'arcadius_dead', year: 408, month: 4, kind: 'politics', needs: ['honorius'], text: 'Arcadius is dead at Constantinople, at thirty-one. His son Theodosius is seven, and has been Augustus since he was in his cradle. The Persian king is said to be his guardian, and to have written to warn everybody of it.' },
  // Zosimus 5.32-35; Orosius 7.38; Olympiodorus fr. 5 (22 August 408)
  { id: 'stilicho_dead', year: 408, month: 7, kind: 'politics', needs: ['honorius'], text: 'Stilicho is dead. A clerk of the palace told Honorius that he wanted the East for his son, and the regiments at Ticinum killed every friend he had. He went into a church at Ravenna, and was asked out of it on oath that he was only to be arrested, and on the step they read him the second letter. He told his men not to fight, and held out his neck. The soldiers have since been murdering the wives and children of the Goths in Roman pay. Thirty thousand of the husbands have gone to Alaric.' },
  // Zosimus 6.7-10; Olympiodorus fr. 10; Orosius 7.42.7
  { id: 'attalus', year: 409, month: 10, kind: 'politics', needs: ['honorius'], text: 'Alaric could get no answer out of Ravenna that lasted a week, and has given Rome an emperor of its own. It is the prefect of the city, Priscus Attalus, a Greek and a good speaker. The Senate has hailed him, with a Goth in the doorway. Honorius at Ravenna has offered to go halves.' },
  // Zosimus 6.12; Sozomen 9.8; Olympiodorus fr. 10 (the summer of 410)
  { id: 'attalus_down', year: 410, month: 6, kind: 'politics', needs: ['honorius'], text: 'Outside Ariminum, before both armies, Alaric has taken the diadem and the purple off Attalus, and sent them to Honorius. Attalus is to travel with the baggage. In Rome his consul, Tertullus, is still consul, as no one has told him otherwise. There is no corn from Africa.' },
  // Zosimus 6.10.2; Bede, Ecclesiastical History 1.11; whether the letter was to Britain or to Bruttium is disputed
  { id: 'britain_letter', year: 410, month: 9, kind: 'politics', needs: ['honorius'], text: 'Honorius has written to the cities of Britain that they are to look to their own defence. They had asked him for soldiers. It is a short letter.' },
  // Olympiodorus fr. 11, 17; Jordanes, Getica 157-158; Orosius 7.43
  { id: 'alaric_dead', year: 410, month: 11, kind: 'politics', needs: ['honorius'], text: 'Alaric is dead at Consentia, of a fever, on his way to Africa and its corn. They turned the river Busento out of its bed and buried him under it, and let the water back, and killed the men who had dug. His wife\'s brother Athaulf has the Goths, and the emperor\'s sister Placidia, whom they took from Rome.' },
  // Orosius 7.42.1-4; Consularia Constantinopolitana (18 September 411)
  { id: 'arles', year: 411, month: 8, kind: 'war', needs: ['honorius'], text: 'The general Constantius has taken Arles, and the head of the third Constantine has come to Ravenna on a pole. He had had himself made a priest at the last minute.' },
  // Orosius 7.42.10-14; Prosper and Hydatius for 413
  { id: 'heraclianus', year: 413, month: 5, kind: 'war', needs: ['honorius'], text: 'Heraclianus, who is consul, and who held Africa for Honorius all through the bad years, has landed near Rome with a great fleet to be emperor himself. He was beaten on the road, took one ship home, and was killed at Carthage. The year is to be dated by his colleague only.' },
  // Olympiodorus fr. 24; Orosius 7.43.2-7 (January 414)
  { id: 'placidia_wed', year: 414, month: 0, kind: 'politics', needs: ['honorius'], text: 'At Narbo the Goth Athaulf has married the emperor\'s sister, Galla Placidia. He wore a Roman cloak. Fifty young men in silk each brought her two dishes, one full of gold and one of jewels, all of it out of Roman houses. Attalus, who was an emperor, sang the wedding song.' },
  // Olympiodorus fr. 26, 30-31; Orosius 7.43.12; Prosper for 416-417
  { id: 'placidia_home', year: 416, month: 8, kind: 'politics', needs: ['honorius'], text: 'The Goths have sent Placidia home, for six hundred thousand measures of corn. Honorius has been in Rome with Attalus walking in front of his carriage, and afterwards two fingers were cut from the hand he used to write with. Placidia is to marry the general Constantius. She has said that she does not wish to.' },
  // Rutilius Namatianus, On His Return 1.115-140, 1.413-428 (the autumn of 417)
  { id: 'rutilius', year: 417, month: 9, kind: 'politics', needs: ['honorius'], text: 'Rutilius Namatianus, who was prefect of the city three years ago, has gone home to Gaul by sea, because the Aurelian road is under water and the bridges are down. He has written a poem to Rome. He tells her that what would have been the end of any other city has made her young again.' },
  // Collectio Avellana 14-36; the Book of the Pontiffs 44 (27-29 December 418)
  { id: 'boniface', year: 419, month: 0, kind: 'politics', needs: ['honorius'], text: 'Pope Zosimus died at Christmas, and there are two popes. The deacons locked themselves in the Lateran with Eulalius, and the priests have Boniface. The prefect Symmachus has written to Ravenna to ask which. It is the family that used to write to emperors about the altar of Victory.' },
  // Olympiodorus fr. 33; Prosper; Theophanes (8 February and 2 September 421)
  { id: 'constantius_iii', year: 421, month: 8, kind: 'politics', needs: ['honorius'], text: 'Constantius, whom Honorius made his partner in the purple in February, is dead. He had been a cheerful man at dinner before that. He complained that as emperor he was not allowed to do anything he liked. He leaves Placidia with a daughter, and a boy of two.' },
  // Augustine, Letters 209-212; Possidius 28-31; Procopius, Wars 3.3 (28 August 430)
  { id: 'hippo', year: 430, month: 7, kind: 'war', needs: ['valentinian_iii'], text: 'The Vandals, who crossed to Africa last year with everything they had, are round the walls of Hippo. The bishop Augustine has died inside, on the twenty-eighth of August, with the penitential psalms pinned up on the wall by his bed. He was seventy-five. His library has been saved.' },
  // Prosper; Consularia Constantinopolitana (29 October 437)
  { id: 'eudoxia_wed', year: 437, month: 9, kind: 'politics', needs: ['valentinian_iii'], text: 'Valentinian has gone to Constantinople and married his cousin Eudoxia, the daughter of Theodosius. He is eighteen.' },
  // Gesta Senatus Romani de Theodosiano publicando (25 December 438)
  { id: 'code', year: 438, month: 11, kind: 'politics', needs: ['valentinian_iii'], text: 'On Christmas Day the Senate met in the house of the prefect Faustus to receive the laws of the emperors since Constantine, all in one book. It shouted. "Augusti of the Augusti, the greatest of the Augusti!" eight times. "God gave you to us, God save you for us!" twenty-seven times. "Let copies be kept in the offices!" ten times. The clerks took down the numbers.' },
  // Prosper; Hydatius (19 October 439)
  { id: 'carthage', year: 439, month: 9, kind: 'war', needs: ['valentinian_iii'], text: 'Gaiseric has taken Carthage, on the nineteenth of October, during a peace, while its people were at the circus. It has fed Rome for five hundred years. The orders are to mend the walls, and every man may carry arms.' },
  // Priscus fr. 11, 17, 20; Marcellinus; Jordanes, Getica 180-218 (June 451)
  { id: 'chalons', year: 451, month: 6, kind: 'war', needs: ['valentinian_iii'], text: 'Attila has been turned back out of Gaul. Aetius met him on the Catalaunian Plains with every people who hated him, and Theodoric, the old king of the Goths, was ridden over and killed. They say that one heard the dead still fighting in the air for three nights.' },
  // Prosper for 452; Priscus fr. 22; Jordanes, Getica 219-223
  { id: 'leo', year: 452, month: 8, kind: 'war', needs: ['valentinian_iii'], text: 'Attila came down into Italy this year. Aquileia is gone, so that people argue where it was. He has stopped at the Mincio and turned round. Pope Leo went out to him with two old senators. There was also plague in his camp, and an army from the East behind him. Leo has not mentioned them.' },
  // Priscus fr. 24; Jordanes, Getica 254-258
  { id: 'attila_dead', year: 453, month: 3, kind: 'politics', needs: ['valentinian_iii'], text: 'Attila is dead in his bed, on the night of another wedding, of a bleeding at the nose. His sons are dividing the nations by lot, like slaves.' },
  // Prosper; Hydatius; John of Antioch fr. 201; Marcellinus (21 September 454)
  { id: 'aetius_dead', year: 454, month: 8, kind: 'politics', needs: ['valentinian_iii'], text: 'Valentinian has killed Aetius. The general was reading him the accounts, and the emperor jumped up and shouted that he had borne enough treason, and put a sword through him with his own hand. A man at court, who was asked if it had been well done, said, "I do not know about that. I know that you have cut off your right hand with your left."' },
];

/** Summers when no one could say who would be consul in January, or the men then named never took office: what the city
 *  hears in place of two names. Keyed by the consuls' year. */
export const NO_NAMES: Record<number, string> = {
  [-215]: 'L. Postumius Albinus is dead in Gaul with his legions before he could take office. Ti. Sempronius Gracchus will be consul from the Ides of March, and the people must vote again for his colleague.', // Livy 23.24-25, 23.31
  [-86]: 'The day for the elections has gone by with no consuls elected. Cinna is out of Rome raising an army against the men who drove him out, and no one can hold a vote.', // Appian, Civil Wars 1.65-66, 1.75
  [-55]: 'The day for the elections has gone by with no consuls elected. The tribunes forbid every day named for the vote, and Pompey and Crassus wait for the winter.', // Dio 39.27-31
  [-53]: 'The day for the elections has gone by with no consuls elected. Every candidate is accused of buying votes, and the elections are put off again.', // Cicero, To Atticus 4.17; Dio 40.17, 40.45
  [-52]: 'The day for the elections has gone by with no consuls elected. Milo and Clodius fight in the streets, and no one can hold a vote.', // Asconius 30-31 C; Dio 40.46
  70: 'Vitellius has written down consuls for years ahead. With the legions of the East sworn to Vespasian, no one in Rome learns the names by heart.', // Suetonius, Vitellius 11
  97: 'The consuls for next year are not named yet. Domitian means to announce them himself.',
  98: 'Nerva will open next year as consul for the fourth time. He has not said who will sit beside him.',
  118: 'The consuls for next year are not named yet. The emperor is in the East and sick.',
  254: 'The consuls for next year are not named. No one is sure who will be emperor to name them.',
  269: 'The consuls for next year are not named. The emperor is with the army, and there is war in the Balkans and in Italy.',
  270: 'The consuls for next year are not named yet.',
  276: 'The consuls for next year are not named yet. The emperor is on the road to the East.',
  277: 'The consuls for next year are not named. No one is sure who will be emperor to name them.',
  283: 'The consuls for next year are not named yet. The emperor is with the army on the Danube.',
  285: 'The consuls for next year are not named. No one is sure who will be emperor to name them.',
  307: 'The consuls for next year are not named yet.',
  308: 'The emperors do not agree on the consuls for next year. In Rome Maxentius acknowledges none of the names from abroad.',
  309: 'The emperors do not agree on the consuls for next year. In Rome the year will bear the names Maxentius gives it.',
  310: 'The emperors do not agree on the consuls for next year. In Rome the year will bear the name of Maxentius.',
  311: 'The emperors do not agree on the consuls for next year, and Maxentius has named none for Rome.',
  312: 'The emperors do not agree on the consuls for next year. In Rome no one asks who the others have named.',
  313: 'Constantine and Maxentius are at war, and no one in Rome can say who will be consul next year.',
};

