// The great battles (R738): one battle by itself. This file sets it up from its data (data/conquest/battles.ts), holds the one
// thing that made each battle what it was, as a rule that the player uses or has to answer, and says at the end what it came
// to beside what it cost on the day. The battles themselves are those of the whole game (acies.ts, obsidio.ts, navalia.ts):
// they ask OWN for the rule that a battle carries by name, `cannae1` for Cannae from the second side.
import { battleOf, BATTLES, type Battle, type BattleId, type Host } from '../../data/conquest/battles';
import * as Field from '../acies';
import type { Acies, Act, FoeAct, Order } from '../acies';
import * as Wall from '../obsidio';
import type { Obsidio } from '../obsidio';
import * as Sea from '../navalia';
import type { Navalia } from '../navalia';
import { soundMoves, soundOrders, soundSignals } from '../consulta';
import { newOrdo, type Ordo } from '../ordo';
import { clamp, rand } from '../rng';
import type { GameState } from '../types';
import { dawn as dawnField, type Mind, type Temper, type Wits } from '../mens';
import { dawn as dawnSea } from '../mensMaris';
import { dawn as dawnWall } from '../mensMuri';
import { foretold, plainMoves, plainOrders, plainSignals } from './augur';
import { costOfField } from './proelium';
import { pay, worth } from './rank';
import type { Level, Who } from './state';
import { DONE } from './rules';
import { backLine, hourOf, type Teller, type Told } from './tale';

export interface Great { v: 1; id: BattleId; me: Who; level: Level; seed: number; rng: number; /** the staff's odds, and how it stood when it began */ p: number; t0: number; a?: Acies; b?: Obsidio; n?: Navalia; o?: Ordo; lane?: number; health: number; /** the turns as they were played, and whether he was caught at a false sign (tale.ts) */ told?: Told[]; lied?: true; rows?: Teller['rows']; back?: { n: number; line: string }; /** how the day stood when he went down */ went?: number; /** settled by the staff: won or not, and the men out of the line on either side */ settled?: { won: boolean; mine: number; foe: number; /** it was as good as won, and he ended it: the day is his own (R771) */ done?: true } }
export const other = (w: Who): Who => (w === 0 ? 1 : 0);
export const hostOf = (g: Great, side: Who = g.me): Host => battleOf(g.id)!.hosts[side];
const dice = (g: Great): GameState => g as unknown as GameState;

// —— what the rules ask ——
const LINE = ['hold', 'press', 'give', 'wheel'];
const act = (l: readonly Order[], i: number): Act => (l.find((o) => o.lane === i && LINE.includes(o.act))?.act as Act | undefined) ?? 'stand';
const own = (l: readonly Order[]): Order | undefined => l.find((o) => o.act === 'own');
const wheels = (l: readonly Order[], i: number, to: number): boolean => l.some((o) => o.lane === i && o.act === 'wheel' && o.to === to);
const k = (a: { mark?: Record<string, number> }, x: string): number => a.mark?.[x] ?? 0;
const put = (a: { mark?: Record<string, number> }, x: string, v: number): void => { (a.mark ??= {})[x] = v; };
/** whether he does today what he did then; it is drawn at dawn, and is about as likely as not (R743) */
const asThen = (a: { mark?: Record<string, number> }): boolean => a.mark?.hist !== 0;
const up = (l: readonly { up: boolean }[], i: number): boolean => !!l[i]?.up;
const FOOT = [1, 2, 3], MOVES: FoeAct[] = ['press', 'charge', 'flank', 'close'];
const plan = (a: Acies, i: number, what: FoeAct, to?: number): void => { if (up(a.foe, i)) a.plan[i] = { act: what, ...(to !== undefined ? { to } : {}) }; };
const cheer = (l: Acies['mine'], d: number): void => { for (const b of l) if (b.up) b.nerve = clamp(b.nerve + d, 1, 100); };
/** the bodies that have broken since it was last asked */
const fallen = (a: Acies, l: 'mine' | 'foe'): number[] => { const was = a.mark?.[`${l}Up`] ?? 31, now = a[l].reduce((n, b, i) => n + (b.up ? 1 << i : 0), 0); put(a, `${l}Up`, now); return a[l].map((_b, i) => i).filter((i) => was & (1 << i) && !(now & (1 << i))); };
const order = (lane: number): Order => ({ lane, act: 'own' });
/** two bodies that cannot come at each other: a ravine lies between them */
const parted = (a: Acies, out: Field.Blow, i: number): void => { if (!up(a.mine, i) || !up(a.foe, i)) return; out.mine[i] = 0; out.foe[i] = 0; out.posMine[i] = 0; out.posFoe[i] = 0; out.tiredMine[i] = -6; out.tiredFoe[i] = -6; };

// —— Cannae ——
/** how deep their middle has come into the hollow */
export const hollow = (a: Acies): number => (up(a.mine, 2) && up(a.foe, 2) ? clamp(1 - a.mine[2].pos, 0, 3) : 0);
Field.OWN.cannae1 = {
  clash(a, l, out, die) {
    const d = hollow(a); if (act(l, 2) === 'give') out.mine[2] *= 0.6;
    if (!d) return;
    for (const i of [1, 3]) { out.mine[i] *= 1 - 0.1 * d; if (up(a.mine, i) && wheels(l, i, 2)) out.foe[2] += (a.man ? 5 : 7.5) * d * die(); }
    out.mine[2] *= 1 - 0.09 * d;
  },
  plan(_s, a) { if (asThen(a) && a.turn <= 5 && a.foe[2].tired < 78) plan(a, 2, 'press'); },
  after(_s, a, _l, says) { if (hollow(a) >= 2 && !k(a, 'told')) { put(a, 'told', 1); for (const i of FOOT) if (up(a.foe, i)) a.foe[i].tired += i === 2 ? 30 : 8; /* and it is to be seen on them (R765) */ says.push('They are packed into the hollow, and cannot lift their arms'); } },
  worth: (a, l) => (a.turn <= 3 && act(l, 2) === 'give' ? 9 : 0),
};
Field.OWN.cannae0 = {
  clash(a, l, out, die) {
    const deep = up(a.mine, 2) ? Math.max(0, a.mine[2].pos) : 0, turned = k(a, 'turned') || !!own(l);
    a.plan.forEach((p, i) => { if (p.act !== 'close' || p.to !== 2 || !up(a.foe, i) || !up(a.mine, 2)) return; const jaws = (deep >= 1 && act(l, 2) !== 'give' ? 15 : 4) * Field.power(a.foe[i]); out.mine[2] += turned ? -jaws * 0.75 : deep * 5 * Field.power(a.foe[i]) * die(); });
    if (turned) out.foe[2] *= 0.8;
    out.mine[2] = Math.max(0, out.mine[2]);
  },
  orders: (a, i, l) => (i === 2 && up(a.mine, 2) && !k(a, 'turned') ? [order(i), ...l] : l),
  after(_s, a, l, says) { if (own(l)) { put(a, 'turned', 1); says.unshift('The outer files turn to face the Libyans'); } },
  worth: (a, l) => (own(l) ? (a.mine[2].pos >= 1 ? 12 : 1) : 0),
};

// —— the Metaurus ——
/** Nero goes round behind the line: he is there on the second turn after he has left */
const rolls = (l: readonly { up: boolean }[], from: number, by: number): number => { for (let i = from; i >= 0 && i < 5; i += by) if (l[i].up) return i; return -1; };
Field.OWN.metaurus0 = {
  clash(a, _l, out, die) {
    if (!k(a, 'cross')) parted(a, out, 4);
    if (k(a, 'left') && a.turn >= k(a, 'left') + 2) { const t = rolls(a.foe, 0, 1); if (t >= 0 && t < 4) { out.foe[t] += 23 * die(); out.tiredFoe[t] += 4; } }
  },
  orders(a, i, l) {
    if (k(a, 'cross')) return l;
    if (i === 4) return k(a, 'left') ? [] : [order(4)];
    return l.filter((o) => !(o.act === 'wheel' && o.to === 4));
  },
  plan(_s, a) { if (asThen(a) && a.turn === 1) plan(a, 1, 'beasts'); if (!k(a, 'cross')) plan(a, 4, 'stand'); if (!k(a, 'cross') && a.plan[3]?.to === 4) plan(a, 3, 'stand'); },
  after(_s, a, l, says) {
    if (own(l)) { put(a, 'left', a.turn); a.mine[4].str = 34; a.mine[4].nerve = 52; says.push('Nero leaves his fires burning, and marches round'); return; }
    if (k(a, 'left') && a.turn === k(a, 'left') + 1) says.push('Nero is round, and falls on their flank');
    if (k(a, 'left') && !k(a, 'cross') && a.turn >= k(a, 'left') + 3) { put(a, 'cross', 1); says.push('The Gauls come down across the ravine'); }
  },
  worth: (a, l) => (own(l) ? 24 - a.turn * 3 : 0),
};
Field.OWN.metaurus1 = {
  clash(a, l, out, die) {
    if (!k(a, 'cross')) parted(a, out, 0); else if (!k(a, 'left')) out.foe[0] *= 0.8; else if (up(a.mine, 0)) { const t = rolls(a.foe, 0, 1); if (t >= 0 && t < 4) out.foe[t] += 13 * die(); }
    if (k(a, 'left') && a.turn >= k(a, 'left') + 2) { const t = rolls(a.mine, 4, -1); if (t > 0) out.mine[t] += 20 * (act(l, t) === 'hold' ? 0.5 : 1) * die(); }
  },
  orders(a, i, l) {
    if (k(a, 'cross')) return l;
    if (i === 0) return k(a, 'wake') ? [] : [order(0)];
    return l.filter((o) => !(o.act === 'wheel' && o.to === 0));
  },
  plan(s, a) {
    if (!k(a, 'left') && (asThen(a) ? a.turn >= 2 && (a.turn >= 3 || rand(s) < 0.5) : a.turn === 4)) { put(a, 'left', a.turn); a.foe[0].str = 34; a.foe[0].nerve = 50; }
    if (!k(a, 'cross')) plan(a, 0, 'stand'); if (!k(a, 'cross') && a.plan[1]?.to === 0) plan(a, 1, 'stand');
  },
  after(_s, a, l, says) {
    if (own(l)) { put(a, 'wake', a.turn); says.push('Riders go up to wake the Gauls'); } else if (k(a, 'wake') && !k(a, 'cross')) { put(a, 'cross', 1); says.push('The Gauls are over the ravine'); }
    if (k(a, 'left') && a.turn === k(a, 'left') + 1) says.push('Nero is round, and falls on your right');
  },
  worth: (a, l) => (own(l) ? (k(a, 'left') ? 20 : 10) : 0),
};

