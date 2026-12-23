// Shares in the tax-farming companies (partes publicanorum). Polybius says nearly everyone in Rome had a stake in the
// public contracts, as partner, guarantor or shareholder (6.17); Cicero speaks of shares "that were very dear at the
// time" (In Vatinium 29). Senators could not bid for contracts, so they held shares through equestrian front men.
// (Knights buy shares openly with the decision in decisionsMore.ts; this is the senator's quiet stake.)
// When Mithridates massacred the Romans of Asia in 88 BC the companies collapsed and credit failed in the Forum
// (Cicero, De Lege Manilia 19). Caesar took the direct taxes of Asia from the publicani in 48 BC, and under the
// emperors the great companies faded.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { chance, randInt } from './rng';
import { mayStillSpeak } from './timeline';
import * as fx from './effects';
import { age, log, player } from './util';

export const LOTS = [5000, 20000];
export const partes = (s: GameState) => s.flags.partes ?? 0;
/** The years the great companies flourished. */
/** Caesar took the tithe of Asia from the companies in 48 BC and let the cities gather it themselves (Dio 42.6.3; Plutarch,
 *  Caesar 48; Appian, Civil Wars 5.4); what was left to them were the harbour dues and the pastures. */
const tithe = (s: GameState) => s.year >= -123 && s.year < -47;
/** The censors let the contracts, in the years there were censors to do it; when there were none, the consuls or the
 *  praetors did (Cicero, Verrines 2.3.18; none completed a census between 70 and 28 BC). */
const lets = (s: GameState) => (s.year >= -69 ? 'the consuls are' : 'the censors are');
const farms = (s: GameState) => (tithe(s) ? 'the company that farms the taxes of Asia' : s.year >= -47 ? 'the company that farms the harbour dues of Asia, which is all that Caesar left it' : 'a company that holds the army\'s supply contracts, grain and cloaks for the legions in Spain');
export const companiesOpen = (s: GameState) => s.year >= -200 && s.year < -30;
/** Asia's taxes went to the Roman companies by Gaius Gracchus' law of 123 BC; before it they lived on army contracts (Livy 23.48-49, 25.3) */
const asia = (s: GameState) => s.year >= -123;
/** who glares at a senator pleading for the knights: Cato the Elder in his years, his great-grandson in his */
const catoOf = (s: GameState) => (s.year >= -199 && s.year <= -149 && mayStillSpeak(s, 'cato_e') ? 'old Cato looks at you' : s.year >= -64 && s.year <= -46 && mayStillSpeak(s, 'cato') ? 'Cato looks at you' : 'the old senators look at you');
/** The yearly dividend, as a share of what you put in: −5% to +18%, and a hard year when Asia burns. */
export const DIVIDEND = { min: -5, max: 18 };
export const ASKS_RISK = 0.25;

export function partesMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || pc.exiled) return;
  if (partes(s) && s.month === 0 && s.flags.partesYear !== s.year) {
    s.flags.partesYear = s.year;
    if (s.year === -88) { const lost = Math.round(partes(s) / 2); s.flags.partes = partes(s) - lost; log(s, `Mithridates has butchered the Romans of Asia. Your company's tax collectors are dead and its shares are worth half what they were (−${lost.toLocaleString('en-US')} denarii in value).`, 'bad'); }
    else if (!companiesOpen(s)) { const back = partes(s); delete s.flags.partes; log(s, fx.join('The great tax companies are wound up; your front man returns your stake', fx.money(s, back)), 'event'); }
    else { const r = randInt(s, DIVIDEND.min, DIVIDEND.max); const d = Math.round(partes(s) * r / 100); log(s, d ? fx.join(`Your company's year (${r >= 0 ? '+' : '−'}${Math.abs(r)}%)`, fx.money(s, d)) : 'Your company breaks even this year: no dividend, and no loss.', d > 0 ? 'good' : d < 0 ? 'bad' : 'info'); }
  }
  if (s.pending.length || !companiesOpen(s) || age(s, pc) < 25 || !s.player.inRome || s.era === 'civil_war') return; // it is done on the steps of a temple in the Forum
  if (s.flags.partesAt !== undefined && s.stats.monthsPlayed - s.flags.partesAt < 60) return;
  if (!partes(s) && pc.senator && s.player.money >= LOTS[0] && chance(s, 0.01)) { s.flags.partesAt = s.stats.monthsPlayed; s.pending.push({ eventId: 'partes_offer', ctx: {} }); return; }
  if (partes(s) && pc.senator && chance(s, 0.01)) { s.flags.partesAt = s.stats.monthsPlayed; s.pending.push({ eventId: 'partes_ask', ctx: {} }); }
}

