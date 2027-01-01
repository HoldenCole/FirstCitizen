// The three rules of a battle, taught before anything is asked (R880). Practice began with a riddle ("What are they about?"), and nobody
// had said what beats what. Here their next move is shown, as it never is in a battle, and one order beats it: three rounds, one rule each.
import type { Acies, Act, FoeAct } from '../acies';
import * as Sea from '../navalia';
import type { Navalia, Signal } from '../navalia';
import * as Wall from '../obsidio';
import type { Move, Obsidio } from '../obsidio';
import { specimen, type Signed } from './drill';

export interface Rule { his: FoeAct; act: Act; /** what is said before the order */ line: string; /** ...and when it was the right one */ why: string }
export const RULES: readonly Rule[] = [
  { his: 'rest', act: 'press', line: 'They are resting. Press: go at them now.', why: 'Men who wait are caught unready. Press beats them' },
  { his: 'press', act: 'hold', line: 'They come on. Hold: stand firm, and let them come.', why: 'They ran on to firm shields. Hold beats men who come on' },
  { his: 'charge', act: 'give', line: 'They charge. Give ground: let the charge run out.', why: 'The charge found nobody, and they are tired. Give ground beats it' },
];
/** Three bodies of each side; only your middle takes orders, and only those before it do anything. */
export function taughtField(r: Rule): Acies {
  const a = specimen('field', ['', '', '']) as Acies;
  a.rule = 'drill'; a.mark = { at: 1 }; a.keen = true; a.plan = a.foe.map((_b, i) => ({ act: i === 1 ? r.his : 'stand' }));
  a.foe.forEach((b) => { b.tired = r.his === 'rest' ? 50 : 10; delete b.horse; }); a.land = a.land.map(() => 'open'); return a;
}
/** What he ordered, and what came of it in plain figures. */
export function taughtWords(r: Rule, a: Acies, act: string): { good: boolean; line: string } {
  const good = act === r.act, me = Math.round(a.last?.mine[1] ?? 0), he = Math.round(a.last?.foe[1] ?? 0);
  return { good, line: `${good ? `${r.why}.` : r.line} You lost ${me}, they lost ${he}.` };
}
/** how many of a line must run before the day is lost */
export const mostOf = (n: number): number => Math.ceil(n / 2);
const COUNT = ['none', 'one', 'two', 'three', 'four', 'five'];
/** How a battle is won. It stood nowhere. */
export const goalOf = (a: Acies): string => `To win: make ${COUNT[mostOf(a.foe.length)]} of their ${COUNT[a.foe.length]} run, or have the stronger line at dark.`;

// —— a wall and the water (R883) ——
// These had no lesson at all: they began with the riddle of the signs, and whoever answered every sign as the table says won one siege in
// ten, for a town is not taken by answers. It is taken by a ram that is kept alive, and a storm where few men stand. Now that is said first.

