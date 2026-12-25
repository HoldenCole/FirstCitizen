// Conquest (R740): the player's own commander in a war (dux.ts is the man and his house). He rides beside the great man, or leads
// an army, and wherever he is, it is he who goes down into the front rank; his body goes with him from army to army; what
// he does is kept in mind for the evening after the war. Without `c.dux` nothing here does anything: the hooks of the other
// files (rules.ts, rank.ts, first.ts, ask.ts) come through here, a line each.
import type { Gift, Kind, WarId } from '../../data/conquest';
import type { Ordo } from '../ordo';
import { clamp, rand } from '../rng';
import type { Role, ScarId } from './dux';
import type { Way } from './duxWays';
import type { Result } from './rules';
import { armiesOf, armyAt, CAP, dice, held, leads, near, other, placeOf, sideOf, steps, wintry, type Army, type Conquest, type Fight, type Leader, type News, type Unit, type Who } from './state';

/** An officer of the other side whom he knows, or will know. */
export interface Rival { name: string; gift: Gift; /** how they parted, where, and who it was: he himself, his father, a forefather */ was?: { how: 'fled' | 'beat' | 'freed' | 'kept' | 'served'; at: string; him: 'self' | 'son' | 'blood'; me: 'self' | 'father' | 'blood' | 'chief' }; /** he looks for him */ hunts?: true; real?: true; /** war after war: the same man each time, and his face (R776) */ face?: [number, number]; people?: string; born?: number }
export interface DuxIn {
  /** the house (its seed), and the man */ house: number; name: string; gift: Gift; face: [number, number]; people: string; born: number; role: Role;
  /** the body that he has while he leads no army: a legate's */ body: Leader; ways: Way[]; scars: ScarId[];
  /** the turn of his last order (duxWays.ts); he has sworn to stay in this battle */ gave?: number; sworn?: true;
  took: string[]; fought: { at: string; won: boolean; /** at sea, or up a wall */ k?: 'sea' | 'wall' }[]; downs: number; won: number; lost: number; starved: number; stood: number; hungry?: number; duels?: number; gates?: number; /** where he was hurt so that it stays */ hurts: string[];
  rival?: Rival; /** whom he has met on the other side, and how they parted */ met?: { name: string; gift: Gift; how: 'fled' | 'beat'; at: string }[]; /** those who were given back for silver */ freed?: string[];
  /** a promise to the great man: that place, until that turn; and what he thinks of him */ vow?: { at: string; until: number }; favour: number;
  /** a grown son: he may come, and can fall */ son?: { name: string; gift: Gift; born: number; here?: true; fell?: string };
  /** kept for the house */ silver: number; /** places of his earlier wars, for those who remember them */ past?: string[];
  /** what was asked in his last war */ had?: string[];
  fell?: { at: string; turn: number }; /** the terms on which he goes (duxRoad.ts) */ terms?: string; road?: true;
}

/** The army that he is with, as its chief or beside its chief. */
export const duxArmy = (c: Conquest): Army | undefined => { const d = c.dux; return !d || d.fell ? undefined : c.armies.find((a) => a.side === c.me && (a.chief.name === d.name || a.aide?.name === d.name)); };
/** His body, wherever he is: his army's, or his own beside another man's. */
export function bodyOf(c: Conquest): Leader | undefined {
  const d = c.dux; if (!d || d.fell) return undefined; const a = duxArmy(c);
  if (a?.chief.name !== d.name) return d.body;
  // he has just been given men of his own, and brings his wounds with him
  if (a.chief !== d.body) { if (d.body.health < a.chief.health) a.chief.health = d.body.health; if (d.body.knows) a.chief.knows = [...new Set([...d.body.knows, ...(a.chief.knows ?? [])])]; d.body = a.chief; }
  return a.chief;
}
export const isDux = (c: Conquest, name: string | undefined): boolean => !!c.dux && !c.dux.fell && c.dux.name === name;
export const inFight = (c: Conquest, f: Fight): boolean => { const a = duxArmy(c); return !!a && a.id === f.mine; };
/** For rank.ts: who goes down into the line from this army. Where he rides beside another man, it is he and not the other. */
export function whoStands(c: Conquest, a: Army | undefined): Army | undefined { if (!a || !c.dux || a !== duxArmy(c)) return a; const b = bodyOf(c)!; return a.chief === b ? a : { ...a, chief: b }; }
/** ...and what an old wound takes from him there. */
export function stiff(c: Conquest, f: Fight): Ordo | undefined { const o = f.o; if (o && c.dux && inFight(c, f)) { c.dux.downs++; if (c.dux.scars.includes('hand')) o.sword = clamp(o.sword - 0.05, 0.3, 1); } return o; }
/** An old wound can keep him out of it. */
export const unfit = (c: Conquest, f: Fight): boolean => !!c.dux && inFight(c, f) && ((c.dux.scars.includes('leg') && f.kind !== 'field') || (c.dux.scars.includes('eye') && (f.downs ?? 0) >= 1));

