// The ages of the people of the household (R711). A servant bought by name had a skill and a loyalty and never grew old. His age when
// he came is worked out from his name in the list, always the same; a boy who was brought up in the house has his own. Pure.
import type { GameState, Servant, ServantRole } from './types';
import { steady } from './intima';

const CAME: Record<ServantRole, [number, number]> = { vilicus: [28, 40], dispensator: [26, 40], medicus: [32, 46], scriba: [20, 34], nomenclator: [22, 36], paedagogus: [34, 48] };
const now = (s: GameState): number => s.year * 12 + s.month;
export const yearsHere = (s: GameState, x: Servant): number => Math.max(0, Math.floor((now(s) - x.since) / 12));
export function ageOf(s: GameState, x: Servant): number {
  const [lo, hi] = CAME[x.role];
  return (x.came ?? lo + Math.floor(steady(x.id, x.name, 'age') * (hi - lo + 1))) + yearsHere(s, x);
}
/** The year of his age in which he dies in his bed, if nothing else has happened to him: from 63 to 79. */
export const lastYear = (x: Servant): number => 63 + Math.floor(steady(x.id, x.name, 'end') * 17);
