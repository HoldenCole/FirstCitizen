// His name abroad (R517): what the world outside Rome made of a life, for the last screen. A Roman's fame was measured
// abroad as well as at home: the kings and cities that called him friend and patron, the peoples who feared him, the
// guest-friends whose tokens his house kept. The game already keeps all of it: the courts' regard (s.foreign), the people
// the house knows abroad (engine/iterVitae.ts friendsOf), the places his life took him (lifeOf), and the funerals the
// world mourned (engine/luctusGentium.ts, sflags.luctusMemo). This only reads them. Pure.
import type { GameState } from './types';
import { POWER_DEFS, atSeat, powerExists } from '../data/powers';
import { foreignView } from './foreignState';
import { friendAt, friendsOf, lifeOf } from './iterVitae';
import { shortName, yearLabel } from './util';

/** How warm or cold a court must be to be named on the last screen (the same 40 as the courts' mourning). */
export const FAMA = { felt: 40, honour: 3, hate: 2, friends: 4, places: 6, mourned: 3 };

const and = (xs: string[]): string => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');
const people = (id: string): string => POWER_DEFS[id]?.people ?? 'a people beyond the frontier';
/** A regard as the screens write it, with a true minus. */
const num = (v: number): string => (v < 0 ? `−${-v}` : `${v}`);
/** "Athens, Rhodes and 3 more places": the first `n` named, the rest counted. */
const some = (xs: string[], n: number, what: string): string => (xs.length > n + 1 ? `${xs.slice(0, n).join(', ')} and ${xs.length - n} more ${what}` : and(xs));

/** The lines of "His name abroad", in the order the screen shows them; empty for a life that never met the world. */
export function abroadLegacy(s: GameState): string[] {
  const out: string[] = [];
  // where his life took him: every place of his life but his birthplace, first visit first
  const life = lifeOf(s);
  const places = life.places.filter((p) => p.spans.some((x) => x.kind !== 'born')).sort((a, b) => a.first - b.first).map((p) => p.name);
  const uniq = [...new Set(places)];
  if (uniq.length) out.push(`His life took him to ${some(uniq, FAMA.places, 'places')}.`);
  // the courts at his death: the warm and the cold among those that still stand
  const stands = (id: string) => { const d = POWER_DEFS[id]; return !!d && powerExists(d, s.year) && !foreignView(s, id)?.gone; };
  const courts = Object.keys(s.foreign ?? {}).filter(stands).map((id) => [id, foreignView(s, id)?.you ?? 0] as [string, number]);
  const warm = courts.filter(([, v]) => v >= FAMA.felt).sort((a, b) => b[1] - a[1]).slice(0, FAMA.honour);
  const cold = courts.filter(([, v]) => v <= -FAMA.felt).sort((a, b) => a[1] - b[1]).slice(0, FAMA.hate);
  if (warm.length) out.push(`Held in honour at his death by ${and(warm.map(([id, v]) => `${people(id)} (regard ${num(v)})`))}.`);
  if (cold.length) out.push(`Hated by ${and(cold.map(([id, v]) => `${people(id)} (regard ${num(v)})`))}.`);
  // the people the house knows abroad: the living at their towns, the men under his roof in Rome
  const friends = friendsOf(s);
  const living = friends.filter((f) => friendAt(f, s.year) === 'abroad' && stands(f.power)).map((f) => `${f.name} ${atSeat(f.town)}`);
  if (living.length) out.push(`Friends of the house abroad: ${some(living, FAMA.friends, 'besides')}.`);
  const roof = friends.filter((f) => friendAt(f, s.year) === 'roof').map((f) => `${f.name} of ${people(f.power)}`);
  if (roof.length) out.push(`Under his roof in Rome: ${some(roof, FAMA.friends, 'besides')}.`);
  // the funerals the world mourned (engine/luctusGentium.ts), the newest last
  const mourned = (s.sflags.luctusMemo ?? '').split('|').filter(Boolean).map((e) => {
    const [pid, year, ids] = e.split('~');
    const p = s.people[pid];
    const who = (ids ?? '').split('+').filter((id) => !!POWER_DEFS[id]).map(people);
    return p && who.length ? `${and(who)} mourned ${shortName(p)} (${yearLabel(Number(year))})` : '';
  }).filter(Boolean).slice(-FAMA.mourned);
  if (mourned.length) out.push(`The world mourned his house: ${mourned.join('; ')}.`);
  return out;
}
