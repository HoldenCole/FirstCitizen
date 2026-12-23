// What the province maps (ui/provinceMap.tsx) show for each of the game's provinces: a border drawn by hand,
// its towns, the peoples beyond it, where trouble comes from and where the legions camp. All [lon, lat].

import type { Retold } from './histwars';
import { ARELATE_FROM, TOWN_GONE } from './occidens';

type LonLat = [number, number];
export type PlaceKind = 'cap' | 'city' | 'town' | 'ruin';
/** A place that remembers a day of a dated great war (Round 495; data/histwars.ts retell): its line as the day went in
 *  this game, and the place as it was before the day while the day is still to come (ui/provinceMap.tsx asTold). */
export interface PlaceDay extends Retold { before?: { kind?: PlaceKind; note?: string; desc?: string } }
export interface Place {
  name: string;
  at: LonLat;
  kind: PlaceKind;
  /** a few words under the name */
  note?: string;
  /** a line for the panel when the place is selected */
  desc?: string;
  /** shown only from / until a year; `ruin` places can come back as cities */
  from?: number;
  to?: number;
  /** write the name to the left of the mark, where the right is crowded */
  left?: boolean;
  /** the day of a dated great war its line tells of (Round 495) */
  day?: PlaceDay;
}
export interface ProvinceDetail {
  border: LonLat[];
  places: Place[];
  /** names written beyond the border */
  peoples: { name: string; at: LonLat; from?: number; to?: number }[];
  /** where raiders and invaders come from, and where they head */
  threat?: { from: LonLat; to: LonLat };
  /** where the legions guard the frontier */
  camp: LonLat;
  sea?: { pts: LonLat[]; label: string; ship: LonLat; labelAt: LonLat };
}

const town = (name: string, lon: number, lat: number, note?: string, desc?: string, from?: number, to?: number): Place => ({ name, at: [lon, lat], kind: 'town', note, desc, from, to });
const city = (name: string, lon: number, lat: number, note?: string, desc?: string, from?: number, to?: number): Place => ({ name, at: [lon, lat], kind: 'city', note, desc, from, to });
const left = (p: Place): Place => ({ ...p, left: true });
/** The place remembers a day of a dated great war (Round 495). */
const day = (p: Place, d: PlaceDay): Place => ({ ...p, day: d });
/** The seat of government; a seat that moved (data/mapRegions.ts LATER_SEATS, capitalIn) is dated, the old seat to the
 *  year before the new one (`to` is the first year it no longer is), so the map marks the seat of each year. */
const cap = (name: string, lon: number, lat: number, note?: string, desc?: string, from?: number, to?: number): Place => ({ name, at: [lon, lat], kind: 'cap', note, desc, from, to });

