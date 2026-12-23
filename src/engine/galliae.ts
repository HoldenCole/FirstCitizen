// Provinces that obey another master (R545d): the Gallic emperors from Postumus to Tetricus, and Zenobia's East. The one
// place that says whose a province is this month; the governors (provstate.ts), the lots and posts, the treasury and the
// map read it. The game keeps one emperor of its own, the one Rome obeys; these are only names in another man's provinces.
//
// Pure: no dice, and no imports of event-registering modules (provstate.ts imports it).
import { APART, GALLIC, type Apart } from '../data/imperium';
import { PROVINCES, isRomanIn } from '../data/world';
import { ownerOf, type MapRegion } from '../data/mapRegions';
import { HELD, HOLDERS, heldAt, kingAt, troublesAt } from '../data/occidens';
import type { GameState } from './types';

const at = (y: number, m: number) => (y < 0 ? y + 1 : y) * 12 + m;
const now = (s: Pick<GameState, 'year' | 'month'>) => at(s.year, s.month);

/** The breach a province lies behind this month, if this game has told of it. */
export function apart(s: GameState, prov: string): Apart['by'] | undefined {
  if (s.year < 260 || s.year > 274) return undefined;
  const t = now(s);
  const a = APART.find((x) => x.provinces.includes(prov) && t >= at(...x.from) && t < at(...x.to) && s.flags[x.told] !== undefined);
  if (!a) return undefined;
  return a.by === 'palmyra' && s.flags.fn_palmyra_falls !== undefined ? undefined : a.by;
}
/** Britain from the autumn of 410 and Africa from that of 439: lost for good, in a game whose history came to it (engine/romaUltima.ts sets the flag). */
export const LOST_WEST = ['britannia', 'africa'];
export const lostForGood = (s: GameState, prov: string): boolean => s.flags[`westLost_${prov}`] !== undefined;
// ————— the West from 407 (R709; data/occidens.ts) —————
/** The month the western table is read at: the last month in which history ran on its rails (flag westAt, set once a month by
 *  engine/romaUltima.ts), so that a game which leaves them keeps the West as it was that day. */
const westTime = (s: GameState): number | undefined => (s.flags.westAt === undefined ? undefined : Math.min(now(s), s.flags.westAt));
/** Who holds a land of the West now, if Rome does not: a key of HOLDERS, '' for nobody; undefined while it is as it was. */
export function westHolder(s: GameState, region: string, year = s.year): string | undefined {
  const t = westTime(s);
  return t === undefined ? undefined : heldAt(region, year === s.year ? t : Math.min(year * 12 + 11, t));
}
/** The provinces of the game that other men came to hold. */
export const WEST_PROVS = [...new Set(HELD.map((h) => h.region))].filter((r) => !!PROVINCES[r] && !PROVINCES[r].to);
/** "King Theodoric" for the master of a western land this year, if he is known. */
export const westKing = (s: GameState, by: string): string | undefined => { const k = kingAt(by, Math.min(s.year, Math.floor((s.flags.westAt ?? 0) / 12))); return !k || k.startsWith('the ') ? k : k.includes(' and ') ? `Kings ${k}` : `King ${k}`; };
export const westPeople = (by: string): string | undefined => HOLDERS[by]?.name;
/** Whom Rome is fighting in the West this month, and where (none of them a war of the game's own). */
export const westTroubles = (s: GameState, prov?: string): ReturnType<typeof troublesAt> => { const t = westTime(s); return t === undefined || s.flags.westAt! < now(s) - 1 ? [] : troublesAt(t, prov); };
/** A governor or an officer in the West from 407: the older scenes of markets, circuits and silver are over there. */
export const LATE_WEST = 407;
const WESTERN = new Set(['gallia_transalpina', 'gallia_cisalpina', 'hispania_citerior', 'hispania_ulterior', 'britannia', 'africa', 'sicilia', 'sardinia', 'pannonia']);
export const lateWest = (s: Pick<GameState, 'year'>, prov: string | undefined): boolean => s.year >= LATE_WEST && !!prov && WESTERN.has(prov);

/** Rome's to give, tax and visit: Roman land that obeys Rome, or land Rome is at war for this month. */
export const obeysRome = (s: GameState, prov: string): boolean => (!apart(s, prov) && !lostForGood(s, prov) && westHolder(s, prov) === undefined) || s.world.wars.some((w) => w.province === prov);
/** The provinces behind a breach now, as a key for caches. */
export const apartKey = (s: GameState): string => ((s.year < 260 || s.year > 274) && !LOST_WEST.some((p) => lostForGood(s, p)) && !(s.year >= LATE_WEST && WEST_PROVS.some((p) => westHolder(s, p) !== undefined)) ? '' : Object.keys(PROVINCES).filter((p) => !obeysRome(s, p)).join());

