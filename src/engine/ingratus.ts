// The ungrateful freedman. A slave freed by his master became his client: he owed obsequium (respect), operae (days
// of work he had promised at his freeing), and in law could not sue his patron without leave. An ungrateful freedman
// could be accused before the consul; under Claudius he could be returned to slavery (Suetonius, Claudius 25), and in
// AD 56 the Senate debated giving every patron that right; Nero refused a general law (Tacitus, Annals 13.26-27).
import type { GameState, Servant } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import * as fx from './effects';
import { age, player } from './util';
import { TOGA_AGE } from './childState';
import { household } from './householdState';

export const MEND = 800;
const sv = (s: GameState, c: Record<string, unknown>): Servant | undefined => household(s).find((x) => x.id === String(c.id) && x.freed);
const reenslave = (s: GameState) => s.year >= 41;

export function ingratusMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled || age(s, player(s)) < TOGA_AGE || (s.flags.ingratusYear !== undefined && s.year - s.flags.ingratusYear < 8)) return;
  const x = household(s).filter((h) => h.freed && h.loyalty < 40).sort((a, b) => a.loyalty - b.loyalty)[0];
  if (!x || !chance(s, 0.02)) return;
  s.flags.ingratusYear = s.year;
  s.pending.push({ eventId: 'ingratus', ctx: { id: x.id } });
}

const EV: Record<string, EventDef> = {
  ingratus: {
    id: 'ingratus', image: '😤', title: () => 'An ungrateful freedman',
    valid: (s, c) => !!sv(s, c),
    text: (s, c) => `${sv(s, c)!.name}, whom you freed, has refused the days of work he swore to give you when you set him free, and has been heard in a wine-shop calling you a tyrant who still thinks he owns him. Your other freedmen are watching to see what you do.${reenslave(s) ? ' Since the divine Claudius, a patron may ask the consul to return an ungrateful freedman to slavery.' : ''}`,
    options: [
      { label: 'Accuse him before the consul as ungrateful.', labelFn: (s) => (reenslave(s) ? 'Ask the consul to return him to slavery.' : s.year < -27 ? 'Turn him out of your house and your clientela.' : 'Accuse him before the consul as ungrateful.'),
        hint: (s) => (reenslave(s) ? 'He is a slave again (loyalty 10); dignitas +1; your other freedmen fall into line (their loyalty +5)' : (s.year < -27 ? 'He is turned out of your house and household' : 'He is banished from Rome and leaves your household') + '; dignitas +2; your other freedmen fall into line (their loyalty +5)'),
        effect: (s, c) => {
          const x = sv(s, c)!;
          for (const h of household(s)) if (h.freed && h !== x) h.loyalty = clamp(h.loyalty + 5, 0, 100);
          if (reenslave(s)) { x.freed = false; x.loyalty = 10; return fx.join(`The consul hears you for a quarter of an hour. ${x.name} goes back to the slaves' quarters in chains.`, fx.dignitas(s, 1), 'your freedmen\'s loyalty +5'); }
          s.player.household = household(s).filter((h) => h !== x);
          return fx.join(s.year < -27 ? `You strike ${x.name} from your rolls before the household and forbid him your door; no patron in Rome will take him up.` : `The consul banishes ${x.name} beyond the hundredth milestone. He leaves your household and Rome together.`, fx.dignitas(s, 2), 'your freedmen\'s loyalty +5');
        } },
      { label: `Call him in and settle it with a gift (${MEND}).`, hint: () => `−${MEND}; his loyalty +30`,
        blocked: (s) => (s.player.money < MEND ? `You need ${MEND} denarii.` : null),
        effect: (s, c) => { const x = sv(s, c)!; x.loyalty = clamp(x.loyalty + 30, 0, 100); return fx.join(`You talk to ${x.name} like a man, not a master, and put a purse in his hand. He comes back to work the next day, embarrassed.`, fx.money(s, -MEND), `${x.name}'s loyalty +30`); } },
      { label: 'Let it pass.', hint: () => 'Dignitas −2; your other freedmen grow bolder (their loyalty −5)',
        effect: (s, c) => { const x = sv(s, c)!; for (const h of household(s)) if (h.freed && h !== x) h.loyalty = clamp(h.loyalty - 5, 0, 100); return fx.join('You do nothing. The wine-shop story improves with each telling.', fx.dignitas(s, -2), 'your freedmen\'s loyalty −5'); } },
    ],
  },
};
Object.assign(EVENTS, EV);
