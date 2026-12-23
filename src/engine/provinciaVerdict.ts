// The province's verdict. A governor's province spoke about him in Rome after he came home, for good or ill. In the
// Republic the cities needed a Roman to speak for them: in 171 BC the Spaniards chose four patrons, Cato among them, to
// plead against their governors before judges the Senate named (Livy 43.2), and in 70 BC the Sicilians brought their
// case against Verres to Cicero, once quaestor in the island (Cicero, Divinatio in Caecilium 2-4). A good governor got
// statues and festivals: Asia kept the Mucia for Q. Mucius Scaevola, its governor in the 90s BC, and even Mithridates
// did not abolish it, while Verres had Syracuse drop the Marcellia for a Verria of his own (Cicero, Verrines 2.2.51-52);
// Cicero in Cilicia allowed the cities "no honours but words: statues, shrines, chariot-groups I forbid" (Letters to
// Atticus 5.21.7). Under the emperors the province spoke through its council (concilium; the koinon in the Greek East),
// which voted thanks or an accusation: Africa accused Marius Priscus (Pliny, Letters 2.11); Bithynia accused Julius
// Bassus and then Varenus Rufus, and split over whether to go on with Varenus' case (4.9, 5.20, 6.13, 7.6, 7.10).
// Augustus forbade honours to a governor until sixty days after he left, because they were being arranged in advance
// (Dio 56.25.6). In AD 62 Claudius Timarchus of Crete boasted that it lay in his power whether the island's proconsuls
// were thanked; Thrasea Paetus moved that councils be forbidden to vote thanks to governors, and in the end they were
// (Tacitus, Annals 15.20-22). On the Thorigny Marble (AD 238) the council of the Gauls moved to accuse the governor
// Claudius Paulinus until one delegate, Sennius Sollemnis, said his city had given him no such mandate but had praised
// the man; the motion fell, and Paulinus later gave him a tribune's post, its pay of 25,000 sesterces in gold, and gifts.
//
// The hook follows a governorship while it lasts (how often he squeezed the province, and what he took) and, a few
// months after it ends, lets the province speak once: thanks, a grandee who sells thanks, or a motion to accuse him.
// The accusation hands off to the extortion trial (events.ts `prosecuted`), or, before there is an extortion court,
// to judges named by the Senate. If the courts have taken him up by another road first, the province says nothing more.
// The judges' sum is taken from what he has: his strongbox, then his estates, sold one by one; never more than that.
import type { GameState, Property } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import * as fx from './effects';
import { fmtMoney, lawEnacted, player, estateValue, sgn, shortName, yearLabel, yearsBetween } from './util';
import { provState } from './provstate';
import { citiesIn } from './provinces';
import { PROPERTY_TYPES, PROVINCES } from '../data/world';

type Ctx = Record<string, string | number>;

/** The envoys come no sooner than this many months after he leaves (Augustus' sixty days, and the sea). */
export const DELAY = 3;
/** A verdict not given within this many months of the end of the governorship is never given. */
export const WINDOW = 36;
export const VERDICT_CHANCE = 0.08;
/** Months between two verdict scenes. */
export const COOLDOWN = 12;
/** The verdict: the province's regard for your house, less this for every time you squeezed it. */
export const SQUEEZE = 8;
export const GOOD = 15;
export const BAD = -15;
/** A bought vote of thanks that becomes known. */
export const LEAK = 0.25;
/** The delegate who takes your gift keeps faith. */
export const GIFT_ODDS = 0.6;
/** Extortion risk added when the province votes to accuse you, and taken away when the motion falls. */
export const MOTION_RISK = 10;
export const DROP_RISK = 10;
/** A post on your staff, with its pay: 25,000 sesterces, what Paulinus paid Sollemnis. */
export const SALARY = 6250;
export const PRESENTS = 1500;
export const RESTITUTION_MIN = 5000;
export const HEARING_DIGNITAS = 8;
/** A promise lapses if you do not govern again within this many years. */
export const OWED_YEARS = 15;