// —— Zama ——
Field.OWN.zama0 = {
  clash(a, l, out, die) { if (!own(l)) return; for (const i of FOOT) if (a.plan[i]?.act === 'beasts' && up(a.foe, i)) out.mine[i] = 5 * die(); else if (MOVES.includes(a.plan[i]?.act)) out.mine[i] *= 1.18; if (!a.plan.some((q) => q.act === 'beasts')) return; if (up(a.foe, 0)) out.foe[0] += 5 * die(); },
  // the lanes may be opened for as long as he has elephants: whether they come is his secret, and open lanes are thin against swords
  orders: (a, i, l) => (up(a.mine, i) && a.beasts ? [order(i), ...l] : l),
  plan(s, a) { if (!asThen(a)) return; if (a.turn === 1) for (const i of FOOT) plan(a, i, 'beasts'); if (a.turn === 2) { const q = FOOT.filter((i) => up(a.foe, i)); if (q.length) plan(a, q[Math.floor(rand(s) * q.length)], 'beasts'); } },
  after(_s, a, l, says) { if (asThen(a) && a.turn === 1) { a.beasts = true; delete a.mind?.wide; } if (own(l) && a.plan.some((q) => q.act === 'beasts')) says.unshift(a.turn === 1 ? 'The elephants run down the lanes, and some turn on their own horse' : 'The last elephants run through'); },
};
/** elephants go through men who stand with lanes between them, and over men who are on the move */
export const crushes = (a: Acies, i: number): boolean => MOVES.includes(a.plan[i]?.act);
Field.OWN.zama1 = {
  clash(a, l, out, die) { const o = own(l); if (o && up(a.foe, o.lane)) out.foe[o.lane] += (crushes(a, o.lane) ? 26 : 6) * (a.foe[o.lane].horse ? 1.2 : 1) * die(); },
  orders: (a, i, l) => (k(a, 'herd') && up(a.foe, i) && up(a.mine, i) ? [order(i), ...l] : l),
  after(_s, a, l, says) { const o = own(l); if (!o) return; put(a, 'herd', k(a, 'herd') - 1); says.unshift(crushes(a, o.lane) ? 'The elephants catch them on the move' : 'The elephants run through their lanes, and are gone'); },
  worth: (a, l) => (own(l) ? -13 * (1 - a.turn / a.of) : 0),
};

// —— Cynoscephalae ——
Field.OWN.cynoscephalae0 = {
  clash(a, l, out, die) {
    for (const i of [2, 3]) if (k(a, `raw${i}`) && up(a.foe, i)) { out.mine[i] *= 0.6; out.foe[i] *= 1.2; }
    if (own(l)) { if (up(a.foe, 1)) out.foe[1] += 46 * die(); if (up(a.foe, 2)) out.foe[2] += 12 * die(); }
  },
  orders: (a, i, l) => (i === 3 && !k(a, 'rear') && up(a.mine, 3) && (!up(a.foe, 3) || a.foe[3].nerve < 55) && up(a.foe, 1) ? [order(3), ...l] : l),
  after(_s, a, l, says) {
    if (own(l)) { put(a, 'rear', 1); says.unshift('Twenty maniples fall on the backs of the pikes'); }
    for (const i of [2, 3]) if (k(a, `raw${i}`) && act(l, i) !== 'press') { put(a, `raw${i}`, k(a, `raw${i}`) - 1); if (!k(a, `raw${i}`) && up(a.foe, i)) says.push(`The pikes have formed, against ${Field.laneName(a, i)}`); }
  },
};
/** a phalanx is what it is while its bodies stand level; one that has gone ahead, or hangs back, has open sides */
export const level = (a: Acies, i: number): boolean => FOOT.every((j) => Math.abs(j - i) !== 1 || !up(a.mine, j) || a.mine[j].pos === a.mine[i].pos);
Field.OWN.cynoscephalae1 = {
  clash(a, _l, out, die) {
    for (const i of FOOT) { if (!up(a.mine, i)) continue; const raw = !!k(a, `raw${i}`), lv = level(a, i); out.foe[i] *= raw ? 0.62 : lv ? 1.28 : 0.85; out.mine[i] *= raw ? 1.2 : lv ? 0.88 : 1.2; }
    if (k(a, 'rear') === a.turn && up(a.mine, 3)) out.mine[3] += 28 * die();
  },
  plan(_s, a) {
    if (asThen(a) && a.turn === 2) plan(a, 1, 'beasts');
    if (!up(a.mine, 1) && !k(a, 'rear') && a.turn > 1) put(a, 'rear', a.turn + 1);
  },
  after(_s, a, l, says) {
    for (const i of FOOT) if (k(a, `raw${i}`) && act(l, i) === 'hold') { put(a, `raw${i}`, 0); if (up(a.mine, i)) says.push(`${Field.cap(Field.laneName(a, i))} have formed`); }
    if (k(a, 'rear') === a.turn) says.unshift('Twenty maniples fall on the backs of your right');
  },
  worth: (a, l) => FOOT.reduce((n, i) => n + (k(a, `raw${i}`) && act(l, i) === 'hold' ? 13 : 0), 0) - FOOT.reduce((n, i) => { if (!up(a.mine, i)) return n; const go = (j: number) => a.mine[j].pos + (act(l, j) === 'press' ? 1 : act(l, j) === 'give' ? -1 : 0); return n + (FOOT.some((j) => Math.abs(j - i) === 1 && up(a.mine, j) && go(j) !== go(i)) ? 3 : 0); }, 0),
};

// —— Aquae Sextiae ——
/** what three thousand men do who come out of a wood behind tired men */
export const outOfTheWood = (b: { tired: number }): number => 9 + 0.46 * b.tired;
Field.OWN.aquae0 = {
  clash(a, l, out, die) { const o = own(l); if (!o || !up(a.foe, o.lane)) return; out.foe[o.lane] += outOfTheWood(a.foe[o.lane]) * die(); for (const i of FOOT) if (i !== o.lane && up(a.foe, i)) out.foe[i] += 4; },
  orders: (a, i, l) => (!k(a, 'out') && FOOT.includes(i) && up(a.foe, i) ? [order(i), ...l] : l),
  after(_s, a, l, says) { if (own(l)) { put(a, 'out', a.turn); says.unshift('Marcellus comes out of the wood behind them'); } },
  worth: (a, l) => (own(l) ? -[24, 20, 13, 6, 2, 0, 0][a.turn - 1] : 0),
};
Field.OWN.aquae1 = {
  clash(a, l, out, die) {
    for (const i of [0, 1, 2, 3, 4]) { const p = act(l, i); if (p !== 'press' && p !== 'wheel') continue; if (p === 'press') out.foe[i] *= a.turn <= 3 ? 1.2 : 1; if (FOOT.includes(i)) out.foe[i] *= 0.84; out.tiredMine[i] += 4; }
    const t = k(a, 'wood') === a.turn ? k(a, 'at') : -1; if (t > 0 && up(a.mine, t)) out.mine[t] += outOfTheWood(a.mine[t]) * (own(l) ? 0.2 : 1.25) * die();
  },
  orders: (a, i, l) => (k(a, 'wood') === a.turn && up(a.mine, i) ? [order(i), ...l] : l),
  plan(s, a) { if (!k(a, 'wood') && (asThen(a) ? a.turn >= 3 && (a.turn >= 5 || rand(s) < 0.45) : a.turn === 2 || (a.turn >= 5 && rand(s) < 0.6))) { const t = FOOT.filter((i) => up(a.mine, i)).sort((x, y) => a.mine[y].tired - a.mine[x].tired)[0]; if (t) { put(a, 'wood', a.turn); put(a, 'at', t); } } },
  after(_s, a, l, says) { if (k(a, 'wood') === a.turn) says.unshift(own(l) ? 'Your rear ranks meet them at the edge of the wood' : 'Three thousand men strike you from behind'); },
};

