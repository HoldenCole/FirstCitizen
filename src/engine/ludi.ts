// The boys' games (R886), each played in a minute: a race through the streets, a climb for a dare, a fight of two bands, and
// knucklebones. Every chance is shown before it is taken; what the other boy means to do is only guessed at, from how he looks.
import { CALLS, HURDLES, type Gift, type LudusKind } from '../data/vicus';
import type { Blow, Climber, Ludus, Vicus } from './vicusState';
import type { GameState } from './types';
import { clamp, pick, rand, randInt } from './rng';
import { player, stat } from './util';

/** What the boy is good at, and how good the other one is: he is harder in each part of the city, and a little with each month. */
export interface Hand { martial: number; intrigue: number; health: number; foe: number }
export const handOf = (s: GameState, v: Vicus): Hand => { const pc = player(s); return { martial: stat(pc, 'martial'), intrigue: stat(pc, 'intrigue'), health: pc.health, foe: v.region + Math.min(1, v.turn / 30) + Math.min(1.5, (v.rivals ?? 0) * 0.5) }; };

// ————— the race —————
export const STRETCHES = 5;
export type Pace = 'easy' | 'run' | 'sprint' | 'short';
const GO: Record<Pace, [far: number, breath: number]> = { easy: [1, 2], run: [1.5, -1], sprint: [2.1, -4], short: [2.3, -1] };
const MOST = 10, BLOWN = 0.7, MISSED = 0.6;
export const breathOf = (p: Pace): number => GO[p][1];
export const shortOdds = (g: Ludus, h: Hand): number => (g.now?.includes('sly') ? 1 : clamp(0.46 + h.martial * 0.02 + h.intrigue * 0.008, 0.4, 0.85));
const step = (s: GameState, r: { x: number; wind: number }, p: Pace, k = 1): void => { const [far, b] = GO[p], luck = (rand(s) - 0.5) * 0.5; if (b < 0 && r.wind < -b) { r.x += BLOWN; r.wind = 1; } else { r.x += far * k + luck; r.wind = clamp(r.wind + b, 0, MOST); } };
/** how he looks: all that is to be seen of how much he has left */
export const breathWord = (w: number): string => (w <= 1 ? 'He has a stitch.' : w <= 4 ? 'He is red in the face.' : w <= 7 ? 'He is breathing hard.' : 'He has plenty left.');

// ————— the dare —————
export const HOLDS = 7, GOES = 5;
const CARE = [0.97, 0.93, 0.88, 0.82, 0.75, 0.67, 0.58];
export const climbOdds = (g: Ludus, h: Hand, how: 'care' | 'bold'): number => {
  const at = g.a!.h, plus = (h.martial - 4) * 0.008 + (g.steady ?? 0) + (h.health - 70) / 900, one = (i: number) => clamp((CARE[i] ?? 0.5) + plus, 0.05, 0.99);
  if (g.now?.includes('strong')) return how === 'care' ? 1 : one(at + 1);
  return how === 'care' || g.now?.includes('quick') ? one(at) : clamp(one(at) * one(at + 1) - 0.05, 0.05, 0.98);
};

// ————— the fight —————
/** rush beats stones, stones beat standing, standing beats a rush */
const BEATS: Record<Blow, Blow> = { rush: 'throw', throw: 'stand', stand: 'rush' };
export const BLOWS: readonly Blow[] = ['rush', 'throw', 'stand'];
export const beats = (a: Blow, b: Blow): boolean => BEATS[a] === b;
export const SIGN_SAYS: Record<Blow, string> = { rush: 'They lean forward, on their toes.', throw: 'They are bending down for stones.', stand: 'They close up, shoulder to shoulder.' };
/** how often a boy of each kind does each of them: this can be learned */
const HABIT: Record<Gift, [number, number, number]> = { strong: [0.5, 0.2, 0.3], quick: [0.45, 0.35, 0.2], sly: [0.25, 0.5, 0.25], loud: [0.34, 0.33, 0.33] };
export const HABIT_SAYS: Record<Gift, string> = { strong: 'He likes a rush.', quick: 'He seldom stands still.', sly: 'He likes stones.', loud: 'You never know with him.' };
export const signTruth = (g: Ludus, h: Hand): number => (g.now?.includes('sly') ? 0.97 : clamp(0.5 + h.intrigue * 0.016 - h.foe * 0.02, 0.46, 0.85));
function mean(s: GameState, g: Ludus, v: Vicus, h: Hand): void {
  const w = HABIT[v.foe.gift], r = rand(s); g.means = r < w[0] ? 'rush' : r < w[0] + w[1] ? 'throw' : 'stand';
  g.sign = rand(s) < signTruth({ ...g, now: [] }, h) ? g.means : pick(s, BLOWS.filter((b) => b !== g.means));
}

