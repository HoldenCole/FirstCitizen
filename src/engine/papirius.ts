// Papirius Praetextatus (Gellius 1.23). Senators once brought their sons, still in the purple-bordered toga, into the
// Senate house to learn its ways. One day the Fathers put off a debate to the morrow and swore the boys to silence.
// Young Papirius's mother pressed him to tell what had been discussed; he said the Senate had debated whether it
// would be better for a man to have two wives or a woman two husbands. Next morning the matrons of Rome besieged
// the Curia, begging that a woman might have two husbands. The Senate laughed, praised the boy, and ended the custom
// for every boy but him: he alone might come, and was called Praetextatus ever after.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { isWard, guardianOf } from './childState';
import { addOpinion, age, player, shortName } from './util';
import { ofStanding } from './station';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const inventChance = (s: GameState) => fx.checkChance(s, 'intrigue', 6);

// the custom lapsed after Papirius, and Augustus revived it (Suetonius, Augustus 38.2): so any age, but the boy needs a mother to ask
const motherAlive = (s: GameState) => { const id = player(s).motherId; return !!(id && s.people[id]?.alive); };
const eligible = (s: GameState) => { const g = guardianOf(s); const a = age(s, player(s)); return isWard(s) && ofStanding(s) && !!g?.alive && g.senator && a >= 9 && a <= 14 && motherAlive(s); };

const EV: Record<string, EventDef> = {
  child_papirius: {
    id: 'child_papirius', image: '🤫', title: () => 'The Secret of the Senate',
    weight: (s) => (eligible(s) && !s.flags.papiriusSeen ? 1.2 : 0), cooldown: 999,
    text: (s) => { const g = guardianOf(s); return `${g ? shortName(g) : 'Your guardian'} takes you into the Senate house today, in your purple-bordered boy's toga, to sit on a stool at his feet and learn how Rome is governed. The debate runs late, and the consul puts it off to tomorrow; before the doors open he swears the boys in the house to silence.\n\nAt dinner your mother wants to know what the Fathers discussed. She asks nicely. Then she asks again, less nicely. She is not going to stop asking.`; },
    valid: (s) => eligible(s),
    options: [
      { label: 'Tell her it is the Senate\'s secret, and keep it.', hint: () => 'Your guardian\'s opinion +10; dignitas +2 (he tells the Fathers); stress +3 (a cold week at home)',
        effect: (s) => { s.flags.papiriusSeen = 1; const g = guardianOf(s); if (g) addOpinion(g, 10, 'you kept the Senate\'s secret'); return fx.join('You say that you swore, and that is all you say. Your mother does not speak to you for a week. Your guardian tells the story in the Senate house with some pride.', g ? `${shortName(g)}'s opinion +10` : '', fx.dignitas(s, 2), fx.stress(s, 3)); } },
      { label: 'Invent a debate: whether a man should have two wives, or a woman two husbands.', hint: (s) => `Intrigue check ${pct(inventChance(s))}: she believes it, the matrons storm the Curia, the Senate laughs and praises you (dignitas +5, intrigue +1, your guardian's opinion +5); otherwise she sees through it (intrigue +1, stress +3)`,
        effect: (s) => {
          s.flags.papiriusSeen = 1;
          if (fx.roll(s, inventChance(s))) { const g = guardianOf(s); if (g) addOpinion(g, 5, 'you made the Senate laugh'); return fx.join('Your mother goes pale, and out. In the morning the matrons of Rome crowd the steps of the Curia, begging the Fathers that a woman may have two husbands rather than a man two wives. The Senate learns why, and laughs until the consul has to sit down. They decide that boys will no longer be brought into the house: all but you.', g ? `${shortName(g)}'s opinion +5` : '', fx.dignitas(s, 5), fx.improve(s, 'intrigue')); }
          return fx.join('Your mother looks at you for a long moment and says, "Try again." You do not. But you have learned that a good lie needs a better face.', fx.improve(s, 'intrigue'), fx.stress(s, 3));
        } },
      { label: 'Tell her what was said.', hint: () => 'Your guardian\'s opinion −15 (she repeats it); you are not taken to the Senate again',
        effect: (s) => { s.flags.papiriusSeen = 1; const g = guardianOf(s); if (g) addOpinion(g, -15, 'you told the Senate\'s secret'); return fx.join('She is very pleased with you, and tells three friends before dinner is over. By the morning the debate is all over the Forum, and your guardian knows exactly how.', g ? `${shortName(g)}'s opinion −15` : ''); } },
    ],
  },
};
Object.assign(EVENTS, EV);
