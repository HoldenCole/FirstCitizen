// How much a player reads (R717): a few lives played by bot, and every window that opens in them counted, with its words.
// `npm test` holds the ordinary game to the limits (tests/r717.test.ts).
import type { Background, GameState, PendingEvent } from '../engine/types';
import { createNewGame } from '../engine/newgame';
import { EVENTS } from '../engine/events';
import { stageAsk } from '../engine/stage';
import { holdCount } from '../engine/electionEve';
import { knownShare, sentenceKeys } from '../engine/brevis';
import { rulerWords } from '../engine/rulerWords';
import { botMonth, watch, type Persona } from './bots';

export interface Life { name: string; scenario?: string; background: Background; persona: Persona; seed: number; startAge?: number }
export const LIVES: Life[] = [
  { name: 'Gracchi, nobleman', scenario: 'gracchi', background: 'nobilis', persona: 'careerist', seed: 4242 },
  { name: 'Last Generation, new man', scenario: 'catiline', background: 'novus', persona: 'careerist', seed: 1717 },
  { name: 'Trajan, senator\'s son', scenario: 'trajan', background: 'nobilis', persona: 'careerist', seed: 99 },
  { name: 'Hannibal, plebeian', scenario: 'hannibal', background: 'plebs', persona: 'warlord', seed: 311 },
  { name: 'Tiberius, trader', scenario: 'tiberius', background: 'plebs', persona: 'merchant', seed: 58 },
  { name: 'Constantine, patrician', scenario: 'constantine', background: 'patrician', persona: 'careerist', seed: 733 },
];
export interface Seen { id: string; title: string; text: string; full: string; year: number; month: number; result: string; options: number; /** a further step of the scene that was open: the same window goes on */ on?: boolean; month0: number }
export const words = (t: string): number => t.replace(/<[^>]*>/g, ' ').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
/** what the window shows: the whole telling, or whatever `short` makes of it */
export type Telling = (s: GameState, pe: PendingEvent, full: string) => string;

export interface Reading { life: string; years: number; seen: Seen[]; months: number; quiet: number }
export function readLife(l: Life, years = 10, telling: Telling = (_s, _pe, t) => t, begin?: (s: GameState) => void): Reading {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Valerius', background: l.background, scenario: l.scenario, seed: l.seed, startAge: l.startAge });
  begin?.(s);
  const seen: Seen[] = []; let kind: string | undefined;
  watch.shown = (g) => {
    const pe = g.pending[0], ev = EVENTS[pe.eventId], full = rulerWords(g, ev.text(g, pe.ctx));
    const stage = stageAsk(g, pe)?.kind, now = g.year * 12 + g.month, last = seen[seen.length - 1];
    const on = !!last && last.month0 === now && (!!stage && stage === kind || !!ev.goesOn && Number(pe.ctx.turn) > 1);
    kind = stage;
    seen.push({ on, month0: now, id: pe.eventId, title: rulerWords(g, ev.title(g, pe.ctx)), full, text: telling(g, pe, full), year: g.year, month: g.month, result: '', options: ev.options.filter((o) => !o.hidden?.(g, pe.ctx)).length });
  };
  watch.told = (g, t) => { const x = seen[seen.length - 1]; x.result = t; holdCount(g, x.id); }; // the votes are counted at once, as in the window (ui/stage.tsx)
  let months = 0, quiet = 0;
  try { for (; months < years * 12 && !s.gameOver; months++) { const n = seen.length; botMonth(s, l.persona); if (seen.length === n) quiet++; } } finally { delete watch.shown; delete watch.told; }
  return { life: l.name, years: months / 12, seen, months, quiet };
}
export interface Meter { windows: number; words: number; results: number; median: number; longest: number; quiet: number; /** windows that opened again with the same words */ twice: number }
const middle = (a: number[]): number => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)] ?? 0; };
export function measure(r: Reading): Meter {
  const w = r.seen.map((x) => words(x.text)), per = (n: number) => Math.round(n / r.years * 10) / 10;
  return { windows: per(r.seen.filter((x) => !x.on).length), words: Math.round(w.reduce((a, b) => a + b, 0) / r.years), results: Math.round(r.seen.reduce((a, x) => a + words(x.result), 0) / r.years), median: middle(w), longest: Math.max(0, ...w), quiet: Math.round(100 * r.quiet / r.months), twice: again(r).reduce((a, x) => a + x.times, 0) };
}
/** Every window whose words (names and figures apart) had for the greater part been read before in the same life. */
export function again(r: Reading): { id: string; title: string; times: number; text: string }[] {
  const by = new Map<string, { id: string; title: string; times: number; text: string }>(), known = new Set<string>();
  for (const x of r.seen) {
    if (words(x.text) >= 8 && knownShare(x.text, known) >= 0.6) { const at = by.get(x.id); if (at) at.times++; else by.set(x.id, { id: x.id, title: x.title, times: 1, text: x.text }); }
    for (const k of sentenceKeys(x.text)) known.add(k);
  }
  return [...by.values()].sort((a, b) => b.times - a.times);
}
/** The scenes that came most often, whatever their words. */
export function often(r: Reading): [string, number][] {
  const n = new Map<string, number>(); for (const x of r.seen) n.set(x.id, (n.get(x.id) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]);
}
