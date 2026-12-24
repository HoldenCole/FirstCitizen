// A battle played on the field (R719): two lines of men seen from a height, a turn at a time. The general gives two orders in
// a turn (one, if he has ridden into the line himself), and the enemy shows beforehand what he is about to do. This file is
// the game alone: bodies of men, orders, the enemy's way of war, and what a turn does to them. It knows nothing of careers or
// wars; engine/pugna.ts sets a battle up from the state and takes its end back into it. An officer with a few cohorts of his
// own plays the same game with three bodies and one order.
//
// How it hangs together: what beats one thing loses to another. A line that stands takes less and gets its breath, but it
// breaks nobody. A line that presses breaks men who are tired and tires itself. A line that gives ground lets a charge run
// itself out, and opens its neighbours' sides. The reserve can be spent once. Nothing is right on every turn or in every
// place, and the enemy's next move, his ground and his breath say which it is now (tests/r719.test.ts).
import type { GameState } from './types';
import { clamp, rand } from './rng';
import { backs, farOff, fieldAfter, fromHill, kinAtk, kinTire, kinVul, planDesign, shut, type Aid, type Design, type Kin, type Prize } from './consilia';

export type Act = 'stand' | 'hold' | 'press' | 'give' | 'wheel';
export type FoeAct = 'stand' | 'press' | 'charge' | 'feign' | 'shoot' | 'flank' | 'rest' | 'beasts' | 'close';
export type Land = 'open' | 'rise' | 'crag' | 'wood' | 'ford' | /** Conquest only (R736): soft ground, a ditch before their line, a bridge */ 'marsh' | 'ditch' | 'bridge';
/** the enemy's way of war */
export type Style = 'punic' | 'host' | 'riders' | 'mailed' | 'pikes' | 'hillmen' | 'romans' | 'slaves';

export interface Body { str: number; nerve: number; tired: number; /** steps forward (or back) from where it stood at dawn */ pos: number; up: boolean; q: number; horse?: boolean; /** who leads it, if he has a name */ who?: string; /** Conquest (R736): how its people fight, and how deep it stands beside a common line (1) */ kin?: Kin; deep?: number }
export interface Order { lane: number; act: Act | 'reserve' | 'ride' | 'volley' | 'loose' | 'own'; /** wheel: the body it falls on */ to?: number }
export interface FoePlan { act: FoeAct; /** the horse ride round this body of ours */ to?: number }
/** What a turn did, for the picture and its one line. */
export interface Beat { mine: number[]; foe: number[]; says: string[] }

export interface Acies {
  turn: number; of: number; mine: Body[]; foe: Body[]; land: Land[]; style: Style;
  /** the men behind the line, still in hand; the enemy's second line, and where it is going */
  reserve: boolean; foeReserve: boolean; second?: number;
  /** the body the general has ridden to, or -1 */
  lead: number; hits: number;
  plan: FoePlan[];
  /** he can tell a trick from a rout */
  eye: boolean;
  /** what his voice does for a body he has ridden to */
  voice: number;
  /** rain in the bowstrings, heat or snow in the legs, mist or dust before the eyes */
  wet?: boolean; hard?: boolean; blind?: boolean; beasts?: boolean;
  /** the day is lost whatever is done: only the men are his to save */
  fate?: 'lost';
  /** an officer's few cohorts */
  small?: boolean;
  /** Conquest (R731): the men who shoot, on either side, the elephants in hand, and a second reserve */
  volleys?: number; tusks?: number; shots?: number; spare?: boolean;
  /** Conquest (R736, engine/consilia.ts): his design for the day and where it falls, lines that come up late, where the slingers and
   *  the elephants stand, what is worth having on the field, help on the road, a night attack, and a day that must be won before dark */
  design?: { d: Design; at: number }; late?: number[]; shotAt?: number[]; tuskAt?: number[]; prize?: Prize; aid?: Aid; night?: boolean; must?: boolean;
  /** he has been down in the line this turn: it took him one of his orders */
  busy?: boolean;
  done: Record<Act, number>;
  rode: number; wheeled: number;
  /** the bodies that have had him among them: his coming does it once */
  seen: number[];
  last?: Beat;
  over?: 'won' | 'lost'; how?: 'broke' | 'dusk';
  /** Conquest's great battles (R738): the one thing that this battle has of its own, what it counts, and what its bodies are called */
  rule?: string; mark?: Record<string, number>; names?: string[];
}
/** What a battle with a thing of its own changes (engine/conquest/pugnae.ts): what a turn does, what can be ordered, what the
 *  enemy means to do, and what is written down after a turn. A life has none of it. `each`: its order can be given to two bodies. */
export interface OwnRule { each?: boolean; clash?(a: Acies, orders: readonly Order[], out: Blow, die: () => number): void; orders?(a: Acies, lane: number, list: Order[]): Order[]; plan?(s: GameState, a: Acies): void; after?(s: GameState, a: Acies, orders: readonly Order[], says: string[]): void; worth?(a: Acies, orders: readonly Order[]): number }
export const OWN: Record<string, OwnRule> = {};

