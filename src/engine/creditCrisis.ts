// The credit crisis of AD 33 (Tacitus, Annals 6.16–17). Informers revived Caesar the dictator's forgotten law on
// lending, which required two-thirds of a man's capital to be held in Italian land. Every senator was guilty. The
// Senate gave them eighteen months to comply; everyone called in his loans at once to buy land, money vanished, and
// land prices fell through the floor. Tiberius ended it by lending a hundred million sesterces through the banks,
// interest-free for three years, against land pledged at twice its value.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { reigningPrinceps } from './court';
import { absMonth } from './courts';
import { chance } from './rng';
import { addOpinion, log, player, shortName } from './util';
import { PROPERTY_TYPES } from '../data/world';
import * as fx from './effects';

export const LAND_LOSS = 0.15;
export const RECALL = 0.8;
export const INFORMER = 0.4;
export const FINE = 0.2;
export const CAP = 30000;

/** How many farms the law makes you buy (a third of your cash, at 15,000 each), and what you pay in a seller's panic. */
export const farms = (s: GameState) => Math.max(1, Math.min(4, Math.floor(s.player.money * 0.3 / 15000)));
export const landCost = (s: GameState) => farms(s) * 15000 + Math.round(s.player.money * LAND_LOSS);
const lent = (s: GameState) => (s.player.loans ?? []).reduce((a, l) => a + l.amount, 0);
export const caesarLoan = (s: GameState) => Math.min(CAP, Math.round(Math.max(0, s.player.money) / 3 / 100) * 100);

export function creditCrisisMonthly(s: GameState): void {
  if (s.flags.caesarLoan && absMonth(s) >= (s.flags.caesarLoanDue ?? 0)) repayCaesar(s);
  const pc = player(s);
  if (s.flags.creditCrisisSeen || s.year < 33 || s.year > 34 || s.gameOver || pc.exiled || s.pending.length || !pc.senator || s.player.money < 20000 || !chance(s, 0.15)) return;
  s.flags.creditCrisisSeen = 1;
  s.pending.push({ eventId: 'credit_crisis', ctx: {} });
}

/** Three years on, the banks want Caesar's money back, to the coin: from the strongbox, or else from the pledged land. */
function repayCaesar(s: GameState): void {
  const owe = s.flags.caesarLoan ?? 0;
  delete s.flags.caesarLoan; delete s.flags.caesarLoanDue;
  if (s.player.money >= owe) { s.player.money -= owe; log(s, `The banks collect Caesar's interest-free loan: ${owe.toLocaleString()} denarii, to the coin.`, 'info'); return; }
  const short = owe - Math.max(0, s.player.money);
  s.player.money = Math.min(s.player.money, 0);
  let taken = 0; let n = 0;
  while (taken < short) { const i = s.player.properties.findIndex((p) => PROPERTY_TYPES[p.type]?.rural); if (i < 0) break; taken += PROPERTY_TYPES[s.player.properties[i].type].cost / 2; s.player.properties.splice(i, 1); n++; }
  log(s, `You cannot repay Caesar's loan in full. The banks take your cash${n ? ` and ${n} of your pledged estates, at half their price` : ''}${taken < short ? `; ${Math.round(short - taken).toLocaleString()} is written off, and remembered` : ''}.`, 'bad');
}

