// The Rostra, played with a crowd (R730). The people are one thing with a temper, cold to boiling, and five parts that want
// different things. The hotter they are the more a word does to them, for you and against you; let them go cold and they walk
// off, let them boil and there may be a riot, and then most of it is lost and it costs you. So you warm them, lead them, and
// step down in time: they carry a man home who stops while they are hot. The rival's men stand among them, and what they are
// about to do is seen: a heckler gets up, a fight is picked, flute players are sent past.
//
// It begins from what the city thinks of you and ends as a day's canvass (engine/oratio.ts closeContio), within REACH.
// Pure; words in data/turbaWords.ts.
import type { CrowdAct, CrowdBeat, CrowdWill, GameState, Oratio, Person, Theme } from './types';
import { chance, clamp, pick, rand, shuffle } from './rng';
import { knows, REACH } from './oratio';
import { player, stat } from './util';

/** the parts of the crowd, in the order of oratio.ts CROWD */
const SHOPS = 0, SOLDIERS = 1, FARMERS = 2, FREED = 3, MEANS = 4;
interface Say { likes: number[]; minds: number[]; heat: number }
export const THEMES: Record<Theme, Say> = {
  bread: { likes: [SHOPS, FREED], minds: [FARMERS], heat: 12 },
  land: { likes: [SOLDIERS, FARMERS], minds: [MEANS], heat: 16 },
  debts: { likes: [FARMERS, SHOPS], minds: [MEANS], heat: 24 },
  fathers: { likes: [MEANS, SOLDIERS], minds: [FREED], heat: -6 },
  enemy: { likes: [SOLDIERS, MEANS], minds: [SHOPS], heat: 14 },
  streets: { likes: [SHOPS, MEANS], minds: [FREED], heat: -8 },
  vote: { likes: [FREED, FARMERS], minds: [MEANS], heat: 14 },
  scars: { likes: [SOLDIERS, FARMERS, FREED], minds: [], heat: 18 },
  father: { likes: [MEANS, SHOPS, SOLDIERS], minds: [], heat: 2 },
};
const COMMON: Theme[] = ['bread', 'land', 'debts', 'fathers', 'enemy', 'streets', 'vote'];
const WORD = 0.14, WISH = 1.7, MINDS = 0.075, MISS = 0.03, WORK = 0.085, NAG = 0.03, DRIFT = 0.025, WIT = 0.07, HOME = 0.035, LOST = 0.65;
export const HANDFUL = 6, HOURS = 7, COLD = 22, HOT = 72, COOLS = 5;
export const STORY = 20, HUSH = -17, THROW = 18, STIR = 17, FLUTES = -13;
const skill = (v: number): number => 0.5 + (v - 8) * 0.035;
const heads = (o: Oratio): number => o.benches.reduce((a, b) => a + b.n, 0);
export const sumOf = (o: Oratio, d: number[]): number => o.benches.reduce((a, b, i) => a + b.n * (d[i] ?? 0), 0) / heads(o);
const shareOf = (o: Oratio, k: 'x' | 'x0' = 'x'): number => o.benches.reduce((a, b) => a + b.n * b[k], 0) / heads(o);
/** How much a word does to people so hot. */
export const force = (heat: number): number => 0.08 + clamp(heat, 0, 100) * 0.0185;
/** The chance that it turns into a riot, when they are so hot at the end of a turn. */
export const riotAt = (heat: number): number => clamp((heat - HOT) * 0.022, 0, 0.62);
export type Mood = 'cold' | 'listening' | 'warm' | 'hot' | 'boiling';
export const moodOf = (heat: number): Mood => (heat < COLD ? 'cold' : heat < 45 ? 'listening' : heat < HOT ? 'warm' : heat < 88 ? 'hot' : 'boiling');

/** The crowd comes together. */
export function assemble(s: GameState, o: Oratio): void {
  const pc = player(s), dad = pc.fatherId ? s.people[pc.fatherId] : undefined, own: Theme[] = [];
  if (s.player.decorations?.length || pc.traits.includes('scarred')) own.push('scars');
  if (dad && !dad.alive && dad.offices.some((x) => x.office === 'consul' || x.office === 'praetor')) own.push('father');
  const themes = [...own, ...shuffle(s, COMMON)].slice(0, HANDFUL), known = knows(s);
  // each part has one thing it came to hear about
  const wish = o.benches.map((_b, i) => { const of = themes.filter((t) => THEMES[t].likes.includes(i)); return pick(s, of.length ? of : COMMON.filter((t) => THEMES[t].likes.includes(i))); });
  o.benches.forEach((b, i) => { if (known || i % 2 === 0) b.seen = 1; else delete b.seen; });
  o.of = HOURS;
  o.crowd = { heat: clamp(Math.round(34 + s.player.popularity / 6 + (pc.traits.includes('famed_orator') ? 8 : 0)), 24, 55), themes, wish };
  o.crowd.will = intend(s, o);
}

