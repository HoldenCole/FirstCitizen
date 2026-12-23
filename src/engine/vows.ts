// The vow comes due. A Roman vow was a contract: if the god does this, I will give that. Once the god had done his
// part the man was "voti reus", bound by the vow, and a man who did not pay was "damnatus voti", condemned by it.
// Unpaid vows were blamed for prodigies in the house: a snake on the hearth, blood on the household shrine.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick, randInt } from './rng';
import { log, shortName } from './util';
import { isChristian } from './religionState';
import { ritesBanned } from './riteLaw';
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
/** vowed to the Church and not to a god (childFever.ts): the bishop's deacon asks for it, and it goes to the poor */
const churchVow = (s: GameState) => s.sflags.vowGod === 'the church';
const spared = (s: GameState): Person | undefined => { const p = s.sflags.vowFor ? s.people[s.sflags.vowFor] : undefined; return p?.alive ? p : undefined; };
const expiation = (s: GameState) => Math.round((s.flags.prodigyOwed ?? 5_000) * 1.5 / 500) * 500;
function clear(s: GameState): void {
  if (churchVow(s) && s.flags.prodigyOwed) s.sflags.vowUnpaid = 'church'; else delete s.sflags.vowUnpaid;
  delete s.flags.vowDebt; delete s.flags.vowDueAt; delete s.flags.vowDelays; delete s.sflags.vowGod;
}

