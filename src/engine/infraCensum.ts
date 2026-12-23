// Below the census. A senator's house had to keep a senator's fortune. In the Republic a senator was expected to hold at
// least a knight's census; Augustus fixed a senator's census at 400,000 sesterces and later raised it to a million,
// 250,000 denarii (Cassius Dio 54.17.3, 54.26.3), and made it up himself for senators who lacked it (Suetonius,
// Augustus 41). He gave M. Hortensius Hortalus, the orator's grandson, a million sesterces to marry and raise sons so
// that the famous house would not die out; in AD 16 Hortalus set his four sons at the door of the Senate and asked
// Tiberius for more. Tiberius answered harshly, gave each son 200,000 sesterces because the House was moved, and the
// house sank into poverty all the same (Tacitus, Annals 2.37-38). Tiberius gave the ex-praetor Propertius Celer a
// million when he found his poverty was inherited, and made others who asked prove their case before the Senate, so
// that most preferred silence and poverty to confession and the gift (Annals 1.75). When the ex-praetor Marius Nepos
// asked him for help with his debts, Tiberius made him hand in the names of his creditors: "that is not giving, it is
// calling a meeting of creditors" (Seneca, De Beneficiis 2.7-8). Nero gave yearly money to Valerius Messalla, and to
// Aurelius Cotta and Haterius Antoninus though they had squandered their grandfathers' wealth (Annals 13.34); Vespasian
// made up the senatorial census for those who lacked it and kept needy ex-consuls on a yearly allowance (Suetonius,
// Vespasian 17). In the Republic the censors struck from the roll men who could not keep up the station: in 70 BC
// they removed C. Antonius, among other reasons, because his debts were so great that he had conveyed his estates and
// no longer had his property in his own power (Asconius, on Cicero's In Toga Candida). Registered into EVENTS on import.
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, randInt } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, age, gentes, hasWife, houseHasMasks, netWorth, player, rankOf, shortName, yearLabel } from './util';
import { absMonth } from './courts';
import { lenders, owed } from './creditors';
import { marriageCandidates, marry } from './family';
import { isWard } from './childState';
import { caesar, remember, rivals } from './rivalState';
import { addBond } from './bonds';

type Ctx = Record<string, string | number>;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const dn = (n: number) => Math.round(n).toLocaleString('en-US');
const up = (n: number, to: number) => Math.ceil(n / to) * to;

// ——— the census and the gap ———
/** Augustus' million sesterces from 13 BC (Dio 54.26.3); before that, a knight's fortune (the game's equestrian census). */
export const censusFor = (s: GameState) => (s.year >= -13 ? 250_000 : 100_000);
/** what the census counts: money, land and houses, and cargoes at sea (the engine's net worth) */
export const fortuneOf = (s: GameState) => Math.round(netWorth(s));
/** how far the house is below the census (0 when it is not) */
export const censusGap = (s: GameState) => Math.max(0, censusFor(s) - fortuneOf(s));
const censusName = (s: GameState) => (s.year >= -13 ? 'a senator\'s census, a million sesterces, 250,000 denarii' + (imperialNames(s) ? ' since Augustus raised it' : '') : 'a knight\'s fortune, 100,000 denarii, the least a senator\'s house is expected to keep');

const isPrinceps = (s: GameState) => imperialNames(s) && s.princepsId === s.playerId;
/** the years this module covers: to Diocletian, when the late senate has other burdens (engine/follis.ts) */
const open = (s: GameState) => s.year <= 284 && !isPrinceps(s) && !isWard(s);

/** the sons of the house, living and at home */
export const sonsOf = (s: GameState): Person[] => player(s).childrenIds.map((id) => s.people[id])
  .filter((p): p is Person => !!p?.alive && p.gender === 'm' && !p.exiled && p.familyId === s.playerFamilyId);
/** a senator, or (under the emperors) a senatorial house with a son of 15 to 24 coming up for the quaestorship */
const senatorialHouse = (s: GameState) => player(s).senator
  || (s.year >= -13 && imperialNames(s) && (s.families[s.playerFamilyId]?.prestige ?? 0) >= 40 && sonsOf(s).some((p) => age(s, p) >= 15 && age(s, p) <= 24));

