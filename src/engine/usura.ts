// The loan at 48%. Brutus, the tyrannicide, lent money to the city of Salamis on Cyprus at four per cent a month
// through two front men, since a senator could not lend to provincials in his own name. When Salamis could not pay,
// his agent Scaptius borrowed a troop of cavalry from the governor and shut the town council in their chamber until
// five of them starved to death. The next governor, Cicero, held to the legal twelve per cent and was appalled to
// learn whose money it was. Provincial cities borrowed from senators to pay their taxes; senators grew rich, or were
// prosecuted, on the interest.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { scheduleTrial, trialWhen, canBeTried } from './courts';
import { enemyOf } from './rivalState';
import { chance, clamp, pick } from './rng';
import { log, player } from './util';
import * as fx from './effects';

/** Who came to Rome to borrow, and in which years: Cyprus was Rome's from 58 BC and Salamis was Constantia after the
 *  earthquake of AD 342; Asia Rome's from 133 BC; the league of the Achaeans, broken up in 146 BC and soon allowed again
 *  (Pausanias 7.16), is last heard of in the third century; Severus took Byzantium's city rights in 196; Claudius took
 *  Rhodes' freedom in AD 44 (Dio 60.24); Cappadocia had kings until AD 17. Before Rome had Asia, the subject cities that
 *  owed it a tax were in Sicily, and paid a tithe: Agrigentum was taken from the Carthaginians in 210 BC (Livy 26.40). */
const CITIES: { name: string; from: number; to: number }[] = [
  { name: 'the city of Agrigentum', from: -209, to: -134 }, { name: 'Salamis on Cyprus', from: -58, to: 341 }, { name: 'the city of Sardis', from: -133, to: 9999 }, { name: 'the Achaean League', from: -140, to: 250 },
  { name: 'the town of Byzantium', from: -140, to: 193 }, { name: 'the free city of Rhodes', from: -140, to: 43 }, { name: 'the king of Cappadocia', from: -95, to: 16 },
];
export const borrowers = (year: number): string[] => CITIES.filter((c) => year >= c.from && year <= c.to).map((c) => c.name);
/** The tax-farmers of the Republic; under the emperors the tribute was no longer farmed. */
const taxmen = (s: GameState) => (imperialNames(s) && s.year >= -27 ? 'the tax-collectors' : s.year < -133 ? 'the tithe-farmers' : 'the publicani');
/** A king borrows too (Cappadocia): no council, no marketplace, no vote. */
const royal = (city: string): boolean => city.startsWith('the king');
const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
interface Loan { city: string; sum: number; rate: number; y: number }
export const HIGH = 0.48;
export const LEGAL = 0.12;
export const DEFAULT = 0.35;
export const SCANDAL = 0.4;
const pct = (p: number) => `${Math.round(p * 100)}%`;
export const loanSize = (s: GameState) => Math.round(clamp(s.player.money * 0.3, 20_000, 200_000) / 1000) * 1000;
const loan = (s: GameState): Loan | undefined => { try { return s.sflags.usura ? JSON.parse(s.sflags.usura) as Loan : undefined; } catch { return undefined; } };
const owedOn = (l: Loan, s: GameState, rate = l.rate) => Math.round(l.sum * (1 + rate * Math.max(1, s.year - l.y)));

/** The last year envoys come to Rome to borrow at four in the hundred a month (R613). It is a scene of Cicero's day, and the
 *  last town known to have been ruined so is Trajan's age or before (Seneca was said to have lent Britain forty million: Dio 62.2);
 *  a loan already out still runs its three years. */
export const USURA_LAST = 117;

export function usuraMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver) return;
  const l = loan(s);
  if (l) {
    if (s.month !== 0 || s.year <= l.y || s.flags.usuraYear === s.year) return;
    s.flags.usuraYear = s.year;
    if (l.rate === HIGH && chance(s, DEFAULT)) { s.pending.push({ eventId: 'usura_default', ctx: {} }); return; }
    if (s.year - l.y >= 3) { const due = owedOn(l, s); s.player.money += due; delete s.sflags.usura; log(s, `${capital(l.city)} repays your loan in full: +${due.toLocaleString()} denarii.`, 'good'); }
    return;
  }
  if (s.pending.length || pc.exiled || !pc.senator || s.player.money < 60_000 || s.stats.monthsPlayed - (s.flags.usuraOfferAt ?? -999) < 180 || !chance(s, 0.008)) return;
  s.flags.usuraOfferAt = s.stats.monthsPlayed;
  if (s.year > USURA_LAST || !borrowers(s.year).length) return;
  s.pending.push({ eventId: 'usura_ask', ctx: { city: pick(s, borrowers(s.year)), sum: loanSize(s) } });
}

