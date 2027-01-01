// Conquest: from two armies on a map to a battle and back again (R731). What each kind of men is worth on the field, the
// chance the staff give it, the field itself (engine/acies.ts), the general's hour in the front rank (engine/ordo.ts), and
// what the day leaves of either army. A siege and a sea fight have modules of their own (R732): `seam.ts` is where they go.
import { TWISTS } from './twists';
import { newAcies, planFoe, wiseOrders, takeTurn, type Acies, type Land, type Setup, type Style } from '../acies';
import { newOrdo, type Ordo } from '../ordo';
import { clamp, rand } from '../rng';
import type { FoeLook } from '../stage';
import type { Kind } from '../../data/conquest';
import { bearing, sally } from './orders';
import { plainWits } from './wits';
import { dawn, show } from '../mens';
import { underSky } from './caelum';
import { dress } from './line';
import { clearer, skilled, taughtLean } from './usus';
import { PER } from '../usus';
import { dice, has, other, placeOf, sideOf, wintry, type Army, type Conquest, type Fight, type FightKind, type Strat, type Unit, type Who } from './state';

/** what a band is worth in the line, and what it costs */
export const WORTH: Record<Kind, number> = { foot: 1, guard: 1.35, horse: 1, light: 0.45, beasts: 0.5 };
export const COST: Record<Kind, number> = { foot: 3, guard: 5, horse: 4, light: 2, beasts: 5 };
/** what each battle won, up to two, adds to a band */
export const OLD = 0.13;
export const power = (u: Unit): number => WORTH[u.k] * (u.men / 100) * (1 + OLD * Math.min(2, u.vet));
const SLOPE = 0.105;
export interface Force { mid: number; wing: number; volleys: number; tusks: number; reserve: boolean }
/** What stands in the line on one side: the foot in the middle, the horse on the ends, and the rest. */
export function force(a: Army | undefined, garr: number, kind: FightKind, /** the other comes to it */ stands = false): Force {
  const units = a?.units ?? [], sum = (f: (u: Unit) => boolean) => units.filter(f).reduce((n, u) => n + power(u), 0);
  let foot = sum((u) => u.k === 'foot' || u.k === 'guard') * (a && has(a, 'foot') ? 1.12 : 1) + garr * 0.85, horse = sum((u) => u.k === 'horse') * (a && has(a, 'horse') ? 1.3 : 1);
  const light = units.filter((u) => u.k === 'light').length, tusks = units.filter((u) => u.k === 'beasts').length;
  foot += sum((u) => u.k === 'light' || u.k === 'beasts') * 0.6;
  if (kind === 'siege') { foot += horse * 0.5; horse = foot / 2.4; } // nobody rides at a wall
  const tired = (1 - 0.07 * Math.min(4, a?.hungry ?? 0)) * bearing(a, stands);
  return { mid: Math.pow(Math.max(foot, 0.4) / 4, 0.36) * tired, wing: Math.pow(Math.max(horse, 0.3) / 1.5, 0.24) * tired, volleys: Math.min(3, light), tusks: kind === 'siege' ? 0 : Math.min(2, tusks), reserve: foot >= 2.6 };
}
const might = (f: Force): number => 0.68 * Math.log(f.mid) + 0.32 * Math.log(f.wing) + 0.03 * f.volleys + 0.04 * f.tusks + (f.reserve ? 0.03 : 0);
/** A capital has more gates than one (R765): the one that was paid for is worth half the wall there, nobody is off it, and ladders are still needed. Rome fell to four silver on the seventh turn. */
export const manyGates = (c: Conquest, at: string): boolean => placeOf(c, at).rank === 'seat';
/** What walls add to those who stand on them. */
const wallsOf = (c: Conquest, at: string, by: Army | undefined, gate: boolean): number => (TWISTS[c.war]?.wall?.(c, at) ?? 0) + (gate && !manyGates(c, at) ? 0 : (manyGates(c, at) ? gate ? 0.12 : 0.24 : 0.13) * (by && has(by, 'walls') ? 0.4 : 1));
const EDGE: Record<Strat, number> = { ambush: 0.09, omen: 0.05, fresh: 0.05, night: 0, gate: 0.05 };

/** On Hard his generals read you, and the best player wins fewer days by hand. The map says so, and who settles it rolls the same (R743):
 *  nobody is better off for not playing. In log odds, for the one who comes on; people of neither side are nobody's pupils. */
export const SHARP = { land: 0.3, sea: 0.07 };
const sharpness = (c: Conquest, a: Army | undefined, foe: Army | undefined, at: string): number => (c.level !== 'hard' || !a ? 0 : a.side === c.me ? -SHARP.land : (foe ? foe.side : c.towns[at].owner) === c.me ? SHARP.land : 0);

