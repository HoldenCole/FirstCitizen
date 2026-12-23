// The raiders' seas on the world map (Round 496). In the years when pirates or Goths held the sea (engine/praedones.ts,
// R488, which rolls a crossing's capture at the odds these lines state), the Wars view and Your life hatch the waters
// they hunted. They also mark the raiders' havens and the towns they took, each told only once its year has come.
// - The pirates of Rough Cilicia and Crete: Coracesium on its rock (Strabo 14.5.2; Plutarch, Pompey 28.1), Zenicetes'
//   stronghold at Olympus in Lycia, taken by Servilius in 77 BC, when he burned himself in his house (Strabo 14.5.7).
//   Side, where the pirates sold their captives in the open market (Strabo 14.3.2). Delos, where ten thousand slaves
//   could change hands in a day (Strabo 14.5.2). Mithridates' allies from his first war (Appian, Mithridatic Wars
//   92–93). More than a thousand ships and four hundred towns taken (Plutarch, Pompey 24). The young Caesar taken off
//   Pharmacussa (Plutarch, Caesar 2; Suetonius, Julius 4). The consul's fleet burned at Ostia, and two praetors carried
//   off with their lictors (Cicero, On Pompey's Command 32–33; Plutarch, Pompey 24.6). Crete: Antonius beaten off it
//   in 71 BC and mocked as "Creticus", then Metellus' war of 69–67 BC (Plutarch, Antony 1; Florus 1.42; Livy,
//   Periochae 97–100). Pompey swept the sea in three months of 67 BC and settled the pirates he spared at Soli, which
//   he renamed Pompeiopolis (Plutarch, Pompey 26–28; Strabo 14.3.3).
// - The Goths and the Borani took ships and sailors from the Bosporan harbours in AD 256. Pityus held them off the
//   first time under Successianus; on their second voyage they took Pityus and Trapezus, and later burned Nicomedia,
//   Nicaea, Prusa and Cius (Zosimus 1.31–35). They burned the temple of Artemis at Ephesus (Jordanes, Getica 20.107;
//   Historia Augusta, Gallienus 6.2). The Heruli came through the straits with five hundred ships and sacked Athens,
//   where the historian Dexippus led two thousand Athenians against them from the hills (Historia Augusta, Gallienus
//   13.8; Syncellus; Dexippus, fragments).
//
// Pirates and raiders through the centuries (consultant review 37, proposal 6; R502). RAIDERS below is the table a
// crossing's dice are thrown from (engine/praedones.ts seaRaidOdds), each era with its years, the waters it hunted and
// the map's seas it hatches, so that the map and the dice agree:
// - Queen Teuta's Illyrians, 230–228 BC. She let her subjects plunder whom they pleased at sea; they took Phoenice, the
//   richest city of Epirus, and robbed and killed the Italian traders in it. Rome sent the brothers Coruncanius to
//   complain; Teuta told them it was not the custom of Illyrian kings to stop their subjects taking what they could at
//   sea, and when the younger spoke his mind she had him murdered on his way home. Rome's consuls came with two hundred
//   ships, and she shut herself up in Rhizon until the peace of 228 (Polybius 2.4.7–2.12).
// - The Illyrians under the kings Pleuratus and Gentius, 181–168 BC: in 181 the Senate named two admirals with ten
//   ships each against the Ligurian and Illyrian pirates, one to guard the coast from Minerva's headland to Massilia,
//   the other the Adriatic as far as Barium (Livy 40.18.4–8); in 180 the praetor Duronius laid the piracy at King
//   Gentius' door (Livy 40.42.1–5). Gentius jailed Rome's envoys in 169 and lost his kingdom to the praetor Anicius at
//   Scodra in thirty days (Livy 44.27–32).
// - The Ligurian Ingauni, 182–181 BC, whose ships preyed on the coast until Aemilius Paullus beat them and Matienus took
//   thirty-two of their ships (Livy 40.25–28).
// - The Balearic islanders, 125–123 BC, who put out on rough rafts against passing ships until the consul Metellus took
//   their islands, covering his decks with hides against their slings (Florus 1.43; Strabo 3.5.1; Livy, Periochae 60).
// - The Cilicians from 140 BC: Diodotus Tryphon's revolt against the Syrian kings, raised at Coracesium, set them to
//   piracy, and Delos bought what they took (Strabo 14.5.2).
// - Sextus Pompeius, 42–36 BC, who held Sicily, Sardinia and the sea and starved Rome of its grain until the crowd stoned
//   the triumvirs in the Forum (Appian, Civil Wars 5.67–80; Dio 48.17–19, 48.31); Naulochus ended it in September 36
//   (Appian, Civil Wars 5.118–122). Augustus wrote that he made the sea peaceful from pirates (Res Gestae 25).
// - The great fleet of the Goths, Heruli and Peuci, 269–270: out of the river Tyras, past Tomis and Marcianopolis,
//   against Cyzicus, then through the Hellespont to Athos, Cassandreia and Thessalonica; after Naissus what was left
//   of it raided Crete, Rhodes and Cyprus (Zosimus 1.42–46; Historia Augusta, Claudius 6.4, 8.1, 12.1). Goths crossed
//   the Maeotis again in 275–276 into Pontus (Zosimus 1.63.1; Historia Augusta, Tacitus 13.2–3).
// - The Franks whom Probus settled by the Euxine, who took ships there c. 280, raided Greece and Asia, sacked Syracuse,
//   were beaten off at Carthage and sailed out by the Pillars for home (Zosimus 1.71.2; Panegyrici Latini 8(4).18.3).
// - The Saxons and Franks off Belgica and Armorica, against whom Carausius was posted to Bononia (Gesoriacum) c. 285
//   (Eutropius 9.21), and the Saxons who harried Britain and the Gallic coast in 364–367 (Ammianus 26.4.5, 27.8.5).
type LonLat = [number, number];
/** a dated line: told from its year (and month) on */
export interface RaidLine { from: number; fromMonth?: number; text: string }

