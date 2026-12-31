// The Twelve Tables by heart. Boys of the Republic learned the old law code as a "necessary song", chanting it at
// school; Cicero remembered doing so, and complained that by his day no one did (de legibus 2.9, 2.59). Schoolmasters
// beat their pupils: Horace's teacher Orbilius was "Orbilius of the rod" (Epistles 2.1.70).
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { age, player } from './util';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const cribChance = (s: GameState) => fx.checkChance(s, 'intrigue', 4);
const eligible = (s: GameState) => { const a = age(s, player(s)); return a >= 7 && a <= 11 && s.year < -60; };

const EV: Record<string, EventDef> = {
  child_tables: {
    id: 'child_tables', image: '📏', title: () => 'The Necessary Song',
    weight: (s) => (eligible(s) && !s.flags.tablesSeen && (!!s.player.schooling || (s.player.diplomas ?? []).includes('letters')) ? 1.5 : 0), cooldown: 999,
    valid: eligible,
    text: () => 'At the schoolmaster\'s, under an awning in the corner of the Forum, the boys chant the Twelve Tables every morning: "If he summons him to court, let him go. If he does not go, let the summoner call a witness, then seize him." Tomorrow each boy must stand and recite the whole of the Fourth Table alone. The schoolmaster keeps his rod on the bench beside him, where everyone can see it.',
    options: [
      { label: 'Learn every word by heart, by lamplight.', hint: () => 'Learning +1; stress +3; you will know the old law all your life',
        effect: (s) => { s.flags.tablesSeen = 1; return fx.join('You chant it to the lamp until your nurse takes the lamp away, then to the dark. In the morning it comes out whole.', fx.improve(s, 'learning'), fx.stress(s, 3)); } },
      { label: 'Have a slave boy whisper it from behind the awning.', hint: (s) => `${pct(cribChance(s))} it works (intrigue +1); otherwise you are caught and beaten in front of everyone (health −3, stress +5)`,
        effect: (s) => { s.flags.tablesSeen = 1; return chance(s, cribChance(s)) ? fx.join('Your slave lies under the awning with the tablet and breathes the words up to you. Nobody notices but the boy beside you, who will want something for it.', fx.improve(s, 'intrigue')) : fx.join('Halfway through the schoolmaster hears the second voice. The rod comes down six times, and the whole school counts aloud.', fx.health(s, -3), fx.stress(s, 5)); } },
      { label: 'Stand up and take the rod rather than learn it.', hint: () => 'Health −3; martial +1: the boys never forget that you did not cry',
        effect: (s) => { s.flags.tablesSeen = 1; return fx.join('You stand with your hands out and say nothing at all. The schoolmaster tires before you do.', fx.health(s, -3), fx.improve(s, 'martial')); } },
    ],
  },
};
Object.assign(EVENTS, EV);
