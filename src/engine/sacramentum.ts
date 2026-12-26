// The oath. Every recruit swore the sacramentum to his general: to obey, to follow, not to desert. In 216 BC, before
// Cannae, the tribunes made it a formal oath for the first time, administered by the state, where before the men
// had sworn it among themselves by centuries (Livy 22.38). After Marius took the landless into the legions, the
// oath to a general became the real bond of the army: Sulla's men marched on Rome with him, and in the civil wars
// soldiers swore to their commander by name, not to the Republic.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import * as fx from './effects';

const loy = (s: GameState, d: number) => { if (s.player.command) s.player.command.loyalty = clamp(s.player.command.loyalty + d, 0, 100); return `loyalty ${d >= 0 ? '+' : '−'}${Math.abs(d)}`; };
/** In the first months of a war command the levies swear to their new general. */
export function sacramentumMonthly(s: GameState): void {
  const c = s.player.command;
  if (!c || !c.war || c.imperial || imperialNames(s) || (c.months ?? 0) > 2 || s.flags.oathYear === s.year || s.gameOver || s.pending.length || !chance(s, 0.4)) return;
  s.flags.oathYear = s.year;
  s.pending.push({ eventId: 'sacramentum', ctx: {} });
}
export const personal = (s: GameState) => s.year >= -107;

const EV: Record<string, EventDef> = {
  sacramentum: {
    id: 'sacramentum', image: '✋', title: () => 'The Oath',
    valid: (s) => !!s.player.command,
    text: (s) => `The new levies stand in their centuries on the parade ground, ${s.month >= 5 && s.month <= 8 ? 'raw and sunburned' : 'raw, and red in the hands with cold'}, and the tribunes are ready to give them the oath. One man of each legion will speak the words, and the rest will step forward and say "Idem in me": the same for me. ${personal(s) ? 'Since Marius, the oath is the bond between a general and men who own nothing but what he gives them. Your senior tribune asks, very quietly, in whose name they are to swear.' : 'The words are old: to obey the man the People have sent, to follow where he leads, never to leave the ranks except to fetch a weapon or save a comrade.'}`,
    options: [
      { label: 'In the name of the Senate and People, as the old form says.', hint: () => 'Loyalty +3; the optimates +3',
        effect: (s) => fx.join('They swear to the Senate and the Roman People and to you, who lead them in the People\'s name. The old men in the Curia will hear of it, and approve.', loy(s, 3), fx.standing(s, 'optimates', 3)) },
      { label: 'In your name: to follow you, wherever you lead.', hint: (s) => `Loyalty +12; the optimates −6, dignitas −2: the Senate sees ${s.year >= -88 ? 'a Sulla' : 'a king'} in the making`,
        blocked: (s) => (!personal(s) ? 'Before Marius, no Roman army swears to a man.' : null), hidden: (s) => !personal(s),
        effect: (s) => fx.join(`They swear by your name, and roar it after the oath. Somewhere in the ranks a centurion who was with ${s.year >= -88 ? 'Sulla' : 'Marius in Africa'} is grinning.`, loy(s, 12), fx.standing(s, 'optimates', -6), fx.dignitas(s, -2)) },
      { label: 'Let them swear among themselves too, by centuries, as their grandfathers did.', hint: () => 'Loyalty +6: men keep faith with the comrades they swore to',
        effect: (s) => fx.join('After the formal oath each century swears its own: not to run, not to break ranks from fear, to stand by one another. It takes all afternoon, and it is worth it.', loy(s, 6)) },
    ],
  },
};
Object.assign(EVENTS, EV);
