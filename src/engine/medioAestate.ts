// The further midsummer scenes of a soldier's post (R608): the words are data/medioAestate.ts, and engine/season.ts chooses.
import { EVENTS } from './events';
import { MIDSUMMER } from '../data/medioAestate';
import { told } from './scenae';

/** Every midsummer scene of a post, its first one (engine/season.ts `moments`) and those told here. */
export const midsummerOf = (role: string): string[] =>
  [`moment_${role}`, ...Object.keys(MIDSUMMER).filter((k) => MIDSUMMER[k].role === role)].filter((k) => !!EVENTS[k]);

for (const [id, m] of Object.entries(MIDSUMMER)) {
  EVENTS[id] = told({ id, image: m.image, title: () => m.title, valid: (s) => (s.player.soldier?.role ?? 'line') === m.role && !!s.player.soldier }, { beat: () => m });
}
