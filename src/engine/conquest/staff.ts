// "Ask the staff" (R743): an opinion in one short line, given only to whoever asks for it. They see what he sees, and no more:
// who is shaken, who is tired, where nobody stands, what is near. They do not know what the other side will do next, and against a
// hard enemy they are now and then plainly wrong. Asking changes nothing: they say the same until something has happened.
import { rand } from '../rng';
import * as Field from '../acies';
import * as Siege from '../obsidio';
import * as Sea from '../navalia';
import { fieldMeans, wallMeans } from '../signa';
import { asSeen, short } from './read';
import { fewOrders, firstDay } from './firstDay';
import { canGo, canLevy, canStorm, missing, oddsAt, oddsGoing } from './rules';
import { armyAt, dice, eats, near, other, placeOf, steps, type Army, type Conquest } from './state';

const strength = (a: Army): number => a.units.reduce((n, u) => n + u.men, 0);
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const up = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1), bare = (t: string): string => t.replace(/^your /, 'the ');
/** how often they are wrong against the hardest */
export const WRONG = 0.3;
/** Whether they are wrong now: thrown from the state itself, beside the dice of the war. */
function errs(c: Conquest, turn: number): boolean { if (c.level !== 'hard') return false; const s = { rng: (dice(JSON.parse(JSON.stringify(c)) as Conquest).rng ^ ((c.turn * 7919 + turn * 104729) | 0)) >>> 0 }; rand(s); rand(s); return rand(s) < WRONG; }
/** the place in a list of what is lowest there; wrong, it is the one after it */
function lowest(l: readonly { i: number; v: number }[], off = false): { i: number; v: number } | undefined { const s = [...l].sort((x, y) => x.v - y.v || x.i - y.i); return s[off ? Math.min(1, s.length - 1) : 0]; }

/** What his sign there says to anybody who knows it: that he may well charge (R744). They send nobody into that. Men who only come on
 *  are another thing: if they are worn they break under a press, and the staff who would not hear of it lost one battle in nine more. */
