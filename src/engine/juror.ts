// On the jury. A senator was drawn by lot to sit in judgement on other senators, and the great trials were decided
// by men like him, at a price (the jury that acquitted Clodius was bought, said Cicero, "with money and with the
// favours of noble ladies"). Your vote, and what you do with the purse that comes to your door the night before.
import { imperialNames } from './factionNames';
import { arcAwaits } from './arcs';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import { addOpinion, addRelation, gentes, log, player, shortName } from './util';
import { exileNpc, npcImmune } from './courts';
import { inRomeNow } from './presence';
import { headOf } from './rivalState';
import { BREACH, addBond, bonded, breach, repay } from './bonds';
import * as fx from './effects';
import { freeMen } from './historyLock';
import { inUse } from '../data/datedThings';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const CHARGES = ['extortion in his province', 'bribery at the consular elections', 'treason against the majesty of the Roman people', 'violence in the Forum'];
const purse = (s: GameState) => Math.round(Math.max(10_000, s.player.money * 0.1) / 1000) * 1000;
const denounceOdds = (s: GameState) => fx.checkChance(s, 'oratory', 9);
/** The verdict, with your vote and the men who follow your lead: the evidence is strong (55% to convict). */
const convictOdds = (lean: number) => Math.min(0.95, Math.max(0.05, 0.55 + lean));
function verdict(s: GameState, c: Record<string, unknown>, lean: number): string {
  const d = P(s, c, 'def');
  if (chance(s, convictOdds(lean))) { exileNpc(s, d); log(s, `${shortName(d)} is condemned and goes into exile.`, 'politics'); return `The urn is emptied: ${shortName(d)} is condemned, and leaves Rome`; }
  return `The urn is emptied: ${shortName(d)} is acquitted`;
}
/** Heads of houses who can be tried: not in office or governing (npcImmune), not your wife's father, your pact partner or your sworn friend. */
/** A warning on any vote against a man you are bound to. */
const boundWarn = (s: GameState, c: Record<string, unknown>) => (bonded(s, String(c.def)) ? `. You are bound to him: this breaks faith (his opinion ${BREACH.opinion}, his house ${BREACH.house}, dignitas ${BREACH.dignitas}, your other friends ${BREACH.others})` : '');
const heads = (s: GameState): Person[] => {
  const close = new Set([...(s.sflags.pact ?? '').split(','), s.flags.aemulusSworn === 1 ? s.sflags.aemulus ?? '' : '']);
  const wife = player(s).spouseId ? s.people[player(s).spouseId!] : undefined;
  return Object.values(s.families).filter((f) => !f.isPlayer).map((f) => headOf(s, f))
    .filter((p): p is Person => !!p && p.alive && p.senator && !p.exiled && inRomeNow(s, p) && p.id !== s.princepsId && !arcAwaits(s, p.hist) && !npcImmune(s, p) && !close.has(p.id) && !(wife && p.childrenIds?.includes(wife.id)));
};

export function jurorMonthly(s: GameState): void {
  const pc = player(s);
  if (!inUse('jury', s.year)) return; // no standing jury courts before the lex Calpurnia, nor after the prefects took them over
  if (s.gameOver || !pc.senator || pc.exiled || !s.player.inRome || s.pending.length || s.player.trial) return;
  if (imperialNames(s) && s.princepsId === s.playerId) return; // Caesar is not drawn for a jury: he hears appeals
  if (s.stats.monthsPlayed - (s.flags.juryAt ?? -99) < 30 || !chance(s, 0.025)) return;
  const hs = heads(s);
  if (hs.length < 2) return;
  const tried = freeMen(s, hs); // a man of history does not stand a trial the dice made up
  if (!tried.length) return;
  const def = pick(s, tried);
  const pros = pick(s, hs.filter((p) => p.id !== def.id));
  s.flags.juryAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'jury_duty', ctx: { def: def.id, pros: pros.id, charge: pick(s, CHARGES) } });
}

