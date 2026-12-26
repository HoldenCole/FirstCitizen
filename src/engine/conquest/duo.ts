// Conquest, two on one screen or by letter (R741). One war, and a man on either side of it. The war itself is the war of
// rules.ts: `me` is whoever sits at the map, and when he has done, the other sits down, with his own eyes, his own promises and
// his own tally. A battle between the two is a duel: both draw up unseen, both give their orders unseen, and the turn is played
// when both have given them. By letter the other is not there: his general fights as the machine does, and he reads how it went.
import { hulls, newNavalia, takeTurn as seaTurn, FRESH, laneName as shipName, SNAP, type Navalia, type Signal } from '../navalia';
import { movesFor, newObsidio, officers, takeTurn as wallTurn, treatOdds, type Move, type Obsidio } from '../obsidio';
import { newAcies, type Acies, type Order } from '../acies';
import { COMES, HOLDS } from '../pugna';
import { clamp, rand } from '../rng';
import type { GameState } from '../types';
import { closeAsks, morning } from './ask';
import { plainMoves, plainSignals } from './augur';
import { duelTurn, mirror, plainDuel, shown, turned, type Own } from './duoField';
import { arrange, dress, menOf, REAR, type FoeLine, type Line } from './line';
import { MODULES } from './seam';
import { dusk, sally } from './orders';
import { foeOf, force, garrisonMen, power, usable } from './proelium';
import { closeFight, end, nextTurn, settleFight, sweep, wake, weigh, type Result } from './rules';
import { look } from './sight';
import { dice, has, other, placeOf, sideOf, wintry, type Conquest, type Fight, type News, type Strat, type Tally, type Unit, type Who } from './state';
import { TWISTS } from './twists';
import './modules';

/** What belongs to the one who is not at the map, and waits for him. */
const HIS = ['tally', 'habit', 'ways', 'heard', 'vow', 'asks', 'seen', 'riders', 'habits'] as const;
type Away = Partial<Pick<Conquest, (typeof HIS)[number]>>;
/** A battle between the two: who is at the screen, who has drawn up, who gives his orders first in this turn, what one has given and the other
 *  does not know, who has offered to leave it to the staff, and what each has to say of the last turn. */
export interface Duel { at: Who; ready: [boolean, boolean]; offer: [boolean, boolean]; given?: { by: Who; orders: (Order | Move | Signal)[] }; own?: Own; says?: [string[], string[]]; turn?: number; /** the chance of the one whose map it is, before either has bought or hidden anything: this is told to both */ p?: number }
export interface Two { /** who moves first in every turn */ first: Who; letter?: true; /** by letter: it is on its way to the other */ sent?: true; /** the last letter has gone */ closed?: true; away: Away; duel?: Duel; /** what the other has done since one was last at the map */ told?: News[] }

const blank = (): Tally => ({ turns: 0, won: 0, lost: 0, bands: 0, hisBands: 0, taken: 0, line: 0 });
/** A war is given to two. `c` is as it was begun, and whoever is at the map moves first. */
export function forTwo(c: Conquest, letter?: boolean): Conquest { c.two = { first: c.me, away: { tally: blank() }, ...(letter ? { letter: true as const } : {}) }; c.level = 'even'; c.plan = []; c.queue = []; delete c.bent; delete c.habits; delete c.ways; delete c.habit; quiet(c); look(c); return c; }
/** How far the war has gone, in turns of either: a letter that is older than this one is no answer to it. */
export const stepOf = (c: Conquest): number => c.turn * 2 + (c.two && c.me !== c.two.first ? 1 : 0) + (c.phase === 'over' ? 3 : 0); // the letter that ends it is newer than any, whoever wrote it: with one it counted for no more than the letter before it, and was refused (R833)
/** Nobody asks for peace in the other's name. */
const quiet = (c: Conquest): void => { c.heard = [...(c.heard ?? []).filter((x) => !/^peace\d/.test(x)), `peace${c.turn}`]; c.asks = c.asks?.filter((k) => k.id !== 'peace' && k.id !== 'yield'); };

