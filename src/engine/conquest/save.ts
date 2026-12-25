// Conquest: a war written down and read again (R731), and what is remembered of the wars that were won. The text is its own:
// it is never mistaken for a life, nor a life for it.
import { warOf, WARS, type WarId } from '../../data/conquest';
import { type Conquest, type Level, type Who } from './state';
import './factum'; // a war that was made is read from its name
import { LONGEST, sane } from './factumWard';
import { overnight } from './after';
import { bodyOf } from './duxWar';

export const CODE = 'CONQUEST1:';
export const pack = (c: Conquest): string => CODE + btoa(unescape(encodeURIComponent(JSON.stringify(c))));
/** `eve`: the evening of a battle is still to be answered, and stays so (his own war, opened again: R773); elsewhere nobody is there to answer it. */
export function unpack(t: string, eve = false): Conquest | undefined {
  try {
    if (t.length > LONGEST) return undefined;
    const x = t.trim(), raw = x.startsWith(CODE) ? decodeURIComponent(escape(atob(x.slice(CODE.length)))) : x, c = JSON.parse(raw) as Conquest, w = warOf(c.war);
    if (c.v !== 1 || !w || !Array.isArray(c.armies) || !Array.isArray(c.news) || typeof c.rng !== 'number' || Object.keys(w.places).some((k) => !c.towns?.[k]) || c.armies.some((a) => !w.places[a.at]) || !sane(c, w)) return undefined;
    bodyOf(c); if (!eve) overnight(c); return c;
  } catch { return undefined; }
}
/** What stays on the first page of a war that was won: in how many turns, for how many bands, and how. */
export interface Laurel { war: WarId; me: Who; level: Level; turns: number; bands: number; /** battles lost in it, since R765 */ lost?: number }
export type Praise = 'swift' | 'sparing' | 'weaker';
export const SWIFT = 8, SPARING = 4;
export const laurelOf = (c: Conquest): Laurel => ({ war: c.war, me: c.me, level: c.level, turns: c.tally.turns, bands: c.tally.bands, ...(c.tally.lost ? { lost: c.tally.lost } : {}) });
export const praises = (l: Laurel): Praise[] => [...(l.turns <= SWIFT ? ['swift' as const] : []), /* a man who loses battle after battle is not careful, though no band of his was wiped out */ ...(l.bands <= SPARING && (l.lost ?? 0) <= 1 ? ['sparing' as const] : []), ...(WARS.find((w) => w.id === l.war)?.weaker === l.me ? ['weaker' as const] : [])];
const RANK: Level[] = ['easy', 'even', 'hard'];
/** The best of one side in one war: the harder level first, then the fewer turns. */
export const best = (all: readonly Laurel[], war: WarId, me: Who): Laurel | undefined => all.filter((l) => l.war === war && l.me === me).sort((a, b) => RANK.indexOf(b.level) - RANK.indexOf(a.level) || a.turns - b.turns)[0];

