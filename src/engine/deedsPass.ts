// A deed stays with the man who did it (R710). When the house passes on, what its people remember of the old head ("You kept
// his estate for him") is retold as his ("Your father kept his estate for him"), so that nothing which reads it back, the
// best thing you have done, the talk of a friend, a witness in court, gives the son his father's guardianship. Rolls no
// dice, and changes nothing that anybody feels.
import type { GameState } from './types';
import { inheritWhy, kinWhy } from './bonds';

/** In his words: "You …", "What you said, and how". What is only near him ("Your house", "Your rank") passes with the house. */
const HIS_DEED = /\byou\b/i;
/** `tie` is what the old head was to the new one: "father", "brother", "uncle". */
export function deedsPass(s: GameState, tie: string): void {
  const father = /father$/.test(tie) && !/grand/.test(tie), t = /^(kinsman|kinswoman|former|step)/.test(tie) ? 'kinsman' : tie;
  for (const p of Object.values(s.people)) {
    if (!p.opMods?.length || p.id === s.playerId) continue;
    for (const m of p.opMods) {
      if (!HIS_DEED.test(m.r)) continue;
      const told = father ? inheritWhy(m.r, 'yours') : kinWhy(m.r, t);
      m.r = /^[A-Z]/.test(m.r) ? told.charAt(0).toUpperCase() + told.slice(1) : told;
    }
  }
}