// —— Carrhae ——
/** The chance that Publius gets through to the camels. */
export const publius = (a: Acies): number => { const b = a.mine[0], e = a.foe[0]; return b.up ? clamp(0.12 + 0.26 * b.nerve / 100 + (!e.up ? 0.4 : a.plan[0]?.act === 'flank' ? 0.26 : 0) + e.tired * 0.0022, 0.08, 0.88) : 0; };
Field.OWN.carrhae0 = {
  clash(a, l, out) {
    const dry = !k(a, 'camels') && a.turn > k(a, 'dry'); // men who came to shoot, and have nothing left to shoot with
    for (const i of FOOT) { const p = a.plan[i]?.act; if (dry) out.mine[i] *= 0.84; if (act(l, i) === 'hold') out.mine[i] *= p === 'shoot' ? 0.72 : p === 'charge' ? 1.3 : 1; if (up(a.foe, i) && p === 'shoot') out.tiredFoe[i] -= 5; }
  },
  orders: (a, i, l) => (i === 0 && k(a, 'camels') && up(a.mine, 0) ? [order(0), ...l] : l),
  plan(s, a) {
    const arrows = k(a, 'camels') || a.turn <= k(a, 'dry'); if (!asThen(a)) { if (!arrows) a.plan.forEach((p, i) => { if (p.act === 'shoot') plan(a, i, 'rest'); }); return; }
    for (const i of FOOT) if (up(a.foe, i)) plan(a, i, up(a.mine, i) && arrows ? 'shoot' : rand(s) < 0.5 ? 'press' : 'rest');
    if (a.turn % 3 === 0) { const t = FOOT.filter((i) => up(a.mine, i) && up(a.foe, i)).sort((x, y) => a.mine[x].nerve - a.mine[y].nerve)[0]; if (t) plan(a, t, 'charge'); }
    if (up(a.mine, 1)) plan(a, 0, rand(s) < 0.55 ? 'flank' : 'feign', 1); if (up(a.mine, 3)) plan(a, 4, rand(s) < 0.45 ? 'flank' : 'press', 3);
  },
  after(s, a, l, says) {
    if (!own(l) || !up(a.mine, 0)) return;
    if (rand(s) < k(a, 'chance')) { put(a, 'camels', 0); put(a, 'dry', a.turn + 1); says.unshift('Publius is among the camels. What they have left is in their quivers'); cheer(a.mine, 6); } else { a.mine[0].nerve = Math.max(1, a.mine[0].nerve - 52); a.mine[0].str = Math.max(22, a.mine[0].str - 30); says.unshift('They let Publius ride out, and close behind him'); }
  },
  worth: (a, l) => (own(l) ? publius(a) * 44 - 15 : 0),
};
Field.OWN.carrhae1 = {
  clash(a, l, out, die) {
    const full = k(a, 'arrows') > 0;
    for (let i = 0; i < 5; i++) {
      if (!up(a.mine, i) || !up(a.foe, i)) continue; const p = act(l, i), his = a.plan[i]?.act; if (!a.foe[i].horse) out.tiredFoe[i] += 5;
      if (full && p === 'hold') { out.foe[i] += (his === 'stand' || his === 'rest' ? 6 : 10) * die(); out.mine[i] *= 0.62; }
      if (full && p === 'give') { out.foe[i] += (MOVES.includes(his) ? 12 : 5) * die(); out.mine[i] *= 0.7; }
      out.posMine[i] = 0;
    }
  },
  orders: (a, i, l) => (k(a, 'camels') && k(a, 'arrows') <= 3 && up(a.mine, i) ? [order(i), ...l] : l),
  plan(_s, a) { if (asThen(a) && a.turn === 3) plan(a, 4, 'charge'); },
  after(_s, a, l, says) {
    const shot = l.filter((o) => o.act === 'hold' || o.act === 'give').length; put(a, 'arrows', Math.max(0, k(a, 'arrows') - shot));
    if (own(l)) { put(a, 'arrows', k(a, 'arrows') + 6); put(a, 'camels', k(a, 'camels') - 1); says.unshift('The camels come up with arrows'); } else if (!k(a, 'arrows') && shot) says.push('The quivers are empty');
  },
  worth: (a, l) => (own(l) ? (k(a, 'arrows') <= 1 ? 15 : 2) : 0) - l.filter((o) => o.act === 'hold' || o.act === 'give').length * (k(a, 'arrows') ? 2 : 0),
};

// —— Pharsalus ——
Field.OWN.pharsalus0 = {
  clash(a, l, out, die) {
    if (own(l) && up(a.foe, 4)) { if (a.plan[4]?.act === 'flank') { out.foe[4] += 62 * die(); out.mine[3] *= 0.45; } else out.foe[4] += 20 * die(); }
    if (k(a, 'round') && !up(a.foe, 4) && up(a.foe, 3)) out.foe[3] += 10 * die();
  },
  orders: (a, i, l) => (i === 4 && !k(a, 'used') && up(a.foe, 4) ? [order(4), ...l] : l),
  plan(_s, a) { if (asThen(a) && up(a.foe, 4)) plan(a, 4, a.turn === 1 ? 'press' : a.foe[4].tired > 84 ? 'rest' : up(a.mine, 3) ? 'flank' : 'press', a.turn > 1 && a.foe[4].tired <= 84 && up(a.mine, 3) ? 3 : undefined); },
  after(_s, a, l, says) {
    if (own(l)) { put(a, 'used', 1); says.unshift(a.plan[4]?.act === 'flank' ? 'Six cohorts rise up, and strike at the riders\' faces' : 'Six cohorts rise up, and the horse keeps its distance'); }
    if (k(a, 'used') && !up(a.foe, 4) && !k(a, 'round')) { put(a, 'round', 1); if (up(a.foe, 3)) says.push('The cohorts go on, round the end of their line'); }
  },
  worth: (a, l) => (own(l) ? (a.plan[4]?.act === 'flank' ? 8 : -16) : 0),
};
Field.OWN.pharsalus1 = {
  clash(a, l, out, die) {
    const c = k(a, 'cohorts'); if (!c || !up(a.mine, 0)) return;
    if (act(l, 0) === 'wheel') { out.mine[0] += 24 * c * die(); out.foe[1] *= 0.6; } else if (!up(a.foe, 0)) out.mine[0] += 10 * c * (act(l, 0) === 'hold' ? 0.5 : 1) * die();
  },
  orders: (a, i, l) => (i === 0 && k(a, 'cohorts') && up(a.mine, 0) ? [order(0), ...l] : l),
  after(_s, a, l, says) {
    if (own(l)) { put(a, 'cohorts', k(a, 'cohorts') - 1); says.unshift(k(a, 'cohorts') ? 'The slingers thin them. There are more' : 'The men in the corn are driven off'); } else if (k(a, 'cohorts') && act(l, 0) === 'wheel') { put(a, 'cohorts', 0); says.unshift('Six cohorts rise up in your horsemen\'s faces'); }
  },
  worth: (a, l) => (own(l) ? 13 - a.turn * 2 : 0),
};

// —— the Teutoburg forest ——
/** stages of the road that a body has behind it, and when it is out of the wood */
export const ROAD = 3, SLIP = 5;
export const isOut = (a: Acies, i: number): boolean => a.mine[i].up && a.mine[i].pos <= -ROAD;
export const out3 = (a: Acies): number => a.mine.filter((_b, i) => isOut(a, i)).length;
export const slipped = (a: Acies): number => a.foe.filter((b, i) => b.up && k(a, `r${i}`) >= SLIP).length;
Field.OWN.teutoburg0 = {
  each: true,
  clash(a, l, out) {
    for (let i = 0; i < 5; i++) {
      out.posMine[i] = 0; if (!up(a.mine, i)) continue;
      if (isOut(a, i)) { out.mine[i] = 0; continue; }
      if (l.some((o) => o.act === 'own' && o.lane === i)) { out.mine[i] *= 1.12; out.posMine[i] = -1; out.tiredMine[i] += 5; }
    }
  },
  orders: (a, i, l) => { if (!up(a.mine, i) || isOut(a, i)) return []; return [order(i), ...l.filter((o) => o.act === 'hold' || o.act === 'press' || o.act === 'ride')]; },
  plan(s, a) {
    // those whose road is empty go after the next
    for (let i = 0; i < 5; i++) if (isOut(a, i) || !up(a.mine, i)) { const t = [i - 1, i + 1].filter((j) => up(a.mine, j) && !isOut(a, j)); if (t.length && rand(s) < 0.6) plan(a, i, 'flank', t[Math.floor(rand(s) * t.length)]); else plan(a, i, 'stand'); }
  },
  after(_s, a, l, says) {
    for (const o of l) if (o.act === 'own' && isOut(a, o.lane)) says.push(`${Field.cap(Field.laneName(a, o.lane))} is out of the wood`);
    const o = out3(a), left = a.mine.filter((b) => b.up).length; delete a.over; delete a.how;
    if (o >= 3) { a.over = 'won'; a.how = 'dusk'; } else if (left < 3 || a.turn >= a.of) { a.over = 'lost'; a.how = left < 3 ? 'broke' : 'dusk'; }
  },
  worth(a, l) { let v = 0; const best = a.mine.map((b, i) => (b.up && !isOut(a, i) ? -b.pos * 30 + b.nerve * 0.5 + b.str * 0.2 : -99)), need = 3 - out3(a), rank = [...best].sort((x, y) => y - x)[Math.max(0, need - 1)]; for (const o of l) if (o.act === 'own') v += best[o.lane] >= rank ? 19 - 4 * a.mine[o.lane].pos : 3; return v; },
};
Field.OWN.teutoburg1 = {
  clash(a, l, out) {
    for (let i = 0; i < 5; i++) {
      out.posMine[i] = 0; out.posFoe[i] = 0; if (!up(a.mine, i) || !up(a.foe, i)) continue;
      if (k(a, `r${i}`) >= SLIP) { out.foe[i] = 0; out.mine[i] = 0; continue; }
      if (k(a, `hid${i}`)) { const p = act(l, i); if (p === 'press') { out.foe[i] *= 1.75; out.mine[i] *= 0.55; } else out.mine[i] *= 0.4; } else if (act(l, i) !== 'give') { out.mine[i] *= 1.3; out.foe[i] *= 0.85; } else out.mine[i] *= 0.6;
    }
  },
  orders: (a, i, l) => (k(a, `r${i}`) >= SLIP && up(a.foe, i) ? l.filter((o) => o.act === 'wheel') : l.filter((o) => !(o.act === 'give' && k(a, `hid${i}`)) && !(o.act === 'wheel' && k(a, `r${o.to}`) >= SLIP))),
  plan(_s, a) { for (let i = 0; i < 5; i++) if (k(a, `hid${i}`) && a.plan[i]?.act !== 'flank') plan(a, i, 'stand'); for (let i = 0; i < 5; i++) if (k(a, `r${i}`) >= SLIP) plan(a, i, 'stand'); },
  after(_s, a, l, says) {
    for (let i = 0; i < 5; i++) {
      const p = act(l, i); if (p === 'press' || p === 'wheel') put(a, `hid${i}`, 0); else if (p === 'give') put(a, `hid${i}`, 1);
      if (!up(a.foe, i) || p === 'press' || l.some((o) => o.act === 'wheel' && o.to === i)) continue;
      put(a, `r${i}`, k(a, `r${i}`) + 1); a.foe[i].pos = -Math.min(3, Math.round(k(a, `r${i}`) * 3 / SLIP)); if (k(a, `r${i}`) === SLIP) says.push('One legion\'s length of them is out of the wood');
    }
    if (a.over === 'won') return; if (slipped(a) >= 3) { a.over = 'lost'; a.how = 'dusk'; } else if (a.turn >= a.of) { a.over = 'won'; a.how = 'dusk'; } else if (a.how === 'dusk') { delete a.over; delete a.how; }
  },
  worth(a, l) { let v = 0; for (const o of l) { const i = o.act === 'wheel' ? o.to! : o.lane; if (o.act === 'press' || o.act === 'wheel') v += k(a, `r${i}`) >= SLIP - 2 ? 6 : 2; if (o.act === 'give') v += 9; } return v; },
};