export interface RaiderSea {
  id: string;
  /** shown from this year (and month) to that year (and month), inclusive */
  from: number;
  fromMonth?: number;
  to: number;
  toMonth?: number;
  /** the waters; land is drawn over them, so the outline may cut across a coast */
  pts: LonLat[];
  /** the name written in the hatch, and where (none for a stretch the name of another stretch already covers) */
  name?: string;
  /** Where its name may stand, in order of preference: the first that is clear of every name already written. */
  labels?: LonLat[];
  /** who hunts there, for the hover: "The Cilician pirates" */
  who: string;
  lines: RaidLine[];
  /** a region of engine/praedones.ts seaRaidOdds, for a crossing's stated odds */
  region: string;
}

export interface RaiderMark {
  id: string;
  name: string;
  at: LonLat;
  /** a raiders' haven (a galley), or a town they took (a fire) */
  kind: 'haven' | 'raid' | 'after';
  from: number;
  fromMonth?: number;
  to: number;
  toMonth?: number;
  lines: RaidLine[];
}

// ————— the regions a crossing sails to, and the waters it crosses (engine/praedones.ts regionOf) —————
// A region is a province (data/world.ts), a people (data/powers.ts), a place of a season abroad (engine/abroad.ts:
// athens, rhodes, delphi, troy, alexandria), or the waters of a town that is none of these (cyclades for the islands of
// exile in the Aegean, pontiae for those off Italy).
/** The eastern seas: the Aegean, the seas of Crete, Rhodes and Cyprus, the coasts of Asia, Syria and Egypt, and on
 *  through the straits to the Euxine. */
export const EAST_WATERS: readonly string[] = ['asia', 'cilicia', 'syria', 'aegyptus', 'macedonia', 'athens', 'rhodes', 'delphi', 'troy', 'alexandria', 'cyclades',
  'pontus', 'bithynia', 'pergamon', 'cappadocia', 'ptolemies', 'seleucids', 'cretans', 'galatians', 'armenia', 'commagene', 'judaea', 'nabataeans',
  'bosporus', 'achaeans', 'aetolians', 'macedon', 'thracians', 'parthia', 'persia', 'palmyra', 'kush', 'india', 'arabia_felix', 'caucasus', 'albania'];
/** The western seas: Sicily, Sardinia and Corsica, the islands off Italy, Africa, Spain and Massilia (a governor of
 *  Transalpine Gaul rode the coast road: engine/iter.ts ROUTE). */
export const WEST_WATERS: readonly string[] = ['sicilia', 'sardinia', 'africa', 'hispania_citerior', 'hispania_ulterior', 'massilia', 'numidia', 'mauri', 'carthage',
  'iberians', 'syracuse', 'pontiae'];
/** The Adriatic and the Ionian sea: the Illyrian coast and the crossings to western Greece. */
export const ADRIATIC_WATERS: readonly string[] = ['illyrians', 'macedonia', 'macedon', 'achaeans', 'aetolians', 'athens', 'delphi'];
const MED_WATERS: readonly string[] = [...new Set([...EAST_WATERS, ...WEST_WATERS, ...ADRIATIC_WATERS])];
/** The Ligurian sea: the coast road by water from Italy to Massilia and Spain. */
const LIGURIAN_WATERS = ['massilia', 'hispania_citerior', 'hispania_ulterior', 'iberians'];
/** The waters round the Balearic Isles, on the way to Spain and Mauretania. */
const BALEARIC_WATERS = ['hispania_citerior', 'hispania_ulterior', 'iberians', 'mauri'];
/** The Tyrrhenian sea and the waters of Sicily and Sardinia, which the grain ships of Africa and Egypt crossed (the
 *  ships for Alexandria sailed from Puteoli by the strait of Messana: engine/iter.ts PORTS). */