// ——— openings: chosen when a scene is queued, never the same twice running ———
function opening(s: GameState, key: string, n: number): number {
  const last = s.flags[key];
  let o = randInt(s, 0, n - 2);
  if (last === undefined || o >= last) o = last === undefined ? randInt(s, 0, n - 1) : o + 1;
  s.flags[key] = o;
  return o;
}
const O = (c: Ctx) => Number(c.o) || 0;

// ——— 1. the steward's accounts ———
export const ACC_GAP = 36;
export const ACC_CHANCE = 0.03;
/** the house's silver, Corinthian bronzes and Greek statues: rank decides what a house has to sell */
export const silverSum = (s: GameState) => 8_000 + 4_000 * rankOf(s, player(s));
export const SILVER_DIGNITAS = -3;
/** A third more after three years, as the great men lend (engine/creditors.ts). */
export const LOAN_MARKUP = 1.36;
export const LOAN_MONTHS = 36;
/** the richest man who would lend, and what he will put up: the gap, to half his house's wealth (at least 50,000) */
export const lender = (s: GameState): Person | undefined => (s.player.debts?.length ?? 0) >= 3 ? undefined : lenders(s)[0];
export function loanSum(s: GameState, want = censusGap(s)): number {
  const l = lender(s);
  if (!l || want <= 0) return 0;
  const cap = Math.min(400_000, Math.max(50_000, Math.floor((s.families[l.familyId]?.wealth ?? 0) * 0.5 / 1000) * 1000));
  return Math.min(up(want, 1000), cap);
}
export const loanDue = (n: number) => Math.round(n * LOAN_MARKUP);
function borrow(s: GameState, n: number): string {
  const l = lender(s)!;
  (s.player.debts ??= []).push({ personId: l.id, amount: loanDue(n), due: absMonth(s) + LOAN_MONTHS });
  addOpinion(l, 5, 'You came to him for money');
  return fx.join(`${shortName(l)} lends it, and his freedman writes the tablets: ${dn(loanDue(n))} denarii due in three years`, fx.money(s, n), `his opinion +5`);
}
const loanHint = (s: GameState, n: number) => { const l = lender(s); return l ? `+${dn(n)} denarii from ${shortName(l)} (his opinion +5); you owe him ${dn(loanDue(n))} in ${LOAN_MONTHS} months` : 'No one will lend (0 denarii)'; };
const loanBlock = (s: GameState) => ((s.player.debts?.length ?? 0) >= 3 ? 'No one lends to a man who already owes three great men.' : !lender(s) ? 'No rich man will lend to you.' : censusGap(s) <= 0 ? 'You are not below the census.' : null);

/** a rich match for the house: a son of 18 to 35, unmarried and unpromised, or failing him the head himself if he has
 *  no wife (a widow of 25 or more); the richest dowry the house would accept */
export function richMatch(s: GameState): { groom: Person; bride: Person; dowry: number; odds: number } | undefined {
  const son = sonsOf(s).filter((p) => age(s, p) >= 18 && age(s, p) <= 35 && !p.spouseId && !p.betrothedTo).sort((a, b) => a.birthYear - b.birthYear)[0];
  const pc = player(s);
  const groom = son ?? (!hasWife(s) && age(s, pc) >= 20 ? pc : undefined);
  if (!groom) return undefined;
  const best = marriageCandidates(s, groom.id).filter((m) => groom !== pc || age(s, m.person) >= 25)
    .sort((a, b) => b.dowry - a.dowry || b.acceptChance - a.acceptChance)[0];
  return best ? { groom, bride: best.person, dowry: best.dowry, odds: best.acceptChance } : undefined;
}
const matchWho = (s: GameState, m: { groom: Person; bride: Person }) => (m.groom.id === s.playerId ? `the widow ${shortName(m.bride)}` : `${shortName(m.bride)} for your son ${shortName(m.groom)}`);

