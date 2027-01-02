// An exile's days (R894). The played lives of R893 showed a condemned man with four things to do, for years together, and half his
// months empty. Exile was not idle: Cicero begged for his own recall by every post, Rutilius taught, pleaded and wrote his own
// life at Smyrna, Ovid wrote. Now he has things to do with the month, other ones on an island than in a free city; what he writes
// and whom he sees make Rome speak of him, and the more it does the more he may ask, and asking takes nothing from it; and there
// are scenes of his own, six of them in one exile. The words are data/exul.ts; the sentence is exsiliumState.ts and courts.ts.
import { EXILE_DAYS, EXILE_SCENES, type ExileDay, type ExileScene } from '../data/exul';
import { ACTIONS } from './actions';
import { isCaptive } from './captiveState';
import { absMonth } from './courts';
import * as fx from './effects';
import { EVENTS } from './events';
import { condemned, yearOff } from './exsilium';
import { confined, exileAt, exileTerm, inExileCamp, serving } from './exsiliumState';
import { lot } from './origoState';
import type { Way } from './papilio';
import { clamp } from './rng';
import { told, type Gain, type Pick } from './scenae';
import type { GameState, StatKey } from './types';
import { addYears, player, stat, yearLabel, yearsBetween } from './util';

/** `easy`: added to every man's odds in a day's doing. `gap`: months between two scenes, and up to `often` − 1 more; `scenes` of them in one exile. */
export const EXUL = { easy: 0.15, gap: 4, often: 4, scenes: 6, most: 5 } as const;
const now = absMonth;
/** How much Rome speaks of him, 0–100. */
export const fama = (s: GameState): number => clamp(s.flags.exd_fama ?? 0, 0, 100);
/** What a thing adds now: the more Rome already speaks of him, the less one thing more is worth. */
const risen = (s: GameState, n: number): number => (n <= 0 ? n : Math.max(1, Math.round(n * (1 - fama(s) / 120))));
const gain = (s: GameState, n: number): string => { const was = fama(s); s.flags.exd_fama = clamp(was + risen(s, n), 0, 100); const d = fama(s) - was; return d ? `Rome speaks of you ${d > 0 ? '+' : '−'}${Math.abs(d)}` : ''; };
const odds = (s: GameState, k: StatKey, d: number, easy = 0): number => clamp(fx.checkChance(s, k, d) + easy, 0.1, 0.95);
/** A man condemned, in the place that he was sent to: not one who has only left Rome, nor one with an army. */
export const exul = (s: GameState): boolean => !s.gameOver && !!player(s)?.alive && condemned(s) && !isCaptive(s) && !serving(s) && !inExileCamp(s);
/** Where he is, for the heading of his section: "at Massilia", "on Gyarus", or at the court that took him in. */
export const exulAt = (s: GameState): string => exileAt(s) || 'far from Rome';

const words: Record<string, string> = { money: 'denarii', health: 'health', stress: 'stress', dignitas: 'dignitas', influence: 'influence', popularity: 'popularity' };
const num = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;
const says = (g: Gain | undefined, rome?: number): string => [...Object.entries(g ?? {}).filter(([k, v]) => v && words[k]).map(([k, v]) => (k === 'money' ? `${num(v as number)} ${words[k]}` : `${words[k]} ${num(v as number)}`)), rome ? `Rome speaks of you ${num(rome)}` : ''].filter(Boolean).join(', ');
const pay = (s: GameState, g: Gain | undefined): string[] => [g?.money ? fx.money(s, g.money) : '', g?.health ? fx.health(s, g.health) : '', g?.stress ? fx.stress(s, g.stress) : '', g?.dignitas ? fx.dignitas(s, g.dignitas) : '', g?.influence ? fx.influence(s, g.influence) : ''];
const here = (s: GameState, w?: 'town' | 'island'): boolean => !w || (w === 'island') === confined(s);

// ————————————————— A month in exile —————————————————
/** What the place offers him this month: five of them, and not all the same five as the month before. */
export function exileDays(s: GameState): ExileDay[] {
  const all = EXILE_DAYS.filter((d) => here(s, d.where) && (!d.roman || !s.sflags.refugeCourt)), keep = all.filter((d) => d.id === 'write'), rest = all.filter((d) => d.id !== 'write').sort((a, b) => lot(s.seed, `${a.id}${now(s)}`) - lot(s.seed, `${b.id}${now(s)}`));
  return [...keep, ...rest].slice(0, EXUL.most);
}
const dayOdds = (s: GameState, d: ExileDay): number => (d.k ? odds(s, d.k, d.d ?? 5, EXUL.easy) : 1);
export const exileWays = (s: GameState): Way[] => exileDays(s).map((d) => ({ id: d.id, name: d.name, stat: d.k, p: dayOdds(s, d), gives: says(d.g, d.rome && risen(s, d.rome)), cost: d.bg ? `if it goes badly, ${says(d.bg)}` : '',
  why: s.flags[`exd_d_${d.id}`] === now(s) ? 'Done this month' : Math.min(d.g.money ?? 0, d.bg?.money ?? 0) < 0 && s.player.money < -Math.min(d.g.money ?? 0, d.bg?.money ?? 0) ? 'You have not the money for it' : undefined }));
