// Fighting with wooden swords (R892): the thing that a boy does when he means to be a soldier. Twelve men stand in a row, from
// the baker's boy to the man whom nobody has beaten, and he takes them one at a time, once in a month. Each bout is played:
// the other shows what he is about to do, and sometimes he lies. A strike beats a feint, a feint beats a shield, and a shield
// beats a strike. Each man beaten makes him better with a real sword for the rest of his life (engine/manus.ts edge), and every
// second one is a point of Martial. What he loses he learns from: he reads the same man better the next time.
import { GROWN, RIVALS, STROKES, type Rival, type Stroke } from '../data/palus';
import { ACTIONS } from './actions';
import * as fx from './effects';
import { RUNG } from './manus';
import { chance, clamp, pick, rand } from './rng';
import type { GameState } from './types';
import { age, log, player, stat } from './util';

export interface Bout { /** marks: his own, and the other's */ me: number; him: number; round: number; means: Stroke; sign: Stroke; last?: [Stroke, Stroke]; said?: string; /** he has thrown himself into it once */ all?: 1; over?: 'won' | 'lost'; came?: string }
export interface Palus { /** how many he has beaten */ n: number; /** how often this one has beaten him */ lost: number; /** the month of the last bout */ at?: number; game?: Bout }

const BEATS: Record<Stroke, Stroke> = { strike: 'feint', feint: 'guard', guard: 'strike' };
export const beats = (a: Stroke, b: Stroke): boolean => BEATS[a] === b;
/** What a bout takes: half a day's points for a boy, and one action for a man. */
export const boutCost = (s: GameState): number => (s.sflags.ward === s.playerId ? 0.5 : 1);
/** The man in that place of the row: another for a grown man than for a boy, and as good. */
export const rivalAt = (s: GameState, i: number): Rival | undefined => (RIVALS[i] && age(s, player(s)) >= 16 && GROWN[i] ? { ...RIVALS[i], ...GROWN[i] } : RIVALS[i]);
export const rivalNow = (s: GameState): Rival | undefined => rivalAt(s, s.player.palus?.n ?? 0);
export const atPalus = (s: GameState): Bout | undefined => (s.pending.length ? undefined : s.player.palus?.game);
/** Why he may not fight now, or nothing. */
export function boutShut(s: GameState): string | undefined {
  const r = rivalNow(s), pc = player(s), a = age(s, pc);
  if (!r) return 'There is nobody left to beat.';
  if (a < r.from) return `He will not fight you before you are ${r.from}.`;
  if (s.player.palus?.at === s.stats.monthsPlayed) return 'You have had your bout this month.';
  if (pc.health < 30) return 'You are not well enough.';
  return s.player.actionsLeft < boutCost(s) ? 'You have no time left this month.' : undefined;
}
export const mayFight = (s: GameState): boolean => { const pc = player(s), a = age(s, pc); return pc.alive && pc.gender === 'm' && a >= 7 && a <= 45 && !pc.exiled && (s.player.inRome || !!s.player.soldier || !!s.player.aide); };
/** How often he means what he shows. */
export const truth = (s: GameState): number => { const r = rivalNow(s) ?? RIVALS[0]; return clamp(0.6 + stat(player(s), 'martial') * 0.012 - r.sly + (s.player.palus?.lost ?? 0) * 0.04, 0.45, 0.9); };
/** A man who is better with the sword than the other sometimes gets out of the way of a blow that had him. */
export const slip = (s: GameState): number => clamp((stat(player(s), 'martial') - (rivalNow(s)?.m ?? 5)) * 0.06, -0.35, 0.35);
function mean(s: GameState, g: Bout): void {
  const r = rivalNow(s)!, x = rand(s); g.means = x < r.habit[0] ? 'strike' : x < r.habit[0] + r.habit[1] ? 'feint' : 'guard';
  g.sign = rand(s) < truth(s) ? g.means : pick(s, STROKES.filter((k) => k !== g.means));
}
export function startBout(s: GameState, paid = false): boolean {
  if (!paid && boutShut(s) || !mayFight(s) || !rivalNow(s)) return false;
  const p = (s.player.palus ??= { n: 0, lost: 0 }); if (!paid) s.player.actionsLeft -= boutCost(s); p.at = s.stats.monthsPlayed;
  p.game = { me: 0, him: 0, round: 1, means: 'strike', sign: 'strike' }; mean(s, p.game); return true;
}
/** One exchange. `all`: he throws himself into it, once in a bout, and it counts for two whichever way it goes. */
export function cross(s: GameState, mine: Stroke, all = false): void {
  const p = s.player.palus, g = p?.game, r = rivalNow(s); if (!p || !g || g.over || !r) return;
  const big = all && !g.all ? 2 : 1, his = g.means, k = slip(s); if (big > 1) g.all = 1;
  let up = beats(mine, his), down = beats(his, mine), slid = '';
  if (down && k > 0 && chance(s, k)) { down = false; slid = 'It had you, and you were not there.'; } else if (up && k < 0 && chance(s, -k)) { up = false; slid = 'You had him, and he was not there.'; }
  if (up) g.me += big; if (down) g.him += big;
  g.last = [mine, his]; g.round++;
  g.said = slid || (up ? { strike: 'He was busy being clever, and you hit him.', feint: 'The shield goes up on the wrong side.', guard: 'It lands on the wicker, and you give it back.' }[mine] : down ? { strike: 'He had been waiting for that.', feint: 'You are in the middle of it when he hits you.', guard: 'He goes round it.' }[mine] : 'Wood on wood.');
  if (g.me < r.need && g.him < r.need) { mean(s, g); return; }
  const won = g.me >= r.need; g.over = won ? 'won' : 'lost';
  if (!won) { p.lost++; g.came = fx.join('He helps you up, which is worse. You have seen how he does it, and you will read him better the next time', fx.health(s, -2)); return; }
  p.n++; p.lost = 0;
  const got = [`+${Math.round(RUNG * 100)}% to everything that you try in a real fight, for life`];
  if (p.n % 2 === 0) got.push(fx.improve(s, 'martial')); else got.push(fx.stress(s, -4));
  if (r.n === 'the best of the recruits') got.push(fx.money(s, 60));
  if (p.n === 6 || p.n === RIVALS.length) got.push(fx.popularity(s, p.n === 6 ? 4 : 8), fx.dignitas(s, p.n === 6 ? 1 : 5));
  if (s.player.soldier) { s.player.soldier.renown += 2; s.player.soldier.regard = clamp(s.player.soldier.regard + 3, 0, 100); got.push('renown +2', 'officers\' regard +3'); }
  g.came = fx.join(r.down, ...got.filter(Boolean)); log(s, `With a wooden sword you beat ${r.n}.`, 'info');
}
export function endBout(s: GameState): void { const p = s.player.palus; if (p) delete p.game; }
/** What he has from it so far. */
export const palusTally = (s: GameState): string | undefined => { const n = s.player.palus?.n ?? 0; return n ? `You have beaten ${n} of ${RIVALS.length}: +${Math.round(n * RUNG * 100)}% in a real fight.` : undefined; };

