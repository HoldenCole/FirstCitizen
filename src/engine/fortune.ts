import { firmInterest } from './societasState';
// Money as a way of life and a way of power: how the house lives (frugal, fitting, splendid), loans to named
// senators who then vote with their creditor (and can be ruined by a called loan), the yearly glory of great
// works in Rome, running the estates (labour, crops, guards, a bailiff who may steal), and the moments that
// make money a story: a venture in trouble halfway home, a famine with grain in your barns.
import { exileBar } from './exsiliumState';
import type { GameState, Person, Property, Venture } from './types';
import { ACTIONS, styleCost, type Style } from './actions';
import { EVENTS, type EventDef } from './events';
import { CROPS, GUARD_NAMES, LABOUR, canReplant, carrier, cropOf, grainStock, guardCost, labourOf, partnerVerb, price, type Crop } from './commerce';
import { PROPERTY_TYPES } from '../data/world';
import { VENTURES } from '../data/trades';
import { absMonth } from './courts';
import { strike } from './iraState';
import { chance, clamp, pick } from './rng';
import { addOpinion, addRelation, addStanding, age, fmtMoney, log, player, rankOf, SLAVE_SHARE, shortName } from './util';
import { imperialNames } from './factionNames';
import { realMan } from './historyLock';
import { isFreedman } from './libertusState';
import { servant } from './householdState';
import { TOLLS, tollNudge, tollPeople, tollText, writeOdds } from './portoria';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const cap = (t: string) => t.replace(/^./, (x) => x.toUpperCase());

// ————— living to your station —————
export const styleOf = (s: GameState): Style => s.player.style ?? 'fitting';
export const styleName = (s: GameState): string => ({ frugal: 'frugal', fitting: 'as befits your rank', splendid: 'splendid' })[styleOf(s)];
/** What a year of each style does to your name (rank 0: nobody is looking). */
export function styleYearlyText(s: GameState, st: Style): string {
  const r = rankOf(s, player(s));
  if (r === 0) return 'Nobody yet looks at how you live';
  if (st === 'frugal' && s.princepsId === s.playerId) return 'No change: Caesar may dine as he likes, and the city only tells stories about it';
  if (st === 'frugal') return player(s).traits.includes('stoic') ? `Dignitas +1 a year: an old Roman's thrift${s.year >= -194 ? ', like Cato\'s' : ''}` : `Dignitas −${2 * r} a year: ${meanWord(s).toLowerCase()}`;
  if (st === 'splendid') return `Dignitas +${2 * r} and popularity +2 a year: your dinners are talked of`;
  return 'No change: you live as a man of your rank should';
}

/** What is said of a man of rank who lives meanly; a man who was a slave is not told he lives like one. */
const meanWord = (s: GameState): string => (isFreedman(s) ? 'Men say you made your money and are afraid to be seen with it' : 'Men say you live like a freedman');

/** Months a man must have lived one way before a year's judgement falls on it. */
export const STYLE_YEAR = 9;
/** Counts the months lived in one style: a splendid January is not a splendid year. */
export function styleMonthly(s: GameState): void { s.flags.styleMonths = Math.min(12, (s.flags.styleMonths ?? 11) + 1); }
function styleYearly(s: GameState, lines: string[]): void {
  const r = rankOf(s, player(s));
  const st = styleOf(s);
  const lived = s.flags.styleMonths ?? 12;
  if (r === 0 || st === 'fitting' || !s.player.inRome || player(s).exiled) return; // no one dines at the house of a man who is not in Rome
  if (lived < STYLE_YEAR) { lines.push(`Your household: ${st}, but only for ${lived} month${lived === 1 ? '' : 's'}. Rome judges a man by the year.`); return; }
  const pc = player(s);
  if (st === 'frugal') {
    if (pc.traits.includes('stoic')) lines.push(`Your household: frugal, and men call it old Roman virtue. ${fx.dignitas(s, 1)}.`);
    else if (s.princepsId === s.playerId) lines.push('Your household: frugal. The city tells stories about Caesar\'s table, and thinks no less of him.');
    else lines.push(`Your household: frugal. ${meanWord(s)}. ${fx.dignitas(s, -2 * r)}.`);
  } else lines.push(`Your household: splendid. Your dinners are the talk of Rome. ${fx.dignitas(s, 2 * r)}, ${fx.popularity(s, 2)}.`);
}

// ————— great works —————
const WORK_GLORY: Record<string, number> = { shrine: 0, market: 1, temple: 1, portico: 2, library: 2, baths: 3, basilica: 3, theatre: 3 };
/** Each January your works keep your name before the people, for a generation. */
export function worksGlory(s: GameState): { dig: number; pop: number } {
  const live = (s.player.works ?? []).filter((w) => s.year - w.year < 40);
  return { dig: Math.min(8, live.reduce((a, w) => a + (WORK_GLORY[w.kind] ?? 1), 0)), pop: Math.min(4, live.length) };
}

/** Everything fortune does each January: the household's style and the glory of your works. */
export function fortuneYearly(s: GameState, lines: string[]): void {
  styleYearly(s, lines);
  const g = worksGlory(s);
  if (g.dig > 0) lines.push(`Your works in Rome keep your name before the people. ${fx.dignitas(s, g.dig)}, ${fx.popularity(s, g.pop)}.`);
}

