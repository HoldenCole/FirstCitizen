// The vow comes due. A Roman vow was a contract: if the god does this, I will give that. Once the god had done his
// part the man was "voti reus", bound by the vow, and a man who did not pay was "damnatus voti", condemned by it.
// Unpaid vows were blamed for prodigies in the house: a snake on the hearth, blood on the household shrine.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick, randInt } from './rng';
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
  // the oath by Jupiter Lapis: a defendant may be challenged to swear his cause is just
  const t = s.player.trial;
  if (t && t.playerRole === 'defendant' && !t.oath && !t.eve && chance(s, 0.3)) {
    t.oath = 1;
    s.pending.push({ eventId: 'oath_lapis', ctx: {} });
    return;
  }
  if (s.flags.prodigyAt !== undefined && now >= s.flags.prodigyAt) {
    delete s.flags.prodigyAt;
    s.pending.push({ eventId: 'house_prodigy', ctx: { sign: pick(s, ['A snake lies coiled on the hearth in the morning, and will not move for the slaves’ brooms', 'The little bronze lar on the household shrine is found split down the middle', 'Blood, or something like it, beads on the wall beside the shrine of your household gods', 'An owl roosts three nights running on the roof above your bedroom']) } });
  }
}

/** The evidence against you is strong enough that swearing your innocence would be perjury. */
export const PERJURY_AT = 60;
const perjury = (s: GameState) => (s.player.trial?.strength ?? 0) >= PERJURY_AT;
const shift = (s: GameState, d: number) => { const t = s.player.trial!; t.edge = (t.edge ?? 0) + d; return `your chance at trial ${d >= 0 ? '+' : '−'}${Math.round(Math.abs(d) * 100)}%`; };
const OATH = 0.06;
const EV: Record<string, EventDef> = {
  oath_lapis: {
    id: 'oath_lapis', image: '🪨', title: () => 'Per Iovem Lapidem', valid: (s) => !!s.player.trial,
    text: (s) => `Your accuser challenges you, before the praetor, to swear the oldest oath in Rome: to hold the flint stone of Jupiter Feretrius and swear your cause is just, praying that if you lie Jupiter cast you out as you cast the stone. ${perjury(s) ? 'You know, and your freedman knows, how much of the charge is true.' : 'Your conscience, as far as this charge goes, is clear.'}`,
    options: [
      { label: 'Take the stone and swear.', hint: (s) => (perjury(s) ? `Your chance +${OATH * 100}%. But the evidence against you is strong (${s.player.trial?.strength}): this is perjury. Pietas −10, and within 2–8 months the god sends a sign to your house` : `Your chance +${OATH * 100}%; pietas +2`),
        effect: (s) => {
          if (!perjury(s)) return fx.join('You swear in a clear voice and cast the stone. The jurors watch you do it', shift(s, OATH), pietas(s, 2));
          s.flags.prodigyOwed = Math.max(s.flags.prodigyOwed ?? 0, 5_000); s.flags.prodigyAt = s.stats.monthsPlayed + randInt(s, 2, 8);
          return fx.join('You swear, and cast the stone, and your hand does not shake until you are home', shift(s, OATH), pietas(s, -10));
        } },
      { label: 'Refuse to swear: a Roman’s word should be enough.', hint: () => `Your chance −5%; dignitas −1`, effect: (s) => fx.join('The jurors note that you would not swear', shift(s, -0.05), fx.dignitas(s, -1)) },
      { label: 'Sacrifice to Jupiter first, then swear with care.', hint: (s) => `−2,000 denarii; your chance +${OATH * 100 / 2}%${perjury(s) ? '; the sacrifice turns the god’s anger (pietas −4, but no sign)' : '; pietas +3'}`,
        blocked: (s) => (s.player.money < 2_000 ? 'You need 2,000 denarii for the victim.' : null),
        effect: (s) => fx.join('A white ox on the Capitol, then a careful form of words that swears to less than it seems to', fx.money(s, -2_000), shift(s, OATH / 2), pietas(s, perjury(s) ? -4 : 3)) },
    ],
  },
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
