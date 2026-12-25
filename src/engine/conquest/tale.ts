// Why it was won, and why it was lost (R744). Every turn of a battle is written down as it is played: the chance before it and after
// it, and what was done in it, on either side, where it told most. After the battle one line says which turn cost most, or which won
// it, and what was done there. In the battle, when a turn has cost much, its line begins with the cause. Nothing is guessed: the
// words come from the orders of both sides and from the blows of that turn (tests/r744b.test.ts).
import { GREATS, greatOf, isGreat, type Great } from './greats';
import { has, laneName, takeTurn as fieldTurn, weight, type Acies, type Act, type FoeAct, type Order } from '../acies';
import { laneName as seaName, takeTurn as seaTurn, weight as hulls, type Navalia, type ShipAct, type Signal } from '../navalia';
import { BREACH, isReady, nameOf, takeTurn as wallTurn, type Move, type Obsidio } from '../obsidio';
import { fieldLied, seaLied, wallLied } from '../signa';
import type { GameState } from '../types';
import { inside, whole } from '../ductus';
import { roughly } from './augur';
import { readings, rowsOf, type Row, type Signed } from './drill';
import type { Fight } from './state';

/** the place, and whether its sign was well read; and, where the chance fell all the same, that no order would have done much better there (R768) */
export type Read = [number, boolean, (true | 'usual')?];
/** One turn that was played: the chance before it and after it, in hundredths; and, the weightiest first, what went well in it and what went ill. */
export interface Told { t: number; a: number; b: number; well?: string[]; ill?: string[]; /** who ran, and what stands open by it */ ran?: string; /** the line that was said of it */ said?: string; /** the signs that he answered with an order: the place, and whether it was well read (drill.ts) */ reads?: Read[]; /** what the turn cost, out of the strength that each had before it, in hundredths; and a body of theirs broke in it (R768) */ cost?: [number, number]; broke?: true; /** one of his signs was false (R765) */ lied?: true }
/** What a battle keeps for it: a Fight of a war, or a great battle. */
export interface Teller { told?: Told[]; /** the turn that is over, place by place (drill.ts, R769) */ rows?: { t: number; k: Signed; l: Row[] }; /** he was caught at showing what was not so */ lied?: true; /** what came of his spell in the front rank, said until the next turn: `n`, how many turns were told by then */ back?: { n: number; line: string }; /** his best hour in the front rank: the chance in hundredths when he went, and when he came back (R784) */ hour?: { a: number; b: number } }
type Saying = [string, number];
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1), words = (t: string): number => t.split(/\s+/).length;
/** a place of the line as he would call it: your left, your right horse; or the name that it has in a great battle */
const mineOf = (t: string): string => t.replace(/^the horse on the (left|right)$/, 'your $1 horse').replace(/^the ships by the shore$/, 'your ships inshore').replace(/^the ships to seaward$/, 'your seaward ships').replace(/^the (far left|far right|left|middle|right)$/, 'your $1');