// —— the map goes from one to the other ——
const s = (name: string): string => (/^The /.test(name) ? '' : 's');
/** What was told to the one, as the other hears it; what was for his ears alone is not told at all. */
export function retold(c: Conquest, n: News, /** who was told it */ was: Who): News | undefined {
  const me = sideOf(c, was).name, he = sideOf(c, other(was)).name, own: [RegExp, string][] = [
    [/^You take (.+)$/, `${me} take${s(me)} $1`], [/^You win at (.+)$/, 'You lose at $1'], [/^You lose at (.+)$/, 'You win at $1'], [/^You lose a ship off (.+)$/, `${me} lose${s(me)} a ship off $1`], [/^You burn the country (.+)$/, `${me} burn${s(me)} the country $1`],
    [/^(.+) joins? you(.*)$/, `$1 go over to ${me}$2`], [/^(.+) is a prisoner$/, '$1 is your prisoner'], [/^(.+) is your prisoner$/, '$1 is a prisoner'], [/the standard is lost$/, 'you have the standard'], [/you have the standard$/, 'the standard is lost']];
  const of = new RegExp(`^${he.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} (take|lose|burn)s? (.+)$`), x = of.exec(n.text), text = x ? `You ${x[1]} ${x[2]}` : own.reduce<string | undefined>((t, [r, y]) => t ?? (r.test(n.text) ? n.text.replace(r, y) : undefined), undefined);
  if (text === undefined && (n.kind === 'word' || /\byou(r|rs)?\b/i.test(n.text))) return undefined;
  return { ...n, text: text ?? n.text, ...(n.good !== undefined ? { good: !n.good } : {}) };
}
/** The other sits down at the map: what is his own comes with him, and what was the first one's is put away. */
export function change(c: Conquest): void {
  const two = c.two!, bag: Away = {}, was = c.me, x = c as unknown as Record<string, unknown>, y = bag as unknown as Record<string, unknown>, z = two.away as unknown as Record<string, unknown>;
  for (const k of HIS) { if (x[k] !== undefined) y[k] = x[k]; if (z[k] !== undefined) x[k] = z[k]; else delete x[k]; }
  two.away = bag; c.me = other(was); c.tally ??= blank(); c.news = c.news.map((n) => retold(c, n, was)).filter((n): n is News => !!n); two.told = c.news; c.news = [];
}
/** Whoever is at the map ends his turn. When both have had theirs, the season goes on. */
export function hand(c: Conquest): void {
  const two = c.two; if (!two || c.phase !== 'mine' || c.fight) return;
  closeAsks(c); if ((c.phase as string) === 'over') return;
  dusk(c, c.me); if ((c.phase as string) === 'over') return;
  change(c); quiet(c);
  if (c.me === two.first) { c.heard = [...(c.heard ?? []), `peace${c.turn + 1}`]; nextTurn(c); } else { wake(c, c.me); if ((c.phase as string) !== 'over') { morning(c); look(c); } }
  if ((c.phase as string) !== 'over') quiet(c); c.plan = []; c.queue = [];
}
/** He gives the war up. */
export const yieldWar = (c: Conquest): void => end(c, other(c.me), 'terms');
/** What the one counts as won, the other counts as lost. */
export function both<T>(c: Conquest, f: () => T): T { const a = { ...c.tally }, r = f(), b = c.tally, t = (c.two!.away.tally ??= blank()); t.won += b.lost - a.lost; t.lost += b.won - a.won; t.bands += b.hisBands - a.hisBands; t.hisBands += b.bands - a.bands; return r; }

