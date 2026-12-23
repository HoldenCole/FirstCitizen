// Caesar's road (Round 460): the dated journeys and wars that took the reigning Caesar out of Rome, the places he was
// month by month, and the stops on the road where a companion (comes) who rode with him met the courts and frontiers.
// engine/comitatus.ts invites the companions and tells the stops; caesarAway (below) says where Caesar is in any month.
// Caesar took friends with him: they ate at his table and travelled at his cost, and Tiberius paid them nothing more
// (Suetonius, Tiberius 46); his council sat wherever he was, as Trajan's did at Centum Cellae (Pliny, Letters 6.31).
//
// - Augustus in the East, 22–19 BC: Sicily, Greece (Cythera to Sparta, Aegina and Eretria taken from Athens), Samos for
//   two winters, Asia and Bithynia, Syria; Phraates IV sends back Crassus' and Antony's eagles and the prisoners in 20 BC,
//   Tiberius receives them and crowns Tigranes in Armenia; home on 12 October 19 BC (Dio 54.6–10; Res Gestae 11, 27, 29;
//   Suetonius, Tiberius 9.1). Herod is given Zenodorus' country in Syria (Josephus, Antiquities 15.354–360); Indian envoys
//   come through Antioch to Samos (Strabo 15.1.73; Dio 54.9.8–10). The Kandake's envoys at Samos (21 BC) are told by
//   engine/extremaOrbis.ts edge_samos.
// - Nero in Greece, AD 66–67: Corcyra, the festivals all in one year, Corbulo at Cenchreae, the freedom of Greece and the
//   canal at the Isthmus; Helius calls him home (Suetonius, Nero 19, 22–24; Dio 63.8–19). Tiridates' crowning in Rome
//   (66) came before (engine/romeVisitors.ts vis_tiridates).
// - Trajan's two Dacian wars, AD 101–102 and 105–106 (Round 479): he leaves Rome after the Arval Brothers' vows of 25
//   March 101 (CIL VI 2074) and is home for his triumph in December 102; he leaves again on 4 June 105 (Fasti
//   Ostienses) and is back in 107. Fuscus' standard found in the mountain forts and Decebalus on his knees (Dio
//   68.9.3–7); the deserters sent to kill Trajan in Moesia, and the price Decebalus set on Longinus (Dio 68.11.3–68.12).
//   The war itself is data/histwars.ts dacia, broken by the peace of 102.
// - Trajan's Parthian war, AD 113–117: Athens, Antioch, Satala and the kings, Elegeia (romeVisitors vis_parthamasiris),
//   Edessa, the earthquake at Antioch, Ctesiphon, the Ocean (extremaOrbis edge_oceanus), Babylon,
//   Ctesiphon again (regesRedeuntes rr_parthamaspates), Hatra; he dies at Selinus in August 117 (Dio 68.17–33).
// - Hadrian's first journey, AD 121–125: Gaul, the German frontier, Britain and the wall, Tarraco, the Euphrates
//   (colloquia colq_osroes), Asia, Athens, Sicily (Historia Augusta, Hadrian 10–13; Dio 69.9–10).
// - Hadrian's second journey, AD 128–132: Athens, Asia, Cappadocia (colloquia colq_kings), Antioch, Gerasa, Jerusalem
//   (engine/hierosolyma.ts hier_aelia), Egypt, the lion hunt, Antinous in the Nile (Historia Augusta, Hadrian 13–14; Dio
//   69.11; Athenaeus 15.677d–f), home by Syria and Athens.
// - Marcus on the Danube, AD 169–176 and 178–180: Carnuntum and the embassies, the rain in the country of the Quadi,
//   Sirmium (colloquia colq_zanticus), the East after Cassius' revolt; then the bloodied spear at Bellona's temple, the
//   Quadi kept from leaving, the Iazyges' terms, his death on the Danube in March 180 and Commodus' peace (Dio 72.3–20,
//   72.33; 73.1–2; Herodian 1.6).
// - Severus in the East, AD 197–202, and in Britain, AD 208–211: Ctesiphon sacked, Hatra twice besieged, Egypt (Dio
//   75.9–13); Caledonia, the drawn sword, the Caledonian's wife, his death at Eboracum in February 211 (Dio 76.11–17).
// - Aurelian's road to Palmyra, AD 272: Byzantium, Tyana, Antioch, Emesa (colloquia colq_emesa), Palmyra (Historia
//   Augusta, Aurelian 22–31; Zosimus 1.50–61).
//
// Each journey is split into the legs a companion went: Caesar may be away years, his friends came and went (Trajan's
// war and Hadrian's travels are two legs each). `from`–`to` is Caesar's absence, `join`–`home` the companion's months.
// Pure data, no state: nothing here reads a game.

/** A month of history: the year (negative for BC) and the month (0 January … 11 December). */
export type YM = [number, number];

/** A month as one count that runs on without a gap from 1 BC to AD 1 (there is no year 0). */
export const ymIndex = (y: number, m: number): number => (y < 0 ? y + 1 : y) * 12 + m;

export interface IterStop {
  /** the scene's event id (engine/comitatus.ts), or the id of a dated day another module tells (`met`) */
  id: string;
  year: number;
  month: number;
  /** where it happens, as caesarAway words a place: "at Antioch" */
  at: string;
  /** the province it lies in or is reached from (the game's provinces): a man serving there meets it from his post */
  province: string;
  /** the court met there (data/powers.ts id), if any */
  power?: string;
  /** where the life map marks it (engine/iterVitae.ts placeAt: a town it knows or a court's id), if not the province */
  map?: string;
  /** a dated day another module tells (colloquia.ts, extremaOrbis.ts, hierosolyma.ts, romeVisitors.ts,
   *  regesRedeuntes.ts): it lies on Caesar's road, and that module decides who is there */
  met?: boolean;
  /** the world-news line (data/foreignNews.ts) this scene tells to the man who was there: it is marked heard when the
   *  scene comes, so he is not told it again as news */
  news?: string;
}

export interface Iter {
  id: string;
  /** the Caesars (`hist` keys) whose journey it is; a later key carries it on when the first dies on the road */
  caesar: string[];
  /** Caesar leaves Rome, and is back (or the leg ends) */
  from: YM;
  to: YM;
  /** the companion's months: he may be asked from `join` and comes home in `home` */
  join: YM;
  home: YM;
  /** the provinces on the road: a man serving in one of them may ride with Caesar from his post */
  provinces: string[];
  /** the courts on the road (data/powers.ts ids) */
  powers: string[];
  /** where Caesar is: each place holds from its month until the next, with the province it lies in or is reached
   *  through (the game's provinces: Cappadocia and Mesopotamia are reached through Syria) */
  route: [number, number, string, string][];
  /** the stops, in order */
  stops: IterStop[];
  /** the road's dangers, as chances: a storm on the crossing out, fever in the camps, an ambush on the frontier */
  perils: { storm?: number; fever?: number; ambush?: number };
  /** "Augustus' journey to the East" */
  title: string;
  /** Round 490: a leg led by a man who is not the reigning Caesar (a general of the Republic, a Caesar's son, a claimant
   *  marching on Rome): his history keys and the name his friends used. Its `caesar` is then empty, so it never says
   *  where a reigning Caesar is; engine/comitatusDuces.ts decides while he is alive and in power. */
  lead?: { hist: string[]; name: string };
  /** the leg lies inside a longer absence the year list (CAESAR_YEARS) records: in the years it touches, the months
   *  outside it keep the year list (Constantine's wars with Licinius were fought from Treveri and Serdica) */
  within?: boolean;
  /** Round 490: a young man of the house, not yet in the Senate, may go too, in a kinsman's or friend's train */
  young?: boolean;
}

