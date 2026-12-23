// The pestilence from the East. In AD 165 the army of Lucius Verus sacked Seleucia on the Tigris, and the story was
// that a soldier opened a golden casket in the temple of Apollo and let out the plague. The legions carried it home;
// by 166 it was in Rome, and it came back again and again for twenty years, killing perhaps a tenth of the empire.
// Galen, who saw it, fled the city for Pergamum; Marcus Aurelius stayed, buried the poor at public expense, and in
// the end sold the palace furniture at auction to pay for the wars (Historia Augusta, Marcus 13, 17).
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { player } from './util';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const STAY_SICK = 0.2;
export const BURY = 4000;
export const YEARS = [166, 167, 168, 178, 179, 189];

export function antoninePlagueMonthly(s: GameState): void {
  const pc = player(s);
  if (!YEARS.includes(s.year) || (s.flags.antPlagueSeen && s.year - s.flags.antPlagueSeen < 8) || !s.player.inRome || pc.exiled || s.gameOver || s.pending.length || !chance(s, 0.1)) return;
  s.flags.antPlagueSeen = s.year;
  s.pending.push({ eventId: 'antonine_plague', ctx: {} });
}

const EV: Record<string, EventDef> = {
  antonine_plague: {
    id: 'antonine_plague', image: '⚰', title: () => 'The Pestilence from the East',
    valid: (s) => s.player.inRome && !player(s).exiled,
    text: (s) => `It came home with the legions from the East${s.year >= 178 ? ', and it has come back' : ''}: a fever, then black pustules over the whole body, then a cough of blood, and in nine days the sick are dead or slowly mending. The carts go out of the Esquiline Gate loaded twice a day now. The physicians have no answer; the great Galen, men say, has packed his books and gone home to Pergamum. The Princeps has stayed, and is burying the poor at public cost. Your steward asks, with his bags half packed, whether the household is leaving for the hills.`,
    options: [
      { label: 'Stay, and pay to bury the poor of your quarter.', hint: () => `−${BURY}; popularity +7, dignitas +3; ${pct(STAY_SICK)} you take the fever yourself (health −25)`,
        blocked: (s) => (s.player.money < BURY ? `You need ${BURY} denarii.` : null),
        effect: (s) => {
          const base = fx.join('Your freedmen hire carts and diggers and buy lime for the pits; your name is cut on the gate of the burial ground at the Esquiline.', fx.money(s, -BURY), fx.popularity(s, 7), fx.dignitas(s, 3));
          return fx.roll(s, STAY_SICK) ? fx.join(base, 'On the twelfth day you wake burning, and for a week your household waits outside your door', fx.health(s, -25)) : base;
        } },
      { label: 'Stay in Rome, but shut the house up tight.', hint: () => `${pct(STAY_SICK / 2)} the fever finds you anyway (health −25); stress +5`,
        effect: (s) => {
          const base = fx.join('You bar the doors, burn sulphur in every room, and let in no one who has not been seen in daylight. The house smells like a forge.', fx.stress(s, 5));
          return fx.roll(s, STAY_SICK / 2) ? fx.join(base, 'It comes in anyway, with the bread', fx.health(s, -25)) : base;
        } },
      { label: 'Leave for your estates in the hills until it passes.', hint: () => 'Safe; popularity −4, for the Forum notices who went: stress −3',
        effect: (s) => fx.join('The household goes out by night in a line of carts, like a family fleeing a sack. In the hills the air is clean and the news is bad.', fx.popularity(s, -4), fx.stress(s, -3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
