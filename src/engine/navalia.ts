// A battle at sea, played (R732): two lines of five squadrons, bows to bows, seen from a height, and two signals in a turn. The
// admiral rams, shears the enemy's oars, grapples and boards, throws fire, backs water, or falls on the side of the ship next
// door. Neither knows what the other is about to do (engine/mensMaris.ts
// has the other's mind); the wind that will blow is shown. This file is the game alone: it wants
// nothing of GameState but the dice (`rng`), and knows nothing of careers or wars. engine/pugna.ts sets it up from a life; the
// screen is ui/seaGame.tsx.
//
// How it hangs together: a ram sinks a ship that shows its side, and wastes itself on one that shows its bow. Whoever shears,
// or rounds, or throws, shows his side. Without oars a ship can neither turn nor flee. To grapple is to stop, for both. Big
// ships stand and board; light ones run and shear, and may row where the big ones go aground. Fire goes with the wind, and
// against it comes home (tests/r732b.test.ts).
import { answers, dawn, noted, report, show, think, weigh, type Plan } from './mensMaris';
import { pick, type Mind, type Wits } from './mens';
import { clamp, rand } from './rng';

export type Dice = { rng: number };
export type ShipAct = 'stand' | 'ram' | 'shear' | 'board' | 'fire' | 'back' | 'round' | 'cut' | 'own';
export type Kind = 'heavy' | 'light';
/** which way the wind blows: from behind us, from behind them, or not at all */
export type Wind = 'ours' | 'theirs' | 'still';
/** the enemy's way at sea: tall ships that stand and board, light ones that shear and burn, rowers who ram, or Romans */
export type Way = 'tall' | 'raiders' | 'rowers' | 'romans';
export interface Squad { /** what is left of the ships, of the men on deck and of the oars, 100 each */ hull: number; men: number; oars: number; kind: Kind; q: number; up: boolean; /** how it was lost */ taken?: boolean; pos: number; burning?: boolean; who?: string }
export interface Signal { lane: number; act: ShipAct | 'reserve' | 'scout'; /** round: the ships it falls on */ to?: number }
export interface Beat { mine: number[]; foe: number[]; /** oars broken */ mineOars: number[]; foeOars: number[]; says: string[] }
export interface Navalia {
  turn: number; of: number; way: Way; mine: Squad[]; foe: Squad[];
  /** how often the captains who had no signal do what is called for (R880) */ own?: number;
  /** the lanes where the two are grappled together */
  locked: boolean[];
  /** the squadron nearest the land has rocks under it */
  shallows: boolean; wind: Wind; next: Wind;
  /** the bridge with the spike: Roman ships only, in the first war with Carthage */
  crow?: boolean; foeCrow?: boolean;
  pots: number; foePots: number; reserve: boolean; foeReserve: boolean; second?: number;
  /** what each fleet weighed when it put out, where the two are not alike (R747): the cost of the day is counted from it */
  from?: { mine: number; foe: number };
  plan: Signal[]; eye: boolean; fate?: 'lost'; done: Partial<Record<Signal['act'], number>>;
  /** who the other one is, what he means to do, and what can be seen of it (R743, engine/mensMaris.ts) */
  mind?: Mind;
  last?: Beat; over?: 'won' | 'lost'; how?: 'broke' | 'dusk';
  /** Conquest's great battles (R738): the one thing that this battle has of its own, and what it counts */
  rule?: string; mark?: Record<string, number>;
}
/** What a sea battle with a thing of its own changes (engine/conquest/pugnae.ts). A life has none of it. */
export interface OwnRule { clash?(n: Navalia, signals: readonly Signal[], out: Blow, die: () => number): void; signals?(n: Navalia, lane: number, list: Signal[]): Signal[]; plan?(s: Dice, n: Navalia): void; after?(s: Dice, n: Navalia, signals: readonly Signal[], says: string[]): void; worth?(n: Navalia, signals: readonly Signal[]): number; /** how much more the staff's plain man wants a signal for it (R747) */ wants?(n: Navalia, o: Signal): number }
export const OWN: Record<string, OwnRule> = {};
export const LANES = 5, SIGNALS = 2;
const SHORE = ['the ships by the shore', 'the left', 'the middle', 'the right', 'the ships to seaward'], OPEN = ['the far left', 'the left', 'the middle', 'the right', 'the far right'];
export const laneName = (n: { shallows: boolean }, i: number): string => (n.shallows ? SHORE : OPEN)[i];
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
export const alive = (l: readonly Squad[]): number => l.filter((b) => b.up).length;
/** how fast a squadron moves: by its oars, its build, and the ground under it */
export const speed = (n: Navalia, i: number, b: Squad): number => clamp(b.oars, 0, 100) / 100 * (b.kind === 'heavy' ? (n.shallows && i === 0 ? 0.6 : 0.82) : 1.08);
/** how much of a side it shows to a ram */
const SHOWS: Record<ShipAct, number> = { stand: 0.55, ram: 0.8, shear: 1.45, board: 0.95, fire: 1.05, back: 0.15, round: 1.55, cut: 0.9, own: 0.55 };