// ————— loans to named senators —————
type Loan = NonNullable<GameState['player']['loans']>[number];
const loans = (s: GameState): Loan[] => s.player.loans ?? [];
export const loanRate = 0.005; // a month: 6% a year
/** What a man of his rank borrows. */
export const loanSize = (s: GameState, p: Person): number => 20_000 + rankOf(s, p) * 15_000;
/** The chance he can pay if you call it in; failing, he is ruined. A sitting magistrate always finds the money. */
export function payChance(s: GameState, p: Person, amount: number): number {
  if (p.hist || realMan(s, p)) return 1; // a man whose years history records was not sold up for a loan
  if (p.currentOffice) return 1;
  const w = s.families[p.familyId]?.wealth ?? 200_000;
  return clamp(0.2 + w / (amount * 20), 0.2, 0.85);
}
export const defaultChance = (s: GameState): number => (s.era === 'republic' ? 0.06 : 0.12);

/** Senators who would take your money: not your kin, not already in your debt, the hardest pressed first. */
export function borrowers(s: GameState): Person[] {
  const owed = new Set(loans(s).map((l) => l.personId));
  return Object.values(s.people)
    .filter((p) => p.alive && p.senator && !p.exiled && p.gender === 'm' && p.id !== s.playerId && p.familyId !== s.playerFamilyId && !owed.has(p.id))
    .sort((a, b) => (s.families[a.familyId]?.wealth ?? 0) - (s.families[b.familyId]?.wealth ?? 0))
    .slice(0, 8);
}

/** Monthly interest: the old loan book and named loans. */
export const loanInterest = (s: GameState): number => firmInterest(s) * ((s.flags.loanBook ?? 0) * 0.004 + loans(s).reduce((a, l) => a + l.amount * loanRate, 0));

/** Interest each month; each January some debtors default (the book) or ask for mercy (named men), and the dead men's heirs settle. */
export function loansMonthly(s: GameState, lines: string[]): number {
  const book = s.flags.loanBook ?? 0;
  if (book > 0 && s.month === 0) {
    const loss = Math.round(book * (s.era === 'republic' ? 0.03 : 0.09));
    s.flags.loanBook = book - loss;
    lines.push(`Some of your debtors default: ${fmtMoney(loss)} denarii written off.`);
  }
  const income = loanInterest(s);
  for (const l of [...loans(s)]) {
    const p = s.people[l.personId];
    if (!p?.alive) {
      const back = Math.round(l.amount * 0.7);
      s.player.money += back;
      s.player.loans = loans(s).filter((x) => x !== l);
      lines.push(`${p ? shortName(p) : 'A debtor'} is dead. His heirs settle his debt to you: ${fmtMoney(back)} denarii of the ${fmtMoney(l.amount)} denarii.`);
      continue;
    }
    if (s.month === 0 && chance(s, defaultChance(s)) && !p.hist && !realMan(s, p) && !s.pending.some((e) => e.eventId === 'debtor_default')) s.pending.push({ eventId: 'debtor_default', ctx: { id: p.id } });
  }
  return income;
}

function lend(s: GameState, p: Person, withFavour: boolean): string {
  const amt = loanSize(s, p);
  (s.player.loans ??= []).push({ personId: p.id, amount: amt, year: s.year });
  if (withFavour) s.player.favours.push({ personId: p.id, dir: 'due', year: s.year, reason: 'a loan you made him on easy terms' });
  addOpinion(p, withFavour ? 4 : 12, 'You lent him money when he needed it');
  strike(s, p, 'raised');
  log(s, `You lend ${shortName(p)} ${fmtMoney(amt)} denarii.`, 'info');
  return fx.join(fx.money(s, -amt), `${shortName(p)} is in your debt: ${player(s).senator ? 'he will vote with you in the Senate' : 'he will speak for your affairs in the Senate'}, and pays 6% a year`, withFavour ? 'and he owes you a favour besides' : `his opinion +12`);
}

/** Call in a loan: he pays (and hates you a little), or he cannot and is ruined. */
export function callLoan(s: GameState, personId: string): string {
  const l = loans(s).find((x) => x.personId === personId);
  const p = s.people[personId];
  if (!l || !p) return 'No such loan.';
  s.player.loans = loans(s).filter((x) => x !== l);
  if (chance(s, payChance(s, p, l.amount))) {
    addOpinion(p, -20, 'You called in his debt');
    return fx.join(`${shortName(p)} sells a farm and pays you to the last as`, fx.money(s, l.amount), 'his opinion −20');
  }
  return ruin(s, p, Math.round(l.amount * 0.5));
}

function ruin(s: GameState, p: Person, recovered: number): string {
  const fam = s.families[p.familyId];
  p.senator = false;
  p.dignitas = Math.round(p.dignitas * 0.5);
  if (fam) { fam.prestige = Math.max(0, fam.prestige - 5); fam.wealth = Math.max(0, fam.wealth - recovered * 2); addRelation(s, fam.id, -25); }
  addOpinion(p, -60, 'You ruined him');
  strike(s, p, 'ruined');
  addStanding(s, 'optimates', -2);
  log(s, `${shortName(p)} cannot pay his debts to you. His property is sold, and ${imperialNames(s) ? 'his name is struck from the roll of the Senate' : 'the censors strike him from the Senate'}.`, 'politics');
  return fx.join(`${shortName(p)} cannot pay. His house on the Palatine is auctioned and ${imperialNames(s) ? 'his name is struck' : 'the censors strike him'} from the roll of the Senate: he is finished`, fx.money(s, recovered), 'his opinion −60', `his house −25`, 'Optimates −2 (men fear a creditor like you)');
}

// ————— estate orders —————
const replantCost = (pr: Property): number => Math.round(PROPERTY_TYPES[pr.type].cost * 0.08);
const slaveCost = (pr: Property): number => Math.round(PROPERTY_TYPES[pr.type].cost * SLAVE_SHARE);