// —— the field: what this order meets in that act ——
const ILL: Record<Act, Partial<Record<FoeAct | 'any', string>>> = {
  press: { charge: 'pressed into a charge', stand: 'pressed men who waited, and paid dear', press: 'pressed men who came on too', feign: 'ran after a false flight', beasts: 'pressed on to the elephants', shoot: 'pressed on under their volleys', flank: 'pressed on, and was ridden round', close: 'went in too deep, alone', any: 'pressed, and got the worse of it' },
  hold: { charge: 'held, and the charge went in', press: 'held, and was pushed', shoot: 'stood still under their volleys', beasts: "stood in the elephants' way", rest: 'held, and let them rest', close: 'was shut in on both sides', flank: 'held, and was ridden round', any: 'held, and nobody came' },
  give: { flank: 'gave ground, and was ridden round', close: 'gave ground, and was shut in', rest: 'gave ground, and let them rest', charge: 'gave ground, but was caught', beasts: 'opened too late for the elephants', press: 'gave ground, though nobody charged', shoot: 'gave ground under their volleys', any: 'gave ground, though nobody came' },
  wheel: { charge: 'turned aside before a charge', press: 'turned aside while they came on', any: 'turned aside, for little' },
  stand: { flank: 'was ridden round, without an order', charge: 'took a charge without an order', press: 'was pushed back, without an order', shoot: 'stood under their volleys', beasts: 'met the elephants without an order', rest: 'let them rest', close: 'was shut in on both sides', any: 'was worn down where it stood' },
};
const WELL: Record<Act, Partial<Record<FoeAct | 'any', string>>> = {
  press: { rest: 'caught them drawing breath', stand: 'pressed men who only waited', press: 'pressed harder than they did', charge: 'threw their charge back', shoot: 'ran in under their volleys', flank: 'caught their riders turning', feign: 'caught them as they drew back', beasts: 'stopped the elephants', close: 'cut its way through', any: 'pressed, and drove them' },
  hold: { charge: 'held, and broke their charge', press: 'held, and wore them out', beasts: 'stood against the elephants', rest: 'held, and got its breath back', any: 'held, and lost little' },
  give: { charge: 'let their charge run out', beasts: 'let the elephants run through', any: 'gave ground, and lost little' },
  wheel: { any: 'struck them in the side' },
  stand: { charge: 'stood, and broke their charge', press: 'stood, and wore them out', any: 'stood, and had the better' },
};
const LINE: readonly string[] = ['hold', 'press', 'give', 'wheel'];
/** "The Gauls in the middle held, and were pushed": some bodies are called by a people (R746) */
const agree = (who: string, did: string): string => `${who} ${has(who) === 'have' ? did.replace(/\bwas\b/, 'were').replace(/\bits\b/, 'their').replace(/\bit\b/, 'they') : did}`;
function ofField(a: Acies, orders: readonly Order[], plan: Acies['plan'], stood: { mine: boolean[]; foe: boolean[] }): { well: Saying[]; ill: Saying[]; ran?: string } {
  const x = a.last!, well: Saying[] = [], ill: Saying[] = [], n = a.mine.length, wheel = orders.filter((o) => o.act === 'wheel');
  for (let i = 0; i < n; i++) {
    if (!stood.mine[i]) continue; const who = mineOf(laneName(a, i)), o = orders.find((q) => q.lane === i && LINE.includes(q.act)), my = (o?.act ?? 'stand') as Act, to = o?.act === 'wheel' ? o.to! : i, his = plan[i]?.act ?? 'stand';
    if (!stood.foe[to]) continue; const down = stood.mine[i] && !a.mine[i].up, broke = stood.foe[to] && !a.foe[to].up;
    const gave = x.foe[to] / (wheel.some((w) => w.to === to) && to !== i ? 1 : 1 + wheel.filter((w) => w.to === i).length), took = x.mine[i], net = gave - took + (broke ? 25 : 0) - (down ? 25 : 0);
    const k = o ? 1.25 : 1, w = o ? k : 0.5; // what he ordered himself tells him more, and what went well without an order is not what he won by (R784)
    if (net > 0) well.push([agree(who, (broke && my !== 'give' ? 'broke them' : (my === 'wheel' ? undefined : WELL[my][his]) ?? WELL[my].any)!), net * w]); else ill.push([agree(who, (ILL[my][his] ?? ILL[my].any)!).replace(/,? without an order$/, orders.some((q) => q.act === 'reserve' && q.lane === i) ? ', though the reserve came' : '$&'), -net * k]);
  }
  const loose = orders.find((o) => o.act === 'loose'), send = orders.find((o) => o.act === 'reserve'); if (loose) { const ran = x.says.some((t) => t.startsWith('The elephants turn')); (ran ? ill : well).push([ran ? 'the elephants ran through your own men' : 'your elephants went in', 20]); }
  if (send && !stood.mine[send.lane]) well.push(['the reserve filled the hole', 18]);
  if (x.says.includes('You are hit, and carried back')) ill.push(['you were hit, and carried back', 9]);
  // the sentence of the day (R785): the pocket at Cannae, the hollow that they walked into, the wing that came in behind them
  const shut = orders.filter((o) => o.act === 'wheel' && o.to === 2 && (o.lane === 1 || o.lane === 3) && stood.mine[o.lane]).length, m = a.man, got = [0, 1, 2, 3, 4].reduce((q, i) => q + (x.foe[i] ?? 0) - (x.mine[i] ?? 0), 0);
  if (n === 5 && got > 0) { if (a.rule === 'cannae1' && shut && stood.foe[2] && x.foe[2] >= 20) well.push([shut > 1 ? 'the pocket closed on them from both sides' : 'the pocket began to close on them', 90]); else if (m?.k === 'jaws' && x.foe[2] >= 20 && inside(a)) well.push(['the hollow closed on them', 70]); else if (m && (m.k === 'hook0' || m.k === 'hook4') && m.on < a.turn - 1) well.push(['your wing came in behind them', 50]); }
  const f = a.mine.findIndex((b, i) => stood.mine[i] && !b.up), by = [f - 1, f + 1].filter((i) => a.mine[i]?.up);
  const ran = f >= 0 && !a.over ? `${cap(mineOf(laneName(a, f)))} ${/\b(men|\w+s)$/.test(mineOf(laneName(a, f))) || has(mineOf(laneName(a, f))) === 'have' ? 'have' : 'has'} run${by.length === 2 ? ': both beside it stand open' : by.length ? `: ${mineOf(laneName(a, by[0]))} stands open` : ''}.` : undefined;
  return { well, ill, ...(ran ? { ran } : {}) };
}

