// The battle from the ground (R719): a man in the ranks, the man on either side of him, and three of the enemy in front. Each
// turn it can be seen whose arm is up, between which two men he looks, and who has left himself open; whom he strikes is found out
// when he strikes (R743). Then the man does one thing: his own shield,
// his neighbour's, a blow, or one of the chances that a battle throws up and does not hold open for long. Behind them the
// great day goes its own way (`tide`), and nothing that he does here changes how it ends. engine/pugna.ts sets the fight up
// from his life and writes into it what came of it.
// No deed is right every time (R725): the centurion wants one thing of the rank today, the men in front are of four kinds,
// their push is stopped only by pushing back, a trick known is a trick lost, and the two beside him are men with gifts.
import type { GameState } from './types';
import type { Gift } from './papilioState';
import { clamp, rand, randInt } from './rng';

export type Side = 'left' | 'right';
/** a common man; a big one, whom no shield quite stops; one who opens his guard to be struck at; one who goes for the hurt */
export type Kind = 'plain' | 'brute' | 'feint' | 'wolf';
export type At = 'me' | Side;
export interface Foe { /** 2 whole, 1 hurt, 0 down */ hp: number; look: 'ready' | 'raise' | 'open'; /** whom he will strike: not to be seen before he does */ at?: At; /** between whom he looks; and what a man who knows them makes of it, out of 1 */ eye?: At[]; b?: Record<At, number>; kind?: Kind; /** his open guard is a trick, and it is seen (1); or it may be one (2): which, is found out by striking */ lure?: 1 | 2; /** he is the one who is worth it */ rival?: RivalKind }
export interface Mate { name: string; /** 2 whole, 1 hurt, 0 on the ground */ hp: number; /** turns in which a man on the ground can still be reached */ down?: number; gift?: Gift }
/** What the centurion wants of the rank today. */
export type Aim = 'hold' | 'break' | 'home';
/** Conquest (R736): the man among them who is worth the walk. He comes on his turn, takes more than two blows, and goes for you. */
export type RivalKind = 'champion' | 'bearer' | 'captain' | 'lancer' | 'elephant';
export interface Rival { /** a man the world has heard of (R843): his name, and how he comes and falls */ name?: string; comes?: string; falls?: string; k: RivalKind; /** the turn he comes */ on: number; /** where he stands, once he is there */ at?: number; down?: true }
/** how far the rank of a general goes before the thing is over, either way: he stays longer than a soldier */
export const FAR = 5;
export const RIVAL_HP: Record<RivalKind, number> = { champion: 3, bearer: 2, captain: 2, lancer: 3, elephant: 3 };
/** ...what he takes from the chance of a blow at him, and how much harder his own go home */
const PARRY: Record<RivalKind, number> = { champion: 0.12, bearer: 0.02, captain: 0.06, lancer: 0.08, elephant: 0.14 }, WEIGHT: Record<RivalKind, number> = { champion: 1.25, bearer: 0.9, captain: 1.05, lancer: 1.3, elephant: 1.4 };
const COMES: Record<RivalKind, string> = { champion: 'A big man with a gold torque pushes through to you', bearer: 'Their standard is in front of you, and the man who carries it', captain: 'Their captain is here himself, on foot', lancer: 'A rider in mail comes through, with a long lance', elephant: 'An elephant comes through the line at you' };
/** a blow that goes in and does not end it, and one that does not go in: an elephant is no man (R784) */
const CUT: Partial<Record<RivalKind, string>> = { elephant: 'You cut its trunk, and it screams', lancer: 'You cut him, and the horse backs away' }, SLIP: Partial<Record<RivalKind, string>> = { elephant: 'It slides off the hide', lancer: 'It slides off his mail' };
const FALLS: Record<RivalKind, string> = { champion: 'He goes down, and they have seen it', bearer: 'You have their standard', captain: 'Their captain is down, and nobody gives orders', lancer: 'The horse goes over with him', elephant: 'It turns, and goes back through its own men' };
export type Deed = 'shield' | 'shove' | 'left' | 'right' | 'foe0' | 'foe1' | 'foe2' | 'gap' | 'standard' | 'drag' | 'lead' | 'back';
export interface Ordo {
  turn: number; of: number; foes: Foe[]; left: Mate; right: Mate;
  /** what is left of the shield, 3 to 0, and of the breath, 3 to 0 */
  shield: number; breath: number;
  /** how far the line has gone forward or back, −3 to 3 */
  line: number;
  /** there is a hole in their line, now */
  gap: boolean; standard: 'up' | 'down' | 'mine' | 'lost'; was?: number;
  /** his chance with the sword, with a man on the ground, and at the head of his men */
  sword: number; pull: number; lead?: number;
  health: number; hurt: number; wounds: number;
  /** what he has done today */
  kills: number; covered: number; saved: number; went: number; led: number; lostMen: number; /** those who were left on the ground, by name */ gone: string[]; took?: true; dead?: true; left0?: true;
  /** how it goes behind him: Rome's day or not, −1 to 1 */
  tide: number; wall?: true;
  /** who of them fell this turn, by his place; and whom he brought out today, by name (R884) */ felled?: number[]; out?: string[];
  says: string[]; /** what was struck last turn, for the picture */ blows: { on: 'me' | Side | number; hit: boolean }[];
  /** what is wanted today; they lean on the rank this turn; whom he went for last */
  aim?: Aim; press?: boolean; again?: number; /** he, or a man beside him, sees through a trick */ eyes?: true; /** how often a sly man still fools whoever has fought much, if it is less than it was (usus.ts) */ clear?: number; /** the first wound was turned aside */ luck?: true;
  /** those who came off the field on their feet or on a shield, and are hurt */
  hurtMen: string[]; /** every man who fell beside him */ fell: number; /** what he has done so far, as they have seen it: behind his shield, over a neighbour, with the sword */ ways?: Record<'shield' | 'cover' | 'sword', number>;
  last?: Deed; over?: 'held' | 'broke' | 'driven' | 'out' | 'dead';
  /** those who come up from behind, by name */
  names: string[]; gifts?: Record<string, Gift>;
  /** Conquest: he is general here, and may stay (engine/conquest/rank.ts) */ rival?: Rival; war?: { deck?: true; /** he goes in where the wall is open: at the gate, or over what has fallen (R744) */ open?: 'gate' | 'breach'; /** what his hour has told on the day already */ paid: { foe: number; mine: number }; /** the turn on which the officers last moved the line */ told: number; rival?: true };
}
const SIDES: Side[] = ['left', 'right'];