// ————— the bones —————
/** the four faces of a knucklebone that it can stand on: the flat ones come up far more often than the narrow ones */
const bone = (s: GameState): number => { const r = rand(s); return r < 0.38 ? 3 : r < 0.76 ? 4 : r < 0.88 ? 1 : 6; };
export const ROUNDS = 3, THROWS = 3;
export const isVenus = (b: readonly number[]): boolean => new Set(b).size === 4;
export const countOf = (b: readonly number[]): number => (isVenus(b) ? 30 : b.reduce((a, x) => a + x, 0));
/** He keeps his sixes and fours; he goes for a Venus only when it wants one bone. */
function hisThrow(s: GameState, throws: number): number[] {
  let b = [bone(s), bone(s), bone(s), bone(s)];
  for (let i = 1; i < throws && !isVenus(b) && countOf(b) < 20; i++) b = b.map((x) => (x >= 6 || (x === 4 && countOf(b) >= 16) ? x : bone(s)));
  return b;
}
function newRound(s: GameState, g: Ludus, h: Hand): void {
  g.round++; g.his = hisThrow(s, rand(s) < 0.25 + h.foe * 0.1 ? THROWS : THROWS - 1); g.mine = [bone(s), bone(s), bone(s), bone(s)]; g.keep = [false, false, false, false]; g.throws = THROWS - 1;
}

/** A new game at one of the six places. */
export function newLudus(s: GameState, v: Vicus, kind: LudusKind, at: number, raid: boolean): Ludus {
  const g: Ludus = { kind, at, round: 0, used: [], ...(raid ? { raid: 1 as const } : {}), ...(v.luck ? { luck: 1 as const } : {}) }, h = handOf(s, v);
  if (kind === 'race') { const all = HURDLES.map((_, i) => i); g.way = Array.from({ length: STRETCHES }, () => all.splice(randInt(s, 0, all.length - 1), 1)[0]); g.me = { x: 0, wind: clamp(Math.round(4 + h.health / 30), 4, 7) }; g.him = { x: 0, wind: 7 }; }
  else if (kind === 'dare') { g.a = { h: 0 }; g.b = { h: 0 }; }
  else if (kind === 'fight') { const fit = v.band.filter((m) => !m.hurt).length, his = 7 + v.region + (at === 5 ? 1 : 0), ours = 5 + Math.ceil(fit / 2); g.hp = [ours, his]; g.most = [ours, his]; mean(s, g, v, h); }
  else { g.score = [0, 0]; newRound(s, g, h); }
  delete v.luck; return g;
}

/** He calls on one of his band: each can help once in a game, and two of them at most. */
export const MOST_CALLS = 2;
export const callsOf = (g: Ludus): number => MOST_CALLS + (g.luck ?? 0);
export const canCall = (g: Ludus, n: string): boolean => !g.over && g.used.length < callsOf(g) && !g.used.includes(n);
export function callOn(s: GameState, v: Vicus, g: Ludus, n: string): boolean {
  const m = v.band.find((x) => x.n === n); if (!m || m.hurt || !canCall(g, n) || (g.kind !== 'race' && g.now?.includes(m.gift))) return false;
  g.used.push(n); (g.now ??= []).push(m.gift); g.said = `${n} ${CALLS[g.kind][m.gift]}.`;
  if (g.kind === 'race') { if (m.gift === 'quick') g.me!.x += 0.5; if (m.gift === 'strong') g.him!.x = Math.max(0, g.him!.x - 1); if (m.gift === 'loud') g.me!.wind = Math.min(MOST, g.me!.wind + 3); }
  if (g.kind === 'dare') { if (m.gift === 'loud') g.steady = 0.1; }
  if (g.kind === 'fight') { if (m.gift === 'loud') g.hp![0] = Math.min(g.most![0], g.hp![0] + 2); if (m.gift === 'sly') g.sign = rand(s) < 0.97 ? g.means : g.sign; }
  if (g.kind === 'bones') {
    if (m.gift === 'quick') { const i = g.mine!.indexOf(Math.min(...g.mine!)); g.mine![i] = 6; g.keep![i] = true; }
    if (m.gift === 'strong') { const b = hisThrow(s, 1); if (countOf(b) < countOf(g.his!)) g.his = b; }
    if (m.gift === 'sly') g.throws!++;
    if (m.gift === 'loud') g.his = hisThrow(s, 1);
  }
  return true;
}
const end = (g: Ludus, won: boolean): void => { g.over = won ? 'won' : 'lost'; };