const EV: Record<string, EventDef> = {
  credit_crisis: {
    id: 'credit_crisis', image: '📉', title: () => 'The law on lending',
    text: (s) => `The informers have found an old law of the dictator Caesar: no man may keep more than a third of his capital out of Italian land. Every senator in Rome breaks it, and so do you: your strongbox holds ${s.player.money.toLocaleString()} denarii${lent(s) ? `, and ${lent(s).toLocaleString()} more is out on loan` : ''}. The Senate has given everyone eighteen months to put things right.\n\nSo every man in Rome is calling in his loans to buy land at once. There is no coin to be had anywhere, and estates are selling for half what they fetched last year, because the men who owned them must sell to pay what they owe.`,
    options: [
      { label: 'Buy land, as the law says.', hint: (s) => `${farms(s)} farmstead${farms(s) > 1 ? 's' : ''} for ${landCost(s).toLocaleString()}: you pay ${Math.round(s.player.money * LAND_LOSS).toLocaleString()} over what they will be worth when the panic ends; dignitas +1, and the informers have nothing on you`,
        effect: (s) => {
          const n = farms(s); const cost = landCost(s);
          for (let i = 0; i < n; i++) s.player.properties.push({ id: `pr${s.nextId++}`, type: 'farm', name: '', condition: 85, boughtYear: s.year });
          return fx.join(`You buy ${n === 1 ? 'a farm' : `${n} farms`} in the Sabine country from a desperate neighbour, then watch the price of land keep falling. (${n} farmstead${n > 1 ? 's' : ''} added to your estates)`, fx.money(s, -cost), fx.dignitas(s, 1));
        } },
      { label: 'Call in every loan you have made.', hint: (s) => `+${Math.round(lent(s) * RECALL).toLocaleString()} now (${Math.round(RECALL * 100)}% of what is owed: your debtors pay what they can); each debtor's opinion −10`,
        hidden: (s) => !lent(s), blocked: (s) => (!lent(s) ? 'You have nothing out on loan' : null),
        effect: (s) => {
          const back = Math.round(lent(s) * RECALL);
          for (const l of s.player.loans ?? []) { const p = s.people[l.personId]; if (p) addOpinion(p, -10, 'you called in his loan in the crisis'); }
          s.player.loans = [];
          return fx.join('Your freedmen go from house to house with the tablets. Most of them pay something, and nobody forgives you.', fx.money(s, back), 'Each debtor\'s opinion −10');
        } },
      { label: 'Borrow from Caesar\'s bank, interest-free, against your land.', labelFn: (s) => { const p = reigningPrinceps(s); return p ? `Borrow from ${shortName(p)}'s bank, interest-free, against your land.` : 'Borrow from Caesar\'s bank, interest-free, against your land.'; },
        hint: (s) => `+${caesarLoan(s).toLocaleString()} now, repaid in full in three years with no interest; ${reigningPrinceps(s) ? 'Caesar\'s opinion +5; ' : ''}you need a country estate to pledge, and if you cannot pay the banks take estates at half their price`,
        blocked: (s) => (!s.player.properties.some((p) => PROPERTY_TYPES[p.type]?.rural) ? 'You have no country estate to pledge (a town house will not do)' : !reigningPrinceps(s) ? 'There is no Caesar to lend' : null),
        effect: (s) => {
          const p = reigningPrinceps(s)!; const sum = caesarLoan(s);
          // not an ordinary debt (engine/creditors.ts would let it be paid in votes or rolled over at interest): the banks collect it on the day
          s.flags.caesarLoan = sum; s.flags.caesarLoanDue = absMonth(s) + 36;
          addOpinion(p, 5, 'you took his loan and calmed the market');
          return fx.join(`The bankers in the Forum count out the money against your estates, at twice what they would fetch today. You owe it to ${shortName(p)} in three years, to the coin. (Caesar's opinion +5)`, fx.money(s, sum));
        } },
      { label: 'Keep your money in your strongbox, and wait.', hint: () => `${Math.round(INFORMER * 100)}% an informer names you, and you pay a fine of ${Math.round(FINE * 100)}% of your cash; otherwise the panic passes you by`,
        effect: (s) => {
          if (chance(s, INFORMER)) return fx.join('An informer you have never met lays your name before the praetor, with the size of your strongbox to the nearest thousand.', fx.money(s, -Math.round(s.player.money * FINE)));
          return 'You do nothing, which in a panic is a kind of courage. In eighteen months the law is forgotten again.';
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