/** What he has, in words that still make sense when he owes more than he owns. */
const worth = (s: GameState): string => { const f = fortuneOf(s); return f < 0 ? `less than nothing: you owe ${dn(-f)} denarii more than you own` : `${dn(f)} denarii`; };
const ACC_OPEN = [
  (s: GameState) => `Your steward brings the year's accounts to the study, and does not sit down. He has added it twice: money in the strongbox, the land and the houses at what they would fetch, the cargoes at sea. It comes to ${worth(s)}.`,
  (s: GameState) => `A friend lets slip at dinner that men are counting other men's fortunes this year. The next morning your steward has the tablets ready: all you have, money, land, houses and ships, is worth ${worth(s)}.`,
  (s: GameState) => `The steward has been putting off this talk for a month. Rents are late, the slaves eat, the house on the hill must be kept as a senator's house is kept. Everything you own, counted as the census counts it, is ${worth(s)}.`,
];
const accText = (s: GameState, c: Ctx) => {
  const g = censusGap(s), lead = (ACC_OPEN[O(c)] ?? ACC_OPEN[0])(s);
  const land = ' Selling land will not help: the census counts an estate as surely as coin, and a sale only turns one into the other.';
  const after = caesar(s) ? ' Caesar has been known to make up the census of an old house, and has been known to refuse.' : imperialNames(s) || s.year > -22 ? '' : ' The censors look at every senator\'s fortune when they read the roll of the Senate.';
  return g > 0 ? `${lead} A senator's house must keep ${censusName(s)}. You are ${dn(g)} denarii short.${land}${after}` : `${lead} You are above ${censusName(s)} again, by ${dn(-(censusFor(s) - fortuneOf(s)))} denarii, and the steward goes away content.`;
};

// ——— 2. the petition to Caesar ———
export const GRANT_MAX = 250_000; // Augustus' million sesterces to Hortalus
export const grantSum = (s: GameState) => Math.min(GRANT_MAX, Math.max(1000, up(censusGap(s), 1000)));
/** Tiberius' answer at the Senate door: 200,000 sesterces to each son (Annals 2.38) */
export const PER_SON = 50_000;
export const hortalusSum = (s: GameState) => PER_SON * Math.min(4, sonsOf(s).length);
export const SONS_BONUS = 0.15;
export const HUMBLED = -4;
export const REFUSED = -3;
export const SCRUTINY = -3;
const isTiberius = (e?: Person) => e?.hist === 'tiberius_c';
/** what the sources say of each man's hand: Augustus, Nero and Vespasian open, Tiberius grudging; others by character */
export function generosity(e: Person): number {
  if (e.hist === 'octavian' || e.hist === 'nero_f') return 0.15;
  if (e.hist === 'vespasian') return 0.1;
  if (isTiberius(e)) return -0.15;
  return e.traits.includes('greedy') ? -0.1 : 0;
}
/** his opinion of you, his hand, and an old name (Augustus and Nero kept old houses alive); the sons at the door move the House */
export function petitionOdds(s: GameState, sons: boolean): number {
  const e = caesar(s);
  if (!e) return 0;
  const old = (s.families[s.playerFamilyId]?.prestige ?? 0) >= 40 ? 0.1 : 0;
  return clamp(0.3 + e.opinion / 200 + generosity(e) + old + (sons ? SONS_BONUS : 0), 0.05, 0.9);
}
const CAESAR_OPEN = [
  (e: string) => `You draft the petition four times. ${e} reads every letter himself, men say, and remembers every name.`,
  (e: string) => `An old friend of the house who has ${e}'s ear tells you plainly: ask now, while he is in a giving mood, or never.`,
  (e: string) => `The morning salutation at the palace is crowded with men in clean togas and worn shoes. You know why they are there; ${e}'s freedmen know why you are there.`,
];
function caesarWord(s: GameState, e: Person | undefined): string {
  if (!e) return '';
  if (e.hist === 'octavian') return ' Augustus has made up the census of poor senators before, out of his own purse.';
  if (isTiberius(e)) return s.year >= 15 ? ' Tiberius gave Propertius Celer a million when he found the poverty inherited, and made the next men who asked prove their case before the Senate; most chose silence.' : ' Tiberius gives, men say, but makes a man prove his case first.';
  if (e.hist === 'nero_f') return s.year >= 58 ? ' Nero has given yearly money to great names who squandered their grandfathers\' wealth.' : '';
  if (e.hist === 'vespasian') return ' Vespasian makes up the census of senators who lack it, they say, for all his meanness elsewhere.';
  return '';
}

