// Taken at sea (consultant review 36, proposal 8; R488). R467's captives were men of a lost battle; these are men who
// never stood in one. In the pirates' years a crossing can fall to them, once in a life.
// - The Cilician pirates grew strong while Rome fought its civil wars and Mithridates paid them (Appian, Mithridatic
//   Wars 92–93). By the 70s BC they had more than a thousand ships, with gilded sterns, purple awnings and silvered
//   oars, and had taken four hundred cities (Plutarch, Pompey 24); they raided Caieta and Misenum and burned the
//   consul's fleet at Ostia (Cicero, On Pompey's Command 32–33; Dio 36.22). They took the young Julius Caesar off
//   Pharmacussa near Miletus in 75 BC and asked twenty talents; he told them he was worth fifty, sent his companions
//   to the cities of the coast for the silver, lived thirty-eight days among them as if they were his bodyguard, read
//   them his speeches, and promised to crucify them. Freed, he manned ships at Miletus, caught them at anchor, and
//   crucified them, cutting their throats first because they had treated him well (Plutarch, Caesar 2; Suetonius,
//   Julius 4, 74; Velleius 2.42). Publius Clodius fell into their hands too, and they let him go for fear of Pompey
//   (Dio 36.17.3). They carried off the praetors Sextilius and Bellinus in their purple, with their servants and
//   lictors (Plutarch, Pompey 24.6; Cicero, On Pompey's Command 32). Pompey swept the sea in three months of 67 BC,
//   and settled the pirates he spared inland (Plutarch, Pompey 26–28).
// - The Goths and the Borani took ships from the Bosporan harbours in AD 256 and raided the coasts of the Euxine:
//   Pityus, then Trapezus, where they took a great many captives; then Chalcedon, Nicomedia, Nicaea and Prusa (Zosimus
//   1.32–35). In 267–268 the Heruli sailed through the straits and sacked Athens (Dexippus; Historia Augusta, Gallienus
//   13). Gregory the Wonderworker's Canonical Letter rules on the captives of Pontus and on the men who helped the
//   raiders; Cyprian's Christians at Carthage had raised a hundred thousand sesterces to buy back the captives of
//   Numidia in AD 253 (Cyprian, Letter 62).
//
// Every crossing, and the other raiders (consultant review 37, defect L8 and proposal 6; R502). R488's dice fell on few
// crossings and were lost on a busy month; now:
// - Every sea crossing is thrown: a governor's and his staff's, a post of Caesar's, an envoy's and the Senate's
//   commission's, an exile's, a guest at a court or a wedding, a season, a merchant's road, a student's way home (his way
//   out has its own pirates: engine/peregrinatio.ts and pirates.ts), and an old consular's embassy (engine/embassy.ts).
//   crossingsMonthly watches where the man is (engine/place.ts placeOf) month to month; a move between Italy and the
//   world, or from one place abroad to another, is a crossing. A man in the ranks sails with his legion, a prisoner with
//   his captors, Caesar's companion with Caesar: none of them is thrown for.
// - A crossing's dice are held for the next month with nothing else waiting, not lost: a way out for as long as he is
//   still there (the next crossing throws them at once), a way home at most HOLD months. A crossing seen first by its own
//   scenes (iter.ts's voyage home in December, a season's way out and home in abroad.ts, a merchant's sailing in
//   mercator.ts) is thrown there, and not again. A governor's capture comes after his landing scene, on a voyage along
//   his province's coast in his purple, as the praetors were taken; so does any way out thrown two months late.
// - One capture in a life, and only one that happened: the mark is set when he answers the scene (captured), not when
//   it is queued, and no crossing is thrown while a capture waits. The student's pirates share the mark.
// - The raiders of the other centuries, their years, waters and odds: data/raiderSeas.ts RAIDERS, which the world map
//   draws (ui/mapSeas.tsx), so the map and the dice agree.
import type { GameState } from './types';
import { idesCame } from './timeline';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import * as fx from './effects';
import { lawEnacted, log, player, yearLabel, fullName } from './util';
import { provinceNameIn } from '../data/world';
import { noteJourney, placeAt } from './iterVitae';
import { placeOf, type Place } from './place';
import { onTrip, tripRoad } from './mercatorState';
import { RAIDERS, RAIDER_BY_ID, raidHappens, raidShown, type Raider } from '../data/raiderSeas';

type Ctx = Record<string, string | number>;
type Dir = 'out' | 'home';
type Scene = { eventId: string; ctx: Ctx };

/** The tuning, for the hints and the tests. */
export const PRAEDO = {
  /** a crossing's chance of capture: the worst years (75 BC to Pompey's sweep in spring 67), the years before in the
   *  eastern seas and in the western, and the Gothic raids (data/raiderSeas.ts RAIDERS keeps them with the other eras) */
  peak: 0.1, eastBefore: 0.04, westBefore: 0.02, goths: 0.08,
  stress: 6, longStress: 10, haggleDiff: 9, haggleShare: 0.6, haggleFail: 1.25, boldShare: 1.5, boldDig: 3, boldPop: 2,
  citiesInf: -3, ultioCost: 2000, ultioDiff: 9, ultioDig: 4, ultioPop: 3, ultioFailStress: 5, letGoStress: -3,
  fleeDiff: 10, fleeDig: 2, fleeHurt: -8, bishopShare: 0.4, bishopStress: 12,
} as const;
/** Months a way home waits for a month with nothing else happening before its dice are thrown anyway. */
export const HOLD = 2;
/** Months within which a crossing seen twice (by its own scene and by the watch) is one crossing. */
export const WINDOW = 2;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const den = (n: number) => `${Math.round(n).toLocaleString('en-US')} denarii`;
/** A raider's line inside a sentence: "the pirates own the sea", but "Saxon raiders" and "Sextus Pompeius' ships" keep
 *  their capitals (data/raiderSeas.ts RAIDERS `line`). */
