// Scenes of retirement (otium). A retired consular was not gone: Cincinnatus was called from his plough, Cicero wrote
// his dialogues at Tusculum, Scipio Africanus sulked at Liternum, and friends rode out to the villa with the news.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { aetasQuiet } from './oldAgeState';
import * as fx from './effects';
import { player, stat } from './util';

export const DIALOGUE = 0.5;
export const dialogueOdds = (s: GameState) => Math.min(0.9, DIALOGUE + stat(player(s), 'learning') * 0.02);
const SCENES = ['otium_called', 'otium_dialogue', 'otium_visitors'] as const;

export function otiumScenesMonthly(s: GameState): void {
  if (!aetasQuiet(s) || s.gameOver || s.pending.length || !s.flags.otium || player(s).exiled) return;
  if (s.flags.otiumAt !== undefined && s.stats.monthsPlayed - s.flags.otiumAt < 12) return;
  if (!chance(s, 0.05)) return;
  s.flags.otiumAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: pick(s, [...SCENES]), ctx: {} });
}

const back = (s: GameState) => { delete s.flags.otium; return 'you return to public life'; };
const EV: Record<string, EventDef> = {
  otium_called: {
    id: 'otium_called', image: '🏛', title: () => 'The Senate sends for you',
    valid: (s) => !!s.flags.otium,
    text: () => `Two senators ride up the lane in the dust and find you among the vines. There is trouble in Rome, a quarrel no one in the Curia can settle, and men are saying that only you have the weight left to end it. They have brought your toga.`,
    options: [
      { label: 'Put down the pruning hook and go.', hint: () => 'Your retirement ends; dignitas +3; influence +3', effect: (s) => fx.join('You ride into Rome the next morning, and the crowd in the Forum parts for you.', `${back(s).replace(/^[a-z]/, (c) => c.toUpperCase())}`, fx.dignitas(s, 3), fx.influence(s, 3)) },
      { label: 'Send them back. Rome must learn to do without you.', hint: () => 'You stay retired; dignitas +1', effect: (s) => fx.join(`You give them dinner and send them home. The story of it goes round Rome faster than they do`, fx.dignitas(s, 1)) },
    ],
  },
  otium_dialogue: {
    id: 'otium_dialogue', image: '📜', title: () => 'A dialogue in the old manner',
    valid: (s) => !!s.flags.otium,
    text: () => `With the mornings your own at last, you begin a dialogue in the manner of Plato: great men of the past, gathered at a villa much like this one, talking about old age, or friendship, or the best form of the state. It would take a year. It might outlive you.`,
    options: [
      { label: 'Write it.', hint: (s) => `Learning check ${Math.round(dialogueOdds(s) * 100)}%: dignitas +3, popularity +2; otherwise it is admired by your friends only (dignitas +1); stress −3 either way`,
        effect: (s) => chance(s, dialogueOdds(s))
          ? fx.join(`The booksellers copy it by the dozen; young men quote it at dinner`, fx.dignitas(s, 3), fx.popularity(s, 2), fx.stress(s, -3))
          : fx.join(`Your friends praise it to your face. The booksellers do not ask for it`, fx.dignitas(s, 1), fx.stress(s, -3)) },
      { label: 'Leave philosophy to the Greeks.', hint: () => 'No effect', effect: () => 'You go back to the vines. They need you more than Plato does.' },
    ],
  },
  otium_visitors: {
    id: 'otium_visitors', image: '🍇', title: () => 'Visitors at the villa',
    valid: (s) => !!s.flags.otium,
    text: () => `Your old friends ride out from Rome for the vintage, with gossip, wine and a young senator who wants to meet you. Everyone talks about the elections as if you were still in them.`,
    options: [
      { label: 'Keep open house for them.', hint: () => '−1,000 denarii; influence +2; stress −2', blocked: (s) => (s.player.money < 1000 ? 'You need 1,000 denarii' : null),
        effect: (s) => fx.join(`Three days of wine and argument under the pergola`, fx.money(s, -1000), fx.influence(s, 2), fx.stress(s, -2)) },
      { label: 'Give them one dinner, and send them back.', hint: () => 'Stress −1', effect: (s) => fx.join(`A good dinner, and then quiet`, fx.stress(s, -1)) },
    ],
  },
};
Object.assign(EVENTS, EV);
