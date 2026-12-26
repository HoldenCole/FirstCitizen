export interface ProvinceDef {
  id: string;
  name: string;
  /** monthly plunder potential for a governor, denarii */
  wealth: number;
  /** base chance per year of war breaking out (in the Republic: under the emperors the wars come from data/limesRecord.ts,
   *  and the risk is that of a local incident, engine/tumultus.ts) */
  warRisk: number;
  enemies: string[];
  /** year this province becomes Roman (BC negative) */
  from: number;
  /** last year it is Roman, if it was given up (Dacia, c. AD 271) */
  to?: number;
  consular: boolean; // traditionally a consular (greater) command
  /** a theatre of war, not a governed province: it appears only while a war is fought there (Italy) */
  theatre?: boolean;
  /** the first year Rome's armies fight here, before the land is a province: active only while a war burns there (Asia in
   *  131 BC, engine/provstate.ts provinceActive) */
  armies?: number;
  /** map position (approximate centre) */
  lon: number;
  lat: number;
}

/** The years an enemy could rise, [first, last] inclusive (BC negative). */
type Span = [number, number];
/** When each enemy was a danger to Rome (BC negative): one span of years, or several where the sources give only those;
 *  enemies not listed are timeless.
 *
 *  Round 500 (consultant review 37, L1): from 27 BC the wars on the map come from the record of attested wars
 *  (data/limesRecord.ts), and no province rolls a war of its own (engine/military.ts yearlyWars). The Republican years
 *  below are as they were; the years after 27 BC are the years the sources give, the record's own, so that the peoples
 *  beyond a province (its map, the raids a power makes across a frontier, engine/foreign.ts raidTargets) are a danger in
 *  history's years and not in every year of five centuries. The great peoples of the late frontier keep their ages (the
 *  Goths, the Carpi, the Sarmatians and their kin, the Persians), for they raided in most years of them. The enemies once
 *  timeless have spans: Sardinia's hill bandits in the Republic's wars, in AD 6 and AD 19 (Dio 55.28.1; Tacitus, Annals
 *  2.85.4), Sicily's under Gallienus (Historia Augusta, Gallienus 4.9), the Gaetuli in the Republic and in AD 6 (Dio
 *  55.28.3–4), the Nabataean sheikhs and the Alexandrian mob only before the Principate (their trouble after it is a local
 *  incident, engine/tumultus.ts). */
