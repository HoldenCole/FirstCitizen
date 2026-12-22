import type { Faction } from '../engine/types';

export const PRAENOMINA_M = [
  'Gaius', 'Lucius', 'Marcus', 'Publius', 'Quintus', 'Titus', 'Gnaeus', 'Sextus',
  'Aulus', 'Decimus', 'Servius', 'Tiberius', 'Manius', 'Spurius',
] as const;

export const PRAENOMEN_ABBR: Record<string, string> = {
  Gaius: 'C.', Lucius: 'L.', Marcus: 'M.', Publius: 'P.', Quintus: 'Q.', Titus: 'T.',
  Gnaeus: 'Cn.', Sextus: 'Sex.', Aulus: 'A.', Decimus: 'D.', Servius: 'Ser.',
  Tiberius: 'Ti.', Manius: "M'.", Spurius: 'Sp.', Appius: 'Ap.', Mamercus: 'Mam.',
};

export const FEMALE_ORDINALS = ['Maior', 'Minor', 'Tertia', 'Quarta', 'Quinta', 'Sexta', 'Septima'];

export interface GensDef {
  nomen: string;
  cognomina: string[];
  patrician: boolean;
  faction: Faction;
  prestige: number; // starting nobilitas
  wealth: number; // denarii
  praenomina?: string[]; // family-favoured praenomina
}

