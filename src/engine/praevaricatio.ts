// Praevaricatio. A prosecutor who had been bought by the defence and argued badly on purpose, so that the accused
// went free and could never be charged again on the same count, was a praevaricator. Cicero said Clodius had been one
// when he prosecuted Catiline in 65 BC (de haruspicum responso 42). It was itself a crime, and the defence knew which
// prosecutors could be bought.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { absMonth, trialChance } from './courts';
import { chance } from './rng';
import { addOpinion, shortName } from './util';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const THROW = 0.25;
export const EXPOSED = 0.25;
export const TELL = 0.05;
export const THEATRE = 0.3;
const defendant = (s: GameState) => s.people[s.player.trial?.defendantId ?? ''];
/** What the defence will pay: a share of his house's wealth. */
export const purse = (s: GameState) => Math.round(Math.max(8000, (s.families[defendant(s)?.familyId ?? '']?.wealth ?? 0) * 0.03) / 500) * 500;
const shift = (s: GameState, d: number) => { const t = s.player.trial!; t.edge = (t.edge ?? 0) + d; return `your chance at trial ${d >= 0 ? '+' : '−'}${Math.round(Math.abs(d) * 100)}%, now ${pct(trialChance(s, 'self'))}`; };

export function praevaricatioMonthly(s: GameState): void {
  const t = s.player.trial;
  if (!t || t.playerRole !== 'prosecutor' || t.charge === 'civil' || s.gameOver || s.pending.length || !defendant(s)?.alive) return;
  const ahead = t.year * 12 + t.month - absMonth(s);
  if (ahead < 1 || ahead > 2 || s.sflags.praevId === t.id || !chance(s, 0.25)) return;
  s.sflags.praevId = t.id;
  s.pending.push({ eventId: 'praevaricatio', ctx: {} });
}

const EV: Record<string, EventDef> = {
  praevaricatio: {
    id: 'praevaricatio', image: '🪙', title: () => 'An Offer from the Defence',
    valid: (s) => s.player.trial?.playerRole === 'prosecutor' && !!defendant(s),
    text: (s) => `A friend of ${shortName(defendant(s))} comes to see you after dark, alone, by the garden door. He does not ask you to drop the case: that would look like what it is. He asks only that you prosecute it badly. Call the wrong witnesses, forget a document, speak for an hour about nothing. ${shortName(defendant(s))} goes free, and can never be tried on that charge again.\n\nThere are ${purse(s).toLocaleString()} denarii in the bag on the table.`,
    options: [
      { label: 'Refuse, and tell the jury what was offered.', hint: () => `Your chance at trial +${Math.round(TELL * 100)}%; the defendant's opinion −10; ${pct(THEATRE)} the jury takes it for theatre, since you cannot prove it: dignitas −3 instead of the gain`,
        effect: (s) => {
          const d = defendant(s); if (d) addOpinion(d, -10, 'you told the jury he tried to buy you');
          if (chance(s, THEATRE)) return fx.join('You describe the bag and the garden door. The defence asks where the bag is now, and the jurors smile.', fx.dignitas(s, -3), d ? `${shortName(d)}'s opinion −10` : '');
          return fx.join('You open the trial by describing the bag, and the garden door, and the friend. The defence looks at its shoes.', shift(s, TELL), d ? `${shortName(d)}'s opinion −10` : '');
        } },
      { label: 'Refuse, and say nothing.', hint: () => 'Nothing changes', effect: () => 'You push the bag back across the table. He takes it without a word, as if he had expected nothing else.' },
      { label: 'Take the money, and lose the case.', hint: (s) => `+${purse(s).toLocaleString()}; your chance at trial −${Math.round(THROW * 100)}%; the defendant's opinion +20; ${pct(EXPOSED)} it comes out: dignitas −10, popularity −3, bribery exposure +10`,
        effect: (s) => {
          const d = defendant(s); if (d) addOpinion(d, 20, 'you threw his case');
          const base = fx.join('In court you are dull, careless and brief. The jurors notice; one of them falls asleep.', fx.money(s, purse(s)), shift(s, -THROW), d ? `${shortName(d)}'s opinion +20` : '');
          if (!chance(s, EXPOSED)) return base;
          s.player.bribeRisk += 10;
          return fx.join(base, 'Afterwards the defendant\'s freedman talks in a tavern, and the Forum calls you a praevaricator', fx.dignitas(s, -10), fx.popularity(s, -3), 'bribery exposure +10');
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