/** From the page of actions, and for whoever does not want to play it: he answers what he sees, to the end. The window takes it over where there is one (ui/panels.tsx). */
ACTIONS.push({
  id: 'palus_bout', name: 'Practise with Wooden Swords', category: 'self',
  desc: 'Twelve men, each better than the last, one bout a month. Each one you beat is worth a little in every real fight, for life; every second one is a point of Martial.',
  descNow: (s) => { const r = rivalNow(s); return r ? `The next one is ${r.n}. ${r.who} ${palusTally(s) ?? 'Each man you beat is worth a little in every real fight, for life; every second one is a point of Martial.'}` : 'You have beaten them all.'; },
  visible: (s) => mayFight(s) && age(s, player(s)) >= 16 && !!rivalNow(s), blocked: (s) => boutShut(s) ?? null,
  run: (s) => {
    const r = rivalNow(s); if (!r || !startBout(s, true)) return 'There is nobody to fight.';
    const g = s.player.palus!.game!; for (let i = 0; i < 200 && !g.over; i++) cross(s, STROKES.find((k) => beats(k, g.sign))!);
    const t = `${g.over === 'won' ? `You beat ${r.n}` : `${r.n.replace(/^./, (c) => c.toUpperCase())} beats you`}, ${g.me} to ${g.him}. ${g.came ?? ''}`; endBout(s); return t;
  },
});
