// Players for the election that is played (engine/comitia.ts, R722): one who only watches, one who does anything, one who
// thinks with what the window shows. tests/r722.test.ts sets them against each other and against the old dice.
import { blacken, blackenBar, blackenChance, callNext, dayDue, dayOf, dayStands, errand, foremost, goRound, openDay, partsOf, runOut, stands, strike, stroke, strokes, type Stroke } from '../engine/comitia';
import { petitio, type Way } from '../engine/comitiaState';
import type { DayKind } from '../data/comitia';
import type { GameState } from '../engine/types';

export type Voter = (s: GameState, dice: () => number) => void;
export const watching: Voter = () => {};
type Do = { k: DayKind; at?: number; l: Stroke };
/** all he may do before the next call */
export function may(s: GameState): Do[] {
  const g = petitio(s)!, d = g.day!;
  return strokes(g, s).flatMap((k) => { const l = stroke(s, k), of = l.aim === 'part' ? partsOf(g).map((_x, i) => i) : l.aim === 'man' ? d.ids.map((_x, i) => i).slice(1, 8) : [undefined]; return of.map((at) => ({ k, at, l: stroke(s, k, at) })); }).filter((x) => !x.l.why);
}
export const anything: Voter = (s, dice) => { const m = may(s); if (m.length && dice() < 0.35) { const x = m[Math.floor(dice() * m.length)]; strike(s, x.k, x.at); } };
/** what a stroke is worth, in units of the vote */
export function worth(s: GameState, x: Do): number {
  const g = petitio(s)!, d = g.day!, by = dayStands(s), list = partsOf(g), curve = (v: number) => 1 / (1 + Math.exp(-v / 4.2)), left = d.order.slice(d.at);
  const part = (at: number, gain: number) => list[at].n * (curve(by[at] + gain) - curve(by[at])), all = (gain: number) => left.reduce((a, u) => a + part(u, gain), 0);
  const his = d.next && d.next.at === x.at ? list[x.at!].n * (curve(by[x.at!]) - curve(by[x.at!] - 7)) * (d.next.k === 'jeer' ? 1 : 0.5) : 0;
  switch (x.k) {
    case 'friends': return x.l.p * (part(x.at!, x.l.gain) + his);
    case 'silver': return x.l.p * part(x.at!, x.l.gain) + (1 - x.l.p) * part(x.at!, -x.l.gain);
    case 'word': return x.l.p * all(4) + (1 - x.l.p) * all(-2);
    case 'pact': return x.l.p * all(3);
    case 'dirt': return x.l.p * all(1.5);
    case 'nod': return x.l.p * all(6);
    default: { const n = list.reduce((a, p) => a + p.n, 0), behind = d.last ? n * 0.012 * (list[d.last.at].n / 2 - d.last.got[0]) / Math.max(1, list[d.last.at].n / 2) * 6 : 0; return x.l.p * behind; }
  }
}
export const thinking: Voter = (s) => {
  const g = petitio(s)!, d = g.day!, n = partsOf(g).reduce((a, p) => a + p.n, 0);
  const best = may(s).map((x) => ({ x, v: worth(s, x) })).sort((a, b) => b.v - a.v)[0];
  // the bar comes down as the day goes on, so that nothing is left over
  if (best && best.v > n * 0.032 * (1 - d.at / 11)) strike(s, best.x.k, best.x.at);
};
export const only = (k: DayKind): Voter => (s) => { const m = may(s).filter((x) => x.k === k).map((x) => ({ x, v: worth(s, x) })).sort((a, b) => b.v - a.v)[0]; if (m) strike(s, m.x.k, m.x.at); };
/** The whole day; true if he is in. */
export function playDay(s: GameState, who: Voter, dice: () => number): boolean {
  if (!openDay(s)) return false;
  for (let i = 0; i < 60 && !dayOf(s)!.over; i++) { for (let j = 0; j < 3; j++) { const was = dayOf(s)!.left; who(s, dice); if (dayOf(s)!.left === was) break; } callNext(s); }
  runOut(s);
  return dayOf(s)!.in.includes(s.playerId);
}
/** A month of the canvass: where the most can be turned for an action. */
export function canvass(s: GameState): void {
  for (let i = 0; i < 6 && s.player.actionsLeft > 0 && !dayDue(s); i++) {
    const g = petitio(s); if (!g) return;
    const by = stands(s), curve = (v: number) => 1 / (1 + Math.exp(-v / 4.2)), list = partsOf(g);
    const all = list.flatMap((p, at) => (['hand', 'purse', 'favour'] as Way[]).map((way) => { const e = errand(s, way, at), his = g.marks.some((m) => m.at === at) ? 5 : 0; return { way, at, e, v: e.why || (g.asm === 'centuries' && !at) ? -1 : e.p * p.n * (curve(by[at].by + e.gain) - curve(by[at].by - his)) }; })).sort((a, b) => b.v - a.v);
    const foe = foremost(s)[1];
    if (i === 1 && foe && !blackenBar(s, foe.id) && blackenChance(s) > 0.6 && !g.down[foe.id]) { blacken(s, foe.id); continue; }
    if (all[0].v <= 0 || !goRound(s, all[0].way, all[0].at)) return;
  }
}