const ENEMY_YEARS: Record<string, Span | Span[]> = {
  // Sicily's brigands after the slave wars, to the Principate, and the "kind of slave war" under Gallienus (Historia
  // Augusta, Gallienus 4.9)
  'Rebel slaves': [-140, -70], 'Sicilian brigands': [[-70, -28], [261, 261]],
  // the Sardinian hill peoples from the conquest (Livy 21.16, 23.32–41; Zonaras 8.18) to the Principate; the bandits who
  // overran the island in AD 6 (Dio 55.28.1) and those the freedmen were sent against in AD 19 (Tacitus, Annals 2.85.4)
  'Sardinian hill tribes': [[-238, -28], [6, 7], [19, 20]],
  // the Cantabrian and Asturian wars, 29–19 BC (Dio 51.20.5, 53.25–29, 54.5, 54.11; Florus 2.33)
  'the Celtiberians': [-200, -133], 'the Vaccaei': [-180, -133], 'Sertorius\' rebels': [-82, -72], 'the Cantabri': [-30, -19], 'the Astures': [-30, -19],
  // the Moors in Baetica, 171–173 and 177 (Historia Augusta, Marcus 21.1, Severus 2.3–4; ILS 1354a); the Franks at
  // Tarraco, about 260 (Aurelius Victor 33.3; Eutropius 9.8.2; Orosius 7.22.7–8)
  'the Lusitanians': [-200, -60], 'Moorish raiders': [[171, 173], [177, 177]], 'Frankish sea-raiders': [[260, 262]],
  // the Alamanni: Caracalla's war of 213 (Dio 78.13.4–6), 233–236 (Herodian 6.7, 7.2), Italy in 260 and 268 (Zosimus
  // 1.37; Epitome de Caesaribus 34.2), Lingones 298 (Eutropius 9.23), Julian's war 355–357 (Ammianus 16.12), 365–368
  // (Ammianus 27.1–2, 27.10) and the Lentienses in 378 (Ammianus 31.10); the Iuthungi in 260 (the Augsburg altar) and
  // in Italy, 270–271 (Dexippus, fragment 6)
  'the Ligurians': [-240, -14], 'Alpine tribes': [-150, -14],
  'the Alamanni': [[213, 213], [233, 236], [260, 260], [268, 268], [298, 298], [355, 357], [365, 368], [378, 378]], 'the Iuthungi': [[260, 260], [270, 271]],
  // the Costoboci, as far as Elatea in AD 170 (Pausanias 10.34.5); the Goths from the sack of Histria in 238 and the
  // Carpi from Menophilus' time to Galerius' (Historia Augusta, Maximus and Balbinus 16.3; Aurelius Victor 39.43)
  'the Scordisci': [-140, -15], 'the Dardani': [-150, -28], 'the Costoboci': [[170, 171]], 'the Goths': [238, 400], 'the Carpi': [238, 320],
  // the Thracian kings' risings, the last in AD 26 (Tacitus, Annals 4.46–51), until Thrace became a province in AD 46:
  // the Bessi under Vologaeses, 13–11 BC (Dio 54.34.5–7), the Odrusae in 21 (Annals 3.38–39), the hill forts in 26; the
  // Dacians from Burebista's raids (Strabo 7.3.11) to Trajan's conquest (Dio 68.14), in the years they crossed the
  // Danube under the emperors: AD 69 (Tacitus, Histories 3.46), Decebalus' war, 85–89 (Dio 67.6–7), and Trajan's
  // wars, 101–106; the Bastarnae from their defeat of Antonius Hybrida at Histria, 62 BC (Dio 38.10.3; 51.23–24), until
  // Probus settled 100,000 of them in Thrace, AD 280 (Historia Augusta, Probus 18.1)
  'the Thracians': [[-200, -28], [-13, -11], [21, 21], [26, 26]], 'the Dacians': [[-60, -28], [69, 69], [85, 89], [101, 106]], 'the Bastarnae': [-62, 280],
  // Tacfarinas' war, AD 17–24 (Tacitus, Annals 2.52–4.26); the Gaetuli in the Republic's wars and in AD 6 (Dio
  // 55.28.3–4); the Moors under Aedemon, 40–42 (Pliny, Natural History 5.11; Dio 60.9), at Hadrian's accession and in
  // 122 (Historia Augusta, Hadrian 5.2, 12.7), under Pius (Historia Augusta, Pius 5.4) and with Firmus, 372–375
  // (Ammianus 29.5); the Five Peoples in 259–260 (CIL VIII 2615) and against Maximian, 296–298 (Aurelius Victor 39.22)
  'Numidian raiders': [[-150, -46], [17, 24]], 'the Gaetuli': [[-146, -28], [6, 6]],
  'the Moorish tribes': [[-40, -28], [40, 42], [117, 118], [122, 122], [145, 147], [372, 375]], 'the Quinquegentanei': [[259, 260], [296, 298]],
  // Balbus' march to Garama, 20 BC (Pliny, Natural History 5.35–37), and Festus' war, AD 69–70 (Tacitus, Histories
  // 4.50); the Nasamones, AD 86 (Dio 67.4.6); Gildo, 397–398 (Claudian, On the War against Gildo)
  'the Garamantes': [[-20, -20], [69, 70]], 'the Nasamones': [[86, 86]], 'the rebels of Gildo': [[397, 398]],
  // Mithridates' wars end with his death in 63 BC (Appian, Mithridatic Wars 111); his son Pharnaces' war with Rome is its
  // own, 48–47 BC, ended at Zela (Alexandrian War 34–41, 65–77; Suetonius, Julius 35); the Goths and Boranoi at sea,
  // 256–257 (Zosimus 1.31–35), at Ephesus in 262 (Jordanes, Getica 107) and the Heruli in 267–268 (Zosimus 1.39, 1.42)
  'Pontic armies': [-89, -63], 'King Pharnaces’ armies': [-48, -47], 'Aristonicus’ rebels': [-133, -130], 'Cilician pirates': [-140, -67],
  'Gothic sea-raiders': [[256, 257], [262, 262], [267, 269]],
  // the Isaurians after Servilius Isauricus' war (Orosius 5.23.21–22), in AD 6 (Dio 55.28.3), under Lydius, 278–280
  // (Zosimus 1.69–70), at Seleucia, 353–354 (Ammianus 14.2), in 359 (Ammianus 19.13) and 368 (Ammianus 27.9.6–7); the
  // Cietae, AD 36 and 52 (Tacitus, Annals 6.41, 12.55); the Alans, AD 135 (Dio 69.15.1)
  'Isaurian brigands': [[-80, -28], [6, 6], [278, 280], [353, 354], [359, 359], [368, 368]], 'the Cietae hill tribes': [[36, 36], [52, 52]], 'the Alans': [[135, 135]],
  // the Germans across the Rhine in the years they crossed it or Rome crossed to them: Lollius' disaster, 16 BC (Dio
  // 54.20.4–6), Drusus' and Tiberius' wars, 12–7 BC and AD 4–5 (Dio 54.32–55.6; Velleius 2.104–107), Varus and
  // Germanicus, 9–16 (Tacitus, Annals 1–2), the Frisii in 28 (Annals 4.72–74), the Chatti and Chauci in 41, 47 and 50
  // (Dio 60.8.7; Annals 11.18–20, 12.27–28), Domitian's Chatti, 83–84 (Frontinus, Stratagems 1.1.8), and the Chatti
  // and Chauci under Marcus, 162 and 172–173 (Historia Augusta, Marcus 8.7, Didius Julianus 1.7–8); the Franks under
  // Probus, 276–278 (Zosimus 1.67–68), in 306–307 (Panegyrici Latini 6(7).10–11), under Constans, 341–342 (Libanius,
  // Orations 59.127–136) and Julian, 358 (Ammianus 17.8); the Bagaudae, 285–286 (Eutropius 9.20.3); Sacrovir in AD 21
  // (Annals 3.40–46) and Maternus' deserters, 186–187 (Herodian 1.10); the Saxons with the Franks against whom Carausius
  // was sent, 285–286 (Eutropius 9.21), and in 367–370 (Ammianus 27.8.5, 28.5.1–7)
  'the Arverni': [-125, -52], 'the Allobroges': [-125, -61], 'the Cimbri': [-113, -101],
  'the Germans across the Rhine': [[-58, -28], [-16, -16], [-12, -7], [4, 5], [9, 16], [28, 28], [41, 41], [47, 47], [50, 50], [83, 84], [162, 162], [172, 173]],
  'the Franks': [[276, 278], [306, 307], [341, 342], [358, 358]], 'the Bagaudae': [[285, 286]],
  'the rebels of Sacrovir': [[21, 21]], 'the brigands of Maternus': [[186, 187]],
  // the Parthians came into Syria only in the years the sources give (R465): after Carrhae, when Cassius held Antioch and
  // Pacorus and Osaces crossed the Euphrates while Bibulus sat behind its walls (52–50 BC: Dio 40.28–30; Cicero, Letters
  // to Atticus 5.18–21); to help Caecilius Bassus besieged in Apamea (45 BC: Dio 47.27.5; Cicero, Letters to Atticus
  // 14.9.3); with Pacorus and Quintus Labienus, until Ventidius beat them at the Cilician Gates, on Mount Amanus and at
  // Gindarus (41–38 BC: Dio 48.24–27, 48.39–41, 49.19–20; Plutarch, Antony 33–34); and in the Parthian wars of the
  // Empire fought from Syria: Corbulo's war for Armenia (AD 58–63: Tacitus, Annals 13.34–15.31; R500), Trajan's
  // (AD 114–117: Dio 68.17–33), Vologaeses IV's invasion under Marcus and Verus, when the governor of Syria was put to
  // flight (161–166: Historia Augusta, Marcus 8.6; Dio 71.2), Severus' second war (197–198: Dio 76.9–12) and
  // Caracalla's, ended at Nisibis under Macrinus (216–217: Dio 79.1, 79.26–27). Crassus' war is its own
  // (data/histwars.ts carrhae). The Jews rose in 66–75 (Josephus, Jewish War), in Egypt and Cyrene in 115–117
  // (Eusebius, Church History 4.2) and under Bar Kokhba, 132–135 (Dio 69.12–14); the Saracens against Diocletian, 290
  // (Panegyrici Latini 11(3).5.4), and under Queen Mavia, 377–378 (Sozomen 6.38).
  'Parthian raiders': [[-52, -50], [-45, -45], [-41, -38], [58, 63], [114, 117], [161, 166], [197, 198], [216, 217]],
  'Ituraean brigands': [-100, -28], 'Arab sheikhs': [[-64, -28]], 'Jewish rebels': [[66, 75], [115, 117], [132, 135]], 'the Persians': [226, 400], 'the Palmyrenes': [270, 273],
  'Saracen raiders': [[290, 290], [377, 378]],
  // Alexandria's mob in Caesar's war and after, to the Principate (Alexandrian War 1–33); the Ethiopians of Meroë, 25–22
  // BC (Strabo 17.1.54); the Bucoli, 172 (Dio 72.4); the Blemmyes with Coptos and Ptolemais, 279–280 (Historia Augusta,
  // Probus 17.2–3); Achilleus, 297–298 (Eutropius 9.22–23)
  'Alexandrian rioters': [[-48, -28]], 'the Ethiopians of Meroë': [[-25, -22]], 'the Blemmyes': [[279, 280]], 'the Bucoli': [[172, 172]], 'the rebels of Achilleus': [[297, 298]],
  // the Marcomanni and the Quadi against Domitian, 89 and 92–93 (Dio 67.7.1–2; Suetonius, Domitian 6.1), Marcus' wars,
  // 167–175 and 177–180 (Dio 72–73), and the Quadi under Constantius, 357–359 (Ammianus 16.10.20, 17.12), and
  // Valentinian, 374–375 (Ammianus 29.6, 30.5–6); the Iazyges, the Sarmatians and the Roxolani across the Danube from
  // the Flavians to the fourth century (Tacitus, Histories 1.79; Dio 72.16; Ammianus 17.12–13); the Vandals against
  // Aurelian, 270–271 (Dexippus, fragment 7)
  'the Marcomanni': [[89, 89], [167, 175], [177, 180]], 'the Iazyges': [50, 300], 'the Quadi': [[92, 93], [167, 175], [177, 180], [357, 359], [374, 375]],
  'the Sarmatians': [100, 400], 'the Vandals': [[270, 271]],
  // Britain: the invasion, 43–46 (Dio 60.19–23); the Iceni in 47 and with Boudica, 60–61 (Tacitus, Annals 12.31,
  // 14.29–39); Caratacus among the Silures, 48–54 (Annals 12.32–40), and Frontinus' war on them, 74–76 (Agricola 17.2);
  // Venutius' Brigantes, 69–73 (Histories 3.45), the northern risings at Hadrian's accession, 117–119 (Historia
  // Augusta, Hadrian 5.2), and Lollius Urbicus' war, 139–142 (Historia Augusta, Pius 5.4); the Ordovices, 77 (Agricola
  // 18); the Caledonians against Agricola, 82–83 (Agricola 25–38), Ulpius Marcellus, 182–184 (Dio 73.8), and Severus,
  // 208–211 (Dio 77.11–15); the Picts in 305–306 (Panegyrici Latini 6(7).7), 360 (Ammianus 20.1), 367–368 (Ammianus
  // 27.8), 382 (Gallic Chronicle of 452) and 398 (Claudian, On the Consulship of Stilicho 2.247–255); the Saxons with the
  // Franks in Carausius' day, 285–286, and in 367–370 (Ammianus 27.8.5, 28.5.1–7); Carausius and Allectus, 286–296
  // (Eutropius 9.21–22; Panegyrici Latini 8(5))
  'the Catuvellauni': [[43, 46]], 'the Brigantes': [[69, 73], [117, 119], [139, 142]], 'the Caledonians': [[82, 83], [182, 184], [208, 211]],
  'the Silures': [[48, 54], [74, 76]], 'the Iceni': [[47, 47], [60, 61]], 'the Ordovices': [[77, 77]],
  'the Picts': [[305, 306], [360, 360], [367, 368], [382, 382], [398, 398]], 'Saxon pirates': [[285, 286], [367, 370]],
  'Carausius’ rebel fleet': [[286, 290]], 'Allectus’ rebels': [[293, 296]],
  // the free Dacians against Antoninus' governors, 157–158 (Historia Augusta, Pius 5.4–5); the Roxolani from their
  // crossing of AD 69 (Tacitus, Histories 1.79) into the third century
  'the free Dacians': [[157, 158]], 'the Roxolani': [60, 300],
  // the great revolt of Pannonia and Dalmatia, AD 6–9 (Velleius 2.110–116; Dio 55.29–34, 56.11–17)
  'the Pannonians and Dalmatians': [[6, 9]],
};
/** An enemy's spans of years, one or several. */
const spansOf = (r: Span | Span[]): Span[] => (typeof r[0] === 'number' ? [r as Span] : (r as Span[]));
/** The enemies a province can face in a given year (none: it is at peace). */
export const enemiesFor = (p: ProvinceDef, year: number): string[] => p.enemies.filter((e) => { const r = ENEMY_YEARS[e]; return !r || spansOf(r).some(([a, b]) => year >= a && year <= b); });
/** Is the province Roman in this year? */
export const isRomanIn = (p: ProvinceDef, year: number): boolean => p.from <= year && (p.to === undefined || year <= p.to);

