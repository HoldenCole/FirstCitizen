// The first speech. A new senator sat among the pedarii at the back and was asked his opinion last, if at all: the
// presiding magistrate went down the roll by rank, consulars first, and by the time he reached the quaestorii the
// matter was usually settled. Some young men waited years to speak; some, like the young Cato, made a name with
// their first sentence; Cicero thought it wise to say little and be heard to say it well.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { mayStillSpeak } from './timeline';
import * as fx from './effects';
import { player } from './util';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const boldOdds = (s: GameState) => fx.checkChance(s, 'oratory', 10);
const carthage = (s: GameState) => s.year >= -157 && s.year <= -150 && mayStillSpeak(s, 'cato_e');

export function maidenSpeechMonthly(s: GameState): void {
  const pc = player(s);
  if (s.flags.maidenDone || !pc.senator || pc.offices.some((o) => ['praetor', 'consul', 'censor'].includes(o.office)) || pc.exiled || !s.player.inRome || s.gameOver || s.pending.length || !chance(s, 0.12)) return;
  s.flags.maidenDone = 1;
  s.pending.push({ eventId: 'maiden_speech', ctx: {} });
}

const EV: Record<string, EventDef> = {
  maiden_speech: {
    id: 'maiden_speech', image: '🗣', title: () => 'Your First Sentence in the Senate',
    text: (s) => `The consul has gone down the benches all morning, consulars first, then the praetorii, and every one of them has said the same thing at length. It is late; the light through the high windows has moved halfway across the floor. Then, astonishingly, he says your name. The back benches turn to look. ${carthage(s) ? 'Old Cato, in the front row, ends every speech he makes, whatever the subject, with the words "and Carthage must be destroyed." ' : ''}${s.year < -81 ? 'Three hundred' : s.year < -44 ? 'Six hundred' : s.year < -28 ? 'Nine hundred' : 'Six hundred'} men are waiting to see what kind of senator you are going to be.`,
    options: [
      { label: 'Disagree with the consulars, and say why.', hint: (s) => `Oratory check (${pct(boldOdds(s))}): a name made in one speech (dignitas +6, influence +3); or a new voice that should have waited (dignitas −4)`,
        effect: (s) => {
          if (fx.roll(s, boldOdds(s))) return fx.join('You take the argument the consulars made and turn it inside out, briefly, and sit down before they have finished frowning. In the vestibule afterwards, men you have never met want to shake your hand.', fx.dignitas(s, 6), fx.influence(s, 3));
          return fx.join('You disagree, and go on disagreeing, and lose your thread in front of the whole Senate. A consular asks drily whether the young senator has finished.', fx.dignitas(s, -4));
        } },
      { label: 'Agree with the last speaker, in one good sentence.', hint: () => 'Dignitas +2: a man who knows his place and uses it well',
        effect: (s) => fx.join('"I agree with Lucius, and I could not say it better, so I will not try." It gets a laugh, and it is remembered kindly.', fx.dignitas(s, 2)) },
      { label: 'End, whatever the question, with "and Carthage must be destroyed."', hint: () => 'Cato smiles: the optimates +4, popularity +2; the consul is not amused (dignitas −1)',
        blocked: (s) => (!carthage(s) ? 'Only in Cato\'s last years.' : null), hidden: (s) => !carthage(s),
        effect: (s) => fx.join('The front bench turns. Cato, very slowly, smiles. By the next day your sentence has been repeated in every barber\'s shop in Rome.', fx.standing(s, 'optimates', 4), fx.popularity(s, 2), fx.dignitas(s, -1)) },
    ],
  },
};
Object.assign(EVENTS, EV);
