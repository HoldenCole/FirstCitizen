// Rome as judge between kings (Round 464): claims, wills and pretenders. Two powers at peace with Rome bring their
// quarrel to the Senate, or to Caesar, in the year the sources give it (data/arbitria.ts, with the sources): a strip
// of land between Masinissa and Carthage, Prusias' war on Attalus, Cyprus between the Ptolemies, a false heir to
// Cappadocia, Herod's march into Arabia. Each comes once in a game.
// - At the door: both sides' envoys call on a senator in Rome (under Augustus, on a man in Caesar's favour) with a
//   named, priced gift. Sending both back is safe; keeping one raises his extortion risk (s.player.repetundaeRisk,
//   which a rival can prosecute him on: engine/npc.ts, engine/rivals.ts) and may reach the other side; keeping both is
//   the most dangerous course.
// - The hearing: in the Curia (or among Caesar's friends) the next month; or, for a hearing on the ground, the Senate
//   sends envoys, and he may ask for a place (odds by rank, Oratory and Dignitas, stated), ride out and be away from
//   Rome for months (s.player.inRome false, kept so each month, as engine/abroad.ts keeps an embassy).
// - The ruling: for one side, divided, or left undecided. Each states what it does to both sides' regard for him and
//   their attitude to Rome, to his Dignitas and his exposure, and what follows, which is always history's outcome:
//   his ruling changes regard and tone, never the course of events, and no war comes of it outside data/rivalries.ts.
// Everyone else hears the outcome in a line. The envoys and the kings he meets go into the record of people the house
// knows abroad (engine/exteri.ts), once each a hearing; his ruling into the chronicle (sflags "ruling|personId|year");
// and when Carthage marches on Masinissa in 151 BC, or Prusias makes his peace in 154, a line remembers it.
import type { Exterus, GameState } from './types';
import { EVENTS, type EventDef } from './events';
import { POWER_DEFS, powerExists } from '../data/powers';
import { metRome } from '../data/firstContact';
import { ARBITRIA, RULINGS, hearingOf, type ArbSide, type Hearing, type Ruling } from '../data/arbitria';
import { asHistory } from '../data/histwars';
import { atWarWithRome, foreignOf, rulerNow } from './foreignState';
import { knowExterus, moveRegard, regardOf } from './exteri';
import { reigningPrinceps } from './court';
import { caesarName, REGARD } from './convivaCaesar';
import { isAmicus } from './amicusCaesaris';
import { living } from './arcs';
import { restKey } from './foreignWars';
import { addOpinion, age, fmtMoney, log, player, rankOf, shortName, stat, yearLabel } from './util';
import { clamp } from './rng';
import * as fx from './effects';
import { crossingHint } from './praedones';

type Ctx = Record<string, string | number>;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const pct = (p: number) => `${Math.round(p * 100)}%`;
const poss = (n: string) => (n.endsWith('s') ? `${n}'` : `${n}'s`);
const now = (s: GameState) => s.stats.monthsPlayed;

/** The odds and effects (the hints read these). */
export const ARBITRI = {
  minAge: 25,
  // the door: send both back, keep one (the other side may hear of it), keep both (it may come out)
  refuseDig: 1,
  giftRisk: 6, giftRegard: 4, heardOdds: 0.2, heardRegard: -6, heardDig: -2,
  bothRisk: 15, bothRegard: 2, bothOdds: 0.4, bothFoundRegard: -8, bothFoundDig: -4,
  // a place on the commission: by rank, then Oratory over 10 and Dignitas
  oddsSenator: 0.12, oddsPraetor: 0.3, oddsConsul: 0.5, oddsCensor: 0.6,
  oddsPerOratory: 0.02, oddsDignitasPer: 400, oddsDignitasMax: 0.15, oddsMin: 0.05, oddsMax: 0.85,
  // the ruling: the side found for and the side found against; a division; a quarrel left to the side that holds it
  forRegard: 8, forAtt: 3, againstRegard: -8, againstAtt: -3,
  splitRegard: 2, splitAtt: 1,
  noneHolder: 3, noneHolderAtt: 1, noneOther: -5, noneOtherAtt: -2,
  // Dignitas: a judge sent out by the Senate +1; when Rome does as he says, +2 more
  judgeDig: 1, histDig: 2,
  // a kept gift: ruling for its giver looks bought; ruling against him, he paid for nothing
  boughtRisk: 4, cheatedRegard: -6,
} as const;
const A = ARBITRI;

