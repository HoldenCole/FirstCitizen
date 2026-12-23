// Was he there himself? (R570) What the head of the house did on a great day stands in his record (GameState.arcs,
// engine/arcs.ts): a man who struck Caesar, or held the doors for those who did, is not told of it as news three months
// later, is not consoled as a bystander, and does not come home while Caesar's heirs hold Rome. Pure; registers no events.
import type { GameState } from './types';
import { headSinceOf } from './iterVitae';

const stood = (s: GameState, arc: string, re: RegExp): boolean => {
  const since = headSinceOf(s);
  return !!s.arcs?.[arc]?.stances.some((x) => { const m = /, (?:(\d+) BC|AD (\d+))$/.exec(x); return re.test(x) && (!m || (m[1] ? -Number(m[1]) : Number(m[2])) > since); });
};
/** One of the men of the Ides: he struck, or he held the doors for them. */
export const struckOnIdes = (s: GameState): boolean => stood(s, 'ides', /^(Struck at Caesar|Held the doors)/);
/** He was in the city on the day, whatever he did on it. */
export const thereOnIdes = (s: GameState): boolean => struckOnIdes(s) || stood(s, 'ides', /^(Sent Caesar a warning|Stayed home) .*Ides of March|^Stayed home on the Ides/);
/** He went into exile with Cicero, in 58 BC. */
export const wentWithCicero = (s: GameState): boolean => stood(s, 'catiline_echo', /^Went into exile with Cicero/);