ACTIONS.push({
  id: 'exul_day', name: 'An Exile\'s Day', category: 'self',
  desc: 'You have been sent away, and the months are long. You can work, and learn, and write, and see whoever comes through, and some of it will be heard of in Rome.',
  visible: exul,
  blocked: (s) => (exileWays(s).some((w) => !w.why) ? null : 'You have done all that there is to do here this month.'),
  arg: { kind: 'route', label: 'What will you do?', options: (s) => exileWays(s).map((w) => ({ value: w.id, label: w.name, detail: `${w.why ? `${w.why}. ` : ''}${w.p < 1 ? `${Math.round(w.p * 100)}%: ` : ''}${w.gives}${w.cost ? `; ${w.cost}` : ''}`, disabled: w.why })) },
  odds: (s, id) => exileWays(s).find((w) => w.id === id)?.p ?? 1,
  run: (s, id) => {
    const open = new Set(exileWays(s).filter((w) => !w.why).map((w) => w.id)), list = exileDays(s), d = list.find((x) => x.id === id) ?? list.find((x) => open.has(x.id)) ?? list[0], n = s.flags[`exd_n_${d.id}`] ?? 0, p = dayOdds(s, d);
    s.flags[`exd_d_${d.id}`] = now(s); s.flags[`exd_n_${d.id}`] = n + 1;
    const at = lot(s.seed, d.id) + n;
    if (d.k && !fx.roll(s, p)) { const bad = d.bad ?? d.then; return fx.join(bad[at % bad.length], ...pay(s, d.bg)); }
    return fx.join(d.then[at % d.then.length], ...pay(s, d.g), d.rome ? gain(s, d.rome) : '');
  },
});

// ————————————————— What he may ask of Rome —————————————————
const caesars = (s: GameState): boolean => s.era === 'principate' || s.year >= -26;
const shorter = (s: GameState): boolean => { const t = exileTerm(s); return t !== undefined && yearsBetween(s.year, t) > 1; };
/** The odds that Rome takes a year off: how much it speaks of him, and how well he writes. */
export const yearOdds = (s: GameState): number => clamp(0.15 + fama(s) / 200 + (stat(player(s), 'oratory') - 5) * 0.02, 0.1, 0.85);
interface Ask { id: string; need: number; name: string; wait: number; p?: (s: GameState) => number; gives: (s: GameState) => string; why?: (s: GameState) => string | undefined; run: (s: GameState) => string }
export const EXILE_ASKS: readonly Ask[] = [
  { id: 'purse', need: 15, name: 'Ask your friends for money', wait: 12, gives: (s) => `${250 + fama(s) * 5} denarii, stress −2`,
    run: (s) => fx.join('It comes in a jar of olives, with no letter. You know whose olives they are', fx.money(s, 250 + fama(s) * 5), fx.stress(s, -2)) },
  { id: 'house', need: 30, name: 'Ask them to keep your house together', wait: 12, gives: () => 'influence +5, clients +2, stress −4',
    run: (s) => fx.join('They go to your door in the mornings, as if you were in. There are three of them, and then there are ten', fx.influence(s, 5), fx.clients(s, 2), fx.stress(s, -4)) },
  { id: 'book', need: 45, name: 'Have your book read in Rome', wait: 24, gives: () => 'dignitas +6, popularity +3',
    run: (s) => fx.join(caesars(s) ? 'The public libraries will not have it. It is read in eleven houses on one evening, with the doors shut, and everybody knows which' : 'It is read at a dinner, and the next day there is no getting hold of a copy. Your enemy is said to have bought four, and burned them', fx.dignitas(s, 6), fx.popularity(s, 3)) },
  { id: 'year', need: 55, name: 'Ask for a year off your exile', wait: 12, p: yearOdds, gives: (s) => { const t = exileTerm(s); return `a year less${t !== undefined ? `, to ${yearLabel(addYears(t, -1))}` : ''}`; },
    why: (s) => (shorter(s) ? undefined : 'Your exile has no year left to give'),
    run: (s) => (fx.roll(s, yearOdds(s)) ? fx.join(caesars(s) ? 'It is put to Caesar after a good dinner, by three people in turn. He says that he had thought you were dead. He takes off a year' : 'It is carried in the House, and nobody can be found who spoke against it', `your exile now ends in ${yearLabel(yearOff(s))}`, fx.stress(s, -6)) : fx.join('They talked about it. They will talk about it again, your friend writes, and he underlines "again"', fx.stress(s, 3))) },
];
const left = (s: GameState, a: Ask): string | undefined => { const at = s.flags[`exd_a_${a.id}`], n = at === undefined ? 0 : a.wait - (now(s) - at); return n > 0 ? `Not for another ${n} month${n === 1 ? '' : 's'}` : undefined; };
export const exileAsks = (s: GameState): Way[] => EXILE_ASKS.map((a) => ({ id: a.id, name: a.name, p: a.p?.(s) ?? 1, gives: a.gives(s), cost: a.p ? 'if they will not, stress +3' : '', why: fama(s) < a.need ? `It wants ${a.need}: you have ${fama(s)}` : left(s, a) ?? a.why?.(s) }));
ACTIONS.push({
  id: 'exul_ask', name: 'Ask Something of Rome', category: 'self',
  desc: 'The more Rome speaks of a man whom it has sent away, the more he may ask of it, and asking takes nothing away.',
  descNow: (s) => `Rome speaks of you: ${fama(s)} of 100. The more it does, the more you may ask, and asking takes nothing away.`,
  visible: exul,
  blocked: (s) => (exileAsks(s).some((w) => !w.why) ? null : 'There is nothing that you could ask for now.'),
  arg: { kind: 'route', label: 'What will you ask?', options: (s) => exileAsks(s).map((w) => ({ value: w.id, label: w.name, detail: `${w.why ? `${w.why}. ` : ''}${w.p < 1 ? `${Math.round(w.p * 100)}%: ` : ''}${w.gives}`, disabled: w.why })) },
  odds: (s, id) => exileAsks(s).find((w) => w.id === id)?.p ?? 1,
  run: (s, id) => { const open = exileAsks(s), a = EXILE_ASKS.find((x) => x.id === id) ?? EXILE_ASKS.find((x) => !open.find((w) => w.id === x.id)?.why) ?? EXILE_ASKS[0]; s.flags[`exd_a_${a.id}`] = now(s); return a.run(s); },
});

