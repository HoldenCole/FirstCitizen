// A door opens (R895). When something great becomes possible for the first time, an office to stand for, a command, a great
// decision, a window says so and can be answered where it stands; before, it waited on a page that nobody had looked at. An
// office asks once a year, while the names are taken, and a man may say that he does not want to be asked about it again; the
// rest are told once in a life. What was open already when the game was opened is not told. Only where the page asks for it
// (s.ianua, begun by ui/store.ts): the engine alone plays as it always did, and nothing here throws dice.
import { DECIDE, DOORS, type Door } from '../data/ianua';
import { ELECTED_OFFICES, OFFICES } from '../data/offices';
import { monthsFor } from '../data/world';
import { ACTIONS, actionBlocked, actionShown, declareCandidacy } from './actions';
import { isWard } from './childState';
import { DECISIONS, decisionBlocked, decisionDesc, decisionName, decisionVisible, takeDecision, type DecisionDef } from './decisions';
import { emperorNames } from './historyLock';
import { eligibility, projectedWinChance, whyBehind, winChance } from './elections';
import { EVENTS, type EventOption } from './events';
import { declareMonths, declaring, pollMonth, pollYear } from './romanYear';
import type { GameState } from './types';
import { lawEnacted, player } from './util';

export const GAP = 2, SLOTS = 3, LEAST = 0.15;
const open = (s: GameState, id: string): boolean => { const a = ACTIONS.find((x) => x.id === id); try { return !!a && actionShown(s, a) && !actionBlocked(s, a) && (!a.arg || a.arg.options(s).some((o) => !o.disabled)); } catch { return false; } };
const big = DECISIONS.filter((d) => d.group === 'major' || DECIDE.includes(d.id));
const may = (s: GameState, d: DecisionDef): boolean => { try { return decisionVisible(s, d) && !decisionBlocked(s, d); } catch { return false; } };
const pct = (p: number): string => `${Math.round(p * 100)}%`;

/** What a full campaign would give him; the censorship is the Senate's to give, and has no canvass. */
const hope = (s: GameState, o: string): number => (o === 'censor' ? 1 : Math.max(winChance(s, o), projectedWinChance(s, o)));
/** The offices he could stand for this year that would be a step for him and that he could win, the likeliest first. */
export function officesOpen(s: GameState): string[] {
  const pc = player(s);
  if (isWard(s) || !declaring(s) || s.player.candidacy || pc.exiled || s.player.command || s.player.soldier || s.princepsId === s.playerId) return [];
  const top = Math.max(-1, ...[...pc.offices.map((o) => o.office), pc.currentOffice ?? ''].map((o) => OFFICES[o]?.rank ?? -1));
  return [...ELECTED_OFFICES, 'censor'].filter((o) => (OFFICES[o].rank ?? 0) >= top && !pc.offices.some((x) => x.office === o) && pc.currentOffice !== o && !s.ianua?.never?.includes(o) && eligibility(s, pc, o).ok && hope(s, o) >= LEAST)
    .map((o): [string, number] => [o, hope(s, o)]).sort((a, b) => b[1] - a[1]).slice(0, SLOTS).map(([o]) => o);
}
/** The page asks for it; what stands open now is known. A new head of the house begins again. */
export function beginIanua(s: GameState): void {
  if (s.ianua?.man === s.playerId) return;
  s.ianua = { man: s.playerId, seen: [...DOORS.filter((d) => open(s, d.id)).map((d) => d.id), ...big.filter((d) => may(s, d)).map((d) => `d_${d.id}`)] };
}
export function ianuaMonthly(s: GameState): void {
  if (!s.ianua || s.gameOver || !player(s)?.alive) return;
  beginIanua(s);
  const st = s.ianua, now = s.stats.monthsPlayed;
  if (s.quies?.passing || s.pending.length > 1) return;
  const was = s.pending; s.pending = []; // what waits for an answer shuts no door
  let next: { eventId: string; ctx: Record<string, string | number> } | undefined;
  const offices = st.year === pollYear(s) ? [] : officesOpen(s), best = offices[0];
  // the same question is asked again only when the answer may be another: a new office, or a better chance than last time
  const p = best ? hope(s, best) : 1, last = best ? st.asked?.[best] : undefined, again = last !== undefined && p < last + 0.1;
  if (best && again) offices.length = 0;
  if (offices.length) { st.year = pollYear(s); st.asked = { ...st.asked, [best]: Math.round(p * 100) / 100 }; next = { eventId: 'ian_office', ctx: { ...Object.fromEntries(offices.map((o, i) => [`o${i}`, o])), ...(last !== undefined ? { was: Math.round(last * 100), now: Math.round(p * 100) } : {}) } }; }
  else if (!was.length && now - (st.at ?? -99) >= GAP) {
    const d = big.find((x) => !st.seen.includes(`d_${x.id}`) && may(s, x)), a = d ? undefined : DOORS.find((x) => !st.seen.includes(x.id) && open(s, x.id));
    if (d) { st.seen.push(`d_${d.id}`); next = { eventId: 'ian_decision', ctx: { id: d.id } }; } else if (a) { st.seen.push(a.id); next = { eventId: `ian_${a.id}`, ctx: {} }; }
  }
  s.pending = was; if (!next) return;
  st.at = now; s.pending.push(next); s.quies?.at.push(s.year * 12 + s.month);
}
/** With what is still waiting set aside. */
function alone(s: GameState, f: () => string): string { const was = s.pending; s.pending = []; try { return f(); } finally { s.pending = [...was, ...s.pending]; } }
/** The page that he asked to be taken to: the screen reads it and goes (ui/App.tsx). */
const goTo = (s: GameState, tab: string, id: string): string => { s.sflags.goTo = `${tab}:${id}`; return ''; };