export function goRace(s: GameState, v: Vicus, p: Pace): void {
  const g = v.game!, h = handOf(s, v), me = g.me!, him = g.him!, left = STRETCHES - g.round, hurdle = HURDLES[g.way![g.round]], was = me.wind, mineK = 1 + clamp((h.martial - 5) * 0.008, -0.02, 0.08);
  let word: string;
  if (p === 'short') { if (rand(s) < shortOdds(g, h)) { step(s, me, 'short', mineK); word = `${hurdle[1]}, and out on the other side.`; } else { me.x += MISSED; me.wind = Math.max(0, me.wind - 1); word = `${hurdle[1]}, and you come down in it.`; } }
  else { step(s, me, p, mineK); word = p !== 'easy' && was < -GO[p][1] ? 'You have no breath for it. A stitch.' : p === 'easy' ? 'You get your breath.' : p === 'run' ? 'You keep running.' : 'Flat out.'; }
  // he runs as he has breath: flat out at the end, easily when he is blown, and harder when he is behind
  const q: Pace = left === 1 ? (him.wind >= 4 ? 'sprint' : him.wind >= 1 ? 'run' : 'easy') : him.wind >= 4 && (him.x < me.x - 0.6 || rand(s) < 0.25) ? 'sprint' : him.wind >= 1 && (him.wind >= 4 || rand(s) < 0.5) ? 'run' : 'easy';
  step(s, him, q, 1.03 + h.foe * 0.03); him.did = q; me.did = p; g.round++; g.now = undefined; g.said = word;
  if (g.round >= STRETCHES) { const won = me.x >= him.x; end(g, won); g.said = won ? (me.x - him.x < 0.4 ? 'By a hand.' : 'You are there first.') : him.x - me.x < 0.4 ? 'He has it, by a hand.' : 'He is there before you.'; }
}

/** The other boy's go on the wall: he dares as much as he must. */
function hisClimb(s: GameState, g: Ludus, h: Hand): void {
  const b = g.b!, a = g.a!, left = GOES - g.round; if (b.out) return;
  if (a.out === 'fell' ? b.h > 0 : a.out === 'stays' && b.h > a.h) { b.out = 'stays'; b.did = 'He stays where he is.'; return; }
  const need = a.h + 1 - b.h, bold = need > left || (b.h < 4 && rand(s) < 0.22 + h.foe * 0.05), one = (i: number) => clamp((CARE[i] ?? 0.5) - 0.05 + h.foe * 0.02, 0, 0.99);
  if (!bold && b.h >= 5 && b.h > a.h && rand(s) < 0.6) { b.out = 'stays'; b.did = 'He stays where he is.'; return; }
  if (rand(s) < (bold ? one(b.h) * one(b.h + 1) - 0.05 : one(b.h))) { b.h = Math.min(HOLDS, b.h + (bold ? 2 : 1)); b.did = bold ? 'He goes up two at once.' : 'He goes up one.'; } else { b.out = 'fell'; b.h = 0; b.did = 'He falls.'; }
}
export function goDare(s: GameState, v: Vicus, how: 'care' | 'bold' | 'stay'): void {
  const g = v.game!, h = handOf(s, v), a = g.a!, b = g.b!, slow = g.now?.includes('sly');
  if (how === 'stay') { a.out = 'stays'; a.did = 'You hold on where you are.'; }
  else if (rand(s) < climbOdds(g, h, how)) { a.h = Math.min(HOLDS, a.h + (how === 'bold' ? 2 : 1)); a.did = how === 'bold' ? 'Two at once, and you have it.' : 'One more.'; } else { a.out = 'fell'; a.h = 0; a.did = 'It gives, and you are on the ground.'; }
  g.round++; g.now = undefined; if (slow) b.did = 'He looks down, and waits.'; else hisClimb(s, g, h);
  while (a.out && !b.out && g.round < GOES && !(a.out === 'fell' && b.h > 0) && b.h <= a.h) { g.round++; hisClimb(s, g, h); }
  g.said = `${a.did} ${b.did ?? ''}`.trim();
  const top = (c: Climber) => (c.out === 'fell' ? -1 : c.h);
  if ((a.out && (b.out || g.round >= GOES || top(b) > top(a))) || g.round >= GOES || (b.out && top(a) > top(b))) { const same = top(a) === top(b); end(g, same ? !!g.raid : top(a) > top(b)); if (same) g.said += g.raid ? ' Level, and the place is yours.' : ' Level, and the place is his.'; }
}