const TYRRHENIAN_WATERS = ['sicilia', 'sardinia', 'africa', 'numidia', 'mauri', 'syracuse', 'pontiae', 'hispania_citerior', 'hispania_ulterior', 'iberians',
  'massilia', 'aegyptus', 'ptolemies', 'alexandria'];
/** The Euxine: the Bosporan kingdom, the coast of Pontus and the Caucasus, and Albania beyond it, reached by the same
 *  sea to Phasis and the road from there through Iberia (Strabo 11.2.17, 11.3.4; a governor of Moesia rode to the
 *  Danube: engine/iter.ts ROUTE). */
const EUXINE_WATERS = ['bosporus', 'pontus', 'caucasus', 'albania'];
/** The Aegean of the Heruli, with the Troad and the islands. */
const AEGEAN_WATERS = ['athens', 'macedonia', 'delphi', 'achaeans', 'cyclades', 'troy', 'macedon'];
/** The Franks' voyage of c. 280: out of the Euxine, through the Aegean, to Sicily, Africa and the Pillars. */
const FRANK_WATERS = ['bosporus', 'asia', 'troy', 'athens', 'macedonia', 'delphi', 'achaeans', 'cyclades', 'sicilia', 'syracuse', 'africa', 'numidia', 'mauri', 'hispania_ulterior'];
/** The Ocean strait between Gaul and Britain. */
const CHANNEL_WATERS = ['britannia', 'britons'];

/** Raiders at sea in their years: a crossing to one of their regions falls to them at chance `p` (engine/praedones.ts
 *  seaRaidOdds, the highest of the eras that stand). */
export interface Raider {
  id: string;
  from: number;
  fromMonth?: number;
  to: number;
  toMonth?: number;
  /** the regions whose crossings they hunt */
  regions: readonly string[];
  /** a crossing's chance of falling to them */
  p: number;
  /** their scene: pirates who hold a man for ransom (praedo_capti), or raiders in long ships (praedo_gothi) */
  scene: 'pirates' | 'raiders';
  /** how a voyage's odds are told: "The pirates own the sea" (": 10% that a crossing falls to them") */
  line: string;
  /** who took him, for the house's chronicle: "was taken at sea by Illyrian pirates" */
  who: string;
  /** the map's seas they hunt (RAIDER_SEAS ids) */
  seas: string[];
}

