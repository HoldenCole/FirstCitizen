// The West from 407, land by land and month by month (R709): who holds what the emperor at Ravenna no longer does. The map,
// the governors, the lots, the posts, the assize towns and the line about peace all read this one table, through
// engine/galliae.ts; it holds only while history runs on its rails. A leaf: no imports.
//
// Sources: Hydatius (Spain, year by year), Prosper and the Gallic chronicles of 452 and 511, Orosius 7.38-43, Olympiodorus,
// Priscus, Jordanes. Britain: Zosimus 6.10. Spain shared out by lot in 411: Hydatius 41 (49). The Silings and Alans broken by
// Wallia for Rome, 416-418: Hydatius 52-60 (60-68). The Goths given Aquitaine from Tolosa to the Ocean, 418 or 419: Hydatius
// 61 (69), Prosper 1271. The Vandals in Baetica to 429, Castinus beaten in 422: Hydatius 69 (77); over to Africa in May 429:
// 80 (90). Hippo, the treaty of 11 February 435: Prosper 1321. Carthage, 19 October 439; the treaty of 442: Prosper 1339,
// 1347. The Sueves at Emerita in 439, at Hispalis in 441: Hydatius 111-115 (119-123). The Burgundians given land by the
// Rhine in 413, destroyed in 436 or 437, settled in Sapaudia in 443: Prosper 1250, 1322; Chronicle of 452, 118 and 128.
// The Pannonia by the Savus ceded to the Huns by Aetius, about 434: Priscus fr. 11. The outlines are rough, and so were they.

export type When = [year: number, month: number];
/** The peoples who hold Roman land: the map's name for each, its colour, and its kings with the first year of each. */
export interface Holder { name: string; colour: string; seat?: string; kings: [from: number, name: string][] }
export const HOLDERS: Record<string, Holder> = {
  gothi_t: { name: 'the Goths of Tolosa', colour: '#6a5a3a', seat: 'Tolosa', kings: [[418, 'Theodoric'], [451, 'Thorismund'], [453, 'Theodoric, the second of the name']] },
  suebi: { name: 'the Sueves', colour: '#7a6a4a', seat: 'Bracara', kings: [[411, 'Hermeric'], [438, 'Rechila'], [448, 'Rechiar']] },
  alani: { name: 'the Alans', colour: '#8a5f4a', kings: [[411, 'Addax']] },
  vandali_s: { name: 'the Siling Vandals', colour: '#8f7038', kings: [[411, 'Fredbal']] },
  vandali: { name: 'the Vandals', colour: '#8a4a3a', seat: 'Carthage', kings: [[419, 'Gunderic'], [428, 'Gaiseric']] },
  burgundi: { name: 'the Burgundians', colour: '#5a7a5a', kings: [[413, 'Gundahar'], [443, 'Gundioc']] },
  hunni: { name: 'the Huns', colour: '#4a4a4a', kings: [[425, 'Rua'], [435, 'Bleda and Attila'], [445, 'Attila'], [453, 'the sons of Attila, who are at war with each other']] },
};
/** The cities of Britain look after themselves: no one holds the land. */
export const NOBODY = '';

export interface Held { region: string; by: string; from: When; to?: When }
/** `region` is a game province or an outline of the map (data/mapRegions.ts). */
export const HELD: Held[] = [
  { region: 'britannia', by: NOBODY, from: [410, 10] },
  { region: 'hispania_ulterior', by: 'vandali_s', from: [411, 9], to: [418, 5] },
  { region: 'hispania_ulterior', by: 'vandali', from: [422, 8], to: [429, 4] },
  { region: 'hispania_ulterior', by: 'suebi', from: [441, 5] },
  { region: 'africa', by: 'vandali', from: [439, 9] },
  { region: 'pannonia', by: 'hunni', from: [434, 0] },
  { region: 'numidia', by: 'vandali', from: [435, 1], to: [442, 6] },
  { region: 'gothia', by: 'hunni', from: [376, 6] }, { region: 'iazyges', by: 'hunni', from: [425, 0] }, { region: 'dacia', by: 'hunni', from: [425, 0] },
  { region: 'w_aquitania', by: 'gothi_t', from: [418, 10] },
  { region: 'w_gallaecia', by: 'suebi', from: [411, 9] },
  { region: 'w_lusitania', by: 'alani', from: [411, 9], to: [418, 5] },
  { region: 'w_lusitania', by: 'suebi', from: [439, 5] },
  { region: 'w_vangiones', by: 'burgundi', from: [413, 2], to: [436, 10] },
  { region: 'w_sapaudia', by: 'burgundi', from: [443, 5] },
];