const say = (c: Conquest, n: News): void => { c.news.push(n); if (c.news.length > 24) c.news.shift(); };
export function hurtHim(c: Conquest, n: number, at: string): void { const b = bodyOf(c); if (!b) return; const was = b.health; b.health = Math.max(5, b.health - n); if (was - b.health >= 25) c.dux!.hurts.push(placeOf(c, at).name); }

/** For rules.ts take(): a place has fallen to the army that he is with. */
export function duxTook(c: Conquest, side: Who, at: string): void {
  const d = c.dux; if (!d || side !== c.me || duxArmy(c)?.at !== at) return;
  const n = placeOf(c, at).name; if (!d.took.includes(n)) d.took.push(n);
  if (c.news.slice(-2).some((x) => x.kind === 'starve' && x.at === at)) d.starved++;
  if (d.vow?.at === at) { d.favour++; delete d.vow; say(c, { at, by: c.me, kind: 'word', text: `${d.name} has kept his promise at ${n}`, good: true }); }
}
/** Without an army, and free: he can be sent for like any officer, before the others. */
export const duxFree = (c: Conquest, side: Who): { name: string; gift: Gift } | undefined => { const d = c.dux; return d && !d.fell && side === c.me && !duxArmy(c) && !c.held?.some((x) => x.name === d.name) ? { name: d.name, gift: d.gift } : undefined; };

/** For rules.ts finish(), when the day is counted: his own part of it. `h0` is his health on the eve. */
export function duxAfter(c: Conquest, f: Fight, r: Result, me: Army | undefined, foe: Army | undefined): void {
  const d = c.dux; if (!d || d.fell) return; const p = placeOf(c, f.at).name, there = !!me && (me.chief.name === d.name || me.aide?.name === d.name || r.fell === d.name); if (!there) return;
  d.fought.push({ at: f.at, won: r.won, ...(f.kind === 'sea' ? { k: 'sea' as const } : f.kind === 'siege' && f.attack ? { k: 'wall' as const } : {}) }); if (r.won) d.won++; else d.lost++; if (!f.attack) d.stood++; if ((me!.hungry ?? 0) > 0) d.hungry = (d.hungry ?? 0) + 1;
  if (foe && (r.kind === 'field' || r.kind === 'siege')) { const l = (d.met ??= []), x = l.find((q) => q.name === foe.chief.name), how = r.won ? 'fled' as const : 'beat' as const; if (foe.chief.gift) { if (x) { x.how = how; x.at = p; } else l.push({ name: foe.chief.name, gift: foe.chief.gift, how, at: p }); } }
  // his son is beside him in the line
  if (d.son?.here && !d.son.fell && !r.won && r.fell !== d.name && me!.aide?.name === d.son.name && rand(dice(c)) < SON) { d.son.fell = p; delete me!.aide; say(c, { at: f.at, by: other(c.me), kind: 'name', text: `${d.son.name}, his son, is among the dead`, good: false }); }
  const dead = (): void => { d.fell = { at: f.at, turn: c.turn }; delete d.sworn; say(c, { at: f.at, by: other(c.me), kind: 'name', text: `${d.name} is dead, and the war goes on without him`, good: false }); };
  if (r.fell === d.name) { dead(); return; }
  const b = bodyOf(c)!;
  if (d.sworn && !r.won) { b.health = Math.max(0, b.health - 40); if (b.health > 0) d.hurts.push(p); } delete d.sworn;
  if (b.health <= 0) { r.fell = d.name; dead(); if (me!.aide?.name === d.name) delete me!.aide; else me!.chief = me!.aide ? leads(me!.aide) : { name: 'A tribune', health: 100 }; if (me!.chief.name === me!.aide?.name) delete me!.aide; }
}
export const SON = 0.2;
/** For rank.ts, when he comes out of the line: a wound that will stay. */
export function duxOut(c: Conquest, f: Fight, hurt: number): void { const d = c.dux; if (d && !d.fell && inFight(c, f) && hurt >= 25 && bodyOf(c)!.health > 0) d.hurts.push(placeOf(c, f.at).name); }
/** For rules.ts wake(): he heals as other men do; a promise falls due. */
export function duxWake(c: Conquest, side: Who): void {
  const d = c.dux; if (!d || d.fell || side !== c.me) return; const b = bodyOf(c)!; if (duxArmy(c)?.chief !== b && b.health > 0) b.health = Math.min(100, b.health + 12);
  if (d.vow && c.turn > d.vow.until) { d.favour--; say(c, { at: d.vow.at, by: c.me, kind: 'word', text: `${sideOf(c, c.me).general.name} waited for ${placeOf(c, d.vow.at).name} in vain`, good: false }); delete d.vow; }
}
/** For first.ts urge(): whoever has a score to settle with him goes where he is. */
export function grudge(c: Conquest, a: Army, to: string | undefined): number {
  const d = c.dux; if (!d?.rival?.hunts || a.side === c.me || a.chief.name !== d.rival.name) return 0; const me = duxArmy(c); if (!me) return 0;
  const s = steps(c, me.at); return to === me.at ? 2.6 : to === undefined ? -0.7 : (s[to] ?? 9) < (s[a.at] ?? 9) ? 1.5 : -0.5;
}