/** Fire that there is a pot for: whoever orders more of it than he has on board sees the last one thrown, and no more (R747). */
const lit = (l: readonly Signal[], pots: number): Signal[] => { let left = Math.max(0, pots); return l.filter((o) => o.act !== 'fire' || left-- > 0); };
/** Whether one pot more can be thrown beside the signals that are made already. */
export const spare = (n: Navalia, given: readonly Signal[]): boolean => n.pots > given.filter((o) => o.act === 'fire').length;

export interface Blow { hull: [number[], number[]]; men: [number[], number[]]; oars: [number[], number[]]; lock: boolean[]; free: boolean[]; blaze: [boolean[], boolean[]]; ashore: [boolean[], boolean[]]; pos: [number[], number[]] }
/** What a turn does to each squadron. With `die` it is the turn itself; without, what is to be expected of it. Side 0 is ours. */
export function clash(n: Navalia, signals: readonly Signal[], die: () => number = () => 1): Blow {
  const z = () => Array<number>(LANES).fill(0), f = () => Array<boolean>(LANES).fill(false);
  const out: Blow = { hull: [z(), z()], men: [z(), z()], oars: [z(), z()], lock: f(), free: f(), blaze: [f(), f()], ashore: [f(), f()], pos: [z(), z()] };
  const all = [n.mine, n.foe], act = [lit(signals, n.pots), lit(n.plan, n.foePots)].map((l) => Array.from({ length: LANES }, (_x, i): Signal => l.find((o) => o.lane === i && o.act !== 'reserve' && o.act !== 'scout' && o.act !== 'own') ?? { lane: i, act: 'stand' }));
  const now = (side: number, i: number): ShipAct => { const a = act[side][i].act as ShipAct; return n.locked[i] ? (a === 'board' || a === 'cut' ? a : 'stand') : a === 'cut' ? 'stand' : a; };
  const wind = (side: number): number => (n.wind === 'still' ? 0 : (n.wind === 'ours') === (side === 0) ? 1 : -1);
  const shows = (side: number, i: number): number => { const b = all[side][i]; return (n.locked[i] ? 1.6 : SHOWS[now(side, i)] * (b.kind === 'heavy' && now(side, i) === 'stand' ? 0.82 : 1)) * (b.oars < 35 ? 1.55 : 1); };
  for (let i = 0; i < LANES; i++) for (const s of [0, 1]) {
    const o = all[s][i], e = all[1 - s][i], t = 1 - s; if (!o.up) continue;
    const a = now(s, i), his = now(t, i), v = speed(n, i, o), w = wind(s);
    if (o.burning) out.hull[s][i] += 7;
    if (a === 'stand' && !n.locked[i]) out.oars[s][i] -= 4;
    if (a === 'back') { out.oars[s][i] -= 3; out.pos[s][i] -= 1; if (n.shallows && i === 0 && o.kind === 'heavy') { out.hull[s][i] += 13; out.ashore[s][i] = true; } }
    if (a === 'round') { // past the end of the line, or through the gap, on to the next one's side
      const j = act[s][i].to ?? -1, x = all[t][j];
      if (x?.up && Math.abs(j - i) === 1) {
        const free = !e.up; // nobody holds it here
        out.hull[t][j] += 25 * o.q * v * (n.locked[j] ? 1.45 : x.oars < 35 ? 1.35 : 0.95) * (free ? 1.3 : 0.55 * (his === 'ram' ? 0.6 : 1)) * (now(t, j) === 'back' && !n.locked[j] ? 0.35 : 1) * die();
        out.oars[s][i] += 7;
      }
      if (e.up) out[his === 'stand' ? 'hull' : 'men'][s][i] += 4 * e.q; // he sees a side, and takes what he can
      continue;
    }
    if (!e.up) continue;
    if (n.locked[i]) { // hand to hand on the decks
      const hard = a === 'board' ? 1.22 : a === 'cut' ? 0.5 : 0.95, k = (o.kind === 'heavy' ? 1.2 : 0.86);
      out.men[t][i] += 14 * o.q * k * hard * (0.35 + 0.65 * o.men / 100) * (his === 'cut' ? 0.8 : 1) * die();
      if (a === 'cut') out.free[i] = true;
      continue;
    }
    const far = a === 'back' || his === 'back' ? 0.5 : 1;
    if (a !== 'ram' && a !== 'back') { out.men[t][i] += 4.2 * o.q * (o.kind === 'heavy' ? 1.35 : 0.9) * far * die(); }
    if (a === 'ram') {
      out.hull[t][i] += 21 * o.q * v * (1 + 0.15 * w) * (o.kind === 'heavy' ? 1.12 : 1) * shows(t, i) * die();
      out.oars[s][i] += his === 'back' ? 12 : 7; out.hull[s][i] += his === 'back' ? 0 : e.kind === 'heavy' && his !== 'shear' && his !== 'round' ? 5 : 2; out.pos[s][i] += his === 'ram' ? 0 : 1;
    }
    if (a === 'shear') {
      const k = clamp(0.62 + (v - speed(n, i, e)) * 0.9, 0.12, 1.15) * (his === 'ram' ? 0.5 : his === 'back' ? 0.25 : his === 'shear' ? 0.6 : 1);
      out.oars[t][i] += 44 * k * (0.7 + 0.3 * o.q) * die(); out.oars[s][i] += 7;
    }
    if (a === 'board') {
      const crow = s === 0 ? n.crow : n.foeCrow, k = grip(n, s, i, his);
      out.men[t][i] += 11 * o.q * (o.kind === 'heavy' ? 1.2 : 0.86) * k * die();
      if (k >= 0.5 || crow) out.lock[i] = true;
      out.pos[s][i] += 1; out.men[s][i] += 4 * e.q;
    }
    if (a === 'fire') {
      const hit = (w > 0 ? 21 : w < 0 ? 6 : 13) * (his === 'back' ? 0.5 : his === 'ram' || his === 'board' ? 1.15 : 1) * (0.7 + 0.3 * o.q);
      out.hull[t][i] += hit * die(); out.men[t][i] += hit * 0.25; if (w > 0) out.blaze[t][i] = true;
      if (w < 0) { out.hull[s][i] += 11 * die(); out.blaze[s][i] = true; }
    }
  }
  // a gap in the line: the ships on the other side of it come through
  for (const s of [0, 1]) for (let i = 0; i < LANES; i++) if (all[s][i].up) for (const j of [i - 1, i + 1]) {
    const by = all[1 - s][j], nb = all[s][j]; if (!by?.up || n.locked[j]) continue;
    if (!nb.up || all[s][i].pos - nb.pos >= 2) out.hull[s][i] += (nb.up ? 4 : 5.5) * by.q * speed(n, j, by) * die();
  }
  if (n.fate === 'lost') out.hull[1] = out.hull[1].map((x) => x * 0.7);
  if (n.rule) OWN[n.rule]?.clash?.(n, signals, out, die);
  return out;
}
/** how well the grapples hold: a ship with its oars slips away, unless the spike of a crow comes down on it */
function grip(n: Navalia, side: number, i: number, his: ShipAct): number {
  const e = (side === 0 ? n.foe : n.mine)[i], o = (side === 0 ? n.mine : n.foe)[i], crow = side === 0 ? n.crow : n.foeCrow;
  const k = clamp(1.12 - speed(n, i, e) * 0.62 + (speed(n, i, o) - 0.8) * 0.3, 0.15, 1) * (his === 'back' ? 0.35 : his === 'shear' || his === 'round' ? 0.75 : 1);
  return crow ? Math.max(0.85, k) : k;
}