const STR0 = 100;
export const alive = (l: readonly Body[]): number => l.filter((b) => b.up).length;
/** How hard a body can strike now. */
export const power = (b: Body): number => b.q * (0.45 + 0.55 * b.str / STR0) * (0.5 + 0.5 * b.nerve / 100) * (1 - 0.5 * b.tired / 100);
const HURT = 17, HURT_SMALL = 22;
/** A volley: what it does to the men it falls on, and what is left of their rush. Elephants: what they do, and how often they turn on their own. */
export const VOLLEY = { hurt: 8, rush: 0.62 }, TUSKS = { hurt: 24, own: 15 };
export const turnsBack = (a: Acies, lane: number): number => (['shoot', 'feign'].includes(a.plan[lane]?.act ?? '') ? 0.45 : a.land[lane] === 'wood' || a.land[lane] === 'crag' ? 0.35 : 0.18);
/** A deep line feels its losses less, a thin one more. */
const DEEP = 0.7;
const isAct = (o: Order): boolean => o.act in MINE;

const MINE: Record<Act, { atk: number; vul: number; tire: number }> = {
  stand: { atk: 0.72, vul: 0.95, tire: 4 }, hold: { atk: 0.42, vul: 0.66, tire: -5 }, press: { atk: 1.25, vul: 1.12, tire: 14 },
  give: { atk: 0.22, vul: 0.5, tire: 0 }, wheel: { atk: 0.3, vul: 1.25, tire: 12 },
};
const FOE: Record<FoeAct, { atk: number; vul: number; tire: number }> = {
  stand: { atk: 0.72, vul: 0.95, tire: 3 }, press: { atk: 1.15, vul: 1.08, tire: 11 }, charge: { atk: 1.75, vul: 1.05, tire: 24 },
  feign: { atk: 0.2, vul: 0.4, tire: -4 }, shoot: { atk: 0.95, vul: 0.5, tire: 5 }, flank: { atk: 0.45, vul: 1.05, tire: 10 },
  rest: { atk: 0.3, vul: 1.3, tire: -24 }, beasts: { atk: 0.5, vul: 0.9, tire: 8 }, close: { atk: 0.9, vul: 1, tire: 8 },
};
/** what the ground does for the man who goes forward over it, and for the man who stands on it */
function landAtk(l: Land, b: Body, act: Act | FoeAct, foe: boolean, style: Style): number {
  const goes = act === 'press' || act === 'charge' || act === 'wheel';
  let k = 1;
  if (l === 'ford' && goes) k *= 0.72;
  if (l === 'rise' && foe && goes) k *= 0.78;
  if (l === 'crag' && !foe && goes) k *= 0.78;
  if (l === 'ditch' && !foe) k *= goes ? 0.7 : 0.85;
  if (l === 'marsh') k *= b.horse ? 0.62 : goes ? 0.76 : 1;
  if (l === 'wood') k *= b.horse ? 0.5 : act === 'shoot' ? 0.45 : goes ? 0.85 : 1;
  if (foe && style === 'pikes' && !b.horse) k *= l === 'open' ? 1.12 : 0.74;
  return k;
}

/** In mist or dust he does not see what all of them are about: only what is before the body he has ridden to, and what happens to clear. */
export const seesPlan = (a: Acies, i: number): boolean => !a.blind || (a.lead >= 0 && Math.abs(a.lead - i) <= 1) || (a.turn * 7 + i * 3) % 5 > 1;

/** What a turn would do to each body. With `die` it is the turn itself; without, what is to be expected of it. `knows`: the
 *  tricks are taken for what they are (without it, for what they look like). */