const EV: Record<string, EventDef> = {
  usura_ask: {
    id: 'usura_ask', image: '💰', title: () => 'Envoys Who Need Money',
    text: (s, c) => `Envoys from ${c.city} have come to Rome to borrow. Their taxes are due to ${taxmen(s)}, their treasury is empty, and they need ${Number(c.sum).toLocaleString()} denarii by the spring. A senator may not lend to provincials in his own name, but two businessmen of your acquaintance would lend it for you, at four per cent a month, and nobody need ever know whose money it is. Or you could lend openly, at the legal twelve per cent a year.`,
    options: [
      { label: 'Lend through your front men, at 48%.', hint: (_s, c) => `−${Number(c.sum).toLocaleString()} denarii now; in three years ${Math.round(Number(c.sum) * (1 + HIGH * 3)).toLocaleString()} denarii back. But each year ${pct(DEFAULT)} they cannot pay (about ${pct(1 - (1 - DEFAULT) ** 3)} that it happens at least once in three years), and then you must choose how to collect`,
        blocked: (s, c) => (s.player.money < Number(c.sum) ? 'Not enough money' : null),
        effect: (s, c) => { s.sflags.usura = JSON.stringify({ city: c.city, sum: Number(c.sum), rate: HIGH, y: s.year }); return fx.join(fx.money(s, -Number(c.sum)), 'The contract is drawn in the names of two men nobody has heard of. The envoys sign it without reading the rate twice.'); } },
      { label: 'Lend openly, at the legal 12%.', hint: (_s, c) => `−${Number(c.sum).toLocaleString()} denarii now; ${Math.round(Number(c.sum) * (1 + LEGAL * 3)).toLocaleString()} denarii back in three years, safely; clients +2`,
        blocked: (s, c) => (s.player.money < Number(c.sum) ? 'Not enough money' : null),
        effect: (s, c) => { s.sflags.usura = JSON.stringify({ city: c.city, sum: Number(c.sum), rate: LEGAL, y: s.year }); return fx.join(fx.money(s, -Number(c.sum)), `${capital(String(c.city))} will remember who lent at an honest rate.`, fx.clients(s, 2)); } },
      { label: 'Send them to someone else.', hint: () => 'Nothing', effect: () => 'They go on down the street, to a house with fewer scruples.' },
    ],
  },
  usura_default: {
    id: 'usura_default', image: '🏛', title: () => 'They Cannot Pay',
    text: (s) => { const l = loan(s)!; return `Letters from ${l.city}: the harvest failed, ${royal(l.city) ? 'his treasury is a room with a chair in it, and the king begs for time. He owes' : `${taxmen(s)} took everything, and the council begs for time. They owe`} your front men ${owedOn(l, s).toLocaleString()} denarii. Your agent there writes that the governor's prefect has a troop of cavalry doing nothing, and would lend it to a friend.`; },
    valid: (s) => !!loan(s),
    options: [
      { label: 'Send the cavalry to collect.', hint: (s) => `+${owedOn(loan(s)!, s).toLocaleString()} denarii; but ${pct(SCANDAL)} the story reaches Rome, and, if you have an enemy and no trial pending, you are prosecuted for extortion as the money's real owner`,
        effect: (s) => {
          const l = loan(s)!; const due = owedOn(l, s); delete s.sflags.usura;
          const out = fx.join(royal(l.city) ? 'The troopers quarter themselves in the palace until the money is found. It is found in the temples.' : 'The troopers shut the council in their chamber until the money is found. Some of the old men do not come out.', fx.money(s, due));
          const foe = enemyOf(s);
          if (chance(s, SCANDAL) && foe && canBeTried(s)) { scheduleTrial(s, { charge: 'repetundae', prosecutorId: foe.id, defendantId: s.playerId, playerRole: 'defendant', strength: 60 }); return fx.join(out, `Envoys from ${l.city} come to Rome in mourning. Your enemy takes up their case: you will stand trial for extortion ${trialWhen(s)}.`); }
          return fx.join(out, 'Nobody in Rome asks whose cavalry it was.');
        } },
      { label: 'Accept the legal twelve per cent.', hint: (s) => `+${owedOn(loan(s)!, s, LEGAL).toLocaleString()} denarii (the principal and lawful interest); dignitas +2`,
        effect: (s) => { const l = loan(s)!; const due = owedOn(l, s, LEGAL); delete s.sflags.usura; return fx.join(`You take what the law allows. ${capital(l.city)} pays it gladly, and sends a statue.`, fx.money(s, due), fx.dignitas(s, 2)); } },
      { label: 'Forgive the debt.', hint: (s) => `You lose the ${loan(s)!.sum.toLocaleString()} denarii; dignitas +4, clients +4 (${royal(loan(s)!.city) ? 'a king' : 'a city'} in your clientela)`,
        effect: (s) => { const l = loan(s)!; delete s.sflags.usura; return fx.join(royal(l.city) ? `${capital(l.city)} writes that you are his friend, and has your statue put up in his own hall.` : `${capital(l.city)} votes you its patron and puts up your statue in its marketplace.`, fx.dignitas(s, 4), fx.clients(s, 4)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
