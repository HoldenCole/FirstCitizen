// Who holds the land around the Mediterranean and beyond, year by year, for the world map (ui/map.tsx): the
// Mediterranean frame of the Republic tab and the known world of the World tab (data/mapPath.ts KNOWN_VIEW).
// Outlines are rough [lon, lat] polygons; the map clips them to the coastline, so they may run
// out to sea. Later regions are painted over earlier ones, so the game's provinces come late, and the client
// kingdoms that sat inside a province's outline come after them. Power ids are those of data/powers.ts.
import { PROVINCES, isRomanIn } from './world';
import { POWER_DEFS, powerExists } from './powers';
import { ARELATE_FROM, HOLDERS, WEST_LANDS } from './occidens';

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
  caledonians: ['the Caledonians', '#4f6f5a'],
  cappadocia: ['Cappadocia', '#8a5a6a'],
  commagene: ['Commagene', '#a0688c'],
  judaea: ['Judaea', '#5f74a0'],
  caucasus: ['Iberia', '#4f8a7a'],
  albania: ['Albania', '#7a5a80'],
  bosporus: ['the Bosporus', '#4a76a0'],
  kush: ['Kush', '#a0603a'],
  arabia_felix: ['Arabia Felix', '#b8862f'],
  palmyra: ['Palmyra', '#a04a5a'],
  galliae: ['the emperor in Gaul', '#5f7a4a'], // Postumus to Tetricus: no foreign power, a Roman one (R545d)
  india: ['India', '#c08a2a'],
  // the free Greek cities and leagues (data/powersGraecia.ts, R471)
  massilia: ['Massilia', '#7f9cb8'],
  syracuse: ['Syracuse', '#8c5a86'],
  aetolians: ['the Aetolian League', '#9a6f3c'],
  achaeans: ['the Achaean League', '#7aa05a'],
  rhodes: ['Rhodes', '#c0705a'],
  // those who hold Roman land in the West from 407 (data/occidens.ts, R709)
  ...Object.fromEntries(Object.entries(HOLDERS).map(([k, h]): [string, [string, string]] => [k, [h.name, h.colour]])),
};

type LonLat = [number, number];
/** A holder until a year (exclusive), or for good if no year is given. '' is no one the map names: the land beneath shows. */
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
  /** where to write it on the map of the known world, if not at `label` */
  wide?: LonLat;
  /** drawn only from this year */
  from?: number;
}

/** The holder in a year: the first entry still running, unless that power does not stand yet (or any longer), when the
 *  land is no one's the map names (Caledonia before the Caledonians come into the histories in AD 79). */
const holderIn = (held: Holder[], year: number): string | undefined => {
  for (const [o, until] of held) {
    if (until !== undefined && year >= until) continue;
    const def = o ? POWER_DEFS[o] : undefined;
    return o && (!def || powerExists(def, year)) ? o : undefined;
  }
  return undefined;
};

/** Years when a power held a land the outlines give to someone else: [region, power, first year, until (exclusive)]. */
export const OVERRIDES: [region: string, owner: string, from: number, until: number][] = [
  // Zenobia's years: the Palmyrenes took Egypt in AD 270 (Zosimus 1.44) and sacked Bostra in Arabia (the
  // inscription of the temple of Jupiter Hammon there); Aurelian won the East back in 272 at Immae and Emesa
  // (Zosimus 1.50–56; Historia Augusta, Aurelian 22–28), and Probus Egypt (Historia Augusta, Probus 9).
  // the Gallic emperors, Postumus to Tetricus (data/imperium.ts APART; engine/galliae.ts holderNow gives the months)
  ['gallia_transalpina', 'galliae', 260, 274], ['gaul_n', 'galliae', 260, 274], ['britannia', 'galliae', 260, 274],
  ['hispania_citerior', 'galliae', 260, 269], ['hispania_ulterior', 'galliae', 260, 269],
  ['syria', 'palmyra', 270, 273],
  ['aegyptus', 'palmyra', 270, 273],
  ['arabia', 'palmyra', 270, 273],
];

/** The override that holds a region in a year, if any. */
export const overrideIn = (id: string, year: number): string | undefined => OVERRIDES.find(([r, , a, b]) => r === id && year >= a && year < b)?.[1];

/** Who holds a region in a year: 'rome', a key of POWERS, or undefined (no one the map names). */
export function ownerOf(r: MapRegion, year: number): string | undefined {
  if (r.from !== undefined && year < r.from) return undefined;
  const over = overrideIn(r.id, year);
  if (over) return over;
  const p = PROVINCES[r.id];
  if (p) {
    if (isRomanIn(p, year)) return 'rome';
    return holderIn(r.held, year);
  }
  return holderIn(r.held, year);
}