/** What speaks for the one who comes on, `a`, against an army or a garrison, as one sum: nothing is even, and more is better. The
 *  "why" of a chance (why.ts) takes this same sum apart. `bare`: as if there were no wall. */
export function leanFor(c: Conquest, a: Army | undefined, foe: Army | undefined, garr: number, at: string, kind: FightKind, used: readonly Strat[] = [], hisUsed: readonly Strat[] = [], garrA = 0, bare = false, /** the lines, and help on the road (line.ts) */ more = 0, /** with what the level makes of him */ sharp = true): number {
  const gate = used.includes('gate'), m = might(force(a, garrA, kind)), f = might(force(foe, Math.max(0, garr - (gate && !manyGates(c, at) ? 1 : 0)), kind, true));
  const e = used.reduce((n, s) => n + EDGE[s], 0) - hisUsed.reduce((n, s) => n + EDGE[s], 0) + more;
  return (m - f + e - (kind === 'siege' && !bare ? wallsOf(c, at, a, gate) : 0)) / SLOPE + (sharp ? sharpness(c, a, foe, at) + taughtLean(c, a, foe, at) : 0);
}
/** The chance of the one who comes on, `a`, against an army or a garrison. */
export function chanceFor(c: Conquest, a: Army | undefined, foe: Army | undefined, garr: number, at: string, kind: FightKind, used: readonly Strat[] = [], hisUsed: readonly Strat[] = [], garrA = 0, /** the lines, and help on the road (line.ts) */ more = 0): number {
  return clamp(1 / (1 + Math.exp(-leanFor(c, a, foe, garr, at, kind, used, hisUsed, garrA, false, more))), 0.03, 0.97);
}
/** What can be used of the trick in hand, in a fight of this kind. */
export const usable = (s: Strat | undefined, kind: FightKind, attack: boolean): boolean => !!s && (s === 'fresh' || s === 'omen' || (s === 'ambush' && kind === 'field') || (s === 'gate' && kind === 'siege' && attack));

const LANDS: Partial<Record<FightKind, Land[]>> = { siege: ['crag', 'rise', 'crag', 'rise', 'crag'], sea: ['ford', 'ford', 'ford', 'ford', 'ford'] };
/** The men of the place, or of the other side. */
export function foeOf(c: Conquest, f: Fight): { look: FoeLook; style: Style } {
  const p = placeOf(c, f.at), own = c.towns[f.at].owner;
  if (f.foe === undefined && own === 2 && p.look && p.style) return { look: p.look, style: f.kind === 'siege' ? 'romans' : p.style };
  const s = sideOf(c, other(c.me)); return { look: s.look, style: f.foe === undefined || f.kind === 'siege' ? 'romans' : s.style };
}
export const garrisonMen = (n: number): Unit[] => Array.from({ length: n }, () => ({ k: 'foot' as const, men: 85, vet: 0 }));