const lower1 = (t: string) => (/^(The|A|An|Pirates) /.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);

// ————— where a crossing sails —————
/** The waters of the towns that are no province and no court's seat (engine/iterVitae.ts TOWNS, data/emporia.ts): the
 *  places of exile, the cities of a season, a wedding or a freedman's trade. Towns inland have none. */
const TOWN_REGION: Record<string, string> = {
  Athens: 'athens', Rhodes: 'rhodes', Alexandria: 'alexandria', Delphi: 'delphi', Ilium: 'troy', Massilia: 'massilia',
  Smyrna: 'asia', Mytilene: 'asia', Ephesus: 'asia', Pharmacussa: 'asia', Chalcedon: 'asia', Thessalonica: 'macedonia',
  Aegium: 'achaeans', Corinth: 'achaeans', Cythnus: 'cyclades', Seriphos: 'cyclades', Gyarus: 'cyclades', Amorgos: 'cyclades',
  Delos: 'cyclades', Pandateria: 'pontiae', Pontia: 'pontiae', Planasia: 'pontiae', Raphia: 'ptolemies', Ptolemais: 'seleucids',
  Antioch: 'syria', Tyre: 'syria', Palmyra: 'palmyra', Petra: 'nabataeans', Berenice: 'aegyptus', Cirta: 'numidia',
  Gades: 'hispania_ulterior', Londinium: 'britannia', Panticapaeum: 'bosporus', Trapezus: 'pontus', Coracesium: 'cilicia',
  Cydonia: 'cretans', Phasis: 'caucasus', Cabalaca: 'albania', Pessinus: 'galatians',
};
/** Reached by road: the Gauls, the Danube and Italy itself (engine/iter.ts ROUTE). */
const BY_LAND = new Set(['gallia_cisalpina', 'gallia_transalpina', 'italia', 'pannonia', 'dacia', 'moesia', 'gauls', 'germans', 'celts', 'dacians', 'sarmatians', 'goths']);
/** By sea or by road, one journey in two: Spain by the coast road through Gaul, Massilia, Thrace by the Egnatian Way. */
const EITHER = new Set(['hispania_citerior', 'hispania_ulterior', 'iberians', 'massilia', 'thracians']);
/** The chance a journey to this region goes by sea. */
export const seaLeg = (region: string): number => (BY_LAND.has(region) ? 0 : EITHER.has(region) ? 0.5 : 1);

/** The raiders that hunt this region's waters now: the worst of the eras that stand (data/raiderSeas.ts RAIDERS). */
export function raiderOn(s: GameState, region: string): Raider | undefined {
  let best: Raider | undefined;
  for (const r of RAIDERS) if (raidShown(r, s.year, s.month) && raidHappens(r, idesCame(s)) && r.regions.includes(region) && (!best || r.p > best.p)) best = r;
  return best;
}
/** The chance a crossing to or from this sea falls to raiders this year (0 outside their years). */
export const seaRaidOdds = (s: GameState, region: string): number => raiderOn(s, region)?.p ?? 0;
/** A student's crossing to his school (Athens or Rhodes) in the pirates' years: four times the odds of any crossing
 *  of those waters, at most 35% (Round 509). That is 8% in the first Cilician years after 140 BC, 16% from 100 BC, and
 *  35% when the pirates own the sea (75–67 BC), the years Caesar was taken off Pharmacussa (Plutarch, Caesar 1.8–2.7;
 *  Suetonius, Julius 4). 0 for a man taken already, after the Gabinian law, and in every other year. One throw for the
 *  life's crossing to school (engine/peregrinatio.ts), in one of two tellings. */
export function studentSeaOdds(s: GameState, town: string): number {
  if (!seaFree(s) || lawEnacted(s, 'lex_gabinia') || s.year < -140 || s.year > -67) return 0;
  const region = TOWN_REGION[town];
  const r = region ? raiderOn(s, region) : undefined;
  return r && r.scene === 'pirates' ? Math.min(0.35, r.p * 4) : 0;
}
/** For a course abroad before he enrols (engine/education.ts abroadNote): " The pirates own the sea: 35% that your
 *  crossing to Rhodes falls to them.", while his own crossing to school is still to come; else ''. */
export function studentSeaLine(s: GameState, town: string): string {
  const p = studentAhead(s) ? studentSeaOdds(s, town) : 0;
  const r = p > 0 ? raiderOn(s, TOWN_REGION[town]) : undefined;
  return r ? ` ${r.line}: ${pct(p)} that your crossing to ${town} falls to them.` : '';
}
/** The line a season's destination adds about the raiders at sea, or ''. */
export function seaRaidLine(s: GameState, region: string): string {
  const r = raiderOn(s, region);
  return r ? ` ${r.line}: ${pct(r.p)} that a crossing falls to them.` : '';
}
/** For a choice that sends a man across the sea (an envoy's mission, an old consular's embassy): "; the pirates own the
 *  sea: 10% that a crossing falls to them" (`what` names the crossing; a way that goes by sea one time in two halves the
 *  odds), or '' when no raider hunts the way or it goes by road. */
export function crossingHint(s: GameState, region: string, what = 'a crossing'): string {
  const r = raiderOn(s, region);
  const leg = seaLeg(region);
  return r && leg > 0 ? `; ${lower1(r.line)}: ${pct(r.p * leg)} that ${what} falls to them` : '';
}