/** Lands of the map that are no province of the game and are drawn only while somebody holds them. */
export const WEST_LANDS: { id: string; name: string; label: [number, number]; poly: [number, number][] }[] = [
  { id: 'w_aquitania', name: 'Aquitaine, from Tolosa to the Ocean', label: [-0.1, 45.0], poly: [[1.9, 43.2], [2.0, 44.0], [1.0, 45.2], [0.9, 46.6], [-0.2, 47.2], [-2.6, 47.3], [-2.6, 45.0], [-2.0, 43.4], [-0.2, 42.8]] },
  { id: 'w_gallaecia', name: 'Gallaecia', label: [-7.8, 42.6], poly: [[-10, 44.2], [-6.0, 43.9], [-5.6, 41.9], [-7.0, 41.1], [-10, 41.1]] },
  { id: 'w_lusitania', name: 'Lusitania', label: [-7.6, 39.2], poly: [[-10, 41.1], [-7.0, 41.1], [-5.4, 39.9], [-5.4, 38.6], [-7.2, 37.0], [-10, 36.8]] },
  { id: 'w_vangiones', name: 'the bank of the Rhine about Vangiones', label: [7.9, 49.6], poly: [[7.3, 49.1], [8.4, 49.1], [8.45, 49.35], [8.38, 49.63], [8.27, 50.0], [7.4, 50.1]] },
  { id: 'w_sapaudia', name: 'Sapaudia', label: [6.4, 46.3], poly: [[5.7, 45.5], [5.6, 46.2], [6.2, 46.9], [7.2, 47.1], [7.6, 46.4], [6.8, 45.6]] },
];

const ord = ([y, m]: When): number => y * 12 + m;
/** Who holds a land in a month (counted year * 12 + month): a key of HOLDERS, '' for nobody, undefined for Rome or as before. */
export function heldAt(region: string, t: number): string | undefined {
  return HELD.find((h) => h.region === region && t >= ord(h.from) && (!h.to || t < ord(h.to)))?.by;
}
export const kingAt = (by: string, year: number): string | undefined => HOLDERS[by]?.kings.filter(([from]) => year >= from).pop()?.[1];

/** The towns of the game that were lost while the land about them was not (first year gone), and one that was shut up. */
export const TOWN_GONE: Record<string, number> = {
  Tolosa: 418, // the Gothic king's seat
  'Carthago Nova': 425, // destroyed by the Vandals: Hydatius 77 (86)
};
/** Narbo besieged by Theodoric, 436 to 437 (Prosper 1324; Hydatius 107, 110). */
export const TOWN_SHUT: Record<string, [number, number]> = { Narbo: [436, 437] };
/** Arelate, the prefect's seat once Trier was given up (the Seven Provinces met there by the law of 17 April 418). */
export const ARELATE_FROM = 407;
export const townOpen = (town: string, year: number): boolean => year < (TOWN_GONE[town] ?? Infinity) && !(TOWN_SHUT[town] && year >= TOWN_SHUT[town][0] && year <= TOWN_SHUT[town][1]);