const gift = (o: Ordo, g: Gift): boolean => SIDES.some((k) => o[k].hp > 0 && o[k].gift === g);
const seesTricks = (o: Ordo): boolean => !!o.eyes || gift(o, 'eyes');
const fresh = (s: GameState): Foe => { const r = rand(s); return { hp: 2, look: 'ready', kind: r < 0.34 ? 'plain' : r < 0.56 ? 'brute' : r < 0.8 ? 'feint' : 'wolf' }; };
const ATS: At[] = ['me', 'left', 'right'];
/** Whom such a man would strike now, out of 1: the weak and the loud, whoever is open after a blow of his own, and not for ever
 *  the shield that is always up. */
function wants(o: Ordo, f: Foe): Record<At, number> {
  const up = (k: Side) => o[k].hp > 0, w: Record<At, number> = { me: 0.4, left: 0.3, right: 0.3 }, y = o.ways, n = y ? y.shield + y.cover + y.sword : 0, sure = n / (n + 2);
  if (y && n) { w.me *= 1 + sure * (0.5 * y.sword / n - 0.7 * y.shield / n); if (o.last === 'left' || o.last === 'right') w[o.last] *= 1 - 0.6 * sure; }
  const weak = SIDES.filter((k) => o[k].hp === 1); if (f.kind === 'wolf') for (const k of weak) w[k] *= 7;
  for (const k of SIDES) if (!up(k)) { w.me += w[k]; w[k] = 0; }
  const all = w.me + w.left + w.right; for (const k of ATS) w[k] /= all;
  const loud = SIDES.find((q) => up(q) && o[q].gift === 'tongue'); if (loud) { w[loud] += w.me * 0.45; w.me *= 0.55; } // he shouts what he thinks of their mothers
  if (f.rival) { for (const k of ATS) w[k] *= 0.4; w.me += 0.6; }
  return w;
}
/** How often a sly man looks where he will not strike, if nobody beside you knows the trick. */
const SQUINT = 0.3;
/** He looks between two of them. The odds that are shown are made of this, and of what such a man would do: never of what he will do. */
function looks(s: GameState, o: Ordo, f: Foe): void {
  const w = wants(o, f), can = ATS.filter((k) => w[k] > 0), r = rand(s), r2 = rand(s); let sum = 0; f.at = can.find((k) => (sum += w[k]) > r) ?? can[can.length - 1];
  const q = can.length === 3 && f.kind === 'feint' && !gift(o, 'eyes') ? SQUINT * (o.clear ?? 1) : 0, pairs = can.length < 3 ? [can] : [['me', 'left'], ['me', 'right'], ['left', 'right']] as At[][];
  const fits = (l: At[], k: At): number => (pairs.length < 2 ? 1 : l.includes(k) ? (1 - q) / 2 : q); let t = 0; const roll = r2 * pairs.reduce((n, l) => n + fits(l, f.at!), 0);
  f.eye = pairs.find((l) => (t += fits(l, f.at!)) > roll) ?? pairs[0];
  const b = ATS.map((k) => (can.includes(k) ? w[k] * fits(f.eye!, k) : 0)), all = b[0] + b[1] + b[2]; f.b = { me: b[0] / all, left: b[1] / all, right: b[2] / all };
}
/** The chance that this arm comes down on him. */
export const meant = (f: Foe, k: At): number => (f.look !== 'raise' || f.hp <= 0 ? 0 : f.b ? f.b[k] : f.at === k ? 1 : 0);
const rests = (f: Foe): void => { f.look = 'ready'; delete f.at; delete f.eye; delete f.b; };
/** The enemy lift their arms: who strikes whom next, who has left himself open, and whether they all lean on the rank. */
function lift(s: GameState, o: Ordo): void {
  const v = o.rival;
  if (v && !v.down && v.at === undefined && o.turn >= v.on) { v.at = 1; o.foes[1] = { hp: RIVAL_HP[v.k], look: 'ready', kind: v.k === 'bearer' ? 'plain' : 'brute', rival: v.k }; o.says.push(v.comes ?? COMES[v.k]); }
  const up = o.foes.filter((f) => f.hp > 0);
  for (const f of o.foes) { rests(f); delete f.lure; }
  const n = up.length < 2 ? up.length : rand(s) < 0.62 ? 2 : 1;
  const order = [...up].sort(() => rand(s) - 0.5);
  for (let k = 0; k < n; k++) { looks(s, o, order[k]); order[k].look = 'raise'; }
  const one = order[n];
  if (one && rand(s) < (one.kind === 'feint' ? 0.85 : 0.6)) { one.look = 'open'; if (one.kind === 'feint') { if (!seesTricks(o)) one.lure = 2; else if (rand(s) < TRICK) one.lure = 1; } }
  o.press = rand(s) < 0.34 - o.tide * 0.08;
}
export interface OrdoSetup { sword: number; pull: number; lead?: number; health: number; tide: number; names: string[]; wall?: boolean; /** the chance that the standard goes down beside him */ standard?: number;
  /** Conquest: how long it lasts, and who comes */ of?: number; rival?: Rival; war?: Ordo['war'];
  aim?: Aim; eyes?: boolean; clear?: number; gifts?: Record<string, Gift>; /** those who stand there with a wound not yet closed */ hurt?: string[] }
