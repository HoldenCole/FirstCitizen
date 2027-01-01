// A battle played on the field (R719): two lines of men seen from a height, a turn at a time. The general gives two orders in
// a turn (one, if he has ridden into the line himself), and neither side knows the other's (engine/mens.ts has the enemy's mind). This file is
// the game alone: bodies of men, orders, the enemy's way of war, and what a turn does to them. It knows nothing of careers or
// wars; engine/pugna.ts sets a battle up from the state and takes its end back into it. An officer with a few cohorts of his
// own plays the same game with three bodies and one order.
//
// How it hangs together: what beats one thing loses to another. A line that stands takes less and gets its breath, but it
// breaks nobody. A line that presses breaks men who are tired and tires itself. A line that gives ground lets a charge run
// itself out, and opens its neighbours' sides. The reserve can be spent once. Nothing is right on every turn or in every
// place: what can be seen of the enemy, his ground and his breath say which it may be now (tests/r719.test.ts, tests/r743.test.ts).
import type { GameState } from './types';
import { clamp, rand } from './rng';
import { backs, farOff, fieldAfter, fromHill, kinAtk, kinTire, kinVul, type Aid, type Design, type Kin, type Prize } from './consilia';
import { answer, aroundEnd, beside, costs, doneWith, drawnIn, inside, overSay, shape, under, walkedIn, whole, word, type Ductus, type Figure } from './ductus';
import { dawn, noted, report, show, think, turnOf, type Mind, type Wits } from './mens';

export type Act = 'stand' | 'hold' | 'press' | 'give' | 'wheel';
export type FoeAct = 'stand' | 'press' | 'charge' | 'feign' | 'shoot' | 'flank' | 'rest' | 'beasts' | 'close';
export type Land = 'open' | 'rise' | 'crag' | 'wood' | 'ford' | /** Conquest only (R736): soft ground, a ditch before their line, a bridge */ 'marsh' | 'ditch' | 'bridge';
/** the enemy's way of war */
export type Style = 'punic' | 'host' | 'riders' | 'mailed' | 'pikes' | 'hillmen' | 'romans' | 'slaves';

export interface Body { str: number; nerve: number; tired: number; /** steps forward (or back) from where it stood at dawn */ pos: number; up: boolean; q: number; horse?: boolean; /** who leads it, if he has a name */ who?: string; /** Conquest (R736): how its people fight, and how deep it stands beside a common line (1) */ kin?: Kin; deep?: number }
export interface Order { lane: number; act: Act | 'reserve' | 'ride' | 'volley' | 'loose' | 'scout' | 'own' | /** Conquest: a move of the whole line, and its end (ductus.ts); their lane is -1 */ 'move' | 'recall'; /** wheel: the body it falls on */ to?: number; fig?: Figure; /** an officer gave it, and not the general */ off?: true }
export interface FoePlan { act: FoeAct; /** the horse ride round this body of ours */ to?: number }
/** What a turn did, for the picture and its one line. */
export interface Beat { mine: number[]; foe: number[]; says: string[]; /** what the officers did where no order came: the place, and the deed (R789) */ own?: [number, Act][] }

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
  /** Conquest (R804): a hot day, which tires whoever goes forward on either side; and the turn on which the mist is gone */ heat?: boolean; mist?: number;
  /** the day is lost whatever is done: only the men are his to save */
  fate?: 'lost' | /** only where he holds one place in another man's line (R843) */ 'won';
  /** one place in a line that another man commands (R843, engine/locus.ts): only its men are his to order. What the general does whatever comes, by the turn; and the chance that he sends what he is asked for */
  post?: { lane: number; ask: number; /** the thing that belongs to this day alone is the general's to order, and not his */ his?: true; asked?: number; does?: [lane: number, act: Act | 'own', turn?: number][] };
  /** an officer's few cohorts */
  small?: boolean;
  /** Conquest (R731): the men who shoot, on either side, the elephants in hand, and a second reserve */
  volleys?: number; tusks?: number; shots?: number; spare?: boolean;
  /** Conquest (R736, engine/consilia.ts): his design for the day and where it falls, lines that come up late, where the slingers and
   *  the elephants stand, what is worth having on the field, help on the road, a night attack, and a day that must be won before dark */
  design?: { d: Design; at: number }; late?: number[]; shotAt?: number[]; tuskAt?: number[]; prize?: Prize; aid?: Aid; night?: boolean; must?: boolean;
  /** the officers of a body that has no order do what is plainly called for, so many times in a hundred: on Easy and in the war that teaches (R789), in a life and in Practice (R880) */ own?: number;
  /** the right answer of the general's own counts for more (KEEN): in a life and in Practice (R880) */ keen?: true;
  /** Conquest (R755): horse whose own opponents have run may ride round behind the line, and fall on any body of it, as Hasdrubal did at Cannae */
  sweep?: true;
  /** Conquest (R783, engine/ductus.ts): the move that the whole line is carrying out, and how many there were today */
  man?: Ductus; moves?: number;
  /** he has been down in the line this turn: it took him one of his orders */
  busy?: boolean;
  done: Record<Act, number>;
  rode: number; wheeled: number;
  /** the bodies that have had him among them: his coming does it once */
  seen: number[];
  last?: Beat;
  over?: 'won' | 'lost'; how?: 'broke' | 'dusk' | /** his own men have run, and the rest fight on */ 'post';
  /** who the other general is, what he means to do, and what can be seen of it (R743, engine/mens.ts) */
  mind?: Mind;
  /** Conquest's great battles (R738): the one thing that this battle has of its own, what it counts, and what its bodies are called */
  rule?: string; mark?: Record<string, number>; names?: string[];
}
/** What a battle with a thing of its own changes (engine/conquest/pugnae.ts): what a turn does, what can be ordered, what the
 *  enemy means to do, and what is written down after a turn. A life has none of it. `each`: its order can be given to two bodies. */
