// Conquest: a war that comes from outside, as a text or a file, is looked through at the door (R741). It is only data and is
// never run; but its words are printed and its numbers index lists, so whatever is not such a war is sent back whole: a name
// with a mark of the page's own language in it, a place that is not on the map, an army of a thousand bands, a turn that is not one.
import { isPace } from './usus';
import { sane as duelSane } from './duel';
import { FIGURES, type Figure } from '../ductus';
import type { Kind, War } from '../../data/conquest';
import type { Conquest } from './state';

const KINDS: readonly Kind[] = ['foot', 'horse', 'light', 'guard', 'beasts'], TRICKS = ['ambush', 'night', 'gate', 'fresh', 'omen'], LAND = ['open', 'rise', 'crag', 'wood', 'ford', 'marsh', 'ditch', 'bridge'];
export const LONGEST = 600_000;
type Bag = Record<string, unknown>;
const bag = (x: unknown): x is Bag => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x: unknown, lo: number, hi: number): boolean => typeof x === 'number' && x >= lo && x <= hi;
const whole = (x: unknown, lo: number, hi: number): boolean => num(x, lo, hi) && Number.isInteger(x);
const list = (x: unknown, most: number, ok: (y: unknown) => boolean): boolean => Array.isArray(x) && x.length <= most && x.every(ok);
const maybe = (x: unknown, ok: (y: unknown) => boolean): boolean => x === undefined || x === null || ok(x);
const text = (x: unknown): boolean => typeof x === 'string' && x.length <= 400;
const pair = (x: unknown, lo: number, hi: number): boolean => list(x, 2, (y) => num(y, lo, hi)) && (x as unknown[]).length === 2;
/** Nothing in it that is no plain data: no mark of HTML in any word, no number without an end, no name that reaches behind an object. */
export function plain(x: unknown, deep = 0): boolean {
  if (deep > 14) return false;
  if (x === null || typeof x === 'boolean') return true;
  if (typeof x === 'number') return Number.isFinite(x);
  if (typeof x === 'string') return x.length <= 4000 && !/[<>"\u0000-\u0008]/.test(x);
  if (Array.isArray(x)) return x.length <= 4000 && x.every((y) => plain(y, deep + 1));
  return bag(x) && Object.keys(x).length <= 400 && Object.entries(x).every(([k, y]) => !['__proto__', 'constructor', 'prototype'].includes(k) && !/[<>"]/.test(k) && plain(y, deep + 1));
}
const body = (x: unknown): boolean => bag(x) && num(x.str, 0, 200) && num(x.nerve, 0, 200) && num(x.tired, 0, 100) && num(x.pos, -4, 4) && num(x.q, 0, 99) && typeof x.up === 'boolean';
const squad = (x: unknown): boolean => bag(x) && num(x.hull, 0, 200) && num(x.men, 0, 200) && num(x.oars, 0, 200) && (x.kind === 'heavy' || x.kind === 'light') && num(x.pos, -4, 4) && num(x.q, 0, 99);
const post = (x: unknown): boolean => bag(x) && num(x.wall, 0, 200) && num(x.men, -50, 400) && maybe(x.work, (w) => bag(w) && ['ram', 'tower', 'mine'].includes(w.kind as string) && num(w.done, 0, 20));
const yes = (y: unknown): boolean => typeof y === 'boolean';
const five = (x: unknown, ok: (y: unknown) => boolean, n = 5): boolean => list(x, n, ok) && (x as unknown[]).length === n;
/** what a siege or a fleet keeps of its beginning: what each side brought */
const brought = (x: unknown): boolean => maybe(x, (y) => bag(y) && Object.values(y).every((z) => num(z, 1, 999)));
/** a battle that is being fought: the field, the wall or the sea */
export function battle(x: unknown): boolean {
  if (!bag(x) || !whole(x.turn, 0, 40) || !whole(x.of, 1, 40) || !list(x.plan, 9, bag)) return false;
  if ('posts' in x) return five(x.posts, post, 3) && bag(x.out) && bag(x.in) && num(x.out.men, -50, 400) && num(x.in.heart, -50, 200) && ['out', 'in'].includes(x.side as string) && num(x.food, 0, 60) && num(x.ring, 0, 9) && brought(x.from) && maybe(x.went, (l) => list(l, 3, (y) => y === null || whole(y, 0, 40)));
  if ('locked' in x) return five(x.mine, squad) && five(x.foe, squad) && five(x.locked, (y) => typeof y === 'boolean') && brought(x.from);
  const n = Array.isArray(x.mine) ? x.mine.length : 0; return (n === 3 || n === 5) && maybe(x.mist, (y) => whole(y, 1, 40)) && maybe(x.heat, (y) => typeof y === 'boolean') && maybe(x.man, (m) => n === 5 && bag(m) && FIGURES.includes(m.k as Figure) && whole(m.on, 1, 40) && maybe(m.seen, (y) => whole(y, 1, 40))) && maybe(x.moves, (y) => whole(y, 0, 40)) && five(x.mine, body, n) && five(x.foe, body, n) && five(x.land, (y) => LAND.includes(y as string), n);
}
/** Is this a war as the game writes it, on that map? */
export function sane(c: Conquest, w: War): boolean {
  if (!plain(c)) return false;
  const x = c as unknown as Bag, at = (k: unknown): boolean => typeof k === 'string' && Object.prototype.hasOwnProperty.call(w.places, k), side = (k: unknown): boolean => k === 0 || k === 1;
  const unit = (u: unknown): boolean => bag(u) && KINDS.includes(u.k as Kind) && num(u.men, 0, 200) && num(u.vet, 0, 99) && maybe(u.name, text) && maybe(u.title, text);
  const army = (a: unknown): boolean => bag(a) && whole(a.id, 0, 1e6) && side(a.side) && at(a.at) && list(a.units, 24, unit) && bag(a.chief) && text(a.chief.name) && num(a.chief.health, -200, 200) && maybe(a.chief.knows, (z) => list(z, 20, text)) && maybe(a.aide, (y) => bag(y) && text(y.name) && maybe(y.health, (z) => num(z, 0, 200)) && maybe(y.knows, (z) => list(z, 20, text)) && maybe(y.wins, (z) => num(z, 0, 999))) && num(a.steps, -9, 9) && maybe(a.watch, at) && maybe(a.back, at) && maybe(a.beaten, (y) => bag(y) && at(y.at) && num(y.on, 0, 200));
  /** one turn of the account (tale.ts): its lines are printed, and its numbers are added up (R789) */
  const tale = (y: unknown): boolean => bag(y) && num(y.t, 0, 1e4) && num(y.a, 0, 100) && num(y.b, 0, 100) && [y.well, y.ill].every((z) => maybe(z, (l) => list(l, 40, text))) && [y.ran, y.said].every((z) => maybe(z, text)) && maybe(y.sum, (z) => list(z, 3, (n) => num(n, -300, 300)) && (z as unknown[]).length === 3) && maybe(y.miss, (z) => Array.isArray(z) && z.length === 3 && num(z[0], 0, 99) && text(z[1]) && num(z[2], 0, 300));
  const fight = (f: unknown): boolean => bag(f) && ['field', 'siege', 'sea'].includes(f.kind as string) && at(f.at) && at(f.from) && whole(f.mine, -1, 1e6) && maybe(f.foe, (y) => whole(y, -1, 1e6)) && num(f.p, 0, 1) && maybe(f.hand, (h) => bag(h) && whole(h.kills, 0, 999) && maybe(h.rival, text)) && list(f.used, 5, (y) => TRICKS.includes(y as string)) && list(f.hisUsed, 5, (y) => TRICKS.includes(y as string)) && maybe(f.a, battle) && maybe(f.x, battle) && maybe(f.d, (y) => duelSane(y)) && maybe(f.champ, (y) => y === true) && maybe(f.told, (y) => list(y, 200, tale))
    && [f.line, f.his].every((l) => maybe(l, (y) => bag(y) && list(y.at, 24, (z) => whole(z, 0, 5))));
  const tally = (t: unknown): boolean => bag(t) && Object.values(t).every((y) => num(y, -999, 9999)), news = (l: unknown): boolean => list(l, 60, (n) => bag(n) && at(n.at) && text(n.text)), word = (l: unknown): boolean => list(l, 400, text), orders = (l: unknown): boolean => list(l, 12, (o) => bag(o) && text(o.act) && [o.lane, o.to, o.at].every((z) => maybe(z, (y) => whole(y, -1, 5))));
  // what a war keeps in mind beside its towns and its armies; all of it may be missing
  const opt = (y: unknown, ok: (z: unknown) => boolean): boolean => y === undefined || ok(y), each = (y: unknown, ok: (z: unknown) => boolean): boolean => bag(y) && Object.values(y).every(ok), n = (y: unknown): boolean => num(y, -9999, 9999), nums = (y: unknown): boolean => each(y, n);
  const mind = (y: Bag): boolean => opt(y.habit, word) && opt(y.ways, bag) && opt(y.heard, word) && opt(y.did, (l) => five(l, nums, 2)) && opt(y.sailed, (l) => five(l, yes, 2)) && opt(y.held, (l) => list(l, 99, (h) => bag(h) && text(h.name) && side(h.of))) && opt(y.lost, (l) => list(l, 99, (h) => bag(h) && text(h.title) && side(h.of) && KINDS.includes(h.k as Kind))) && opt(y.vow, nums)
    && opt(y.shut, (h) => bag(h) && at(h.a) && at(h.b) && n(h.until)) && opt(y.levies, (l) => pair(l, 0, 99)) && opt(y.sunk, (l) => pair(l, 0, 999)) && opt(y.fallen, (l) => pair(l, 0, 999)) && opt(y.fresh, n) && opt(y.bent, (b) => each(b, (h) => bag(h) && text(h.plan) && n(h.since) && n(h.had) && opt(h.past, (l) => list(l, 99, (q) => Array.isArray(q) && text(q[0]) && n(q[1]))) && opt(h.heard, text))) && opt(y.lean, (l) => each(l, side)) && opt(y.luck, nums)
    && opt(y.grip, (g) => n(g)) && opt(y.habits, (h) => bag(h) && n(h.n) && nums(h.of)) && opt(y.first, (q) => at(q)) && opt(y.seen, (l) => each(l, (g) => bag(g) && at(g.at) && n(g.turn) && n(g.n))) && opt(y.riders, (g) => bag(g) && at(g.at) && n(g.turn)) && opt(y.own, (o) => bag(o) && opt(o.dog, (d) => Array.isArray(d) && d.length === 2 && d.every(n))) && opt(y.dux, (d) => bag(d) && opt(d.battles, (l) => pair(l, 0, 9999))) && opt(y.usus, isPace) && opt(y.captain, (h) => bag(h) && text(h.name) && num(h.health, -200, 200)) && opt(y.column, (h) => bag(h) && whole(h.id, 0, 1e6) && [h.won, h.lost, h.kept, h.failed].every((z) => num(z, 0, 999)) && opt(h.asked, n) && opt(h.first, at) && opt(h.want, (q) => bag(q) && at(q.at) && n(q.until))) && opt(y.sent, (l) => five(l, yes, 2)) && opt(y.ill, (l) => pair(l, 0, 999)) && opt(y.how, (h) => ['map', 'army', 'end', 'terms'].includes(h as string));
  // two at one war: what waits for the other, and the battle between them
  const asks = (l: unknown): boolean => list(l, 24, (k) => bag(k) && text(k.id) && opt(k.at, at) && opt(k.army, n) && opt(k.who, text) && opt(k.n, n) && opt(k.pick, word));
  const duel = (d: unknown): boolean => bag(d) && side(d.at) && five(d.ready, yes, 2) && five(d.offer, yes, 2) && maybe(d.given, (g) => bag(g) && side(g.by) && orders(g.orders)) && maybe(d.says, (l) => five(l, word, 2)) && maybe(d.turn, (y) => whole(y, 0, 40)) && opt(d.p, (y) => num(y, 0, 1)) && maybe(d.own, (o) => bag(o) && [o.lead, o.voice, o.hits].every((y) => num(y, -9, 99)) && list(o.seen, 9, (y) => whole(y, -9, 40)) && [o.shotAt, o.tuskAt].every((l) => maybe(l, (y) => list(y, 5, (z) => num(z, 0, 24)))) && [o.volleys, o.tusks].every((y) => maybe(y, (z) => num(z, 0, 99))));
  const both = (t: unknown): boolean => bag(t) && side(t.first) && [t.letter, t.sent, t.closed].every((y) => maybe(y, (z) => z === true)) && bag(t.away) && opt(t.away.tally, tally) && mind(t.away) && opt(t.away.asks, asks) && maybe(t.duel, duel) && maybe(t.told, news);
  return side(x.me) && ['easy', 'even', 'hard'].includes(x.level as string) && num(x.seed, -4294967296, 4294967296) && num(x.rng, -4294967296, 4294967296) && whole(x.turn, 1, 99) && whole(x.of, 1, 99) && whole(x.next, 0, 1e6)
    && bag(x.towns) && Object.entries(x.towns).every(([k, t]) => at(k) && bag(t) && [0, 1, 2].includes(t.owner as number) && num(t.garr, 0, 20) && maybe(t.bare, (y) => num(y, 0, 999)))
    && list(x.armies, 24, army) && new Set(c.armies.map((a) => a.id)).size === c.armies.length && pair(x.silver, -999, 9999) && pair(x.ships, -9, 99)
    && list(x.strat, 2, (y) => maybe(y, (z) => TRICKS.includes(z as string))) && list(x.hired, 200, text) && ['mine', 'his', 'over'].includes(x.phase as string) && list(x.queue, 24, (y) => whole(y, 0, 1e6))
    && list(x.plan, 24, (p) => bag(p) && at(p.to)) && news(x.news) && tally(x.tally) && maybe(x.won, side)
    && opt(x.two, both) && opt(x.asks, asks) && mind(x) && opt(x.fight, fight) && opt(x.due, (y) => y === true) && opt(x.eve, (e) => bag(e) && at(e.at) && ['field', 'siege', 'sea'].includes(e.kind as string) && yes(e.won) && [e.bands, e.hisBands].every((y) => num(y, 0, 999)) && [e.mine, e.foe].every((y) => maybe(y, (z) => whole(z, 0, 1e6))));
}
