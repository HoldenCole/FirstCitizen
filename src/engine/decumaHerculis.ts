// The tenth for Hercules. At the Ara Maxima, the Greatest Altar in the cattle market below the Palatine, where the story
// went that Hercules himself had offered up a tenth of the cattle he drove home from Spain, rich Romans gave the god a
// tenth of their fortune and feasted the people with it (Plutarch, Roman Questions 18). Sulla gave Hercules a tenth of
// all he owned and fed the people for days, with so much made ready that a great deal of it was thrown into the river
// every day, and wine forty years old and more was drunk (Plutarch, Sulla 35.1); Crassus, consul in 70 BC, sacrificed a
// tenth to Hercules, feasted the people at ten thousand tables and gave every citizen three months' grain, and was still
// worth 7,100 talents when he left for Parthia (Plutarch, Crassus 2.2, 12.2). The rite was Greek, and the sacrificer
// went bare-headed (Macrobius, Saturnalia 3.6). The god was said to remember: the Potitii, whose family had kept his
// altar, let the censor Appius Claudius persuade them in 312 BC to teach the rite to public slaves, and within the year
// all thirty grown men of the family were dead, and the name with them; some years later Appius went blind (Livy
// 9.29.9-11).
// A candidate had to be careful. In 63 BC the Senate ruled that men paid to meet a candidate, hired followers, seats at
// the gladiators given out tribe by tribe and dinners for the people at large broke the Calpurnian law on bribery; Cato,
// prosecuting the consul-elect Murena with the man Murena had beaten, Servius Sulpicius, made Murena's feasts part of the
// charge, and Hortensius, Crassus and Cicero spoke for him and won (Cicero, For Murena 67, 72-77). The opposite fault cost
// as much: at the funeral feast for Scipio Aemilianus in 129 BC his nephew Q. Aelius Tubero, a Stoic, spread Punic
// couches with goatskins and set out Samian earthenware, as if Diogenes the Cynic had died and not Africanus, and the
// people voted him down when he stood for the praetorship: the Roman people, said Cicero, hate private luxury and love
// public magnificence (For Murena 75-76).
// Theodosius' law of February 391 forbade sacrifice and the temples at Rome (Codex Theodosianus 16.10.10): after it there
// is no tithe for Hercules. A Christian gives to the poor through his bishop instead, as the Church of Rome had fed its
// widows and its poor since the first days, more than fifteen hundred of them in 251 (Eusebius, Church History 6.43.11;
// Acts 4.34-35; Matthew 6.3; Luke 12.16-21).
//
// A windfall is noticed by comparing what the man is worth (money, land, cargoes at sea, a business's capital and what
// is lent out, less what he owes) from one month to the next: a rise of at least WINDFALL_MIN and a tenth of what he was
// worth, in a month without a wedding (a dowry is his wife's) — so a farm sold at its value, a cargo home at cost or a
// loan repaid is no windfall, and money borrowed is none either. It waits up to STALE months for him to be in Rome.
//
// What it keeps: sflags.decumaBook (the last reckoning, as JSON) and sflags.decumaWho (whose reckoning it is);
// flags.decumaGain, decumaGainAt and decumaSrc (the windfall waiting), decumaAt (the last scene), decumaKept (tithes
// kept back since the last one given: Hercules remembers), decumaTaint and decumaTaintBy (a feast near an election that
// the man you beat takes to court if you win), and decumaOp, decumaAlmsOp, decumaChargeOp (the openings last used).
// The man's own keys (all but the three openings) are dropped by this module when his heir takes over (decumaWho).
import { pollYear, toPolls } from './romanYear';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick } from './rng';
import * as fx from './effects';
import { absMonth, scheduleTrial, trialIs, trialWhen, canBeTried } from './courts';
import { eligibility } from './elections';
import { addYears, age, fmtMoney, lawEnacted, netWorth, player, shortName } from './util';
import { isWard, TOGA_AGE } from './childState';
import { isChristian, rel } from './religionState';
import { christianStatus } from './faithState';
import { pietas } from './religion';
import { favour, merit, meritGain } from './faith';
import { enemyOf } from './rivalState';
import { ELECTION_MONTH, OFFICES, officeship } from '../data/offices';
import { CALLINGS } from '../data/trades';