export const RAIDERS: Raider[] = [
  { id: 'teuta', from: -230, to: -228, regions: ADRIATIC_WATERS, p: 0.06, scene: 'pirates', line: 'Queen Teuta\'s Illyrians are out in their boats', who: 'Illyrian pirates', seas: ['illyrians_teuta'] },
  { id: 'liguria', from: -182, to: -181, regions: LIGURIAN_WATERS, p: 0.04, scene: 'pirates', line: 'Ligurian pirates are out along the coast', who: 'Ligurian pirates', seas: ['ligurians'] },
  { id: 'gentius', from: -181, to: -168, regions: ADRIATIC_WATERS, p: 0.03, scene: 'pirates', line: 'Illyrian pirates are out in the Adriatic', who: 'Illyrian pirates', seas: ['illyrians_gentius'] },
  { id: 'cilicia', from: -140, to: -101, regions: EAST_WATERS, p: 0.02, scene: 'pirates', line: 'Cilician pirates are out in the eastern seas', who: 'pirates', seas: ['pirates_cilicia'] },
  { id: 'baleares', from: -125, to: -123, regions: BALEARIC_WATERS, p: 0.04, scene: 'pirates', line: 'Balearic pirates are out on their rafts', who: 'Balearic pirates', seas: ['balearic'] },
  { id: 'cilicia_east', from: -100, to: -76, regions: EAST_WATERS, p: 0.04, scene: 'pirates', line: 'The Cilician pirates hunt the eastern seas', who: 'pirates', seas: ['pirates_east'] },
  { id: 'cilicia_west', from: -100, to: -76, regions: [...WEST_WATERS, 'illyrians'], p: 0.02, scene: 'pirates', line: 'Pirates are out in the western sea', who: 'pirates', seas: ['pirates_east'] },
  { id: 'pirates', from: -75, to: -67, toMonth: 2, regions: MED_WATERS, p: 0.1, scene: 'pirates', line: 'The pirates own the sea', who: 'pirates', seas: ['pirates_all'] },
  { id: 'sextus', from: -42, to: -36, toMonth: 8, regions: TYRRHENIAN_WATERS, p: 0.05, scene: 'pirates', line: 'Sextus Pompeius\' ships hold the sea', who: 'the ships of Sextus Pompeius', seas: ['sextus'] },
  { id: 'goths', from: 256, to: 270, regions: EUXINE_WATERS, p: 0.08, scene: 'raiders', line: 'The Goths\' ships are on the sea', who: 'Gothic raiders', seas: ['goths_euxine'] },
  { id: 'goths_straits', from: 258, to: 270, regions: ['asia', 'bithynia'], p: 0.08, scene: 'raiders', line: 'The Goths\' ships are on the sea', who: 'Gothic raiders', seas: ['goths_propontis'] },
  { id: 'goths_asia', from: 262, to: 266, regions: ['asia', 'troy'], p: 0.08, scene: 'raiders', line: 'The Goths\' ships are on the sea', who: 'Gothic raiders', seas: ['goths_asia'] },
  { id: 'heruli', from: 267, to: 268, regions: AEGEAN_WATERS, p: 0.08, scene: 'raiders', line: 'The Heruli\'s ships are on the sea', who: 'the Heruli', seas: ['goths_aegean'] },
  { id: 'armada', from: 269, to: 270, regions: [...AEGEAN_WATERS, 'rhodes', 'cretans'], p: 0.08, scene: 'raiders', line: 'The Goths\' great fleet is on the sea', who: 'Gothic raiders', seas: ['goths_armada'] },
  { id: 'maeotis', from: 275, to: 276, regions: [...EUXINE_WATERS, 'cappadocia'], p: 0.05, scene: 'raiders', line: 'The Goths\' ships are on the Euxine', who: 'Gothic raiders', seas: ['goths_pontus'] },
  { id: 'franks', from: 280, to: 280, regions: FRANK_WATERS, p: 0.03, scene: 'raiders', line: 'A band of Franks in stolen ships is loose on the sea', who: 'Frankish raiders', seas: ['franks'] },
  { id: 'saxons', from: 285, to: 296, regions: CHANNEL_WATERS, p: 0.05, scene: 'raiders', line: 'Saxon raiders are out in the Ocean strait', who: 'Saxon raiders', seas: ['saxons'] },
  { id: 'saxons_late', from: 364, to: 369, regions: CHANNEL_WATERS, p: 0.05, scene: 'raiders', line: 'Saxon raiders are out in the Ocean strait', who: 'Saxon raiders', seas: ['saxons_late'] },
];
export const RAIDER_BY_ID: Record<string, Raider> = Object.fromEntries(RAIDERS.map((r) => [r.id, r]));

// The eastern seas: the Aegean south of the straits, the seas of Crete and Cyprus, and the coasts of Syria, Egypt and
// Cyrene. The whole Middle Sea adds the west, from the Pillars to the head of the Adriatic.
const EAST: LonLat[] = [[20.6, 39.2], [24.5, 41.0], [26.2, 40.5], [26.4, 40.0], [36.6, 36.9], [36.0, 34.5], [34.6, 31.2], [32.0, 30.9], [29.0, 30.8], [25.0, 31.5], [21.5, 32.3], [20.0, 34.5], [20.0, 37.5]];
const WHOLE: LonLat[] = [[-6.0, 35.4], [-6.0, 36.6], [3.5, 43.6], [9.5, 44.6], [12.0, 45.9], [13.9, 45.9], [19.5, 42.1], [20.6, 39.2], [24.5, 41.0], [26.2, 40.5], [26.4, 40.0],
  [36.6, 36.9], [36.0, 34.5], [34.6, 31.2], [32.0, 30.9], [29.0, 30.8], [25.0, 31.5], [20.0, 30.2], [15.0, 32.0], [11.0, 33.2], [1.0, 36.3]];
