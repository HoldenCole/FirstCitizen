// One line of advice after a battle (R733), from how this one went. While it is fought, every turn is held against the best that
// could have been ordered (the same reckoning that the scripts play by), and the dearest slip is kept with the battle; when it is
// over, that slip is told with its own numbers, or else what weighed most in the armies themselves (why.ts). Nothing here is
// written beforehand but the frame of the sentence.
import * as Field from '../acies';
import * as Siege from '../obsidio';
import * as Sea from '../navalia';
import { whyFight, heaviest, type Reason, type Why } from './why';
import { other, sideOf, type Conquest, type Fight } from './state';

/** A turn that could have gone better, or went well: what it was worth, and the line that tells it. */
export interface Slip { turn: number; gain: number; say: string; good?: true }
/** the line has twelve words: the longest names go in short */
const brief = (t: string): string => t.replace('the horse on the left', 'the left horse').replace('the horse on the right', 'the right horse');
const r = Math.round, keep = (f: Fight, s: Slip): void => { const same = f.slips?.find((x) => !!x.good === !!s.good); if (!same) (f.slips ??= []).push(s); else if (s.gain > same.gain) Object.assign(same, s); };
/** the one order that would have done most, beside the rest that was given */
function missed<O>(best: readonly O[], given: readonly O[], same: (x: O, y: O) => boolean, worth: (l: readonly O[]) => number, add: (l: readonly O[], o: O) => O[]): { o: O; gain: number } | undefined {
  const was = worth(given), l = best.filter((o) => !given.some((x) => same(x, o))).map((o) => ({ o, gain: Math.max(worth(add(given, o)) - was, worth([o]) - was) })).sort((x, y) => y.gain - x.gain)[0];
  return l && l.gain > 0 ? l : undefined;
}
const sameOrder = (x: Field.Order, y: Field.Order): boolean => x.lane === y.lane && x.act === y.act && x.to === y.to;