const named = (o: unknown): string => OFFICES[String(o)]?.name ?? '';
const standing = (i: number): EventOption => ({
  label: 'Stand for it.', labelFn: (_s, c) => `Stand for ${named(c[`o${i}`])}.`, hidden: (_s, c) => !c[`o${i}`],
  hint: (s, c) => { const o = String(c[`o${i}`] ?? ''); if (!OFFICES[o]) return ''; if (o === 'censor') return 'The Senate\'s own choice: no canvass'; const a = winChance(s, o), b = projectedWinChance(s, o); return `Chance now ${pct(a)}, and about ${pct(Math.max(a, b))} after a full campaign${o === 'tribune_plebs' && lawEnacted(s, 'lex_tribunicia_limit') ? '; by the law now in force a tribune can never hold a higher office' : ''}`; },
  details: (s, c) => { const o = String(c[`o${i}`] ?? ''); return OFFICES[o] && o !== 'censor' ? whyBehind(s, o) : ''; },
  blocked: (s, c) => { const o = String(c[`o${i}`] ?? ''); if (!OFFICES[o]) return 'Not today'; const e = eligibility(s, player(s), o); return e.ok ? null : e.reasons[0]; },
  effect: (s, c) => declareCandidacy(s, String(c[`o${i}`])),
});
EVENTS.ian_office = {
  id: 'ian_office', image: '🗳', title: (s) => (emperorNames(s, 'consul') ? 'You May Ask for an Office' : 'You May Stand for Office'),
  text: (s, c) => {
    const l = [0, 1, 2].map((i) => named(c[`o${i}`])).filter(Boolean), last = monthsFor(s.year)[declareMonths(s)[1]], what = OFFICES[String(c.o0)]?.desc ?? '';
    if (c.was !== undefined) return `The names are being taken again, until the end of ${last}. When you last thought of standing for ${l[0]}, a full campaign would have given you about ${c.was}%. Now it would be about ${c.now}%.`;
    return `The names of candidates are being taken, until the end of ${last}. You have the age and the rank to stand for ${l.length > 1 ? `${l.slice(0, -1).join(', ')} or ${l[l.length - 1]}` : l[0]}. ${what}${what ? ' ' : ''}The vote is in ${monthsFor(s.year)[pollMonth(s)]}, and until then you canvass.`;
  },
  valid: (s, c) => declaring(s) && !s.player.candidacy && !!OFFICES[String(c.o0)],
  options: [...Array.from({ length: SLOTS }, (_x, i) => standing(i)),
    { label: 'Show me the race first.', hint: () => 'Opens the Career page, where you can stand as well', effect: (s) => goTo(s, 'career', '') },
    { label: 'Not this year.', hint: () => 'You will be asked again when your chances are better', effect: () => 'You let the year go by. There will be another.' },
    { label: 'No, and do not ask me again.', hint: () => 'You can still stand from the Career page', effect: (s, c) => { if (s.ianua) s.ianua.never = [...new Set([...(s.ianua.never ?? []), ...[0, 1, 2].map((i) => String(c[`o${i}`] ?? '')).filter(Boolean)])]; return 'You tell your friends that you have other things to do with your life.'; } }],
};
const dec = (c: Record<string, string | number>): DecisionDef | undefined => DECISIONS.find((d) => d.id === c.id);
EVENTS.ian_decision = {
  id: 'ian_decision', image: '✋', title: (s, c) => { const d = dec(c); return d ? decisionName(s, d) : 'A Decision'; },
  text: (s, c) => { const d = dec(c); return d ? `This is open to you now. ${decisionDesc(s, d)}` : 'This is open to you now.'; },
  valid: (s, c) => { const d = dec(c); return !!d && decisionVisible(s, d); },
  options: [
    { label: 'Do it now.', hidden: (_s, c) => !!dec(c)?.arg, blocked: (s, c) => { const d = dec(c); let w: string | null = 'Not today'; if (d) { const was = s.pending; s.pending = []; w = decisionBlocked(s, d); s.pending = was; } return w; },
      hint: (s, c) => { const d = dec(c), x = d?.cost?.(s) ?? {}, p = d?.odds?.(s); return [p !== undefined && p >= 0 ? `${pct(p)} that it succeeds` : '', x.money ? `−${x.money.toLocaleString('en-US')} denarii` : '', x.influence ? `influence −${x.influence}` : ''].filter(Boolean).join('; ') || 'At once'; },
      effect: (s, c) => alone(s, () => takeDecision(s, String(c.id))) },
    { label: 'Take me to it.', hint: () => 'Opens the Decisions page', effect: (s, c) => goTo(s, 'decisions', String(c.id)) },
    { label: 'Not now.', hint: () => 'It stays open on the Decisions page', effect: () => '' },
  ],
};
for (const d of DOORS as readonly Door[]) EVENTS[`ian_${d.id}`] = {
  id: `ian_${d.id}`, image: d.image, title: () => d.title, text: () => d.text, valid: (s) => !s.gameOver,
  options: [
    { label: d.say, hint: () => 'Opens the page', effect: (s) => goTo(s, d.tab ?? 'actions', d.id) },
    { label: 'Not now.', hint: () => 'It stays open on the Actions page', effect: () => '' },
  ],
};