/** Whom an ambush finds at rest, and who has seen it and stands ready (R765). All of them rested, always: so both ends were pressed on the first turn without a look, and the day was won. */
const surprised = (s: Conquest | ReturnType<typeof dice>, a: Acies): Acies['plan'] => a.plan.map(() => ({ act: rand(s as never) < 0.6 ? 'rest' as const : 'stand' as const }));
/** The field, set out from the two armies. The scales are those of the life's own battles: what the army is worth is in its bodies. */
export function setField(c: Conquest, f: Fight): Acies {
  const s = dice(c), p = placeOf(c, f.at), me = c.armies.find((a) => a.id === f.mine), him = c.armies.find((a) => a.id === f.foe), st = foeOf(c, f), garrMe = me ? (f.attack && him ? sally(c, c.me, f.at) : 0) : c.towns[f.at].garr, garrHim = !f.attack && me ? sally(c, other(c.me), f.at) : 0;
  const m = force(me, garrMe, f.kind, !f.attack), h = force(him, (f.garr ?? 0) + garrHim, f.kind, f.attack), wall = f.kind === 'siege' ? Math.exp((f.attack ? 1 : -1) * wallsOf(c, f.at, f.attack ? me : him, (f.attack ? f.used : f.hisUsed).includes('gate'))) : 1;
  const winter = wintry(c);
  const setup: Setup = { p: 0.5, style: st.style, ground: p.ground, ...(LANDS[f.kind] ? { lands: LANDS[f.kind] } : {}), eye: true, voice: me ? (me.chief.general ? 13 : 9) + (has(me, 'voice') ? 5 : 0) : 7, ...(winter || (p.dry && f.kind === 'field') ? { hard: true } : {}), ...(h.tusks ? { beasts: true } : {}), mind: plainWits(c, f) };
  const a = newAcies(s, setup), norm = Math.sqrt(m.mid * h.mid);
  const full = (x: Army | undefined, k: (u: Unit) => boolean): number => { const l = x?.units.filter(k) ?? []; return l.length ? l.reduce((n, u) => n + u.men, 0) / l.length : 78; };
  const foot = (u: Unit) => u.k === 'foot' || u.k === 'guard' || u.k === 'light', ride = (u: Unit) => u.k === 'horse';
  a.mine.forEach((b, i) => { const w = i === 0 || i === 4; b.q *= (w ? m.wing : m.mid) / norm; if (f.kind !== 'field' && w) delete b.horse; b.str = clamp(62 + 0.38 * full(me, w && f.kind === 'field' ? ride : foot), 60, 100); });
  a.foe.forEach((b, i) => { const w = i === 0 || i === 4; b.q *= wall * (w ? h.wing : h.mid) / norm; if (w) { if (f.kind !== 'field') delete b.horse; } b.str = clamp(62 + 0.38 * full(him, w && f.kind === 'field' ? ride : foot), 60, 100); });
  // what is made up for by the men in it is not told twice
  for (const b of [...a.mine, ...a.foe]) b.q *= 1 / (0.45 + 0.55 * b.str / 100);
  if (f.kind === 'field') a.sweep = true;
  a.reserve = m.reserve; a.foeReserve = h.reserve && a.foeReserve;
  if (m.volleys) a.volleys = m.volleys; if (m.tusks) a.tusks = m.tusks; if (h.volleys && !['riders', 'mailed'].includes(a.style)) a.shots = h.volleys; else if (!['riders', 'mailed'].includes(a.style)) delete a.shots; // he has slingers, or none
  const shake = (l: Acies['foe'], tired: number, nerve: number) => l.forEach((b) => { b.tired += tired; b.nerve = clamp(b.nerve + nerve, 20, 100); });
  if (f.used.includes('ambush')) { shake(a.foe, 26, -12); a.plan = surprised(s, a); } if (f.hisUsed.includes('ambush')) shake(a.mine, 26, -12);
  if (f.used.includes('omen')) shake(a.mine, 0, 14); if (f.hisUsed.includes('omen')) shake(a.foe, 0, 14);
  if (f.used.includes('fresh')) { if (a.reserve) a.spare = true; else a.reserve = true; } if (f.hisUsed.includes('fresh')) { if (a.foeReserve) shake(a.foe, 0, 8); a.foeReserve = true; }
  if (f.line) dress(c, f, a);
  underSky(c, f, a);
  if (f.line || !a.shots) { dawn(s, a, plainWits(c, f)); planFoe(s, a); }
  if (f.used.includes('ambush')) { a.plan = surprised(s, a); show(s, a, a.mind!); }
  return a;
}

