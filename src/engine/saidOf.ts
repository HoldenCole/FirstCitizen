// No choice gives back numbers alone (R545e). An answer that says nothing of what happened has its sentence from
// data/sentences.ts, set before the sums.
import { AGAIN, SENTENCES } from '../data/sentences';
import * as fx from './effects';

/** What is left of a result when the sums are taken out: "+4 Popularity. Pietas +3" leaves nothing. */
export function wordsOf(out: string): string[] {
  return out.replace(/\([^)]*\)/g, '').split(/,\s+|\.\s+|\.$|;\s*|:\s+/).map((x) => x.trim())
    .filter((x) => x && !/[+−×]\s?[\d.]/.test(x) && !/^(Influence is|Influence can|Popularity|Stress already|Health can|Stress can|You are a master)/.test(x) && /[a-z]/i.test(x));
}
export const wordless = (out: string): boolean => wordsOf(out).join(' ').split(/\s+/).filter(Boolean).length < 3;

/** The result of answer i of the scene, with its sentence if it came back without one. */
export function saidOf(id: string, i: number, out: string, month = 0): string {
  const key = `${id}#${i}`, all = [SENTENCES[key], ...(AGAIN[key] ?? [])], t = all[(Math.imul(month + 1, 2654435761) >>> 8) % all.length];
  return t && wordless(out) ? fx.join(t, out) : out;
}