export function newOrdo(s: GameState, u: OrdoSetup): Ordo {
  const man = (i: number, or: string): Mate => { const name = u.names[i] ?? or, g = u.gifts?.[name]; return { name, hp: u.hurt?.includes(name) ? 1 : 2, ...(g ? { gift: g } : {}) }; }, a = rand(s);
  const o: Ordo = {
    turn: 1, of: u.of ?? 6, foes: [fresh(s), fresh(s), fresh(s)], left: man(0, 'the man on your left'), right: man(1, 'the man on your right'),
    aim: u.aim ?? (u.wall ? 'break' : a < 0.4 ? 'hold' : a < 0.7 ? 'break' : 'home'),
    shield: 3, breath: 3, line: 0, gap: false, standard: 'up', sword: u.sword, pull: u.pull, ...(u.lead !== undefined ? { lead: u.lead } : {}),
    health: u.health, hurt: 0, wounds: 0, kills: 0, covered: 0, saved: 0, went: 0, led: 0, lostMen: 0, gone: [], hurtMen: [], fell: 0, tide: clamp(u.tide, -1, 1), ...(u.wall ? { wall: true as const } : {}), ...(u.eyes ? { eyes: true as const } : {}), ...(u.clear !== undefined && u.clear < 1 ? { clear: u.clear } : {}), ...(u.gifts ? { gifts: u.gifts } : {}), says: [], blows: [], names: u.names.slice(2),
    ...(rand(s) < (u.standard ?? 0.5) ? { was: 3 + (rand(s) < 0.5 ? 1 : 0) } : {}), ...(u.rival ? { rival: u.rival } : {}), ...(u.war ? { war: u.war } : {}),
  };
  lift(s, o);
  return o;
}
const foeAt = (d: Deed): number => (d.startsWith('foe') ? Number(d[3]) : -1);
export const fallen = (o: Ordo): Side | undefined => SIDES.find((k) => o[k].hp <= 0);

