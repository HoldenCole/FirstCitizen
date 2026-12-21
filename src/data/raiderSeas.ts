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

// The eastern seas: the Aegean south of the straits, the seas of Crete and Cyprus, and the coasts of Syria, Egypt and
// Cyrene. The whole Middle Sea adds the west, from the Pillars to the head of the Adriatic.
const EAST: LonLat[] = [[20.6, 39.2], [24.5, 41.0], [26.2, 40.5], [26.4, 40.0], [36.6, 36.9], [36.0, 34.5], [34.6, 31.2], [32.0, 30.9], [29.0, 30.8], [25.0, 31.5], [21.5, 32.3], [20.0, 34.5], [20.0, 37.5]];
const WHOLE: LonLat[] = [[-6.0, 35.4], [-6.0, 36.6], [3.5, 43.6], [9.5, 44.6], [12.0, 45.9], [13.9, 45.9], [19.5, 42.1], [20.6, 39.2], [24.5, 41.0], [26.2, 40.5], [26.4, 40.0],
  [36.6, 36.9], [36.0, 34.5], [34.6, 31.2], [32.0, 30.9], [29.0, 30.8], [25.0, 31.5], [20.0, 30.2], [15.0, 32.0], [11.0, 33.2], [1.0, 36.3]];
const EUXINE: LonLat[] = [[27.3, 41.0], [27.3, 44.0], [29.0, 45.5], [30.5, 46.7], [33.0, 46.8], [35.0, 47.5], [39.6, 47.5], [41.9, 42.0], [41.9, 41.0], [29.3, 41.0]];
const PROPONTIS: LonLat[] = [[26.1, 40.0], [26.6, 40.6], [27.5, 41.0], [29.3, 41.25], [30.0, 40.9], [29.3, 40.25], [27.0, 39.9]];
const AEGEAN_EAST: LonLat[] = [[25.3, 40.3], [26.4, 40.2], [28.5, 36.4], [27.8, 35.6], [25.3, 35.9]];
const AEGEAN: LonLat[] = [[22.4, 40.8], [26.4, 40.6], [26.4, 40.2], [28.5, 36.4], [27.8, 35.6], [23.0, 35.9], [22.4, 37.0]];

/** The pirates' years, and the Goths'. Pompey's sweep ended the pirates' in the spring of 67 BC (engine/praedones.ts). */
export const RAIDER_SEAS: RaiderSea[] = [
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
  { id: 'goths_euxine', from: 256, to: 268, pts: EUXINE, name: 'the Gothic raiders', labels: [[31.0, 42.55], [35.6, 42.35], [31.6, 44.6]], who: 'The Goths and the Borani', region: 'bosporus',
    lines: [
      { from: 256, text: 'put to sea in ships they seized in the Bosporan harbours, and raid every coast of the Euxine' },
      { from: 257, text: 'they have taken Pityus and Trapezus and carried off their people' },
    ] },
  { id: 'goths_propontis', from: 258, to: 268, pts: PROPONTIS, who: 'The Gothic raiders', region: 'asia',
    lines: [{ from: 258, text: 'have come down through the Bosporus and burned the cities of Bithynia' }] },
  { id: 'goths_asia', from: 262, to: 266, pts: AEGEAN_EAST, who: 'The Gothic raiders', region: 'troy',
    lines: [{ from: 262, text: 'have come out through the straits into the Aegean and burned the temple of Artemis at Ephesus' }] },
  { id: 'goths_aegean', from: 267, to: 268, pts: AEGEAN, who: 'The Heruli', region: 'athens',
    lines: [{ from: 267, text: 'have come through the straits with five hundred ships and sacked Athens, Corinth and Argos' }] },
];

export const RAIDER_MARKS: RaiderMark[] = [
  { id: 'coracesium', name: 'Coracesium', at: [32.0, 36.55], kind: 'haven', from: -100, to: -67, toMonth: 2,
    lines: [{ from: -100, text: 'the pirates\' fortress on its rock on the coast of Rough Cilicia' }] },
  { id: 'olympus', name: 'Olympus', at: [30.55, 36.42], kind: 'haven', from: -100, to: -78,
    lines: [{ from: -100, text: 'the mountain stronghold of the pirate chief Zenicetes, above the Lycian coast' }] },
  { id: 'side', name: 'Side', at: [31.39, 36.77], kind: 'haven', from: -100, to: -67, toMonth: 2,
    lines: [{ from: -100, text: 'where the pirates sell their captives in the open market, and the town does well out of it' }] },
  { id: 'crete', name: 'Crete', at: [24.9, 35.25], kind: 'haven', from: -100, to: -67, toMonth: 2,
    lines: [
      { from: -100, text: 'whose cities give the pirates harbour and buy what they take' },
      { from: -71, text: 'Marcus Antonius lost his fleet off its coast in 71 BC and died there, and Rome calls him "Creticus" in mockery' },
      { from: -69, text: 'Metellus has landed with three legions and is taking its towns one by one' },
    ] },
  { id: 'pharmacussa', name: 'Pharmacussa', at: [27.37, 37.29], kind: 'raid', from: -75, to: -67, toMonth: 2,
    lines: [{ from: -75, text: 'the islet off Miletus where the pirates held the young Julius Caesar for thirty-eight days, until his ransom came' }] },
  { id: 'ostia', name: 'Ostia', at: [12.29, 41.75], kind: 'raid', from: -68, to: -67, toMonth: 2,
    lines: [{ from: -68, text: 'where the pirates burned a consul\'s fleet in the harbour and carried off two praetors with their lictors' }] },
  { id: 'pompeiopolis', name: 'Pompeiopolis', at: [34.6, 36.75], kind: 'after', from: -67, fromMonth: 3, to: -50,
    lines: [{ from: -67, fromMonth: 3, text: 'Soli that was: Pompey swept the sea in three months and settled here the pirates he spared, to farm instead of row' }] },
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
];

const at = (y: number, m: number): number => y * 12 + m;
/** The sea or mark stands in this year and month. Pure. */
export const raidShown = (x: { from: number; fromMonth?: number; to: number; toMonth?: number }, year: number, month: number): boolean =>
  at(year, month) >= at(x.from, x.fromMonth ?? 0) && at(year, month) <= at(x.to, x.toMonth ?? 11);
/** Its lines whose time has come, in order. Pure. */
export const raidLines = (lines: RaidLine[], year: number, month: number): string[] =>
  lines.filter((l) => at(year, month) >= at(l.from, l.fromMonth ?? 0)).map((l) => l.text);