// ——— 3. the censors read the roll (the Republic) ———
const censors = (s: GameState): Person[] => (s.magistrates.censor ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && p.id !== s.playerId);
/** a censor who thinks well of you (opinion 20+), the warmest */
export const friendCensor = (s: GameState) => censors(s).filter((p) => p.opinion >= 20).sort((a, b) => b.opinion - a.opinion)[0];
/** debts beyond everything he holds: the censors' Antonius */
export const deepInDebt = (s: GameState) => owed(s) > 0 && owed(s) >= fortuneOf(s);
/** what counts against you before the censors, each with its weight */
export function strikeReasons(s: GameState, gap = censusGap(s), debts = s.player.debts?.length ?? 0): [string, number][] {
  const out: [string, number][] = [];
  if (gap > 0) out.push([`${dn(gap)} denarii below the census`, 0.15 + 0.45 * (gap / censusFor(s))]);
  if (debts) out.push([`${debts} debt${debts > 1 ? 's' : ''} to great men`, 0.05 * debts]);
  if (deepInDebt(s)) out.push(['Your debts are more than all you hold', 0.15]);
  return out;
}
export const strikeRisk = (s: GameState, gap = censusGap(s), debts = s.player.debts?.length ?? 0) => clamp(strikeReasons(s, gap, debts).reduce((a, [, n]) => a + n, 0), 0.03, 0.8);
/** the risk once you have borrowed the gap from a great man: the shortfall made up, one more debt */
export const riskAfterLoan = (s: GameState) => strikeRisk(s, Math.max(0, censusGap(s) - loanSum(s)), (s.player.debts?.length ?? 0) + 1);
export const explainOdds = (s: GameState) => fx.checkChance(s, 'oratory', 9);
export const FRIEND_COST = -5;
export const friendRisk = (s: GameState) => strikeRisk(s) / 3;
const LECTIO_CHANCE = 0.25;
function judged(s: GameState, risk: number, lead: string): string {
  if (!chance(s, risk)) return fx.join(lead, 'The censor reads your name and passes on. You remain on the roll of the Senate');
  s.pending.unshift({ eventId: 'nota_given', ctx: {} });
  return `${lead} The censor stops at your name, looks at you, and writes a mark beside it.`;
}
const strikeText = 'the censors set their mark against your name: unless the other censor refuses to countersign, struck from the Senate until you are elected again (dignitas −12)';
const LECTIO_OPEN = [
  'The censors are reading out the roll of the Senate, name by name. A name read is a senator for five more years; a name passed over is not.',
  'Word comes from the censors\' clerks in the Atrium of Liberty: they have your declaration of fortune before them, and the censors will read the roll of the Senate within the month.',
  'The censors have sent for the declarations of every senator whose fortune has fallen. Yours is on the table, between two other old names.',
];

// ——— 4. a fallen noble ———
const NOB_GAP = 48;
const NOB_CHANCE = 0.01;
/** a senator of an old house (prestige 30+) of another family whose wealth is below the census, a rival's head first */
export function fallenNoble(s: GameState): Person | undefined {
  const lent = new Set((s.player.loans ?? []).map((l) => l.personId));
  const ok = (p: Person) => p.alive && !p.exiled && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== s.princepsId && !lent.has(p.id)
    && age(s, p) >= 30 && (s.families[p.familyId]?.prestige ?? 0) >= 30 && (s.families[p.familyId]?.wealth ?? Infinity) < censusFor(s);
  const rivalFams = new Set(rivals(s).map((r) => r.famId));
  return Object.values(s.people).filter(ok).sort((a, b) => Number(rivalFams.has(b.familyId)) - Number(rivalFams.has(a.familyId)) || b.dignitas - a.dignitas || (a.id < b.id ? -1 : 1))[0];
}
/** what he asks: half his house's shortfall, 10,000 to 60,000 */
export const nobleAsk = (s: GameState, p: Person) => clamp(Math.round((censusFor(s) - (s.families[p.familyId]?.wealth ?? 0)) / 2 / 1000) * 1000, 10_000, 60_000);
export const NOB = { loanOpinion: 12, giftOpinion: 20, giftHouse: 10, giftDignitas: 2, refuseOpinion: -5, mockOpinion: -25, mockHouse: -10, mockPrestige: -3, mockDignitas: -1 };
const NOB_OPEN = [
  (n: string) => `${n} comes to your house alone, without the train of clients a man of his name should have. His toga has been turned.`,
  (n: string) => `A letter in a beautiful old hand: ${n} asks if he may call on you, privately, about a matter he would rather not put in writing.`,
  (n: string) => `At the baths ${n} draws you aside into the cold room, where no one lingers, and comes to the point before he can think better of it.`,
];
const P = (s: GameState, c: Ctx) => s.people[String(c.pid)];
const SUM = (c: Ctx) => Number(c.sum) || 0;
const nm = (s: GameState, c: Ctx) => (P(s, c) ? shortName(P(s, c)) : 'he');