/** Where the open hearing stands (flags.arbStage). */
export const ARB_STAGE = { door: 1, heard: 2, seat: 3, rule: 4, others: 5, away: 6, ruled: 7 } as const;
const ST = ARB_STAGE;
const onceKey = (h: Hearing) => `arb_${h.id}`;
/** sflags key of the house's ruling: "ruling|personId|year" */
export const ruleKey = (id: string) => `arbRule_${id}`;

const H = (c: Ctx): Hearing => hearingOf(c?.h) ?? ARBITRIA[0];
const stands = (s: GameState, id: string): boolean => { const d = POWER_DEFS[id]; return !!d && powerExists(d, s.year) && !s.foreign?.[id]?.gone; };

/** The hearing can happen: both powers stand, Rome has met them and is at war with neither, their kings are the ones
 *  history names, the war it is about is being fought, and for a hearing before Caesar, a Caesar reigns. */
export function holds(s: GameState, h: Hearing): boolean {
  for (const side of [h.a, h.b]) {
    if (!stands(s, side.power) || !metRome(s, side.power) || atWarWithRome(s, side.power)) return false;
    if (side.king && rulerNow(s, side.power) !== side.king) return false;
  }
  if (h.needsWar && !(s.foreignWars ?? []).some((w) => w.id === h.needsWar)) return false;
  if (h.venue === 'caesar' && !reigningPrinceps(s)) return false;
  return true;
}

/** The player can be there: alive, free, not Caesar himself, in Rome with no command, post, staff or service abroad to
 *  keep him, and of age; a senator for the Senate's hearings, a man in Caesar's favour (his friend, or a senator he
 *  thinks well of) for Caesar's. */
export function there(s: GameState, h: Hearing): boolean {
  const pc = player(s);
  if (!pc.alive || pc.exiled || s.princepsId === s.playerId) return false;
  if (!s.player.inRome || s.player.command || s.player.post || s.player.staffPost || s.player.soldier || s.sflags.abroadMission) return false;
  if (age(s, pc) < A.minAge) return false;
  if (h.venue === 'caesar') {
    const pr = reigningPrinceps(s);
    return !!pr && (isAmicus(s) || (!!pc.senator && pr.opinion >= REGARD));
  }
  return !!pc.senator;
}

/** The chance the Senate names you to a commission, and its parts: your rank, Oratory over 10, Dignitas. */
function oddsParts(s: GameState): { base: number; ora: number; dig: number; rank: string } {
  const pc = player(s);
  const r = rankOf(s, pc);
  const base = r >= 5 ? A.oddsCensor : r === 4 ? A.oddsConsul : r === 3 ? A.oddsPraetor : A.oddsSenator;
  const rank = r >= 5 ? 'a former censor' : r === 4 ? 'a consular' : r === 3 ? 'a former praetor' : 'a senator';
  return { base, rank, ora: (stat(pc, 'oratory') - 10) * A.oddsPerOratory, dig: Math.min(A.oddsDignitasMax, Math.max(0, pc.dignitas) / A.oddsDignitasPer) };
}
export function namedOdds(s: GameState): number {
  const o = oddsParts(s);
  return clamp(o.base + o.ora + o.dig, A.oddsMin, A.oddsMax);
}
const pts = (x: number) => `${sg(Math.round(x * 100))}%`;

// ————— the words —————

/** Caesar by his name: Augustus in 8 BC. */
const caesarCalled = (s: GameState): string => caesarName(s, reigningPrinceps(s));
/** The man who set Carthage's terms after Zama, as the hearings that plead them name him (Round 481): Scipio, as history
 *  has it, unless this game's Zama was won by you, or by the head of your house before you, in his place
 *  (data/histwars.ts asHistory; engine/legatiPacis.ts keeps who won it, sflags pxZamaBy). */
function zamaMan(s: GameState): [string, string] {
  if (asHistory(s, 'hannibal', 'zama')) return ['Scipio', 'Scipio\'s'];
  const id = s.sflags.pxZamaBy || (s.sflags.hwy_hannibal_zama === '1' ? s.playerId : '');
  if (id === s.playerId) return ['you', 'your'];
  const p = id ? s.people[id] : undefined;
  return p ? [shortName(p), poss(shortName(p))] : ['the proconsul', 'the proconsul\'s'];
}
/** A text of data/arbitria.ts as this game has it: '{Caesar}' is the reigning Caesar, '{Scipio}' the man who set
 *  Carthage's terms after Zama (zamaMan). */