/** Before the turn of a field is played: what was ordered, against what could have been. */
export function weighField(f: Fight, a: Field.Acies, given: readonly Field.Order[]): void {
  if (a.over || a.fate === 'lost') return;
  const x = missed(Field.wiseOrders(a), given, sameOrder, (l) => Field.worth(a, l), (l, o) => Field.giveOrder(a, l, o)), T = `Turn ${a.turn}`;
  const at = (o: Field.Order, l: readonly Field.Order[]) => { const c = Field.clash(a, l, true); return { me: r(c.mine[o.lane]), he: r(c.foe[o.to ?? o.lane]) }; };
  const words = (o: Field.Order): string | undefined => {
    const L = brief(Field.laneName(a, o.lane)), his = a.plan[o.lane]?.act, was = at(o, given), now = at(o, Field.giveOrder(a, given, o));
    switch (o.act) {
      case 'give': return now.me < was.me ? `${T}, ${L}: a step back saves ${was.me - now.me} heart` : undefined;
      case 'hold': return his === 'feign' ? `${T}, ${L}: a trick. Holding costs ${now.me} heart` : now.me < was.me ? `${T}, ${L}: holding costs ${now.me} heart, not ${was.me}` : undefined;
      case 'press': return now.he > was.he ? `${T}, ${L}: ${his === 'rest' ? `pressing spent men takes ${now.he} heart` : `pressing takes ${now.he} heart, not ${was.he}`}` : undefined;
      case 'wheel': return !a.foe[o.lane].up ? `${T}: ${L} stood free to take ${now.he} heart` : `${T}: ${L} could wheel in and take ${now.he} heart`;
      case 'reserve': return a.mine[o.lane].up ? `${T}: ${L} wavered. The reserve stood idle` : `${T}: ${L} had a hole. The reserve stood idle`;
      case 'volley': return `${T}, ${L}: a volley there takes ${now.he} heart, not ${was.he}`;
      case 'loose': return `${T}: send the elephants at ${L}`;
      case 'ride': return `${T}: ${L} wanted you there: +${r(Field.voiceAt(a, o.lane))} heart`;
      default: return undefined;
    }
  };
  if (x) { const say = words(x.o); if (say) keep(f, { turn: a.turn, gain: x.gain, say }); }
  // ...and the order that did most of what was done
  const paid = given.filter((o) => o.lane >= 0).map((o) => ({ o, gain: Field.worth(a, given) - Field.worth(a, given.filter((q) => q !== o)) })).sort((p, q) => q.gain - p.gain)[0];
  if (paid && paid.gain > 6) { const o = paid.o, L = brief(Field.laneName(a, o.lane)), n = at(o, given), W = `Well done, turn ${a.turn}:`, say = o.act === 'press' || o.act === 'wheel' ? `${W} ${L} took ${n.he}` : o.act === 'give' ? `${W} ${L} lost only ${n.me}` : o.act === 'reserve' ? `${W} the reserve came in time` : o.act === 'volley' ? `${W} the volley took ${n.he}` : undefined; if (say) keep(f, { turn: a.turn, gain: paid.gain, say, good: true }); }
}
/** ...of a siege. */
export function weighSiege(f: Fight, o: Siege.Obsidio, given: readonly Siege.Move[]): void {
  if (o.over || o.fate === 'lost') return;
  const x = missed(Siege.wiseMoves(o), given, Siege.same, (l) => Siege.worth(o, l), (l, m) => Siege.giveMove(l, m)); if (!x) return;
  const m = x.o, P = Siege.postName(m.at), T = `Round ${o.turn}`, see = () => Siege.foresee(o, given, m), ready = (w: Siege.Work) => Siege.readyIn(o, w);
  const say = ({
    ram: () => `Round ${o.turn}: a ram to ${P} is ready in ${ready('ram')}`, tower: () => `A tower takes ${ready('tower')} rounds. Begin it in round ${o.turn}`, mine: () => `A mine takes ${ready('mine')} rounds. Begin it in round ${o.turn}`,
    storm: () => `${T}: a storm at ${P} takes ${see().them} of them`, shoot: () => `${T}: engines at ${P} keep fire off your works`, guard: () => `${T}: a guard at ${P} meets them outside`,
    ring: () => `${T}: with the ring dug, their corn lasts ${Siege.cornFor(o, o.ring + 1)} rounds, not ${Siege.cornFor(o)}`, herald: () => `${T}: a herald had ${r(Siege.yieldOdds(o) * 100)}%`,
    sally: () => `${T}: a sally at ${P} costs their work ${see().work}`, fire: () => `${T}: fire at ${P} takes ${see().work} of their work`, counter: () => `${T}: digging back at ${P} spoils their mine`,
    mend: () => `${T}: ${P} could be built up by ${Math.max(0, see().wall)}`, man: () => `${T}: ${P} wanted men from the other two`, ration: () => `${T}: cut bread early. One round more was wanted`, treat: () => `${T}: a truce had ${r(Siege.treatOdds(o) * 100)}%`,
  } as Record<Siege.OutAct | Siege.InAct, () => string>)[m.act]();
  keep(f, { turn: o.turn, gain: x.gain, say });
}
/** ...and of a battle at sea. */
export function weighSea(f: Fight, n: Sea.Navalia, given: readonly Sea.Signal[]): void {
  if (n.over || n.fate === 'lost') return;
  const x = missed(Sea.wiseSignals(n), given, Sea.same, (l) => Sea.worth(n, l), (l, o) => Sea.giveSignal(l, o)); if (!x) return;
  const o = x.o, L = Sea.laneName(n, o.lane).replace(/^the ships /, ''), v = Sea.foresee(n, given, o), T = `Turn ${n.turn}`;
  const say = o.act === 'ram' ? `${T}, ${L}: the ram takes ${v.foe}, and costs ${v.mine}` : o.act === 'shear' ? `${T}, ${L}: go for their oars, ${v.oars} of them` : o.act === 'board' ? `${T}, ${L}: boarding takes ${v.men} of their men` : o.act === 'fire' ? `${T}, ${L}: fire takes ${v.foe}${n.wind === 'ours' ? ', with that wind' : ''}` : o.act === 'back' ? `${T}, ${L}: backing water costs only ${v.mine}` : o.act === 'round' ? `${T}: ${L.replace(/^(by|to) /, 'those $1 ')} could come round, for ${v.foe}` : o.act === 'cut' ? `${T}, ${L}: cut loose, and lose only ${v.mine}` : `${T}: the second line was wanted ${/^(by|to) /.test(L) ? L : `at ${L}`}`;
  keep(f, { turn: n.turn, gain: x.gain, say });
}