export const REGIONS: MapRegion[] = [
  // ——— land outside the game's provinces (painted first, never a governorship) ———
  // Gaul runs north to the Channel and the mouth of the Rhine, which is the frontier (Caesar, Gallic War 1.1, 4.10)
  { id: 'gaul_n', name: 'Gallia Comata', held: [['gauls', -51], ['rome']], label: [1.5, 47.2], wide: [2.2, 48.2], poly: [[-5, 48.5], [-2, 49.9], [1.6, 50.85], [2.4, 51.25], [3.5, 51.75], [4.3, 52.25], [5.1, 52.08], [5.9, 51.86], [6.45, 51.68], [6.75, 51.4], [6.7, 51.2], [6.96, 50.94], [7.15, 50.7], [7.4, 50.44], [7.6, 50.36], [7.9, 49.98], [8.27, 50.0], [8.38, 49.63], [8.45, 49.35], [8.3, 49.0], [7.95, 48.75], [7.8, 48.58], [7.6, 48.1], [7.59, 47.58], [8.2, 47.6], [8.63, 47.68], [9.17, 47.66], [9.6, 47.48], [9.5, 47.05], [9.0, 46.7], [8.55, 46.55], [8.0, 46.4], [7, 46.2], [5.5, 46.4], [4, 45.3], [1.8, 44.2], [1, 43.3], [-1.8, 43.4], [-4.5, 47.5]] },
  // Germania east of the Rhine to the Vistula (Ptolemy, Geography 2.11), with the Cimbric peninsula and its islands (Tacitus, Germania 1, 37)
  { id: 'germania', name: 'Germania', held: [['germans']], label: [12.5, 49.3], wide: [11.5, 52.6], poly: [[4.3, 52.25], [3.8, 54.2], [5.5, 55.8], [7.6, 57.3], [10.6, 58.1], [11.4, 57.0], [12.6, 56.1], [12.75, 55.4], [14.2, 55.0], [16.5, 54.9], [18.6, 54.9], [18.95, 54.45], [18.75, 53.5], [18.6, 53.0], [19.07, 52.65], [19.7, 52.55], [21.0, 52.23], [21.85, 51.56], [21.75, 50.68], [20.6, 50.2], [19.94, 50.06], [19.0, 49.6], [20.1, 49.2], [21.3, 49.35], [22.4, 49.1], [22.9, 47.95], [22.1, 48.3], [21.4, 48.12], [20.8, 48.1], [19.9, 47.95], [19.13, 47.78], [18.74, 47.79], [18.12, 47.76], [17.6, 47.9], [16.92, 48.12], [16.37, 48.21], [16.05, 48.33], [15.33, 48.23], [14.29, 48.31], [13.45, 48.57], [12.57, 48.88], [12.1, 49.02], [11.42, 48.76], [10.78, 48.72], [9.99, 48.4], [9.25, 48.08], [9.17, 47.66], [8.63, 47.68], [8.2, 47.6], [7.59, 47.58], [7.6, 48.1], [7.8, 48.58], [7.95, 48.75], [8.3, 49.0], [8.45, 49.35], [8.38, 49.63], [8.27, 50.0], [7.9, 49.98], [7.6, 50.36], [7.4, 50.44], [7.15, 50.7], [6.96, 50.94], [6.7, 51.2], [6.75, 51.4], [6.45, 51.68], [5.9, 51.86], [5.1, 52.08]] },
  { id: 'iazyges', name: 'the Hungarian plain', held: [['sarmatians']], poly: [[19.13, 47.78], [19.9, 47.95], [20.8, 48.1], [21.4, 48.12], [20.77, 47.62], [20.2, 47.17], [20.15, 46.71], [20.15, 46.25], [20.3, 45.2], [20.25, 45.13], [19.85, 45.25], [19.0, 45.35], [18.68, 45.99], [18.95, 46.18], [18.86, 46.62], [18.93, 46.96], [19.05, 47.5]] },
  // the steppe from the Carpathians to the Volga and the Caucasus (Strabo 7.3.17, 11.2.1; Tacitus, Germania 46)
  { id: 'sarmatia', name: 'Sarmatia', held: [['sarmatians']], label: [33, 47.3], wide: [40, 51.2], poly: [[18.95, 54.45], [19.6, 55.0], [20.6, 56.3], [21.2, 57.6], [21.8, 58.6], [56.3, 58.6], [56.25, 58.0], [55.0, 57.5], [54.0, 56.8], [53.3, 56.1], [52.4, 55.7], [51.0, 55.4], [49.4, 55.35], [48.4, 54.3], [49.4, 53.5], [50.1, 53.2], [48.47, 53.15], [47.38, 52.05], [46.03, 51.53], [45.4, 50.1], [44.5, 48.7], [46.1, 48.07], [47.25, 47.25], [48.03, 46.35], [48.6, 45.9], [48.2, 44.5], [48.5, 42.6], [48.0, 42.6], [47.2, 42.0], [46.5, 41.9], [45.75, 42.4], [45.3, 42.57], [44.52, 42.7], [43.13, 43.05], [42.44, 43.3], [41.1, 43.55], [40.6, 43.7], [39.7, 43.3], [38.6, 44.2], [37.3, 44.7], [36.0, 44.2], [33.0, 44.2], [32.4, 45.5], [30.8, 46.1], [29.9, 45.2], [29.65, 45.16], [28.8, 45.18], [28.46, 45.27], [28.05, 45.43], [27.97, 45.27], [27.95, 44.68], [28.03, 44.34], [27.26, 44.12], [26.62, 44.05], [25.95, 43.85], [25.35, 43.62], [24.9, 43.7], [24.47, 43.72], [24.4, 44.4], [24.35, 45.0], [24.3, 45.5], [24.7, 45.6], [25.5, 45.45], [26.3, 45.75], [26.1, 46.3], [25.7, 47.0], [25.0, 47.7], [24.0, 47.8], [22.9, 47.95], [22.4, 49.1], [21.3, 49.35], [20.1, 49.2], [19.0, 49.6], [19.94, 50.06], [20.6, 50.2], [21.75, 50.68], [21.85, 51.56], [21.0, 52.23], [19.7, 52.55], [19.07, 52.65], [18.6, 53.0], [18.75, 53.5], [18.95, 54.45]] },
  // the Goths north of the Black Sea, from their first raid over the Danube in AD 238 (Historia Augusta, Maximus and
  // Balbinus 16.3): the Tervingi between the Danube and the Dniester, the Greuthungi east to the Don (Ammianus 31.3)
  { id: 'gothia', name: 'the lands of the Goths', held: [['goths']], from: 238, label: [31.6, 47.9], poly: [[26.6, 47.6], [28.2, 45.4], [29.7, 45.25], [30.7, 46.5], [31.9, 46.6], [33.5, 46.2], [35.2, 46.8], [36.5, 47.1], [38.2, 47.2], [37.5, 48.8], [33.5, 49.5], [30.0, 49.3], [27.0, 48.4]] },
  { id: 'raetia', name: 'Raetia et Noricum', held: [['celts', -15], ['rome']], label: [11, 47.2], poly: [[7, 46.2], [10, 46.6], [12.5, 46.6], [13.8, 45.7], [14.6, 46.0], [15.5, 46.25], [15.9, 46.9], [16.0, 47.6], [16.05, 48.33], [15.33, 48.23], [14.29, 48.31], [13.45, 48.57], [12.57, 48.88], [12.1, 49.02], [11.42, 48.76], [10.78, 48.72], [9.99, 48.4], [9.25, 48.08], [9.17, 47.66], [9.6, 47.48], [9.5, 47.05], [9.0, 46.7], [8.55, 46.55], [8.0, 46.4]] },
  { id: 'illyricum', name: 'Illyricum', held: [['illyrians', -167], ['rome']], label: [17.4, 43.9], poly: [[13.8, 45.7], [15.5, 44.8], [17, 45], [19.35, 44.9], [19.6, 43.5], [20.2, 42], [19.4, 41.6], [18, 42.5], [15, 44.2], [13.6, 45.1]] },
  // Moesia: a game province from AD 6 (data/world.ts), Roman on the map from then on through PROVINCES; it stays here,
  // painted before Illyricum and Thrace, so their outlines along the Drina and the Haemus are drawn as before
  { id: 'moesia', name: 'Moesia', held: [['thracians', 6], ['rome']], label: [24.5, 43.6], poly: [[19.35, 44.9], [20.46, 44.82], [20.93, 44.66], [21.63, 44.66], [22.4, 44.72], [22.66, 44.63], [22.87, 43.99], [23.24, 43.83], [23.96, 43.73], [24.47, 43.72], [24.9, 43.7], [25.35, 43.62], [25.95, 43.85], [26.62, 44.05], [27.26, 44.12], [28.03, 44.34], [27.95, 44.68], [27.97, 45.27], [28.05, 45.43], [28.46, 45.27], [28.8, 45.18], [29.65, 45.16], [29.9, 45.2], [29.0, 42.7], [27.9, 42.7], [26.7, 42.75], [25.8, 42.75], [24.9, 42.72], [24.0, 42.85], [23.4, 42.95], [23, 42.3], [21, 42.6], [19.6, 43.5]] },
  { id: 'thracia', name: 'Thracia', held: [['thracians', 46], ['rome']], poly: [[23, 42.3], [26.2, 41.8], [27, 40.5], [29, 41.2], [29.4, 41.5], [28.7, 42.7], [27.9, 42.7], [26.7, 42.75], [25.8, 42.75], [24.9, 42.72], [24.0, 42.85], [23.4, 42.95]] },
  { id: 'bithynia', name: 'Bithynia', held: [['bithynia', -74], ['rome']], label: [31.3, 40.8], poly: [[29.05, 41.25], [33.5, 41.9], [33.5, 39.9], [31, 40], [30.0, 39.85], [29.0, 39.95], [28.55, 40.2], [28.6, 40.4]] },
  { id: 'pontus', name: 'Pontus', held: [['pontus', -64], ['rome']], label: [37.5, 40.8], poly: [[33.5, 41.9], [33.6, 42.15], [35.15, 42.35], [36.5, 41.9], [41.5, 41.2], [41.5, 40], [36, 39.8], [33.5, 39.9]] },
  { id: 'galatia', name: 'Galatia', held: [['galatians', -25], ['rome']], label: [32.6, 39.3], poly: [[31, 40], [32.2, 40.35], [33.4, 40.45], [34.6, 40.3], [36, 39.8], [41.5, 40], [39, 37.5], [36.3, 37.6], [33, 38], [31, 37]] },
  // Cappadocia, a kingdom until Archelaus died in AD 17 and Tiberius made it a province (Tacitus, Annals 2.42; Strabo 12.1.4)
  { id: 'cappadocia', name: 'Cappadocia', held: [['cappadocia', 17], ['rome']], label: [36.4, 38.75], poly: [[33.9, 39.8], [36, 39.8], [38.6, 39.9], [39.5, 39.75], [39.0, 39.6], [38.8, 38.8], [38.7, 38.35], [38.7, 38.2], [37.4, 38.0], [36.3, 37.6], [34.6, 37.7], [33.4, 38.4]] },
  // Commagene: free of the Seleucids about 163 BC (Diodorus 31.19a); a province on Antiochus III's death (Tacitus,
  // Annals 2.42, 2.56), given back to Antiochus IV in AD 38 (Dio 59.8), annexed for good in AD 72 (Josephus, Jewish War 7.219–243)
  { id: 'commagene', name: 'Commagene', held: [['seleucids', -163], ['commagene', 18], ['rome', 38], ['commagene', 72], ['rome']], label: [38.1, 37.75], poly: [[36.9, 37.55], [37.4, 37.1], [37.95, 37.05], [38.2, 37.25], [38.53, 37.52], [38.75, 37.95], [38.7, 38.2], [37.4, 38.0]] },
  // the Iranian plateau to the frame's east edge: Seleucid until Mithridates I took Media and Babylonia in the 140s BC
  // (Justin 41.6), Arsacid until Ardashir beat Artabanus IV in AD 224 (Dio 80.3), then Sasanian
  { id: 'iran', name: 'Media and Persis', held: [['seleucids', -141], ['parthia', 224], ['persia']], wide: [54.5, 32.6], poly: [[44.5, 39.5], [48, 39.5], [49.5, 37.5], [54, 37.2], [54.5, 38.5], [56.5, 38.3], [58.3, 37.9], [59.8, 37.3], [61.0, 37.9], [62.3, 38.4], [63.8, 38.6], [63.8, 24.5], [59, 24.5], [57.4, 25.1], [56.6, 26.45], [56, 26.8], [54.5, 26.4], [52, 26.9], [50, 28], [48.5, 29.95], [48.0, 30.5], [47.7, 31.0], [47.5, 31.6], [46.9, 32.4], [46.2, 33.1], [45.7, 33.75], [45.5, 34.4], [45.4, 35.2], [45.2, 35.9], [44.6, 36.6], [44.2, 37.25], [44.5, 37.8]] },
  // Parthyene, where Arsaces rose against the Seleucids, the Arsacid era running from 247 BC (Strabo 11.9.2; Justin 41.4)
  { id: 'parthyene', name: 'Parthyene', held: [['parthia', -141], ['']], from: -247, poly: [[54.5, 38.5], [56.5, 38.3], [58.3, 37.9], [59.8, 37.3], [60.5, 35.6], [57, 35.4], [54.2, 36.6]] },
  { id: 'armenia', name: 'Armenia', held: [['armenia']], label: [41.8, 38.6], wide: [43.4, 39.4], poly: [[38.75, 37.95], [38.7, 38.35], [38.8, 38.8], [39.0, 39.6], [39.5, 39.75], [40.5, 39.9], [41.5, 40], [42.2, 41.0], [45.2, 41.2], [46.6, 40.2], [48, 39.5], [45.4, 38.7], [44.5, 37.8], [44.2, 37.25], [43.4, 37.3], [42.6, 37.35], [41.8, 37.55], [41.0, 37.7], [40.2, 38.0], [39.4, 37.75], [38.53, 37.52]] },
  // Iberia and Albania between the Caucasus and Armenia, whom Pompey fought in 65 BC (Plutarch, Pompey 34–35; Dio 37.1–5),
  // two kingdoms since Round 508 (data/powersEast.ts). Iberia holds the upper Cyrus and Colchis below the crest, from
  // the Black Sea to the Alazani; Albania the lower Cyrus from there down to the Caspian Sea, with Derbent's shore and
  // the Apsheron, its coast traced along the map's own shoreline (data/mapPath.ts), so it covers no open sea (Strabo
  // 11.3.1–2, 11.4.1–2; Pliny, Natural History 6.29). They share the line from the crest above the Alazani to the
  // Armenian border.
  { id: 'caucasus', name: 'Iberia', held: [['caucasus']], label: [43.9, 42.1], poly: [[39.7, 43.3], [40.6, 43.7], [41.1, 43.55], [42.44, 43.3], [43.13, 43.05], [44.52, 42.7], [45.3, 42.57], [45.75, 42.4], [46.5, 41.9], [46.45, 41.5], [46.3, 41.2], [45.75, 41.3], [45.2, 41.2], [42.2, 41.0], [41.4, 41.5], [41.2, 41.7], [41.0, 42.5]] },
  { id: 'albania', name: 'Albania', held: [['albania']], label: [47.5, 40.75], poly: [[46.5, 41.9], [47.2, 42.0], [47.9, 42.525], [48.0, 42.42], [48.1, 42.35], [48.3, 42.1], [48.39, 41.94], [48.55, 41.88], [48.65, 41.8], [48.9, 41.52], [49.04, 41.41], [49.13, 41.28], [49.19, 41.06], [49.38, 40.87], [49.54, 40.79], [49.51, 40.7], [49.54, 40.66], [49.81, 40.57], [50.05, 40.58], [50.11, 40.53], [50.24, 40.5], [50.35, 40.39], [50.39, 40.23], [50.23, 40.34], [50.13, 40.36], [49.98, 40.32], [49.9, 40.37], [49.82, 40.29], [49.58, 40.22], [48, 39.5], [46.6, 40.2], [45.2, 41.2], [45.75, 41.3], [46.3, 41.2], [46.45, 41.5]] },
  { id: 'mesopotamia', name: 'Mesopotamia', held: [['seleucids', -141], ['parthia', 224], ['persia']], label: [41.5, 34.5], wide: [43.2, 33.6], poly: [[38.53, 37.52], [39.4, 37.75], [40.2, 38.0], [41.0, 37.7], [41.8, 37.55], [42.6, 37.35], [43.4, 37.3], [44.2, 37.25], [44.6, 36.6], [45.2, 35.9], [45.4, 35.2], [45.5, 34.4], [45.7, 33.75], [46.2, 33.1], [46.9, 32.4], [47.5, 31.6], [47.7, 31.0], [48.0, 30.5], [48.5, 29.95], [47.8, 30.5], [47.43, 31.0], [47.0, 31.0], [46.26, 31.05], [45.3, 31.3], [44.9, 31.6], [44.4, 32.0], [44.42, 32.54], [44.1, 33.0], [43.78, 33.35], [43.3, 33.42], [42.83, 33.64], [42.4, 34.1], [41.98, 34.37], [41.5, 34.42], [40.92, 34.45], [40.73, 34.75], [40.45, 35.05], [40.14, 35.33], [39.6, 35.75], [39.0, 35.95], [38.6, 35.95], [38.05, 36.0], [38.1, 36.3], [38.0, 36.8], [37.95, 37.05], [38.2, 37.25]] },
  { id: 'arabia', name: 'Arabia', held: [['nabataeans', 106], ['rome']], label: [38.5, 29.3], poly: [[34.3, 31.25], [35.4, 31.0], [35.5, 31.5], [35.6, 32.3], [36.0, 32.6], [36.6, 32.75], [37.2, 32.9], [38.5, 32.9], [39.6, 32.0], [40.2, 30.6], [40.0, 29.6], [39.2, 28.3], [38.6, 27.3], [37.8, 26.4], [36.6, 25.6], [36.0, 25.6], [34.5, 26.5], [34.5, 29]] },
  { id: 'cyrenaica', name: 'Cyrenaica', held: [['ptolemies', -74], ['rome']], poly: [[18.6, 30.2], [18.75, 30.6], [19.6, 31.3], [19.8, 32.4], [21.5, 33.1], [23.0, 33.0], [24.5, 32.3], [25.3, 31.7], [25.0, 30.6], [24.7, 29.6], [23.2, 29.0], [21.6, 28.8], [20.3, 29.2], [19.2, 29.8]] },
  { id: 'crete', name: 'Creta', held: [['cretans', -67], ['rome']], label: [24.8, 35.25], poly: [[23.4, 34.8], [26.5, 34.8], [26.5, 35.8], [23.4, 35.8]] },
  { id: 'cyprus', name: 'Cyprus', held: [['ptolemies', -58], ['rome']], poly: [[32.2, 34.5], [34.7, 34.5], [34.7, 35.8], [32.2, 35.8]] },
  { id: 'tripolitania', name: 'Tripolitania', held: [['carthage', -146], ['numidia', -46], ['rome']], poly: [[10.4, 33.9], [12.0, 33.2], [15.3, 32.6], [17.5, 31.5], [18.75, 30.6], [18.6, 30.2], [17.2, 30.1], [15.6, 30.3], [14.2, 30.2], [12.8, 30.3], [11.2, 30.6], [10.05, 31.4], [10.0, 32.5], [10.1, 33.75]] },
  { id: 'numidia', name: 'Numidia', held: [['numidia', -46], ['rome']], label: [3.6, 35.3], poly: [[-2.35, 35.4], [-1.0, 35.9], [0.5, 36.5], [3.0, 37.0], [5.5, 37.1], [7.5, 37.3], [8.3, 37.3], [8.3, 34.0], [7.6, 34.25], [6.6, 34.55], [5.7, 34.75], [4.6, 34.55], [3.5, 34.2], [2.2, 33.75], [0.8, 33.4], [-0.6, 32.9], [-1.8, 32.4], [-3.2, 32.45], [-3.99, 33.05], [-3.7, 33.35], [-3.35, 34.23], [-2.85, 34.75], [-2.4, 35.0], [-2.35, 35.4]] },
  { id: 'mauretania', name: 'Mauretania', held: [['mauri', 40], ['rome']], label: [-6, 32], poly: [[-11, 36.0], [-8.3, 35.96], [-5.6, 35.92], [-4.0, 35.6], [-2.35, 35.4], [-2.4, 35.0], [-2.85, 34.75], [-3.35, 34.23], [-3.7, 33.35], [-3.99, 33.05], [-4.75, 32.68], [-5.6, 32.0], [-6.45, 31.5], [-7.0, 31.3], [-7.9, 31.06], [-8.6, 30.95], [-9.85, 30.63], [-11, 30.6], [-11, 33.3]] },
  // ——— the game's provinces (Roman years from PROVINCES; these give who held them otherwise) ———
  { id: 'hispania_citerior', held: [['iberians']], label: [-3.2, 41.2], poly: [[-10, 44], [-1.8, 43.4], [3.2, 42.4], [4, 40], [0, 37.5], [-2, 37], [-4, 38.5], [-6, 40.5], [-10, 42]] },
  { id: 'hispania_ulterior', held: [['carthage', -206], ['iberians']], label: [-6.6, 38.3], poly: [[-10, 42], [-6, 40.5], [-4, 38.5], [-2, 37], [-1.5, 35.9], [-10, 35.9]] },
  { id: 'gallia_transalpina', held: [['gauls']], label: [4.2, 44.6], poly: [[1, 43.3], [1.8, 44.2], [4, 45.3], [5.5, 46.4], [7, 46.2], [7.6, 44.1], [7.6, 43.5], [3.2, 42.4]] },
  { id: 'gallia_cisalpina', held: [['gauls']], label: [10.4, 45.6], poly: [[7, 46.2], [10, 46.6], [12.5, 46.6], [13.8, 45.7], [12.4, 44.1], [9.9, 43.9], [7.6, 44.1]] },
  { id: 'italia', held: [['rome']], label: [16.3, 40.5], poly: [[7.6, 44.1], [9.9, 43.9], [12.4, 44.1], [19, 41], [19, 39.5], [16, 37.6], [10.5, 42.5]] },
  { id: 'sardinia', held: [['carthage']], label: [9.0, 40.2], poly: [[8, 38.8], [10, 38.8], [10, 43.1], [8, 43.1]] },
  { id: 'sicilia', held: [['carthage']], label: [14.1, 37.55], poly: [[12, 36.5], [15.62, 36.5], [15.62, 38.35], [12, 38.35]] },
  { id: 'macedonia', held: [['macedon']], label: [21.2, 42.0], poly: [[19, 42.5], [19.3, 40], [20, 37], [24, 36], [27, 40.5], [26.2, 41.8], [23, 42.3], [21, 42.6]] },
  { id: 'asia', held: [['pergamon']], label: [29.2, 38.6], poly: [[26, 40.5], [28.6, 40.4], [28.55, 40.2], [29.0, 39.95], [30.0, 39.85], [31, 40], [31, 37], [29, 36.3], [27, 36.5], [26, 38]] },
  { id: 'cilicia', held: [['seleucids']], label: [33.6, 37.0], poly: [[31, 37], [33, 38], [36.3, 37.6], [36.0, 36.6], [34, 36], [32, 36.1]] },
  { id: 'syria', held: [['seleucids']], label: [37.4, 34.6], poly: [[36.3, 37.6], [36.9, 37.55], [37.4, 37.1], [37.95, 37.05], [38.0, 36.8], [38.1, 36.3], [38.05, 36.0], [38.6, 35.95], [39.0, 35.95], [39.6, 35.75], [40.14, 35.33], [40.45, 35.05], [40.73, 34.75], [40.92, 34.45], [39.8, 33.6], [38.5, 32.9], [37.2, 32.9], [36.6, 32.75], [36.0, 32.6], [35.6, 32.3], [35.5, 31.5], [35.4, 31.0], [34.3, 31.25], [34.6, 33.5], [35.8, 36.0], [36.0, 36.6]] },
  { id: 'aegyptus', held: [['ptolemies']], label: [31.5, 28.4], poly: [[25.3, 31.7], [29.0, 31.6], [31.0, 31.75], [32.3, 31.45], [34.2, 31.35], [34.5, 29], [34.3, 27.6], [35.0, 26.0], [35.9, 24.2], [35.9, 23.4], [34.8, 23.3], [33.8, 23.1], [32.95, 23.0], [32.3, 23.0], [32.6, 24.1], [32.5, 25.0], [32.45, 25.7], [32.1, 25.95], [31.75, 26.1], [31.45, 26.55], [30.95, 27.2], [30.55, 28.1], [30.65, 28.8], [30.3, 29.1], [30.4, 29.7], [30.7, 30.05], [30.2, 30.5], [29.0, 30.85], [27.5, 31.0], [26.0, 31.05], [25.0, 30.6]] },
  { id: 'africa', held: [['carthage']], label: [9.8, 35.4], poly: [[8.3, 37.3], [11.3, 37.3], [11.3, 35], [10.2, 33.5], [8.3, 34]] },
  { id: 'pannonia', held: [['illyrians']], label: [17, 46.6], poly: [[13.8, 45.7], [14.6, 46.0], [15.5, 46.25], [15.9, 46.9], [16.0, 47.6], [16.05, 48.33], [16.37, 48.21], [16.92, 48.12], [17.6, 47.9], [18.12, 47.76], [18.74, 47.79], [19.13, 47.78], [19.05, 47.5], [18.93, 46.96], [18.86, 46.62], [18.95, 46.18], [18.68, 45.99], [19.0, 45.35], [19.85, 45.25], [20.25, 45.13], [20.46, 44.82], [19.35, 44.9], [17, 45], [15.5, 44.8]] },
  { id: 'dacia', held: [['dacians', 106], ['goths']], label: [24, 46.3], poly: [[21.4, 48.12], [22.1, 48.3], [22.9, 47.95], [24.0, 47.8], [25.0, 47.7], [25.7, 47.0], [26.1, 46.3], [26.3, 45.75], [25.5, 45.45], [24.7, 45.6], [24.3, 45.5], [24.35, 45.0], [24.4, 44.4], [24.47, 43.72], [23.96, 43.73], [23.24, 43.83], [22.87, 43.99], [22.66, 44.63], [22.4, 44.72], [21.63, 44.66], [20.93, 44.66], [20.46, 44.82], [20.25, 45.13], [20.3, 45.2], [20.15, 46.25], [20.15, 46.71], [20.2, 47.17], [20.77, 47.62]] },
  // Britain south of the Forth and the Clyde (Tacitus, Agricola 23), between Ireland and the German sea
  { id: 'britannia', held: [['britons']], label: [-2.5, 49.75], wide: [-1.8, 52.7], poly: [[-6.5, 49.5], [-2.2, 49.64], [0.6, 50.4], [1.45, 50.9], [1.95, 51.4], [2.2, 52.5], [0, 55], [-1.8, 56.05], [-4.6, 56.0], [-5.95, 55.6], [-5.25, 54.6], [-5.2, 53.3], [-5.75, 51.7]] },
  // ——— peoples and kingdoms beyond the provinces of the frame's edges ———
  // north of the Forth–Clyde isthmus (Tacitus, Agricola 23–38)
  { id: 'caledonia', name: 'Caledonia', held: [['caledonians']], label: [-4.4, 56.8], poly: [[-8, 56.0], [-4.6, 56.0], [-1.8, 56.05], [-1, 56.5], [-1, 59], [-8, 59]] },
  // the Bosporan kingdom of Panticapaeum and Phanagoria, Mithridates VI's from about 108 BC (Strabo 7.4.4) and
  // Pharnaces' after him (Appian, Mithridatic Wars 113)
  { id: 'bosporus', name: 'the Bosporus', held: [['bosporus', -108], ['pontus', -63], ['bosporus']], label: [35.2, 45.6], poly: [[32.4, 45.5], [33.6, 46.2], [35.3, 45.6], [36.6, 45.6], [37.8, 45.5], [38.6, 45.2], [38.2, 44.4], [36.5, 44.3], [33.3, 44.3]] },
  // Kush above the First Cataract, ruled from Meroë (Herodotus 2.29; Strabo 17.1.54; Pliny 6.181–186)
  { id: 'kush', name: 'Aethiopia', held: [['kush']], label: [32.6, 19.4], poly: [[32.95, 23.0], [32.4, 22.4], [31.85, 21.75], [31.6, 21.1], [32.2, 20.5], [33.0, 20.05], [33.8, 19.55], [34.3, 18.5], [34.6, 17.5], [35.2, 16.3], [35.8, 15.2], [36.4, 14.3], [36.2, 12.5], [32.0, 12.5], [32.1, 13.6], [31.95, 14.8], [31.9, 15.7], [32.3, 16.5], [31.8, 17.4], [30.9, 17.6], [30.2, 18.3], [29.9, 19.3], [29.95, 20.4], [30.5, 21.3], [31.05, 21.95], [31.6, 22.6], [32.3, 23.0]] },
  // the incense kingdoms of the south, Saba and Himyar (Strabo 16.4.2, 16.4.22–24; Pliny 6.161, 12.51–65)
  { id: 'arabia_felix', name: 'Arabia Felix', held: [['arabia_felix']], label: [46.5, 15.6], poly: [[42.5, 17.6], [44, 19.2], [47, 18.6], [52, 17.4], [53, 16.4], [52.5, 15.5], [49, 13.8], [45, 12.4], [43.2, 12.4]] },
  // client kingdoms inside a province's outline, painted over it while their kings rule
  // the Hasmonaeans freed Judaea from the Seleucids in 142/141 BC (1 Maccabees 13.41–42); Herod's line ruled until
  // Archelaus was deposed in AD 6 (Josephus, Antiquities 17.342–355); Agrippa I was king AD 41–44 (Antiquities 19.274–275, 343–350)
  { id: 'judaea', name: 'Judaea', held: [['judaea', 6], ['', 41], ['judaea', 44], ['']], from: -141, label: [35.25, 31.75], poly: [[34.2, 31.2], [34.9, 33.3], [35.9, 33.3], [36.0, 31.0], [35.4, 30.4], [34.5, 30.7]] },
  // Odaenathus and Zenobia's Palmyra, master of the East from Valerian's capture in AD 260 (Historia Augusta, Gallienus
  // 10; Zosimus 1.39) until Aurelian took it in 272 and razed it after its revolt in 273 (Zosimus 1.61)
  // Roman Mesopotamia: Severus made a province of the land between the Euphrates and the Tigris down to the Khabur, with
  // Nisibis its capital, in AD 197–198 (Dio 75.3.2); Jovian gave Nisibis and Singara back to Persia in 363 (Ammianus 25.7.9)
  { id: 'mesopotamia_r', name: 'Roman Mesopotamia', held: [['rome', 363], ['persia']], from: 197, poly: [[38.05, 37.1], [38.53, 37.52], [39.4, 37.75], [40.2, 38.0], [41.0, 37.7], [41.8, 37.55], [42.35, 37.4], [42.5, 36.9], [42.35, 36.5], [41.9, 36.22], [41.0, 36.1], [40.75, 35.6], [40.45, 35.1], [40.14, 35.33], [39.6, 35.75], [39.0, 35.95], [38.15, 36.05], [38.0, 36.6]] },
  { id: 'palmyrene', name: 'the Palmyrene desert', held: [['palmyra', 274]], from: 260, label: [38.6, 34.4], poly: [[37.2, 35.6], [38.9, 36.0], [40.4, 35.0], [40.9, 34.3], [39.5, 33.2], [37.6, 33.6]] },
  // ——— the free Greek cities and leagues (data/powersGraecia.ts, R471), painted over the lands around them while they
  // stand; too small to carry their names, they are named by their towns' marks ———
  // Massilia and the coast it held between its colonies (Strabo 4.1.5, 4.1.9)
  { id: 'massilia', name: 'Massilia', held: [['massilia']], poly: [[4.6, 43.55], [5.2, 43.62], [5.8, 43.5], [6.5, 43.45], [7.0, 43.7], [7.35, 43.78], [7.45, 43.55], [7.0, 43.0], [5.0, 42.9], [4.5, 43.2]] },
  // Hiero's kingdom: the south-east of Sicily from Tauromenium to Pachynus, with Leontini, Megara, Acrae and Helorus,
  // left to him by the treaty of 263 BC (Diodorus 23.4.1)
  { id: 'syracusae', name: 'Syracusae', held: [['syracuse']], poly: [[14.75, 36.7], [14.7, 37.2], [14.85, 37.5], [15.0, 37.75], [15.2, 37.95], [15.8, 37.95], [15.8, 36.5], [15.05, 36.55]] },
  // Aetolia between the Achelous and Locris, with Naupactus on the gulf (Strabo 10.2.3–4)
  { id: 'aetolia', name: 'Aetolia', held: [['aetolians']], poly: [[21.05, 38.35], [21.1, 38.85], [21.45, 39.15], [22.0, 39.05], [22.55, 38.85], [22.6, 38.45], [22.0, 38.3], [21.5, 38.25]] },
  // the whole Peloponnese once Sparta, Messene and Elis were brought in, 192–191 BC (Livy 35.37, 36.31–35)
  { id: 'peloponnesus', name: 'Peloponnesus', held: [['achaeans']], from: -191, poly: [[21.1, 37.9], [21.4, 38.15], [22.2, 38.32], [22.9, 38.05], [23.4, 37.6], [23.2, 36.4], [22.4, 36.35], [21.6, 36.7]] },
  // the League's cities of the north and middle of the Peloponnese: Achaea, Sicyon, Argos and Arcadian Megalopolis
  // (Polybius 2.43–44, 2.52–54)
  { id: 'achaea', name: 'Achaea', held: [['achaeans']], poly: [[21.4, 38.15], [22.2, 38.32], [22.9, 38.05], [23.15, 37.65], [22.85, 37.3], [22.2, 37.25], [21.7, 37.55]] },
  // Lycia and Caria south of the Maeander, Rhodes' from the peace of Apamea until the Senate freed them in 167 BC
  // (Polybius 21.24.7–8, 30.5.12; Livy 37.56.5–6, 45.25.6)
  { id: 'peraea', name: 'Caria and Lycia', held: [['rhodes', -166]], from: -188, poly: [[27.25, 37.4], [28.3, 37.65], [29.6, 37.35], [30.6, 36.9], [30.55, 36.2], [29.3, 36.15], [28.4, 36.55], [27.25, 36.6]] },
  { id: 'rhodus', name: 'Rhodus', held: [['rhodes']], poly: [[27.65, 35.85], [28.3, 35.85], [28.3, 36.5], [27.65, 36.5]] },
  // ——— lands of the West given or taken from 407: drawn only while somebody holds them (engine/galliae.ts holderNow) ———
  ...WEST_LANDS.map((w): MapRegion => ({ ...w, held: [['']], from: 407 })),
];

