import { it, expect } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';

// Hints whose text depends on ctx (or on state a fresh game lacks) and so render
// empty/undefined/NaN with ctx {}; their real hints carry numbers.
const CTX_DEPENDENT = [
  'election_eve', // smear hint is '' when no named rival stands (the option is then blocked)
  'inst_rationes', // c.x, the year's money, and the man himself (c.n)
  'letter', // keyed by c.kind
  'library_offer', // c.cost / c.vols
  'ordination', // c.rank
  'race_laps', 'race_turn', 'race_end', // c.stake, c.gain, c.p (r574 checks their figures)
  'soldier_promotion', // '' unless the player is a serving soldier
];

const TOUCHES = /\.(money|dignitas|popularity|influence|stress|health|clients|standing)\(/;

it('every hint of an option that changes a visible stat states a number', () => {
  const missing: string[] = [];
  for (const [id, e] of Object.entries(EVENTS)) {
    if (CTX_DEPENDENT.includes(id) || !Array.isArray(e.options)) continue;
    for (const o of e.options) {
      if (!o.hint || !TOUCHES.test(o.effect.toString())) continue;
      let text: string;
      try {
        const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 1, scenario: 'social' });
        text = String(o.hint(s, {}));
      } catch {
        continue;
      }
      if (!/\d/.test(text)) missing.push(`${id}: ${o.label} => ${text}`);
    }
  }
  expect(missing).toEqual([]);
});