// ————— once in a life —————
/** Taken at sea once in a life (sflags.praedo: the ids of the men taken), here or on a student's crossing (engine/
 *  peregrinatio.ts, pirates.ts): set when he answers the scene, so a capture that never happened does not count. */
export const takenAtSea = (s: GameState): boolean => (s.sflags.praedo ?? '').split(',').includes(s.playerId);
export const markTakenAtSea = (s: GameState): void => { if (!takenAtSea(s)) s.sflags.praedo = [...(s.sflags.praedo ?? '').split(',').filter(Boolean), s.playerId].join(','); };
/** The raiders who took him (sflags.praedoBy: "<man's id>=<raider id>", comma-separated), when the scene named them
 *  (data/raiderSeas.ts RAIDERS); undefined for a student's Cilicians or a capture before Round 502. */
export function takenBy(s: GameState): string | undefined {
  for (const kv of (s.sflags.praedoBy ?? '').split(',')) {
    const [who, r] = kv.split('=');
    if (who === s.playerId && r && RAIDER_BY_ID[r]) return r;
  }
  return undefined;
}
/** The scenes of a capture at sea, his own or a student's. */
const CAPTURES = new Set(['praedo_capti', 'praedo_gothi', 'pereg_pirates', 'pirates_taken']);
/** A capture of his waits to be answered: queued, or thrown this month for a caller to queue. */
export function captureQueued(s: GameState): boolean {
  if (s.pending.some((e) => CAPTURES.has(e.eventId) && (e.ctx?.who === undefined || e.ctx.who === s.playerId))) return true;
  const r = readRec(s);
  return !!r && r.who === s.playerId && r.state === 'taken' && r.took === s.stats.monthsPlayed;
}
/** No capture has happened to him, and none waits: a crossing's dice may be thrown. */
export const seaFree = (s: GameState): boolean => !takenAtSea(s) && !captureQueued(s);

/** What the raiders ask for a man: a fifth of his purse, rounded to 100, from 1,500 denarii (5,000 for a senator) to 20,000. */
export const askOf = (s: GameState): number => clamp(Math.round(s.player.money / 5 / 100) * 100, player(s).senator ? 5000 : 1500, 20000);

// ————— where they hold him, and what their ships look like —————
interface Hold { camp: string; town: string; pin?: string; port?: string }
/** Where they hold him; where the map of a life pins it (engine/iterVitae.ts TOWNS, or `pin` for a town it does not
 *  know); and where a man set free can hire ships to come back for them (`port`, the pirates' scene only). */
