// The old consular's embassy. Rome sent its elder statesmen, not its young men, to tell kings what the Senate wanted.
// Popillius Laenas met Antiochus IV outside Alexandria, drew a circle in the sand round the king with his staff, and
// told him to answer before he stepped out of it. Antiochus left Egypt. Other envoys were laughed at, or worse.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { addStanding, age, hasHeld, log, player, stat } from './util';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const KINGS = ['the king of Syria, whose army is three days from Alexandria', 'the king of Pontus, who has crossed into Cappadocia', 'the king of Numidia, who is besieging a city of Rome’s allies', 'the king of Armenia, who has taken a province of the Parthians and wants another'];
/** The circle in the sand: your oratory and your fame against a king's pride. */
export const circleOdds = (s: GameState) => Math.min(0.85, 0.3 + stat(player(s), 'oratory') * 0.025 + Math.min(0.25, player(s).dignitas / 2000));

export function embassyMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled || s.pending.length || !s.player.inRome || s.player.command) return;
  if (age(s, pc) < 55 || !hasHeld(pc, 'consul')) return;
  if (s.stats.monthsPlayed - (s.flags.embassyAt ?? -99) < 60 || !chance(s, 0.02)) return;
  s.flags.embassyAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'elder_embassy', ctx: { king: pick(s, KINGS) } });
}

const EV: Record<string, EventDef> = {
  elder_embassy: {
    id: 'elder_embassy', image: '🏺', title: () => 'An Embassy to a King',
    text: (_s, c) => `The Senate wants ${String(c.king)} told to withdraw, and wants it told by a man whose name kings know. The fathers look at you. It is a long voyage for an old man, and the king may answer with an army.`,
    options: [
      { label: 'Go, and draw the circle in the sand.', hint: (s) => `Health −5 for the voyage. ${pct(circleOdds(s))} he yields: dignitas +15, the Optimates +5. If he laughs at you: dignitas −8`,
        effect: (s) => {
          const h = fx.health(s, -5);
          if (chance(s, circleOdds(s))) { addStanding(s, 'optimates', 5); log(s, 'A king stood in your circle in the sand, and yielded.', 'good'); return fx.join('You draw the circle round his feet with your staff, and tell him to answer before he steps out of it. He looks at his generals, and then at you, and says he will do what the Senate asks', h, fx.dignitas(s, 15), 'Optimates +5'); }
          return fx.join('He steps out of the circle, smiling, and his courtiers laugh. You sail home with nothing', h, fx.dignitas(s, -8));
        } },
      { label: 'Go, and negotiate as old men do.', hint: () => 'Health −5; certain: dignitas +5, influence +5', effect: (s) => { s.player.influence += 5; return fx.join('A month of dinners and long letters. He withdraws a little, and calls it his own idea', fx.health(s, -5), fx.dignitas(s, 5), 'influence +5'); } },
      { label: 'Plead your years, and let a younger man go.', hint: () => 'Dignitas −2', effect: (s) => fx.join('The fathers nod; a younger consular goes, and comes home with your glory', fx.dignitas(s, -2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