type Ctx = Record<string, string | number>;

// ————— the reckoning —————
/** A windfall is at least this, and at least WINDFALL_SHARE of what the man was worth before it. */
export const WINDFALL_MIN = 20_000;
export const WINDFALL_SHARE = 0.1;
/** The small loan of the random event (events.ts): 20,000 out, repaid with interest (turn.ts). */
const SMALL_LOAN = 20_000;
/** What a man is worth for the reckoning: money, land and cargoes (util.netWorth), his business's capital and what is
 *  lent out, less what he owes (netWorth has taken the debts off already). Money moved between these is no windfall. */
export function reckoning(s: GameState): number {
  return Math.round(holdings(s) - owed(s));
}
const owed = (s: GameState): number => (s.player.debts ?? []).reduce((a, d) => a + d.amount, 0);
/** All he holds, whoever's money it was. */
function holdings(s: GameState): number {
  let w = netWorth(s) + owed(s);
  const c = s.player.calling ? CALLINGS[s.player.calling.id] : undefined;
  w += c?.capital ?? 0;
  w += s.flags.loanBook ?? 0;
  for (const l of s.player.loans ?? []) w += l.amount;
  for (const k of Object.keys(s.flags)) if (k.startsWith('loan_')) w += SMALL_LOAN;
  return w;
}
/** The rise that counts as a windfall for a man who was worth `was`: it grows with his wealth. */
export const windfallBar = (was: number) => Math.max(WINDFALL_MIN, Math.round(WINDFALL_SHARE * Math.max(0, was)));

/** Where it came from, for the scene: 0 fortune (a legacy, a contract), 1 a war's plunder, 2 a sale, 3 a venture. */
export const SOURCES = ['fortune', 'spoils', 'sale', 'venture'] as const;
/** `h`: what he held, debts and all (absent in books kept before it was written down). */
interface Book { w: number; h?: number; at: number; b: number; p: number; v: number }
const readBook = (s: GameState): Book | undefined => { try { return s.sflags.decumaBook ? JSON.parse(s.sflags.decumaBook) as Book : undefined; } catch { return undefined; } };
const bookNow = (s: GameState): Book => ({ w: reckoning(s), h: Math.round(holdings(s)), at: absMonth(s), b: s.stats.battlesWon, p: s.player.properties.length, v: (s.player.ventures ?? []).length });
/** A wedding since the last reckoning (family.marry stamps the bride's flag with the month): the dowry is not a windfall. */
const wedSince = (s: GameState, at: number) => Object.entries(s.flags).some(([k, v]) => k.startsWith('wed_') && v >= at);

// ————— the scene —————
/** Months a windfall waits for the scene, months between scenes, and the chance in a month once both allow it. */
export const STALE = 24;
export const COOLDOWN = 12;
export const SCENE_CHANCE = 0.35;
/** The first year with no tithe: Theodosius forbids sacrifice at Rome (February 391). */
export const ARA_UNTIL = 391;
/** A Christian gives through his bishop from this year (there are bishops with lists of widows and poor). */
export const ALMS_FROM = 100;
/** In Constantine's city, if he took a house there (constantinopolis.ts): the Greatest Altar is in Rome. */
const inNewRome = (s: GameState) => s.sflags.novaRoma === 'went' && s.year >= 330;