// —— Cremona, by night ——
export const MOON = 4;
Field.OWN.cremona0 = {
  clash(a, _l, out, die) { if (k(a, 'engine') && up(a.mine, 2) && up(a.foe, 2)) out.mine[2] += 12 * die(); if (a.turn >= MOON) for (const i of FOOT) { out.mine[i] *= 0.82; out.foe[i] *= 1.08; } },
  orders: (a, i, l) => (i === 2 && k(a, 'engine') && up(a.mine, 2) ? [order(2), ...l] : l),
  after(s, a, l, says) {
    if (own(l)) { if (rand(s) < 0.6) { put(a, 'engine', 0); says.unshift('Two men have cut the ropes of the great engine, and died there'); } else says.unshift('The men who went for the engine are found, and killed'); }
    if (a.turn === MOON - 1) { delete a.blind; says.push('The moon comes up behind you'); }
    if (a.turn === 5) { cheer(a.mine, 7); cheer(a.foe, -7); says.push('The Third Legion hails the sun, and they think that help has come'); }
  },
  worth: (a, l) => (own(l) ? 14 - a.turn * 2 : 0),
};
Field.OWN.cremona1 = {
  clash(a, l, out, die) { const o = own(l); if (o && up(a.foe, o.lane)) out.foe[o.lane] += 15 * die(); if (a.turn >= MOON) for (const i of FOOT) { out.foe[i] *= 0.82; out.mine[i] *= 1.08; } },
  orders: (a, i, l) => { const q = l.filter((o) => o.act !== 'ride'); return k(a, 'engine') && FOOT.includes(i) && up(a.foe, i) ? [order(i), ...q] : q; },
  after(s, a, l, says) {
    if (own(l) && rand(s) < 0.25) { put(a, 'engine', 0); says.push('Two men have cut the ropes of the great engine'); }
    if (a.turn === MOON - 1) says.push('The moon comes up in your eyes');
    if (a.turn === 5) { cheer(a.foe, 7); cheer(a.mine, -7); says.push('They cheer the rising sun, and your men think that help has come'); }
  },
};

// —— Immae ——
export const SPENT = 62;
Field.OWN.immae0 = {
  clash(a, l, out) {
    for (const i of [0, 4]) {
      if (!up(a.mine, i) || !up(a.foe, i)) continue; const his = a.plan[i]?.act, p = act(l, i);
      if (his === 'charge' && p === 'give') { out.tiredFoe[i] += 12; out.mine[i] *= 0.7; }
      if (his === 'rest') { out.tiredFoe[i] = -9; if (p === 'press') out.foe[i] *= 1.55; }
    }
  },
  plan(_s, a) { if (asThen(a)) for (const i of [0, 4]) if (up(a.foe, i)) { if (!up(a.mine, i)) plan(a, i, 'flank', i ? 3 : 1); else plan(a, i, a.foe[i].tired >= SPENT ? 'rest' : 'charge'); } },
  worth: (a, l) => [0, 4].reduce((n, i) => n + (act(l, i) === 'give' && a.plan[i]?.act === 'charge' ? 7 : 0), 0),
};
Field.OWN.immae1 = {
  clash(a, l, out) {
    for (const i of [0, 4]) {
      if (!up(a.mine, i)) continue; const his = a.plan[i]?.act, p = act(l, i);
      if (p === 'press') { out.tiredMine[i] += 10; if (up(a.foe, i) && (his === 'press' || his === 'stand')) out.foe[i] *= 1.4; }
    }
  },
  plan(_s, a) {
    if (asThen(a)) for (const i of [0, 4]) { if (!up(a.foe, i) || !up(a.mine, i)) continue; const t = a.mine[i].tired; plan(a, i, t >= SPENT ? 'charge' : a.foe[i].pos <= -3 ? 'stand' : k(a, `came${i}`) ? 'press' : 'feign'); }
  },
  after(_s, a, l, says) {
    let back = false;
    for (const i of [0, 4]) { if (!up(a.foe, i) || !up(a.mine, i)) continue; const p = act(l, i), rest = p === 'hold' || p === 'stand'; put(a, `came${i}`, rest && !k(a, `came${i}`) ? 1 : 0); if (rest && a.foe[i].pos < 0) { a.foe[i].pos++; back = true; } if (a.foe[i].pos <= -3 && p === 'press') says.push('Their horse has run far enough, and must stand'); }
    if (back) says.push('Their horse comes back to see why you have stopped');
  },
};

// —— the Milvian Bridge ——
const roomy = (l: readonly { up: boolean; pos: number }[]): boolean => FOOT.filter((i) => l[i].up).every((i) => l[i].pos >= 1);
/** the river is close behind until the foot has won a step in every place */
export const drowns = (a: Acies, mine: boolean): boolean => !roomy(mine ? a.mine : a.foe);
Field.OWN.milvius0 = {
  plan(s, a) { a.plan.forEach((p, i) => { if (p.act === 'rest' || p.act === 'feign') plan(a, i, p.act === 'feign' && a.man?.seen !== undefined ? 'press' : 'stand'); /* there is no room to give before a general advance: they strike back */ }); if (asThen(a) && a.turn <= 2) { const t = FOOT.filter((i) => up(a.foe, i)); if (t.length) plan(a, t[Math.floor(rand(s) * t.length)], 'press'); } },
  after(_s, a, _l, says) { if (a.over) return; const f = fallen(a, 'foe'); if (!f.length || !drowns(a, false)) return; for (const i of f) for (const j of [i - 1, i + 1]) if (up(a.foe, j)) a.foe[j].nerve = Math.max(1, a.foe[j].nerve - 20); says.push('They run for the bridge of boats, over their own men'); },
};
Field.OWN.milvius1 = {
  orders: (_a, _i, l) => l.filter((o) => o.act !== 'give'),
  after(_s, a, _l, says) {
    if (!k(a, 'room') && !drowns(a, true)) { put(a, 'room', 1); says.push('You have room, and the river is out of mind'); }
    const f = fallen(a, 'mine'); if (a.over || !f.length || k(a, 'room')) return;
    for (const i of f) for (const j of [i - 1, i + 1]) if (up(a.mine, j)) a.mine[j].nerve = Math.max(1, a.mine[j].nerve - 18); says.push('They run for the bridge of boats, and take others with them');
  },
  worth: (a, l) => (k(a, 'room') ? 0 : FOOT.reduce((n, i) => n + (up(a.mine, i) && a.mine[i].pos < 1 && act(l, i) === 'press' && !MOVES.includes(a.plan[i]?.act) ? 0.8 : 0), 0)),
};

// —— Lilybaeum ——
type Doing = readonly Wall.Move[];
const doing = (l: Doing, at: number, what: string): boolean => l.some((m) => m.at === at && m.act === what);
const POSTS = [0, 1, 2];
const nearest = (o: Obsidio): number => POSTS.filter((i) => o.posts[i].work).sort((x, y) => o.posts[y].work!.done / Wall.readyIn(o, o.posts[y].work!.kind) - o.posts[x].work!.done / Wall.readyIn(o, o.posts[x].work!.kind))[0] ?? -1;
const gale: Wall.OwnRule = {
  step(o, outs, ins, b, die) {
    if (!k(o, 'gale')) return;
    for (const i of POSTS) if (doing(ins, i, 'fire')) { const g = doing(outs, i, 'guard') ? 0.35 : 1; if (o.posts[i].work) Wall.hurt(o, i, 66 * g * die(), b); for (const j of [i - 1, i + 1]) if (o.posts[j]?.work) Wall.hurt(o, j, 42 * (doing(outs, j, 'guard') ? 0.35 : 1) * die(), b); }
  },
  plan(s, o) {
    if (!k(o, 'gale')) return; const w = nearest(o); if (w < 0 || (!asThen(o) && rand(s) < 0.5)) return;
    if (o.side === 'out') o.plan = [{ at: w, act: 'fire' }, o.plan.find((m) => !Wall.same(m, { at: w, act: 'fire' })) ?? { at: w, act: 'man' }];
    else if (rand(s) < 0.45) o.plan = [{ at: w, act: 'guard' }, o.plan.find((m) => m.at !== w || m.act === 'shoot') ?? { at: w, act: 'shoot' }];
  },
  after(s, o, _m, b) { put(o, 'gale', k(o, 'next')); put(o, 'next', k(o, 'gale') ? 0 : rand(s) < 0.45 ? 1 : 0); if (k(o, 'gale')) b.says.push('The gale blows from the town on to the works'); },
};
Wall.OWN.lilybaeum0 = gale; Wall.OWN.lilybaeum1 = gale;