/** Where a power's name is written, while it holds that land; the known world's map uses POWER_HOME_WIDE first. */
export const POWER_HOME: Record<string, string> = {
  carthage: 'africa', gauls: 'gaul_n', macedon: 'macedonia', pergamon: 'asia', seleucids: 'syria', ptolemies: 'aegyptus', pontus: 'pontus', bithynia: 'bithynia',
  parthia: 'mesopotamia', persia: 'mesopotamia', dacians: 'dacia', thracians: 'moesia', illyrians: 'illyricum', britons: 'britannia', galatians: 'galatia',
  armenia: 'armenia', nabataeans: 'arabia', cretans: 'crete', goths: 'gothia', celts: 'raetia', sarmatians: 'sarmatia', germans: 'germania',
  iberians: 'hispania_citerior', numidia: 'numidia', mauri: 'mauretania',
  caledonians: 'caledonia', cappadocia: 'cappadocia', commagene: 'commagene', judaea: 'judaea', caucasus: 'caucasus', albania: 'albania', bosporus: 'bosporus',
  kush: 'kush', arabia_felix: 'arabia_felix', palmyra: 'palmyrene',
};
export const POWER_HOME_WIDE: Record<string, string> = { parthia: 'iran', persia: 'iran' };

/** Powers whose lands lie beyond the edge of the known world's map: a pointer at the edge stands for them. */
export const POINTERS: { power: string; at: LonLat; text: string }[] = [
  { power: 'india', at: [60.3, 18.7], text: 'To India' },
];

