// The battle from the ground (R719): a man in the ranks, the man on either side of him, and three of the enemy in front. Each
// turn the enemy shows whom he is about to strike and who has left himself open, and the man does one thing: his own shield,
// his neighbour's, a blow, or one of the chances that a battle throws up and does not hold open for long. Behind them the
// great day goes its own way (`tide`), and nothing that he does here changes how it ends. engine/pugna.ts sets the fight up
// from his life and writes into it what came of it.
import type { GameState } from './types';
import { clamp, rand, randInt } from './rng';

export type Side = 'left' | 'right';
export interface Foe { /** 2 whole, 1 hurt, 0 down */ hp: number; look: 'ready' | 'raise' | 'open'; at?: 'me' | Side }
export interface Mate { name: string; /** 2 whole, 1 hurt, 0 on the ground */ hp: number }
export type Deed = 'shield' | 'left' | 'right' | 'foe0' | 'foe1' | 'foe2' | 'gap' | 'standard' | 'drag' | 'lead' | 'back';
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
  says: string[]; /** what was struck last turn, for the picture */ blows: { on: 'me' | Side | number; hit: boolean }[];
  last?: Deed; over?: 'held' | 'broke' | 'driven' | 'out' | 'dead';
  /** those who come up from behind, by name */
  names: string[];
}
const SIDES: Side[] = ['left', 'right'];

/** The enemy lift their arms: who strikes whom next, and who has left himself open. */
function lift(s: GameState, o: Ordo): void {
  const up = o.foes.filter((f) => f.hp > 0);
  for (const f of o.foes) { f.look = 'ready'; delete f.at; }
  const n = up.length < 2 ? up.length : rand(s) < 0.62 ? 2 : 1;
  const order = [...up].sort(() => rand(s) - 0.5), marks: ('me' | Side)[] = [];
  for (let k = 0; k < n; k++) {
    const r = rand(s), at = r < 0.4 ? 'me' : r < 0.7 ? 'left' : 'right';
    marks.push(at); order[k].look = 'raise'; order[k].at = at;
  }
  if (order[n] && rand(s) < 0.6) order[n].look = 'open';
}
export interface OrdoSetup { sword: number; pull: number; lead?: number; health: number; tide: number; names: string[]; wall?: boolean; /** the chance that the standard goes down beside him */ standard?: number }
export function newOrdo(s: GameState, u: OrdoSetup): Ordo {
  const o: Ordo = {
    turn: 1, of: 6, foes: [0, 1, 2].map(() => ({ hp: 2, look: 'ready' as const })), left: { name: u.names[0] ?? 'the man on your left', hp: 2 }, right: { name: u.names[1] ?? 'the man on your right', hp: 2 },
    shield: 3, breath: 3, line: 0, gap: false, standard: 'up', sword: u.sword, pull: u.pull, ...(u.lead !== undefined ? { lead: u.lead } : {}),
    health: u.health, hurt: 0, wounds: 0, kills: 0, covered: 0, saved: 0, went: 0, led: 0, lostMen: 0, gone: [], tide: clamp(u.tide, -1, 1), ...(u.wall ? { wall: true as const } : {}), says: [], blows: [], names: u.names.slice(2),
    ...(rand(s) < (u.standard ?? 0.5) ? { was: 3 + (rand(s) < 0.5 ? 1 : 0) } : {}),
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
    'shield', ...SIDES.filter((k) => o[k].hp > 0), ...o.foes.map((f, i) => (f.hp > 0 ? `foe${i}` as Deed : undefined)).filter((x): x is Deed => !!x),
    ...(o.gap ? ['gap' as const] : []), ...(o.standard === 'down' ? ['standard' as const] : []), ...(down ? ['drag' as const] : []),
    ...(o.lead !== undefined && !o.led ? ['lead' as const] : []), ...(o.turn > 1 ? ['back' as const] : []),
  ];
}
const winded = (o: Ordo): number => (o.breath <= 0 ? -0.22 : o.breath === 1 ? -0.08 : 0);
/** The chance that it comes off (1 for what cannot fail). */
export function chanceOf(o: Ordo, d: Deed): number {
  const i = foeAt(d);
  if (i >= 0) return clamp(o.sword + (o.foes[i].look === 'open' ? 0.24 : o.foes[i].look === 'raise' ? 0 : -0.08) + winded(o), 0.05, 0.95);
  if (d === 'gap') return clamp(o.sword + 0.06 + winded(o), 0.05, 0.95);
  if (d === 'standard') return clamp(o.sword + 0.12 + winded(o) / 2, 0.05, 0.95);
  if (d === 'drag') return clamp(o.pull + 0.1 + winded(o) / 2, 0.05, 0.95);
  if (d === 'lead') return clamp((o.lead ?? 0) + o.line * 0.05, 0.05, 0.95);
  return 1;
}
/** The chance that a blow aimed at him, or at a neighbour, goes home if he does this. */
function lands(o: Ordo, d: Deed, at: 'me' | Side): number {
  if (at === 'me') return d === 'shield' ? [0.42, 0.24, 0.16, 0.12][o.shield] : d === 'left' || d === 'right' ? 0.34 : d === 'gap' ? 0.62 : d === 'standard' || d === 'drag' ? 0.56 : 0.5;
  return d === at ? 0.12 : d === 'shield' ? 0.5 : 0.52;
}
/** ...and the chance that he is hit this turn, all together. */
export function hurtOf(o: Ordo, d: Deed): number {
  if (d === 'back') return 0;
  let safe = 1;
  o.foes.forEach((f, i) => { if (f.look !== 'raise' || f.at !== 'me' || f.hp <= 0) return; const p = lands(o, d, 'me') * (foeAt(d) === i ? 1 - chanceOf(o, d) : 1); safe *= 1 - p; });
  const own = OWN_RISK[d]; if (own) safe *= 1 - own * (d === 'lead' || d === 'gap' ? 1 : 1 - chanceOf(o, d) * 0.5);
  return 1 - safe;
}
/** ...of a sound man who has gone where he is alone among them. */
const mortal = (d: Deed): number => (d === 'gap' ? 0.012 : d === 'standard' || d === 'lead' ? 0.007 : 0);
const OWN_RISK: Partial<Record<Deed, number>> = { gap: 0.32, standard: 0.26, drag: 0.22, lead: 0.24 };
/** A blow kills only a man already badly hurt, or one alone among them. */
export const deathOf = (o: Ordo, d: Deed): number => { const h = o.health - o.hurt, k = (h < 35 ? 0.5 - h / 100 : 0) + mortal(d); return hurtOf(o, d) * k; };