// ——— the monthly hook ———
export function infraCensumMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || s.pending.length || pc.exiled || !open(s) || age(s, pc) < 18) return;
  const now = s.stats.monthsPlayed;
  // 3. the censors read the roll: once in each censorship, for a senator below the census or drowning in debt
  const key = s.flags.lastCensorElection ?? s.year;
  if (pc.senator && s.player.inRome && s.month !== 3 && censors(s).length && s.flags.infraLectioFor !== key && (censusGap(s) > 0 || deepInDebt(s)) && chance(s, LECTIO_CHANCE)) {
    s.flags.infraLectioFor = key;
    s.pending.push({ eventId: 'infra_lectio', ctx: { o: opening(s, 'infraLectioO', LECTIO_OPEN.length) } });
    return;
  }
  // 1. the steward's accounts
  if (senatorialHouse(s) && censusGap(s) > 0 && (s.flags.infraAccAt === undefined || now - s.flags.infraAccAt >= ACC_GAP) && chance(s, ACC_CHANCE)) {
    s.flags.infraAccAt = now;
    s.pending.push({ eventId: 'infra_accounts', ctx: { o: opening(s, 'infraAccO', ACC_OPEN.length) } });
    return;
  }
  // 4. a fallen noble asks for help
  if (pc.senator && (s.flags.infraNobAt === undefined || now - s.flags.infraNobAt >= NOB_GAP) && chance(s, NOB_CHANCE)) {
    const p = fallenNoble(s);
    if (!p) return;
    s.flags.infraNobAt = now;
    s.pending.push({ eventId: 'infra_nobilis', ctx: { pid: p.id, sum: nobleAsk(s, p), o: opening(s, 'infraNobO', NOB_OPEN.length) } });
  }
}

