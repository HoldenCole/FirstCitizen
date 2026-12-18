// The contio. Before a bill went to the vote, a magistrate could call a meeting of the people and summon any man he
// liked to the Rostra to give his view; a tribune would call his enemies to humiliate them before the crowd (Cicero
// was called up by the tribune Metellus Nepos in 62 BC, and barred from speaking). What you say there, the Senate
// hears too. The contio withered under the emperors.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { player } from './util';

export const contioOdds = (s: GameState) => fx.checkChance(s, 'oratory', 7);
const pct = (x: number) => `${Math.round(x * 100)}%`;

export function contioMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled || !pc.senator || !s.player.inRome || s.year >= 14) return;
  if (s.flags.contioAt !== undefined && s.stats.monthsPlayed - s.flags.contioAt < 18) return;
  if (!chance(s, 0.02)) return;
  s.flags.contioAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'contio_called', ctx: {} });
}

const EV: Record<string, EventDef> = {
  contio_called: {
    id: 'contio_called', image: '📣', title: () => 'Called to the Rostra',
    text: () => `A tribune has called a meeting of the people about his land bill, and in front of the whole crowd he calls your name: let the senator come up and tell the Roman people what he thinks. The Forum turns to look at you. Whatever you say on the Rostra will be repeated in the Curia by dinner.`,
    options: [
      { label: 'Speak for the people\'s bill.', hint: (s) => `Oratory check ${pct(contioOdds(s))}: popularity +5, the populares +3; otherwise popularity +1. The optimates −3 either way`,
        effect: (s) => fx.join(chance(s, contioOdds(s)) ? fx.join('The crowd roars your name', fx.popularity(s, 5), fx.standing(s, 'populares', 3)) : fx.join('You are heard politely, and forgotten', fx.popularity(s, 1)), fx.standing(s, 'optimates', -3)) },
      { label: 'Defend the authority of the Senate.', hint: (s) => `Oratory check ${pct(contioOdds(s))}: dignitas +2, the optimates +4; otherwise you are shouted down (popularity −4). The populares −3 either way`,
        effect: (s) => fx.join(chance(s, contioOdds(s)) ? fx.join('You hold the crowd in silence by force of will, and the Curia hears of it', fx.dignitas(s, 2), fx.standing(s, 'optimates', 4)) : fx.join('They shout you down and throw fruit', fx.popularity(s, -4)), fx.standing(s, 'populares', -3)) },
      { label: 'Say the bill needs study, and step down.', hint: () => 'Influence −1 (everyone sees you dodge); no faction is offended', effect: (s) => fx.join('A few jeers follow you down the steps', fx.influence(s, -1)) },
    ],
  },
};
Object.assign(EVENTS, EV);