// —— two at one battle ——
/** Is this battle between the two, and are both of them here? */
export const isDuel = (c: Conquest, f: Fight | undefined = c.fight): f is Fight => !!f && !!c.two && !c.two.letter && (f.foe !== undefined || f.kind === 'sea' || c.towns[f.at].owner === other(c.me));
const flipLane = (at: readonly number[]): number[] => at.map((x) => (x === REAR ? REAR : 4 - x));
const hisMen = (c: Conquest, f: Fight): Unit[] => c.armies.find((a) => a.id === f.foe)?.units ?? garrisonMen(f.garr ?? 1);
/** Nobody has seen the other's line, nor what he has bought. */
const unseen = (units: readonly Unit[]): FoeLine => ({ at: arrange(units, 'even'), d: 'line', lane: 2, dust: true });
/** what lies in wait is known to both when it has sprung; what else either has bought is his own affair */
const bareHands = (f: Fight): void => { f.used = f.lair && !f.attack ? ['ambush'] : []; f.hisUsed = f.lair && f.attack ? ['ambush'] : []; };
export function meetUp(c: Conquest): Duel {
  const f = c.fight!, two = c.two!; if (two.duel) return two.duel;
  bareHands(f); if (f.line) { f.line = { at: arrange(menOf(c, f), 'even'), shape: 'even' }; f.his = unseen(hisMen(c, f)); } weigh(c, f);
  return (two.duel = { at: c.me, ready: [false, false], offer: [false, false], p: f.p });
}
const turnWall = (o: Obsidio, says: string[]): Obsidio => { const { mind, over, last, ...x } = o; void mind; return { ...x, side: o.side === 'out' ? 'in' : 'out', plan: [], eye: false, ...(last ? { last: { ...last, says } } : {}), ...(over ? { over: over === 'won' ? 'lost' as const : 'won' as const } : {}) }; };
const turnWind = (w: Navalia['wind']): Navalia['wind'] => (w === 'ours' ? 'theirs' : w === 'theirs' ? 'ours' : w);
function turnSea(n: Navalia, says: string[]): Navalia {
  const { mind, over, last, crow, foeCrow, second, ...x } = n; void mind; void second;
  return { ...x, mine: n.foe, foe: n.mine, wind: turnWind(n.wind), next: turnWind(n.next), pots: n.foePots, foePots: n.pots, reserve: n.foeReserve, foeReserve: n.reserve, plan: [], done: {}, ...(foeCrow ? { crow: true } : {}), ...(crow ? { foeCrow: true } : {}), ...(last ? { last: { mine: last.foe, foe: last.mine, mineOars: last.foeOars, foeOars: last.mineOars, says } } : {}), ...(over ? { over: over === 'won' ? 'lost' as const : 'won' as const } : {}) };
}
/** The battle as the second of the two sees it, from his own side; `line` and `used` are what he has done with it before the first blow. */
export function fightFor(c: Conquest, who: Who, f: Fight = c.fight!, d: Duel | undefined = c.two?.duel): Fight {
  if (who === c.me) return f; const n = d?.says?.[1] ?? [];
  return { kind: f.kind, at: f.at, from: f.from, mine: f.foe ?? -1, foe: f.mine, attack: !f.attack, p: 1 - (f.a || f.x ? f.p : d?.p ?? f.p), garr: f.attack ? 0 : f.garr, used: [...f.hisUsed], hisUsed: f.lair && f.attack ? [] : f.lair ? ['ambush'] : [], ...(f.lair ? { lair: true as const } : {}), ...(f.fleet ? { fleet: true as const } : {}), ...(f.night ? { night: true as const } : {}),
    ...(f.line && f.his ? { line: { at: flipLane(f.his.at), shape: 'even' as const }, his: f.a ? { at: flipLane(f.line.at), d: 'line' as const, lane: 2 } : unseen(menOf(c, f)) } : {}),
    ...(f.a && d?.own ? { a: mirror(f.a, d.own, n) } : {}), ...(f.x ? { x: f.kind === 'siege' ? turnWall(f.x as Obsidio, n) : turnSea(f.x as Navalia, n) } : {}) };
}
/** The war through his eyes: everything as it is, but that he is `me`, and that the battle is seen from his side. */
export function eyes(c: Conquest, who: Who, f: Fight | undefined): Conquest {
  return who === c.me ? c : new Proxy(c, { get: (t, k) => (k === 'me' ? who : k === 'fight' ? t.fight && f : k === 'tally' ? t.two?.away.tally ?? blank() : k === 'seen' || k === 'riders' || k === 'habits' || k === 'ways' || k === 'habit' ? t.two?.away[k] : Reflect.get(t, k) as unknown), set: (t, k, v) => (k === 'me' || k === 'fight' ? true : Reflect.set(t, k, v)) });
}
/** He has drawn up his men, seen from his side; when both have, the battle begins. */
export function drawn(c: Conquest, who: Who, mine: Fight): boolean {
  const f = c.fight!, d = c.two!.duel!; if (who !== c.me) { if (mine.line) f.his = { at: flipLane(mine.line.at), d: 'line', lane: 2 }; f.hisUsed = [...mine.used]; }
  d.ready[who] = true; d.offer = [false, false]; if (!d.ready[other(who)]) { d.at = other(who); return false; }
  open(c, f, d); return true;
}
/** He would leave it to the staff. It is settled when the other says so too. */
export function offers(c: Conquest, who: Who): Result | undefined {
  const d = c.two!.duel!; d.offer[who] = !d.offer[who]; if (!d.offer[0] || !d.offer[1]) return undefined; const p = chance(c), f = c.fight!; if (!f.a && !f.x) bareHands(f); delete c.two!.duel; return both(c, () => settleFight(c, p));
}
/** The second has given the ground up before a blow was struck: what was told to him is told to the one whose map it is as he has to hear it. */
export function gaveWay(c: Conquest, had: readonly News[]): void { const who = other(c.me); delete c.two!.duel; c.news = c.news.flatMap((n) => (had.includes(n) ? [n] : retold(c, n, who) ?? [])); }
/** The other is called to the screen. */
export const call = (c: Conquest, who: Who): void => { const d = c.two!.duel; if (d) d.at = who; };
/** The end of a battle that was fought to it. */
export const endDuel = (c: Conquest): Result | undefined => { const r = both(c, () => closeFight(c)); delete c.two!.duel; return r; };
export const turnedEnd = (r: Result): Result => ({ ...r, won: !r.won, bands: r.hisBands, hisBands: r.bands, men: r.his, his: r.men, silver: r.won ? 0 : r.silver, mine: r.foe, foe: r.mine, ...(r.destroyed ? { destroyed: r.destroyed === 'his' ? 'mine' as const : 'his' as const } : {}) });
export { sweep };