/** The troubles of the West: who Rome was fighting, and where. `prov`: the province of the game it is in. */
export const TROUBLES: { from: When; to: When; prov: string; name: string; line: string }[] = [
  { from: [407, 0], to: [409, 9], prov: 'gallia_transalpina', name: 'the Vandals, the Alans and the Sueves', line: 'The Vandals, the Alans and the Sueves are loose in Gaul, and go where there is still something to eat.' },
  { from: [407, 5], to: [411, 9], prov: 'gallia_transalpina', name: 'the usurper Constantine', line: 'A soldier from Britain called Constantine is emperor at Arelate, and Ravenna has not agreed to it.' },
  { from: [408, 8], to: [410, 11], prov: 'italia', name: 'Alaric and his Goths', line: 'Alaric and his Goths are in Italy.' },
  { from: [409, 9], to: [418, 6], prov: 'hispania_citerior', name: 'the peoples who have divided Spain', line: 'The Vandals, the Alans and the Sueves have divided Spain by lot. Rome holds the side that looks at Italy.' },
  { from: [411, 9], to: [413, 7], prov: 'gallia_transalpina', name: 'the usurper Jovinus', line: 'Jovinus, a rich man of Gaul, is emperor on the Rhine, with Burgundians and Alans to hold his stirrup.' },
  { from: [412, 0], to: [416, 0], prov: 'gallia_transalpina', name: 'the Goths of Athaulf', line: 'The Goths of Athaulf are in the south of Gaul with the emperor\'s sister.' },
  { from: [425, 5], to: [426, 5], prov: 'gallia_transalpina', name: 'the Goths of Theodoric', line: 'The Goths have come up to the walls of Arelate, and Aetius has gone to move them off.' },
  { from: [422, 5], to: [429, 4], prov: 'hispania_citerior', name: 'the Vandals', line: 'The Vandals have Baetica and its harbours, and have found out about ships.' },
  { from: [429, 4], to: [435, 1], prov: 'africa', name: 'the Vandals of Gaiseric', line: 'Gaiseric is in Africa with eighty thousand people, counted at the crossing, and takes it a town at a time.' },
  { from: [435, 5], to: [437, 11], prov: 'gallia_transalpina', name: 'the bagaudae of Tibatto', line: 'The tenants and slaves north of the Loire have run together under one Tibatto, and pay nobody.' },
  { from: [436, 3], to: [439, 11], prov: 'gallia_transalpina', name: 'the Goths of Theodoric', line: 'The Goths have broken their treaty, and want Narbo.' },
  { from: [439, 9], to: [442, 6], prov: 'africa', name: 'the Vandals of Gaiseric', line: 'Gaiseric has Carthage, and the corn, and the ships that carried the corn.' },
  { from: [440, 4], to: [440, 11], prov: 'sicilia', name: 'the Vandals of Gaiseric', line: 'The ships of Gaiseric are at Sicily, and lie before Panormus.' },
  { from: [441, 3], to: [444, 0], prov: 'hispania_citerior', name: 'the bagaudae of the Ebro', line: 'The bagaudae are out along the Ebro. The general who was sent against them killed a great many people.' },
  { from: [449, 1], to: [450, 0], prov: 'hispania_citerior', name: 'the bagaudae of Basilius', line: 'One Basilius has the bagaudae of the Ebro in hand, and has killed soldiers in a church.' },
  { from: [451, 3], to: [451, 7], prov: 'gallia_transalpina', name: 'Attila', line: 'Attila is in Gaul with every people that he owns.' },
  { from: [452, 5], to: [452, 9], prov: 'gallia_cisalpina', name: 'Attila', line: 'Attila is in Italy, between Aquileia and the Mincio.' },
  { from: [455, 5], to: [456, 0], prov: 'italia', name: 'the Vandals of Gaiseric', line: 'Gaiseric has peace with nobody, and a fleet.' },
];
export const troublesAt = (t: number, prov?: string): typeof TROUBLES => TROUBLES.filter((x) => t >= ord(x.from) && t < ord(x.to) && (!prov || x.prov === prov));

/** What became of a province, for the map's hover and the province's own page, once it is out of Rome's hands. */
export const LOST_LINE: Record<string, string> = {
  britannia: 'Honorius wrote in 410 that its cities should see to their own defence. Nobody has sent it a governor since.',
  hispania_ulterior: 'No governor has gone out to Corduba since.',
  africa: 'The governor of Africa took ship with what he had on.',
  pannonia: 'Aetius gave the land by the Savus away for a treaty, and the rest did not wait to be given.',
};