const EV: Record<string, EventDef> = {
  infra_accounts: {
    id: 'infra_accounts', image: '🧮', title: () => 'Below the Census',
    valid: (s) => open(s) && censusGap(s) > 0,
    text: accText,
    options: [
      { label: 'Sell the silver plate, the Corinthian bronzes and the Greek statues of the atrium.', hint: (s) => `+${dn(silverSum(s))} denarii; dignitas ${SILVER_DIGNITAS} (the whole street sees the carts); a house has its silver to sell only once`,
        blocked: (s) => (s.flags.infraSilver ? 'The silver went long ago.' : null),
        effect: (s) => { s.flags.infraSilver = 1; return fx.join('The dealers come with their scales, and the atrium echoes afterwards', fx.money(s, silverSum(s)), fx.dignitas(s, SILVER_DIGNITAS)); } },
      { label: 'Borrow the difference from a great man.', labelFn: (s) => { const l = lender(s); return l ? `Borrow the difference from ${shortName(l)}.` : 'Borrow the difference from a great man.'; },
        hint: (s) => loanHint(s, loanSum(s)), blocked: loanBlock,
        effect: (s) => borrow(s, loanSum(s)) },
      { label: 'Marry money.', labelFn: (s) => { const m = richMatch(s); return m ? `Marry money: ${matchWho(s, m)}.` : 'Marry money.'; },
        hint: (s) => { const m = richMatch(s); return m ? `${pct(m.odds)} her house accepts: the dowry, +${dn(m.dowry)} denarii, comes into your house, and her house is joined to yours (their regard +30, her kin +15, she +20); otherwise they decline (their regard for your house −3)` : 'No rich match is free (0 denarii)'; },
        hidden: (s) => !richMatch(s), blocked: (s) => (richMatch(s) ? null : 'There is no rich match to be had.'),
        effect: (s) => {
          const m = richMatch(s)!;
          if (!chance(s, m.odds)) { addRelation(s, m.bride.familyId, -3); return `Her family has heard about your accounts too, and declines (their regard for your house −3).`; }
          marry(s, m.groom, m.bride, m.dowry);
          return `${shortName(m.groom)} marries ${shortName(m.bride)}, and her dowry comes into your strongbox: +${dn(m.dowry)} denarii; her house is joined to yours (their regard +30, her kin +15, she +20).`;
        } },
      { label: 'Go to Caesar, as old houses do.', labelFn: (s) => (houseHasMasks(s) ? 'Go to Caesar, as old houses do.' : 'Go to Caesar, as old houses do, though yours is not one.'), hint: (s) => `You petition ${s.year >= -27 || !caesar(s) ? 'the emperor' : shortName(caesar(s)!)} (the next scene): ${pct(petitionOdds(s, false))} by letter${sonsOf(s).length && s.player.inRome ? `, ${pct(petitionOdds(s, true))} with your sons at the Senate door` : ''}, for up to ${dn(Math.max(grantSum(s), isTiberius(caesar(s)) && sonsOf(s).length && s.player.inRome ? hortalusSum(s) : 0))} denarii`,
        hidden: (s) => !caesar(s), blocked: (s) => (caesar(s) ? null : 'There is no Caesar to ask.'),
        effect: (s) => { s.pending.push({ eventId: 'infra_caesar', ctx: { o: opening(s, 'infraCaesarO', CAESAR_OPEN.length) } }); return 'You call for wax tablets and your best secretary.'; } },
      { label: 'Let it ride.', hint: (s) => `No cost now (0 denarii); the gap of ${dn(censusGap(s))} stays${imperialNames(s) || s.year > -22 ? '' : `, and if nothing changes ${pct(strikeRisk(s))} the censors strike you when they next read the roll`}`,
        effect: () => 'You tell the steward to say nothing of it to anyone. He was not going to.' },
    ],
  },
  infra_caesar: {
    id: 'infra_caesar', image: '🏛', title: () => 'A Petition to Caesar',
    valid: (s) => !!caesar(s) && censusGap(s) > 0 && open(s),
    text: (s, c) => {
      const e = caesar(s), en = e ? shortName(e) : 'Caesar';
      return `${(CAESAR_OPEN[O(c)] ?? CAESAR_OPEN[0])(en)} You need ${dn(censusGap(s))} denarii to keep ${censusName(s)}.${caesarWord(s, e)}${s.year >= 17 ? ' Hortalus, the orator\'s grandson, once set his four sons at the door of the Senate and asked in front of everyone.' : ''}`;
    },
    options: [
      { label: 'Write to him, with your accounts.', hint: (s) => `${pct(petitionOdds(s, false))}, from his regard for you, his hand and your name: +${dn(grantSum(s))} denarii, the census made up${isTiberius(caesar(s)) ? `, but he makes you prove your case before the Senate (dignitas ${SCRUTINY})` : ''}; otherwise refused (dignitas ${REFUSED})`,
        effect: (s) => {
          if (!chance(s, petitionOdds(s, false))) return fx.join('The answer comes through a freedman, in three lines, and the Forum hears of it before you do', fx.dignitas(s, REFUSED));
          const g = grantSum(s);
          if (isTiberius(caesar(s))) return fx.join('He grants it, and orders you to lay your accounts and your creditors before the Senate first. It is not giving, men say; it is calling a meeting of creditors', fx.money(s, g), fx.dignitas(s, SCRUTINY));
          s.player.houseHistory.push(`${yearLabel(s.year)}: Caesar made up the census of ${shortName(player(s))}.`);
          return fx.join('A short letter in his own hand, and an order on the treasury of his household', fx.money(s, g));
        } },
      { label: 'Bring your sons to the door of the Senate.', labelFn: (s) => `Bring your ${sonsOf(s).length > 1 ? `${sonsOf(s).length} sons` : 'son'} to the door of the Senate.`,
        hint: (s) => `Dignitas ${HUMBLED} for the begging, whatever happens; ${pct(petitionOdds(s, true))} he gives, before the whole House: ${isTiberius(caesar(s)) ? `${dn(PER_SON)} denarii a son, +${dn(hortalusSum(s))} in all, grudgingly` : `+${dn(grantSum(s))} denarii, the census made up`}; otherwise refused (dignitas ${REFUSED} more)`,
        hidden: (s) => !sonsOf(s).length || !s.player.inRome, blocked: (s) => (!sonsOf(s).length ? 'You have no sons to bring.' : !s.player.inRome ? 'You must be in Rome.' : null),
        effect: (s) => {
          const shame = fx.dignitas(s, HUMBLED);
          if (!chance(s, petitionOdds(s, true))) return fx.join(shame, 'He answers that if every poor man brought his children here the treasury would be empty in a year. The House looks at the floor', fx.dignitas(s, REFUSED));
          const g = isTiberius(caesar(s)) ? hortalusSum(s) : grantSum(s);
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} brought his sons to the Senate door, and Caesar gave.`);
          return fx.join(shame, isTiberius(caesar(s)) ? 'He rebukes you before the House for asking, and then, because the House is moved, gives each of your sons a sum. You thank him, or try to' : 'He looks at the boys for some time, and gives', fx.money(s, g));
        } },
      { label: 'Keep silent, like the men who chose poverty over confession.', hint: () => 'No money (0 denarii); dignitas +1, for pride',
        effect: (s) => fx.join('You burn the drafts. Your father would have done the same, you tell yourself', fx.dignitas(s, 1)) },
    ],
  },
  infra_lectio: {
    id: 'infra_lectio', image: '📜', title: () => 'The Roll of the Senate',
    valid: (s) => player(s).senator && censors(s).length > 0 && (censusGap(s) > 0 || deepInDebt(s)),
    text: (s, c) => `${LECTIO_OPEN[O(c)] ?? LECTIO_OPEN[0]} A senator's house must keep ${censusName(s)}; you hold ${worth(s)}.${s.year > -70 ? ' In 70 BC the censors struck C. Antonius from the roll, among other reasons because his debts had put his estates out of his own hands.' : ' Censors have struck men from the roll before for living past what they had.'}\n\nWhat counts against you: ${strikeReasons(s).map(([w, n]) => `${w} (+${Math.round(n * 100)}%)`).join('; ')}. The chance of the censors' mark: ${pct(strikeRisk(s))}.`,
    options: [
      { label: 'Borrow the difference before your name is read.', labelFn: (s) => { const l = lender(s); return l ? `Borrow the difference from ${shortName(l)} before your name is read.` : 'Borrow the difference before your name is read.'; },
        hint: (s) => `${loanHint(s, loanSum(s))}; then ${pct(riskAfterLoan(s))} ${strikeText}`, blocked: loanBlock,
        effect: (s) => { const risk = riskAfterLoan(s); return judged(s, risk, borrow(s, loanSum(s)) + '.'); } },
      { label: 'Explain your losses to the censors.', hint: (s) => `Oratory check ${pct(explainOdds(s))}: they accept that the losses were not of your making and pass you; otherwise ${pct(strikeRisk(s))} ${strikeText}`,
        effect: (s) => (chance(s, explainOdds(s)) ? 'You speak of shipwrecks, a burnt tenement and your father\'s debts. The censors pass you, and the clerk moves on to the next name.' : judged(s, strikeRisk(s), 'They hear you out, and do not say what they think.')) },
      { label: 'Ask your friend among the censors.', labelFn: (s) => { const f = friendCensor(s); return f ? `Ask ${shortName(f)}, your friend among the censors.` : 'Ask your friend among the censors.'; },
        hint: (s) => `${friendCensor(s) ? shortName(friendCensor(s)!) : 'He'} −5 (a favour asked); the risk falls to a third: ${pct(friendRisk(s))} ${strikeText}`,
        blocked: (s) => (friendCensor(s) ? null : 'Neither censor is your friend (opinion 20+).'),
        effect: (s) => { const f = friendCensor(s)!, risk = friendRisk(s); addOpinion(f, FRIEND_COST, 'You asked him to pass you at the census'); return judged(s, risk, `${shortName(f)} speaks for you in private (his opinion −5).`); } },
      { label: 'Stand on your name, and let them read.', hint: (s) => `${pct(strikeRisk(s))} ${strikeText}`,
        effect: (s) => judged(s, strikeRisk(s), 'You stand among the senators while the roll is read.') },
    ],
  },
  infra_nobilis: {
    id: 'infra_nobilis', image: '🪙', title: (s, c) => `${nm(s, c)} Asks for Help`,
    valid: (s, c) => { const p = P(s, c); return !!p?.alive && !p.exiled && p.senator; },
    text: (s, c) => {
      const p = P(s, c), f = p ? s.families[p.familyId] : undefined;
      return `${(NOB_OPEN[O(c)] ?? NOB_OPEN[0])(nm(s, c))} His house, ${f ? `the house of the ${gentes(f.nomen)}` : 'an old house'}, has fallen below ${censusName(s)}: his masks hang in the atrium, his land is mortgaged, and ${s.year >= -13 ? 'his sons cannot stand for office on what is left' : 'he cannot keep up the station his name demands'}. He needs ${dn(SUM(c))} denarii.${s.year >= 58 && s.era === 'principate' ? ' Nero gave yearly money to great names in the same case; you are not Nero.' : ''} An old name remembers who kept it alive.`;
    },
    options: [
      { label: 'Lend it to him, at six in the hundred.', hint: (_s, c) => `−${dn(SUM(c))} denarii as a loan: he pays 6% a year and votes with you in the Senate, and you can call it in; his opinion +${NOB.loanOpinion}`,
        blocked: (s, c) => (s.player.money < SUM(c) ? `You need ${dn(SUM(c))} denarii` : null),
        effect: (s, c) => {
          const p = P(s, c), n = SUM(c);
          (s.player.loans ??= []).push({ personId: p.id, amount: n, year: s.year });
          const f = s.families[p.familyId]; if (f) f.wealth += n;
          addOpinion(p, NOB.loanOpinion, 'You lent me money when my house was falling');
          return fx.join(`${shortName(p)} signs, and keeps his seat`, fx.money(s, -n), `his opinion +${NOB.loanOpinion}`);
        } },
      { label: 'Give it to him outright.', hint: (_s, c) => `−${dn(SUM(c))} denarii; his opinion +${NOB.giftOpinion}, his house +${NOB.giftHouse}, dignitas +${NOB.giftDignitas}; he owes you a service`,
        blocked: (s, c) => (s.player.money < SUM(c) ? `You need ${dn(SUM(c))} denarii` : null),
        effect: (s, c) => {
          const p = P(s, c), n = SUM(c);
          const f = s.families[p.familyId]; if (f) f.wealth += n;
          addOpinion(p, NOB.giftOpinion, 'You saved my house'); addRelation(s, p.familyId, NOB.giftHouse);
          addBond(s, 'beneficium', p.id, 'the money that kept his house in the Senate');
          return fx.join(`${shortName(p)} cannot speak for a moment. Then he says that his house will not forget, and old houses do not`, fx.money(s, -n), `his opinion +${NOB.giftOpinion}`, `his house +${NOB.giftHouse}`, fx.dignitas(s, NOB.giftDignitas));
        } },
      { label: 'Refuse him gently.', hint: () => `His opinion ${NOB.refuseOpinion}; no cost (0 denarii)`,
        effect: (s, c) => { const p = P(s, c); addOpinion(p, NOB.refuseOpinion, 'You would not help me'); return `${shortName(p)} thanks you for your time with perfect manners (his opinion ${NOB.refuseOpinion}).`; } },
      { label: 'Refuse, and let the Forum know he came begging.', hint: () => `His opinion ${NOB.mockOpinion}, his house ${NOB.mockHouse} and its prestige ${NOB.mockPrestige}; dignitas ${NOB.mockDignitas} (it is not a gentleman's act); his house will remember`,
        effect: (s, c) => {
          const p = P(s, c), f = s.families[p.familyId];
          addOpinion(p, NOB.mockOpinion, 'You told the Forum I came begging'); addRelation(s, p.familyId, NOB.mockHouse);
          if (f) f.prestige = Math.max(0, f.prestige + NOB.mockPrestige);
          remember(s, p.familyId, `you told the Forum that ${shortName(p)} came to you begging`, 'insult');
          return fx.join(`By evening the story is in every barber's shop: ${shortName(p)} with his hand out`, `his opinion ${NOB.mockOpinion}`, `his house ${NOB.mockHouse}`, `its prestige ${NOB.mockPrestige}`, fx.dignitas(s, NOB.mockDignitas));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