/** The emperor in Gaul this month, while there is one. */
export function gallicEmperor(s: GameState): string | undefined {
  if (!apart(s, 'gallia_transalpina')) return undefined;
  return [...GALLIC].reverse().find((g) => now(s) >= at(...g.from))?.name;
}

/** What the treasury loses each month: the share of the tribute that is not sent, less what the legions there would have
 *  cost Rome, which is taken as half of it. */
export function tributeWithheld(s: GameState, base: number): number {
  if (!apartKey(s)) return 0;
  const roman = Object.values(PROVINCES).filter((p) => !p.theatre && isRomanIn(p, s.year));
  const lost = roman.filter((p) => !obeysRome(s, p.id)).reduce((n, p) => n + p.wealth, 0);
  return Math.round((base * lost) / roman.reduce((n, p) => n + p.wealth, 0) / 2);
}

/** The map's Gaul: the land that goes with each province but is no province of the game. */
const WITH: Record<string, string> = { gaul_n: 'gallia_transalpina' };
/** Who holds a region this month (data/mapRegions.ts ownerOf reads the year alone): the Gallic emperors' lands are theirs
 *  only from the month they rose, and only in a game where they did. */
export function holderNow(s: GameState, r: MapRegion, year = s.year): string | undefined {
  const w = westHolder(s, r.id, year);
  if (w !== undefined) return w || undefined;
  const o = ownerOf(r, year);
  if (o !== 'galliae' || year !== s.year) return s.flags.tl_rising_postumus === undefined && o === 'galliae' ? 'rome' : o;
  return apart(s, WITH[r.id] ?? r.id) === 'galliae' ? o : 'rome';
}

/** From 30 BC no senator set foot in Egypt without the emperor's leave (Tacitus, Annals 2.59): a knight governed it, until the
 *  provinces were made over at the end of the third century. */
export const senatorsShut = (s: GameState, prov: string): boolean => prov === 'aegyptus' && s.year < 284;
const EASTERN = new Set(['asia', 'syria', 'cilicia', 'aegyptus', 'macedonia', 'moesia', 'dacia']);
const MAXENTIAN = new Set(['italia', 'gallia_cisalpina', 'sicilia', 'sardinia', 'africa']);
/** The emperors the game seats at Rome who never had the East in their gift. */
const WEST_ONLY = new Set(['constans', 'magnentius', 'valentinian', 'gratian', 'valentinian_ii', 'honorius', 'constantius_iii', 'johannes', 'valentinian_iii', 'petronius', 'avitus']);
/** Is the province in the gift of the emperor who rules Rome? Maxentius had Italy, Africa and the islands, and Gaul was
 *  Constantine's; Constantine had not the East until he beat Licinius (September 324). */
export function hisToGive(s: GameState, prov: string): boolean {
  if (!obeysRome(s, prov)) return false;
  const h = s.princepsId ? s.people[s.princepsId]?.hist : undefined;
  if (!h || s.year < 306) return true;
  if (h === 'maxentius' || h === 'maxentius_y') return MAXENTIAN.has(prov);
  const west = WEST_ONLY.has(h) || (h.startsWith('constantine') && s.year < 325 && !(s.year === 324 && s.month >= 8));
  return !west || !EASTERN.has(prov) || (s.year < 379 && s.year >= 314 && (prov === 'macedonia' || prov === 'dacia' || prov === 'moesia'));
}

/** A trade road or a venture whose land Rome no longer holds, and why it does not run; undefined while it does. The corn of
 *  Africa still came in some years by Gaiseric's leave, but no private man's cargo was sure of it. */
const TRADE_LAND: Record<string, string> = { grain_africa: 'africa', oil_africa: 'africa', tin: 'britannia', tin_britain: 'britannia', oil: 'hispania_ulterior', oil_spain: 'hispania_ulterior', amber: 'pannonia' };
export function tradeLost(s: GameState, id: string): string | undefined {
  const land = TRADE_LAND[id], by = land && s.year >= LATE_WEST ? westHolder(s, land) : undefined;
  return by === undefined ? undefined : by ? `${HOLDERS[by].name} have the other end of it` : 'nobody in Britain can say who would load the ship';
}