export const PROVINCE_DETAIL: Record<string, ProvinceDetail> = {
  italia: {
    border: [[7.6, 43.8], [8.8, 44.35], [10.0, 44.0], [11.4, 44.1], [12.4, 44.2], [19.2, 40.5], [18.6, 39.6], [16.3, 37.6], [15.63, 37.95], [15.72, 38.35], [15.0, 39.5], [10.0, 42.0], [9.6, 43.6]],
    places: [
      cap('Roma', 12.5, 41.9, 'the city', 'The city of seven hills, and of a million mouths to feed.'),
      left(town('Ostia', 12.29, 41.75, 'the grain port', 'Where the grain fleets from Sicily, Africa and Egypt unload.')),
      left(city('Capua', 14.25, 41.08, undefined, 'Rich, proud and twice disloyal; its gladiator schools are the best in Italy.')),
      city('Neapolis', 14.25, 40.85, 'Greek', 'A Greek city still: philosophers, baths and villas on the bay.'),
      left(city('Tarentum', 17.24, 40.47, undefined, 'Once the greatest Greek city of Italy; its wool is still the finest.')),
      city('Brundisium', 17.94, 40.64, 'port for Greece', 'Where armies and governors take ship for Greece and the East.'),
      town('Ariminum', 12.57, 44.06, 'end of the Via Flaminia'),
      town('Arretium', 11.88, 43.46, 'red pottery'),
      town('Beneventum', 14.78, 41.13),
      // the Romans kept their corn and stores in the citadel of Cannae until Hannibal took it (Polybius 3.107.2–4)
      day(town('Cannae', 16.13, 41.3, '216 BC', 'Where Hannibal destroyed eight legions in an afternoon.'),
        { war: 'hannibal', chapter: 'cannae', yours: 'Where Hannibal destroyed eight legions under {your} command in an afternoon.', other: 'Where the Romans beat Hannibal in 216 BC.', before: { note: 'the granary', desc: 'A small hill town above the Aufidus, where the armies keep their corn.' } }),
      town('Rhegium', 15.65, 38.11, 'the strait'),
    ],
    peoples: [{ name: 'MARE TYRRHENUM', at: [11.2, 40.0] }, { name: 'MARE HADRIATICUM', at: [15.8, 42.9] }],
    threat: { from: [16.2, 40.25], to: [14.9, 41.15] },
    camp: [14.25, 41.2],
  },
  macedonia: {
    border: [[19.2, 42.1], [19.9, 42.25], [20.6, 42.3], [21.3, 42.25], [22.0, 42.15], [22.6, 42.0], [23.2, 41.8], [23.9, 41.6], [24.5, 41.45], [24.85, 41.2], [24.95, 40.85], [25.4, 40.2], [24.5, 37.0], [22.0, 36.2], [20.0, 37.0], [19.1, 39.8], [18.9, 41.4]],
    places: [
      cap('Thessalonica', 22.94, 40.64, undefined, 'The governor\'s seat and treasury, on the Via Egnatia where it meets the sea.'),
      city('Dyrrachium', 19.45, 41.32, 'port for Italy', 'Where the crossing from Brundisium lands; the Via Egnatia begins here.'),
      town('Apollonia', 19.47, 40.72, 'a school town', 'Young Romans come here to study Greek.'),
      city('Amphipolis', 23.85, 40.82),
      town('Philippi', 24.29, 41.01, undefined, 'Gold mines in the hills behind it.'),
      town('Stobi', 21.97, 41.55, 'the road north', 'A market town where the road north leaves the Axius; raiders come this way.'),
      town('Heraclea', 21.34, 41.01),
      city('Larissa', 22.42, 39.64, 'Thessaly'),
      town('Delphi', 22.5, 38.48, 'the oracle', 'Apollo\'s oracle, older than Rome, poorer every year.'),
      town('Thebae', 23.32, 38.32),
      city('Athenae', 23.73, 37.98, 'a free city', 'A free city: philosophers, schools and old glory. Romans send their sons here.'),
      { name: 'Corinthus', at: [22.88, 37.9], kind: 'ruin', note: 'razed in 146 BC', desc: 'Sacked by Mummius in 146 BC; its bronzes fill Roman houses.', from: -146, to: -44 },
      city('Corinthus', 22.88, 37.9, 'a Roman colony', 'Refounded by Caesar as a colony of freedmen.', -44),
      city('Nicopolis', 20.73, 39.0, 'Actium', 'Augustus\' city of victory, built where his camp stood before Actium.', -29),
    ],
    peoples: [{ name: 'DARDANI', at: [21.1, 42.55] }, { name: 'SCORDISCI', at: [20.2, 43.2], to: 0 }, { name: 'THRACES', at: [25.9, 42.2], to: 46 }, { name: 'MARE AEGAEUM', at: [25.4, 38.6] }, { name: 'MARE IONIUM', at: [19.3, 38.2] }],
    threat: { from: [21.2, 42.45], to: [21.9, 41.72] },
    camp: [21.97, 41.55],
    sea: { pts: [[17.94, 40.64], [18.7, 40.95], [19.4, 41.3]], label: 'from Brundisium · a day\'s sail', ship: [18.9, 41.05], labelAt: [18.0, 40.3] },
  },
  gallia_transalpina: {
    border: [[1.0, 42.55], [0.85, 43.1], [1.0, 43.6], [1.45, 44.0], [2.1, 44.05], [2.9, 44.25], [3.55, 44.55], [4.15, 45.05], [4.55, 45.55], [5.2, 45.95], [6.0, 46.25], [6.75, 46.1], [7.0, 45.5], [6.85, 45.0], [6.95, 44.55], [7.3, 44.15], [7.6, 43.8], [7.7, 43.3], [5.5, 42.6], [3.25, 42.35], [1.75, 42.4]],
    places: [
      cap('Narbo', 3.0, 43.18, 'Narbo Martius', 'The first Roman colony beyond the Alps, on the road to Spain.', undefined, ARELATE_FROM),
      cap('Arelate', 4.63, 43.68, 'the prefect of the Gauls', 'The prefect sat at Trier until the Rhine was given up. Now he sits here, near the sea.', ARELATE_FROM),
      city('Narbo', 3.0, 43.18, 'Narbo Martius', 'The first Roman colony beyond the Alps, on the road to Spain.', ARELATE_FROM),
      city('Massilia', 5.37, 43.3, 'Greek ally', 'An old Greek city and Rome\'s oldest friend in Gaul; its ships carry your supplies.'),
      town('Arelate', 4.63, 43.68, 'on the Rhodanus', undefined, undefined, ARELATE_FROM),
      town('Nemausus', 4.36, 43.84),
      city('Tolosa', 1.44, 43.6, 'its temple gold', 'In 106 BC its temple gold was seized, and lost on the road to Massilia.', undefined, TOWN_GONE.Tolosa),
      day(town('Aquae Sextiae', 5.45, 43.53, 'the hot springs', 'Rome\'s first fort in Gaul; Marius destroyed the Teutones here in 102 BC.'),
        { war: 'cimbri', chapter: 'aquae', yours: 'Rome\'s first fort in Gaul; {you} destroyed the Teutones here in 102 BC.', other: 'Rome\'s first fort in Gaul; the Teutones beat a Roman army here in 102 BC.', before: { desc: 'Rome\'s first fort in Gaul, built by the hot springs.' } }),
      town('Vienna', 4.87, 45.52, 'of the Allobroges'),
      day(town('Arausio', 4.81, 44.14, undefined, 'In 105 BC two Roman armies were destroyed here by the Cimbri.'),
        { war: 'cimbri', chapter: 'arausio', yours: 'In 105 BC the Cimbri destroyed a Roman army under {your} command here.', other: 'In 105 BC a Roman army beat the Cimbri here.', before: { desc: 'A Gallic town on the road up the Rhone valley.' } }),
      town('Forum Iulii', 6.74, 43.43, 'the fleet', undefined, -49),
    ],
    peoples: [{ name: 'GALLIA COMATA', at: [2.4, 45.9], to: -51 }, { name: 'ARVERNI', at: [2.9, 45.3], to: -51 }, { name: 'MARE NOSTRUM', at: [4.6, 42.7] }],
    threat: { from: [5.4, 46.3], to: [4.9, 44.5] },
    camp: [5.45, 43.75],
  },
  gallia_cisalpina: {
    border: [[6.9, 45.6], [7.2, 46.2], [8.5, 46.4], [10.3, 46.5], [11.5, 46.7], [12.6, 46.6], [13.7, 45.9], [13.6, 45.6], [12.4, 44.2], [11.4, 44.1], [10.0, 44.0], [8.8, 44.35], [7.7, 44.1], [7.0, 44.3], [7.1, 45.0]],
    places: [
      cap('Mediolanum', 9.19, 45.46, undefined, 'The chief town of the Insubres, growing fat on the trade of the Po.'),
      town('Placentia', 9.69, 45.05, 'a Latin colony'),
      town('Cremona', 10.02, 45.13),
      city('Bononia', 11.34, 44.49, 'on the Via Aemilia'),
      town('Ravenna', 12.2, 44.42, 'in the marshes', 'Safe in its marshes; the Adriatic fleet will be based here.'),
      city('Aquileia', 13.37, 45.77, 'gate to the east', 'The frontier colony toward the Alps and Illyricum.', -181),
      town('Verona', 10.99, 45.44),
      city('Patavium', 11.88, 45.41, 'Livy\'s town'),
      town('Augusta Taurinorum', 7.68, 45.07, undefined, undefined, -27),
    ],
    peoples: [{ name: 'RAETI', at: [10.3, 46.9], to: -15 }, { name: 'LIGURES', at: [8.4, 44.6], to: -100 }],
    threat: { from: [11.2, 47.0], to: [11.0, 45.8] },
    camp: [13.37, 45.9],
  },
  hispania_citerior: {
    border: [[-9.5, 43.8], [-1.8, 43.4], [0.0, 42.7], [1.7, 42.5], [3.3, 42.4], [3.5, 41.5], [0.5, 40.0], [0.2, 38.7], [-0.9, 37.5], [-2.2, 37.1], [-3.0, 37.9], [-4.0, 38.6], [-5.5, 39.6], [-6.6, 40.6], [-7.0, 41.9], [-8.9, 42.1], [-9.5, 42.9]],
    places: [
      // the seat moves to Tarraco with Augustus' settlement of 27 BC (Pliny, Natural History 3.21; Strabo 3.4.7), as
      // capitalIn has it (data/mapRegions.ts LATER_SEATS)
      cap('Carthago Nova', -0.98, 37.6, 'the silver port', 'Hannibal\'s capital once; the silver mines around it pay for half of Spain.', undefined, -27),
      city('Carthago Nova', -0.98, 37.6, 'the silver port', 'Hannibal\'s capital once; the silver mines around it pay for half of Spain.', -27),
      city('Tarraco', 1.25, 41.12, 'the Scipios\' base', undefined, undefined, -27),
      cap('Tarraco', 1.25, 41.12, 'the governor\'s seat', 'The Scipios\' base, and since Augustus\' settlement the seat of the province.', -27),
      town('Saguntum', -0.27, 39.68, undefined, 'Hannibal\'s siege of it began the Second Punic War.'),
      town('Numantia', -2.44, 41.81, 'Celtiberian stronghold', 'The Celtiberian stronghold that held out for twenty years.', undefined, -133),
      day({ name: 'Numantia', at: [-2.44, 41.81], kind: 'ruin', note: 'razed in 133 BC', desc: 'Starved out and burned by Scipio Aemilianus.', from: -133 },
        { war: 'numantia', chapter: 'fall', yours: 'Starved out and burned by {you}.', other: 'Starved out and burned at last, after the Romans were beaten at its walls.', before: { kind: 'town', note: 'Celtiberian stronghold', desc: 'The Celtiberian stronghold that held out for twenty years.' } }),
      town('Emporiae', 3.1, 42.13, 'Greek harbour'),
      city('Caesaraugusta', -0.88, 41.65, 'on the Iberus', undefined, -14),
      town('Toletum', -4.02, 39.86, 'steel'),
    ],
    peoples: [{ name: 'CANTABRI', at: [-4.4, 43.15], to: -19 }, { name: 'ASTURES', at: [-6.2, 43.1], to: -19 }, { name: 'VACCAEI', at: [-4.8, 41.7], to: -50 }, { name: 'MARE BALEARICUM', at: [2.3, 40.2] }],
    threat: { from: [-4.6, 42.9], to: [-2.6, 41.9] },
    camp: [-1.6, 41.6],
  },
  hispania_ulterior: {
    border: [[-9.6, 42.0], [-7.0, 41.9], [-6.6, 40.6], [-5.5, 39.6], [-4.0, 38.6], [-3.0, 37.9], [-2.2, 37.1], [-1.6, 36.5], [-6.5, 35.8], [-9.9, 37.0]],
    places: [
      cap('Corduba', -4.78, 37.88, 'on the Baetis', 'The governor\'s seat, at the head of the navigable Baetis.'),
      city('Gades', -6.29, 36.53, 'Phoenician, rich', 'Older than Rome, richer than most of it; its shipowners trade beyond the Pillars.'),
      city('Hispalis', -5.98, 37.39),
      left(town('Italica', -6.04, 37.44, 'veterans\' town', 'Scipio\'s veterans settled here; it will give Rome emperors.')),
      town('Olisipo', -9.14, 38.72, 'on the Tagus'),
      city('Emerita Augusta', -6.34, 38.92, 'veterans\' colony', undefined, -25),
    ],
    peoples: [{ name: 'LUSITANI', at: [-7.9, 40.3], to: -60 }, { name: 'MAURI', at: [-5.6, 35.3] }, { name: 'OCEANUS', at: [-10.0, 38.0] }],
    threat: { from: [-7.6, 39.7], to: [-5.9, 38.1] },
    camp: [-5.8, 38.3],
  },
  sicilia: {
    border: [[12.2, 38.4], [15.6, 38.4], [15.6, 36.4], [12.2, 36.4]],
    places: [
      // the praetor sits at Lilybaeum while Syracuse is a kingdom of its own, and in Hiero's palace at Syracuse from
      // Marcellus' capture of the city (Livy 21.49–51, 25.31; Cicero, Verrines 2.4.118), as capitalIn has it (data/
      // mapRegions.ts LATER_SEATS)
      cap('Lilybaeum', 12.44, 37.8, 'the praetor\'s seat', 'The western port, a day\'s sail from Africa: the old Punic base, where the praetor and the fleet wait for Carthage.', undefined, -211),
      town('Lilybaeum', 12.44, 37.8, 'toward Africa', 'The western port, a day\'s sail from Africa; one of the province\'s two quaestors sits here.', -211),
      city('Syracusae', 15.29, 37.08, 'its own masters', 'The greatest city of Sicily, and no part of the province: Syracuse keeps its own rulers and its own treaty with Rome.', undefined, -211),
      cap('Syracusae', 15.29, 37.08, 'the great harbour', 'The greatest city of Sicily; Archimedes\' engines defended it against Marcellus.', -211),
      city('Panormus', 13.36, 38.12),
      town('Messana', 15.55, 38.19, 'the strait'),
      city('Agrigentum', 13.58, 37.31, 'temples'),
      town('Catana', 15.09, 37.5, 'under Aetna'),
      // Ceres' own town, by the lake and meadows where Proserpina was carried off (Cicero, Against Verres 2.4.106–107),
      // until Eunus' slaves rose there in 135 BC (Diodorus 34/35.2.10–16)
      town('Henna', 14.28, 37.57, 'the shrine of Ceres', 'In the hills at the heart of the grain lands: Ceres\' own town, near the lake and the meadows where men say her daughter was carried off below the earth.', undefined, -135),
      town('Henna', 14.28, 37.57, 'slave revolts', 'In the hills at the heart of the grain lands; the slave war began here in 135 BC.', -135),
    ],
    peoples: [{ name: 'MARE AFRICUM', at: [13.1, 36.7] }, { name: 'ITALIA', at: [16.1, 38.6] }],
    threat: { from: [14.0, 37.8], to: [14.25, 37.6] },
    camp: [14.6, 37.4],
  },
  sardinia: {
    border: [[8.0, 38.8], [9.9, 38.8], [9.9, 43.1], [8.4, 43.1]],
    places: [
      cap('Caralis', 9.11, 39.22, undefined, 'The port and the governor\'s seat; fever haunts the marshes.'),
      town('Olbia', 9.5, 40.92),
      town('Tharros', 8.44, 39.87, 'Punic'),
      town('Nora', 9.01, 38.98),
      town('Aleria', 9.51, 42.09, 'Corsica'),
    ],
    peoples: [{ name: 'the hill tribes', at: [9.25, 40.25] }, { name: 'MARE SARDOUM', at: [7.6, 39.8] }],
    threat: { from: [9.3, 40.25], to: [9.0, 39.5] },
    camp: [9.0, 39.6],
  },
  africa: {
    border: [[8.3, 37.1], [8.5, 36.0], [8.3, 35.2], [9.0, 34.6], [10.3, 34.0], [11.3, 33.6], [12.0, 35.6], [11.3, 37.3], [9.7, 37.6]],
    places: [
      // the proconsul sits at Utica while Carthage lies in ruins (Strabo 17.3.13), and at Carthage once Augustus has
      // peopled Caesar's colony, 29 BC (Dio 52.43.1; Strabo 17.3.15), as capitalIn has it (data/mapRegions.ts LATER_SEATS)
      cap('Utica', 10.06, 37.06, undefined, 'The governor\'s seat while Carthage lay in ruins.', undefined, -29),
      city('Utica', 10.06, 37.06, 'the old seat', 'The governor\'s seat while Carthage lay in ruins.', -29),
      { name: 'Carthago', at: [10.32, 36.85], kind: 'ruin', note: 'razed in 146 BC', desc: 'Destroyed and cursed in 146 BC; Caesar and Augustus will rebuild it.', from: -146, to: -44 },
      city('Carthago', 10.32, 36.85, 'rebuilt by Caesar', 'Rebuilt as a Roman colony on Caesar\'s order.', -44, -29),
      cap('Carthago', 10.32, 36.85, 'rebuilt by Caesar', 'Rebuilt as a Roman colony, now the capital of Africa.', -29),
      city('Hadrumetum', 10.64, 35.83),
      town('Thapsus', 11.04, 35.62, undefined, 'A harbour town on the coast south of Hadrumetum.', undefined, -46),
      town('Thapsus', 11.04, 35.62, '46 BC', 'Caesar crushed the last Pompeians here in 46 BC.', -46),
      day(town('Zama', 9.2, 36.3, '202 BC', 'Where Scipio beat Hannibal and ended the war.'),
        { war: 'hannibal', chapter: 'zama', yours: 'Where {you} beat Hannibal and ended the war.', other: 'Where Hannibal beat the Romans; the war ended two years later all the same.' }),
    ],
    peoples: [{ name: 'NUMIDAE', at: [7.2, 35.8], to: -46 }, { name: 'GAETULI', at: [8.6, 33.6] }, { name: 'MARE AFRICUM', at: [11.6, 36.8] }],
    threat: { from: [7.6, 35.6], to: [9.4, 36.2] },
    camp: [9.4, 36.0],
  },
  asia: {
    border: [[26.0, 40.6], [27.5, 40.6], [29.3, 40.8], [29.9, 40.3], [30.5, 39.5], [30.6, 38.5], [30.3, 37.3], [29.2, 36.6], [28.2, 36.6], [27.0, 36.6], [25.9, 37.8], [26.0, 39.5]],
    places: [
      cap('Ephesus', 27.34, 37.94, 'Artemis\' city', 'The temple of Artemis, the banks of Asia and the proconsul\'s seat.'),
      city('Pergamum', 27.18, 39.12, 'the old kingdom', 'Capital of the kings who left their kingdom to Rome.'),
      city('Smyrna', 27.14, 38.42),
      city('Miletus', 27.28, 37.53),
      town('Sardis', 28.04, 38.49, 'Croesus\' gold'),
      town('Halicarnassus', 27.42, 37.04, 'the Mausoleum'),
      town('Laodicea', 29.11, 37.83, 'wool and banks'),
      city('Cyzicus', 27.89, 40.38),
    ],
    peoples: [{ name: 'BITHYNIA', at: [30.4, 40.8], to: -74 }, { name: 'GALATAE', at: [31.6, 39.4] }, { name: 'MARE AEGAEUM', at: [25.6, 38.4] }, { name: 'RHODOS', at: [28.0, 36.15] }],
    threat: { from: [31.4, 39.7], to: [29.4, 38.7] },
    camp: [29.2, 38.9],
  },
  cilicia: {
    border: [[32.2, 36.4], [32.4, 37.0], [33.5, 37.5], [35.0, 37.6], [36.0, 37.3], [36.4, 36.7], [36.2, 36.4], [35.6, 36.5], [34.3, 36.1], [33.0, 35.9]],
    places: [
      cap('Tarsus', 34.9, 36.92, 'on the Cydnus', 'Where Cleopatra sailed up the Cydnus to meet Antony.'),
      town('Seleucia', 33.93, 36.38, 'on the Calycadnus'),
      town('Issus', 36.17, 36.85, '333 BC', 'Where Alexander beat Darius.'),
      town('Mopsuestia', 35.62, 36.96),
      town('Corycus', 34.15, 36.46, 'pirate coast', 'The rocky coast where the pirates kept their strongholds.'),
    ],
    peoples: [{ name: 'ISAURI', at: [32.7, 37.6] }, { name: 'CYPRUS', at: [33.3, 35.15] }, { name: 'SYRIA', at: [36.7, 35.9], to: -64 }],
    threat: { from: [33.2, 35.7], to: [34.1, 36.35] },
    camp: [34.6, 37.1],
    sea: { pts: [[32.0, 35.3], [33.0, 35.8], [33.9, 36.25]], label: 'pirate galleys', ship: [32.7, 35.6], labelAt: [31.0, 35.1] },
  },
  syria: {
    border: [[36.0, 37.3], [37.5, 37.0], [38.5, 36.6], [39.0, 35.5], [38.6, 34.0], [37.5, 33.0], [36.5, 32.0], [35.9, 31.2], [34.9, 31.2], [34.3, 31.3], [34.9, 32.8], [35.6, 34.6], [35.8, 35.9], [36.2, 36.4], [36.4, 36.7]],
    places: [
      cap('Antiochia', 36.16, 36.2, 'on the Orontes', 'The third city of the world: colonnades, races and riots.'),
      city('Damascus', 36.3, 33.5),
      city('Tyrus', 35.2, 33.27, 'purple dye'),
      town('Sidon', 35.37, 33.56, 'glass'),
      city('Hierosolyma', 35.23, 31.78, 'the Temple', 'The city of the Jews and their single god.', undefined, 70),
      town('Hierosolyma', 35.23, 31.78, 'the Temple burned', 'Titus took the city and burned the Temple in AD 70; a legion camps in the ruins.', 70, 132),
      town('Aelia Capitolina', 35.23, 31.78, 'Hadrian\'s colony', 'Refounded by Hadrian as a Roman colony; no Jew may enter it.', 132),
      city('Palmyra', 38.27, 34.55, 'the caravan city', 'An oasis city that grows rich on the caravans from Parthia.'),
      town('Apamea', 36.4, 35.42, 'elephants'),
      town('Berytus', 35.5, 33.9, 'a veterans\' colony', undefined, -14),
      town('Caesarea', 34.89, 32.5, 'Herod\'s harbour', undefined, -10),
      town('Zeugma', 37.88, 37.06, 'the Euphrates crossing', 'Where the road crosses the Euphrates toward Parthia.'),
    ],
    peoples: [{ name: 'PARTHI', at: [40.4, 35.4], to: 224 }, { name: 'PERSAE', at: [40.4, 35.4], from: 224 }, { name: 'ARABES', at: [38.2, 31.4] }, { name: 'MARE NOSTRUM', at: [33.8, 34.2] }],
    threat: { from: [39.6, 35.8], to: [37.9, 36.3] },
    camp: [37.88, 36.85],
  },
  aegyptus: {
    border: [[25.2, 31.6], [27.0, 31.3], [29.0, 31.0], [30.5, 31.7], [32.3, 31.3], [34.2, 31.3], [33.2, 30.0], [32.4, 29.9], [32.4, 28.0], [31.6, 27.0], [30.6, 27.0], [30.3, 28.5], [29.5, 29.5], [28.5, 30.2], [26.5, 30.5]],
    places: [
      cap('Alexandria', 29.92, 31.2, 'the Pharos', 'The Library, the lighthouse, and the grain that feeds Rome.'),
      city('Memphis', 31.25, 29.85, 'the pyramids', 'The old capital, under the pyramids.'),
      town('Pelusium', 32.55, 31.04, 'gate to Syria'),
      town('Naucratis', 30.6, 30.9),
      town('Arsinoe', 30.84, 29.31, 'the Fayum'),
      town('Oxyrhynchus', 30.66, 28.54),
    ],
    peoples: [{ name: 'BLEMMYES', at: [33.4, 27.6] }, { name: 'ARABIA', at: [34.6, 29.6] }, { name: 'MARE NOSTRUM', at: [28.3, 32.2] }],
    threat: { from: [33.0, 27.4], to: [31.9, 28.4] },
    camp: [29.98, 31.12],
  },
  pannonia: {
    border: [[13.9, 45.6], [14.4, 46.4], [15.6, 46.7], [16.2, 47.6], [16.9, 48.1], [17.9, 47.8], [18.9, 47.8], [18.9, 46.9], [18.8, 45.9], [19.4, 45.2], [19.2, 44.9], [17.3, 45.0], [15.7, 45.1], [14.6, 45.3]],
    places: [
      cap('Carnuntum', 16.92, 48.11, 'on the Danube', 'The legions\' fortress on the Danube, facing the Marcomanni.'),
      town('Siscia', 16.37, 45.48, 'a mint'),
      city('Sirmium', 19.61, 44.97, 'emperors\' town', 'The great base for the Danube wars; emperors winter here.'),
      town('Aquincum', 19.04, 47.56, 'on the Danube', undefined, 89),
      town('Poetovio', 15.87, 46.42),
      town('Savaria', 16.62, 47.23),
      town('Emona', 14.51, 46.05),
    ],
    peoples: [{ name: 'MARCOMANNI', at: [16.3, 48.8] }, { name: 'QUADI', at: [18.3, 48.5] }, { name: 'IAZYGES', at: [20.3, 46.6] }],
    threat: { from: [17.6, 48.7], to: [17.1, 47.9] },
    camp: [16.95, 47.95],
  },
  dacia: {
    border: [[21.0, 45.0], [21.5, 46.3], [22.3, 47.4], [23.8, 47.6], [25.0, 47.4], [25.5, 46.6], [25.9, 45.6], [24.6, 45.2], [23.5, 44.6], [22.6, 44.7], [21.4, 44.8]],
    places: [
      cap('Sarmizegetusa', 23.31, 45.62, 'Ulpia Traiana', 'Trajan\'s colony beside the old Dacian capital.'),
      city('Apulum', 23.57, 46.07, 'the legion'),
      town('Napoca', 23.6, 46.77),
      town('Porolissum', 23.17, 47.18, 'the frontier gate'),
      town('Drobeta', 22.66, 44.63, 'Trajan\'s bridge', 'Where Trajan\'s great bridge crosses the Danube.'),
      town('Potaissa', 23.76, 46.56),
    ],
    peoples: [{ name: 'DACI LIBERI', at: [24.5, 48.1] }, { name: 'ROXOLANI', at: [27.4, 46.3] }, { name: 'IAZYGES', at: [20.2, 46.4] }],
    threat: { from: [24.4, 48.1], to: [23.6, 47.3] },
    camp: [23.25, 47.05],
  },
  // the lower Danube from Singidunum to the delta, with the Haemus behind it (data/world.ts moesia)
  moesia: {
    border: [[19.4, 44.85], [20.5, 44.8], [21.6, 44.65], [22.6, 44.62], [22.9, 44.0], [24.0, 43.75], [25.4, 43.65], [26.6, 44.05], [27.3, 44.12], [28.0, 44.35], [28.1, 45.2], [29.5, 45.15], [28.6, 43.4], [27.9, 42.75], [26.0, 42.8], [24.0, 42.9], [22.5, 42.5], [21.0, 42.6], [19.6, 43.5]],
    places: [
      cap('Novae', 25.38, 43.61, 'the legions\' fortress', 'The legions\' fortress on the lower Danube, facing the Dacians and the horsemen of the steppe.'),
      city('Viminacium', 21.21, 44.74, 'the Seventh legion', 'The fortress where the road down the Danube meets the road to Naissus.'),
      town('Singidunum', 20.46, 44.82, 'where the Savus meets the Danube'),
      town('Oescus', 24.48, 43.7, 'a legion\'s camp'),
      town('Ratiaria', 22.9, 43.82),
      town('Durostorum', 27.27, 44.12, 'on the Danube'),
      town('Tomis', 28.65, 44.17, 'Ovid\'s exile', 'A Greek town on the Black Sea, where Augustus sent the poet Ovid.'),
      town('Naissus', 21.9, 43.32, 'the road south'),
      town('Nicopolis ad Istrum', 25.6, 43.2, 'Trajan\'s victory', undefined, 102),
      town('Marcianopolis', 27.6, 43.2, undefined, undefined, 106),
    ],
    peoples: [{ name: 'DACI', at: [24.0, 45.3], to: 106 }, { name: 'IAZYGES', at: [20.5, 45.5], from: 50 }, { name: 'ROXOLANI', at: [27.6, 45.7], from: 60, to: 300 }, { name: 'BASTARNAE', at: [28.6, 46.1], to: 280 }, { name: 'CARPI', at: [25.8, 46.0], from: 238, to: 320 }, { name: 'GOTHI', at: [27.0, 45.3], from: 238 }, { name: 'PONTUS EUXINUS', at: [29.6, 43.4] }],
    threat: { from: [25.6, 45.0], to: [25.4, 43.9] },
    camp: [25.3, 43.72],
  },
  britannia: {
    border: [[-6.4, 49.6], [1.0, 50.4], [1.9, 51.1], [2.2, 52.8], [0.6, 54.0], [-1.2, 55.0], [-3.0, 55.0], [-3.9, 54.2], [-5.1, 53.6], [-5.8, 51.8]], // drawn wide of the coasts (the land cuts it), so the line shows only across the north
    places: [
      cap('Londinium', -0.1, 51.5, 'on the Tamesis', 'A merchants\' town grown into the capital of the province.'),
      city('Camulodunum', 0.9, 51.89, 'the first colony'),
      city('Eboracum', -1.08, 53.96, 'the legion of the north', 'The fortress that holds the north.'),
      town('Deva', -2.89, 53.19, 'a fortress'),
      town('Aquae Sulis', -2.36, 51.38, 'the hot spring'),
      town('Isca', -2.96, 51.61, 'a fortress'),
      town('Verulamium', -0.36, 51.75),
    ],
    peoples: [{ name: 'CALEDONII', at: [-3.9, 56.1] }, { name: 'HIBERNIA', at: [-6.6, 53.3] }, { name: 'OCEANUS', at: [2.8, 53.6] }],
    threat: { from: [-3.4, 56.0], to: [-2.6, 55.1] },
    camp: [-1.4, 54.7],
  },
};