const P = (s: GameState, c: Record<string, unknown>, k: 'def' | 'pros') => s.people[String(c[k])];
const fam = (s: GameState, p: Person) => gentes(s.families[p.familyId].nomen);
const EV: Record<string, EventDef> = {
  jury_duty: {
    id: 'jury_duty', image: '🗳', title: () => 'You Sit on the Jury',
    valid: (s, c) => !!P(s, c, 'def')?.alive && !!P(s, c, 'pros')?.alive,
    text: (s, c) => `The lot has drawn your name for the jury in the trial of ${shortName(P(s, c, 'def'))} of the ${fam(s, P(s, c, 'def'))}, accused of ${String(c.charge)} by ${shortName(P(s, c, 'pros'))} of the ${fam(s, P(s, c, 'pros'))}. The evidence is strong. The night before the vote, a freedman of the accused calls at your house with a purse of ${purse(s).toLocaleString()} denarii, and a smile.`,
    options: [
      { label: 'Take the purse, and vote to acquit.', hint: (s) => `+${purse(s).toLocaleString()} denarii; bribery exposure +8; the accused's house +10, the prosecutor's −10. Conviction ${pct(convictOdds(-0.1))}`,
        effect: (s, c) => { addRelation(s, P(s, c, 'def').familyId, 10); addRelation(s, P(s, c, 'pros').familyId, -10); s.player.bribeRisk += 8; return fx.join('You drop your tablet marked A, for absolvo, into the urn', fx.money(s, purse(s)), 'bribery exposure +8', verdict(s, c, -0.1)); } },
      { label: 'Send the purse back, and vote on the evidence: condemn.', hint: (s, c) => `Dignitas +2; the prosecutor's house +10, the accused's −15. Conviction ${pct(convictOdds(0.05))}${boundWarn(s, c)}`,
        effect: (s, c) => { addRelation(s, P(s, c, 'pros').familyId, 10); addRelation(s, P(s, c, 'def').familyId, -15); return fx.join(breach(s, String(c.def), 'you voted to condemn him'), 'Your tablet is marked C, for condemno', fx.dignitas(s, 2), verdict(s, c, 0.05)); } },
      { label: 'Send the purse back, but vote to acquit: he is a man of your order.', hint: () => `The accused's house +15 and his own opinion +20, for a vote not bought is remembered; the prosecutor's house −10. Conviction ${pct(convictOdds(-0.1))}`,
        effect: (s, c) => { const d = P(s, c, 'def'); const paid = repay(s, d.id); if (!paid) addBond(s, 'beneficium', d.id, 'you acquitted him and took nothing'); addRelation(s, d.familyId, 15); addOpinion(d, 20, 'You acquitted him without taking his money'); addRelation(s, P(s, c, 'pros').familyId, -10); return fx.join('You acquit him for nothing, which he will remember better than a bribe', paid || 'he owes you (beneficium)', verdict(s, c, -0.1)); } },
      { label: 'Rise in court and denounce the bribe.', hint: (s, c) => `Oratory check ${pct(denounceOdds(s))}: dignitas +6 and popularity +3, the accused's house −25 and conviction ${pct(convictOdds(0.4))}; if they make you look a liar, dignitas −3, the same enmity, and conviction ${pct(convictOdds(-0.15))}${boundWarn(s, c)}`,
        effect: (s, c) => { addRelation(s, P(s, c, 'def').familyId, -25); const br = breach(s, String(c.def), 'you denounced him to the court'); if (chance(s, denounceOdds(s))) return fx.join(br, 'You hold up the purse before the praetor and tell the court where it came from', fx.dignitas(s, 6), fx.popularity(s, 3), verdict(s, c, 0.4)); return fx.join(br, 'The freedman swears he has never seen you. The jurors who took their purses look at the floor', fx.dignitas(s, -3), verdict(s, c, -0.15)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