/** Where each province is governed from when it is first a province (the province maps' first place, data/
 *  provinceDetail.ts); a seat that moved later is in LATER_SEATS, and capitalIn gives the seat of a year. */
export const CAPITALS: Record<string, [string, number, number]> = {
  italia: ['Roma', 12.5, 41.9], macedonia: ['Thessalonica', 22.94, 40.64], gallia_transalpina: ['Narbo', 3.0, 43.18],
  gallia_cisalpina: ['Mediolanum', 9.19, 45.46], hispania_citerior: ['Carthago Nova', -0.98, 37.6], hispania_ulterior: ['Corduba', -4.78, 37.88],
  sicilia: ['Lilybaeum', 12.44, 37.8], sardinia: ['Caralis', 9.11, 39.22], africa: ['Utica', 10.06, 37.06], asia: ['Ephesus', 27.34, 37.94],
  cilicia: ['Tarsus', 34.9, 36.92], syria: ['Antiochia', 36.16, 36.2], aegyptus: ['Alexandria', 29.92, 31.2], pannonia: ['Carnuntum', 16.92, 47.9],
  dacia: ['Sarmizegetusa', 23.31, 45.62], britannia: ['Londinium', -0.12, 51.51],
  // the legate of Moesia sat with his legions on the river, and no seat is recorded for AD 6: Novae, the legions'
  // fortress in the middle of the Moesian bank, the Eighth Augusta's under Claudius and the First Italica's from AD 70
  // (Ptolemy, Geography 3.10)
  moesia: ['Novae', 25.38, 43.61],
};
/** Seats that moved, [from year, town, lon, lat]: Augustus' settlement of 27 BC made Tarraco, "the work of the Scipios
 *  as Carthago was of the Carthaginians", the seat of Tarraconensis (Pliny, Natural History 3.21; Strabo 3.4.7); the
 *  proconsul of Africa sat at Utica while Carthage lay in ruins (Strabo 17.3.13) and at Carthage once Augustus had
 *  peopled Caesar's colony there in 29 BC (Dio 52.43.1; Appian, Punica 136; Strabo 17.3.15), where the proconsuls tried
 *  the martyrs of Scillium and Perpetua (the Acts of the Scillitan Martyrs; the Passion of Perpetua 6). The other seats
 *  stand as their sources give them: Corduba for Baetica (Strabo 3.2.1), Narbo for Narbonensis (Pliny 3.32), Ephesus
 *  for Asia (Ulpian, Digest 1.16.4.5), Thessalonica, Tarsus, Antioch and Alexandria. */
