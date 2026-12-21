// R507, the living map: the roads and sea lanes a letter travels (engine/cursus.ts), in the manner of ORBIS, the
// Stanford Geospatial Network Model of the Roman World (W. Scheidel and E. Meeks; Scheidel, "The shape of the Roman
// world: modelling imperial connectivity", Journal of Roman Archaeology 27 (2014) 7–32). A few score towns and ports,
// joined by roads, ferries, sea lanes, the Nile and the monsoon road to India. Where a place is already on the map
// (data/mapRegions.ts CAPITALS, data/powers.ts seats, data/emporia.ts, engine/iterVitae.ts TOWNS), its node stands on
// the same point, so a road drawn to it ends on its mark.

export type LonLat = [number, number];
export type CursusMode = 'road' | 'ferry' | 'sea' | 'river' | 'monsoon';
export interface CursusNode {
  id: string;
  /** the name the game writes (the codebase's spelling where it has one) */
  name: string;
  lon: number;
  lat: number;
  /** a letter can take ship here */
  port: boolean;
  /** on an island: reached only by sea (an unmarked place is never joined to it by road) */
  isle: boolean;
  /** other names a place of the game may go by (a court's seat, a capital), for matching */
  aka: string[];
}
export interface CursusEdge {
  a: string;
  b: string;
  mode: CursusMode;
  /** a road's length against the straight line between its ends (mountains and deserts more) */
  k?: number;
  /** a fixed time, a to b (the Nile, the camel road, the monsoon), and back */
  days?: number;
  back?: number;
  /** a sea lane's turning points, a to b, so it keeps to the water */
  via?: LonLat[];
  /** the days of the year a ship sails a to b (the monsoon), and back */
  win?: [number, number];
  backWin?: [number, number];
}