export interface Blow { mine: number[]; foe: number[]; tiredMine: number[]; tiredFoe: number[]; posMine: number[]; posFoe: number[]; drawn: number[]; wheels: number[]; danger: number }
export function clash(a: Acies, orders: readonly Order[], knows: boolean, die: () => number = () => 1, tusks?: boolean): Blow {
  const blow = a.small ? HURT_SMALL : HURT, n = a.mine.length, zero = () => Array<number>(n).fill(0);
  const out: Blow = { mine: zero(), foe: zero(), tiredMine: zero(), tiredFoe: zero(), posMine: zero(), posFoe: zero(), drawn: [], wheels: [], danger: 0 };
  const act = a.mine.map((_b, i): Order => orders.find((o) => o.lane === i && isAct(o)) ?? { lane: i, act: 'stand' });
  const here = orders.find((o) => o.act === 'ride')?.lane ?? a.lead;
  for (let i = 0; i < n; i++) {
    const o = a.mine[i], e = a.foe[i], my = act[i].act as Act;
    let his = a.plan[i]?.act ?? 'stand';
    if (his === 'feign' && !knows) his = 'rest';
    if (!knows && !seesPlan(a, i)) his = 'stand';
    if (!e.up && o.up) { // nobody in front of it
      out.tiredMine[i] += my === 'wheel' ? 10 : -8;
      if (my === 'press') out.posMine[i] += 1;
      if (my === 'give') out.posMine[i] -= 1;
    } else if (!o.up && e.up) { out.tiredFoe[i] += his === 'rest' ? -20 : 2; }
    else if (o.up && e.up) {
      const m = MINE[my], f = FOE[his], l = a.land[i];
      let hits = blow * power(o) * m.atk * f.vul * landAtk(l, o, my, false, a.style) * (i === here ? (a.small ? 1.1 : 1.18) : 1) * kinAtk(o, my, l, a.turn) * kinVul(e, his, l);
      let takes = blow * power(e) * f.atk * m.vul * landAtk(l, e, his, true, a.style) * kinAtk(e, his, l, a.turn) * kinVul(o, my, l);
      const far = farOff(a, i, my, his); hits *= far; takes *= far;
      if (l === 'rise' && my === 'hold') takes *= 0.85;
      if ((l === 'crag' || l === 'ditch') && (his === 'stand' || his === 'rest')) hits *= 0.85;
      if (a.tusks && a.tuskAt?.[i] && e.horse) hits += 4; // horses cannot bear the smell of them
      if (his === 'charge') {
        if (my === 'give') { takes *= 0.75; out.tiredFoe[i] += 16; }
        if (my === 'press') { takes *= 1.1; hits *= 1.12; }
      } else if (his === 'shoot') {
        if (a.wet) takes *= 0.5;
        if (my === 'press') { if (o.horse) { hits *= 2.1; takes *= 0.6; } else { hits *= 0.45; out.tiredMine[i] += 7; } }
        if (my === 'give') takes *= 1.9;
      } else if (his === 'feign' && my === 'press') { takes += 13 * (0.7 + 0.3 * e.q); out.drawn.push(i); }
      else if (his === 'beasts') {
        if (my === 'give') takes += 3; // lanes opened for them: they go down them like carts
        else if (my === 'press') { takes += 10; hits += 9; }
        else takes += my === 'hold' ? 17 : 15;
      }
      if (orders.some((q) => q.act === 'volley' && q.lane === i)) { hits += VOLLEY.hurt * (a.wet ? 0.5 : 1) * (l === 'wood' ? 0.5 : 1) * (his === 'charge' || his === 'press' || his === 'flank' || his === 'rest' ? 1.3 : 1); takes *= VOLLEY.rush; }
      if (my === 'give' && his !== 'charge' && his !== 'beasts') takes += (2 + 2 * Math.max(0, -o.pos)) * backs(o); // a line walked back loses heart, and the more the longer
      out.mine[i] += takes * die(); out.foe[i] += hits * die();
      out.tiredMine[i] += m.tire + (a.hard && my !== 'hold' ? 3 : 0) + kinTire(o, my) + (l === 'marsh' && my === 'press' ? 3 : 0); out.tiredFoe[i] += f.tire + kinTire(e, his);
      out.posMine[i] += my === 'press' && his !== 'press' && his !== 'charge' ? 1 : my === 'give' ? -1 : 0;
      out.posFoe[i] += his === 'feign' || (my === 'press' && his !== 'press' && his !== 'charge') ? -1 : my === 'give' && his !== 'shoot' && his !== 'rest' ? 1 : 0;
    }
  }
  // one body turned upon its neighbour's enemy
  for (const o of act) {
    if (o.act !== 'wheel' || o.to === undefined) continue;
    const b = a.mine[o.lane], t = a.foe[o.to];
    if (!b.up || !t?.up || Math.abs(o.to - o.lane) !== 1) continue;
    const free = !a.foe[o.lane].up, horse = b.horse ? 1.25 : 1;
    out.foe[o.to] += blow * power(b) * (free ? 1.7 : 0.8) * horse * (a.style === 'pikes' && !t.horse ? 1.45 : 1) * landAtk(a.land[o.to], b, 'wheel', false, a.style) * kinAtk(b, 'wheel', a.land[o.to], a.turn) * (a.design?.d === 'wedge' && a.design.at === o.to ? 1.5 : 1) * die();
    out.wheels.push(o.to);
  }
  // their horse round the end of the line
  a.plan.forEach((p, i) => {
    const e = a.foe[i], to = p.to;
    if (p.act !== 'flank' || !e.up || to === undefined || !a.mine[to]?.up) return;
    const g = a.mine[i], stop = !g.up ? 0 : Math.min(0.95, ({ press: 0.9, hold: 0.7, stand: 0.55, give: 0.1, wheel: 0.15 } as Record<Act, number>)[act[i].act as Act] * (a.prize ? clamp(power(g) / power(e), 0.35, 1.3) : 1)); // in Conquest a thin wing stops nobody
    out.mine[to] += blow * power(e) * 1.5 * (1 - stop) * (to === here ? 0.6 : 1) * (act[to].act === 'hold' ? 0.85 : 1) * landAtk(a.land[to], e, 'flank', true, a.style) * (a.night ? 0.5 : 1) * kinAtk(e, 'flank', a.land[to], a.turn) * (a.mine[to].kin === 'pike' ? 1.3 : 1) * die();
  });
  // open sides: a neighbour who has gone, forward, back or for good
  const side = (us: Body[], them: Body[], hit: number[], quiet: (j: number) => boolean) => us.forEach((b, i) => {
    if (!b.up) return;
    for (const j of [i - 1, i + 1]) {
      const by = them[j], nb = us[j];
      if (!by?.up || quiet(j)) continue;
      if (!nb.up) hit[i] += 7 * power(by) * die();
      else if (b.pos - nb.pos >= 2) hit[i] += 5 * power(by) * die();
      else if (nb.pos - b.pos <= -2) hit[i] += 4 * power(by) * die();
    }
  });
  side(a.mine, a.foe, out.mine, (j) => ['feign', 'rest', 'shoot'].includes(a.plan[j]?.act ?? '') || a.mine[j].up && act[j].act === 'press');
  side(a.foe, a.mine, out.foe, (j) => act[j].act === 'give' || act[j].act === 'hold' && a.foe[j].up);
  // the jaws shut on a body that has followed too far
  a.plan.forEach((p, i) => { if (p.act !== 'close' || !a.foe[i].up || p.to === undefined || !a.mine[p.to]?.up) return; out.mine[p.to] += (a.mine[p.to].pos >= 1 && act[p.to].act !== 'give' ? 15 : 4) * die() * power(a.foe[i]); });
  for (const o of orders) if (o.act === 'loose' && a.foe[o.lane]?.up) { const p = turnsBack(a, o.lane), hit = TUSKS.hurt * (a.foe[o.lane].horse ? 1.35 : 1); if (tusks === undefined) { out.foe[o.lane] += hit * (1 - p); out.mine[o.lane] += TUSKS.own * p; } else if (tusks) out.foe[o.lane] += hit * die(); else out.mine[o.lane] += TUSKS.own * die(); }
  if (here >= 0 && a.mine[here]?.up) out.danger = clamp(0.03 + out.mine[here] / 160 + (act[here].act === 'press' ? 0.03 : 0), 0.03, 0.25);
  fromHill(a, out.mine, out.foe);
  a.mine.forEach((b, i) => { if (b.deep) out.mine[i] *= Math.pow(b.deep, -DEEP); }); a.foe.forEach((b, i) => { if (b.deep) out.foe[i] *= Math.pow(b.deep, -DEEP); });
  if (a.fate === 'lost') out.foe = out.foe.map((x) => x * 0.72);
  if (a.rule) OWN[a.rule]?.clash?.(a, orders, out, die);
  return out;
}