export const ROME_LONLAT: [number, number] = [12.5, 41.9];

export const PROVINCES: Record<string, ProvinceDef> = {
  sicilia: { id: 'sicilia', name: 'Sicilia', wealth: 9000, warRisk: 0.04, enemies: ['Rebel slaves', 'Sicilian brigands'], from: -241, consular: false, lon: 14.2, lat: 37.5 },
  sardinia: { id: 'sardinia', name: 'Sardinia et Corsica', wealth: 4000, warRisk: 0.06, enemies: ['Sardinian hill tribes'], from: -238, consular: false, lon: 9.0, lat: 40.4 },
  hispania_citerior: { id: 'hispania_citerior', name: 'Hispania Citerior', wealth: 8000, warRisk: 0.22, enemies: ['the Celtiberians', 'the Vaccaei', 'the Cantabri', 'the Astures', 'Moorish raiders', 'Frankish sea-raiders'], from: -197, consular: true, lon: -0.5, lat: 40.8 },
  hispania_ulterior: { id: 'hispania_ulterior', name: 'Hispania Ulterior', wealth: 9000, warRisk: 0.2, enemies: ['the Lusitanians', 'Moorish raiders'], from: -197, consular: false, lon: -5.6, lat: 37.6 },
  gallia_cisalpina: { id: 'gallia_cisalpina', name: 'Gallia Cisalpina', wealth: 7000, warRisk: 0.08, enemies: ['the Ligurians', 'Alpine tribes', 'the Alamanni', 'the Iuthungi', 'the Marcomanni'], from: -200, consular: true, lon: 10.2, lat: 45.2 },
  // From AD 6 Moesia stands between Macedonia and the Danube, and the Danube's peoples are Moesia's enemies (below).
  // Macedonia keeps the raids that reached it past Moesia: the Costoboci, who came as far as Elatea in AD 170
  // (Pausanias 10.34.5), and the Goths and Heruli who came by sea to Thessalonica and Athens in 267–268 (Zosimus 1.43;
  // Historia Augusta, Gallienus 13.8), the 'Gothic sea-raiders' of Asia's list.
  macedonia: { id: 'macedonia', name: 'Macedonia', wealth: 11000, warRisk: 0.18, enemies: ['the Scordisci', 'the Thracians', 'the Dardani', 'the Costoboci', 'Gothic sea-raiders'], from: -146, consular: true, lon: 22.5, lat: 40.9 },
  africa: { id: 'africa', name: 'Africa', wealth: 10000, warRisk: 0.08, enemies: ['Numidian raiders', 'the Gaetuli', 'the Moorish tribes', 'the Quinquegentanei', 'the Garamantes', 'the Nasamones', 'the rebels of Gildo'], from: -146, consular: false, lon: 9.7, lat: 35.8 },
  asia: { id: 'asia', name: 'Asia', wealth: 18000, warRisk: 0.1, enemies: ['Pontic armies', 'King Pharnaces’ armies', 'Aristonicus’ rebels', 'Cilician pirates', 'Gothic sea-raiders', 'Isaurian brigands'], armies: -131, from: -129, consular: true, lon: 28.4, lat: 38.6 },
  gallia_transalpina: { id: 'gallia_transalpina', name: 'Gallia Transalpina', wealth: 8000, warRisk: 0.2, enemies: ['the Arverni', 'the Allobroges', 'the Cimbri', 'the Germans across the Rhine', 'the Franks', 'the Alamanni', 'the Bagaudae', 'the rebels of Sacrovir', 'the brigands of Maternus', 'Saxon pirates'], from: -121, consular: true, lon: 4.6, lat: 43.9 },
  italia: { id: 'italia', name: 'Italia', wealth: 6000, warRisk: 0, enemies: [], from: -500, consular: true, theatre: true, lon: 15.2, lat: 41.2 },
  syria: { id: 'syria', name: 'Syria', wealth: 16000, warRisk: 0.12, enemies: ['Parthian raiders', 'Arab sheikhs', 'Ituraean brigands', 'Jewish rebels', 'the Persians', 'the Palmyrenes', 'Saracen raiders'], from: -64, consular: true, lon: 37.2, lat: 35.2 },
  aegyptus: { id: 'aegyptus', name: 'Aegyptus', wealth: 22000, warRisk: 0.04, enemies: ['Alexandrian rioters', 'the Blemmyes', 'the Bucoli', 'the Ethiopians of Meroë', 'Jewish rebels', 'the rebels of Achilleus'], from: -30, consular: false, lon: 30.8, lat: 30.2 },
  pannonia: { id: 'pannonia', name: 'Pannonia', wealth: 6000, warRisk: 0.15, enemies: ['the Marcomanni', 'the Iazyges', 'the Quadi', 'the Sarmatians', 'the Vandals'], from: 9, consular: true, lon: 18.2, lat: 46.4 },
  britannia: { id: 'britannia', name: 'Britannia', wealth: 7000, warRisk: 0.18, enemies: ['the Brigantes', 'the Caledonians', 'the Silures', 'the Iceni', 'the Picts', 'Saxon pirates', 'the Catuvellauni', 'the Ordovices', 'Carausius’ rebel fleet', 'Allectus’ rebels'], from: 43, consular: true, lon: -2.2, lat: 49.4 },
  dacia: { id: 'dacia', name: 'Dacia', wealth: 9000, warRisk: 0.14, enemies: ['the free Dacians', 'the Roxolani', 'the Costoboci'], from: 106, to: 271, consular: true, lon: 24.2, lat: 45.9 },
  cilicia: { id: 'cilicia', name: 'Cilicia', wealth: 9000, warRisk: 0.25, enemies: ['Cilician pirates', 'Isaurian brigands', 'the Persians', 'the Cietae hill tribes', 'the Alans'], from: -102, consular: false, lon: 34.6, lat: 37.0 },
  // Moesia, the lower Danube from the Drina to the Black Sea, a command of its own from AD 6, when A. Caecina Severus
  // governed it (Dio 55.29.3); the emperor's province, under a consular legate with two legions (Tacitus, Annals 4.5).
  // From AD 15 to 44 its legate, Poppaeus Sabinus and then Memmius Regulus, held Macedonia and Achaea besides (Tacitus,
  // Annals 1.80, 5.10, 6.39; Dio 60.24.1): the Danube command never lapsed, so the game keeps it whole, and those years
  // show in Macedonia's lot instead (engine/military.ts publicProvince). Domitian split it into Upper and Lower Moesia
  // in AD 86; the game keeps one command for the whole river, as it keeps one Pannonia. Its enemies are the peoples
  // across the river in each age: the Thracian kings behind it until AD 46, the Dacians and Bastarnae, the Roxolani and
  // Iazyges (Tacitus, Histories 1.79; Historia Augusta, Hadrian 6.6–8), the Costoboci, the Carpi and the Goths
  // (Zosimus 1.20–24; Jordanes, Getica 101–103).
  moesia: { id: 'moesia', name: 'Moesia', wealth: 6000, warRisk: 0.15, enemies: ['the Thracians', 'the Dacians', 'the Bastarnae', 'the Roxolani', 'the Iazyges', 'the Sarmatians', 'the Costoboci', 'the Carpi', 'the Goths', 'the Pannonians and Dalmatians'], from: 6, consular: true, lon: 24.5, lat: 43.6 },
};