function holdOf(r: Raider | undefined, region: string): Hold {
  const greece = region === 'athens' || region === 'macedonia' || region === 'delphi' || region === 'achaeans' || region === 'cyclades' || region === 'macedon';
  switch (r?.id) {
    // Teuta shut herself up in Rhizon (Polybius 2.11.16); Scodra was Gentius' fortress (Livy 44.31); the Ingauni's town
    // (Livy 40.28); Messana was Sextus' harbour against Italy (Appian, Civil Wars 5.84, 5.97)
    case 'teuta': return { camp: 'Rhizon, Queen Teuta\'s stronghold at the head of its gulf', town: 'Rhizon', pin: 'illyrians', port: 'Apollonia' };
    case 'gentius': return { camp: 'Scodra, the Illyrian kings\' fortress above its lake', town: 'Scodra', port: 'Apollonia' };
    case 'liguria': return { camp: 'a hill fort of the Ingauni above Albingaunum', town: 'Albingaunum', pin: 'gallia_cisalpina', port: 'Massilia' };
    case 'baleares': return { camp: 'a cove of the larger Balearic island, among the slingers\' huts', town: 'the Balearic Isles', pin: 'hispania_citerior', port: 'New Carthage' };
    case 'sextus': return { camp: 'Messana, where Sextus Pompeius keeps his fleet', town: 'Messana', pin: 'sicilia' };
    case 'heruli': return { camp: 'the raiders\' camp on the beach below Athens, among their long ships', town: 'Athens' };
    // the great fleet besieged Thessalonica (Zosimus 1.43); what was left of it raided Crete and Rhodes (Zosimus 1.46)
    case 'armada': return region === 'rhodes' || region === 'cretans'
      ? { camp: 'the raiders\' camp on a beach of Crete, where the last of their fleet has put in', town: 'Cydonia' }
      : { camp: 'the raiders\' camp before the walls of Thessalonica', town: 'Thessalonica' };
    case 'maeotis': return { camp: 'the raiders\' camp on the coast of Pontus', town: 'Trapezus' };
    case 'franks': return { camp: 'the Franks\' ships, drawn up on the beach below Syracuse', town: 'Syracuse' };
    case 'saxons': case 'saxons_late': return { camp: 'the Saxons\' keels, drawn up among the sandbanks off the coast of Belgica', town: 'Gesoriacum', pin: 'britannia' };
    case 'goths': case 'goths_straits': case 'goths_asia': return greece
      ? { camp: 'the raiders\' camp on the beach below Athens, among their long ships', town: 'Athens' }
      : { camp: 'the raiders\' camp on the shore by Chalcedon, among their beached long ships', town: 'Chalcedon' };
    default: break;
  }
  // Coracesium held out last against Pompey (Plutarch, Pompey 28); Caesar was held on Pharmacussa; the Cretans
  // harboured the pirates and bought what they took, until Metellus' war of 69–67 BC (Florus 1.42)
  if (['cilicia', 'syria', 'aegyptus', 'alexandria', 'seleucids', 'ptolemies', 'judaea', 'nabataeans', 'commagene'].includes(region)) return { camp: 'their stronghold at Coracesium, on the rocks of the Cilician coast', town: 'Coracesium', port: 'Rhodes' };
  if (['asia', 'rhodes', 'troy', 'pergamon', 'bithynia', 'pontus', 'cappadocia', 'galatians', 'armenia', 'bosporus'].includes(region)) return { camp: 'the island of Pharmacussa, off Miletus', town: 'Pharmacussa', port: 'Miletus' };
  return { camp: 'a cove of the Cretan coast where the pirates keep their captives', town: 'Cydonia', port: 'Rhodes' };
}
/** How they come at your ship, by who they are (sources in data/raiderSeas.ts). */
const SHIPS: Record<string, string> = {
  teuta: 'a swarm of Illyrian boats, light and fast, comes out from behind the islands. Queen Teuta told Rome\'s last envoys that it is not the custom of Illyrian kings to stop their subjects taking what they can at sea',
  liguria: 'Ligurian ships come round the headland, out of the coves of the Ingauni, who live off the coasting trade',
  gentius: 'Illyrian boats, light and fast, come out from behind the islands of their coast, where men have always taken what they could from the Adriatic',
  cilicia: 'two light galleys run your ship down, low and fast: Cilicians, out of the coves of their rough coast',
  baleares: 'men on rough rafts paddle out from the Balearic Isles, and their slingers sweep your deck with stones before they board',
  sextus: 'warships of Sextus Pompeius come down on you. Pompey the Great\'s son holds Sicily and the sea around it, and his captains, freedmen of his father\'s house, know what a Roman of your rank is worth',
  pirates: 'two light galleys run your ship down, low and fast, with purple awnings and silvered oars: the Cilicians like to show off what they have taken',
  goths: 'long ships come out of the haze, crammed with Goths and Borani rowing boats the Bosporans gave them',
  heruli: 'long ships come out of the haze: the Heruli, who have come through the straits five hundred strong',
  armada: 'long ships come out of the haze, a few of the great fleet the Goths, Heruli and Peuci brought out of the river Tyras',
  maeotis: 'long ships come out of the haze: Goths who crossed from the Maeotis, raiding the coast of Pontus',
  franks: 'a long ship crammed with Franks comes up astern: men the emperor Probus settled by the Euxine, who stole ships there and are sailing the length of the sea for home',
  saxons: 'low Saxon keels come out of the grey water, rowed by men from beyond the Rhine who live off this coast',
};
SHIPS.cilicia_east = SHIPS.pirates;
SHIPS.cilicia_west = SHIPS.pirates;
SHIPS.goths_straits = SHIPS.goths;
SHIPS.goths_asia = SHIPS.goths;
SHIPS.saxons_late = SHIPS.saxons;
/** The raiders of a scene: its own, or for an old save's scene those of its year. */
function raiderOf(s: GameState, c: Ctx, scene: Raider['scene']): Raider | undefined {
  return RAIDER_BY_ID[String(c.raider ?? '')] ?? RAIDERS.find((r) => r.scene === scene && raidShown(r, s.year, s.month) && raidHappens(r, idesCame(s)));
}
const shipsOf = (s: GameState, c: Ctx, scene: Raider['scene']): string => SHIPS[raiderOf(s, c, scene)?.id ?? ''] ?? (scene === 'raiders' ? SHIPS.goths : SHIPS.pirates);
/** What took a man along his province's coast, or his post's. */
const BUSINESS: Record<string, string> = {
  province: 'to hold the assizes in its towns, in your purple and with your lictors',
  staff: 'on your governor\'s business',
  post: 'on Caesar\'s business',
  embassy: 'on your embassy\'s business',
};
/** "On the crossing to Asia,", "On the crossing home to Italy,", "On a voyage along the coast of Asia to hold the
 *  assizes in its towns, in your purple and with your lictors,". */
function lead(c: Ctx): string {
  // thrown a month or two after he was home (HOLD): he had to go back over the water, and was taken on the second way home
  if (c.how === 'home' && Number(c.again)) return 'You have had to go back over the sea for a few days, for what was left unsettled there. On this second crossing home to Italy,';
  if (c.how === 'home') return 'On the crossing home to Italy,';
  if (c.how === 'coast') return `On a voyage along the coast ${c.coast === 'near' ? 'near' : 'of'} ${String(c.to)} ${BUSINESS[String(c.kind)] ?? 'from one harbour to the next'},`;
  return `On the crossing to ${String(c.to)},`;
}

// ————— the crossings: the watch, the held dice, the throw —————
/** A crossing's dice: `held` for a free month, then `safe` or `taken` (the scene queued, `took` the month); `calm` when
 *  no raider hunts the way or he is taken already, `road` when he went by land, `void` when he could not be at sea when
 *  they fell due, `student` when the student's own pirates hunt his way out. */
interface Rec { who: string; dir: Dir; at: number; state: 'held' | 'safe' | 'taken' | 'calm' | 'road' | 'void' | 'student'; p?: number; region?: string; to?: string; kind?: string; coast?: string; raider?: string; took?: number }
/** Where he was last month: `italy`, a place abroad (its region, name and kind), or `skip` (in the ranks, a prisoner, on
 *  the road with Caesar, or withdrawn where the save does not keep). */
interface Spot { who: string; key: string; region?: string; to?: string; kind?: string; coast?: string }

function readJson<T>(v: string | undefined): T | undefined {
  if (!v) return undefined;
  try { return JSON.parse(v) as T; } catch { return undefined; }
}
const readRec = (s: GameState): Rec | undefined => readJson<Rec>(s.sflags.praedoX);
const writeRec = (s: GameState, r: Rec): void => { s.sflags.praedoX = JSON.stringify(r); };
/** Note a crossing with no dice to throw, unless a capture thrown this month is waiting to be queued (its record keeps
 *  it from being thrown twice). */