// id, name, lon, lat, flags (p: a port, i: on an island), other names
type Row = [string, string, number, number, string?, string[]?];
const ROWS: Row[] = [
  // —— Italy, Sicily, Sardinia and the islands of exile ——
  ['roma', 'Rome', 12.5, 41.9, '', ['Roma']], ['ostia', 'Ostia', 12.29, 41.73, 'p'], ['puteoli', 'Puteoli', 14.12, 40.82, 'p', ['Dicaearchia']],
  ['capua', 'Capua', 14.25, 41.08], ['beneventum', 'Beneventum', 14.78, 41.13], ['cannae', 'Cannae', 16.13, 41.3],
  ['tarentum', 'Tarentum', 17.24, 40.47, 'p'], ['brundisium', 'Brundisium', 17.94, 40.64, 'p'], ['rhegium', 'Rhegium', 15.65, 38.11, 'p'],
  ['ariminum', 'Ariminum', 12.57, 44.06], ['bononia', 'Bononia', 11.34, 44.49], ['placentia', 'Placentia', 9.69, 45.05],
  ['mediolanum', 'Mediolanum', 9.19, 45.46], ['verona', 'Verona', 10.99, 45.44], ['aquileia', 'Aquileia', 13.37, 45.77, 'p'],
  ['pisae', 'Pisae', 10.4, 43.72, 'p'], ['genua', 'Genua', 8.93, 44.41, 'p'],
  // stations that keep a road on the land where the coast bends: the Via Popilia through Lucania and Bruttium, and the
  // coast road by Ravenna and Altinum
  ['muranum', 'Muranum', 16.14, 39.84], ['vibo', 'Vibo', 16.1, 38.67], ['ravenna', 'Ravenna', 12.2, 44.42], ['altinum', 'Altinum', 12.41, 45.55],
  ['pontia', 'Pontia', 12.96, 40.89, 'pi'], ['pandateria', 'Pandateria', 13.43, 40.79, 'pi'], ['planasia', 'Planasia', 10.1, 42.59, 'pi'],
  ['messana', 'Messana', 15.55, 38.19, 'p'], ['syracusae', 'Syracuse', 15.29, 37.08, 'p', ['Syracusae']], ['lilybaeum', 'Lilybaeum', 12.44, 37.8, 'p'],
  ['caralis', 'Caralis', 9.11, 39.22, 'pi'],
  // —— Gaul and the Rhine ——
  ['massilia', 'Massilia', 5.37, 43.3, 'p'], ['arelate', 'Arelate', 4.63, 43.68], ['narbo', 'Narbo', 3.0, 43.18, 'p'],
  ['tolosa', 'Tolosa', 1.44, 43.6], ['burdigala', 'Burdigala', -0.58, 44.84], ['lugdunum', 'Lugdunum', 4.83, 45.76],
  ['bibracte', 'Bibracte', 4.04, 46.92], ['gergovia', 'Gergovia', 3.12, 45.71, '', ['Nemossus']], ['agedincum', 'Agedincum', 3.28, 48.2],
  ['cenabum', 'Cenabum', 1.9, 47.9], ['andematunnum', 'Andematunnum', 5.33, 47.86], ['durocortorum', 'Durocortorum', 4.03, 49.26],
  ['samarobriva', 'Samarobriva', 2.3, 49.89], ['gesoriacum', 'Gesoriacum', 1.61, 50.73, 'p'], ['treveri', 'the Treveri', 6.64, 49.75],
  ['mogontiacum', 'Mogontiacum', 8.27, 50.0], ['ubii', 'the Ubii', 6.96, 50.94], ['vindelici', 'the Vindelici', 10.9, 48.37],
  // —— Britain ——
  ['rutupiae', 'Rutupiae', 1.33, 51.29, 'p'], ['londinium', 'Londinium', -0.09, 51.51], ['camulodunum', 'Camulodunum', 0.9, 51.89],
  ['eboracum', 'Eboracum', -1.08, 53.96], ['deva', 'Deva', -2.89, 53.19], ['luguvalium', 'Luguvalium', -2.93, 54.89],
  // —— Spain ——
  ['tarraco', 'Tarraco', 1.25, 41.12, 'p'], ['ilerda', 'Ilerda', 0.62, 41.62], ['salduba', 'Salduba', -0.88, 41.65],
  ['numantia', 'Numantia', -2.44, 41.81], ['asturica', 'Asturica', -6.05, 42.46], ['carthagonova', 'Carthago Nova', -0.98, 37.6, 'p'],
  ['corduba', 'Corduba', -4.78, 37.88], ['hispalis', 'Hispalis', -5.99, 37.39], ['gades', 'Gades', -6.29, 36.53, 'p'],
  ['emerita', 'Emerita', -6.34, 38.92], ['saguntum', 'Saguntum', -0.27, 39.68],
  // —— Africa ——
  ['utica', 'Utica', 10.06, 37.06, 'p'], ['carthago', 'Carthage', 10.32, 36.85, 'p', ['Carthago']], ['cirta', 'Cirta', 6.61, 36.37],
  ['iol', 'Iol', 2.19, 36.61, 'p', ['Caesarea']], ['tingis', 'Tingis', -5.81, 35.78, 'p'], ['leptis', 'Leptis', 14.29, 32.64, 'p'],
  ['cyrene', 'Cyrene', 21.86, 32.82, 'pi'],
  ['hadrumetum', 'Hadrumetum', 10.64, 35.83], ['tacapae', 'Tacapae', 10.1, 33.88], ['sabratha', 'Sabratha', 12.48, 32.79],
  ['pomaria', 'Pomaria', -1.32, 34.88], ['volubilis', 'Volubilis', -5.55, 34.07],
  // —— Egypt, Kush, Arabia and India ——
  ['alexandria', 'Alexandria', 29.92, 31.2, 'p'], ['pelusium', 'Pelusium', 32.55, 31.04, 'p'], ['coptos', 'Coptos', 32.83, 26.0],
  ['berenice', 'Berenice', 35.48, 23.91, 'p'], ['syene', 'Syene', 32.9, 24.09], ['meroe', 'Meroë', 33.75, 16.94, '', ['Meroe']],
  ['petra', 'Petra', 35.44, 30.33], ['hegra', 'Hegra', 37.95, 26.79], ['nagara', 'Nagara', 44.13, 17.49], ['mariba', 'Mariba', 45.33, 15.43],
  ['saphar', 'Saphar', 44.4, 14.2], ['ocelis', 'Ocelis', 43.4, 12.7, 'p'], ['muziris', 'Muziris', 76.2, 10.2, 'p'], ['modura', 'Modura', 78.12, 9.93],
  // —— Syria, Judaea, Mesopotamia, Armenia and Iran ——
  ['antiochia', 'Antiochia', 36.16, 36.2, '', ['Antioch']], ['seleucia', 'Seleucia', 35.93, 36.12, 'p'], ['tyrus', 'Tyre', 35.2, 33.27, 'p', ['Tyrus']],
  ['ptolemais', 'Ptolemais', 35.08, 32.92, 'p'], ['berytus', 'Berytus', 35.5, 33.89], ['tripolis', 'Tripolis', 35.84, 34.44],
  ['laodiceamaris', 'Laodicea by the Sea', 35.78, 35.52], ['issus', 'Issus', 36.17, 36.85], ['damascus', 'Damascus', 36.3, 33.51], ['palmyra', 'Palmyra', 38.27, 34.55],
  ['jerusalem', 'Jerusalem', 35.23, 31.78, '', ['Hierosolyma']], ['gaza', 'Gaza', 34.45, 31.5, 'p'], ['raphia', 'Raphia', 34.25, 31.29],
  ['zeugma', 'Zeugma', 37.88, 37.06], ['samosata', 'Samosata', 38.53, 37.52], ['melitene', 'Melitene', 38.32, 38.35],
  ['dura', 'Dura', 40.73, 34.75], ['ctesiphon', 'Ctesiphon', 44.58, 33.09], ['ecbatana', 'Ecbatana', 48.52, 34.8],
  ['rhagae', 'Rhagae', 51.43, 35.6], ['hecatompylos', 'Hecatompylos', 54.9, 36.5], ['tigranocerta', 'Tigranocerta', 41.1, 38.1],
  ['artaxata', 'Artaxata', 44.55, 39.88], ['harmozica', 'Harmozica', 44.72, 41.84], ['cabalaca', 'Cabalaca', 47.85, 40.98],
  ['phasis', 'Phasis', 41.67, 42.15, 'p'], ['trapezus', 'Trapezus', 39.72, 41.0, 'p'],
  // —— Asia Minor ——
  ['byzantium', 'Byzantium', 28.98, 41.01, 'p', ['Constantinopolis']], ['chalcedon', 'Chalcedon', 29.03, 40.99, 'p'],
  ['nicomedia', 'Nicomedia', 29.92, 40.77, 'p'], ['nicaea', 'Nicaea', 29.72, 40.43], ['ilium', 'Ilium', 26.24, 39.96],
  ['abydus', 'Abydus', 26.41, 40.19], ['sestus', 'Sestus', 26.41, 40.24], ['pergamon', 'Pergamon', 27.18, 39.13], ['adramyttium', 'Adramyttium', 27.02, 39.6],
  ['smyrna', 'Smyrna', 27.14, 38.42, 'p'], ['ephesus', 'Ephesus', 27.34, 37.94, 'p'], ['rhodus', 'Rhodes', 28.22, 36.44, 'pi', ['Rhodus']],
  ['pharmacussa', 'Pharmacussa', 27.09, 37.28, 'pi'], ['laodicea', 'Laodicea', 29.1, 37.84], ['iconium', 'Iconium', 32.49, 37.87],
  ['tyana', 'Tyana', 34.62, 37.83], ['tarsus', 'Tarsus', 34.9, 36.92, 'p'], ['coracesium', 'Coracesium', 31.99, 36.54, 'p'],
  ['ancyra', 'Ancyra', 32.86, 39.94], ['pessinus', 'Pessinus', 31.58, 39.33], ['sinope', 'Sinope', 35.15, 42.03, 'p'],
  ['amaseia', 'Amaseia', 35.83, 40.65], ['mazaca', 'Mazaca', 35.48, 38.72],
  // —— Greece, Macedonia, Thrace and the islands ——
  ['dyrrachium', 'Dyrrachium', 19.45, 41.32, 'p'], ['scodra', 'Scodra', 19.51, 42.07], ['pella', 'Pella', 22.52, 40.76],
  ['thessalonica', 'Thessalonica', 22.94, 40.64, 'p'], ['stobi', 'Stobi', 21.97, 41.55], ['philippi', 'Philippi', 24.28, 41.01],
  ['perinthus', 'Perinthus', 27.96, 40.98], ['bizye', 'Bizye', 27.73, 41.57], ['larissa', 'Larissa', 22.42, 39.64],
  ['delphi', 'Delphi', 22.5, 38.48], ['thermum', 'Thermum', 21.66, 38.57], ['athenae', 'Athens', 23.73, 37.98, 'p', ['Athenae']],
  ['corinthus', 'Corinth', 22.88, 37.91, 'p', ['Corinthus']], ['patrae', 'Patrae', 21.73, 38.25, 'p'], ['aegium', 'Aegium', 22.08, 38.25],
  // the Achaean League's towns where a guest-friend lives (engine/hospites.ts HOST_TOWNS)
  ['sicyon', 'Sicyon', 22.72, 37.98], ['dyme', 'Dyme', 21.53, 38.1], ['pharae', 'Pharae', 21.86, 38.03], ['megalopolis', 'Megalopolis', 22.13, 37.4],
  ['delos', 'Delos', 25.27, 37.4, 'pi'], ['mytilene', 'Mytilene', 26.55, 39.1, 'pi'], ['cythnus', 'Cythnus', 24.43, 37.4, 'pi'],
  ['seriphos', 'Seriphos', 24.47, 37.15, 'pi'], ['gyarus', 'Gyarus', 24.72, 37.61, 'pi'], ['amorgos', 'Amorgos', 25.9, 36.83, 'pi'],
  ['cnossus', 'Cnossus', 25.16, 35.3, 'pi'], ['cydonia', 'Cydonia', 24.02, 35.51, 'pi'], ['gortyn', 'Gortyn', 24.95, 35.06, 'i'],
  ['paphos', 'Paphos', 32.41, 34.76, 'pi'], ['salamis', 'Salamis', 33.9, 35.18, 'pi'],
  // —— the Danube and the Black Sea ——
  ['salona', 'Salona', 16.48, 43.54], ['tarsatica', 'Tarsatica', 14.44, 45.33], ['iader', 'Iader', 15.23, 44.12], ['emona', 'Emona', 14.51, 46.05], ['siscia', 'Siscia', 16.37, 45.48], ['carnuntum', 'Carnuntum', 16.92, 47.9],
  ['aquincum', 'Aquincum', 19.04, 47.56], ['sirmium', 'Sirmium', 19.61, 44.97], ['singidunum', 'Singidunum', 20.46, 44.82],
  ['naissus', 'Naissus', 21.9, 43.32], ['serdica', 'Serdica', 23.32, 42.7], ['philippopolis', 'Philippopolis', 24.75, 42.15],
  ['uskudama', 'Uskudama', 26.56, 41.68], ['novae', 'Novae', 25.38, 43.61], ['tomis', 'Tomis', 28.65, 44.18, 'p'],
  ['sarmizegetusa', 'Sarmizegetusa', 23.31, 45.62], ['panticapaeum', 'Panticapaeum', 36.47, 45.35, 'p'],
];
export const CURSUS_NODES: CursusNode[] = ROWS.map(([id, name, lon, lat, f = '', aka = []]) => ({ id, name, lon, lat, port: f.includes('p'), isle: f.includes('i'), aka }));

