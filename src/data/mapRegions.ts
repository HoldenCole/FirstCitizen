// Who holds the land around the Mediterranean and beyond, year by year, for the world map (ui/map.tsx): the
// Mediterranean frame of the Republic tab and the known world of the World tab (data/mapPath.ts KNOWN_VIEW).
// Outlines are rough [lon, lat] polygons; the map clips them to the coastline, so they may run
// out to sea. Later regions are painted over earlier ones, so the game's provinces come late, and the client
// kingdoms that sat inside a province's outline come after them. Power ids are those of data/powers.ts.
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
  caledonians: ['the Caledonians', '#4f6f5a'],
  cappadocia: ['Cappadocia', '#8a5a6a'],
  commagene: ['Commagene', '#a0688c'],
  judaea: ['Judaea', '#5f74a0'],
  caucasus: ['Iberia and Albania', '#4f8a7a'],
  bosporus: ['the Bosporus', '#4a76a0'],
  kush: ['Kush', '#a0603a'],
  arabia_felix: ['Arabia Felix', '#b8862f'],
  palmyra: ['Palmyra', '#a04a5a'],
  india: ['India', '#c08a2a'],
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

const holderIn = (held: Holder[], year: number): string | undefined => {
  for (const [o, until] of held) if (until === undefined || year < until) return o || undefined;
  return undefined;
};

