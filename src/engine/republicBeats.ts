// Moments of the late Republic that history fixes to a month: the player lives through them, and, as a senator, takes part.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { clamp } from './rng';
import { log, player, shortName } from './util';
import * as fx from './effects';

const living = (s: GameState, key: string): Person | undefined => Object.values(s.people).find((p) => p.alive && p.hist === key && !s.families[p.familyId]?.isPlayer);

function standing(s: GameState, f: 'optimates' | 'populares' | 'moderates', d: number): string {
  s.player.standing[f] = clamp(s.player.standing[f] + d, -100, 100);
  return `${d > 0 ? '+' : ''}${d} standing with the ${f[0].toUpperCase()}${f.slice(1)}`;
}

/** Called each month (before the calendar turns: an event pushed now is seen next month). */
export function republicBeats(s: GameState): void {
  if (s.era === 'principate') return;
  // 63 BC. In November Cicero denounces Catiline; on the Nones of December the Senate debates the conspirators' fate.
  if (s.year === -63 && s.month === 10 && !s.flags.catilinarian) {
    const cat = living(s, 'catiline');
    if (!cat || s.playerId === cat.id) return;
    s.flags.catilinarian = 1;
    const cic = living(s, 'cicero');
    log(s, `${cic ? `The consul ${shortName(cic)}` : 'The consul'} denounces ${shortName(cat)} before the Senate: "How long, Catiline, will you abuse our patience?" ${shortName(cat)} leaves Rome for the army gathering in Etruria. His friends in the city are arrested with letters to the Allobroges.`, 'politics');
    if (player(s).senator && s.player.inRome) s.pending.push({ eventId: 'catiline_debate', ctx: {} });
    else log(s, 'On the Nones of December the Senate votes death for the conspirators held in Rome. They are strangled in the Tullianum that night, without trial.', 'politics');
  }
}

const EV: Record<string, EventDef> = {
  catiline_debate: {
    id: 'catiline_debate', image: '🗡', title: () => 'The Nones of December',
    valid: (s) => player(s).senator,
    text: (s) => {
      const cic = living(s, 'cicero'), caesar = living(s, 'caesar'), cato = living(s, 'cato');
      return `The Senate meets in the temple of Concord, ringed by armed knights. Five of Catiline's men sit under guard: a praetor among them. The consul${cic ? `, ${shortName(cic)},` : ''} asks what is to be done with them.\n\n${caesar ? `${shortName(caesar)}, praetor-elect, rises to speak against death without trial: imprison them in the towns of Italy for life, confiscate their goods, and let no one say the Senate murdered citizens.` : 'One senator argues for life imprisonment in the towns of Italy: no citizen may be put to death without trial.'} The benches waver. ${cato ? `Then ${shortName(cato)}, tribune-elect, answers him: they confessed, they are traitors, and pity now is cowardice.` : 'Then a young tribune-elect answers: they confessed, and pity now is cowardice.'}\n\nYour turn comes. The knights at the door are watching who speaks for mercy.`;
    },
    options: [
      { label: 'Speak for death.', hint: () => '+10 standing with the Optimates, −8 with the Populares, dignitas +5. One day a tribune may call it murder', effect: (s) => {
        s.flags.catilineVote = 1;
        return fx.join('The Senate votes death. The five are strangled in the Tullianum that night, and the consul announces to the crowd: "They have lived."', standing(s, 'optimates', 10), standing(s, 'populares', -8), fx.dignitas(s, 5));
      } },
      { label: 'Speak for imprisonment, as the law demands.', hint: () => '+10 standing with the Populares, −8 with the Optimates. The knights at the door draw their swords at you as you leave', effect: (s) => {
        s.flags.catilineVote = 2;
        return fx.join('You speak for the law. The Senate votes death all the same. On the steps the knights crowd you with drawn swords until friends hustle you away', standing(s, 'populares', 10), standing(s, 'optimates', -8), fx.stress(s, 8));
      } },
      { label: 'Say nothing. Vote with the majority.', hint: () => 'No change', effect: () => 'You keep your seat and your counsel. The Senate votes death; the five are strangled that night.' },
    ],
  },
};
Object.assign(EVENTS, EV);
