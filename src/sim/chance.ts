// How chance plays (R726): lives of several stations played by bot, and in them how many events lie open in a month, how many
// come in a year and with how many words, whether any comes twice, how much two lives of the same start share, and the longest
// stretch without a window. The whole of it: FORS_MEASURE=1 npx vitest run tests/r726.test.ts -t measure
import type { GameState } from '../engine/types';
import { beginFortuna, openNow } from '../engine/fortuna';
import { FORS } from '../data/fortuna/index';
import { setQuiet, shortText } from '../engine/quies';
import { measure, readLife, words, type Life } from './meter';

export interface Chance { life: string; years: number; open: number; least: number; most: number; events: number; words: number; allWords: number; windows: number; quiet: number; twice: number; gap: number; great: number; ids: string[] }
/** One life; `gap` counts the months in which neither a window opened nor a sight showed in the city. */
export function chanceLife(l: Life, years = 20, heard?: Record<string, number>): Chance {
  let last = -1; const open: number[] = [], ids: string[] = [], at = new Set<number>(); let said = 0;
  const look = (s: GameState): void => { const m = s.stats.monthsPlayed; if (m === last) return; last = m; if (m % 5 === 0) open.push(openNow(s).length); };
  const r = readLife(l, years, (s, pe, full) => { look(s); const t = shortText(s, pe, full); at.add(s.stats.monthsPlayed); if (FORS[pe.eventId]) { ids.push(pe.eventId); said += words(t); } return t; }, (s) => { setQuiet(s, true); if (heard) s.heard = heard; beginFortuna(s); });
  const seen = [...at].sort((a, b) => a - b), gap = seen.reduce((a, m, i) => Math.max(a, m - (seen[i - 1] ?? 0)), 0), m = measure(r);
  return { life: l.name, years: r.years, open: Math.round(open.reduce((a, b) => a + b, 0) / Math.max(1, open.length)), least: Math.min(...open), most: Math.max(...open), events: Math.round(ids.length / r.years * 10) / 10, words: Math.round(said / r.years), allWords: m.words, windows: m.windows, quiet: m.quiet, twice: ids.length - new Set(ids).size, gap, great: ids.filter((id) => FORS[id].great).length, ids };
}
/** The part of the shorter life's events that the other met too. */
export function shared(a: Chance, b: Chance): number { const x = new Set(a.ids), y = new Set(b.ids); return [...x].filter((id) => y.has(id)).length / Math.max(1, Math.min(x.size, y.size)); }