const CHURCH_SIGNS = ['The lamp that burns all night by the family\'s prayers goes out three nights running, with oil in it', 'A beam comes down in the room where you pray, and on nobody', 'The preacher on Sunday tells of Ananias, who promised the price of a field and kept some of it back, and he looks at no one', 'An owl roosts three nights running on the roof above your bedroom'];
export function vowsMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length) return;
  const now = s.stats.monthsPlayed;
  if (ritesBanned(s) && !churchVow(s) && (debt(s) || (s.flags.prodigyOwed && s.sflags.vowUnpaid !== 'church'))) {
    // the temples are shut by law (engine/riteLaw.ts): nobody is left to be paid, and nobody to say what is owed
    if (debt(s)) log(s, `You owed ${debt(s).toLocaleString()} denarii to ${god(s)} for a vow. The temple is shut by the emperors' law, and there is nobody to take the money.`, 'event');
    clear(s); delete s.flags.prodigyOwed; delete s.flags.prodigyAt; delete s.sflags.vowFor;
    return;
  }
  if (debt(s) && now >= (s.flags.vowDueAt ?? 1e9)) {
    s.flags.vowDueAt = 1e9; // asked; JSON has no Infinity
    s.pending.push({ eventId: 'vow_falls_due', ctx: {} });
    return;
  }
  // the oath by Jupiter Lapis: a defendant may be challenged to swear his cause is just
  const t = s.player.trial;
  if (t && t.playerRole === 'defendant' && !t.oath && !t.eve && !isChristian(s) && !ritesBanned(s) && chance(s, 0.3)) {
    t.oath = 1;
    s.pending.push({ eventId: 'oath_lapis', ctx: {} });
    return;
  }
  if (s.flags.prodigyAt !== undefined && now >= s.flags.prodigyAt) {
    delete s.flags.prodigyAt;
    s.pending.push({ eventId: 'house_prodigy', ctx: { sign: pick(s, s.sflags.vowUnpaid === 'church' ? CHURCH_SIGNS : ['A snake lies coiled on the hearth in the morning, and will not move for the slaves’ brooms', 'The little bronze lar on the household shrine is found split down the middle', 'Blood, or something like it, beads on the wall beside the shrine of your household gods', 'An owl roosts three nights running on the roof above your bedroom']) } });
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
      { label: 'Take the stone and swear.', hint: (s) => (perjury(s) ? `Your chance +${OATH * 100}%. But the evidence against you is strong (${s.player.trial?.strength}): this is perjury. Pietas −10, and Jupiter, whose stone it is, heard you` : `Your chance +${OATH * 100}%; pietas +2`),
        effect: (s) => {
          if (!perjury(s)) return fx.join('You swear in a clear voice and cast the stone. The jurors watch you do it', shift(s, OATH), pietas(s, 2));
          s.flags.prodigyOwed = Math.max(s.flags.prodigyOwed ?? 0, 5_000); s.flags.prodigyAt = s.stats.monthsPlayed + randInt(s, 2, 8);
          return fx.join('You swear, and cast the stone, and your hand does not shake until you are home', shift(s, OATH), pietas(s, -10));
        } },
      { label: 'Refuse to swear: a Roman’s word should be enough.', hint: () => `Your chance −5%; dignitas −1`, effect: (s) => fx.join('The jurors note that you would not swear', shift(s, -0.05), fx.dignitas(s, -1)) },
      { label: 'Sacrifice to Jupiter first, then swear with care.', hint: (s) => `−2,000 denarii; your chance +${OATH * 100 / 2}%${perjury(s) ? '; the sacrifice turns the god’s anger (pietas −4 only)' : '; pietas +3'}`,
        blocked: (s) => (s.player.money < 2_000 ? 'You need 2,000 denarii for the victim.' : null),
        effect: (s) => fx.join('A white ox on the Capitol, then a careful form of words that swears to less than it seems to', fx.money(s, -2_000), shift(s, OATH / 2), pietas(s, perjury(s) ? -4 : 3)) },
    ],
  },
  vow_falls_due: {
    id: 'vow_falls_due', image: '⚖️', title: (s) => (churchVow(s) ? 'What You Promised' : 'Voti Reus'), valid: (s) => debt(s) > 0,
    text: (s) => (churchVow(s) ? `A year ago you promised ${debt(s).toLocaleString()} denarii to the church${spared(s) ? ` if ${shortName(spared(s)!)} lived` : ''}. The prayer was answered. A deacon has called, and asked after everyone's health, and gone away again without saying what he came for.` : `A year ago you vowed ${debt(s).toLocaleString()} denarii to ${god(s)}${spared(s) ? ` if ${shortName(spared(s)!)} lived` : ''}. The god kept his side. The priests have sent a polite reminder of yours.`),
    options: [
      { label: 'Pay what you vowed.', hint: (s) => `−${debt(s).toLocaleString()} denarii; pietas +5`,
        blocked: (s) => (s.player.money < debt(s) ? `You need ${debt(s).toLocaleString()} denarii` : null),
        effect: (s) => { const t = fx.join(churchVow(s) ? 'The silver is counted out before the deacons, and the widows on the church\'s list are told whom to pray for' : 'The silver is weighed out at the temple and a tablet set up with your name', fx.money(s, -debt(s)), pietas(s, 5)); clear(s); return t; } },
      { label: 'Ask the priests for another year.', labelFn: (s) => (churchVow(s) ? 'Ask the deacon for another year.' : 'Ask the priests for another year.'), hint: (s) => `The sum rises by a quarter, to ${Math.round(debt(s) * 1.25).toLocaleString()} denarii; pietas −2. They will grant this once`,
        blocked: (s) => (s.flags.vowDelays ? churchVow(s) ? 'The deacon will not ask a second time' : 'The priests will not wait a second time' : null),
        effect: (s) => { s.flags.vowDebt = Math.round(debt(s) * 1.25); s.flags.vowDueAt = s.stats.monthsPlayed + 12; s.flags.vowDelays = 1; return fx.join(churchVow(s) ? 'The deacon writes the new sum on his tablet without looking up' : 'The priest writes the new sum on his tablet without looking up', pietas(s, -2)); } },
      { label: 'The fever would have broken anyway. Do not pay.', hint: (s) => `Keep the silver; pietas −8. You will have ${churchVow(s) ? 'God' : 'the god'} to reckon with, and so will your house`,
        effect: (s) => { s.flags.prodigyOwed = debt(s); s.flags.prodigyAt = s.stats.monthsPlayed + randInt(s, 2, 8); const church = churchVow(s); clear(s); return fx.join(church ? 'You tell the deacon your accounts are closed for the year' : 'You tell the priest your accounts are closed for the year', pietas(s, -8)); } },
    ],
  },
  house_prodigy: {
    id: 'house_prodigy', image: '🐍', title: (s) => (s.sflags.vowUnpaid === 'church' ? 'A Promise Not Kept' : 'Damnatus Voti'),
    text: (s, c) => `${String(c.sign)}. Your household knows what it means; so, by noon, does the street. ${spared(s) ? `${shortName(spared(s)!)}, whom ${s.sflags.vowUnpaid === 'church' ? 'God' : 'the god'} spared, is pale and will not eat.` : ''}`,
    options: [
      { label: 'Expiate it: pay what you owed, and half again.', labelFn: (s) => (s.sflags.vowUnpaid === 'church' ? 'Do penance: pay what you owed, and half again.' : 'Expiate it: pay what you owed, and half again.'), hint: (s) => `−${expiation(s).toLocaleString()} denarii; pietas +3`,
        blocked: (s) => (s.player.money < expiation(s) ? `You need ${expiation(s).toLocaleString()} denarii` : null),
        effect: (s) => { const t = fx.join(s.sflags.vowUnpaid === 'church' ? 'The bishop names the penance and you do it, and pay the vow besides' : 'The haruspex names the sacrifice and you pay for it, and the vow besides', fx.money(s, -expiation(s)), pietas(s, 3)); delete s.flags.prodigyOwed; delete s.sflags.vowFor; delete s.sflags.vowUnpaid; return t; } },
      { label: 'Throw the thing out and forbid the slaves to talk of it.', hint: (s) => `Stress +10; popularity −3${spared(s) ? `; ${shortName(spared(s)!)}'s health −30` : ''}`,
        effect: (s) => {
          const k = spared(s);
          if (k) k.health = Math.max(1, k.health - 30);
          delete s.flags.prodigyOwed; delete s.sflags.vowFor; delete s.sflags.vowUnpaid;
          return fx.join('The slaves talk anyway', fx.stress(s, 10), fx.popularity(s, -3), k ? `${shortName(k)}'s health −30` : '');
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
