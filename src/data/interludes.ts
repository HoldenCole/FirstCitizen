// The generations between the start dates. A game that runs past one of these years gains its famous men (see
// engine/newgame.ts#seatLaterFigures), so history does not stop between one start date and the next.
// `early` seats men from a later start date ahead of time, when their careers began well before it (Marius).
// Bios are written for the interlude's year; careers before that year are entered as held when the man is seated.
import type { Figure } from './contemporaries';

export interface Interlude {
  /** the year the generation is seated (a year early, so they can stand in that summer's elections) */
  year: number;
  /** keys of men from later lists to seat now */
  early?: string[];
}

export const INTERLUDES: Record<string, Interlude> = {
  i_200: { year: -200 },
  i_165: { year: -165, early: ['aemilianus', 'laelius', 'macedonicus'] },
  i_116: { year: -116, early: ['marius', 'scaurus', 'sulla', 'crassus_o'] },
  i_47: { year: -47 },
  i_5: { year: 5 },
  i_30: { year: 30 },
  i_50: { year: 50 },
  i_90: { year: 90 },
  i_130: { year: 130 },
  i_150: { year: 150 },
  i_175: { year: 175 },
  i_205: { year: 205 },
  i_216: { year: 216 },
  i_223: { year: 223 },
  i_237: { year: 237 },
  i_252: { year: 252 },
  i_268: { year: 268 },
  i_335: { year: 335 },
  i_355: { year: 355 },
  // the last emperors of the West (R556): each list falls in a year when its boys are old enough to be seen at court
  i_368: { year: 368 },
  i_380: { year: 380 },
  i_393: { year: 393 },
  i_421: { year: 421 },
  i_425: { year: 425 },
};

