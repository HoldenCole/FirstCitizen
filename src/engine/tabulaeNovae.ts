// New tablets. "Tabulae novae", fresh account books, meant the cancellation of debts: the cry of every desperate man in
// the late Republic. Catiline promised it in 63 BC; the praetor Caelius proposed it in 48 and was driven from office;
// the tribune Dolabella tried again in 47 and the Forum ran with blood (Caesar, Civil War 3.20; Dio 42.29–33). Every
// senator was a creditor or a debtor, and usually both.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp } from './rng';
import { addOpinion, age, player, wipeDebts } from './util';
import * as fx from './effects';
import { fastiOnRails } from './fasti';

const pct = (p: number) => `${Math.round(p * 100)}%`;
export const PASS = 0.35;
export const RECALL = 0.6;
/** The bill's chance with your voice against it: none while history runs on its rails, for no such bill ever passed. */
export const passAgainst = (s: GameState) => (fastiOnRails(s) ? 0 : PASS - 0.15);
export const lent = (s: GameState) => (s.player.loans ?? []).reduce((a, l) => a + l.amount, s.flags.loanBook ?? 0);
export const owed = (s: GameState) => (s.player.debts ?? []).reduce((a, d) => a + d.amount, 0);

export function tabulaeNovaeMonthly(s: GameState): void {
  const pc = player(s);
  if (imperialNames(s) || s.year < -88 || !pc.senator || pc.exiled || !s.player.inRome || s.gameOver || s.pending.length || age(s, pc) < 25) return;
  const crisis = [-63, -48, -47].includes(s.year) || s.world.plebUnrest > 70;
  if (!crisis || s.laws.some((l) => l.id === 'novae_tabulae') || s.year - (s.flags.tabulaeAt ?? -9999) < 10 || !chance(s, 0.03)) return;
  s.flags.tabulaeAt = s.year;
  s.pending.push({ eventId: 'tabulae_novae', ctx: {} });
}

/** If the bill passes: every debt is wiped, yours to others and theirs to you. */
function cancel(s: GameState): string {
  for (const l of s.player.loans ?? []) { const p = s.people[l.personId]; if (p) addOpinion(p, 10, 'his debt to you was cancelled'); }
  const [a, b] = wipeDebts(s);
  s.world.plebUnrest = clamp(s.world.plebUnrest - 22, 0, 100);
  s.world.stability = clamp(s.world.stability - 12, 0, 100);
  s.laws.push({ id: 'novae_tabulae', enactedYear: s.year, proposerId: '' }); // another man's bill: you only spoke to it
  return `The bill passes: every debt in Rome is cancelled${a ? `, and ${a.toLocaleString()} owed to you is gone` : ''}${b ? `, and so is the ${b.toLocaleString()} you owed` : ''}; the plebs' unrest −22, stability −12`;
}

const EV: Record<string, EventDef> = {
  tabulae_novae: {
    id: 'tabulae_novae', image: '🧾', title: () => 'New tablets',
    text: (s) => `${s.year === -63 ? 'Catiline is standing for the consulship on one promise, and everyone knows what it is' : `A ${s.year === -48 ? 'praetor' : 'tribune'} has posted a bill in the Forum`}: tabulae novae, new account books. Every debt in Rome would be cancelled at a stroke. The tenements cheer him; the bankers have shut their tables; half the Senate owes more than it owns and is suddenly very quiet.\n\n${lent(s) ? `You have ${lent(s).toLocaleString()} out on loan. ` : ''}${owed(s) ? `You owe ${owed(s).toLocaleString()}. ` : ''}${!lent(s) && !owed(s) ? 'You neither lend nor owe, which in Rome makes you almost unique.' : ''}`,
    options: [
      { label: 'Speak for the bill.', hint: () => `${pct(PASS + 0.1)} it passes and every debt, to you or from you, is wiped; the Populares' regard +5, the Optimates' −5, popularity +4`,
        effect: (s) => fx.join(fx.standing(s, 'populares', 5), fx.standing(s, 'optimates', -5), fx.popularity(s, 4), chance(s, PASS + 0.1) ? cancel(s) : 'The Senate passes its last decree, and the bill dies on the Rostra with its author.') },
      { label: 'Speak against it, for the faith of contracts.', hint: (s) => `${pct(passAgainst(s))} it passes anyway; the Optimates' regard +5, popularity −3`,
        effect: (s) => fx.join(fx.standing(s, 'optimates', 5), fx.popularity(s, -3), chance(s, passAgainst(s)) ? cancel(s) : 'The bill fails. The bankers open their tables again, and remember who stood with them.') },
      { label: 'Call in your loans before the vote.', hint: (s) => `+${Math.round(lent(s) * RECALL).toLocaleString()} now (${pct(RECALL)} of what is owed); each debtor's opinion −10; the bill no longer touches you as creditor`,
        blocked: (s) => (!lent(s) ? 'You have nothing out on loan' : null),
        effect: (s) => {
          const back = Math.round(lent(s) * RECALL);
          for (const l of s.player.loans ?? []) { const p = s.people[l.personId]; if (p) addOpinion(p, -10, 'you called in his loan before the new tablets'); }
          s.player.loans = [];
          return fx.join('Your freedmen are at every debtor\'s door by dawn. Most pay something, in terror.', fx.money(s, back), 'each debtor\'s opinion −10');
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