export function goFight(s: GameState, v: Vicus, mine: Blow): void {
  const g = v.game!, h = handOf(s, v), his = g.means!, hp = g.hp!, up = beats(mine, his), down = beats(his, mine);
  const hit = up ? 2 + (g.now?.includes('quick') ? 1 : 0) + (rand(s) < (h.martial - 3) * 0.04 ? 1 : 0) : down ? 0 : 1, got = g.now?.includes('strong') ? 0 : down ? 2 + (rand(s) < 0.35 + h.foe * 0.1 ? 1 : 0) : up ? 0 : 1;
  hp[1] = Math.max(0, hp[1] - hit); hp[0] = Math.max(0, hp[0] - got); g.last = [mine, his]; g.round++; g.now = undefined;
  g.said = up ? { rush: 'They are still picking up stones when you hit them.', throw: 'They stand there, and you cannot miss.', stand: 'They break on you like water.' }[mine]
    : down ? { rush: 'You run on to a wall of them.', throw: 'You have a stone in your hand when they arrive.', stand: 'You stand, and the stones come in.' }[mine]
    : { rush: 'Both rush. Noses, mostly.', throw: 'Stones from both sides.', stand: 'Both stand, and shout.' }[mine];
  if (!hp[0] || !hp[1]) { const won = !hp[1] && (hp[0] > 0 || !!g.raid); end(g, won); g.said = won ? 'They run.' : 'Your side runs, and you with them.'; } else mean(s, g, v, h);
}

/** He keeps or lets go one bone; then the rest are thrown again, or the count stands. */
export function keepBone(g: Ludus, i: number): void { if (g.keep && !g.over) g.keep[i] = !g.keep[i]; }
export function throwAgain(s: GameState, v: Vicus): void {
  const g = v.game!; if (g.over || !g.throws || g.keep!.every(Boolean)) return;
  g.mine = g.mine!.map((x, i) => (g.keep![i] ? x : bone(s))); g.throws--; g.said = isVenus(g.mine) ? 'Venus!' : undefined; g.now = undefined;
}
export function letStand(s: GameState, v: Vicus): void {
  const g = v.game!, h = handOf(s, v), a = countOf(g.mine!), b = countOf(g.his!); if (g.over) return;
  g.now = undefined; if (a > b) g.score![0]++; else if (b > a) g.score![1]++;
  g.said = a === b ? 'Level. Nobody has it.' : a > b ? 'Yours.' : 'His.';
  if (g.score!.some((x) => x >= 2) || g.round >= ROUNDS) { const [x, y] = g.score!; if (x === y) { if (g.round < ROUNDS + 2) { newRound(s, g, h); return; } end(g, !!g.raid); } else end(g, x > y); g.said = g.over === 'won' ? 'The bones are yours, and the step.' : 'He sweeps the nuts into his tunic.'; } else newRound(s, g, h);
}
