// The great mountain ranges of the known world, for the map (ui/map.tsx): each a crest line in [lon, lat], drawn as
// small ridge marks beneath the names. Crests follow the real watersheds (peaks named in the comments); `name` is the
// Latin name written on the map of the known world, at `at`, for the ranges the ancients named most often.
type LonLat = [number, number];
export interface Range {
  id: string;
  /** the Latin name, written only on the known world's map, and only if `at` is given */
  name: string;
  at?: LonLat;
  /** the crest, west to east or north to south */
  crest: LonLat[];
  /** 2 for the broad ranges (the Zagros, the Alps, the Caucasus): two staggered rows of marks */
  rows?: number;
}

export const RANGES: Range[] = [
  // Col de Tende, Monte Viso, Mont Cenis, Mont Blanc, Monte Rosa, the Simplon, the St Gotthard, the Bernina, the Brenner, the Grossglockner
  { id: 'alpes', name: 'Alpes', at: [6.9, 46.3], rows: 2, crest: [[8.2, 44.25], [7.6, 44.15], [7.05, 44.4], [7.05, 44.7], [6.95, 45.25], [6.86, 45.83], [7.6, 45.95], [8.05, 46.25], [8.57, 46.56], [9.33, 46.5], [9.9, 46.38], [10.55, 46.5], [11.5, 47.0], [12.7, 47.07], [13.8, 47.25], [15.0, 47.45], [15.9, 47.75]] },
  // the Carnic and Julian Alps above Aquileia (Triglav)
  { id: 'alpes_iuliae', name: 'Alpes Iuliae', crest: [[12.4, 46.65], [13.2, 46.5], [13.84, 46.38], [14.4, 46.15]] },
  // from the Bay of Biscay to Cap de Creus (Aneto)
  { id: 'pyrenaei', name: 'Pyrenaei', at: [0.6, 43.15], crest: [[-1.7, 43.2], [-0.8, 42.95], [0.1, 42.75], [0.66, 42.63], [1.8, 42.5], [2.6, 42.45], [3.1, 42.4]] },
  // the Ligurian Apennines to Aspromonte (Monte Cimone, Gran Sasso, the Maiella, the Pollino)
  { id: 'apenninus', name: 'Apenninus', crest: [[8.5, 44.35], [9.5, 44.5], [10.7, 44.2], [11.4, 43.95], [12.2, 43.6], [12.9, 43.0], [13.56, 42.45], [14.1, 42.05], [14.5, 41.6], [15.1, 41.1], [15.6, 40.6], [16.1, 39.95], [16.3, 39.3], [15.95, 38.2]] },
  // the High Atlas from Cape Ghir past Toubkal and the M'Goun to the Ayachi (Strabo 17.3.2; Pliny 5.11–13)
  { id: 'atlas', name: 'Atlas', at: [-6.6, 31.05], rows: 2, crest: [[-9.7, 30.7], [-8.6, 30.95], [-7.9, 31.06], [-6.9, 31.35], [-6.45, 31.5], [-5.6, 32.0], [-4.8, 32.45], [-3.9, 32.6]] },
  { id: 'atlas_medius', name: 'Atlas', crest: [[-5.6, 33.0], [-4.9, 33.45], [-4.2, 33.95]] },
  // the Saharan Atlas: the Ksour, Djebel Amour, the Ouled Naïl, the Aurès
  { id: 'atlas_sahara', name: 'Atlas', crest: [[-1.4, 32.7], [-0.3, 33.1], [1.0, 33.6], [2.3, 34.0], [3.6, 34.5], [5.0, 34.95], [6.4, 35.2], [7.3, 35.25]] },
  // the Tell Atlas along the coast: the Ouarsenis, the Djurdjura, the Babors
  { id: 'atlas_tell', name: 'Atlas', crest: [[-1.2, 34.95], [0.3, 35.55], [1.85, 35.95], [3.2, 36.3], [4.25, 36.45], [5.4, 36.5], [6.8, 36.4], [8.4, 36.3]] },
  // from the Julian Alps down the Velebit, the Dinara and the Durmitor to the Prokletije
  { id: 'dinarici', name: 'Montes Dinarici', crest: [[14.4, 45.6], [15.2, 44.7], [16.4, 44.06], [17.2, 43.6], [18.1, 43.2], [19.03, 43.13], [19.8, 42.5]] },
  // from the Šar to the Gulf of Corinth (Grammos, Smolikas)
  { id: 'pindus', name: 'Pindus', crest: [[20.9, 42.1], [20.85, 41.2], [20.85, 40.35], [20.9, 40.1], [21.2, 39.6], [21.5, 39.1], [21.9, 38.6]] },
  // the Balkan range from the Timok to Cape Emine (Botev)
  { id: 'haemus', name: 'Haemus', at: [25.3, 43.0], crest: [[22.4, 43.6], [23.2, 43.15], [24.0, 42.85], [24.92, 42.72], [25.8, 42.75], [26.7, 42.75], [27.8, 42.7]] },
  { id: 'rhodope', name: 'Rhodope', crest: [[23.4, 42.1], [24.2, 41.75], [25.0, 41.6], [25.8, 41.45]] },
  // the Little Carpathians, the Beskids, the Tatra, the Eastern Carpathians, the bend, the Făgăraș and the Retezat to the Iron Gates
  { id: 'carpates', name: 'Carpates', at: [23.4, 49.35], crest: [[17.3, 48.35], [18.0, 49.0], [19.0, 49.5], [20.1, 49.2], [21.3, 49.35], [22.4, 49.1], [23.6, 48.4], [24.6, 47.8], [25.4, 47.2], [25.9, 46.5], [26.3, 45.8], [25.45, 45.4], [24.6, 45.6], [23.6, 45.4], [22.9, 45.37], [22.3, 44.9]] },
  // the Apuseni, the western wall of Dacia
  { id: 'carpates_apuseni', name: 'Carpates', crest: [[22.3, 46.9], [22.7, 46.45], [22.9, 46.05]] },
  // the Taurus from Lycia past the Cilician Gates and the Aladağlar, then the Armenian Taurus (Niphates) towards Lake Van (Strabo 11.12.1–4)
  { id: 'taurus', name: 'Taurus', at: [32.4, 37.45], rows: 2, crest: [[29.8, 36.7], [30.6, 37.1], [31.6, 37.1], [32.6, 36.95], [33.6, 37.1], [34.6, 37.35], [35.3, 37.7], [36.3, 37.95], [37.3, 38.1], [38.5, 38.35], [39.7, 38.45], [41.0, 38.35], [42.3, 38.2], [43.3, 38.0]] },
  // the Anti-Taurus, running north-east from the Taurus towards the upper Euphrates (Strabo 11.12.2)
  { id: 'antitaurus', name: 'Antitaurus', crest: [[35.7, 37.95], [36.2, 38.45], [36.8, 38.9], [37.4, 39.3]] },
  // Mount Lebanon and the Anti-Lebanon with Hermon (Strabo 16.2.16)
  { id: 'libanus', name: 'Libanus', crest: [[36.25, 34.65], [36.04, 34.3], [35.85, 33.95], [35.65, 33.55]] },
  { id: 'antilibanus', name: 'Antilibanus', crest: [[36.7, 34.4], [36.35, 34.0], [36.05, 33.65], [35.86, 33.42]] },
  // the Greater Caucasus from Anapa past Elbrus and Kazbek to the Absheron (Strabo 11.2.15, 11.5.6)
  { id: 'caucasus', name: 'Caucasus', at: [41.6, 43.95], rows: 2, crest: [[37.4, 44.9], [38.6, 44.3], [39.8, 43.97], [41.1, 43.55], [42.44, 43.35], [43.13, 43.05], [44.52, 42.7], [45.3, 42.57], [46.5, 41.9], [47.86, 41.22], [48.8, 40.9], [49.4, 40.6]] },
  // the Zagros from the Hakkari to the Strait of Hormuz
  { id: 'zagrus', name: 'Zagrus', at: [49.6, 32.6], rows: 2, crest: [[44.2, 37.4], [45.0, 36.7], [45.8, 35.8], [46.5, 34.8], [47.3, 33.8], [48.2, 32.9], [49.3, 31.9], [50.4, 30.9], [51.5, 30.1], [52.6, 29.3], [53.8, 28.5], [55.2, 27.8], [56.6, 27.3]] },
  // the Elburz along the Caspian, with Damavand (Strabo 11.13.7)
  { id: 'elburz', name: 'Elburz', crest: [[48.7, 38.4], [49.0, 37.5], [49.7, 36.8], [50.6, 36.35], [51.5, 36.05], [52.11, 35.95], [53.2, 36.1], [54.3, 36.5], [55.5, 36.9]] },
  // the northern Ethiopian highlands: the eastern escarpment and the Simien (Ras Dashen)
  { id: 'aethiopia', name: 'Montes Aethiopiae', crest: [[38.6, 16.6], [38.9, 15.6], [39.3, 14.5], [39.6, 13.5], [39.7, 12.9]] },
  { id: 'simien', name: 'Montes Aethiopiae', crest: [[37.6, 13.6], [38.2, 13.25], [38.6, 12.9]] },
];
