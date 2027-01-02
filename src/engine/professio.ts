// The month of a man with a schooled calling (R897): what waits for him to choose from (an advocate's cases, a physician's
// patients), the steps of his career, each offered in a window once he has the rank and the studies for it, and the callings that a
// finished course opens. The words are data/professio.ts, the sums engine/professioState.ts. The lists are set by the seed and the month; only
// the work itself throws dice.
import { DESKS, PLAIN, STEPS, type CareerStep, type Great, type Keep, type Slot } from '../data/professio';
import { COURSES } from '../data/schools';
import { CALLINGS, CALLING_XP } from '../data/trades';
import { ACTIONS, WORK } from './actions';
import { fieldOf, missingFor, progress, stepPay, stepsOf, took, yearly } from './professioState';
import { lineOf } from './casusState';
import { isWard } from './childState';
import { callingBlocked, callingRank, practiseBlocked, practising, rankPhrase, takeCalling } from './commerce';
import { studied } from './education';
import * as fx from './effects';
import { EVENTS } from './events';
import { wage } from './negotia';
import { lot } from './origoState';
import { clamp, rand } from './rng';
import { give, told, type Gain, type Pick } from './scenae';
import type { GameState } from './types';
import { age, fmtMoney, log, player, rankOf, STAT_NAMES } from './util';
import { drawn } from './vocatio';

/** What his name in one kind of work is worth in it: to the odds and to the fee. */
export const KNOWN = 0.08, KNOWN_FEE = 0.3;
/** Months between two offers, and before one that he refused is made again. */
export const OFFER_GAP = 3, STEP_GAP = 10, AGAIN = 36;
const now = (s: GameState): number => s.stats.monthsPlayed;
const desk = (s: GameState) => DESKS[s.player.calling?.id ?? ''];
const rank = (s: GameState): number => callingRank(s.player.calling?.xp ?? 0);
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const pct = (x: number): string => `${Math.round(x * 100)}%`;

// ——— what waits ———
export interface Job { key: string; name: string; what: string; w: Slot | Great; slot?: number }
/** The same three wait until he takes one or the season turns; what he has taken is not there again until next month. */
export function jobs(s: GameState): Job[] {
  const d = desk(s), id = s.player.calling?.id; if (!d || !id) return [];
  const out: Job[] = d.slots.flatMap((w, i): Job[] => {
    if (s.flags[`art_at${i}`] === now(s)) return [];
    const k = (s.flags[`art_n${i}`] ?? 0) + Math.floor(now(s) / 4), who = w.who ?? d.who;
    return [{ key: String(i), name: w.name, what: cap(`${who[(k + lot(s.seed, `who${i}`)) % who.length]} ${w.what[(k + lot(s.seed, `what${i}`)) % w.what.length]}`), w, slot: i }];
  });
  const g = greatNow(s); if (g) out.push({ key: g.id, name: g.name, what: cap(g.what), w: g });
  return out;
}
/** A great matter comes to a man of some rank, one season in three, each once in a life, and one in four of them not in this life. */
function greatNow(s: GameState): Great | undefined {
  const season = Math.floor(now(s) / 3);
  if (lot(s.seed, `magna${season}`) % 3) return undefined;
  return desk(s)?.great.filter((g) => rank(s) >= g.rank && !s.flags[`art_g_${g.id}`] && lot(s.seed, `magna_${g.id}`) % 4).sort((a, b) => lot(s.seed + season, a.id) - lot(s.seed + season, b.id))[0];
}
const helped = (s: GameState, w: Slot | Great): [string, number][] => Object.entries(w.helps).filter(([c]) => studied(s, c));
export const jobOdds = (s: GameState, j: Job): number =>
  clamp(fx.checkChance(s, j.w.k, j.w.d) + helped(s, j.w).reduce((n, [, x]) => n + x, 0) + rank(s) * 0.02 + (j.slot !== undefined && j.slot === fieldOf(s) ? KNOWN : 0), 0.05, 0.95);