export const LATER_SEATS: Record<string, [from: number, name: string, lon: number, lat: number][]> = {
  hispania_citerior: [[-27, 'Tarraco', 1.25, 41.12]],
  gallia_transalpina: [[ARELATE_FROM, 'Arelate', 4.63, 43.68]],
  africa: [[-29, 'Carthago', 10.32, 36.85]],
  // while Syracuse was Hiero's kingdom the praetor of Sicily sat at Lilybaeum, the old Punic base at the western cape
  // (the praetor Marcus Aemilius there in 218 BC: Livy 21.49–51); from Marcellus' capture of Syracuse (Livy 25.31) the
  // governors lived in Hiero's palace on Ortygia (Cicero, Verrines 2.4.118, 2.5.30), and a quaestor stayed at
  // Lilybaeum, as Cicero did in 75 BC (Plutarch, Cicero 6.1; Cicero, For Plancius 65)
  sicilia: [[-211, 'Syracusae', 15.29, 37.08]],
};
/** The seat a province is governed from in a year: [town, lon, lat]. */
export function capitalIn(id: string, year: number): [string, number, number] | undefined {
  const later = (LATER_SEATS[id] ?? []).filter(([from]) => year >= from).pop();
  return later ? [later[1], later[2], later[3]] : CAPITALS[id];
}

