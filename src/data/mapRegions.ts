// Who holds the land around the Mediterranean, year by year, for the world map (ui/map.tsx).
// Outlines are rough [lon, lat] polygons; the map clips them to the coastline, so they may run
// out to sea. Later regions are painted over earlier ones, so the game's provinces come last.
import { PROVINCES, isRomanIn } from './world';

/** Foreign powers: [name, colour]. */
export const POWERS: Record<string, [string, string]> = {
  carthage: ['Carthage', '#3f6a8c'],
  gauls: ['the Gauls', '#a8823a'],
  germans: ['the Germans', '#6b7a52'],
  iberians: ['the Iberians', '#a0704a'],
  numidia: ['Numidia', '#c0904a'],
  mauri: ['Mauretania', '#b8a070'],
  macedon: ['Macedon', '#3f7a6a'],
  pergamon: ['Pergamon', '#7a6a9a'],
  seleucids: ['the Seleucids', '#6a4f8a'],
  ptolemies: ['Ptolemaic Egypt', '#2f8a8a'],
  pontus: ['Pontus', '#5a8a4f'],
  bithynia: ['Bithynia', '#4f7a8a'],
  parthia: ['Parthia', '#8a6a2f'],
  persia: ['Persia', '#7a4f2f'],
  dacians: ['the Dacians', '#5a6a8a'],
  thracians: ['the Thracians', '#7a8a9a'],
  illyrians: ['the Illyrians', '#8a7a6a'],
  britons: ['the Britons', '#5f8a76'],
  galatians: ['Galatia', '#9a8a5a'],
  armenia: ['Armenia', '#8a6a5a'],
  nabataeans: ['the Nabataeans', '#b0905a'],
  cretans: ['Crete', '#8a9a7a'],
  goths: ['the Goths', '#5a5a5a'],
  celts: ['the Alpine Celts', '#9a8a6a'],
  sarmatians: ['the Sarmatians', '#7a7f6a'],
};

type LonLat = [number, number];
/** A holder until a year (exclusive), or for good if no year is given. */
type Holder = [owner: string, until?: number];
export interface MapRegion {
  id: string;
  /** shown on hover for land outside the game's provinces */
  name?: string;
  /** who holds it; for a game province, who holds it when it is not Roman (Roman years come from PROVINCES) */
  held: Holder[];
  poly: LonLat[];
  /** where to write the holder's name, if this is the region that names it */
  label?: LonLat;
}

const holderIn = (held: Holder[], year: number): string | undefined => {
  for (const [o, until] of held) if (until === undefined || year < until) return o;
  return undefined;
};

/** Who holds a region in a year: 'rome', a key of POWERS, or undefined (no one the map names). */
export function ownerOf(r: MapRegion, year: number): string | undefined {
  const p = PROVINCES[r.id];
  if (p) {
    if (isRomanIn(p, year)) return 'rome';
    return holderIn(r.held, year);
  }
  return holderIn(r.held, year);
}