const gainOf = (c: Ctx) => Math.max(0, Math.round(Number(c.gain) || 0));
const round100 = (n: number) => Math.round(n / 100) * 100;
/** The god's tenth of the windfall (in round hundreds). */
export const tenthOf = (c: Ctx) => round100(gainOf(c) / 10);
/** The feast: the god's tenth, and as much again for the tables and the grain. */
export const feastCost = (c: Ctx) => tenthOf(c) * 2;
/** The quiet tithe at the altar: the tenth, and no feast. */
export const quietCost = (c: Ctx) => tenthOf(c);
/** The mean feast: a third of the tenth, on goatskins and earthenware. */
export const meanCost = (c: Ctx) => round100(tenthOf(c) / 3);
/** What the feast does for your name: more for a bigger feast (3 to 12). */
export const feastPop = (c: Ctx) => clamp(Math.round(3 + 2 * Math.log10(Math.max(1, feastCost(c) / 1000))), 3, 12);
export const FEAST_PIETAS = 8;
export const QUIET_PIETAS = 6;
export const QUIET_POP = 1;
export const MEAN_PIETAS = 2;
export const MEAN_POP = 4;
/** A candidate's mean table is remembered at the polls, as Tubero's was. */
export const MEAN_POP_NEAR = 8;
export const KEEP_PIETAS = 6;
/** Hercules remembers: each tithe kept back since the last one given adds KEEP_PIETAS more, up to three times over. */
export const KEEP_MAX = 2;
export const PIOUS_STRESS = 4;
export const keepLoss = (s: GameState) => KEEP_PIETAS * (1 + Math.min(KEEP_MAX, s.flags.decumaKept ?? 0));
const nextKeepLoss = (s: GameState) => KEEP_PIETAS * (1 + Math.min(KEEP_MAX, (s.flags.decumaKept ?? 0) + 1));
const pious = (s: GameState) => player(s).traits.includes('pious');
/** The Church: what a tenth given through the bishop, or given in secret, does. */
export const ALMS_MERIT = 3;
export const ALMS_FAVOUR = 6;
export const ALMS_POP = 1;
export const SECRET_MERIT = 6;

// ————— the law on bribery —————
/** The Senate's ruling under the Calpurnian law (63 BC) until the people stop electing (AD 14). */
export const LAW_FROM = -63;
export const POPULAR_UNTIL = 14;
const CURSUS = ['quaestor', 'tribune_plebs', 'aedile', 'praetor', 'consul'];
/** A candidate this year (the vote still to come) or next (the next step of his career is open to him next year). */
export function nearElection(s: GameState): boolean {
  if (s.year >= POPULAR_UNTIL) return false;
  if (s.player.candidacy?.year === pollYear(s)) return true;
  const pc = player(s), next = addYears(s.year, 1);
  return CURSUS.some((o) => eligibility(s, pc, o, next).ok);
}
/** The feast can be taken to court: the ruling stands, and he is near an election. */
export const chargeOpen = (s: GameState) => s.year >= LAW_FROM && nearElection(s);
/** The odds that a beaten rival makes the feast a charge of bribery if you win: higher under a hard law on bribery. */
export const CHARGE_ODDS = 0.25;
export const CHARGE_ODDS_LAW = 0.4;
export const chargeOdds = (s: GameState) => (lawEnacted(s, 'lex_ambitus') ? CHARGE_ODDS_LAW : CHARGE_ODDS);
/** The case: everyone saw the tables. */
export const CHARGE_STRENGTH = 55;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const signed = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
/** What pietas(s, d) will change, exactly (it is held between 0 and 100). */
export const pietasGain = (s: GameState, d: number) => { const p = rel(s).pietas; return Math.round(clamp(p + d, 0, 100) - p); };
/** What favour(s, d) will change, exactly (nothing before AD 33; held between -100 and 100). */
export const favourGain = (s: GameState, d: number) => { if (s.year < 33) return 0; const f = rel(s).favour ?? 0; return Math.round(clamp(f + d, -100, 100) - f); };
const piet = (s: GameState, d: number) => `pietas ${signed(pietasGain(s, d))}`;

// ————— the month —————
const MAN_FLAGS = ['decumaGain', 'decumaGainAt', 'decumaSrc', 'decumaAt', 'decumaKept', 'decumaTaint', 'decumaTaintBy'];
const disarm = (s: GameState) => { delete s.flags.decumaTaint; delete s.flags.decumaTaintBy; };
const dropGain = (s: GameState) => { delete s.flags.decumaGain; delete s.flags.decumaGainAt; delete s.flags.decumaSrc; };

export function decumaHerculisMonthly(s: GameState): void {
  if (s.gameOver) return;
  // a new head of the house: his father's windfall, debts to the god and feasts are not his; his reckoning starts now
  if (s.sflags.decumaWho !== s.playerId) {
    for (const k of MAN_FLAGS) delete s.flags[k];
    delete s.sflags.decumaBook;
    s.sflags.decumaWho = s.playerId;
  }
  noticeWindfall(s);
  const pc = player(s);
  if (s.pending.length || pc.exiled) return;
  if (chargeDue(s)) return;
  offerTithe(s, pc);
}