/** Years when a power held a land the outlines give to someone else: [region, power, first year, until (exclusive)]. */
export const OVERRIDES: [region: string, owner: string, from: number, until: number][] = [
  // Zenobia's years: the Palmyrenes took Egypt in AD 270 (Zosimus 1.44) and sacked Bostra in Arabia (the
  // inscription of the temple of Jupiter Hammon there); Aurelian won the East back in 272 at Immae and Emesa
  // (Zosimus 1.50–56; Historia Augusta, Aurelian 22–28), and Probus Egypt (Historia Augusta, Probus 9).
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
  { id: 'gaul_n', name: 'Gallia Comata', held: [['gauls', -51], ['rome']], label: [1.5, 47.2], wide: [2.2, 48.2], poly: [[-5, 48.5], [-2, 49.9], [1.6, 50.85], [2.4, 51.25], [3.5, 51.75], [4.3, 52.25], [5.2, 51.95], [6.0, 51.85], [6.6, 51.65], [6.95, 50.95], [7.6, 50.36], [8.27, 50.0], [8, 49.5], [8, 47.6], [7, 46.5], [7, 46.2], [5.5, 46.4], [4, 45.3], [1.8, 44.2], [1, 43.3], [-1.8, 43.4], [-4.5, 47.5]] },
  // Germania east of the Rhine to the Vistula (Ptolemy, Geography 2.11), with the Cimbric peninsula and its islands (Tacitus, Germania 1, 37)
  { id: 'germania', name: 'Germania', held: [['germans']], label: [12.5, 49.3], wide: [11.5, 52.6], poly: [[4.3, 52.25], [3.8, 54.2], [7.6, 57.3], [10.6, 58.1], [11.4, 57.0], [12.6, 56.1], [12.75, 55.4], [14.2, 55.0], [19, 55.6], [22, 56.0], [22, 47.6], [19, 47.8], [17, 48.2], [14.5, 47.8], [8, 47.6], [8, 49.5], [8.27, 50.0], [7.6, 50.36], [6.95, 50.95], [6.6, 51.65], [6.0, 51.85], [5.2, 51.95]] },
  { id: 'iazyges', name: 'the Hungarian plain', held: [['sarmatians']], poly: [[19, 47.8], [22, 47.6], [21, 45], [19.5, 45.2]] },
  // the steppe from the Carpathians to the Volga and the Caucasus (Strabo 7.3.17, 11.2.1; Tacitus, Germania 46)
  { id: 'sarmatia', name: 'Sarmatia', held: [['sarmatians']], label: [33, 47.3], wide: [40, 51.2], poly: [[22, 47.6], [22, 56.5], [51.5, 56.5], [53.5, 50], [53.5, 47], [49, 46.3], [47.5, 44.5], [47.4, 43.0], [44, 43.4], [40, 44.6], [38.6, 45.2], [36, 45.1], [32.5, 46.2], [30.5, 46.0], [28.8, 45.2], [26, 45], [27, 46.5], [25, 47.8]] },
  { id: 'raetia', name: 'Raetia et Noricum', held: [['celts', -15], ['rome']], label: [11, 47.2], poly: [[7, 46.2], [10, 46.6], [12.5, 46.6], [13.8, 45.7], [14.5, 47.8], [8, 47.6], [7, 46.5]] },
  { id: 'illyricum', name: 'Illyricum', held: [['illyrians', -167], ['rome']], label: [17.4, 43.9], poly: [[13.8, 45.7], [15.5, 44.8], [17, 45], [19.5, 45.2], [19.6, 43.5], [20.2, 42], [19.4, 41.6], [18, 42.5], [15, 44.2], [13.6, 45.1]] },
  { id: 'moesia', name: 'Moesia', held: [['thracians', 6], ['rome']], label: [24.5, 43.6], poly: [[19.5, 45.2], [21, 45], [23.5, 44.5], [26, 45], [28.8, 45.2], [30, 45.2], [29.5, 43.2], [28.5, 43.2], [23, 42.3], [21, 42.6], [19.6, 43.5]] },
  { id: 'thracia', name: 'Thracia', held: [['thracians', 46], ['rome']], poly: [[23, 42.3], [26.2, 41.8], [27, 40.5], [29, 41.2], [28, 42.8], [28.5, 43.2]] },
  { id: 'bithynia', name: 'Bithynia', held: [['bithynia', -74], ['rome']], label: [31.3, 40.8], poly: [[29, 41.2], [33.5, 41.9], [33.5, 39.9], [31, 40], [29.5, 41.2]] },
  { id: 'pontus', name: 'Pontus', held: [['pontus', -64], ['rome']], label: [37.5, 40.8], poly: [[33.5, 41.9], [41.5, 41.2], [41.5, 40], [36, 39.8], [33.5, 39.9]] },
  { id: 'galatia', name: 'Galatia', held: [['galatians', -25], ['rome']], label: [32.6, 39.3], poly: [[31, 40], [36, 39.8], [41.5, 40], [39, 37.5], [36.3, 37.6], [33, 38], [31, 37]] },
  // Cappadocia, a kingdom until Archelaus died in AD 17 and Tiberius made it a province (Tacitus, Annals 2.42; Strabo 12.1.4)
  { id: 'cappadocia', name: 'Cappadocia', held: [['cappadocia', 17], ['rome']], label: [36.4, 38.75], poly: [[33.9, 39.8], [36, 39.8], [38.6, 39.9], [39.6, 38.7], [38.7, 38.2], [37.4, 38.0], [36.3, 37.6], [34.6, 37.7], [33.4, 38.4]] },
  // Commagene: free of the Seleucids about 163 BC (Diodorus 31.19a); a province on Antiochus III's death (Tacitus,
  // Annals 2.42, 2.56), given back to Antiochus IV in AD 38 (Dio 59.8), annexed for good in AD 72 (Josephus, Jewish War 7.219–243)
  { id: 'commagene', name: 'Commagene', held: [['seleucids', -163], ['commagene', 18], ['rome', 38], ['commagene', 72], ['rome']], label: [38.1, 37.75], poly: [[36.9, 37.55], [38.8, 37.2], [39.3, 37.5], [38.7, 38.2], [37.4, 38.0]] },
  // the Iranian plateau to the frame's east edge: Seleucid until Mithridates I took Media and Babylonia in the 140s BC
  // (Justin 41.6), Arsacid until Ardashir beat Artabanus IV in AD 224 (Dio 80.3), then Sasanian
  { id: 'iran', name: 'Media and Persis', held: [['seleucids', -141], ['parthia', 224], ['persia']], wide: [54.5, 32.6], poly: [[44.5, 39.5], [48, 39.5], [49.5, 37.5], [54, 37.2], [54.5, 38.5], [58, 38.6], [63.5, 38.0], [63.5, 24.5], [59, 24.5], [57.4, 25.1], [56.6, 26.45], [56, 26.8], [54.5, 26.4], [52, 26.9], [50, 28], [48.6, 29.9], [47.6, 32], [46.2, 33.5], [45.8, 35.5], [44.5, 37.2]] },
  // Parthyene, where Arsaces rose against the Seleucids, the Arsacid era running from 247 BC (Strabo 11.9.2; Justin 41.4)
  { id: 'parthyene', name: 'Parthyene', held: [['parthia', -141], ['']], from: -247, poly: [[54.5, 38.5], [58, 38.6], [61.5, 37.6], [60.5, 35.6], [57, 35.4], [54.2, 36.6]] },
  { id: 'armenia', name: 'Armenia', held: [['armenia']], label: [41.8, 38.6], wide: [43.4, 39.4], poly: [[39, 37.5], [41.5, 40], [42.2, 41.0], [45.2, 41.2], [46.6, 40.2], [48, 39.5], [44.5, 37.2], [43.5, 37.4]] },
  // Iberia and Albania between the Caucasus and Armenia, whom Pompey fought in 65 BC (Plutarch, Pompey 34–35; Dio 37.1–5)
  { id: 'caucasus', name: 'Iberia and Albania', held: [['caucasus']], label: [45.6, 42.1], poly: [[41.4, 41.9], [42.2, 41.0], [45.2, 41.2], [46.6, 40.2], [48, 39.5], [49.6, 40.3], [50.2, 40.6], [48.6, 41.9], [47.4, 43.0], [44, 43.4], [40.5, 43.3]] },
  { id: 'mesopotamia', name: 'Mesopotamia', held: [['seleucids', -141], ['parthia', 224], ['persia']], label: [41.5, 34.5], wide: [43.2, 33.6], poly: [[38.8, 37.2], [42.5, 37.3], [44.5, 37.2], [45.8, 35.5], [46.2, 33.5], [47.6, 32], [48.6, 29.9], [47.8, 29.3], [46.5, 29.2], [44, 30], [39, 33]] },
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
  // Britain south of the Forth and the Clyde (Tacitus, Agricola 23), between Ireland and the German sea
  { id: 'britannia', held: [['britons']], label: [-2.5, 49.75], wide: [-1.8, 52.7], poly: [[-6.5, 49.5], [2, 49.6], [2.2, 52.5], [0, 55], [-1.8, 56.05], [-4.6, 56.0], [-5.95, 55.6], [-5.25, 54.6], [-5.2, 53.3], [-5.75, 51.7]] },
  // ——— peoples and kingdoms beyond the provinces of the frame's edges ———
  // north of the Forth–Clyde isthmus (Tacitus, Agricola 23–38)
  { id: 'caledonia', name: 'Caledonia', held: [['caledonians']], label: [-4.4, 56.8], poly: [[-8, 56.0], [-4.6, 56.0], [-1.8, 56.05], [-1, 56.5], [-1, 59], [-8, 59]] },
  // the Bosporan kingdom of Panticapaeum and Phanagoria, Mithridates VI's from about 108 BC (Strabo 7.4.4) and
  // Pharnaces' after him (Appian, Mithridatic Wars 113)
  { id: 'bosporus', name: 'the Bosporus', held: [['bosporus', -108], ['pontus', -63], ['bosporus']], label: [35.2, 45.6], poly: [[32.4, 45.5], [33.6, 46.2], [35.3, 45.6], [36.6, 45.6], [37.8, 45.5], [38.6, 45.2], [38.2, 44.4], [36.5, 44.3], [33.3, 44.3]] },
  // Kush above the First Cataract, ruled from Meroë (Herodotus 2.29; Strabo 17.1.54; Pliny 6.181–186)
  { id: 'kush', name: 'Aethiopia', held: [['kush']], label: [32.6, 19.4], poly: [[28.5, 24.0], [32.5, 24.0], [35.6, 23.9], [38.8, 18.2], [39, 13], [28.5, 13]] },
  // the incense kingdoms of the south, Saba and Himyar (Strabo 16.4.2, 16.4.22–24; Pliny 6.161, 12.51–65)
  { id: 'arabia_felix', name: 'Arabia Felix', held: [['arabia_felix']], label: [46.5, 15.6], poly: [[42.5, 17.6], [44, 19.2], [47, 18.6], [52, 17.4], [53, 16.4], [52.5, 15.5], [49, 13.8], [45, 12.4], [43.2, 12.4]] },
  // client kingdoms inside a province's outline, painted over it while their kings rule
  // the Hasmonaeans freed Judaea from the Seleucids in 142/141 BC (1 Maccabees 13.41–42); Herod's line ruled until
  // Archelaus was deposed in AD 6 (Josephus, Antiquities 17.342–355); Agrippa I was king AD 41–44 (Antiquities 19.274–275, 343–350)
  { id: 'judaea', name: 'Judaea', held: [['judaea', 6], ['', 41], ['judaea', 44], ['']], from: -141, label: [35.25, 31.75], poly: [[34.2, 31.2], [34.9, 33.3], [35.9, 33.3], [36.0, 31.0], [35.4, 30.4], [34.5, 30.7]] },
  // Odaenathus and Zenobia's Palmyra, master of the East from Valerian's capture in AD 260 (Historia Augusta, Gallienus
  // 10; Zosimus 1.39) until Aurelian took it in 272 and razed it after its revolt in 273 (Zosimus 1.61)
  { id: 'palmyrene', name: 'the Palmyrene desert', held: [['palmyra', 274]], from: 260, label: [38.6, 34.4], poly: [[37.2, 35.6], [38.9, 36.0], [40.4, 35.0], [40.9, 34.3], [39.5, 33.2], [37.6, 33.6]] },
];