/** The orders that can be given to a body now. */
export function ordersFor(a: Acies, lane: number): Order[] {
  const b = a.mine[lane], out: Order[] = [];
  if (!b) return out;
  if (b.up) {
    if (a.foe[lane].up) out.push({ lane, act: 'hold' }, { lane, act: 'press' });
    if (b.pos > -2 && a.foe[lane].up) out.push({ lane, act: 'give' });
    for (const to of [lane - 1, lane + 1]) if (a.foe[to]?.up) out.push({ lane, act: 'wheel', to });
    if (a.lead !== lane) out.push({ lane, act: 'ride' });
  }
  if (a.reserve) out.push({ lane, act: 'reserve' });
  if (a.volleys && b.up && a.foe[lane].up && shotsAt(a, lane)) out.push({ lane, act: 'volley' });
  if (a.tusks && b.up && a.foe[lane].up && (!a.tuskAt || a.tuskAt[lane] > 0)) out.push({ lane, act: 'loose' });
  if (a.rule) return OWN[a.rule]?.orders?.(a, lane, out) ?? out;
  return out;
}
/** The slingers shoot where they stand, and over the shoulders of the men beside them. */
const shotsAt = (a: Acies, lane: number): number => { const l = a.shotAt; return !l ? 1 : [lane, lane - 1, lane + 1].findIndex((i) => (l[i] ?? 0) > 0) + 1; };
/** How many orders he can give this turn. */
export const ordersLeft = (a: Acies, given: readonly Order[]): number => (a.small ? 1 : a.lead >= 0 ? 1 : 2) - (a.busy ? 1 : 0) - given.length;
/** Adds an order to those given, in the place of another to the same body; the oldest is dropped when there are too many. */
export function giveOrder(a: Acies, given: readonly Order[], o: Order): Order[] {
  const kind = (x: Order) => (x.act === 'ride' ? 'ride' : x.act === 'reserve' || x.act === 'volley' || x.act === 'loose' ? x.act : x.act === 'own' ? `own${a.rule && OWN[a.rule]?.each ? x.lane : ''}` : `b${x.lane}`);
  const rest = given.filter((x) => kind(x) !== kind(o));
  while (rest.length && ordersLeft(a, [...rest, o]) < 0) rest.shift();
  return [...rest, o];
}