/** What it pays when it goes well, before the luck of it. */
export function jobPay(s: GameState, j: Job): number {
  const d = desk(s)!, base = d.base * (1 + rankOf(s, player(s)) * (s.player.calling!.id === 'advocate' ? 1 : 0.5)) + (wage(s) * (1 + stepPay(s))) / 2;
  return Math.round((j.w.pay * base * (j.slot !== undefined && j.slot === fieldOf(s) ? 1 + KNOWN_FEE : 1)) / 10) * 10;
}
const WORDS: Partial<Record<keyof Gain, string>> = { dignitas: 'dignitas', popularity: 'popularity', influence: 'influence', clients: 'clients', stress: 'stress', health: 'health' };
const sign = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;
const gainWords = (g: Gain | undefined): string => (Object.entries(WORDS) as [keyof Gain, string][]).filter(([k]) => g?.[k]).map(([k, w]) => `${w} ${sign(g![k] as number)}`).join(', ');
const fresh = (s: GameState): boolean => (s.flags[`pleas${s.year}`] ?? 0) < 3;
const earns = (s: GameState, n: number): number => Math.round(n * (1 + progress(s, s.player.calling!.id)));
/** What it rests on, what his studies do for it, and the study that would do most. */
function detail(s: GameState, j: Job): string {
  const pay = jobPay(s, j), did = helped(s, j.w), best = Object.entries(j.w.helps).filter(([c]) => !studied(s, c)).sort((a, b) => b[1] - a[1])[0];
  const win = [pay ? `about ${fmtMoney(pay)} denarii` : 'no fee', gainWords(j.w.g), s.player.calling!.id === 'advocate' && j.slot !== undefined && fresh(s) ? 'dignitas +1' : '', `experience +${earns(s, j.w.xp)}`].filter(Boolean).join(', ');
  const known = j.slot !== undefined && j.slot === fieldOf(s) ? [`your name for it +${pct(KNOWN)}`] : [], with_ = [...did.map(([c, x]) => `${COURSES[c].name} +${pct(x)}`), ...known];
  return [`${pct(jobOdds(s, j))}: ${win}. If not: ${gainWords(j.w.bg) || 'nothing'}.`, `${STAT_NAMES[j.w.k]}${with_.length ? `, ${with_.join(', ')}` : ''}.`, best ? `${COURSES[best[0]].name} would add ${pct(best[1])}.` : ''].filter(Boolean).join(' ');
}
/** Experience in the calling, and what is said if he rises by it. */
function learn(s: GameState, n: number): string {
  const cl = s.player.calling!, was = callingRank(cl.xp), got = earns(s, n); cl.xp += got;
  const is = callingRank(cl.xp);
  return `experience +${got}${is > was ? `. You are now ${rankPhrase(CALLINGS[cl.id].ranks[is])}` : is < 4 ? ` (${Math.floor(cl.xp)} of ${CALLING_XP[is + 1]} for the next rank)` : ''}`;
}
export function doJob(s: GameState, key?: string): string {
  const all = jobs(s), j = all.find((x) => x.key === key) ?? all[0]; if (!j) return 'There is nothing waiting for you.';
  const d = desk(s)!, id = s.player.calling!.id, ok = fx.roll(s, jobOdds(s, j)), pay = jobPay(s, j), great = 'won' in j.w ? j.w as Great : undefined;
  if (great) s.flags[`art_g_${great.id}`] = ok ? 1 : 2;
  else { s.flags[`art_at${j.key}`] = now(s); s.flags[`art_n${j.key}`] = (s.flags[`art_n${j.key}`] ?? 0) + 1; }
  if (id === 'advocate') { s.flags.gra_n_plead_case = (s.flags.gra_n_plead_case ?? 0) + 1; if (ok) s.flags.casesWon = (s.flags.casesWon ?? 0) + 1; }
  drawn(s, id === 'advocate' ? 'plead_case' : 'practise_calling');
  // an advocate's first three cases won in a year make his name, as a young man's pleading always did (actions.ts plead_case)
  const name = id === 'advocate' && ok && !great && fresh(s); if (id === 'advocate') s.flags[`pleas${s.year}`] = (s.flags[`pleas${s.year}`] ?? 0) + 1;
  const line = great ? (ok ? great.won : great.lost) : lineOf(s, `art_${ok ? 'won' : 'lost'}_${id}`, ok ? d.won : d.lost);
  const nums = [ok && pay ? fx.money(s, Math.round(pay * (0.85 + rand(s) * 0.3))) : '', ...give(s, ok ? j.w.g : j.w.bg), name ? fx.dignitas(s, 1) : '', learn(s, ok ? j.w.xp : Math.round(j.w.xp / 3))].filter(Boolean);
  if (great) log(s, `${ok ? 'It goes well' : 'It goes badly'}: ${great.what}.`, ok ? 'good' : 'bad');
  return `${j.what}. ${line} ${cap(nums.join(', '))}.`;
}
ACTIONS.push({
  id: 'take_work', name: 'Choose Your Work', category: 'trade', desc: 'What waits for you this month in your calling: take one, and do it.',
  nameNow: (s) => desk(s)?.act ?? 'Choose Your Work', descNow: (s) => desk(s)?.desc ?? 'What waits for you this month in your calling.',
  visible: (s) => !!desk(s) && practising(s) !== 'agent',
  blocked: (s) => practiseBlocked(s) ?? (jobs(s).length ? null : 'You have seen to everybody who came this month.'),
  odds: (s, arg) => { const j = arg === undefined ? undefined : jobs(s).find((x) => x.key === arg); return j && jobOdds(s, j); },
  arg: { kind: 'route', label: 'Which will you take?', options: (s) => jobs(s).map((j) => ({ value: j.key, label: `${j.name} — ${j.what}`, detail: detail(s, j) })) },
  run: (s, key) => { const t = doJob(s, key); WORK.case?.(s); return t; },
});