type Any = Acies | Obsidio | Navalia;
/** One thing that is taught: the one order that is right there, and what else does as well. */
export interface Lesson { act: string; also?: readonly string[]; line: string; why: string; make: () => Any; /** what their place shows, where it would show nothing */ does?: string; /** why another order is not it */ not?: Record<string, string> }
const wall = (side: 'out' | 'in', f: (o: Obsidio) => void): (() => Obsidio) => () => {
  const o = specimen(side, ['', '', '']) as Obsidio; o.turn = 2; o.rule = 'drill'; o.plan = []; o.in.q = o.out.q = 1; o.ring = 0;
  o.posts.forEach((p, i) => { p.wall = i === 1 ? 70 : 100; p.men = 80; delete p.work; }); f(o); return o;
};
const water = (f: (n: Navalia) => void): (() => Navalia) => () => { const n = specimen('sea', ['', '', '', '', '']) as Navalia; n.turn = 2; n.rule = 'drill'; n.plan = []; n.foe.forEach((b) => { b.q = 1; }); f(n); return n; };
const only = <T extends { act: string }>(l: T[], on: (x: T) => boolean): T[] => l.filter((x) => on(x) && !['scout', 'reserve', 'ring', 'herald', 'ration', 'treat'].includes(x.act));
Wall.OWN.drill = { moves: (o, at, side, l) => (side !== o.side ? l : at === 1 ? only(l, (m) => m.at === 1) : []) };
Sea.OWN.drill = { signals: (_n, lane, l) => (lane === 2 ? only(l, () => true) : []) };
export const COURSE: Record<Signed, readonly Lesson[]> = {
  field: RULES.map((r): Lesson => ({ act: r.act, line: r.line, why: r.why, make: () => taughtField(r), does: r.his === 'rest' ? 'resting' : r.his === 'press' ? 'coming on' : 'charging' })),
  out: [
    { act: 'ram', line: 'The gate is shut. Bring up a ram: it breaks the gate.', why: 'It now strikes the gate every round, by itself', make: wall('out', () => {}), not: { tower: 'A tower takes three rounds', mine: 'A mine takes four rounds' } },
    { act: 'shoot', line: 'They throw fire at your ram. Shoot at the wall: they duck.', why: 'Men who duck throw badly, and the ram still stands', make: wall('out', (o) => { o.posts[1].wall = 45; o.posts[1].work = { kind: 'ram', done: 1, hp: 24 }; o.plan = [{ at: 1, act: 'fire' }]; }), not: { storm: 'The wall still stands', guard: 'Nobody came out: they threw fire from above' } },
    { act: 'guard', line: 'They come out to burn your ram. Stand guard beside it.', why: 'Your men were waiting for them, and the ram still stands', make: wall('out', (o) => { o.posts[1].wall = 45; o.posts[1].work = { kind: 'ram', done: 1, hp: 30 }; o.plan = [{ at: 1, act: 'sally' }]; }), not: { storm: 'The wall still stands', shoot: 'They ran to the ram under your arrows' } },
    { act: 'storm', line: 'The gate is broken, and few men stand there. Storm it.', why: 'Your men are in, and the town is yours', make: wall('out', (o) => { o.posts[1].wall = 18; o.posts[1].fell = true; o.posts[1].men = 20; }), not: { shoot: 'The way in is open now, and you stayed outside', guard: 'The way in is open now, and you stayed outside' } },
  ],
  in: [
    { act: 'man', line: 'They bring ladders, and few men stand there. Send men here.', why: 'Men from the other walls ran there, and threw them back', make: wall('in', (o) => { o.posts[1].wall = 45; o.posts[1].men = 10; o.plan = [{ at: 1, act: 'storm' }]; }), not: { sally: 'They climbed in where your men had left', mend: 'Stones do not stop men on ladders' } },
    { act: 'fire', also: ['sally'], line: 'Their ram breaks your gate. Throw fire: what is of wood burns.', why: 'The ram is burnt, and your gate is safe', make: wall('in', (o) => { o.posts[1].work = { kind: 'ram', done: 1, hp: 24 }; }), does: 'a ram at the gate', not: { man: 'Men on the wall do not stop a ram' } },
    { act: 'mend', line: 'Your gate is nearly broken, and they rest. Mend it now.', why: 'Every round of rest gives the wall back some of its stones', make: wall('in', (o) => { o.posts[1].wall = 30; }), does: 'resting', not: { man: 'Nobody is climbing there', sally: 'The gate is no better for it' } },
  ],
  sea: [
    { act: 'shear', line: 'They lie still. Shear their oars: then they cannot turn.', why: 'Ships without oars cannot get out of the way', make: water((n) => { n.foe[2].oars = 62; }), does: 'lying still' },
    { act: 'ram', line: 'Their oars are broken, and they cannot turn. Ram them.', why: 'The ram went in at the side, and they are sinking', make: water((n) => { n.foe[2].oars = 15; n.foe[2].hull = 24; }) },
    { act: 'fire', line: 'The wind blows from you to them. Throw fire.', why: 'With the wind, fire burns them and never you', make: water((n) => { n.wind = n.next = 'ours'; n.foe[2].hull = 28; }) },
  ],
};
/** What came of the one order: in the words of the lesson, and then in a figure. */
export function cameOf(k: Signed, i: number, x: Any, act: string): { good: boolean; line: string } {
  if (k === 'field') return taughtWords(RULES[i], x as Acies, act);
  const r = COURSE[k][i], good = act === r.act || !!r.also?.includes(act); return { good, line: good ? `${r.why}.` : `${r.not?.[act] ?? burnt(x) ?? 'That does not help here'}. ${r.line}` };
}
const burnt = (x: Any): string | undefined => (x.last as { says?: string[] } | undefined)?.says?.find((t) => / is burnt$/.test(t));
/** The rules of each in a line, for the end of a lost day. */
export const IN_SHORT: Record<Signed, string> = {
  field: 'Press those who wait, hold against those who come on, give ground to a charge.',
  out: 'Break the gate with a ram, keep it from fire, and storm where few men stand.',
  in: 'Men against ladders, fire against rams, and mend the wall when they rest.',
  sea: 'Shear their oars, ram whoever cannot turn, and throw fire with the wind.',
};