// Historical gentes; the individuals generated from them are fictional.
export const GENTES: GensDef[] = [
  { nomen: 'Cornelius', cognomina: ['Scipio', 'Lentulus', 'Cethegus', 'Dolabella', 'Merula'], patrician: true, faction: 'optimates', prestige: 90, wealth: 900_000, praenomina: ['Publius', 'Lucius', 'Gnaeus'] },
  { nomen: 'Claudius', cognomina: ['Pulcher', 'Nero'], patrician: true, faction: 'optimates', prestige: 85, wealth: 800_000, praenomina: ['Appius', 'Gaius', 'Tiberius'] },
  { nomen: 'Aemilius', cognomina: ['Paullus', 'Lepidus', 'Scaurus'], patrician: true, faction: 'optimates', prestige: 80, wealth: 700_000, praenomina: ['Marcus', 'Lucius', 'Mamercus'] },
  { nomen: 'Fabius', cognomina: ['Maximus', 'Buteo', 'Labeo'], patrician: true, faction: 'optimates', prestige: 80, wealth: 600_000, praenomina: ['Quintus', 'Marcus'] },
  { nomen: 'Valerius', cognomina: ['Flaccus', 'Messalla', 'Laevinus'], patrician: true, faction: 'moderates', prestige: 75, wealth: 600_000, praenomina: ['Marcus', 'Lucius', 'Publius'] },
  { nomen: 'Julius', cognomina: ['Caesar', 'Iullus'], patrician: true, faction: 'populares', prestige: 55, wealth: 150_000, praenomina: ['Gaius', 'Lucius', 'Sextus'] },
  { nomen: 'Sulpicius', cognomina: ['Galba', 'Rufus'], patrician: true, faction: 'moderates', prestige: 65, wealth: 400_000, praenomina: ['Servius', 'Publius'] },
  { nomen: 'Postumius', cognomina: ['Albinus'], patrician: true, faction: 'optimates', prestige: 60, wealth: 350_000, praenomina: ['Aulus', 'Spurius', 'Lucius'] },
  { nomen: 'Manlius', cognomina: ['Torquatus', 'Vulso'], patrician: true, faction: 'optimates', prestige: 60, wealth: 300_000, praenomina: ['Titus', 'Aulus', 'Lucius'] },
  { nomen: 'Servilius', cognomina: ['Caepio', 'Ahala'], patrician: true, faction: 'optimates', prestige: 65, wealth: 700_000, praenomina: ['Quintus', 'Gnaeus', 'Publius'] },
  { nomen: 'Sergius', cognomina: ['Silus', 'Fidenas'], patrician: true, faction: 'populares', prestige: 40, wealth: 120_000, praenomina: ['Lucius', 'Marcus'] },
  { nomen: 'Furius', cognomina: ['Philus', 'Camillus'], patrician: true, faction: 'moderates', prestige: 50, wealth: 200_000, praenomina: ['Lucius', 'Publius'] },
  { nomen: 'Caecilius', cognomina: ['Metellus'], patrician: false, faction: 'optimates', prestige: 75, wealth: 1_200_000, praenomina: ['Quintus', 'Lucius', 'Marcus'] },
  { nomen: 'Licinius', cognomina: ['Crassus', 'Lucullus', 'Murena'], patrician: false, faction: 'moderates', prestige: 65, wealth: 1_500_000, praenomina: ['Publius', 'Lucius', 'Marcus'] },
  { nomen: 'Sempronius', cognomina: ['Gracchus', 'Tuditanus', 'Asellio'], patrician: false, faction: 'populares', prestige: 60, wealth: 400_000, praenomina: ['Tiberius', 'Gaius'] },
  { nomen: 'Domitius', cognomina: ['Ahenobarbus', 'Calvinus'], patrician: false, faction: 'optimates', prestige: 55, wealth: 900_000, praenomina: ['Gnaeus', 'Lucius'] },
  { nomen: 'Calpurnius', cognomina: ['Piso', 'Bestia', 'Bibulus'], patrician: false, faction: 'optimates', prestige: 55, wealth: 600_000, praenomina: ['Lucius', 'Gaius', 'Marcus'] },
  { nomen: 'Porcius', cognomina: ['Cato', 'Laeca'], patrician: false, faction: 'optimates', prestige: 45, wealth: 250_000, praenomina: ['Marcus', 'Lucius'] },
  { nomen: 'Junius', cognomina: ['Brutus', 'Silanus', 'Pennus'], patrician: false, faction: 'moderates', prestige: 55, wealth: 450_000, praenomina: ['Marcus', 'Decimus', 'Lucius'] },
  { nomen: 'Fulvius', cognomina: ['Flaccus', 'Nobilior'], patrician: false, faction: 'populares', prestige: 50, wealth: 350_000, praenomina: ['Marcus', 'Quintus', 'Servius'] },
  { nomen: 'Mucius', cognomina: ['Scaevola'], patrician: false, faction: 'moderates', prestige: 55, wealth: 300_000, praenomina: ['Publius', 'Quintus'] },
  { nomen: 'Marcius', cognomina: ['Philippus', 'Rex', 'Censorinus'], patrician: false, faction: 'moderates', prestige: 50, wealth: 400_000, praenomina: ['Quintus', 'Lucius', 'Gaius'] },
  { nomen: 'Cassius', cognomina: ['Longinus', 'Viscellinus'], patrician: false, faction: 'populares', prestige: 45, wealth: 300_000, praenomina: ['Lucius', 'Gaius', 'Quintus'] },
  { nomen: 'Livius', cognomina: ['Drusus', 'Salinator'], patrician: false, faction: 'moderates', prestige: 45, wealth: 500_000, praenomina: ['Marcus', 'Gaius'] },
  { nomen: 'Octavius', cognomina: ['Rufus', 'Ruso'], patrician: false, faction: 'optimates', prestige: 35, wealth: 300_000, praenomina: ['Gnaeus', 'Gaius', 'Marcus'] },
  { nomen: 'Pompeius', cognomina: ['Rufus', 'Strabo'], patrician: false, faction: 'moderates', prestige: 25, wealth: 500_000, praenomina: ['Quintus', 'Gnaeus', 'Sextus'] },
  { nomen: 'Opimius', cognomina: [], patrician: false, faction: 'optimates', prestige: 30, wealth: 200_000, praenomina: ['Lucius', 'Quintus'] },
  { nomen: 'Antonius', cognomina: [], patrician: false, faction: 'populares', prestige: 25, wealth: 250_000, praenomina: ['Marcus', 'Gaius', 'Lucius'] },
  // no Marcus among the Republic's Aurelii in this game, though Marcus Aurelius Cotta was consul in 74 BC: a player reads
  // the name as the emperor's (tests/anachronism.test.ts)
  { nomen: 'Aurelius', cognomina: ['Cotta', 'Orestes', 'Scaurus'], patrician: false, faction: 'moderates', prestige: 50, wealth: 450_000, praenomina: ['Lucius', 'Gaius'] },
  { nomen: 'Lutatius', cognomina: ['Catulus', 'Cerco'], patrician: false, faction: 'optimates', prestige: 45, wealth: 500_000, praenomina: ['Quintus', 'Gaius'] },
  { nomen: 'Papirius', cognomina: ['Carbo', 'Cursor'], patrician: false, faction: 'populares', prestige: 40, wealth: 250_000, praenomina: ['Gaius', 'Gnaeus', 'Marcus'] },
  { nomen: 'Popillius', cognomina: ['Laenas'], patrician: false, faction: 'optimates', prestige: 40, wealth: 300_000, praenomina: ['Publius', 'Marcus', 'Gaius'] },
  { nomen: 'Appuleius', cognomina: ['Saturninus'], patrician: false, faction: 'populares', prestige: 15, wealth: 150_000, praenomina: ['Lucius', 'Gaius'] },
  { nomen: 'Hortensius', cognomina: ['Hortalus'], patrician: false, faction: 'optimates', prestige: 30, wealth: 400_000, praenomina: ['Quintus', 'Lucius'] },
  { nomen: 'Didius', cognomina: [], patrician: false, faction: 'moderates', prestige: 20, wealth: 200_000, praenomina: ['Titus', 'Gaius'] },
  { nomen: 'Memmius', cognomina: ['Gemellus'], patrician: false, faction: 'populares', prestige: 20, wealth: 200_000, praenomina: ['Gaius', 'Lucius'] },
];
// The senate of the early Empire (AD 14-199): a few surviving old houses beside the new men of Italy,
// Spain and Gaul whom the emperors raised. The individuals generated from them are fictional.
// (no Tacitus and no Frontinus among them: a player reads those as the historian and the engineer)
export const EARLY_IMPERIAL_GENTES: GensDef[] = [
  { nomen: 'Calpurnius', cognomina: ['Piso', 'Frugi', 'Agricola'], patrician: false, faction: 'optimates', prestige: 80, wealth: 1_500_000, praenomina: ['Lucius', 'Gaius', 'Gnaeus'] },
  { nomen: 'Valerius', cognomina: ['Messalla', 'Asiaticus', 'Festus'], patrician: true, faction: 'optimates', prestige: 80, wealth: 1_200_000, praenomina: ['Marcus', 'Decimus', 'Lucius'] },
  { nomen: 'Acilius', cognomina: ['Glabrio', 'Aviola', 'Rufus'], patrician: true, faction: 'optimates', prestige: 75, wealth: 1_000_000, praenomina: ['Manius', 'Marcus', 'Gaius'] },
  { nomen: 'Cornelius', cognomina: ['Lentulus', 'Dolabella', 'Fuscus', 'Orfitus'], patrician: true, faction: 'optimates', prestige: 75, wealth: 900_000, praenomina: ['Publius', 'Gnaeus', 'Servius'] },
  { nomen: 'Junius', cognomina: ['Rusticus', 'Mauricus', 'Blaesus'], patrician: false, faction: 'optimates', prestige: 60, wealth: 600_000, praenomina: ['Quintus', 'Lucius', 'Decimus'] },
  { nomen: 'Licinius', cognomina: ['Sura', 'Mucianus', 'Nepos'], patrician: false, faction: 'moderates', prestige: 65, wealth: 1_300_000, praenomina: ['Lucius', 'Gaius', 'Marcus'] },
  { nomen: 'Pompeius', cognomina: ['Falco', 'Paulinus', 'Longinus'], patrician: false, faction: 'moderates', prestige: 55, wealth: 700_000, praenomina: ['Quintus', 'Gnaeus', 'Aulus'] },
  { nomen: 'Sosius', cognomina: ['Senecio', 'Priscus'], patrician: false, faction: 'moderates', prestige: 55, wealth: 700_000, praenomina: ['Quintus', 'Gaius'] },
  { nomen: 'Neratius', cognomina: ['Priscus', 'Marcellus', 'Pansa'], patrician: false, faction: 'moderates', prestige: 55, wealth: 800_000, praenomina: ['Lucius', 'Marcus', 'Gaius'] },
  { nomen: 'Arrius', cognomina: ['Antoninus', 'Varus', 'Aper'], patrician: false, faction: 'moderates', prestige: 55, wealth: 900_000, praenomina: ['Gnaeus', 'Quintus', 'Lucius'] },
  { nomen: 'Annius', cognomina: ['Verus', 'Libo', 'Gallus'], patrician: false, faction: 'moderates', prestige: 55, wealth: 1_000_000, praenomina: ['Marcus', 'Lucius', 'Appius'] },
  { nomen: 'Minicius', cognomina: ['Fundanus', 'Natalis', 'Acilianus'], patrician: false, faction: 'moderates', prestige: 45, wealth: 500_000, praenomina: ['Gaius', 'Lucius', 'Quintus'] },
  { nomen: 'Plinius', cognomina: ['Secundus', 'Caecilius'], patrician: false, faction: 'moderates', prestige: 40, wealth: 600_000, praenomina: ['Gaius', 'Lucius'] },
  { nomen: 'Bruttius', cognomina: ['Praesens', 'Crispinus'], patrician: false, faction: 'moderates', prestige: 45, wealth: 500_000, praenomina: ['Gaius', 'Lucius'] },
  { nomen: 'Iulius', cognomina: ['Proculus', 'Ursus', 'Servianus', 'Agricola'], patrician: false, faction: 'populares', prestige: 55, wealth: 700_000, praenomina: ['Sextus', 'Lucius', 'Gnaeus'] },
  { nomen: 'Fabius', cognomina: ['Iustus', 'Valens', 'Fabullus'], patrician: false, faction: 'populares', prestige: 45, wealth: 500_000, praenomina: ['Lucius', 'Quintus', 'Marcus'] },
  { nomen: 'Glitius', cognomina: ['Agricola', 'Gallus'], patrician: false, faction: 'populares', prestige: 40, wealth: 400_000, praenomina: ['Quintus', 'Publius'] },
  { nomen: 'Vettulenus', cognomina: ['Civica', 'Cerialis'], patrician: false, faction: 'populares', prestige: 40, wealth: 400_000, praenomina: ['Sextus', 'Gaius'] },
  { nomen: 'Catilius', cognomina: ['Severus', 'Longus'], patrician: false, faction: 'populares', prestige: 40, wealth: 450_000, praenomina: ['Lucius', 'Gnaeus'] },
  { nomen: 'Petronius', cognomina: ['Turpilianus', 'Niger', 'Secundus'], patrician: false, faction: 'populares', prestige: 45, wealth: 600_000, praenomina: ['Publius', 'Titus', 'Gaius'] },
  { nomen: 'Ummidius', cognomina: ['Quadratus', 'Durmius'], patrician: false, faction: 'moderates', prestige: 45, wealth: 600_000, praenomina: ['Gaius', 'Marcus'] },
  { nomen: 'Verginius', cognomina: ['Rufus', 'Capito'], patrician: false, faction: 'optimates', prestige: 45, wealth: 500_000, praenomina: ['Lucius', 'Titus'] },
  { nomen: 'Cocceius', cognomina: ['Nerva', 'Balbus'], patrician: false, faction: 'optimates', prestige: 55, wealth: 600_000, praenomina: ['Marcus', 'Lucius'] },
  { nomen: 'Salvius', cognomina: ['Otho', 'Liberalis', 'Iulianus'], patrician: false, faction: 'populares', prestige: 45, wealth: 600_000, praenomina: ['Lucius', 'Marcus', 'Gaius'] },
  { nomen: 'Antistius', cognomina: ['Vetus', 'Rusticus', 'Adventus'], patrician: false, faction: 'moderates', prestige: 45, wealth: 500_000, praenomina: ['Lucius', 'Gaius', 'Quintus'] },
  { nomen: 'Javolenus', cognomina: ['Priscus'], patrician: false, faction: 'moderates', prestige: 35, wealth: 300_000, praenomina: ['Gaius', 'Lucius'] },
  { nomen: 'Statilius', cognomina: ['Taurus', 'Corvinus'], patrician: false, faction: 'optimates', prestige: 50, wealth: 800_000, praenomina: ['Titus', 'Sisenna'] },
  { nomen: 'Aemilius', cognomina: ['Lepidus', 'Paullus', 'Iuncus'], patrician: true, faction: 'optimates', prestige: 65, wealth: 600_000, praenomina: ['Marcus', 'Lucius'] },
];
// The senatorial aristocracy of the late Empire (from AD 200): new families risen through the
// emperors' service beside a few old names, mostly Italian and African, very rich, and in time
// Christian. The individuals generated from them are fictional.
export const LATE_GENTES: GensDef[] = [
  { nomen: 'Anicius', cognomina: ['Faustus', 'Paulinus', 'Iulianus', 'Probus'], patrician: true, faction: 'optimates', prestige: 90, wealth: 2_000_000, praenomina: ['Sextus', 'Quintus', 'Marcus'] },
  { nomen: 'Ceionius', cognomina: ['Rufius Albinus', 'Volusianus', 'Iulianus'], patrician: true, faction: 'optimates', prestige: 85, wealth: 1_500_000, praenomina: ['Gaius', 'Marcus', 'Lucius'] },
  { nomen: 'Valerius', cognomina: ['Maximus', 'Messalla', 'Proculus'], patrician: true, faction: 'optimates', prestige: 80, wealth: 1_200_000, praenomina: ['Marcus', 'Lucius', 'Publius'] },
  { nomen: 'Acilius', cognomina: ['Glabrio', 'Severus', 'Aviola'], patrician: true, faction: 'optimates', prestige: 80, wealth: 1_000_000, praenomina: ['Manius', 'Marcus', 'Gaius'] },
  { nomen: 'Nummius', cognomina: ['Albinus', 'Tuscus', 'Secundus'], patrician: true, faction: 'optimates', prestige: 75, wealth: 1_100_000, praenomina: ['Marcus', 'Gaius', 'Lucius'] },
  { nomen: 'Petronius', cognomina: ['Probianus', 'Annianus', 'Maximus'], patrician: true, faction: 'moderates', prestige: 75, wealth: 1_300_000, praenomina: ['Sextus', 'Gaius', 'Publius'] },
  { nomen: 'Caesonius', cognomina: ['Bassus', 'Ovinius'], patrician: false, faction: 'optimates', prestige: 65, wealth: 800_000, praenomina: ['Lucius', 'Gaius', 'Marcus'] },
  { nomen: 'Vettius', cognomina: ['Rufinus', 'Praetextatus', 'Cossinius'], patrician: true, faction: 'optimates', prestige: 70, wealth: 900_000, praenomina: ['Gaius', 'Lucius', 'Marcus'] },
  { nomen: 'Junius', cognomina: ['Bassus', 'Tiberianus', 'Silanus'], patrician: false, faction: 'moderates', prestige: 65, wealth: 900_000, praenomina: ['Lucius', 'Gaius', 'Marcus'] },
  { nomen: 'Pompeius', cognomina: ['Probus', 'Falco', 'Faustinus'], patrician: false, faction: 'moderates', prestige: 60, wealth: 700_000, praenomina: ['Quintus', 'Sextus', 'Gnaeus'] },
  { nomen: 'Virius', cognomina: ['Lupus', 'Nicomachus', 'Orfitus'], patrician: false, faction: 'optimates', prestige: 60, wealth: 700_000, praenomina: ['Lucius', 'Gaius', 'Quintus'] },
  { nomen: 'Claudius', cognomina: ['Mamertinus', 'Pompeianus', 'Aurelius'], patrician: true, faction: 'optimates', prestige: 70, wealth: 800_000, praenomina: ['Tiberius', 'Gaius', 'Appius'] },
  { nomen: 'Egnatius', cognomina: ['Lollianus', 'Victor', 'Proculus'], patrician: false, faction: 'moderates', prestige: 60, wealth: 600_000, praenomina: ['Quintus', 'Lucius', 'Marcus'] },
  { nomen: 'Postumius', cognomina: ['Lampadius', 'Titianus', 'Rufius'], patrician: false, faction: 'moderates', prestige: 55, wealth: 600_000, praenomina: ['Titus', 'Aulus', 'Lucius'] },
  { nomen: 'Fabius', cognomina: ['Titianus', 'Cilo', 'Paulinus'], patrician: true, faction: 'optimates', prestige: 70, wealth: 700_000, praenomina: ['Quintus', 'Marcus', 'Lucius'] },
  { nomen: 'Turcius', cognomina: ['Apronianus', 'Secundus'], patrician: false, faction: 'optimates', prestige: 55, wealth: 600_000, praenomina: ['Lucius', 'Gaius'] },
  { nomen: 'Furius', cognomina: ['Placidus', 'Octavianus', 'Maecius'], patrician: false, faction: 'moderates', prestige: 50, wealth: 500_000, praenomina: ['Marcus', 'Lucius', 'Publius'] },
  { nomen: 'Hedius', cognomina: ['Lollianus', 'Terentius', 'Rufus'], patrician: false, faction: 'moderates', prestige: 50, wealth: 500_000, praenomina: ['Quintus', 'Lucius', 'Marcus'] },
  { nomen: 'Aurelius', cognomina: ['Victor', 'Symmachus', 'Celsinus'], patrician: false, faction: 'moderates', prestige: 55, wealth: 600_000, praenomina: ['Marcus', 'Lucius', 'Gaius'] },
  { nomen: 'Flavius', cognomina: ['Ablabius', 'Philippus', 'Dalmatius'], patrician: false, faction: 'populares', prestige: 50, wealth: 700_000, praenomina: ['Titus', 'Lucius', 'Gaius'] },
  { nomen: 'Septimius', cognomina: ['Acindynus', 'Bassus', 'Geta'], patrician: false, faction: 'populares', prestige: 50, wealth: 600_000, praenomina: ['Lucius', 'Publius', 'Gaius'] },
  { nomen: 'Domitius', cognomina: ['Zenophilus', 'Latronianus', 'Alexander'], patrician: false, faction: 'populares', prestige: 45, wealth: 500_000, praenomina: ['Lucius', 'Gnaeus', 'Marcus'] },
  { nomen: 'Iulius', cognomina: ['Festus', 'Cassianus', 'Priscus'], patrician: false, faction: 'populares', prestige: 45, wealth: 400_000, praenomina: ['Gaius', 'Lucius', 'Sextus'] },
  { nomen: 'Maecius', cognomina: ['Gracchus', 'Faltonius', 'Quintianus'], patrician: false, faction: 'populares', prestige: 40, wealth: 400_000, praenomina: ['Marcus', 'Quintus', 'Lucius'] },
  { nomen: 'Ovinius', cognomina: ['Gallicanus', 'Paternus'], patrician: false, faction: 'moderates', prestige: 50, wealth: 500_000, praenomina: ['Lucius', 'Gaius', 'Marcus'] },
  { nomen: 'Amnius', cognomina: ['Manius Caesonius', 'Paulinus'], patrician: false, faction: 'moderates', prestige: 50, wealth: 500_000, praenomina: ['Marcus', 'Sextus', 'Lucius'] },
  { nomen: 'Locrius', cognomina: ['Verinus', 'Felix'], patrician: false, faction: 'populares', prestige: 40, wealth: 300_000, praenomina: ['Lucius', 'Gaius'] },
  { nomen: 'Publilius', cognomina: ['Optatianus', 'Caeionius'], patrician: false, faction: 'populares', prestige: 40, wealth: 300_000, praenomina: ['Publius', 'Lucius'] },
  { nomen: 'Proculeius', cognomina: ['Rufinus', 'Gallus'], patrician: false, faction: 'moderates', prestige: 45, wealth: 400_000, praenomina: ['Gaius', 'Marcus'] },
];

