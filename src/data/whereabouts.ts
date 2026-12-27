// Where history's named men were when they were not in Rome (round 537): the wars, provinces and exiles of the famous
// men of data/contemporaries.ts, by month. engine/presence.ts reads this beside what the game itself knows (its own
// governors, generals and exiles) and beside the emperors' journeys (data/itinera.ts), and answers one question: could
// this man be standing in front of you in Rome this month?
//
// Only absences the sources date are here, and a man is left in Rome for a month they leave open. A row stands for the
// history: a man who holds an office of the city in the game that keeps him there is in Rome, unless the row is marked
// `duty` (the absence was his office's own work: Flaminius, consul, at Trasimene).
//
// - 218-201 BC: Livy 21-30 (Scipio's father sails for the Rhone in the summer of 218 and goes on to Spain; Fabius
//   shadows Hannibal as dictator from the summer of 217; Marcellus at Nola from 216 and before Syracuse 214-211).
// - 139-132 BC: Appian, Iberica 70-98 (Caepio; Tiberius Gracchus as Mancinus' quaestor; Aemilianus before Numantia).
// - 90-71 BC: Appian, Civil Wars 1.40-121; Plutarch, Sulla, Sertorius and Pompey.
// - 67-44 BC: Plutarch, Pompey 25-43; Sallust, Catiline 32, 56-61 (Catiline leaves on the night of 8 November 63 and is
//   declared an enemy; Antonius marches against him); Caesar's own commentaries; Cicero, Letters to Atticus 5-7.
// - AD 4-71: Tacitus, Annals and Histories; Josephus, Jewish War 3-7; Suetonius, Galba, Otho, Vitellius, Vespasian.
// - Later: Pliny, Letters 10; Zosimus 1.23-24; Lactantius, Deaths of the Persecutors.

/** [from year, from month, to year, to month (its last month away), where] (months 0 January to 11 December) */
export interface Absence { from: [number, number]; to: [number, number]; at: string; /** his office's own work */ duty?: boolean; /** in arms against the state */ foe?: boolean }
const a = (fy: number, fm: number, ty: number, tm: number, at: string, o: { duty?: boolean; foe?: boolean } = {}): Absence => ({ from: [fy, fm], to: [ty, tm], at, ...o });
const DUTY = { duty: true };

const POMPEY: Absence[] = [
  a(-82, 10, -80, 11, 'in Sicily and Africa'), a(-77, 6, -71, 5, 'in Spain, against Sertorius'), a(-67, 2, -62, 11, 'in the East with his army'),
  a(-49, 0, -48, 11, 'in the East, at war with Caesar', { duty: true, foe: false }),
];

/** The men who crossed the sea with Pompey in January and March of 49 BC and are known here by their names alone. The
 *  consuls of the year sailed from Brundisium; Domitius Ahenobarbus held Corfinium, then Massilia, and fell at Pharsalus;
 *  Scipio brought the legions of Syria, and after Pharsalus had the command in Africa (Caesar, Civil War 1.6-38, 3.4,
 *  3.31-38, 3.83, 3.99-104; African War 96). Only while that war is this game's (engine/presence.ts). */
export const WITH_POMPEY: Record<string, Absence> = {
  'Quintus|Caecilius|Metellus Pius Scipio': a(-49, 0, -46, 3, 'with the armies against Caesar', DUTY),
  'Lucius|Domitius|Ahenobarbus': a(-49, 0, -48, 7, 'with the armies against Caesar', DUTY),
  'Lucius|Cornelius|Lentulus Crus': a(-49, 1, -48, 8, 'with Pompey in Greece', DUTY),
  'Gaius|Claudius|Marcellus': a(-49, 1, -48, 7, 'with Pompey in Greece', DUTY),
  'Publius|Cornelius|Lentulus Spinther': a(-49, 0, -48, 9, 'with Pompey in Greece', DUTY),
};