export const ITINERA: Iter[] = [
  // Dio 54.6.1, 54.7–10; Res Gestae 11 (home on 12 October 19 BC), 29; Josephus, Antiquities 15.354–360; Strabo 15.1.73
  {
    id: 'it_augustus', caesar: ['octavian'], from: [-22, 8], to: [-19, 9], join: [-21, 8], home: [-20, 10],
    provinces: ['macedonia', 'asia', 'syria'], powers: ['kush', 'parthia', 'judaea', 'india'],
    route: [[-22, 8, 'in Sicily', 'sicilia'], [-21, 3, 'in Greece', 'macedonia'], [-21, 9, 'on Samos', 'asia'], [-20, 2, 'in Asia', 'asia'], [-20, 4, 'in Syria', 'syria'],
      [-20, 9, 'on Samos', 'asia'], [-19, 4, 'at Athens', 'macedonia'], [-19, 8, 'at Brundisium', 'italia']],
    stops: [
      { id: 'edge_samos', year: -21, month: 10, at: 'on Samos', province: 'asia', power: 'kush', met: true },
      { id: 'comes_signa', year: -20, month: 4, at: 'in Syria', province: 'syria', power: 'parthia' },
      { id: 'comes_herodes', year: -20, month: 6, at: 'in Syria', province: 'syria', power: 'judaea' },
      { id: 'comes_indi', year: -20, month: 7, at: 'at Antioch', province: 'syria', power: 'india', news: 'india_samos' },
    ],
    perils: { storm: 0.1, fever: 0.08 }, title: 'Augustus\' journey to the East',
  },
  // Suetonius, Nero 19.2, 22.3–24.2; Dio 63.8–19 (Helius calls him home late in 67; Rome early in 68)
  {
    id: 'it_nero', caesar: ['nero_f'], from: [66, 8], to: [68, 0], join: [66, 8], home: [67, 11],
    provinces: ['macedonia'], powers: [],
    route: [[66, 8, 'at Corcyra', 'macedonia'], [66, 10, 'in Greece, at the festivals', 'macedonia'], [67, 5, 'at Olympia', 'macedonia'], [67, 7, 'at Delphi', 'macedonia'],
      [67, 9, 'at Corinth', 'macedonia'], [67, 11, 'on his way home to Italy', 'italia']],
    stops: [
      { id: 'comes_theatrum', year: 66, month: 11, at: 'in Greece, at the festivals', province: 'macedonia' },
      { id: 'comes_corbulo', year: 67, month: 1, at: 'at Cenchreae', province: 'macedonia' },
      { id: 'comes_isthmus', year: 67, month: 10, at: 'at Corinth', province: 'macedonia' },
    ],
    perils: { storm: 0.1 }, title: 'Nero\'s tour of Greece',
  },
  // Dio 68.8–10; CIL VI 2074 (the Arval Brothers' vows for his safe return, 25 March 101); home for his triumph and the
  // name Dacicus in December 102. The army crossed from Moesia (data/histwars.ts dacia).
  {
    id: 'it_dacicus', caesar: ['trajan_f'], from: [101, 2], to: [102, 11], join: [101, 2], home: [102, 11],
    provinces: ['moesia'], powers: ['dacians'],
    route: [[101, 2, 'on the road to the Danube', 'moesia'], [101, 4, 'in his camp on the Danube', 'moesia'], [101, 6, 'beyond the Danube, in Dacia', 'moesia'],
      [101, 10, 'in his winter quarters on the Danube', 'moesia'], [102, 3, 'in the mountains of Dacia', 'moesia'], [102, 9, 'on his way home to Italy', 'italia']],
    stops: [
      { id: 'comes_signum', year: 102, month: 5, at: 'in the mountains of Dacia', province: 'moesia', power: 'dacians' },
      { id: 'comes_supplex', year: 102, month: 8, at: 'in the mountains of Dacia', province: 'moesia', power: 'dacians' },
    ],
    perils: { fever: 0.1, ambush: 0.1 }, title: 'Trajan\'s first war in Dacia',
  },
  // Dio 68.10.3–68.14; the Fasti Ostienses (he left Rome on 4 June 105). Apollodorus' bridge at Drobeta (Dio 68.13).
  {
    id: 'it_dacicus2', caesar: ['trajan_f'], from: [105, 5], to: [107, 5], join: [105, 5], home: [106, 11],
    provinces: ['moesia'], powers: ['dacians'],
    route: [[105, 5, 'on the road to the Danube', 'moesia'], [105, 7, 'on the Danube at Drobeta', 'moesia'], [106, 2, 'beyond the Danube, in Dacia', 'moesia'],
      [106, 5, 'in the mountains of Dacia', 'moesia'], [106, 9, 'in Dacia', 'moesia'], [107, 3, 'on his way home to Italy', 'italia']],
    stops: [
      { id: 'comes_insidiae', year: 105, month: 9, at: 'on the Danube at Drobeta', province: 'moesia', power: 'dacians' },
      { id: 'comes_longinus', year: 105, month: 11, at: 'on the Danube at Drobeta', province: 'moesia', power: 'dacians' },
    ],
    perils: { fever: 0.1, ambush: 0.12 }, title: 'Trajan\'s second war in Dacia',
  },
  // Dio 68.17–21; Eutropius 8.3.1 (Trajan gave the Albanians a king, so their court is on the road with the Iberians')
  {
    id: 'it_traianus', caesar: ['trajan_f'], from: [113, 9], to: [115, 9], join: [113, 9], home: [115, 5],
    provinces: ['macedonia', 'syria'], powers: ['parthia', 'armenia', 'caucasus', 'albania', 'bosporus'],
    route: [[113, 9, 'on the road to the East', 'macedonia'], [113, 10, 'at Athens', 'macedonia'], [114, 0, 'at Antioch', 'syria'], [114, 3, 'at Satala', 'syria'],
      [114, 4, 'at Elegeia in Armenia', 'syria'], [114, 6, 'in Armenia', 'syria'], [114, 11, 'at Antioch', 'syria'], [115, 3, 'at Edessa', 'syria'],
      [115, 4, 'in Mesopotamia', 'syria']],
    stops: [
      { id: 'comes_athenae', year: 113, month: 10, at: 'at Athens', province: 'macedonia', power: 'parthia', map: 'Athens' },
      { id: 'comes_satala', year: 114, month: 3, at: 'at Satala', province: 'syria', power: 'caucasus' },
      { id: 'vis_parthamasiris', year: 114, month: 5, at: 'at Elegeia in Armenia', province: 'syria', power: 'armenia', met: true },
      { id: 'comes_edessa', year: 115, month: 3, at: 'at Edessa', province: 'syria', power: 'parthia' },
    ],
    perils: { storm: 0.1, fever: 0.1, ambush: 0.08 }, title: 'Trajan\'s march to the East',
  },
  // Dio 68.24–33
  {
    id: 'it_traianus2', caesar: ['trajan_f'], from: [115, 9], to: [117, 7], join: [115, 10], home: [116, 10],
    provinces: ['syria'], powers: ['parthia'],
    route: [[115, 9, 'at Antioch', 'syria'], [116, 2, 'on the Tigris', 'syria'], [116, 5, 'at Ctesiphon', 'syria'], [116, 6, 'on the shore of the Ocean', 'syria'],
      [116, 8, 'at Babylon', 'syria'], [116, 9, 'at Ctesiphon', 'syria'], [116, 10, 'before Hatra', 'syria'], [117, 1, 'at Antioch', 'syria'], [117, 6, 'at Selinus in Cilicia', 'cilicia']],
    stops: [
      { id: 'comes_terrae_motus', year: 115, month: 11, at: 'at Antioch', province: 'syria' },
      { id: 'edge_oceanus', year: 116, month: 6, at: 'on the shore of the Ocean', province: 'syria', power: 'parthia', met: true },
      { id: 'comes_babylon', year: 116, month: 8, at: 'at Babylon', province: 'syria', power: 'parthia' },
      { id: 'rr_parthamaspates', year: 116, month: 9, at: 'at Ctesiphon', province: 'syria', power: 'parthia', met: true },
    ],
    perils: { fever: 0.12, ambush: 0.1 }, title: 'Trajan\'s war in Mesopotamia',
  },
  // Historia Augusta, Hadrian 10–13; Dio 69.9–10
  {
    id: 'it_hadrianus', caesar: ['hadrian'], from: [121, 4], to: [125, 6], join: [121, 4], home: [122, 9],
    provinces: ['gallia_transalpina', 'britannia'], powers: ['germans', 'caledonians', 'parthia'],
    route: [[121, 4, 'in Gaul', 'gallia_transalpina'], [121, 7, 'on the German frontier', 'gallia_transalpina'], [122, 4, 'in Britain', 'britannia'], [122, 8, 'in Gaul', 'gallia_transalpina'],
      [122, 10, 'at Tarraco in Spain', 'hispania_citerior'], [123, 3, 'in the East, on the Euphrates', 'syria'], [123, 8, 'in Asia', 'asia'], [124, 7, 'at Athens', 'macedonia'],
      [125, 1, 'in Sicily', 'sicilia'], [125, 4, 'on his way home', 'italia']],
    stops: [
      { id: 'comes_limes', year: 121, month: 9, at: 'on the German frontier', province: 'gallia_transalpina', power: 'germans' },
      { id: 'comes_vallum', year: 122, month: 5, at: 'in Britain', province: 'britannia', power: 'caledonians' },
      { id: 'colq_osroes', year: 123, month: 5, at: 'in the East, on the Euphrates', province: 'syria', power: 'parthia', met: true },
    ],
    perils: { storm: 0.12, fever: 0.05, ambush: 0.08 }, title: 'Hadrian\'s journey to the frontiers',
  },
  // Historia Augusta, Hadrian 13–14; Dio 69.11; Athenaeus 15.677d–f
  {
    id: 'it_hadrianus2', caesar: ['hadrian'], from: [128, 7], to: [132, 6], join: [129, 9], home: [130, 11],
    provinces: ['syria', 'aegyptus'], powers: ['caucasus', 'parthia'],
    route: [[128, 7, 'at Athens', 'macedonia'], [129, 3, 'in Asia', 'asia'], [129, 5, 'in Cappadocia', 'syria'], [129, 7, 'at Antioch', 'syria'], [129, 10, 'at Gerasa', 'syria'],
      [130, 4, 'at Jerusalem', 'syria'], [130, 6, 'at Pelusium', 'aegyptus'], [130, 7, 'at Alexandria', 'aegyptus'], [130, 9, 'on the Nile', 'aegyptus'], [130, 10, 'at Thebes', 'aegyptus'],
      [131, 0, 'at Alexandria', 'aegyptus'], [131, 4, 'in Syria', 'syria'], [131, 8, 'at Athens', 'macedonia'], [132, 4, 'on his way home', 'italia']],
    stops: [
      { id: 'colq_kings', year: 129, month: 6, at: 'in Cappadocia', province: 'syria', power: 'caucasus', met: true },
      { id: 'hier_aelia', year: 130, month: 5, at: 'at Jerusalem', province: 'syria', met: true },
      { id: 'comes_leo', year: 130, month: 7, at: 'at Alexandria', province: 'aegyptus' },
      { id: 'comes_nilus', year: 130, month: 9, at: 'on the Nile', province: 'aegyptus' },
    ],
    perils: { storm: 0.08, fever: 0.12 }, title: 'Hadrian\'s journey to the East and Egypt',
  },
  // Historia Augusta, Marcus 17.4–5; Dio 72.3–17
  {
    id: 'it_marcus', caesar: ['marcus'], from: [169, 9], to: [176, 10], join: [171, 2], home: [172, 10],
    provinces: ['pannonia', 'moesia'], powers: ['germans', 'sarmatians'],
    route: [[169, 9, 'on the road to the Danube', 'pannonia'], [170, 0, 'on the Danube at Carnuntum', 'pannonia'], [172, 5, 'in the country of the Quadi', 'pannonia'],
      [172, 8, 'on the Danube at Carnuntum', 'pannonia'], [173, 6, 'on the Danube at Sirmium', 'pannonia'], [175, 6, 'on the road to Syria', 'asia'],
      [175, 10, 'in the East', 'syria'], [176, 7, 'at Athens', 'macedonia'], [176, 9, 'on his way home', 'italia']],
    stops: [
      { id: 'comes_battarius', year: 171, month: 4, at: 'on the Danube at Carnuntum', province: 'pannonia', power: 'germans' },
      { id: 'comes_pluvia', year: 172, month: 6, at: 'in the country of the Quadi', province: 'pannonia', power: 'germans' },
      { id: 'colq_zanticus', year: 175, month: 4, at: 'on the Danube at Sirmium', province: 'pannonia', power: 'sarmatians', met: true },
    ],
    perils: { fever: 0.12, ambush: 0.1 }, title: 'Marcus\' war on the Danube',
  },
  // Dio 72.18–20, 72.33; 73.1–2; Herodian 1.6
  {
    id: 'it_marcus2', caesar: ['marcus', 'commodus'], from: [178, 7], to: [180, 9], join: [178, 7], home: [180, 9],
    provinces: ['pannonia', 'moesia'], powers: ['germans', 'sarmatians'],
    route: [[178, 7, 'on the road to the Danube', 'pannonia'], [178, 9, 'on the Danube', 'pannonia'], [179, 4, 'in the country of the Quadi', 'pannonia'],
      [179, 8, 'on the Danube', 'pannonia'], [180, 1, 'on the Danube at Vindobona', 'pannonia'], [180, 8, 'on his way home', 'italia']],
    stops: [
      { id: 'comes_semnones', year: 179, month: 5, at: 'in the country of the Quadi', province: 'pannonia', power: 'germans' },
      { id: 'comes_iazyges', year: 179, month: 8, at: 'on the Danube', province: 'pannonia', power: 'sarmatians' },
      { id: 'comes_commodus', year: 180, month: 4, at: 'on the Danube at Vindobona', province: 'pannonia', power: 'germans' },
    ],
    perils: { fever: 0.1, ambush: 0.1 }, title: 'the last war on the Danube',
  },
  // Dio 75.9–13
  {
    id: 'it_severus', caesar: ['severus'], from: [197, 7], to: [202, 5], join: [197, 7], home: [199, 6],
    provinces: ['syria'], powers: ['parthia'],
    route: [[197, 7, 'on the road to Syria', 'syria'], [197, 9, 'on the Euphrates', 'syria'], [197, 11, 'on the Tigris', 'syria'], [198, 0, 'at Ctesiphon', 'syria'],
      [198, 2, 'before Hatra', 'syria'], [198, 5, 'in Syria', 'syria'], [199, 2, 'before Hatra', 'syria'], [199, 5, 'in Syria', 'syria'], [199, 9, 'at Alexandria', 'aegyptus'],
      [200, 2, 'on the Nile', 'aegyptus'], [200, 8, 'at Antioch', 'syria'], [202, 1, 'on his way home', 'italia']],
    stops: [
      { id: 'comes_ctesiphon', year: 198, month: 0, at: 'at Ctesiphon', province: 'syria', power: 'parthia', map: 'parthia' },
      { id: 'comes_hatra', year: 199, month: 3, at: 'before Hatra', province: 'syria', power: 'parthia' },
    ],
    perils: { storm: 0.05, fever: 0.12, ambush: 0.1 }, title: 'Severus\' war in the East',
  },
  // Dio 76.11–17; Herodian 3.14–15
  {
    id: 'it_severus2', caesar: ['severus', 'caracalla'], from: [208, 4], to: [211, 9], join: [208, 5], home: [210, 2],
    provinces: ['britannia'], powers: ['caledonians'],
    route: [[208, 4, 'on the road to Britain', 'britannia'], [208, 7, 'at Eboracum in Britain', 'britannia'], [209, 3, 'beyond the wall, in Caledonia', 'britannia'],
      [209, 9, 'at Eboracum', 'britannia'], [210, 3, 'beyond the wall', 'britannia'], [210, 9, 'at Eboracum', 'britannia'], [211, 6, 'on his way home', 'italia']],
    stops: [
      { id: 'comes_caledonia', year: 209, month: 5, at: 'beyond the wall, in Caledonia', province: 'britannia', power: 'caledonians' },
      { id: 'comes_gladius', year: 209, month: 8, at: 'beyond the wall, in Caledonia', province: 'britannia', power: 'caledonians' },
      { id: 'comes_argentocoxus', year: 209, month: 10, at: 'at Eboracum', province: 'britannia', power: 'caledonians' },
    ],
    perils: { storm: 0.1, fever: 0.08, ambush: 0.12 }, title: 'Severus\' war in Britain',
  },
  // Historia Augusta, Aurelian 22–31; Zosimus 1.50–61
  {
    id: 'it_aurelianus', caesar: ['aurelian'], from: [271, 11], to: [272, 11], join: [271, 11], home: [272, 10],
    provinces: ['syria'], powers: ['palmyra'],
    route: [[271, 11, 'on the road to the East', 'moesia'], [272, 1, 'at Byzantium', 'macedonia'], [272, 2, 'at Tyana', 'syria'], [272, 4, 'at Antioch', 'syria'],
      [272, 5, 'at Emesa', 'syria'], [272, 6, 'before Palmyra', 'syria'], [272, 7, 'at Emesa', 'syria'], [272, 9, 'on his way home', 'italia']],
    stops: [
      { id: 'comes_tyana', year: 272, month: 2, at: 'at Tyana', province: 'syria', power: 'palmyra' },
      { id: 'comes_palmyra', year: 272, month: 6, at: 'before Palmyra', province: 'syria', power: 'palmyra', map: 'palmyra' },
      { id: 'colq_emesa', year: 272, month: 7, at: 'at Emesa', province: 'syria', power: 'palmyra', met: true },
    ],
    perils: { fever: 0.08, ambush: 0.12 }, title: 'Aurelian\'s march against Zenobia',
  },

  // ————— Round 490: Caesar's road from every start —————
  // The legs below lie within reach of each start. Under the Republic a general goes in Caesar's place (`lead`), and
  // his friends went with him as Caesar's did; a young man not yet in the Senate goes in a kinsman's or friend's train
  // (`young`), as Agricola went with Suetonius Paulinus (Tacitus, Agricola 5.1). engine/comitatusDuces.ts tells the
  // stops and decides while each man is alive and in power.

  // Polybius 10.9–19 (the march from the Ebro in the spring of 209 BC, the lagoon at the ebb, the city taken in a day;
  // Livy 26.41–51 puts it in 210); Livy 26.48 (the mural crown claimed by a centurion and a marine); Livy 27.17–20 and
  // Polybius 10.38–40 (Baecula, 208 BC: the Spaniards hail him king and he refuses the name)
  {
    id: 'it_scipio', caesar: [], lead: { hist: ['africanus'], name: 'Scipio' }, young: true,
    from: [-209, 2], to: [-208, 10], join: [-209, 2], home: [-208, 9],
    provinces: ['hispania_citerior', 'hispania_ulterior'], powers: ['iberians'],
    route: [[-209, 2, 'on the march to New Carthage', 'hispania_citerior'], [-209, 3, 'at New Carthage', 'hispania_citerior'],
      [-209, 9, 'in winter quarters at Tarraco', 'hispania_citerior'], [-208, 3, 'at Baecula', 'hispania_ulterior'], [-208, 6, 'at Tarraco', 'hispania_citerior']],
    stops: [
      { id: 'comes_stagnum', year: -209, month: 3, at: 'at New Carthage', province: 'hispania_citerior' },
      { id: 'comes_rex', year: -208, month: 4, at: 'at Baecula', province: 'hispania_ulterior', power: 'iberians' },
    ],
    perils: { storm: 0.06, fever: 0.08, ambush: 0.1 }, title: 'Scipio\'s war in Spain',
  },
  // Livy 28.12–16 (Ilipa, 206 BC); Livy 28.17.10–28.18.12 (two quinqueremes to Syphax; Hasdrubal son of Gisgo in harbour
  // the same day; one table and one couch for both); Livy 28.24–29 and Polybius 11.25–30 (the mutiny at Sucro on the
  // rumour of his death, Indibilis and Mandonius in arms; the mutineers called to New Carthage and thirty-five ringleaders
// put to death there)
  {
    id: 'it_scipio2', caesar: [], lead: { hist: ['africanus'], name: 'Scipio' }, young: true,
    from: [-206, 3], to: [-206, 11], join: [-206, 3], home: [-206, 10],
    provinces: ['hispania_citerior', 'hispania_ulterior'], powers: ['iberians'],
    route: [[-206, 3, 'at Ilipa', 'hispania_ulterior'], [-206, 5, 'at New Carthage', 'hispania_citerior'], [-206, 6, 'at the court of King Syphax, across the sea', 'hispania_citerior'],
      [-206, 7, 'at New Carthage', 'hispania_citerior'], [-206, 10, 'at Tarraco', 'hispania_citerior']],
    stops: [
      { id: 'comes_syphax', year: -206, month: 6, at: 'at the court of King Syphax', province: 'hispania_citerior' },
      { id: 'comes_sucro', year: -206, month: 9, at: 'at New Carthage', province: 'hispania_citerior', power: 'iberians' },
    ],
    perils: { storm: 0.08, fever: 0.1 }, title: 'Scipio\'s last year in Spain',
  },
  // Livy 29.24–27 (the crossing from Lilybaeum in the spring of 204 BC); Livy 30.11–15 (Syphax taken, Cirta, Sophonisba
  // and the poison, 203 BC); Livy 30.36–37 and Polybius 15.17–19 (after Zama: the council at Tunes, the terms, Hannibal
  // pulls Gisgo down from the platform)
  {
    id: 'it_scipio3', caesar: [], lead: { hist: ['africanus'], name: 'Scipio' }, young: true,
    from: [-204, 3], to: [-201, 3], join: [-204, 3], home: [-202, 11],
    provinces: ['africa'], powers: ['numidia', 'carthage'],
    route: [[-204, 3, 'at sea off Africa', 'africa'], [-204, 4, 'before Utica', 'africa'], [-203, 4, 'on the Great Plains', 'africa'], [-203, 5, 'in his camp', 'africa'],
      [-203, 7, 'at Tunes', 'africa'], [-202, 8, 'at Zama', 'africa'], [-202, 9, 'at Tunes', 'africa']],
    stops: [
      { id: 'comes_sophonisba', year: -203, month: 5, at: 'in his camp', province: 'africa', power: 'numidia' },
      { id: 'comes_carthago', year: -202, month: 10, at: 'at Tunes', province: 'africa', power: 'carthage' },
    ],
    perils: { storm: 0.1, fever: 0.1, ambush: 0.08 }, title: 'Scipio\'s war in Africa',
  },
  // Appian, Iberica 84–98 (the troop of friends, the camp cleaned out, the wall, the surrender); Velleius 2.9.4 (Lucilius
  // rode under him at Numantia); Plutarch, Marius 3.2–3 ("perhaps this man"); Sallust, Jugurtha 7–8; Plutarch,
  // Tiberius Gracchus 21.4 (the news from Rome at Numantia)
  {
    id: 'it_aemilianus', caesar: [], lead: { hist: ['aemilianus'], name: 'Scipio' }, young: true,
    from: [-134, 3], to: [-133, 11], join: [-134, 3], home: [-133, 10],
    provinces: ['hispania_citerior'], powers: ['iberians'],
    route: [[-134, 3, 'in the camp before Numantia', 'hispania_citerior'], [-134, 6, 'among the Vaccaei', 'hispania_citerior'],
      [-134, 8, 'behind his wall around Numantia', 'hispania_citerior'], [-133, 9, 'in the ruins of Numantia', 'hispania_citerior']],
    stops: [
      { id: 'comes_disciplina', year: -134, month: 4, at: 'in the camp before Numantia', province: 'hispania_citerior' },
      { id: 'comes_marius', year: -134, month: 10, at: 'behind his wall around Numantia', province: 'hispania_citerior' },
      { id: 'comes_numantia', year: -133, month: 9, at: 'in the ruins of Numantia', province: 'hispania_citerior', power: 'iberians', map: 'Numantia' },
    ],
    perils: { fever: 0.1, ambush: 0.1 }, title: 'Scipio\'s war before Numantia',
  },
  // Plutarch, Pompey 31–36 and Lucullus 36 (Danala in Galatia, Strabo 12.5.2); Dio 36.52–54 and 37.1–5; Velleius 2.37
  // (Tigranes lays his tiara at Pompey's feet, autumn 66 BC); Plutarch, Pompey 35–36 (the Albanians at the Abas, the
  // Amazons' shields, the snakes three days short of the Caspian, 65 BC). The courts on the road: Armenia, Iberia and
  // Albania (two powers since Round 508)
  {
    id: 'it_pompeius', caesar: [], lead: { hist: ['pompey', 'pompey_m'], name: 'Pompey' }, young: true,
    from: [-66, 3], to: [-65, 10], join: [-66, 3], home: [-65, 9],
    provinces: ['asia', 'syria'], powers: ['armenia', 'caucasus', 'albania'],
    route: [[-66, 3, 'in Galatia', 'asia'], [-66, 5, 'on the Lycus in Lesser Armenia', 'asia'], [-66, 8, 'before Artaxata in Armenia', 'syria'],
      [-66, 11, 'in winter quarters on the Cyrus', 'syria'], [-65, 4, 'in the Caucasus', 'syria'], [-65, 8, 'at Amisus in Pontus', 'asia']],
    stops: [
      { id: 'comes_lucullus', year: -66, month: 3, at: 'in Galatia', province: 'asia' },
      { id: 'comes_tiara', year: -66, month: 9, at: 'before Artaxata in Armenia', province: 'syria', power: 'armenia', map: 'Artaxata' },
      { id: 'comes_caucasus', year: -65, month: 6, at: 'in the Caucasus', province: 'syria', power: 'caucasus', news: 'albania_abas' },
    ],
    perils: { fever: 0.1, ambush: 0.12 }, title: 'Pompey\'s war in Armenia and the Caucasus',
  },
  // Plutarch, Pompey 39–42 (near Petra the news of Mithridates' death; Amisus and the body; Mytilene and its theatre);
  // Josephus, Antiquities 14.46–73 (Damascus, Jericho, Jerusalem); Dio 37.7a–16 and 37.20 (home in 62 BC)
  {
    id: 'it_pompeius2', caesar: [], lead: { hist: ['pompey', 'pompey_m'], name: 'Pompey' }, young: true,
    from: [-64, 3], to: [-62, 11], join: [-63, 0], home: [-62, 6],
    provinces: ['syria', 'asia'], powers: ['nabataeans', 'judaea', 'bosporus'],
    route: [[-64, 3, 'in Syria', 'syria'], [-63, 2, 'at Damascus', 'syria'], [-63, 4, 'on the road to Petra', 'syria'], [-63, 5, 'before Jerusalem', 'syria'],
      [-63, 9, 'in Syria', 'syria'], [-63, 11, 'at Amisus in Pontus', 'asia'], [-62, 3, 'at Mytilene', 'asia'], [-62, 5, 'on his way home through Greece', 'macedonia'],
      [-62, 10, 'at Brundisium', 'italia']],
    stops: [
      { id: 'comes_petra', year: -63, month: 4, at: 'on the road to Petra', province: 'syria', power: 'nabataeans', map: 'Petra', news: 'mithridates_dies' },
      { id: 'hier_pompeius', year: -63, month: 8, at: 'at Jerusalem', province: 'syria', power: 'judaea', met: true },
      { id: 'comes_amisus', year: -62, month: 0, at: 'at Amisus in Pontus', province: 'asia', power: 'bosporus' },
      { id: 'comes_mytilene', year: -62, month: 3, at: 'at Mytilene', province: 'asia' },
    ],
    perils: { storm: 0.08, fever: 0.1 }, title: 'Pompey\'s settlement of the East',
  },
  // Caesar, Civil War 3.106–112 (Alexandria, October 48 BC); Plutarch, Caesar 48–50 (Cleopatra in the bedding, the swim,
  // "I came, I saw, I conquered"); Suetonius, Julius 35, 37.2, 52.1, 64; Appian, Civil Wars 2.89–91 (the Nile with
  // Cleopatra; Zela); Bellum Alexandrinum 17–21 (the mole), 65–77 (Zela, 2 August 47 BC). The sources give no month for
  // the fight on the mole: the war ran from October 48 to March 47
  {
    id: 'it_caesar', caesar: [], lead: { hist: ['caesar'], name: 'Caesar' }, young: true,
    from: [-48, 9], to: [-47, 9], join: [-48, 9], home: [-47, 8],
    provinces: ['aegyptus', 'syria', 'asia'], powers: ['ptolemies', 'bosporus'],
    route: [[-48, 9, 'at Alexandria', 'aegyptus'], [-47, 3, 'on the Nile', 'aegyptus'], [-47, 5, 'at Antioch', 'syria'], [-47, 6, 'on the road to Pontus', 'asia'],
      [-47, 7, 'at Zela in Pontus', 'asia'], [-47, 8, 'on his way home through Asia', 'asia']],
    stops: [
      { id: 'comes_stragulum', year: -48, month: 10, at: 'at Alexandria', province: 'aegyptus', power: 'ptolemies', map: 'Alexandria' },
      { id: 'comes_pharos', year: -47, month: 0, at: 'at Alexandria', province: 'aegyptus' },
      { id: 'comes_thalamegos', year: -47, month: 3, at: 'on the Nile', province: 'aegyptus', power: 'ptolemies' },
      { id: 'comes_zela', year: -47, month: 7, at: 'at Zela in Pontus', province: 'asia', power: 'bosporus' },
    ],
    perils: { storm: 0.1, fever: 0.08, ambush: 0.1 }, title: 'Caesar\'s war in Egypt and Pontus',
  },
  // Tacitus, Histories 4.81–82 (the months at Alexandria waiting for the summer winds; the blind man and the crippled
  // hand; Basilides in the temple of Serapis); Suetonius, Vespasian 7.2–3; Josephus, Jewish War 4.656–658, 7.21
  {
    id: 'it_vespasianus', caesar: ['vespasian'], within: true, young: true,
    from: [69, 11], to: [70, 9], join: [69, 11], home: [70, 7],
    provinces: ['aegyptus'], powers: ['parthia'],
    route: [[69, 11, 'at Alexandria', 'aegyptus'], [70, 7, 'on the sea to Italy', 'aegyptus'], [70, 8, 'on his way to Rome', 'italia']],
    stops: [
      { id: 'colq_alexandria', year: 70, month: 1, at: 'at Alexandria', province: 'aegyptus', power: 'parthia', met: true },
      { id: 'comes_serapis', year: 70, month: 3, at: 'at Alexandria', province: 'aegyptus' },
      { id: 'comes_basilides', year: 70, month: 5, at: 'at Alexandria', province: 'aegyptus' },
    ],
    perils: { storm: 0.12, fever: 0.06 }, title: 'Vespasian\'s months at Alexandria',
  },
  // Josephus, Jewish War 7.23–40 (Caesarea and Berytus, the games), 7.96–111 (Antioch, Zeugma and Vologaeses' crown, the
  // Antiochenes in the theatre), 7.116–118 (Egypt); Suetonius, Titus 5.3 (the diadem at the Apis in Memphis, and the
  // hurried voyage home in 71)
  {
    id: 'it_titus', caesar: [], lead: { hist: ['titus'], name: 'Titus' }, young: true,
    from: [70, 8], to: [71, 6], join: [70, 8], home: [71, 5],
    provinces: ['syria', 'aegyptus'], powers: ['parthia'],
    route: [[70, 8, 'in the ruins of Jerusalem', 'syria'], [70, 9, 'at Caesarea', 'syria'], [70, 10, 'at Berytus', 'syria'], [70, 11, 'at Antioch', 'syria'],
      [71, 0, 'at Zeugma on the Euphrates', 'syria'], [71, 1, 'at Antioch', 'syria'], [71, 2, 'at Jerusalem', 'syria'], [71, 3, 'at Memphis', 'aegyptus'],
      [71, 4, 'at Alexandria', 'aegyptus'], [71, 5, 'on the sea to Italy', 'aegyptus']],
    stops: [
      { id: 'comes_zeugma', year: 71, month: 0, at: 'at Zeugma on the Euphrates', province: 'syria', power: 'parthia' },
      { id: 'comes_antiochia', year: 71, month: 1, at: 'at Antioch', province: 'syria' },
      { id: 'comes_apis', year: 71, month: 3, at: 'at Memphis', province: 'aegyptus' },
    ],
    perils: { storm: 0.1, fever: 0.08 }, title: 'Titus\' road from Jerusalem',
  },
  // Frontinus, Stratagems 1.1.8 (the census of Gaul for a cover), 1.3.10 (a hundred and twenty miles of roads through the
  // forest), 2.11.7 (the crops paid for where his forts stood); Suetonius, Domitian 6.1; Dio 67.3.5–67.4.1
  {
    id: 'it_domitianus', caesar: ['domitian'],
    from: [83, 2], to: [83, 11], join: [83, 2], home: [83, 10],
    provinces: ['gallia_transalpina'], powers: ['germans'],
    route: [[83, 2, 'on the road to Gaul', 'gallia_transalpina'], [83, 4, 'at Mogontiacum, in his camp on the Rhine', 'gallia_transalpina'],
      [83, 6, 'in his camp beyond the Rhine, in the country of the Chatti', 'gallia_transalpina'], [83, 9, 'in his camp on the Rhine', 'gallia_transalpina']],
    stops: [
      { id: 'comes_census', year: 83, month: 3, at: 'on the road to Gaul', province: 'gallia_transalpina', news: 'chatti_census' },
      { id: 'comes_limites', year: 83, month: 6, at: 'in the country of the Chatti', province: 'gallia_transalpina', power: 'germans' },
    ],
    perils: { fever: 0.06, ambush: 0.1 }, title: 'Domitian\'s war with the Chatti', young: true,
  },
  // Suetonius, Domitian 6.1 (Oppius Sabinus and Cornelius Fuscus); Dio 67.6.1–5 (he stayed in a city of Moesia and sent
  // others to fight); Jordanes, Getica 76–78; Eutropius 7.23.4. The game's news (data/foreignNews.ts) dates the two deaths
  // a year later; told here as Suetonius orders them, they are marked heard for the man who was there.
  {
    id: 'it_domitianus2', caesar: ['domitian'],
    from: [85, 3], to: [86, 10], join: [85, 3], home: [86, 8],
    provinces: ['moesia'], powers: ['dacians'],
    route: [[85, 3, 'on the road to the Danube', 'moesia'], [85, 5, 'in his camp in Moesia', 'moesia'], [86, 3, 'in his camp on the Danube', 'moesia'],
      [86, 8, 'on his way home to Rome', 'italia']],
    stops: [
      { id: 'comes_sabinus', year: 85, month: 5, at: 'in his camp in Moesia', province: 'moesia', power: 'dacians', news: 'sabinus_killed' },
      { id: 'comes_fuscus', year: 86, month: 5, at: 'in his camp on the Danube', province: 'moesia', power: 'dacians', news: 'fuscus_killed' },
    ],
    perils: { fever: 0.08, ambush: 0.12 }, title: 'Domitian\'s war on the Danube', young: true,
  },
  // Suetonius, Domitian 6.1 (a legion lost with its legate; a laurel for Jupiter and no triumph); Dio 67.5.2–3; Martial
  // 7.2 (his breastplate of boar's hoof, proof against Sarmatian arrows), 7.5–8; Statius, Silvae 3.3.170–171; Pausanias
  // 1.21.5–6 (a Sarmatian breastplate of sliced hoof); home in January 93 (Martial 8.15)
  {
    id: 'it_domitianus3', caesar: ['domitian'],
    from: [92, 4], to: [93, 1], join: [92, 4], home: [93, 0],
    provinces: ['pannonia'], powers: ['sarmatians', 'germans'],
    route: [[92, 4, 'on the road to the Danube', 'pannonia'], [92, 5, 'in his camp on the Danube', 'pannonia'], [92, 11, 'on his way home to Rome', 'italia']],
    stops: [
      { id: 'colq_ganna', year: 92, month: 5, at: 'in his camp on the Danube', province: 'pannonia', power: 'germans', met: true },
      { id: 'comes_lorica', year: 92, month: 7, at: 'in his camp on the Danube', province: 'pannonia', power: 'sarmatians' },
      { id: 'comes_laurea', year: 92, month: 11, at: 'on his way home to Rome', province: 'pannonia' },
    ],
    perils: { fever: 0.08, ambush: 0.12 }, title: 'Domitian\'s war with the Sarmatians', young: true,
  },
  // Jordanes, Getica 101–103 (Cniva at Novae and Nicopolis; Decius surprised at Beroe, flees back over the mountains
  // into Moesia, where Gallus held the frontier, and gathers an army there and from Oescus; Philippopolis taken and
  // Cniva allied with Priscus, its commander; Abritus); Zosimus 1.23; Aurelius Victor 29.2–5; Ammianus 31.5.16–17
  {
    id: 'it_decius', caesar: ['decius'], young: true,
    from: [250, 2], to: [251, 6], join: [250, 2], home: [251, 6],
    provinces: ['moesia'], powers: ['goths'],
    route: [[250, 2, 'on the road to the Danube', 'moesia'], [250, 4, 'in his camp in Moesia, where Gallus holds the frontier', 'moesia'], [250, 10, 'in his camp in Moesia', 'moesia'],
      [251, 3, 'in his camp in the marshes near Abritus', 'moesia']],
    stops: [
      { id: 'comes_oescus', year: 250, month: 8, at: 'in his camp in Moesia', province: 'moesia', power: 'goths' },
      { id: 'comes_priscus', year: 250, month: 11, at: 'in his camp in Moesia', province: 'moesia', power: 'goths' },
    ],
    perils: { fever: 0.08, ambush: 0.14 }, title: 'Decius\' war with the Goths',
  },
  // Zosimus 1.36 (Valerian goes as far as Cappadocia and turns back; plague in the army; taken at a parley near Edessa);
  // Lactantius, Deaths of the Persecutors 5; Res Gestae Divi Saporis. Zosimus gives no year: the plague is set in 259,
  // the capture in June 260 with the game's news (data/foreignNews.ts valerian_taken), which is still told to everyone
  // after the scene, as the capture of an emperor should be
  {
    id: 'it_valerianus', caesar: ['valerian'], within: true, young: true,
    from: [259, 6], to: [260, 7], join: [259, 6], home: [260, 6],
    provinces: ['syria'], powers: ['persia'],
    route: [[259, 6, 'in Cappadocia', 'syria'], [259, 10, 'at Antioch', 'syria'], [260, 3, 'in his camp near Edessa', 'syria']],
    stops: [
      { id: 'comes_lues', year: 259, month: 8, at: 'on the road from Cappadocia', province: 'syria' },
      { id: 'comes_sapor', year: 260, month: 5, at: 'in his camp near Edessa', province: 'syria', power: 'persia' },
    ],
    perils: { fever: 0.16, ambush: 0.1 }, title: 'Valerian\'s last campaign',
  },
  // Lactantius, Deaths of the Persecutors 17.1–9 (the vicennalia at Rome on 20 November 303; gone before the Kalends of
  // January rather than stay thirteen days more; the ninth consulship at Ravenna; the chill in the winter rains, the
  // litter; the circuit of the Danube bank as the summer ended; the circus at Nicomedia when his twentieth year was
  // complete, the prayers for his life, the mourning of 13 December); Eutropius 9.27.2
  {
    id: 'it_diocletianus', caesar: ['diocletian', 'diocletian_r'], within: true, young: true,
    from: [303, 11], to: [305, 3], join: [303, 11], home: [304, 11],
    provinces: ['italia', 'pannonia', 'moesia', 'asia'], powers: [],
    route: [[303, 11, 'on the road to Ravenna', 'italia'], [304, 0, 'at Ravenna', 'italia'], [304, 3, 'in a litter on the road into Pannonia', 'pannonia'],
      [304, 7, 'in a litter on the road along the Danube', 'moesia'], [304, 9, 'at Nicomedia', 'asia']],
    stops: [
      { id: 'comes_ravenna', year: 304, month: 0, at: 'at Ravenna', province: 'italia' },
      { id: 'comes_lectica', year: 304, month: 7, at: 'on the road along the Danube', province: 'moesia' },
      { id: 'comes_circus', year: 304, month: 10, at: 'at Nicomedia', province: 'asia', map: 'Nicomedia' },
    ],
    perils: { fever: 0.1 }, title: 'Diocletian\'s last journey',
  },
  // Lactantius, Deaths of the Persecutors 44; Eusebius, Life of Constantine 1.27–41; Panegyrici Latini 12(9).16–21;
  // Anonymus Valesianus 4.12 (the head on a spear); Zosimus 2.15–17; Aurelius Victor 40.23–25 (the Praetorians done away
  // with). Constantine marches on Rome while Maxentius reigns, and the leg is his only while that war lasts or he has won it
  {
    id: 'it_constantinus', caesar: [], lead: { hist: ['constantine'], name: 'Constantine' }, young: true,
    from: [312, 8], to: [313, 1], join: [312, 8], home: [313, 0],
    provinces: ['italia'], powers: [],
    route: [[312, 8, 'on the march down Italy', 'italia'], [312, 9, 'on the Via Flaminia, nine miles from Rome', 'italia'], [312, 10, 'in Rome', 'italia']],
    stops: [
      { id: 'comes_pons', year: 312, month: 10, at: 'at the Milvian Bridge', province: 'italia' },
      { id: 'comes_castra', year: 312, month: 11, at: 'in Rome', province: 'italia' },
    ],
    perils: { ambush: 0.1 }, title: 'Constantine\'s march on Rome',
  },
  // Anonymus Valesianus 5.14–19 (Cibalae on 8 October 316; the plain of Mardia; Valens made Caesar and put down;
  // Mestrianus' embassy; the peace at Serdica on 1 March 317); Zosimus 2.18–20
  {
    id: 'it_constantinus2', caesar: ['constantine'], within: true, young: true,
    from: [316, 8], to: [317, 3], join: [316, 8], home: [317, 2],
    provinces: ['pannonia', 'macedonia', 'moesia'], powers: [],
    route: [[316, 8, 'on the march into Pannonia', 'pannonia'], [316, 9, 'at Cibalae', 'pannonia'], [316, 10, 'at Sirmium', 'pannonia'], [316, 11, 'in Thrace', 'macedonia'],
      [317, 1, 'at Serdica', 'moesia']],
    stops: [
      { id: 'comes_cibalae', year: 316, month: 9, at: 'at Cibalae', province: 'pannonia' },
      { id: 'comes_valens', year: 316, month: 11, at: 'in Thrace', province: 'macedonia' },
    ],
    perils: { fever: 0.06, ambush: 0.1 }, title: 'Constantine\'s first war with Licinius',
  },
  // Anonymus Valesianus 5.20–29 (Hadrianopolis on 3 July 324, the wound in the thigh; Crispus' fleet; Chrysopolis on 18
  // September; Licinius at Nicomedia gives himself up at his wife Constantia's pleading); Zosimus 2.22–28; Eusebius,
  // Life of Constantine 2.6–19
  {
    id: 'it_constantinus3', caesar: ['constantine'], within: true, young: true,
    from: [324, 5], to: [324, 11], join: [324, 5], home: [324, 10],
    provinces: ['macedonia', 'asia'], powers: [],
    route: [[324, 5, 'on the march into Thrace', 'macedonia'], [324, 6, 'at Hadrianopolis', 'macedonia'], [324, 7, 'before Byzantium', 'macedonia'],
      [324, 8, 'at Chrysopolis', 'asia'], [324, 9, 'at Nicomedia', 'asia']],
    stops: [
      { id: 'comes_hadrianopolis', year: 324, month: 6, at: 'at Hadrianopolis', province: 'macedonia' },
      { id: 'comes_constantia', year: 324, month: 8, at: 'at Nicomedia', province: 'asia', map: 'Nicomedia' },
    ],
    perils: { fever: 0.06, ambush: 0.1 }, title: 'Constantine\'s last war with Licinius',
  },
];