/** the houses of Rome in a given year */
export const gentesFor = (year: number): GensDef[] => (year >= 200 ? LATE_GENTES : year >= 14 ? EARLY_IMPERIAL_GENTES : GENTES);
/** a house's definition, in either age */
export const gensOf = (nomen: string, year?: number): GensDef | undefined => (year !== undefined ? gentesFor(year).find((x) => x.nomen === nomen) : undefined) ?? GENTES.find((x) => x.nomen === nomen) ?? EARLY_IMPERIAL_GENTES.find((x) => x.nomen === nomen) ?? LATE_GENTES.find((x) => x.nomen === nomen);


/** Nomina offered to the player for a new house when not picking an existing gens. */
export const PLAYER_NOMINA = [
  'Tullius', 'Vipsanius', 'Plautius', 'Vibius', 'Herennius', 'Vettius', 'Coelius', 'Gavius',
  'Lucilius', 'Seius', 'Volumnius', 'Rubrius', 'Titinius', 'Sestius', 'Aufidius', 'Minucius',
];

export const COGNOMINA_NEW = [
  'Rufus', 'Niger', 'Longus', 'Paetus', 'Varus', 'Naso', 'Balbus', 'Celer', 'Sabinus',
  'Barbatus', 'Crispus', 'Severus', 'Gallus', 'Macer', 'Strabo', 'Lentulus', 'Pulcher',
];

/** One word of a nomen made feminine: Cornelius → Cornelia, Fabius → Fabia, Perperna stays Perperna. */
const feminine = (w: string): string => (w.endsWith('ius') ? w.slice(0, -3) + 'ia' : w.endsWith('us') ? w.slice(0, -2) + 'a' : w.endsWith('a') ? w : w + 'a');
/** A daughter takes her father's nomen in the feminine; every word of a double nomen changes, so the daughter of an
 *  Aurelius Valerius is Aurelia Valeria. */
export function femaleName(nomen: string): string {
  return nomen.split(' ').map((w) => (w ? feminine(w) : w)).join(' ');
}