export interface PropertyType {
  id: string;
  name: string;
  desc: string;
  cost: number;
  income: number; // average monthly
  variance: number; // fraction of income that is random
  upkeep: number;
  /** risk of a disaster per month */
  risk: number;
  dignitas: number; // prestige from owning
  requiresRank?: number;
  max?: number;
  /** the market price its income follows (data/trades.ts); `inverse`: it buys that commodity, so dear is bad */
  commodity?: 'grain' | 'wine' | 'oil';
  inverse?: boolean;
  /** land a gentleman farmer improves (CALLINGS.agricola) */
  rural?: boolean;
  /** a senator is not supposed to own it (a ship, a gladiator school): dignitas falls a little each year */
  sordid?: boolean;
}

export const PROPERTY_TYPES: Record<string, PropertyType> = {
  farm: { id: 'farm', name: 'Farmstead', desc: 'A modest farm in Latium worked by tenants. Steady and safe.', cost: 15_000, income: 170, variance: 0.3, upkeep: 20, risk: 0.003, dignitas: 1, commodity: 'grain', rural: true },
  bakery: { id: 'bakery', name: 'Bakery', desc: 'Millstones turned by donkeys, ovens going before dawn. Bread sells whatever it costs, so cheap grain is your profit.', cost: 18_000, income: 230, variance: 0.25, upkeep: 30, risk: 0.006, dignitas: 0, commodity: 'grain', inverse: true },
  insula: { id: 'insula', name: 'Insula', desc: 'A tenement block in the Subura. Good rents — and a fire risk.', cost: 30_000, income: 420, variance: 0.15, upkeep: 60, risk: 0.012, dignitas: 0 },
  workshop: { id: 'workshop', name: 'Workshop', desc: 'Potters and fullers run by a shrewd freedman.', cost: 22_000, income: 290, variance: 0.4, upkeep: 30, risk: 0.005, dignitas: 0 },
  olive: { id: 'olive', name: 'Olive Grove', desc: 'Old trees in Sabine country. Oil for lamps, kitchens and the baths; the trees outlive you.', cost: 35_000, income: 430, variance: 0.35, upkeep: 50, risk: 0.003, dignitas: 2, commodity: 'oil', rural: true },
  vineyard: { id: 'vineyard', name: 'Vineyard', desc: 'Campanian vines. Lucrative in a good year, ruinous in a bad one.', cost: 50_000, income: 700, variance: 0.7, upkeep: 90, risk: 0.006, dignitas: 2, commodity: 'wine', rural: true },
  ship: { id: 'ship', name: 'Trading Venture', desc: 'Shares in a merchant ship. Senators are forbidden such trade — officially.', cost: 40_000, income: 650, variance: 1.0, upkeep: 40, risk: 0.02, dignitas: -1, sordid: true },
  horrea: { id: 'horrea', name: 'Warehouses', desc: 'Storehouses by the Tiber wharves. Merchants rent the space; you store your own cargoes for nothing.', cost: 70_000, income: 820, variance: 0.2, upkeep: 90, risk: 0.006, dignitas: 0 },
  baths: { id: 'baths', name: 'Bathhouse', desc: 'A neighbourhood bath with a hot room and a cold plunge. A quarter-as a visit, and all of Rome bathes every day.', cost: 60_000, income: 720, variance: 0.2, upkeep: 110, risk: 0.01, dignitas: 1 },
  brickworks: { id: 'brickworks', name: 'Brickworks', desc: 'Clay pits and kilns up the Tiber, stamping your name on every brick. Even senators own these.', cost: 90_000, income: 1050, variance: 0.3, upkeep: 120, risk: 0.004, dignitas: 1 },
  ludus: { id: 'ludus', name: 'Gladiator School', desc: 'Buy, train and hire out fighters for funeral games and shows. Huge profits, and a smell that never leaves you.', cost: 140_000, income: 1900, variance: 0.6, upkeep: 300, risk: 0.012, dignitas: -4, sordid: true, max: 1 },
  villa: { id: 'villa', name: 'Seaside Villa', desc: 'A luxurious retreat on the Bay of Naples. Costly; restful; impressive.', cost: 120_000, income: 0, variance: 0, upkeep: 250, risk: 0.002, dignitas: 8, max: 2 },
  domus: { id: 'domus', name: 'Domus on the Palatine', desc: 'A grand townhouse near the Forum, full of ancestor masks. Receive clients in style.', cost: 250_000, income: 0, variance: 0, upkeep: 400, risk: 0.003, dignitas: 15, max: 1 },
  latifundium: { id: 'latifundium', name: 'Latifundium', desc: 'A vast slave-worked estate in the south. Enormous profits; restless slaves.', cost: 180_000, income: 2400, variance: 0.35, upkeep: 300, risk: 0.008, dignitas: 4, requiresRank: 1, commodity: 'grain', rural: true },
  mine: { id: 'mine', name: 'Mining Contract', desc: 'A share in the Spanish silver mines, through a company of publicani.', cost: 300_000, income: 4200, variance: 0.5, upkeep: 400, risk: 0.01, dignitas: 2, requiresRank: 1 },
};