// —— the wall ——
const WORK = { ram: 'ram', tower: 'tower', mine: 'mine' } as const;
function ofWall(o: Obsidio, moves: readonly Move[], plan: readonly Move[], was: Obsidio): { well: Saying[]; ill: Saying[] } {
  const b = o.last!, well: Saying[] = [], ill: Saying[] = [], out = o.side === 'out', outs = out ? moves : plan, ins = out ? plan : moves, did = (l: readonly Move[], i: number, act: string) => l.some((m) => m.at === i && m.act === act), good = out ? well : ill, bad = out ? ill : well;
  o.posts.forEach((p, i) => {
    const at = nameOf(o, i), w = was.posts[i].work, sally = did(ins, i, 'sally'), guard = did(outs, i, 'guard');
    if (b.burnt.includes(i) && w) { bad.push([out ? `the ${WORK[w.kind]} at ${at} was lost${guard ? '' : ', unguarded'}` : `you destroyed the ${WORK[w.kind]} at ${at}`, 26]); }
    if (sally) (guard ? good : bad).push([guard ? out ? `your guard met them at ${at}` : `your men came out into a guard` : out ? `nobody stood guard at ${at}` : `your men caught them at ${at}`, 14]);
    if (b.stormed.includes(i)) { const took = p.men <= 0, k = b.posts[i] - b.army; if (took || k > 4) good.push([out ? took ? `your men were over ${at}` : `the storm thinned them at ${at}` : took ? `they were over ${at}` : `the storm thinned your men at ${at}`, took ? 45 : 12 + k]); else bad.push([out ? `your men climbed ${at}, and ${was.posts[i].men >= 60 ? 'met a crowd' : 'were thrown back'}` : `they climbed ${at}, and were thrown back`, 12 - k]); }
    else if (b.posts[i] >= 7 && did(outs, i, 'shoot')) good.push([out ? `your archers thinned ${at}` : `their archers thinned ${at}`, b.posts[i]]);
    if (was.posts[i].wall > BREACH && p.wall <= BREACH) good.push([out ? `the wall came down at ${at}` : `they broke through at ${at}`, 34]);
    if (did(ins, i, 'mend') && b.walls[i] < -8) bad.push([out ? `they built ${at} up again` : `your men built ${at} up again`, 9]);
  });
  // a turn can cost much though nothing of his went wrong: then it is this that is said, and only then (R752)
  const lost = Math.round(was.out.men - o.out.men), heart = was.out.heart - o.out.heart, up = o.posts.findIndex((p, i) => !!p.work && isReady(o, i) && !(was.posts[i].work && isReady(was, i))), full = o.posts.findIndex((p, i) => p.men - was.posts[i].men >= 10), open = o.posts.some((p) => p.wall <= BREACH);
  if (out) {
    if (b.stormed.length && lost >= 8) ill.push([`the storm cost you ${lost} in the hundred`, 4]);
    if (full >= 0) ill.push([`they crowded ${nameOf(o, full)}`, 3.9]);
    if (!open && o.of - o.turn <= 3) ill.push(['your time runs out, and no wall is down', 3.8]);
    if (heart >= 5) ill.push(['your men lost heart', 3.7]);
    ill.push(['another round is gone, and the wall stands', open ? 0 : 3.6]);
  } else {
    if (up >= 0) ill.push([`their ${WORK[o.posts[up].work!.kind]} is up to ${nameOf(o, up)}`, 4]);
    const shaken = o.posts.findIndex((_p, i) => b.walls[i] >= 8); if (shaken >= 0) ill.push([`the wall is going at ${nameOf(o, shaken)}`, 3.9]);
    const thin = o.posts.findIndex((_p, i) => b.posts[i] >= 7); if (thin >= 0) ill.push([`you lost men at ${nameOf(o, thin)}`, 3.8]);
    if (was.in.heart - o.in.heart >= 5) ill.push(['the town lost heart', 3.7]);
    if (o.food <= 2) ill.push(['your corn runs low', 3.6]);
    if (o.posts.some((p) => p.work)) ill.push(['their works go on under your walls', 3.5]);
    if (o.ring > was.ring) ill.push(['their ring closes round you', 3.4]);
  }
  if (o.food <= 0) good.push([out ? 'their corn was gone' : 'your corn was gone', was.food > 0 ? 30 : 12]);
  if (o.how === 'terms') well.push(['they opened the gate to your herald', 60]); else if (moves.some((m) => m.act === 'herald')) ill.push(['they laughed at your herald', 5]);
  return { well, ill };
}