/** Compare this month's reckoning with the last, and keep a windfall waiting for the scene. */
function noticeWindfall(s: GameState): void {
  const prev = readBook(s);
  const now = bookNow(s);
  s.sflags.decumaBook = JSON.stringify(now);
  if (!prev || isWard(s) || wedSince(s, prev.at)) return;
  // a loan raises what he holds and not what he is worth, and a debt forgiven the other way about: neither is Hercules' gift
  const rise = Math.min(now.w - prev.w, (now.h ?? 0) - (prev.h ?? -Infinity));
  if (rise < windfallBar(prev.w)) return;
  s.flags.decumaGain = (s.flags.decumaGain ?? 0) + rise;
  s.flags.decumaGainAt = s.stats.monthsPlayed;
  s.flags.decumaSrc = now.b > prev.b ? 1 : now.v < prev.v ? 3 : now.p < prev.p ? 2 : 0;
}

function offerTithe(s: GameState, pc: Person): void {
  const gain = s.flags.decumaGain ?? 0;
  if (!gain) return;
  if (s.stats.monthsPlayed - (s.flags.decumaGainAt ?? -1e9) > STALE) { dropGain(s); return; }
  const christian = isChristian(s);
  // the altar is shut, or a sea away; a Christian before there are bishops' lists to give through
  if ((!christian && (s.year >= ARA_UNTIL || inNewRome(s))) || (christian && s.year < ALMS_FROM)) { dropGain(s); return; }
  if (!s.player.inRome || isWard(s) || age(s, pc) < TOGA_AGE || s.player.soldier || s.player.command) return;
  if (s.flags.decumaAt !== undefined && s.stats.monthsPlayed - s.flags.decumaAt < COOLDOWN) return;
  if (!chance(s, SCENE_CHANCE)) return;
  const ctx: Ctx = { gain, src: s.flags.decumaSrc ?? 0, who: steward(s) };
  const list = christian ? ALMS_OPENINGS : OPENINGS;
  const key = christian ? 'decumaAlmsOp' : 'decumaOp';
  const op = chooseOpening(s, list, ctx, s.flags[key]);
  s.flags[key] = op;
  s.flags.decumaAt = s.stats.monthsPlayed;
  dropGain(s);
  s.pending.push({ eventId: christian ? 'decuma_alms' : 'decuma_offer', ctx: { ...ctx, op } });
}

/** The man who keeps your accounts, if the household has one (his name is kept when the scene is queued). */
function steward(s: GameState): string {
  const d = (s.player.household ?? []).filter((x) => x.role === 'dispensator').sort((a, b) => b.skill - a.skill)[0];
  return d?.name ?? '';
}

// ————— the accusation —————
/** The man you beat in the last election you won (the first man without a seat), if he can still accuse you. */
function beatenMan(s: GameState): Person | undefined {
  const le = s.player.lastElection;
  const p = le ? s.people[le.rows[le.seats]?.id ?? ''] : undefined;
  return p?.alive && !p.exiled && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== s.princepsId ? p : undefined;
}
/** A feast that a beaten rival can take to court: once you have won an election this year or next, he charges you.
 *  Returns true if the charge was brought this month (a scene is waiting). */
function chargeDue(s: GameState): boolean {
  const at = s.flags.decumaTaint;
  if (at === undefined) return false;
  const by = s.flags.decumaTaintBy ?? at;
  const le = s.player.lastElection;
  const when = le ? le.year * 12 + (le.month ?? ELECTION_MONTH) : -Infinity;
  const won = !!le && when >= at && when <= by && le.rows.slice(0, le.seats).some((r) => r.id === s.playerId);
  if (!won) { if (absMonth(s) > by + 6) disarm(s); return false; }
  // one bribery trial for one election is enough; another charge waits until its trial is over
  if (s.player.trial?.charge === 'ambitus' || s.pending.some((e) => e.eventId === 'prosecuted')) { disarm(s); return false; }
  if (absMonth(s) > when + 18) { disarm(s); return false; }
  if (s.player.trial) return false;
  const beaten = beatenMan(s);
  const acc = beaten ?? enemyOf(s);
  disarm(s);
  if (!acc) return false;
  const ctx: Ctx = { pid: acc.id, office: le!.office, beaten: beaten ? 1 : 0 };
  const op = chooseOpening(s, CHARGE_OPENINGS, ctx, s.flags.decumaChargeOp);
  s.flags.decumaChargeOp = op;
  s.pending.push({ eventId: 'decuma_charge', ctx: { ...ctx, op } });
  return true;
}