interface Order { value: string; label: string; detail: string; disabled?: string }
function estateOrders(s: GameState): Order[] {
  const out: Order[] = [];
  const seen: Record<string, number> = {};
  for (const pr of s.player.properties) {
    const t = PROPERTY_TYPES[pr.type];
    seen[pr.type] = (seen[pr.type] ?? 0) + 1;
    const nm = `${t.name}${s.player.properties.filter((x) => x.type === pr.type).length > 1 ? ` ${seen[pr.type]}` : ''}`;
    const l = labourOf(pr);
    if (l === 'tenants') out.push({ value: `${pr.id}|labour|slaves`, label: `${nm}: work it with slaves — ${fmtMoney(slaveCost(pr))} denarii to buy them`, detail: `${LABOUR.slaves.desc} Income ×1.15 against tenants' ×0.9; upkeep ×1.3; disaster risk ×1.6 against ×0.7.`, disabled: s.player.money < slaveCost(pr) ? 'Not enough money' : undefined });
    if (l === 'slaves') out.push({ value: `${pr.id}|labour|tenants`, label: `${nm}: sell the slaves and let it to tenants — +${fmtMoney(Math.round(slaveCost(pr) * 0.5))} denarii`, detail: `${LABOUR.tenants.desc} Income ×0.9 against ×1.15, but steadier (swings ×0.6) and disaster risk ×0.7 against ×1.6.` });
    if (canReplant(pr)) {
      const now = cropOf(pr)!;
      for (const c of Object.keys(CROPS) as Crop[]) {
        if (c === now) continue;
        const cr = CROPS[c];
        out.push({ value: `${pr.id}|crop|${c}`, label: `${nm}: turn it over to ${cr.name} — ${fmtMoney(replantCost(pr))} denarii, half income for ${cr.months} months`, detail: `${cr.desc} Income ×${cr.mult} (now ×${CROPS[now].mult}, ${CROPS[now].name})${c !== 'pasture' ? `; today's ${c} price ${price(s, c)}` : ''}.`, disabled: s.player.money < replantCost(pr) ? 'Not enough money' : pr.replantedUntil !== undefined && absMonth(s) < pr.replantedUntil ? 'The new crop is still coming in.' : undefined });
      }
    }
    if (t.risk > 0) {
      out.push(pr.guarded
        ? { value: `${pr.id}|guard|off`, label: `${nm}: dismiss ${GUARD_NAMES[pr.type] ?? 'the guard'} — saves ${fmtMoney(guardCost(pr))}/mo`, detail: 'Its disaster becomes three times as likely again.' }
        : { value: `${pr.id}|guard|on`, label: `${nm}: pay for ${GUARD_NAMES[pr.type] ?? 'a guard'} — ${fmtMoney(guardCost(pr))}/mo`, detail: `Its disaster (now about ${pct(1 - Math.pow(1 - PROPERTY_TYPES[pr.type].risk * 0.6 * (l ? LABOUR[l].risk : 1), 12))} a year) becomes about a third as likely.` });
    }
  }
  return out;
}

function giveOrder(s: GameState, arg: string): string {
  const [id, what, to] = arg.split('|');
  const pr = s.player.properties.find((x) => x.id === id);
  if (!pr) return 'No such property.';
  const t = PROPERTY_TYPES[pr.type];
  if (what === 'labour') {
    if (to === 'slaves') { pr.labour = 'slaves'; return fx.join(`You buy a gang of slaves for your ${t.name.toLowerCase()} and put an overseer over them`, fx.money(s, -slaveCost(pr)), 'income ×1.15, upkeep ×1.3, and they may run'); }
    pr.labour = 'tenants';
    return fx.join(`You sell the slaves and let your ${t.name.toLowerCase()} to free tenants`, fx.money(s, Math.round(slaveCost(pr) * 0.5)), 'steadier rents, ×0.9');
  }
  if (what === 'crop') {
    const c = to as Crop;
    pr.crop = c;
    pr.replantedUntil = absMonth(s) + CROPS[c].months;
    return fx.join(`Your ${t.name.toLowerCase()} is turned over to ${CROPS[c].name}`, fx.money(s, -replantCost(pr)), `half income for ${CROPS[c].months} months, then ×${CROPS[c].mult}`);
  }
  pr.guarded = to === 'on';
  return pr.guarded ? `You pay for ${GUARD_NAMES[pr.type] ?? 'a guard'} at your ${t.name.toLowerCase()}: ${fmtMoney(guardCost(pr))} denarii a month; its disaster is a third as likely.` : `You dismiss the guard at your ${t.name.toLowerCase()}, and save ${fmtMoney(guardCost(pr))} denarii a month.`;
}

ACTIONS.push(
  {
    id: 'household_style', name: 'Set Your Household', category: 'self', ap: 0,
    desc: 'How the house lives: the dinners, the slaves at the door, the silver on the table. Below your rank is cheap and men notice; splendour costs and buys a name. Takes no action.',
    arg: {
      kind: 'route', label: 'How will your house live?',
      options: (s) => (['frugal', 'fitting', 'splendid'] as Style[]).map((st) => ({
        value: st,
        label: `${{ frugal: 'Frugal', fitting: 'As befits your rank', splendid: 'Splendid' }[st]} — ${fmtMoney(styleCost(s, st))}/mo${styleOf(s) === st ? ' (now)' : ''}`,
        detail: `${{ frugal: 'Plain food, few slaves, no silver. A fixed cost.', fitting: 'What a man of your rank is expected to keep. Grows a little with your fortune.', splendid: 'Cooks from Sicily, a hundred slaves, dinners for the whole Senate. Grows with your fortune.' }[st]} ${styleYearlyText(s, st)}.`,
        disabled: styleOf(s) === st ? 'This is how you live now.' : undefined,
      })),
    },
    run: (s, st) => {
      if (st !== styleOf(s)) s.flags.styleMonths = 0;
      s.player.style = st as Style;
      return `Your house will live ${styleName(s)}: about ${fmtMoney(styleCost(s))} denarii a month. ${styleYearlyText(s, st as Style)}.`;
    },
  },
  {
    id: 'lend_to_senator', name: 'Lend to a Senator', category: 'politics',
    desc: 'A named man, a named sum. A debtor votes with his creditor; he pays 6% a year; and if you call the loan in when he cannot pay, he is ruined.',
    visible: (s) => rankOf(s, player(s)) >= 1 || loans(s).length > 0,
    blocked: (s) => (!s.player.inRome ? 'You are away from Rome.' : player(s).exiled ? exileBar(s) : null),
    arg: {
      kind: 'person', label: 'To whom?',
      options: (s) => borrowers(s).map((p) => {
        const amt = loanSize(s, p);
        return { value: p.id, label: `${shortName(p)} — ${fmtMoney(amt)} denarii`, detail: `Opinion of you ${p.opinion}. ${pct(payChance(s, p, amt))} he could pay if you called it in (if not, he is ruined); ${pct(defaultChance(s))} a year he asks for mercy.`, disabled: s.player.money < amt ? 'Not enough money' : undefined };
      }),
    },
    run: (s, id) => lend(s, s.people[id!], false),
  },
  {
    id: 'call_loan', name: 'Call In a Loan', category: 'politics',
    desc: 'Demand your money back from a senator in your debt. He pays and resents it, or he cannot, and is struck from the Senate.',
    visible: (s) => loans(s).length > 0,
    blocked: (s) => (!s.player.inRome ? 'You are away from Rome.' : null),
    arg: {
      kind: 'person', label: 'Whose loan?',
      options: (s) => loans(s).filter((l) => s.people[l.personId]?.alive).map((l) => {
        const p = s.people[l.personId];
        const pc = payChance(s, p, l.amount);
        return { value: p.id, label: `${shortName(p)} — ${fmtMoney(l.amount)} denarii`, detail: `${pct(pc)} he pays it all (opinion −20); ${pct(1 - pc)} he cannot, and is ruined: struck from the Senate, his house your enemy, and you get back half.` };
      }),
    },
    run: (s, id) => callLoan(s, id!),
  },
  {
    id: 'estate_orders', name: 'Run Your Estates', category: 'trade',
    desc: 'Give orders for a property: who works the land, what it grows, and what guards it against fire, flood, frost and runaways.',
    visible: (s) => s.player.properties.length > 0,
    arg: { kind: 'route', label: 'Which order?', options: (s) => estateOrders(s) },
    run: (s, arg) => giveOrder(s, arg!),
  },
);

// ————— events —————
const debtor = (s: GameState, c: Record<string, string | number>) => s.people[String(c.id)];
/** The venture a scene is about. Others may have come home since it was put in the queue, so it is known by what it is and
 * when it is due, and by its place in the list only in a save from before that was kept. */
const ventureAt = (s: GameState, c: Record<string, string | number>) => {
  const vs = s.player.ventures, at = vs?.[Number(c.i)], same = (x?: Venture) => !!x && x.kind === c.what && x.due === c.due;
  return c.what === undefined || same(at) ? at : vs?.find((x) => same(x) && x.stake === c.stake) ?? vs?.find(same);
};
const vName = (s: GameState, c: Record<string, string | number>) => { const x = ventureAt(s, c); return x ? carrier(x) : 'the cargo'; };
const partner = (s: GameState, c: Record<string, string | number>) => ventureAt(s, c)?.partner ?? 'your partner';
const bump = (s: GameState, c: Record<string, string | number>, odds: number, mult = 1, months = 0) => {
  const x = ventureAt(s, c);
  if (!x) return;
  x.odds = clamp(x.odds + odds, 0.05, 0.97);
  x.mult = (x.mult ?? 1) * mult;
  x.due += months;
  if (c.due !== undefined) c.due = x.due; // the letter goes on speaking of the same ship
};
const isKind = (k: string) => (_s: GameState, c: Record<string, string | number>) => c.kind !== k;
const notKind = (k: string) => (_s: GameState, c: Record<string, string | number>) => (c.kind !== k ? 'Not this time.' : null);
const stakeOf = (s: GameState, c: Record<string, string | number>) => ventureAt(s, c)?.stake ?? 0;
const oddsNow = (s: GameState, c: Record<string, string | number>) => pct(ventureAt(s, c)?.odds ?? 0);
/** The foreign people a venture's road crosses (data/trades.ts route), and the toll their men ask: a tenth of the stake. */
const routeOf = (s: GameState, c: Record<string, string | number>) => VENTURES[ventureAt(s, c)?.kind ?? '']?.route;
const tollCost = (s: GameState, c: Record<string, string | number>) => Math.round(stakeOf(s, c) * TOLLS.pay);

/** The brothers Seius are two. */
const pv = (s: GameState, c: Record<string, string | number>, one: string, many: string) => partnerVerb(partner(s, c), one, many);
/** Each sea road: the coast where a gale finds the ship and the port she limps into, and where the pirates lie. */
const SEAS: Record<string, { port: string; coast: string; pirates: string }> = {
  grain_sicily: { port: 'Messana', coast: 'the Lucanian coast', pirates: 'the coast of Sicily' },
  wine_gaul: { port: 'Genua', coast: 'the Ligurian coast', pirates: 'the islands by Massilia' },
  oil_spain: { port: 'Tarraco', coast: 'the Spanish coast', pirates: 'the Balearic Isles' },
  tin_britain: { port: 'Gades', coast: 'the Pillars of Hercules', pirates: 'the Balearic Isles' },
  grain_egypt: { port: 'Rhodes', coast: 'the coast of Lycia', pirates: 'Crete' },
  oil_africa: { port: 'Carales', coast: 'the Sardinian coast', pirates: 'the islands off Lilybaeum' },
  grain_africa: { port: 'Lilybaeum', coast: 'the coast of Sicily', pirates: 'the islands off Lilybaeum' },
  east_luxuries: { port: 'Berenice', coast: 'the Arabian shore', pirates: 'Crete' },
  grain_euxine: { port: 'Sinope', coast: 'the coast of Pontus', pirates: 'the straits' },
};
const seaOf = (s: GameState, c: Record<string, string | number>) => SEAS[ventureAt(s, c)?.kind ?? ''] ?? SEAS.grain_sicily;

const MOMENT_TEXT: Record<string, (s: GameState, c: Record<string, string | number>) => string> = {
  storm: (s, c) => `A letter from ${partner(s, c)}, written at ${seaOf(s, c).port}: ${vName(s, c)} lost a mast in a gale off ${seaOf(s, c).coast} and limped into port. The captain wants to sail on before the season turns; the harbour-master says another storm is coming.`,
  pirates: (s, c) => `Word from ${partner(s, c)}: ${s.year >= -100 ? 'Cilician pirates' : 'pirates'} have been seen off ${seaOf(s, c).pirates}, and ${vName(s, c)} must pass that way. A pirate chief's agent has let it be known, very politely, that ships which pay a "toll" are not troubled.`,
  crash: (s, c) => `${partner(s, c).replace(/^./, (x) => x.toUpperCase())} ${pv(s, c, 'writes', 'write')} that the price has broken: half the merchants of the sea had the same idea, and the market at Ostia is glutted. ${pv(s, c, 'He asks', 'They ask')} what to do with the cargo.`,
  partner: (s, c) => `${partner(s, c).replace(/^./, (x) => x.toUpperCase())} ${pv(s, c, 'writes', 'write')} from the far end of the voyage: the cargo is bought, but a better one is on offer, if you send more money. ${pv(s, c, 'He has', 'They have')} been honest so far. Probably.`,
  bandits: (s, c) => `A runner reaches you from ${partner(s, c)}: the road ahead of ${vName(s, c)} is held by brigands, and the local chief offers an escort, at a price.`,
  quartermaster: (s, c) => `The legion's quartermaster sends back your bills unpaid: the general is short of money and pays his friends first. ${partner(s, c).replace(/^./, (x) => x.toUpperCase())} ${pv(s, c, 'thinks', 'think')} a gift might move your bills to the top of the pile.`,
  tolls: (s, c) => tollText(s, routeOf(s, c), partner(s, c), vName(s, c)),
  revolt: (s, c) => `Bad news from Asia: the cities are refusing the company's collectors, and ${partner(s, c)} ${pv(s, c, 'says', 'say')} the shareholders are meeting to decide whether to send more men or sell out.`,
};

const EV: Record<string, EventDef> = {
  venture_moment: {
    id: 'venture_moment', image: '⚓', title: (s, c) => `${VENTURES[ventureAt(s, c)?.kind ?? 'grain_sicily']?.name ?? 'Your venture'}: News on the Way`,
    valid: (s, c) => !!ventureAt(s, c),
    text: (s, c) => `${MOMENT_TEXT[String(c.kind)]?.(s, c) ?? ''}\n\nAs things stand it is ${oddsNow(s, c)} likely to come home.`,
    options: [
      // the first option of each kind is the safe one (the bots take it)
      { label: 'Wait in port for the weather.', hidden: isKind('storm'), blocked: notKind('storm'), hint: () => '+10% to come home; two months later', effect: (s, c) => { bump(s, c, 0.1, 1, 2); return `${vName(s, c).replace(/^./, (x) => x.toUpperCase())} waits out the storm at ${seaOf(s, c).port}. Safer, and later (+10% to come home).`; } },
      { label: 'Sail on and beat the others to market.', hidden: isKind('storm'), blocked: notKind('storm'), hint: () => '−8% to come home; worth 15% more if it does', effect: (s, c) => { bump(s, c, -0.08, 1.15); return 'The captain puts to sea in a rising wind. If he makes it, he will be first into Ostia (worth 15% more; −8% to come home).'; } },
      { label: 'Pay the toll.', hidden: isKind('pirates'), blocked: (s, c) => notKind('pirates')(s, c) ?? (s.player.money < Math.round(stakeOf(s, c) * 0.15) ? 'Not enough money' : null), hint: (s, c) => `−${fmtMoney(Math.round(stakeOf(s, c) * 0.15))} denarii; +18% to come home`, effect: (s, c) => { const m = fx.money(s, -Math.round(stakeOf(s, c) * 0.15)); bump(s, c, 0.18); return fx.join('You pay the pirates\' agent. It is not the first time a Roman has, and it will not be the last', m, '+18% to come home'); } },
      { label: 'Hire marines and run for it.', hidden: isKind('pirates'), blocked: (s, c) => notKind('pirates')(s, c) ?? (s.player.money < Math.round(stakeOf(s, c) * 0.06) ? 'Not enough money' : null), hint: (s, c) => `−${fmtMoney(Math.round(stakeOf(s, c) * 0.06))} denarii; +6% to come home`, effect: (s, c) => { const m = fx.money(s, -Math.round(stakeOf(s, c) * 0.06)); bump(s, c, 0.06); return fx.join('Twenty hard men with shields come aboard before she sails on', m, '+6% to come home'); } },
      { label: 'Sell now, at a loss.', hidden: isKind('crash'), blocked: notKind('crash'), hint: () => 'Safe: +15% to come home, worth 20% less, home next month', effect: (s, c) => { const x = ventureAt(s, c)!; bump(s, c, 0.15, 0.8); x.due = absMonth(s) + 1; return 'Your partner sells into the glut. Less money, but money (+15% to come home, worth 20% less).'; } },
      { label: 'Store it and wait for the price.', hidden: isKind('crash'), blocked: notKind('crash'), hint: () => 'Four months more; sold at the price then', effect: (s, c) => { bump(s, c, 0, 1, 4); return 'The cargo goes into a warehouse at Ostia to wait for a better price (four months more; it sells at the price then).'; } },
      { label: 'Trust him: send the money.', hidden: isKind('partner'), blocked: (s, c) => notKind('partner')(s, c) ?? (s.player.money < Math.round(stakeOf(s, c) * 0.3) ? 'Not enough money' : null), hint: (s, c) => `−${fmtMoney(Math.round(stakeOf(s, c) * 0.3))} denarii; 75% he is honest and the venture is worth 50% more, 25% he vanishes with it`, effect: (s, c) => { const m = fx.money(s, -Math.round(stakeOf(s, c) * 0.3)); if (chance(s, 0.75)) { bump(s, c, 0, 1.5); return fx.join(`${partner(s, c).replace(/^./, (x) => x.toUpperCase())} ${pv(s, c, 'buys', 'buy')} the better cargo`, m, 'worth 50% more'); } const x = ventureAt(s, c)!; x.odds = 0.05; return fx.join(`You never hear from ${partner(s, c)} again`, m, 'the venture is almost certainly lost (5%)'); } },
      { label: 'Tell him to come home with what he has.', hidden: isKind('partner'), blocked: notKind('partner'), hint: () => 'No change', effect: (s, c) => `${partner(s, c).replace(/^./, (x) => x.toUpperCase())} ${pv(s, c, 'grumbles, and comes home with what he has', 'grumble, and come home with what they have')}.` },
      { label: 'Pay for the escort.', hidden: isKind('bandits'), blocked: (s, c) => notKind('bandits')(s, c) ?? (s.player.money < Math.round(stakeOf(s, c) * 0.1) ? 'Not enough money' : null), hint: (s, c) => `−${fmtMoney(Math.round(stakeOf(s, c) * 0.1))} denarii; +15% to come home`, effect: (s, c) => { const m = fx.money(s, -Math.round(stakeOf(s, c) * 0.1)); bump(s, c, 0.15); return fx.join('The chief\'s horsemen ride with the caravan', m, '+15% to come home'); } },
      { label: 'Go round the long way.', hidden: isKind('bandits'), blocked: notKind('bandits'), hint: () => '+5% to come home; three months later', effect: (s, c) => { bump(s, c, 0.05, 1, 3); return 'The caravan turns back and takes the long road (+5%; three months later).'; } },
      { label: 'Send a gift to the quartermaster.', hidden: isKind('quartermaster'), blocked: (s, c) => notKind('quartermaster')(s, c) ?? (s.player.money < Math.round(stakeOf(s, c) * 0.08) ? 'Not enough money' : null), hint: (s, c) => `−${fmtMoney(Math.round(stakeOf(s, c) * 0.08))} denarii; +12% you are paid; bribery exposure +3`, effect: (s, c) => { const m = fx.money(s, -Math.round(stakeOf(s, c) * 0.08)); bump(s, c, 0.12); s.player.bribeRisk += 3; return fx.join('Your bills move to the top of the pile', m, '+12% you are paid', '(bribery exposure +3)'); } },
      { label: 'Write to the general himself.', hidden: isKind('quartermaster'), blocked: notKind('quartermaster'), hint: (s) => `Your dignitas against his patience: +${Math.round(Math.min(15, player(s).dignitas / 10))}% you are paid`, effect: (s, c) => { const k = Math.min(15, player(s).dignitas / 10) / 100; bump(s, c, k); return `The general's secretary replies that your bills will be honoured (+${Math.round(k * 100)}%).`; } },
      { label: 'Pay what they ask.', hidden: isKind('tolls'), blocked: (s, c) => notKind('tolls')(s, c) ?? (s.player.money < tollCost(s, c) ? 'Not enough money' : null),
        hint: (s, c) => `−${fmtMoney(tollCost(s, c))} denarii; +${Math.round(TOLLS.payOdds * 100)}% to come home`,
        effect: (s, c) => { bump(s, c, TOLLS.payOdds); return fx.join(`${cap(partner(s, c))} ${pv(s, c, 'pays, and gets a receipt in a language he cannot read', 'pay, and get a receipt in a language they cannot read')} (+${Math.round(TOLLS.payOdds * 100)}% to come home)`, fx.money(s, -tollCost(s, c))); } },
      { label: 'Write to their court.', hidden: isKind('tolls'), blocked: notKind('tolls'),
        hint: (s, c) => `${pct(writeOdds(s, routeOf(s, c)))}: the cargo goes on free (+${Math.round(TOLLS.writeWin * 100)}% to come home; ${tollPeople(routeOf(s, c))}' regard for you +${TOLLS.writeRegard}); otherwise it is held ${TOLLS.writeDelay} months more (−${Math.round(-TOLLS.writeLose * 100)}%)`,
        effect: (s, c) => {
          const id = routeOf(s, c);
          if (chance(s, writeOdds(s, id))) { bump(s, c, TOLLS.writeWin); return fx.join(`Your letter, and the name on it, go up the road faster than the cargo came down it, and the toll-men are told to let ${vName(s, c)} pass (+${Math.round(TOLLS.writeWin * 100)}% to come home)`, tollNudge(s, id, 'you', TOLLS.writeRegard)); }
          bump(s, c, TOLLS.writeLose, 1, TOLLS.writeDelay);
          return `No one at their court has heard of you, or no one admits it. The cargo sits where it is while the letters go back and forth (−${Math.round(-TOLLS.writeLose * 100)}%, ${TOLLS.writeDelay} months later).`;
        } },
      { label: 'Have Rome remind them who it is.', hidden: isKind('tolls'), blocked: (s, c) => notKind('tolls')(s, c) ?? (!player(s).senator ? 'Only a senator can have the Senate write' : null),
        hint: (s, c) => `Influence ${TOLLS.senInf < 0 ? '−' : '+'}${Math.abs(TOLLS.senInf)}; +${Math.round(TOLLS.senOdds * 100)}% to come home; ${tollPeople(routeOf(s, c))}' attitude to Rome ${TOLLS.senAtt < 0 ? '−' : '+'}${Math.abs(TOLLS.senAtt)}`,
        effect: (s, c) => { bump(s, c, TOLLS.senOdds); return fx.join('A letter goes out under the seal of a Roman magistrate, and the chains come off at once. Over there they will remember how it was done', fx.influence(s, TOLLS.senInf), `+${Math.round(TOLLS.senOdds * 100)}% to come home`, tollNudge(s, routeOf(s, c), 'attitude', TOLLS.senAtt)); } },
      { label: 'Sell your share at a discount.', hidden: isKind('revolt'), blocked: notKind('revolt'), hint: () => 'Certain: worth 30% less, paid next month', effect: (s, c) => { const x = ventureAt(s, c)!; x.odds = 0.97; x.mult = (x.mult ?? 1) * 0.7; x.due = absMonth(s) + 1; return 'A braver man buys your share at seven-tenths of its value.'; } },
      { label: 'Stay in and send more collectors.', hidden: isKind('revolt'), blocked: notKind('revolt'), hint: () => '−10% to come home; worth 20% more if it does', effect: (s, c) => { bump(s, c, -0.1, 1.2); return 'The company sends more men, and a cohort of hired Thracians (−10%; worth 20% more).'; } },
    ],
  },
  loan_request: {
    id: 'loan_request', image: '🪙', title: (s, c) => `${shortName(debtor(s, c))} Needs Money`,
    weight: (s) => (rankOf(s, player(s)) >= 2 && s.player.inRome && !player(s).exiled && s.player.money > 80_000 && borrowers(s).length > 0 ? 1.5 : 0), cooldown: 30,
    ctx: (s) => { const b = borrowers(s); return b.length ? { id: pick(s, b.slice(0, 4)).id } : undefined; },
    valid: (s, c) => !!debtor(s, c)?.alive,
    text: (s, c) => { const p = debtor(s, c); return `${shortName(p)} comes to your house after dark, alone. He has stood for office twice, given games he could not afford, and the moneylenders of the Forum are at his door. He needs ${fmtMoney(loanSize(s, p))} denarii, and he would be grateful, in the Senate and elsewhere.`; },
    options: [
      { label: 'Lend it, at the usual interest.', blocked: (s, c) => (s.player.money < loanSize(s, debtor(s, c)) ? 'Not enough money' : null), hint: (s, c) => `−${fmtMoney(loanSize(s, debtor(s, c)))} denarii; 6% a year; he votes with you; his opinion +12`, effect: (s, c) => lend(s, debtor(s, c), false) },
      { label: 'Lend it, and name a favour he owes you.', blocked: (s, c) => (s.player.money < loanSize(s, debtor(s, c)) ? 'Not enough money' : null), hint: (s, c) => `−${fmtMoney(loanSize(s, debtor(s, c)))} denarii; 6% a year; he votes with you; a favour due; opinion +4`, effect: (s, c) => lend(s, debtor(s, c), true) },
      { label: 'Refuse him.', hint: () => 'His opinion −8', effect: (s, c) => { addOpinion(debtor(s, c), -8, 'You would not lend him money'); return `${shortName(debtor(s, c))} goes to the Forum moneylenders instead (his opinion −8).`; } },
    ],
  },
  debtor_default: {
    id: 'debtor_default', image: '📜', title: (s, c) => `${shortName(debtor(s, c))} Cannot Pay`,
    valid: (s, c) => !!debtor(s, c)?.alive && loans(s).some((l) => l.personId === c.id),
    text: (s, c) => { const p = debtor(s, c); const l = loans(s).find((x) => x.personId === p.id)!; return `${shortName(p)} owes you ${fmtMoney(l.amount)} denarii, and this January he cannot even pay the interest. He sends a freedman with a letter: a bad harvest, ${p.childrenIds.some((id) => s.people[id]?.alive && s.people[id].gender === 'm' && age(s, s.people[id]) >= 16) ? 'a son' : 'a friend'}'s debts, a ship lost. He asks for time.`; },
    options: [
      { label: 'Give him another year.', hint: () => 'His opinion +5; the loan stands', effect: (s, c) => { addOpinion(debtor(s, c), 5, 'You gave him time to pay'); return `${shortName(debtor(s, c))} thanks you, and means it (opinion +5).`; } },
      { label: 'Forgive the debt.', hint: (s, c) => `You lose ${fmtMoney(loans(s).find((x) => x.personId === c.id)?.amount ?? 0)} denarii; his opinion +25, a favour due, dignitas +3`, effect: (s, c) => { const p = debtor(s, c); s.player.loans = loans(s).filter((x) => x.personId !== p.id); addOpinion(p, 25, 'You forgave him his debt'); s.player.favours.push({ personId: p.id, dir: 'due', year: s.year, reason: 'you forgave his debt' }); return fx.join(`You tear up the bond in front of him. All Rome hears of it`, fx.dignitas(s, 3), 'his opinion +25, and he owes you a favour'); } },
      { label: 'Seize what he has.', hint: (s, c) => { const p = debtor(s, c); const l = loans(s).find((x) => x.personId === p.id); const amt = l?.amount ?? 0; return `${pct(1 - payChance(s, p, l?.amount ?? 1))} he is ruined and struck from the Senate (you get half back: +${fmtMoney(Math.round(amt * 0.5))} denarii; his opinion −60, his house −25, Optimates −2); otherwise he pays in full (+${fmtMoney(amt)} denarii) and hates you (his opinion −20)`; }, effect: (s, c) => callLoan(s, String(c.id)) },
    ],
  },
  grain_famine: {
    id: 'grain_famine', image: '🌾', title: () => 'Bread Is Dear',
    text: (s) => `The price of grain stands at ${price(s, 'grain')}, and rising. Women queue at the bakers before dawn and come away with nothing; there is talk in the Subura of burning the granaries. Your barns${s.player.properties.some((p) => p.type === 'horrea') ? ' and warehouses' : ''} are full: about ${fmtMoney(grainStock(s))} denarii of grain a month in an ordinary year.`,
    options: [
      { label: 'Sell it at a fair price.', hint: (s) => `+${fmtMoney(grainStock(s) * 4)} denarii; popularity +3`, effect: (s) => fx.join('You sell at what grain cost last spring, and the bakers bless you', fx.money(s, grainStock(s) * 4), fx.popularity(s, 3)) },
      { label: 'Hold it back, and sell at the top.', hint: (s) => `+${fmtMoney(Math.round(grainStock(s) * 8 * price(s, 'grain') / 100))} denarii; popularity −10, Populares −4; it is remembered at elections`, effect: (s) => { s.world.plebUnrest = clamp(s.world.plebUnrest + 3, 0, 100); return fx.join('You wait until bread is beyond the poor, and then you sell. A fortune', fx.money(s, Math.round(grainStock(s) * 8 * price(s, 'grain') / 100)), fx.popularity(s, -10), fx.standing(s, 'populares', -4), 'unrest in the city +3'); } },
      { label: 'Give it away to the people.', hint: () => 'No money; popularity +12, dignitas +5, Populares +3; the price eases', effect: (s) => { s.flags.mkt_grain = Math.max(60, price(s, 'grain') - 15); s.world.plebUnrest = clamp(s.world.plebUnrest - 4, 0, 100); return fx.join('Carts of free grain go out from your barns to every quarter of the city. Your name is on every loaf', fx.popularity(s, 12), fx.dignitas(s, 5), fx.standing(s, 'populares', 3), 'grain price −15, unrest −4'); } },
    ],
  },
  bailiff_caught: {
    id: 'bailiff_caught', image: '🧾', title: (s) => `${servant(s, 'vilicus')?.name ?? 'Your Bailiff'} Has Been Stealing`,
    valid: (s, c) => servant(s, 'vilicus')?.id === c.id,
    text: (s, c) => { const who = servant(s, 'vilicus')?.name, sum = fmtMoney(Number(c.sum)); return [
      `Going over the estate accounts with a lamp, you find it: the oil sold twice, the slaves "dead" who are working on a neighbour's farm, the grain that never reached Ostia. Your bailiff ${who} has kept back about ${sum} denarii since he came to you.`,
      `A carter asks your steward for what he is owed for the wine. What wine? It has been going down to the coast at night, two jars at a time. You have the books up from the farm, and there is a hole in them of about ${sum} denarii, and your bailiff ${who} on the edge of it, explaining.`,
      `Your bailiff ${who} has bought his brother a shop. You would have thought nothing of it, if the brother had not come to thank you. You send for the accounts of the farms, and it is about ${sum} denarii, and it is all in one hand.`,
      `There are three hundred and ten sheep in the book. You are at the gate when they come in, with nothing else to do, and you count them: two hundred and sixty. Your bailiff ${who} counts them too, and comes to three hundred and ten. By the evening you have found about ${sum} denarii.`][Number(c.v ?? 0) % 4]; },
    options: [
      { label: 'Make him pay it back, and keep him.', hint: (_s, c) => `+${fmtMoney(Math.round(Number(c.sum) * 0.5))} denarii recovered; his loyalty −10; 60% he goes straight, 40% he steals again`, effect: (s, c) => { const b = servant(s, 'vilicus')!; s.flags.skimmed = 0; if (chance(s, 0.6)) delete b.thief; b.loyalty = clamp(b.loyalty - 10, 0, 100); return fx.join(`${b.name} produces a purse from under a floorboard`, fx.money(s, Math.round(Number(c.sum) * 0.5)), 'he swears it will never happen again'); } },
      { label: 'Sell him to the mines.', hint: (_s, c) => `+${fmtMoney(Math.round(Number(c.sum) * 0.3))} denarii recovered; you lose your bailiff; the household is frightened (loyalty −8)`, effect: (s, c) => { const b = servant(s, 'vilicus')!; s.player.household = (s.player.household ?? []).filter((x) => x !== b); for (const y of s.player.household ?? []) y.loyalty = clamp(y.loyalty - 8, 0, 100); s.flags.skimmed = 0; return fx.join(`${b.name} goes to the silver mines of Spain`, fx.money(s, Math.round(Number(c.sum) * 0.3)), 'household loyalty −8'); } },
    ],
  },
};
Object.assign(EVENTS, EV);