/** The leg of a journey the Caesar with this history key is on in that month, if any. */
export function iterAt(year: number, month: number, hist: string | undefined): Iter | undefined {
  if (!hist) return undefined;
  const t = ymIndex(year, month);
  return ITINERA.find((it) => it.caesar.includes(hist) && t >= ymIndex(...it.from) && t < ymIndex(...it.to));
}

/** Where the Caesar with this history key is in that month while a dated journey has him away from Rome: the phrase
 *  ("at Antioch") and the province it lies in ("syria"); undefined while he is not on one. Pure. */
export function caesarWhere(year: number, month: number, hist: string | undefined): { at: string; province: string } | undefined {
  const it = iterAt(year, month, hist);
  if (!it) return undefined;
  const t = ymIndex(year, month);
  let at: { at: string; province: string } | undefined;
  for (const [y, m, p, prov] of it.route) if (ymIndex(y, m) <= t) at = { at: p, province: prov };
  return at;
}

/** Where the Caesar with this history key is in that month, as a phrase ("at Antioch", "on the Danube at Carnuntum"),
 *  while a dated journey has him away from Rome; undefined while he is not on one. Pure. */
export function caesarAway(year: number, month: number, hist: string | undefined): string | undefined {
  return caesarWhere(year, month, hist)?.at;
}