// —— what to do now, in the first whole fight ——
/** One good order, and why, by what can be seen: the lesson's own rules, said again where they are wanted. */
export interface Tip { at: number; act: string; to?: number; line: string }
const firstOf = <T extends { act: string }>(l: readonly T[], act: string): T | undefined => l.find((x) => x.act === act);
export function wallTips(o: Obsidio): Tip[] {
  const out: Tip[] = [], by = [1, 0, 2], sign = (i: number): string => o.mind?.sign[i] ?? '', put = (i: number, act: Move['act'], line: string): boolean => { if (out.length >= Wall.ORDERS || !firstOf(Wall.movesFor(o, i), act)) return false; out.push({ at: i, act, line }); return true; };
  if (o.side === 'out') {
    const few = by.filter((i) => o.posts[i].wall <= Wall.BREACH || (o.posts[i].work?.kind === 'tower' && Wall.isReady(o, i)) || o.posts[i].men < 40).sort((a, b) => o.posts[a].men - o.posts[b].men)[0];
    if (few !== undefined) { put(few, 'storm', o.posts[few].wall <= Wall.BREACH ? 'The wall is open there' : o.posts[few].men < 40 ? 'Few men stand there' : 'The tower is at the wall'); put(few, 'shoot', 'It covers the men who climb'); return out; }
    for (const i of by) if (o.posts[i].work) { const s = sign(i); if (s === 'gate' || s === 'hammers') put(i, 'guard', s === 'gate' ? 'They may come out and burn your work' : 'They may dig for your mine'); else put(i, 'shoot', s === 'torches' ? 'They may throw fire at your work' : 'It covers your work, and thins the men there'); }
    for (const i of by) if (!o.posts[i].work) put(i, 'ram', out.length || o.turn > 1 ? 'A second work, if the first one burns' : 'The gate must be broken first');
    put(1, 'shoot', 'It thins the men there'); return out;
  }
  for (const i of by) if (sign(i) === 'ladders') put(i, 'man', 'They have ladders ready there');
  for (const i of by) if (o.posts[i].work && Wall.seesMine(o, i)) { const w = o.posts[i].work!.kind; if (w === 'mine') put(i, 'counter', 'They dig under the wall there'); else put(i, 'fire', w === 'ram' ? 'Their ram breaks the wall there' : 'Their tower comes up there'); }
  for (const i of by) if (o.posts[i].wall < 60) put(i, 'mend', 'The wall is weak there');
  for (const i of by) if (sign(i) === 'quiet') put(i, 'sally', 'Nobody seems to be on guard there');
  for (const i of by) put(i, 'man', 'Nothing else is urgent'); return out;
}
export function seaTips(n: Navalia): Tip[] {
  const out: Tip[] = [], by = [2, 1, 3, 0, 4], sign = (i: number): string => n.mind?.sign[i] ?? '', put = (i: number, act: Signal['act'], line: string): void => { const o = firstOf(Sea.signalsFor(n, i), act); if (o && out.length < Sea.SIGNALS && !out.some((x) => x.at === i || (act === 'fire' && x.act === act))) out.push({ at: i, act, ...(o.to !== undefined ? { to: o.to } : {}), line }); };
  for (const i of by) if (n.reserve && !out.length && (!n.mine[i].up || n.mine[i].hull < 45)) put(i, 'reserve', n.mine[i].up ? 'Your ships there are near sinking' : 'The line is open there');
  for (const i of by) if (n.mine[i].up && !n.foe[i].up) put(i, 'round', 'Nobody is left before them');
  for (const i of by) if (n.locked[i]) { if (n.mine[i].men >= n.foe[i].men * 0.75) put(i, 'board', 'The ships are tied together, and you have the men'); else put(i, 'cut', 'The ships are tied together, and they have more men'); }
  if (n.wind === 'ours') for (const i of by) if (!n.locked[i] && n.foe[i].up && n.mine[i].up) put(i, 'fire', 'The wind is behind you');
  for (const i of by) if (n.foe[i].up && n.foe[i].oars < 36) put(i, 'ram', 'Their oars are broken, and they cannot turn');
  for (const i of by) if (sign(i) === 'swing') put(i, 'ram', 'They turn, and show you their side');
  for (const i of by) if (sign(i) !== 'oars') put(i, 'shear', 'Without oars they cannot turn from a ram');
  for (const i of by) put(i, 'ram', 'They may row at you: meet them'); return out;
}