export interface OwnRule { each?: boolean; clash?(a: Acies, orders: readonly Order[], out: Blow, die: () => number): void; orders?(a: Acies, lane: number, list: Order[]): Order[]; plan?(s: GameState, a: Acies): void; after?(s: GameState, a: Acies, orders: readonly Order[], says: string[]): void; worth?(a: Acies, orders: readonly Order[]): number }
export const OWN: Record<string, OwnRule> = {};

const STR0 = 100;
/** What only one order does against only one of theirs: a rush that breaks on men who stand firm, or runs itself out where they give
 *  way; arrows into a crowd that will not move; archers who are run down; and a charge that is taken in the side. */
const FIRM = { hits: 2, tire: 10, heart: 7 }, /** ...and men who only come on, and find them standing firm (R880): the button said that it was good, and it lost three for one */ STOOD = { hits: 2.2, tire: 5 }, YIELD = { takes: 0.45, tire: 18 }, CROWD = 1.8, RUN = { hits: 1.05, takes: 0.45, tire: 4 }, ASIDE = 1.5;
/** What answers what, in the plain words of the buttons (R880): hold against men who come on, or who go round or only seem to run; press men who wait, rest or shoot; give ground before a charge. */
export const ANSWERS: Record<'hold' | 'press' | 'give', readonly FoeAct[]> = { hold: ['press', 'feign', 'flank'], press: ['stand', 'rest', 'shoot'], give: ['charge', 'close', 'beasts'] };
export const met = (act: string, his: FoeAct): boolean => (ANSWERS as Record<string, readonly FoeAct[]>)[act]?.includes(his) ?? false;
/** ...and in a life and in Practice the general's own right answer does more than an officer's: what he reads decides the day, and not the dice. */
export const KEEN = { hits: 1.4, takes: 0.65 };
const comesOn = (x: FoeAct): boolean => x === 'charge' || x === 'press' || x === 'close' || x === 'beasts';
export const alive = (l: readonly Body[]): number => l.filter((b) => b.up).length;
/** How hard a body can strike now. */
export const power = (b: Body): number => b.q * (0.45 + 0.55 * b.str / STR0) * (0.5 + 0.5 * b.nerve / 100) * (1 - 0.5 * b.tired / 100);
const HURT = 17, HURT_SMALL = 22;
/** A volley: what it does to the men it falls on, and what is left of their rush. Elephants: what they do, and how often they turn on their own. */
export const VOLLEY = { hurt: 8, rush: 0.62 }, TUSKS = { hurt: 24, own: 15 };
export const turnsBack = (a: Acies, lane: number): number => (['shoot', 'feign'].includes(a.plan[lane]?.act ?? '') ? 0.45 : a.land[lane] === 'wood' || a.land[lane] === 'crag' ? 0.35 : 0.18);
/** What a hot day costs a man who goes forward, in breath. */
export const HEAT = 5;
/** A deep line feels its losses less, a thin one more. */
const DEEP = 0.7;
const isAct = (o: Order): boolean => o.act in MINE;

