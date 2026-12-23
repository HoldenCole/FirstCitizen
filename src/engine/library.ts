// The library. A cultivated Roman collected books (rolls) all his life: Cicero begged Atticus for Greek books and
// kept libraries at several villas; Lucullus opened his to every Greek scholar; Sulla carried Aristotle's own library
// out of Athens in 86 BC. Asinius Pollio founded Rome's first public library in 39 BC, and a great man could
// leave his books to his town, as the younger Pliny did to Comum (Pliny, Letters 1.8).
import type { GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick } from './rng';
import * as fx from './effects';
import { age, player } from './util';

/** The lots a dealer might bring, each with the first year it could be had (`from`, BC negative): the year its
 *  latest book was written, or the year such books first came to Rome. A dealer offers only books already written. */
export const LOTS = [
  // Crates of Mallos taught Rome grammar in 168 BC, the year Aemilius Paullus brought the Macedonian kings' books home
  { name: 'a Greek grammarian\'s working library: Homer with the scholia, Hesiod, the lyric poets', vols: 300, cost: 3000, from: -168 },
  // Cato's Origins came out after his death in 149 BC; Gaius Gracchus's speeches were read after his death in 121
  { name: 'the Latin books of a dead senator: Ennius, Cato\'s Origins, the annalists, the speeches of the Gracchi', vols: 250, cost: 2500, from: -120 },
  // Chrysippus, the last of the great Stoics, died about 206 BC
  { name: 'philosophy from Athens: Plato complete, the Stoics, and Epicurus in a fine Alexandrian hand', vols: 400, cost: 5000, from: -200 },
  // Polybius wrote his Histories after the fall of Carthage and Corinth in 146 BC
  { name: 'histories: Herodotus, Thucydides, Polybius, and Fabius Pictor in Greek', vols: 350, cost: 4000, from: -140 },
  // the spoils of the eastern kings came to Rome after Pydna (168 BC)
  { name: 'the library of a ruined eastern prince, shipped in cedar chests', vols: 900, cost: 12000, from: -168 },
];
/** The lots already written by this year. */
export const lotsFor = (s: GameState) => LOTS.filter((l) => l.from <= s.year);
export const vols = (s: GameState) => s.flags.libraryVols ?? 0;
const TIERS = [500, 1500, 3000];
/** Add rolls; a stat point each time the collection crosses a tier. */
function add(s: GameState, n: number): string {
  const before = Math.max(vols(s), s.flags.libraryPeak ?? 0); s.flags.libraryVols = vols(s) + n;
  const crossed = TIERS.filter((t) => before < t && vols(s) >= t).length; // tiers once paid stay paid after a sale
  s.flags.libraryPeak = Math.max(before, vols(s));
  return fx.join(`your library now holds ${vols(s).toLocaleString()} rolls`, crossed ? fx.improve(s, 'learning', crossed) : '');
}
/** A dealer pays 8 denarii a roll for the best half. */
export const saleSum = (s: GameState) => Math.floor(vols(s) / 2) * 8;
const haggle = (s: GameState) => fx.checkChance(s, 'stewardship', 6);

const athome = (s: GameState): boolean => s.player.inRome && !s.player.command && !s.player.soldier && !s.player.staffPost && !(s.era === 'civil_war' && s.sflags.cwRebel === s.playerId);
export function libraryMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled || age(s, pc) < 25) return;
  if (!athome(s)) return; // no dealer comes to a house whose master is away, or in arms against Rome
  if (age(s, pc) >= 60 && vols(s) >= 800 && !s.flags.libraryGiven && !s.flags.libraryAsked && chance(s, 0.02)) { s.flags.libraryAsked = 1; s.pending.push({ eventId: 'library_bequest', ctx: {} }); return; }
  if (s.player.money < 0 && vols(s) >= 300 && (s.flags.librarySoldAt === undefined || s.stats.monthsPlayed - s.flags.librarySoldAt >= 36) && chance(s, 0.04)) { s.flags.librarySoldAt = s.stats.monthsPlayed; s.pending.push({ eventId: 'library_sale', ctx: {} }); return; }
  if (s.flags.libraryAt !== undefined && s.stats.monthsPlayed - s.flags.libraryAt < 30) return;
  const lots = lotsFor(s);
  if (!lots.length || !chance(s, 0.025)) return;
  s.flags.libraryAt = s.stats.monthsPlayed;
  const { name, vols: n, cost } = pick(s, lots);
  s.pending.push({ eventId: 'library_offer', ctx: { name, vols: n, cost } });
}