// ————————————————— What happens to a man who has been sent away —————————————————
const also = (s: GameState, n?: number): string | undefined => (n ? `Rome speaks of you ${num(risen(s, n))}` : undefined);
for (const w of EXILE_SCENES) {
  const id = `exd_${w.id}`;
  EVENTS[id] = told({ id, image: w.image, title: () => w.title, valid: (s) => exul(s) && here(s, w.where) }, {
    beat: (s) => ({ text: w.text, opts: w.opts.map((o): Pick => ({ say: o.say, then: o.then, g: o.g, also: also(s, o.rome), ...(o.k ? { p: odds(s, o.k, o.d ?? 5), bad: o.bad ?? '', bg: o.bg, alsoBad: also(s, o.brome) } : {}) })) }), acts: 1,
    then: (s, _c, i, _x, out, ok) => { const o = w.opts[i], n = ok ? o.rome : o.brome, t = n ? gain(s, n) : ''; return t ? `${out}${/\n\n/.test(out) ? ' ' : '\n\n'}${t}.` : out; },
  });
}
const fits = (s: GameState, w: ExileScene): boolean => s.flags[`exd_c_${w.id}`] === undefined && here(s, w.where) && (w.when !== 'wife' || !!player(s).spouseId);
/** The exile's own months: a scene now and then, and, when he is home, nothing left of it but what he had told. */
export function exulMonthly(s: GameState): void {
  if (!exul(s)) { if (!player(s)?.exiled) for (const k of Object.keys(s.flags)) if (k.startsWith('exd_') && !k.startsWith('exd_c_')) delete s.flags[k]; return; }
  const at = now(s);
  if (s.flags.exd_at === undefined) { s.flags.exd_at = at; return; }
  if (s.pending.length || (s.flags.exd_told ?? 0) >= EXUL.scenes || at - s.flags.exd_at < EXUL.gap + (lot(s.seed, `exd${s.flags.exd_at}`) % EXUL.often)) return;
  const w = EXILE_SCENES.filter((x) => fits(s, x)).sort((a, b) => lot(s.seed, a.id) - lot(s.seed, b.id))[0];
  if (!w) return;
  s.flags.exd_at = at; s.flags.exd_told = (s.flags.exd_told ?? 0) + 1; s.flags[`exd_c_${w.id}`] = at;
  s.pending.push({ eventId: `exd_${w.id}`, ctx: {} });
}
