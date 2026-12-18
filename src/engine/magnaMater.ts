// The Great Mother. In 205 BC, with Hannibal still in Italy, the Sibylline Books said that he would be driven out if
// the Mother of the Gods were brought from Pessinus to Rome. Her sacred black stone came by sea in 204, and the Senate
// had to choose the best man in Rome to receive her at Ostia: it chose the young Publius Scipio Nasica, not yet
// quaestor (Livy 29.14). When the ship stuck on a sandbank in the Tiber, the matron Claudia Quinta, whose chastity was
// doubted, drew it free with her girdle. The goddess's eunuch priests, the Galli, came with her; no Roman might join them.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import { age, player } from './util';
import { pietas } from './religion';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
/** The Senate's choice: name, then piety. */
export const chosenChance = (s: GameState) => clamp(0.1 + player(s).dignitas / 800 + (s.religion?.pietas ?? 0) / 250 + (player(s).traits.includes('pious') ? 0.1 : 0), 0.1, 0.65);

export function magnaMaterMonthly(s: GameState): void {
  const pc = player(s);
  if (s.flags.magnaMaterSeen || s.era !== 'republic' || s.year !== -204 || s.month < 2 || s.gameOver || pc.exiled || s.pending.length) return;
  const a = age(s, pc);
  if (a < 20 || a > 45 || !s.player.inRome || !s.world.wars.some((w) => w.hist === 'hannibal')) return; // the oracle was about driving Hannibal out
  s.flags.magnaMaterSeen = 1;
  s.pending.push({ eventId: 'magna_mater', ctx: {} });
}

const EV: Record<string, EventDef> = {
  magna_mater: {
    id: 'magna_mater', image: '🪨', title: () => 'The best man in Rome',
    text: () => 'The Sibylline Books have spoken: Hannibal will leave Italy when the Mother of the Gods comes to Rome. Her stone, black and rough and fallen from the sky, is at sea now, on its way from Pessinus in Phrygia, and the oracle at Delphi has said that the best man in Rome must receive her at Ostia.\n\nThe Senate is to choose him. Old men are already saying that it should be a young man, one whose virtue has not yet been worn smooth by office.',
    options: [
      { label: 'Let your friends put your name forward.', hint: (s) => `${pct(chosenChance(s))} the Senate chooses you (name and piety count): dignitas +15, pietas +5, a line in your house's history. If not, dignitas −2 for having wanted it`,
        effect: (s) => {
          if (chance(s, chosenChance(s))) {
            s.player.houseHistory.push(`204 BC: ${player(s).praenomen} was judged by the Senate the best man in Rome, and received the Mother of the Gods at Ostia.`);
            return fx.join('The Senate chooses you. You wade out into the surf at Ostia with the matrons of Rome behind you, and take the stone from the priests\' hands. When the ship sticks in the Tiber mud on the way up, Claudia Quinta draws it off with her girdle, and the whole city talks of nothing else, and of you.', fx.dignitas(s, 15), pietas(s, 5));
          }
          return fx.join('The Senate chooses a young Cornelius instead. You stand among the crowd at Ostia and watch him take the stone.', fx.dignitas(s, -2));
        } },
      { label: 'Say that such a name is not for a man to claim.', hint: () => 'Dignitas +2, the Optimates\' regard +2: modesty is a Roman virtue too',
        effect: (s) => fx.join('Your answer goes round the Senate house. The old men like it very much.', fx.dignitas(s, 2), fx.standing(s, 'optimates', 2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