/** The same property before its age had the name for it, or the thing itself (R815): the money is the same. Up to and with that year. */
const OF_OLD: Record<string, { until: number; name: string; desc: string }> = {
  latifundium: { until: -181, name: 'Great Estate', desc: 'A wide estate in the south, worked by men taken in war. Enormous profits; restless slaves.' },
  mine: { until: -206, name: 'Army Contract', desc: 'A share in a company that ships corn and clothing to the armies, and is paid when the treasury can.' },
  ludus: { until: -106, name: 'Troupe of Gladiators', desc: 'Buy, train and hire out pairs of fighters for funeral games. Huge profits, and a smell that never leaves you.' },
  villa: { until: -181, name: 'House by the Sea', desc: 'A plain house above the water near Cumae, with a garden and a bath like a cupboard. Costly; restful; people talk about it.' },
  baths: { until: -34, name: 'Bathhouse', desc: 'A dark little bath with a hot room. A quarter-as a visit. Rome washes its arms and legs every day, and the rest on market days.' },
};
export const propertyWords = (type: string, year: number): { name: string; desc: string } => { const o = OF_OLD[type]; return o && year <= o.until ? o : PROPERTY_TYPES[type]; };

export const MONTHS = ['Ianuarius', 'Februarius', 'Martius', 'Aprilis', 'Maius', 'Iunius', 'Quintilis', 'Sextilis', 'September', 'October', 'November', 'December'];
/** Quintilis became Iulius in 44 BC, and Sextilis Augustus in 8 BC. */
const MONTHS_IUL = MONTHS.map((m) => (m === 'Quintilis' ? 'Iulius' : m));
const MONTHS_AUG = MONTHS_IUL.map((m) => (m === 'Sextilis' ? 'Augustus' : m));
export const monthsFor = (year: number): string[] => (year >= -8 ? MONTHS_AUG : year >= -44 ? MONTHS_IUL : MONTHS);
export const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const START_YEAR = -140;