// ————— what you can say —————
function damp(o: Oratio, d: number[]): number[] {
  const was = shareOf(o) - shareOf(o, 'x0'), by = sumOf(o, d);
  return !by || Math.sign(by) !== Math.sign(was) ? d : d.map((x) => x * clamp((1 - Math.abs(was) / REACH.contio) * 1.8, 0, 1));
}
export interface CrowdLook { p: number; win: number[]; lose: number[]; /** what it does to their temper */ heat: number; missed: number }
export function lookCrowd(s: GameState, o: Oratio, a: CrowdAct): CrowdLook {
  const c = o.crowd!, pc = player(s), say = stat(pc, 'oratory'), zero = o.benches.map(() => 0), f = force(c.heat), room = (x: number) => Math.min(1, (1 - x) / 0.3), left = (x: number) => Math.min(1, x / 0.3), at = c.heckler;
  const loud = at !== undefined ? 0.08 : 0;
  if (a.do === 'speak' && a.on) {
    const t = THEMES[a.on], win = o.benches.map((b, i) => (i === at ? 0 : t.likes.includes(i) ? WORD * f * (b.seen && c.wish[i] === a.on ? WISH : 1) * room(b.x) : t.minds.includes(i) ? -MINDS * f * left(b.x) : 0));
    return { p: clamp(skill(say) + 0.2 - loud + (pc.traits.includes('famed_orator') ? 0.05 : 0), 0.3, 0.94), win: damp(o, win), lose: damp(o, zero.map((_, i) => (t.minds.includes(i) ? -MINDS * f : -MISS))), heat: t.heat, missed: -8 };
  }
  if (a.do === 'story') return { p: clamp(skill((say + stat(pc, 'intrigue')) / 2) + 0.2 - loud + (pc.traits.includes('charismatic') ? 0.06 : 0) - (o.used.wit ?? 0) * 0.15, 0.25, 0.94), win: damp(o, zero.map((_, i) => 0.015 * room(o.benches[i].x))), lose: zero, heat: STORY, missed: -4 };
  if (a.do === 'hush') return { p: 1, win: damp(o, zero.map((_, i) => (c.heat >= HOT - 8 ? 0.025 : 0) * room(o.benches[i].x))), lose: zero, heat: HUSH, missed: 0 };
  const one = (x: number) => damp(o, zero.map((_, i) => (i === at ? x : 0)));
  if (a.do === 'answer') return { p: clamp(skill((say + stat(pc, 'intrigue')) / 2) + 0.18, 0.25, 0.92), win: damp(o, zero.map((_, i) => (i === at ? WIT * 2 * f : 0.012))), lose: one(-WIT), heat: 6, missed: -8 };
  return { p: 1, win: one(-0.05), lose: zero, heat: THROW, missed: 0 };
}
/** Why it cannot be done now; null when it can. */
export function unheard(o: Oratio, a: CrowdAct): string | null {
  const c = o.crowd;
  if (!c || o.over) return 'It is over';
  if (a.do === 'speak') return a.on && c.themes.includes(a.on) ? null : 'They have heard it';
  if (a.do === 'answer' || a.do === 'throw') return c.heckler === undefined ? 'Nobody is shouting' : null;
  return a.do === 'hush' && c.heat < 30 ? 'They are quiet enough' : null;
}
export function sayings(o: Oratio): CrowdAct[] {
  const all: CrowdAct[] = [...(o.crowd?.themes ?? []).map((on): CrowdAct => ({ do: 'speak', on })), { do: 'story' }, { do: 'hush' }, { do: 'answer' }, { do: 'throw' }];
  return all.filter((a) => !unheard(o, a));
}
/** How hot they will be when you and his men are done, if it goes well and if it does not: the window shows it. */
export function heatAfter(s: GameState, o: Oratio, a: CrowdAct, ok = true): number {
  const l = lookCrowd(s, o, a), c = o.crowd!; return clamp(c.heat + (ok ? l.heat : l.missed) + hisHeat(o.crowd!.will) - COOLS, 0, 100);
}
export const hisHeat = (w: CrowdWill | undefined): number => (w?.k === 'stir' ? STIR : w?.k === 'flutes' ? FLUTES : 0);