/** The years a Caesar spent away from Rome outside the dated journeys above, as the sources date his camps, wars and
 *  courts (R461's list, moved here in R470 so the dinner table, the embassies and the World tab read one record):
 *  Tiberius in Campania and on Capri (Tacitus, Annals 4.57, 4.67); Gaius at Lugdunum (Suetonius, Gaius 17, 43–47); Nero
 *  in Greece (Suetonius, Nero 19, 22–24); Vespasian at Alexandria (Tacitus, Histories 4.81); Domitian against the Chatti,
 *  twice against the Dacians and against the Sarmatians (Suetonius, Domitian 6; Dio 67.3–7; Martial 7.5–8); Trajan
 *  wintering at the front in both Dacian wars (Dio 68.8–14; the months are his journeys above, it_dacicus and
 *  it_dacicus2, R479), then met by Osroes' envoys at Athens, at Satala and Elegeia,
 *  Antioch and beyond the Tigris (Dio 68.17–30); Hadrian's journeys (Historia Augusta, Hadrian 10–14; Dio 69.9–11); Marcus
 *  on the Danube and in the East (Dio 72.3–31); Severus in the East, in Egypt and at Eboracum (Dio 76.9–13, 77.11–15);
 *  Caracalla's last years, to his death on the road to Carrhae in April 217 (Dio 78.13–79.5); Alexander and Maximinus
 *  (Herodian 6.4–7.2); Decius in Moesia (Zosimus 1.23); Valerian at Antioch (Zosimus 1.32–36); Aurelian against Palmyra
 *  (Zosimus 1.50–61); and the courts of the late emperors, which were seldom in Rome at all (Lactantius, Deaths of the
 *  Persecutors 7.8–10, 17). Keyed by the Caesar's history key: [first year, last year, where]. */