/** Both begin from the odds of the map: what a siege, a sea fight or a field is worth to either is tried by two men of the same sense. */
function open(c: Conquest, f: Fight, d: Duel): void {
  const g = dice(c), n = (l: readonly Strat[], own: boolean): boolean => l.length > (f.lair && own ? 1 : 0); if (n(f.used, !f.attack)) c.strat[c.me] = undefined; if (n(f.hisUsed, f.attack)) c.strat[other(c.me)] = undefined; const p = weigh(c, f);
  if (f.kind === 'field') {
    // the odds are those of two common lines: what each has made of his own is his to prove
    const mine = f.line!, his = f.his!, lines = (l: Line, h: FoeLine) => { f.line = l; f.his = h; }; lines({ at: arrange(menOf(c, f), 'even'), shape: 'even' }, unseen(hisMen(c, f))); const say = weigh(c, f), plainOne = field(c, f); lines(mine, { at: his.at, d: 'line', lane: 2 }); const real = field(c, f);
    const q = level('field', say, (k) => { const { a, b } = clone(plainOne); for (const x of a.foe) x.q *= k; return playTwo('field', a, b, diceFor(plainOne, k)); }); for (const x of real.a.foe) x.q *= q; f.a = real.a; d.own = real.b; f.p = p;
  } else if (f.kind === 'siege') {
    const at = placeOf(c, f.at), garr = f.garr ?? 1, out = Math.round(clamp(46 + 10 * menOf(c, f).reduce((k, u) => k + power(u), 0), 56, 126)), town = Math.round(clamp(24 + 14 * garr, 38, 116));
    const o = newObsidio(g, { p: 0.5, men: out, foeMen: town, side: 'out', way: HOLDS[foeOf(c, f).look] ?? COMES[foeOf(c, f).look], site: at.port ? 'harbour' : at.ground === 'hills' ? 'rock' : 'plain', food: 3 + garr, of: 8, voice: 11, ...(f.used.includes('gate') ? { bribed: true } : {}) }); o.from = { out, in: town }; bare(o);
    const set = (k: number): Obsidio => { const x = clone(o); x.in.q = clamp(k, 0.5, 2.4); for (const y of x.posts) { y.men = Math.round(y.men * clamp(k, 0.7, 1.5) ** 0.3); if (k > 2.4) y.wall = Math.round(y.wall * (1 + (k - 2.4) * 0.12)); } return x; }; f.x = set(level('siege', f.p, (k) => playTwo('siege', set(k), undefined, diceFor(o, k))));
  } else {
    const crow = TWISTS[c.war]?.crow, line = (w: Who): Navalia['mine'][number]['kind'][] => { const h = Math.min(3, Math.max(1, Math.round(c.ships[w] / 2))); return (['light', 'heavy', 'heavy', 'heavy', 'light'] as const).map((k, i) => (k === 'heavy' && Math.abs(i - 2) >= h ? 'light' : k)); };
    const x = newNavalia(g, { p: 0.5, way: 'romans', mine: line(c.me), foe: line(other(c.me)), hull: hulls(c.ships[c.me], c.ships[other(c.me)]), foeHull: hulls(c.ships[other(c.me)], c.ships[c.me]), foePots: 2, foeReserve: true, reserve: true, shallows: true, ...(crow === c.me ? { crow: true } : crow !== undefined ? { foeCrow: true } : {}) }); bare(x); for (const y of x.foe) y.q = 1;
    const set = (k: number): Navalia => { const z = clone(x); for (const y of z.foe) y.q *= k; return z; }; f.x = set(level('sea', f.p, (k) => playTwo('sea', set(k), undefined, diceFor(x, k))));
  }
}
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const bare = (x: Obsidio | Navalia): void => { delete x.mind; x.plan = []; };
/** The field with both armies on it, weighed by the same scales, and what the second has of his own. */
function field(c: Conquest, f: Fight): { a: Acies; b: Own } {
  const g = clone({ rng: c.rng }) as unknown as GameState, p = placeOf(c, f.at), me = c.armies.find((a) => a.id === f.mine), him = c.armies.find((a) => a.id === f.foe), m = force(me, me ? (f.attack && him ? sally(c, c.me, f.at) : 0) : c.towns[f.at].garr, 'field', !f.attack), h = force(him, (f.garr ?? 0) + (!f.attack && me ? sally(c, other(c.me), f.at) : 0), 'field', f.attack);
  const voice = (x: typeof me): number => (x ? (x.chief.general ? 13 : 9) + (has(x, 'voice') ? 5 : 0) : 7), a = newAcies(g, { p: 0.5, style: 'romans', ground: p.ground, voice: voice(me), ...(wintry(c) || p.dry ? { hard: true } : {}) }), norm = Math.sqrt(m.mid * h.mid);
  const full = (x: typeof me, ride: boolean): number => { const l = x?.units.filter((u) => (u.k === 'horse') === ride && u.k !== 'beasts') ?? []; return l.length ? l.reduce((n, u) => n + u.men, 0) / l.length : 78; };
  for (const [l, x, y] of [[a.mine, me, m], [a.foe, him, h]] as const) l.forEach((b, i) => { const w = i === 0 || i === 4; b.nerve = 80; b.str = clamp(62 + 0.38 * full(x, w), 60, 100); b.q = (w ? y.wing : y.mid) / norm / (0.45 + 0.55 * b.str / 100); });
  a.sweep = true; a.reserve = m.reserve; a.foeReserve = h.reserve; if (m.volleys) a.volleys = m.volleys; if (m.tusks) a.tusks = m.tusks; delete a.shots;
  const shake = (l: Acies['foe'], tired: number, nerve: number) => l.forEach((b) => { b.tired += tired; b.nerve = clamp(b.nerve + nerve, 20, 100); });
  if (f.used.includes('ambush')) shake(a.foe, 26, -12); if (f.hisUsed.includes('ambush')) shake(a.mine, 26, -12); if (f.used.includes('omen')) shake(a.mine, 0, 14); if (f.hisUsed.includes('omen')) shake(a.foe, 0, 14);
  const b: Own = { lead: -1, seen: [], voice: voice(him), hits: 0 }; if (h.volleys) b.volleys = h.volleys; if (h.tusks) b.tusks = h.tusks;
  if (f.line && f.his) {
    dress(c, f, a); const his = hisMen(c, f), at = flipLane(f.his.at), count = (k: Unit['k']) => [0, 1, 2, 3, 4].map((i) => his.filter((u, q) => u.k === k && at[q] === i).length), sum = (l: number[]) => l.reduce((q, v) => q + v, 0), shot = count('light'), tusk = count('beasts'), kept = at.filter((x) => x === REAR).length, k0 = arrange(his, 'even').filter((x) => x === REAR).length;
    delete b.volleys; delete b.tusks; if (sum(shot)) { b.volleys = sum(shot); b.shotAt = shot; } if (sum(tusk)) { b.tusks = sum(tusk); b.tuskAt = tusk; } if (kept !== k0) { a.foeReserve = kept > 0; if (kept > 1 && kept > k0) b.spare = true; }
  }
  if (f.used.includes('fresh')) { if (a.reserve) a.spare = true; else a.reserve = true; } if (f.hisUsed.includes('fresh')) { if (a.foeReserve) b.spare = true; else a.foeReserve = true; }
  delete a.mind; delete a.second; a.plan = a.mine.map(() => ({ act: 'stand' as const })); return { a, b };
}