export const INTERLUDE_FIGURES: Record<string, Figure[]> = {
  i_200: [
    { key: 'flamininus', praenomen: 'Titus', nomen: 'Quinctius', cognomen: 'Flamininus', born: -229, faction: 'moderates', stats: [12, 14, 11, 11, 15], traits: ['ambitious', 'charismatic'],
      bio: 'An ex-quaestor already canvassing for the consulship. He speaks Greek like a Greek and means to be the man who sets Greece free.', held: [['military_tribune', -208], ['quaestor', -206]], fate: [['consul', -198], ['censor', -189]], dies: -174 },
    { key: 'paullus_m', praenomen: 'Lucius', nomen: 'Aemilius', cognomen: 'Paullus', born: -229, faction: 'optimates', stats: [12, 16, 9, 13, 15], traits: ['honest', 'pious', 'stoic'],
      bio: 'Son of the consul who fell at Cannae: stern, pious, an augur, and poor for a patrician.', held: [['military_tribune', -205]], fate: [['aedile', -193], ['praetor', -191], ['consul', -182], ['consul', -168], ['censor', -164]], dies: -160, death: 'after a long illness, so poor that his widow\'s dowry could barely be repaid from the estate' },
    { key: 'gracchus_e', praenomen: 'Tiberius', nomen: 'Sempronius', cognomen: 'Gracchus', born: -217, faction: 'moderates', stats: [13, 14, 10, 13, 11], traits: ['honest', 'ambitious'],
      bio: 'Of a plebeian house that has given Rome consuls; serious, upright, and said to be the most promising boy of his year.', fate: [['tribune_plebs', -187], ['aedile', -182], ['praetor', -180], ['consul', -177], ['censor', -169], ['consul', -163]], dies: -154 },
  ],
  i_165: [
    { key: 'galba_s', praenomen: 'Servius', nomen: 'Sulpicius', cognomen: 'Galba', born: -194, faction: 'optimates', stats: [16, 12, 14, 10, 9], traits: ['greedy', 'deceitful'],
      bio: 'A patrician with the finest voice in the Forum and no scruples at all.', held: [['military_tribune', -168], ['quaestor', -167]], fate: [['praetor', -151], ['consul', -144]], dies: -135 },
    { key: 'mummius', praenomen: 'Lucius', nomen: 'Mummius', born: -200, faction: 'moderates', stats: [8, 13, 8, 11, 6], traits: ['honest', 'brave'],
      bio: 'A plain new man of thirty-five with no culture whatever: they say he cannot tell a Corinthian bronze from a cooking pot.', held: [['tribune_plebs', -170]], fate: [['praetor', -153], ['consul', -146], ['censor', -142]], dies: -140, house: { patrician: false, prestige: 10, wealth: 200_000 } },
  ],
  i_116: [
    { key: 'numidicus', praenomen: 'Quintus', nomen: 'Caecilius', cognomen: 'Metellus', born: -160, faction: 'optimates', stats: [12, 13, 10, 12, 12], traits: ['honest', 'stoic'],
      bio: 'The proudest of the Metelli, praetor this year. He means to command against Jugurtha, and to share the credit with no one.', held: [['quaestor', -126], ['tribune_plebs', -121], ['praetor', -116]], fate: [['consul', -109], ['censor', -102]], dies: -91 },
    { key: 'saturninus', praenomen: 'Lucius', nomen: 'Appuleius', cognomen: 'Saturninus', born: -140, faction: 'populares', stats: [15, 6, 13, 8, 7], traits: ['ambitious', 'wrathful', 'charismatic'],
      bio: 'A young man of good family and no fortune, who has found that he can move a crowd.', fate: [['quaestor', -105], ['tribune_plebs', -103], ['tribune_plebs', -100]], dies: -100, deathMonth: 11, death: 'stoned to death with roof tiles in the Senate house, where he had taken refuge', house: { patrician: false, prestige: 15, wealth: 90_000 } },
    { key: 'glaucia', praenomen: 'Gaius', nomen: 'Servilius', cognomen: 'Glaucia', born: -140, faction: 'populares', stats: [14, 5, 14, 8, 9], traits: ['deceitful', 'charismatic'],
      bio: 'Clever, coarse and very funny, the best mob orator of his generation.', fate: [['tribune_plebs', -101], ['praetor', -100]], dies: -100, deathMonth: 11, death: 'killed in the riot that ended Saturninus', house: { patrician: false, prestige: 20, wealth: 150_000 } },
    { key: 'catulus', praenomen: 'Quintus', nomen: 'Lutatius', cognomen: 'Catulus', born: -149, faction: 'optimates', stats: [14, 11, 9, 10, 16], traits: ['epicurean', 'honest'],
      bio: 'A cultivated noble who writes verse and history, and has failed three times to be elected consul.', held: [['quaestor', -125], ['praetor', -109]], fate: [['consul', -102]], dies: -87, deathMonth: 11, death: 'by his own hand, shutting himself in a freshly plastered room with a charcoal brazier rather than face Marius\' killers' },
  ],
  i_47: [
    { key: 'octavian', praenomen: 'Gaius', nomen: 'Octavius', born: -63, faction: 'moderates', stats: [12, 8, 17, 14, 12], traits: ['ambitious', 'deceitful'],
      // reign -30: master of Rome from the fall of Alexandria, not from the Ides (engine/triumviri.ts)
      bio: 'Caesar\'s great-nephew, sickly and watchful. Caesar likes him.', fate: [['consul', -43], ['consul', -33], ['consul', -31], ['consul', -30], ['consul', -29], ['consul', -28], ['consul', -27]], reign: -30, dies: 14, deathMonth: 7,
      death: 'at Nola, in the room where his father died, asking his friends whether he had played his part well in the comedy of life', house: { patrician: false, prestige: 20, wealth: 400_000 } },
    { key: 'agrippa', praenomen: 'Marcus', nomen: 'Vipsanius', cognomen: 'Agrippa', born: -63, faction: 'moderates', stats: [7, 18, 9, 15, 10], traits: ['brave', 'honest', 'veteran'],
      bio: 'Octavius\' friend from schooldays, of no family at all, already the better soldier.', fate: [['praetor', -40], ['consul', -37], ['consul', -28], ['consul', -27]], dies: -12, deathMonth: 2, house: { patrician: false, prestige: 0, wealth: 60_000 } },
    { key: 'maecenas', praenomen: 'Gaius', nomen: 'Cilnius', cognomen: 'Maecenas', born: -68, faction: 'moderates', stats: [12, 2, 15, 14, 16], traits: ['epicurean', 'generous'],
      bio: 'An Etruscan knight of royal descent, idle and exquisite, with a gift for friendship and secrets.', dies: -8, house: { patrician: false, prestige: 10, wealth: 900_000 } },
  ],
  i_5: [
    { key: 'tiberius_c', praenomen: 'Tiberius', nomen: 'Claudius', cognomen: 'Nero', born: -42, faction: 'optimates', stats: [11, 16, 13, 13, 14], traits: ['stoic', 'wrathful'],
      bio: 'The Princeps\' stepson, adopted at last now that every other heir is dead: forty-six, the best general in Rome, silent, suspicious and unloved.', held: [['quaestor', -23], ['praetor', -16], ['consul', -13], ['consul', -7]], reign: 14, dies: 37, deathMonth: 2,
      death: 'at Misenum, aged seventy-seven; some say he was smothered with his own bedclothes' },
    { key: 'germanicus', praenomen: 'Germanicus', nomen: 'Julius', cognomen: 'Caesar', born: -15, faction: 'populares', stats: [15, 15, 9, 11, 13], traits: ['charismatic', 'brave'],
      bio: 'Tiberius\' nephew, handsome, open and adored by the people as his father Drusus was.', fate: [['quaestor', 7], ['consul', 12], ['consul', 18]], dies: 19, deathMonth: 9, death: 'at Antioch, of a wasting illness he believed was poison' },
    { key: 'sejanus', praenomen: 'Lucius', nomen: 'Aelius', cognomen: 'Seianus', born: -20, faction: 'moderates', stats: [10, 10, 18, 12, 8], traits: ['ambitious', 'deceitful'],
      bio: 'A knight from Volsinii, an officer on the staff of the princes, quiet, efficient and liked by everyone who matters.', dies: 31, death: 'strangled in the Tullianum, his body thrown down the Gemonian Stairs', house: { patrician: false, prestige: 5, wealth: 300_000 } },
    { key: 'claudius_e', praenomen: 'Tiberius', nomen: 'Claudius', cognomen: 'Germanicus', born: -10, faction: 'moderates', stats: [9, 2, 8, 11, 18], traits: ['craven', 'honest'],
      bio: 'Germanicus\' brother, lame and stammering, kept out of sight by the family. On Livy\'s advice he has begun to write history.', fate: [['consul', 37]], reign: 41, dies: 54, deathMonth: 9, death: 'of a dish of mushrooms, his wife Agrippina\'s last gift' },
  ],
  i_30: [
    { key: 'caligula', praenomen: 'Gaius', nomen: 'Julius', cognomen: 'Caesar', born: 12, faction: 'populares', stats: [12, 6, 14, 6, 10], traits: ['wrathful', 'deceitful'],
      bio: 'Germanicus\' youngest son, raised in his father\'s camps (the soldiers called him Little Boots). His mother and his brother Nero have been sent to island exile, and his brother Drusus is a prisoner on the Palatine.', fate: [['consul', 37]], reign: 37, dies: 41, deathMonth: 0,
      death: 'stabbed by his own Praetorian tribunes in a passage under the Palatine' },
    { key: 'seneca', praenomen: 'Lucius', nomen: 'Annaeus', cognomen: 'Seneca', born: -4, faction: 'moderates', stats: [17, 2, 12, 13, 19], traits: ['stoic', 'greedy'],
      bio: 'A Spaniard from Corduba, back from Egypt with weak lungs and a brilliant tongue. He writes about poverty and owns a great deal.', fate: [['praetor', 50], ['consul', 56]], dies: 65, deathMonth: 3, death: 'on Nero\'s order, opening his veins in a warm bath and dictating to his secretaries to the end', house: { patrician: false, prestige: 5, wealth: 1_500_000 } },
    { key: 'corbulo', praenomen: 'Gnaeus', nomen: 'Domitius', cognomen: 'Corbulo', born: 7, faction: 'optimates', stats: [11, 17, 9, 13, 9], traits: ['stoic', 'brave'],
      bio: 'Enormous, severe: the kind of officer who makes legions dig.', fate: [['praetor', 31], ['consul', 39]], dies: 67, deathMonth: 1, death: 'by his own sword at Cenchreae, on Nero\'s order: "I deserved it"' },
  ],
  i_50: [
    { key: 'nero_f', praenomen: 'Nero', nomen: 'Claudius', cognomen: 'Caesar', born: 37, faction: 'populares', stats: [11, 2, 12, 6, 14], traits: ['epicurean', 'wrathful', 'charismatic'],
      bio: 'Agrippina\'s son, adopted by Claudius this year, twelve going on thirteen, with Seneca for a tutor. He sings.', fate: [['consul', 55]], reign: 54, dies: 68, deathMonth: 5, death: 'by his own hand in a freedman\'s villa outside Rome: "What an artist dies in me"' },
  ],
  i_90: [
    { key: 'domitian', praenomen: 'Titus', nomen: 'Flavius', cognomen: 'Domitianus', born: 51, faction: 'moderates', stats: [10, 9, 15, 14, 11], traits: ['wrathful', 'deceitful'],
      bio: 'Princeps these nine years, efficient, suspicious and increasingly frightened; he walks in a gallery lined with polished stone so he can see who is behind him.', reign: 81, dies: 96, deathMonth: 8, death: 'stabbed in his bedroom by his niece\'s steward, with a dagger hidden in a bandage' },
    { key: 'nerva', praenomen: 'Marcus', nomen: 'Cocceius', cognomen: 'Nerva', born: 30, faction: 'moderates', stats: [12, 4, 13, 11, 12], traits: ['honest', 'craven'],
      bio: 'A lawyer\'s grandson who has survived four emperors by being useful and harmless. Consul this year with the Princeps.', held: [['praetor', 65], ['consul', 71], ['consul', 90]], reign: 96, dies: 98, deathMonth: 0, death: 'of a fever after a fit of rage, at sixty-seven' },
    { key: 'trajan_f', praenomen: 'Marcus', nomen: 'Ulpius', cognomen: 'Traianus', born: 53, faction: 'moderates', stats: [9, 18, 10, 14, 9], traits: ['brave', 'veteran', 'ambitious'],
      bio: 'A Spaniard from Italica, legate of a legion in Spain, a soldier\'s soldier. Consul next year.', held: [['quaestor', 78], ['praetor', 85]], fate: [['consul', 91]], reign: 98, dies: 117, deathMonth: 7, death: 'at Selinus in Cilicia, of a stroke on the way home from the East' },
  ],
  i_130: [
    { key: 'antoninus', praenomen: 'Titus', nomen: 'Aurelius', cognomen: 'Antoninus', born: 86, faction: 'optimates', stats: [12, 6, 10, 17, 12], traits: ['honest', 'pious'],
      bio: 'An ex-consul from Nemausus, enormously rich and liked by everyone; one of the four judges Hadrian has set over Italy.', held: [['quaestor', 111], ['praetor', 116], ['consul', 120]], reign: 138, dies: 161, deathMonth: 2, death: 'at his villa at Lorium, giving the watchword "Equanimity"' },
  ],
  i_150: [
    { key: 'marcus', praenomen: 'Marcus', nomen: 'Aurelius', cognomen: 'Antoninus', born: 121, faction: 'optimates', stats: [14, 10, 8, 14, 19], traits: ['stoic', 'honest'],
      bio: 'The Princeps\' adopted son and heir, twice consul, who would rather be a philosopher and writes long letters to his old tutor Fronto.', held: [['quaestor', 139], ['consul', 140], ['consul', 145]], reign: 161, dies: 180, deathMonth: 2, death: 'of the plague in camp on the Danube' },
  ],
  i_175: [
    { key: 'commodus', praenomen: 'Lucius', nomen: 'Aurelius', cognomen: 'Commodus', born: 161, faction: 'populares', stats: [8, 9, 7, 4, 5], traits: ['epicurean', 'wrathful'],
      bio: 'Marcus\' son, born in the purple, strong, handsome, and bored by everything except the arena.', fate: [['consul', 177]], reign: 180, dies: 192, deathMonth: 11, death: 'strangled in his bath by a wrestler named Narcissus, on the last night of the year' },
    { key: 'pertinax', praenomen: 'Publius', nomen: 'Helvius', cognomen: 'Pertinax', born: 126, faction: 'optimates', stats: [10, 14, 10, 15, 8], traits: ['honest', 'veteran'],
      bio: 'A freedman\'s son, a former schoolmaster who became a general. Marcus trusts him.', held: [['praetor', 171]], fate: [['consul', 175]], reign: 193, dies: 193, deathMonth: 2, death: 'cut down in the palace by his own Praetorians, after eighty-seven days' },
    { key: 'severus', praenomen: 'Lucius', nomen: 'Septimius', cognomen: 'Severus', born: 145, faction: 'moderates', stats: [11, 16, 15, 13, 12], traits: ['ambitious', 'deceitful'],
      bio: 'An African from Lepcis Magna, quaestor and legate, who speaks Latin with a Punic accent and consults astrologers about everything.', held: [['quaestor', 170]], fate: [['praetor', 178], ['consul', 190]], reign: 193, dies: 211, deathMonth: 1, death: 'at Eboracum in Britain: "Be harmonious, enrich the soldiers, scorn everyone else"' },
  ],
  i_205: [
    { key: 'caracalla', praenomen: 'Marcus', nomen: 'Aurelius', cognomen: 'Antoninus', born: 188, faction: 'populares', stats: [7, 13, 12, 6, 5], traits: ['wrathful', 'brave'],
      bio: 'The Princeps\' elder son, who hates his brother and wears a Gallic hooded cloak that has given him his nickname.', fate: [['consul', 208]], reign: 211, dies: 217, deathMonth: 3, death: 'stabbed by one of his own guards on the road to Carrhae, when he had stopped by the road to relieve himself' },
    { key: 'ulpian', praenomen: 'Gnaeus', nomen: 'Domitius', cognomen: 'Ulpianus', born: 170, faction: 'optimates', stats: [15, 3, 11, 15, 19], traits: ['honest', 'stoic'],
      bio: 'A jurist from Tyre, on the council of the prefect Papinian; he writes opinions in a clear, dry Latin that lawyers will copy for centuries.', dies: 228, death: 'murdered in the palace by the Praetorian Guard he commanded', house: { patrician: false, prestige: 5, wealth: 400_000 } },
    { key: 'dio', praenomen: 'Lucius', nomen: 'Cassius', cognomen: 'Dio', born: 155, faction: 'optimates', stats: [14, 6, 9, 12, 18], traits: ['honest'],
      bio: 'A senator from Nicaea, who has dreamed that the gods want him to write the history of Rome. He has started.', held: [['praetor', 195]], fate: [['consul', 229]], dies: 235, house: { patrician: false, prestige: 15, wealth: 600_000 } },
  ],
  // Between Caracalla and Alexander (R587; Dio 79-80; Herodian 4.12-5.8): the prefect Macrinus, hailed on 11 April 217 and
  // killed in the summer of 218, and the boy priest of Emesa, hailed as Caracalla's son in May 218, killed on 11 March 222.
  i_216: [
    { key: 'macrinus', praenomen: 'Marcus', nomen: 'Opellius', cognomen: 'Macrinus', born: 164, faction: 'moderates', stats: [10, 7, 13, 13, 13], traits: ['craven', 'shrewd'],
      bio: 'A Moor of no family from Caesarea, a lawyer, and one of the emperor\'s two prefects of the guard. He wears an earring, as they do at home. A seer in Africa has said something about him that he would rather had not been said.', reign: 217, dies: 218, deathMonth: 5, death: 'caught at Chalcedon in the dress of a courier, and killed on the road back, after his soldiers had gone over to a boy of fourteen', house: { patrician: false, prestige: 5, wealth: 400_000 } },
    { key: 'elagabal', praenomen: 'Sextus', nomen: 'Varius', cognomen: 'Avitus', born: 204, faction: 'populares', stats: [6, 3, 6, 3, 6], traits: ['epicurean', 'pious'],
      bio: 'A boy of a priestly house at Emesa in Syria, cousin to the emperor through his mother. He dances before the black stone of the sun, in a long robe, and the soldiers of the camp near by come to watch.', reign: 218, dies: 222, deathMonth: 2, death: 'killed in the camp of the guard with his mother, who would not let go of him, and thrown into the Tiber', house: { patrician: false, prestige: 20, wealth: 1_000_000 } },
  ],
  i_223: [
    { key: 'severus_a', praenomen: 'Marcus', nomen: 'Aurelius', cognomen: 'Severus Alexander', born: 208, faction: 'moderates', stats: [10, 7, 7, 11, 12], traits: ['honest', 'craven'],
      bio: 'A gentle boy from Syria, ruled by his mother Julia Mamaea.', reign: 222, dies: 235, deathMonth: 2, death: 'murdered with his mother in their tent at Moguntiacum by soldiers who wanted a fighter' },
    { key: 'maximinus', praenomen: 'Gaius', nomen: 'Julius', cognomen: 'Verus Maximinus', born: 173, faction: 'populares', stats: [3, 18, 6, 7, 2], traits: ['brave', 'wrathful', 'veteran'],
      bio: 'A Thracian peasant\'s son of gigantic size, risen from the ranks; they say he can pull a loaded cart by himself.', reign: 235, dies: 238, death: 'murdered by his own soldiers outside Aquileia, which he could not take', house: { patrician: false, prestige: 0, wealth: 40_000 } },
  ],
  // From the year of the six emperors to Decius (R587; Herodian 7-8; Zosimus 1.17-22; Eutropius 9.2-4; Zonaras 12.18-19). The
  // two Gordians of Africa lasted three weeks, Pupienus and Balbinus ninety-nine days: the accession tells them.
  i_237: [
    { key: 'gordian', praenomen: 'Marcus', nomen: 'Antonius', cognomen: 'Gordianus', born: 225, faction: 'moderates', stats: [8, 7, 6, 8, 11], traits: ['honest'],
      bio: 'A boy of twelve, grandson of the old proconsul of Africa, who owns the house with the ships\' beaks on it that was Pompey\'s.', reign: 238, dies: 244, deathMonth: 1, death: 'at nineteen, by the Euphrates, on campaign against the Persians: of a wound, or by his own prefect, according to who tells it', house: { patrician: false, prestige: 60, wealth: 3_000_000 } },
    { key: 'philip_e', praenomen: 'Marcus', nomen: 'Julius', cognomen: 'Philippus', born: 204, faction: 'moderates', stats: [9, 13, 13, 12, 8], traits: ['shrewd', 'ambitious'],
      bio: 'An officer from the black stone country beyond Damascus, whom the Greeks call the Arab. He and his brother have risen together, and each speaks well of the other.', reign: 244, dies: 249, deathMonth: 8, death: 'beaten by Decius near Verona, and killed there by his own men', house: { patrician: false, prestige: 5, wealth: 150_000 } },
  ],
  // Zosimus 1.28-29; Eutropius 9.5-6; Aurelius Victor, Caesars 31: governor in Moesia, he beat the Goths, was hailed by his
  // men and marched on Gallus in the summer of 253; three months later his own soldiers killed him by Spoletium.
  i_252: [
    { key: 'aemilian', praenomen: 'Marcus', nomen: 'Aemilius', cognomen: 'Aemilianus', born: 207, faction: 'moderates', stats: [8, 14, 11, 9, 7], traits: ['brave', 'ambitious'],
      bio: 'An African-born general on the Danube, sent to hold Moesia against the Goths. His men like him better than they like the emperor.', reign: 253, dies: 253, deathMonth: 9, death: 'killed by his own soldiers near Spoletium after three months in the purple, as Valerian came down from the Rhine with a greater army', house: { patrician: false, prestige: 15, wealth: 200_000 } },
  ],
  i_268: [
    { key: 'claudius_g', praenomen: 'Marcus', nomen: 'Aurelius', cognomen: 'Claudius', born: 214, faction: 'moderates', stats: [9, 16, 10, 12, 8], traits: ['brave', 'honest'],
      bio: 'A general from the Danube, commanding the cavalry against the Goths.', reign: 268, dies: 270, deathMonth: 7, death: 'of the plague at Sirmium' },
    { key: 'aurelian', praenomen: 'Lucius', nomen: 'Domitius', cognomen: 'Aurelianus', born: 214, faction: 'populares', stats: [8, 18, 11, 13, 6], traits: ['brave', 'wrathful', 'veteran'],
      bio: 'A peasant\'s son from Moesia, called "Hand on Hilt" by his soldiers.', reign: 270, dies: 275, deathMonth: 8, death: 'murdered near Byzantium by officers who had been shown a forged list of men he meant to execute' },
    // Between Aurelian and Probus (Aurelius Victor 35.9-37.1; Eutropius 9.16; Zosimus 1.63-64; Zonaras 12.28): the army and
    // the Senate settled on Tacitus, an old consular, who died at Tyana in the early summer of 276; his praetorian prefect
    // and half-brother Florian was accepted in the West and killed by his own men at Tarsus after some three months.
    { key: 'tacitus_e', praenomen: 'Marcus', nomen: 'Claudius', cognomen: 'Tacitus', born: 200, faction: 'optimates', stats: [13, 9, 9, 13, 14], traits: ['honest', 'scholarly'],
      bio: 'A very rich senator, past sixty, who lives quietly on his estates in Campania and keeps the books of the historian whose name he bears.', fate: [['consul', 273]], reign: 275, dies: 276, deathMonth: 5, death: 'at Tyana in Cappadocia, on the way home from beating the Goths of the Pontus: of a fever, or by his own soldiers', house: { patrician: false, prestige: 40, wealth: 3_000_000 } },
    { key: 'florian', praenomen: 'Marcus', nomen: 'Annius', cognomen: 'Florianus', born: 232, faction: 'optimates', stats: [9, 11, 11, 10, 8], traits: ['ambitious'],
      bio: 'Half-brother of the old senator Tacitus, and an officer of the guard.', reign: 276, dies: 276, deathMonth: 8, death: 'killed by his own soldiers at Tarsus after some three months in the purple, with the army of Probus before the city', house: { patrician: false, prestige: 25, wealth: 600_000 } },
    { key: 'probus', praenomen: 'Marcus', nomen: 'Aurelius', cognomen: 'Probus', born: 232, faction: 'moderates', stats: [9, 17, 9, 14, 9], traits: ['honest', 'veteran'],
      bio: 'A gardener\'s son from Sirmium, the best officer in the army of the Danube.', reign: 276, dies: 282, death: 'killed by his soldiers, whom he had set to draining marshes' },
    // Round 446: the throne after Probus. Carus, prefect of the guard, hailed in 282, dead beyond the Tigris in 283
    // (Eutropius 9.18.1; Aurelius Victor 38.1–4); his son Carinus, killed by his own officers after the battle by the
    // Margus in 285 (Eutropius 9.20.2; Aurelius Victor 39.11–12); and Diocletian, hailed at Nicomedia in November 284
    // (Aurelius Victor 39.1; Lactantius, Deaths of the Persecutors 7–9). The Diocletian of the 303 start (data/
    // contemporaries.ts 'diocletian') is that start's own ruler and is never seated late, so the rising man has a key of
    // his own, as Constantine has 'constantine_y': every check for Diocletian reads both.
    { key: 'carus', praenomen: 'Marcus', nomen: 'Aurelius', cognomen: 'Carus', born: 224, faction: 'optimates', stats: [10, 15, 10, 12, 11], traits: ['stoic', 'veteran'],
      bio: 'Prefect of Probus\' guard, born at Narbo in Gaul, an old soldier with two grown sons he means to make Caesars.', reign: 282, dies: 283, death: 'in his tent beyond the Tigris, after taking Ctesiphon: struck by lightning, his men said' },
    { key: 'carinus', praenomen: 'Marcus', nomen: 'Aurelius', cognomen: 'Carinus', born: 250, faction: 'populares', stats: [9, 11, 9, 7, 8], traits: ['epicurean', 'brave'],
      bio: 'Carus\' elder son, with a taste for actors, banquets and other men\'s wives.', reign: 283, dies: 285, death: 'cut down by his own officers after the battle by the river Margus, which his army was winning' },
    { key: 'diocletian_r', praenomen: 'Gaius', nomen: 'Aurelius Valerius', cognomen: 'Diocletianus', born: 244, faction: 'optimates', stats: [10, 12, 14, 17, 9], traits: ['shrewd', 'veteran'],
      bio: 'Born Diocles, a Dalmatian of humble birth, some say a freedman\'s son, rising among the officers of the Danube army: careful, clever and patient.', reign: 284, dies: 311, deathMonth: 11,
      death: 'in his palace at Spalatum, where he grew cabbages and told the colleagues who begged him to take up the purple again to come and see them', house: { patrician: false, prestige: 10, wealth: 80_000 } },
  ],
  i_335: [
    // Rome and Italy after Constantine (Zosimus 2.39-54; Aurelius Victor 41-42; Eutropius 10.9-12): Constans, the youngest son,
    // held Italy, Africa and Illyricum, and from 340 the whole West; Magnentius, hailed at Autun on 18 January 350, held Rome
    // until Constantius drove him out of Italy, and died at Lugdunum in August 353. Constantius was master of the East alone till then.
    { key: 'constans', praenomen: 'Flavius', nomen: 'Iulius', cognomen: 'Constans', born: 323, faction: 'moderates', stats: [9, 12, 9, 9, 8], traits: ['pious', 'wrathful'],
      bio: 'Constantine\'s youngest son, Caesar since he was ten, with Italy, Africa and Illyricum marked out for his share.', reign: 337, dies: 350, deathMonth: 0,
      death: 'at Helena under the Pyrenees, hunted down by the horsemen of Magnentius, whom the army had hailed at Autun', house: { patrician: false, prestige: 45, wealth: 1_500_000 } },
    { key: 'magnentius', praenomen: 'Flavius', nomen: 'Magnus', cognomen: 'Magnentius', born: 303, faction: 'populares', stats: [11, 14, 14, 11, 10], traits: ['ambitious', 'veteran'],
      bio: 'An officer of the guard legions, a big man of barbarian blood born in Gaul, who reads a good deal and speaks well.', reign: 350, dies: 353, deathMonth: 7,
      death: 'on his own sword at Lugdunum, after Constantius had beaten him at Mursa and taken Italy from him', house: { patrician: false, prestige: 5, wealth: 100_000 } },
    { key: 'constantius_ii', praenomen: 'Flavius', nomen: 'Iulius', cognomen: 'Constantius', born: 317, faction: 'moderates', stats: [9, 13, 15, 13, 10], traits: ['pious', 'deceitful'],
      bio: 'Constantine\'s second surviving son, Caesar since he was seven: careful, suspicious, chaste, devout, and inclined to the bishops who say the Son is not equal to the Father.', reign: 353, dies: 361, deathMonth: 10,
      death: 'of a fever at Mopsucrenae in Cilicia, marching west against his cousin Julian, baptised on his deathbed', house: { patrician: false, prestige: 45, wealth: 1_500_000 } },
  ],
  i_355: [
    { key: 'julian', praenomen: 'Flavius', nomen: 'Iulius', cognomen: 'Iulianus', born: 331, faction: 'optimates', stats: [15, 13, 10, 13, 18], traits: ['scholarly', 'pious', 'brave'],
      bio: 'Constantine\'s nephew, spared as a boy of six when the soldiers killed his father and uncles. A student at Athens who reads Homer and Plato and, it is whispered, sacrifices to the old gods in secret. His cousin has just made him Caesar and sent him to Gaul.', reign: 361, dies: 363,
      death: 'of a spear wound in a skirmish on the retreat from Ctesiphon; the Christians say he died crying "You have won, Galilean"', house: { patrician: false, prestige: 45, wealth: 1_000_000 } },
    // Hailed by the army on the retreat from Persia on 27 June 363, the day after Julian died; found dead at Dadastana on
    // 17 February 364, aged thirty-three (Ammianus 25.5, 25.10.12-13; Eutropius 10.17-18; Socrates 3.22, 3.26)
    { key: 'jovian', praenomen: 'Flavius', nomen: 'Iovianus', born: 331, faction: 'moderates', stats: [8, 11, 9, 8, 7], traits: ['pious', 'epicurean'],
      bio: 'An officer of the household guard, son of the count Varronianus: tall, stooping, good-humoured, fond of his dinner, and a Christian.', reign: 363, dies: 364, deathMonth: 1,
      death: 'in his bed at Dadastana, on the road to Constantinople, after less than eight months in the purple: of the fumes of a charcoal brazier in a newly plastered room, they said, or of his supper', house: { patrician: false, prestige: 15, wealth: 250_000 } },
    { key: 'valentinian', praenomen: 'Flavius', nomen: 'Valentinianus', born: 321, faction: 'moderates', stats: [7, 15, 9, 13, 6], traits: ['wrathful', 'brave', 'veteran'],
      bio: 'A Pannonian officer, a rope-maker\'s son, and a Christian who will not hide it; he has been cashiered once already for his temper.', reign: 364, dies: 375, deathMonth: 10,
      death: 'of a burst blood vessel at Brigetio, shouting at envoys of the Quadi', house: { patrician: false, prestige: 10, wealth: 200_000 } },
  ],
  // ——— From Valentinian's sons to the end of the West (R556) ———
  // One man in the game is the emperor whom Rome obeys: Gratian (from 17 November 375), his brother (from 25 August 383), Maximus
  // (from the late summer of 387), the brother again (from 28 August 388), Eugenius (hailed on 22 August 392), Theodosius
  // (from the Frigidus, 6 September 394), Honorius (17 January 395), John, the third Valentinian, Petronius Maximus. `reign` is
  // the year Rome came to obey him, and not the year he was first called Augustus. The colleagues are told of in words
  // (engine/lateThrone.ts). Ammianus 27.6, 30.10; Zosimus 4.35-59, 5-6; Socrates 5.11-26, 7.22-24; Sozomen 7.13-9.16; Orosius 7.33-43; Consularia
  // Constantinopolitana; Prosper; Hydatius; Olympiodorus.
  i_368: [
    { key: 'gratian', praenomen: 'Flavius', nomen: 'Gratianus', born: 359, faction: 'moderates', stats: [12, 12, 6, 7, 14], traits: ['pious', 'scholarly'],
      bio: 'Valentinian\'s elder son, shown to the army at Amiens when he was eight and called Augustus the same day. The poet Ausonius is teaching him his letters. He is gentle, devout, and a very good shot with a javelin.', reign: 375, dies: 383, deathMonth: 7,
      death: 'at Lugdunum on the twenty-fifth of August, at the hands of an officer of the usurper Maximus, his own troops having left him outside Paris', house: { patrician: false, prestige: 45, wealth: 1_500_000 } },
  ],
  i_380: [
    { key: 'valentinian_ii', praenomen: 'Flavius', nomen: 'Valentinianus', cognomen: 'Iunior', born: 371, faction: 'moderates', stats: [9, 7, 6, 7, 10], traits: ['pious'],
      bio: 'The first Valentinian\'s younger son, whom the generals hailed at Aquincum when he was four, six days after his father died. He lives at Milan with his mother Justina, who does not hold with the bishop there.', reign: 383, dies: 392, deathMonth: 4,
      death: 'at Vienne in Gaul, on the fifteenth of May, found hanging in his rooms; some say by his own hand and some by the general Arbogast\'s', house: { patrician: false, prestige: 45, wealth: 1_200_000 } },
    { key: 'maximus_e', praenomen: 'Flavius', nomen: 'Magnus', cognomen: 'Maximus', born: 335, faction: 'populares', stats: [11, 15, 13, 13, 9], traits: ['ambitious', 'veteran', 'pious'],
      bio: 'A Spaniard who served under Count Theodosius in Britain and Africa, and thinks that he should have been given more for it. He is on the staff in Britain, and the men like him.', reign: 387, dies: 388, deathMonth: 7,
      death: 'at the third milestone from Aquileia, on the twenty-eighth of August, handed over to Theodosius barefoot and without the purple', house: { patrician: false, prestige: 15, wealth: 250_000 } },
    { key: 'eugenius', praenomen: 'Flavius', nomen: 'Eugenius', born: 345, faction: 'optimates', stats: [16, 3, 8, 11, 17], traits: ['scholarly'],
      bio: 'A teacher of Latin rhetoric with a well-kept beard, a Christian who does not insist on it. The Frankish generals like his company, and have found him a place in the palace secretariat.', reign: 392, dies: 394, deathMonth: 8,
      death: 'on the sixth of September at the river Frigidus, beheaded at Theodosius\' feet by the soldiers who had taken him', house: { patrician: false, prestige: 10, wealth: 120_000 } },
    { key: 'theodosius', praenomen: 'Flavius', nomen: 'Theodosius', born: 347, faction: 'moderates', stats: [12, 15, 12, 13, 11], traits: ['pious', 'wrathful', 'veteran'],
      bio: 'A Spanish general\'s son. His father saved Britain and Africa and was beheaded for it at Carthage. Gratian fetched him out of his retirement after Adrianople to be Augustus in the East, and he is there still, making the Goths into soldiers.', reign: 394, dies: 395, deathMonth: 0,
      death: 'at Milan, of the dropsy, on the seventeenth of January; he had sat through half of a day\'s racing', house: { patrician: false, prestige: 45, wealth: 1_500_000 } },
  ],
  i_393: [
    { key: 'honorius', praenomen: 'Flavius', nomen: 'Honorius', born: 384, faction: 'moderates', stats: [6, 3, 6, 6, 6], traits: ['pious'],
      bio: 'Theodosius\' younger son, a quiet child who likes birds. His father has told the world that the West is to be his.', reign: 395, dies: 423, deathMonth: 7,
      death: 'at Ravenna, of the dropsy, on the fifteenth of August, after twenty-eight years', house: { patrician: false, prestige: 45, wealth: 1_500_000 } },
  ],
  i_421: [
    { key: 'johannes', praenomen: 'Flavius', nomen: 'Iohannes', born: 375, faction: 'moderates', stats: [10, 5, 10, 14, 11], traits: ['clement'],
      bio: 'The head of the palace secretaries at Ravenna: a mild and sensible man who does not listen to informers.', reign: 423, dies: 425, deathMonth: 5,
      death: 'at Aquileia, after they had cut off his hand and led him round the circus on a donkey', house: { patrician: false, prestige: 15, wealth: 300_000 } },
    { key: 'petronius_maximus', praenomen: '', nomen: 'Petronius', cognomen: 'Maximus', born: 397, faction: 'optimates', stats: [13, 5, 15, 13, 13], traits: ['ambitious', 'charming'],
      bio: 'Of the Anicii or near it, and praetor when he was hardly grown, with games that people still price. Prefect of the city already. He keeps his hours by a water-clock, so as to waste none.', reign: 455, dies: 455, deathMonth: 4,
      death: 'stoned in the street by the people of Rome on the last day of May, as he tried to ride out of the city ahead of the Vandals', house: { patrician: true, prestige: 60, wealth: 3_000_000 } },
  ],
  i_425: [
    { key: 'valentinian_iii', praenomen: 'Flavius', nomen: 'Placidus', cognomen: 'Valentinianus', born: 419, faction: 'moderates', stats: [8, 9, 9, 6, 7], traits: ['pious', 'epicurean'],
      bio: 'The child of Honorius\' sister Galla Placidia, who was a hostage of the Goths and married their king before she married his father. They are at Constantinople, waiting for an army.', reign: 425, dies: 455, deathMonth: 2,
      death: 'on the sixteenth of March, dismounting to shoot at a mark in the Field of Mars, killed by two guardsmen who had served Aetius', house: { patrician: false, prestige: 45, wealth: 1_200_000 } },
  ],
};