// ————— openings (chosen when the scene is queued, never the one used last time while another fits) —————
interface Opening { ok: (s: GameState, c: Ctx) => boolean; stake?: boolean; text: (s: GameState, c: Ctx) => string }
function chooseOpening(s: GameState, list: readonly Opening[], c: Ctx, last: number | undefined): number {
  const fits = list.map((o, i) => ({ o, i })).filter(({ o }) => o.ok(s, c));
  const fresh = fits.filter((f) => f.i !== last);
  const ways = fresh.length ? fresh : fits;
  const stake = ways.filter((f) => f.o.stake);
  const pool = stake.length ? stake : ways;
  return pool.length ? pick(s, pool).i : 0;
}
const opening = (s: GameState, list: readonly Opening[], c: Ctx) => (list[Number(c.op)] ?? list[0]).text(s, c);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** What the reckoning found, by where it came from. */
function found(c: Ctx): string {
  const w = `${fmtMoney(gainOf(c))} denarii`;
  switch (Number(c.src) || 0) {
    case 1: return `the plunder of your war has been counted into the strongbox, and the reckoning shows ${w} more than you had`;
    case 2: return `what you sold has been paid for, and the reckoning shows ${w} more than you had`;
    case 3: return `your venture has come home and paid, and the reckoning shows ${w} more than you had`;
    default: return `the reckoning of your accounts shows ${w} more than at the last`;
  }
}
const stewardName = (c: Ctx) => (c.who ? `${String(c.who)}, your steward,` : 'Your steward');
const crassus = (s: GameState) => (s.year <= -54 ? 'the richest man in Rome' : 'the richest man of his day');

export const OPENINGS: readonly Opening[] = [
  { ok: () => true,
    text: (_s, c) => `${cap(found(c))}. Down in the cattle market below the Palatine stands the Ara Maxima, the Greatest Altar, where the story goes that Hercules himself offered up a tenth of the cattle he drove home from Spain; and there a man whom Fortune has favoured still gives Hercules a tenth.` },
  { ok: () => true,
    text: (_s, c) => `${stewardName(c)} comes to you with the tablets: ${found(c)}. He reminds you, carefully, of what every cattle-dealer in the Forum Boarium knows: Hercules takes a tenth of good fortune at his Greatest Altar by the river, and a man who prospers and forgets him is talked about.` },
  { ok: () => true,
    text: (_s, c) => `${cap(found(c))}. Merchants home rich from the sea and farmers after a fat harvest still go down to the Greatest Altar in the cattle market with a tenth for Hercules, who keeps a lucky man lucky, and your neighbours have begun to ask, politely, whether you will.` },
  { ok: (s) => s.year >= -80,
    text: (_s, c) => `${cap(found(c))}. Sulla, when Fortune had given him everything, gave Hercules a tenth of all he owned and feasted the people for days: so much was made ready that a great deal of it was thrown into the river every day, and the wine was forty years old and more. The custom asks only a tenth of what Fortune has sent you.` },
  { ok: (s) => s.year >= -69,
    text: (s, c) => `${cap(found(c))}. Marcus Crassus, ${crassus(s)}, gave Hercules a tenth of everything he had, feasted the people at ten thousand tables and gave every citizen grain for three months, and was richer afterwards than before. That is the story the bankers tell, at any rate.` },
  { ok: (s) => (s.flags.decumaKept ?? 0) > 0, stake: true,
    text: (_s, c) => `${cap(found(c))}. The last time Fortune was kind to you, you gave Hercules nothing, and the cattle market has not forgotten. The old men there tell the story of the Potitii, whose family kept the god's altar for generations until Appius Claudius, in the year he held the census, persuaded them to teach his rite to public slaves: within the year every grown man of the family was dead, thirty of them, and the name with them, and some years later Appius went blind.` },
  { ok: (s) => (s.flags.decumaKept ?? 0) > 0, stake: true,
    text: (_s, c) => `${cap(found(c))}. In the cattle market the dealers nudge each other when your litter goes by: there is the man who kept back Hercules' tenth, and Fortune has been kind to him again. A god, they say, can wait for what he is owed.` },
  { ok: (s) => s.year >= 312 && christianStatus(s) >= 3,
    text: (_s, c) => `${cap(found(c))}. The emperors pray to Christ now, but smoke still rises from the Greatest Altar in the cattle market: the old houses of the Senate keep their fathers' rites, and a man of the old religion who prospers still gives Hercules a tenth.` },
];