const MINE: Record<Act, { atk: number; vul: number; tire: number }> = {
  stand: { atk: 0.72, vul: 0.95, tire: 1 }, hold: { atk: 0.24, vul: 0.66, tire: 2 }, press: { atk: 1.42, vul: 1.06, tire: 10 },
  give: { atk: 0.22, vul: 0.5, tire: -4 }, wheel: { atk: 0.3, vul: 1.25, tire: 12 },
};
/** What an order costs his men in breath, whatever the other side does. */
export const breathOf = (act: Order['act']): number => (act in MINE ? MINE[act as Act].tire : 0);
const FOE: Record<FoeAct, { atk: number; vul: number; tire: number }> = {
  stand: { atk: 0.72, vul: 0.95, tire: 3 }, press: { atk: 1.15, vul: 1.08, tire: 11 }, charge: { atk: 1.85, vul: 1.05, tire: 24 },
  feign: { atk: 0.2, vul: 0.4, tire: -4 }, shoot: { atk: 0.95, vul: 0.5, tire: 5 }, flank: { atk: 0.45, vul: 1.05, tire: 10 },
  rest: { atk: 0.3, vul: 1.65, tire: -24 }, beasts: { atk: 0.5, vul: 0.9, tire: 8 }, close: { atk: 0.9, vul: 1, tire: 8 },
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
/** Whether a body may turn upon that one of theirs: its neighbour's enemy, and farther off only free horse, behind their line. */
export const inReach = (a: Acies, lane: number, to: number): boolean => Math.abs(to - lane) === 1 || (!!a.sweep && to !== lane && !!a.mine[lane]?.horse && !a.foe[lane].up);
/** The long way round is slower than the turn next door: less is left of the shock, and more of the breath is gone. */
export const ROUND = { hits: 0.82, tire: 6 };
export function clash(all: Acies, given: readonly Order[], knows: boolean, die: () => number = () => 1, tusks?: boolean): Blow {
  const a = under(all, given), orders = whole(a, given);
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
      if (a.man) { const [atk, vul] = shape(a, i); hits *= atk; takes *= vul; }
      if (l === 'rise' && my === 'hold') takes *= 0.85;
      if ((l === 'crag' || l === 'ditch') && (his === 'stand' || his === 'rest')) hits *= 0.85;
      if (a.tusks && a.tuskAt?.[i] && e.horse) hits += 4; // horses cannot bear the smell of them
      if (his === 'charge') {
        if (my === 'give') { takes *= YIELD.takes; out.tiredFoe[i] += YIELD.tire; }
        if (my === 'hold') { hits *= FIRM.hits; out.tiredFoe[i] += FIRM.tire; }
        if (my === 'press') takes *= 1.35;
      } else if (his === 'press') {
        if (my === 'hold') { hits *= STOOD.hits; out.tiredFoe[i] += STOOD.tire; }
      } else if (his === 'shoot') {
        if (a.wet) takes *= 0.5;
        if (my === 'press') { if (o.horse) { hits *= 2.1; takes *= 0.6; } else { hits *= RUN.hits; takes *= RUN.takes; out.tiredMine[i] += RUN.tire; } }
        if (my === 'hold') takes *= CROWD;
        if (my === 'give') takes *= 1.9;
      } else if (his === 'feign' && my === 'press') { takes += 18 * (0.7 + 0.3 * e.q); out.drawn.push(i); }
      else if (his === 'beasts') {
        if (my === 'give') takes += 3; // lanes opened for them: they go down them like carts
        else if (my === 'press') { takes += 10; hits += 9; }
        else takes += my === 'hold' ? 17 : 15;
      }
      if (orders.some((q) => q.act === 'volley' && q.lane === i)) { hits += VOLLEY.hurt * (a.wet ? 0.5 : 1) * (l === 'wood' ? 0.5 : 1) * (his === 'charge' || his === 'press' || his === 'flank' || his === 'rest' ? 1.3 : 1); takes *= VOLLEY.rush; }
      if (a.keen && knows && !act[i].off && met(my, his)) { hits *= KEEN.hits; takes *= KEEN.takes; }
      if (my === 'give' && his !== 'charge' && his !== 'beasts') takes += (2 + 2 * Math.max(0, -o.pos)) * backs(o); // a line walked back loses heart, and the more the longer
      out.mine[i] += takes * die(); out.foe[i] += hits * die();
      out.tiredMine[i] += m.tire + (a.hard && my !== 'hold' ? 3 : 0) + kinTire(o, my) + (l === 'marsh' && my === 'press' ? 3 : 0) + (a.heat && (my === 'press' || my === 'wheel') ? HEAT : 0); out.tiredFoe[i] += f.tire + kinTire(e, his) + (a.heat && comesOn(his) ? HEAT : 0);
      out.posMine[i] += my === 'press' && his !== 'press' && his !== 'charge' ? 1 : my === 'give' ? -1 : 0;
      out.posFoe[i] += his === 'feign' || (my === 'press' && his !== 'press' && his !== 'charge') ? -1 : my === 'give' && his !== 'shoot' && his !== 'rest' ? 1 : 0;
    }
  }
  // one body turned upon its neighbour's enemy
  for (const o of act) {
    if (o.act !== 'wheel' || o.to === undefined) continue;
    const b = a.mine[o.lane], t = a.foe[o.to];
    if (!b.up || !t?.up || !inReach(a, o.lane, o.to)) continue;
    const round = Math.abs(o.to - o.lane) > 1; if (round) out.tiredMine[o.lane] += ROUND.tire;
    const free = !a.foe[o.lane].up, horse = b.horse ? 1.25 : 1;
    out.foe[o.to] += blow * power(b) * (free ? 1.7 : 0.8) * (round ? ROUND.hits : 1) * horse * (a.man ? beside(a, o.to) : 1) * (a.style === 'pikes' && !t.horse ? 1.45 : 1) * landAtk(a.land[o.to], b, 'wheel', false, a.style) * kinAtk(b, 'wheel', a.land[o.to], a.turn) * (!free && ['charge', 'press'].includes(a.plan[o.to]?.act ?? '') ? ASIDE : 1) * die();
    out.wheels.push(o.to);
  }
  // their horse round the end of the line
  a.plan.forEach((p, i) => {
    const e = a.foe[i], to = p.to;
    if (p.act !== 'flank' || !e.up || to === undefined || !a.mine[to]?.up) return;
    const g = a.mine[i], stop = !g.up ? 0 : Math.min(0.95, ({ press: 0.9, hold: 0.7, stand: 0.55, give: 0.1, wheel: 0.15 } as Record<Act, number>)[act[i].act as Act] * (a.prize ? clamp(power(g) / power(e), 0.35, 1.3) : 1)); // in Conquest a thin wing stops nobody
    out.mine[to] += aroundEnd(a) * blow * power(e) * 1.5 * (1 - stop) * (to === here ? 0.6 : 1) * (act[to].act === 'hold' ? 0.85 : 1) * landAtk(a.land[to], e, 'flank', true, a.style) * (a.night ? 0.5 : 1) * kinAtk(e, 'flank', a.land[to], a.turn) * (a.mine[to].kin === 'pike' ? 1.3 : 1) * die();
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
  side(a.mine, a.foe, out.mine, (j) => ['feign', 'rest', 'shoot'].includes(a.plan[j]?.act ?? '') || a.mine[j].up && act[j].act === 'press' || drawnIn(a, j));
  side(a.foe, a.mine, out.foe, (j) => act[j].act === 'give' || act[j].act === 'hold' && a.foe[j].up);
  // the jaws shut on a body that has followed too far
  a.plan.forEach((p, i) => { if (p.act !== 'close' || !a.foe[i].up || p.to === undefined || !a.mine[p.to]?.up) return; out.mine[p.to] += (a.mine[p.to].pos >= 1 && act[p.to].act !== 'give' ? 15 : 4) * die() * power(a.foe[i]); });
  for (const o of orders) if (o.act === 'loose' && a.foe[o.lane]?.up) { const p = turnsBack(a, o.lane), hit = TUSKS.hurt * (a.foe[o.lane].horse ? 1.35 : 1); if (tusks === undefined) { out.foe[o.lane] += hit * (1 - p); out.mine[o.lane] += TUSKS.own * p; } else if (tusks) out.foe[o.lane] += hit * die(); else out.mine[o.lane] += TUSKS.own * die(); }
  if (here >= 0 && a.mine[here]?.up) out.danger = clamp(0.03 + out.mine[here] / 160 + (act[here].act === 'press' ? 0.03 : 0), 0.03, 0.25);
  fromHill(a, out.mine, out.foe);
  a.mine.forEach((b, i) => { if (b.deep) out.mine[i] *= Math.pow(b.deep, -DEEP); }); a.foe.forEach((b, i) => { if (b.deep) out.foe[i] *= Math.pow(b.deep, -DEEP); });
  if (a.fate === 'lost') out.foe = out.foe.map((x, i) => (a.post?.lane === i ? x : x * 0.72)); // the men before his own place are beaten as they would be on any day
  if (a.fate === 'won') out.mine = out.mine.map((x, i) => (a.post?.lane === i ? x : x * 0.72));
  if (a.rule) OWN[a.rule]?.clash?.(a, orders, out, die);
  return out;
}

/** The orders that can be given to a body now. */
export function ordersFor(a: Acies, lane: number): Order[] {
  const b = a.mine[lane], out: Order[] = [];
  if (!b || (a.post && (a.post.lane !== lane || !b.up))) return out;
  if (b.up) {
    if (a.foe[lane].up) out.push({ lane, act: 'hold' }, { lane, act: 'press' });
    if (b.pos > -2 && a.foe[lane].up) out.push({ lane, act: 'give' });
    for (const to of [lane - 1, lane + 1]) if (a.foe[to]?.up) out.push({ lane, act: 'wheel', to });
    if (a.sweep && b.horse && !a.foe[lane].up) a.foe.forEach((f, to) => { if (f.up && Math.abs(to - lane) > 1) out.push({ lane, act: 'wheel', to }); });
    if (a.lead !== lane) out.push({ lane, act: 'ride' });
    if (a.foe[lane].up && a.mind && !(a.mind.look && a.mind.look.at === lane && a.mind.look.until > a.turn)) out.push({ lane, act: 'scout' });
  }
  if (a.reserve && !(a.post?.asked !== undefined && a.turn < a.post.asked + ASKS)) out.push({ lane, act: 'reserve' });
  if (a.post) return a.rule && !a.post.his ? OWN[a.rule]?.orders?.(a, lane, out) ?? out : out;
  if (a.volleys && b.up && a.foe[lane].up && shotsAt(a, lane)) out.push({ lane, act: 'volley' });
  if (a.tusks && b.up && a.foe[lane].up && (!a.tuskAt || a.tuskAt[lane] > 0)) out.push({ lane, act: 'loose' });
  if (a.rule) return OWN[a.rule]?.orders?.(a, lane, out) ?? out;
  return out;
}
/** The slingers shoot where they stand, and over the shoulders of the men beside them. */
const shotsAt = (a: Acies, lane: number): number => { const l = a.shotAt; return !l ? 1 : [lane, lane - 1, lane + 1].findIndex((i) => (l[i] ?? 0) > 0) + 1; };
/** How many orders he can give this turn. */
export const ordersLeft = (a: Acies, given: readonly Order[]): number => (a.small || a.post ? 1 : a.lead >= 0 ? 1 : 2) - (a.man && !given.some((o) => o.act === 'recall') ? costs(a) : 0) - (a.busy ? 1 : 0) - given.reduce((n, o) => n + (o.act === 'recall' ? 0 : o.act === 'move' ? costs(a) : 1), 0);
/** Adds an order to those given, in the place of another to the same body; the oldest is dropped when there are too many. */
export function giveOrder(a: Acies, given: readonly Order[], o: Order): Order[] {
  if (o.act === 'recall') return [...given.filter((x) => x.act !== 'recall'), o]; // it costs nothing, and gives the order back that the move took
  if (ordersLeft(a, given.filter((x) => x.act === 'recall')) <= 0) return []; // none to give, and none is taken (R746)
  const kind = (x: Order) => (x.act === 'ride' ? 'ride' : x.act === 'reserve' || x.act === 'volley' || x.act === 'loose' || x.act === 'scout' || x.act === 'move' || x.act === 'recall' ? x.act : x.act === 'own' ? `own${a.rule && OWN[a.rule]?.each ? x.lane : ''}` : `b${x.lane}`);
  const rest = given.filter((x) => kind(x) !== kind(o));
  while (ordersLeft(a, [...rest, o]) < 0) { const i = rest.findIndex((x) => x.act !== 'recall'); if (i < 0) break; rest.splice(i, 1); }
  return [...rest, o];
}

// —— the field ——
export interface Setup {
  /** the chance that the engine gives the day, best foot forward: the two sides are weighed so that a sound general wins about as often */
  p: number; style: Style; ground: 'plain' | 'hills' | 'river' | 'forest'; lands?: Land[]; small?: boolean;
  eye?: boolean; voice?: number; wet?: boolean; hard?: boolean; blind?: boolean; beasts?: boolean; fate?: 'lost';
  /** the men who lead the bodies, and how good the horse on the right is under its own */
  who?: (string | undefined)[]; horse?: number;
  /** what is known of the other general, and what he knows of you; and how many turns of arrows his light men have (by his people, if it is not said) */
  mind?: Wits; shots?: number;
  /** what the ground is worth to him who reads it, taken off again (layOf) */
  lay?: number;
}
/** What the enemy's way of war is worth to him in the hands of this game, beside a plain fight: the scales are set by it, with the men of
 *  sense of engine/consulta.ts, who do not know his plan (R743). */
export const EVEN: Record<Style, number> = { punic: 1.13, host: 1.21, riders: 1.335, mailed: 1.165, pikes: 1.42, hillmen: 1.38, romans: 1.265, slaves: 1.085 };
export const EVEN_SMALL: Record<Style, number> = { punic: 1.085, host: 1.035, riders: 0.965, mailed: 0.96, pikes: 1.34, hillmen: 1.005, romans: 1.12, slaves: 0.855 };
const SLOPE = 0.105;
/** against these the number told would count for too little, in a large fight and in a small one: it is made to count for more */
const STEEP: Partial<Record<Style, [large: number, small: number]>> = { riders: [0.125, 0.24], mailed: [0.12, 0.155], pikes: [0.145, 0.165] };
/** What the ground is worth to a man of sense against each people, in the enemy's own worth: on a bare plain he won two days in five at even odds, at a ford or in a wood
 *  two in three, and whoever may choose his ground had twenty points for nothing. Who sets up a field for given odds puts it back into the scales (`lay`; a life does,
 *  engine/pugna.ts; Conquest weighs the field itself): plain, hills, river, forest, a pass, a lake. Measured, tests/r746.test.ts. */
export type Lie = 'plain' | 'hills' | 'river' | 'forest' | 'pass' | 'lake';
const LIES: Lie[] = ['plain', 'hills', 'river', 'forest', 'pass', 'lake'];
const LAY: Record<Style, number[]> = { punic: [-0.046, 0, 0.052, 0.057, -0.061, -0.019], host: [-0.065, -0.034, 0.085, 0.035, -0.046, 0.008], riders: [-0.078, -0.054, -0.05, 0.202, -0.045, -0.036], mailed: [-0.057, -0.06, -0.009, 0.121, -0.07, -0.07], pikes: [-0.156, -0.085, 0.13, 0.055, -0.149, 0.072], hillmen: [-0.061, -0.034, 0.031, 0.075, -0.065, -0.008], romans: [-0.023, -0.004, 0.066, 0.019, -0.046, -0.023], slaves: [-0.034, -0.053, 0.131, 0.052, -0.027, 0.048] };
const LAY_SMALL: Record<Style, number[]> = { punic: [-0.027, 0.004, 0.004, 0.008], host: [-0.053, -0.042, 0.118, -0.011], riders: [-0.061, -0.095, -0.187, 0.42], mailed: [-0.127, -0.102, -0.062, 0.32], pikes: [-0.34, 0.006, 0.19, 0.043], hillmen: [-0.042, -0.049, -0.015, 0.044], romans: [-0.046, -0.053, 0.052, -0.008], slaves: [-0.061, -0.027, 0.101, 0.008] };
export const layOf = (style: Style, lie: Lie, small = false): number => (small ? LAY_SMALL : LAY)[style][LIES.indexOf(lie)] ?? 0;
const SHOTS: Partial<Record<Style, number>> = { hillmen: 4, punic: 3, slaves: 1 };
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
  const edge = Math.log(p / (1 - p)), q = clamp((u.small ? EVEN_SMALL : EVEN)[u.style] * Math.exp(-edge * (STEEP[u.style]?.[u.small ? 1 : 0] ?? SLOPE) + luck * 0.16 + (u.lay ?? 0)), 0.5, 4);
  const wing = (i: number) => !u.small && (i === 0 || i === n - 1);
  const body = (i: number, k: number, foe: boolean): Body => ({ str: 100, nerve: foe ? 78 : 80, tired: 0, pos: 0, up: true, q: k, ...(wing(i) || (foe && horsey) ? { horse: true } : {}) });
  const a: Acies = {
    turn: 1, of: u.small ? 5 : 7, style: u.style, land: u.lands ?? LANDS[u.ground](s, n), reserve: !u.small, foeReserve: !u.small && u.style !== 'riders' && u.style !== 'hillmen',
    mine: Array.from({ length: n }, (_x, i) => ({ ...body(i, i === 4 ? u.horse ?? 1 : 1, false), ...(u.who?.[i] ? { who: u.who[i] } : {}) })),
    foe: Array.from({ length: n }, (_x, i) => body(i, q * (u.style === 'punic' && wing(i) ? 1.15 : u.style === 'pikes' && !wing(i) ? 1.08 : u.style === 'romans' ? 1 : wing(i) && u.style === 'slaves' ? 0.8 : 1), true)),
    lead: -1, hits: 0, plan: [], eye: !!u.eye, voice: (u.voice ?? 10) * (u.small ? 0.45 : 1), done: { stand: 0, hold: 0, press: 0, give: 0, wheel: 0 }, rode: 0, wheeled: 0, seen: [],
    ...(u.wet ? { wet: true } : {}), ...(u.hard ? { hard: true } : {}), ...(u.blind ? { blind: true } : {}), ...(u.beasts ? { beasts: true } : {}), ...(u.fate ? { fate: u.fate } : {}), ...(u.small ? { small: true } : {}),
    ...(u.shots ?? SHOTS[u.style] ? { shots: u.shots ?? SHOTS[u.style] } : {}),
  };
  dawn(s, a, u.mind); planFoe(s, a);
  return a;
}