/** A port's name in a year, where it changed (only the port a letter takes ship at is ever written): Puteoli, a
 *  Roman colony from 194 BC (Livy 34.45.1), was Greek Dicaearchia before; Iol became Caesarea under Juba II (25 BC);
 *  Constantine's city was dedicated in AD 330; Caesar sailed for Britain from Portus Itius among the Morini (Caesar,
 *  Gallic War 5.2.3), Claudius from Gesoriacum (Suetonius, Claudius 17.2), and his army landed at Rutupiae; Corinth lay
 *  in ruins from Mummius' sack (146 BC) to Caesar's colony (44 BC); Aquileia was founded in 181 BC (Livy 40.34.2). */
export const CURSUS_NAMES: Record<string, [number, string][]> = {
  puteoli: [[-1000, 'Dicaearchia'], [-194, 'Puteoli']],
  iol: [[-25, 'Caesarea']],
  byzantium: [[330, 'Constantinopolis']],
  gesoriacum: [[-1000, 'the shore of the Morini'], [-55, 'Portus Itius'], [43, 'Gesoriacum']],
  rutupiae: [[-1000, 'the Cantian shore'], [43, 'Rutupiae']],
  corinthus: [[-146, 'the Isthmus'], [-44, 'Corinth']],
  aquileia: [[-1000, 'the head of the Adriatic'], [-181, 'Aquileia']],
};
/** Years a node is not there: Carthage, razed in 146 BC and refounded as Caesar's colony in 44 BC (Appian, Punic Wars
 *  136); Utica, the province's seat meanwhile, serves. */