function noteRec(s: GameState, r: Rec): void {
  const old = readRec(s);
  if (old && old.who === s.playerId && old.state === 'taken' && old.took === s.stats.monthsPlayed) return;
  writeRec(s, r);
}
/** The last crossing's dice, for the tests and the probes. */
export const lastCrossing = (s: GameState): Readonly<Rec> | undefined => readRec(s);

/** The waters of the place he is at. */
function regionOfPlace(s: GameState, p: Place): string | undefined {
  if (p.kind === 'season') {
    if (onTrip(s)) return tripRoad(s)?.sea; // a merchant's own road: its sea, or none overland
    const at = s.sflags.seasonAt ?? '';
    return at.startsWith('court:') ? at.slice(6) : at || undefined;
  }
  return p.prov ?? p.power ?? p.pin?.prov ?? p.pin?.power ?? TOWN_REGION[p.pin?.name ?? p.at];
}
/** Where he is, for the watch. Pure. */
export function spotOf(s: GameState): Spot {
  const who = s.playerId;
  const p = placeOf(s);
  if (p.kind === 'camp' || p.kind === 'prisoner' || p.kind === 'road' || (p.kind === 'exile' && !p.pin)) return { who, key: 'skip' };
  if (p.kind === 'rome' || ((p.kind === 'home' || p.kind === 'post') && !p.prov && (!p.pin || p.pin.key === 'rome' || p.pin.key === 'italy'))) return { who, key: 'italy' };
  const region = regionOfPlace(s, p);
  const key = p.pin?.key ?? `${p.kind}:${region ?? p.at}`;
  if (key === 'rome' || key === 'italy') return { who, key: 'italy' };
  return { who, key, region, to: p.at, kind: p.kind, coast: p.prov ? 'of' : 'near' };
}

/** The scene of a capture, queued by the caller. */
function captureScene(s: GameState, x: { region: string; to: string; dir: Dir; p: number; raider?: string; kind?: string; coast?: string }, how: 'crossing' | 'coast' | 'home'): Scene | undefined {
  const r = RAIDER_BY_ID[x.raider ?? ''] ?? raiderOn(s, x.region);
  if (!r) return undefined;
  const h = holdOf(r, x.region);
  const ctx: Ctx = { who: s.playerId, raider: r.id, how, dir: x.dir, to: x.to, camp: h.camp, town: h.town, ask: askOf(s), p: Math.round(x.p * 100) };
  if (x.kind) ctx.kind = x.kind;
  if (x.coast) ctx.coast = x.coast;
  if (h.pin) ctx.pin = h.pin;
  if (h.port) ctx.port = h.port;
  return { eventId: r.scene === 'raiders' ? 'praedo_gothi' : 'praedo_capti', ctx };
}

/** Throw a held crossing's dice: the capture scene if they come (queued unless `queue` is false), with the words its
 *  delay calls for. A man who could not be at sea now (dead, a prisoner, in the ranks) or who is taken already is
 *  not thrown for. */
function throwHeld(s: GameState, rec: Rec, queue = true): Scene | undefined {
  const t = s.stats.monthsPlayed;
  if (rec.who !== s.playerId || !player(s)?.alive || spotOf(s).key === 'skip' || !seaFree(s) || !rec.region) { rec.state = 'void'; writeRec(s, rec); return undefined; }
  if (!chance(s, rec.p ?? 0)) { rec.state = 'safe'; writeRec(s, rec); return undefined; }
  // a provincial leaving his own province for Rome sails to Italy, not home to it
  const how = rec.dir === 'home' ? (rec.kind === 'home' ? 'crossing' : 'home') : rec.kind === 'province' || t - rec.at >= 2 ? 'coast' : 'crossing';
  const sc = captureScene(s, { region: rec.region, to: rec.to ?? 'the province', dir: rec.dir, p: rec.p ?? 0, raider: rec.raider, kind: rec.kind, coast: rec.coast }, how);
  if (!sc) { rec.state = 'void'; writeRec(s, rec); return undefined; }
  if (how === 'home' && t > rec.at) sc.ctx.again = 1;
  rec.state = 'taken'; rec.took = t; writeRec(s, rec);
  if (queue) s.pending.push(sc);
  return sc;
}
/** The student's own pirates still to come on his way out to school (engine/peregrinatio.ts, once a life, 140–67 BC). */
const studentAhead = (s: GameState): boolean => s.year >= -140 && s.year <= -67 && !(s.sflags.peregDone ?? '').split(',').includes(`x${s.playerId}`);

/** A crossing seen by the watch: held for a free month, unless its own scene threw it already. */
function crossed(s: GameState, dir: Dir, far: Spot): void {
  const t = s.stats.monthsPlayed;
  const old = readRec(s);
  if (old && old.who === s.playerId && old.dir === dir && t - old.at <= WINDOW) return; // thrown by its own scene, or seen already
  if (old?.state === 'held') throwHeld(s, old); // the crossing before is still held: its dice are thrown now
  const rec: Rec = { who: s.playerId, dir, at: t, state: 'calm', region: far.region, to: dir === 'home' ? 'Italy' : far.to, kind: far.kind, coast: far.coast };
  const r = far.region ? raiderOn(s, far.region) : undefined;
  if (dir === 'out' && far.kind === 'school' && studentAhead(s)) rec.state = 'student';
  else if (r && far.region && seaFree(s)) {
    if (chance(s, seaLeg(far.region))) { rec.state = 'held'; rec.p = r.p; rec.raider = r.id; }
    else rec.state = 'road';
  }
  noteRec(s, rec);
}

