// The emperor's council. A Princeps decided nothing alone: he summoned his friends, the consulars and prefects he
// trusted, and asked their opinions before he gave his own. Juvenal's fourth satire has Domitian call them to his
// Alban villa at dawn, in terror, to advise what is to be done with a turbot too large for any dish; Pliny's letters
// show Trajan's council hearing real cases, and Pliny himself giving honest counsel and being thanked (Ep. 6.31).
import { caesarInRome } from './presence';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, player } from './util';
import { reigningPrinceps } from './court';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const honestOdds = (s: GameState) => fx.checkChance(s, 'oratory', 9);
const domitian = (s: GameState) => s.year >= 81 && s.year <= 96;

export function consiliumMonthly(s: GameState): void {
  const pc = player(s);
  if (s.era !== 'principate' || !pc.senator || pc.exiled || !s.player.inRome || s.princepsId === s.playerId || !pc.offices.some((o) => o.office === 'consul') || s.gameOver || s.pending.length) return;
  if (s.flags.consiliumYear && s.year - s.flags.consiliumYear < 10) return;
  const pr = reigningPrinceps(s);
  if (!pr || !caesarInRome(s, pr) || !chance(s, 0.006)) return;
  s.flags.consiliumYear = s.year;
  s.pending.push({ eventId: 'consilium', ctx: {} });
}

const princ = (s: GameState, d: number) => { const pr = reigningPrinceps(s); if (pr) addOpinion(pr, d); return `the Princeps' opinion ${d >= 0 ? '+' : '−'}${Math.abs(d)}`; };

const EV: Record<string, EventDef> = {
  consilium: {
    id: 'consilium', image: '🏛', title: () => 'The Council of Friends',
    valid: (s) => s.era === 'principate' && !!reigningPrinceps(s),
    text: (s) => domitian(s)
      ? 'A summons before dawn: the Princeps\' friends to the Alban villa, at once. You go up the road in the dark among the other consulars and the prefect, each of you wondering whose name has come up. In the hall lies a turbot of monstrous size, a gift from a fisherman of Ancona, and the question put to the council, in all gravity, is what is to be done with it, since no dish in the palace will hold it. The others are already giving their opinions. Old Crispus has said it is an omen of victory.'
      : 'You are summoned to the Palace to sit among the Princeps\' friends. The matter is a petition from a city in the provinces that wants to build public baths far beyond its means, and has already spent the money on the foundations. The secretaries have read out the accounts. The Princeps looks down the table and asks each of you in turn what you advise. The man before you said whatever he guessed the Princeps wanted.',
    options: [
      { label: 'Agree, warmly, with what the Princeps seems to want.', hint: () => `The Princeps' opinion +6; dignitas −2, for the others are watching`,
        effect: (s) => fx.join(domitian(s) ? 'You propose a dish be made for it at once, and potters kept in the palace for such emergencies. The Princeps nods slowly. Afterwards no one meets your eye.' : 'You say what he hoped you would say. He thanks you. The man after you says it again.', princ(s, 6), fx.dignitas(s, -2)) },
      { label: 'Give your honest opinion.', hint: (s) => `Oratory check (${pct(honestOdds(s))}): he values a friend who tells him the truth (his opinion +8, dignitas +4); or he hears only contradiction (his opinion −10, stress +8)`,
        effect: (s) => {
          if (fx.roll(s, honestOdds(s))) return fx.join(domitian(s) ? 'You suggest, with a perfectly straight face, that the fish be cut into pieces like any other. There is a dreadful silence, and then the Princeps laughs, for once, and the council is dismissed.' : 'You say plainly that a city which spends what it has not got must not be rewarded for it, and propose that the Princeps send them an engineer and an auditor instead of money. He takes your advice and says so in his reply.', princ(s, 8), fx.dignitas(s, 4));
          return fx.join('He hears you out with his face closed, thanks you coldly, and does the opposite. You are not asked to the next council.', princ(s, -10), fx.stress(s, 8));
        } },
      { label: 'Say as little as a man can say.', hint: () => 'Stress +3; nothing gained, nothing lost', effect: (s) => fx.join('You agree with the previous speaker, in fewer words.', fx.stress(s, 3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