export const CAESAR_YEARS: Record<string, [number, number, string][]> = {
  tiberius_c: [[26, 26, 'in Campania'], [27, 37, 'on Capri']],
  caligula: [[39, 39, 'at Lugdunum in Gaul']],
  nero_f: [[66, 67, 'in Greece']],
  vespasian: [[69, 69, 'at Alexandria']],
  domitian: [[83, 83, 'in his camp on the Rhine'], [85, 86, 'in his camp in Moesia'], [89, 89, 'in his camp on the Danube'], [92, 92, 'in his camp on the Danube']],
  trajan_f: [[101, 101, 'in his camp on the Danube'], [105, 106, 'in his camp in Dacia'], [113, 113, 'at Athens'], [114, 114, 'in his camp at Elegeia in Armenia'], [115, 115, 'at Antioch'], [116, 116, 'in his camp beyond the Tigris']],
  hadrian: [[117, 117, 'at Antioch'], [121, 121, 'in Gaul and on the Rhine'], [122, 122, 'at Tarraco in Spain'], [123, 123, 'in the East'], [124, 124, 'at Athens'],
    [128, 128, 'at Athens'], [129, 129, 'at Antioch'], [130, 130, 'in Egypt'], [131, 132, 'at Athens']],
  marcus: [[170, 174, 'in his camp on the Danube'], [175, 175, 'in the East'], [179, 180, 'in his camp on the Danube']],
  severus: [[198, 198, 'in Mesopotamia'], [199, 200, 'in Egypt'], [201, 201, 'at Antioch'], [208, 211, 'at Eboracum in Britain']],
  caracalla: [[213, 213, 'on the upper Rhine'], [214, 214, 'at Nicomedia'], [215, 215, 'at Antioch'], [216, 217, 'at Edessa']],
  macrinus: [[217, 218, 'at Antioch']], // he never came to Rome as emperor (Dio 79)
  elagabal: [[218, 218, 'on the road from Syria']],
  gordian: [[242, 242, 'on the road to the East'], [243, 244, 'with the army beyond the Euphrates']],
  philip_e: [[244, 244, 'on the road from the East'], [245, 246, 'on the Danube']],
  severus_a: [[231, 232, 'at Antioch'], [234, 235, 'at Moguntiacum on the Rhine']],
  maximinus: [[235, 235, 'in his camp on the Rhine'], [236, 238, 'at Sirmium']],
  decius: [[250, 251, 'in his camp in Moesia']],
  valerian: [[256, 260, 'at Antioch']],
  claudius_g: [[269, 270, 'in his camp on the Danube']],
  aurelian: [[272, 272, 'in the East']],
  tacitus_e: [[276, 276, 'in Asia, against the Goths']],
  florian: [[276, 276, 'in Cilicia with the army']],
  diocletian: [[285, 305, 'at Nicomedia']], diocletian_r: [[285, 305, 'at Nicomedia']],
  constantius: [[293, 306, 'at Treveri']],
  galerius: [[293, 311, 'at Thessalonica']],
  licinius: [[308, 312, 'at Sirmium'], [313, 324, 'at Nicomedia']],
  constantine: [[306, 316, 'at Treveri'], [317, 323, 'at Serdica'], [324, 329, 'at Nicomedia'], [330, 337, 'at Constantinople']],
  constantine_y: [[317, 323, 'at Serdica'], [324, 329, 'at Nicomedia'], [330, 337, 'at Constantinople']],
  constans: [[337, 339, 'at Naissus and Sirmium'], [340, 349, 'at Milan and Treveri']],
  magnentius: [[350, 353, 'in Gaul and northern Italy']],
  constantius_ii: [[337, 350, 'at Antioch'], [351, 357, 'at Milan'], [358, 359, 'at Sirmium'], [360, 361, 'at Antioch']],
  julian: [[361, 361, 'at Constantinople'], [362, 363, 'at Antioch']],
  jovian: [[363, 363, 'in the East'], [364, 364, 'on the road through Asia']],
  valentinian: [[364, 366, 'at Milan'], [367, 375, 'at Treveri']],
  // R556. O. Seeck, Regesten der Kaiser und Päpste (1919); T. D. Barnes, in Antiquité Tardive 7 (1999), 165-174
  gratian: [[367, 380, 'at Treveri'], [381, 383, 'at Milan']],
  valentinian_ii: [[375, 378, 'at Sirmium'], [379, 387, 'at Milan'], [388, 388, 'at Thessalonica'], [389, 392, 'at Treveri and Vienne']],
  maximus_e: [[383, 387, 'at Treveri'], [388, 388, 'at Milan and Aquileia']],
  eugenius: [[392, 392, 'at Lugdunum'], [393, 394, 'at Milan']],
  theodosius: [[379, 380, 'at Thessalonica'], [381, 387, 'at Constantinople'], [388, 391, 'at Milan'], [392, 393, 'at Constantinople'], [394, 395, 'at Milan']],
  honorius: [[393, 393, 'at Constantinople'], [394, 401, 'at Milan'], [402, 423, 'at Ravenna']],
  johannes: [[423, 425, 'at Ravenna']],
  valentinian_iii: [[419, 422, 'at Ravenna'], [423, 424, 'at Constantinople'], [425, 439, 'at Ravenna'], [440, 440, 'at Rome'], [441, 449, 'at Ravenna']],
};