export const WHEREABOUTS: Record<string, Absence[]> = {
  // the war with Hannibal
  scipio_p: [a(-218, 5, -217, 2, 'in the north with his army', DUTY), a(-217, 3, -211, 11, 'in Spain with the legions', DUTY)],
  longus: [a(-218, 5, -217, 0, 'with the consular army', DUTY)],
  flaminius: [a(-217, 1, -217, 11, 'with the consular army in the north', DUTY)],
  fabius: [a(-217, 6, -217, 10, 'with the army, on the heights above Hannibal', DUTY)],
  paullus: [a(-216, 6, -216, 11, 'with the army in Apulia', DUTY)],
  varro: [a(-216, 6, -216, 8, 'with the army in Apulia', DUTY)],
  marcellus: [a(-216, 7, -216, 10, 'with the army at Nola', DUTY), a(-214, 8, -211, 8, 'in Sicily, before Syracuse', DUTY)],
  africanus: [a(-218, 5, -218, 11, 'in the north with his father\'s army'), a(-210, 8, -206, 10, 'in Spain with the legions'), a(-205, 4, -201, 8, 'in Sicily and Africa with the legions', DUTY)],
  flamininus: [a(-198, 4, -194, 6, 'in Greece with the legions', DUTY)], // Livy 32.9, 34.52
  // Numantia
  caepio_140: [a(-140, 5, -139, 11, 'in Further Spain')],
  aemilianus: [a(-134, 2, -132, 3, 'before Numantia', DUTY)],
  tiberius: [a(-137, 3, -137, 11, 'in Spain with the consul Mancinus', DUTY)],
  gaius_g: [a(-134, 4, -133, 7, 'before Numantia with Aemilianus'), a(-126, 2, -124, 3, 'in Sardinia, quaestor there', DUTY)],
  // the Social War to Sertorius
  strabo: [a(-90, 2, -88, 11, 'in Picenum with his army', DUTY)],
  sulla: [a(-90, 2, -89, 9, 'with the army in Campania and Samnium'), a(-87, 1, -83, 2, 'in the East, against Mithridates')],
  sertorius: [a(-82, 0, -72, 11, 'in Spain, in arms against the Senate', { foe: true })],
  pompey: POMPEY,
  // Catiline to the Ides
  pompey_m: POMPEY,
  cicero_y: [a(-79, 3, -77, 5, 'in Greece and Asia, at his studies'), a(-75, 0, -75, 11, 'in Sicily, quaestor at Lilybaeum', DUTY), a(-58, 2, -57, 7, 'in exile in Macedonia'), a(-51, 4, -49, 0, 'governing Cilicia'), a(-49, 5, -48, 9, 'with Pompey in Greece')],
  cicero: [a(-58, 2, -57, 7, 'in exile in Macedonia'), a(-51, 4, -49, 0, 'governing Cilicia'), a(-49, 5, -48, 9, 'with Pompey in Greece')],
  catiline: [a(-63, 10, -62, 11, 'in Etruria, in arms against the state', { duty: true, foe: true })],
  hybrida: [a(-63, 11, -60, 11, 'in Etruria with the army, and then in Macedonia', DUTY)],
  caesar: [a(-61, 2, -60, 4, 'governing Further Spain'), a(-58, 2, -50, 11, 'in Gaul with his legions'), a(-49, 4, -49, 10, 'at war in Spain and before Massilia', DUTY), a(-48, 0, -47, 7, 'at war in Greece, Egypt and Asia', DUTY),
    a(-47, 11, -46, 5, 'at war in Africa', DUTY), a(-46, 10, -45, 8, 'at war in Spain', DUTY)],
  crassus: [a(-55, 10, -53, 11, 'in Syria, against the Parthians', DUTY)],
  cato: [a(-58, 3, -56, 9, 'in Cyprus, for the treasury'), a(-49, 0, -46, 11, 'with the armies against Caesar')],
  clodius: [a(-61, 6, -60, 4, 'in Sicily, quaestor there', DUTY)],
  bibulus: [a(-51, 6, -50, 11, 'governing Syria'), a(-49, 2, -48, 11, 'with Pompey\'s fleet')],
  brutus: [a(-46, 3, -45, 2, 'governing Cisalpine Gaul'), a(-44, 8, -42, 11, 'in the East, raising an army')],
  antony: [a(-57, 0, -55, 11, 'in Syria and Egypt, with Gabinius'), a(-54, 0, -53, 8, 'in Gaul with Caesar'), a(-42, 6, -41, 11, 'in the East'), a(-39, 9, -30, 11, 'in the East, with Cleopatra')],
  octavian: [a(-45, 9, -44, 2, 'at Apollonia, at his studies'), a(-31, 2, -30, 6, 'in the East, at war with Antony', DUTY), a(-30, 7, -29, 6, 'in the East, settling Egypt and Asia', DUTY), a(-27, 6, -24, 4, 'in Gaul and Spain', DUTY), a(-16, 5, -13, 5, 'in Gaul', DUTY)],
  agrippa: [a(-16, 6, -13, 5, 'in the East')],
  // the first Caesars
  tiberius_c: [a(5, 2, 9, 9, 'with the armies in Germany and Pannonia'), a(10, 3, 12, 8, 'with the armies on the Rhine')],
  germanicus: [a(7, 6, 9, 8, 'with the armies in Pannonia', DUTY), a(13, 2, 17, 3, 'with the armies on the Rhine'), a(17, 9, 19, 11, 'in the East', DUTY)],
  claudius_e: [a(43, 6, 43, 11, 'in Britain and on the road from it', DUTY)],
  seneca: [a(41, 9, 49, 1, 'in exile in Corsica')],
  corbulo: [a(47, 0, 47, 11, 'on the lower Rhine with his legions'), a(55, 0, 67, 11, 'in the East with his legions')],
  // the year of the four emperors
  vespasian: [a(67, 0, 70, 8, 'in the East with his legions', DUTY)],
  galba: [a(60, 0, 68, 8, 'in Spain')],
  titus: [a(67, 0, 71, 4, 'in Judaea with his legion', DUTY)],
  vitellius: [a(68, 10, 69, 5, 'with the legions of the Rhine', DUTY)],
  otho: [a(58, 6, 68, 8, 'governing Lusitania')],
  verginius: [a(66, 0, 68, 8, 'in Upper Germany with his legions')],
  mucianus: [a(67, 0, 69, 11, 'governing Syria')],
  // Trajan to Severus
  trajan_f: [a(89, 0, 90, 8, 'in Spain with his legion'), a(96, 9, 99, 8, 'with the legions on the Rhine and the Danube', DUTY)],
  pliny: [a(110, 8, 113, 11, 'governing Bithynia')],
  tacitus: [a(112, 6, 113, 5, 'governing Asia')],
  hadrian: [a(118, 0, 118, 5, 'on the Danube, on his way from Syria', DUTY)],
  severus: [a(191, 0, 193, 4, 'governing Pannonia'), a(193, 7, 196, 9, 'at war in the East', DUTY), a(196, 11, 197, 4, 'at war in Gaul', DUTY)],
  // Decius to Constantine
  etruscus: [a(250, 3, 251, 11, 'on the Danube with the army')],
  gallus: [a(250, 0, 251, 7, 'governing Moesia', DUTY)],
  gallienus: [a(254, 0, 260, 11, 'with the armies on the Rhine and the Danube', DUTY)],
  cyprian: [a(248, 0, 258, 11, 'at Carthage')],
  probus: [a(276, 5, 281, 9, 'with the armies on the frontiers', DUTY)],
  carus: [a(282, 8, 283, 11, 'on the Danube and in the East', DUTY)],
  lactantius: [a(290, 0, 325, 11, 'at Nicomedia and in Gaul')],
  hosius: [a(295, 0, 359, 11, 'at the court of Constantine, or at Corduba')],
  eusebius: [a(290, 0, 339, 11, 'at Caesarea in Palestine')],
  arius: [a(300, 0, 336, 11, 'at Alexandria and in the East')],
  constantine_y: [a(293, 0, 305, 6, 'at Nicomedia, at the court of Diocletian'), a(305, 7, 312, 8, 'in Britain and Gaul')],
};