/** Wire into iter.ts iterMonthly, every month before anything else (bookkeeping, and the dice only in a free month):
 *  watch where he is, note a crossing, and throw a held crossing's dice in a month with nothing else waiting (a way home
 *  at most HOLD months late). */
export function crossingsMonthly(s: GameState): void {
  if (s.gameOver || !player(s)?.alive) return;
  const now = spotOf(s);
  const was = readJson<Spot>(s.sflags.praedoSpot);
  s.sflags.praedoSpot = JSON.stringify(now);
  if (was && was.who === now.who && was.key !== now.key && was.key !== 'skip' && now.key !== 'skip') {
    const home = now.key === 'italy';
    const far = home ? was : now;
    if (far.key !== 'italy') crossed(s, home ? 'home' : 'out', far);
  }
  const rec = readRec(s);
  if (!rec || rec.state !== 'held') return;
  if (s.pending.length && (rec.dir === 'out' || s.stats.monthsPlayed - rec.at < HOLD)) return;
  throwHeld(s, rec);
}

/** A crossing thrown now by the scene that sails it, at the odds the season's line states, for a man not taken already:
 *  the capture scene for the caller to queue, or undefined. Used where the way is chosen and sailed at once (a merchant's
 *  sailing, engine/mercator.ts); the watch does not throw it again. `to` names where he sails ('Italy' going home). */
export function seaRaidScene(s: GameState, region: string, to: string): Scene | undefined {
  const dir: Dir = to === 'Italy' ? 'home' : 'out';
  const old = readRec(s);
  if (old?.state === 'held' && !(old.who === s.playerId && old.dir === dir)) throwHeld(s, old);
  const r = raiderOn(s, region);
  const rec: Rec = { who: s.playerId, dir, at: s.stats.monthsPlayed, state: 'calm', region, to, kind: 'season' };
  if (!r || !player(s)?.alive || !seaFree(s)) { noteRec(s, rec); return undefined; }
  rec.p = r.p; rec.raider = r.id; rec.state = 'safe';
  if (!chance(s, r.p)) { writeRec(s, rec); return undefined; }
  rec.state = 'taken'; rec.took = s.stats.monthsPlayed;
  writeRec(s, rec);
  return captureScene(s, { region, to, dir, p: r.p, raider: r.id, kind: 'season' }, dir === 'home' ? 'home' : 'crossing');
}

/** The crossing a scene sails by sea (iter.ts's voyages, a season's way out and home, an old consular's embassy): its
 *  dice, thrown now unless the watch has thrown them already (a held throw is thrown now). The capture scene for the
 *  caller to queue; 'taken' if a capture for this crossing already waits (the caller adds no storm); else undefined. */
export function crossingRaid(s: GameState, dir: Dir, region: string, to: string, kind = 'season'): Scene | 'taken' | undefined {
  const t = s.stats.monthsPlayed;
  const old = readRec(s);
  if (old && old.who === s.playerId && old.dir === dir && t - old.at <= WINDOW) {
    if (old.state === 'held') return throwHeld(s, old, false);
    return old.state === 'taken' ? 'taken' : undefined;
  }
  if (old?.state === 'held') throwHeld(s, old);
  const r = raiderOn(s, region);
  const rec: Rec = { who: s.playerId, dir, at: t, state: 'calm', region, to, kind };
  if (!r || !player(s)?.alive || !seaFree(s)) { noteRec(s, rec); return undefined; }
  rec.p = r.p; rec.raider = r.id; rec.state = 'held';
  return throwHeld(s, rec, false);
}
/** A voyage whose way is not chosen yet (an old consular's embassy): by sea as often as the region's way goes by sea,
 *  then crossingRaid; by land it is no crossing. */
export function voyageRaid(s: GameState, dir: Dir, region: string, to: string, kind: string): Scene | undefined {
  if (!raiderOn(s, region) || !seaFree(s)) return undefined;
  if (!chance(s, seaLeg(region))) { noteRec(s, { who: s.playerId, dir, at: s.stats.monthsPlayed, state: 'road', region, to, kind }); return undefined; }
  const r = crossingRaid(s, dir, region, to, kind);
  return r === 'taken' ? undefined : r;
}
/** Where a province crossing sails to: home to Italy, or out to the province's name. */
export const crossingTo = (s: GameState, prov: string, dir: string): string => (dir === 'home' ? 'Italy' : provinceNameIn(prov, s.year));

// ————— the capture —————
const ask = (c: Ctx) => Number(c.ask) || 1500;
const haggleOdds = (s: GameState) => fx.checkChance(s, 'oratory', PRAEDO.haggleDiff);
const citiesOdds = (s: GameState) => clamp(0.3 + (player(s)?.dignitas ?? 0) / 200, 0.3, 0.8);
const ultioOdds = (s: GameState) => fx.checkChance(s, 'martial', PRAEDO.ultioDiff);
const fleeOdds = (s: GameState) => fx.checkChance(s, 'martial', PRAEDO.fleeDiff);
/** One crossing in so many falls to them. */
const oneIn = (c: Ctx, dflt: number) => Math.round(100 / (Number(c.p) || dflt));

/** He was taken, and answers for it: the mark of a life's one capture, the map of a life, the house's record and the
 *  log. Every capture scene's answers come here, a student's too (engine/peregrinatio.ts). `who` names the takers when
 *  the scene names none; `end`, how it ended. */