const EUXINE: LonLat[] = [[27.3, 41.0], [27.3, 44.0], [29.0, 45.5], [30.5, 46.7], [33.0, 46.8], [35.0, 47.5], [39.6, 47.5], [41.9, 42.0], [41.9, 41.0], [29.3, 41.0]];
const PROPONTIS: LonLat[] = [[26.1, 40.0], [26.6, 40.6], [27.5, 41.0], [29.3, 41.25], [30.0, 40.9], [29.3, 40.25], [27.0, 39.9]];
const AEGEAN_EAST: LonLat[] = [[25.3, 40.3], [26.4, 40.2], [28.5, 36.4], [27.8, 35.6], [25.3, 35.9]];
const AEGEAN: LonLat[] = [[22.4, 40.8], [26.4, 40.6], [26.4, 40.2], [28.5, 36.4], [27.8, 35.6], [23.0, 35.9], [22.4, 37.0]];
// R502: the Adriatic and the Ionian sea to the gulf of Corinth; the Ligurian sea; the waters of the Balearic Isles; the
// Tyrrhenian sea with the waters of Sicily, Sardinia and Corsica; the Aegean with the seas of Crete, Rhodes and Cyprus;
// the Ocean strait and the southern German sea
const ADRIATIC: LonLat[] = [[12.2, 45.6], [13.8, 45.8], [15.3, 44.4], [17.4, 43.1], [19.4, 41.9], [19.3, 40.4], [20.2, 39.3], [21.2, 38.3], [20.8, 37.4], [17.3, 38.4],
  [17.1, 39.4], [18.6, 40.1], [17.0, 41.1], [15.9, 41.9], [13.6, 43.6], [12.3, 44.4]];
const LIGURIAN: LonLat[] = [[5.2, 43.2], [7.0, 43.5], [8.2, 43.95], [8.9, 44.45], [9.9, 44.1], [10.4, 43.4], [9.6, 42.9], [9.3, 42.6], [8.6, 42.2], [7.4, 42.6], [5.8, 42.9]];
const BALEARIC: LonLat[] = [[-0.4, 39.4], [0.3, 40.3], [1.2, 41.0], [3.3, 41.9], [4.9, 40.9], [5.0, 39.4], [4.0, 38.4], [1.2, 38.1], [-0.2, 38.6]];
const TYRRHENIAN: LonLat[] = [[10.5, 43.0], [12.2, 41.7], [13.6, 41.2], [14.3, 40.6], [15.7, 40.0], [15.7, 38.4], [16.3, 37.9], [15.8, 36.6], [14.2, 36.5], [12.3, 37.0],
  [11.3, 36.7], [10.6, 37.3], [9.6, 37.4], [8.3, 38.8], [8.0, 40.1], [8.2, 41.4], [8.5, 42.4], [9.4, 43.1]];
const AEGEAN_SOUTH: LonLat[] = [[22.4, 40.8], [26.4, 40.6], [26.4, 40.2], [28.0, 37.0], [29.2, 36.2], [32.4, 36.0], [34.7, 35.9], [34.6, 34.5], [32.2, 34.4], [28.4, 35.4],
  [26.5, 34.8], [23.4, 34.8], [22.3, 36.4], [22.4, 37.0]];
const CHANNEL: LonLat[] = [[-5.6, 48.3], [-1.8, 48.5], [0.1, 49.4], [1.6, 50.4], [3.2, 51.3], [4.6, 52.4], [2.2, 53.0], [1.8, 52.6], [1.4, 51.5], [0.0, 50.7], [-3.0, 50.5], [-5.7, 49.9]];
const ILLYRIAN_LABELS: LonLat[] = [[18.6, 38.7], [18.2, 41.7], [17.3, 37.6]];
/** Gentius' years crowd the south (Macedon, the Aetolians, the Achaeans): his name stands at the head of the sea. */
const GENTIUS_LABELS: LonLat[] = [[15.2, 44.6], [14.4, 44.9], ...ILLYRIAN_LABELS];
const GOTH_LABELS: LonLat[] = [[31.0, 42.55], [35.6, 42.35], [31.6, 44.6]];

/** The raiders' years and waters, each sea's name and lines; the eras of RAIDERS above, which roll a crossing at the
 *  odds the hover states. Pompey's sweep ended the pirates' in the spring of 67 BC (engine/praedones.ts). */