export const CURSUS_GONE: Record<string, [number, number]> = { carthago: [-146, -45] };

// —— the roads: "a b k", k the road's length against the straight line (1.15 if not given) ——
// The courier's roads of the cursus publicus and before it, the tabellarii of private men; a road over the Alps or the
// Taurus counts longer, a caravan track through Arabia longer still (camel stages: Pliny, Natural History 12.63–65).
// The plain factor is set so the land road from Aquileia to Byzantium (by Emona, Sirmium, Naissus, Serdica and
// Philippopolis, as the Bordeaux pilgrim went in AD 333) comes out near the itineraries' 1,600 km or so. The coast road
// from Ariminum by Ravenna and Altinum to Aquileia is the Via Popillia and the Via Annia; the road from Ancyra to Tyana
// is the pilgrim's, by Colonia Archelais.
const ROAD_ROWS = `roma ostia 1.1, roma capua 1.15, capua puteoli 1.15, capua beneventum, beneventum cannae, cannae brundisium 1.15,
beneventum tarentum 1.25, tarentum brundisium, capua muranum 1.25, muranum vibo 1.2, vibo rhegium, roma ariminum 1.3, ariminum ravenna, ravenna altinum, altinum aquileia, ariminum bononia 1.1, bononia placentia 1.1,
placentia mediolanum, bononia verona, mediolanum verona, verona aquileia, roma pisae, pisae genua 1.3, genua placentia 1.35,
genua massilia 1.35, mediolanum lugdunum 1.5, mediolanum vindelici 1.5, verona vindelici 1.5, aquileia emona 1.3,
messana syracusae, messana lilybaeum 1.3, syracusae lilybaeum 1.3,
massilia arelate, arelate narbo, narbo tolosa, tolosa burdigala, arelate lugdunum, lugdunum bibracte, bibracte agedincum,
agedincum cenabum, lugdunum gergovia 1.3, gergovia cenabum 1.3, lugdunum andematunnum, andematunnum durocortorum,
durocortorum samarobriva, samarobriva gesoriacum, agedincum durocortorum, cenabum samarobriva 1.25, durocortorum treveri,
treveri ubii, treveri mogontiacum, mogontiacum ubii, mogontiacum vindelici 1.4,
rutupiae londinium, londinium camulodunum, londinium eboracum, londinium deva 1.25, deva eboracum 1.25, eboracum luguvalium 1.3,
deva luguvalium 1.3,
narbo tarraco 1.3, tarraco ilerda, ilerda salduba, salduba numantia 1.25, numantia asturica 1.3, tarraco saguntum, saguntum carthagonova 1.2,
carthagonova corduba 1.3, corduba hispalis, hispalis gades, corduba emerita 1.25, emerita asturica 1.25, emerita hispalis,
carthago utica, utica cirta 1.25, carthago cirta 1.25, cirta iol 1.3, iol pomaria 1.3, pomaria volubilis 1.3, volubilis tingis,
carthago hadrumetum, utica hadrumetum, hadrumetum tacapae, tacapae sabratha 1.2, sabratha leptis,
alexandria pelusium, pelusium raphia, raphia gaza, gaza jerusalem, gaza ptolemais 1.15, ptolemais tyrus, tyrus berytus, berytus tripolis, tripolis laodiceamaris, laodiceamaris antiochia,
tyrus damascus 1.3, jerusalem damascus 1.25, antiochia seleucia, antiochia damascus, damascus palmyra 1.25, palmyra dura 1.25,
dura ctesiphon, antiochia zeugma, zeugma samosata, zeugma dura 1.25, antiochia issus, issus tarsus, petra gaza 1.3, petra damascus,
petra hegra 1.8, hegra nagara 1.8, nagara mariba 1.5, mariba saphar 1.3, saphar ocelis 1.3, coptos syene, syene meroe 1.6,
ctesiphon ecbatana 1.4, ecbatana rhagae, rhagae hecatompylos 1.25, samosata tigranocerta 1.4, tigranocerta ctesiphon 1.3,
tigranocerta artaxata 1.5, artaxata harmozica 1.4, harmozica phasis 1.4, harmozica cabalaca 1.3, trapezus artaxata 1.5,
mazaca melitene 1.3, melitene samosata, amaseia trapezus 1.5, muziris modura 1.3,
chalcedon nicomedia, nicomedia nicaea, nicaea ancyra 1.3, ancyra pessinus, pessinus laodicea 1.3, ancyra mazaca, ancyra tyana 1.25, mazaca tyana,
tyana tarsus 1.4, tyana iconium, iconium laodicea, laodicea ephesus, ephesus smyrna, smyrna pergamon, pergamon adramyttium, adramyttium ilium 1.25,
ilium abydus, nicaea pergamon 1.3, ancyra amaseia 1.25, amaseia sinope 1.3, amaseia mazaca 1.3, tarsus coracesium 1.4,
dyrrachium scodra, dyrrachium pella 1.3, pella thessalonica, thessalonica philippi, philippi perinthus, perinthus byzantium,
byzantium bizye, bizye uskudama, uskudama philippopolis, philippopolis serdica, serdica naissus, naissus singidunum,
singidunum sirmium, sirmium siscia, siscia emona, sirmium aquincum, aquincum carnuntum, carnuntum emona 1.25,
carnuntum vindelici 1.3, singidunum novae 1.3, novae tomis 1.3, naissus scodra 1.5, naissus stobi 1.3, stobi thessalonica 1.25,
salona siscia 1.4, salona scodra 1.35, aquileia tarsatica 1.2, tarsatica iader 1.3, iader salona 1.2, thessalonica larissa 1.25, larissa delphi 1.35, delphi thermum 1.4,
delphi athenae 1.3, athenae corinthus, corinthus sicyon, sicyon aegium, aegium patrae, patrae dyme, patrae pharae,
corinthus megalopolis 1.35, megalopolis pharae 1.4, thermum patrae 1.4, singidunum sarmizegetusa 1.5, novae sarmizegetusa 1.5,
sestus perinthus 1.3, cnossus gortyn, gortyn cydonia 1.25, cnossus cydonia 1.25, paphos salamis 1.25`;