export const charging = (a: Field.Acies, i: number): boolean => { const l = fieldMeans(a, i); return l.some(([x, v]) => x === 'charge' && v >= l[0][1] * 0.6); };
/** On the field: what is to be seen, and what they would do about it. */
export function fieldStaff(a: Field.Acies, off = false, may: (a: Field.Acies, lane: number) => Field.Order[] = Field.ordersFor): { o?: Field.Order; say: string } {
  const can = (lane: number, act: Field.Order['act']) => may(a, lane).find((o) => o.act === act), L = (i: number) => bare(Field.laneName(a, i)), all = a.mine.map((b, i) => ({ b, f: a.foe[i], i })), ours = all.filter((x) => x.b.up);
  const weak = lowest(ours.filter((x) => x.f.up).map((x) => ({ i: x.i, v: x.b.nerve })), off), spare = weak && weak.v < 42 ? can(weak.i, 'reserve') : undefined; if (spare) return { o: spare, say: `${up(L(weak!.i))} is shaken. We would send the reserve` };
  const hole = all.find((x) => !x.b.up && x.f.up && can(x.i, 'reserve')); if (hole) return { o: can(hole.i, 'reserve'), say: `A hole at ${L(hole.i)}. We would fill it` };
  const free = ours.find((x) => !x.f.up && can(x.i, 'wheel')); if (free) return { o: can(free.i, 'wheel'), say: `Nobody stands before ${L(free.i)}. Wheel it in` };
  const worn = lowest(ours.filter((x) => x.f.up && !charging(a, x.i)).map((x) => ({ i: x.i, v: Math.min(x.f.nerve, 110 - x.f.tired) + x.b.tired * 0.5 })), off), press = worn && worn.v < 78 ? can(worn.i, 'press') : undefined; if (press) return { o: press, say: [`They are worn before ${L(worn!.i)}. Press them there`, `Worn men before ${L(worn!.i)}. Lean on them`, `Before ${L(worn!.i)} they are worn. Go forward`][a.turn % 3] };
  const tired = lowest(ours.filter((x) => x.f.up).map((x) => ({ i: x.i, v: -x.b.tired })), off), rest = tired && tired.v < -35 ? can(tired.i, 'hold') : undefined; if (rest) return { o: rest, say: `${up(L(tired!.i))} is out of breath. Let it hold` };
  const shoot = ours.find((x) => x.f.up && can(x.i, 'volley')); if (shoot && a.turn <= 3) return { o: can(shoot.i, 'volley'), say: 'The lines are even. We would shoot first' };
  return { say: 'The lines are even. We see no opening yet: watch who tires' };
}
/** ...and at a wall: that they send men to it. Nobody is sent up the ladders there. */
const manned = (o: Siege.Obsidio, i: number): boolean => o.side === 'out' && wallMeans(o, i).some(([x, v]) => x === 'man' && v >= 0.5);
/** Before a wall, without knowing what they will do: the two orders that are best, taken over all that they may do now. */
export function carefulMoves(o: Siege.Obsidio): Siege.Move[] {
  const at = [0, 1, 2], may: Siege.Move[][] = [[], ...at.flatMap((i): Siege.Move[][] => o.side === 'out' ? (o.posts[i].work ? [[{ act: 'sally', at: i }], [{ act: 'fire', at: i }]] : []) : o.posts[i].work || o.posts[i].wall <= Siege.BREACH ? [[{ act: 'storm', at: i }]] : [])];
  const all = at.flatMap((i) => Siege.movesFor(o, i)).filter((m, i, l) => m.act !== 'scout' && !(m.act === 'storm' && manned(o, m.at)) && l.findIndex((q) => q.act === m.act && q.at === m.at) === i); let best: Siege.Move[] = [], top = -Infinity;
  const views = may.map((plan) => ({ ...asSeen(o), plan }));
  all.forEach((m, i) => { for (const q of all.slice(i + 1)) { const two = Siege.giveMove([m], q); if (two.length !== 2) continue; const v = views.reduce((n, x) => n + Siege.worth(x, two), 0); if (v > top + 1e-9) { top = v; best = two; } } });
  return best;
}
function siegeStaff(o: Siege.Obsidio, off: boolean): string {
  const l = carefulMoves(o); let m = l[off ? l.length - 1 : 0];
  // nobody goes up a whole wall while there is a hole in another
  if (m?.act === 'storm' && !off) { const at = [0, 1, 2].filter((i) => !manned(o, i) && Siege.movesFor(o, i).some((x) => x.act === 'storm')).sort((x, y) => Siege.access(o, y) - Siege.access(o, x))[0]; if (at !== undefined && Siege.access(o, at) > Siege.access(o, m.at) + 0.1) m = { act: 'storm', at };
    // ...and where the hole is full of men, the engines go first
    const hole = [0, 1, 2].find((i) => o.posts[i].wall <= Siege.BREACH); if (hole !== undefined && Siege.access(o, m.at) < 0.6) m = { act: 'shoot', at: hole }; }
  if (!m) return 'We would wait, and let them eat'; const P = Siege.nameOf(o, m.at);
  return ({ ram: `We would bring up a ram to ${P}`, tower: `We would build a tower against ${P}`, mine: `We would dig a mine under ${P}`, shoot: `We would clear ${P} with the engines`, guard: `They may come out at ${P}. We would stand guard`, storm: `We would go in at ${P} now`, ring: 'We would dig the ring, and let hunger work', herald: 'We would send them a herald now', sally: `We would go out at ${P}, and break their work`, fire: `We would throw fire at ${P}`, counter: `We would dig to their mine at ${P}`, mend: `We would build up ${P} again`, man: `We would send more men to ${P}`, ration: 'We would cut the bread while there is some', treat: 'We would ask for a truce, to win time', own: 'We would use what only this day gives' } as Record<string, string>)[m.act] ?? 'We would wait, and let them eat';
}
function seaStaff(n: Sea.Navalia, off: boolean): string {
  const l = Sea.wiseSignals(asSeen(n)), o = l[off ? l.length - 1 : 0]; if (!o) return 'We would keep the line whole, and wait'; const L = Sea.laneName(n, o.lane);
  return ({ ram: `We would ram them at ${L}`, shear: `We would break their oars first, at ${L}`, board: n.locked[o.lane] ? `We would board them, at ${L}` : `We would grapple them at ${L}`, fire: `We would throw fire at ${L}`, back: `We would back ${L} out of reach`, round: `We would bring ${L} round upon the next`, cut: `We would cut loose at ${L}`, reserve: `We would send the second line to ${L}`, own: 'We would use what only this day gives' } as Record<string, string>)[o.act] ?? 'We would keep the line whole, and wait';
}
/** What they say in a battle; nothing in the front rank, where there is no staff. */
export function fightOpinion(c: Conquest): string | undefined {
  const f = c.fight; if (!f || f.o || (!f.a && !f.x)) return undefined; const off = errs(c, f.a?.turn ?? (f.x as { turn: number }).turn);
  return f.a ? fieldStaff(f.a, off, firstDay(c) ? fewOrders : undefined).say : f.kind === 'siege' ? siegeStaff(f.x as Siege.Obsidio, off) : seaStaff(f.x as Sea.Navalia, off);
}
/** What they say in one of the great battles (pugnae.ts), where there is no war round it. */
export function dayOpinion(g: { a?: Field.Acies; b?: Siege.Obsidio; n?: Sea.Navalia; level: string; rng: number }): string {
  const s = { rng: (g.rng ^ 0x5bd1e995) >>> 0 }; rand(s); const off = rand(s) < WRONG && g.level === 'hard';
  return g.a ? fieldStaff(g.a, off).say : g.b ? siegeStaff(g.b, off) : seaStaff(g.n!, off);
}
/** What they say over the map, of the army that is chosen. */
export function mapOpinion(c: Conquest, a: Army | undefined): string {
  if (!a) return 'We have no army here to speak of';
  const who = short(a.chief.name), off = errs(c, a.id), he = c.armies.filter((x) => x.side === other(a.side)), next = near(c, a.at), by = next.map((n) => armyAt(c, n.to, other(a.side))).filter((x): x is Army => !!x).sort((x, y) => strength(y) - strength(x))[0];
  if (!eats(c, a)) return `${who} is hungry. We would go back to a road of ours`;
  if (canStorm(c, a)) { const p = oddsAt(c, a, a.at) ?? 0; return p >= 0.6 !== off ? 'We would storm. Waiting helps whoever comes to relieve them' : 'We would wait. Hunger costs no men'; }
  if (missing(a) >= 120 && canLevy(c, a)) return `The ranks of ${who} are thin. We would fill them first`;
  if (a.steps <= 0) return c.armies.some((x) => x.side === a.side && x.steps > 0) ? `${who} has marched. Look at the others` : 'All have marched. Nothing is left to do this turn';
  if (by) { const p = oddsGoing(c, a, by.at); return p === undefined ? `${short(by.chief.name)} is near. We would not turn our back on him` : p >= 0.6 !== off ? `${short(by.chief.name)} is near, and weaker. We would fight him: ${pct(p)}` : `${short(by.chief.name)} is near, and strong. We would keep behind walls`; }
  const open = canGo(c, a).filter((x) => x.way === 'take' && eats(c, a, x.to)).sort((x, y) => placeOf(c, y.to).worth - placeOf(c, x.to).worth), pick = open[off ? open.length - 1 : 0];
  if (pick) return `${placeOf(c, pick.to).name} lies open, and nobody guards it`;
  const far = steps(c, a.at), goal = Object.keys(c.towns).filter((k) => c.towns[k].owner === other(a.side) && far[k]).sort((x, y) => far[x] - far[y])[off ? 1 : 0];
  return he.length ? `Nobody is near ${who}.${goal ? ` We would march on ${placeOf(c, goal).name}` : ' This is the time to march'}` : 'He has no army left. We would go for his towns';
}