/** The signals that can be made to a squadron now. */
export function signalsFor(n: Navalia, lane: number, side: 0 | 1 = 0): Signal[] {
  const us = side ? n.foe : n.mine, them = side ? n.mine : n.foe, b = us[lane], e = them[lane], out: Signal[] = [];
  if (!b || n.over) return out;
  if (b.up && n.locked[lane]) out.push({ lane, act: 'board' }, { lane, act: 'cut' });
  else if (b.up) {
    if (e.up) { out.push({ lane, act: 'ram' }, { lane, act: 'shear' }, { lane, act: 'board' }); if ((side ? n.foePots : n.pots) > 0) out.push({ lane, act: 'fire' }); if (b.pos > -2) out.push({ lane, act: 'back' }); }
    for (const to of [lane - 1, lane + 1]) if (them[to]?.up) out.push({ lane, act: 'round', to });
  }
  if (side ? n.foeReserve : n.reserve) out.push({ lane, act: 'reserve' });
  if (!side && n.mind && b.up && e.up && !n.locked[lane] && !(n.mind.look && n.mind.look.until > n.turn)) out.push({ lane, act: 'scout' });
  if (n.rule && !side) return OWN[n.rule]?.signals?.(n, lane, out) ?? out;
  return out;
}
export const same = (x: Signal, y: Signal): boolean => x.lane === y.lane && x.act === y.act && x.to === y.to;
export const signalsLeft = (given: readonly Signal[]): number => SIGNALS - given.length;
/** Adds a signal in the place of another to the same squadron; the oldest is dropped when there are too many. */
export function giveSignal(given: readonly Signal[], o: Signal): Signal[] {
  const kind = (x: Signal) => (x.act === 'reserve' || x.act === 'scout' || x.act === 'own' ? x.act : `s${x.lane}`), rest = given.filter((x) => kind(x) !== kind(o));
  while (rest.length >= SIGNALS) rest.shift();
  return [...rest, o];
}

