// The nurse. Rich Roman babies were usually given to a wet-nurse, a slave or a hired freedwoman. Moralists objected:
// Tacitus praised the old days when a child was raised "in the lap of his own mother" (Dialogus 28), and Favorinus told
// a new grandmother that a mother who will not nurse is half a mother (Gellius 12.1). Quintilian said that above all
// the nurse must speak correctly, for the child will learn her words first (1.1.4). A nurse's own son, the foster
// brother, often grew up as the boy's lifelong companion.
import { hasSlaves } from './house';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { shortName } from './util';
import * as fx from './effects';

export const GREEK = 1500;

const kid = (s: GameState, c: Record<string, unknown>) => s.people[String(c.childId)];
const mother = (s: GameState, c: Record<string, unknown>) => s.people[kid(s, c)?.motherId ?? ''];

const EV: Record<string, EventDef> = {
  birth_nurse: {
    id: 'birth_nurse', image: '🍼', title: () => 'The Nurse',
    valid: (s, c) => !!kid(s, c)?.alive,
    text: (s, c) => { const k = kid(s, c); const m = mother(s, c); const him = k.gender === 'f' ? 'her' : 'him'; return `The question every house asks: who will nurse ${shortName(k)}? ${m?.alive ? `${shortName(m)} could nurse ${him} herself, as the mothers of the old Republic did, and as the philosophers keep saying a good mother should.` : 'The child\'s mother is dead.'} The rich hire a Greek woman, so the child's first words are good ones. Most houses simply give the baby to a slave woman who has one of her own, and the two children grow up together.`; },
    options: [
      { label: 'Let the mother nurse the child herself.', hint: () => 'The child\'s health +10; the mother\'s health −5',
        blocked: (s, c) => (!mother(s, c)?.alive ? 'The child\'s mother is dead' : null), hidden: (s, c) => !mother(s, c)?.alive,
        effect: (s, c) => { const k = kid(s, c); const m = mother(s, c); k.health = Math.min(100, k.health + 10); m.health = Math.max(1, m.health - 5); return `${shortName(m)} keeps the child with her day and night. Her friends think it very old-fashioned. (${shortName(k)}'s health +10; ${shortName(m)}'s health −5)`; } },
      { label: 'Hire a well-spoken Greek nurse.', hint: () => `−${GREEK.toLocaleString()} denarii; the child's oratory +1 (the first words are good ones)`,
        blocked: (s) => (s.player.money < GREEK ? 'Not enough money' : null),
        effect: (s, c) => { const k = kid(s, c); k.stats.oratory = Math.min(25, k.stats.oratory + 1); return fx.join(`A freedwoman from Athens, with a voice like an actress, sings ${shortName(k)} to sleep in Greek.`, fx.money(s, -GREEK), `${shortName(k)}'s oratory +1`); } },
      { label: 'Give the child to a slave woman of the house.', blocked: (s) => (hasSlaves(s) ? null : 'There is no slave in your house.'), hint: () => 'No cost; the nurse\'s own child grows up as a foster-brother, loyal for life (the child\'s intrigue +1)',
        effect: (s, c) => { const k = kid(s, c); k.stats.intrigue = Math.min(25, k.stats.intrigue + 1); return `The child goes to the nursery with the steward's wife, who has a baby of her own. The two will grow up sharing everything, including secrets. (${shortName(k)}'s intrigue +1)`; } },
    ],
  },
};
Object.assign(EVENTS, EV);