export const ALMS_OPENINGS: readonly Opening[] = [
  { ok: () => true,
    text: (_s, c) => `${cap(found(c))}. The deacons of your church keep a list of its widows and orphans and of the poor it feeds, and they know to the denarius what a tenth of good fortune would do for them. On the Lord's day the deacon who reads the list seems to you to look straight at you.` },
  { ok: () => true,
    text: (_s, c) => `${cap(found(c))}. As it happens, the reading in church on the Lord's day was the parable of the rich man whose land brought forth plentifully, who said he would pull down his barns and build greater, and take his ease; and God said to him: you fool, this night your soul shall be required of you.` },
  { ok: () => true,
    text: (_s, c) => `${cap(found(c))}. In the first days, the Acts of the Apostles say, those who had lands or houses sold them and laid the price at the apostles' feet, and it was shared out to each as he had need. Your bishop asks nothing like that of you. But a tenth would feed a great many of his poor.` },
  { ok: (s) => s.year >= 251 && !inNewRome(s),
    text: (_s, c) => `${cap(found(c))}. The Church of Rome has fed its widows and its poor since the first days: when Cornelius was bishop there were more than fifteen hundred of them on its lists, and the lists are longer now. A man whom God has blessed is expected to remember them.` },
];

const accuser = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid)];
const accName = (s: GameState, c: Ctx) => { const a = accuser(s, c); return a ? shortName(a) : 'Your enemy'; };
const race = (c: Ctx) => officeship(String(c.office || 'praetor'));
const beatenLine = (c: Ctx) => (Number(c.beaten) ? `He was the first man to miss a seat in the elections for the ${race(c)}, and he means to have yours.` : 'He was not even in the race; he simply hates you.');

export const CHARGE_OPENINGS: readonly Opening[] = [
  { ok: () => true,
    text: (s, c) => `${accName(s, c)} has charged you with bribery before the praetor. Your feast for Hercules, he says, was no offering to the god but a dinner for the voters before the elections for the ${race(c)}, and the Senate has ruled that dinners given to the people at large break the law on bribery. ${beatenLine(c)} The trial ${trialIs(s)}.` },
  { ok: (s, c) => s.year >= -62 && Number(c.beaten) === 1,
    text: (s, c) => `${accName(s, c)}, whom you beat for the ${race(c)}, has charged you with bribery, and means to do to you what Cato did to Murena: tell the jury that your feast for Hercules fed the tribes before they voted. Murena was acquitted; but he had Hortensius, Crassus and Cicero to speak for him. The trial ${trialIs(s)}.` },
  { ok: () => true,
    text: (s, c) => `In the Forum ${accName(s, c)} reads out the Senate's ruling to anyone who will stop and listen: men paid to go out and meet a candidate, hired followers, seats at the gladiators given out tribe by tribe and dinners for the people at large are all bribery. Then he names you, and your feast for Hercules. ${beatenLine(c)} The trial ${trialIs(s)}.` },
];

// ————— the scenes —————
const settle = (s: GameState) => { delete s.flags.decumaKept; };
const needs = (cost: number) => (s: GameState) => (s.player.money < cost ? `You need ${fmtMoney(cost)} denarii` : null);
const crassusLabel = (s: GameState) => (s.year >= -69 ? ' as Crassus did' : s.year >= -80 ? ' as Sulla did' : '');