/** What can be done now. */
export function deeds(o: Ordo): Deed[] {
  const down = fallen(o);
  return [
    'shield', 'shove', ...SIDES.filter((k) => o[k].hp > 0), ...o.foes.map((f, i) => (f.hp > 0 ? `foe${i}` as Deed : undefined)).filter((x): x is Deed => !!x),
    ...(o.gap ? ['gap' as const] : []), ...(o.standard === 'down' ? ['standard' as const] : []), ...(down ? ['drag' as const] : []),
    ...(o.lead !== undefined && !o.led ? ['lead' as const] : []), ...(o.turn > 1 ? ['back' as const] : []),
  ];
}
const winded = (o: Ordo): number => (o.breath <= 0 ? -0.22 : o.breath === 1 ? -0.08 : 0);
/** The chance that it comes off (1 for what cannot fail). */
export function chanceOf(o: Ordo, d: Deed): number {
  const i = foeAt(d);
  if (i >= 0) { const f = o.foes[i]; return clamp(o.sword + (f.look === 'open' ? (f.lure === 1 ? FEINTED : f.lure === 2 ? FEINTED * TRICK + 0.24 * (1 - TRICK) : 0.24) : f.look === 'raise' ? (f.kind === 'wolf' ? 0.12 : 0) : -0.08) - (o.again === i ? 0.12 : 0) + (gift(o, 'eyes') ? 0.03 : 0) + winded(o) - (f.rival ? PARRY[f.rival] : 0), 0.05, 0.95); }
  if (d === 'shove' && o.foes.some((f) => f.rival === 'elephant' && f.hp > 0)) return 0.05;
  if (d === 'shove') return clamp(o.sword + 0.12 + (gift(o, 'ram') ? 0.22 : 0) + winded(o), 0.05, 0.95);
  if (d === 'gap') return clamp(o.sword + 0.06 + winded(o), 0.05, 0.95);
  if (d === 'standard') return clamp(o.sword + 0.12 + winded(o) / 2, 0.05, 0.95);
  if (d === 'drag') return clamp(o.pull + 0.1 + (gift(o, 'mule') ? 0.2 : 0) + winded(o) / 2, 0.05, 0.95);
  if (d === 'lead') return clamp((o.lead ?? 0) + o.line * 0.05, 0.05, 0.95);
  return 1;
}
/** The chance that a blow aimed at him, or at a neighbour, goes home if he does this. */
function lands(o: Ordo, d: Deed, at: 'me' | Side, by: Foe): number {
  const big = by.rival ? WEIGHT[by.rival] : by.kind === 'brute' ? 1.35 : 1;
  if (at === 'me') return clamp((d === 'shield' ? [0.42, 0.24, 0.16, 0.12][o.shield] : d === 'left' || d === 'right' || d === 'shove' ? 0.34 : d === 'gap' ? 0.62 : d === 'standard' || d === 'drag' ? 0.56 : 0.5) * big * (gift(o, 'shield') ? 0.65 : 1), 0, 0.85);
  return clamp((d === at ? 0.12 : 0.5) * big, 0, 0.8);
}
/** Whose blow is stopped when he puts his shoulder to them: the big man's, or the one that looks to be meant for him. */
const shoved = (o: Ordo): Foe | undefined => { const up = o.foes.filter((f) => f.look === 'raise' && f.hp > 0); return up.find((f) => f.kind === 'brute') ?? up.sort((x, y) => meant(y, 'me') - meant(x, 'me'))[0]; };
/** A trick that works: he strikes at the open guard, misses, and is struck. */
const SNARED = 0.6;
/** How often an open guard of such a man is a trick, and what it is worth to strike at it then. */
const TRICK = 0.6, FEINTED = -0.12;
/** ...and the chance that he is hit this turn, all together, as far as it can be seen. `told`: he has been told whom each will strike. */
export function hurtOf(o: Ordo, d: Deed, told = false): number {
  if (d === 'back') return 0;
  let safe = 1;
  o.foes.forEach((f, i) => { const m = told && f.at ? (f.at === 'me' && f.look === 'raise' && f.hp > 0 ? 1 : 0) : meant(f, 'me'); if (!m) return; const p = m * lands(o, d, 'me', f) * (foeAt(d) === i || (d === 'shove' && shoved(o) === f) ? 1 - chanceOf(o, d) : 1); safe *= 1 - p; });
  const j = foeAt(d); if (j >= 0 && o.foes[j].lure) safe *= 1 - (1 - chanceOf(o, d)) * SNARED * (o.foes[j].lure === 2 ? TRICK : 1);
  const own = OWN_RISK[d]; if (own) safe *= 1 - own * (d === 'lead' || d === 'gap' ? 1 : 1 - chanceOf(o, d) * 0.5);
  return (1 - safe) * (luckLeft(o) ? 0.25 : 1);
}
const luckLeft = (o: Ordo): boolean => !o.luck && gift(o, 'luck');
const GIVES = 'They lean on the rank, and it gives ground';
/** The rank gives a step this turn, whatever else happens, unless they are thrown back: a certain price, and it is shown. */
export const givesStep = (o: Ordo, d: Deed): number => (!o.press || d === 'back' ? 0 : d === 'shove' || foeAt(d) >= 0 || d === 'gap' || d === 'standard' || d === 'lead' ? 1 - chanceOf(o, d) : 1);
/** ...of a sound man who has gone where he is alone among them. */
const mortal = (d: Deed): number => (d === 'gap' ? 0.012 : d === 'standard' || d === 'lead' ? 0.007 : 0);
const OWN_RISK: Partial<Record<Deed, number>> = { gap: 0.32, standard: 0.26, drag: 0.22, lead: 0.24 };
/** A blow kills only a man already badly hurt, or one alone among them. */
export const deathOf = (o: Ordo, d: Deed, told = false): number => { const h = o.health - o.hurt, k = (h < 35 ? 0.5 - h / 100 : 0) + mortal(d); return hurtOf(o, d, told) * k; };

