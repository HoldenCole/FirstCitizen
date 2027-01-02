// A working man's cases (R893): what comes to him in his calling that is not the same as last month. Thirty-two lives played by
// script showed that "Work at your calling" was one line of text and a few coins, and nothing ever happened at work. Now a case
// comes when he gives a month to it (not more than one in two months), and one about twice a year on its own. Each comes once in
// a life. The words are data/negotia.ts.
import { CASES, type WorkCase, type WorkPick } from '../data/negotia';
import { WORK } from './actions';
import { COURSES } from '../data/schools';
import { CALLINGS } from '../data/trades';
import { schooling, workEdge } from './professioState';
import { studied } from './education';
import { callingRank, practising } from './commerce';
import { absMonth } from './courts';
import { isCaptive } from './captiveState';
import * as fx from './effects';
import { EVENTS } from './events';
import { lot } from './origoState';
import { told, type Pick } from './scenae';
import { clamp } from './rng';
import type { GameState } from './types';
import { player, stat } from './util';

/** Months between two cases that he works for, and between two that come by themselves. */
export const BETWEEN = 2, UNBIDDEN = 7;
/** …and months before a son in his father's calling meets what his father met (workT_<scene>, the house's own, R897). */
const HOUSE = 300;
/** A month of his own pay, as the cases count it: an owner of land has no wage, so his is his standing in the work. */
export function wage(s: GameState): number {
  const cl = s.player.calling; if (!cl) return 0;
  const c = CALLINGS[cl.id], r = callingRank(cl.xp);
  return cl.id === 'agricola' ? 80 * (r + 1) : Math.max(40, Math.round(c.pay[r] * (0.5 + stat(player(s), c.stat) / 30) * (1 + schooling(s, cl.id))));
}
const practises = (s: GameState): boolean => { const pc = player(s); return !!s.player.calling && pc.alive && !pc.exiled && s.player.inRome && !s.player.soldier && !isCaptive(s) && practising(s) === 'self'; };
const coin = (x: number): number => Math.round(x / 5) * 5;
const exp = (n?: number): string | undefined => (n ? `experience +${n}` : undefined);
function picks(s: GameState, w: WorkCase): Pick[] {
  const a = wage(s);
  return w.opts.map((o: WorkPick) => ({
    say: o.say, then: o.then, ...(o.need && !studied(s, o.need) ? { shut: `You have not studied ${COURSES[o.need].name}.` } : {}), g: { ...(o.pay ? { money: coin(o.pay * a) } : {}), ...o.g }, also: exp(o.xp),
    ...(o.k ? { p: clamp(fx.checkChance(s, o.k, o.d ?? 6) + workEdge(s), 0.1, 0.95), bad: o.bad ?? '', bg: { ...(o.bpay ? { money: coin(o.bpay * a) } : {}), ...o.bg }, alsoBad: exp(o.bxp) } : {}),
  }));
}
for (const [calling, list] of Object.entries(CASES)) for (const w of list) {
  const id = `neg_${calling}_${w.id}`;
  EVENTS[id] = told({ id, image: w.image, title: () => w.title, valid: (s) => s.player.calling?.id === calling }, {
    beat: (s) => ({ text: w.text, opts: picks(s, w) }), acts: 1,
    then: (s, _c, i, _x, out, ok) => {
      const o = w.opts[i], n = ok ? o.xp : o.bxp, cl = s.player.calling;
      if (!n || !cl) return out;
      const was = callingRank(cl.xp); cl.xp += n;
      const now = callingRank(cl.xp);
      return `${out}${/\n\n/.test(out) ? ' ' : '\n\n'}Experience +${n}.${now > was ? ` You rise in your calling: ${CALLINGS[cl.id].ranks[now].toLowerCase()}.` : ''}`;
    },
  });
}
/** The next case of his calling that he has not had, in an order of this life's own. */
function next(s: GameState): string | undefined {
  const c = s.player.calling!.id;
  return (CASES[c] ?? []).map((w) => `neg_${c}_${w.id}`).filter((id) => s.flags[`${id}`] === undefined && s.stats.monthsPlayed - (s.flags[`workT_${id}`] ?? -HOUSE) >= HOUSE).sort((a, b) => lot(s.seed, a) - lot(s.seed, b))[0];
}
function bring(s: GameState): boolean {
  const id = next(s); if (!id) return false;
  s.flags[id] = absMonth(s); s.flags[`workT_${id}`] = s.stats.monthsPlayed; s.flags.neg_at = absMonth(s);
  s.pending.push({ eventId: id, ctx: {} });
  return true;
}
/** He has given the month to it, and something comes of it. */
export function atWork(s: GameState): void {
  if (practises(s) && !s.pending.length && absMonth(s) - (s.flags.neg_at ?? -1e9) >= BETWEEN) bring(s);
}
/** Once or twice a year something comes by itself, to a man who works for his bread. */
export function negotiaMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || !practises(s)) return;
  const at = absMonth(s);
  if (s.flags.neg_at === undefined) { s.flags.neg_at = at - UNBIDDEN + 2; return; }
  if (at - s.flags.neg_at >= UNBIDDEN + (lot(s.seed, `neg${s.flags.neg_at}`) % 4)) bring(s);
}
WORK.case = atWork;
