// Which of the two armies of 218 BC a conscript of that spring stands in (R555; the sources are in data/novicius.ts). A leaf:
// engine/soldier.ts reads it for the days on the Trebia and by Lake Trasimene, engine/novicius.ts sets it.
import type { GameState } from './types';

export type Legion218 = 'semp' | 'atil';
export const legionOf = (s: GameState): Legion218 | undefined => (s.sflags.noviciusLegion === 'semp' || s.sflags.noviciusLegion === 'atil' ? s.sflags.noviciusLegion : undefined);
/** Both armies went to Flaminius in the spring of 217: two legions from Sempronius, two from Atilius (Livy 21.63.15). */
export function legionLine(s: GameState, c: Record<string, string | number>): string {
  const l = legionOf(s);
  if (!l || c.hw !== 'hannibal' || c.again) return '';
  if (c.ch === 'trebia') return l === 'semp'
    ? ' Yours is one of the legions that came up from Sicily in forty days. Nobody has beaten it yet, and it is a good deal more eager than you are.'
    : ' Yours is one of the legions that have been beaten once already, by the Ticinus. Scipio is lying in his tent with the wound, and has said that one ought to wait, and it is not his day to command.';
  if (c.ch === 'trasimene') return l === 'semp'
    ? ' You are Flaminius\' men now. He had you from Sempronius in the spring, with the holes from the Trebia filled up with boys.'
    : ' You are Flaminius\' men now. He had you from the praetor Atilius, who had you from the plough, and that was a year ago, and there are not many left who remember it.';
  return '';
}
