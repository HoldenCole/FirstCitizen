// The blind old man. Appius Claudius, censor of the road and the aqueduct, went blind in old age and was called
// Caecus; when the Senate leaned toward peace with Pyrrhus in 280 BC he had his sons carry him into the Curia, and
// shamed it into fighting on (Plutarch, Pyrrhus 19). Others in their darkness kept a reader slave by the bed and
// went on with their books, as the elder Pliny's friends did with their eyes still whole.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { aetasQuiet } from './oldAgeState';
import * as fx from './effects';
import { age, player } from './util';

export const READER = 2000;

export function caecusMonthly(s: GameState): void {
  const pc = player(s);
  if (!aetasQuiet(s) || s.flags.caecusSeen || age(s, pc) < 66 || pc.traits.includes('blind') || s.gameOver || s.pending.length || !chance(s, 0.002)) return;
  s.flags.caecusSeen = 1;
  s.pending.push({ eventId: 'caecus', ctx: {} });
}

const EV: Record<string, EventDef> = {
  caecus: {
    id: 'caecus', image: '🌫', title: () => 'The light goes',
    text: (s) => `It has been coming for a year, a mist at the edges that the oculist's salves did nothing for. Now you wake and cannot tell whether the shutters are open. Your steward reads you the day's letters; ${s.people[player(s).spouseId ?? '']?.alive ? 'your wife' : 'a slave'} takes your arm at the stairs. The doctor says, kindly, that it will not come back. You are not dead, and you are not done.`,
    options: [
      { label: 'Have yourself carried into the Curia, as Appius Claudius did.', hint: () => 'Gain Blind (you can no longer lead armies); dignitas +6 and influence +5 for a man who will not be put away; stress +8',
        blocked: (s) => (!player(s).senator ? 'Only a senator has a seat in the Curia' : null),
        effect: (s) => fx.join('The first time they carry you through the bronze doors the Senate goes quiet. You speak from memory, as you always did. They find they listen harder to a blind man.', fx.addTrait(s, 'blind'), fx.dignitas(s, 6), fx.influence(s, 5), fx.stress(s, 8)) },
      { label: `Buy a Greek reader and go on with your books (${READER}).`, hint: () => `Gain Blind; −${READER}; stress −6, learning improves`,
        blocked: (s) => (s.player.money < READER ? `You need ${READER} denarii.` : null),
        effect: (s) => fx.join('Philon reads to you morning and evening in a voice like oil, and you dictate notes on everything. Your memory, which had nothing to do before, becomes a marvel.', fx.addTrait(s, 'blind'), fx.money(s, -READER), fx.stress(s, -6), fx.improve(s, 'learning')) },
      { label: 'Withdraw to the country and let the world go on without you.', hint: () => 'Gain Blind; stress −12; influence −10',
        effect: (s) => fx.join('You go down to the farm and sit in the sun, listening to the bees and the slaves at the vines. Rome stops sending letters sooner than you expected.', fx.addTrait(s, 'blind'), fx.stress(s, -12), fx.influence(s, -10)) },
    ],
  },
};
Object.assign(EVENTS, EV);