// —— the sea ——
export interface Setup {
  /** the chance that the engine gives the day: the two sides are weighed so that a sound admiral wins about as often */
  p: number; way: Way;
  /** his ships, from the shore to the open sea, and theirs; what is not said goes by the age and the enemy */
  mine?: Kind[]; foe?: Kind[];
  /** the bridge with the spike (260 to about 249 BC) */
  crow?: boolean; foeCrow?: boolean;
  /** land under the left of the line */
  shallows?: boolean; wind?: Wind;
  /** turns of fire on board */
  pots?: number; foePots?: number;
  /** a second line behind the first */
  reserve?: boolean; foeReserve?: boolean;
  /** how whole the ships come to it, 100 a full squadron */
  hull?: number; foeHull?: number;
  who?: (string | undefined)[]; eye?: boolean; fate?: 'lost';
  /** what is known of the other one, and what he knows of you */
  mind?: Wits;
}
/** Every ship that was built is on the water (R747): the greater fleet comes with whole squadrons, and the smaller one fills five as well as it can. */
export const hulls = (ours: number, theirs: number): number => Math.round(100 * clamp(Math.sqrt(ours / Math.max(1, ours, theirs)), 0.6, 1));
/** What the enemy's way is worth in the hands of this game: the scales are set by it. */
export const EVEN: Record<Way, number> = { tall: 1.45, raiders: 2.13, rowers: 1.55, romans: 1.31 };
const SLOPE = 0.13;
const FLEETS: Record<Way, Kind[]> = { tall: ['heavy', 'heavy', 'heavy', 'heavy', 'heavy'], raiders: ['light', 'light', 'light', 'light', 'light'], rowers: ['light', 'heavy', 'heavy', 'heavy', 'light'], romans: ['light', 'heavy', 'heavy', 'heavy', 'light'] };
const WINDS: Wind[] = ['ours', 'theirs', 'still'];
export function newNavalia(s: Dice, u: Setup): Navalia {
  const p = clamp(u.p, 0.05, 0.95), luck = rand(s) + rand(s) + rand(s) - 1.5, q = clamp(EVEN[u.way] * Math.exp(-Math.log(p / (1 - p)) * SLOPE + luck * 0.14), 0.45, 4);
  const squad = (kind: Kind, k: number, hull: number, who?: string): Squad => ({ hull, men: Math.min(100, 40 + hull * 0.6), oars: 100, kind, q: k, up: true, pos: 0, ...(who ? { who } : {}) });
  const n: Navalia = {
    turn: 1, of: 8, way: u.way, mine: (u.mine ?? FLEETS.romans).map((k, i) => squad(k, 1, u.hull ?? 100, u.who?.[i])), foe: (u.foe ?? FLEETS[u.way]).map((k) => squad(k, q, u.foeHull ?? 100)),
    locked: Array<boolean>(LANES).fill(false), shallows: u.shallows ?? rand(s) < 0.6, wind: u.wind ?? 'still', next: WINDS[Math.floor(rand(s) * 3)],
    pots: u.pots ?? 2, foePots: u.foePots ?? (u.way === 'raiders' ? 2 : 1), reserve: u.reserve ?? true, foeReserve: u.foeReserve ?? u.way !== 'raiders', plan: [], eye: !!u.eye, done: {},
    ...(u.crow ? { crow: true } : {}), ...(u.foeCrow ? { foeCrow: true } : {}), ...(u.fate ? { fate: u.fate } : {}),
  };
  dawn(s, n, u.mind); planFoe(s, n);
  return n;
}