/** The cities the emperors lived in when they no longer lived at Rome: Milan and Trier from Maximian's day (Latin Panegyrics 10
 *  and 11; Ausonius, Order of Famous Cities), Sirmium and Antioch, and Constantinople from its dedication on 11 May 330.
 *  Milan was given up for Ravenna in 402 and the court had left Trier by about 395. */
export const COURT_CITIES: { name: string; lon: number; lat: number; from: number; to?: number }[] = [
  { name: 'Treveri', lon: 6.64, lat: 49.75, from: 286, to: 395 },
  { name: 'Mediolanum', lon: 9.19, lat: 45.46, from: 286, to: 402 },
  { name: 'Ravenna', lon: 12.2, lat: 44.42, from: 402 },
  { name: 'Sirmium', lon: 19.61, lat: 44.97, from: 293, to: 395 },
  { name: 'Constantinopolis', lon: 28.98, lat: 41.01, from: 330 },
  { name: 'Antiochia', lon: 36.16, lat: 36.2, from: 293 },
];
export const courtCities = (year: number) => COURT_CITIES.filter((c) => year >= c.from && (c.to === undefined || year < c.to));

/** The great roads, drawn once built. */
export const ROADS: { name: string; from: number; pts: LonLat[] }[] = [
  { name: 'Via Appia', from: -312, pts: [[12.5, 41.9], [13.2, 41.3], [14.25, 41.08], [14.78, 41.13], [17.24, 40.47], [17.94, 40.64]] },
  { name: 'Via Flaminia', from: -220, pts: [[12.5, 41.9], [12.6, 42.6], [12.9, 43.3], [12.57, 44.06]] },
  { name: 'Via Aemilia', from: -187, pts: [[12.57, 44.06], [12.2, 44.42], [11.34, 44.49], [10.3, 44.8], [9.69, 45.05]] },
  { name: 'Via Egnatia', from: -146, pts: [[19.45, 41.32], [20.8, 41.1], [22.52, 40.76], [22.94, 40.64], [23.85, 40.82], [24.4, 40.94]] },
  { name: 'Via Domitia', from: -118, pts: [[7.3, 43.8], [6.74, 43.43], [5.4, 43.5], [4.63, 43.68], [4.36, 43.84], [3.0, 43.18], [2.9, 42.5]] },
];

