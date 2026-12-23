// Freedom by will. A Roman could free his slaves in his will, and many did: a funeral followed by a crowd of new freedmen
// in felt caps was a fine show of a man's goodness, and the freedmen became the clients of his heirs. Augustus' lex
// Fufia Caninia of 2 BC capped how many a will could free (a third of a small household, a fifth of a great one, never
// more than a hundred), because the lists had grown so long (Gaius, Institutes 1.42–46).
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { age, houseHasMasks, player } from './util';
import * as fx from './effects';

export const capped = (s: GameState) => s.year >= -2;

export function testamentumMonthly(s: GameState): void {
  const pc = player(s);
  if (s.flags.testamentSeen || s.gameOver || pc.exiled || s.pending.length || age(s, pc) < 60 || !chance(s, 0.01)) return;
  s.flags.testamentSeen = 1;
  s.pending.push({ eventId: 'testamentum', ctx: {} });
}

const EV: Record<string, EventDef> = {
  testamentum: {
    id: 'testamentum', image: '🔓', title: () => 'Freedom in Your Will',
    text: (s) => `You are rewriting your will, with your oldest freedman holding the tablets. He has come to the part every master must decide: which of the household go free when you die. ${(s.player.generation ?? 1) > 1 || houseHasMasks(s) ? 'Your steward, who had the keys of this house before you were master of it.' : 'Your steward, who has had the keys since there was a door to lock.'} ${player(s).childrenIds.length ? 'The nurse who raised your children.' : 'The cook, who knows what you cannot eat.'} The boy who reads to you at night. The forty others whose names you are not quite sure of.\n\n${capped(s) ? `Under the lex Fufia Caninia${s.year < 14 ? ', which is new,' : ''} a will may free only a fraction of a great household, and never more than a hundred.` : 'The law sets no limit. Some men free them all, and their funerals are followed by a crowd in felt caps.'}`,
    options: [
      { label: 'Free them all.', labelFn: (s) => (capped(s) ? 'Free as many as the law allows.' : 'Free them all.'),
        hint: (s) => (capped(s) ? 'Clients +6 (your heir\'s, in time); popularity +2; your household\'s loyalty while you live (stress −4)' : 'Clients +12 (your heir\'s, in time); popularity +3; stress −4; dignitas −2: some think it vulgar display'),
        effect: (s) => (capped(s)
          ? fx.join('Your freedman writes the names until the law runs out. The household knows by evening, and the house has never been so quiet or so well kept.', fx.clients(s, 6), fx.popularity(s, 2), fx.stress(s, -4))
          : fx.join('Your freedman writes until his hand aches. Some of your friends think it showy. Your household does not.', fx.clients(s, 12), fx.popularity(s, 3), fx.stress(s, -4), fx.dignitas(s, -2))) },
      { label: 'Free the few who have earned it.', hint: () => 'Clients +4; stress −2', effect: (s) => fx.join(`The steward, the ${player(s).childrenIds.length ? 'nurse' : 'cook'}, the reader, and a dozen more. Your freedman writes their names carefully, and then, at your nod, his own nephew's.`, fx.clients(s, 4), fx.stress(s, -2)) },
      { label: 'Leave them all to your heir.', hint: () => 'Nothing changes; your heir inherits a full household', effect: () => 'Your freedman writes nothing, and is careful to show nothing on his face.' },
    ],
  },
};
Object.assign(EVENTS, EV);