/** Where a power's name is written, while it holds that land; the known world's map uses POWER_HOME_WIDE first. */
export const POWER_HOME: Record<string, string> = {
  carthage: 'africa', gauls: 'gaul_n', macedon: 'macedonia', pergamon: 'asia', seleucids: 'syria', ptolemies: 'aegyptus', pontus: 'pontus', bithynia: 'bithynia',
  parthia: 'mesopotamia', persia: 'mesopotamia', dacians: 'dacia', thracians: 'moesia', illyrians: 'illyricum', britons: 'britannia', galatians: 'galatia',
  armenia: 'armenia', nabataeans: 'arabia', cretans: 'crete', goths: 'dacia', celts: 'raetia', sarmatians: 'sarmatia', germans: 'germania',
  iberians: 'hispania_citerior', numidia: 'numidia', mauri: 'mauretania',
  caledonians: 'caledonia', cappadocia: 'cappadocia', commagene: 'commagene', judaea: 'judaea', caucasus: 'caucasus', bosporus: 'bosporus',
  kush: 'kush', arabia_felix: 'arabia_felix', palmyra: 'palmyrene',
};
export const POWER_HOME_WIDE: Record<string, string> = { parthia: 'iran', persia: 'iran' };

/** Powers whose lands lie beyond the edge of the known world's map: a pointer at the edge stands for them. */
export const POINTERS: { power: string; at: LonLat; text: string }[] = [
  { power: 'india', at: [60.3, 18.7], text: 'To India' },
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

/** Sea names; `wide` ones are written only on the map of the known world. */
export const SEAS: { name: string; at: LonLat; size: number; wide?: boolean; rotate?: number }[] = [
  { name: 'Mare Internum', at: [17.5, 34.6], size: 15 },
  { name: 'Oceanus', at: [-9.3, 46.3], size: 13 },
  { name: 'Pontus Euxinus', at: [34.5, 43.4], size: 13 },
  { name: 'Mare Aegaeum', at: [25.2, 38.9], size: 10 },
  { name: 'Mare Hadriaticum', at: [15.2, 43.0], size: 10 },
  { name: 'Mare Tyrrhenum', at: [12.0, 40.0], size: 10 },
  { name: 'Mare Caspium', at: [50.6, 41.2], size: 10, wide: true, rotate: 72 },
  { name: 'Sinus Persicus', at: [51.3, 27.05], size: 8, wide: true, rotate: 29 },
  { name: 'Sinus Arabicus', at: [38.3, 21.0], size: 9, wide: true, rotate: 61 },
  { name: 'Mare Erythraeum', at: [59.0, 16.5], size: 13, wide: true },
  { name: 'Oceanus Germanicus', at: [3.2, 55.6], size: 12, wide: true },
  { name: 'Mare Suebicum', at: [18.2, 55.9], size: 11, wide: true },
  { name: 'Palus Maeotis', at: [36.6, 46.3], size: 9, wide: true },
];