export const REGIONS: MapRegion[] = [
  // ——— land outside the game's provinces (painted first, never a governorship) ———
  { id: 'gaul_n', name: 'Gallia Comata', held: [['gauls', -51], ['rome']], label: [1.5, 47.2], poly: [[-5, 48.5], [-1, 49.8], [7, 50.5], [8, 49.5], [8, 47.6], [7, 46.5], [7, 46.2], [5.5, 46.4], [4, 45.3], [1.8, 44.2], [1, 43.3], [-1.8, 43.4], [-4.5, 47.5]] },
  { id: 'germania', name: 'Germania', held: [['germans']], label: [12.5, 49.3], poly: [[7, 50.5], [22, 50.5], [22, 47.6], [19, 47.8], [17, 48.2], [14.5, 47.8], [8, 47.6], [8, 49.5]] },
  { id: 'iazyges', name: 'the Hungarian plain', held: [['sarmatians']], poly: [[19, 47.8], [22, 47.6], [21, 45], [19.5, 45.2]] },
  { id: 'sarmatia', name: 'Sarmatia', held: [['sarmatians']], label: [33, 47.3], poly: [[22, 47.6], [22, 50.5], [44, 50.5], [44, 43], [40, 44.5], [36, 45], [30.5, 45.5], [28.8, 45.2], [26, 45], [27, 46.5], [25, 47.8]] },
  { id: 'raetia', name: 'Raetia et Noricum', held: [['celts', -15], ['rome']], label: [11, 47.2], poly: [[7, 46.2], [10, 46.6], [12.5, 46.6], [13.8, 45.7], [14.5, 47.8], [8, 47.6], [7, 46.5]] },
  { id: 'illyricum', name: 'Illyricum', held: [['illyrians', -167], ['rome']], label: [17.4, 43.9], poly: [[13.8, 45.7], [15.5, 44.8], [17, 45], [19.5, 45.2], [19.6, 43.5], [20.2, 42], [19.4, 41.6], [18, 42.5], [15, 44.2], [13.6, 45.1]] },
  { id: 'moesia', name: 'Moesia', held: [['thracians', 6], ['rome']], label: [24.5, 43.6], poly: [[19.5, 45.2], [21, 45], [23.5, 44.5], [26, 45], [28.8, 45.2], [30, 45.2], [29.5, 43.2], [28.5, 43.2], [23, 42.3], [21, 42.6], [19.6, 43.5]] },
  { id: 'thracia', name: 'Thracia', held: [['thracians', 46], ['rome']], poly: [[23, 42.3], [26.2, 41.8], [27, 40.5], [29, 41.2], [28, 42.8], [28.5, 43.2]] },
  { id: 'bithynia', name: 'Bithynia', held: [['bithynia', -74], ['rome']], label: [31.3, 40.8], poly: [[29, 41.2], [33.5, 41.9], [33.5, 39.9], [31, 40], [29.5, 41.2]] },
  { id: 'pontus', name: 'Pontus', held: [['pontus', -64], ['rome']], label: [37.5, 40.8], poly: [[33.5, 41.9], [41.5, 41.2], [41.5, 40], [36, 39.8], [33.5, 39.9]] },
  { id: 'galatia', name: 'Galatia', held: [['galatians', -25], ['rome']], label: [35.5, 38.9], poly: [[31, 40], [36, 39.8], [41.5, 40], [39, 37.5], [36.3, 37.6], [33, 38], [31, 37]] },
  { id: 'armenia', name: 'Armenia', held: [['armenia']], label: [41.8, 38.6], poly: [[39, 37.5], [41.5, 40], [44, 41.5], [44, 37.5]] },
  { id: 'mesopotamia', name: 'Mesopotamia', held: [['seleucids', -141], ['parthia', 224], ['persia']], label: [41.5, 34.5], poly: [[38.8, 37.2], [44, 37.5], [44, 30], [39, 33]] },
  { id: 'arabia', name: 'Arabia', held: [['nabataeans', 106], ['rome']], label: [38.5, 29.3], poly: [[35, 31], [39, 33], [44, 30], [44, 26], [34.5, 26.5], [34.5, 29]] },
  { id: 'cyrenaica', name: 'Cyrenaica', held: [['ptolemies', -74], ['rome']], poly: [[19.5, 32.8], [25, 32.3], [25, 27], [19, 27]] },
  { id: 'crete', name: 'Creta', held: [['cretans', -67], ['rome']], label: [24.8, 35.25], poly: [[23.4, 34.8], [26.5, 34.8], [26.5, 35.8], [23.4, 35.8]] },
  { id: 'cyprus', name: 'Cyprus', held: [['ptolemies', -58], ['rome']], poly: [[32.2, 34.5], [34.7, 34.5], [34.7, 35.8], [32.2, 35.8]] },
  { id: 'tripolitania', name: 'Tripolitania', held: [['carthage', -146], ['numidia', -46], ['rome']], poly: [[11.3, 33.6], [19.5, 32.8], [19, 27], [10, 27], [10.2, 33.5]] },
  { id: 'numidia', name: 'Numidia', held: [['numidia', -46], ['rome']], label: [3.5, 33.5], poly: [[-1.5, 35.5], [8.3, 37.2], [8.3, 34], [10.2, 33.5], [10, 27], [-1.5, 27]] },
  { id: 'mauretania', name: 'Mauretania', held: [['mauri', 40], ['rome']], label: [-6, 32], poly: [[-11, 36], [-1.5, 35.5], [-1.5, 27], [-11, 27]] },
  // ——— the game's provinces (Roman years from PROVINCES; these give who held them otherwise) ———
  { id: 'hispania_citerior', held: [['iberians']], label: [-3.2, 41.2], poly: [[-10, 44], [-1.8, 43.4], [3.2, 42.4], [4, 40], [0, 37.5], [-2, 37], [-4, 38.5], [-6, 40.5], [-10, 42]] },
  { id: 'hispania_ulterior', held: [['carthage', -206], ['iberians']], label: [-6.6, 38.3], poly: [[-10, 42], [-6, 40.5], [-4, 38.5], [-2, 37], [-1.5, 35.9], [-10, 35.9]] },
  { id: 'gallia_transalpina', held: [['gauls']], label: [4.2, 44.6], poly: [[1, 43.3], [1.8, 44.2], [4, 45.3], [5.5, 46.4], [7, 46.2], [7.6, 44.1], [7.6, 43.5], [3.2, 42.4]] },
  { id: 'gallia_cisalpina', held: [['gauls']], label: [10.4, 45.6], poly: [[7, 46.2], [10, 46.6], [12.5, 46.6], [13.8, 45.7], [12.4, 44.1], [9.9, 43.9], [7.6, 44.1]] },
  { id: 'italia', held: [['rome']], label: [16.3, 40.5], poly: [[7.6, 44.1], [9.9, 43.9], [12.4, 44.1], [19, 41], [19, 39.5], [16, 37.6], [10.5, 42.5]] },
  { id: 'sardinia', held: [['carthage']], label: [9.0, 40.2], poly: [[8, 38.8], [10, 38.8], [10, 43.1], [8, 43.1]] },
  { id: 'sicilia', held: [['carthage']], label: [14.1, 37.55], poly: [[12, 36.5], [15.62, 36.5], [15.62, 38.35], [12, 38.35]] },
  { id: 'macedonia', held: [['macedon']], label: [21.2, 42.0], poly: [[19, 42.5], [19.3, 40], [20, 37], [24, 36], [27, 40.5], [26.2, 41.8], [23, 42.3], [21, 42.6]] },
  { id: 'asia', held: [['pergamon']], label: [29.2, 38.6], poly: [[26, 40.5], [29.5, 41.2], [31, 40], [31, 37], [29, 36.3], [27, 36.5], [26, 38]] },
  { id: 'cilicia', held: [['seleucids']], label: [33.6, 37.0], poly: [[31, 37], [33, 38], [36.3, 37.6], [36.0, 36.6], [34, 36], [32, 36.1]] },
  { id: 'syria', held: [['seleucids']], label: [37.4, 34.6], poly: [[36.3, 37.6], [38.8, 37.2], [39, 33], [35, 31], [34.6, 33.5], [35.8, 36.0], [36.0, 36.6]] },
  { id: 'aegyptus', held: [['ptolemies']], label: [30.6, 28.8], poly: [[25, 32], [29, 31.5], [32, 31.3], [34.2, 31.3], [34.5, 29], [32.5, 24], [29, 24], [25, 29]] },
  { id: 'africa', held: [['carthage']], label: [9.8, 35.4], poly: [[8.3, 37.3], [11.3, 37.3], [11.3, 35], [10.2, 33.5], [8.3, 34]] },
  { id: 'pannonia', held: [['illyrians']], label: [17, 46.6], poly: [[13.8, 45.7], [14.5, 47.8], [17, 48.2], [19, 47.8], [19.5, 45.2], [17, 45], [15.5, 44.8]] },
  { id: 'dacia', held: [['dacians', 106], ['goths']], label: [24, 46.3], poly: [[21, 45], [22, 47.6], [25, 47.8], [27, 46.5], [26, 45], [23.5, 44.5]] },
  { id: 'britannia', held: [['britons']], label: [-2.5, 49.75], poly: [[-6, 49.6], [2, 49.6], [2, 52], [-6, 52]] },
];