// —— a turn of either kind ——
/** What the one who gives his orders last has before him, for the picture: the other's orders lie under a cover that only the picture lifts (read.ts asSeen). */
export function under(f: Fight, first: readonly (Order | Move | Signal)[] | undefined): void {
  if (f.a) { const his = turned((first ?? []) as Order[], f.a.mine.length); f.a.plan = shown(f.a, his); const r = his.find((o) => o.act === 'reserve'); if (r && f.a.foeReserve) f.a.second = r.lane; else delete f.a.second; } else if (f.x) (f.x as Obsidio | Navalia).plan = (first ?? []) as never;
}
/** Both have given their orders: the turn. `mine` are those of the one whose map it is. */
export function clashTwo(c: Conquest, mine: readonly (Order | Move | Signal)[], his: readonly (Order | Move | Signal)[]): void {
  const f = c.fight!, d = c.two!.duel!, g = dice(c); d.offer = [false, false]; delete d.given;
  if (f.a) d.says = duelTurn(g, f.a, d.own!, mine as Order[], his as Order[]); else if (f.kind === 'siege') d.says = wall(g, f.x as Obsidio, mine as Move[], his as Move[]); else d.says = sea(g, f.x as Navalia, mine as Signal[], his as Signal[]);
}
/** At the wall: the first is outside, the second within. */
function wall(g: GameState, o: Obsidio, mine: readonly Move[], his: readonly Move[]): [string[], string[]] {
  bare(o); const more = officers(turnWall(o, []), his), all = [...his.slice(0, 2), ...(more ? [more] : [])], sent = all.some((m) => m.act === 'treat') && !o.treated; let no = false;
  if (sent) { o.treated = true; o.truce = rand(g) < treatOdds(o); no = !o.truce; }
  o.plan = all.filter((m) => m.act !== 'treat'); const b = wallTurn(g, o, mine); bare(o);
  const says = [...b.says], two = says.map((t) => (t === 'They open the gate to your herald' ? 'Your people open the gate to his herald' : t === 'They laugh at your herald from the wall' ? 'Your men laugh at his herald' : t.startsWith('They were waiting for the sally') ? t.replace('They were', 'He was') : t)); if (no) { two.unshift('He sends your envoys back unheard'); says.unshift('Their envoys are sent back unheard'); }
  b.says = says; return [says, two];
}
/** At sea both second lines are up before the oars meet. */
function sea(g: GameState, n: Navalia, mine: readonly Signal[], his: readonly Signal[]): [string[], string[]] {
  bare(n); const send = his.find((x) => x.act === 'reserve'), up = [n.mine.map((b) => b.up), n.foe.map((b) => b.up)], wind = n.wind;
  if (send && n.foeReserve) { const b = n.foe[send.lane]; if (b.up) { b.hull = Math.min(110, b.hull + FRESH.hull); b.men = Math.min(110, b.men + FRESH.men); b.oars = Math.min(100, b.oars + FRESH.oars); } else { Object.assign(b, { up: true, hull: 62, men: 70, oars: 90, pos: 0 }); delete b.taken; delete b.burning; } n.foeReserve = false; up[1][send.lane] = true; }
  n.plan = his.filter((x) => x.act !== 'reserve'); const b = seaTurn(g, n, mine); bare(n); delete n.second;
  const two: string[] = [], cap = (t: string) => t[0].toUpperCase() + t.slice(1), are = (i: number) => (n.shallows && (i === 0 || i === 4) ? 'are' : 'is');
  n.mine.forEach((q, i) => { if (up[0][i] && !q.up) two.push(q.taken ? `You have taken the ships before ${shipName(n, i)}` : `Their ships are sinking before ${shipName(n, i)}`); }); n.foe.forEach((q, i) => { if (up[1][i] && !q.up) two.push(`${cap(shipName(n, i))} ${are(i)} ${q.taken ? 'taken' : 'lost'}`); });
  for (let i = 0; i < 5; i++) { if (b.foeOars[i] > 25 && n.foe[i].up) two.push(`${cap(shipName(n, i))} ${are(i) === 'are' ? 'have lost their' : 'has lost its'} oars`); if (b.mineOars[i] > 25 && n.mine[i].up) two.push(SNAP[n.turn % SNAP.length]); }
  if (n.locked.some((x) => x) && b.says.some((t) => t.startsWith('The grapples'))) two.push(b.says.find((t) => t.startsWith('The grapples'))!); if (send) b.says.push('Their second line is in'); if (mine.some((x) => x.act === 'reserve')) two.push('Their second line is in');
  if (!n.over && n.wind !== wind) two.push(n.wind === 'still' ? 'The wind drops' : n.wind === 'ours' ? 'The wind goes round behind them' : 'The wind goes round behind you');
  return [b.says, two];
}