export type Verdict = 'thanks' | 'price' | 'accuse';
export const verdictScore = (s: GameState, prov: string, squeezes: number): number => Math.round(s.provinces?.[prov]?.rep ?? 0) - SQUEEZE * squeezes;
export const verdictOf = (score: number): Verdict => (score >= GOOD ? 'thanks' : score <= BAD ? 'accuse' : 'price');
export const denounceOdds = (s: GameState) => fx.checkChance(s, 'oratory', 8);
export const intrigueOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 8);
/** The delegate believes a great man's promise sooner than a small man's. */
export const promiseOdds = (s: GameState) => clamp(0.3 + player(s).dignitas / 800, 0.3, 0.85);
/** Before there is an extortion court: the chance that the Senate's judges find against you. You plead your own case. */
export const hearingOdds = (s: GameState) => 1 - fx.checkChance(s, 'oratory', 6);
export const courtOpen = (s: GameState) => lawEnacted(s, 'lex_repetundae');
const round500 = (x: number) => Math.round(x / 500) * 500;
const wealth = (prov: string) => PROVINCES[prov]?.wealth ?? 6000;
export const brokerPrice = (prov: string) => Math.max(2000, round500(wealth(prov) * 0.5));
export const giftCost = (prov: string) => Math.max(2000, round500(wealth(prov) * 0.4));
/** What the Senate's judges make him repay: what he took, and never less than this. */
export const restitution = (taken: number) => Math.max(RESTITUTION_MIN, Math.round(taken));
const worthOf = (p: Property) => estateValue(p);
/** How the judges' sum is found. First from his strongbox (less `spent`, what this choice costs him before the vote);
 *  then, if that is short, his estates are sold at what they are worth: the cheapest that covers what is still owed,
 *  else the dearest, and again, so that as few go as will do. What a sale brings over the sum comes back to him; what
 *  all he has cannot cover is written off. Each estate sold takes its dignitas with it, as a sale does. */
