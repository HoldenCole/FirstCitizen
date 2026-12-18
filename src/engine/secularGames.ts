// The Secular Games. A saeculum was the longest span of a human life, and the Games marked its turning: "such games
// as no one living has seen, or will see again." Augustus held them in 17 BC, with three nights of sacrifice by the
// Tiber at the Tarentum and Horace's hymn sung on the Palatine and the Capitol by twenty-seven boys and twenty-seven
// girls whose fathers and mothers were both alive (the Carmen Saeculare). Claudius held them again in AD 47,
// Domitian in 88, Septimius Severus in 204, Philip for the thousandth year of the city in 248.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { addOpinion, age, player, shortName } from './util';
import { pietas } from './religion';

export const YEARS = [-17, 47, 88, 204, 248];
export const NIGHT = 5000;
export const choirChild = (s: GameState): Person | undefined =>
  Object.values(s.people).find((p) => p.alive && p.fatherId === s.playerId && age(s, p) >= 8 && age(s, p) <= 16 && !!s.people[p.motherId ?? '']?.alive);

export function secularGamesMonthly(s: GameState): void {
  const pc = player(s);
  if (!YEARS.includes(s.year) || s.month < 4 || s.flags.secularSeen === s.year || !s.player.inRome || pc.exiled || age(s, pc) < 16 || s.gameOver || s.pending.length || !chance(s, 0.3)) return;
  s.flags.secularSeen = s.year;
  s.pending.push({ eventId: 'secular_games', ctx: {} });
}

const EV: Record<string, EventDef> = {
  secular_games: {
    id: 'secular_games', image: '🎆', title: () => 'Games no one will see again',
    text: (s) => `The heralds have gone through Rome crying it: come and see such games as no one living has seen, or will ever see again. ${s.year === 248 ? 'The city is a thousand years old.' : 'A whole age of men has turned.'} For three nights the fires burn at the Tarentum by the Tiber, black victims are offered to the Fates and the goddesses of childbirth, and the matrons hold banquets for Juno and Diana. On the last day a choir of boys and girls will sing the hymn on the Palatine and again on the Capitol. The quindecimvirs are handing out torches and sulphur to purify every household. You will not live to see the next.`,
    options: [
      { label: 'Stand among the quindecimvirs at the sacrifices.', hint: () => 'Your college officiates: dignitas +8, pietas +6',
        blocked: (s) => (!player(s).traits.includes('xvvir') ? 'Only the Board of Fifteen officiates.' : null), hidden: (s) => !player(s).traits.includes('xvvir'),
        effect: (s) => fx.join('Three nights you stand by the fires at the Tarentum with your head veiled, and on the third the Princeps himself hands you the knife.', fx.dignitas(s, 8), pietas(s, 6)) },
      { label: 'Put your child forward for the choir.', labelFn: (s) => { const k = choirChild(s); return k ? `Put ${shortName(k)} forward for the choir.` : 'Put your child forward for the choir.'; },
        hint: (s) => { const k = choirChild(s); return `Only children whose father and mother both live may sing: dignitas +4; ${k ? `${shortName(k)}'s opinion +10` : 'the child remembers it'}; stress −5`; },
        blocked: (s) => (!choirChild(s) ? 'You have no child of 8 to 16 whose mother is living.' : null), hidden: (s) => !choirChild(s),
        effect: (s) => { const k = choirChild(s)!; addOpinion(k, 10); return fx.join(`${shortName(k)} sings on the Palatine among the twenty-seven, in white, with a wreath; you cannot hear the words for the crowd, and do not need to.`, fx.dignitas(s, 4), `${shortName(k)}'s opinion +10`, fx.stress(s, -5)); } },
      { label: `Pay for one night of the shows (${NIGHT}).`, hint: () => `−${NIGHT}; popularity +6, dignitas +2`,
        blocked: (s) => (s.player.money < NIGHT ? `You need ${NIGHT} denarii.` : null),
        effect: (s) => fx.join('Your night has Greek plays on one stage and Latin farces on another, and your name in the heralds\' mouths.', fx.money(s, -NIGHT), fx.popularity(s, 6), fx.dignitas(s, 2)) },
      { label: 'Go with the crowd, and watch.', hint: () => 'Stress −6, pietas +2',
        effect: (s) => fx.join('You stand on the Palatine with ten thousand others while the children sing to Apollo and Diana. Afterwards you cannot quite say why your eyes were wet.', fx.stress(s, -6), pietas(s, 2)) },
    ],
  },
};
Object.assign(EVENTS, EV);
