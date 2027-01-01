// Single combat (R786). The commander calls out the man opposite, and the two armies look on. It was one roll of the dice and a
// sentence, beside a front rank that is fought blow by blow. Now it is fought: each turn the other man shows something, and it
// is mostly true; then both move at once. What he is like (rash, wary, sly, strong) is not told: it is to be found out. He, too,
// sees what you do over and over. engine/conquest/duxWays.ts begins it, and says what came of it.
import { clamp, rand } from '../rng';
import type { GameState } from '../types';

/** what he does: a blow from above, one under the shield, a rush, behind his shield, or he draws breath */
export type His = 'high' | 'low' | 'rush' | 'cover' | 'rest';
/** what is to be seen of him before it */
export type Sign = 'arm' | 'crouch' | 'forward' | 'hidden' | 'slack';
export type Mine = 'guard' | 'high' | 'low' | 'shove' | 'back';
export type Nature = 'rash' | 'wary' | 'sly' | 'strong';
export interface Fighter { /** 3 whole, 0 down */ hp: number; /** 4 full, 0 none */ breath: number; /** he has lost his feet for a moment */ off?: true }
export interface Certamen {
  turn: number; of: number; name: string; me: Fighter; he: Fighter; sign: Sign; plan: His; nature: Nature;
  /** how much the better man you are: −0.4 to 0.4 */ edge: number;
  /** steps that you can still go back before you stand among your own men */ room: number;
  /** what you did, how often, and last */ ways: Partial<Record<Mine, number>>; last?: Mine;
  says: string[]; /** what was struck last turn, for the picture */ hit: { me?: number; he?: number }; did?: His;
  /** 'fled': he went back among his own men, and they saw it */ over?: 'won' | 'lost' | 'drawn' | 'fled';
}
export const HIS: readonly His[] = ['high', 'low', 'rush', 'cover', 'rest'];
export const MINE: readonly Mine[] = ['guard', 'high', 'low', 'shove', 'back'];
export const SIGNS: readonly Sign[] = ['arm', 'crouch', 'forward', 'hidden', 'slack'];
const TRUE: Record<His, Sign> = { high: 'arm', low: 'crouch', rush: 'forward', cover: 'hidden', rest: 'slack' };
const OF: Record<Sign, His> = { arm: 'high', crouch: 'low', forward: 'rush', hidden: 'cover', slack: 'rest' };
/** how much of each he does, and how often he shows what he means */
const LIKES: Record<Nature, Record<His, number>> = {
  rash: { high: 34, low: 16, rush: 28, cover: 8, rest: 14 }, wary: { high: 20, low: 20, rush: 8, cover: 34, rest: 18 },
  sly: { high: 22, low: 30, rush: 14, cover: 18, rest: 16 }, strong: { high: 24, low: 12, rush: 36, cover: 14, rest: 14 },
};
const HONEST: Record<Nature, number> = { rash: 0.8, wary: 0.7, sly: 0.5, strong: 0.74 };
const COMMON: Record<His, number> = { high: 25, low: 20, rush: 21, cover: 19, rest: 15 }, SHOWN = 0.68;

/** my blow against what he does; his blow against what I do; who loses his feet */
const HIT: Record<'high' | 'low', Record<His, number>> = { high: { high: 0.36, low: 0.6, rush: 0.42, cover: 0.1, rest: 0.74 }, low: { high: 0.56, low: 0.28, rush: 0.26, cover: 0.44, rest: 0.6 } };
const TAKE: Record<'high' | 'low' | 'rush', Record<Mine, number>> = { high: { guard: 0.08, high: 0.6, low: 0.66, shove: 0.56, back: 0.14 }, low: { guard: 0.48, high: 0.62, low: 0.5, shove: 0.54, back: 0.1 }, rush: { guard: 0.2, high: 0.42, low: 0.5, shove: 0.16, back: 0.06 } };
const TRIP: Record<Mine, number> = { guard: 0.5, high: 0.34, low: 0.4, shove: 0.18, back: 0.2 }, PUSH: Record<His, number> = { high: 0.36, low: 0.42, rush: 0.4, cover: 0.76, rest: 0.8 };
const LOW = 0.6, OFF = 0.24;