/** The months an emperor who had left Rome came back to it: Diocletian for his twenty years, in November and December 303
 *  (Lactantius, Deaths of the Persecutors 17); Constantine from the Milvian Bridge, 28 October 312, to the turn of the
 *  year, and for his ten and his twenty years, in the summers of 315 and 326; Constantius II from 28 April to 29 May 357
 *  (Ammianus 16.10). */
export const ROMAN_VISITS: Record<string, [[number, number], [number, number]][]> = {
  diocletian: [[[303, 10], [303, 11]]], diocletian_r: [[[303, 10], [303, 11]]],
  constantine: [[[312, 9], [313, 0]], [[315, 6], [315, 8]], [[326, 6], [326, 8]]], constantine_y: [[[312, 9], [313, 0]], [[315, 6], [315, 8]], [[326, 6], [326, 8]]],
  constantius_ii: [[[357, 3], [357, 4]]],
  // Honorius for his sixth consulship, in the winter of 407 to 408, and in 416 (Zosimus 5.29-31; Prosper); Valentinian III from
  // his crowning on 23 October 425 to the next year, in 440, and from February 450 to the end, dead there on 16 March 455 (his laws, and Prosper)
  honorius: [[[404, 0], [404, 6]], [[407, 10], [408, 4]], [[416, 4], [416, 7]]],
  valentinian_iii: [[[425, 9], [426, 2]], [[440, 0], [440, 2]], [[450, 1], [455, 2]]],
};
