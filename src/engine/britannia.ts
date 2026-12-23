// Loans to Britain. Dio says Seneca had lent the British chiefs forty million sesterces they did not want, at high
// interest, and then called it all in at once and harshly; with the procurator seizing the gifts Claudius had made,
// it was one cause of Boudica's rising in AD 60-61, when Camulodunum, Londinium and Verulamium were burned and some
// seventy thousand Romans and allies were killed (Dio 62.2; Tacitus, Annals 14.31-33).
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance } from './rng';
import * as fx from './effects';
import { age, log, player } from './util';

export const LOAN = 20_000;
export const RATE = 0.12;
export const loanOut = (s: GameState) => s.flags.britLoan ?? 0;

export function britanniaMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled) return;
  if (loanOut(s) && s.month === 0 && s.flags.britPaid !== s.year && s.year <= 60) {
    s.flags.britPaid = s.year;
    log(s, fx.join('The interest comes in from your British kings, in silver and hunting dogs', fx.money(s, Math.round(loanOut(s) * RATE))), 'good');
  }
  if (s.pending.length) return;
  if (loanOut(s) && (s.year > 60 || (s.year === 60 && s.month >= 4)) && !s.flags.britRevolt) { s.flags.britRevolt = 1; s.pending.push({ eventId: 'brit_revolt', ctx: {} }); return; }
  if (loanOut(s) && s.year === 59 && s.month >= 6 && !s.flags.britCall) { s.flags.britCall = 1; s.pending.push({ eventId: 'brit_call', ctx: {} }); return; }
  if (!loanOut(s) && !s.flags.britOffer && s.year >= 52 && s.year <= 58 && age(s, pc) >= 25 && s.player.money >= LOAN * 2 && chance(s, 0.02)) {
    s.flags.britOffer = 1; s.pending.push({ eventId: 'brit_offer', ctx: {} });
  }
}

const EV: Record<string, EventDef> = {
  brit_offer: {
    id: 'brit_offer', image: '🏺', title: () => 'Money for the Britons',
    text: () => `A freedman of Seneca's is putting money out to the client kings of the new province of Britain: the chiefs need silver to build villas and baths in the Roman style and to keep their warriors in torques, and they will pay a tenth and more. Half the court has a share. He offers you one.`,
    options: [
      { label: `Lend ${LOAN.toLocaleString('en-US')} denarii.`, hint: () => `−${LOAN.toLocaleString('en-US')} denarii; ${Math.round(RATE * 100)}% a year in interest each January (${Math.round(LOAN * RATE).toLocaleString('en-US')})`,
        blocked: (s) => (s.player.money < LOAN ? `You need ${LOAN.toLocaleString('en-US')} denarii` : null),
        effect: (s) => { s.flags.britLoan = LOAN; return fx.join('Your silver sails from Gesoriacum with Seneca\'s', fx.money(s, -LOAN)); } },
      { label: 'Keep your money this side of the Ocean.', hint: () => 'No effect', effect: () => 'Britain is a long way to send a debt collector.' },
    ],
  },
  brit_call: {
    id: 'brit_call', image: '📜', title: () => 'Seneca Calls in His Loans',
    valid: (s) => loanOut(s) > 0,
    text: () => `Word comes that Seneca is calling in every sesterce he lent in Britain, all at once, and his agents are not gentle. The chiefs cannot pay without selling their land and their daughters. If you want your money, now is the time to ask; if you wait, you may be the last creditor in a country that has nothing left.`,
    options: [
      { label: 'Call yours in too.', hint: () => `+${LOAN.toLocaleString('en-US')} denarii back; stress +2 (you know what it is doing to them)`,
        effect: (s) => { const n = loanOut(s); delete s.flags.britLoan; return fx.join('Your agent squeezes it out of a king of the Iceni', fx.money(s, n), fx.stress(s, 2)); } },
      { label: 'Let them pay at their own pace.', hint: () => 'The loan stays out, earning 12% a year; whatever happens in Britain happens to your money too', effect: () => 'You write to your agent to be patient.' },
    ],
  },
  brit_revolt: {
    id: 'brit_revolt', image: '🔥', title: () => 'Britain Burns',
    valid: (s) => loanOut(s) > 0,
    text: () => `Boudica, queen of the Iceni, flogged and her daughters raped by the procurator's men, has raised the tribes. Camulodunum is ash, the temple of Claudius burned with the veterans inside it; Londinium and Verulamium are gone. Seventy thousand dead, they say. Your debtors are either in her army or in its path.`,
    options: [
      { label: 'Write the loan off.', hint: () => `The ${LOAN.toLocaleString('en-US')} denarii are gone; stress +3`, effect: (s) => { delete s.flags.britLoan; return fx.join('Your agent in Londinium is among the dead; the bonds burned with him', fx.stress(s, 3)); } },
      { label: 'Petition the new governor to recover it from the rebels\' lands.', hint: () => '30% you get half back; popularity −2 either way (a moneylender chasing debts across a massacre)',
        effect: (s) => { const n = loanOut(s); delete s.flags.britLoan; return chance(s, 0.3) ? fx.join('Suetonius Paulinus sells rebel land and pays some of the creditors', fx.money(s, Math.round(n / 2)), fx.popularity(s, -2)) : fx.join('The governor has other things to do than collect your debts', fx.popularity(s, -2)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
