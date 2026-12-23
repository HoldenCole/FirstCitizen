// What came of a deed, in a dozen words at most: the first thing that happened, and the figures. The whole of it is in the
// day-book, and one press away (ui/ring.tsx).
import { readResult, type Fact } from './facts';
import { firstSentence } from './logFold';

export const MOST = 12;
export const wordsIn = (t: string): number => t.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
/** Cuts a sentence that is too long where it takes breath; what cannot be cut there is left out. */
export function shortened(t: string, most = MOST): string {
  const one = t.trim();
  if (wordsIn(one) <= most) return one;
  let got = '';
  for (const m of one.matchAll(/[,;:](?= )|(?<=[a-z]{4})\.(?= )/g)) { const part = one.slice(0, m.index); if (wordsIn(part) > most) break; if (wordsIn(part) >= 3) got = part; }
  if (!got) return '';
  const open = (got.match(/[“"]/g)?.length ?? 0) - (got.match(/”/g)?.length ?? 0); // a speech cut short is no speech
  return open % 2 ? '' : `${got}.`;
}
export interface Brief { line: string; facts: Fact[]; /** there is more to read than is shown */ more: boolean }
export function brief(text: string): Brief {
  const o = readResult(text), part = o.prose.split('\n\n')[0] ?? '', lead = firstSentence(part), cut = (x: string): string => shortened(x).replace(/([a-z]{4}[.!?]) (?:\S+ )?\S+\.$/, '$1');
  // a bare name says nothing: then the sentence after it is the answer
  const one = cut(lead), next = one && wordsIn(one) <= 3 && part.startsWith(one) ? cut(firstSentence(part.slice(one.length).trim())) : '', line = next || one;
  return { line, facts: o.facts.slice(0, 4), more: wordsIn(o.prose) > wordsIn(line) + 2 || o.facts.length > 4 };
}
/** Did it go well? His own feeling first, then the figures. */
export function wentWell(b: Brief, feeling: number): boolean | undefined {
  if (feeling) return feeling > 0;
  const n = b.facts.reduce((k, f) => k + (f.cls === 'up' ? 1 : f.cls === 'down' ? -1 : 0), 0);
  return n ? n > 0 : undefined;
}