const buy = (s: GameState, n: number) => { s.flags.partes = partes(s) + n; return fx.join(`Your front man buys ${n.toLocaleString('en-US')} denarii of shares in your name and his own`, fx.money(s, -n)); };
const EV: Record<string, EventDef> = {
  partes_offer: {
    id: 'partes_offer', image: '📈', title: () => 'Shares in a tax company',
    valid: (s) => companiesOpen(s) && !partes(s),
    text: (s) => `An equestrian friend has a place in ${farms(s)}, and ${lets(s)} letting the contracts again. Shares are changing hands on the steps of the temple of Castor. A senator may not bid for a public contract, but nobody asks whose money is behind a knight's name.`,
    options: [
      { label: `Buy ${LOTS[0].toLocaleString('en-US')} denarii of shares.`, hint: () => `−${LOTS[0].toLocaleString('en-US')} denarii; each January the company pays ${DIVIDEND.min}% to +${DIVIDEND.max}% of your stake; you can sell at any time for what you paid`,
        blocked: (s) => (s.player.money < LOTS[0] ? `You need ${LOTS[0].toLocaleString('en-US')} denarii` : null), effect: (s) => buy(s, LOTS[0]) },
      { label: `Buy ${LOTS[1].toLocaleString('en-US')} denarii of shares.`, hint: () => `−${LOTS[1].toLocaleString('en-US')} denarii; each January ${DIVIDEND.min}% to +${DIVIDEND.max}% of your stake; you can sell at any time for what you paid`,
        blocked: (s) => (s.player.money < LOTS[1] ? `You need ${LOTS[1].toLocaleString('en-US')} denarii` : null), effect: (s) => buy(s, LOTS[1]) },
      { label: 'Keep your money in land.', hint: () => 'No effect', effect: () => 'Land does not run away to Pontus.' },
    ],
  },
  partes_ask: {
    id: 'partes_ask', image: '🤝', title: () => 'The company calls in a favour',
    valid: (s) => partes(s) > 0,
    text: (s) => `Your front man comes with the company's chairman. ${asia(s) ? 'The contract for Asia was bid too high, and the harvest was poor; they want the Senate to let them off a third of what they owe.' : 'Two of their supply ships went down off Spain, or so they swear, and the state promised to bear the loss of cargoes sunk by storm; they want the Senate to pay, and the Senate is asking questions.'} They know whose money is in their chest, and they let you know that they know.`,
    options: [
      { label: 'Speak for the rebate in the Senate.', hint: () => 'Influence −2; the optimates −3 (a senator speaking for the knights\' purses); your stake +20%', effect: (s) => { s.flags.partes = Math.round(partes(s) * 1.2); return fx.join(`You speak for the publicani, and ${catoOf(s)} as if you had robbed a temple`, fx.influence(s, -2), fx.standing(s, 'optimates', -3), 'your stake +20%'); } },
      { label: 'Refuse them.', hint: () => `Dignitas +1; ${Math.round(ASKS_RISK * 100)}% they let it be known whose money is behind them (popularity −3, dignitas −2)`,
        effect: (s) => (chance(s, ASKS_RISK) ? fx.join('The chairman makes sure the Forum hears whose shares they are', fx.dignitas(s, 1), fx.popularity(s, -3), fx.dignitas(s, -2)) : fx.join('They go away to find a cheaper senator', fx.dignitas(s, 1))) },
    ],
  },
};
Object.assign(EVENTS, EV);

ACTIONS.push({
  id: 'sell_partes', name: 'Sell Your Company Shares', category: 'trade',
  desc: 'Your front man sells your shares on the steps of the temple of Castor, for what you paid.',
  visible: (s) => partes(s) > 0,
  gain: (s) => `+${partes(s).toLocaleString('en-US')} denarii; no more dividends`,
  run: (s) => { const n = partes(s); delete s.flags.partes; return fx.join('Your shares are sold', fx.money(s, n)); },
});
