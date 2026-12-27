// Great works a man may raise in Rome (R844; the rules are engine/opus.ts). What each is made of from the ground up, what it
// costs, and where it may stand. Costs are in denarii and are those of engine/actions.ts endow_building for the same things.
// - marshy ground on the Field of Mars, rock on the Aventine; lime that has frozen does not set: Vitruvius 2.3–5, 3.4.
// - no theatre of stone before Pompey's, 55 BC: Tacitus, Annals 14.20. The first public library, Asinius Pollio's, after
//   39 BC: Pliny, Natural History 35.10. Agrippa's baths, begun 25 BC: Dio 53.27.
// - a building that fell on its crowd, because it was put up in haste on bad footings (Fidenae, AD 27): Tacitus, Annals 4.62.
export type OpusKind = 'shrine' | 'market' | 'portico' | 'temple' | 'library' | 'baths' | 'basilica' | 'theatre';
export type OpusSite = 'forum' | 'campus' | 'aventine' | 'subura' | 'river';
export interface KindDef { name: string; cost: number; /** the four parts, from the ground up, and how many months of one gang each takes */ parts: [string, number][]; from?: number; /** what the people care for it, beside its cost */ pop: number; does: string }
export const KINDS: Record<OpusKind, KindDef> = {
  shrine: { name: 'A crossroads shrine', cost: 4_000, parts: [['Footing', 2], ['Altar', 3], ['Roof', 2], ['Painting', 2]], pop: 5, does: 'The street will know you by it.' },
  market: { name: 'A market hall', cost: 300_000, parts: [['Footing', 5], ['Stalls', 7], ['Roof', 4], ['Paving', 3]], from: -200, pop: 6, does: 'The people love it more than the great do.' },
  portico: { name: 'A portico', cost: 400_000, parts: [['Footing', 5], ['Columns', 8], ['Roof', 5], ['Carving', 4]], pop: 2, does: 'Shade in summer, and your name along the front.' },
  temple: { name: 'A temple', cost: 450_000, parts: [['Podium', 6], ['Columns', 8], ['Gable', 5], ['Statues', 5]], pop: 1, does: 'Only for a man who has been praetor. Pietas +5.' },
  library: { name: 'A library', cost: 600_000, parts: [['Footing', 5], ['Halls', 8], ['Roof', 5], ['Shelves', 6]], from: -39, pop: 1, does: 'Learned men will write about it.' },
  baths: { name: 'Public baths', cost: 700_000, parts: [['Furnaces', 6], ['Halls', 8], ['Vault', 7], ['Marble', 4]], from: -25, pop: 9, does: 'The vault is heavy. The people will bless you every afternoon.' },
  basilica: { name: 'A basilica', cost: 1_200_000, parts: [['Footing', 8], ['Columns', 10], ['Roof', 8], ['Carving', 5]], from: -184, pop: 1, does: 'The courts will sit under your name.' },
  theatre: { name: 'A theatre of stone', cost: 1_500_000, parts: [['Footing', 9], ['Arches', 11], ['Seats', 8], ['Stage', 6]], from: -55, pop: 6, does: 'The heaviest thing that a private man can raise.' },
};
export interface SiteDef { name: string; /** the ground, as a part of a quarter of the whole cost */ price: number; /** how readily fresh footings give there */ soft: number; ground: string; eyes: number; seen: string; pop: number; /** what it costs him with the people to clear it */ clear?: number }
export const SITES: Record<OpusSite, SiteDef> = {
  forum: { name: 'By the Forum', price: 2, soft: 1, ground: 'firm', eyes: 1.35, seen: 'all Rome passes', pop: 1 },
  campus: { name: 'On the Field of Mars', price: 0.9, soft: 1.5, ground: 'wet', eyes: 1.05, seen: 'many see it', pop: 1 },
  aventine: { name: 'On the Aventine', price: 0.6, soft: 0.6, ground: 'rock', eyes: 0.8, seen: 'plain people see it', pop: 1.6 },
  subura: { name: 'In the Subura', price: 1, soft: 1, ground: 'firm', eyes: 0.9, seen: 'a crowd at all hours', pop: 2, clear: 4 },
  river: { name: 'Across the Tiber', price: 0.3, soft: 1.3, ground: 'wet', eyes: 0.6, seen: 'few see it', pop: 1.2 },
};
/** What the man across the way does in a month, and what is seen of it before: each sign may mean the one or the other. */
export type HisPlan = 'haste' | 'buy' | 'lure' | 'ask' | 'talk';
export const SIGNS: { say: string; plans: [HisPlan, HisPlan]; may: string }[] = [
  { say: 'His carts go out before light', plans: ['haste', 'buy'], may: 'He hurries, or he buys up the stone' },
  { say: 'He has been drinking with a foreman of yours', plans: ['lure', 'talk'], may: 'He wants a gang of yours, or a story about you' },
  { say: 'He dined with the men who keep the public chest', plans: ['ask', 'talk'], may: 'He will ask for money, or speak against you' },
  { say: 'His steward has been up at the quarry', plans: ['buy', 'haste'], may: 'He buys up the stone, or he hurries' },
  { say: 'He sits a long time at the barber\'s', plans: ['talk', 'ask'], may: 'He speaks against you, or he will ask for money' },
  { say: 'There are lamps on his scaffold at night', plans: ['haste', 'lure'], may: 'He hurries, or he has room for a gang of yours' },
  { say: 'His pay chest was carried across the street', plans: ['lure', 'ask'], may: 'He wants a gang of yours, or he is showing the public chest empty' },
];