// —— the sea ——
const SEA_ILL: Partial<Record<ShipAct, Partial<Record<ShipAct | 'any', string>>>> = {
  ram: { ram: 'met their rams head on', back: 'rammed, and hit only water', fire: 'rowed into their fire', board: 'rammed ships that came to board', any: 'rammed ships that lay ready' }, shear: { ram: 'went for oars, and was rammed', back: 'went for oars out of reach', any: 'went for their oars, for little' },
  board: { ram: 'boarded, and was rammed', back: 'threw hooks at ships backing off', any: 'boarded, and got the worse of it' }, back: { any: 'backed away, for nothing' }, round: { ram: 'turned its side to a ram', any: 'turned its side to them' }, fire: { any: 'threw fire, for little' },
  cut: { any: 'cut loose under their arrows' }, stand: { ram: 'lay still before a ram', shear: 'lay still, and lost oars', board: 'lay still, and was boarded', fire: 'lay still in their fire', round: 'lay still, and was turned', any: 'lay still, and was shot at' },
};
const SEA_WELL: Partial<Record<ShipAct, Partial<Record<ShipAct | 'any', string>>>> = {
  ram: { shear: 'rammed ships that turned', round: 'rammed ships that turned', any: 'rammed, and struck home' }, shear: { any: 'broke their oars' }, board: { any: 'boarded, and had the better' }, back: { ram: 'let their ram hit water', any: 'backed, and lost little' }, round: { any: 'struck them in the side' }, fire: { any: 'set them on fire' }, cut: { any: 'got loose in time' }, stand: { any: 'lay still, and had the better' },
};
function ofSea(n: Navalia, signals: readonly Signal[], plan: readonly Signal[], was: { mine: boolean[]; foe: boolean[]; locked: boolean[] }): { well: Saying[]; ill: Saying[]; ran?: string } {
  const x = n.last!, well: Saying[] = [], ill: Saying[] = []; let fell: Saying | undefined, gone = false;
  for (let i = 0; i < n.mine.length; i++) {
    if (!was.mine[i]) continue; const who = mineOf(seaName(n, i)), o = signals.find((q) => q.lane === i && !['reserve', 'scout', 'own'].includes(q.act)), my = (o?.act ?? 'stand') as ShipAct, to = o?.act === 'round' ? o.to! : i; if (!was.foe[to]) continue;
    const his = (plan.find((q) => q.lane === i && q.act !== 'reserve')?.act ?? 'stand') as ShipAct, down = !n.mine[i].up, sunk = !n.foe[to].up, net = x.foe[to] - x.mine[i] + (sunk ? 25 : 0) - (down ? 25 : 0), decks = was.locked[i] && my !== 'cut';
    // ships that are held fast are sunk by the next of theirs, not on their own decks (R752)
    const aside = my !== 'round' && plan.some((q) => q.act === 'round' && q.to === i && q.lane !== i && was.foe[q.lane]);
    if (net > 0) well.push([`${who} ${decks ? 'won the fight on the decks' : SEA_WELL[my]?.[his] ?? SEA_WELL[my]?.any ?? 'had the better'}`, net]); else ill.push([`${who} ${down && sunk ? 'went down with the ships it fought' : aside ? 'was struck in the side' : decks ? 'lost the fight on the decks' : SEA_ILL[my]?.[his] ?? SEA_ILL[my]?.any ?? 'had the worse'}`, -net]); if (down && !gone) { gone = true; fell = net <= 0 ? ill[ill.length - 1] : undefined; }
  }
  for (const l of [well, ill]) for (const q of l) if (/^\S+ (seaward )?ships/.test(q[0])) q[0] = q[0].replace(/\bwas\b/, 'were');
  // ...and at sea (R752): what was lost without a fight being lost
  const oars = n.mine.findIndex((b, i) => b.up && x.mineOars[i] > 20); if (oars >= 0) ill.push([`${mineOf(seaName(n, oars))} lost oars, and turns slowly`, 4]);
  if (x.says.includes('Their second line is in')) ill.push(['their second line came up', 3.9]);
  const hurt = x.mine.reduce((m, v, i) => (n.mine[i].up && v > (x.mine[m] ?? 0) ? i : m), -1); if (hurt >= 0 && x.mine[hurt] >= 8) ill.push([`${mineOf(seaName(n, hurt))} paid dear for it`, 3.8]);
  if (x.says.includes('The wind goes round behind them')) ill.push(['the wind went round behind them', 3.7]);
  const f = n.mine.findIndex((b, i) => was.mine[i] && !b.up); return { well, ill, ...(f >= 0 && !n.over ? { ran: fell && !/went down/.test(fell[0]) && fell[0].split(' ').length <= 10 ? `${cap(fell[0])}: ${/ships/.test(seaName(n, f)) ? 'they are' : 'it is'} ${n.mine[f].taken ? 'taken' : 'sunk'}.` : `${cap(mineOf(seaName(n, f)))} ${/ships/.test(seaName(n, f)) ? 'are' : 'is'} ${n.mine[f].taken ? 'taken' : 'sunk'}, and the line is open there.` } : {}) };
}