// ——— the steps ———
/** What an answer brings from then on, in figures. */
export function keepWords(of: string, k: Keep): string {
  const slot = k.slot === undefined ? undefined : DESKS[of]?.slots[k.slot];
  return [slot ? `"${slot.name}" goes ${pct(KNOWN)} better and pays ${pct(KNOWN_FEE)} more` : '', k.pay ? `pay +${pct(k.pay)} for good` : '', k.month ? `${fmtMoney(k.month)} denarii a month` : '', k.year ? `every January ${gainWords(k.year)}` : ''].filter(Boolean).join(', ');
}
const ruled = (s: GameState): boolean => s.era === 'principate' && !!s.princepsId;
/** Why a step is not open to him; '' if it is. What the years shut for good is not spoken of at all (undefined). */
export function stepWhy(s: GameState, x: CareerStep): string | undefined {
  if ((x.from !== undefined && s.year < x.from) || (x.to !== undefined && s.year > x.to) || (x.caesar && !ruled(s)) || (x.plain && player(s).senator)) return undefined;
  const lack = x.needs.filter((c) => !studied(s, c)).map((c) => COURSES[c].name);
  return [rank(s) < x.rank ? `rank ${x.rank + 1} of 5` : '', ...lack].filter(Boolean).join(', ');
}
const resting = (s: GameState, id: string): boolean => s.flags[`art_no_${id}`] !== undefined && now(s) - s.flags[`art_no_${id}`] < AGAIN;
const offered = (s: GameState): CareerStep | undefined => STEPS.find((x) => x.of === s.player.calling?.id && !took(s, x.id) && !resting(s, x.id) && stepWhy(s, x) === '');
for (const x of STEPS) {
  const field = x.opts.some((o) => o.keep.slot !== undefined);
  const picks = (): Pick[] => [...x.opts.map((o) => ({ say: o.say, then: o.then, g: o.g, also: keepWords(x.of, o.keep) })),
    { say: field ? 'Go on doing all of it.' : 'Not now.', then: field ? 'You go on doing all of it. There is something to be said for that' : 'You say that you are honoured, and that it is not the time', also: 'nothing changes; you may be asked again in three years' }];
  EVENTS[`art_${x.id}`] = told({ id: `art_${x.id}`, image: x.image, title: () => x.title, valid: (s) => s.player.calling?.id === x.of && !took(s, x.id) }, {
    acts: 1, most: x.opts.length + 1, beat: (s) => ({ text: (s.flags[`workN_${x.id}`] ?? 0) > 1 ? `${PLAIN[x.id]}: your house has been offered this before, and somebody answered for it then. Now they have come to you, and they would like to hear it from you.` : x.text, opts: picks() }),
    then: (s, _c, i, _x, out) => {
      if (!x.opts[i]) { s.flags[`art_no_${x.id}`] = now(s); return out; }
      s.flags[`art_h_${x.id}`] = i + 1;
      return `${out}${/\n\n/.test(out) ? ' ' : '\n\n'}From now on: ${keepWords(x.of, x.opts[i].keep)}.`;
    },
  });
}