// —— Syracuse ——
const isWork = (m: Wall.Move): boolean => m.act === 'ram' || m.act === 'tower' || m.act === 'mine';
Wall.OWN.syracusae0 = {
  step(o, outs, _ins, b, die) {
    if (o.turn === k(o, 'feast')) for (const i of POSTS) if (doing(outs, i, 'storm')) { const d = 11 * die(); o.posts[i].men -= d; b.posts[i] += Math.round(d); b.army *= 0.65; }
    const i = k(o, 'aim'); if (i < 0) return; const w = o.posts[i].work;
    if (w) Wall.hurt(o, i, 34 * (doing(outs, i, 'guard') ? 0.75 : 1) * (doing(outs, i, 'shoot') ? 0.7 : 1) * die(), b);
    if (doing(outs, i, 'storm')) { b.army += 10 * die(); o.out.heart -= 6; b.says.push('The great claw swings over the wall'); }
  },
  plan(s, o) {
    if (o.turn === k(o, 'feast')) { put(o, 'aim', -1); for (const p of o.posts) p.men = Math.round(p.men * 0.55); return; }
    const w = nearest(o); put(o, 'aimed', o.turn > 1 ? k(o, 'aim') : -1); put(o, 'aim', w >= 0 && rand(s) < 0.65 ? w : Math.floor(rand(s) * 3));
  },
  // Before the feast every work is a mark for the engines. Whoever kept his men whole until that night won twenty in a hundred more than he had been told (R751), for the
  // staff that makes the odds did not know it: now it does, and the night is worth a little less.
  worth: (o, l) => (o.turn >= k(o, 'feast') ? 0 : l.reduce((n, m) => n + (isWork(m) || m.act === 'storm' ? -12 : m.act === 'ring' ? 6 : 0), 0)),
  wants: (o, m) => (o.turn === k(o, 'feast') ? (m.act === 'storm' ? 20 : 0) : o.turn < k(o, 'feast') && isWork(m) ? -5 : 0),
  after(_s, o, _m, b) { if (o.turn === k(o, 'feast') && !o.over) { for (const p of o.posts) p.men = Math.round(p.men / 0.68); b.says.push('The feast is over, and the wall is manned again'); } if (o.turn === k(o, 'feast') - 1) b.says.push('Tonight they keep the feast of Artemis, and drink'); },
};
Wall.OWN.syracusae1 = {
  step(o, outs, ins, b, die) {
    for (const i of POSTS) if (doing(ins, i, 'own')) { if (o.posts[i].work) Wall.hurt(o, i, 40 * (doing(outs, i, 'guard') ? 0.8 : 1) * die(), b); if (doing(outs, i, 'storm')) { b.army += 10 * die(); o.out.heart -= 7; } else b.army += 2; }
    if (o.turn === k(o, 'feast') && !doing(ins, -1, 'own')) for (const i of POSTS) { o.posts[i].men -= doing(outs, i, 'storm') ? 22 * die() : 5; b.posts[i] += doing(outs, i, 'storm') ? 22 : 5; }
    if (o.turn === k(o, 'feast') && doing(ins, -1, 'own')) o.in.heart -= 12;
  },
  moves: (o, at, side, l) => { if (side !== 'in') return l; const q = l.filter((m) => m.act !== 'treat'); return [...(k(o, `spun${at}`) === o.turn - 1 && o.turn > 1 ? [] : [{ at, act: 'own' as const }]), ...(o.turn === k(o, 'feast') ? [{ at: -1, act: 'own' as const }] : []), ...q]; },
  plan(s, o) { if (o.turn === k(o, 'feast') && (asThen(o) || rand(s) < 0.35)) { const t = POSTS.slice().sort((x, y) => o.posts[x].men - o.posts[y].men)[0]; o.plan = [{ at: t, act: 'storm' }, rand(s) < 0.5 ? { at: t, act: 'shoot' } : { at: (t + 1) % 3, act: 'storm' }]; } },
  wants: (o, m) => (m.act !== 'own' ? 0 : m.at < 0 ? 10 : o.mind?.sign[m.at] === 'ladders' ? 8 : o.posts[m.at].work ? 6.2 + o.posts[m.at].work!.done * 0.3 : 0.5),
  after(_s, o, m, b) { for (const x of m) if (x.act === 'own') { if (x.at >= 0) { put(o, `spun${x.at}`, o.turn); b.says.push('The engines of Archimedes throw'); } else b.says.push('There is no feast, and they grumble'); } if (o.turn === k(o, 'feast') - 1) b.says.push('Tonight is the feast of Artemis'); },
};

// —— Alesia ——
/** the lines are deep and the hosts are great: a day at Alesia costs either side less than a day at a town wall */
const slower = (o: Obsidio, b: Wall.Beat, wall: number, field: number): void => { for (const i of POSTS) if (b.posts[i] > 0) { o.posts[i].men += b.posts[i] * wall; b.posts[i] = Math.round(b.posts[i] * (1 - wall)); } o.out.heart += b.army * field * 0.75; b.army *= 1 - field; };
Wall.OWN.alesia0 = {
  step(o, outs, ins, b, die) {
    slower(o, b, 0.45, 0.6);
    const v = k(o, 'town'), t = k(o, 'men') / 100;
    if (v >= 0) { const met = doing(ins, v, 'man') || doing(ins, v, 'sally'), d = (doing(outs, v, 'storm') ? 17 : 11) * t * (met ? 0.5 : 1) * die(); o.posts[v].men -= d; b.posts[v] += Math.round(d); }
    const i = ins.find((m) => m.act === 'own')?.at; if (i !== undefined) { const go = doing(outs, i, 'storm'); b.army += (go ? 16 : 4) * die(); o.out.heart -= go ? 20 : 3; if (go) { const d = b.posts[i] * 0.6; o.posts[i].men += d; b.posts[i] -= Math.round(d); /* who has horse at his back climbs no wall: it was sent as Caesar sent it, and the wall fell in the same round (R765) */ b.says.unshift(`The horse comes down behind them, at ${Wall.nameOf(o, i)}`); } }
  },
  moves: (o, at, side, l) => (side === 'out' ? l : [...(k(o, 'horse') && o.turn >= 3 ? [{ at, act: 'own' as const }] : []), ...l.filter((m) => m.act === 'man' || m.act === 'sally' || m.act === 'mend')]),
  plan(s, o) {
    const weak = POSTS.slice().sort((x, y) => o.posts[x].men + o.posts[x].wall * 0.4 - o.posts[y].men - o.posts[y].wall * 0.4)[0], v = o.turn < 2 ? -1 : rand(s) < 0.6 ? weak : Math.floor(rand(s) * 3); put(o, 'town', v);
    const at = v >= 0 && rand(s) < (asThen(o) ? 0.55 : 0.2) ? v : asThen(o) || rand(s) < 0.4 ? weak : Math.floor(rand(s) * 3); o.plan = [{ at, act: 'storm' }, rand(s) < 0.45 ? { at, act: 'shoot' } : { at: (at + 1 + Math.floor(rand(s) * 2)) % 3, act: 'storm' }];
  },
  after(_s, o, m, b) { const v = k(o, 'town'); if (m.some((x) => x.act === 'own')) put(o, 'horse', 0); if (v >= 0) put(o, 'men', Math.max(20, k(o, 'men') - 9)); if (o.turn === 1) b.says.push('Vercingetorix comes out of the town behind you'); },
  worth: (o, m) => (m.some((x) => x.act === 'own') ? -16 * (1 - o.turn / o.of) : 0),
  wants: (o, m) => (m.act !== 'own' ? 0 : o.mind?.sign[m.at] === 'ladders' ? 9.2 - o.posts[m.at].men / 60 : o.turn >= o.of ? 5 : -9),
};
Wall.OWN.alesia1 = {
  step(o, outs, ins, b, die) {
    slower(o, b, 0.2, 0.45);
    for (const m of outs) if (m.act === 'storm') o.posts[m.at].wall = Math.max(0, o.posts[m.at].wall - 13); // hooks at the breastwork
    const i = outs.find((m) => m.act === 'own')?.at; if (i === undefined) for (const j of POSTS) if (b.posts[j] > 0) { const d = b.posts[j] * 0.45; o.posts[j].men += d; b.posts[j] -= Math.round(d); } // all his men can stand on the one side
    if (i !== undefined) { const d = (doing(outs, i, 'storm') ? 38 : 14) * k(o, 'men') / 100 * (doing(ins, i, 'man') ? 0.75 : 1) * die(); o.posts[i].men -= d; b.posts[i] += Math.round(d); }
    const r = k(o, 'riders'); if (r >= 0 && doing(outs, r, 'storm')) { b.army += 18 * die(); o.out.heart -= 16; b.says.unshift('Caesar\'s horse comes down on your backs'); }
  },
  moves: (o, at, side, l) => (side === 'in' ? l.filter((m) => m.act === 'man' || m.act === 'sally' || m.act === 'mend') : [...(k(o, 'men') > 15 ? [{ at, act: 'own' as const }] : []), ...l.filter((m) => m.act === 'storm' || m.act === 'shoot')]),
  plan(s, o) { put(o, 'riders', o.turn >= 4 && rand(s) < 0.6 ? (POSTS.includes(k(o, 'last')) && rand(s) < 0.7 ? k(o, 'last') : Math.floor(rand(s) * 3)) : -1); },
  after(_s, o, m, b) { const t = m.find((x) => x.act === 'storm'); if (t) put(o, 'last', t.at); const c = m.some((x) => x.act === 'own'); put(o, 'men', Math.max(0, k(o, 'men') - (c ? 17 : 4))); if (c) b.says.push('The town comes out, and fills in the trench'); },
  wants: (o, m) => { const weak = POSTS.slice().sort((x, y) => o.posts[x].men / Wall.access(o, x) - o.posts[y].men / Wall.access(o, y))[0]; return m.at !== weak ? 0 : m.act === 'own' ? 8 : m.act === 'storm' ? 9 : 0; },
  worth: (_o, m) => (m.some((x) => x.act === 'own') && m.some((x) => x.act === 'storm') ? 3 : m.some((x) => x.act === 'own') ? -8 : 0),
};