// —— the turns ——
export const BIG = 8; const SMALL = 4;
/** ...and from here on the page tells how far it moved, and why (R765) */
export const MOVED = 5;
const top = (l: Saying[]): string[] => l.filter(([, w]) => w > 3).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([t]) => t);
function note(f: Teller, x: { turn: number; over?: 'won' | 'lost' }, chance: () => number, play: () => { well: Saying[]; ill: Saying[]; ran?: string; great?: Great }, lied: boolean, seen: Read[], mass?: () => [number, number], up?: () => number): void {
  const m0 = mass?.(), up0 = up?.();
  const t = x.turn, a = Math.round(chance() * 100), y = play(), b = x.over ? (x.over === 'won' ? 100 : 0) : Math.round(chance() * 100), well = top(y.well), ill = top(y.ill), last = f.told?.[f.told.length - 1];
  if (lied) f.lied = true;
  const m1 = mass?.(), cost = m0 && m1 && !x.over && m0[0] > 0 && m0[1] > 0 ? [0, 1].map((i) => Math.round((1 - m1[i] / m0[i]) * 100)) as [number, number] : undefined, broke = !x.over && up !== undefined && up() < up0!, reads: Read[] = seen.map(([i, g, best]) => (best === 'usual' ? [i, g, 'usual'] : best && a - b >= MOVED && seen.every((r) => r[2] === true) ? [i, g, true] : [i, g]));
  const now: Told = { t, a, b, ...(well.length ? { well } : {}), ...(ill.length ? { ill } : {}), ...(y.ran ? { ran: y.ran } : {}), ...(reads.length ? { reads } : {}), ...(lied ? { lied: true as const } : {}), ...(cost && cost[0] >= 0 && cost[1] >= 0 ? { cost } : {}), ...(broke ? { broke: true as const } : {}) }; if (!x.over && a - b >= MOVED) { const said = [y.ran, ...ill.map((q) => `${cap(q)}.`)].find((q) => q && q !== last?.said); if (said) now.said = said; } else if (!x.over && b - a >= MOVED) { const said = well.map((q) => `${cap(q)}.`).find((q) => q !== last?.said); if (said) now.said = said; } // a good turn has its cause told as well (R765)
  if (y.great && !x.over && b >= a && !f.told?.some((q) => q.said === GREATS[y.great!])) now.said = GREATS[y.great]; // ...and a great moment is called out, once in a day (R788)
  f.told = [...(f.told ?? []), now];
}
/** The turn that is just over, place by place. */
export interface Worth { /** by so many points each place moved his chance */ at: number[]; /** ...and what is left: the hour, and what stands before him now */ rest: number }
export const rowsNow = (f: Teller, x: { turn: number; over?: unknown }): (NonNullable<Teller['rows']> & { fell?: true; worth?: () => Worth | undefined }) | undefined => { const r = rowsOver(f, x); return r && held?.f === f && held.t === r.t ? { ...r, worth: () => worthOfTurn(f) } : r; };
const rowsOver = (f: Teller, x: { turn: number; over?: unknown }): (NonNullable<Teller['rows']> & { fell?: true }) | undefined => { if (!f.rows || x.over || f.rows.t !== x.turn - 1 || !f.rows.l.length) return undefined; const t = f.told?.[f.told.length - 1]; return t && t.t === f.rows.t && t.a - t.b >= MOVED ? { ...f.rows, fell: true } : f.rows; };
/** What the turn was worth, place by place (R787). The turn is over; one place after another is put back to what it was before it, and the staff are asked again: what the chance
 *  moves by is what was won or lost there. From the left and from the right, and the mean of the two, for two holes side by side are worse than one and one. Asked only when he
 *  asks, and kept nowhere: after a reload the table has no such column. */
