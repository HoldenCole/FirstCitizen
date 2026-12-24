// Conquest: what he has set out to do (R743). At the beginning of a war he draws one of seven ways to win it: by who he is, by
// what you are and leave open, and by dice, so that the likeliest comes less than half the time. It bends the scales that he
// weighs every march on (foe.ts), and he drops it when it does not go well, when you leave him an opening, and now and then for
// no reason that you can see. Nothing of this is shown while it lasts: you see where his armies stand, and must read them.
import { AFTER, ANYBODY, DROPPED, HEARD, LEAN, PLANS, PULLS, type Habit, type Plan, type Weights } from '../../data/conquest/strategies';
import type { War } from '../../data/conquest';
import { rand } from '../rng';
import { isFirst } from './first';
import { knownFor } from './habits';
import { might } from './ask';
import { mannerOf } from './mind';
import type { Deed } from './orders';
import { say, seatOf, thirds } from './rules';
import { armiesOf, armyAt, dice, held, near, other, placeOf, sideOf, war, type Army, type Conquest, type Level, type Who } from './state';

export interface Bent { plan: Plan; /** since which turn, and how he stood then */ since: number; had: number; /** what he tried before, and until when */ past?: [Plan, number][]; /** what he has heard of you, and whether it has been told */ heard?: Habit; told?: true }
/** Nobody does the likeliest thing half the time. */
export const MOST_SURE = 0.42;
const SHY: Record<Level, number> = { easy: 0, even: 0.8, hard: 1.2 };
const lead = (c: Conquest, side: Who): Army | undefined => armiesOf(c, side).sort((x, y) => Number(!!y.chief.general) - Number(!!x.chief.general) || y.units.length - x.units.length)[0];

/** The three layers without the dice: who he is, and what you are. As shares of one. */
export function shares(c: Conquest, side: Who, not?: Plan): Record<Plan, number> {
  const w: Weights = { ...(LEAN[c.war]?.[side] ?? ANYBODY) }, he = other(side), up = (k: Plan, by: number): void => { if (w[k]) w[k]! *= by; };
  for (const a of armiesOf(c, side)) for (const [k, v] of Object.entries(PULLS[mannerOf(a)]) as [Plan, number][]) if (w[k]) w[k]! += v * (a.chief.general ? 1 : 0.4);
  if (c.level !== 'easy') {
    const seat = seatOf(c, he), bare = !armyAt(c, seat, he) && !near(c, seat).some((n) => armyAt(c, n.to, he)), mine = held(c, he), empty = mine.filter((k) => !armyAt(c, k, he) && !near(c, k).some((n) => armyAt(c, n.to, he))).length, m = might(c, side) / Math.max(1, might(c, he));
    if (bare) up('seat', c.towns[seat].garr <= 3 ? 1.7 : 1.3); if (empty * 2 > mine.length) up('behind', 1.4); if (thirds(c).length >= 4) up('folk', 1.3);
    if (m > 1.25) up('men', 1.5); if (m < 0.8) { up('wall', 1.5); up('men', 0.6); } if (c.ships[side] > c.ships[he]) up('sea', 1.4);
    const h = side !== c.me ? knownFor(c) : undefined; if (h) for (const [k, v] of Object.entries(HEARD[h].pulls) as [Plan, number][]) up(k, 1 + (v - 1) * SHY[c.level]);
  }
  if (!thirds(c).length) delete w.folk; if (!c.ships[side] || !war(c).lanes.length) delete w.sea; if (c.towns[seatOf(c, he)].owner === side || placeOf(c, seatOf(c, he)).camp) delete w.seat; if (not) delete w[not];
  for (const [p] of c.bent?.[side]?.past ?? []) if (w[p]) w[p]! *= 0.6;
  // the top is cut off, and shared out among the rest
  const all = PLANS.map((k) => w[k] ?? 0), sum = all.reduce((n, x) => n + x, 0) || 1, l = all.map((x) => x / sum), top = Math.max(...l), over = Math.max(0, top - MOST_SURE), rest = 1 - top || 1;
  return Object.fromEntries(PLANS.map((k, i) => [k, over && l[i] === top ? MOST_SURE : l[i] + (over * l[i]) / rest])) as Record<Plan, number>;
}
export function draw(c: Conquest, side: Who, not?: Plan): Plan { const p = shares(c, side, not); let r = rand(dice(c)); for (const k of PLANS) if (p[k] && (r -= p[k]) <= 0) return k; return PLANS.find((k) => p[k]) ?? 'rich'; }
/** At the beginning, before anybody has moved. */
export function setOut(c: Conquest, side: Who): void { if (isFirst(c)) return; const h = side !== c.me && c.level !== 'easy' ? knownFor(c) : undefined; (c.bent ??= {})[side] = { plan: draw(c, side), since: c.turn, had: held(c, side).length, ...(h ? { heard: h } : {}) }; }

