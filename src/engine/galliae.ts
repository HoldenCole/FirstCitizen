// Provinces that obey another master (R545d): the Gallic emperors from Postumus to Tetricus, and Zenobia's East. The one
// place that says whose a province is this month; the governors (provstate.ts), the lots and posts, the treasury and the
// map read it. The game keeps one emperor of its own, the one Rome obeys; these are only names in another man's provinces.
//
// Pure: no dice, and no imports of event-registering modules (provstate.ts imports it).
import { APART, GALLIC, type Apart } from '../data/imperium';
import { PROVINCES, isRomanIn } from '../data/world';
import { ownerOf, type MapRegion } from '../data/mapRegions';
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
/** Rome's to give, tax and visit: Roman land that obeys Rome, or land Rome is at war for this month. */
export const obeysRome = (s: GameState, prov: string): boolean => (!apart(s, prov) && !lostForGood(s, prov)) || s.world.wars.some((w) => w.province === prov);
/** The provinces behind a breach now, as a key for caches. */
export const apartKey = (s: GameState): string => ((s.year < 260 || s.year > 274) && !LOST_WEST.some((p) => lostForGood(s, p)) ? '' : Object.keys(PROVINCES).filter((p) => !obeysRome(s, p)).join());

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
  const o = ownerOf(r, year);
  if (o !== 'galliae' || year !== s.year) return s.flags.tl_rising_postumus === undefined && o === 'galliae' ? 'rome' : o;
  return apart(s, WITH[r.id] ?? r.id) === 'galliae' ? o : 'rome';
}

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