// —— Mylae and Actium ——
Sea.OWN.mylae0 = {
  // men who learnt to row on benches on the shore: they are no match at the ram, and they are soldiers once they are across
  clash(n, l, out) { for (const o of l) { if (o.act === 'ram' || o.act === 'round') { const t = o.to ?? o.lane; out.hull[1][t] *= 0.5; } if (o.act === 'shear') out.oars[1][o.lane] *= 0.6; if (o.act === 'board' || n.locked[o.lane]) out.men[1][o.lane] *= 1.4; } },
  plan(_s, n) { if (asThen(n) && n.turn === 1) n.plan = [{ lane: 1, act: 'ram' }, { lane: 3, act: 'ram' }]; },
};
Sea.OWN.mylae1 = { clash(n, l, out, die) { for (const o of l) if (o.act === 'round' && o.to !== undefined && n.foe[o.to]?.up) out.hull[1][o.to] += 7 * die(); } };
export const NOON = 5;
Sea.OWN.actium0 = {
  signals: (n, i, l) => (i === 2 && k(n, 'queen') === 1 && n.turn >= NOON - 1 && n.mine[2].up ? [{ lane: 2, act: 'own' }, ...l] : l),
  after(_s, n, l, says) {
    if (n.turn >= NOON - 1) n.next = 'theirs';
    if (n.over) return;
    if (n.turn === NOON - 2 && k(n, 'queen') === 1) says.unshift('Cleopatra has her sails aboard, and waits behind their middle'); // nobody takes sails into a fight who means to stay in it (R765)
    if (l.some((o) => o.act === 'own')) { put(n, 'queen', 2); const f = n.foe.map((_b, i) => i).filter((i) => n.foe[i].up).sort((x, y) => n.foe[y].hull - n.foe[x].hull)[0]; if (f !== undefined && Sea.alive(n.foe) > 1) { n.foe[f].up = false; n.locked[f] = false; } for (const b of n.foe) b.men = Math.max(12, b.men - 12); says.unshift('Cleopatra goes through under sail, and Antony after her'); if (Sea.alive(n.foe) <= 2) { n.over = 'won'; n.how = 'broke'; } } else if (n.turn === NOON + 1 && k(n, 'queen') === 1) { put(n, 'queen', 3); const f = n.foe.map((_b, i) => i).filter((i) => n.foe[i].up).sort((x, y) => n.foe[x].hull - n.foe[y].hull)[0]; if (f !== undefined) { const b = n.foe[f]; b.hull = Math.min(110, b.hull + 34); b.men = Math.min(110, b.men + 34); b.oars = 100; } says.unshift('The way is shut, and Cleopatra\'s ships join the fight'); }
  },
  worth: (n, l) => (l.some((o) => o.act === 'own') ? 34 : 0) * (n.turn >= 0 ? 1 : 0), wants: () => 12,
};
export const canSail = (n: Navalia): boolean => n.turn >= NOON && n.foe.filter((b) => !b.up).length >= 2 && Sea.alive(n.mine) >= 2;
Sea.OWN.actium1 = {
  signals: (n, i, l) => (canSail(n) && n.mine[i].up ? [{ lane: i, act: 'own' }, ...l] : l),
  // he came out to get away, and not to hold the water: a day that ends in the gulf is lost
  after(_s, n, l, says) { if (n.turn >= NOON - 1) n.next = 'ours'; if (n.over === 'won' && n.how === 'dusk') n.over = 'lost'; if (l.some((o) => o.act === 'own') && !(n.over === 'lost')) { n.over = 'won'; n.how = 'dusk'; says.unshift('The sails go up, and the fleet runs south before the wind'); } },
  worth: (_n, l) => (l.some((o) => o.act === 'own') ? 500 : 0), wants: () => 99,
};

// —— setting it up ——
const HARD: Record<Level, number> = { easy: 0.88, even: 1, hard: 1.12 }, SHIFT: Record<Level, number> = { easy: 0.8, even: 0, hard: -0.8 };
const logit = (p: number): number => Math.log(p / (1 - p));
const from = (x: number): number => 1 / (1 + Math.exp(-x));
/** The staff's odds for a side, before it begins. */
export const oddsOf = (x: Battle, me: Who, level: Level): number => clamp(from(logit(x.odds[me]) + SHIFT[level]), 0.05, 0.95);
/** What the man on the other side did then, as a plan (engine/mens.ts), and who he was. */
export const DID: Record<string, [Temper, string, number?]> = {
  mylae0: ['bold', 'ram'], mylae1: ['careful', 'decks'], lilybaeum0: ['bold', 'burn'], lilybaeum1: ['stubborn', 'towers'], cannae0: ['cunning', 'envelop'], cannae1: ['bold', 'through', 2], syracusae0: ['careful', 'fast'], syracusae1: ['bold', 'night'],
  metaurus0: ['stubborn', 'heavy', 0], metaurus1: ['bold', 'wings'], zama0: ['cunning', 'hidden', 2], zama1: ['careful', 'horse'], cynoscephalae0: ['stubborn', 'heavy', 0], cynoscephalae1: ['careful', 'hidden', 1], aquae0: ['bold', 'rush'], aquae1: ['careful', 'wait'],
  carrhae0: ['cunning', 'shoot'], carrhae1: ['stubborn', 'wait'], alesia0: ['bold', 'false'], alesia1: ['bold', 'fast'], pharsalus0: ['careful', 'horse'], pharsalus1: ['cunning', 'hidden', 3], actium0: ['stubborn', 'knot'], actium1: ['careful', 'round'],
  teutoburg0: ['cunning', 'flight'], teutoburg1: ['careful', 'wait'], cremona0: ['stubborn', 'through', 2], cremona1: ['bold', 'through', 2], immae0: ['bold', 'horse'], immae1: ['cunning', 'flight', 2], bedriacum0: ['stubborn', 'heavy', 1], bedriacum1: ['bold', 'wings'], milvius0: ['stubborn', 'wait'], milvius1: ['bold', 'horse'],
};
const WITS: Record<Level, Wits> = { easy: { w: 0.25, lie: -0.05 }, even: { w: 0.6, lie: 0.04 }, hard: { w: 1.6, lie: 0.3 } };
const MARKS: Record<string, Record<string, number>> = {
  zama1: { herd: 3 }, cynoscephalae0: { raw2: 2, raw3: 3 }, cynoscephalae1: { raw1: 1, raw2: 1 }, carrhae0: { camels: 1 }, carrhae1: { arrows: 4, camels: 2 }, pharsalus1: { cohorts: 2 }, cremona0: { engine: 1 }, cremona1: { engine: 1 },
  teutoburg1: { hid0: 1, hid1: 1, hid2: 1, hid3: 1, hid4: 1 }, lilybaeum0: { gale: 0, next: 0 }, lilybaeum1: { gale: 0, next: 1 }, syracusae0: { aim: 1, feast: 6 }, syracusae1: { feast: 5 }, alesia0: { town: -1, men: 100, horse: 1 }, alesia1: { men: 100, riders: -1, last: -1 }, actium0: { queen: 1 },
};
/** One battle, ready to be fought. `edge` is for the scripts that measure it. */
/** The edges were found with the fair general, and it is fought by a man (augur.ts, HEAD): so much less good is the enemy for that. */
const MAN: Record<Battle['kind'], number> = { field: 0.905, siege: 0.85, sea: 0.86 };
export function newGreat(id: BattleId, me: Who, level: Level, seed: number, edge?: number): Great {
  const x = battleOf(id)!, us = x.hosts[me], he = x.hosts[other(me)], rule = `${id}${me}`, q = (edge ?? x.edge[me]) * HARD[level] * MAN[x.kind] ** (level === 'hard' ? 0.75 : 1), eye = level !== 'hard', mark = { ...(MARKS[rule] ?? {}) };
  const g: Great = { v: 1, id, me, level, seed, rng: (seed * 2654435761 + 97) >>> 0, p: oddsOf(x, me, level), t0: 0.5, health: 100 }, s = dice(g), then = rand(s) < 0.5, did = DID[rule], wits: Wits = { ...WITS[level], t: did[0], ...(then ? { plan: did[1], ...(did[2] !== undefined ? { at: did[2] } : {}) } : {}) };
  mark.hist = then ? 1 : 0;
  // on the other days he does something else: what he did then is the last thing that he would think of
  const other1 = <T extends { mind?: Mind }>(b: T, again: () => void): void => { for (let i = 0; i < 6 && !then && b.mind!.plan === did[1]; i++) again(); };
  if (x.kind === 'field') {
    const lands = x.lands && (id === 'aquae' && me ? undefined : me ? [...x.lands].reverse() : x.lands), wing = (l: Host['line'], i: number) => l[i];
    const a = Field.newAcies(s, { p: 0.5, style: he.style, ground: x.ground, lands: lands ?? ['open', 'open', 'open', 'open', 'open'], eye, voice: us.voice ?? 12, who: us.line.map((l) => l.who) });
    a.mine.forEach((b, i) => { const l = us.line[i]; b.q *= l.q; if (l.horse) b.horse = true; else delete b.horse; });
    a.foe.forEach((b, i) => { const l = wing(he.line, 4 - i); b.q *= l.q * q; if (l.horse) b.horse = true; else delete b.horse; if (l.who) b.who = l.who; });
    a.rule = rule; a.mark = mark; a.names = us.line.map((l) => l.long);
    if (id === 'cannae') { (me ? a.mine : a.foe)[2].pos = 1; if (me) a.sweep = true; /* Hasdrubal rode round behind them */ }
    if (id === 'metaurus' && me === 1) a.tusks = 1;
    if (id === 'cynoscephalae' && me === 0) a.tusks = 1;
    if (id === 'carrhae') { if (me === 0) { a.hard = true; a.reserve = true; } a.foeReserve = me === 1; if (me === 1) a.reserve = false; }
    if (id === 'teutoburg') { a.reserve = false; a.foeReserve = false; a.wet = true; a.of = 8; }
    if (id === 'cremona') a.blind = true;
    if (id === 'milvius') { a.reserve = false; a.foeReserve = false; }
    if (id === 'immae' && me === 1) a.volleys = 2;
    if (rule === 'zama0') a.beasts = true; if (a.shots) delete a.shots; dawnField(s, a, wits); other1(a, () => { dawnField(s, a, wits); }); if (rule === 'zama0') a.mind!.wide = true; Field.planFoe(s, a); if (level === 'easy') a.own = Field.OWN_SENSE; g.a = a; g.t0 = Field.tide(a);
  } else if (x.kind === 'siege') {
    const side: Wall.Side = id === 'lilybaeum' || id === 'syracusae' ? (me === 0 ? 'out' : 'in') : me === 0 ? 'in' : 'out';
    const o = Wall.newObsidio(s, { p: 0.5, side, way: he.wall ?? 'romans', site: id === 'alesia' ? 'plain' : 'harbour', food: id === 'alesia' ? 14 : id === 'lilybaeum' ? 9 : 8, of: id === 'alesia' ? 8 : 10, eye, voice: us.voice ?? 12, });
    (side === 'out' ? o.in : o.out).q *= q; if (id === 'alesia') { o.posts[1].wall = 58; o.names = us.line.map((l) => l.long); }
    o.rule = rule; o.mark = mark; if (id === 'syracusae') o.mark.feast = 5 + Math.floor(rand(s) * 2);
    dawnWall(s, o, wits); other1(o, () => { dawnWall(s, o, wits); }); Wall.planFoe(s, o); g.b = o; g.t0 = Wall.tide(o);
  } else {
    const n = Sea.newNavalia(s, { p: 0.5, way: he.sea ?? 'rowers', shallows: false, eye, ...(id === 'mylae' ? (me ? { foeCrow: true, pots: 0, foePots: 0 } : { crow: true, pots: 0, foePots: 0 }) : {}), ...(us.sea === 'tall' ? { mine: ['heavy', 'heavy', 'heavy', 'heavy', 'heavy'] as Sea.Kind[], pots: 1 } : us.sea === 'raiders' ? { mine: ['light', 'light', 'light', 'light', 'light'] as Sea.Kind[], pots: 3 } : {}) });
    for (const b of n.foe) b.q *= q; if (id === 'actium' && me === 0) n.foeReserve = false; if (id === 'actium') n.wind = n.next = 'still';
    n.rule = rule; n.mark = mark; dawnSea(s, n, wits); other1(n, () => { dawnSea(s, n, wits); }); Sea.planFoe(s, n); g.n = n; g.t0 = Sea.tide(n);
  }
  return g;
}

