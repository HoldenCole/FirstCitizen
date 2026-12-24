// Conquest: how a commander makes war (R735). The other side weighs the same six orders (orders.ts) that you have; each man
// has a manner of his own that pulls the scales a little, and all of them learn from what you do most. The scripts that play
// your side for the tests think with the same head.
import { BY_GIFT, LINES, MANNERS, type Manner } from '../../data/conquest/manners';
import { rand } from '../rng';
import { sail, sailTo } from './fleet';
import { canDig, canForce, canJoin, canRaid, canSplit, canWatch, dig, force, hides, join, raid, raidGain, split, TIRED, watch, type Deed } from './orders';
import { chanceFor } from './proelium';
import { march, say, seaChance, take, type Buy } from './rules';
import type { Choice } from './foe';
import { bentDeed, wants as means } from './strategy';
import { armiesOf, armyAt, CAP, dice, held, near, often, other, placeOf, type Army, type Conquest, type Level, type Who } from './state';

export const mannerOf = (a: Army): Manner => MANNERS[a.chief.name]?.[0] ?? (a.chief.gift ? BY_GIFT[a.chief.gift] : 'bold');
/** The one line that is told of him. */
export const lineOf = (a: Army): string => { const m = MANNERS[a.chief.name]; return m?.[1] ?? LINES[mannerOf(a)].replace('#', a.chief.name.replace(/ the (Great|Frank)$/, '').split(' ').pop()!); };
/** ...and it rules only the other side: what your men do is for you to say, and the scripts that play for you are nobody in particular. */
const ways = (c: Conquest, a: Army): Manner | undefined => (a.side === c.me ? undefined : mannerOf(a));
/** How much more, or less, he asks of the odds. */
export const daring = (c: Conquest, a: Army): number => ({ shadow: 0.1, bold: -0.03, storm: -0.02, rock: 0.02 } as Partial<Record<Manner, number>>)[ways(c, a) ?? 'speed'] ?? 0;
/** An army of the other side that did not march has gone out of sight: it may lie anywhere near. Whoever has been caught once looks at the road first. */
export const unseen = (c: Conquest, side: Who): Army[] => armiesOf(c, other(side)).filter((a) => a.watch);
export function wary(c: Conquest, a: Army, to: string, lvl: Level): number {
  if (lvl === 'easy' || (lvl === 'even' && !often(c, other(a.side), 'sprung'))) return 0;
  return unseen(c, a.side).some((x) => near(c, x.at).some((n) => n.to === to && !n.sea)) ? 0.55 : 0;
}

export interface Scales { /** what it is worth to stay */ stay: number; S: number; seat: string; danger: (at: string) => number; threat: (at: string, me: Army | undefined) => number; value: (at: string) => number; /** where he thinks that an army of the other side will go */ guess: (e: Army) => string | undefined }
/** What else he could do, on the same scales as the marches. */
export function deeds(c: Conquest, a: Army, lvl: Level, h: Scales): Choice[] {
  const out: Choice[] = [], m = ways(c, a), side = a.side, easy = lvl === 'easy', roads = near(c, a.at).filter((n) => !n.sea), foes = roads.map((n) => armyAt(c, n.to, other(side))).filter((x): x is Army => !!x);
  const d0 = h.danger(a.at), T0 = h.threat(a.at, a), long = 0.3 * Math.min(6, a.sat ?? 0) * (a.at === h.seat ? 0.4 : 1);
  if (canDig(c, a) && T0 > 0.12) { a.dug = true; const d1 = h.danger(a.at), T1 = h.threat(a.at, a); delete a.dug; out.push({ deed: 'dig', v: h.stay - long + (d0 - d1) + (T0 - T1) * (a.at === h.seat ? 7 : placeOf(c, a.at).worth + 1) + (m === 'rock' || m === 'shadow' ? 0.7 : 0.1) }); }
  for (const n of roads) {
    if (canRaid(c, a, n.to)) { a.tired = true; const d1 = h.danger(a.at); delete a.tired; const free = c.towns[n.to].owner === 2; out.push({ deed: 'raid', to: n.to, v: h.stay + raidGain(c, n.to) * 0.42 + (free ? -1.6 : 0.25) - (d1 - d0) - TIRED + (m === 'raid' ? 0.9 : 0) }); }
    if (easy || !canWatch(c, a, n.to)) continue;
    const t = c.towns[n.to], own = t.owner === side, comes = near(c, n.to).map((x) => armyAt(c, x.to, other(side))).filter((x): x is Army => !!x);
    if (!comes.length) continue;
    const e = comes.find((x) => h.guess(x) === n.to) ?? comes.sort((x, y) => y.units.length - x.units.length)[0], sure = h.guess(e) === n.to ? 1 : 0.25, lair = hides(c, a, n.to), p = 1 - chanceFor(c, e, a, own ? Math.min(2, t.garr) : 0, n.to, 'field', [], lair ? ['ambush'] : []);
    // to cover a place is worth what might be lost there; to lie in wait, what might walk into it
    const v = own ? h.threat(n.to, undefined) * (n.to === h.seat ? 7 : placeOf(c, n.to).worth * 1.3 + 0.5) * (p - 0.15) * (0.3 + sure * 0.7) : (p - 0.4) * e.units.length * (lair ? 1.1 : 0.7) * sure;
    out.push({ deed: 'watch', to: n.to, v: h.stay - long - (d0 > 0 ? 0.4 : 0) + v * (often(c, side, 'watch') > 6 ? 0.7 : 1) + (m === 'snare' && lair ? 1.1 : 0) - 0.5 + (own && side !== c.me && often(c, c.me, 'raid') >= 3 ? 0.8 : 0) });
  }
  if (!easy) for (const n of near(c, a.at)) {
    if (a.units.length <= 3 && canJoin(c, a, n.to)) { const b = armyAt(c, n.to, side)!; if (a.units.length + b.units.length <= CAP) out.push({ deed: 'join', to: n.to, v: h.stay + 0.2 + d0 + (foes.length ? 1.4 : 0) - (a.at === h.seat ? 5 : 0) }); }
    if (a.units.length >= 6 && canSplit(c, a, n.to) && c.towns[n.to].owner !== side && !comesTo(c, n.to, side)) out.push({ deed: 'split', to: n.to, v: h.stay + h.value(n.to) * 1.5 + 1.1 - (foes.length ? 3 : 0) });
  }
  for (const x of out) if (x.deed) x.v += bentDeed(c, side, x.deed);
  return out;
}
const comesTo = (c: Conquest, at: string, side: Who): boolean => near(c, at).some((n) => !!armyAt(c, n.to, other(side)));
export function doDeed(c: Conquest, a: Army, d: Deed, to?: string): boolean {
  if (d === 'dig') return dig(c, a);
  if (d === 'force') return force(c, a);
  if (!to) return false;
  if (d === 'raid') return raid(c, a, to, say) > 0;
  if (d === 'watch') return watch(c, a, to);
  if (d === 'join') return join(c, a, to);
  return !!split(c, a, to, (b) => { b.from = b.at; b.at = to; if (c.towns[to].owner !== b.side) take(c, b.side, to); });
}
/** He has marched, and could go on: only for something that is worth the tired men. */
export function pushOn(c: Conquest, a: Army, choices: () => Choice[]): void {
  if (!canForce(c, a)) return;
  a.steps = 1; a.tired = true; const l = choices(), stay = l[0].v, best = l.filter((x) => x.to && !x.deed && c.towns[x.to].owner !== a.side).sort((x, y) => y.v - x.v)[0]; a.steps = 0; delete a.tired;
  if (best && best.v > stay + (ways(c, a) === 'speed' ? 1.4 : 2.6) && force(c, a)) march(c, a, best.to!);
}

