// The vow comes due. A Roman vow was a contract: if the god does this, I will give that. Once the god had done his
// part the man was "voti reus", bound by the vow, and a man who did not pay was "damnatus voti", condemned by it.
// Unpaid vows were blamed for prodigies in the house: a snake on the hearth, blood on the household shrine.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { pick, randInt } from './rng';
import { shortName } from './util';
import { pietas } from './religion';
import * as fx from './effects';

/** Record a vow the god has answered: you owe `sum` within a year. */
export function oweVow(s: GameState, sum: number, god: string, forId: string): void {
  s.flags.vowDebt = (s.flags.vowDebt ?? 0) + sum; // an earlier unpaid vow is added, not forgotten
  s.flags.vowDueAt = s.stats.monthsPlayed + 12;
  delete s.flags.vowDelays;
  s.sflags.vowGod = god;
  s.sflags.vowFor = forId;
}
const debt = (s: GameState) => s.flags.vowDebt ?? 0;
const god = (s: GameState) => s.sflags.vowGod ?? 'the god';
const spared = (s: GameState): Person | undefined => { const p = s.sflags.vowFor ? s.people[s.sflags.vowFor] : undefined; return p?.alive ? p : undefined; };
const expiation = (s: GameState) => Math.round((s.flags.prodigyOwed ?? 5_000) * 1.5 / 500) * 500;
function clear(s: GameState): void {
  delete s.flags.vowDebt; delete s.flags.vowDueAt; delete s.flags.vowDelays; delete s.sflags.vowGod;
}

export function vowsMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length) return;
  const now = s.stats.monthsPlayed;
  if (debt(s) && now >= (s.flags.vowDueAt ?? 1e9)) {
    s.flags.vowDueAt = 1e9; // asked; JSON has no Infinity
    s.pending.push({ eventId: 'vow_falls_due', ctx: {} });
    return;
  }
  if (s.flags.prodigyAt !== undefined && now >= s.flags.prodigyAt) {
    delete s.flags.prodigyAt;
    s.pending.push({ eventId: 'house_prodigy', ctx: { sign: pick(s, ['A snake lies coiled on the hearth in the morning, and will not move for the slaves’ brooms', 'The little bronze lar on the household shrine is found split down the middle', 'Blood, or something like it, beads on the wall beside the shrine of your household gods', 'An owl roosts three nights running on the roof above your bedroom']) } });
  }
}

const EV: Record<string, EventDef> = {
  vow_falls_due: {
    id: 'vow_falls_due', image: '⚖️', title: () => 'Voti Reus', valid: (s) => debt(s) > 0,
    text: (s) => `A year ago you vowed ${debt(s).toLocaleString()} denarii to ${god(s)}${spared(s) ? ` if ${shortName(spared(s)!)} lived` : ''}. The god kept his side. The priests have sent a polite reminder of yours.`,
    options: [
      { label: 'Pay what you vowed.', hint: (s) => `−${debt(s).toLocaleString()} denarii; pietas +5`,
        blocked: (s) => (s.player.money < debt(s) ? `You need ${debt(s).toLocaleString()} denarii` : null),
        effect: (s) => { const t = fx.join(`The silver is weighed out at the temple and a tablet set up with your name`, fx.money(s, -debt(s)), pietas(s, 5)); clear(s); return t; } },
      { label: 'Ask the priests for another year.', hint: (s) => `The sum rises by a quarter, to ${Math.round(debt(s) * 1.25).toLocaleString()}; pietas −2. They will grant this once`,
        blocked: (s) => (s.flags.vowDelays ? 'The priests will not wait a second time' : null),
        effect: (s) => { s.flags.vowDebt = Math.round(debt(s) * 1.25); s.flags.vowDueAt = s.stats.monthsPlayed + 12; s.flags.vowDelays = 1; return fx.join('The priest writes the new sum on his tablet without looking up', pietas(s, -2)); } },
      { label: 'The fever would have broken anyway. Do not pay.', hint: () => 'Keep the silver; pietas −8; within 2–8 months the god sends a sign to your house',
        effect: (s) => { s.flags.prodigyOwed = debt(s); s.flags.prodigyAt = s.stats.monthsPlayed + randInt(s, 2, 8); clear(s); return fx.join('You tell the priest your accounts are closed for the year', pietas(s, -8)); } },
    ],
  },
  house_prodigy: {
    id: 'house_prodigy', image: '🐍', title: () => 'Damnatus Voti',
    text: (s, c) => `${String(c.sign)}. Your household knows what it means; so, by noon, does the street. ${spared(s) ? `${shortName(spared(s)!)}, whom the god spared, is pale and will not eat.` : ''}`,
    options: [
      { label: 'Expiate it: pay what you owed, and half again.', hint: (s) => `−${expiation(s).toLocaleString()} denarii; pietas +3`,
        blocked: (s) => (s.player.money < expiation(s) ? `You need ${expiation(s).toLocaleString()} denarii` : null),
        effect: (s) => { const t = fx.join('The haruspex names the sacrifice and you pay for it, and the vow besides', fx.money(s, -expiation(s)), pietas(s, 3)); delete s.flags.prodigyOwed; delete s.sflags.vowFor; return t; } },
      { label: 'Throw the thing out and forbid the slaves to talk of it.', hint: (s) => `Stress +10; popularity −3${spared(s) ? `; ${shortName(spared(s)!)}'s health −30` : ''}`,
        effect: (s) => {
          const k = spared(s);
          if (k) k.health = Math.max(1, k.health - 30);
          delete s.flags.prodigyOwed; delete s.sflags.vowFor;
          return fx.join('The slaves talk anyway', fx.stress(s, 10), fx.popularity(s, -3), k ? `${shortName(k)}'s health −30` : '');
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