// ————— his men —————
const foe = (s: GameState, o: Oratio): Person => s.people[o.foe];
/** What his men will do to each part. */
export function hisCrowd(s: GameState, o: Oratio, w = o.crowd?.will): number[] {
  return o.benches.map((b, i) => (w?.k === 'work' && w.at === i ? -WORK * clamp(0.6 + stat(foe(s, o), 'intrigue') * 0.03, 0.7, 1.1) * Math.min(1, b.x / 0.3) : 0));
}
function intend(s: GameState, o: Oratio): CrowdWill {
  const c = o.crowd!, was = c.will?.k, best = o.benches.map((b, i) => ({ v: b.x * b.n * (0.7 + rand(s) * 0.6), i })).filter((x) => x.i !== c.heckler).sort((a, b) => b.v - a.v)[0].i;
  // hot, they are pushed over; cold, they are drawn away
  const list: [CrowdWill, number][] = [[{ k: 'work', at: best }, 3], [{ k: 'heckle', at: best }, c.heckler === undefined ? 3 : 0], [{ k: 'stir' }, c.heat >= 58 ? 3 : 0.4], [{ k: 'flutes' }, c.heat < 45 ? 2.4 : 0.5]];
  const open = list.map(([w, v]): [CrowdWill, number] => [w, w.k === was ? v * 0.4 : v]);
  let r = rand(s) * open.reduce((a, [, v]) => a + v, 0);
  for (const [w, v] of open) { r -= v; if (r <= 0) return w; }
  return open[0][0];
}

// ————— a turn —————
const shift = (o: Oratio, d: number[]): number[] => o.benches.map((b, i) => { const was = b.x; b.x = clamp(b.x + (d[i] ?? 0), 0.02, 0.98); return b.x - was; });
/** You say one thing, his men do theirs, and the crowd is what it is after that. */
export function utter(s: GameState, a: CrowdAct): boolean {
  const o = s.oratio, c = o?.crowd;
  if (!o || !c || unheard(o, a)) return false;
  const l = lookCrowd(s, o, a), ok = l.p >= 1 || rand(s) < l.p;
  let win = l.win;
  // a part whose wish you did not know tells you by its noise
  if (a.do === 'speak' && ok) win = win.map((v, i) => (!o.benches[i].seen && c.wish[i] === a.on && v > 0 ? v * WISH : v));
  const d = shift(o, ok ? win : l.lose), beat: CrowdBeat = { me: a, ok, d, heat: ok ? l.heat : l.missed };
  if (a.do === 'speak') { c.themes = c.themes.filter((t) => t !== a.on); o.benches.forEach((b, i) => { if (THEMES[a.on!].likes.includes(i)) b.seen = 1; }); }
  if (a.do === 'story') o.used.wit = (o.used.wit ?? 0) + 1;
  if (a.do === 'throw' || (a.do === 'answer' && ok)) { delete c.heckler; if (a.do === 'answer') o.shamed = (o.shamed ?? 0) + 1; }
  c.heat = clamp(c.heat + beat.heat, 0, 100);
  // his men
  const w = c.will, hd = shift(o, hisCrowd(s, o, w));
  if (c.heckler !== undefined) { const more = shift(o, o.benches.map((_b, i) => (i === c.heckler ? -NAG : 0))); more.forEach((v, i) => { hd[i] += v; }); }
  if (w?.k === 'heckle') c.heckler = w.at;
  beat.him = w; beat.hheat = hisHeat(w);
  c.heat = clamp(c.heat + beat.hheat - COOLS, 0, 100);
  // cold, they walk off; boiling, it may turn into a riot
  if (c.heat < COLD) { const off = shift(o, o.benches.map(() => -DRIFT)); off.forEach((v, i) => { hd[i] += v; }); c.left = (c.left ?? 0) + 1; beat.left = 1; }
  beat.hd = hd; c.last = beat;
  o.turn++;
  if (chance(s, riotAt(c.heat))) { c.riot = 1; o.over = 1; delete c.will; shift(o, o.benches.map((b) => -Math.max(0, b.x - b.x0) * LOST)); return true; }
  if (o.turn > o.of) stepDown(s); else c.will = intend(s, o);
  return true;
}
/** You step down. Hot, they carry you home on their shoulders; it counts. */
export function stepDown(s: GameState): void {
  const o = s.oratio, c = o?.crowd;
  if (!o || !c || o.over) return;
  o.over = 1; delete c.will;
  if (o.turn > 1 && c.heat >= HOT - 8) shift(o, damp(o, o.benches.map((b) => HOME * Math.min(1, (1 - b.x) / 0.3))));
}
export const carried = (o: Oratio): boolean => !!o.crowd && !o.crowd.riot && o.crowd.heat >= HOT - 8;