let held: { f: Teller; t: number; x: Acies | Obsidio | Navalia; was: string; chance: () => number; got?: Worth } | undefined;
type Lines = { mine?: unknown[]; foe?: unknown[]; posts?: unknown[]; locked?: unknown[] };
const linesOf = (x: Acies | Obsidio | Navalia): Lines => { const { mine, foe, posts, locked } = x as unknown as Lines; return { ...(mine && { mine }), ...(foe && { foe }), ...(posts && { posts }), ...(locked && { locked }) }; };
const hold = (f: Teller, x: Acies | Obsidio | Navalia, chance: () => number): void => { held = { f, t: x.turn, x, was: JSON.stringify(linesOf(x)), chance }; };
export function worthOfTurn(f: Teller): Worth | undefined {
  const h = held, t = f.told?.[f.told.length - 1]; if (!h || h.f !== f || h.x.over || h.x.turn !== h.t + 1 || t?.t !== h.t) return undefined; if (h.got) return h.got;
  const x = linesOf(h.x) as Record<string, unknown[]>, now: Record<string, unknown[]> = {}, was = JSON.parse(h.was) as Record<string, unknown[]>, n = (x.posts ?? x.mine).length, at: number[] = Array.from({ length: n }, () => 0);
  for (const k in x) now[k] = [...x[k]];
  const put = (i: number, from: Record<string, unknown[]>): void => { for (const k in x) x[k][i] = from[k][i]; }, all = [...at.keys()];
  try { roughly(48, () => { for (const way of [all, [...all].reverse()]) { all.forEach((i) => put(i, was)); let p = h.chance(); for (const i of way) { put(i, now); const q = h.chance(); at[i] += (q - p) * 50; p = q; } } }); } finally { all.forEach((i) => put(i, now)); }
  const l = at.map(Math.round); return (h.got = { at: l, rest: t.b - t.a - l.reduce((p, v) => p + v, 0) });
}
const row = (f: Teller, k: Signed, x: Acies | Obsidio | Navalia, l: readonly (Order | Move | Signal)[]): void => { f.rows = { t: x.turn, k, l: rowsOf(k, x, l) }; };
/** Asked before the turn is played, while his plan is still there to be judged by. */
const read = (k: Signed, x: Acies | Obsidio | Navalia, l: readonly (Order | Move | Signal)[]): Read[] => readings(k, x, l).map((r) => (r.best ? [r.at, r.good, true] : r.usual ? [r.at, r.good, 'usual'] : [r.at, r.good]));
/** He was caught at a false sign in the turn that is just over: said then, and not on every line until the evening (R765). */
export const lieSay = (f: Teller, x: { turn: number }, /** he is known for it from an earlier battle */ known = false): string | undefined => { const t = f.told?.[f.told.length - 1]; return t?.lied && t.t === x.turn - 1 ? 'One of his signs was false last turn.' : known && x.turn === 1 ? 'He has lied before.' : undefined; };
/** How far the chance went in the turn that is just over: it moved on the button, and nobody saw from where (R765). */
export const movedNow = (f: Teller, x: { turn: number; over?: unknown }): string | undefined => { const t = f.told?.[f.told.length - 1]; return t && !x.over && t.t === x.turn - 1 && (Math.abs(t.a - t.b) >= MOVED || (t.broke && t.b < t.a)) && !(f.back && f.back.n === f.told!.length) ? `Your chance was ${t.a}%, and is ${t.b}%.${costLine(t)}` : undefined; };
/** ...and what the turn cost the two of them, when it is this that moved it: a wing that held could stand beside a line that was going (R768) */
const costLine = (t: Told): string => (t.cost && (t.b < t.a ? t.cost[0] - t.cost[1] : t.cost[1] - t.cost[0]) >= 4 ? ` The turn cost you ${t.cost[0]}%, them ${t.cost[1]}%.` : '');
/** How the signs of the turn that is just over were read; and all of them, for the evening. */
export const readsNow = (f: Teller, x: { turn: number; over?: unknown }): Read[] | undefined => { const t = f.told?.[f.told.length - 1]; return t && !x.over && t.t === x.turn - 1 ? t.reads : undefined; };
export const readsAll = (f: Teller): [number, number] => { const l = (f.told ?? []).flatMap((t) => t.reads ?? []); return [l.filter(([, g]) => g).length, l.length]; };
/** A turn is played, and written down. `chance`: what the page says his chance is. */
export function playField(f: Teller, s: GameState, a: Acies, orders: Order[], chance: () => number, turn: () => void = () => { fieldTurn(s, a, orders); }): void { const all = [...whole(a, orders)].filter((o) => o.lane >= 0) /* what every body does in a move of the whole line (R783) */, own = orders.filter((o) => o.lane >= 0); row(f, 'field', a, all); hold(f, a, chance); note(f, a, chance, () => { const plan = a.plan.map((p) => ({ ...p })), stood = { mine: a.mine.map((b) => b.up), foe: a.foe.map((b) => b.up) }; turn(); return { ...ofField(a, all, plan, stood), great: greatOf(a, all, stood) }; }, fieldLied(a), read('field', a, own), () => [weight(a.mine), weight(a.foe)], () => a.foe.filter((b) => b.up).length); }
export function playWall(f: Teller, s: GameState, o: Obsidio, moves: Move[], chance: () => number, turn: () => void = () => { wallTurn(s, o, moves); }): void { row(f, o.side, o, moves); hold(f, o, chance); note(f, o, chance, () => { const was = JSON.parse(JSON.stringify({ ...o, mind: undefined, last: undefined })) as Obsidio, plan = o.plan.map((m) => ({ ...m })); turn(); return ofWall(o, moves, plan, was); }, wallLied(o), read(o.side, o, moves)); }
export function playSea(f: Teller, s: GameState, n: Navalia, signals: Signal[], chance: () => number, turn: () => void = () => { seaTurn(s, n, signals); }): void { row(f, 'sea', n, signals); hold(f, n, chance); note(f, n, chance, () => { const plan = n.plan.map((m) => ({ ...m })), was = { mine: n.mine.map((b) => b.up), foe: n.foe.map((b) => b.up), locked: [...n.locked] }; turn(); return ofSea(n, signals, plan, was); }, seaLied(n), read('sea', n, signals), () => [hulls(n.mine), hulls(n.foe)], () => n.foe.filter((b) => b.up).length); }
/** The line of the last turn, when it cost much: the cause first. What the battle itself says of it follows, if it is something else. */
export function causeLine(f: Teller, says: readonly string[]): string | undefined {
  if (f.back && f.back.n === (f.told?.length ?? 0)) return f.back.line;
  const x = f.told?.[f.told.length - 1]; if (!x?.said) return undefined;
  if (isGreat(x.said)) return x.said; const help = says.find((t) => / (?:is here|has come up against you)$/.test(t)); if (help) return `${help}. ${x.said}`;
  const run = x.said === x.ran, more = says.find((t) => !(run ? /\b(broken|lost|taken|sunk)\b/ : /was lost/.test(x.said!) ? /\b(burnt|flooded)$/ : / lost oars/.test(x.said!) ? /\boars$/ : /^A trick/).test(t) && !/^They are running/.test(t) && !(/^You were hit/.test(x.said!) && /^You are hit/.test(t))); return more && words(x.said) + words(more) <= 20 ? `${x.said} ${more}.` : x.said;
}
/** An hour in the front rank is kept if it was the best of the day: it may be what won it (R784). */
export function hourOf(f: Teller, from?: number, to?: number): void { if (from === undefined || to === undefined) return; const a = Math.round(from * 100), b = Math.round(to * 100); if (b - a > (f.hour ? f.hour.b - f.hour.a : 0)) f.hour = { a, b }; }
/** He comes back out of the front rank, and the chance is another than when he went (R752): what he did to them there, and what his own men made of it. */
export function backLine(foe: number, mine: number, /** how the day stood when he went down, and how it stands now */ from?: number, to?: number): string {
  const n = (p: number): number => Math.round(p * 100), day = from === undefined || to === undefined ? '' : n(from) === n(to) ? ' The day stands as it did.' : ` The day: ${n(from)}% before, ${n(to)}% now.`;
  if (day) return `${foe > 0 ? 'You hurt them there.' : mine >= 0 ? 'Your men stood.' : 'You were pushed back.'}${day}`;
  return foe > 0 ? mine >= 0 ? 'You hurt them there, and your men took heart.' : 'You hurt them there, but your own men lost heart.' : mine >= 0 ? 'You gained nothing there, but your men stood.' : 'You were pushed back there, and your men lost heart.';
}
/** One line for the page after it: which turn cost most, or won it, and what was done there. `left`: the chance at which it was left to the staff.
 *  `before`: what the last battle was told by, which is not said twice running. `siege`: a wall is fought for in rounds, not in turns. */
