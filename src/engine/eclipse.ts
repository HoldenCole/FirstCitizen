// The eclipse. On the night before Pydna in 168 BC the moon went dark; Gaius Sulpicius Gallus, a tribune of Aemilius
// Paullus who knew the heavens, had told the army beforehand that it would, and why, so the legions took it calmly while
// the Macedonians wailed and beat bronze to call the moon back (Livy 44.37). Generals less learned had seen armies
// break at such a sign; Nicias at Syracuse waited "thrice nine days" for the moon, and lost everything.
import { isChristian } from './religionState';
import { ritesBanned, ritesShut } from './riteLaw';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import * as fx from './effects';
import { pietas } from './religion';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const CALM_TURN = 10;
export const PANIC = -8;
export const WAIT_COST = -6;
const war = (s: GameState) => s.world.wars.find((w) => w.id === s.player.command?.war);
const explainOdds = (s: GameState) => fx.checkChance(s, 'learning', 8);

export function eclipseMonthly(s: GameState): void {
  if (s.flags.eclipseSeen || !war(s) || s.gameOver || s.pending.length || !chance(s, 0.02)) return;
  s.flags.eclipseSeen = 1;
  s.pending.push({ eventId: 'eclipse', ctx: {} });
}

const loy = (s: GameState, d: number) => {
  if (s.player.command) s.player.command.loyalty = clamp(s.player.command.loyalty + d, 0, 100);
  return `loyalty ${d >= 0 ? '+' : '−'}${Math.abs(d)}`;
};
const move = (s: GameState, d: number) => {
  const w = war(s)!; w.progress = clamp(w.progress + d, -100, 100);
  return `war progress ${d >= 0 ? '+' : '−'}${Math.abs(d)}`;
};

const EV: Record<string, EventDef> = {
  eclipse: {
    id: 'eclipse', image: '🌑', title: () => 'The Moon Goes Out',
    valid: (s) => !!war(s),
    text: (s) => `The night before you mean to offer battle against ${war(s)!.name}, the full moon rises over the camp and then, slowly, begins to darken from one edge, until it hangs in the sky the colour of old blood. Along the rampart men are calling to each other. Some are beating pots, as their mothers did, to frighten off whatever is eating it. The centurions look to your tent.`,
    options: [
      { label: 'Call the army together and explain the shadow of the earth.', hint: (s) => `Learning check (${pct(explainOdds(s))}): if they understand, they fight the calmer for it (war progress +${CALM_TURN}, loyalty +5, dignitas +5); if not, they think you mad and fear the worse (war progress ${PANIC}, loyalty −5)`,
        effect: (s) => {
          if (fx.roll(s, explainOdds(s))) return fx.join('You stand on the tribunal by torchlight and tell them what the Greeks know: the earth comes between the sun and the moon, it was always going to happen tonight, and it will pass within the hour. It does. In the morning they go into line laughing at the enemy, who were up all night wailing and beating bronze.', move(s, CALM_TURN), loy(s, 5), fx.dignitas(s, 5));
          return fx.join('You explain the shadow of the earth; the men hear a general talking Greek nonsense while the gods eat the moon. The next day they fight like men who expect to lose.', move(s, PANIC), loy(s, -5));
        } },
      { label: 'Sacrifice to the moon and read the entrails.', hint: () => `The haruspex finds whatever you need him to find: costs 400; war progress +4, pietas +3`,
        blocked: (s) => (ritesBanned(s) ? ritesShut(s) : isChristian(s) ? 'A Christian does not sacrifice.' : s.player.money < 400 ? 'You need 400 denarii.' : null),
        effect: (s) => fx.join('A white heifer, the haruspex\'s long knife, and a liver that by good fortune is perfect in every lobe. The men go back to their tents reassured.', fx.money(s, -400), move(s, 4), pietas(s, 3)) },
      { label: 'Wait for a better sign before giving battle.', hint: () => `The safe course, as Nicias thought: the enemy gains a month (war progress ${WAIT_COST}), but no one panics`,
        effect: (s) => fx.join('You put off the battle until the omens are clean. The enemy uses the days well.', move(s, WAIT_COST)) },
    ],
  },
};
Object.assign(EVENTS, EV);