function struck(s: GameState, o: Ordo, d: Deed): void {
  const h = o.health - o.hurt, k = (h < 35 ? 0.5 - h / 100 : 0) + mortal(d);
  if (rand(s) < k) { o.dead = true; o.over = 'dead'; o.says.push('You go down, and do not get up'); return; }
  o.hurt += randInt(s, 3, d === 'gap' || d === 'lead' ? 10 : 8); o.wounds++;
  if (!o.says.some((x) => /^You are hit/.test(x))) o.says.push('You are hit');
}
const EDGE: Record<Side, string> = { left: 'left', right: 'right' };

/** One turn of it. */
export function doDeed(s: GameState, o: Ordo, d: Deed): Ordo {
  o.says = []; o.blows = []; o.last = d;
  if (d === 'back') { o.over = 'out'; o.left0 = true; o.says.push('You go back through the ranks, and a fresh man takes your place'); return o; }
  const p = chanceOf(o, d), ok = p >= 1 || rand(s) < p, i = foeAt(d), hadGap = o.gap, downMan = fallen(o), stdDown = o.standard === 'down';
  let push = 0;
  if (i >= 0) {
    const f = o.foes[i]; o.breath = Math.max(0, o.breath - 1); o.blows.push({ on: i, hit: ok });
    if (ok) { f.hp -= f.look === 'open' || rand(s) < 0.3 ? 2 : 1; f.look = 'ready'; delete f.at; if (f.hp <= 0) { f.hp = 0; o.kills++; push += rand(s) < 0.6 ? 1 : 0; o.says.push('He goes down'); } else o.says.push('You cut him, and he steps back'); } else o.says.push('It goes into his shield');
  } else if (d === 'shield') { o.breath = Math.min(3, o.breath + 1); } else if (d === 'left' || d === 'right') {
    if (o.foes.some((f) => f.look === 'raise' && f.at === d && f.hp > 0)) { o.covered++; o.says.push(`Your shield takes what was meant for ${o[d].name}`); }
  } else if (d === 'gap') {
    o.breath = Math.max(0, o.breath - 1);
    if (ok) { o.went++; push++; if (o.wall) o.took = true; const f = o.foes.find((x) => x.hp > 0); if (f) f.hp = Math.max(0, f.hp - 1); o.says.push(o.wall ? 'You are up, and on the wall' : 'You are through, and they turn to look at you'); } else o.says.push('It shuts before you are in it');
  } else if (d === 'standard') {
    o.breath = Math.max(0, o.breath - 1);
    if (ok) { o.standard = 'mine'; push++; o.says.push('The standard is up again, and it is in your hand'); } else o.says.push('You have a hand on the pole, and lose it');
  } else if (d === 'drag') {
    o.breath = Math.max(0, o.breath - 1);
    if (ok && downMan) { o.saved++; o.says.push(`You get ${o[downMan].name} out alive`); } else if (downMan) { o.lostMen++; o.gone.push(o[downMan].name); o.says.push(`${o[downMan].name} is dead before you have him clear`); }
  } else if (d === 'lead') {
    o.led = 1; o.breath = Math.max(0, o.breath - 1);
    if (ok) { push += 2; for (const f of o.foes) if (f.hp > 0) { f.hp--; if (!f.hp) o.kills++; } o.says.push('The whole century goes in behind you'); } else { push--; for (const k of SIDES) if (o[k].hp > 0 && rand(s) < 0.5) o[k].hp--; o.says.push('They follow you, and are stopped'); }
  }
  // what they had their arms up for
  const own = OWN_RISK[d];
  if (own && rand(s) < own * (d === 'gap' || d === 'lead' ? 1 : ok ? 0.5 : 1)) { struck(s, o, d); o.blows.push({ on: 'me', hit: true }); }
  for (const f of o.foes) {
    if (o.over) break;
    if (f.look !== 'raise' || f.hp <= 0 || !f.at) continue;
    const at = f.at;
    if (at !== 'me' && o[at].hp <= 0) continue;
    const hit = rand(s) < lands(o, d, at); o.blows.push({ on: at, hit });
    if (at === 'me') { if (hit) struck(s, o, d); else if (d === 'shield' && o.shield > 0 && rand(s) < 0.4) { o.shield--; o.says.push('A piece of your shield goes'); } } else if (hit) { o[at].hp--; if (o[at].hp <= 0) { push--; o.says.push(`${o[at].name} is down, on your ${EDGE[at]}`); } else o.says.push(`${o[at].name} is hit`); }
  }
  // the man on the ground is got out now or not at all, and another comes up
  if (downMan) { if (d !== 'drag') { o.lostMen++; o.gone.push(o[downMan].name); o.says.push(`Nobody can reach ${o[downMan].name} any more`); } o[downMan] = { name: o.names.shift() ?? 'a man you do not know', hp: 2 }; }
  if (stdDown && o.standard === 'down') { o.standard = 'lost'; push--; o.says.push('Somebody else has the standard, and he is not a Roman'); }
  // their line: a hole is there for a moment, and then it is not
  const hole = o.foes.some((f) => f.hp <= 0);
  o.gap = hole && !hadGap;
  if (!o.gap) for (const f of o.foes) if (f.hp <= 0) f.hp = 2;
  const drift = rand(s) - 0.5 + o.tide * 0.35;
  o.line = clamp(o.line + push + (drift > 0.42 ? 1 : drift < -0.42 ? -1 : 0) - (d === 'shield' && rand(s) < 0.3 ? 1 : 0), -3, 3);
  if (!o.over && o.was !== undefined && o.turn + 1 === o.was && o.standard === 'up') { o.standard = 'down'; o.says.push('The man with the standard is hit, and it goes over'); }
  if (!o.over) {
    if (o.line <= -3) { o.over = 'driven'; o.says.push('The rank goes back, all of it, and you with it'); } else if (o.line >= 3) { o.over = 'broke'; o.says.push('There is nobody in front of you'); } else if (o.turn >= o.of) { o.over = 'held'; o.says.push('The trumpet calls the second line up, and you can sit down'); } else { o.turn++; lift(s, o); }
  }
  o.says = o.says.map((x) => x.charAt(0).toUpperCase() + x.slice(1));
  return o;
}

