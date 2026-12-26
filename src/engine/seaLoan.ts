// The sea loan. Cato the Elder, who despised usury, lent on ships: he made his borrowers form a company of fifty
// partners with fifty ships, took one share himself through his freedman Quintio, and so spread the risk of storms
// across them all (Plutarch, Cato 21). A sea loan paid high because the lender lost everything if the ship went down.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import { age, log, player } from './util';
import * as fx from './effects';
import { isChristian } from './religionState';
import { ritesBanned } from './riteLaw';

export const STAKE = 5000;
export const RETURN = 8000;
export const SINGLE_RETURN = 12000;
export const FLEET_LOSS = 0.1; // one share in fifty ships: rarely all lost, but a bad season costs
export const SINGLE_LOSS = 0.35;
/** after news of a storm off Malea the odds worsen */
export const FLEET_STORM = 0.25;
export const SINGLE_STORM = 0.6;
/** what the banker offers after the storm: 70% of a fleet share's return, 40% of one ship's (each close to its odds, so it is a matter of nerve) */
export const sellPrice = (s: GameState) => (s.flags.seaLoanSingle === 1 ? SINGLE_RETURN * 0.4 : RETURN * 0.7);
const lossOdds = (s: GameState) => (s.flags.seaLoanSingle === 1 ? (s.flags.seaStorm === 1 ? SINGLE_STORM : SINGLE_LOSS) : (s.flags.seaStorm === 1 ? FLEET_STORM : FLEET_LOSS));

const pct = (p: number) => `${Math.round(p * 100)}%`;

export function seaLoanMonthly(s: GameState): void {
  const due = s.flags.seaLoanDue;
  if (due !== undefined) {
    const m = s.stats.monthsPlayed;
    // two voyages in five meet a storm (seaStorm 1); the rest sail calm (2). The news comes in the middle months, whenever one is clear
    if (!s.flags.seaStorm && m >= due - 4) s.flags.seaStorm = chance(s, 0.4) ? -1 : 2;
    if (s.flags.seaStorm === -1 && m >= due - 4 && m <= due - 2 && !s.pending.length && (m === due - 2 || chance(s, 0.5))) { s.flags.seaStorm = 1; s.pending.push({ eventId: 'sea_overdue', ctx: {} }); }
    if (s.stats.monthsPlayed >= due) settle(s);
    return;
  }
  const pc = player(s);
  if (s.gameOver || pc.exiled || s.pending.length || age(s, pc) < 25 || s.player.money < STAKE * 2) return;
  if (s.stats.monthsPlayed - (s.flags.seaLoanAt ?? -999) < 120 || !chance(s, 0.006)) return;
  s.flags.seaLoanAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'sea_loan', ctx: {} });
}

function settle(s: GameState): void {
  const single = s.flags.seaLoanSingle === 1;
  const loss = lossOdds(s);
  delete s.flags.seaLoanDue; delete s.flags.seaLoanSingle; delete s.flags.seaStorm;
  if (chance(s, loss)) { log(s, single ? 'Your ship went down off Malea with all her cargo. The sea loan is lost.' : 'A bad season: storms took enough of the company\'s fifty ships that your share pays nothing.', 'bad'); return; }
  const back = single ? SINGLE_RETURN : RETURN;
  s.player.money += back;
  log(s, `The grain ships are in at Puteoli: your sea loan pays ${back.toLocaleString()} denarii.`, 'good');
}

const EV: Record<string, EventDef> = {
  sea_loan: {
    id: 'sea_loan', image: '⚓', title: () => 'A Loan on the Sea',
    text: (s) => 'Your freedman has been down at Puteoli, among the shipmasters. A captain needs money to fit out for the Alexandrian grain run; the law forbids a senator to own ships, but not to lend on them, and a sea loan pays well because the lender loses all if the ship goes down.\n\nThere is a wiser way, your freedman says, ' + (s.year >= -183 ? 'the way old Cato did it' : 'the way careful men do it') + ': have the borrowers form a company of fifty ships and take one share in all of them, so that one storm cannot take everything.',
    options: [
      { label: 'Take a share in the company of fifty ships.', hint: () => `−${STAKE.toLocaleString()} denarii now; in six months ${RETURN.toLocaleString()} denarii back, unless a bad season sinks the share (${pct(FLEET_LOSS)})`,
        blocked: (s) => (s.player.money < STAKE ? 'Not enough money' : null),
        effect: (s) => { s.flags.seaLoanDue = s.stats.monthsPlayed + 6; s.flags.seaLoanSingle = 0; return fx.join('Your freedman signs for you, in his own name.', fx.money(s, -STAKE)); } },
      { label: 'Lend on the one ship, at the higher rate.', hint: () => `−${STAKE.toLocaleString()} denarii now; in six months ${SINGLE_RETURN.toLocaleString()} denarii back, unless she goes down (${pct(SINGLE_LOSS)})`,
        blocked: (s) => (s.player.money < STAKE ? 'Not enough money' : null),
        effect: (s) => { s.flags.seaLoanDue = s.stats.monthsPlayed + 6; s.flags.seaLoanSingle = 1; return fx.join('The captain kisses your freedman\'s hand and sails on the next wind.', fx.money(s, -STAKE)); } },
      { label: 'Leave the sea to the Greeks.', hint: () => 'Nothing ventured', effect: () => 'Your freedman goes back to Puteoli to look for someone braver.' },
    ],
  },
  sea_overdue: {
    id: 'sea_overdue', image: '🌊', title: () => 'Ships Overdue',
    text: (s) => (s.flags.seaLoanSingle === 1 ? 'There has been a great storm off Cape Malea, and your captain\'s ship has not been seen at any port since. A Greek banker at Puteoli offers to buy your loan from you, now, at a price: he likes a gamble.' : 'There has been a great storm off Cape Malea, and several of the company\'s ships are overdue. A Greek banker at Puteoli offers to buy your share, now, at a price: he likes a gamble.'),
    valid: (s) => s.flags.seaLoanDue !== undefined,
    options: [
      { label: 'Hold on, and wait for the ships.', hint: (s) => `After the storm, ${pct(lossOdds(s))} it is lost (it was ${pct(s.flags.seaLoanSingle === 1 ? SINGLE_LOSS : FLEET_LOSS)}); otherwise ${(s.flags.seaLoanSingle === 1 ? SINGLE_RETURN : RETURN).toLocaleString()} when the ships come in`, effect: (s) => (isChristian(s) ? 'You have the captain\'s name put into the prayers for those at sea, and wait.' : ritesBanned(s) ? 'Your father would have given Neptune a lamb. The law forbids it. You wait.' : 'You sacrifice a lamb to Neptune, and wait.') },
      { label: 'Sell to the banker, at his price.', hint: (s) => `+${sellPrice(s).toLocaleString()} denarii now, and the risk is his`,
        effect: (s) => { const v = sellPrice(s); delete s.flags.seaLoanDue; delete s.flags.seaLoanSingle; delete s.flags.seaStorm; return fx.join('The banker counts out the coin with the cheerful face of a man who has done this before.', fx.money(s, v)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
