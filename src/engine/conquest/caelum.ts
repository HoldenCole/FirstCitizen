// The weather of a day in the field (R804). Every open battle of a war was fought in the same clear air, whatever the season. It hangs
// on the war, the place and the turn, and not on the dice: to look twice changes nothing, and the morning that was seen is the one
// that is fought in. What it does it does to both sides, and the staff's number is made for the day as it is (rules.ts openFight).
import { FIRST } from '../../data/conquest';
import type { Acies } from '../acies';
import { green, greenAt, placeOf, seasonAt, wintry, type Conquest, type Fight } from './state';

export type Sky = 'rain' | 'mist' | 'heat';
/** out of a hundred days in the open, in a country that is not a desert */
const DAYS: Record<string, Record<Sky, number>> = { Spring: { rain: 18, mist: 10, heat: 0 }, Summer: { rain: 6, mist: 3, heat: 20 }, Autumn: { rain: 16, mist: 18, heat: 0 }, Winter: { rain: 0, mist: 12, heat: 0 } };
/** the turn on which the mist is gone */
export const LIFTS = 4;
export const SKY_SAY: Record<Sky, string> = { rain: 'It rains: arrows and slings do half', mist: `Mist hides part of their line until turn ${LIFTS}`, heat: 'It is hot: whoever goes forward tires sooner' };
export function skyOf(c: Conquest, f: Fight): Sky | undefined {
  if (f.kind !== 'field' || f.night || c.two || c.war === FIRST.id || (green(c) && f.at === greenAt(c)) || placeOf(c, f.at).dry) return undefined;
  let h = (c.seed ^ (c.turn * 15485863) ^ [...f.at].reduce((n, x) => (n * 31 + x.charCodeAt(0)) >>> 0, 7)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0;
  let r = h % 100; for (const [k, n] of Object.entries(DAYS[wintry(c) ? 'Winter' : seasonAt(c)] ?? {}) as [Sky, number][]) { r -= n; if (r < 0) return k; } return undefined;
}
export function underSky(c: Conquest, f: Fight, a: Acies): void { const w = skyOf(c, f); if (w === 'rain') a.wet = true; else if (w === 'heat') a.heat = true; else if (w === 'mist') { a.blind = true; a.mist = LIFTS; } }
