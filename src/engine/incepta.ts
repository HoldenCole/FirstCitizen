// What a boy is working on (R891): two things of his own at a time (data/incepta.ts), each of five goes, one in a month, for action
// points. A go that fails is tried again next month. What he finished in a house is told last to those who come after him.
import { INCEPTA, type Go, type Inceptum } from '../data/incepta';
import * as fx from './effects';
import { TOGA_AGE } from './childState';
import { fill, give, hisStreet, nameOf } from './noti';
import { MOST_PUSH, PER, points, PUSH } from './puncta';
import { rand } from './rng';
import type { GameState } from './types';
import { age, log, player } from './util';
import type { Vicus, Work, Works } from './vicusState';

/** How many he has in hand at a time: two, or one when there would be nothing left to do before he is a man. Each is good for some six months. */
export const AT_ONCE = 2;
const inHand = (s: GameState, done: string[]): number => { const a = age(s, player(s)); return INCEPTA.filter((x) => x.ages[1] >= a && !done.includes(x.id)).length * 6 >= (TOGA_AGE - a) * 12 - 6 ? AT_ONCE : 1; };
const BY_ID = new Map(INCEPTA.map((x) => [x.id, x]));
const now = (s: GameState): number => s.year * 12 + s.month;
export const inceptumOf = (w: Work): Inceptum => BY_ID.get(w.id)!;
export const goOf = (w: Work): Go => inceptumOf(w).goes[Math.min(4, w.at)];
const fits = (s: GameState, v: Vicus, x: Inceptum): boolean => { const a = age(s, player(s)); return a >= x.ages[0] && a <= x.ages[1] && (!x.who || !!nameOf(s, v, x.who)) && !(x.id === 'swim' && (s.flags.gra_swim || s.flags.gra_n_swim)); }; // he learns it once (engine/gradus.ts)
/** New things for those that are finished or that he has grown out of before he began. Asked again in the same month, it does nothing. */
export function dealWorks(s: GameState): boolean {
  const v = hisStreet(s); if (!v?.noti) return false;
  const w: Works = (v.work ??= { now: [], done: [] }); if (w.key === now(s)) return false; w.key = now(s);
  w.now = w.now.filter((x) => BY_ID.has(x.id) && !x.over && (x.at > 0 || fits(s, v, inceptumOf(x))));
  const heard = (s.sflags.inceptaTold ?? '').split(' ');
  for (const most = inHand(s, w.done); w.now.length < most;) {
    const all = INCEPTA.filter((x) => fits(s, v, x) && !w.done.includes(x.id) && !w.now.some((y) => y.id === x.id)), fresh = all.filter((x) => !heard.includes(x.id)), from = fresh.length ? fresh : all;
    if (!from.length) break;
    w.now.push({ id: from[Math.floor(rand(s) * from.length)].id, at: 0 });
  }
  return true;
}
/** What a go takes, in days' work. */
export const goCost = (w: Work): number => inceptumOf(w).cost / PER;
export const goOdds = (s: GameState, g: Go): number | undefined => (g.p === undefined ? undefined : typeof g.p === 'number' ? Math.min(0.95, g.p + fx.pushed()) : fx.checkChance(s, g.p[0], g.p[1]));
export function goShut(s: GameState, w: Work): string | undefined {
  const c = goCost(w); return s.pending.length ? 'Something waits for your answer first.' : w.over ? 'It is done.' : w.when === now(s) ? 'That is enough for this month.' : s.player.actionsLeft < c ? `It takes ${points(c)} points, and you have ${points(s.player.actionsLeft)}.` : undefined;
}
/** He does the next thing that there is to do about it: `by` is how much more he puts into it. */
export function goAt(s: GameState, id: string, by = 0): Work | undefined {
  const v = hisStreet(s), w = v?.work?.now.find((x) => x.id === id); if (!v || !w || goShut(s, w)) return undefined;
  const d = inceptumOf(w), g = goOf(w); s.player.actionsLeft -= goCost(w); w.when = now(s); delete w.f; delete w.bad;
  const push = g.p === undefined ? 0 : Math.max(0, Math.min(by, MOST_PUSH, Math.floor(s.player.actionsLeft))); s.player.actionsLeft -= push;
  const p = fx.withPush(push * PUSH, () => goOdds(s, g)), ok = p === undefined || rand(s) < p; w.said = fill(s, v, ok ? g.then : g.bad ?? g.then);
  if (!ok) { w.bad = 1; return w; }
  if (++w.at < 5) return w;
  w.over = 1; v.work!.done.push(id); if (id === 'swim') s.flags.gra_swim = 1; s.sflags.inceptaTold = [...new Set([...(s.sflags.inceptaTold ?? '').split(' ').filter(Boolean), id])].join(' ');
  w.f = give(s, v, d.who, d.g, true); log(s, `${fill(s, v, d.name)}: done. ${w.said}${w.f.length ? ` ${w.f.join('; ')}.` : ''}`, 'good'); return w;
}