// —— the field ——
export interface Setup {
  /** the chance that the engine gives the day, best foot forward: the two sides are weighed so that a sound general wins about as often */
  p: number; style: Style; ground: 'plain' | 'hills' | 'river' | 'forest'; lands?: Land[]; small?: boolean;
  eye?: boolean; voice?: number; wet?: boolean; hard?: boolean; blind?: boolean; beasts?: boolean; fate?: 'lost';
  /** the men who lead the bodies, and how good the horse on the right is under its own */
  who?: (string | undefined)[]; horse?: number;
}
/** What the enemy's way of war is worth to him in the hands of this game, beside a plain fight: the scales are set by it. */
export const EVEN: Record<Style, number> = { punic: 1.06, host: 1.02, riders: 1.14, mailed: 0.98, pikes: 1.06, hillmen: 1.28, romans: 1.09, slaves: 0.96 };
export const EVEN_SMALL: Record<Style, number> = { punic: 1.21, host: 0.94, riders: 0.91, mailed: 0.86, pikes: 1.13, hillmen: 1.16, romans: 1.08, slaves: 0.8 };
const SLOPE = 0.105;
const LANDS: Record<Setup['ground'], (s: GameState, n: number) => Land[]> = {
  plain: (_s, n) => Array<Land>(n).fill('open'),
  hills: (s, n) => { const r = Array<Land>(n).fill('open'); const i = Math.floor(rand(s) * n), j = (i + 1 + Math.floor(rand(s) * (n - 1))) % n; r[i] = 'rise'; r[j] = 'crag'; if (n > 3 && rand(s) < 0.5) r[(j + 1) % n] = r[(j + 1) % n] === 'open' ? 'rise' : r[(j + 1) % n]; return r; },
  river: (s, n) => { const r = Array<Land>(n).fill('ford'); if (n > 3) r[Math.floor(rand(s) * 2) * (n - 1)] = 'wood'; return r; },
  forest: (s, n) => { const r = Array<Land>(n).fill('wood'); r[Math.floor(rand(s) * n)] = 'open'; if (n > 3) r[2] = 'open'; return r; },
};
export function newAcies(s: GameState, u: Setup): Acies {
  const n = u.small ? 3 : 5, horsey = u.style === 'riders' || u.style === 'mailed', p = clamp(u.p, 0.05, 0.95);
  // no two armies of one name are the same on the day: what they are worth this morning is seen in how deep they stand
  const luck = rand(s) + rand(s) + rand(s) + rand(s) - 2;
  const edge = Math.log(p / (1 - p)), q = clamp((u.small ? EVEN_SMALL : EVEN)[u.style] * Math.exp(-edge * SLOPE + luck * 0.16), 0.5, 4);
  const wing = (i: number) => !u.small && (i === 0 || i === n - 1);
  const body = (i: number, k: number, foe: boolean): Body => ({ str: 100, nerve: foe ? 78 : 80, tired: 0, pos: 0, up: true, q: k, ...(wing(i) || (foe && horsey) ? { horse: true } : {}) });
  const a: Acies = {
    turn: 1, of: u.small ? 5 : 7, style: u.style, land: u.lands ?? LANDS[u.ground](s, n), reserve: !u.small, foeReserve: !u.small && u.style !== 'riders' && u.style !== 'hillmen',
    mine: Array.from({ length: n }, (_x, i) => ({ ...body(i, i === 4 ? u.horse ?? 1 : 1, false), ...(u.who?.[i] ? { who: u.who[i] } : {}) })),
    foe: Array.from({ length: n }, (_x, i) => body(i, q * (u.style === 'punic' && wing(i) ? 1.15 : u.style === 'pikes' && !wing(i) ? 1.08 : u.style === 'romans' ? 1 : wing(i) && u.style === 'slaves' ? 0.8 : 1), true)),
    lead: -1, hits: 0, plan: [], eye: !!u.eye, voice: (u.voice ?? 10) * (u.small ? 0.45 : 1), done: { stand: 0, hold: 0, press: 0, give: 0, wheel: 0 }, rode: 0, wheeled: 0, seen: [],
    ...(u.wet ? { wet: true } : {}), ...(u.hard ? { hard: true } : {}), ...(u.blind ? { blind: true } : {}), ...(u.beasts ? { beasts: true } : {}), ...(u.fate ? { fate: u.fate } : {}), ...(u.small ? { small: true } : {}),
  };
  planFoe(s, a);
  return a;
}

