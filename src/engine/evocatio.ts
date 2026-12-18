// The evocatio. Before the last assault on Veii, Camillus called on Juno, the city's queen, to leave her people and
// come to Rome, where a temple worthier of her would be built; the Romans believed she nodded. Scipio Aemilianus is
// said to have spoken the same formula before the walls of Carthage (Macrobius 3.9). A commander who called out an
// enemy's gods promised them a temple, and took their city's protection away before he took its walls.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { isChristian } from './religionState';
import { pietas } from './religion';
import { chance, clamp } from './rng';
import * as fx from './effects';

export const VOW = 5000;
export const GAIN = 15;
export const LOYALTY = 5;

export function evocatioMonthly(s: GameState): void {
  const c = s.player.command?.campaign;
  const sg = c?.siege;
  if (!sg || s.gameOver || s.pending.length || sg.progress < 25 || sg.progress > 80 || s.sflags.evocatioTown === sg.town || !chance(s, 0.3)) return;
  s.sflags.evocatioTown = sg.town;
  s.pending.push({ eventId: 'evocatio', ctx: { town: sg.town } });
}

const siege = (s: GameState) => s.player.command?.campaign?.siege;

const EV: Record<string, EventDef> = {
  evocatio: {
    id: 'evocatio', image: '🔥', title: (_s, c) => `The gods of ${c.town}`,
    text: (_s, c) => `The siege works are halfway to the walls of ${c.town}. From your tent you can see the roof of their great temple above the battlements, where the townspeople still crowd every evening to pray to the goddess who has kept their city safe for five hundred years.\n\nYour priests remind you of the old formula: a Roman general may call out an enemy's god, promise her a finer temple in Rome, and ask her to abandon the people who have failed her. Camillus did it at Veii. The men know the story.`,
    valid: (s, c) => siege(s)?.town === c.town,
    options: [
      { label: 'Speak the formula, and vow her a temple in Rome.', hint: () => `Money −${VOW.toLocaleString()} (the vow); siege progress +${GAIN}; pietas +3; the legions' loyalty +${LOYALTY}`,
        blocked: (s) => (isChristian(s) ? 'You worship one God, and call out no others' : s.player.money < VOW ? 'Not enough money for the vow' : null),
        effect: (s) => {
          const sg = siege(s)!; sg.progress = clamp(sg.progress + GAIN, 0, 95);
          const cmd = s.player.command!; cmd.loyalty = clamp(cmd.loyalty + LOYALTY, 0, 100);
          return fx.join('At dawn, with your head veiled, you speak the words in front of the whole army: "Whether god or goddess under whose protection this people and city stand..." The men swear afterward that the smoke from the altar blew toward Rome. They go back to the siege works singing.', fx.money(s, -VOW), pietas(s, 3), `Siege progress +${GAIN} → ${Math.round(sg.progress)}/100; loyalty +${LOYALTY}`);
        } },
      { label: 'Pray to the God of your fathers for the men instead.', hidden: (s) => !isChristian(s), blocked: (s) => (isChristian(s) ? null : 'Not for you'),
        hint: () => `The legions' loyalty +${LOYALTY} among the Christians in the ranks, and nothing else`,
        effect: (s) => { const cmd = s.player.command!; cmd.loyalty = clamp(cmd.loyalty + LOYALTY, 0, 100); return `You pray with the soldiers who share your faith; the rest watch, and respect it. Loyalty +${LOYALTY}`; } },
      { label: 'Leave their gods alone: rams take walls.', hint: () => 'Nothing gained or lost', effect: () => 'The priests go back to their tents. The rams go back to work.' },
    ],
  },
};
Object.assign(EVENTS, EV);