const of = (n: number | undefined, k: string): string => (n ? `${n} ${n === 1 ? 'band' : 'bands'} of ${k}` : `no ${k}`);
/** how much better, or worse, the chance would have been without it */
const worthOfIt = (w: Why, x: Reason): number => { const L = Math.log(w.p / (1 - w.p)), own = Math.abs(w.p - 0.5) < 1e-6 ? x.pts / 25 : (x.pts * L) / ((w.p - 0.5) * 100); return Math.max(1, Math.abs(r((w.p - 1 / (1 + Math.exp(own - L))) * 100))); };
/** What weighed most in the armies, and what can be done about it before the next one. */
function ofArmies(c: Conquest, w: Why, x: Reason | undefined, won: boolean, /** nothing is left of him */ gone = false): string | undefined {
  if (!x) return undefined;
  const him = `${sideOf(c, other(c.me)).people}`, n = worthOfIt(w, x);
  if (won && x.pts > 0) switch (x.what) {
    case 'horse': return Number(x.his) >= Number(x.mine) ? `Your horse was worth ${n}%` : `Your horse won it: ${of(x.mine, 'it')} against ${x.his || 'none'}`;
    case 'foot': return Number(x.his) >= Number(x.mine) ? `Your foot was worth ${n}%` : `Weight won it: ${of(x.mine, 'foot')} against ${x.his || 'none'}`;
    case 'trick': return `Your trick was worth ${n}%`;
    case 'light': return `Your volleys were worth ${n}%`;
    case 'officer': return `${x.who ?? 'Your officer'} was worth ${n}% today`;
    case 'usus': return `What you have learned was worth ${n}%`;
    case 'proved': return `Your old bands were worth ${n}%. Keep them alive`;
    case 'line': return `Your line was drawn up well against his: ${n}%`;
    case 'road': return `Those on the road behind you were worth ${n}%`;
    case 'post': return `They were tired or shaken, or you had dug in: ${n}%`;
    case 'ranks': return `His ranks were thin already${gone ? '' : '. Strike again before he fills them'}`;
    default: return undefined;
  }
  switch (x.what) {
    case 'horse': return `Your wings: ${of(x.mine, 'horse')} against their ${x.his}. Levy horse`;
    case 'foot': return `Your line: ${of(x.mine, 'foot')} against their ${x.his}. Levy first`;
    case 'wall': return `The wall cost you ${n}%. Starve them, or buy a gate`;
    case 'trick': return `Their trick cost you ${n}%. Buy one yourself`;
    case 'light': return `They could shoot and you could not: ${n}%`;
    case 'beasts': return `The elephants cost you ${n}%. Broken ground stops them`;
    case 'ranks': return `Your ranks were thin: ${n}%. Fill them first`;
    case 'line': return `His line suited yours too well: ${n}%. Draw up another way`;
    case 'road': return `Help was near them, and not near you: ${n}%`;
    case 'post': return `They had dug in, or yours were tired: ${n}%`;
    case 'sharp': return `On Hard they read you: that was ${n}%`;
    case 'hunger': return `Hungry men fight badly: ${n}%. Keep your road open`;
    case 'officer': return `${x.who ?? `The ${him} leader`} was worth ${n}% to them`;
    case 'proved': return `Their old bands had fought before: that was ${n}%`;
    case 'ships': return `${x.mine} ${x.mine === 1 ? 'ship' : 'ships'} against ${x.his}. Build before you sail`;
    default: return undefined;
  }
}
/** Asked before the battle is closed, for the armies are changed by its end; what comes back is asked when it is known who won. */
export function adviser(c: Conquest, f: Fight): (won: boolean) => string {
  const w = whyFight(c, f), slip = f.slips?.find((x) => !x.good), deed = f.slips?.find((x) => x.good), p = f.p, fought = !!f.slips, a = f.a, idle = !!a?.reserve && !!a.over;
  return (won) => {
    const against = heaviest(w, true), heavy = against && against.pts <= -12;
    if (!won && !fought && p >= 0.6) return `At ${r(p * 100)}% one day in ${Math.max(2, r(1 / (1 - p)))} is lost. This was it`;
    if (!won) return (slip && slip.gain >= 8 && !(heavy && slip.gain < 14) ? slip.say : undefined) ?? (idle ? 'You lost with the reserve still standing behind the line' : undefined) ?? ofArmies(c, w, against, false) ?? (slip?.say || `At ${r(p * 100)}%, this happens. Fight it yourself`);
    if (slip && slip.gain >= 16) return slip.say;
    return (fought && deed ? deed.say : undefined) ?? (p < 0.45 ? `You won at ${r(p * 100)}%. Do not count on it` : undefined) ?? ofArmies(c, w, heaviest(w, false), true, !c.armies.some((x) => x.id === f.foe)) ?? slip?.say ?? ofArmies(c, w, against, false) ?? `The staff gave you ${r(p * 100)}%, and were right`;
  };
}