function feastText(s: GameState, c: Ctx, armed: boolean): string {
  const cost = feastCost(c);
  const tables = s.year >= -69 && cost >= 400_000 ? 'ten thousand tables, as Crassus set them,' : 'the tables';
  const after = cost >= 100_000
    ? `So much is made ready that the leftovers go into the river every evening${s.year >= -80 ? ', as at Sulla\'s feast' : ''}.`
    : 'The city eats the god\'s tenth in a day, and drinks to your good fortune.';
  return `Oxen are killed at the Greatest Altar and roasted in the cattle market, and ${tables} run from the river to the Circus. ${after}${armed ? ' At one of the tables a young man of a rival house is counting the guests from your tribe.' : ''}`;
}
function meanText(s: GameState): string {
  const tubero = s.year >= -129 ? ', as Tubero did at the funeral feast for Scipio Aemilianus, so that men said it looked as if Diogenes the Cynic had died and not the conqueror of Carthage' : '';
  const lost = s.year >= -120 ? ' The old men remember that Tubero lost the praetorship over goatskins like these.' : '';
  const law = chargeOpen(s) ? ' No prosecutor in Rome could call it bribery.' : '';
  return `Your steward spreads goatskins on plain couches and sets out earthenware cups${tubero}. The people eat, and look at the cups, and say what they think of you on the way home.${lost}${law}`;
}

