// Dreams. Romans took dreams seriously, and read them as they wished: Caesar dreamed of lying with his mother and
// was told it meant he would possess the earth, our mother; Calpurnia dreamed of his bloody body the night before
// the Ides; Sulla trusted his dreams above his augurs. Before an election, a trial or a battle you may dream, and the
// dream-reader (coniector) gives you two readings. Which you choose to believe steadies you, or sends you to the
// altars. And a sick man could sleep in the temple of Aesculapius on Tiber Island and wait for the god to come.
import { homeRitesBanned, homeRitesShut, ritesBanned } from './riteLaw';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS, notInRome } from './actions';
import { chance, clamp, pick } from './rng';
import { player } from './util';
import { rel, isChristian } from './religionState';
import { pietas } from './religion';
import * as fx from './effects';

type Kind = 'election' | 'trial' | 'battle';
export const DREAM_VOTES = 3;
export const DREAM_EDGE = 0.03;
export const DREAM_LOYALTY = 5;

const DREAMS: Record<Kind, string[]> = {
  election: [
    'You dream that you climb the Capitol steps, and each step is a voting tablet with your name on it; at the top the door is shut.',
    'You dream that the centuries file past you in the Campus, every man of them wearing your father\'s face.',
    'You dream of a white bull that follows you through the Forum and will not be driven off.',
  ],
  trial: [
    'You dream that you stand before the jury and open your mouth, and bees fly out of it.',
    'You dream that the praetor\'s urn is full of water, and your name floats.',
    'You dream that your dead father sits on the jurors\' bench, and votes against you.',
  ],
  battle: [
    'You dream of an eagle that settles on your tent, then flies toward the enemy and does not come back.',
    'You dream that you wade a river red to the knees, and on the far bank a woman taller than a man points the way.',
    'You dream that your legions sleep in the snow and will not wake when you call them.',
  ],
};

function context(s: GameState): Kind | undefined {
  if (s.player.trial) return 'trial';
  if (s.player.command?.war) return 'battle';
  if (s.player.candidacy) return 'election';
  return undefined;
}

export function dreamsMonthly(s: GameState): void {
  // a dream comes in the month of the vote or the trial too, when the eve scenes fill the queue
  if (s.gameOver || player(s).exiled || s.pending.some((p) => p.eventId === 'dream')) return;
  const k = context(s);
  if (!k || s.stats.monthsPlayed - (s.flags.dreamAt ?? -99) < 18 || !chance(s, 0.03)) return;
  s.flags.dreamAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'dream', ctx: { kind: k, line: pick(s, [0, 1, 2]) } });
}

function believe(s: GameState, k: Kind): string {
  if (k === 'election' && s.player.candidacy) { s.flags.dreamVotes = DREAM_VOTES; s.flags.dreamVotesYear = s.player.candidacy.year; return `You canvass like a man who knows he will win (+${DREAM_VOTES} in the election).`; }
  if (k === 'trial' && s.player.trial) { s.player.trial.edge = (s.player.trial.edge ?? 0) + DREAM_EDGE; return `You walk into court calm (trial odds +${Math.round(DREAM_EDGE * 100)}%).`; }
  if (k === 'battle' && s.player.command) { s.player.command.loyalty = clamp(s.player.command.loyalty + DREAM_LOYALTY, 0, 100); return `You tell the army your dream at the morning parade, and they cheer it (legions' loyalty +${DREAM_LOYALTY}).`; }
  return '';
}
const GOOD: Record<Kind, string> = { election: 'the gods are showing you the way up', trial: 'the gods mean you to be heard', battle: 'the gods are with your standards' };
const BAD: Record<Kind, string> = { election: 'a shut door is a shut door', trial: 'your words will turn against you', battle: 'the eagle will not come back' };

const EV: Record<string, EventDef> = {
  dream: {
    id: 'dream', image: '🌙', title: () => 'A Dream',
    text: (s, c) => `${DREAMS[c.kind as Kind][Number(c.line) % 3]}\n\n${s.player.inRome ? 'In the morning the dream-reader from the Circus comes, as he comes to every house that pays him.' : 'In the morning you tell it to a man who reads dreams for a coin, for there is one in every camp and every harbour.'} "It can be read two ways," he says, as they always do. "Either ${GOOD[c.kind as Kind]}, or ${BAD[c.kind as Kind]}."`,
    options: [
      { label: 'Believe the good reading.', blocked: (s) => (s.player.money < 200 ? 'Not enough money' : null), hint: (_s, c) => '−200 denarii (his fee, doubled); ' + (c.kind === 'election' ? `+${DREAM_VOTES} in the election` : c.kind === 'trial' ? `Trial odds +${Math.round(DREAM_EDGE * 100)}%` : `Legions' loyalty +${DREAM_LOYALTY}`) + '; stress −5',
        effect: (s, c) => fx.join('You pay him double.', fx.money(s, -200), believe(s, c.kind as Kind), fx.stress(s, -5)) },
      { labelFn: (s) => (isChristian(s) ? 'Take it as a warning, and keep a vigil.' : 'Take it as a warning, and make offerings.'), label: 'Take it as a warning, and make offerings.', hint: () => '−500 denarii; pietas +3, stress −3', blocked: (s) => (!isChristian(s) && homeRitesBanned(s) ? homeRitesShut(s) : s.player.money < 500 ? 'Not enough money' : null),
        effect: (s) => fx.join(fx.money(s, -500), isChristian(s) ? 'A night\'s vigil at a martyr\'s shrine, and alms for the poor at the door.' : 'A lamb at the altar of the household gods, and incense for good measure.', pietas(s, 3), fx.stress(s, -3)) },
      { label: 'Dreams are the stomach talking, as Epicurus says.', hint: () => 'Nothing; stress +3 (it stays with you all the same)', effect: (s) => fx.join('You send him away without his fee. All the same, you think of it at odd moments.', fx.stress(s, 3)) },
    ],
  },
};
Object.assign(EVENTS, EV);

// —— incubation: sleep in the god's temple and wait for a healing dream ——
export const INCUBATION = 300;
export const healChance = (s: GameState) => clamp(0.35 + rel(s).pietas / 200, 0.3, 0.8);
ACTIONS.push({
  id: 'incubation', name: 'Sleep in the Temple of Aesculapius', category: 'self',
  desc: 'On Tiber Island the sick sleep in the god’s portico and wait for him to come in a dream with a cure. The priests interpret; the grateful leave clay models of what was healed.',
  // the temples were shut by law in 391
  visible: (s) => player(s).health < 60 && !ritesBanned(s) && !isChristian(s),
  blocked: (s) => notInRome(s) ?? (s.player.money < INCUBATION ? `The offering costs ${INCUBATION} denarii.` : s.stats.monthsPlayed - (s.flags.incubationAt ?? -99) < 12 ? 'The priests will not take you back within the year.' : null),
  odds: (s) => healChance(s),
  gain: () => `Costs ${INCUBATION} denarii. The god comes: health +12, stress −5; otherwise a night\'s rest: health +2`,
  run: (s) => {
    s.flags.incubationAt = s.stats.monthsPlayed;
    const paid = fx.money(s, -INCUBATION);
    if (chance(s, healChance(s))) return fx.join('In the night a tall man with a staff and a snake bends over you and tells you to eat no beans and walk by the river each morning. The priests nod: it is the god', paid, fx.health(s, 12), fx.stress(s, -5));
    return fx.join('You sleep badly among the coughing and wake with nothing but a stiff neck', paid, fx.health(s, 2));
  },
});
