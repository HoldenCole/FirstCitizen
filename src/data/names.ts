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

export const FEMALE_ORDINALS = ['Maior', 'Minor', 'Tertia', 'Quarta', 'Quinta'];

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
  { nomen: 'Claudius', cognomina: ['Pulcher', 'Nero', 'Marcellus'], patrician: true, faction: 'optimates', prestige: 85, wealth: 800_000, praenomina: ['Appius', 'Gaius', 'Tiberius'] },
  { nomen: 'Aemilius', cognomina: ['Paullus', 'Lepidus', 'Scaurus'], patrician: true, faction: 'optimates', prestige: 80, wealth: 700_000, praenomina: ['Marcus', 'Lucius', 'Mamercus'] },
  { nomen: 'Fabius', cognomina: ['Maximus', 'Buteo', 'Labeo'], patrician: true, faction: 'optimates', prestige: 80, wealth: 600_000, praenomina: ['Quintus', 'Marcus'] },
  { nomen: 'Valerius', cognomina: ['Flaccus', 'Messalla', 'Laevinus'], patrician: true, faction: 'moderates', prestige: 75, wealth: 600_000, praenomina: ['Marcus', 'Lucius', 'Publius'] },
  { nomen: 'Julius', cognomina: ['Caesar', 'Iullus'], patrician: true, faction: 'populares', prestige: 55, wealth: 150_000, praenomina: ['Gaius', 'Lucius', 'Sextus'] },
  { nomen: 'Sulpicius', cognomina: ['Galba', 'Rufus'], patrician: true, faction: 'moderates', prestige: 65, wealth: 400_000, praenomina: ['Servius', 'Publius'] },
  { nomen: 'Postumius', cognomina: ['Albinus'], patrician: true, faction: 'optimates', prestige: 60, wealth: 350_000, praenomina: ['Aulus', 'Spurius', 'Lucius'] },
  { nomen: 'Manlius', cognomina: ['Torquatus', 'Vulso'], patrician: true, faction: 'optimates', prestige: 60, wealth: 300_000, praenomina: ['Titus', 'Aulus', 'Lucius'] },
  { nomen: 'Servilius', cognomina: ['Caepio', 'Vatia', 'Casca'], patrician: true, faction: 'optimates', prestige: 65, wealth: 700_000, praenomina: ['Quintus', 'Gnaeus', 'Publius'] },
  { nomen: 'Sergius', cognomina: ['Silus', 'Catilina'], patrician: true, faction: 'populares', prestige: 40, wealth: 120_000, praenomina: ['Lucius', 'Marcus'] },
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
  { nomen: 'Cassius', cognomina: ['Longinus', 'Ravilla'], patrician: false, faction: 'populares', prestige: 45, wealth: 300_000, praenomina: ['Lucius', 'Gaius', 'Quintus'] },
  { nomen: 'Livius', cognomina: ['Drusus', 'Salinator'], patrician: false, faction: 'moderates', prestige: 45, wealth: 500_000, praenomina: ['Marcus', 'Gaius'] },
  { nomen: 'Octavius', cognomina: ['Rufus', 'Ruso'], patrician: false, faction: 'optimates', prestige: 35, wealth: 300_000, praenomina: ['Gnaeus', 'Gaius', 'Marcus'] },
  { nomen: 'Pompeius', cognomina: ['Rufus', 'Strabo'], patrician: false, faction: 'moderates', prestige: 25, wealth: 500_000, praenomina: ['Quintus', 'Gnaeus', 'Sextus'] },
  { nomen: 'Opimius', cognomina: [], patrician: false, faction: 'optimates', prestige: 30, wealth: 200_000, praenomina: ['Lucius', 'Quintus'] },
  { nomen: 'Antonius', cognomina: ['Hybrida', 'Creticus'], patrician: false, faction: 'populares', prestige: 25, wealth: 250_000, praenomina: ['Marcus', 'Gaius', 'Lucius'] },
  { nomen: 'Aurelius', cognomina: ['Cotta', 'Orestes', 'Scaurus'], patrician: false, faction: 'moderates', prestige: 50, wealth: 450_000, praenomina: ['Lucius', 'Gaius', 'Marcus'] },
  { nomen: 'Lutatius', cognomina: ['Catulus', 'Cerco'], patrician: false, faction: 'optimates', prestige: 45, wealth: 500_000, praenomina: ['Quintus', 'Gaius'] },
  { nomen: 'Papirius', cognomina: ['Carbo', 'Cursor'], patrician: false, faction: 'populares', prestige: 40, wealth: 250_000, praenomina: ['Gaius', 'Gnaeus', 'Marcus'] },
  { nomen: 'Popillius', cognomina: ['Laenas'], patrician: false, faction: 'optimates', prestige: 40, wealth: 300_000, praenomina: ['Publius', 'Marcus', 'Gaius'] },
  { nomen: 'Appuleius', cognomina: ['Saturninus'], patrician: false, faction: 'populares', prestige: 15, wealth: 150_000, praenomina: ['Lucius', 'Gaius'] },
  { nomen: 'Hortensius', cognomina: ['Hortalus'], patrician: false, faction: 'optimates', prestige: 30, wealth: 400_000, praenomina: ['Quintus', 'Lucius'] },
  { nomen: 'Didius', cognomina: [], patrician: false, faction: 'moderates', prestige: 20, wealth: 200_000, praenomina: ['Titus', 'Gaius'] },
  { nomen: 'Memmius', cognomina: ['Gemellus'], patrician: false, faction: 'populares', prestige: 20, wealth: 200_000, praenomina: ['Gaius', 'Lucius'] },
];

/** Nomina offered to the player for a new house when not picking an existing gens. */
export const PLAYER_NOMINA = [
  'Tullius', 'Vipsanius', 'Plautius', 'Vibius', 'Herennius', 'Vettius', 'Coelius', 'Gavius',
  'Lucilius', 'Seius', 'Volumnius', 'Rubrius', 'Titinius', 'Sestius', 'Aufidius', 'Minucius',
];

export const COGNOMINA_NEW = [
  'Rufus', 'Niger', 'Longus', 'Paetus', 'Varus', 'Naso', 'Balbus', 'Celer', 'Sabinus',
  'Barbatus', 'Crispus', 'Severus', 'Gallus', 'Macer', 'Strabo', 'Lentulus', 'Pulcher',
];

export function femaleName(nomen: string): string {
  return nomen.endsWith('ius') ? nomen.slice(0, -3) + 'ia' : nomen.endsWith('us') ? nomen.slice(0, -2) + 'a' : nomen + 'a';
}
