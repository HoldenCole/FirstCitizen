// Conquest, two on one screen (R741): a battle in the field with a man on either side. Both give the same orders, unseen, and
// the turn is played when both have given them. The scales are those of the field (engine/acies.ts), read from either side by
// the same rule, so that nothing is easier for the one who came than for the one who waited. What beats what: men who press
// break a line that only stands; a line that holds breaks men who press; arrows break a line that holds; and men who press
// run themselves out on a line that gives ground. A life and a war against the machine know nothing of this file.
import { cap, DUEL, giveOrder, inReach, laneName, ordersFor, power, ROUND, TUSKS, VOLLEY, voiceAt, type Acies, type Act, type Body, type FoePlan, type Land, type Order } from '../acies';
import { backs, farOff, fieldAfter, fromHill, kinAtk, kinTire, kinVul } from '../consilia';
import { clamp, rand } from '../rng';
import type { GameState } from '../types';

/** What the second player has of his own, that the field keeps for the first: where he rides, his shots, his men behind the line. */
export interface Own { lead: number; seen: number[]; voice: number; hits: number; volleys?: number; shotAt?: number[]; tusks?: number; tuskAt?: number[]; spare?: boolean }
const { MINE, FIRM, YIELD, CROWD, ASIDE, HURT, DEEP, landAtk, join, settle } = DUEL;
const LAND: Partial<Record<Land, Land>> = { rise: 'crag', crag: 'rise' };
const back = <T>(l: readonly T[]): T[] => [...l].reverse();
/** The same field from the other side of it: his left is over against your right. */
export function mirror(a: Acies, b: Own, says: string[] = []): Acies {
  const m = (i: number): number => a.mine.length - 1 - i, turn = (x?: { lane: number; name: string }) => (x ? { ...x, lane: m(x.lane) } : undefined), aid = a.aid && { on: a.aid.on, ...(a.aid.foe ? { mine: turn(a.aid.foe) } : {}), ...(a.aid.mine ? { foe: turn(a.aid.mine) } : {}) };
  return {
    turn: a.turn, of: a.of, style: a.style, land: back(a.land).map((l) => LAND[l] ?? l), mine: back(a.foe), foe: back(a.mine), reserve: a.foeReserve, foeReserve: a.reserve, lead: b.lead, seen: b.seen, voice: b.voice, hits: b.hits, plan: a.mine.map(() => ({ act: 'stand' as const })), eye: a.eye,
    done: { stand: 0, hold: 0, press: 0, give: 0, wheel: 0 }, rode: 0, wheeled: 0, ...(a.sweep ? { sweep: true as const } : {}), ...(a.wet ? { wet: true } : {}), ...(a.hard ? { hard: true } : {}), ...(a.night ? { night: true } : {}),
    ...(b.volleys ? { volleys: b.volleys } : {}), ...(b.shotAt ? { shotAt: b.shotAt } : {}), ...(b.tusks ? { tusks: b.tusks } : {}), ...(b.tuskAt ? { tuskAt: b.tuskAt } : {}), ...(b.spare ? { spare: true } : {}),
    ...(a.prize ? { prize: { lane: m(a.prize.lane), k: a.prize.k, ...(a.prize.by ? { by: a.prize.by === 'mine' ? 'foe' as const : 'mine' as const } : {}) } } : {}), ...(aid ? { aid: aid as NonNullable<Acies['aid']> } : {}),
    ...(a.last ? { last: { mine: back(a.last.foe), foe: back(a.last.mine), says } } : {}), ...(a.over ? { over: a.over === 'won' ? 'lost' as const : 'won' as const } : {}), ...(a.how ? { how: a.how } : {}),
  };
}
/** Orders as they are seen from the other side. */
export const turned = (l: readonly Order[], n: number): Order[] => l.map((o) => ({ ...o, lane: n - 1 - o.lane, ...(o.to !== undefined ? { to: n - 1 - o.to } : {}) }));
const actAt = (l: readonly Order[], i: number): Act => (l.find((o) => o.lane === i && o.act in MINE)?.act as Act | undefined) ?? 'stand';
/** What his men are to do, for the picture of the turn: `his` are orders seen from this side. */
export const shown = (a: Acies, his: readonly Order[]): FoePlan[] => a.foe.map((_b, i) => {
  const x = actAt(his, i), o = his.find((q) => q.lane === i && q.act === 'wheel');
  return x === 'press' ? { act: 'press' } : x === 'give' ? { act: 'feign' } : x === 'wheel' ? { act: 'flank', to: o?.to } : his.some((q) => q.lane === i && q.act === 'loose') ? { act: 'beasts' } : his.some((q) => q.lane === i && q.act === 'volley') ? { act: 'shoot' } : { act: 'stand' };
});

