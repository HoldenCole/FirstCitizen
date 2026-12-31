// What the places are called, in the drawn hall, the drawn city, and where he is when he is not in Rome.
import { foeAtHome, isFar, type Spot } from '../engine/ring';
import { judgeWord } from '../engine/papilio';
import type { GameState } from '../engine/types';
import { gentes } from '../engine/util';

const ROME: Record<string, string> = { self: 'You', desk: 'The writing table', books: 'The books', chest: 'The strongbox', altar: 'The shrine', masks: 'The masks of the dead', couch: 'The dining couches', door: 'The callers', curia: 'The Curia', courts: 'The courts', rostra: 'The Rostra', market: 'The market', campus: 'Campus Martius', baths: 'The baths', circus: 'The Circus', subura: 'The Subura', temple: 'The temples', treasury: 'The treasury', docks: 'The docks', school: 'The school', palace: 'The Palatine', rival: 'A rival\'s door' };
type Kind = 'ranks' | 'command' | 'staff' | 'tent' | 'away';
const FAR: Record<Kind, Record<string, string>> = {
  ranks: { men: 'Your tentmates', ground: 'The drill ground', staff: 'The centurion', altar: 'The standards', desk: 'The tablets', gate: 'The camp gate' },
  command: { men: 'Your soldiers', ground: 'The field', staff: 'The tribunal', altar: 'The altar', desk: 'Letters to Rome', gate: 'The road' },
  staff: { men: 'The soldiers', ground: 'The frontier', staff: 'The governor\'s table', altar: 'The altar', desk: 'Letters to Rome', gate: 'The road' },
  tent: { men: 'The old hands', ground: 'The horse lines', staff: 'The general\'s table', altar: 'The standards', desk: 'The box of letters', gate: 'The road home' },
  away: { men: 'The people here', ground: 'The field', staff: 'The teachers', altar: 'The altar', desk: 'Letters to Rome', gate: 'The road' },
};
export const farKind = (s: GameState): Kind => (s.player.soldier ? 'ranks' : s.player.command ? 'command' : s.player.staffPost ? 'staff' : s.player.aide ? 'tent' : 'away');
export function spotName(s: GameState, spot: Spot): string {
  // to a centurion "the centurion" is himself (R852): who stands there is the man who judges him
  if (isFar(s) && spot === 'staff' && s.player.soldier) return judgeWord(s).replace(/^t/, 'T');
  if (isFar(s)) return spot === 'self' ? 'You' : FAR[farKind(s)][spot] ?? ROME[spot] ?? '';
  if (spot === 'temple' && s.year >= 392) return 'The churches';
  if (spot === 'rival') { const p = foeAtHome(s), f = p && s.families[p.familyId]; if (f) return `House of the ${gentes(f.nomen)}`; }
  return ROME[spot] ?? '';
}