const nameOf = (c: Conquest, side: Who): string => { const a = lead(c, side); return shortOf(a?.chief.gift ? a.chief.name : sideOf(c, side).general.name); };
/** A man by the name that everybody calls him. */
export const shortOf = (n: string): string => (/,| the | of /.test(n) ? n.split(/,| the | of /)[0] : n.split(' ').pop()!);
const fill = (t: string, c: Conquest, side: Who): string => t.replace('#', nameOf(c, side)).replace('@', placeOf(c, seatOf(c, other(side))).name);
/** Every turn he asks himself whether it still goes well. */
export function rethink(c: Conquest, side: Who): void {
  const b = c.bent?.[side]; if (!b) { setOut(c, side); return; }
  const s = dice(c), n = c.turn - b.since, gained = held(c, side).length - b.had, seat = seatOf(c, other(side)), lvl = c.level, r = rand(s);
  // what he had heard of you is told when it has done its work
  if (b.heard && !b.told && side !== c.me && c.turn >= 3 && rand(s) < 0.4) { b.told = true; say(c, { at: lead(c, side)?.at ?? seat, by: side, kind: 'word', text: fill(HEARD[b.heard].text, c, side), good: false }); }
  const open = b.plan !== 'seat' && !placeOf(c, seat).camp && c.towns[seat].owner !== side && c.towns[seat].garr <= 3 && !armyAt(c, seat) && armiesOf(c, side).some((a) => near(c, a.at).some((x) => x.to === seat));
  const done = (b.plan === 'folk' && !thirds(c).length) || (b.plan === 'sea' && !c.ships[side]) || (b.plan === 'seat' && c.towns[seat].owner === side);
  let next: Plan | undefined;
  if (done) next = draw(c, side, b.plan);
  else if (open && n >= 1 && r < { easy: 0.15, even: 0.45, hard: 0.7 }[lvl]) next = 'seat';
  else if (n >= 3 && gained <= 0 && r < { easy: 0.25, even: 0.42, hard: 0.55 }[lvl] && !(b.plan === 'wall' && gained === 0 && r > 0.2)) next = draw(c, side, b.plan);
  else if (n >= 2 && r > 0.95) next = draw(c, side, b.plan);
  // a word goes round: mostly when it is so, now and then because he has sent it round himself
  const talk = side !== c.me && !open && !done && (next ? rand(s) < (lvl === 'easy' ? 0.7 : lvl === 'even' ? 0.4 : 0.25) : n >= 2 && lvl !== 'easy' && rand(s) < 0.025 * (lvl === 'hard' ? 2 : 1));
  if (talk && b.plan !== c.bent![side]?.past?.at(-1)?.[0]) say(c, { at: lead(c, side)?.at ?? seat, by: side, kind: 'word', text: fill(DROPPED[b.plan], c, side), good: true });
  if (next) c.bent![side] = { plan: next, since: c.turn, had: held(c, side).length, past: [...(b.past ?? []), [b.plan, c.turn]], ...(b.heard ? { heard: b.heard } : {}), ...(b.told ? { told: true as const } : {}) };
}
/** What he was about, in a sentence for the last page. */
export function meant(c: Conquest): string | undefined {
  const side = other(c.me), b = c.bent?.[side]; if (!b) return undefined;
  return `${nameOf(c, side)} wanted ${[...(b.past ?? []).map(([p]) => p), b.plan].filter((p, i, l) => p !== l[i - 1]).slice(0, 4).map((p) => fill(AFTER[p], c, side)).join(', then ')}.`;
}

// —— how it bends the scales ——
const FAR = new WeakMap<War, Record<string, Record<string, number>>>();
/** steps by any road, open or not */
function off(c: Conquest, from: string, to: string): number {
  const w = war(c); let m = FAR.get(w); if (!m) FAR.set(w, (m = {})); let d = m[from];
  if (!d) { d = m[from] = { [from]: 0 }; const q = [from]; for (let k = q.shift(); k !== undefined; k = q.shift()) for (const [a, b] of [...w.roads, ...w.lanes]) { const n = a === k ? b : b === k ? a : undefined; if (n !== undefined && d[n] === undefined) { d[n] = d[k] + 1; q.push(n); } } }
  return d[to] ?? 9;
}
const planOf = (c: Conquest, side: Who): Plan | undefined => c.bent?.[side]?.plan;
/** What a place is worth to him beyond what it is worth to anybody. */
export function bentAt(c: Conquest, side: Who, at: string): number {
  const plan = planOf(c, side), t = c.towns[at]; if (!plan || t.owner === side) return 0; const p = placeOf(c, at), he = other(side);
  switch (plan) {
    case 'seat': return p.rank === 'seat' && p.of === he ? 2.4 : Math.max(0, 1.5 - 0.5 * off(c, seatOf(c, he), at));
    case 'rich': return p.rank === 'seat' ? -1.5 : (p.worth - 1.4) * 1.1 + (p.gives ? 0.8 : 0);
    case 'folk': return t.owner === 2 ? 3 : p.rank === 'seat' ? -1 : 0;
    case 'wall': return p.of === side ? 1.6 : -0.7;
    case 'sea': return p.port ? 1.3 : -0.3;
    case 'men': return p.rank === 'seat' ? -1 : -0.2;
    case 'behind': return t.owner !== he ? 0 : !armyAt(c, at, he) && !near(c, at).some((n) => armyAt(c, n.to, he)) ? 1.9 : -0.5;
  }
}
/** ...a battle with an army; the odds that he asks for; and the other things that an army can do. */
export const bentFight = (c: Conquest, side: Who): number => ({ men: 2.4, wall: -1, behind: -1.2, folk: -0.4 } as Partial<Record<Plan, number>>)[planOf(c, side) ?? 'rich'] ?? 0;
export const bentDare = (c: Conquest, side: Who): number => ({ men: -0.03, wall: 0.05, behind: 0.03 } as Partial<Record<Plan, number>>)[planOf(c, side) ?? 'rich'] ?? 0;
export const bentDeed = (c: Conquest, side: Who, d: Deed): number => ({ wall: { dig: 0.7, raid: 0.6, watch: 0.5 }, men: { watch: 0.6 }, behind: { raid: 0.9, split: 0.6 }, folk: { raid: -0.5 } } as Partial<Record<Plan, Partial<Record<Deed, number>>>>)[planOf(c, side) ?? 'rich']?.[d] ?? 0;
export const wants = (c: Conquest, side: Who, plan: Plan): boolean => planOf(c, side) === plan;