/** What he wants for his silver beyond what anybody would: by his manner, and by what you do most. */
export function tastes(c: Conquest, side: Who, wants: { b: Buy; a?: Army; v: number }[]): void {
  const men = armiesOf(c, side).map((a) => ways(c, a)), he = other(side), much = (x: string, n: number): boolean => often(c, he, x) >= n;
  for (const w of wants) {
    const { b } = w;
    if (b.what === 'ships' && men.includes('ships')) w.v += 1.1;
    if (b.what === 'ships' && means(c, side, 'sea')) w.v += 1.2;
    if (b.what === 'strat' && b.strat === 'ambush' && men.includes('snare')) w.v += 0.6;
    if (b.what === 'strat' && b.strat === 'gate' && men.includes('storm')) w.v += 0.6;
    if (b.what === 'band' && b.kind === 'horse' && men.includes('raid')) w.v += 0.4;
  }
  if (side === c.me) return;
  if ((men.includes('ships') || much('searaid', 2) || much('sea', 2)) && c.ships[side] <= c.ships[he] + (men.includes('ships') ? 1 : 0) && held(c, side).some((k) => placeOf(c, k).port)) wants.push({ b: { what: 'ships' }, v: men.includes('ships') ? 2.5 : 2.1 });
  if (much('siege', 3) || men.includes('rock')) for (const k of held(c, side)) if (placeOf(c, k).rank !== 'open' && c.towns[k].garr <= 2 && near(c, k).some((n) => armyAt(c, n.to, he))) wants.push({ b: { what: 'walls', at: k }, v: 2.2 });
}
/** What you do most, he has an answer for: told once each, when he begins to use it. */
const LEARNT: [string, number, string][] = [['sprung', 1, 'His scouts go before him from now on'], ['siege', 3, 'He sends more men to his walls'], ['searaid', 2, 'He lays down new keels'], ['raid', 3, 'He leaves men to watch his fields']];
export function learns(c: Conquest): void {
  if (c.level === 'easy') return;
  for (const [what, n, text] of LEARNT) if (often(c, c.me, what) >= n && !c.heard?.includes(`~${what}`)) { (c.heard ??= []).push(`~${what}`); say(c, { at: held(c, other(c.me))[0], by: other(c.me), kind: 'word', text, good: false }); return; }
}
/** What he does with his ships, once in a turn. */
export function fleetTurn(c: Conquest, side: Who, lvl: Level): void {
  if (lvl === 'easy' && c.turn % 2) return;
  const ports = Object.keys(c.towns).map((k) => ({ k, way: sailTo(c, side, k) })).filter((x) => x.way && c.towns[x.k].owner !== 2); if (!ports.length) return;
  const keen = armiesOf(c, side).some((a) => ways(c, a) === 'ships') || means(c, side, 'sea'), p = seaChance(c, side), best = ports.sort((x, y) => placeOf(c, y.k).worth - placeOf(c, x.k).worth || Number(x.k > y.k) - 0.5)[0], guards = armiesOf(c, other(side)).some((a) => near(c, a.at).some((n) => n.sea && c.towns[n.to].owner === side && !armyAt(c, n.to)));
  if (best.way === 'raid' ? rand(dice(c)) < (guards && !keen ? 0.35 : 0.75) : p >= (keen ? 0.38 : 0.49) && c.ships[side] >= 2 && rand(dice(c)) < (keen ? 0.6 : 0.3)) sail(c, side, best.k, say);
}