// —— he comes to the war ——
const band = (k: Kind, more: Partial<Unit> = {}): Unit => ({ k, men: 100, vet: 0, ...more });
/** Puts him where his rank puts him. */
export function seat(c: Conquest, d: DuxIn, old: readonly string[] = []): void {
  c.dux = d; const mine = armiesOf(c, c.me), g = sideOf(c, c.me).general, head = mine.find((a) => a.chief.general) ?? mine[0], second = mine.filter((a) => a !== head).sort((x, y) => y.units.length - x.units.length)[0];
  c.hired.push(d.name);
  if (d.role === 0 || (!second && d.role === 1)) head.aide = { name: d.name, gift: d.gift };
  else { const a = d.role === 2 ? head : second; if (a.chief.name !== g.name) c.hired = c.hired.filter((x) => x !== a.chief.name); a.chief = { name: d.name, gift: d.gift, health: d.body.health, ...(d.body.knows ? { knows: d.body.knows } : {}), ...(d.role === 2 ? { general: true as const } : {}) }; d.body = a.chief; a.steps = d.gift === 'march' ? 2 : 1; }
  const a = duxArmy(c)!; for (const t of old) { const u = band('foot', { vet: 2, title: t, men: 90 }); if (a.units.length < CAP) a.units.push(u); else { const i = a.units.findIndex((x) => x.k === 'foot' && !x.title); if (i >= 0) a.units[i] = u; } }
}
/** The man on the other side has a small army of his own, taken from the largest, and stands where nobody else does. */
export function post(c: Conquest, r: Rival): void {
  const he = other(c.me), s = dice(c), big = armiesOf(c, he).sort((x, y) => y.units.length - x.units.length)[0], dx = c.dux!; dx.rival = r;
  const known = armiesOf(c, he).find((a) => a.chief.name === r.name); if (known) return;
  const free = held(c, he).filter((k) => !armyAt(c, k) && !near(c, k).some((n) => armyAt(c, n.to, c.me))), l = free.length ? free : held(c, he).filter((k) => !armyAt(c, k)), at = l[Math.floor(rand(s) * l.length)];
  c.hired.push(r.name); const units = [band(sideOf(c, he).units.guard && r.was ? 'guard' : 'foot'), ...(r.was ? [band('foot', { vet: 1 })] : [band('foot')])];
  // one who knows what he fights for brings men of his own
  if (at === undefined || armiesOf(c, he).length >= 4 || big.units.length < 4) { const a = armiesOf(c, he).filter((x) => !x.chief.general && !x.aide)[0] ?? armiesOf(c, he).find((x) => !x.aide); if (!a) return; if (a.chief.general) a.aide = { name: r.name, gift: r.gift }; else { c.hired = c.hired.filter((x) => x !== a.chief.name); a.chief = { name: r.name, gift: r.gift, health: 100 }; } return; }
  const i = big.units.findIndex((u) => u.k === 'foot'); if (i >= 0) units.push(...big.units.splice(i, 1));
  c.armies.push({ id: c.next++, side: he, at, units, chief: { name: r.name, gift: r.gift, health: 100 }, steps: 1 });
}
/** How they parted, in a line of twelve words at the most; `himself` is the player's man, or his father. */
export const partedLine = (r: Rival): string => {
  const w = r.was, n = r.name; if (!w) return r.hunts ? `${n} has sworn to bring home your head.` : `${n} has an army on the other side.`; if (w.how === 'served') return `${n} is here, beside whom you once fought.`;
  const at = w.at.replace(/^The /, 'the '), he = w.him === 'self' ? 'he' : w.him === 'son' ? 'his father' : 'his forefather', you = w.me === 'self' ? 'you' : w.me === 'chief' ? 'your general' : w.him !== 'self' ? 'yours' : w.me === 'father' ? 'your father' : 'your forefather', by = you === 'yours' ? (w.me === 'father' ? 'your father' : 'your forefather') : you, his = w.him === 'self' ? 'him' : by === 'you' ? he : 'his';
  if (w.how === 'freed') return `${n}: ${by} once let ${his} go.`; if (w.how === 'kept') return `${n}: ${by} kept ${his} in chains.`; const did = `${w.how === 'fled' ? 'fled from' : 'beat'} ${you} at ${at}`; return he === 'he' && you === 'you' ? `${n}, who ${did}, is here.` : `${n}: ${he} ${did}.`;
};
export type { WarId };
export { wintry };