/** Sea names; `wide` ones are written only on the map of the known world. */
export const SEAS: { name: string; at: LonLat; size: number; wide?: boolean; rotate?: number; /** written in two lines, where the water is narrow */ stack?: boolean; /** written over the small islands of its own water */ over?: boolean; /** other places on the same water, for when a name or a mark stands on the first */ also?: LonLat[] }[] = [
  { name: 'Mare Internum', at: [17.5, 34.6], size: 15, also: [[18.6, 33.4], [19.0, 35.6], [29.6, 33.3], [5.6, 38.4]] },
  { name: 'Oceanus', at: [-9.3, 46.3], size: 13, also: [[-9.2, 44.8], [-9.0, 47.6]] },
  { name: 'Pontus Euxinus', at: [34.5, 43.4], size: 13, also: [[34.0, 42.8], [33.4, 44.0], [36.0, 43.2]] },
  { name: 'Mare Aegaeum', at: [25.0, 38.7], size: 9, stack: true, over: true, also: [[24.7, 39.7], [25.2, 37.7], [24.6, 38.2], [25.1, 36.3]] },
  { name: 'Mare Hadriaticum', at: [15.75, 42.75], size: 9, rotate: 41, also: [[15.1, 43.2], [16.5, 42.3]] },
  { name: 'Mare Tyrrhenum', at: [12.35, 40.35], size: 10, stack: true, also: [[12.0, 39.6], [12.9, 39.3], [11.2, 40.4], [6.4, 40.3]] },
  { name: 'Mare Caspium', at: [50.6, 41.2], size: 10, wide: true, rotate: 72 },
  { name: 'Sinus Persicus', at: [51.3, 27.05], size: 8, wide: true, rotate: 29 },
  { name: 'Sinus Arabicus', at: [38.3, 21.0], size: 9, wide: true, rotate: 61 },
  { name: 'Mare Erythraeum', at: [59.0, 16.5], size: 13, wide: true, also: [[58.0, 18.2]] },
  { name: 'Oceanus Germanicus', at: [3.2, 55.6], size: 12, wide: true },
  { name: 'Mare Suebicum', at: [18.3, 55.75], size: 9, wide: true, stack: true, also: [[19.2, 56.6]] },
  { name: 'Palus Maeotis', at: [36.75, 46.25], size: 7, wide: true, stack: true },
];
