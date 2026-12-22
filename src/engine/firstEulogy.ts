// The boy's first speech. In 51 BC Octavian, aged eleven, gave the funeral speech for his grandmother Julia, Caesar's
// sister, from the Rostra (Suetonius, Augustus 8; Quintilian 12.6.1). A boy of a great house might be put up to speak
// for a dead woman of the family: the Forum watched to see what kind of man he would be.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { age, player, shortName } from './util';
import { absMonth } from './courts';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const RHETOR = 300;
export const coachedChance = (s: GameState) => fx.checkChance(s, 'oratory', 3);
export const heartChance = (s: GameState) => fx.checkChance(s, 'oratory', 7);

/** The dead of the house are carried out within days: the speech is asked for in the month she died, or the next. */
const justDead = (s: GameState, p: Person): boolean => p.deathYear !== undefined && (p.diedMonth === undefined ? p.deathYear >= s.year : absMonth(s) - (p.deathYear * 12 + p.diedMonth) <= 1);
/** A woman of your house just dead, to be praised. */
export const deadMatron = (s: GameState): Person | undefined =>
  Object.values(s.people).filter((p) => !p.alive && p.gender === 'f' && p.familyId === s.playerFamilyId && justDead(s, p) && (p.deathYear ?? 0) - p.birthYear >= 25)[0];
const eligible = (s: GameState) => { const a = age(s, player(s)); return a >= 10 && a <= 15 && !!deadMatron(s); };

const EV: Record<string, EventDef> = {
  child_eulogy: {
    id: 'child_eulogy', image: '🗣', title: () => 'Your first speech',
    weight: (s) => (eligible(s) && !s.flags.childEulogy ? 4 : 0), cooldown: 999,
    valid: eligible,
    text: (s) => `${shortName(deadMatron(s)!)} is to be buried, and the family has decided that you will give the funeral speech from the Rostra: the youngest of the house, in his boy's toga, praising the dead before the whole Forum. It has been done before. Everyone who matters will be there to see what kind of man you are going to be.\n\nYou have nine days.`,
    options: [
      { label: 'Learn a speech by heart with a Greek rhetor.', hint: (s) => `−${RHETOR}; ${pct(coachedChance(s))} it goes well (oratory +1, dignitas +3); otherwise you lose your place halfway (stress +4)`,
        blocked: (s) => (s.player.money < RHETOR ? 'The household cannot spare the fee' : null),
        effect: (s) => { s.flags.childEulogy = 1; return chance(s, coachedChance(s)) ? fx.join('You speak the rhetor\'s periods without a stumble, and old senators nod at each other.', fx.money(s, -RHETOR), fx.improve(s, 'oratory'), fx.dignitas(s, 3)) : fx.join('Halfway through, the rhetor\'s beautiful sentences leave you, and there is a long silence on the Rostra.', fx.money(s, -RHETOR), fx.stress(s, 4)); } },
      { label: 'Say what you remember of her, in your own words.', hint: (s) => `${pct(heartChance(s))} the Forum is moved (oratory +1, popularity +3); otherwise it is short and plain (stress +2)`,
        effect: (s) => { s.flags.childEulogy = 1; return chance(s, heartChance(s)) ? fx.join('You tell them about her hands, and her stories, and the women in the crowd weep openly. Men remember it years later.', fx.improve(s, 'oratory'), fx.popularity(s, 3)) : fx.join('It is short and plain and over very quickly. Your uncle pats your shoulder.', fx.stress(s, 2)); } },
      { label: 'Ask your uncle to speak instead.', hint: () => 'Nothing ventured', effect: (s) => { s.flags.childEulogy = 1; return 'Your uncle speaks, at great length. You stand beside him and look solemn.'; } },
    ],
  },
};
Object.assign(EVENTS, EV);