export function captured(s: GameState, c: Ctx, who = 'pirates', end = 'ransomed'): void {
  markTakenAtSea(s);
  const raider = String(c.raider ?? '');
  if (RAIDER_BY_ID[raider]) s.sflags.praedoBy = [...(s.sflags.praedoBy ?? '').split(',').filter((x) => x && !x.startsWith(`${s.playerId}=`)), `${s.playerId}=${raider}`].join(',');
  const by = RAIDER_BY_ID[raider]?.who ?? who;
  const town = String(c.town ?? '');
  const pin = town && placeAt(town, s.year) ? town : String(c.pin ?? town);
  if (pin) noteJourney(s, pin, 'captive', String(c.camp ?? ''));
  log(s, `${fullName(player(s))} is taken at sea by ${by}, and held at ${String(c.camp)}.`, 'bad');
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${fullName(player(s))} was taken at sea by ${by}, and ${end}.`);
}
/** Pay what he can, all of it if his house can raise it. */
const pay = (s: GameState, n: number): string => fx.money(s, -Math.min(s.player.money, Math.round(n / 100) * 100));
/** His, alive, and free: not a prisoner of anyone else by now. */
const stillHis = (s: GameState, c: Ctx): boolean => !!player(s)?.alive && (c.who === undefined || c.who === s.playerId) && placeOf(s).kind !== 'prisoner';
/** Sextus Pompeius' captains are no men for a private Roman to come back and crucify. */
const sextus = (c: Ctx) => c.raider === 'sextus';

const EV: Record<string, EventDef> = {
  praedo_capti: {
    id: 'praedo_capti', image: '⚓', title: () => 'Taken by Pirates',
    valid: stillHis,
    text: (s, c) => {
      const lictors = c.kind === 'province' ? ` They take your lictors too, rods, axes and all${s.year >= -68 ? ', as they took the praetors Sextilius and Bellinus in their purple' : ''}.` : '';
      const ostia = (c.raider === undefined || c.raider === 'pirates') && s.year >= -68 && s.year <= -67 ? ' They have just burned the consul\'s fleet in the harbour at Ostia, and they laugh at Roman names.' : '';
      return `${lead(c)} ${shipsOf(s, c, 'pirates')}. One crossing in ${oneIn(c, 10)} falls to them in these years, and the passengers worth a ransom go aboard their ships.${lictors} They bring you to ${String(c.camp)}, and their chief names your price: ${den(ask(c))}.${ostia}`;
    },
    options: [
      { label: 'Send your freedman for the silver, and wait.',
        hint: (_s, c) => `Certain: −${den(ask(c))}, stress +${PRAEDO.stress}; forty days among them, then they set you ashore`,
        blocked: (s, c) => (s.player.money < ask(c) ? `Your house cannot raise ${den(ask(c))}.` : null),
        effect: (s, c) => { captured(s, c); return fx.join(`Your freedman comes back with the silver inside forty days. The pirates count it twice and set you ashore with their compliments`, fx.money(s, -ask(c)), fx.stress(s, PRAEDO.stress)); } },
      { label: 'Bargain with their chief, as one man of business with another.',
        hint: (s, c) => `Oratory check ${pct(haggleOdds(s))}: he takes ${pct(PRAEDO.haggleShare)} of his price (−${den(ask(c) * PRAEDO.haggleShare)}), stress +${PRAEDO.stress}; if not, he raises it by a quarter (−${den(ask(c) * PRAEDO.haggleFail)}, all your house can raise) and keeps you longer, stress +${PRAEDO.longStress}`,
        effect: (s, c) => {
          captured(s, c);
          if (fx.roll(s, haggleOdds(s))) return fx.join('The chief enjoys a man who argues, and comes down further than he meant to. You shake hands on it like two merchants at Delos', pay(s, ask(c) * PRAEDO.haggleShare), fx.stress(s, PRAEDO.stress));
          return fx.join('The chief stops smiling. The price goes up by a quarter, and you wait two months in chains for your freedman to scrape it together', pay(s, ask(c) * PRAEDO.haggleFail), fx.stress(s, PRAEDO.longStress));
        } },
      { label: 'Tell them they ask too little for a man like you, and promise to come back and crucify them all.',
        hint: (_s, c) => `You pay half as much again as they asked (−${den(ask(c) * PRAEDO.boldShare)}). Certain: they think you mad, and when the story reaches Rome, Dignitas +${PRAEDO.boldDig} and popularity +${PRAEDO.boldPop}; and you may come back for them`,
        hidden: (_s, c) => sextus(c),
        blocked: (s, c) => (sextus(c) ? 'Sextus Pompeius\' captains are not men a private Roman comes back to crucify.' : s.player.money < ask(c) * PRAEDO.boldShare ? `Your house cannot raise ${den(ask(c) * PRAEDO.boldShare)}.` : null),
        effect: (s, c) => {
          captured(s, c);
          s.pending.push({ eventId: 'praedo_ultio', ctx: { camp: String(c.camp), paid: Math.round(ask(c) * PRAEDO.boldShare), port: String(c.port ?? 'Miletus') } });
          return fx.join('You tell them you are worth far more, order them to keep quiet while you sleep, read them your speeches, and call them barbarians when they do not admire them. They laugh, and call you a madman, and when the silver comes they let you go with real regret. The story is in every house in Rome by winter', fx.money(s, -ask(c) * PRAEDO.boldShare), fx.dignitas(s, PRAEDO.boldDig), fx.popularity(s, PRAEDO.boldPop));
        } },
      { label: 'Send to the cities of the coast: they must ransom a Roman.',
        hint: (s, c) => `${pct(citiesOdds(s))} (better with your Dignitas): the cities pay, and your house owes them, Influence ${PRAEDO.citiesInf}, stress +${PRAEDO.stress}; if not, the silver comes from your own house after all (−${den(ask(c))}, all it can raise), stress +${PRAEDO.longStress}`,
        effect: (s, c) => {
          captured(s, c);
          if (fx.roll(s, citiesOdds(s))) return fx.join('The magistrates of three cities find the money between them sooner than offend Rome, and the pirates set you ashore with a receipt', fx.influence(s, PRAEDO.citiesInf), fx.stress(s, PRAEDO.stress));
          return fx.join('The cities plead their own debts to the pirates, the weeks run out, and in the end the silver comes from your own house', pay(s, ask(c)), fx.stress(s, PRAEDO.longStress));
        } },
    ],
  },
  praedo_ultio: {
    id: 'praedo_ultio', image: '⛵', title: () => 'The Promise',
    valid: (s) => !!player(s)?.alive,
    text: (_s, c) => `Ashore at ${String(c.port ?? 'Miletus')}, with your ransom paid, you have not forgotten what you promised the men of ${String(c.camp)}. The harbour is full of ships whose owners hate the pirates as much as you do, and Rome's nearest magistrate is three days away and in no hurry.`,
    options: [
      { label: 'Man four ships and go back for them before they sail.', labelFn: (_s, c) => `Man four ships at ${String(c.port ?? 'Miletus')} and go back for them before they sail.`,
        hint: (s, c) => `Costs ${den(PRAEDO.ultioCost)}. Military check ${pct(ultioOdds(s))}: you take them and their silver (your ransom back, +${den(Number(c.paid) || 0)}), Dignitas +${PRAEDO.ultioDig} and popularity +${PRAEDO.ultioPop}; if not, they have gone, stress +${PRAEDO.ultioFailStress}`,
        blocked: (s) => (s.player.money < PRAEDO.ultioCost ? `You need ${den(PRAEDO.ultioCost)} to hire the ships.` : null),
        effect: (s, c) => {
          const cost = fx.money(s, -PRAEDO.ultioCost);
          if (fx.roll(s, ultioOdds(s))) {
            log(s, `${fullName(player(s))} goes back for the pirates who held him, and crucifies them as he promised.`, 'good');
            return fx.join('You catch them at anchor, still drunk on your silver. You take back every coin and the men with it, and when the magistrate talks of selling them you crucify them on the shore as you promised them, cutting their throats first, because they treated you well', cost, fx.money(s, Number(c.paid) || 0), fx.dignitas(s, PRAEDO.ultioDig), fx.popularity(s, PRAEDO.ultioPop));
          }
          return fx.join('Their anchorage is empty when you reach it: cold ashes, a broken jar, and the marks of keels on the beach', cost, fx.stress(s, PRAEDO.ultioFailStress));
        } },
      { label: 'Let it go: you are alive, and the sea is wide.',
        hint: () => `Stress ${PRAEDO.letGoStress}`,
        effect: (s) => fx.join('You take the first ship home and leave the pirates to Rome\'s admirals', fx.stress(s, PRAEDO.letGoStress)) },
    ],
  },
  praedo_gothi: {
    id: 'praedo_gothi', image: '⚓', title: () => 'The Long Ships',
    valid: stillHis,
    text: (s, c) => `${lead(c)} ${shipsOf(s, c, 'raiders')}. One crossing in ${oneIn(c, 8)} falls to them in these years. Your ship is taken without a fight, and the passengers are herded to ${String(c.camp)} with the plunder of a dozen towns. Their chief wants silver for a Roman, and he names ${den(ask(c))}.`,
    options: [
      { label: 'Send your freedman to the nearest city to raise your ransom.',
        hint: (_s, c) => `Certain: −${den(ask(c))} (all your house can raise), stress +${PRAEDO.stress + 2}`,
        effect: (s, c) => { captured(s, c, 'Gothic raiders'); return fx.join('Your freedman goes from banker to banker in a city half mad with fear, and comes back with the silver. The chief weighs it and lets you go', pay(s, ask(c)), fx.stress(s, PRAEDO.stress + 2)); } },
      { label: 'Slip away from their camp in the dark.',
        hint: (s, c) => `Military check ${pct(fleeOdds(s))}: you get away, Dignitas +${PRAEDO.fleeDig}, stress +${PRAEDO.stress}; if not, a beating (health ${PRAEDO.fleeHurt}), stress +${PRAEDO.longStress}, and your house pays the ransom after all (−${den(ask(c))}, all it can raise)`,
        effect: (s, c) => {
          if (fx.roll(s, fleeOdds(s))) { captured(s, c, 'Gothic raiders', 'got away'); return fx.join('You wait for a night when the guards are drunk on the wine of the towns, and walk out between the ships and away inland. Two days later you reach a Roman post', fx.dignitas(s, PRAEDO.fleeDig), fx.stress(s, PRAEDO.stress)); }
          captured(s, c, 'Gothic raiders');
          return fx.join('A dog barks, and they bring you back with a broken nose. Your house pays for you in the end', fx.health(s, PRAEDO.fleeHurt), fx.stress(s, PRAEDO.longStress), pay(s, ask(c)));
        } },
      { label: 'Wait for the bishop of the town, who is gathering silver to buy back the captives.',
        hint: (_s, c) => `Certain: −${den(ask(c) * PRAEDO.bishopShare)}, your share of the common ransom; a long half-year among them, stress +${PRAEDO.bishopStress}`,
        effect: (s, c) => { captured(s, c, 'Gothic raiders'); return fx.join('The bishop\'s people go from house to house for the captives\' silver, and half a year later he comes down to the beach himself to count out the ransom. You walk home with the others', pay(s, ask(c) * PRAEDO.bishopShare), fx.stress(s, PRAEDO.bishopStress)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