// —— the enemy ——
const LIKES: Record<Way, Partial<Record<ShipAct, number>>> = {
  tall: { board: 1.6, ram: 0.7, shear: 0.2, fire: 0.8, back: 0.3, round: 0.3 }, raiders: { board: 0.5, ram: 0.7, shear: 1.6, fire: 1.4, back: 1, round: 1.3 },
  rowers: { board: 0.4, ram: 1.4, shear: 1.2, fire: 0.5, back: 0.7, round: 1.1 }, romans: { board: 1.4, ram: 1, shear: 0.6, fire: 0.5, back: 0.4, round: 0.7 },
};
/** Two signals of his, by his plan, by what he makes of you and by the dice: `mind` is left out for a man who has only his people's way. */
export function planBy(s: Dice, n: Navalia, scheme: Plan, at: number, mind?: Mind): Signal[] {
  const all: Signal[] = [...n.foe.flatMap((_b, i) => signalsFor(n, i, 1)).filter((x) => x.act !== 'reserve'), ...n.foe.flatMap((b, i): Signal[] => (b.up && !n.locked[i] ? [{ lane: i, act: 'stand' }] : []))], plan: Signal[] = [], like = LIKES[n.way];
  const want = (m: Signal): number => {
    const o = n.foe[m.lane], e = n.mine[m.lane], v = speed(n, m.lane, o), had = plan.some((x) => x.lane === m.lane || (m.to !== undefined && x.to === m.to)); if (had || (m.act === 'fire' && plan.filter((x) => x.act === 'fire').length >= n.foePots)) return 0;
    const base = like[m.act as ShipAct] ?? 0.5;
    switch (m.act) {
      case 'ram': return base * v * (e.oars < 40 ? 2.6 : 0.9) * (e.kind === 'heavy' ? 0.8 : 1.1);
      case 'shear': return base * v * (e.oars < 40 ? 0.1 : 1) * (v > speed(n, m.lane, e) ? 1.2 : 0.6);
      case 'board': return n.locked[m.lane] ? 0.7 * o.men / Math.max(20, e.men) : base * (e.oars < 50 ? 1.7 : 0.9) * clamp(o.men / Math.max(20, e.men), 0.3, 1.8) * (n.foeCrow ? 1.7 : 1);
      case 'fire': return base * (n.wind === 'theirs' ? 1.7 : n.wind === 'still' ? 0.6 : 0.02);
      case 'back': return base * (o.hull < 45 ? 0.9 : 0.25) * (o.kind === 'light' ? 1 : 0.5) * (o.pos < -1 ? 0.1 : 1);
      case 'round': return base * v * (n.locked[m.to!] ? 2.4 : 0.7) * (e.up ? 0.8 : 3) * (n.mine[m.to!].oars < 40 ? 1.6 : 1);
      case 'cut': return o.men < e.men * 0.6 ? 1 : 0.05;
      case 'stand': return 0.35 * (o.kind === 'heavy' ? 1.2 : 0.8);
      default: return 0;
    }
  };
  for (let k = 0; k < SIGNALS; k++) { const bag: Record<string, number> = {}; all.forEach((x, i) => { const v = want(x); bag[i] = v <= 0 ? 0 : v ** 1.7 * weigh(n, x, scheme, at) * (mind ? answers(n, mind, x) : 1); }); const i = pick(s, bag); if (i !== undefined) plan.push(all[Number(i)]); }
  return plan;
}
/** What the enemy will do next turn. It is made before your signals, and is not shown: only what can be seen of it is. */
export function planFoe(s: Dice, n: Navalia): void {
  const m = n.mind ?? dawn(s, n); think(s, n, m, 1 - tide(n));
  const plan = planBy(s, n, m.plan as Plan, m.at, m).filter((x) => x.act !== 'stand');
  if (n.foeReserve && n.second === undefined && rand(s) < (n.foe.some((b) => !b.up || b.hull < 40) ? 0.7 : n.turn >= n.of - 2 ? 0.7 : n.turn >= 3 ? 0.3 : 0)) n.second = n.foe.map((_b, i) => i).sort((x, y) => (n.foe[x].up ? n.foe[x].hull + n.foe[x].men * 0.5 : 5) - (n.foe[y].up ? n.foe[y].hull + n.foe[y].men * 0.5 : 5))[0];
  n.plan = plan;
  if (n.rule) OWN[n.rule]?.plan?.(s, n);
  show(s, n, m);
}
/** what fresh ships give to the squadron they join */
export const FRESH = { hull: 34, men: 36, oars: 40 };
function join(n: Navalia, side: 0 | 1, i: number): void {
  const b = (side ? n.foe : n.mine)[i];
  if (b.up) { b.hull = Math.min(110, b.hull + FRESH.hull); b.men = Math.min(110, b.men + FRESH.men); b.oars = Math.min(100, b.oars + FRESH.oars); } else { Object.assign(b, { up: true, hull: 62, men: 70, oars: 90, pos: 0 }); delete b.taken; delete b.burning; }
}