// —— the enemy ——
const pickBy = (s: GameState, list: number[], w: (i: number) => number): number => {
  const all = list.reduce((x, i) => x + Math.max(0, w(i)), 0); let r = rand(s) * all;
  for (const i of list) { r -= Math.max(0, w(i)); if (r <= 0) return i; }
  return list[list.length - 1] ?? 0;
};
/** The bodies that ride round the end of a line: the horse of an army on foot; of a people who all ride, only the two at the ends, for the rest are its line. */
const ends = (a: Acies, i: number): boolean => (a.style === 'riders' || a.style === 'mailed' ? a.foe.length > 3 && (i === 0 || i === a.foe.length - 1) : !!a.foe[i].horse);
/** What the enemy will do next turn, each in his own way. It is shown before the orders are given. */
export function planFoe(s: GameState, a: Acies): void {
  const n = a.mine.length, plan: FoePlan[] = a.foe.map((b) => ({ act: b.tired > 62 ? 'rest' : 'stand' }));
  const foot = a.foe.map((_b, i) => i).filter((i) => a.foe[i].up && !ends(a, i)), horse = a.foe.map((_b, i) => i).filter((i) => a.foe[i].up && ends(a, i));
  const mid = (n - 1) / 2, fresh = (i: number) => a.foe[i].tired < 58 && a.mine[i].up;
  const weak = (i: number) => (a.mine[i].up ? 20 + (100 - a.mine[i].nerve) + a.mine[i].tired * 0.5 : 0);
  const set = (i: number, act: FoeAct, to?: number) => { if (a.foe[i]?.up) plan[i] = { act, ...(to !== undefined ? { to } : {}) }; };
  const inner = (i: number) => (i < mid ? i + 1 : i - 1);
  const ready = foot.filter(fresh);
  const hit = (k: number, act: FoeAct) => { const left = [...ready]; for (; k > 0 && left.length; k--) { const i = pickBy(s, left, weak); left.splice(left.indexOf(i), 1); set(i, act); } };
  const ride = (p: number) => { for (const i of horse) if (fresh(i) || !a.mine[i].up) { if ((!a.mine[i].up || rand(s) < p) && a.mine[inner(i)]?.up) set(i, 'flank', inner(i)); else if (rand(s) < 0.5) set(i, 'press'); } };
  if (!a.design || !planDesign(s, a, plan, { mid, foot, horse, fresh, inner, set, hit, ride })) switch (a.style) {
    case 'punic': { // the middle steps back and the ends come in
      const c = Math.floor(mid);
      const deep = a.mine[c].up && a.mine[c].pos >= 1;
      if (deep) { for (const i of [c - 1, c + 1]) if (a.foe[i]?.up) set(i, 'close', c); }
      else if (a.foe[c].up && a.turn <= 4 && a.mine[c].up) { set(c, rand(s) < 0.75 ? 'feign' : 'press'); hit(1, 'press'); if (a.turn <= 4 && plan[c].act === 'press' && rand(s) < 0.6) set(c, 'feign'); }
      else hit(2, 'press');
      ride(a.turn >= 2 ? 0.75 : 0.25);
      break;
    }
    case 'host': // everything at once, and then nothing
      if (a.turn <= 2) { hit(a.turn === 1 ? 2 : 1, 'charge'); } else hit(rand(s) < 0.5 ? 2 : 1, rand(s) < 0.45 ? 'charge' : 'press');
      ride(0.3);
      break;
    case 'riders': case 'mailed': { // they will not close until you are tired
      const dry = a.turn % 4 === 0;
      for (const i of foot) set(i, dry ? 'rest' : rand(s) < 0.72 ? 'shoot' : 'feign');
      const soft = foot.filter((i) => a.mine[i].up && (a.mine[i].tired > 42 || a.mine[i].nerve < 45));
      if (a.style === 'mailed' && a.turn % 3 === 0) set(pickBy(s, soft.length ? soft : foot, weak), 'charge'); // the lances
      else if (soft.length && (a.style === 'mailed' || rand(s) < 0.4)) set(pickBy(s, soft, weak), 'charge');
      ride(0.55);
      break;
    }
    case 'pikes':
      hit(2, 'press'); ride(0.5);
      break;
    case 'hillmen': { // a rush, a flight, a rush
      const k = ready.length ? pickBy(s, ready, () => 1) : -1;
      if (k >= 0) set(k, 'feign');
      const rest = ready.filter((i) => i !== k);
      for (const i of rest) if (a.mine[i].pos >= 1) for (const j of [i - 1, i + 1]) if (a.foe[j]?.up && !a.foe[j].horse && j !== k) set(j, 'close', i);
      if (rest.length && rand(s) < 0.75) set(pickBy(s, rest, weak), rand(s) < 0.5 ? 'charge' : 'press');
      ride(0.5);
      break;
    }
    case 'slaves':
      hit(2, rand(s) < 0.6 ? 'charge' : 'press'); ride(0.2);
      break;
    default: // Romans: what you would do yourself
      hit(rand(s) < 0.55 ? 2 : 1, 'press'); ride(0.45);
      { const f = foot.filter((i) => a.foe[i].tired > 20 && plan[i].act === 'stand'); if (f.length && rand(s) < 0.75) set(f[0], 'rest'); }
  }
  if (a.shots && foot.length) { const l = foot.filter((i) => plan[i].act === 'stand' && a.mine[i].up); if (l.length) { a.shots--; set(pickBy(s, l, weak), 'shoot'); } }
  if (a.beasts && a.turn === 1) { set(pickBy(s, foot, (i) => 3 - Math.abs(i - mid)), 'beasts'); }
  // the second line goes where it is wanted, and is seen on its way
  if (a.foeReserve && a.second === undefined && !shut(a, 'foe') && (a.turn >= 3 || a.foe.some((b) => !b.up || b.nerve < 38))) {
    const open = a.foe.map((_b, i) => i).filter((i) => !ends(a, i));
    a.second = [...open].sort((x, y) => (a.foe[x].up ? a.foe[x].nerve : 5) - (a.foe[y].up ? a.foe[y].nerve : 5))[0];
  }
  a.plan = plan;
  if (a.rule) OWN[a.rule]?.plan?.(s, a);
}

/** what a fresh line gives to the one it joins */
export const FRESH = { str: 38, nerve: 32, tired: 30 };
const join = (b: Body): void => {
  if (b.up) { b.str = Math.min(110, b.str + FRESH.str); b.nerve = Math.min(100, b.nerve + FRESH.nerve); b.tired = Math.max(0, b.tired - FRESH.tired); } else { b.up = true; b.str = 66; b.nerve = 72; b.tired = 0; b.pos = 0; }
};
const NAMES5 = ['the horse on the left', 'the left', 'the middle', 'the right', 'the horse on the right'], NAMES3 = ['your left', 'your middle', 'your right'];
/** the Gauls have, the left has */
const has = (name: string): string => (/\b(\w+s|men|Chatti|Cherusci|Bructeri|Marsi)\b/.test(name) ? 'have' : 'has');
export const laneName = (a: Acies, i: number): string => a.names?.[i] ?? (a.mine.length === 3 ? NAMES3 : NAMES5)[i];
export const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** What it does for a body to see him come. */
export const voiceAt = (a: Acies, lane: number): number => (a.seen.includes(lane) ? 2 : a.voice);