/** What one side does to the other in a turn, and what it costs him in breath and ground. `v` is the field from his side, and `his` the other's orders from there. */
function half(v: Acies, mine: readonly Order[], his: readonly Order[], die: () => number, s: GameState): { foe: number[]; self: number[]; tired: number[]; pos: number[]; own?: boolean } {
  const n = v.mine.length, zero = () => Array<number>(n).fill(0), out: ReturnType<typeof half> = { foe: zero(), self: zero(), tired: zero(), pos: zero() }, my = v.mine.map((_b, i) => actAt(mine, i)), he = v.mine.map((_b, i) => actAt(his, i));
  const shot = (l: readonly Order[], i: number): boolean => l.some((q) => q.act === 'volley' && q.lane === i);
  for (let i = 0; i < n; i++) {
    const o = v.mine[i], e = v.foe[i], x = my[i], y = he[i], l = v.land[i]; if (!o.up) continue;
    if (!e.up) { out.tired[i] += x === 'wheel' ? 10 : -8; out.pos[i] += x === 'press' ? 1 : x === 'give' ? -1 : 0; continue; }
    let hits = HURT * power(o) * MINE[x].atk * MINE[y].vul * landAtk(l, o, x, false, v.style) * (i === v.lead ? 1.18 : 1) * kinAtk(o, x, l, v.turn) * kinVul(e, y, l) * farOff(v, i, x, y === 'press' ? 'press' : 'stand');
    if (y === 'hold' && (l === 'rise' || l === 'crag')) hits *= 0.85;
    if (x === 'hold' && y === 'press') hits *= FIRM.hits; // the rush breaks on them
    if (x === 'press' && y === 'give') hits *= YIELD.takes; // there is nobody there to strike
    if (shot(mine, i)) hits += VOLLEY.hurt * (v.wet ? 0.5 : 1) * (l === 'wood' ? 0.5 : 1) * (y === 'hold' ? CROWD : y === 'press' ? 1.3 : 1);
    if (shot(his, i)) hits *= VOLLEY.rush;
    out.foe[i] += hits * die();
    if (x === 'give' && y !== 'press') out.self[i] += (2 + 2 * Math.max(0, -o.pos)) * backs(o);
    out.tired[i] += MINE[x].tire + (v.hard && x !== 'hold' ? 3 : 0) + kinTire(o, x) + (x === 'press' ? (y === 'give' ? YIELD.tire - 6 : y === 'hold' ? FIRM.tire - 2 : 0) : 0);
    out.pos[i] += x === 'press' ? (y === 'press' || y === 'hold' ? 0 : 1) : x === 'give' ? -1 : y === 'press' && x !== 'hold' ? -1 : 0;
  }
  for (const o of mine) {
    if (o.act !== 'wheel' || o.to === undefined) continue; const b = v.mine[o.lane], t = v.foe[o.to]; if (!b?.up || !t?.up || !inReach(v, o.lane, o.to)) continue; const free = !v.foe[o.lane].up, far = Math.abs(o.to - o.lane) > 1; if (far) out.tired[o.lane] += ROUND.tire;
    out.foe[o.to] += HURT * power(b) * (free ? 1.7 : 0.8) * (far ? ROUND.hits : 1) * (b.horse ? 1.25 : 1) * (t.kin === 'pike' ? 1.45 : 1) * landAtk(v.land[o.to], b, 'wheel', false, v.style) * kinAtk(b, 'wheel', v.land[o.to], v.turn) * (!free && he[o.to] === 'press' ? ASIDE : 1) * die();
  }
  // the sides of his that lie open, because a neighbour has gone forward, back or for good
  v.foe.forEach((b, i) => { if (b.up) for (const j of [i - 1, i + 1]) { const by = v.mine[j], nb = v.foe[j]; if (!by?.up || my[j] === 'give' || (my[j] === 'hold' && nb.up)) continue; if (!nb.up) out.foe[i] += 7 * power(by) * die(); else if (Math.abs(b.pos - nb.pos) >= 2) out.foe[i] += (b.pos > nb.pos ? 5 : 4) * power(by) * die(); } });
  for (const o of mine) if (o.act === 'loose' && v.foe[o.lane]?.up) { out.own = rand(s) < turnBack(v, his, o.lane); if (out.own) out.self[o.lane] += TUSKS.own * die(); else out.foe[o.lane] += TUSKS.hurt * (v.foe[o.lane].horse ? 1.35 : 1) * die(); }
  out.foe = out.foe.map((x, i) => x * Math.pow(v.foe[i].deep ?? 1, -DEEP));
  return out;
}
/** Elephants turn upon their own men where they are shot at, and where they cannot see their way. */
const turnBack = (v: Acies, his: readonly Order[], lane: number): number => (his.some((q) => q.act === 'volley' && q.lane === lane) ? 0.45 : v.land[lane] === 'wood' || v.land[lane] === 'crag' ? 0.35 : 0.18);
/** What one side tells of the turn, from where it stands. */
function tell(v: Acies, mine: readonly Order[], his: readonly Order[], went: { fell: boolean[]; ran: boolean[]; own?: boolean; hit: boolean; came: string[]; wasUp: boolean }): string[] {
  const says: string[] = [], one = (act: string) => mine.find((o) => o.act === act), has = (i: number): string => (/\b\w+s\b/.test(laneName(v, i)) ? 'have' : 'has');
  went.fell.forEach((f, i) => { if (f) says.push(`${cap(laneName(v, i))} ${has(i)} broken`); }); went.ran.forEach((f, i) => { if (f) says.push(`They are running, over against ${laneName(v, i)}`); });
  says.push(...went.came); if (went.hit) says.push('You are hit, and carried back');
  v.mine.forEach((b, i) => { const x = actAt(mine, i), y = actAt(his, i); if (!b.up || !v.foe[i].up || says.length > 1) return; if (x === 'press' && y === 'hold') says.push(`They stood like a wall against ${laneName(v, i)}`); else if (x === 'hold' && y === 'press') says.push(`Their rush broke on ${laneName(v, i)}`); else if (x === 'press' && y === 'give') says.push(`They gave way before ${laneName(v, i)}, and yours are out of breath`); });
  const send = one('reserve'), shot = one('volley'), loose = one('loose'), theirs = his.find((o) => o.act === 'reserve');
  if (loose) says.push(went.own ? 'The elephants turn, and run through your own men' : `The elephants go in, at ${laneName(v, loose.lane)}`); if (theirs) says.push('Their second line is in'); if (send) says.push(went.wasUp ? `The reserve comes up behind ${laneName(v, send.lane)}` : `The reserve fills the hole at ${laneName(v, send.lane)}`); if (shot) says.push(`The air is full, over ${laneName(v, shot.lane)}`);
  return says;
}
/** what the field says of the ground, for the one on the other side of it */
const OTHERWISE: [string, string][] = [['The hill is yours', 'They have the hill'], ['The crossing is yours: their second line must stay behind', 'They hold the crossing'], ['You are in their camp, and they can see it', 'They are in your camp']];
const forHim = (t: string): string => { for (const [x, y] of OTHERWISE) { if (t === x) return y; if (t === y) return x; } return / is here$/.test(t) ? t.replace(/ is here$/, ' has come up against you') : t.replace(/ has come up against you$/, ' is here'); };