// —— the enemy ——
/** What the enemy will do next turn: his plan, his doubts and his dice are in engine/mens.ts. It is made before your orders, and is not
 *  shown: only what can be seen of it is (Mind.sign). */
export function planFoe(s: GameState, a: Acies): void {
  const m = a.mind ?? dawn(s, a);
  if (a.turn > 1) think(s, a, m);
  a.plan = turnOf(s, a, m);
  if (a.man) answer(s, a, m);
  if (a.rule) OWN[a.rule]?.plan?.(s, a);
  show(s, a, m);
}

/** what a fresh line gives to the one it joins */
export const FRESH = { str: 38, nerve: 32, tired: 30 };
const join = (b: Body): void => {
  if (b.up) { b.str = Math.min(110, b.str + FRESH.str); b.nerve = Math.min(100, b.nerve + FRESH.nerve); b.tired = Math.max(0, b.tired - FRESH.tired); } else { b.up = true; b.str = 66; b.nerve = 72; b.tired = 0; b.pos = 0; }
};
const NAMES5 = ['the horse on the left', 'the left', 'the middle', 'the right', 'the horse on the right'], NAMES3 = ['your left', 'your middle', 'your right'];
/** the Gauls have, the left has */
export const has = (name: string): string => (/\b(\w+s|men|Chatti|Cherusci|Bructeri|Marsi)\b/.test(name) ? 'have' : 'has');
/** Conquest: what stands at the end of the line there need not be horse (R744) */
/** a field of Conquest, where every body has its depth. Never his design: that he has one today must not be heard in how your own men are called (R744) */
const inWar = (a: Acies, i: number): boolean => a.mine[i]?.deep !== undefined;
const afoot = (a: Acies, i: number): string | undefined => (inWar(a, i) && a.mine.length === 5 && (i === 0 || i === 4) && !a.mine[i].horse ? i ? 'the far right' : 'the far left' : undefined);
export const laneName = (a: Acies, i: number): string => a.names?.[i] ?? afoot(a, i) ?? (a.mine.length === 3 ? NAMES3 : NAMES5)[i];
/** ...and whose it is, where that could be asked: "The left has broken" is said of neither side */
const whose = (a: Acies, i: number): string => (inWar(a, i) && !a.names?.[i] ? laneName(a, i).replace(/^the /, 'your ') : laneName(a, i));
export const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** What it does for a body to see him come. */
export const voiceAt = (a: Acies, lane: number): number => (a.seen.includes(lane) ? 2 : a.voice);