/** One turn: the orders are carried out, the enemy does what he showed, and what comes of it is written into the game. */
export function takeTurn(s: GameState, a: Acies, orders: readonly Order[]): Beat {
  const says: string[] = [];
  const send = orders.find((o) => o.act === 'reserve'), ride = orders.find((o) => o.act === 'ride');
  if (send && a.reserve) { const was = a.mine[send.lane].up; join(a.mine[send.lane]); if (a.spare) a.spare = false; else a.reserve = false; says.push(was ? `The reserve comes up behind ${laneName(a, send.lane)}` : `The reserve fills the hole at ${laneName(a, send.lane)}`); }
  if (ride) { if (a.lead !== ride.lane) { const b = a.mine[ride.lane]; b.nerve = Math.min(100, b.nerve + voiceAt(a, ride.lane)); a.seen.push(ride.lane); a.rode++; } a.lead = ride.lane; }
  for (const o of orders) if (o.act in a.done) a.done[o.act as Act]++;
  const shot = orders.find((o) => o.act === 'volley'), loose = orders.find((o) => o.act === 'loose'), tusks = loose ? rand(s) >= turnsBack(a, loose.lane) : undefined;
  const x = clash(a, orders, true, () => 0.7 + rand(s) * 0.6, tusks);
  if (shot && a.volleys) { a.volleys--; if (a.shotAt) { const at = [shot.lane, shot.lane - 1, shot.lane + 1][shotsAt(a, shot.lane) - 1]; if (at !== undefined) a.shotAt[at]--; } says.push(`The air is full, over ${laneName(a, shot.lane)}`); }
  if (loose && a.tusks) { a.tusks--; if (a.tuskAt) a.tuskAt[loose.lane]--; says.push(tusks ? `The elephants go in, at ${laneName(a, loose.lane)}` : 'The elephants turn, and run through your own men'); }
  delete a.busy;
  a.wheeled += x.wheels.length;
  const tick = (l: Body[], hurt: number[], tired: number[], pos: number[], foe: boolean) => l.map((b, i) => {
    if (!b.up) return false;
    const stub = foe && a.style === 'slaves' ? 0.8 : 1;
    b.nerve = clamp(b.nerve - hurt[i] * stub, 0, 100); b.str = clamp(b.str - hurt[i] * (foe && a.style === 'slaves' ? 0.62 : 0.5), 0, 110);
    b.tired = clamp(b.tired + tired[i], 0, 100); b.pos = clamp(b.pos + pos[i], -3, 3);
    if (b.nerve > 0 && b.str > 20) return false;
    b.up = false; return true;
  });
  const fell = tick(a.mine, x.mine, x.tiredMine, x.posMine, false), ran = tick(a.foe, x.foe, x.tiredFoe, x.posFoe, true);
  for (const o of orders) if (o.act === 'hold' && a.mine[o.lane].up) a.mine[o.lane].nerve = Math.min(100, a.mine[o.lane].nerve + 4);
  if (a.lead >= 0) { const b = a.mine[a.lead]; if (b.up) b.nerve = Math.min(100, b.nerve + (a.small ? 1 : 4)); }
  const shake = (l: Body[], i: number, d: number) => { for (const j of [i - 1, i + 1]) if (l[j]?.up) l[j].nerve = clamp(l[j].nerve + d, 1, 100); };
  fell.forEach((f, i) => { if (!f) return; shake(a.mine, i, -7); shake(a.foe, i, 4); says.push(`${cap(laneName(a, i))} ${has(laneName(a, i))} broken`); if (a.lead === i) a.lead = -1; });
  ran.forEach((f, i) => { if (!f) return; shake(a.foe, i, -7); shake(a.mine, i, 4); says.push(`They are running, over against ${laneName(a, i)}`); });
  x.drawn.forEach((i) => { if (a.mine[i].up) says.push(x.mine[i] > x.foe[i] ? `It was a trick: ${laneName(a, i)} ${has(laneName(a, i))} followed too far` : `${cap(laneName(a, i))} ${has(laneName(a, i))} caught them as they drew back`); });
  if (a.second !== undefined) { if (a.foeReserve) { join(a.foe[a.second]); a.foeReserve = false; says.push(`Their second line is in, against ${laneName(a, a.second)}`); } a.second = undefined; }
  if (x.danger && rand(s) < x.danger) { a.hits++; if (a.lead >= 0) { for (const b of a.mine) if (b.up) b.nerve = clamp(b.nerve - 6, 1, 100); a.lead = -1; } says.push('You are hit, and carried back'); }
  if (a.prize || a.aid) fieldAfter(a, says, join);
  a.last = { mine: x.mine, foe: x.foe, says };
  settle(a);
  if (a.rule) OWN[a.rule]?.after?.(s, a, orders, says);
  if (!a.over) { a.turn++; planFoe(s, a); }
  return a.last;
}