// ——— a calling that his studies have opened ———
const OPENED: Record<string, string> = {
  medicus: 'You have finished with the books, and a neighbour has sent his boy to ask if you would look at his grandmother. She has offered a chicken. It is how all of them began.',
  architectus: 'You can look at a beam now and say what it will carry. A man from the next street has heard that, and he has a beam. You could live by this.',
  philosophus: 'You have come home from the schools with a cloak and a way of asking questions. Two young men have begun to walk behind you. They would pay, they say, if that is done.',
  scriptor: 'Somebody has asked you to put eight lines on his father\'s tomb. You did it in an evening, and he wept, and he has told the stonecutter about you. Men live by this, though not well, at first.',
};
const named = (c: unknown) => CALLINGS[String(c)];
EVENTS.art_open = {
  id: 'art_open', image: '📚', title: () => 'Something to Live By',
  text: (_s, c) => OPENED[String(c.id)] ?? 'What you have studied would be a living now.',
  valid: (s, c) => !!named(c.id) && !callingBlocked(s, String(c.id)),
  options: [
    { label: 'Take it up.', labelFn: (_s, c) => (named(c.id) ? `Take it up: ${named(c.id).name.toLowerCase()}.` : 'Take it up.'),
      hint: (s, c) => { const d = named(c.id); return d ? `Pays from ${fmtMoney(d.pay[0])} to ${fmtMoney(d.pay[4])} denarii a month as you rise, before your schooling${s.player.calling ? `. You give up your work as ${named(s.player.calling.id).name.toLowerCase()}` : ''}` : 'A calling, paid from 20 denarii a month'; },
      details: (_s, c) => (named(c.id) ? `${named(c.id).desc} ${named(c.id).perk}` : ''),
      blocked: (s, c) => (named(c.id) ? callingBlocked(s, String(c.id)) : 'Not now'), effect: (s, c) => takeCalling(s, String(c.id)) },
    { label: 'Not now.', hint: () => 'You can take it up later: Actions, Take Up a Calling', effect: () => 'You send the man away, politely. It will keep.' },
  ],
};

/** January's share of every place that he holds; then an offer, if one is due. */
export function professioMonthly(s: GameState): void {
  if (s.gameOver || !player(s)?.alive || isWard(s)) return;
  const self = !!s.player.calling && practising(s) === 'self';
  if (self && s.month === 0) for (const { step, keep } of yearly(s)) { const g = give(s, keep.year); if (g.length) log(s, `${step.title}: ${g.join(', ')}.`, 'info'); }
  if (s.pending.length) return;
  if (s.flags.art_last === undefined) { s.flags.art_last = now(s); return; }
  if (now(s) - s.flags.art_last < OFFER_GAP) return;
  // the first step soon, the others with the better part of a year between
  const x = self && (now(s) - s.flags.art_last >= STEP_GAP || !stepsOf(s).some((z) => took(s, z.id))) ? offered(s) : undefined;
  if (x) { s.flags.art_last = now(s); s.flags[`workN_${x.id}`] = (s.flags[`workN_${x.id}`] ?? 0) + 1; s.pending.push({ eventId: `art_${x.id}`, ctx: {} }); return; }
  // a window for what a course opens: only where the page asks to be told of such things (engine/ianua.ts)
  if (!s.ianua || !s.player.inRome || age(s, player(s)) < 16) return;
  const c = Object.values(CALLINGS).find((d) => d.needs && !s.flags[`art_o_${d.id}`] && d.id !== s.player.calling?.id && !missingFor(s, d.id) && !callingBlocked(s, d.id));
  if (c) { s.flags[`art_o_${c.id}`] = 1; s.flags.art_last = now(s); s.pending.push({ eventId: 'art_open', ctx: { id: c.id } }); }
}
/** The steps of his calling for his own page: what he holds, and what each of the others asks. */
export function ahead(s: GameState): { id: string; name: string; held: boolean; why: string; keep: string }[] {
  return stepsOf(s).flatMap((x) => {
    const n = took(s, x.id), why = stepWhy(s, x); if (!n && why === undefined) return [];
    return [{ id: x.id, name: PLAIN[x.id], held: !!n, why: why ?? '', keep: n ? cap(keepWords(x.of, x.opts[n - 1].keep)) : '' }];
  });
}