// —— while it is fought ——
export const partOf = (g: Great): Acies | Obsidio | Navalia => (g.a ?? g.b ?? g.n)!;
export const overOf = (g: Great): 'won' | 'lost' | undefined => (g.settled ? (g.settled.won ? 'won' : 'lost') : partOf(g).over);
export const tideOf = (g: Great): number => (g.a ? Field.tide(g.a) : g.b ? Wall.tide(g.b) : Sea.tide(g.n!));
/** Ground that is given to draw them in is not ground that is lost: the staff at Cannae see what Hannibal is about (R765). */
const HOLLOW = 0.45;
/** What the staff would give for it now: these are the odds that settling it rolls. */
export function chanceOf(g: Great): number { if (g.b || g.n) return wallOrWater(g); if (g.a?.rule === 'teutoburg0') return onTheRoad(g); const x = partOf(g), d = (x.turn - 1) / x.of; return clamp(from((g.a?.rule === 'cannae1' ? HOLLOW * hollow(g.a) * (1 - d) : 0) + logit(g.p) * (1 - d) + (logit(tideOf(g)) - logit(g.t0) * (1 - d)) * (2 + 6 * d) * TELLING[battleOf(g.id)!.kind]), 0.02, 0.98); }
/** Nothing wins in the forest but three bodies out of the wood, and nothing else is weighed (R833): how many stages the three nearest have before them against the marches that are left,
 *  what they are still worth, and whether there is a body to spare. The men on the field said "as good as won" with nobody out and the last turn begun. Measured on 1,500 such days. */
function onTheRoad(g: Great): number {
  const a = g.a!; if (a.over) return a.over === 'won' ? 1 : 0; if (a.turn < 2) return g.p;
  const l = a.mine.filter((b, i) => b.up && !isOut(a, i)).sort((x, y) => x.pos - y.pos), need = 3 - out3(a), go = l.slice(0, need), ways = go.reduce((n, b) => n + ROAD + b.pos, 0) / ((a.of - a.turn + 1) * 2);
  if (go.length < need || ways > 1) return 0.02;
  const fit = go.reduce((n, b) => n + Math.min(b.nerve, b.str), 0) / need / 100;
  return clamp(from(logit(g.p) + 8.5 * (9 / 16 - ways) + 1.5 * (fit - 0.75) + 0.9 * (Math.min(2, l.length - need) - 2)), 0.02, 0.98);
}
/** At a wall and at sea the staff fight it out in their heads from where it stands, as they do in a war (augur.ts, rules.ts chanceNow), and set that beside what the same
 *  men would have said at dawn. The mere count of men and hulls was no guide (R747): whoever threw all his fire at Actium, or shot at Syracuse until the wall was thin, and
 *  then left the rest to the staff, won twenty in a hundred more than he had been told. */
let atDawn: { key: string; p: number } | undefined;
function wallOrWater(g: Great): number {
  const kind = g.b ? 'siege' as const : 'sea' as const, x = (g.b ?? g.n)!, key = [g.id, g.me, g.level, g.seed].join(); if (x.over) return x.over === 'won' ? 1 : 0; if (x.turn < 2) return g.p;
  if (atDawn?.key !== key) { const y = newGreat(g.id, g.me, g.level, g.seed); atDawn = { key, p: foretold(kind, (y.b ?? y.n)!, 150) }; }
  const d = Math.min(1, Math.max((x.turn - 1) / (x.of - (g.b?.side === 'out' ? 1 : 0)), 2 * lossNow(g).mine /* rules.ts chanceNow (R752) */)), k = 0.45 + 0.55 * d, was = logit(g.p); return clamp(from(k * logit(foretold(kind, x)) + (1 - k) * was - k * (1 - d) * (logit(atDawn.p) - was)), 0.02, 0.98);
}
/** how much the state of a day says of its end: a wall or a fleet can be turned later than a line on a field (measured: tests/r743.test.ts) */
const TELLING: Record<Battle['kind'], number> = { field: 0.92, siege: 0.45, sea: 0.5 };
export const fieldTurn = (g: Great, l: Order[]): void => { if (g.id === 'carrhae' && g.me === 0) put(g.a!, 'chance', publius(g.a!)); Field.takeTurn(dice(g), g.a!, l); };
export const wallTurn = (g: Great, l: Wall.Move[]): void => { Wall.takeTurn(dice(g), g.b!, l); };
export const seaTurn = (g: Great, l: Sea.Signal[]): void => { Sea.takeTurn(dice(g), g.n!, l); };
/** the share of a side that is out of the line at the end */
const lossNow = (g: Great): { mine: number; foe: number } => { if (g.a) { const c = costOfField(g.a), one = (x: { mid: number; wing: number }) => (3 * x.mid + 2 * x.wing) / 5; return { mine: one(c.mine), foe: one(c.foe) }; } const l = g.b ? Wall.left(g.b) : Sea.left(g.n!); return { mine: 1 - l.mine, foe: 1 - l.foe }; };
/** as in a war (rules.ts, R771) */
export const dayDone = (g: Great): boolean => partOf(g).turn >= 3 && chanceOf(g) >= DONE;
export function settleGreat(g: Great): void {
  if (overOf(g)) return; const s = dice(g), p = chanceOf(g), done = dayDone(g), won = rand(s) < p || done, had = lossNow(g), x = battleOf(g.id)!, w = x.wear, he = other(g.me), of = (side: Who, win: boolean) => w[side] * (x.winner === side ? (win ? 1 : 1.7) : win ? 0.75 : 1) * (0.8 + rand(s) * 0.4);
  g.settled = { won, mine: clamp(Math.max(had.mine, of(g.me, won)), 0, 0.95), foe: clamp(Math.max(had.foe, of(he, !won)), 0, 0.95), ...(done ? { done: true as const } : {}) }; delete g.o;
}
/** Once in a battle on land he may go down into the line himself. */
export const canGoDown = (g: Great): boolean => !!g.a && !g.a.over && g.lane === undefined && !g.o && !g.a.busy && !(g.id === 'cremona' && g.me === 1);
/** at the Metaurus nobody can fight across the ravine */
export const canMeet = (g: Great, lane: number): boolean => !(g.id === 'metaurus' && lane === (g.me ? 0 : 4) && !k(g.a!, 'cross'));
const RANK: Record<string, string[]> = { romans: ['Titus', 'Vibius', 'Gnaeus', 'Rufus', 'Marcus', 'Quintus', 'Sextus'], punic: ['Gisco', 'Bostar', 'Adherbal', 'Hamilco', 'Carthalo'], tribes: ['Sigimar', 'Catumer', 'Boiorix', 'Lugius', 'Gaesorix'], pikes: ['Nikias', 'Dromon', 'Kleon', 'Asander', 'Alketas'], riders: ['Orodes', 'Sinnaces', 'Mithridates', 'Arsaces', 'Phraates'], mailed: ['Malku', 'Yarhai', 'Hairan', 'Taimu', 'Moqimu'] };
export function goDown(g: Great, lane: number): Ordo | undefined {
  const a = g.a; if (!a || !canGoDown(g) || !up(a.mine, lane) || !up(a.foe, lane) || !canMeet(g, lane)) return undefined;
  g.went = chanceOf(g); const s = dice(g), l = RANK[hostOf(g).look] ?? RANK.romans, i = Math.floor(rand(s) * l.length);
  g.lane = lane; a.busy = true; a.lead = lane; a.rode++;
  g.o = newOrdo(s, { sword: 0.58, pull: 0.5, lead: 0.5, health: g.health, tide: clamp((a.mine[lane].nerve - a.foe[lane].nerve) / 60, -1, 1), names: [...l.slice(i), ...l.slice(0, i)], aim: 'break', eyes: true });
  return g.o;
}
export function comeUp(g: Great): void {
  const o = g.o, a = g.a; if (!o?.over || !a || g.lane === undefined) return; const w = worth(o);
  // his blows are worth what they are in a war: one hour of them, with no thought in it, used to be worth twenty points of the day (R746)
  pay(a, g.lane, w.foe, w.mine); g.health = Math.max(0, g.health - o.hurt);
  // he is on his horse again behind the line: this turn has one order less, and the next has both. He used to be left down there, with no order at all and the word of it only half true (R746)
  a.lead = -1; if (o.over === 'dead') { g.health = 0; cheer(a.mine, -10); }
  delete g.o; if (o.over !== 'dead') { const now = chanceOf(g); hourOf(g, g.went, now); g.back = { n: g.told?.length ?? 0, line: backLine(w.foe, w.mine, g.went, now) }; } delete g.went;
}