// —— the odds ——
type Kind = Fight['kind'];
/** Two men of the same ordinary sense fight it to the end, and neither knows what the other means to do. */
function playTwo(kind: Kind, x: Acies | Obsidio | Navalia, own: Own | undefined, g: GameState): boolean {
  let k = 0; const rough = () => rand(g) < 0.4;
  if (kind === 'field') { const a = x as Acies, b = own!; while (!a.over && k++ < 12) { const one = plainDuel(g, a), two = plainDuel(g, mirror(a, b)); duelTurn(g, a, b, one, two); } return a.over === 'won'; }
  if (kind === 'siege') { const o = x as Obsidio, any = (v: Obsidio): Move[] => { const l = plainMoves(v, rough()); if (rand(g) < 0.3) { const m = movesFor(v, Math.floor(rand(g) * 3)).filter((q) => q.at >= 0); l[Math.min(1, l.length)] = m[Math.floor(rand(g) * m.length)]; } return l; }; while (!o.over && k++ < 12) wall(g, o, any(o), any(turnWall(o, []))); return o.over === 'won'; }
  const n = x as Navalia; while (!n.over && k++ < 12) sea(g, n, plainSignals(n, rough()), plainSignals(turnSea(n, []), rough())); return n.over === 'won';
}
const hash = (t: string): number => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h | 0; };
let nth = 0;
const diceFor = (x: unknown, k: number): GameState => ({ rng: (hash(JSON.stringify(x)) ^ Math.imul(Math.round(k * 1e6) + 1 + nth++, 0x9e3779b1)) | 0 }) as unknown as GameState;
/** How good the second must be for the first to win as often as was said: tried, and made a little better or worse, by less and less.
 *  At sea a tenth part more is nearly the battle; at a wall it is not. */
