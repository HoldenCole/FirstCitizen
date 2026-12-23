// The year the game's accounts turn to gold (R709; data/coinage.ts). By the laws of 366 and 367 the taxes were taken in gold
// that had been melted down and weighed first (Codex Theodosianus 12.6.12-13), and bronze went by the sealed bag. The
// money-changer and his scales are invented.
import type { GameState } from './types';
import { EVENTS } from './events';
import { day } from './hingeDays';
import { told } from './scenae';
import { player } from './util';

EVENTS.gold_scales = told({ id: 'gold_scales', image: '⚖', title: () => 'Forty Bags and One Small Purse' }, {
  acts: 1,
  beat: () => ({
    text: 'Your steward has brought the rents to the changer in the Basilica, in forty sealed bags, on two mules. The changer is a Syrian called Barnabas. He does not open the bags. He lifts one, and he puts it down.\n\n"It is copper," he says. "I weigh copper. Nobody has counted it since my father." From under the table he takes a small pair of scales and a purse no bigger than a pear. Out of it comes one gold piece, and he lays it in the pan as if it were asleep. "Seventy-two to the pound. This one is the same as when Constantine was alive. The tax office takes nothing else, and they melt it first, to see. If you wish to know what you have, sir, I will write it for you in these. It will look like less."\n\nThe mules are eating somebody\'s straw hat.',
    opts: [
      { say: 'Have him turn it all into gold, today.', then: 'It takes him until dark, and he keeps one in forty for his trouble. You go home with your winter\'s rents in your sleeve. From now on you do all your accounts in solidi, and you sleep with your hand on the purse', g: { money: -200, influence: 1, stress: 1 } },
      { say: 'Keep the bags, and have him write the sum in gold.', then: 'He writes it down for you. It is a very short number. Your steward copies it at the head of a new book, and from that day the house counts in solidi, and pays the baker by the bag', g: { stress: -1 } },
      { say: 'Weigh one of his own gold pieces against another.', p: 0.7, then: 'They hang there level, and do not even tremble. "You are the first to ask," he says, and he is very pleased. He charges you nothing. You go over to solidi in all your books', g: { stress: -2, influence: 1 }, bad: 'One of them goes down. He goes the colour of cheese. A customer has clipped it, and he had not seen, and he weeps in front of everybody. You go over to solidi in all your books, and weigh them', bg: { stress: 3 } },
    ],
  }),
});
day({ id: 'gold_scales', at: [371, 0], late: 3, ready: (s) => !player(s).exiled, scenes: (s: GameState) => (s.player.inRome && !s.player.soldier && !s.player.command && s.princepsId !== s.playerId ? ['gold_scales'] : []),
  news: () => 'Nobody counts copper any more: it goes by the sealed bag. The taxes are taken in gold, and melted first to see if it is good. Your steward has begun to keep the books of the house in solidi.' });