/** The names of the men beside him, of his own people. */
export const RANK: Record<string, string[]> = {
  romans: ['Titus', 'Vibius', 'Gnaeus', 'Rufus', 'Bassus', 'Marcus', 'Quintus', 'Sextus'], punic: ['Gisco', 'Bostar', 'Adherbal', 'Hamilco', 'Mutto', 'Carthalo'], tribes: ['Cotus', 'Litaviccus', 'Brennus', 'Senorix', 'Tasgetius', 'Drappes'],
  slaves: ['Syrus', 'Geta', 'Davus', 'Thrax', 'Dama', 'Phrygius'], dacians: ['Scorilo', 'Natopor', 'Dada', 'Mucapor', 'Bricco'],
  pikes: ['Nikias', 'Dromon', 'Pharnakes', 'Kleon', 'Asander', 'Tibios'], mailed: ['Malku', 'Yarhai', 'Hairan', 'Taimu', 'Bonne', 'Moqimu'],
};
/** Who leads when no man of note is left to lead: an officer has a name all the same (R769: "a legate" beat Hannibal twice, and nobody knew who that was). */
const LEGATES = ['Vibius Rullus', 'Titus Labeo', 'Sextus Bassus', 'Gaius Varenus', 'Quintus Matho', 'Manius Tappo', 'Decimus Sura', 'Spurius Naso'];
export function officer(look: string, seed: number, taken: readonly string[], or: string): string { const l = look === 'romans' ? LEGATES : RANK[look]; if (!l) return or; const i = (seed >>> 0) % l.length; return [...l.slice(i), ...l.slice(0, i)].find((n) => !taken.includes(n)) ?? or; }
export const standIn = (c: Conquest, side: Who): string => { const s = sideOf(c, side); return officer(s.look, c.seed + side, c.armies.map((a) => a.chief.name), s.minor ?? 'A legate'); };
/** Once in a battle he may go down into the line himself: the same fight that a soldier has, and the part of the line where he stands takes its end from him. */
export const canGoDown = (c: Conquest, f: Fight): boolean => { const me = c.armies.find((a) => a.id === f.mine); return !!f.a && !f.a.over && !!me && f.lane === undefined && !f.o && me.chief.health >= 40 && !f.a.busy; };
export function goDown(c: Conquest, f: Fight, lane: number): Ordo | undefined {
  const me = c.armies.find((a) => a.id === f.mine); if (!f.a || !me || !canGoDown(c, f) || !f.a.mine[lane]?.up || !f.a.foe[lane]?.up) return undefined;
  const s = dice(c), l = RANK[sideOf(c, c.me).look] ?? RANK.romans, i = Math.floor(rand(s) * l.length), names = [...l.slice(i), ...l.slice(0, i)];
  f.lane = lane; f.a.busy = true; f.a.lead = lane; f.a.rode++;
  f.o = newOrdo(s, { clear: clearer(c), sword: (me.chief.general ? 0.6 : 0.54) + skilled(c) * PER.odds, pull: 0.5, lead: 0.5, health: me.chief.health, tide: clamp((f.a.mine[lane].nerve - f.a.foe[lane].nerve) / 60, -1, 1), names, aim: 'break', eyes: true, wall: f.kind === 'siege' && f.attack });
  return f.o;
}
/** What his hour in the line has done to it, in points of heart: to theirs, and to his own. */
export function worthOfLine(o: Ordo): { foe: number; mine: number } {
  if (o.over === 'dead') return { foe: 0, mine: -22 };
  return { foe: Math.max(0, 8 + o.line * 9 + o.kills * 3 + (o.took ? 14 : 0) + (o.over === 'broke' ? 10 : 0)), mine: o.over === 'driven' ? -12 : clamp(8 + o.line * 5 + (o.standard === 'mine' ? 8 : 0) - (o.left0 ? 6 : 0), -12, 26) };
}
/** He is back on his horse, or on a shield. */
export function comeUp(c: Conquest, f: Fight): void {
  const o = f.o, a = f.a, lane = f.lane, me = c.armies.find((x) => x.id === f.mine); if (!o?.over || !a || lane === undefined || !me) return;
  const w = worthOfLine(o), t = a.foe[lane], b = a.mine[lane];
  t.nerve = clamp(t.nerve - w.foe, 1, 100); t.str = clamp(t.str - w.foe * 0.4, 25, 110); b.nerve = clamp(b.nerve + w.mine, 1, 100);
  me.chief.health = Math.max(0, me.chief.health - o.hurt);
  if (o.over === 'dead') { me.chief.health = 0; a.lead = -1; for (const x of a.mine) if (x.up) x.nerve = clamp(x.nerve - 10, 1, 100); } else a.lead = -1; // on his horse again he sees the whole line, and has both his orders
  if (o.over === 'broke' || o.line >= 2) c.tally.line++;
  delete f.o;
}

/** What a day has cost each part of an army: shares from 0 to 1. */
export interface Cost { mid: number; wing: number }
export function costOfField(a: Acies): { mine: Cost; foe: Cost } {
  const of = (l: Acies['mine']): Cost => { const loss = (b: Acies['mine'][number]) => (b.up ? clamp(1 - b.str / 96, 0, 1) : 0.8), avg = (x: number[]) => x.reduce((n, i) => n + loss(l[i]), 0) / x.length; return { mid: avg([1, 2, 3]), wing: avg([0, 4]) }; };
  return { mine: of(a.mine), foe: of(a.foe) };
}
/** The day as the staff would settle it: the same odds, and the losses that go with them. */
export function rollDay(c: Conquest, p: number): { won: boolean; mine: Cost; foe: Cost } {
  const s = dice(c), won = rand(s) < p, near = 1 - Math.abs(p - 0.5) * 1.4, w = () => 0.14 + near * 0.26 + rand(s) * 0.12, l = () => 0.52 + rand(s) * 0.24;
  return { won, mine: won ? { mid: w(), wing: w() } : { mid: l(), wing: l() }, foe: won ? { mid: l(), wing: l() } : { mid: w(), wing: w() } };
}
/** The men who do not come back. Half of those out of the line at dusk are in it again within the month. */
export function bleed(a: Army, x: Cost, lost: boolean): number {
  const before = a.units.length;
  for (const u of a.units) { const k = u.k === 'horse' ? x.wing : u.k === 'light' || u.k === 'beasts' ? (lost ? 0.5 : 0.2) * (x.mid + x.wing) : x.mid; u.men = Math.round(u.men * (1 - k * 0.5) * (lost ? 0.86 : 1)); if (!lost && u.vet < 2) u.vet++; }
  a.units = a.units.filter((u) => u.men >= 30);
  return before - a.units.length;
}
/** For the scripts, and for a day that nobody watches: a battle fought by a sound general. */
export function fightWell(c: Conquest, f: Fight): void { f.a ??= setField(c, f); const s = dice(c); while (!f.a.over) takeTurn(s, f.a, wiseOrders(f.a)); }
export type { Who };