const fill = (s: GameState, t: string): string => {
  const out = t.includes('{Caesar') ? t.replace(/\{Caesar's\}/g, poss(caesarCalled(s))).replace(/\{Caesar\}/g, caesarCalled(s)) : t;
  if (!out.includes('{Scipio')) return out;
  const [who, whose] = zamaMan(s);
  return out.replace(/\{Scipio's\}/g, whose).replace(/\{Scipio\}/g, who);
};
/** The man of history among the envoys is there, and is the man his lines say he is: alive, and the victor of the day
 *  they name him for, where this game kept it as history did (Round 481: no "Scipio Africanus" where you won Zama). */
const npcLives = (s: GameState, h: Hearing): boolean =>
  !!h.npc && !!living(s, h.npc.hist) && (!h.npc.won || asHistory(s, h.npc.won.war, h.npc.won.chapter));
const otherOf = (x: 'a' | 'b'): 'a' | 'b' => (x === 'a' ? 'b' : 'a');
const peopleOf = (side: ArbSide): string => POWER_DEFS[side.power].people;
/** "the Numidians' regard for you", or a man's own: "the younger Ptolemy's regard for you" */
const regardLabel = (side: ArbSide): string => `${poss(side.person ? side.who : peopleOf(side))} regard for you`;
const courtLabel = (power: string): string => `${poss(POWER_DEFS[power].people)} regard for you`;
const caesarLabel = (s: GameState): string => `${poss(caesarCalled(s))} opinion of you`;

/** The envoy's record (made the first time), kept with his own court. */
const envoyRecord = (s: GameState, side: ArbSide, note?: string): Exterus =>
  knowExterus(s, side.recordPower ?? side.power, side.envoy, side.role ?? 'envoy', { she: side.she, note });

/** Move one side's regard for you and say so: a court's (ForeignPower.you), or the man's own when the side is a man. */
function regardMove(s: GameState, side: ArbSide, d: number): string {
  if (!d) return '';
  if (side.person) {
    const x = envoyRecord(s, side);
    const r0 = regardOf(s, x);
    const got = moveRegard(s, x, d);
    return `${regardLabel(side)} ${sg(got)} (${num(r0)} → ${num(r0 + got)})`;
  }
  return courtRegard(s, side.power, d);
}
function courtRegard(s: GameState, power: string, d: number): string {
  if (!d || !stands(s, power)) return '';
  const f = foreignOf(s, power);
  const y0 = Math.round(f.you ?? 0);
  f.you = clamp(y0 + d, -100, 100);
  return `${courtLabel(power)} ${sg(f.you - y0)} (${num(y0)} → ${num(f.you)})`;
}
/** Move a court's attitude to Rome (a man who is a side has no people to move). */
function attMove(s: GameState, side: ArbSide, d: number): string {
  if (!d || side.person || !stands(s, side.power)) return '';
  const f = foreignOf(s, side.power);
  const a0 = Math.round(f.attitude);
  f.attitude = clamp(a0 + d, -100, 100);
  return `${poss(peopleOf(side))} attitude to Rome ${sg(f.attitude - a0)} (${num(a0)} → ${num(f.attitude)})`;
}
/** Exposure: the extortion risk a rival can prosecute you on. */
function exposure(s: GameState, d: number): string {
  const before = s.player.repetundaeRisk ?? 0;
  s.player.repetundaeRisk = Math.max(0, before + d);
  return `extortion risk ${sg(Math.round(s.player.repetundaeRisk - before))}`;
}
function caesarOp(s: GameState, d: number): string {
  const pr = reigningPrinceps(s);
  if (!d || !pr) return '';
  addOpinion(pr, d, 'what you said of Herod and Syllaeus');
  return `${caesarLabel(s)} ${sg(d)}`;
}

// ————— the open hearing (one at a time) —————

function clear(s: GameState): void {
  for (const k of ['arbOn', 'arbGift', 'arbWho']) delete s.sflags[k];
  for (const k of ['arbStage', 'arbAt', 'arbReach', 'arbBack', 'arbFrom']) delete s.flags[k];
}
const took = (s: GameState, x: 'a' | 'b'): boolean => s.sflags.arbGift === x || s.sflags.arbGift === 'both';
/** Is the open hearing his: the man it came to is still the head of the house, alive and free? */
const mine = (s: GameState): boolean => { const pc = player(s); return s.sflags.arbWho === s.playerId && pc.alive && !pc.exiled; };
/** Away on the Senate's commission: a reload's repair (game.ts migrate) may have brought him home early. */
function stillAway(s: GameState): void {
  if (!s.player.command && !s.player.soldier && !s.player.post && !s.player.staffPost) s.player.inRome = false;
}
function queue(s: GameState, h: Hearing, eventId: string, stage: number): void {
  s.flags.arbStage = stage;
  s.flags.arbAt = now(s);
  s.pending.push({ eventId, ctx: { h: h.id } });
}
/** The hearing goes on without him: its outcome is told when the envoys come back (or the House rules). */
function toOthers(s: GameState, back: number): void {
  s.flags.arbStage = ST.others;
  s.flags.arbBack = back;
}
/** The outcome, told to a man who was not there or not chosen. */
function tell(s: GameState, h: Hearing): void {
  if (!player(s).alive) return;
  log(s, fill(s, npcLives(s, h) && h.npc?.told ? h.npc.told : h.told), 'world');
}
/** Home from the commission. */
function home(s: GameState, h: Hearing): void {
  const pc = player(s);
  if (!pc.exiled && !s.player.command && !s.player.soldier && !s.player.post && !s.player.staffPost) s.player.inRome = true;
  const months = now(s) - (s.flags.arbFrom ?? now(s));
  const judged = s.sflags[ruleKey(h.id)]?.split('|')[1] === s.playerId;
  log(s, `You are home from ${h.groundTo} after ${months} months${judged ? ', and the Senate has your report' : ''}.`, 'info');
  clear(s);
}
/** An older hearing still open when a new one comes: told, and he is home. */
function finish(s: GameState): void {
  const h = hearingOf(s.sflags.arbOn);
  const st = s.flags.arbStage ?? 0;
  if (h && mine(s) && (st === ST.away || st === ST.rule || st === ST.ruled) && h.venue === 'ground') {
    const pc = player(s);
    if (!pc.exiled && !s.player.command && !s.player.soldier && !s.player.post && !s.player.staffPost) s.player.inRome = true;
  }
  if (h && !s.sflags[ruleKey(h.id)]) tell(s, h);
  clear(s);
}

/** The scenes are only good while their hearing is open at their stage. */
const at = (stage: number) => (s: GameState, c: Ctx): boolean => {
  const h = hearingOf(c?.h);
  if (!h || s.sflags.arbOn !== h.id || s.flags.arbStage !== stage || !holds(s, h)) return false;
  return stage === ST.rule && h.venue === 'ground' ? mine(s) : there(s, h);
};

// ————— the door —————

type Gift = '' | 'a' | 'b' | 'both';
function door(s: GameState, c: Ctx, take: Gift): string {
  const h = H(c);
  for (const x of ['a', 'b'] as const) {
    const side = h[x];
    envoyRecord(s, side, `brought you ${side.gift} before the hearing on ${fill(s, h.over)}, and you ${take === x || take === 'both' ? 'kept the gift' : 'sent the gift back'}`);
  }
  s.sflags.arbGift = take;
  s.sflags.arbWho = s.playerId; // the man who answered the door (an heir, if his father died that month) goes on with it
  s.flags.arbStage = ST.heard; // arbAt stays the month the door was queued: the hearing comes the month after
  if (!take) return fx.join('You send both gifts back to their owners with your thanks, and by evening half the House knows that your opinion is your own', fx.dignitas(s, A.refuseDig));
  if (take === 'both') {
    const out = ['You keep both gifts, and each embassy goes away thinking you its friend', fx.money(s, h.a.worth + h.b.worth), exposure(s, A.bothRisk), regardMove(s, h.a, A.bothRegard), regardMove(s, h.b, A.bothRegard)];
    if (fx.roll(s, A.bothOdds)) out.push('But the two embassies compare notes, and the story is all over the Forum within the week', fx.dignitas(s, A.bothFoundDig), regardMove(s, h.a, A.bothFoundRegard), regardMove(s, h.b, A.bothFoundRegard));
    return fx.join(...out);
  }
  const side = h[take], other = h[otherOf(take)];
  const out = [`You keep ${poss(side.who)} gift and send the other back with your thanks`, fx.money(s, side.worth), exposure(s, A.giftRisk), regardMove(s, side, A.giftRegard)];
  if (fx.roll(s, A.heardOdds)) out.push(`But word of it reaches ${other.who}`, regardMove(s, other, A.heardRegard), fx.dignitas(s, A.heardDig));
  return fx.join(...out);
}
const keepHint = (h: Hearing, x: 'a' | 'b'): string => {
  const side = h[x], other = h[otherOf(x)];
  return `+${fmtMoney(side.worth)} denarii; extortion risk +${A.giftRisk} (what a rival can prosecute you on); ${regardLabel(side)} +${A.giftRegard}; ${pct(A.heardOdds)} that word of it reaches ${other.who}: ${regardLabel(other)} ${sg(A.heardRegard)} and Dignitas ${sg(A.heardDig)}`;
};
const bothHint = (h: Hearing): string =>
  `+${fmtMoney(h.a.worth + h.b.worth)} denarii; extortion risk +${A.bothRisk} (what a rival can prosecute you on); each side's regard for you +${A.bothRegard}; ${pct(A.bothOdds)} that it comes out: Dignitas ${sg(A.bothFoundDig)} and each side's regard ${sg(A.bothFoundRegard)}. The most dangerous course`;

// ————— the commission —————

function seatBlocked(s: GameState): string | null {
  const pc = player(s);
  if (s.player.candidacy) return 'You are standing for office this year, and a candidate does not leave Rome.';
  if (pc.currentOffice) return 'You hold office this year, and a magistrate does not leave Rome on the Senate\'s errands.';
  if (s.player.trial) return 'A case against you waits in the courts.';
  return null;
}
function seatAsk(s: GameState, c: Ctx): string {
  const h = H(c);
  const t = now(s);
  if (fx.roll(s, namedOdds(s))) {
    s.flags.arbStage = ST.away;
    s.flags.arbFrom = t;
    s.flags.arbReach = t + (h.reach ?? 1);
    s.flags.arbBack = t + (h.away ?? 2);
    s.sflags.arbWho = s.playerId;
    s.player.inRome = false;
    return `The Senate names you among its envoys. You take ship for ${h.groundTo}, and will be away from Rome about ${h.away} months`;
  }
  toOthers(s, t + (h.away ?? 0));
  return `The Senate chooses other men${npcLives(s, h) ? `, ${shortName(living(s, h.npc!.hist)!)} among them` : ''}, and you stay in Rome`;
}
function seatHint(s: GameState, h: Hearing): string {
  const o = oddsParts(s);
  const pc = player(s);
  return `${pct(namedOdds(s))} that the Senate names you (${o.rank} ${pct(o.base)}, Oratory ${stat(pc, 'oratory')} ${pts(o.ora)}, Dignitas ${Math.round(pc.dignitas)} ${pts(o.dig)}): you ride out to ${h.groundTo} and judge the quarrel yourself, away from Rome about ${h.away} months, with no canvassing, speeches or motions in the House until you are back${crossingHint(s, h.a.power, 'the crossing')}. Otherwise you stay in Rome, and nothing is lost`;
}

// ————— the ruling —————

interface Deltas { ra: number; rb: number; aa: number; ab: number }
/** What a ruling does to the two sides: found for, found against, divided, or left to the side that holds it. */
export function deltasOf(h: Hearing, r: Ruling): Deltas {
  const base: Deltas = r === 'a' ? { ra: A.forRegard, rb: A.againstRegard, aa: A.forAtt, ab: A.againstAtt }
    : r === 'b' ? { ra: A.againstRegard, rb: A.forRegard, aa: A.againstAtt, ab: A.forAtt }
    : r === 'split' ? { ra: A.splitRegard, rb: A.splitRegard, aa: A.splitAtt, ab: A.splitAtt }
    : h.holder === 'a' ? { ra: A.noneHolder, rb: A.noneOther, aa: A.noneHolderAtt, ab: A.noneOtherAtt }
    : { ra: A.noneOther, rb: A.noneHolder, aa: A.noneOtherAtt, ab: A.noneHolderAtt };
  return { ...base, ...(h.deltas?.[r] ?? {}) };
}
/** Dignitas for a ruling: a judge on the ground +1; +2 more when Rome does as he says (history's ruling). */
export const digOf = (h: Hearing, r: Ruling): number => (h.venue === 'ground' ? A.judgeDig : 0) + (r === h.history ? A.histDig : 0);
/** A kept gift and a ruling against its giver: he paid for nothing. */
const cheated = (s: GameState, x: 'a' | 'b', r: Ruling): number => (took(s, x) && r === otherOf(x) ? A.cheatedRegard : 0);
/** A kept gift and a ruling for its giver: men say it was bought. */
const bought = (s: GameState, r: Ruling): number => ((r === 'a' || r === 'b') && took(s, r) ? A.boughtRisk : 0);
const decides = (s: GameState, h: Hearing, yes: boolean): string => h.venue === 'ground'
  ? (yes ? 'the Senate acts on your report' : 'the Senate goes its own way')
  : h.venue === 'caesar' ? `${caesarCalled(s)} decides ${yes ? 'as you advise' : 'otherwise'}`
  : `the House decides ${yes ? 'as you move' : 'otherwise'}`;

function sideHint(s: GameState, h: Hearing, x: 'a' | 'b', dr: number, da: number, r: Ruling): string {
  const side = h[x];
  const extra = cheated(s, x, r);
  return `${regardLabel(side)} ${sg(dr + extra)}${extra ? ` (${sg(extra)} of it for the gift you kept)` : ''}${!side.person && da ? ` and ${poss(peopleOf(side))} attitude to Rome ${sg(da)}` : ''}`;
}
function ruleHint(s: GameState, h: Hearing, r: Ruling): string {
  const d = deltasOf(h, r);
  const parts = [sideHint(s, h, 'a', d.ra, d.aa, r), sideHint(s, h, 'b', d.rb, d.ab, r)];
  if (h.also?.d[r]) parts.push(`${courtLabel(h.also.power)} ${sg(h.also.d[r])}`);
  if (h.caesar?.[r]) parts.push(`${caesarLabel(s)} ${sg(h.caesar[r])}`);
  const dig = digOf(h, r);
  parts.push(dig ? `Dignitas ${sg(dig)} (${decides(s, h, r === h.history)})` : `Dignitas unchanged (${decides(s, h, false)})`);
  const br = bought(s, r);
  if (br) parts.push(`extortion risk +${br}, for men will say the gift bought the ruling`);
  return `${parts.join('; ')}. Then: ${fill(s, h.follows)}`;
}

/** What the house did, kept as "ruling|personId|year", and written into its chronicle. */
function did(s: GameState, h: Hearing, r: Ruling): void {
  s.sflags[ruleKey(h.id)] = `${r}|${s.playerId}|${s.year}`;
  const pc = player(s);
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${pc.praenomen} ${pc.nomen} ${fill(s, h.deeds[r])}.`);
}
/** The one who ruled: "You", or "Gaius Vibius Pansa of your house". */
export function rulingBy(s: GameState, id: string): { r: Ruling; who: string; year: number } | undefined {
  const [r, pid, y] = (s.sflags[ruleKey(id)] ?? '').split('|');
  if (!r || !pid || !RULINGS.includes(r as Ruling)) return undefined;
  if (pid === s.playerId) return { r: r as Ruling, who: 'You', year: Number(y) };
  const p = s.people[pid];
  return p && p.familyId === player(s).familyId ? { r: r as Ruling, who: `${shortName(p)} of your house`, year: Number(y) } : undefined;
}

function rule(s: GameState, c: Ctx, r: Ruling): string {
  const h = H(c);
  const d = deltasOf(h, r);
  const parts = [fill(s, h.results[r]),
    regardMove(s, h.a, d.ra + cheated(s, 'a', r)), attMove(s, h.a, d.aa),
    regardMove(s, h.b, d.rb + cheated(s, 'b', r)), attMove(s, h.b, d.ab)];
  if (h.also?.d[r]) parts.push(courtRegard(s, h.also.power, h.also.d[r]));
  if (h.caesar?.[r]) parts.push(caesarOp(s, h.caesar[r]));
  parts.push(fx.dignitas(s, digOf(h, r)));
  const br = bought(s, r);
  if (br) parts.push('men say the gift bought the ruling', exposure(s, br));
  // the kings met on the ground (a king who came to the door is in the record already): his record, made once, and a
  // line for the meeting that says how you ruled
  if (h.venue === 'ground') {
    for (const m of h.met ?? []) {
      if ([h.a, h.b].some((x) => (x.recordPower ?? x.power) === m.power && x.envoy === m.name)) continue;
      knowExterus(s, m.power, m.name, 'king', { note: `met you as one of the Senate's envoys sent about ${fill(s, h.over)}, and you ${metRuling(h, m.name, r)}` });
    }
  }
  did(s, h, r);
  parts.push(fill(s, h.follows));
  if (h.venue === 'ground') s.flags.arbStage = ST.ruled;
  else clear(s);
  return fx.join(...parts);
}

/** How you ruled, as the record of a king you met on the ground keeps it. */
const metRuling = (h: Hearing, king: string, r: Ruling): string => {
  if (r === 'split') return 'divided the quarrel';
  if (r === 'none') return 'left the quarrel undecided';
  const x = h.a.king === king ? 'a' : h.b.king === king ? 'b' : undefined;
  return !x ? `found for ${h[r].who}` : r === x ? 'found for him' : 'found against him';
};

const giftLine = (s: GameState, h: Hearing): string => {
  const g = s.sflags.arbGift;
  return g === 'both' ? '\n\nYou kept both sides\' gifts at your door in Rome.' : g === 'a' || g === 'b' ? `\n\nYou kept ${poss(h[g].who)} gift at your door in Rome.` : '';
};

const EV: Record<string, EventDef> = {
  arb_door: {
    id: 'arb_door', image: '🎁', title: (s, c) => fill(s, H(c).titles.door), valid: at(ST.door),
    text: (s, c) => fill(s, H(c).door),
    options: [
      { label: 'Send both gifts back.',
        hint: () => `Dignitas +${A.refuseDig}; no exposure, and neither side's regard moves`,
        effect: (s, c) => door(s, c, '') },
      { label: 'Keep the first gift.', labelFn: (_s, c) => `Keep ${poss(H(c).a.who)} gift.`,
        hint: (_s, c) => keepHint(H(c), 'a'),
        effect: (s, c) => door(s, c, 'a') },
      { label: 'Keep the second gift.', labelFn: (_s, c) => `Keep ${poss(H(c).b.who)} gift.`,
        hint: (_s, c) => keepHint(H(c), 'b'),
        effect: (s, c) => door(s, c, 'b') },
      { label: 'Keep both.',
        hint: (_s, c) => bothHint(H(c)),
        effect: (s, c) => door(s, c, 'both') },
    ],
  },
  arb_seat: {
    id: 'arb_seat', image: '⛵', title: (s, c) => fill(s, H(c).titles.seat ?? H(c).titles.rule), valid: at(ST.seat),
    text: (s, c) => { const h = H(c); return `${fill(s, h.seat ?? '')}${npcLives(s, h) ? h.npc?.seat ?? '' : ''}\n\nThe Senate will choose its envoys from the senators who ask. They will be away from Rome about ${h.away} months.`; },
    options: [
      { label: 'Stay in Rome, and leave the commission to others.',
        hint: (_s, c) => `You hear the envoys' report when they come back, in about ${H(c).away} months; nothing else changes`,
        effect: (s, c) => { const h = H(c); toOthers(s, now(s) + (h.away ?? 0)); return 'You leave the commission to others and stay in Rome'; } },
      { label: 'Ask the Senate for a place on the commission.',
        hint: (s, c) => seatHint(s, H(c)),
        blocked: (s) => seatBlocked(s),
        effect: (s, c) => seatAsk(s, c) },
    ],
  },
  arb_rule: {
    id: 'arb_rule', image: '⚖', title: (s, c) => fill(s, H(c).titles.rule), valid: at(ST.rule),
    text: (s, c) => { const h = H(c); return `${fill(s, h.rule)}${npcLives(s, h) ? h.npc?.rule ?? '' : ''}${giftLine(s, h)}`; },
    options: RULINGS.map((r) => ({
      label: { a: 'Rule for the first side.', b: 'Rule for the second side.', split: 'Divide it.', none: 'Leave it undecided.' }[r],
      labelFn: (s: GameState, c: Ctx) => fill(s, H(c).labels[r]),
      hint: (s: GameState, c: Ctx) => ruleHint(s, H(c), r),
      effect: (s: GameState, c: Ctx) => rule(s, c, r),
    })),
  },
};

// ————— the month —————

/** A hearing's year and month have come: the door for a man who is there, the outcome later for everyone else. */
function open(s: GameState, h: Hearing): void {
  s.flags[onceKey(h)] = s.year;
  if (!holds(s, h) || !player(s).alive) return;
  s.flags[`${onceKey(h)}_held`] = s.year;
  s.sflags.arbOn = h.id;
  s.sflags.arbWho = s.playerId;
  s.sflags.arbGift = '';
  if (there(s, h)) queue(s, h, 'arb_door', ST.door);
  else toOthers(s, now(s) + 1 + (h.venue === 'ground' ? h.away ?? 0 : 0));
}

/** The open hearing's next step, a month after the last. */
function step(s: GameState): void {
  const h = hearingOf(s.sflags.arbOn);
  if (!h) { clear(s); return; }
  const t = now(s), st = s.flags.arbStage ?? 0;
  const queued = (ev: string) => s.pending.some((p) => p.eventId === ev && p.ctx?.h === h.id);
  if (st === ST.door || st === ST.heard) {
    if (queued('arb_door') || t <= (s.flags.arbAt ?? -1)) return; // the door is answered in its own month; the hearing comes the next
    if (!holds(s, h)) { clear(s); return; } // the premise is gone: a war with Rome, a king dead
    if (!mine(s) || !there(s, h)) {
      if (h.venue === 'ground') toOthers(s, t + (h.away ?? 0));
      else { tell(s, h); clear(s); }
      return;
    }
    queue(s, h, h.venue === 'ground' ? 'arb_seat' : 'arb_rule', h.venue === 'ground' ? ST.seat : ST.rule);
    return;
  }
  if (st === ST.seat) { if (!queued('arb_seat')) toOthers(s, t + (h.away ?? 0)); return; } // the question lapsed unanswered
  if (st === ST.rule) {
    if (queued('arb_rule')) { if (h.venue === 'ground' && mine(s)) stillAway(s); return; }
    // the ruling lapsed unanswered: in Rome the House decided without him; on the ground he comes home with nothing
    if (h.venue !== 'ground') { tell(s, h); clear(s); return; }
    if (mine(s)) { s.flags.arbStage = ST.ruled; stillAway(s); } else toOthers(s, s.flags.arbBack ?? t);
    return;
  }
  if (st === ST.away) {
    if (!mine(s)) { toOthers(s, s.flags.arbBack ?? t); return; } // he died or was condemned: the commission goes on without the house
    stillAway(s);
    if (t < (s.flags.arbReach ?? t)) return;
    if (holds(s, h)) queue(s, h, 'arb_rule', ST.rule);
    else { s.flags.arbStage = ST.ruled; log(s, `The quarrel you went out to judge ${h.at} has ended before you could judge it.`, 'info'); }
    return;
  }
  if (st === ST.ruled) {
    if (!mine(s)) { clear(s); return; }
    if (t >= (s.flags.arbBack ?? t)) home(s, h);
    else stillAway(s);
    return;
  }
  if (st === ST.others) { if (t >= (s.flags.arbBack ?? t)) { tell(s, h); clear(s); } return; }
  clear(s);
}

// ————— what is remembered —————

/** History's later war over the same quarrel (data/rivalries.ts): the month it begins, a line remembers the house's
 *  last ruling in it. Carthage marches on Masinissa in January 151 BC (or the first January after it that it can). */
const WAR_MEMORY: { war: string; from: number; to: number; ids: string[]; tail: Record<Ruling, string> }[] = [
  { war: 'numidia_carthage', from: -151, to: -149, ids: ['cato_153', 'emporia_161', 'seventy_172', 'gala_182', 'emporia_193'],
    tail: {
      a: ', and in Carthage they say Rome\'s judges taught the king that he could take whatever he liked',
      b: ', and in Carthage they say that one Roman, at least, once found for them',
      split: ', and the line drawn then held no better than the others',
      none: ', and leaving the quarrel undecided only put off this war',
    } },
];
/** History's peace after a ruling: Prusias pays Attalus in 154 BC (data/rivalries.ts pergamon_bithynia). */
const PEACE_MEMORY: { war: string; year: number; id: string; tail: Record<Ruling, string> }[] = [
  { war: 'pergamon_bithynia', year: -154, id: 'prusias_156',
    tail: {
      a: ', and the peace makes Prusias pay, as that report asked',
      b: ', and the Senate has made Prusias pay all the same',
      split: ', and the Senate has made Prusias pay all the same',
      none: ', and the Senate made up its own mind',
    } },
];
const memoryLine = (s: GameState, id: string, tail: Record<Ruling, string>): string | undefined => {
  const d = rulingBy(s, id);
  const h = hearingOf(id);
  if (!d || !h) return undefined;
  return `Men in Rome remember ${yearLabel(d.year)}, when ${d.who === 'You' ? 'you' : d.who} ${fill(s, h.deeds[d.r])}${tail[d.r]}.`;
};
function remember(s: GameState): void {
  for (const m of WAR_MEMORY) {
    const k = `arbWar_${m.war}`;
    if (s.flags[k] !== undefined || s.year < m.from || s.year > m.to || !(s.foreignWars ?? []).some((w) => w.id === m.war && w.started === m.from)) continue;
    s.flags[k] = s.year;
    const id = m.ids.find((x) => rulingBy(s, x));
    const line = id ? memoryLine(s, id, m.tail) : undefined;
    if (line && player(s).alive) log(s, line, 'politics');
  }
  for (const m of PEACE_MEMORY) {
    const k = `arbPeace_${m.war}`;
    if (s.flags[k] !== undefined || s.flags[restKey(m.war)] !== m.year) continue;
    s.flags[k] = s.year;
    const line = memoryLine(s, m.id, m.tail);
    if (line && player(s).alive) log(s, line, 'politics');
  }
}

/** Each month: the open hearing's next step; a hearing whose month has come opens (once a game); and the later war or
 *  peace remembers the house's ruling. */
export function arbitriMonthly(s: GameState): void {
  if (s.gameOver) return;
  if (s.sflags.arbOn) step(s);
  for (const h of ARBITRIA) {
    if (h.year !== s.year || s.month < h.month || s.flags[onceKey(h)] !== undefined) continue;
    if (s.sflags.arbOn) finish(s);
    open(s, h);
  }
  remember(s);
}

Object.assign(EVENTS, EV);