/** Where each kind of property stands. Those marked `city` go on the plan of Rome; those far away are listed beside the map. */
export const ESTATE_PLACES: Record<string, { at: LonLat; where: string; city?: [number, number]; far?: boolean; left?: boolean }> = {
  domus: { at: [12.49, 41.89], where: 'Rome', city: [163, 138] },
  insula: { at: [12.5, 41.895], where: 'the Subura', city: [177, 82] },
  bakery: { at: [12.5, 41.9], where: 'the Aventine', city: [126, 173] },
  workshop: { at: [12.5, 41.9], where: 'the Velabrum', city: [96, 121] },
  horrea: { at: [12.48, 41.88], where: 'the Tiber wharves', city: [66, 190] },
  baths: { at: [12.5, 41.9], where: 'the Esquiline', city: [218, 126] },
  farm: { at: [12.7, 41.79], where: 'near Tusculum' },
  olive: { at: [12.86, 42.32], where: 'the Sabine hills' },
  vineyard: { at: [13.95, 41.2], where: 'the Falernian slopes' },
  villa: { at: [14.07, 40.8], where: 'Baiae', left: true },
  ship: { at: [12.17, 41.7], where: 'Ostia' },
  brickworks: { at: [12.45, 42.12], where: 'up the Tiber' },
  ludus: { at: [14.25, 41.08], where: 'Capua' },
  latifundium: { at: [16.0, 41.0], where: 'Apulia', far: true },
  mine: { at: [-3.9, 38.0], where: 'the Spanish silver mines', far: true },
};
/** The plan of Rome on the estates map: hills on a 260 x 232 inset. */
export const ROME_HILLS: [string, number, number, number, number][] = [
  ['Quirinalis', 132, 44, 26, 12], ['Viminalis', 184, 58, 24, 11], ['Esquilinus', 210, 98, 27, 15], ['Capitolium', 100, 92, 26, 12],
  ['Palatium', 130, 138, 22, 14], ['Aventinus', 92, 166, 25, 12], ['Caelius', 200, 155, 24, 14],
];
export const ESTATES_VIEW: [number, number, number, number] = [11.7, 40.5, 15.3, 42.5];
export const ESTATES_TOWNS: Place[] = [
  town('Ostia', 12.29, 41.75, 'the grain port'), town('Tibur', 12.8, 41.96), town('Praeneste', 12.9, 41.84), town('Antium', 12.62, 41.45),
  town('Tarracina', 13.25, 41.29), city('Capua', 14.25, 41.08), town('Cumae', 14.05, 40.85), city('Neapolis', 14.25, 40.85), town('Pompeii', 14.49, 40.75),
  town('Beneventum', 14.78, 41.13),
];