/** Where the list above puts the Caesar with this history key for the whole of that year, or undefined. Pure. */
export function awayInYear(year: number, hist: string | undefined): string | undefined {
  return hist ? CAESAR_YEARS[hist]?.find(([a, b]) => a <= year && year <= b)?.[2] : undefined;
}

/** Where the Caesar with this history key is in that month, if not in Rome: a dated journey decides the months of any
 *  year it touches (Trajan is in Rome until October 113, at Athens after), and the year list the rest; a leg that lies
 *  `within` a longer absence leaves the months outside it to the year list. Pure. */
export function caesarAwayAt(year: number, month: number, hist: string | undefined): string | undefined {
  if (!hist) return undefined;
  const road = caesarAway(year, month, hist);
  if (road) return road;
  // Constantine and Licinius at Milan, February 313; Constantine was back at Treveri by the end of May (Lactantius, Deaths of the Persecutors 45, 48)
  if (hist.startsWith('constantine') && year === 313 && month >= 1 && month <= 3) return 'at Milan';
  const touches = ITINERA.some((it) => !it.within && it.caesar.includes(hist) && ymIndex(...it.from) <= ymIndex(year, 11) && ymIndex(year, 0) < ymIndex(...it.to));
  return touches ? undefined : awayInYear(year, hist);
}
