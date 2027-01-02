// What a choice is, on pointing at it (R895): the card beside an action, a decision, an office or an answer. It says what the
// thing does, what it takes and brings, what its odds rest on and what the words mean. The element carries only a name
// (data-card="act:visit_client"); the card is made when it is asked for (floating.tsx), from the state as it is then.
import { ACTIONS, actionDesc, actionName, pushedOdds } from '../engine/actions';
import { decisionBlocked, decisionDesc, decisionName, decisionReqs, DECISIONS } from '../engine/decisions';
import { candidateScore, eligibility, projectedWinChance, whyBehind, winChance } from '../engine/elections';
import { hintLine, WATCH } from '../engine/effects';
import { eraFactionWords } from '../engine/factionNames';
import { EVENTS } from '../engine/events';
import { apOf, nPoints } from '../engine/puncta';
import { rulerWords } from '../engine/rulerWords';
import type { GameState, StatKey } from '../engine/types';
import { player, signed, stat, STAT_NAMES } from '../engine/util';
import { OFFICES } from '../data/offices';
import { coins } from './coins';
import { isSolemn } from './solemn';
import { uiBlocked } from './panels';

export interface CardLine { k?: string; t: string; cls?: 'bad' | 'good' | 'dim' }
export interface Card { head?: string; lines: CardLine[] }
const pct = (p: number): string => `${Math.round(p * 100)}%`;

/** What the numbers are for, in a line each. */
const WORDS: [RegExp, string, string][] = [
  [/\bdignitas\b/i, 'Dignitas', 'how high you stand among the great. It wins elections and debates.'],
  [/\binfluence\b/i, 'Influence', 'favours owed to you. You spend it on laws, on lobbying and on great decisions.'],
  [/\bpopularity\b/i, 'Popularity', 'how the people like you. It brings votes, and a crowd when you need one.'],
  [/\bclients?\b/i, 'Clients', 'men who call on you in the morning and vote as you ask.'],
  [/\bstress\b/i, 'Stress', 'how worn you are. Near 75 your routine stops and your health goes; rest brings it down.'],
  [/\brenown\b/i, 'Renown', 'your name among the soldiers. Promotion goes by it.'],
  [/\bregard\b/i, 'Regard', 'what your officers think of you. They give leave, work and promotion by it.'],
  [/\bbond\b/i, 'Bond', 'how your tent stands by you, in the line and out of it.'],
  [/\bmerit\b/i, 'Merit', 'how your service is judged when the next post is given.'],
  [/\bopinion\b/i, 'Opinion', 'what this person thinks of you, from −100 to 100.'],
  [/\bhealth\b/i, 'Health', 'at 0 you die. Under 40 you ought to rest.'],
  [/\bstability\b/i, 'Stability', 'how firmly the state stands. When it is low there are riots and civil war.'],
  [/\bunrest\b/i, 'Unrest', 'how near the city is to a riot.'],
];
export const wordLines = (text: string, most = 3): CardLine[] => WORDS.filter(([re]) => re.test(text)).slice(0, most).map(([, k, t]) => ({ k, t, cls: 'dim' }));

/** The skill that a chance rests on, as the sum itself tells it: the checks made while it was worked out (effects.ts WATCH).
 *  Where more than one was made and none gives the chance that is shown, it is not guessed at. */
export function restsOn(f: () => unknown, shown?: number): StatKey | undefined {
  const seen: [StatKey, number][] = []; WATCH.on = seen;
  try { f(); } catch { return undefined; } finally { delete WATCH.on; }
  const same = shown === undefined ? [] : seen.filter(([, p]) => Math.round(p * 100) === Math.round(shown * 100)), of = new Set((same.length ? same : seen).map(([k]) => k));
  return of.size === 1 ? [...of][0] : undefined;
}
const skillLine = (s: GameState, k: StatKey | undefined): CardLine[] => (k ? [{ k: 'Rests on', t: `your ${STAT_NAMES[k]}, now ${stat(player(s), k)}. Each point more is worth about 4%.` }] : []);