const STEEP: Record<Kind, number> = { field: 15, siege: 4.6, sea: 21 };
function level(kind: Kind, say: number, play: (k: number) => boolean): number {
  const p = clamp(say, 0.04, 0.96), n = kind === 'sea' ? 340 : 200, gain = 1.4 / (STEEP[kind] * p * (1 - p)); nth = 0; let at = 0, sum = 0, m = 0;
  for (let k = 0; k < n; k++) { at = clamp(at + (gain / (k + 4)) * ((play(Math.exp(at)) ? 1 : 0) - p), -1.2, 1.3); if (k >= n / 2) { sum += at; m++; } } return Math.exp(sum / m);
}
let last: { key: string; p: number } | undefined;
/** The chance of the one whose map it is, now: before the first blow that of the map, and after it how many of the ends from here are his. It is told to both, and by it the day is settled if both will. */
export function chance(c: Conquest): number {
  const f = c.fight, d = c.two?.duel; if (!f) return 0.5; const z = f.a ?? (f.x as Obsidio | Navalia | undefined); if (!z) return d?.p ?? f.p; if (z.over) return z.over === 'won' ? 1 : 0;
  // the orders that lie face down are no part of it: both are told the same number, and neither can read the other's mind in it
  const x = clone(z); if (f.a) { const a = x as Acies; a.plan = a.mine.map(() => ({ act: 'stand' as const })); delete a.second; } else bare(x as Obsidio | Navalia);
  const key = JSON.stringify([x, d?.own, 0]); if (last?.key === key) return last.p; const n = f.kind === 'sea' ? 120 : 200; let won = 0; nth = 0;
  for (let k = 0; k < n; k++) { const y = clone(x); if (playTwo(f.kind, y, d?.own && clone(d.own), diceFor(key.length, k + x.turn * 101 + hash(key) % 9973))) won++; }
  last = { key, p: clamp((won + 1) / (n + 2), 0.02, 0.98) }; return last.p;
}
/** What he has bought that can be used in this battle. */
export const inHand = (c: Conquest, who: Who, f: Fight): boolean => usable(c.strat[who], f.kind, f.attack);
/** For the scripts: orders of a man of ordinary sense, on whichever side he sits. */
export function sound(c: Conquest, f: Fight): (Order | Move | Signal)[] { const g = dice(c); return f.a ? plainDuel(g, f.a) : f.kind === 'siege' ? plainMoves(f.x as Obsidio, rand(g) < 0.4) : plainSignals(f.x as Navalia, rand(g) < 0.4); }
export const kindOver = (f: Fight): 'won' | 'lost' | undefined => f.a?.over ?? (f.x && f.kind !== 'field' ? MODULES[f.kind]?.over(f.x) : undefined);