export const RAIDER_SEAS: RaiderSea[] = [
  { id: 'illyrians_teuta', from: -230, to: -228, pts: ADRIATIC, name: 'the Illyrian pirates', labels: ILLYRIAN_LABELS, who: 'Queen Teuta\'s Illyrians', region: 'illyrians',
    lines: [
      { from: -230, text: 'plunder any ship they can catch, by their queen\'s leave; they have robbed and killed Italian traders, and murdered a Roman envoy on his way home' },
      { from: -229, text: 'both of Rome\'s consuls have come against them with two hundred ships' },
    ] },
  { id: 'ligurians', from: -182, to: -181, pts: LIGURIAN, name: 'the Ligurian pirates', labels: [[8.0, 43.2], [7.6, 42.6], [6.5, 42.2]], who: 'The Ligurian Ingauni', region: 'massilia',
    lines: [
      { from: -182, text: 'send their ships out against the coasting trade between Etruria and Massilia' },
      { from: -181, text: 'the Senate has named two admirals with ten ships each to hunt them, and one has taken thirty-two of their ships' },
    ] },
  { id: 'illyrians_gentius', from: -181, to: -168, pts: ADRIATIC, name: 'the Illyrian pirates', labels: GENTIUS_LABELS, who: 'The Illyrians of the kings\' coast', region: 'illyrians',
    lines: [
      { from: -181, text: 'take what they can from the shipping of the Adriatic, out of the coves and islands of their coast' },
      { from: -169, text: 'their king Gentius has thrown Rome\'s envoys into prison and joined King Perseus' },
    ] },
  { id: 'pirates_cilicia', from: -140, to: -101, pts: EAST, name: 'the Cilician pirates', labels: [[30.0, 34.25], [32.9, 33.9], [27.6, 33.6]], who: 'The pirates of Rough Cilicia', region: 'asia',
    lines: [{ from: -140, text: 'have taken to the sea from the coves of their coast since the Syrian kings fell to fighting each other, and sell what they take at Delos' }] },
  { id: 'balearic', from: -125, to: -123, pts: BALEARIC, name: 'the Balearic pirates', labels: [[2.2, 39.0], [3.0, 38.4], [2.5, 40.4]], who: 'The Balearic islanders', region: 'hispania_citerior',
    lines: [
      { from: -125, text: 'put out on rough rafts against passing ships, and clear their decks with the slings they are famous for' },
      { from: -123, text: 'the consul Metellus has landed on their islands' },
    ] },
  { id: 'pirates_east', from: -100, to: -76, pts: EAST, name: 'the Cilician pirates', labels: [[30.0, 34.25], [32.9, 33.9], [27.6, 33.6]], who: 'The pirates of Rough Cilicia and Crete', region: 'asia',
    lines: [
      { from: -100, text: 'hunt the eastern seas from their strongholds on the Cilician and Lycian coasts, and sell their captives at Side and Delos, where ten thousand slaves can change hands in a day' },
      { from: -88, text: 'since King Mithridates\' war they sail as his allies, and Rome has no fleet to stop them' },
    ] },
  { id: 'pirates_all', from: -75, to: -67, toMonth: 2, pts: WHOLE, name: 'the pirates\' sea', labels: [[27.6, 33.6], [30.0, 34.25], [20.2, 36.4], [5.0, 38.6]], who: 'The pirates', region: 'asia',
    lines: [
      { from: -75, text: 'have more than a thousand ships, with gilded sterns and purple awnings, and hunt every sea from Syria to the Pillars of Hercules; they have taken four hundred towns' },
      { from: -68, text: 'they have burned a consul\'s fleet in the harbour of Ostia, and Rome itself goes short of grain' },
    ] },
  { id: 'sextus', from: -42, to: -36, toMonth: 8, pts: TYRRHENIAN, name: 'Sextus Pompeius\' fleet', labels: [[11.8, 38.6], [12.5, 39.2], [11.0, 37.6]], who: 'The ships of Sextus Pompeius', region: 'sicilia',
    lines: [
      { from: -42, text: 'hold Sicily and the sea around it, and stop the grain ships that feed Rome; the proscribed and the runaway slaves of Italy sail to join him' },
      { from: -39, text: 'Rome is hungry, and the crowd has stoned the triumvirs in the Forum' },
    ] },
  { id: 'goths_euxine', from: 256, to: 270, pts: EUXINE, name: 'the Gothic raiders', labels: GOTH_LABELS, who: 'The Goths and the Borani', region: 'bosporus',
    lines: [
      { from: 256, text: 'put to sea in ships they seized in the Bosporan harbours, and raid every coast of the Euxine' },
      { from: 257, text: 'they have taken Pityus and Trapezus and carried off their people' },
      { from: 269, text: 'and now a greater fleet still, of Goths, Heruli and Peuci, has come out of the river Tyras' },
    ] },
  { id: 'goths_propontis', from: 258, to: 270, pts: PROPONTIS, who: 'The Gothic raiders', region: 'asia',
    lines: [
      { from: 258, text: 'have come down through the Bosporus and burned the cities of Bithynia' },
      { from: 269, text: 'their great fleet has attacked Cyzicus on its way to the Hellespont' },
    ] },
  { id: 'goths_asia', from: 262, to: 266, pts: AEGEAN_EAST, who: 'The Gothic raiders', region: 'troy',
    lines: [{ from: 262, text: 'have come out through the straits into the Aegean and burned the temple of Artemis at Ephesus' }] },
  { id: 'goths_aegean', from: 267, to: 268, pts: AEGEAN, who: 'The Heruli', region: 'athens',
    lines: [{ from: 267, text: 'have come through the straits with five hundred ships and sacked Athens, Corinth and Argos' }] },
  { id: 'goths_armada', from: 269, to: 270, pts: AEGEAN_SOUTH, name: 'the Gothic fleet', labels: [[25.6, 35.9], [27.5, 35.0], [24.0, 36.6]], who: 'The Goths, Heruli and Peuci', region: 'athens',
    lines: [
      { from: 269, text: 'have sailed through the Hellespont in two thousand ships and more, and besiege Cassandreia and Thessalonica' },
      { from: 270, text: 'what is left of their fleet after Naissus raids Crete, Rhodes and Cyprus' },
    ] },
  { id: 'goths_pontus', from: 275, to: 276, pts: EUXINE, name: 'the Gothic raiders', labels: GOTH_LABELS, who: 'The Goths', region: 'bosporus',
    lines: [{ from: 275, text: 'have crossed the Maeotis again, and raid the coasts and the country of Pontus' }] },
  { id: 'franks', from: 280, to: 280, pts: WHOLE, name: 'the Frankish raiders', labels: [[5.0, 38.6], [20.2, 36.4], [27.6, 33.6]], who: 'A band of Franks', region: 'sicilia',
    lines: [{ from: 280, text: 'whom Probus settled by the Euxine has taken ships there and sailed the length of the sea, raiding Greece and Asia, sacking Syracuse, and making for the Pillars and home' }] },
  { id: 'saxons', from: 285, to: 296, pts: CHANNEL, name: 'the Saxon raiders', labels: [[-1.6, 49.95], [2.6, 52.0]], who: 'The Saxons and the Franks', region: 'britannia',
    lines: [{ from: 285, text: 'raid the coasts of Belgica and Armorica in their keels, and Carausius has been posted to Gesoriacum with a fleet to stop them' }] },
  { id: 'saxons_late', from: 364, to: 369, pts: CHANNEL, name: 'the Saxon raiders', labels: [[-1.6, 49.95], [2.6, 52.0]], who: 'The Saxons', region: 'britannia',
    lines: [{ from: 364, text: 'harry Britain with the Picts and the Scots, and raid the coasts of Gaul with the Franks' }] },
];