/** how often they do */
export const OWN_SENSE = 0.85;
/** What the officers do where no order came: they stand firm before men who come on, and go at men who wait, as far as their breath lasts. Nothing cleverer: the wheel, the step back and the reserve are the general's. */
function officers(s: GameState, a: Acies, orders: readonly Order[]): Order[] {
  if (!a.own) return [];
  return a.mine.flatMap((b, i): Order[] => { if (!b.up || !a.foe[i].up || orders.some((o) => o.lane === i && isAct(o))) return []; const heeds = rand(s) < a.own!, sign = a.mind?.sign[i] ?? '', waits = sign === 'still' || sign === 'loose' || sign === 'column' || (!!a.keen && sign === 'gaps'); return heeds ? [{ lane: i, act: waits && b.tired < 60 && b.nerve > 30 ? 'press' : 'hold', off: true }] : []; });
}

/** turns before a general who had nobody to send is asked again */
export const ASKS = 2;
/** What the rest of the line does where one man holds one place in it (R843): the general's own design first, then what each officer sees before
 *  him; whoever has nobody left in front of him turns on the next; and the reserve goes where the line is weakest, or where he was asked for it. */
function underHim(s: GameState, a: Acies, his: readonly Order[], says: string[]): Order[] {
  const at = a.post!, out = [...his], ask = out.findIndex((o) => o.act === 'reserve');
  if (ask >= 0 && rand(s) >= at.ask) { out.splice(ask, 1); at.asked = a.turn; says.push('You asked for the reserve. The general has nobody to send'); }
  a.mine.forEach((b, i) => {
    if (i === at.lane || !b.up) return;
    if (!a.foe[i].up) { const to = [i - 1, i + 1].find((j) => a.foe[j]?.up); if (to !== undefined) out.push({ lane: i, act: 'wheel', to }); return; }
    const does = at.does?.find(([l, , t]) => l === i && (t === undefined || t === a.turn));
    if (does && does[1] === 'own') { if (a.rule && OWN[a.rule]?.orders?.({ ...a, post: undefined }, i, []).some((o) => o.act === 'own')) out.push({ lane: i, act: 'own' }); }
    else if (does) { if (b.tired < 78) out.push({ lane: i, act: does[1] as Act }); return; }
    if (rand(s) >= OWN_SENSE) return;
    const sign = a.mind?.sign[i] ?? '', waits = sign === 'still' || sign === 'loose' || sign === 'column';
    out.push({ lane: i, act: waits && b.tired < 60 && b.nerve > 30 ? 'press' : 'hold' });
  });
  if (a.reserve && a.turn > 2 && !out.some((o) => o.act === 'reserve')) { const weak = a.mine.map((b, i) => [b.up ? b.nerve : 0, i]).filter(([v, i]) => i !== at.lane && v < 34).sort((x, y) => y[0] - x[0])[0]; if (weak) out.push({ lane: weak[1], act: 'reserve' }); }
  return out;
}