// —— what it came to ——
/** as it was: the side that won, wins; better: at less than it cost him then; turned round: the side that lost, wins */
export type Medal = 'was' | 'better' | 'turned';
export interface Account { won: boolean; medal?: Medal; /** turns, out of how many */ turn: number; of: number; settled: boolean; /** the share of each side out of the line */ mine: number; foe: number; /** the same in men (or ships), where history has a number to measure by */ menMine?: number; menFoe?: number }
const round = (x: number): number => { const z = x < 100 ? 1 : x < 1000 ? 10 : x < 10_000 ? 100 : 1000; return Math.max(1, Math.round(x / z)) * z; };
export function accountOf(g: Great): Account {
  const x = battleOf(g.id)!, he = other(g.me), won = overOf(g) === 'won', l = g.settled ?? lossNow(g), at = partOf(g);
  // most of the dead of a lost day fell in the running: he who lost then and wins now is spared that, and he who won then and is beaten now is not
  const men = (side: Who, share: number): number | undefined => { const { lost, army } = x.hosts[side], beaten = (side === g.me) !== won, k = clamp(share / x.wear[side], 0.12, 2); return lost ? round(side === x.winner ? (beaten && army ? army * 0.24 * k : lost * k) : beaten ? lost * Math.min(k, 1.35) : lost * 0.22 * k) : undefined; }, mine = men(g.me, l.mine), foe = men(he, l.foe), hist = x.hosts[g.me].lost;
  const cheap = g.id === 'actium' ? k(g.n!, 'queen') !== 2 && !(g.settled && !g.settled.done) : hist && mine ? mine < hist : l.mine < x.wear[g.me] * 0.85;
  return { won, ...(won ? { medal: x.winner !== g.me ? 'turned' as const : cheap ? 'better' as const : 'was' as const } : {}), turn: at.turn, of: at.of, settled: !!g.settled && !g.settled.done, mine: l.mine, foe: l.foe, ...(mine ? { menMine: mine } : {}), ...(foe ? { menFoe: foe } : {}) };
}
export const count = (n: number): string => (n < 1000 ? String(n) : `${Math.floor(n / 1000)},${String(n % 1000).padStart(3, '0')}`);
const PART: [number, string][] = [[0.05, 'one man in twenty'], [0.1, 'one man in ten'], [0.15, 'one man in seven'], [0.2, 'one man in five'], [0.25, 'one man in four'], [0.34, 'one man in three']];
/** the dead: about a third of those who are out of the line at the end, the rest are hurt or have run */
const part = (out: number): string => PART.slice().sort((p, q) => Math.abs(p[0] - out * 0.35) - Math.abs(q[0] - out * 0.35))[0][1];
const FLEET: [number, string][] = [[0, 'no ships'], [0.05, 'about one ship in twenty'], [0.1, 'about one ship in ten'], [0.2, 'about one ship in five'], [0.33, 'about one ship in three'], [0.5, 'about half your ships'], [0.67, 'about two ships in three'], [0.8, 'about four ships in five'], [1, 'all your ships']];
/** at sea what is out of the line is sunk or taken */
const fleetPart = (out: number): string => FLEET.slice().sort((p, q) => Math.abs(p[0] - out) - Math.abs(q[0] - out))[0][1];
/** Three lines, each beside what it was: how fast, what it cost you, what it cost him. */
export function tellings(g: Great): string[] {
  const x = battleOf(g.id)!, a = accountOf(g), he = other(g.me), us = x.hosts[g.me], them = x.hosts[he], unit = x.unit === 'ships' ? ' ships' : '';
  return [
    a.settled ? 'The staff fought it for you.' : `Decided in ${a.turn} of ${a.of} ${x.kind === 'siege' ? 'rounds' : 'turns'}.`,
    a.menMine ? `In history: ${us.cost} Today you lost ${count(a.menMine)}${unit}.` : `${x.kind === 'sea' ? `You lost ${fleetPart(a.mine)}` : `About ${part(a.mine)} is dead`}. ${us.cost.replace(/^What it cost .+ is not known\.$/, 'What it cost then, nobody tells.')}`,
    a.menFoe ? `In history: ${them.cost} Today it is ${count(a.menFoe)}${unit}.` : '',
  ].filter(Boolean);
}

// —— kept ——
export const PUGNA = 'PUGNA1:';
export const packGreat = (g: Great): string => PUGNA + JSON.stringify(g);
export function unpackGreat(t: string): Great | undefined { try { if (!t.startsWith(PUGNA)) return undefined; const g = JSON.parse(t.slice(PUGNA.length)) as Great, x = BATTLES.find((y) => y.id === g.id); return g.v === 1 && x && typeof g.rng === 'number' && (x.kind === 'field' ? g.a : x.kind === 'siege' ? g.b : g.n) ? g : undefined; } catch { return undefined; } }
export interface Record1 { id: BattleId; me: Who; level: Level; medal: Medal; turn: number; share: number; /** the staff fought it, or the end of it */ staff?: true }
const MEDALS: Medal[] = ['was', 'better', 'turned'], LEVELS: Level[] = ['easy', 'even', 'hard'];
export const recordOf = (g: Great): Record1 | undefined => { const a = accountOf(g); return a.won && a.medal ? { id: g.id, me: g.me, level: g.level, medal: a.medal, turn: a.turn, share: Math.round(a.mine * 100) / 100, ...(a.settled ? { staff: true as const } : {}) } : undefined; };
/** The best of one side: the better medal, then the harder level, then the smaller cost. */
export const bestOf = (all: readonly Record1[], id: BattleId, me: Who): Record1 | undefined => all.filter((r) => r.id === id && r.me === me).sort((p, q) => MEDALS.indexOf(q.medal) - MEDALS.indexOf(p.medal) || Number(!!p.staff) - Number(!!q.staff) || LEVELS.indexOf(q.level) - LEVELS.indexOf(p.level) || p.share - q.share)[0];

/** A sound general fights it to the end, and one who does not look: for the scripts. `blind`: he fights it like any other battle, and knows nothing of the one thing. */
/** `wise` goes by the signs and by the ground, and does not know what the other means to do; `blind` fights it like any other battle; `seer` knows it all; `plain` gives the plain answer to every sign, as a man does. */
export function playGreat(g: Great, head: 'wise' | 'rash' | 'blind' | 'seer' | 'plain' = 'wise'): Great {
  const s = dice(g), any = <T extends { rule?: string }>(x: T): T => (head === 'blind' ? { ...x, rule: undefined } : x);
  for (let n = 0; n < 40 && !overOf(g); n++) {
    if (head === 'plain') { if (g.a) fieldTurn(g, plainOrders(g.a)); else if (g.b) wallTurn(g, plainMoves(g.b)); else seaTurn(g, plainSignals(g.n!)); }
    else if (g.a) fieldTurn(g, head === 'rash' ? Field.rashOrders(s, g.a) : head === 'seer' ? Field.wiseOrders(g.a) : soundOrders(any(g.a), { scouts: true }));
    else if (g.b) wallTurn(g, head === 'rash' ? Wall.rashMoves(s, g.b) : head === 'seer' ? Wall.wiseMoves(g.b) : soundMoves(any(g.b), { scouts: true })); else seaTurn(g, head === 'rash' ? Sea.rashSignals(s, g.n!) : head === 'seer' ? Sea.wiseSignals(g.n!) : soundSignals(any(g.n!), { scouts: true }));
  }
  return g;
}
export type { BattleId, Battle };