function action(s: GameState, id: string): Card | undefined {
  const a = ACTIONS.find((x) => x.id === id); if (!a) return undefined;
  const why = uiBlocked(s, a), cost = a.cost?.(s) ?? 0, ap = apOf(s, a), odds = why ? undefined : a.odds?.(s), gain = a.gain?.(s) ?? '', desc = actionDesc(s, a), more = odds === undefined ? undefined : pushedOdds(s, a, undefined, 1);
  return { head: actionName(s, a), lines: [
    { t: desc },
    ...(gain ? [{ k: 'Brings', t: hintLine(gain) }] : []),
    { k: 'Takes', t: [ap ? nPoints(ap) : 'no points', cost > 0 ? `${coins(cost)} denarii` : ''].filter(Boolean).join(', ') },
    ...(odds !== undefined ? [{ k: 'Chance', t: `${pct(odds)}${more !== undefined && more > odds ? `, or ${pct(more)} with 2 points more in it` : ''}` }, ...skillLine(s, restsOn(() => a.odds!(s), odds))] : []),
    ...(why ? [{ k: 'Not now', t: why, cls: 'bad' as const }] : []),
    ...wordLines(`${gain} ${desc}`, 2),
  ] };
}
function decision(s: GameState, id: string): Card | undefined {
  const d = DECISIONS.find((x) => x.id === id); if (!d) return undefined;
  const c = d.cost?.(s) ?? {}, p = d.odds?.(s), desc = decisionDesc(s, d), reqs = decisionReqs(s, d), pay = [c.money ? `${coins(c.money)} denarii` : '', c.influence ? `${c.influence} influence` : ''].filter(Boolean).join(', '), shut = decisionBlocked(s, d);
  return { head: decisionName(s, d), lines: [
    { t: desc }, ...(pay ? [{ k: 'Costs', t: pay }] : []),
    ...(p !== undefined && p >= 0 ? [{ k: 'Chance', t: pct(p) }, ...skillLine(s, restsOn(() => d.odds!(s), p))] : []),
    ...reqs.map((r): CardLine => ({ t: `${r.ok ? '✓' : '✗'} ${r.label}`, cls: r.ok ? 'good' : 'bad' })),
    ...(shut && !reqs.some((r) => !r.ok) ? [{ k: 'Not now', t: shut, cls: 'bad' as const }] : []), ...wordLines(desc, 2),
  ] };
}
export function office(s: GameState, id: string): Card | undefined {
  const o = OFFICES[id]; if (!o) return undefined;
  const el = eligibility(s, player(s), id), vote = id !== 'censor';
  const parts = candidateScore(s, player(s), id).parts.filter(([, n]) => n).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 5);
  return { head: o.name, lines: [
    { t: o.desc },
    ...(el.ok && vote ? [{ k: 'Chance', t: `${pct(winChance(s, id))} as things stand; about ${pct(Math.max(winChance(s, id), projectedWinChance(s, id)))} after a full campaign: canvassing, and two or three great names behind you.` }] : []),
    ...(vote ? [{ k: 'What speaks for you', t: parts.map(([k, n]) => `${k} ${signed(n)}`).join(', ') }] : []),
    ...(el.ok && vote && whyBehind(s, id) ? [{ k: 'What is missing', t: whyBehind(s, id) }] : []),
    ...(!el.ok ? el.reasons.map((r): CardLine => ({ t: `✗ ${r}`, cls: 'bad' })) : []),
  ] };
}
/** An answer in the window that is open: what it may bring, in figures, what the chance rests on, and what the words mean. */
function answer(s: GameState, i: number): Card | undefined {
  const pe = s.pending[0], o = pe && EVENTS[pe.eventId]?.options[i]; if (!pe || !o || isSolemn(pe.eventId)) return undefined;
  if (pe.eventId === 'ian_office' && pe.ctx[`o${i}`]) return office(s, String(pe.ctx[`o${i}`]));
  if (o.blocked?.(s, pe.ctx)) return undefined;
  const read = (): string => o.details?.(s, pe.ctx) || o.hint?.(s, pe.ctx) || '', raw = read(); if (!raw) return undefined;
  const text = rulerWords(s, eraFactionWords(s, hintLine(raw))), at = /(\d+)%/.exec(text), k = at ? restsOn(read, Number(at[1]) / 100) : undefined, words = wordLines(text);
  if (!k && !words.length && text.length < 30) return undefined;
  const [, p, won, lost] = /^(\d+%): (.*?); otherwise (.*)$/.exec(text) ?? [];
  return { lines: [...(p ? [{ k: p, t: won }, { k: 'Otherwise', t: lost }] : [{ t: text }]), ...skillLine(s, k), ...words] };
}
const KINDS: Record<string, (s: GameState, id: string) => Card | undefined> = { act: action, dec: decision, off: office, opt: (s, id) => answer(s, Number(id)) };
export function cardOf(s: GameState | null | undefined, key: string): Card | undefined {
  const at = key.indexOf(':'); if (!s || at < 0) return undefined;
  const c = KINDS[key.slice(0, at)]?.(s, key.slice(at + 1)); return c?.lines.length ? c : undefined;
}