export function taleOf(f: Teller, won: boolean, morning: number, left?: number, before?: string, siege = false): string | undefined {
  const w = (t: string): string => (siege ? t.replace(/\bturn\b/g, 'round').replace(/\bTurn\b/g, 'Round') : t);
  const all = f.told ?? [], r = Math.round; if (!all.length) return undefined;
  const size = (x: Told): number => (won ? x.b - x.a : x.a - x.b) * (x === all[all.length - 1] && left === undefined ? 0.5 : 1), most = Math.max(0, ...all.map(size)), l = all.flatMap((x) => ((won ? x.well : x.ill) ?? []).map((t) => ({ x, t, n: size(x) }))).filter((q) => q.n >= SMALL).sort((p, q) => q.n - p.n);
  if (left !== undefined && (won ? left < 0.5 : left >= 0.5)) return won ? `You left it to the staff at ${r(left * 100)}%, and it came off.` : `You left it to the staff at ${r(left * 100)}%, and it went wrong.`;
  // what he did himself was told as the work of a wing that had no order (R784)
  if (won && f.hour && f.hour.b - f.hour.a >= Math.max(most, SMALL)) return `Your hour in the line won it: ${f.hour.a}% before, ${f.hour.b}% after.`;
  const act = (t: string): string => t.replace(/^(your|the) (left|right|middle|far left|far right)( horse)? /, ''), it = l.find((q) => !before || act(q.t) !== act(before)) ?? l[0];
  if (it) {
    // twelve words: the short words for it first, then the shorter thing said
    // "cost most" is said of the turn that did, and of no other (R765): Syracuse was laid on the sixth round, and the third had cost three times as much
    const n = `Turn ${it.x.t}`, heads = it.n < most * 0.9 ? [`${n}:`] : won ? [`${n} won it:`, `${n}:`] : [`${n} cost you most:`, `${n} cost most:`], brief = it.t.replace(/, unguarded$/, ''), all = [...heads.map((h) => `${h} ${it.t}.`), ...heads.map((h) => `${h} ${brief}.`), `${n}: ${it.t}.`]; return w(all.find((q) => words(q) <= 12) ?? all[all.length - 1]);
  }
  const plain = w(all.length === 1 && left === undefined ? 'It was over in one turn.' : won ? left !== undefined ? `The staff ended it for you at ${r(left * 100)}%.` : morning >= 0.55 && all.every((x) => x.b >= x.a - SMALL && !x.ill?.some((t) => /thrown back|met a crowd/.test(t))) ? 'You had the better of it from the first turn.' : 'No one turn won it: you wore them down.' : morning < 0.4 ? `It stood at ${r(morning * 100)}% in the morning, and no turn changed that.` : 'No one turn lost it: it slipped away slowly.');
  if (aboutOf(plain) !== before) return plain;
  // that was said of the last battle: then the best, or the worst, of what was done today, small as it was; or nothing
  const small = all.flatMap((x) => ((won ? x.well : x.ill) ?? []).slice(0, 1).map((t) => ({ x, t, n: size(x) }))).sort((p, q) => q.n - p.n)[0]; return small && w(`Turn ${small.x.t}: ${small.t}.`);
}
/** what the line was about, to be kept until the next battle */
export const aboutOf = (line: string | undefined): string | undefined => line?.match(/^(?:Turn|Round) \d+[^:]*: (.*)\.$/)?.[1] ?? line?.replace(/\d+%/, '%');
/** Neither side had run when it grew dark: then the stronger line holds, and both sums are told (R754). */
export function atDusk(f: Pick<Fight, 'a' | 'x' | 'kind'>): { label: string; value: string } | undefined {
  const n = f.kind === 'sea' ? f.x as Navalia | undefined : undefined, d = f.a ?? n; if (!d?.over || d.how !== 'dusk') return undefined; const mine = Math.round(f.a ? weight(f.a.mine) : hulls(n!.mine)), his = Math.round(f.a ? weight(f.a.foe) : hulls(n!.foe)); if (mine > his !== (d.over === 'won') && !f.a?.must) return undefined;
  return { label: d.over === 'lost' && mine > his ? 'Strength at nightfall, and his ditch held' : 'Strength at nightfall', value: `${mine} to ${his}` };
}
