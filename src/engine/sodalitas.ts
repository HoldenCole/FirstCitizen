// The electoral clubs. Candidates worked through sodalitates, clubs of men who could deliver the votes of their tribe,
// for friendship and for money. Quintus Cicero's handbook for his brother tells him to use the clubs (Commentariolum
// 30); in 55 BC Crassus' lex Licinia made it a crime to organise a tribe's votes through them, and Cicero defended
// Plancius on that very charge the next year.
import { pollYear } from './romanYear';
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const PRICE = 5000;
export const VOTES = 3;
export const CAUGHT = 0.25;
const TRIBES = ['Palatina', 'Collina', 'Esquilina', 'Suburana', 'Romilia', 'Fabia', 'Cornelia', 'Teretina', 'Aniensis', 'Voltinia'];
/** After Crassus' law the clubs were a crime. */
export const illegal = (s: GameState) => s.year >= -55;

function votes(s: GameState, d: number): void {
  const c = s.player.candidacy;
  if (!c) return;
  s.flags.sodalVotes = (s.flags.sodalVotesYear === c.year ? s.flags.sodalVotes ?? 0 : 0) + d;
  s.flags.sodalVotesYear = c.year;
}

export function sodalitasMonthly(s: GameState): void {
  const c = s.player.candidacy;
  if (!c || c.play || c.year !== pollYear(s) || imperialNames(s) || s.gameOver || s.pending.length || !s.player.inRome || s.flags.sodalSeen === c.year || !chance(s, 0.12)) return;
  s.flags.sodalSeen = c.year;
  s.pending.push({ eventId: 'sodalitas', ctx: { tribe: TRIBES[Math.abs(s.year * 7 + s.month) % TRIBES.length] } });
}

const EV: Record<string, EventDef> = {
  sodalitas: {
    id: 'sodalitas', image: '🤝', title: () => 'A Club with Votes',
    valid: (s) => !!s.player.candidacy,
    text: (s, c) => `A heavy man with a gold ring and the manners of a butcher calls after dark. He is the master of a club in the ${String(c.tribe)} tribe: a dining society, he says, of good friends who vote together. For ${PRICE.toLocaleString()} denarii, spread among the right households, the ${String(c.tribe)} will vote as one man, for you.${illegal(s) ? '\n\nSince Crassus\' law, what he is offering is a crime, and he knows you know it.' : ''}`,
    options: [
      { label: 'Pay him.', hint: (s) => `−${PRICE.toLocaleString()}; votes +${VOTES}${illegal(s) ? `; a crime now: bribery exposure +10, and ${pct(CAUGHT)} it comes out: dignitas −6, exposure +10 more` : '; bribery exposure +5'}`,
        blocked: (s) => (s.player.money < PRICE ? 'Not enough money' : null),
        effect: (s) => {
          votes(s, VOTES);
          const base = fx.join('The money goes in small purses to a dozen houses. On the day, the tribe votes like a legion.', fx.money(s, -PRICE), `votes +${VOTES}`);
          if (!illegal(s)) { s.player.bribeRisk += 5; return fx.join(base, 'bribery exposure +5'); }
          s.player.bribeRisk += 10;
          if (!chance(s, CAUGHT)) return fx.join(base, 'bribery exposure +10');
          s.player.bribeRisk += 10;
          return fx.join(base, 'But one of the households talks', fx.dignitas(s, -6), 'bribery exposure +20');
        } },
      { label: 'Ask for his friendship, not his price.', hint: () => `Influence −2; votes +1: he likes a man who asks nicely`, blocked: (s) => (s.player.influence < 2 ? 'Not enough influence' : null),
        effect: (s) => { votes(s, 1); return fx.join('You promise him a word with the aediles about his licence, and he promises to mention your name at dinner.', fx.influence(s, -2), 'votes +1'); } },
      { label: 'Show him the door.', hint: (s) => (illegal(s) ? 'Dignitas +2: an honest man, and it will be known' : 'Nothing changes (only once the law forbids it, from 55 BC, would refusing earn dignitas +2)'),
        effect: (s) => (illegal(s) ? fx.join('You tell him you know the law, and so will the praetor. He goes white and leaves.', fx.dignitas(s, 2)) : 'He shrugs and goes to see your rival.') },
    ],
  },
};
Object.assign(EVENTS, EV);