/** One turn: `his` are the second player's orders, as he gave them on his side of the field. What each of the two has to say of it comes back. */
export function duelTurn(s: GameState, a: Acies, b: Own, mine: readonly Order[], his: readonly Order[]): [string[], string[]] {
  const n = a.mine.length, w = mirror(a, b), sides = [{ v: a, l: mine }, { v: w, l: his }] as const, up = sides.map(({ v, l }) => { const o = l.find((x) => x.act === 'reserve'); return o ? v.mine[o.lane]?.up ?? true : true; });
  const lead = (v: Acies, l: readonly Order[]) => { const o = l.find((x) => x.act === 'ride'); if (o && v.lead !== o.lane && v.mine[o.lane]?.up) { const t = v.mine[o.lane]; t.nerve = Math.min(100, t.nerve + voiceAt(v, o.lane)); v.seen.push(o.lane); v.lead = o.lane; } };
  { const o = mine.find((x) => x.act === 'reserve'); if (o && a.reserve) { join(a.mine[o.lane]); if (a.spare) a.spare = false; else a.reserve = false; } }
  { const o = his.find((x) => x.act === 'reserve'); if (o && a.foeReserve) { join(w.mine[o.lane]); if (b.spare) b.spare = false; else a.foeReserve = false; } }
  lead(a, mine); lead(w, his); b.lead = w.lead;
  const die = () => 0.7 + rand(s) * 0.6, x = half(a, mine, turned(his, n), die, s), y = half(w, his, turned(mine, n), die, s);
  const hurtMe = back(y.foe).map((v, i) => v + x.self[i]), hurtHim = x.foe.map((v, i) => v + y.self[n - 1 - i]); fromHill(a, hurtMe, hurtHim);
  const volley = (l: readonly Order[], o: { volleys?: number; shotAt?: number[]; tusks?: number; tuskAt?: number[] }) => { const q = l.find((z) => z.act === 'volley'), t = l.find((z) => z.act === 'loose'); if (q && o.volleys) { o.volleys--; const at = [q.lane, q.lane - 1, q.lane + 1].find((i) => (o.shotAt?.[i] ?? 0) > 0); if (at !== undefined) o.shotAt![at]--; } if (t && o.tusks) { o.tusks--; if (o.tuskAt) o.tuskAt[t.lane]--; } };
  volley(mine, a); volley(his, b);
  const tick = (l: Body[], hurt: number[], tired: number[], pos: number[]): boolean[] => l.map((q, i) => { if (!q.up) return false; q.nerve = clamp(q.nerve - hurt[i], 0, 100); q.str = clamp(q.str - hurt[i] * 0.5, 0, 110); q.tired = clamp(q.tired + tired[i], 0, 100); q.pos = clamp(q.pos + pos[i], -3, 3); if (q.nerve > 0 && q.str > 20) return false; q.up = false; return true; });
  const fell = tick(a.mine, hurtMe, x.tired, x.pos), ran = tick(a.foe, hurtHim, back(y.tired), back(y.pos));
  for (let i = 0; i < n; i++) { const m = actAt(mine, i), h = actAt(his, n - 1 - i); if (m === 'hold' && h === 'press' && a.mine[i].up) a.mine[i].nerve = Math.min(100, a.mine[i].nerve + FIRM.heart); if (h === 'hold' && m === 'press' && a.foe[i].up) a.foe[i].nerve = Math.min(100, a.foe[i].nerve + FIRM.heart); }
  const shake = (l: Body[], i: number, d: number) => { for (const j of [i - 1, i + 1]) if (l[j]?.up) l[j].nerve = clamp(l[j].nerve + d, 1, 100); };
  fell.forEach((f, i) => { if (f) { shake(a.mine, i, -7); shake(a.foe, i, 4); if (a.lead === i) a.lead = -1; } }); ran.forEach((f, i) => { if (f) { shake(a.foe, i, -7); shake(a.mine, i, 4); if (b.lead === n - 1 - i) b.lead = -1; } });
  // a general among his men lifts them, and can be hit there
  const among = (l: Body[], at: number, hurt: number, o: { lead: number; hits: number }): boolean => { if (at < 0 || !l[at]?.up) return false; l[at].nerve = Math.min(100, l[at].nerve + 4); if (rand(s) >= clamp(0.03 + hurt / 160, 0.03, 0.25)) return false; o.hits++; o.lead = -1; for (const q of l) if (q.up) q.nerve = clamp(q.nerve - 6, 1, 100); return true; };
  const hitA = among(a.mine, a.lead, hurtMe[a.lead] ?? 0, a), hitB = among(back(a.foe), b.lead, hurtHim[n - 1 - b.lead] ?? 0, b);
  const came: string[] = []; if (a.prize || a.aid) fieldAfter(a, came, join);
  settle(a); delete a.second; a.plan = a.mine.map(() => ({ act: 'stand' as const }));
  const one = tell(a, mine, turned(his, n), { fell, ran, own: x.own, hit: hitA, came, wasUp: up[0] }), two = tell(mirror(a, b), his, turned(mine, n), { fell: back(ran), ran: back(fell), own: y.own, hit: hitB, came: came.map(forHim), wasUp: up[1] });
  a.last = { mine: hurtMe, foe: hurtHim, says: one }; if (!a.over) a.turn++;
  return [one, two];
}
/** A man of ordinary sense, who cannot see what the other means to do either: for the odds that are told, and by which it is settled. */
export function plainDuel(s: GameState, v: Acies): Order[] {
  const want: [number, Order][] = [], last = v.turn >= v.of;
  v.mine.forEach((b, i) => {
    const e = v.foe[i], can = ordersFor(v, i), put = (w: number, act: Order['act'], to?: number) => { const o = can.find((x) => x.act === act && (to === undefined || x.to === to)); if (o) want.push([w + rand(s) * 3, o]); };
    if (v.reserve) put(!b.up ? 11 : last ? 8 - b.nerve / 50 : b.nerve < 46 && v.turn > 1 ? 8 - b.nerve / 20 : -9, 'reserve');
    if (!b.up) return; if (!e.up) { for (const to of [i - 1, i + 1]) if (v.foe[to]?.up) put(8 - v.foe[to].nerve / 50, 'wheel', to); return; }
    put(2.4 + (b.q - e.q) * 3 + (e.tired > 45 ? 1.5 : 0) + (e.nerve < 36 ? 2.5 : 0) - b.tired / 16 + (last ? 1.5 : 0), 'press'); put(1.7 + (b.nerve < 45 ? 1 : 0) + b.tired / 40, 'hold'); if (b.pos > -1) put(0.7 + b.tired / 40 - (b.nerve < 30 ? 1.5 : 0), 'give');
    for (const to of [i - 1, i + 1]) if (v.foe[to]?.up) put(0.8 + (v.foe[to].nerve < 36 ? 2.5 : 0) + (b.horse ? 1 : 0) - b.tired / 25, 'wheel', to);
    if (b.nerve < 52 && !v.seen.includes(i)) put(2 + (52 - b.nerve) / 12, 'ride'); if (v.volleys) put(1.6, 'volley'); if (v.tusks) put(e.horse ? 3 : 2, 'loose');
  });
  let out: Order[] = []; const most = v.lead >= 0 ? 1 : 2; for (const [w, o] of want.sort((x, y) => y[0] - x[0])) { if (out.length >= most || w <= 0) break; if (!out.some((x) => x.lane === o.lane)) out = giveOrder(v, out, o); }
  return out;
}