/** Where each province is governed from: the "you are here" pin goes here. */
export const CAPITALS: Record<string, [string, number, number]> = {
  italia: ['Roma', 12.5, 41.9], macedonia: ['Thessalonica', 22.94, 40.64], gallia_transalpina: ['Narbo', 3.0, 43.18],
  gallia_cisalpina: ['Mediolanum', 9.19, 45.46], hispania_citerior: ['Carthago Nova', -0.98, 37.6], hispania_ulterior: ['Corduba', -4.78, 37.88],
  sicilia: ['Syracusae', 15.29, 37.08], sardinia: ['Caralis', 9.11, 39.22], africa: ['Utica', 10.06, 37.06], asia: ['Ephesus', 27.34, 37.94],
  cilicia: ['Tarsus', 34.9, 36.92], syria: ['Antiochia', 36.16, 36.2], aegyptus: ['Alexandria', 29.92, 31.2], pannonia: ['Carnuntum', 16.92, 47.9],
  dacia: ['Sarmizegetusa', 23.31, 45.62], britannia: ['Londinium', -0.1, 49.9],
};

/** The great roads, drawn once built. */
export const ROADS: { name: string; from: number; pts: LonLat[] }[] = [
  { name: 'Via Appia', from: -312, pts: [[12.5, 41.9], [13.2, 41.3], [14.25, 41.08], [14.78, 41.13], [17.24, 40.47], [17.94, 40.64]] },
  { name: 'Via Flaminia', from: -220, pts: [[12.5, 41.9], [12.6, 42.6], [12.9, 43.3], [12.57, 44.06]] },
  { name: 'Via Aemilia', from: -187, pts: [[12.57, 44.06], [12.2, 44.42], [11.34, 44.49], [10.3, 44.8], [9.69, 45.05]] },
  { name: 'Via Egnatia', from: -146, pts: [[19.45, 41.32], [20.8, 41.1], [22.52, 40.76], [22.94, 40.64], [23.85, 40.82], [24.4, 40.94]] },
  { name: 'Via Domitia', from: -118, pts: [[7.3, 43.8], [6.74, 43.43], [5.4, 43.5], [4.63, 43.68], [4.36, 43.84], [3.0, 43.18], [2.9, 42.5]] },
];

export const SEAS: { name: string; at: LonLat; size: number }[] = [
  { name: 'Mare Internum', at: [17.5, 34.6], size: 15 },
  { name: 'Oceanus', at: [-9.3, 46.3], size: 13 },
  { name: 'Pontus Euxinus', at: [34.5, 43.4], size: 13 },
  { name: 'Mare Aegaeum', at: [25.2, 38.9], size: 10 },
  { name: 'Mare Hadriaticum', at: [15.2, 43.0], size: 10 },
  { name: 'Mare Tyrrhenum', at: [12.0, 40.0], size: 10 },
];