export function repaymentOf(s: GameState, owed: number, spent = 0): { cash: number; sold: Property[]; worth: number; unpaid: number; dignitas: number } {
  const cash = Math.min(owed, Math.max(0, s.player.money - spent));
  const left = [...s.player.properties].sort((a, b) => worthOf(a) - worthOf(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const sold: Property[] = [];
  let short = owed - cash, worth = 0;
  while (short > 0 && left.length) {
    const i = left.findIndex((p) => worthOf(p) >= short);
    const [pr] = left.splice(i >= 0 ? i : left.length - 1, 1);
    sold.push(pr); worth += worthOf(pr); short -= worthOf(pr);
  }
  return { cash, sold, worth, unpaid: Math.max(0, short), dignitas: sold.reduce((a, p) => a + (PROPERTY_TYPES[p.type]?.dignitas ?? 0), 0) };
}
const PLURAL: Record<string, string> = { insula: 'insulae', latifundium: 'latifundia', bakery: 'bakeries', horrea: 'warehouses', brickworks: 'brickworks' };
const andList = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');
/** "your farmstead and 2 vineyards" */
function estates(sold: Property[]): string {
  const n: Record<string, number> = {};
  for (const p of sold) n[p.type] = (n[p.type] ?? 0) + 1;
  return andList(Object.entries(n).map(([t, k]) => { const nm = (PROPERTY_TYPES[t]?.name ?? 'estate').toLowerCase(); return k > 1 ? `${k} ${PLURAL[t] ?? `${nm}s`}` : `your ${nm}`; }));
}
/** What the judges' order takes from you, as the hint tells it: the same reckoning the sentence uses. */
function repayHint(s: GameState, owed: number, spent = 0): string {
  const r = repaymentOf(s, owed, spent);
  const dig = `dignitas ${sgn(-(HEARING_DIGNITAS + r.dignitas))}`;
  if (!r.sold.length && !r.unpaid) return `${fmtMoney(owed)} denarii (${dig})`;
  if (!r.sold.length) return r.cash ? `${fmtMoney(owed)} denarii: they take all you have, ${fmtMoney(r.cash)} denarii, and write off the other ${fmtMoney(r.unpaid)} denarii (${dig})` : `${fmtMoney(owed)} denarii, but you have nothing for them to take, and it is written off (${dig})`;
  const from = r.cash ? `${fmtMoney(r.cash)} denarii from your strongbox and ` : '';
  if (r.unpaid) return `${fmtMoney(owed)} denarii: they take all you have, ${from}${estates(r.sold)} (worth ${fmtMoney(r.worth)} denarii), and write off the other ${fmtMoney(r.unpaid)} denarii (${dig})`;
  return `${fmtMoney(owed)} denarii: ${from}the sale of ${estates(r.sold)} (worth ${fmtMoney(r.worth)} denarii${r.worth > owed - r.cash ? '; what is over comes back to you' : ''}) (${dig})`;
}
/** The judges' order carried out: strongbox, then estates, then the rest written off. */
function repay(s: GameState, owed: number): string {
  const r = repaymentOf(s, owed);
  s.player.properties = s.player.properties.filter((p) => !r.sold.includes(p));
  const d = r.worth - (owed - r.unpaid);
  const sale = r.sold.length ? `${upper(estates(r.sold))} ${r.sold.length > 1 ? 'are' : 'is'} sold at auction for ${fmtMoney(r.worth)} denarii to make up the sum${r.unpaid ? '' : r.worth > owed - r.cash ? ', and what is over comes back to you' : ''}` : '';
  const off = !r.unpaid ? '' : r.cash || r.sold.length ? `That is all you have: the other ${fmtMoney(r.unpaid)} denarii are written off` : `You have nothing for them to take, and the ${fmtMoney(r.unpaid)} denarii are written off`;
  return fx.join(sale, off, d ? fx.money(s, d) : '', fx.dignitas(s, -(HEARING_DIGNITAS + r.dignitas)));
}

/** The festival is named for him as the Greeks named theirs: Mucius gave the Mucia, Marcellus the Marcellia, Verres the Verria, Sulla the Sylleia. */
export function festName(name: string): string {
  if (/ius$/.test(name)) return name.slice(0, -2) + 'a';
  if (/(us|es)$/.test(name)) return name.slice(0, -2) + 'ia';
  if (/o$/.test(name)) return name + 'nia';
  if (/a$/.test(name)) return name.slice(0, -1) + 'eia';
  if (/x$/.test(name)) return name.slice(0, -1) + 'cia';
  return name + 'ia';
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const upper = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Names follow the year: the province's council (concilium, or koinon in the Greek East) belongs to the age of the emperors. */
const imperial = (s: GameState) => s.year >= -27;
const afterThrasea = (s: GameState) => s.year >= 62;
const GREEK = new Set(['asia', 'macedonia', 'cilicia', 'syria']);
const provName = (prov: string) => PROVINCES[prov]?.name ?? 'the province';
const councilOf = (prov: string) => (GREEK.has(prov) ? `the koinon of ${provName(prov)}` : `the council of ${provName(prov)}`);
const MORE_CITIES: Record<string, string[]> = {
  syria: ['Antioch', 'Apamea', 'Laodicea'], pannonia: ['Carnuntum', 'Savaria', 'Siscia'],
  britannia: ['Camulodunum', 'Londinium', 'Verulamium'], dacia: ['Sarmizegetusa', 'Apulum', 'Napoca'], moesia: ['Tomi', 'Odessus', 'Naissus'],
};
const citiesOf = (prov: string, year: number) => citiesIn(prov, year) ?? MORE_CITIES[prov] ?? ['the chief city'];
/** A governed province: not a theatre of war, and not Egypt, which had no council and no senator for its governor. */
const judged = (prov: string) => !!PROVINCES[prov] && !PROVINCES[prov].theatre && prov !== 'aegyptus';

const P = (c: Ctx) => String(c.prov);
const C = (c: Ctx) => String(c.city ?? 'the chief city');
const costOf = (c: Ctx, dflt: (prov: string) => number) => Number(c.cost) || dflt(P(c));
const takenOf = (c: Ctx) => Number(c.ext) || 0;
const repOf = (s: GameState, prov: string) => Math.round(s.provinces?.[prov]?.rep ?? 0);
const regardLine = (s: GameState, c: Ctx) => `(Their regard for your house: ${sgn(repOf(s, P(c)))}.)`;

function regard(s: GameState, prov: string, d: number): string {
  const ps = provState(s, prov);
  ps.rep = clamp(ps.rep + d, -100, 100);
  return `regard for you in ${provName(prov)} ${sgn(d)}`;
}
/** Extortion risk moved, saying by how much it really moved (nothing, if it was 0 already and falls). */
function risk(s: GameState, d: number): string {
  const before = s.player.repetundaeRisk;
  s.player.repetundaeRisk = Math.max(0, before + d);
  const got = s.player.repetundaeRisk - before, n = Math.round(Math.abs(got));
  return n ? `extortion risk ${sgn(got < 0 ? -n : n)}` : '';
}
/** What a fallen motion takes off your extortion risk: DROP_RISK, or what there is of it. */
export const dropOf = (s: GameState) => Math.round(Math.min(DROP_RISK, Math.max(0, s.player.repetundaeRisk)));
const dropText = (s: GameState) => (dropOf(s) ? `extortion risk −${dropOf(s)}` : 'your extortion risk is 0 already');

// ————— following the governorship —————
/** A governorship is known by the man, the province and the year he went out (provState.governed). */
const termKey = (s: GameState, prov: string) => { const g = provState(s, prov).governed; return `${s.playerId}|${prov}|${g.length ? g[g.length - 1] : s.year}`; };
const termOf = (due: string) => due.split('|').slice(0, 3).join('|');

function close(s: GameState): void {
  const k = s.sflags.pvTerm;
  if (k && s.sflags.pvDone !== k) { s.sflags.pvDue = `${k}|${s.flags.pvSq ?? 0}|${Math.round(s.flags.pvExt ?? 0)}`; s.flags.pvDueAt = s.stats.monthsPlayed; }
  delete s.sflags.pvTerm; delete s.flags.pvSq; delete s.flags.pvExt;
}
function settle(s: GameState): void {
  if (s.sflags.pvDue) s.sflags.pvDone = termOf(s.sflags.pvDue);
  delete s.sflags.pvDue; delete s.flags.pvDueAt;
}

/** Upkeep, every month: remember the command while it lasts, and when it ends, that the province has yet to speak. */
function watch(s: GameState): void {
  // a dead man's governorship, and his word, are not his heir's
  const his = (k: string) => !s.sflags[k] || s.sflags[k].split('|')[0] === s.playerId;
  if (!his('pvTerm')) { delete s.sflags.pvTerm; delete s.flags.pvSq; delete s.flags.pvExt; }
  if (!his('pvDue')) { delete s.sflags.pvDue; delete s.flags.pvDueAt; }
  if (!his('pvOwed')) delete s.sflags.pvOwed;
  const cmd = s.player.command;
  if (cmd && judged(cmd.province)) {
    const k = termKey(s, cmd.province);
    if (s.sflags.pvTerm && s.sflags.pvTerm !== k) close(s); // a new command straight after the old one
    s.sflags.pvTerm = k;
    s.flags.pvSq = cmd.squeezes ?? 0;
    s.flags.pvExt = cmd.extorted;
  } else if (s.sflags.pvTerm) close(s);
  if (!s.sflags.pvDue) return;
  s.flags.pvDueAt ??= s.stats.monthsPlayed;
  // too long ago, or the courts have taken him up already (the charge at his homecoming, a rival, an enemy house)
  const stale = s.stats.monthsPlayed - (s.flags.pvDueAt ?? s.stats.monthsPlayed) > WINDOW;
  const inCourt = (s.player.trial?.charge === 'repetundae' && s.player.trial.playerRole === 'defendant') || s.pending.some((e) => e.eventId === 'prosecuted' && e.ctx.charge === 'repetundae');
  if (stale || inCourt) settle(s);
}

/** The delegate you promised a post comes for it when you next govern. */
function owedScene(s: GameState): boolean {
  const [, prov, city, yr] = s.sflags.pvOwed.split('|');
  if (yearsBetween(Number(yr), s.year) > OWED_YEARS) { delete s.sflags.pvOwed; return false; }
  const cmd = s.player.command;
  if (!cmd || (cmd.months ?? 0) < 2 || !chance(s, 0.25)) return false;
  delete s.sflags.pvOwed;
  s.pending.push({ eventId: 'pverdict_promise', ctx: { prov, city, at: cmd.province } });
  return true;
}

export function provinciaVerdictMonthly(s: GameState): void {
  if (s.gameOver) return;
  watch(s);
  const pc = player(s);
  if (s.pending.length || pc.exiled) return;
  if (s.sflags.pvOwed && owedScene(s)) return;
  const due = s.sflags.pvDue;
  if (!due || !s.player.inRome || s.player.command || s.player.trial || s.era === 'civil_war' || s.princepsId === s.playerId) return;
  if (s.stats.monthsPlayed - (s.flags.pvDueAt ?? s.stats.monthsPlayed) < DELAY) return;
  if (s.flags.pvAt !== undefined && s.stats.monthsPlayed - s.flags.pvAt < COOLDOWN) return;
  if (!chance(s, VERDICT_CHANCE)) return;
  const [, prov, , sq, ext] = due.split('|');
  const v = verdictOf(verdictScore(s, prov, Number(sq) || 0));
  const city = pick(s, citiesOf(prov, s.year));
  settle(s);
  s.flags.pvAt = s.stats.monthsPlayed;
  if (v === 'thanks') s.pending.push({ eventId: 'pverdict_thanks', ctx: { prov, city } });
  else if (v === 'price') s.pending.push({ eventId: 'pverdict_broker', ctx: { prov, city, cost: brokerPrice(prov) } });
  else s.pending.push({ eventId: 'pverdict_council', ctx: { prov, city, cost: giftCost(prov), ext: Number(ext) || 0 } });
}

// ————— the motion to accuse —————
/** The motion carries and a trial is laid: unless he already faces one (a charge already brought takes the province's evidence). */
const charged = (s: GameState) => courtOpen(s) && !s.player.trial && !s.pending.some((e) => e.eventId === 'prosecuted');
/** `spent`: what the choice costs before the vote (the gift), which the judges then cannot take. */
const carriesHint = (s: GameState, c: Ctx, spent = 0) => (courtOpen(s)
  ? `the motion carries: extortion risk +${MOTION_RISK}${charged(s) ? ', and you are charged with extortion (the trial follows)' : ', but you already face a charge, so theirs waits in Rome until you have answered it'}`
  : `the motion carries and the Senate names judges: ${pct(hearingOdds(s))} they order you to repay ${repayHint(s, restitution(takenOf(c)), spent)}; otherwise they clear you`);

function carries(s: GameState, c: Ctx, how: string): string {
  if (courtOpen(s)) {
    const now = charged(s);
    const r = risk(s, MOTION_RISK);
    if (!now) return fx.join(how, 'The province\'s witnesses and accounts go to Rome, to wait there until you have answered the charge you already face.', r);
    s.pending.push({ eventId: 'prosecuted', ctx: { charge: 'repetundae' } });
    return fx.join(how, imperial(s) ? 'The council votes to send envoys to accuse you before the Senate.' : 'The envoys find a young advocate in Rome who wants a name.', r, 'You are to be charged with extortion.');
  }
  if (fx.roll(s, hearingOdds(s))) return fx.join(how, 'The Senate names judges to hear the envoys. They find against you, and order you to repay what was taken.', repay(s, restitution(takenOf(c))));
  return fx.join(how, 'The Senate names judges to hear the envoys. Your answer satisfies them, and they clear you.');
}
function falls(s: GameState, how: string): string {
  return fx.join(how, imperial(s) ? 'The motion falls, and the council turns to the price of its games.' : 'The envoys quarrel among themselves, and go home with nothing done.', risk(s, -DROP_RISK));
}

const EV: Record<string, EventDef> = {
  pverdict_thanks: {
    id: 'pverdict_thanks', image: '🏛', title: (s, c) => (!imperial(s) ? `The Thanks of ${provName(P(c))}` : afterThrasea(s) ? `A Statue from ${councilOf(P(c))}` : `${upper(councilOf(P(c)))} Gives Thanks`),
    valid: (s) => !player(s).exiled,
    text: (s, c) => {
      if (!imperial(s)) {
        const pc = player(s);
        const mucia = s.year > -90 ? ', as Asia keeps the Mucia for Scaevola' : '';
        return `The envoys of the cities of ${provName(P(c))} have come to Rome, and the first door they knock at is yours. Their decree thanks you for your justice, puts up your statue in bronze in the market-place of ${C(c)}, and founds a festival in your name, the ${festName(pc.cognomen || pc.nomen)}, to be held every year with a procession and games${mucia}. They mean to read it in the Senate, if you will allow it.\n\nA festival in a living man's name is an honour for gods and kings, and some in the Curia will say so. ${regardLine(s, c)}`;
      }
      if (afterThrasea(s)) return `Since the Senate's decree on Thrasea's motion, no province may send envoys to thank its governor before the Senate. But ${councilOf(P(c))} has voted, as it still may, that your statue stand in ${C(c)} with your justice cut into its base, and two of its members have come to Rome to tell you so, with the sculptor's drawings. ${regardLine(s, c)}`;
      return `${upper(councilOf(P(c)))} has met for its yearly session and voted that envoys go to Rome to thank you before the Senate for your government, and that your statue stand in ${C(c)} with your justice cut into its base. Two of its members are in your atrium with the decree and the sculptor's drawings. ${regardLine(s, c)}`;
    },
    options: [
      { label: 'Accept every honour they offer.',
        labelFn: (s) => (imperial(s) ? 'Accept the statue and their thanks.' : 'Accept it all: the thanks, the statue and the festival.'),
        hint: (s) => (imperial(s) ? 'Dignitas +5, clients +4' : 'Dignitas +6, popularity +2, clients +5; the Optimates −2 (a festival is a king\'s honour)'),
        effect: (s, c) => {
          const pc = player(s);
          if (imperial(s)) {
            s.player.houseHistory.push(`${yearLabel(s.year)}: ${councilOf(P(c))} set up a statue of ${shortName(pc)} in ${C(c)}.`);
            return fx.join(`The statue goes up in ${C(c)} within the year, a little larger than life, with a decree on its base that calls you just.`, fx.dignitas(s, 5), fx.clients(s, 4));
          }
          const fest = festName(pc.cognomen || pc.nomen);
          s.player.houseHistory.push(`${yearLabel(s.year)}: the cities of ${provName(P(c))} founded the ${fest}, a festival in honour of ${shortName(pc)}.`);
          return fx.join(`The decree is read in the Senate. In ${C(c)} they will hold the ${fest} every year, with a procession, a sacrifice and games, long after you are dead.`, fx.dignitas(s, 6), fx.popularity(s, 2), fx.clients(s, 5), fx.standing(s, 'optimates', -2));
        } },
      { label: 'Accept their thanks, and decline the rest.',
        labelFn: (s) => (imperial(s) ? 'Accept their thanks, but ask that no statue be raised.' : 'Accept the thanks and the statue, but not the festival.'),
        hint: (s) => (imperial(s) ? 'Dignitas +3, clients +3; the Optimates +2' : 'Dignitas +4, clients +3; the Optimates +2'),
        effect: (s) => (imperial(s)
          ? fx.join('You tell them what Cicero told the cities of Cilicia: honours of words, and no statues. They cut your words on a tablet in their council-house instead.', fx.dignitas(s, 3), fx.clients(s, 3), fx.standing(s, 'optimates', 2))
          : fx.join('Festivals are for the gods, you tell them, and the Curia hears that you said so. The envoys look relieved: festivals are expensive.', fx.dignitas(s, 4), fx.clients(s, 3), fx.standing(s, 'optimates', 2))) },
      { label: 'Ask them to spend the money on their aqueduct instead.',
        labelFn: (_s, c) => `Ask them to spend the money on an aqueduct for ${C(c)} instead.`,
        hint: (_s, c) => `Dignitas +2; regard for you in ${provName(P(c))} +5, its prosperity +3`,
        effect: (s, c) => {
          const ps = provState(s, P(c));
          ps.prosperity = clamp(ps.prosperity + 3, 0, 100);
          return fx.join(`The envoys go home with a better use for their silver than your face in bronze. ${upper(C(c))} drinks your health in clean water for a century.`, fx.dignitas(s, 2), regard(s, P(c), 5), `prosperity in ${provName(P(c))} +3`);
        } },
    ],
  },
  pverdict_broker: {
    id: 'pverdict_broker', image: '💰', title: () => 'A Price for Praise',
    valid: (s) => !player(s).exiled,
    text: (s, c) => {
      const price = fmtMoney(costOf(c, brokerPrice));
      if (!imperial(s)) return `The richest man in ${provName(P(c))} has called on you, a man of ${C(c)} with a gold ring on every finger and half the cities of the province in his debt. Over the wine he lets you understand that the cities are of two minds about your government, and that a decree of praise for the Senate could be arranged. The envoys' journey must be paid for, and certain councillors have debts. ${price} denarii, he thinks, would see to it. ${regardLine(s, c)}`;
      if (afterThrasea(s)) return `The richest man in ${provName(P(c))}, a man of ${C(c)} who lends money to whole cities, has come to call. Over the wine he says, smiling, that it still lies in his power how ${councilOf(P(c))} remembers its governors. The Senate has forbidden votes of thanks since Thrasea's motion, but a statue with a decree of praise on its base can be arranged, and men in Rome read such things. ${price} denarii would arrange it. ${regardLine(s, c)}`;
      return `The richest man in ${provName(P(c))}, a man of ${C(c)} who lends money to whole cities, has come to call. Over the wine he says, smiling, what everyone in the province knows: it lies in his power whether ${councilOf(P(c))} thanks its governors before the Senate. Yours has not been decided. ${price} denarii would decide it. ${regardLine(s, c)}`;
    },
    options: [
      { label: 'Pay him.', labelFn: (_s, c) => `Pay him ${fmtMoney(costOf(c, brokerPrice))} denarii.`,
        hint: (_s, c) => `−${fmtMoney(costOf(c, brokerPrice))} denarii: the decree of praise reaches Rome (dignitas +4); but ${pct(LEAK)} the bargain gets out (dignitas −4 instead)`,
        blocked: (s, c) => (s.player.money < costOf(c, brokerPrice) ? `You need ${fmtMoney(costOf(c, brokerPrice))} denarii` : null),
        effect: (s, c) => {
          const m = fx.money(s, -costOf(c, brokerPrice));
          if (fx.roll(s, LEAK)) return fx.join('Within the month the whole Forum knows the price of your praise, to the denarius.', m, fx.dignitas(s, -4));
          return fx.join(`A decree of ${imperial(s) ? councilOf(P(c)) : `the cities of ${provName(P(c))}`} in praise of your government is read in Rome. Nobody asks what it cost.`, m, fx.dignitas(s, 4));
        } },
      { label: 'Denounce him in the Senate.',
        labelFn: (s) => (imperial(s) && afterThrasea(s) ? 'Denounce him in the Senate, as Thrasea did.' : 'Denounce him in the Senate.'),
        hint: (s, c) => `Oratory check ${pct(denounceOdds(s))}: the Senate bars him from the council and the cities are rid of him (dignitas +6, the Optimates +3, regard for you in ${provName(P(c))} +5); otherwise his friends laugh it off (influence −3, stress +4)`,
        blocked: (s) => (player(s).senator ? null : 'Only a senator can speak in the Senate'),
        effect: (s, c) => (fx.roll(s, denounceOdds(s))
          ? fx.join('You tell the House that a provincial who can sell its gratitude has made the Senate\'s governors his clients. The benches agree, loudly. He is sent home and barred from the council, and the lesser men of the province, whom he bullied, are glad of it.', fx.dignitas(s, 6), fx.standing(s, 'optimates', 3), regard(s, P(c), 5))
          : fx.join('He has dined half the benches. They hear you out, smile, and move to other business.', fx.influence(s, -3), fx.stress(s, 4))) },
      { label: 'Refuse him.', hint: (_s, c) => `Regard for you in ${provName(P(c))} −3: he will speak against you in the council`,
        effect: (s, c) => fx.join(`He finishes his wine and goes, still smiling. Nobody will praise your name in ${provName(P(c))} this year.`, regard(s, P(c), -3)) },
    ],
  },
  pverdict_council: {
    id: 'pverdict_council', image: '⚖', title: (s, c) => (imperial(s) ? `${upper(councilOf(P(c)))} Debates Your Trial` : `Envoys from ${provName(P(c))}`),
    valid: (s) => !player(s).exiled && !(s.player.trial?.charge === 'repetundae'),
    text: (s, c) => (imperial(s)
      ? `Word comes from ${provName(P(c))}: at its yearly session ${councilOf(P(c))} has heard a motion to accuse you of extortion before the Senate. The men who moved it are the ones you squeezed hardest, and they talk as if the whole province stood behind them. One delegate holds out, the man from ${C(c)}: his city, he says, gave him no mandate to accuse you. If he holds, the motion falls; if they talk him round, the council's envoys will be in Rome by summer. ${regardLine(s, c)}`
      : `Envoys from the cities of ${provName(P(c))} are in Rome, looking for a patron to bring their complaint against you ${courtOpen(s) ? 'before the extortion court' : 'before the Senate'}. They are not of one mind. The envoy of ${C(c)} says his city sent him to complain of the tax-farmers, not of you, and while he says so the others hesitate. If he holds to it, the complaint dies in the inns by the Forum. ${regardLine(s, c)}`),
    options: [
      { label: 'Send him a gift.', labelFn: (_s, c) => `Send him a gift (${fmtMoney(costOf(c, giftCost))} denarii).`,
        hint: (s, c) => `−${fmtMoney(costOf(c, giftCost))} denarii; ${pct(GIFT_ODDS)} he holds and the motion falls (${dropText(s)}); otherwise he shows your gift to the others, and ${carriesHint(s, c, costOf(c, giftCost))}`,
        blocked: (s, c) => (s.player.money < costOf(c, giftCost) ? `You need ${fmtMoney(costOf(c, giftCost))} denarii` : null),
        effect: (s, c) => {
          const m = fx.money(s, -costOf(c, giftCost));
          return fx.roll(s, GIFT_ODDS) ? falls(s, fx.join(`Your gift goes by a freedman, with a warm letter. ${C(c)}'s man holds to what he said.`, m)) : carries(s, c, fx.join('He reads your letter aloud to the others, and holds up the silver.', m));
        } },
      { label: 'Work on the other delegates through your friends.',
        hint: (s, c) => `Intrigue check ${pct(intrigueOdds(s))}: the motion falls (${dropText(s)}); otherwise ${carriesHint(s, c)}`,
        effect: (s, c) => (fx.roll(s, intrigueOdds(s))
          ? falls(s, 'Your friends write to their friends in the province: a debt remembered here, a lawsuit there.')
          : carries(s, c, 'Your friends write, but the men you squeezed write faster.')) },
      { label: 'Promise him a post on your staff, with its pay, when next you govern.',
        hint: (s, c) => `${pct(promiseOdds(s))} he takes your word (it rises with your dignitas): the motion falls (${dropText(s)}), and he will come for the post when you next govern (${fmtMoney(SALARY)} denarii of pay); otherwise ${carriesHint(s, c)}`,
        effect: (s, c) => {
          if (!fx.roll(s, promiseOdds(s))) return carries(s, c, 'He has heard Roman promises before.');
          s.sflags.pvOwed = `${s.playerId}|${P(c)}|${C(c)}|${s.year}`;
          return falls(s, `${upper(C(c))}'s man keeps your letter in a safe place.`);
        } },
      { label: 'Let them vote, and answer for your government.',
        hint: (s, c) => upper(carriesHint(s, c)),
        effect: (s, c) => carries(s, c, 'You send no letters. Let them say what they like.') },
    ],
  },
  pverdict_promise: {
    id: 'pverdict_promise', image: '📜', title: (_s, c) => `The Man from ${C(c)}`,
    valid: (s) => !!s.player.command,
    text: (s, c) => `A provincial is waiting at your headquarters in ${provName(String(c.at))}, with a letter in your own hand: the delegate from ${C(c)} in ${provName(P(c))}, who stood alone against ${imperial(s) ? 'the council when it' : 'the other envoys when they'} would have accused you. You promised him a post on your staff, with its pay, when next you governed. You govern now, and he has come a long way.`,
    options: [
      { label: 'Keep your word: the post, and its pay in gold.', hint: () => `−${fmtMoney(SALARY)} denarii; dignitas +3, clients +2: a man who keeps faith`,
        blocked: (s) => (s.player.money < SALARY ? `You need ${fmtMoney(SALARY)} denarii` : null),
        effect: (s) => fx.join('He takes his place among your staff, and his pay in gold. One day he will have your letter cut in marble at home, word for word.', fx.money(s, -SALARY), fx.dignitas(s, 3), fx.clients(s, 2)) },
      { label: 'Send him home with presents instead.', hint: () => `−${fmtMoney(PRESENTS)} denarii; clients +1`,
        blocked: (s) => (s.player.money < PRESENTS ? `You need ${fmtMoney(PRESENTS)} denarii` : null),
        effect: (s) => fx.join('A cloak of Canusian wool, a brooch set with gems and a sealskin: fine presents, and not what you promised. He thanks you carefully.', fx.money(s, -PRESENTS), fx.clients(s, 1)) },
      { label: 'Say you remember no such promise.', hint: (_s, c) => `Dignitas −4; regard for you in ${provName(P(c))} −10`,
        effect: (s, c) => fx.join('He goes home with your letter, and every city in the province hears what a Roman\'s word is worth.', fx.dignitas(s, -4), regard(s, P(c), -10)) },
    ],
  },
};
Object.assign(EVENTS, EV);