/** Who has the house after him: a son only if there is one. */
const heirWord = (s: GameState): string => { const sons = player(s).childrenIds.map((id) => s.people[id]).filter((p) => p?.alive && p.gender === 'm'); return sons.length ? (sons.length > 1 ? 'your sons' : 'your son') : 'whoever comes after you'; };
const EV: Record<string, EventDef> = {
  library_offer: {
    id: 'library_offer', image: '📚', title: () => 'A Bookseller at the Door',
    valid: athome,
    text: (s, c) => `A dealer from the Argiletum, where the booksellers have their stalls, has ${String(c.name)}: ${Number(c.vols)} rolls, asking ${Number(c.cost).toLocaleString()} denarii. ${vols(s) ? `Your library holds ${vols(s).toLocaleString()} rolls.` : 'You have no library worth the name.'} Every 500, 1,500 and 3,000 rolls make a man more learned.`,
    options: [
      { label: 'Buy them all.', hint: (_s, c) => `−${Number(c.cost).toLocaleString()} denarii; +${Number(c.vols)} rolls`,
        blocked: (s, c) => (s.player.money < Number(c.cost) ? `You need ${Number(c.cost).toLocaleString()} denarii` : null),
        effect: (s, c) => fx.join('Your Greek librarian unpacks them and starts on the labels', fx.money(s, -Number(c.cost)), add(s, Number(c.vols))) },
      { label: 'Haggle him down to half.', hint: (s, c) => `Stewardship check ${Math.round(haggle(s) * 100)}%: −${Math.round(Number(c.cost) / 2).toLocaleString()} denarii for the lot (+${Number(c.vols)} rolls); otherwise he packs up and goes`,
        blocked: (s, c) => (s.player.money < Math.round(Number(c.cost) / 2) ? `You need ${Math.round(Number(c.cost) / 2).toLocaleString()} denarii` : null),
        effect: (s, c) => (chance(s, haggle(s)) ? fx.join('He sighs, and takes the money', fx.money(s, -Math.round(Number(c.cost) / 2)), add(s, Number(c.vols))) : 'He says a man who haggles over Plato does not deserve him, and takes his chests elsewhere') },
      { label: 'Send him away.', hint: () => 'Nothing', effect: () => 'He tries your neighbour' },
    ],
  },
  library_sale: {
    id: 'library_sale', image: '📦', title: () => 'A Dealer in the Atrium',
    valid: (s) => vols(s) >= 300 && athome(s),
    text: (s) => `Word of your debts has reached the Argiletum. A bookdealer has come to look over your library of ${vols(s).toLocaleString()} rolls, and offers ${saleSum(s).toLocaleString()} denarii for half of it, the best half.`,
    options: [
      { label: 'Sell him half.', hint: (s) => `+${saleSum(s).toLocaleString()} denarii; the library falls to ${Math.floor(vols(s) / 2).toLocaleString()} rolls; dignitas −1 for a gentleman who sells his books`,
        effect: (s) => { const m = saleSum(s); s.flags.libraryVols = Math.floor(vols(s) / 2); return fx.join('His slaves carry the chests out past your clients', fx.money(s, m), `your library now holds ${vols(s).toLocaleString()} rolls`, fx.dignitas(s, -1)); } },
      { label: 'Never. Find the money elsewhere.', hint: () => 'Stress +4', effect: (s) => fx.join('You show him the door, and lie awake over the accounts', fx.stress(s, 4)) },
    ],
  },
  library_bequest: {
    id: 'library_bequest', image: '🏛️', title: () => 'What Becomes of the Books',
    valid: (s) => vols(s) >= 800 && !s.flags.libraryGiven,
    text: (s) => `You are old, and your library holds ${vols(s).toLocaleString()} rolls, gathered over a lifetime. ${s.year >= -39 ? 'Since Asinius Pollio opened the first public library in the Atrium Libertatis, great men have given their books to the people.' : 'Rome has no public library yet; a man who gave his books to the people would be the first.'} Or they can stay in the house, for ${heirWord(s)}.`,
    options: [
      { label: 'Give them to the people, with a hall to read them in.', hint: (s) => `−5,000 denarii for the hall; dignitas +${s.year >= -39 ? 4 : 7}; popularity +3; your heir: dignitas +4; the books leave the house`,
        blocked: (s) => (s.player.money < 5000 ? 'You need 5,000 denarii for the hall' : null),
        effect: (s) => { s.flags.libraryGiven = 1; s.flags.libraryVols = 0; s.flags.memoirHeirDig = (s.flags.memoirHeirDig ?? 0) + 4;
          return fx.join('Your bust is set up among the poets in the new reading-room', fx.money(s, -5000), fx.dignitas(s, s.year >= -39 ? 4 : 7), fx.popularity(s, 3), 'your heir: dignitas +4 when he inherits'); } },
      { label: 'Keep them for your heir.', labelFn: (s) => `Keep them for ${heirWord(s)}.`, hint: () => 'The library passes to your heir with the house', effect: (s) => `The books stay where they are, and ${heirWord(s)} will have them` },
    ],
  },
};
Object.assign(EVENTS, EV);
