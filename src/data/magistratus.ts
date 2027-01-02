// The praetors, aediles, tribunes of the plebs and quaestors whom the books name, for the years in which the two best known
// starts begin (R901): 218 to 212 BC and 63 to 61 BC. The consuls are data/fasti.ts, the censors data/historyLock.ts.
// Livy 21.17.7, 21.26.2, 21.49.6, 21.59.10, 21.63.3 (218); 22.9.11, 22.10.10, 22.25.3, 22.33.8 (217); 22.34.3, 22.35.5,
// 23.21.6, 23.30.16 (216); 23.24.4 (215); 24.9.4, 24.43.6-8 (214); 24.43.2, 24.43.6, 25.2.6 (213); 25.2.5, 25.3.13 (212);
// and T. R. S. Broughton, The Magistrates of the Roman Republic II (1952), for 63, 62 and 61 BC.
// An entry is 'Praenomen|Nomen|Cognomen', with '@' and the year of birth where a man was not of the usual age, and '!' before
// a plebeian who bears the name of a patrician house. A seat that no book gives is filled by the game: nobody here is a guess.

export type MagOffice = 'praetor' | 'aedile' | 'tribune_plebs' | 'quaestor';
export const MAGISTRATUS: Record<number, Partial<Record<MagOffice, string[]>>> = {
  [-218]: {
    praetor: ['Marcus|Aemilius|Lepidus', 'Gaius|Atilius|Serranus', 'Lucius|Manlius|Vulso', 'Gaius|Terentius|Varro'],
    tribune_plebs: ['!Quintus|Claudius|'],
    quaestor: ['Gaius|Fulvius|', 'Lucius|Lucretius|'],
  },
  [-217]: {
    praetor: ['Marcus|Aemilius|Regillus', 'Marcus|Pomponius|Matho@-272', 'Titus|Otacilius|Crassus', 'Aulus|Cornelius|Mammula'],
    tribune_plebs: ['Marcus|Metilius|'],
  },
  [-216]: {
    praetor: ['Marcus|Claudius|Marcellus', 'Publius|Furius|Philus@-264', 'Lucius|Postumius|Albinus@-273', 'Manius|Pomponius|Matho@-274'],
    aedile: ['Gaius|Laetorius|', 'Tiberius|Sempronius|Gracchus', 'Marcus|Aurelius|Cotta'],
    tribune_plebs: ['Quintus|Baebius|Herennius', 'Lucius|Scribonius|Libo', '!Marcus|Minucius|'],
  },
  [-215]: { praetor: ['Appius|Claudius|Pulcher', 'Quintus|Fulvius|Flaccus@-270', 'Quintus|Mucius|Scaevola', 'Marcus|Valerius|Laevinus'] },
  [-214]: {
    praetor: ['Quintus|Fulvius|Flaccus@-270', 'Titus|Otacilius|Crassus', 'Publius|Cornelius|Lentulus'],
    aedile: ['Publius|Sempronius|Tuditanus', 'Gnaeus|Fulvius|Centumalus'],
  },
  [-213]: {
    praetor: ['Publius|Sempronius|Tuditanus', 'Gnaeus|Fulvius|Centumalus', 'Marcus|Aemilius|Lepidus'],
    aedile: ['Publius|Cornelius|Scipio', 'Marcus|Cornelius|Cethegus'],
    tribune_plebs: ['Lucius|Caecilius|Metellus'],
  },
  [-212]: {
    praetor: ['Gnaeus|Fulvius|Flaccus', 'Gaius|Claudius|Nero', 'Marcus|Junius|Silanus', 'Publius|Cornelius|Sulla'],
    tribune_plebs: ['Spurius|Carvilius|', 'Lucius|Carvilius|'],
  },
  [-63]: {
    praetor: ['Gaius|Cosconius|', 'Publius|Cornelius|Lentulus Sura@-114', 'Quintus|Caecilius|Metellus Celer@-103', 'Gaius|Pomptinus|', 'Quintus|Pompeius|Rufus', 'Lucius|Roscius|Otho', 'Gaius|Sulpicius|', 'Lucius|Valerius|Flaccus'],
    aedile: ['Publius|Cornelius|Lentulus Spinther@-101'],
    tribune_plebs: ['Titus|Ampius|Balbus', 'Lucius|Caecilius|Rufus', 'Titus|Labienus|', '!Publius|Servilius|Rullus'],
    quaestor: ['Publius|Sestius|', 'Titus|Fadius|Gallus', 'Sextus|Atilius|Serranus Gavianus', 'Publius|Vatinius|'],
  },
  [-62]: {
    praetor: ['Gaius|Julius|Caesar', 'Marcus|Calpurnius|Bibulus', 'Lucius|Marcius|Philippus', 'Marcus|Valerius|Messalla Rufus', 'Quintus|Tullius|Cicero', 'Gaius|Vergilius|Balbus'],
    tribune_plebs: ['Marcus|Porcius|Cato', 'Quintus|Caecilius|Metellus Nepos@-100', 'Lucius|Calpurnius|Bestia', 'Lucius|Marius|', 'Quintus|Minucius|Thermus'],
    quaestor: ['Marcus|Nonius|Sufenas'],
  },
  [-61]: {
    praetor: ['Lucius|Calpurnius|Piso Caesoninus', 'Aulus|Gabinius|', 'Gaius|Octavius|'],
    aedile: ['Lucius|Domitius|Ahenobarbus'],
    tribune_plebs: ['Marcus|Aufidius|Lurco', 'Gaius|Caecilius|Cornutus', 'Quintus|Fufius|Calenus'],
    quaestor: ['Publius|Clodius|Pulcher', 'Marcus|Curtius|'],
  },
};
/** What a man had held before the year he stands here for. */
export const BEFORE: Record<string, [string, number][]> = {
  'Publius|Cornelius|Lentulus Sura': [['quaestor', -81], ['praetor', -74], ['consul', -71]], // and put out of the Senate in 70: he began again
  'Lucius|Postumius|Albinus': [['consul', -234], ['praetor', -233], ['consul', -229]],
  'Marcus|Pomponius|Matho': [['praetor', -234], ['consul', -231]], 'Manius|Pomponius|Matho': [['praetor', -236], ['consul', -233]], 'Publius|Furius|Philus': [['praetor', -226], ['consul', -223]],
  'Quintus|Fulvius|Flaccus': [['consul', -237], ['censor', -231], ['consul', -224]],
};
