// Practice in the front rank (R749): nobody there has a sign over him, and yet there is something to read in every turn: whose arm is
// up and whom he looks at, who has left himself open, whether they lean, where there is a hole. The turn is out of a fight that was
// fought up to there by the rules of ordo.ts. What a deed is worth is not said by a table: the fight is fought on from there, many
// times over, by a man who looks before he acts, and the deeds that end best are the good ones.
import { chanceOf, deeds, doDeed, fallen, hurtOf, meant, newOrdo, rashDeed, talkOf, wiseDeed, type At, type Deed, type Foe, type Ordo } from '../ordo';
import { rand } from '../rng';
import type { GameState } from '../types';
import type { Dice } from './drill';

export type Moment = 'aimed' | 'aside' | 'open' | 'trick' | 'lean' | 'hole' | 'down' | 'breath';
export const MOMENTS: readonly Moment[] = ['aimed', 'open', 'aside', 'lean', 'trick', 'down', 'hole', 'breath'];
export interface Stand { m: Moment; o: Ordo; worth: [Deed, number][] }
const NAMES = ['Titus', 'Vibius', 'Gnaeus', 'Rufus', 'Marcus', 'Quintus', 'Sextus', 'Aulus', 'Decimus', 'Publius'];
export function newRank(s: Dice): Ordo { const g = s as GameState, k = Math.floor(rand(g) * NAMES.length); return newOrdo(g, { sword: 0.75, pull: 0.75, health: 90, tide: rand(g) * 0.6, /* whoever looked before he did it still failed in his task every other time (R883) */ names: [...NAMES.slice(k), ...NAMES.slice(0, k)], standard: 0 }); }
const up = (o: Ordo): Foe[] => o.foes.filter((f) => f.hp > 0 && f.look === 'raise'), most = (f: Foe): At => (['me', 'left', 'right'] as const).reduce((a, b) => (meant(f, b) > meant(f, a) ? b : a));
/** Everything that is to be read in this turn, the most pressing first. */
export function momentsOf(o: Ordo): Moment[] {
  if (o.over) return []; const l: Moment[] = [], r = up(o);
  if (fallen(o)) l.push('down'); if (o.gap) l.push('hole'); if (o.press) l.push('lean'); if (o.breath <= 0) l.push('breath');
  if (r.some((f) => most(f) === 'me')) l.push('aimed'); else if (r.length) l.push('aside');
  const free = o.foes.find((f) => f.hp > 0 && f.look === 'open'); if (free) l.push(free.lure ? 'trick' : 'open');
  return l;
}
/** ...and only the one that is asked for, so far as that can be: what presses more would hide it. */
const fits = (o: Ordo, m: Moment): boolean => { const l = momentsOf(o), hard = l.filter((x) => ['down', 'hole', 'lean', 'breath'].includes(x)); return l.includes(m) && (hard.length === 0 || (hard.length === 1 && hard[0] === m)) && (m !== 'open' || !l.includes('trick')) && (m !== 'aimed' && m !== 'aside' ? true : !l.includes('open') && !l.includes('trick')); };
/** Whom he will strike is drawn anew, from what can be seen: a man is not blamed for what nobody could know. */
function hidden(s: Dice, o: Ordo): Ordo { const c = JSON.parse(JSON.stringify(o)) as Ordo; for (const f of c.foes) if (f.look === 'raise' && f.b) { let r = rand(s as GameState); for (const k of ['me', 'left', 'right'] as const) { r -= f.b[k]; if (r <= 0) { f.at = k; break; } } } return c; }
const TRIES = 90;
/** how such a day ends: what his comrades say of it, less his wounds, and nothing at all if he is dead */
const end = (o: Ordo): number => (o.dead ? -90 : talkOf(o) - o.hurt * 1.6 - (o.over === 'driven' ? 14 : 0));
export function weigh(o: Ordo): [Deed, number][] {
  const h = [...JSON.stringify([o.turn, o.foes, o.shield, o.breath, o.line])].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619), 2166136261);
  return deeds(o).filter((d) => d !== 'back').map((d): [Deed, number] => { let sum = 0; for (let k = 0; k < TRIES; k++) { const s = { rng: (h + Math.imul(k + 1, 0x9e3779b1)) | 0 }, c = hidden(s, o); doDeed(s as GameState, c, d); while (!c.over) doDeed(s as GameState, c, wiseDeed(c)); sum += end(c); } return [d, sum / TRIES]; }).sort((a, b) => b[1] - a[1]);
}
const NEAR = 0.25;
export const goodDeed = (l: readonly [Deed, number][], d: Deed): boolean => { const v = l.find(([x]) => x === d)?.[1]; return v !== undefined && l[0][1] - v <= Math.max(1, (l[0][1] - l[l.length - 1][1]) * NEAR); };
/** What a moment calls for: what the lesson would have him do. */
export function called(m: Moment, o: Ordo): Deed[] {
  const bare = o.foes.findIndex((f) => f.hp > 0 && f.look === 'open'), arm = o.foes.findIndex((f) => f.hp > 0 && f.look === 'raise' && (most(f) === 'me') === (m === 'aimed')), at = arm >= 0 ? most(o.foes[arm]) : 'me';
  return m === 'aimed' ? ['shield', 'shove'] : m === 'aside' ? (at === 'me' ? [] : [at]) : m === 'open' ? [`foe${bare}` as Deed] : m === 'trick' ? deeds(o).filter((d) => d !== 'back' && d !== `foe${bare}`) : m === 'lean' ? ['shove'] : m === 'hole' ? ['gap'] : m === 'down' ? ['drag'] : ['shield'];
}
/** the deed that he is told of when his own was not good: the one that the moment calls for, if it is as good as the best */
export const wiser = (m: Moment, o: Ordo, worth: [Deed, number][]): Deed => called(m, o).find((d) => goodDeed(worth, d) && m !== 'trick') ?? worth[0][0];
/** Where the fight itself says otherwise (it is the last turn, or he is half dead), it is no example of it. */
const teaches = (m: Moment, o: Ordo, worth: [Deed, number][]): boolean => (m === 'trick' ? called(m, o).includes(worth[0][0]) : called(m, o).some((d) => goodDeed(worth, d)));
export function stand(s: Dice, m: Moment): Stand {
  let last: Stand | undefined, tries = 0; for (let i = 0; i < 3000; i++) { const o = newRank(s), n = Math.floor(rand(s as GameState) * 5); for (let t = 0; t < n && !o.over; t++) doDeed(s as GameState, o, rand(s as GameState) < 0.5 ? wiseDeed(o) : rashDeed(s as GameState, o)); if (o.over || !fits(o, m)) continue; o.says = ['You are the one in the red ring. Choose one thing to do']; o.blows = []; o.kills = o.saved = o.covered = o.went = o.wounds = o.lostMen = o.fell = 0; delete o.out; delete o.felled; /* he is told what he did here, and not before */ last = { m, o, worth: weigh(o) }; if (teaches(m, o, last.worth) || ++tries > 7) return last; }
  if (last) return last; throw new Error(`no ${m}`);
}
/** all of them once, the first an easy one */
export function rankRow(s: Dice): Moment[] { const l = [...MOMENTS]; for (let i = l.length - 1; i > 1; i--) { const j = 1 + Math.floor(rand(s as GameState) * i); [l[i], l[j]] = [l[j], l[i]]; } return l; }
const tenth = (p: number): string => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][Math.max(0, Math.min(10, Math.round(p * 10)))], pct = (p: number): string => `${Math.round(p * 100)}%`;
/** What there was to be read, with the numbers of the turn itself. */
export function readingOf(m: Moment, o: Ordo): string {
  const r = up(o), at = r.find((f) => most(f) === 'me'), aside = r.find((f) => most(f) !== 'me'), i = o.foes.findIndex((f) => f.hp > 0 && f.look === 'open'), man = (k: At): string => (k === 'me' ? 'you' : o[k].name);
  if (m === 'aimed' && at) return `He looks at you: ${tenth(meant(at, 'me'))} in ten he strikes you.`;
  if (m === 'aside' && aside) return `He looks at ${man(most(aside))}: ${tenth(meant(aside, most(aside)))} in ten he strikes there.`;
  if (m === 'open' && i >= 0) return `He was open: ${pct(chanceOf(o, `foe${i}` as Deed))} to hit him, and not ${pct(chanceOf({ ...o, foes: o.foes.map((f, k) => (k === i ? { ...f, look: 'ready' as const } : f)) }, `foe${i}` as Deed))}.`;
  if (m === 'trick') return 'A sly man opens his guard: mostly it is a trick.';
  if (m === 'lean') return `They lean: a shove or a blow holds them. Shove: ${pct(chanceOf(o, 'shove'))}.`;
  if (m === 'hole') return `The hole is there one turn: ${pct(chanceOf(o, 'gap'))} to get in.`;
  if (m === 'down') { const k = fallen(o)!; return `${o[k].name} can be reached for two turns, and then no more.`; }
  return `Out of breath you strike at ${pct(chanceOf(o, 'shove'))}, and not ${pct(chanceOf({ ...o, breath: 3 }, 'shove'))}.`;
}
/** What came of it (R884): in the line it is this that counts, and not whether another deed would have been the better one. */
export interface Came { killed: number; cut: number; saved: string[]; stopped: number; gaps: number; hit: number; /** men beside him who were hit, and who went down */ mates: number; down: string[]; /** who was left on the ground */ lost: string[]; line: number; dead?: true }
export const NOTHING: Came = { killed: 0, cut: 0, saved: [], stopped: 0, gaps: 0, hit: 0, mates: 0, down: [], lost: [], line: 0 };
export function rankCame(was: Ordo, now: Ordo): Came {
  const hit = (on: unknown): boolean => now.blows.some((b) => b.on === on && b.hit), own = (k: 'left' | 'right'): boolean => was[k].hp > 0 && now[k].name === was[k].name, fell = (['left', 'right'] as const).filter((k) => own(k) && now[k].hp <= 0);
  const kills = now.kills - was.kills; return { killed: kills, cut: !kills && now.blows.some((b) => typeof b.on === 'number' && b.hit) ? 1 : 0, saved: (now.out ?? []).slice((was.out ?? []).length), stopped: now.covered - was.covered + (now.last === 'shield' && now.blows.some((b) => b.on === 'me') && !hit('me') ? 1 : 0), gaps: now.went - was.went, hit: now.wounds - was.wounds, mates: (['left', 'right'] as const).filter((k) => hit(k) && !fell.includes(k)).length, down: fell.map((k) => was[k].name), lost: now.gone.slice(was.gone.length).filter((n) => !fell.some((k) => was[k].name === n)), line: now.line - was.line, ...(now.dead ? { dead: true as const } : {}) };
}
export const added = (a: Came, b: Came): Came => ({ killed: a.killed + b.killed, cut: a.cut + b.cut, saved: [...a.saved, ...b.saved], stopped: a.stopped + b.stopped, gaps: a.gaps + b.gaps, hit: a.hit + b.hit, mates: a.mates + b.mates, down: [...a.down, ...b.down], lost: [...a.lost, ...b.lost], line: a.line + b.line, ...(a.dead || b.dead ? { dead: true as const } : {}) });
/** It went well: he did them more harm than they did him and his. Nobody hurt is well too. */
export const wentWell = (c: Came): boolean => !c.dead && c.killed * 3 + c.cut + c.saved.length * 3 + c.stopped + c.gaps * 3 + Math.max(0, c.line) - c.hit * 2 - c.mates - c.down.length * 2 - c.lost.length * 3 - Math.max(0, -c.line) >= 0;
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], num = (n: number): string => NUM[n] ?? String(n), list = (l: string[]): string => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`), times = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${num(n)} times`);
/** ...in words: the good, and what it cost. */
export function goodOf(c: Came): string[] { return [c.killed && `killed ${num(c.killed)}`, c.saved.length && `saved ${list(c.saved)}`, c.gaps && 'broke into their line', c.cut && `wounded ${num(c.cut)}`, c.stopped && `stopped ${c.stopped === 1 ? 'a blow' : `${num(c.stopped)} blows`}`].filter((x): x is string => !!x); }
export function costOf(c: Came): string[] { const down = c.down.filter((n) => !c.lost.includes(n) && !c.saved.includes(n)); return [c.dead ? 'You are dead' : c.hit && `You were hit${c.hit > 1 ? ` ${times(c.hit)}` : ''}`, down.length && `${list(down)} went down`, c.lost.length && `${list(c.lost)} was left behind`.replace(/( and .*) was/, '$1 were'), c.mates && (c.mates === 1 ? 'A man beside you was hit' : `The men beside you were hit ${times(c.mates)}`)].filter((x): x is string => !!x); }
export const handWords = (c: Came, n = 3): string => { const l = goodOf(c).slice(0, n); return l.length ? `You ${list(l)}` : c.line > 0 ? 'You pushed them back' : c.hit || c.dead || c.mates || c.down.length || c.lost.length ? '' : 'Nobody was hurt'; };
export { wiseDeed as rankAdvice };
/** The man to go for: he is half dead already, or stands open, and the blow is a good one (R884). A shove wins ground, and nobody is talked about for shoving. */
function prey(o: Ordo): number | undefined {
  if (o.breath <= 0 || fallen(o) || o.gap || o.health - o.hurt < 40 || o.standard === 'down') return undefined;
  const l = o.foes.map((f, i) => ({ f, i, p: chanceOf(o, `foe${i}` as Deed) })).filter(({ f, i, p }) => f.hp > 0 && !f.lure && p >= 0.62 && hurtOf(o, `foe${i}` as Deed) < 0.4 && (f.hp === 1 || (f.look === 'open' && f.kind !== 'brute') || p >= 0.7)); return l.sort((a, b) => b.p + (b.f.hp === 1 ? 0.3 : 0) + (b.f.look === 'open' ? 0.2 : 0) - a.p - (a.f.hp === 1 ? 0.3 : 0) - (a.f.look === 'open' ? 0.2 : 0))[0]?.i;
}
/** One good deed now, and why, by what can be seen (R883). */
export function rankTip(o: Ordo): { act: Deed; line: string } | undefined {
  if (o.over) return undefined; const kill = prey(o), d = kill !== undefined ? `foe${kill}` as Deed : wiseDeed(o), l = momentsOf(o), down = fallen(o), i = d.startsWith('foe') ? Number(d[3]) : -1;
  const line = i >= 0 ? (o.foes[i].hp === 1 ? 'He is wounded, and one more blow kills him' : o.foes[i].look === 'open' ? 'His guard is open, and a blow may kill him' : 'He is the easiest to hit now') : d === 'left' || d === 'right' ? `They may strike ${o[d].name}, and your shield stops it`
    : d === 'shield' ? (o.breath <= 0 ? 'You are out of breath, and it comes back behind it' : l.includes('aimed') ? 'An arm is raised over you' : 'Nothing better is open now')
    : d === 'shove' ? (o.press ? 'They lean on the rank, and this holds them' : o.aim === 'break' ? 'Your task is to push them back' : 'It pushes their line back')
    : d === 'gap' ? 'There is a hole in their line, for this turn only' : d === 'drag' ? `${down ? o[down].name : 'He'} is down, and can still be saved` : d === 'standard' ? 'It is down, and everybody looks for it' : d === 'lead' ? 'Your men will follow you in' : 'You are badly hurt';
  return { act: d, line };
}