const EV: Record<string, EventDef> = {
  decuma_offer: {
    id: 'decuma_offer', image: '🏛', title: () => 'The Tenth for Hercules',
    valid: (s) => !isChristian(s) && s.year < ARA_UNTIL && !inNewRome(s) && !player(s).exiled,
    text: (s, c) => opening(s, OPENINGS, c),
    options: [
      { label: 'Give Hercules his tenth quietly, at the altar.',
        hint: (s, c) => `−${fmtMoney(quietCost(c))} denarii (the tenth); ${piet(s, QUIET_PIETAS)}; popularity +${QUIET_POP}`,
        blocked: (s, c) => needs(quietCost(c))(s),
        effect: (s, c) => { settle(s); return fx.join('Before dawn you go down to the cattle market with two friends and a fine heifer. You sacrifice bare-headed, in the Greek manner the god\'s rite requires, and the public slaves who keep the altar take the god\'s tenth. By the time the market opens there is nothing to see but the smoke.', fx.money(s, -quietCost(c)), pietas(s, QUIET_PIETAS), fx.popularity(s, QUIET_POP)); } },
      { label: 'Give the god his tenth, and feast the people.', labelFn: (s) => `Give the god his tenth, and feast the people${crassusLabel(s)}.`,
        hint: (s, c) => `−${fmtMoney(feastCost(c))} denarii (the tenth, and as much again for the tables); popularity +${feastPop(c)}; ${piet(s, FEAST_PIETAS)}${chargeOpen(s) ? `; ${pct(chargeOdds(s))}: if you win an election this year or next, a rival charges you with bribery (the Senate has ruled that dinners for the people at large are bribery)` : ''}`,
        blocked: (s, c) => needs(feastCost(c))(s),
        effect: (s, c) => {
          settle(s);
          const armed = chargeOpen(s) && chance(s, chargeOdds(s));
          if (armed) { s.flags.decumaTaint = absMonth(s); s.flags.decumaTaintBy = absMonth(s) + toPolls(s) + 12; }
          return fx.join(feastText(s, c, armed), fx.money(s, -feastCost(c)), fx.popularity(s, feastPop(c)), pietas(s, FEAST_PIETAS));
        } },
      { label: 'Feast them meanly, on goatskins and earthenware.', labelFn: (s) => (s.year >= -129 ? 'Feast them meanly, as Tubero did: goatskins and earthenware.' : 'Feast them meanly, on goatskins and earthenware.'),
        hint: (s, c) => `−${fmtMoney(meanCost(c))} denarii; ${piet(s, MEAN_PIETAS)}; popularity −${nearElection(s) ? MEAN_POP_NEAR : MEAN_POP}${nearElection(s) ? ' (a candidate\'s mean table is remembered at the polls)' : ''}`,
        blocked: (s, c) => needs(meanCost(c))(s),
        effect: (s, c) => { settle(s); return fx.join(meanText(s), fx.money(s, -meanCost(c)), pietas(s, MEAN_PIETAS), fx.popularity(s, -(nearElection(s) ? MEAN_POP_NEAR : MEAN_POP))); } },
      { label: 'Keep it all.',
        hint: (s) => `Pietas ${signed(pietasGain(s, -keepLoss(s)))}${pious(s) ? `; stress +${PIOUS_STRESS} (you are a pious man)` : ''}; Hercules is said to remember: keep his tenth again and it costs pietas −${nextKeepLoss(s)}`,
        effect: (s) => {
          const loss = keepLoss(s);
          s.flags.decumaKept = (s.flags.decumaKept ?? 0) + 1;
          return fx.join('You close the strongbox on the god\'s tenth. Nobody in the cattle market says anything to your face. Behind your back they say Hercules has a long memory.', pietas(s, -loss), pious(s) ? fx.stress(s, PIOUS_STRESS) : '');
        } },
    ],
  },
  decuma_alms: {
    id: 'decuma_alms', image: '⛪', title: () => 'A Tenth for the Poor',
    valid: (s) => isChristian(s) && !player(s).exiled,
    text: (s, c) => opening(s, ALMS_OPENINGS, c),
    options: [
      { label: 'Give a tenth to the poor through the bishop.',
        hint: (s, c) => `−${fmtMoney(tenthOf(c))} denarii (the tenth)${meritGain(s, ALMS_MERIT) ? `; standing in the Church +${meritGain(s, ALMS_MERIT)}` : ''}${favourGain(s, ALMS_FAVOUR) ? `; the Christians' regard for you ${signed(favourGain(s, ALMS_FAVOUR))}` : ''}; popularity +${ALMS_POP}`,
        blocked: (s, c) => needs(tenthOf(c))(s),
        effect: (s, c) => fx.join('The deacons carry your gift to the widows on their lists and the poor at the church door, and on the Lord\'s day the bishop names you in the prayers.', fx.money(s, -tenthOf(c)), merit(s, ALMS_MERIT), favour(s, ALMS_FAVOUR), fx.popularity(s, ALMS_POP)) },
      { label: 'Give it in secret, as the Gospel says.',
        hint: (s, c) => `−${fmtMoney(tenthOf(c))} denarii (the tenth)${meritGain(s, SECRET_MERIT) ? `; standing in the Church +${meritGain(s, SECRET_MERIT)}` : ''}; no one else will know`,
        blocked: (s, c) => needs(tenthOf(c))(s),
        effect: (s, c) => fx.join('You send it by night through a priest you trust, and keep your name even from the bishop, as the Gospel says: let not your left hand know what your right hand does. Only the priest knows, and God.', fx.money(s, -tenthOf(c)), merit(s, SECRET_MERIT)) },
      { label: 'Keep it.',
        hint: () => 'Nothing given, and nothing changes',
        effect: () => 'You keep it. On the Lord\'s day the sermon is about the rich fool and his barns again, or it seems to you that it is.' },
    ],
  },
  decuma_charge: {
    id: 'decuma_charge', image: '⚖', title: () => 'Charged with Bribery',
    valid: (s, c) => { const a = accuser(s, c); return !!a?.alive && !a.exiled && canBeTried(s) && !player(s).exiled; },
    text: (s, c) => opening(s, CHARGE_OPENINGS, c),
    options: [
      { label: 'Prepare your defence.',
        hint: (s) => `You stand trial for bribery ${trialWhen(s)} (the case against you: ${CHARGE_STRENGTH} of 100); Prepare Your Case strengthens your defence, and a conviction means exile`,
        effect: (s, c) => {
          const a = accuser(s, c);
          if (!a || s.player.trial) return 'The charge comes to nothing.';
          scheduleTrial(s, { charge: 'ambitus', prosecutorId: a.id, defendantId: s.playerId, playerRole: 'defendant', strength: CHARGE_STRENGTH });
          return `${shortName(a)} lays the charge before the praetor. Your feast for Hercules is now evidence, and the trial ${trialIs(s)}.`;
        } },
    ],
  },
};
Object.assign(EVENTS, EV);

/** The scenes this module adds (for tests and the event registry). */
export const DECUMA_IDS = Object.keys(EV);
/** What the god's tenth of a windfall would be, for a ctx-free caller (a tooltip, a test). */
export const tithe = (gain: number) => tenthOf({ gain });
/** The player's piety now (for tests). */
export const pietasNow = (s: GameState) => rel(s).pietas;
/** The name of the office the charge is about (for tests). */
export const officeName = (id: string) => OFFICES[id]?.name ?? id;