/** a bank of their oars goes: not told in the same words turn after turn */
export const SNAP = ['Their oars snap like straw', 'Their rowers are thrown from the benches', 'You go down their side, and the oars go with you', 'They have oars on one side only'];
/** One turn: the signals are obeyed, the enemy does what he showed, and what comes of it is written into the game. */
/** In a life and in Practice (R880) the captains of two squadrons that had no signal do what is plainly called for; what that is, conquest/augur.ts hands in. */
export const STAFF: { signals?: (n: Navalia) => Signal[] } = {};
const HEEDED = 2;
function staffed(s: Dice, n: Navalia, given: readonly Signal[]): Signal[] {
  if (!n.own || !STAFF.signals) return [];
  return STAFF.signals(n).filter((o) => !['reserve', 'scout', 'own', 'fire'].includes(o.act) && !given.some((x) => x.lane === o.lane)).slice(0, HEEDED).filter(() => rand(s) < n.own!);
}
export function takeTurn(s: Dice, n: Navalia, signals: readonly Signal[]): Beat {
  if (n.over && n.last) return n.last; // it is over: nobody answers a signal any more
  const m0 = n.mind; if (m0) noted(n, m0, signals);
  const given = signals.slice(0, SIGNALS), says: string[] = [], send = given.find((o) => o.act === 'reserve');
  const once = (t: string): void => { if (!says.includes(t)) says.push(t); };
  for (const o of given) n.done[o.act] = (n.done[o.act] ?? 0) + 1;
  if (send && n.reserve) { const was = n.mine[send.lane].up; join(n, 0, send.lane); n.reserve = false; says.push(was ? `The second line comes up to ${laneName(n, send.lane)}` : 'The second line closes the gap'); }
  const x = clash(n, [...given, ...staffed(s, n, given)], () => 0.72 + rand(s) * 0.56);
  n.pots = Math.max(0, n.pots - given.filter((o) => o.act === 'fire').length); n.foePots = Math.max(0, n.foePots - n.plan.filter((o) => o.act === 'fire').length);
  const lost = apply(n, x), many = (i: number): boolean => n.shallows && (i === 0 || i === 4);
  for (let i = 0; i < LANES; i++) {
    if (lost[1][i]) says.push(n.foe[i].taken ? `You have taken the ships before ${laneName(n, i)}` : `Their ships are sinking before ${laneName(n, i)}`);
    if (lost[0][i]) says.push(`${cap(laneName(n, i))} ${many(i) ? 'are' : 'is'} ${n.mine[i].taken ? 'taken' : 'lost'}`);
  }
  for (let i = 0; i < LANES; i++) {
    if (x.lock[i] && n.locked[i]) says.push(`The grapples hold, ${n.shallows && i === 0 ? 'by the shore' : n.shallows && i === 4 ? 'to seaward' : `on ${laneName(n, i)}`}`);
    if (x.ashore[0][i]) says.push('Your big ships are on the rocks'); else if (x.ashore[1][i]) says.push('Their big ships are on the rocks');
    if (x.blaze[0][i] && given.some((o) => o.lane === i && o.act === 'fire')) once('The wind blows the fire back on you');
    if (x.oars[1][i] > 25 && n.foe[i].up) once(SNAP[n.turn % SNAP.length]);
    if (x.oars[0][i] > 25 && n.mine[i].up) says.push(`${cap(laneName(n, i))} ${many(i) ? 'have' : 'has'} lost ${n.mine[i].oars < 35 ? '' : 'some of '}${many(i) ? 'their' : 'its'} oars`);
  }
  if (n.second !== undefined) { if (n.foeReserve) { join(n, 1, n.second); n.foeReserve = false; says.push('Their second line is in'); } n.second = undefined; }
  const r = Math.round;
  n.last = { mine: x.hull[0].map((h, i) => r(h + x.men[0][i] * 0.6)), foe: x.hull[1].map((h, i) => r(h + x.men[1][i] * 0.6)), mineOars: x.oars[0].map(r), foeOars: x.oars[1].map(r), says };
  settle(n);
  if (n.rule) OWN[n.rule]?.after?.(s, n, given, says);
  if (!n.over) { n.turn++; if (n.wind !== n.next) says.push(n.next === 'still' ? 'The wind drops' : n.next === 'ours' ? 'The wind goes round behind you' : 'The wind goes round behind them'); n.wind = n.next; n.next = rand(s) < 0.5 ? n.wind : WINDS[Math.floor(rand(s) * 3)]; const look = given.find((o) => o.act === 'scout'); if (m0) { if (look) m0.look = { at: look.lane, until: n.turn + 1 }; else if (m0.look && m0.look.until < n.turn) delete m0.look; delete m0.hear; } planFoe(s, n); if (m0 && look) says.unshift(m0.hear = report(n, m0, (i) => laneName(n, i))); }
  return n.last;
}
/** Writes a turn into the squadrons; says who was lost by it. */
function apply(n: Navalia, x: Blow): [boolean[], boolean[]] {
  const lost: [boolean[], boolean[]] = [Array(LANES).fill(false), Array(LANES).fill(false)];
  for (const s of [0, 1] as const) (s ? n.foe : n.mine).forEach((b, i) => {
    if (!b.up) return;
    b.hull = clamp(b.hull - x.hull[s][i], 0, 110); b.men = clamp(b.men - x.men[s][i], 0, 110); b.oars = clamp(b.oars - x.oars[s][i], 0, 100); b.pos = clamp(b.pos + x.pos[s][i], -3, 3);
    if (x.blaze[s][i]) b.burning = true; else delete b.burning;
    if (b.hull > 15 && b.men > 12) return;
    b.up = false; if (b.hull > 15) b.taken = true; lost[s][i] = true;
  });
  for (let i = 0; i < LANES; i++) { if (x.lock[i]) n.locked[i] = true; if (x.free[i] || !n.mine[i].up || !n.foe[i].up) n.locked[i] = false; }
  return lost;
}
/** What is left of a side. */
export const weight = (l: readonly Squad[]): number => l.reduce((n, b) => n + (b.up ? b.hull * 0.55 + b.men * 0.35 + b.oars * 0.1 : 0), 0);
/** Which way it is going: 0 all theirs, 1 all yours. */
export function tide(n: Navalia): number { const m = weight(n.mine) + (n.reserve ? 32 : 0), f = weight(n.foe) + (n.foeReserve ? 32 : 0); return clamp(0.5 + (m - f) / (m + f + 60), 0.05, 0.95); }
/** The share of his ships that he still has, and of theirs. */
export const left = (n: Navalia): { mine: number; foe: number } => ({ mine: clamp(weight(n.mine) / (n.from?.mine ?? LANES * 100), 0, 1), foe: clamp(weight(n.foe) / (n.from?.foe ?? LANES * 100), 0, 1) });
function settle(n: Navalia): void {
  const gone = (l: Squad[]) => alive(l) <= 2, we = gone(n.mine), they = n.fate !== 'lost' && gone(n.foe);
  if (we || they) { n.over = they && (!we || weight(n.mine) > weight(n.foe)) ? 'won' : 'lost'; n.how = 'broke'; return; }
  if (n.turn >= n.of) { n.how = 'dusk'; n.over = n.fate !== 'lost' && weight(n.mine) > weight(n.foe) ? 'won' : 'lost'; }
}