function struck(s: GameState, o: Ordo, d: Deed): void {
  if (luckLeft(o) && rand(s) < 0.75) { o.luck = true; o.says.push('It should have killed you, and it misses'); return; }
  const h = o.health - o.hurt, k = (h < 35 ? 0.5 - h / 100 : 0) + mortal(d);
  if (rand(s) < k) { o.dead = true; o.over = 'dead'; o.says.push('You go down, and do not get up'); return; }
  o.hurt += randInt(s, 3, d === 'gap' || d === 'lead' ? 10 : 8); o.wounds++; o.luck = true;
  if (!o.says.some((x) => /^You are hit/.test(x))) o.says.push('You are hit');
}
const EDGE: Record<Side, string> = { left: 'left', right: 'right' };

/** Conquest: he has struck since the line last moved, and whoever goes back now has spent the time of one order on it (rank.ts, R746). */
export const midTurn = (o: Ordo): boolean => !!o.war && o.turn > o.war.told;
/** One turn of it. */
export function doDeed(s: GameState, o: Ordo, d: Deed): Ordo {
  if (o.over) return o; // it is over: nothing more is struck, and he does not fall twice (R746)
  o.says = []; o.blows = []; delete o.felled; const stood = o.foes.map((f) => f.hp > 0); o.last = d; o.hurtMen ??= []; o.fell ??= 0; // a fight begun before there were such counts
  if (d === 'back') { o.over = 'out'; o.left0 = true; o.says.push('You go back through the ranks, and a fresh man takes your place'); atEnd(o); return o; }
  const i = foeAt(d);
  if (i >= 0 && o.foes[i].lure === 2) { if (rand(s) < TRICK) o.foes[i].lure = 1; else delete o.foes[i].lure; } // now he knows
  const p = chanceOf(o, d), ok = p >= 1 || rand(s) < p, hadGap = o.gap, downMan = fallen(o), stdDown = o.standard === 'down';
  let push = 0; const y = (o.ways ??= { shield: 0, cover: 0, sword: 0 }); if (d === 'shield' || d === 'shove') y.shield++; else if (d === 'left' || d === 'right') y.cover++; else y.sword++;
  if (i >= 0) {
    const f = o.foes[i], trick = f.lure; o.breath = Math.max(0, o.breath - 1); o.blows.push({ on: i, hit: ok });
    if (!ok && trick && rand(s) < SNARED) { o.says.push('He wanted you to do that'); struck(s, o, d); o.blows.push({ on: 'me', hit: true }); }
    if (ok) { f.hp -= f.rival ? (f.look === 'open' ? 2 : 1) : f.kind !== 'brute' && (f.look === 'open' || rand(s) < 0.3) ? 2 : 1; rests(f); if (f.hp <= 0 && f.rival) { f.hp = 0; o.kills++; push += 2; fell(o, f.rival); } else if (f.hp <= 0) { f.hp = 0; o.kills++; push += rand(s) < 0.6 ? 1 : 0; o.says.push('You kill him'); } else o.says.push((f.rival && CUT[f.rival]) ?? 'You cut him, and he steps back'); } else if (!trick || !o.says.length) o.says.push((f.rival && SLIP[f.rival]) ?? 'It goes into his shield');
  } else if (d === 'shove') {
    o.breath = Math.max(0, o.breath - 1);
    const f = shoved(o);
    if (ok) { push++; if (f) rests(f); o.says.push('You put your shoulder to them, and they give'); } else o.says.push('You push, and it is like pushing a wall');
  } else if (d === 'shield') { o.breath = Math.min(3, o.breath + 1); } else if (d === 'left' || d === 'right') {
    if (o.foes.some((f) => f.look === 'raise' && f.at === d && f.hp > 0)) { o.covered++; o.says.push(`Your shield takes the blow for ${o[d].name}`); }
  } else if (d === 'gap') {
    o.breath = Math.max(0, o.breath - 1);
    if (ok) { o.went++; push++; if (o.wall) o.took = true; const f = o.foes.find((x) => x.hp > 0); if (f) { f.hp = Math.max(0, f.hp - 1); if (!f.hp) o.kills++; } o.says.push(o.wall ? o.war?.open === 'gate' ? 'You are through the gate, and inside' : o.war?.open ? 'You are over the stones, and inside' : 'You are up, and on the wall' : 'You are through, and they turn to look at you'); } else o.says.push('It shuts before you are in it');
  } else if (d === 'standard') {
    o.breath = Math.max(0, o.breath - 1);
    if (ok) { o.standard = 'mine'; push++; o.says.push('The standard is up again, and it is in your hand'); } else o.says.push('You have a hand on the pole, and lose it');
  } else if (d === 'drag') {
    o.breath = Math.max(0, o.breath - 1);
    if (ok && downMan) { o.saved++; (o.out ??= []).push(o[downMan].name); o.hurtMen.push(o[downMan].name); o.says.push(`You get ${o[downMan].name} out alive`); next(o, downMan); } else if (downMan) o.says.push(`You cannot shift ${o[downMan].name}`);
  } else if (d === 'lead') {
    o.led = 1; o.breath = Math.max(0, o.breath - 1);
    if (ok) { push += 2; for (const f of o.foes) if (f.hp > 0) { f.hp--; if (!f.hp) o.kills++; } o.says.push(o.war ? 'All of them go in behind you' : 'The whole century goes in behind you'); } else { push--; for (const k of SIDES) if (o[k].hp > 0 && rand(s) < 0.5) o[k].hp--; o.says.push('They follow you, and are stopped'); }
  }
  // what they had their arms up for
  const own = OWN_RISK[d];
  if (!o.over && own && rand(s) < own * (d === 'gap' || d === 'lead' ? 1 : ok ? 0.5 : 1)) { struck(s, o, d); o.blows.push({ on: 'me', hit: true }); }
  for (const f of o.foes) {
    if (o.over) break;
    if (f.look !== 'raise' || f.hp <= 0 || !f.at) continue;
    const at = f.at;
    if (at !== 'me' && o[at].hp <= 0) continue;
    const hit = rand(s) < lands(o, d, at, f); o.blows.push({ on: at, hit });
    if (at === 'me') { if (hit) struck(s, o, d); else if (d === 'shield' && o.shield > 0 && rand(s) < (f.kind === 'brute' ? 0.9 : 0.4)) { o.shield--; if (!o.says.includes('A piece of your shield goes')) o.says.push('A piece of your shield goes'); } } else if (hit) { o[at].hp--; if (o[at].hp <= 0) { push--; o.fell++; o[at].down = 2; o.says.push(`${o[at].name} is down, on your ${EDGE[at]}`); } else o.says.push(`${o[at].name} is hit`); }
  }
  if (!o.over) for (const k of SIDES) {
    if (o[k].hp <= 0) continue;
    if (o[k].gift === 'blade' && rand(s) < 0.22) { const f = o.foes.find((x) => x.hp > 0); if (f) { f.hp--; o.says.push(f.hp ? `${o[k].name} cuts one of them` : `${o[k].name} kills his man`); } }
    if (o[k].gift === 'heart' && o.turn % 2 === 0) o.breath = Math.min(3, o.breath + 1);
    const lies = SIDES.find((q) => q !== k && o[q].hp <= 0);
    if (o[k].gift === 'mule' && lies && lies === downMan && rand(s) < 0.45) { o.hurtMen.push(o[lies].name); o.says.push(`${o[k].name} carries ${o[lies].name} out`); next(o, lies); }
  }
  // a man on the ground can be reached for two turns, and then no longer
  if (downMan && !o.over && o[downMan].hp <= 0) { const m = o[downMan]; m.down = (m.down ?? 1) - 1; if (m.down <= 0) { o.lostMen++; o.gone.push(m.name); o.says.push(`Nobody can reach ${m.name} any more`); next(o, downMan); } }
  if (stdDown && o.standard === 'down') { o.standard = 'lost'; push--; o.says.push('Somebody else has the standard, and he is not one of yours'); }
  if (o.press && !(ok && (i >= 0 || d === 'shove' || d === 'gap' || d === 'standard' || d === 'lead'))) { push--; o.says.push(GIVES); }
  if (!o.over && o.rival?.k === 'elephant' && o.rival.at !== undefined && !o.rival.down && !(ok && i >= 0 && o.foes[i].rival) && rand(s) < 0.4) { push--; o.says.push('The rank opens before the elephant'); }
  if (o.rival?.at !== undefined && o.foes[o.rival.at].hp <= 0) { push += 2; fell(o, o.rival.k); }
  // their line: a hole is there for a moment, and then it is not
  const hole = o.foes.some((f) => f.hp <= 0), down = o.foes.flatMap((f, k) => (stood[k] && f.hp <= 0 ? [k] : [])); if (down.length) o.felled = down;
  o.gap = hole && !hadGap;
  if (!o.gap) o.foes = o.foes.map((f) => (f.hp <= 0 ? fresh(s) : f));
  o.again = i >= 0 && o.foes[i].hp > 0 ? i : undefined; if (o.again === undefined) delete o.again;
  const drift = rand(s) - 0.5 + o.tide * 0.35;
  const was = o.line, far = o.war ? FAR : 3; o.line = clamp(o.line + push + (drift > 0.4 ? 1 : drift < -0.46 ? -1 : 0), -far, far);
  if (d === 'shove' && !ok && o.line > was) o.says = o.says.map((x) => (/like pushing a wall/.test(x) ? 'You cannot shift them, but on your left they go forward' : x));
  if (o.line >= was) o.says = o.says.map((x) => (x === GIVES ? 'They lean on the rank, and it holds' : x));
  if (!o.over && o.was !== undefined && o.turn + 1 === o.was && o.standard === 'up') { o.standard = 'down'; o.says.push('The man with the standard is hit, and it goes over'); }
  if (!o.over) {
    if (o.line <= -far) { o.over = 'driven'; o.says.push('The rank goes back, all of it, and you with it'); } else if (o.line >= far) { o.over = 'broke'; o.says.push('They break, and run from in front of you'); } else if (o.turn >= o.of) { o.over = 'held'; o.says.push('The trumpet calls the second line up, and you can sit down'); } else { o.turn++; lift(s, o); }
  }
  if (o.over) atEnd(o);
  o.says = o.says.map((x) => x.charAt(0).toUpperCase() + x.slice(1));
  return o;
}
function fell(o: Ordo, k: RivalKind): void {
  o.rival!.down = true; delete o.rival!.at; o.says.push(o.rival!.falls ?? FALLS[k]); if (k === 'elephant') for (const f of o.foes) if (f.hp > 0) f.hp--;
}
function next(o: Ordo, k: Side): void { const name = o.names.shift() ?? 'a man you do not know', g = o.gifts?.[name]; o[k] = { name, hp: 2, ...(g ? { gift: g } : {}) }; }
/** Who is on the ground when it stops is carried in, if the ground is still theirs; else nobody goes back for him. */
function atEnd(o: Ordo): void {
  for (const k of SIDES) { const m = o[k]; if (m.hp <= 0) { if (o.over === 'held' || o.over === 'broke') o.hurtMen.push(m.name); else { o.lostMen++; o.gone.push(m.name); } } else if (m.hp === 1) o.hurtMen.push(m.name); }
}
/** Was the thing done that the centurion asked for? */
export const aimMet = (o: Ordo): boolean => !o.dead && !o.left0 && o.over !== 'driven' && (o.aim === 'break' ? o.line >= 2 || !!o.took : o.aim === 'home' ? !o.fell : o.line >= 0);
const AIM_TALK = 16;

