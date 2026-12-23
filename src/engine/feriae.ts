// The Latin Festival. Early in their year both consuls had to leave Rome for the Alban Mount, to sacrifice a white
// bull to Jupiter Latiaris for all the Latin towns, each of which took its share of the meat. While they were away a
// young noble governed the city as "prefect of the city for the Latin Festival", often a consul's own son. If any
// detail of the rite went wrong (a town left out of the meat, a word missed in a prayer) it had to be performed again:
// in 176 BC the magistrate of Lanuvium forgot to pray for the Roman people, and the whole festival was repeated
// (Livy 41.16). A repetition kept a consul out of Rome, and his enemies knew it.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { addOpinion, age, player, shortName } from './util';
import { hostileColleague } from './collega';
import { pietas } from './religion';
import { isChristian } from './religionState';
import { favour } from './faith';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const CAREFUL_FLAW = 0.15;
export const HURRIED_FLAW = 0.4;
export const SILENT_FLAW = 0.5;
export const COLLEAGUE_GAIN = 8;
/** a Christian who sacrifices to Jupiter has lapsed, in his Church's eyes */
export const LAPSE = 15;
const lapse = (s: GameState) => (isChristian(s) ? favour(s, -LAPSE) : '');
const lapseHint = (s: GameState) => (isChristian(s) ? `; you sacrifice to Jupiter: the Christians' regard −${LAPSE}` : '');
const prefectHint = (s: GameState) => { const son = prefectSon(s); return son ? `; ${shortName(son)} keeps the city as prefect (his dignitas +3, opinion +10)` : ''; };

/** A son old enough to keep the city for the festival (the post went to youths, some barely of age). */
export const prefectSon = (s: GameState): Person | undefined =>
  player(s).childrenIds.map((id) => s.people[id]).find((p) => p?.alive && !p.exiled && p.gender === 'm' && age(s, p) >= 14 && age(s, p) <= 24);

/** The consul goes up the mountain from Rome: not from a province, a war or an exile. */
const atHome = (s: GameState): boolean => player(s).currentOffice === 'consul' && s.player.inRome && !s.player.command && !player(s).exiled;

export function feriaeMonthly(s: GameState): void {
  if (!atHome(s) || s.year > 391 || isChristian(s) || s.month < 2 || s.month > 4 || s.flags.feriaeYear === s.year || s.gameOver || s.pending.length) return;
  s.flags.feriaeYear = s.year;
  s.pending.push({ eventId: 'feriae', ctx: {} });
}

/** The son named prefect: a first step on the ladder, and a boy's pride. */
function prefect(s: GameState): string {
  const son = prefectSon(s);
  if (!son) return '';
  son.dignitas += 3;
  addOpinion(son, 10, 'you made him prefect of the city');
  return `${shortName(son)} keeps the city as prefect for the festival (his dignitas +3, opinion +10)`;
}

function flaw(s: GameState, p: number): string {
  if (!chance(s, p)) return 'The bull falls cleanly, every town takes its share, and the rite is good.';
  s.pending.push({ eventId: 'feriae_flaw', ctx: {} });
  return 'On the road down, a messenger from the pontiffs catches you up.';
}

const EV: Record<string, EventDef> = {
  feriae: {
    id: 'feriae', image: '🐂', valid: atHome, title: () => 'The Latin Festival',
    text: (s) => {
      const son = prefectSon(s);
      return `Before the campaigning season the consuls must leave Rome together and go up the Alban Mount, to the old shrine of Jupiter of the Latins, and sacrifice a white bull for all the Latin towns. Each of the forty-seven peoples must get its piece of the meat, and each magistrate must say his prayer word for word. If anything is missed, the whole festival must be done again.\n\n${son ? `You name your son ${shortName(son)} prefect of the city for the days you are away, as consuls do. He tries very hard not to look pleased.` : 'A young man of a good house is named prefect of the city for the days you are away.'} Your lictors wait at the gate.`;
    },
    options: [
      { label: 'Keep every word of the rite, however long it takes.', hint: (s) => `${pct(CAREFUL_FLAW)} a flaw is still found; pietas +1; stress +2${lapseHint(s)}${prefectHint(s)}`,
        effect: (s) => fx.join('You stand three hours in the wind on the mountain, with your head veiled, and correct the magistrate of Lanuvium twice.', prefect(s), pietas(s, 1), fx.stress(s, 2), lapse(s), flaw(s, CAREFUL_FLAW)) },
      { label: 'Hurry the rite: there is business in Rome.', hint: (s) => `${pct(HURRIED_FLAW)} a flaw is found and the festival must be done again; influence +2 for the days saved${lapseHint(s)}${prefectHint(s)}`,
        effect: (s) => fx.join('The bull is down and the meat is shared before noon. You are back in the Forum the next day.', prefect(s), fx.influence(s, 2), lapse(s), flaw(s, HURRIED_FLAW)) },
      { label: 'Go up the mountain, but say no prayer to Jupiter.', hint: (s) => `For a Christian consul. ${pct(SILENT_FLAW)} the pontiffs call it a flaw; your faith is not compromised${prefectHint(s)}`,
        hidden: (s) => !isChristian(s), blocked: (s) => (!isChristian(s) ? 'Only a Christian would refuse the prayer' : null),
        effect: (s) => fx.join('You stand at the altar with your hands at your sides while your colleague says the words. The pontiffs notice.', prefect(s), flaw(s, SILENT_FLAW)) },
    ],
  },
  feriae_flaw: {
    id: 'feriae_flaw', image: '🐂', valid: atHome, title: () => 'A Flaw in the Rite',
    text: (s) => {
      const c = hostileColleague(s);
      return `The magistrate of one of the Latin towns forgot to pray for the Roman people, or the meat for one of the towns was never handed over: the pontiffs have found the fault, and they rule that the whole festival must be performed again.\n\nThat is another week on the mountain, and the road there and back.${c ? ` ${shortName(c)}, your colleague, has already said he cannot spare the time to go up again himself, and smiles while he says it.` : ''}`;
    },
    options: [
      { label: 'Go back up the mountain and do it again.',
        hint: (s) => `Influence −3; pietas +1${hostileColleague(s) ? `; your colleague has Rome to himself (his dignitas +${COLLEAGUE_GAIN})` : ''}`,
        effect: (s) => {
          const c = hostileColleague(s);
          if (c) c.dignitas += COLLEAGUE_GAIN;
          return fx.join('You climb the mountain again in the rain, with a second white bull that cost twice the first.', fx.influence(s, -3), pietas(s, 1), c ? `${shortName(c)} holds the assemblies while you are gone (his dignitas +${COLLEAGUE_GAIN})` : '');
        } },
      { label: 'Declare the rite good enough, and stay in Rome.', hint: () => 'Pietas −4; dignitas −3: your enemies will say your year began under a flaw',
        effect: (s) => fx.join('You say that the gods are not lawyers. The pontiffs write it down.', pietas(s, -4), fx.dignitas(s, -3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