// —— the sea lanes: a, b and the turning points that keep each to the water ——
const SEA_ROWS: [string, string, LonLat[]?][] = [
  ['ostia', 'puteoli', [[13.05, 41.12]]], ['ostia', 'pontia'], ['ostia', 'pandateria'], ['puteoli', 'pontia'], ['puteoli', 'pandateria'],
  ['ostia', 'planasia', [[11.2, 42.15]]], ['planasia', 'pisae', [[9.98, 42.85]]], ['ostia', 'pisae', [[11.2, 42.15], [9.98, 42.85]]],
  ['pisae', 'genua'], ['genua', 'massilia', [[8.2, 43.75], [7.0, 43.25], [6.0, 42.95]]],
  ['ostia', 'massilia', [[11.2, 42.15], [9.55, 43.15], [7.0, 43.25], [6.0, 42.95]]], ['massilia', 'narbo'],
  ['ostia', 'narbo', [[11.2, 42.15], [9.55, 43.15], [5.0, 43.1]]],
  ['narbo', 'tarraco', [[3.45, 42.3], [3.3, 41.8], [2.3, 41.25]]], ['massilia', 'tarraco', [[4.6, 43.2], [3.6, 42.4], [3.3, 41.8], [2.3, 41.25]]],
  ['tarraco', 'carthagonova', [[1.1, 40.6], [0.45, 38.7], [-0.55, 37.5]]], ['carthagonova', 'gades', [[-2.0, 36.6], [-4.5, 36.4], [-5.6, 35.95]]],
  ['gades', 'tingis', [[-5.9, 35.95]]], ['carthagonova', 'iol'], ['iol', 'tingis'], ['carthagonova', 'utica'], ['carthagonova', 'carthago'],
  ['gades', 'ostia', [[-5.6, 35.95], [-2.0, 36.6], [1.0, 37.9], [8.0, 38.75], [9.5, 38.98], [10.0, 39.0]]],
  ['ostia', 'caralis', [[10.0, 39.0], [9.5, 38.98]]], ['caralis', 'carthago'], ['caralis', 'utica'],
  ['ostia', 'carthago'], ['ostia', 'utica'], ['puteoli', 'carthago'], ['puteoli', 'utica'], ['lilybaeum', 'carthago'], ['lilybaeum', 'utica'],
  ['puteoli', 'messana'], ['ostia', 'messana'], ['messana', 'syracusae'],
  ['syracusae', 'carthago', [[15.3, 36.6], [12.5, 36.9], [11.2, 37.25]]], ['syracusae', 'utica', [[15.3, 36.6], [12.5, 36.9], [11.2, 37.25]]],
  ['puteoli', 'syracusae', [[15.62, 38.2]]], ['ostia', 'syracusae', [[15.62, 38.2]]],
  ['syracusae', 'alexandria'], ['messana', 'alexandria', [[15.75, 37.9]]], ['puteoli', 'alexandria', [[15.62, 38.2]]], ['ostia', 'alexandria', [[15.62, 38.2]]],
  ['puteoli', 'seleucia', [[15.62, 38.2], [16.0, 37.85], [21.55, 36.7], [23.25, 36.3], [26.5, 35.95], [28.1, 35.75], [30.5, 35.95], [33.0, 35.9]]],
  ['ostia', 'seleucia', [[15.62, 38.2], [16.0, 37.85], [21.55, 36.7], [23.25, 36.3], [26.5, 35.95], [28.1, 35.75], [30.5, 35.95], [33.0, 35.9]]],
  ['puteoli', 'tyrus', [[15.62, 38.2], [16.0, 37.85], [22.0, 35.2], [26.5, 34.7]]], ['ostia', 'tyrus', [[15.62, 38.2], [16.0, 37.85], [22.0, 35.2], [26.5, 34.7]]],
  ['brundisium', 'dyrrachium'], ['brundisium', 'patrae', [[19.3, 39.8], [20.3, 38.95], [20.95, 38.22]]],
  ['patrae', 'corinthus', [[21.85, 38.33], [22.3, 38.25], [22.75, 38.05]]], ['corinthus', 'athenae', [[23.1, 37.85]]],
  ['messana', 'athenae', [[16.0, 37.85], [21.55, 36.7], [23.25, 36.3], [23.9, 37.4]]],
  ['puteoli', 'athenae', [[15.62, 38.2], [16.0, 37.85], [21.55, 36.7], [23.25, 36.3], [23.9, 37.4]]],
  ['ostia', 'athenae', [[15.62, 38.2], [16.0, 37.85], [21.55, 36.7], [23.25, 36.3], [23.9, 37.4]]],
  ['syracusae', 'athenae', [[21.55, 36.7], [23.25, 36.3], [23.9, 37.4]]],
  ['athenae', 'delos'], ['athenae', 'cythnus'], ['athenae', 'seriphos'], ['athenae', 'gyarus'], ['delos', 'gyarus'], ['delos', 'amorgos'],
  ['delos', 'mytilene', [[25.55, 38.3], [26.1, 38.75]]], ['delos', 'ephesus', [[25.95, 37.45], [26.95, 37.55]]],
  ['athenae', 'ephesus', [[24.15, 37.8], [24.9, 37.6], [25.95, 37.45], [26.95, 37.55]]],
  ['athenae', 'thessalonica', [[24.15, 37.8], [24.7, 38.1], [24.0, 39.4], [23.1, 40.2]]],
  ['athenae', 'byzantium', [[24.15, 37.8], [24.7, 38.1], [26.2, 40.05], [26.68, 40.42], [27.5, 40.75]]],
  ['thessalonica', 'byzantium', [[23.1, 40.2], [23.75, 39.85], [24.45, 39.95], [25.6, 40.2], [26.2, 40.05], [26.68, 40.42], [27.5, 40.75]]],
  ['athenae', 'cnossus', [[23.95, 37.55], [24.75, 36.5]]], ['athenae', 'cydonia', [[23.95, 37.55]]],
  ['athenae', 'rhodus', [[23.95, 37.55], [25.5, 36.6], [26.7, 36.35], [27.5, 36.5]]],
  ['ephesus', 'rhodus', [[27.05, 37.45], [26.95, 36.95], [27.35, 36.6], [27.9, 36.5]]], ['ephesus', 'pharmacussa', [[27.05, 37.45]]],
  ['smyrna', 'mytilene', [[26.65, 38.72]]], ['nicomedia', 'byzantium', [[29.3, 40.72]]],
  ['rhodus', 'alexandria'], ['rhodus', 'paphos'], ['rhodus', 'salamis', [[32.3, 34.55], [34.15, 34.9]]], ['paphos', 'alexandria'],
  ['salamis', 'seleucia'], ['paphos', 'tyrus'], ['salamis', 'tyrus'], ['seleucia', 'tyrus'], ['tyrus', 'ptolemais'], ['ptolemais', 'gaza'],
  ['gaza', 'pelusium'], ['pelusium', 'alexandria', [[31.8, 31.6], [30.4, 31.6]]], ['tyrus', 'alexandria'], ['seleucia', 'alexandria'],
  ['seleucia', 'tarsus'], ['tarsus', 'coracesium', [[34.2, 36.55], [33.9, 36.1], [32.8, 35.92]]],
  ['coracesium', 'rhodus', [[30.5, 36.05], [29.3, 36.05]]], ['coracesium', 'paphos'], ['cnossus', 'alexandria'], ['cnossus', 'rhodus'],
  ['cydonia', 'cyrene'], ['cyrene', 'alexandria', [[22.9, 33.0], [25.2, 32.1]]],
  ['leptis', 'carthago', [[12.0, 33.6], [11.4, 35.25], [11.25, 36.95]]], ['leptis', 'utica', [[12.0, 33.6], [11.4, 35.25], [11.25, 36.95]]], ['leptis', 'syracusae'],
  ['byzantium', 'sinope', [[29.2, 41.45], [30.0, 41.35], [31.5, 41.6], [33.4, 42.15]]], ['sinope', 'trapezus', [[36.4, 41.95], [37.75, 41.3]]],
  ['trapezus', 'phasis'], ['byzantium', 'tomis', [[29.2, 41.45]]], ['tomis', 'panticapaeum', [[33.5, 44.2], [35.0, 44.6], [36.6, 45.05]]],
  ['sinope', 'panticapaeum'], ['aquileia', 'brundisium', [[13.25, 45.5], [13.4, 44.8]]],
  // the Channel: Caesar crossed from Portus Itius in a night and a morning (Gallic War 5.8)
  ['gesoriacum', 'rutupiae'],
];