/** What the day has been worth to him, in the coin of his comrades' talk; a tenth of it is about one point of renown. */
export function talkOf(o: Ordo): number {
  return o.kills * 9 + o.covered * 5 + o.saved * 26 + o.went * 24 + (o.standard === 'mine' ? 26 : o.standard === 'lost' ? -6 : 0) + (o.led && o.line > 0 ? 18 : 0) - o.lostMen * 5 + o.line * 5 - (o.left0 ? 12 : 0);
}
export function rashDeed(s: GameState, o: Ordo): Deed { const l = deeds(o).filter((d) => d !== 'back'); return l[Math.floor(rand(s) * l.length)]; }
/** A man who looks before he does it. */
export function wiseDeed(o: Ordo): Deed {
  const aimed = (k: 'me' | Side) => o.foes.filter((f) => f.look === 'raise' && f.at === k && f.hp > 0).length;
  const left = o.health - o.hurt;
  let best: Deed = 'shield', top = -1e9;
  for (const d of deeds(o)) {
    const p = chanceOf(o, d), i = foeAt(d);
    let v = i >= 0 ? p * ((o.foes[i].look === 'open' || o.foes[i].hp === 1 ? 15 : 7) + (o.foes[i].look === 'raise' ? 5 : 0)) : d === 'gap' ? p * 32 : d === 'standard' ? p * 32 + 6 : d === 'drag' ? p * 31 + 3 : d === 'lead' ? p * 28 - 8 : d === 'shield' ? (o.breath <= 0 ? 7 : o.breath === 1 ? 3 : 0) - 1.5 : d === 'left' || d === 'right' ? (aimed(d) ? 5 + 0.4 * (o[d].hp === 1 ? 18 : 5) : -2) : left < 30 ? 6 : -20;
    v -= hurtOf(o, d) * (left < 35 ? 45 : left < 55 ? 18 : 11);
    if (v > top) { top = v; best = d; }
  }
  return best;
}
export function fightOn(s: GameState, o: Ordo, how: (s: GameState, o: Ordo) => Deed): Ordo { while (!o.over) doDeed(s, o, how(s, o)); return o; }