const pick = <T extends string>(s: GameState, w: Record<T, number>): T => { const l = Object.entries(w) as [T, number][]; let x = rand(s) * l.reduce((n, [, v]) => n + v, 0); for (const [k, v] of l) { x -= v; if (x <= 0) return k; } return l[l.length - 1][0]; };
/** what he sets out to do next, and what is seen of it */
function sets(s: GameState, d: Certamen): void {
  const w = { ...LIKES[d.nature] }, n = MINE.reduce((q, k) => q + (d.ways[k] ?? 0), 0);
  if (d.he.breath <= 1) { w.rest *= 3; w.cover *= 1.8; w.rush *= 0.4; w.high *= 0.6; } if (d.he.breath <= 0) { w.high *= 0.4; w.low *= 0.5; w.rush = 0; }
  if (d.me.off) { w.high *= 1.9; w.rush *= 1.4; w.rest *= 0.3; w.cover *= 0.4; } if (d.he.off) { w.cover *= 2; w.rush *= 0.4; }
  // whoever does one thing over and over is answered
  if (n >= 3) { const of = (k: Mine): number => (d.ways[k] ?? 0) / n; if (of('guard') + of('back') > 0.55) { w.rest *= 1.8; w.low *= 1.5; w.rush *= 1.6; } if (of('high') > 0.5) { w.cover *= 1.9; w.high *= 1.2; } if (of('low') > 0.5) { w.low *= 1.6; w.rush *= 1.6; } if (of('shove') > 0.45) { w.high *= 1.6; w.low *= 1.6; } }
  d.plan = pick(s, w); const lies = SIGNS.filter((x) => x !== TRUE[d.plan]);
  d.sign = rand(s) < (d.he.off ? 0.92 : HONEST[d.nature]) ? TRUE[d.plan] : lies[Math.floor(rand(s) * lies.length)];
}
export function newDuel(s: GameState, u: { name: string; /** the chance that a man like him has against a man like that */ p: number; health?: number }): Certamen {
  const d: Certamen = { turn: 1, of: 10, name: u.name, me: { hp: (u.health ?? 100) < 60 ? 2 : 3, breath: 4 }, he: { hp: 3, breath: 4 }, sign: 'arm', plan: 'high', nature: (['rash', 'wary', 'sly', 'strong'] as const)[Math.floor(rand(s) * 4)], edge: 0, room: 3, ways: {}, says: [], hit: {} };
  d.edge = clamp((u.p - EVEN) * STEEP, -0.4, 0.4); sets(s, d); return d;
}
/** the chance at which the two are equal, for a man who reads the signs; and how fast it grows with the edge */
const EVEN = 0.62, STEEP = 1;
export const can = (d: Certamen, _m: Mine): boolean => !d.over;