// —— the men who play it, for the tests and for the balance ——
const copy = (n: Navalia): Navalia => ({ ...n, mine: n.mine.map((b) => ({ ...b })), foe: n.foe.map((b) => ({ ...b })), locked: [...n.locked], done: {} });
/** What a turn is worth to him, as he can judge it beforehand. */
export function worth(n: Navalia, signals: readonly Signal[]): number {
  const c = copy(n), send = signals.find((o) => o.act === 'reserve'); if (send) join(c, 0, send.lane);
  apply(c, clash(c, signals));
  const val = (us: Squad[], them: Squad[]) => us.reduce((t, b, i) => t + (b.up ? Math.sqrt(Math.max(0, b.hull - 12)) * 6.5 + Math.sqrt(Math.max(0, b.men - 10)) * 4 + b.oars * 0.2 - (b.burning ? 6 : 0) + (c.locked[i] && them[i].up ? (b.men - them[i].men) * 0.22 * (b.kind === 'heavy' ? 1 : 0.8) : 0) : -30), 0);
  return val(c.mine, c.foe) - val(c.foe, c.mine) - (send ? 26 * (n.of - n.turn) / n.of + 4 : 0) - signals.filter((o) => o.act === 'fire').length * 5 + (n.rule ? OWN[n.rule]?.worth?.(n, signals) ?? 0 : 0);
}
/** One who looks at what the enemy is about to do. */
export function wiseSignals(n: Navalia): Signal[] {
  const all = n.mine.flatMap((_b, i) => signalsFor(n, i)); let best: Signal[] = [], top = worth(n, []);
  const see = (o: Signal[]) => { const v = worth(n, o); if (v > top + 1e-9) { top = v; best = o; } };
  all.forEach((o, i) => { see([o]); for (const q of all.slice(i + 1)) { const two = giveSignal([o], q); if (two.length === 2) see(two); } });
  return best;
}
/** One who points at the signal flags with his eyes shut. */
export function rashSignals(s: Dice, n: Navalia): Signal[] {
  let out: Signal[] = []; const all = n.mine.flatMap((_b, i) => signalsFor(n, i));
  for (let k = 0; k < SIGNALS && all.length; k++) out = giveSignal(out, all[Math.floor(rand(s) * all.length)]);
  return out;
}
/** What he can expect of a signal, beside those he has made already. */
export function foresee(n: Navalia, given: readonly Signal[], o: Signal): { mine: number; foe: number; oars: number; men: number } {
  const c = copy(n), all = giveSignal(given, o), send = all.find((q) => q.act === 'reserve'); if (send) join(c, 0, send.lane);
  const x = clash(c, all), at = o.to ?? o.lane, r = Math.round;
  return { mine: r(x.hull[0][o.lane] + x.men[0][o.lane] * 0.6), foe: r(x.hull[1][at] + x.men[1][at] * 0.6), oars: r(Math.max(0, x.oars[1][at])), men: r(x.men[1][at]) };
}
/** The whole day, by somebody's signals. */
export function playOut(s: Dice, n: Navalia, signals: (s: Dice, n: Navalia) => Signal[]): Navalia { while (!n.over) takeTurn(s, n, signals(s, n)); return n; }