/** What the day has been worth to him, in the coin of his comrades' talk; a tenth of it is about one point of renown. */
export function talkOf(o: Ordo): number {
  return (o.aim && o.over && aimMet(o) ? AIM_TALK : 0) + o.kills * 9 + o.covered * 5 + o.saved * 26 + o.went * 24 + (o.standard === 'mine' ? 26 : o.standard === 'lost' ? -6 : 0) + (o.led && o.line > 0 ? 18 : 0) - o.lostMen * 8 + o.line * 5 - (o.left0 ? 12 : 0);
}
/** ...and what the officers make of it, where he serves in the ranks (soldier.ts). */
export const renownOf = (o: Ordo): number => clamp(Math.round(1 + talkOf(o) / 12), 0, 8);
export function rashDeed(s: GameState, o: Ordo): Deed { const l = deeds(o).filter((d) => d !== 'back'); return l[Math.floor(rand(s) * l.length)]; }
/** A man who looks before he does it. */
export function wiseDeed(o: Ordo): Deed {
  const aimed = (k: At) => o.foes.reduce((n, f) => n + meant(f, k), 0);
  const left = o.health - o.hurt;
  let best: Deed = 'shield', top = -1e9;
  for (const d of deeds(o)) {
    const p = chanceOf(o, d), i = foeAt(d);
    const f = i >= 0 ? o.foes[i] : undefined, step = o.aim === 'home' ? 5 : o.line <= -2 ? 24 : o.line >= 2 ? 13 : o.aim === 'break' ? 12 : o.line <= 0 ? 12 : 7, mate = o.aim === 'home' ? 17 : 8;
    let v = f ? p * ((f.kind !== 'brute' && f.look === 'open' && !f.lure || f.hp === 1 ? 17 : 8) + (f.rival ? 9 : 0) + (f.look === 'raise' ? meant(f, 'me') + (1 - meant(f, 'me')) * mate * 0.5 : 0)) : d === 'gap' ? p * (o.wall ? 42 : 36) : d === 'standard' ? p * 32 + 6 : d === 'drag' ? p * 31 + (o[fallen(o)!].down === 1 ? 6 : 0) : d === 'lead' ? p * 28 - 8 : d === 'shove' ? p * (step + (shoved(o) ? (1 - meant(shoved(o)!, 'me')) * mate * 0.4 : 0)) : d === 'shield' ? (o.breath <= 0 ? 7 : o.breath === 1 ? 3 : 0) - 1.5 : d === 'left' || d === 'right' ? (aimed(d) * (7 + 0.4 * (o[d].hp === 1 ? mate * 2.4 : mate * 0.8)) - 2) : left < 30 ? 6 : -20;
    if (o.breath === 1 && (f || d === 'shove')) v -= 2;
    v -= givesStep(o, d) * step;
    v -= hurtOf(o, d) * (left < 35 ? 45 : left < 55 ? 18 : 11);
    if (v > top) { top = v; best = d; }
  }
  return best;
}
export function fightOn(s: GameState, o: Ordo, how: (s: GameState, o: Ordo) => Deed): Ordo { while (!o.over) doDeed(s, o, how(s, o)); return o; }