/** One turn: the orders are carried out, the enemy does what he showed, and what comes of it is written into the game. */
export function takeTurn(s: GameState, a: Acies, given: readonly Order[]): Beat {
  if (a.over && a.last) return a.last; // a field that has been left is not fought on (R746)
  const says: string[] = [], m = a.mind;
  word(a, given);
  if (m) noted(a, m, given);
  const orders = a.post ? underHim(s, a, whole(a, given), says) : whole(a, given);
  const send = orders.find((o) => o.act === 'reserve'), ride = orders.find((o) => o.act === 'ride');
  if (send && a.reserve) { const was = a.mine[send.lane].up; join(a.mine[send.lane]); if (a.spare) a.spare = false; else a.reserve = false; says.push(was ? `The reserve comes up behind ${laneName(a, send.lane)}` : `The reserve fills the hole at ${laneName(a, send.lane)}`); }
  if (ride) { if (a.lead !== ride.lane) { const b = a.mine[ride.lane]; b.nerve = Math.min(100, b.nerve + voiceAt(a, ride.lane)); a.seen.push(ride.lane); a.rode++; } a.lead = ride.lane; }
  for (const o of orders) if (o.act in a.done) a.done[o.act as Act]++;
  const shot = orders.find((o) => o.act === 'volley'), loose = orders.find((o) => o.act === 'loose'), tusks = loose ? rand(s) >= turnsBack(a, loose.lane) : undefined;
  const own = officers(s, a, orders), all = own.length ? [...orders, ...own] : orders;
  const x = clash(a, all, true, a.keen ? () => 0.85 + rand(s) * 0.3 : () => 0.7 + rand(s) * 0.6, tusks); // in a life and in Practice the dice weigh half as much (R880)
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
  for (const o of all) if (o.act === 'hold' && a.mine[o.lane].up && a.foe[o.lane].up) a.mine[o.lane].nerve = Math.min(100, a.mine[o.lane].nerve + (comesOn(a.plan[o.lane].act) ? FIRM.heart : 0));
  if (a.beasts && a.plan.some((p) => p.act === 'beasts')) delete a.beasts;
  { const o = orders.find((x) => x.act === 'scout'); if (o && m) m.look = { at: o.lane, until: a.turn + 3 }; else if (m?.look && m.look.until <= a.turn) delete m.look; }
  if (a.lead >= 0) { const b = a.mine[a.lead]; if (b.up) b.nerve = Math.min(100, b.nerve + (a.small ? 1 : 4)); }
  const shake = (l: Body[], i: number, d: number) => { for (const j of [i - 1, i + 1]) if (l[j]?.up) l[j].nerve = clamp(l[j].nerve + d, 1, 100); };
  fell.forEach((f, i) => { if (!f) return; shake(a.mine, i, -7); shake(a.foe, i, 4); says.push(`${cap(whose(a, i))} ${has(laneName(a, i))} broken`); if (a.lead === i) a.lead = -1; });
  ran.forEach((f, i) => { if (!f) return; shake(a.foe, i, -7); shake(a.mine, i, 4); says.push(`They are running before ${laneName(a, i)}`); });
  x.drawn.forEach((i) => { if (a.mine[i].up) says.push(x.mine[i] > x.foe[i] ? `A trick: ${laneName(a, i)} ${has(laneName(a, i))} followed too far` : `${cap(laneName(a, i))} ${has(laneName(a, i))} caught them as they drew back`); });
  if (a.second !== undefined) { if (a.foeReserve) { join(a.foe[a.second]); a.foeReserve = false; says.push(`Their second line is in, against ${laneName(a, a.second)}`); } a.second = undefined; }
  if (x.danger && rand(s) < x.danger) { a.hits++; if (a.lead >= 0) { for (const b of a.mine) if (b.up) b.nerve = clamp(b.nerve - 6, 1, 100); a.lead = -1; } says.push('You are hit, and carried back'); }
  if (a.prize || a.aid) fieldAfter(a, says, join);
  a.last = { mine: x.mine, foe: x.foe, says, ...(own.length ? { own: own.map((o): [number, Act] => [o.lane, o.act as Act]) } : {}) };
  settle(a);
  if (a.rule) OWN[a.rule]?.after?.(s, a, orders, says);
  if (a.man && !a.man.told && inside(a)) { a.man = { ...a.man, told: true }; if (m) walkedIn(m); if (!a.rule) says.unshift('They have walked into the hollow'); }
  if (a.man && doneWith(a)) { if (!a.over) says.unshift(overSay(a)); delete a.man; }
  if (!a.over) { a.turn++; if (a.mist && a.turn >= a.mist) { delete a.mist; delete a.blind; says.unshift('The mist lifts'); } planFoe(s, a); if (a.man?.seen === a.turn) says.unshift('They have seen what your line is about'); if (m) { delete m.hear; if (m.look && orders.some((o) => o.act === 'scout')) says.unshift(m.hear = report(a, m, (i) => laneName(a, i))); } }
  return a.last;
}