const mine = (d: Certamen, m: 'high' | 'low', h: His): number => clamp(HIT[m][h] * (1 + d.edge) + (d.he.off ? OFF : 0) - (d.me.breath <= 0 ? 0.2 : 0) - (d.me.off ? 0.12 : 0), 0.03, 0.95);
const his = (d: Certamen, m: Mine, h: His): number => (h === 'cover' || h === 'rest' ? 0 : clamp(TAKE[h][m] * (1 - d.edge) + (d.me.off ? OFF * 0.7 : 0) - (d.he.breath <= 0 ? 0.15 : 0) - (d.he.off ? 0.15 : 0), 0.02, 0.9));
const trips = (d: Certamen, m: Mine): number => clamp(TRIP[m] * (1 - d.edge), 0.05, 0.9), pushes = (d: Certamen, h: His): number => clamp(PUSH[h] * (1 + d.edge) - (d.me.breath <= 0 ? 0.2 : 0), 0.05, 0.92);
/** What a man who has seen a hundred of them would make of that sign: it knows nothing of what this one means, or is like. */
export function odds(d: Certamen, m: Mine): { hit: number; push: number; hurt: number } {
  const seen = OF[d.sign], w = HIS.map((h) => COMMON[h] * (h === seen ? SHOWN : (1 - SHOWN) / 4) * (h === 'rush' && d.he.breath <= 0 ? 0 : 1)), sum = w.reduce((a, b) => a + b, 0), over = (f: (h: His) => number): number => HIS.reduce((n, h, i) => n + (w[i] / sum) * f(h), 0);
  return { hit: m === 'high' || m === 'low' ? over((h) => mine(d, m, h)) : 0, push: m === 'shove' ? over((h) => pushes(d, h)) : 0, hurt: over((h) => his(d, m, h)) };
}
const CAME: Record<His, string> = { high: 'He strikes from above', low: 'He strikes under your shield', rush: 'He comes at you with his whole weight', cover: 'He stays behind his shield', rest: 'He draws breath' };
/** Both move at once. */
export function strike(s: GameState, d: Certamen, m: Mine): Certamen {
  if (!can(d, m)) return d; if (m === 'back' && d.room <= 0) { d.hit = {}; delete d.did; d.says = ['You are back among your men']; d.over = 'fled'; return d; } const h = d.plan, he = d.he, me = d.me; d.says = [CAME[h]]; d.hit = {}; d.did = h; d.ways[m] = (d.ways[m] ?? 0) + 1; d.last = m;
  const got = (m === 'high' || m === 'low') && rand(s) < mine(d, m, h), hurt = rand(s) < his(d, m, h), push = m === 'shove' && rand(s) < pushes(d, h), trip = h === 'rush' && !got && rand(s) < trips(d, m);
  const hard = (x: Fighter): number => (x.off ? 2 : 1), dealt = got ? (m === 'high' ? hard(he) : 1) : 0, taken = hurt ? (h === 'high' ? hard(me) : 1) : 0; delete he.off; delete me.off;
  if (dealt) { he.hp = Math.max(0, he.hp - dealt); d.hit.he = dealt; } if (taken && he.hp > 0) { me.hp = Math.max(0, me.hp - taken); d.hit.me = taken; }
  if (push && he.hp > 0) he.off = true; if (trip && !push && me.hp > 0) me.off = true; if (m === 'back') { d.room--; if (h === 'rush' && !trip && rand(s) < LOW) he.off = true; }
  me.breath = clamp(me.breath + (m === 'guard' ? 1 : m === 'back' ? 2 : -1), 0, 4); he.breath = clamp(he.breath + (h === 'cover' ? 1 : h === 'rest' ? 2 : -1), 0, 4);
  if (d.hit.he) d.says.push(dealt > 1 ? 'you catch him off his feet, and it goes deep' : m === 'low' ? 'you cut him in the leg' : 'you cut him over the shield'); else if (push) d.says.push('you throw him off his feet'); else if (m === 'high' || m === 'low') d.says.push(h === 'cover' ? 'your blow goes into his shield' : 'your blow goes wide'); else if (m === 'shove') d.says.push('you push, and he stands');
  if (d.hit.me) d.says.push(taken > 1 ? 'you are hit hard' : 'you are hit'); else if (h !== 'cover' && h !== 'rest' && he.hp > 0) d.says.push(m === 'guard' ? 'your shield takes it' : m === 'back' ? 'he meets only air' : 'he misses');
  if (he.off && m === 'back') d.says.push('he runs past you, and stumbles'); if (me.off) d.says.push('you lose your feet');
  if (he.hp <= 0) d.over = 'won'; else if (me.hp <= 0) d.over = 'lost'; else if (d.turn >= d.of) d.over = 'drawn'; else { d.turn++; sets(s, d); }
  return d;
}
/** A sound man's choice, by what can be seen: for whoever leaves it to be settled, and for the tests. */
export function sound(d: Certamen): Mine {
  const worth = (m: Mine): number => { const o = odds(d, m); return o.hit * (d.he.off && m === 'high' ? 2 : 1) * (d.he.hp <= 1 ? 1.3 : 1) + o.push * 0.42 - o.hurt * (d.me.off ? 1.4 : 1) * (d.me.hp <= 1 ? 1.35 : 1) + (m === 'guard' ? (d.me.breath <= 1 ? 0.22 : 0.02) : m === 'back' ? (d.me.breath <= 1 ? 0.2 : -0.1) : d.me.breath <= 1 ? -0.1 : 0); };
  return MINE.filter((m) => m !== 'back' || d.room > 0).sort((a, b) => worth(b) - worth(a))[0];
}
/** How likely he is to win it from here, with sound play: a drawn fight is half of one. It uses dice of its own. */
export function chanceIn(d: Certamen, n = 160): number {
  if (d.over) return d.over === 'won' ? 1 : d.over === 'lost' ? 0 : 0.5; let w = 0;
  for (let i = 0; i < n; i++) { const s = { rng: (i + 1) * 2654435 + d.turn * 977 + d.me.hp * 31 + d.he.hp * 7 } as GameState, x = JSON.parse(JSON.stringify(d)) as Certamen; x.nature = (['rash', 'wary', 'sly', 'strong'] as const)[i % 4]; sets(s, x); x.sign = d.sign; /* the sign is seen; what is behind it is drawn anew */ x.plan = rand(s) < SHOWN ? OF[d.sign] : HIS[Math.floor(rand(s) * 5)]; while (!x.over) strike(s, x, sound(x)); w += x.over === 'won' ? 1 : x.over === 'drawn' ? 0.5 : 0; }
  return w / n;
}
/** Who had the better of it, and what follows: ten exchanges could be over with three wounds against two, and nobody said who had won (R789b). */
export function verdict(d: Certamen): string[] {
  if (d.over === 'won') return ['You have won: he is down.']; if (d.over === 'lost') return ['He has won: you are down.']; if (d.over === 'fled') return ['You went back to your men: he has won.']; if (d.over !== 'drawn') return [];
  return ['The horns call you both back.', d.me.hp === d.he.hp ? 'Neither had the better of it.' : d.me.hp > d.he.hp ? 'You had the better of it: he is worse hurt.' : 'He had the better of it: you are worse hurt.', 'Nobody is carried off, and the battle is as it was.'];
}
/** ...and before the last of them, that it will end. */
export const nearEnd = (d: Certamen): string | undefined => { const n = d.of - d.turn + 1; return d.over || n > 3 ? undefined : n === 1 ? 'This is the last exchange: then the horns call you back.' : `${n} more, and the horns call you both back.`; };
/** What he turned out to be: told when it is over, never before. */
export const WAS: Record<Nature, string> = { rash: 'He was rash: he struck first and thought after', wary: 'He was wary: he waited behind his shield', sly: 'He was sly: half of what he showed was a lie', strong: 'He was strong: he meant to throw you down' };
export const SEEN: Record<Sign, string> = { arm: 'His arm is up', crouch: 'He bends his knees', forward: 'His weight is forward', hidden: 'He is all shield', slack: 'His point drops' };
/** what each of them is, most often */
export const OFTEN: Record<Sign, string> = { arm: 'a blow from above', crouch: 'a blow under the shield', forward: 'a rush', hidden: 'he waits', slack: 'he draws breath' };
/** a saved one is what it says it is */
export function sane(x: unknown): boolean {
  const d = x as Certamen, n = (v: unknown, a: number, b: number): boolean => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b, f = (y: Fighter | undefined): boolean => !!y && n(y.hp, 0, 3) && n(y.breath, 0, 4);
  return !!d && typeof d === 'object' && n(d.turn, 1, 20) && n(d.of, 1, 20) && typeof d.name === 'string' && f(d.me) && f(d.he) && SIGNS.includes(d.sign) && HIS.includes(d.plan) && d.nature in WAS && n(d.edge, -1, 1) && n(d.room, 0, 3) && !!d.ways && typeof d.ways === 'object' && Array.isArray(d.says) && d.says.every((s) => typeof s === 'string') && !!d.hit && typeof d.hit === 'object' && (d.over === undefined || ['won', 'lost', 'drawn', 'fled'].includes(d.over));
}
/** What answers each sign, and why (R883): the words for what he shows stood there, and nobody said what to do about it. By the signs alone he wins about
 *  two fights in three against an equal, and loses one in six; with his eyes shut he loses half of them. */
export const ANSWER: Record<Sign, Mine> = { arm: 'guard', crouch: 'high', forward: 'back', hidden: 'shove', slack: 'high' };
const SINCE: Record<Sign, string> = { arm: 'A raised arm is mostly a blow from above', crouch: 'He goes low, and his head is open', forward: 'He is about to run at you: let him run past', hidden: 'He waits behind his shield: push him over', slack: 'He draws breath, and his guard is down' };
/** One good thing to do now, by what can be seen, and why. */
export function tipFor(d: Certamen): { act: Mine; line: string } | undefined {
  if (d.over) return undefined; if (d.he.off) return { act: 'high', line: 'He is off his feet: a blow from above wounds twice' };
  if (d.me.breath <= 1) return { act: 'guard', line: 'You are out of breath, and it comes back behind the shield' };
  return d.sign === 'forward' && d.room <= 0 ? { act: 'guard', line: 'He is about to run at you, and there is no room behind you' } : { act: ANSWER[d.sign], line: SINCE[d.sign] };
}
