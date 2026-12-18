// The painted walls. In every Roman town the candidates' names went up on the house-fronts in red paint, done by
// night by professional sign-writers: "The fullers ask you to elect Holconius Priscus aedile, a good man"; more
// than 2,500 such notices survive at Pompeii. Enemies painted them too: "All the late drinkers ask you to elect
// Marcus Cerrinius Vatia aedile"; "The petty thieves ask you to elect Vatia" (CIL IV 581, 576).
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { player } from './util';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const PAINT = 1200;
const witOdds = (s: GameState) => fx.checkChance(s, 'oratory', 8);

export function paintVotes(s: GameState, d: number): string {
  const c = s.player.candidacy;
  if (!c) return '';
  s.flags.paintVotes = (s.flags.paintVotesYear === c.year ? s.flags.paintVotes ?? 0 : 0) + d;
  s.flags.paintVotesYear = c.year;
  return `votes ${d >= 0 ? '+' : '−'}${Math.abs(d)}`;
}

export function programmataMonthly(s: GameState): void {
  const c = s.player.candidacy;
  if (!c || c.year !== s.year || s.era === 'principate' || player(s).exiled || !s.player.inRome || s.gameOver || s.pending.length || s.flags.paintSeen === c.year || !chance(s, 0.1)) return;
  s.flags.paintSeen = c.year;
  s.pending.push({ eventId: 'programmata', ctx: {} });
}

const EV: Record<string, EventDef> = {
  programmata: {
    id: 'programmata', image: '🖌', title: () => 'Red paint on the walls',
    valid: (s) => !!s.player.candidacy,
    text: () => 'Overnight your name has gone up on a hundred house-fronts along the Sacred Way, in letters two feet high: "THE LATE DRINKERS ALL ASK YOU TO ELECT HIM." Underneath, in a smaller hand: "and the petty thieves." Nobody saw the painters. Half the Forum is laughing; the other half is reading it aloud to the half that cannot read. A sign-writer with red to the elbows has come to your door to say that for a fee his men could cover the whole of it by tomorrow night, and paint something better.',
    options: [
      { label: `Hire the sign-writers to paint the city over (${PAINT}).`, hint: () => `−${PAINT}; the smear is covered and the guilds' names go up for you: votes +2`,
        blocked: (s) => (s.player.money < PAINT ? `You need ${PAINT} denarii.` : null),
        effect: (s) => fx.join('By the second morning every wall says that the fullers, the bakers and the fruit-sellers ask the citizens to elect you, "a good man, worthy of the Republic."', fx.money(s, -PAINT), paintVotes(s, 2)) },
      { label: 'Laugh first: tell the Forum you are proud of the drinkers\' vote.', hint: (s) => `Oratory check (${pct(witOdds(s))}): the joke turns the smear (votes +2, popularity +2); or it confirms it (votes −2)`,
        effect: (s) => {
          if (fx.roll(s, witOdds(s))) return fx.join('From the Rostra you thank the late drinkers of Rome for their support, and promise them longer hours. The crowd roars. By evening someone has added "AND HE DRINKS WITH THEM" under the slogan, and it is meant kindly.', paintVotes(s, 2), fx.popularity(s, 2));
          return fx.join('Your joke falls flat, and is repeated against you in every tavern on the Subura.', paintVotes(s, -2));
        } },
      { label: 'Ignore it: the rain will wash it off.', hint: () => 'Votes −1', effect: (s) => fx.join('It does not rain for three weeks.', paintVotes(s, -1)) },
    ],
  },
};
Object.assign(EVENTS, EV);