/** The strength and the heart that are left on a side. */
export const weight = (l: readonly Body[]): number => l.reduce((n, b) => n + (b.up ? b.nerve * (0.4 + 0.6 * b.str / STR0) : 0), 0);
/** Which way it is going: 0 all theirs, 1 all yours. */
export function tide(a: Acies): number { const m = weight(a.mine) + (a.reserve ? 28 : 0), f = weight(a.foe) + (a.foeReserve ? 28 : 0); return clamp(0.5 + (m - f) / (m + f + 60), 0.05, 0.95); }
function settle(a: Acies): void {
  const n = a.mine.length, most = Math.ceil(n / 2);
  const gone = (l: Body[]) => l.length - alive(l) >= most || weight(l) < 15 * n;
  if (a.post && !a.mine[a.post.lane].up) { a.over = a.fate === 'won' ? 'won' : 'lost'; a.how = 'post'; return; } // the day goes on without him
  const we = a.fate !== 'won' && gone(a.mine), they = a.fate !== 'lost' && gone(a.foe);
  if (we || they) { a.over = they && (!we || weight(a.mine) > weight(a.foe)) ? 'won' : 'lost'; a.how = 'broke'; return; }
  if (a.turn >= a.of) { a.how = 'dusk'; a.over = a.fate === 'won' ? 'won' : a.fate !== 'lost' && weight(a.mine) > weight(a.foe) * (a.must ? MUST : 1) ? 'won' : 'lost'; }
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
export function worth(a: Acies, given: readonly Order[]): number {
  const orders = whole(a, given), b: Acies = { ...a, mine: a.mine.map((m) => ({ ...m })), foe: a.foe }, send = orders.find((o) => o.act === 'reserve'), ride = orders.find((o) => o.act === 'ride');
  if (send) join(b.mine[send.lane]);
  if (ride) { b.mine[ride.lane].nerve = Math.min(100, b.mine[ride.lane].nerve + voiceAt(a, ride.lane)); b.lead = ride.lane; }
  const x = clash(b, orders, true);
  const firm = (i: number) => (orders.some((o) => o.act === 'hold' && o.lane === i) && a.foe[i].up && comesOn(a.plan[i]?.act ?? 'stand') ? FIRM.heart : 0);
  const left = (l: Body[], hurt: number[], tired: number[]) => l.reduce((n, m, i) => { if (!m.up) return n; const v = Math.min(100, m.nerve - hurt[i] + (l === b.mine ? firm(i) : 0)), st = m.str - hurt[i] * 0.5; return v <= 0 || st <= 20 ? n - 34 : n + Math.sqrt(v) * 8 + st * 0.2 - Math.max(0, m.tired + tired[i]) * 0.26; }, 0);
  const deep = b.mine.reduce((n, m, i) => n + (m.up && m.pos + x.posMine[i] >= 1 ? (a.style === 'punic' || a.style === 'hillmen' ? 3.5 : 1.5) * (m.pos + x.posMine[i]) : 0) + (m.pos + x.posMine[i] <= -2 ? 5 : 0), 0);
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
/** The danger that he can ride into there, whatever they do and however the dice fall: "at most" was reckoned from men who press, and a charge or riders in the side
 *  were worse than was said (R746). */
export function rideRisk(a: Acies, given: readonly Order[], o: Order): [least: number, most: number] {
  let top = 0;
  for (const act of ['press', 'charge', ...(a.beasts ? ['beasts' as const] : [])] as FoeAct[]) for (const side of [false, true]) top = Math.max(top, foresee({ ...a, plan: a.foe.map((b, i) => (side && b.horse && Math.abs(i - o.lane) === 1 ? { act: 'flank' as const, to: o.lane } : { act })) }, given, o).danger);
  const calm = foresee({ ...a, plan: a.foe.map(() => ({ act: 'rest' as const })) }, given, o).danger;
  return [clamp(0.03 + (calm - 0.03) * 0.7, 0.03, 0.25), clamp(0.03 + (top - 0.03) * 1.3, 0.03, 0.25)];
}
/** The whole day, by somebody's orders. */
export function playOut(s: GameState, a: Acies, orders: (s: GameState, a: Acies) => Order[]): Acies { while (!a.over) takeTurn(s, a, orders(s, a)); return a; }
/** The scales of a turn, for two players who fight each other on this field (engine/conquest/duoField.ts, R741). */
export const DUEL = { MINE, FIRM, YIELD, CROWD, ASIDE, HURT, DEEP, landAtk, join, settle } as const;