export const RAIDER_MARKS: RaiderMark[] = [
  { id: 'rhizon', name: 'Rhizon', at: [18.7, 42.51], kind: 'haven', from: -230, to: -228,
    lines: [
      { from: -230, text: 'Queen Teuta\'s stronghold at the head of its gulf, where her boats come home' },
      { from: -229, text: 'where she has shut herself up while Rome\'s consuls take her coast' },
    ] },
  { id: 'phoenice', name: 'Phoenice', at: [20.12, 39.91], kind: 'raid', from: -230, to: -228,
    lines: [{ from: -230, text: 'the richest city of Epirus, taken by the Illyrians, who robbed and killed the Italian traders they found in it' }] },
  { id: 'albingaunum', name: 'Albingaunum', at: [8.22, 44.05], kind: 'haven', from: -182, to: -181,
    lines: [{ from: -182, text: 'the town of the Ligurian Ingauni behind its harbour, whose ships prey on the coast' }] },
  { id: 'scodra', name: 'Scodra', at: [19.51, 42.07], kind: 'haven', from: -181, to: -168,
    lines: [
      { from: -181, text: 'the fortress of the Illyrian kings above its lake' },
      { from: -168, text: 'where the praetor Anicius has taken King Gentius' },
    ] },
  { id: 'coracesium', name: 'Coracesium', at: [32.0, 36.55], kind: 'haven', from: -140, to: -67, toMonth: 2,
    lines: [{ from: -140, text: 'the pirates\' fortress on its rock on the coast of Rough Cilicia, where Diodotus Tryphon raised his revolt against the Syrian kings' }] },
  { id: 'baleares', name: 'Baleares', at: [2.95, 39.62], kind: 'haven', from: -125, to: -123,
    lines: [
      { from: -125, text: 'the islands whose slingers put out on rough rafts against passing ships' },
      { from: -123, text: 'the consul Metellus has landed, with hides spread over his decks against their stones' },
    ] },
  { id: 'olympus', name: 'Olympus', at: [30.55, 36.42], kind: 'haven', from: -100, to: -78,
    lines: [{ from: -100, text: 'the mountain stronghold of the pirate chief Zenicetes, above the Lycian coast' }] },
  { id: 'side', name: 'Side', at: [31.39, 36.77], kind: 'haven', from: -140, to: -67, toMonth: 2,
    lines: [{ from: -140, text: 'where the pirates sell their captives in the open market, and the town does well out of it' }] },
  { id: 'crete', name: 'Crete', at: [24.9, 35.25], kind: 'haven', from: -140, to: -67, toMonth: 2,
    lines: [
      { from: -140, text: 'whose cities give the pirates harbour and buy what they take' },
      { from: -71, text: 'Marcus Antonius lost his fleet off its coast in 71 BC and died there, and Rome calls him "Creticus" in mockery' },
      { from: -69, text: 'Metellus has landed with three legions and is taking its towns one by one' },
    ] },
  { id: 'pharmacussa', name: 'Pharmacussa', at: [27.37, 37.29], kind: 'raid', from: -75, to: -67, toMonth: 2,
    lines: [{ from: -75, text: 'the islet off Miletus where the pirates held the young Julius Caesar for thirty-eight days, until his ransom came' }] },
  { id: 'ostia', name: 'Ostia', at: [12.29, 41.75], kind: 'raid', from: -68, to: -67, toMonth: 2,
    lines: [{ from: -68, text: 'where the pirates burned a consul\'s fleet in the harbour and carried off two praetors with their lictors' }] },
  { id: 'pompeiopolis', name: 'Pompeiopolis', at: [34.6, 36.75], kind: 'after', from: -67, fromMonth: 3, to: -50,
    lines: [{ from: -67, fromMonth: 3, text: 'Soli that was: Pompey swept the sea in three months and settled here the pirates he spared, to farm instead of row' }] },
  { id: 'messana', name: 'Messana', at: [15.55, 38.19], kind: 'haven', from: -42, to: -36, toMonth: 8,
    lines: [
      { from: -42, text: 'where Sextus Pompeius keeps his fleet, across the strait from Italy' },
      { from: -38, text: 'his admiral Menas has gone over to Caesar\'s heir, with Sardinia and sixty ships' },
    ] },
  { id: 'bosporus', name: 'Panticapaeum', at: [36.48, 45.35], kind: 'haven', from: 256, to: 268,
    lines: [{ from: 256, text: 'the Bosporan harbour whose ships and sailors the raiders took to put to sea' }] },
  { id: 'pityus', name: 'Pityus', at: [40.33, 43.17], kind: 'raid', from: 256, to: 268,
    lines: [
      { from: 256, text: 'whose walls and garrison, under Successianus, beat the raiders off' },
      { from: 257, text: 'they came back and took it on their second voyage' },
    ] },
  { id: 'trapezus', name: 'Trapezus', at: [39.72, 41.0], kind: 'raid', from: 257, to: 268,
    lines: [{ from: 257, text: 'taken by night while its garrison feasted; the raiders sailed home with their ships full of captives' }] },
  { id: 'nicomedia', name: 'Nicomedia', at: [29.92, 40.77], kind: 'raid', from: 258, to: 268,
    lines: [{ from: 258, text: 'burned by the raiders with Nicaea, Prusa and Cius, while the garrison of Chalcedon ran' }] },
  { id: 'ephesus', name: 'Ephesus', at: [27.34, 37.94], kind: 'raid', from: 262, to: 268,
    lines: [{ from: 262, text: 'where the Goths burned the temple of Artemis' }] },
  { id: 'athens', name: 'Athens', at: [23.72, 37.97], kind: 'raid', from: 267, to: 268,
    lines: [{ from: 267, text: 'sacked by the Heruli; the historian Dexippus led two thousand Athenians against them from the hills' }] },
  { id: 'thessalonica', name: 'Thessalonica', at: [22.94, 40.64], kind: 'raid', from: 269, to: 270,
    lines: [{ from: 269, text: 'besieged by the great fleet of the Goths, Heruli and Peuci, until word came that the emperor was marching against them' }] },
  { id: 'syracuse', name: 'Syracuse', at: [15.29, 37.07], kind: 'raid', from: 280, to: 280,
    lines: [{ from: 280, text: 'sacked by a band of Franks who had sailed all the way from the Euxine in stolen ships' }] },
];

const at = (y: number, m: number): number => y * 12 + m;
/** The sea or mark stands in this year and month. Pure. */
export const raidShown = (x: { from: number; fromMonth?: number; to: number; toMonth?: number }, year: number, month: number): boolean =>
  at(year, month) >= at(x.from, x.fromMonth ?? 0) && at(year, month) <= at(x.to, x.toMonth ?? 11);
/** Sextus Pompeius holds Sicily because the Three have his name on their lists: with no Ides and no Three he does not. */
export const raidHappens = (x: { id: string }, ides: boolean): boolean => ides || (x.id !== 'sextus' && x.id !== 'messana');
/** Its lines whose time has come, in order. Pure. */
export const raidLines = (lines: RaidLine[], year: number, month: number): string[] =>
  lines.filter((l) => at(year, month) >= at(l.from, l.fromMonth ?? 0)).map((l) => l.text);