/** A province's name as the news of its year would give it: Cisalpine Gaul was joined to Italy in 42 BC, and Augustus'
 *  settlement of 27 BC named Baetica and Tarraconensis; after Caesar's conquest the war news speaks of all Gaul
 *  (consultant review 28). The ids stay as they are. */
const LATER_NAMES: Record<string, [number, string][]> = {
  gallia_cisalpina: [[-42, 'northern Italy']],
  hispania_ulterior: [[-27, 'Baetica']],
  hispania_citerior: [[-27, 'Hispania Tarraconensis']],
  gallia_transalpina: [[-50, 'Gaul']],
};
/** Cisalpine Gaul was joined to Italy in 42 BC (Dio 48.12.5): no lot and no emperor gives it to a governor after that,
 *  though a war can still be fought there. */
export const joinedToItaly = (id: string, year: number): boolean => id === 'gallia_cisalpina' && year >= -42;
export function provinceNameIn(id: string, year: number): string {
  const later = (LATER_NAMES[id] ?? []).filter(([from]) => year >= from).pop();
  return later ? later[1] : PROVINCES[id]?.name ?? id;
}
/** The name the map writes on a province in a year, where it differs from the war news: Augustus' settlement of 27 BC
 *  gave Spain Tarraconensis and Baetica and the old province beyond the Alps the name Narbonensis (Pliny, Natural
 *  History 3.6–7, 3.31; Strabo 3.4.20, 4.1.1), and Cisalpine Gaul, part of Italy from 42 BC (Dio 48.12.5), keeps no
 *  name of its own (''). */
const MAP_NAMES: Record<string, [number, string][]> = {
  gallia_cisalpina: [[-42, '']],
  hispania_ulterior: [[-27, 'Baetica']],
  hispania_citerior: [[-27, 'Tarraconensis']],
  // Diocletian cut the old provinces small and set them under dioceses; the lists write "Galliae" for the land beyond the
  // Alps (the Verona List; Notitia Dignitatum, Occident 3)
  gallia_transalpina: [[-27, 'Narbonensis'], [297, 'Galliae']],
};
export function provinceMapName(id: string, year: number): string {
  const later = (MAP_NAMES[id] ?? []).filter(([from]) => year >= from).pop();
  return later ? later[1] : PROVINCES[id]?.name ?? id;
}

