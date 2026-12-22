// The loan at 48%. Brutus, the tyrannicide, lent money to the city of Salamis on Cyprus at four per cent a month
// through two front men, since a senator could not lend to provincials in his own name. When Salamis could not pay,
// his agent Scaptius borrowed a troop of cavalry from the governor and shut the town council in their chamber until
// five of them starved to death. The next governor, Cicero, held to the legal twelve per cent and was appalled to
// learn whose money it was. Provincial cities borrowed from senators to pay their taxes; senators grew rich, or were
// prosecuted, on the interest.
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { scheduleTrial, canBeTried } from './courts';
import { enemyOf } from './rivalState';
import { chance, clamp, pick } from './rng';
import { log, player } from './util';
import * as fx from './effects';

const CITIES = ['Salamis on Cyprus', 'the city of Sardis', 'the Achaean League', 'the town of Byzantium', 'the free city of Rhodes', 'the king of Cappadocia'];
interface Loan { city: string; sum: number; rate: number; y: number }
export const HIGH = 0.48;
export const LEGAL = 0.12;
export const DEFAULT = 0.35;
export const SCANDAL = 0.4;
const pct = (p: number) => `${Math.round(p * 100)}%`;
export const loanSize = (s: GameState) => Math.round(clamp(s.player.money * 0.3, 20_000, 200_000) / 1000) * 1000;
const loan = (s: GameState): Loan | undefined => { try { return s.sflags.usura ? JSON.parse(s.sflags.usura) as Loan : undefined; } catch { return undefined; } };
const owedOn = (l: Loan, s: GameState, rate = l.rate) => Math.round(l.sum * (1 + rate * Math.max(1, s.year - l.y)));

export function usuraMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver) return;
  const l = loan(s);
  if (l) {
    if (s.month !== 0 || s.year <= l.y || s.flags.usuraYear === s.year) return;
    s.flags.usuraYear = s.year;
    if (l.rate === HIGH && chance(s, DEFAULT)) { s.pending.push({ eventId: 'usura_default', ctx: {} }); return; }
    if (s.year - l.y >= 3) { const due = owedOn(l, s); s.player.money += due; delete s.sflags.usura; log(s, `${l.city} repays your loan in full: +${due.toLocaleString()} denarii.`, 'good'); }
    return;
  }
  if (s.pending.length || pc.exiled || !pc.senator || s.player.money < 60_000 || s.stats.monthsPlayed - (s.flags.usuraOfferAt ?? -999) < 180 || !chance(s, 0.008)) return;
  s.flags.usuraOfferAt = s.stats.monthsPlayed;
  s.pending.push({ eventId: 'usura_ask', ctx: { city: pick(s, CITIES), sum: loanSize(s) } });
}

const EV: Record<string, EventDef> = {
  usura_ask: {
    id: 'usura_ask', image: '💰', title: () => 'Envoys Who Need Money',
    text: (_s, c) => `Envoys from ${c.city} have come to Rome to borrow. Their taxes are due to the publicani, their treasury is empty, and they need ${Number(c.sum).toLocaleString()} denarii by the spring. A senator may not lend to provincials in his own name, but two businessmen of your acquaintance would lend it for you, at four per cent a month, and nobody need ever know whose money it is. Or you could lend openly, at the legal twelve per cent a year.`,
    options: [
      { label: 'Lend through your front men, at 48%.', hint: (_s, c) => `−${Number(c.sum).toLocaleString()} now; in three years ${Math.round(Number(c.sum) * (1 + HIGH * 3)).toLocaleString()} back. But each year ${pct(DEFAULT)} they cannot pay (about ${pct(1 - (1 - DEFAULT) ** 3)} that it happens at least once in three years), and then you must choose how to collect`,
        blocked: (s, c) => (s.player.money < Number(c.sum) ? 'Not enough money' : null),
        effect: (s, c) => { s.sflags.usura = JSON.stringify({ city: c.city, sum: Number(c.sum), rate: HIGH, y: s.year }); return fx.join(fx.money(s, -Number(c.sum)), 'The contract is drawn in the names of two men nobody has heard of. The envoys sign it without reading the rate twice.'); } },
      { label: 'Lend openly, at the legal 12%.', hint: (_s, c) => `−${Number(c.sum).toLocaleString()} now; ${Math.round(Number(c.sum) * (1 + LEGAL * 3)).toLocaleString()} back in three years, safely; clients +2`,
        blocked: (s, c) => (s.player.money < Number(c.sum) ? 'Not enough money' : null),
        effect: (s, c) => { s.sflags.usura = JSON.stringify({ city: c.city, sum: Number(c.sum), rate: LEGAL, y: s.year }); return fx.join(fx.money(s, -Number(c.sum)), `${c.city} will remember who lent at an honest rate.`, fx.clients(s, 2)); } },
      { label: 'Send them to someone else.', hint: () => 'Nothing', effect: () => 'They go on down the street, to a house with fewer scruples.' },
    ],
  },
  usura_default: {
    id: 'usura_default', image: '🏛', title: () => 'They Cannot Pay',
    text: (s) => { const l = loan(s)!; return `Letters from ${l.city}: the harvest failed, the publicani took everything, and the council begs for time. They owe your front men ${owedOn(l, s).toLocaleString()} denarii. Your agent there writes that the governor's prefect has a troop of cavalry doing nothing, and would lend it to a friend.`; },
    valid: (s) => !!loan(s),
    options: [
      { label: 'Send the cavalry to collect.', hint: (s) => `+${owedOn(loan(s)!, s).toLocaleString()}; but ${pct(SCANDAL)} the story reaches Rome, and, if you have an enemy and no trial pending, you are prosecuted for extortion as the money's real owner`,
        effect: (s) => {
          const l = loan(s)!; const due = owedOn(l, s); delete s.sflags.usura;
          const out = fx.join('The troopers shut the council in their chamber until the money is found. Some of the old men do not come out.', fx.money(s, due));
          const foe = enemyOf(s);
          if (chance(s, SCANDAL) && foe && canBeTried(s)) { scheduleTrial(s, { charge: 'repetundae', prosecutorId: foe.id, defendantId: s.playerId, playerRole: 'defendant', strength: 60 }); return fx.join(out, `Envoys from ${l.city} come to Rome in mourning. Your enemy takes up their case: you will stand trial for extortion next month.`); }
          return fx.join(out, 'Nobody in Rome asks whose cavalry it was.');
        } },
      { label: 'Accept the legal twelve per cent.', hint: (s) => `+${owedOn(loan(s)!, s, LEGAL).toLocaleString()} (the principal and lawful interest); dignitas +2`,
        effect: (s) => { const l = loan(s)!; const due = owedOn(l, s, LEGAL); delete s.sflags.usura; return fx.join(`You take what the law allows. ${l.city} pays it gladly, and sends a statue.`, fx.money(s, due), fx.dignitas(s, 2)); } },
      { label: 'Forgive the debt.', hint: (s) => `You lose the ${loan(s)!.sum.toLocaleString()}; dignitas +4, clients +4 (a city in your clientela)`,
        effect: (s) => { const l = loan(s)!; delete s.sflags.usura; return fx.join(`${l.city} votes you its patron and puts up your statue in its marketplace.`, fx.dignitas(s, 4), fx.clients(s, 4)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