const edges: CursusEdge[] = [];
for (const row of ROAD_ROWS.split(',')) {
  const [a, b, k] = row.trim().split(/\s+/);
  if (a && b) edges.push({ a, b, mode: 'road', ...(k ? { k: Number(k) } : {}) });
}
for (const [a, b, via] of SEA_ROWS) edges.push({ a, b, mode: 'sea', ...(via ? { via } : {}) });
edges.push(
  // the straits, crossed all the year round: the Sicilian strait, the Bosporus and the Hellespont
  { a: 'rhegium', b: 'messana', mode: 'ferry' }, { a: 'byzantium', b: 'chalcedon', mode: 'ferry' }, { a: 'sestus', b: 'abydus', mode: 'ferry' },
  // —— the road to India (Pliny, Natural History 6.101–106) ——
  // up the Nile from Alexandria to Coptos in twelve days with the Etesian winds behind the sail; down it faster with
  // the stream (river boats about 120 km a day downstream: Scheidel 2014)
  { a: 'alexandria', b: 'coptos', mode: 'river', days: 12, back: 8 },
  // from Coptos to Berenice by camel, travelling by night for the heat, in twelve days
  { a: 'coptos', b: 'berenice', mode: 'road', days: 12, back: 12 },
  // ships leave Berenice at midsummer, before the Dog Star rises or just after (21 June to 3 August here), and reach
  // Ocelis in about thirty days...
  { a: 'berenice', b: 'ocelis', mode: 'monsoon', days: 30, back: 30, win: [172, 215] },
  // ...and cross from Ocelis with the Hippalus wind to Muziris, the first market of India, in forty; they come back
  // from India early in the Egyptian month of Tybi (our December), or at the latest by the sixth of Mechir (before the
  // Ides of January)
  { a: 'ocelis', b: 'muziris', mode: 'monsoon', days: 40, back: 40, win: [190, 250], backWin: [335, 13] },
);
export const CURSUS_EDGES: CursusEdge[] = edges;
