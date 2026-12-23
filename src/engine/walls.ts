// Notices on the walls. In election season the walls of a Roman town filled with painted endorsements, programmata:
// "The fruit-sellers ask you to elect Marcus Holconius Priscus aedile." Pompeii preserves hundreds, and among them the
// joke ones, painted by a rival's friends: "All the late drinkers ask you to elect Vatia aedile"; "the petty thieves
// ask you to elect Vatia." A candidate paid sign-painters by night, and woke to see what his enemies had paid for.
import { pollYear } from './romanYear';
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { player, stat } from './util';
import * as fx from './effects';

export const PAINTERS = 500;
export const PAINT_VOTES = 2;
export const MOCK = 3;
const pct = (p: number) => `${Math.round(p * 100)}%`;
/** Laughing it off takes wit: intrigue, with a little oratory. */
export const laughChance = (s: GameState) => Math.max(0.2, Math.min(0.8, 0.3 + (stat(player(s), 'intrigue') + stat(player(s), 'oratory') / 2) / 50));

const MOCKERS = ['the late drinkers', 'the petty thieves', 'the sleepers', 'the runaway slaves', 'the dice-players of the Subura', 'the debtors'];

function votes(s: GameState, d: number): void {
  const c = s.player.candidacy;
  if (!c) return;
  s.flags.wallVotes = (s.flags.wallVotesYear === c.year ? s.flags.wallVotes ?? 0 : 0) + d;
  s.flags.wallVotesYear = c.year;
}
const name = (s: GameState) => { const pc = player(s); return `${pc.praenomen} ${pc.nomen}`; };

export function wallsMonthly(s: GameState): void {
  const c = s.player.candidacy;
  if (!c || c.play || c.year !== pollYear(s) || s.gameOver || s.pending.length || !s.player.inRome || s.flags.wallsSeen === c.year || (imperialNames(s) && s.year >= 14) || !chance(s, 0.12)) return;
  s.flags.wallsSeen = c.year;
  const mock = !!c.rival && chance(s, 0.5);
  s.pending.push({ eventId: mock ? 'walls_mock' : 'walls_paint', ctx: { who: MOCKERS[Math.abs(s.year + s.stats.monthsPlayed) % MOCKERS.length] } });
}

const EV: Record<string, EventDef> = {
  walls_paint: {
    id: 'walls_paint', image: '🖌', title: () => 'Notices on the Walls',
    text: (s) => `Every wall between the Forum and the Subura is filling with red paint: "The fullers ask you to elect…", "The neighbours ask you to elect…". A gang of sign-painters, who work by night and paint for anyone, have sent their foreman to ask whether ${name(s)} would like his name on the walls too, and how large.`,
    valid: (s) => !!s.player.candidacy,
    options: [
      { label: 'Hire them for the whole city.', hint: () => `Money −${PAINTERS}; votes +${PAINT_VOTES}`, blocked: (s) => (s.player.money < PAINTERS ? 'Not enough money' : null),
        effect: (s) => { votes(s, PAINT_VOTES); return fx.join(`By morning your name is on four hundred walls, endorsed by the fruit-sellers, the goldsmiths and the worshippers of Isis, none of whom you have met (+${PAINT_VOTES} in the election).`, fx.money(s, -PAINTERS)); } },
      { label: 'Ask your clients to paint for you instead.', hint: () => 'Votes +1; clients −1 (one of them falls off a ladder and blames you)', effect: (s) => { votes(s, 1); return fx.join('Your clients paint with more love than skill. Some of the letters run (+1 in the election).', fx.clients(s, -1)); } },
      { label: 'Leave the walls to other men.', hint: () => 'Nothing gained or lost', effect: () => 'The foreman shrugs and goes to sell his paint to your rival.' },
    ],
  },
  walls_mock: {
    id: 'walls_mock', image: '🖌', title: () => 'A Notice in Your Favour',
    text: (s, c) => `Your freedman wakes you with a face like a funeral. On the wall of the fullers' yard, in fine red letters a yard high, someone has painted: "${String(c.who).replace(/^the /, 'All the ').replace(/^./, (x) => x.toUpperCase())} ask you to elect ${name(s)}." Half of Rome has already walked past it, and your rival's friends were seen buying wine for the painters.`,
    valid: (s) => !!s.player.candidacy,
    options: [
      { label: 'Laugh, and have it painted larger.', hint: (s) => `${pct(laughChance(s))} Rome laughs with you (votes +1); otherwise it laughs at you (votes −${MOCK})`,
        effect: (s, c) => {
          if (fx.roll(s, laughChance(s))) { votes(s, 1); return `You have it repainted in gold, with a line added underneath: "and so do honest men." The city decides you are a good sort (+1 in the election).`; }
          votes(s, -MOCK); return `You have it repainted larger, and the joke gets larger with it. By polling day small boys are chanting "${String(c.who)}" at you in the street (−${MOCK} in the election).`;
        } },
      { label: 'Have it whitewashed at once.', hint: () => `Money −100; votes −1 (it was seen)`, effect: (s) => { votes(s, -1); return fx.join('Your slaves whitewash the wall before noon. The joke has already gone round (−1 in the election).', fx.money(s, -100)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
