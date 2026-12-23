// The farmer's hands. Scipio Nasica, canvassing for the aedileship, took a countryman's hand and found it hard as
// horn; he asked, as a joke, whether the man walked on his hands. The bystanders repeated it, the rustic tribes took
// it as said of all of them, and Nasica lost the election (Valerius Maximus 7.5.2). A candidate shakes ten thousand
// hands; one of them can cost him the race.
import { pollYear } from './romanYear';
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { player, stat } from './util';
import * as fx from './effects';

export const PRAISE = 2;
export const JOKE = 4;
/** Your wit decides whether the joke lands with him or on you: intrigue sharpens the tongue. */
export const jokeChance = (s: GameState) => Math.max(0.15, Math.min(0.75, 0.25 + stat(player(s), 'intrigue') / 40));

function votes(s: GameState, d: number): void {
  const c = s.player.candidacy;
  if (!c) return;
  s.flags.handVotes = (s.flags.handVotesYear === c.year ? s.flags.handVotes ?? 0 : 0) + d;
  s.flags.handVotesYear = c.year;
}

export function handsMonthly(s: GameState): void {
  const c = s.player.candidacy;
  if (!c || c.year !== pollYear(s) || s.gameOver || s.pending.length || !s.player.inRome || imperialNames(s)) return;
  if (s.flags.handsSeen === c.year || (s.flags.handsAt ?? -999) > s.stats.monthsPlayed - 60 || !chance(s, 0.08)) return;
  s.flags.handsSeen = c.year;
  s.flags.handsAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'farmer_hands', ctx: {} });
}

const EV: Record<string, EventDef> = {
  farmer_hands: {
    id: 'farmer_hands', image: '🤝', title: () => 'A Hand Like Horn',
    text: () => 'Your nomenclator whispers a name, a tribe, a farm in the Sabine hills, and you take the next hand in the line. It is hard as a hoof: cracked across the palm, black in the creases, the grip of a man who has held a plough since he could walk. He looks at you, waiting to see what a candidate says to a man like him. So do the dozen men behind him.',
    valid: (s) => !!s.player.candidacy,
    options: [
      { label: 'Praise the hands that feed Rome.', hint: () => `Votes +${PRAISE}`,
        effect: (s) => { votes(s, PRAISE); return `You hold up his hand to the crowd: "This is what Rome is made of." It is an old line, and it works (+${PRAISE} in the election).`; } },
      { label: 'Ask whether he walks on them.', hint: (s) => `A joke: ${Math.round(jokeChance(s) * 100)}% it lands and the line laughs with you (votes +${JOKE / 2}, popularity +2); otherwise the rustic tribes take it as said of all of them (votes −${JOKE})`,
        effect: (s) => {
          if (fx.roll(s, jokeChance(s))) { votes(s, JOKE / 2); return fx.join(`He laughs first, and loudest, and shows you how. The story goes round the tribes as a candidate who can take a joke as well as make one (+${JOKE / 2} in the election).`, fx.popularity(s, 2)); }
          votes(s, -JOKE); return `There is a silence. Then someone repeats it, and someone else, and by evening it is being said in every country tribe that you think farmers are beasts (−${JOKE} in the election).`;
        } },
      { label: 'Shake it, and move on to the next man.', hint: () => 'Nothing gained or lost', effect: () => 'He nods. The next hand is softer.' },
    ],
  },
};
Object.assign(EVENTS, EV);