/** The strength and the heart that are left on a side. */
export const weight = (l: readonly Body[]): number => l.reduce((n, b) => n + (b.up ? b.nerve * (0.4 + 0.6 * b.str / STR0) : 0), 0);
/** Which way it is going: 0 all theirs, 1 all yours. */
export function tide(a: Acies): number { const m = weight(a.mine) + (a.reserve ? 28 : 0), f = weight(a.foe) + (a.foeReserve ? 28 : 0); return clamp(0.5 + (m - f) / (m + f + 60), 0.05, 0.95); }
function settle(a: Acies): void {
  const n = a.mine.length, most = Math.ceil(n / 2);
  const gone = (l: Body[]) => l.length - alive(l) >= most || weight(l) < 15 * n;
  const we = gone(a.mine), they = a.fate !== 'lost' && gone(a.foe);
  if (we || they) { a.over = they && (!we || weight(a.mine) > weight(a.foe)) ? 'won' : 'lost'; a.how = 'broke'; return; }
  if (a.turn >= a.of) { a.how = 'dusk'; a.over = a.fate !== 'lost' && weight(a.mine) > weight(a.foe) * (a.must ? MUST : 1) ? 'won' : 'lost'; }
}
/** What he must have more of than a man behind a ditch, for that man to go home at dusk. */
export const MUST = 1.12;

// —— two men who play it, for the tests and for the balance ——
/** One who points at the map with his eyes shut. */
export function rashOrders(s: GameState, a: Acies): Order[] {
  let out: Order[] = [];
  for (let k = a.small || a.lead >= 0 ? 1 : 2; k > 0; k--) { const all = a.mine.flatMap((_b, i) => ordersFor(a, i)); if (all.length) out = giveOrder(a, out, all[Math.floor(rand(s) * all.length)]); }
  return out;
}
/** What a turn is worth to him, as he can judge it beforehand. */
export function worth(a: Acies, orders: readonly Order[]): number {
  const b: Acies = { ...a, mine: a.mine.map((m) => ({ ...m })), foe: a.foe }, send = orders.find((o) => o.act === 'reserve'), ride = orders.find((o) => o.act === 'ride');
  if (send) join(b.mine[send.lane]);
  if (ride) { b.mine[ride.lane].nerve = Math.min(100, b.mine[ride.lane].nerve + voiceAt(a, ride.lane)); b.lead = ride.lane; }
  const x = clash(b, orders, true);
  const left = (l: Body[], hurt: number[], tired: number[]) => l.reduce((n, m, i) => { if (!m.up) return n; const v = m.nerve - hurt[i], st = m.str - hurt[i] * 0.5; return v <= 0 || st <= 20 ? n - 34 : n + Math.sqrt(v) * 8 + st * 0.2 - Math.max(0, m.tired + tired[i]) * 0.26; }, 0);
  const deep = b.mine.reduce((n, m, i) => n + (m.up && m.pos + x.posMine[i] >= 1 && (a.design ? a.design.d === 'envelop' || a.design.d === 'feign' : a.style === 'punic' || a.style === 'hillmen') ? 6 : 0) + (m.pos + x.posMine[i] <= -2 ? 5 : 0), 0);
  return left(b.mine, x.mine, x.tiredMine) - left(b.foe, x.foe, x.tiredFoe) - deep - (send ? ((a.turn <= 2 ? 22 : 12) * (a.of - a.turn) / a.of + 4) * (a.spare ? 0.5 : 1) : 0) - (orders.some((o) => o.act === 'volley') ? 7 : 0) - (orders.some((o) => o.act === 'loose') ? 9 : 0) - x.danger * (a.small ? 30 : 60) - (ride ? 2 : 0) + (a.prize && a.prize.by !== 'mine' && b.mine[a.prize.lane].up && b.mine[a.prize.lane].pos + x.posMine[a.prize.lane] >= 1 ? 9 : 0) + (a.rule ? OWN[a.rule]?.worth?.(a, orders) ?? 0 : 0);
}
/** One who looks at what the enemy is about to do. */
export function wiseOrders(a: Acies): Order[] {
  const all = a.mine.flatMap((_b, i) => ordersFor(a, i));
  let best: Order[] = [], top = worth(a, []);
  const see = (o: Order[]) => { const v = worth(a, o); if (v > top + 1e-9) { top = v; best = o; } };
  all.forEach((o, i) => { see([o]); if (ordersLeft(a, [o]) > 0) for (const q of all.slice(i + 1)) { const two = giveOrder(a, [o], q); if (two.length === 2) see(two); } });
  return best;
}
/** What he can expect of an order, beside those he has given already: what it does to them, and what it costs his own. */
export function foresee(a: Acies, given: readonly Order[], o: Order): { mine: number; foe: number; danger: number } {
  const all = giveOrder(a, given, o), b: Acies = { ...a, mine: a.mine.map((m) => ({ ...m })) };
  for (const x of all) if (x.act === 'reserve') join(b.mine[x.lane]);
  const ride = all.find((x) => x.act === 'ride'); if (ride) b.lead = ride.lane;
  // his own body and the one before it, and whatever the order changes on the rest of the line
  const x = clash(b, all, a.eye), was = clash(b, all.filter((q) => q.lane !== o.lane || q.act === 'reserve' || q.act === 'ride' || (isAct(q) !== isAct(o)) || (!isAct(o) && q.act !== o.act)), a.eye);
  const count = (now: number[], then: number[]) => Math.max(0, Math.round(now.reduce((n, v, i) => n + (i === o.lane && isAct(o) ? v : v - then[i]), 0)));
  return { mine: count(x.mine, was.mine), foe: count(x.foe, was.foe), danger: x.danger };
}
/** The whole day, by somebody's orders. */
export function playOut(s: GameState, a: Acies, orders: (s: GameState, a: Acies) => Order[]): Acies { while (!a.over) takeTurn(s, a, orders(s, a)); return a; }
