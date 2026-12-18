// On the jury. A senator was drawn by lot to sit in judgement on other senators, and the great trials were decided
// by men like him, at a price (the jury that acquitted Clodius was bought, said Cicero, "with money and with the
// favours of noble ladies"). Your vote, and what you do with the purse that comes to your door the night before.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { addRelation, gentes, player, shortName } from './util';
import { headOf } from './rivalState';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const CHARGES = ['extortion in his province', 'bribery at the consular elections', 'treason against the majesty of the Roman people', 'violence in the Forum'];
const purse = (s: GameState) => Math.round(Math.max(10_000, s.player.money * 0.1) / 1000) * 1000;
const denounceOdds = (s: GameState) => fx.checkChance(s, 'oratory', 9);
const heads = (s: GameState): Person[] => Object.values(s.families).filter((f) => !f.isPlayer).map((f) => headOf(s, f)).filter((p): p is Person => !!p && p.alive && p.senator && !p.exiled);

export function jurorMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || !pc.senator || pc.exiled || !s.player.inRome || s.pending.length || s.player.trial) return;
  if (s.stats.monthsPlayed - (s.flags.juryAt ?? -99) < 30 || !chance(s, 0.025)) return;
  const hs = heads(s);
  if (hs.length < 2) return;
  const def = pick(s, hs);
  const pros = pick(s, hs.filter((p) => p.id !== def.id));
  s.flags.juryAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'jury_duty', ctx: { def: def.id, pros: pros.id, charge: pick(s, CHARGES) } });
}

const P = (s: GameState, c: Record<string, unknown>, k: 'def' | 'pros') => s.people[String(c[k])];
const fam = (s: GameState, p: Person) => gentes(s.families[p.familyId].nomen);
const EV: Record<string, EventDef> = {
  jury_duty: {
    id: 'jury_duty', image: '🏺', title: () => 'You Sit on the Jury',
    valid: (s, c) => !!P(s, c, 'def')?.alive && !!P(s, c, 'pros')?.alive,
    text: (s, c) => `The lot has drawn your name for the jury in the trial of ${shortName(P(s, c, 'def'))} of the ${fam(s, P(s, c, 'def'))}, accused of ${String(c.charge)} by ${shortName(P(s, c, 'pros'))} of the ${fam(s, P(s, c, 'pros'))}. The evidence is strong. The night before the vote, a freedman of the accused calls at your house with a purse of ${purse(s).toLocaleString()} denarii, and a smile.`,
    options: [
      { label: 'Take the purse, and vote to acquit.', hint: (s) => `+${purse(s).toLocaleString()} denarii; bribery exposure +8; the accused's house +10, the prosecutor's −10`,
        effect: (s, c) => { addRelation(s, P(s, c, 'def').familyId, 10); addRelation(s, P(s, c, 'pros').familyId, -10); s.player.bribeRisk += 8; return fx.join('You drop your tablet marked A, for absolvo, into the urn', fx.money(s, purse(s)), 'bribery exposure +8'); } },
      { label: 'Send the purse back, and vote on the evidence: condemn.', hint: () => 'Dignitas +2; the prosecutor\'s house +10, the accused\'s −15',
        effect: (s, c) => { addRelation(s, P(s, c, 'pros').familyId, 10); addRelation(s, P(s, c, 'def').familyId, -15); return fx.join('Your tablet is marked C, for condemno. The vote is close', fx.dignitas(s, 2)); } },
      { label: 'Send the purse back, but vote to acquit: he is a man of your order.', hint: () => 'The accused\'s house +10, the prosecutor\'s −10',
        effect: (s, c) => { addRelation(s, P(s, c, 'def').familyId, 10); addRelation(s, P(s, c, 'pros').familyId, -10); return 'You acquit him for nothing, which he will remember better than a bribe'; } },
      { label: 'Rise in court and denounce the bribe.', hint: (s) => `Oratory check ${pct(denounceOdds(s))}: dignitas +6 and popularity +3, the accused's house −25; if they make you look a liar, dignitas −3 and the same enmity`,
        effect: (s, c) => { addRelation(s, P(s, c, 'def').familyId, -25); if (chance(s, denounceOdds(s))) return fx.join('You hold up the purse before the praetor and tell the court where it came from. The accused is condemned by a large majority', fx.dignitas(s, 6), fx.popularity(s, 3)); return fx.join('The freedman swears he has never seen you. The jurors who took their purses look at the floor', fx.dignitas(s, -3)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
