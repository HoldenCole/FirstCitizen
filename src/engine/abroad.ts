// The player's own life abroad: the letters he writes to kings, the guest-friend he keeps at a foreign court, and the
// embassies he is sent on. Rome dealt with kings through men. The Senate sent its envoys in threes (three young
// senators went to Jugurtha in 112 BC: Sallust, Jugurtha 21; Popillius Laenas went to Antiochus IV with two colleagues
// in 168: Livy 44.19, 45.12); a great man wrote to kings and took their gifts (Cicero spoke for King Deiotarus before
// Caesar in 45 BC: Pro Rege Deiotaro); and the tie of guest-friendship ran across the frontier as it ran between Roman
// towns (Diviciacus the Aeduan druid was Cicero's guest: Cicero, On Divination 1.90). Under the emperors a man went
// abroad as one of Caesar's companions on Caesar's business (Velleius 2.101, who rode with Gaius Caesar to meet the
// Parthian king on an island in the Euphrates, AD 2). A Roman who fled to a king was not forgotten at home: Quintus
// Labienus went to Orodes of Parthia and came back at the head of a Parthian army (Dio 48.24–26).
// The world's own movements (successions, raids, envoys heard in the Senate) are engine/foreign.ts; the old
// consular's circle in the sand is engine/embassy.ts, a great man's client king engine/kings.ts, a chief's son raised
// in your house engine/hostage.ts, and guest-friendship with Italian houses engine/hospitium.ts.
import { ritesBanned } from './riteLaw';
import { CITY_SHUT } from '../data/citiesShut';
import type { GameState, Person } from './types';
import { idesCame } from './timeline';
import { townShut } from './place';
import { EVENTS, fitting, openingText, rollOpening, type EventDef, type Opening } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, pick, rand } from './rng';
import { designateBar, addOpinion, addYears, age, log, netWorth, player, shortName, stat, yearLabel, yearsBetween, inHand } from './util';
import { factionName, taxFarmers } from './factionNames';
import * as fx from './effects';
import { atWarWithRome, attitudeWord, foreignOf, foreignView, mightWord, powersNow, regardWord, rulerNow } from './foreignState';
import { POWER_DEFS, atSeat, bordersIn, civicPower, footingIn, rulerIn, seatIn, toSeat, type PowerDef } from '../data/powers';
import { PROVINCES, isRomanIn, provinceNameIn } from '../data/world';
import { courtWays, godsIn, goodsIn } from '../data/courtWays';
import { governorOf } from './provstate';
import { arcSoon } from './arcs';
import { isFreedman } from './libertusState';
import { MISSION_FLAGS, abroadSuccession, clearMission, closeRefuge, exileStart, houseRefuges, refugeOpen, refugeTaken, takeRefuge, writeRefuges, type Refuge } from './abroadState';
import { hostNames, hostTown } from './hospites';
import { knowExterus, recordsNamed } from './exteri';
import { confined, exileAt, freeToGo, inExileCamp, postedAway, serving, settleExile } from './exsiliumState';
import { noteJourney } from './iterVitae';
import { edgeNote, tongueEdge } from './linguae';
import { kmFromRome, seatOfCommand } from './amiciExteri';
import { SCENE_CHANCE, TEMPLES_SHUT, seaSeason, stormOdds } from './iter';
import { crossingHint, crossingRaid, seaRaidLine } from './praedones';
import { pietas } from './religion';
import { isChristian } from './religionState';
import { asHistory } from '../data/histwars';
import { youngMan } from './station';
import { caesarInRome } from './presence';

// the succession lives in a module with no events, for engine/family.ts; the tests read it from here
export { abroadSuccession };

type Ctx = Record<string, string | number>;

const pct = (p: number) => `${Math.round(p * 100)}%`;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const now = (s: GameState) => s.stats.monthsPlayed;
const absAt = (s: GameState) => s.year * 12 + s.month; // ForeignPower.lastAt counts absolute months
const cap1 = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const yl = (s: GameState) => (s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`);
const den = (n: number) => `${n.toLocaleString('en-US')} denarii`;
/** A number for a line of text, with a true minus sign. */
const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);

/** Months between two letters to the same court. */
export const LETTER_GAP = 12;
/** A court's regard for you at which one of its nobles may offer you guest-friendship. */
export const HOSPES_REGARD = 40;
/** How long an embassy keeps you from Rome, and how long a hostile court can keep you waiting on top of it. */
export const MISSION_MONTHS = 4;
export const WAIT_MONTHS = 2;
/** At a hostile court a refusal keeps you waiting this often (once); otherwise you are sent home insulted. */
export const HOSTILE_WAIT = 0.5;
/** Months after one embassy offer before the next can come; then about one chance in twelve a month. */
const OFFER_GAP = 24;
const OFFER_CHANCE = 1 / 12;

/** The emperor whose business you go on: from 27 BC, a living princeps who is not you. */
export function emperor(s: GameState): Person | undefined {
  if (s.year < -27 || !s.princepsId || s.princepsId === s.playerId) return undefined;
  const p = s.people[s.princepsId];
  return p?.alive ? p : undefined;
}

// —— Naming the ruler ——
/** A queen reigning in her own right, as the dated list gives her. */
export const isQueen = (s: GameState, id: string): boolean => { const d = POWER_DEFS[id]; const h = d ? rulerIn(d, s.year, s.month) : undefined; return !!h?.queen && h.name === rulerNow(s, id); };
const his = (s: GameState, id: string) => (isQueen(s, id) ? 'her' : 'his');
const he = (s: GameState, id: string) => (isQueen(s, id) ? 'she' : 'he');
const him = (s: GameState, id: string) => (isQueen(s, id) ? 'her' : 'him');
function titleOf(s: GameState, id: string): string {
  const d = POWER_DEFS[id];
  if (!d) return 'king';
  const h = rulerIn(d, s.year, s.month);
  const title = (h && h.name === rulerNow(s, id) && h.title) || d.title;
  return isQueen(s, id) ? title.replace(/king/i, (m) => (m[0] === 'K' ? 'Queen' : 'queen')) : title;
}
/** How a line names the ruler of a power now: "King Jugurtha of Numidia"; a title that is a name of its own ("King of
 *  Kings") is left to theTitle, so the name reads in any sentence: "Orodes II of Parthia". */
/** Who speaks for a people with no ruler this year: its chiefs, or a Greek city's or league's council (R471). */
const chiefsOf = (d: PowerDef): string => (civicPower(d) ? `the council of ${d.people}` : `the chiefs of ${d.people}`);
export function rulerStyle(s: GameState, id: string): string {
  const d = POWER_DEFS[id];
  if (!d) return id;
  const name = rulerNow(s, id);
  if (!name) return chiefsOf(d);
  const t = titleOf(s, id);
  return /^[A-Z]/.test(t) ? `${name} of ${d.name}` : `${cap1(t)} ${name} of ${d.name}`;
}
/** The ruler named in the middle of a sentence. A king or queen keeps the title before the name ("King Micipsa of
 *  Numidia"), and a title that is a name of its own stays out ("Orodes II of Parthia"); any other title follows the
 *  article in lower case, as English writes it mid-sentence: "the high priest John Hyrcanus of Judaea", "the chief
 *  Vercingetorix of the Gauls" (a people of tribes has no land to be "of"). */
export function rulerMid(s: GameState, id: string): string {
  const d = POWER_DEFS[id];
  if (!d) return id;
  const name = rulerNow(s, id);
  if (!name) return chiefsOf(d);
  const t = titleOf(s, id);
  if (/^[A-Z]/.test(t)) return `${name} of ${d.name}`;
  if (/^(king|queen)$/i.test(t)) return `${cap1(t.toLowerCase())} ${name} of ${d.name}`;
  return `the ${t.toLowerCase()} ${name} of ${d.kind === 'tribes' ? d.people : d.name}`;
}
/** "the king", "the queen", "the King of Kings"; "the chiefs" for a people with no single ruler, "the council" for a
 *  Greek city or league that has no magistrate named this year (R471). */
const noOne = (id: string) => (POWER_DEFS[id] && civicPower(POWER_DEFS[id]) ? 'the council' : 'the chiefs');
const theTitle = (s: GameState, id: string) => (rulerNow(s, id) ? `the ${titleOf(s, id)}` : noOne(id));
/** The court a noble belongs to: "the court of King Jugurtha of Numidia", or the people itself. */
const courtOf = (s: GameState, id: string) => (rulerNow(s, id) ? (POWER_DEFS[id]?.kind === 'tribes' ? `the hall of ${rulerMid(s, id)}` : `the court of ${rulerMid(s, id)}`) : POWER_DEFS[id]?.people ?? id);
/** The powers with a ruler now, who can read a letter and receive an embassy. */
/** From 376 the Goths of these pages are inside the Empire, on the march or on the land the treaty of 382 gave them
 *  (Ammianus 31.4; Consularia Constantinopolitana): there is no court beyond the Danube to send a man to. */
const noCourt = (s: GameState, id: string): boolean => id === 'goths' && s.year >= 376;
const courts = (s: GameState): PowerDef[] => powersNow(s).filter((d) => !!rulerNow(s, d.id) && !noCourt(s, d.id));
const standsNow = (s: GameState, id: string) => powersNow(s).some((d) => d.id === id);
/** "hostile towards Rome", "allies of Rome": the attitude word as the end of a sentence about a people. */
const towards = (a: number) => { const w = attitudeWord(a); return /Rom/.test(w) ? w : `${w} towards Rome`; };
/** "their kingdom is strong", "their empire is at the height of its power". */
const strength = (d: PowerDef, might: number) => `their ${d.kind === 'tribes' ? 'people' : d.kind} is ${mightWord(might)}`;

// —— Senate favour, or Caesar's ——
const favourWord = (s: GameState, imp: boolean, d: number) => (imp && emperor(s) ? `Caesar's opinion ${sg(d)}` : `standing with the ${factionName(s, 'optimates')} ${sg(d)}`);
function favour(s: GameState, imp: boolean, d: number): string {
  const e = imp ? emperor(s) : undefined;
  if (e) { addOpinion(e, d, 'an embassy abroad'); return `Caesar's opinion ${sg(d)}`; }
  return fx.standing(s, 'optimates', d);
}

// —— The letter to a king ——
/** The gift that goes with a letter: 2,000 denarii to a broken people, 15,000 to a power at its height; from a man not in
 *  the Senate to a court that knows his house, a token (tokenGift). */
export const letterGift = (s: GameState, id: string): number => (tokenLetter(s, id) ? tokenGift(s) : Math.round((2000 + 130 * (foreignView(s, id)?.might ?? 40)) / 500) * 500);
/** A token from a young man to a court that already knows his house (a cloak, a jar of oil, a letter in his own hand):
 *  a tenth of his purse, rounded to 50, at least 100 denarii and at most 500. */
export const TOKEN_MIN = 100;
export const TOKEN_MAX = 500;
export const tokenGift = (s: GameState): number => clamp(Math.round(s.player.money / 10 / 50) * 50, TOKEN_MIN, TOKEN_MAX);
/** A man who is not a senator, writing where his house is known, sends a token and not a king's gift. */
export const tokenLetter = (s: GameState, id: string): boolean => !player(s).senator && knowsYou(s, id);
/** How much a letter raises a court's regard for you: 8, and half your oratory. */
export const letterRegard = (s: GameState): number => 8 + Math.floor(stat(player(s), 'oratory') / 2);
/** A token raises it half as much, rounded up. */
export const tokenRegard = (s: GameState): number => Math.ceil(letterRegard(s) / 2);
/** The regard this letter would win at this court. */
export const letterGain = (s: GameState, id: string): number => (tokenLetter(s, id) ? tokenRegard(s) : letterRegard(s));
/** The chance the ruler answers a letter in kind (a gift of his own, or a guest-friend at his court): better when his
 *  court already thinks well of you and of Rome, and when your name is great. Without a court: a court that does not
 *  know you. */
export function letterAnswerOdds(s: GameState, id?: string): number {
  const f = id ? foreignView(s, id) : undefined;
  return clamp(0.2 + (f?.you ?? 0) / 300 + (f?.attitude ?? 0) / 500 + Math.min(0.1, player(s).dignitas / 2000), 0.05, 0.6);
}
/** The coin sent back for a gift: three-quarters of it (to the hundred; for a token, down to the five). */
const returnFor = (g: number, token: boolean) => (token ? Math.floor((g * 0.75) / 5) * 5 : Math.round((g * 0.75) / 100) * 100);
/** The coin a king sends back when he answers with money: three-quarters of your gift. */
export const letterReturn = (s: GameState, id: string): number => returnFor(letterGift(s, id), tokenLetter(s, id));
/** Dignitas from the goods sent in answer: 2 for a king's gift, 1 for a token's. */
const goodsDignitas = (token: boolean) => (token ? 1 : 2);
/** A court that knows your house: its regard for you is 10 or more, or your guest-friend is there (an inherited tie,
 *  engine/tieAbroad.ts, or one you made). A young man with no seat in the Senate and no great fortune can write there. */
const knowsYou = (s: GameState, id: string): boolean => { const f = foreignView(s, id); return !!f && (!!f.friend || (f.you ?? 0) >= 10); };
/** A senator or a rich man may write to any king; anyone else only to a court that knows his house. */
const greatName = (s: GameState): boolean => !!player(s).senator || netWorth(s) >= 50_000;
/** Where a letter can go: a ruler's court, or a people with no ruler this year that knows your house, whose chiefs read
 *  it, or your guest-friend among them. */
const letterTargets = (s: GameState): PowerDef[] => powersNow(s).filter((d) => !!rulerNow(s, d.id) || knowsYou(s, d.id));
/** Who reads the letter and answers it: the ruler; for a people with no ruler, your guest-friend there, else the chiefs. */
function reader(s: GameState, id: string): { who: string; plural: boolean; pos: string; name: string } {
  const d = POWER_DEFS[id];
  const r = rulerNow(s, id);
  if (r) return { who: theTitle(s, id), plural: false, pos: his(s, id), name: r };
  const f = foreignView(s, id)?.friend;
  if (f) return { who: f, plural: false, pos: 'his', name: f };
  return { who: noOne(id), plural: true, pos: 'their', name: cap1(chiefsOf(d)) };
}
/** The letter's address, for its line in the list: the ruler, your guest-friend among his people, or their chiefs. */
const addressLabel = (s: GameState, d: PowerDef): string => (rulerNow(s, d.id) ? rulerStyle(s, d.id)
  : foreignView(s, d.id)?.friend ? `Your guest-friend ${foreignView(s, d.id)!.friend} among ${d.people}${civicPower(d) ? '' : ', who follow no one man this year'}` : `${cap1(chiefsOf(d))}${civicPower(d) ? '' : ', who follow no one man this year'}`);
// —— a letter from a province or from exile (R465) ——
// A governor wrote to the kings on his frontier (Cicero from Cilicia to Deiotarus and Ariobarzanes: Letters to Friends
// 15.2, 15.4), and an exile to the princes near the court or the city that sheltered him (Ovid from Tomis to King Cotys
// of Thrace: Letters from Pontus 2.9); a man relegated to an island wrote to none.
/** The province whose frontier an exile at one of the free cities looks across (exsiliumState.ts seats). */
const SEAT_PROVINCE: Record<string, string> = { massilia: 'gallia_transalpina', rhodes: 'asia', smyrna: 'asia', mytilene: 'asia', athens: 'macedonia', thessalonica: 'macedonia' };
/** The free cities that are courts of their own while they stand (data/powersGraecia.ts, R471): an exile at Massilia
 *  or Rhodes lives among the Massiliots or the Rhodians, as Milo lived at Massilia (Dio 40.54.3). */
const SEAT_POWER: Record<string, string> = { massilia: 'massilia', rhodes: 'rhodes' };
/** The court an exile lives among: the court that took him in, the free city of his exile while it stands, or the
 *  people of the guest-friend whose town he moved to. */
function hostPower(s: GameState): string | undefined {
  const c = s.sflags.refugeCourt;
  if (c) return c;
  const at = s.sflags.exsAt ?? '';
  const free = SEAT_POWER[at];
  if (free) return standsNow(s, free) ? free : undefined;
  if (!at.startsWith('town:')) return undefined;
  const town = at.slice(5);
  return Object.keys(s.foreign ?? {}).find((id) => { const f = s.foreign?.[id]; return !!f?.friend && !!POWER_DEFS[id] && hostTown(id, f.friend, s.year) === town; });
}
/** The frontier an exile's letters cross: the provinces his host court borders, or the province of his free city;
 *  undefined when he lives nowhere the game knows (a withdrawal: he went where he pleased). */
function exileMarches(s: GameState): string[] | undefined {
  const host = hostPower(s);
  const p = SEAT_PROVINCE[s.sflags.exsAt ?? ''];
  if (host) { const d = POWER_DEFS[host]; const b = d ? bordersIn(d, s.year) : []; return p && !b.includes(p) ? [...b, p] : b; }
  return p ? [p] : undefined;
}
/** Why a governor or an exile cannot write to this court; undefined when he can (or is neither). */
function reachBar(s: GameState, d: PowerDef): string | undefined {
  const cmd = s.player.command;
  if (player(s).exiled) {
    if (confined(s)) return 'You are relegated to an island: no letter of yours goes to a king.';
    const host = hostPower(s);
    if (host === d.id) return civicPower(d) ? `You live among ${d.people}: you speak to their magistrates in their own council house, not by letter.` : `You live among ${d.people}: you speak to ${theTitle(s, d.id)} at ${his(s, d.id)} own table, not by letter.`;
    const m = exileMarches(s);
    if (m && !bordersIn(d, s.year).some((p) => m.includes(p))) return `In exile you can write only to your hosts' neighbours, and ${d.people} are not among them.`;
    if (!m && !knowsYou(s, d.id)) return `In exile, with no host to send your letters on, you can write only where your house is known.`;
  } else if (cmd && !bordersIn(d, s.year).includes(cmd.province)) {
    return `Governing ${provinceNameIn(cmd.province, s.year)}, you write only to the kings on its frontier, and ${d.people} are not on it.`;
  }
  return undefined;
}
/** The action's own bar for a governor or an exile with no court in reach, saying what his letters may reach. */
function reachBlocked(s: GameState): string | null {
  const pc = player(s), cmd = s.player.command;
  if (!pc.exiled && !cmd) return null;
  if (letterTargets(s).some((d) => !reachBar(s, d))) return null;
  if (pc.exiled) return confined(s) ? 'You are relegated to an island: no letter of yours goes to a king.' : 'In exile you can write only to the courts near the people who shelter you, and no court there can read a letter from you now.';
  return `Governing ${provinceNameIn(cmd!.province, s.year)}, you write only to the kings on its frontier, and none reigns there now.`;
}
/** Where the answer's goods are carried: to your house in Rome, to your exile, or to your seat in the province. */
function goodsTo(s: GameState): string {
  if (player(s).exiled) return `carried to you ${exileAt(s) || 'in exile'}, where your hosts can see that kings still remember you`;
  if (s.player.command) return `carried to your residence ${atSeat(seatOfCommand(s))}, where the whole province can see it`;
  return 'carried to your house through the streets where all Rome can see it';
}
function letterBar(s: GameState, d: PowerDef): string | undefined {
  if (atWarWithRome(s, d.id)) return `Rome is at war with ${d.people}: a letter to them now would be read as treason.`;
  const reach = reachBar(s, d);
  if (reach) return reach;
  if (!greatName(s) && !knowsYou(s, d.id)) return `No one at ${courtOf(s, d.id)} knows your house: until you sit in the Senate or are worth 50,000 denarii, you can write only where your family is known.`;
  const at = s.flags[`abroadLetter_${d.id}`];
  if (at !== undefined && now(s) - at < LETTER_GAP) {
    const ago = now(s) - at, wait = LETTER_GAP - ago;
    return `You wrote to ${d.name} ${ago === 0 ? 'this month' : `${ago} month${ago === 1 ? '' : 's'} ago`}: another letter so soon would read as begging (wait ${wait} more month${wait === 1 ? '' : 's'}).`;
  }
  const g = letterGift(s, d.id);
  if (s.player.money < g) return tokenLetter(s, d.id) ? `Even a token costs ${den(g)}, and you ${inHand(s)}.` : `The gift costs ${den(g)}.`;
  return undefined;
}
function letterDetail(s: GameState, d: PowerDef): string {
  const f = foreignView(s, d.id)!;
  const y = f.you ?? 0;
  const token = tokenLetter(s, d.id);
  const to = Math.min(100, y + letterGain(s, d.id));
  const r = reader(s, d.id);
  const tie = !f.friend && to >= HOSPES_REGARD ? `, or the offer of a guest-friend among ${r.pos === 'their' ? 'them' : `${r.pos} people`}` : '';
  const gift = token
    ? `A token, as a young man of a house they know may send: ${den(letterGift(s, d.id))} (a tenth of your purse, ${TOKEN_MIN}–${TOKEN_MAX}), for half a full letter's regard`
    : `Gift ${den(letterGift(s, d.id))}`;
  return `${gift}. Their regard for you ${f.you === undefined ? 'none yet' : num(y)} → ${num(to)}. ${pct(letterAnswerOdds(s, d.id))} ${r.who} answer${r.plural ? '' : 's'} in kind: coin (+${den(letterReturn(s, d.id))}) or goods of ${r.pos} country (+${goodsDignitas(token)} dignitas), even chances${tie}. ${regardWord(f.you)}`;
}
function letterAnswer(s: GameState, d: PowerDef, g: number, token: boolean): string {
  const f = foreignOf(s, d.id);
  const r = reader(s, d.id);
  const verb = r.plural ? 'answer' : 'answers';
  const ruled = !!rulerNow(s, d.id);
  if (!f.friend && (f.you ?? 0) >= HOSPES_REGARD && s.flags.abroadHospesYear !== s.year) {
    queueHospes(s, d.id);
    return `${r.name} ${verb} within the season, and the letter names a man of ${ruled ? `${r.pos} court` : 'their people'} who would be your guest-friend`;
  }
  if (chance(s, 0.5)) {
    const words = ruled && d.kind !== 'tribes' ? 'a letter in Greek full of compliments' : token ? 'a few kind words for a young man of your house' : 'a letter full of thanks';
    return fx.join(`${r.name} ${verb} with ${token ? 'a little coin of ' + (r.plural ? 'their' : r.pos) + ' own' : 'a gift of coin'}, and ${words}`, fx.money(s, returnFor(g, token)));
  }
  const goods = d.goods.length ? pick(s, d.goods) : `the best ${r.pos} country makes`;
  return token
    ? fx.join(`${r.name} ${verb} with a small gift: ${goods}, enough for your friends to see that you are known abroad`, fx.dignitas(s, goodsDignitas(token)))
    : fx.join(`${r.name} ${verb} with a gift: ${goods}, ${goodsTo(s)}`, fx.dignitas(s, goodsDignitas(token)));
}
/** What a young man sends with a token letter. */
const TOKENS = ['a cloak of good Apulian wool', 'a jar of the best oil of Venafrum', 'a silver cup that was your grandfather\'s', 'a pair of good hunting dogs'];

ACTIONS.push({
  id: 'abroad_letter', name: 'Write to a Ruler Abroad', category: 'social',
  desc: 'Write to a ruler beyond the frontier, and send a gift worthy of his court; where a people has no king, write to its chiefs or to your guest-friend among them. Kings remember the Romans who remember them, and a name known at a foreign court is worth something in the Senate and more in an embassy.',
  visible: (s) => { const pc = player(s); return pc.alive && age(s, pc) >= 16 && (greatName(s) || letterTargets(s).some((d) => knowsYou(s, d.id))); },
  // a governor writes to the kings on his frontier, an exile to his hosts' neighbours (R465: the generic bars of
  // actions.ts let this letter through, and these say what it may reach)
  blocked: (s) => (letterTargets(s).length ? reachBlocked(s) : 'No king reigns beyond the frontier this year to read a letter from you.'),
  odds: (s, arg) => letterAnswerOdds(s, arg),
  gain: (s) => `Their regard for you +${letterRegard(s)} (8, and half your oratory; at most 100). The gift is 2,000–15,000 denarii by the court's might; a man not in the Senate writing where his house is known sends a token instead, ${TOKEN_MIN}–${TOKEN_MAX} denarii (a tenth of his purse), for +${tokenRegard(s)}. If the ruler (or, where no one rules, the chiefs or your guest-friend) answers: coin worth three-quarters of your gift, or goods (+2 dignitas; +1 for a token), or a guest-friend at his court once their regard reaches ${HOSPES_REGARD}.`,
  arg: {
    kind: 'route', label: 'To which court?',
    options: (s) => letterTargets(s).map((d) => ({ value: d.id, label: `${addressLabel(s, d)} (${tokenLetter(s, d.id) ? 'a token' : 'gift'} ${den(letterGift(s, d.id))})`, detail: letterDetail(s, d), disabled: letterBar(s, d) })),
  },
  run: (s, arg) => {
    const d = arg ? POWER_DEFS[arg] : undefined;
    if (!d || !letterTargets(s).some((x) => x.id === d.id)) return 'That court is not open to you now.';
    const bar = letterBar(s, d);
    if (bar) return bar;
    const token = tokenLetter(s, d.id);
    const g = letterGift(s, d.id);
    const gain = letterGain(s, d.id);
    const p = letterAnswerOdds(s, d.id); // the odds the player was shown, before the letter changes them
    const f = foreignOf(s, d.id);
    const before = f.you ?? 0;
    f.you = Math.min(100, before + gain);
    f.lastAt = absAt(s);
    s.flags[`abroadLetter_${d.id}`] = now(s);
    const r = reader(s, d.id);
    const to = rulerNow(s, d.id) ? `${rulerMid(s, d.id)} ${atSeat(seatIn(d, s.year).name)}`
      : f.friend ? `your guest-friend ${f.friend} ${atSeat(hostTown(d.id, f.friend, s.year))}, for ${chiefsOf(d)} to hear` : `${chiefsOf(d)}, by a trader going to ${seatIn(d, s.year).name}`;
    const sent = token ? `in your own hand, and send what a ${youngMan(s)} of your house can: ${pick(s, isFreedman(s) ? TOKENS.filter((x) => !/grandfather/.test(x)) : TOKENS)}` : 'and send a gift worthy of the court';
    const head = fx.join(`You write to ${to}, ${sent}`, fx.money(s, -g), `their regard for you ${sg(f.you - before)} (now ${num(f.you)})`);
    return chance(s, p) ? fx.join(head, letterAnswer(s, d, g, token)) : fx.join(head, `No answer comes this season: ${r.who} ${r.plural ? 'keep' : 'keeps'} ${r.pos} own counsel (${pct(p)} chance of a reply)`);
  },
});

// —— A guest-friend across the frontier ——
// The names (HOSPITES) and towns of the nobles who could be your guest-friend are in engine/hospites.ts.
export { HOST_LISTS, hostNames, hostTown } from './hospites';

const HOSPES_OPEN: Opening[] = [
  { text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${String(c.name)}, a noble of ${courtOf(s, d.id)}, writes to you from ${hostTown(d.id, String(c.name), s.year)}. Your name is spoken well there, he says, and he would count it an honour to be your guest-friend, as great men of his country and of Rome have been before. With the letter comes half of a small bronze token, cut to fit the half he keeps.`; } },
  { ok: (s) => s.player.inRome, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${String(c.name)} comes to Rome among the envoys of ${d.people}, and calls at your house the morning after the Senate hears them. He has heard your name in ${hostTown(d.id, String(c.name), s.year)}. Before he leaves he takes out a little bronze tablet shaped like two clasped hands, breaks it cleanly in two, and holds out one half.`; } },
  { text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `A traveller from ${hostTown(d.id, String(c.name), s.year)} brings you a letter and a gift of the country: ${String(c.name)}, a man of rank at ${courtOf(s, d.id)}, offers you his house as yours, and asks for yours as his. "Let our sons be friends, as we will be," he writes, and seals it with half of a broken token.`; } },
];

function queueHospes(s: GameState, id: string): void {
  s.flags.abroadHospesYear = s.year; // at most one such offer a year, from any court
  // never a man the house knows already, under his own name or a longer label (R501: Estopeles, dead since 200 BC)
  const names = hostNames(s, id);
  // (when every name is known, one is used again for another man only when nobody alive could have met the first: a guest
  // your house had brought to Rome and housed wrote two years later as a stranger, R701b)
  const unmet = names.filter((n) => !recordsNamed(s, id, n).length);
  const fresh = unmet.length ? unmet : names.filter((n) => recordsNamed(s, id, n).every((x) => s.year - x.since > 90));
  if (!fresh.length) return;
  const c: Ctx = { pid: id, name: pick(s, fresh) };
  c.o = rollOpening(s, 'abroad_hospes', HOSPES_OPEN, c);
  s.pending.push({ eventId: 'abroad_hospes', ctx: c });
}

// —— The embassy ——
/** A court the Senate (or Caesar) would send envoys to: wary or hostile to Rome, or a client of Rome, and not at war. */
export function embassyCourts(s: GameState): PowerDef[] {
  return courts(s).filter((d) => !atWarWithRome(s, d.id) && ((foreignView(s, d.id)?.attitude ?? 0) <= -10 || footingIn(d, s.year) === 'client'));
}
/** A senator of 30 or more in Rome, free of office, command, posts and candidacy, whom the House could send. */
export function envoyReady(s: GameState): boolean {
  const pc = player(s);
  return pc.alive && pc.senator && age(s, pc) >= 30 && !pc.exiled && s.player.inRome && !s.player.command && !s.player.soldier && !s.player.post && !s.player.staffPost
    && !s.player.candidacy && !pc.currentOffice && s.princepsId !== s.playerId
    && !Object.values(s.electedNext ?? {}).some((ids) => ids.includes(s.playerId)); // a magistrate-designate enters his office in Rome
}
const friendEdge = (s: GameState, id: string) => (foreignView(s, id)?.friend ? 0.1 : 0);
/** Speak plainly, as instructed: oratory, against a court's pride and its strength. Your guest-friend there +10%; their
 *  tongue spoken, with no interpreter between you and the king, +5% working or +10% fluent (engine/linguae.ts, R472). */
export function plainOdds(s: GameState, id: string): number {
  const f = foreignView(s, id);
  return clamp(0.35 + stat(player(s), 'oratory') * 0.03 + (f?.attitude ?? 0) / 400 - ((f?.might ?? 40) - 40) / 400 + friendEdge(s, id) + tongueEdge(s, id), 0.05, 0.9);
}
/** Flatter the ruler and his ministers: intrigue, and what the court already thinks of you. Guest-friend +10%; their
 *  tongue spoken +5% working or +10% fluent (engine/linguae.ts). */
export function flatterOdds(s: GameState, id: string): number {
  const f = foreignView(s, id);
  return clamp(0.3 + stat(player(s), 'intrigue') * 0.035 + (f?.you ?? 0) / 400 + friendEdge(s, id) + tongueEdge(s, id), 0.05, 0.9);
}
/** Threaten him with Rome's legions: martial and dignitas, much worse at a strong court. Guest-friend +10%. A strong
 *  court also lowers the ceiling (R458): no general's name makes threats a sure thing before a king at the height of his
 *  power (85% at might 40 or less, 55% at 70, 35% at 90). Orodes' envoys told Crassus that if Rome had sent his army,
 *  the war would be without truce (Plutarch, Crassus 18.1–2). */
export function threatOdds(s: GameState, id: string): number {
  const f = foreignView(s, id);
  const might = f?.might ?? 40;
  const ceiling = clamp(0.85 - Math.max(0, might - 40) / 100, 0.3, 0.85);
  return clamp(0.25 + stat(player(s), 'martial') * 0.025 + Math.min(0.2, player(s).dignitas / 1000) - (might - 40) / 150 + friendEdge(s, id), 0.05, ceiling);
}
/** A gift of your own at the audience: 3,000 denarii to a broken court, 18,000 to one at its height. Certain. */
export const audienceGift = (s: GameState, id: string): number => Math.round((3000 + 150 * (foreignView(s, id)?.might ?? 40)) / 500) * 500;
/** Every chance the scenes of this file roll with, for the hints and the UI. */
export const abroadOdds = { letter: letterAnswerOdds, plain: plainOdds, flatter: flatterOdds, threat: threatOdds, wait: HOSTILE_WAIT };
const hostileCourt = (s: GameState, id: string) => (foreignView(s, id)?.attitude ?? 0) <= -30;

const OFFER_OPEN: Opening[] = [
  { ok: (_s, c) => !c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `The Senate has heard enough about ${d.people}, and likes none of it. It votes to send three envoys to ${rulerMid(s, d.id)} ${atSeat(seatIn(d, s.year).name)}, to tell ${him(s, d.id)} in person what the Roman people expect of ${him(s, d.id)}; and when the consul reads out the names, yours is the second.`; } },
  { ok: (_s, c) => !c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `A lictor finds you at the baths: the consul asks for you at the Senate house. The conduct of ${rulerMid(s, d.id)} is before the House, and the fathers want it told to ${his(s, d.id)} face. Three envoys are to go, and the consul proposes you; nobody objects, which is how such honours are given.`; } },
  { ok: (_s, c) => !c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `"Who here knows ${d.people}?" asks the presiding consul, and an old senator who owes you a favour says your name. Before the light goes, the House has voted three envoys to ${rulerMid(s, d.id)}, with you among them.`; } },
  { ok: (_s, c) => !!c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `Caesar is sending a mission to ${rulerMid(s, d.id)} ${atSeat(seatIn(d, s.year).name)}, and the word comes from the Palace: he wants you among the companions who go with his envoy.`; } },
  { ok: (_s, c) => !!c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `A freedman of Caesar's household brings a note in Caesar's own hand. ${cap1(courtOf(s, d.id))} needs watching, and Caesar's envoy needs men of rank about him. You are to be one of his companions.`; } },
  { ok: (s, c) => { const pr = s.people[s.princepsId ?? '']; return !!c.imp && !!pr && caesarInRome(s, pr); }, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `At the morning greeting Caesar draws you aside. Envoys are going to ${rulerMid(s, d.id)}, and he wants a man at their side whose report he can trust. "Go with them, and tell me what you see."`; } },
];

/** The sort of court an audience is held at: a king's or queen's, a people's chiefs, or a city's council (a city with a
 *  king, as Palmyra had, keeps a king's court). */
type CourtSort = 'royal' | 'tribes' | 'council';
function courtSort(s: GameState, c: Ctx): CourtSort {
  const d = POWER_DEFS[String(c.pid)];
  if (d?.kind === 'tribes') return 'tribes';
  if ((d?.kind === 'city' || d?.kind === 'league') && !/^(king|queen)$/i.test(titleOf(s, d.id))) return 'council';
  return 'royal';
}
const sortIs = (s: GameState, c: Ctx, ...sorts: CourtSort[]) => sorts.includes(courtSort(s, c));
const attOf = (s: GameState, c: Ctx) => foreignView(s, String(c.pid))?.attitude ?? 0;
/** Where an audience is held: a setting that fits the court (no hunt for a city's council, no throne for a people's
 *  chiefs), never one of the last two shown in a life (rollAudience). A people of tribes settles war and peace at a feast
 *  (Tacitus, Germania 22), its chief men about the leader in a ring by rank (Posidonius in Athenaeus 4.152a–b), and its
 *  armed assembly cheers what it likes with a clash of spears and drowns the rest in a murmur (Germania 11; Caesar,
 *  Gallic War 7.21). The first five keep their places for old saves. */
const AUDIENCE_OPEN: Opening[] = [
  { ok: (s, c) => !c.w && sortIs(s, c, 'royal'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${cap1(seatIn(d, s.year).name)}. You are received in a long hall full of courtiers, and ${rulerMid(s, d.id)} hears you from a raised throne, with ${his(s, d.id)} ministers about ${him(s, d.id)} and ${his(s, d.id)} guards along the walls.`; } },
  { ok: (s, c) => !c.w && sortIs(s, c, 'royal'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${rulerStyle(s, d.id)} receives you not in ${his(s, d.id)} palace but on the road to a hunt, on horseback, as though Rome's envoys were one more amusement of the season. ${cap1(his(s, d.id))} nobles rein in around you to listen.`; } },
  { ok: (s, c) => !c.w && attOf(s, c) <= -10 && sortIs(s, c, 'royal', 'council'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `You are kept three days among the petitioners ${atSeat(seatIn(d, s.year).name)} before you are called in, and when you are, ${rulerMid(s, d.id)} keeps you standing.`; } },
  { ok: (s, c) => !c.w && attOf(s, c) > -10 && sortIs(s, c, 'royal'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${rulerStyle(s, d.id)} comes down from ${his(s, d.id)} throne to greet you and has you seated beside ${him(s, d.id)}; every courtier in the hall ${atSeat(seatIn(d, s.year).name)} watches how ${he(s, d.id)} treats Rome.`; } },
  { ok: (_s, c) => !!c.w, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `Two months on, after the presents of every other embassy have been received and admired, ${rulerMid(s, d.id)} sends for you at last.`; } },
  // a banquet
  { ok: (s, c) => !c.w && sortIs(s, c, 'royal'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${rulerStyle(s, d.id)} will not talk business before dinner. You are given the place of honour at a banquet in the palace ${atSeat(seatIn(d, s.year).name)}, and Rome's message is heard between the courses, while the musicians wait at the door.`; } },
  // the court's law-day
  { ok: (s, c) => !c.w && sortIs(s, c, 'royal', 'council'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return courtSort(s, c) === 'royal'
    ? `It is the day ${rulerMid(s, d.id)} sits in judgement, and you are heard at the palace gate ${atSeat(seatIn(d, s.year).name)} between a quarrel over a boundary stone and a charge of murder, with half the city listening.`
    : `It is a court day ${atSeat(seatIn(d, s.year).name)}, and you are heard in the market place between a quarrel over a boundary stone and a charge of murder, with ${rulerMid(s, d.id)} on the magistrates' bench and half the city listening.`; } },
  // a temple feast
  { ok: (s, c) => !c.w && sortIs(s, c, 'royal', 'council'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `You reach ${seatIn(d, s.year).name} on the great feast of its god, and ${rulerMid(s, d.id)} hears you in the temple court after the sacrifice, with the smoke still going up and the priests listening to every word.`; } },
  // a review of troops
  { ok: (s, c) => !c.w && sortIs(s, c, 'royal', 'tribes'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return courtSort(s, c) === 'royal'
    ? `${rulerStyle(s, d.id)} hears you on the parade ground outside ${seatIn(d, s.year).name}, while ${his(s, d.id)} army passes in review, horse and foot, as though Rome's envoys should see what Rome would face.`
    : `${rulerStyle(s, d.id)} hears you in an open meadow, while ${his(s, d.id)} warriors ride past in their arms, shouting, as though Rome's envoys should see what Rome would face.`; } },
  // a garden
  { ok: (s, c) => !c.w && sortIs(s, c, 'royal'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `You are taken not to the hall but to the gardens of the palace ${atSeat(seatIn(d, s.year).name)}, where ${rulerMid(s, d.id)} walks among ${his(s, d.id)} fruit trees and hears you out beside the fishponds, with two ministers in earshot and no one else.`; } },
  // the sickroom
  { ok: (_s, c) => !c.w, text: (s, c) => { const d = POWER_DEFS[String(c.pid)], k = courtSort(s, c); return `${rulerStyle(s, d.id)} is unwell, and ${k === 'royal' ? 'the court' : k === 'tribes' ? 'the hall' : 'the city'} speaks of it in lowered voices. You are brought in to ${his(s, d.id)} bedside and heard there, with the ${k === 'tribes' ? 'healers' : 'physicians'} waiting at the door.`; } },
  // a people's chiefs: the feast, the armed assembly, the hunt, a hostile welcome
  { ok: (s, c) => !c.w && sortIs(s, c, 'tribes'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${rulerStyle(s, d.id)} hears Rome's business where ${d.people} settle such things, at a feast. You sit in the ring of chief men about ${him(s, d.id)}, each in the place his rank gives him, while the meat and the drink go round and the talk turns from hunting to war and peace and back.`; } },
  { ok: (s, c) => !c.w && sortIs(s, c, 'tribes'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `The chief men of ${d.people} meet under the open sky, armed, and ${rulerMid(s, d.id)} has you heard before them all. What pleases them they cheer with a clash of spears; what does not, they drown in a murmur.`; } },
  { ok: (s, c) => !c.w && sortIs(s, c, 'tribes'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${rulerStyle(s, d.id)} will not keep ${his(s, d.id)} hounds waiting for Rome. You are heard out on the hunting grounds, on horseback among the huntsmen, as though Rome's envoys were one more quarry of the season, and ${his(s, d.id)} chief men rein in around you to listen.`; } },
  // a city's council: its council house, its walls
  { ok: (s, c) => !c.w && sortIs(s, c, 'council'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${cap1(seatIn(d, s.year).name)}. You are heard in the council house before the elders of the city, and ${rulerMid(s, d.id)} answers for them, while clerks take down every word.`; } },
  { ok: (s, c) => !c.w && sortIs(s, c, 'council'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${rulerStyle(s, d.id)} has no time for a hall. You are heard walking the walls of ${seatIn(d, s.year).name}, where masons are at work on the towers, and every word is said over the noise of the hammers.`; } },
  // kept waiting: two more ways the summons comes at last
  { ok: (s, c) => !!c.w && sortIs(s, c, 'royal', 'council'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `The weeks go by in the guest-house ${atSeat(seatIn(d, s.year).name)}, with the presents of other embassies carried past your door; then one morning, before you have dressed, word comes that ${rulerMid(s, d.id)} will hear Rome now.`; } },
  { ok: (_s, c) => !!c.w, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `You have watched every other embassy go in before you, and Rome's presents have gathered dust in your lodging. At last a summons comes, as curt as an insult: ${rulerMid(s, d.id)} will see you today.`; } },
  { ok: (s, c) => !c.w && attOf(s, c) <= -10 && sortIs(s, c, 'tribes'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `You are left three days by the gate, among the dogs and the staring children, before you are called in; and when you are, ${rulerMid(s, d.id)} keeps you standing.`; } },
];

/** Choose the audience's setting: one that fits, never one of the last two shown in a life when another fits (kept in
 *  flags.open_abroad_audience and open_abroad_audience2). Call when queuing. */
export function rollAudience(s: GameState, c: Ctx): number {
  const fits = fitting(AUDIENCE_OPEN, s, c);
  const last = s.flags.open_abroad_audience, before = s.flags.open_abroad_audience2;
  const fresh = fits.filter((i) => i !== last && i !== before);
  const pool = fresh.length ? fresh : fits.length > 1 ? fits.filter((i) => i !== last) : fits;
  const v = pool.length ? pool[Math.floor(rand(s) * pool.length)] : 0;
  if (last !== undefined) s.flags.open_abroad_audience2 = last;
  s.flags.open_abroad_audience = v;
  return v;
}

function queueAudience(s: GameState, id: string): void {
  const c: Ctx = { pid: id, w: s.flags.abroadWaited ? 1 : 0 };
  c.o = rollAudience(s, c);
  s.flags.abroadQueued = 1;
  s.pending.push({ eventId: 'abroad_audience', ctx: c });
}

/** Move a court's attitude to Rome and its regard for you, and your dignitas, keeping the embassy's totals. */
function moveCourt(s: GameState, id: string, att: number, you: number, dig: number): string {
  const d = POWER_DEFS[id];
  const f = foreignOf(s, id);
  const a0 = f.attitude, y0 = f.you ?? 0, d0 = player(s).dignitas;
  f.attitude = clamp(a0 + att, -100, 100);
  f.you = clamp(y0 + you, -100, 100);
  f.lastAt = absAt(s);
  const dg = fx.dignitas(s, dig);
  if (s.sflags.abroadMission === id) {
    s.flags.abroadAtt = (s.flags.abroadAtt ?? 0) + (f.attitude - a0);
    s.flags.abroadYou = (s.flags.abroadYou ?? 0) + (f.you - y0);
    s.flags.abroadDig = (s.flags.abroadDig ?? 0) + (player(s).dignitas - d0);
  }
  return fx.join(`attitude of ${d.people} to Rome ${sg(f.attitude - a0)} (now ${num(f.attitude)})`, `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`, dg);
}

/** A refusal at a hostile court: kept waiting (once) or sent home insulted. `hostile` is read before the refusal. */
function refusedAt(s: GameState, c: Ctx, hostile: boolean): string {
  const id = String(c.pid);
  const d = POWER_DEFS[id];
  if (!hostile) { s.flags.abroadDone = 1; return ''; }
  if (!c.w && chance(s, HOSTILE_WAIT)) {
    s.flags.abroadWaited = 1;
    delete s.flags.abroadQueued;
    s.flags.abroadAudienceAt = now(s) + WAIT_MONTHS;
    s.flags.abroadReturnAt = (s.flags.abroadReturnAt ?? now(s)) + WAIT_MONTHS;
    return `${cap1(theTitle(s, id))} will not see you again for ${WAIT_MONTHS} months: you wait ${atSeat(seatIn(d, s.year).name)}, and Rome waits for you (home ${WAIT_MONTHS} months later)`;
  }
  s.flags.abroadDone = 1;
  s.flags.abroadReturnAt = Math.min(s.flags.abroadReturnAt ?? now(s) + 1, now(s) + 1);
  return fx.join('You are sent home insulted, with your gifts returned unopened and a jeer from the guards at the gate', moveCourt(s, id, -5, 0, -6));
}
const failTail = (s: GameState, c: Ctx) => (!hostileCourt(s, String(c.pid)) ? ''
  : c.w ? '. Already kept waiting once: a refusal now sends you home insulted (attitude −5, dignitas −6 more)'
    : `. At a hostile court a refusal means ${pct(HOSTILE_WAIT)} ${he(s, String(c.pid))} keeps you waiting ${WAIT_MONTHS} more months for another audience, else you are sent home insulted (attitude −5, dignitas −6 more)`);
const missionOn = (s: GameState, c: Ctx) => s.sflags.abroadMission === String(c.pid);
const imperial = (s: GameState) => !!s.flags.abroadImp && !!emperor(s);
const masters = (s: GameState) => (imperial(s) ? 'Caesar' : 'the Senate');

function startMission(s: GameState, c: Ctx): string {
  const id = String(c.pid);
  const d = POWER_DEFS[id];
  for (const k of MISSION_FLAGS) delete s.flags[k];
  s.sflags.abroadMission = id;
  noteJourney(s, id, 'embassy', rulerMid(s, id)); // the map of a life (engine/iterVitae.ts, R463)
  s.flags.abroadFrom = now(s);
  s.flags.abroadImp = c.imp ? 1 : 0;
  s.flags.abroadAudienceAt = now(s) + 1;
  s.flags.abroadReturnAt = now(s) + MISSION_MONTHS;
  s.player.inRome = false;
  return fx.join(`You set out for ${seatIn(d, s.year).name} with the other envoys, a train of slaves and the gifts of ${c.imp ? 'Caesar' : 'the Roman people'}. You will be away ${MISSION_MONTHS} months`, fx.health(s, -3));
}

function comeHome(s: GameState): void {
  const id = s.sflags.abroadMission!;
  const d = POWER_DEFS[id];
  const pc = player(s);
  if (!pc.exiled && !postedAway(s)) s.player.inRome = true;
  const months = now(s) - (s.flags.abroadFrom ?? now(s));
  const f = foreignView(s, id);
  if (!d || !f) { clearMission(s); return; }
  if (s.flags.abroadDone) {
    const att = s.flags.abroadAtt ?? 0, you = s.flags.abroadYou ?? 0, dig = s.flags.abroadDig ?? 0;
    log(s, `You are home from ${d.name} after ${months} months. The embassy all told: the attitude of ${d.people} to Rome ${sg(att)} (now ${num(f.attitude)}, ${attitudeWord(f.attitude)}), their regard for you ${sg(you)} (now ${num(f.you ?? 0)}), your dignitas ${sg(dig)}.`, att >= 0 ? 'good' : 'bad');
    s.player.houseHistory.push(`${yl(s)}: ${pc.praenomen} ${pc.nomen} went as envoy to ${rulerMid(s, id)}.`);
  } else log(s, `You are home from ${d.name} after ${months} months, with nothing done: the embassy came to nothing before you were ever heard.`, 'info');
  clearMission(s);
}

function missionMonth(s: GameState): void {
  const id = s.sflags.abroadMission!;
  const pc = player(s);
  if (pc.exiled) { clearMission(s); return; } // a sentence at home ends any embassy
  const t = now(s);
  const waiting = s.pending.some((e) => e.eventId === 'abroad_audience');
  if (!s.flags.abroadQueued && !s.flags.abroadDone && t >= (s.flags.abroadAudienceAt ?? t)) {
    // a dated scene, promised for the month after you set out: it comes when due, whatever else waits
    if (standsNow(s, id) && rulerNow(s, id) && !atWarWithRome(s, id)) queueAudience(s, id);
    else { comeHome(s); return; }
  } else if (s.flags.abroadQueued && !waiting && !s.flags.abroadDone) { comeHome(s); return; } // the audience lapsed: the king died, or war came
  if (t >= (s.flags.abroadReturnAt ?? t) && s.flags.abroadDone && !waiting) { comeHome(s); return; }
  // still abroad: a reload's repair (game.ts migrate) may have brought him home early
  if (!postedAway(s)) s.player.inRome = false;
}

// —— News from a guest-friend, and a refuge ——
/** A guest-friend's warning that his people have turned against Rome, by what they are: a king's court, a people of
 *  tribes with no court (its chiefs meet in council), a city or league. */
const COURT_TURNS = ['the court has turned against Rome', 'the king\'s council talks of nothing but Rome\'s arrogance now, and the men who spoke for Rome keep silent', 'the friends of Rome have lost the ear of the throne'];
const TRIBE_TURNS = ['the chiefs have turned against Rome', 'the young men are talking war at every feast, and the old chiefs no longer hush them', 'the council of the chiefs has sworn on its standards to stand together against Rome'];
const CITY_TURNS = ['the assembly has turned against Rome', 'the men who speak for Rome are shouted down in the council', 'the magistrates have closed the harbour to Roman ships'];
/** The place a guest-friend offers an exile: a king's table, the fires of a people of tribes, a seat among the nobles of
 *  a kingdom whose throne stands empty, a seat in a city's council. */
function placeAt(s: GameState, d: PowerDef): string {
  if (d.kind === 'tribes') return 'a place at the fires of his people';
  if (d.kind === 'city' || d.kind === 'league') return 'a seat in the councils of his city';
  return rulerNow(s, d.id) ? `a place at the table of ${rulerMid(s, d.id)}` : `a place among the nobles of ${d.name} while the throne stands empty`;
}
function newsFromFriends(s: GameState): void {
  for (const d of powersNow(s)) {
    const f = s.foreign?.[d.id];
    if (!f?.friend) continue;
    const r = rulerNow(s, d.id) ?? '';
    const town = hostTown(d.id, f.friend, s.year);
    const k = `abroadNews_${d.id}`;
    const old = s.sflags[k];
    if (old === undefined) s.sflags[k] = r;
    else if (old !== r && civicPower(d)) s.sflags[k] = r; // a city's or league's magistrate of the year is no news to write home about (R471)
    else if (old !== r) {
      s.sflags[k] = r;
      if (s.sflags.refugeCourt === d.id) continue; // you live at that court, and saw it
      const tribal = d.kind === 'tribes';
      const gone = old ? (tribal ? `${old} leads them no longer` : `${old} reigns no longer`) : '';
      log(s, r
        ? `A letter from ${f.friend} ${atSeat(town)}, weeks before the news reaches the Senate: ${tribal
          ? `${gone || 'the chiefs have chosen one man to lead them'}, and ${r} leads ${d.people} now`
          : `${gone || 'the throne is filled again'}, and ${rulerMid(s, d.id)} holds it`}.`
        : `A letter from ${f.friend} ${atSeat(town)}, weeks before the news reaches the Senate: ${gone}, and no one man ${tribal ? 'leads' : 'rules'} ${d.people} now.`, 'politics');
    }
    const hk = `abroadWarned_${d.id}`;
    if (f.attitude <= -30 && !s.flags[hk]) {
      s.flags[hk] = 1;
      const n = s.flags.abroadWarnN ?? 0; // the warnings come round in turn, so a life never reads the same one twice running
      s.flags.abroadWarnN = n + 1;
      const said = (d.kind === 'tribes' ? TRIBE_TURNS : d.kind === 'city' || d.kind === 'league' ? CITY_TURNS : COURT_TURNS)[n % 3];
      log(s, `${f.friend} writes from ${town} in haste: ${said} (attitude ${num(f.attitude)}, ${attitudeWord(f.attitude)}). You know it before the Senate does.`, 'politics');
    } else if (f.attitude > -20 && s.flags[hk]) delete s.flags[hk];
  }
}

/** Where the house took refuge in exile, kept for the Your-house view (ui/map.tsx houseDeeds and houseLine) in
 *  sflags.refugeAt (engine/abroadState.ts houseRefuges: the power, the year, the ruler who received him; the year he
 *  left and how, once he does), which outlives the man (the house's deed), and as a note in the friend's record
 *  (engine/exteri.ts). */
function refugeDeed(s: GameState, id: string, friend?: string): void {
  const list = houseRefuges(s);
  const king = rulerNow(s, id);
  list.push(king ? { id, from: s.year, king } : { id, from: s.year });
  writeRefuges(s, list);
  if (friend) knowExterus(s, id, friend, 'friend', { note: 'took you into his house when Rome exiled you' });
}
/** The years your house took refuge at a court in exile. */
export const refugeYears = (s: GameState, id: string): number[] => houseRefuges(s).filter((r) => r.id === id).map((r) => r.from);

/** The courts where your guest-friend could take you in: standing, not at war with Rome. */
const refuges = (s: GameState): PowerDef[] => powersNow(s).filter((d) => !!s.foreign?.[d.id]?.friend && !atWarWithRome(s, d.id));

// —— The chapter of a refuge: an exile's life at a court abroad (R440) ——
// A Roman who fled to a king lived at his court as a guest, and the king made use of him. Themistocles learned Persian
// within a year and lived out his life on the revenues of three cities the king gave him (Thucydides 1.138); Demaratus
// told Xerxes what the Greeks would do, and was laughed at (Herodotus 7.101–105); Hannibal advised Antiochus on war with
// Rome (Livy 36.7) and commanded Prusias' ships, until Rome sent Flamininus to demand him and he took poison (Livy
// 39.51; Nepos, Hannibal 10–12). A Roman at a king's court wore its dress: Rabirius Postumus wore the Greek cloak at
// Alexandria as Ptolemy's minister, and Cicero excused it by Rutilius, who had done the same at Mytilene (Cicero, For
// Rabirius Postumus 25–27). Sertorius schooled the sons of Spanish chiefs in Greek and Latin at Osca (Plutarch,
// Sertorius 14). Roman traders were at every court (at Cirta and Vaga: Sallust, Jugurtha 26, 47; at Petra: Strabo
// 16.4.21), Rome's envoys came and went (Polybius 29.27; Livy 39.51), and exiles found each other abroad (Brutus
// visited Marcellus at Mytilene: Seneca, Consolation to Helvia 9.4–8). When the recall came a man chose: Metellus
// Numidicus went home, for Rome's sake; Rutilius Rufus refused his return to Sulla, and grew old at Smyrna writing his
// own life (Seneca, Letters 24.4; Tacitus, Agricola 1); Ovid wrote from Tomis for years begging to come home, and died
// there (Ovid, Tristia; Letters from Pontus). The chapter's flags are engine/abroadState.ts COURT_FLAGS.

/** The exile's term: the year he may come home (the courts' s.flags.exileUntil, or his own exiledUntil). */
const exileTerm = (s: GameState): number | undefined => player(s).exiledUntil ?? s.flags.exileUntil;
/** "at Cirta", "in the Hercynian forest": a people's seat in a sentence. */
const atPlace = (d: PowerDef, year: number) => atSeat(seatIn(d, year).name);
const toPlace = (d: PowerDef, year: number) => toSeat(seatIn(d, year).name);
/** A verb for whoever keeps the court: the ruler, or (where no one rules this year) the chiefs. */
const vb = (s: GameState, id: string, one: string, many: string) => (rulerNow(s, id) ? one : many);
const hostHe = (s: GameState, id: string) => (rulerNow(s, id) ? he(s, id) : 'they');
const mightOf = (s: GameState, id: string) => foreignView(s, id)?.might ?? 40;
const youAt = (s: GameState, id: string) => foreignView(s, id)?.you ?? 0;

/** The scenes of a refuge, as bits in flags.refugeDone: the ruler's table first; then the ruler's requests (a letter to
 *  Rome's governor, a son to teach, counsel before Rome's envoys) and Romans with news (a trader, a senator on Rome's
 *  business, another exile) in turn; the recall last, when the exile could end. */
const CT = { table: 1, letter: 2, tutor: 4, counsel: 8, trader: 16, envoy: 32, exile: 64 } as const;
type CourtScene = keyof typeof CT;
const REQUESTS: CourtScene[] = ['letter', 'tutor', 'counsel'];
const NEWS: CourtScene[] = ['trader', 'envoy', 'exile'];
export const COURT_EVENT: Record<CourtScene, string> = { table: 'abroad_court_table', letter: 'abroad_court_letter', tutor: 'abroad_court_tutor', counsel: 'abroad_court_counsel', trader: 'abroad_court_trader', envoy: 'abroad_court_envoy', exile: 'abroad_court_exile' };
export const RECALL_EVENT = 'abroad_court_recall';
/** The scenes of a guest's season (a short withdrawal, R449), after the table, as bits in flags.refugeDone above the
 *  chapter's own: the host shows him his country, and they talk through a night. */
const VT = { sights: 128, talk: 256 } as const;
type VisitScene = keyof typeof VT;
export const VISIT_EVENT: Record<VisitScene, string> = { sights: 'abroad_visit_sights', talk: 'abroad_visit_talk' };
/** The ruler's requests and the Romans with news. */
export const courtKind = (eventId: string): 'request' | 'news' | undefined => {
  const k = (Object.keys(COURT_EVENT) as CourtScene[]).find((x) => COURT_EVENT[x] === eventId);
  return k && REQUESTS.includes(k) ? 'request' : k && NEWS.includes(k) ? 'news' : undefined;
};
/** Months between the scenes of a man who would not go home. */
export const STAY_GAP = 30;
/** Months between the scenes: the months of exile left, less two, shared among four scenes, 4 to 24 (24 with no term). */
export function refugeGap(s: GameState): number {
  const term = exileTerm(s);
  if (term === undefined) return 24;
  return clamp(Math.round((yearsBetween(s.year, term) * 12 - s.month - 2) / 4), 4, 24);
}
/** The recall can be offered: the exile's term is this year or past, or comes with the new year and it is autumn
 *  (October to December), before the letter that brings him home in January (turn.ts queues exile_ends). Pure. */
export function recallDue(s: GameState): boolean {
  const term = exileTerm(s);
  if (term === undefined) return false;
  const y = yearsBetween(s.year, term);
  return y <= 0 || (y === 1 && s.month >= 9);
}

// what the ruler's requests and the Romans' news cost and bring (the hints state them; tests/r440.test.ts holds them to it)
/** A ruler's thanks for a letter to Rome's governor that worked: 1,000 denarii and 30 for each point of the court's might. */
export const courtThanks = (s: GameState, id: string): number => Math.round((1000 + 30 * mightOf(s, id)) / 100) * 100;
/** A teacher's fees for a year of a prince's lessons. */
export const tutorFee = (s: GameState, id: string): number => Math.round((500 + 15 * mightOf(s, id)) / 100) * 100;
/** A trader's thanks for goods that went through the tolls untaxed. */
export const traderShare = (s: GameState, id: string): number => Math.round((600 + 20 * mightOf(s, id)) / 100) * 100;
export const WINE_COST = 600;
/** Another exile's keep through a winter. */
export const KEEP_COST = 800;
/** The ruler's parting gift to a guest who goes home, and the estate he gives one who stays. */
export const partingGift = (s: GameState, id: string): number => Math.round((1500 + 40 * mightOf(s, id)) / 100) * 100;
export const estateGift = (s: GameState, id: string): number => Math.round((4000 + 100 * mightOf(s, id)) / 500) * 500;
type Who = Person | undefined;
const manOf = (s: GameState, c: Ctx): Who => s.people[String(c.who)];
const manName = (s: GameState, c: Ctx) => { const p = manOf(s, c); return p ? shortName(p) : 'the Roman'; };
/** Every chance the chapter's scenes roll with, for the hints. */
export const courtOdds = {
  /** plead the ruler's case to the governor: oratory, and the governor's opinion of you */
  plead: (s: GameState, c: Ctx) => clamp(0.3 + stat(player(s), 'oratory') * 0.03 + (manOf(s, c)?.opinion ?? 0) / 300, 0.1, 0.85),
  /** tell the ruler plainly what Rome will grant: oratory, and the court's regard for you */
  truth: (s: GameState, c: Ctx) => clamp(0.35 + stat(player(s), 'oratory') * 0.025 + youAt(s, String(c.pid)) / 400, 0.1, 0.85),
  latin: (s: GameState) => fx.checkChance(s, 'learning', 10),
  rhetor: (s: GameState) => fx.checkChance(s, 'oratory', 10),
  firm: (s: GameState) => fx.checkChance(s, 'intrigue', 10),
  meet: (s: GameState) => fx.checkChance(s, 'oratory', 11),
  /** a word at court for a trader: the court's regard for you */
  trader: (s: GameState, c: Ctx) => clamp(0.3 + youAt(s, String(c.pid)) / 150, 0.15, 0.85),
  /** a senator speaks for your recall: his opinion of you, and your influence */
  plea: (s: GameState, c: Ctx) => clamp(0.15 + (manOf(s, c)?.opinion ?? 0) / 400 + s.player.influence / 300, 0.05, 0.6),
  /** another exile taken in at court: the court's regard for you */
  present: (s: GameState, c: Ctx) => clamp(0.25 + youAt(s, String(c.pid)) / 150, 0.1, 0.8),
};

/** Move a court's attitude to Rome and its regard for you; the text states the changes that really happened. */
function shift(s: GameState, id: string, att: number, you: number): string {
  const d = POWER_DEFS[id];
  const f = foreignOf(s, id);
  const a0 = f.attitude, y0 = f.you ?? 0;
  if (att) f.attitude = clamp(a0 + att, -100, 100);
  if (you) f.you = clamp(y0 + you, -100, 100);
  f.lastAt = absAt(s);
  return fx.join(att ? `attitude of ${d.people} to Rome ${sg(f.attitude - a0)} (now ${num(f.attitude)})` : '', you ? `their regard for you ${sg((f.you ?? 0) - y0)} (now ${num(f.you ?? 0)})` : '');
}
/** A Roman's opinion of you moves; the text states the change that really happened. */
function opinionOf(p: Who, d: number, why: string): string {
  if (!p) return '';
  const o0 = p.opinion;
  addOpinion(p, d, why);
  const got = Math.round(p.opinion - o0);
  return got ? `${shortName(p)}'s opinion of you ${sg(got)}` : '';
}

/** What the ruler wants of Rome's governor: Roman tax-farmers on his land; a Roman lender asking the governor for
 *  soldiers to collect a debt (as Scaptius had cavalry from Appius to besiege the council of Salamis: Cicero, Letters
 *  to Atticus 5.21.10–12, 6.1.6); raiders across the frontier; a fugitive with his silver; and, under the Republic, for
 *  a court that is not yet Rome's friend, the Senate's title of friend of the Roman people (Caesar, Gallic War 1.35,
 *  1.43). */
const MATTERS: { ok?: (s: GameState, id: string) => boolean; t: (s: GameState, id: string, prov: string) => string }[] = [
  { t: (s, id, prov) => `Roman ${taxFarmers(s)} working the frontier of ${prov} have been driving cattle off land ${he(s, id)} says is ${his(s, id)}` },
  { t: (s, id) => `A Roman moneylender holds ${his(s, id)} revenues in pledge for an old loan, and has asked the governor for soldiers to collect them` },
  { t: (s, id) => `Raiders from the Roman side of the frontier have been driving off ${his(s, id)} herds, and ${his(s, id)} young men want leave to follow them across` },
  { t: (s, id, prov) => `One of ${his(s, id)} nobles has fled across the frontier with silver from ${his(s, id)} treasury, and lives in ${prov} under the governor's protection` },
  { ok: (s, id) => !emperor(s) && !['ally', 'client', 'friend'].includes(footingIn(POWER_DEFS[id], s.year)), t: (s, id) => `${cap1(he(s, id))} wants the Senate to name ${him(s, id)} a friend of the Roman people, and needs the governor's good word for it` },
];

/** Where a scene can come from, with what it needs: undefined when it cannot come now (no ruler to ask it, no Roman
 *  governor across the border, no senator or exile to arrive). Rolls dice: call when queuing. */
function sceneCtx(s: GameState, id: string, k: CourtScene): Ctx | undefined {
  const d = POWER_DEFS[id];
  const ruled = !!rulerNow(s, id);
  const fam = s.playerFamilyId;
  switch (k) {
    case 'letter': {
      if (!ruled) return undefined;
      const govs = bordersIn(d, s.year).filter((p) => PROVINCES[p] && isRomanIn(PROVINCES[p], s.year))
        .map((p) => ({ p, g: governorOf(s, p) })).filter((x) => !!x.g && x.g.alive && !x.g.exiled && x.g.familyId !== fam);
      if (!govs.length) return undefined;
      const { p, g } = pick(s, govs);
      const ms = MATTERS.map((_, i) => i).filter((i) => MATTERS[i].ok?.(s, id) ?? true);
      return { prov: p, who: g!.id, m: pick(s, ms) };
    }
    case 'tutor': return ruled && courtSort(s, { pid: id }) !== 'council' ? {} : undefined;
    case 'counsel': return ruled ? {} : undefined;
    case 'trader': return { g: Math.floor(rand(s) * 12) };
    case 'envoy': {
      const men = Object.values(s.people).filter((p) => p.alive && p.senator && !p.exiled && p.gender === 'm' && p.id !== s.playerId && p.familyId !== fam);
      return men.length ? { who: pick(s, men).id } : undefined;
    }
    case 'exile': {
      // the exile with most cause to come to your door: the one who thinks best of you
      const men = Object.values(s.people).filter((p) => p.alive && p.exiled && p.gender === 'm' && p.id !== s.playerId && p.familyId !== fam)
        .sort((a, b) => b.opinion - a.opinion || (a.id < b.id ? -1 : 1));
      return men.length ? { who: men[0].id } : undefined;
    }
    default: return {};
  }
}
/** The next scene of the chapter: the table first, then a request and news in turn (one that can come now, chosen at
 *  random); a man who stays sees the court's life come round again once every scene has come. Rolls dice. */
function nextScene(s: GameState, id: string): { k: CourtScene; c: Ctx } | undefined {
  if (!((s.flags.refugeDone ?? 0) & CT.table)) return { k: 'table', c: {} };
  for (let round = 0; round < 2; round++) {
    const done = s.flags.refugeDone ?? 0;
    const n = [...REQUESTS, ...NEWS].filter((k) => done & CT[k]).length;
    for (const kinds of n % 2 === 0 ? [REQUESTS, NEWS] : [NEWS, REQUESTS]) {
      const open = kinds.filter((k) => !(done & CT[k]));
      while (open.length) {
        const k = open.splice(Math.floor(rand(s) * open.length), 1)[0];
        const c = sceneCtx(s, id, k);
        if (c) return { k, c };
      }
    }
    if (!s.flags.refugeStay) return undefined;
    s.flags.refugeDone = CT.table;
  }
  return undefined;
}

/** Months until the exile in hand ends (from this month to the January of its term); undefined with no term. */
const monthsLeft = (s: GameState): number | undefined => { const t = exileTerm(s); return t === undefined ? undefined : yearsBetween(s.year, t) * 12 - s.month; };
/** A short withdrawal (a year or less to run): the guest-friend's door is a visit for a season, not a refuge (R449). */
const visitNow = (s: GameState): boolean => !!s.flags.withdrawn && (monthsLeft(s) ?? 99) <= 12;
/** Why he cannot go to a guest-friend abroad now, or null (exsiliumState.ts freeToGo). */
function cannotGo(s: GameState): string | null {
  if (serving(s)) return 'You are still in Rome\'s service.';
  if (confined(s)) return 'You are relegated to your island, and may not leave it.';
  if (s.flags.cannaeCaptive) return 'You are a prisoner in Hannibal\'s camp.';
  return freeToGo(s) ? null : 'You are not free to go.';
}
/** He goes to live at the court that took him in: the old refuge (if any) closes, the house's record notes the new one,
 *  and the chapter begins: the ruler's table two months on. A man still in Rome's service, relegated to an island or
 *  held prisoner cannot be seated there (R449): false, and nothing changes. A guest for the season of a short
 *  withdrawal (visit) has the table and the scenes of a visit (VISIT_EVENT) at a pace that fits before the road home. */
function enterCourt(s: GameState, id: string, friend?: string, visit = false): boolean {
  if (cannotGo(s)) return false;
  if (s.sflags.refugeCourt) closeRefuge(s);
  refugeDeed(s, id, friend);
  s.sflags.refugeCourt = id;
  s.flags.refugeFrom = now(s);
  if (visit) s.flags.refugeVisit = 1;
  s.flags.refugeGap = visit ? clamp(Math.floor(((monthsLeft(s) ?? 12) - 3) / 3), 2, 4) : refugeGap(s);
  s.flags.refugeNext = now(s) + 2;
  s.flags.refugeDone = 0;
  return true;
}
/** Every month, before the scenes: the refuge closes when he is home, when a new sentence begins (a new refuge may be
 *  offered), or when the court that sheltered him falls. */
function refugeWatch(s: GameState): void {
  const id = s.sflags.refugeCourt;
  if (!id) return;
  if (!player(s).exiled) { closeRefuge(s, 'home'); return; }
  if (!refugeTaken(s)) { closeRefuge(s); return; }
  // a guest's season that a sentence passed in his absence has made an exile (courts.ts exilePlayer): the exile's chapter
  if (s.flags.refugeVisit && !s.flags.withdrawn) { delete s.flags.refugeVisit; s.flags.refugeGap = refugeGap(s); }
  const d = POWER_DEFS[id];
  if (!d || !standsNow(s, id)) {
    if (d) log(s, `${d.name} is no more, and the court that sheltered you in exile has gone with it. You live on among strangers as a private man, until Rome lets you home.`, 'bad');
    settleExile(s, `town:${hostTown(id, s.foreign?.[id]?.friend, s.year)}`); // he stays where the court was
    closeRefuge(s, 'fell');
  }
}
/** The scenes at the court: the recall when the exile could end, offered once whatever else waits; otherwise the next
 *  scene when it is due and nothing else waits. None while Rome is at war with his hosts, or once he has chosen to go
 *  home. */
function refugeMonthly(s: GameState): void {
  const id = s.sflags.refugeCourt;
  if (!id || s.flags.refugeHome || !standsNow(s, id) || atWarWithRome(s, id)) return;
  if (!s.flags.refugeRecall && recallDue(s)) {
    s.flags.refugeRecall = 1;
    s.pending.push({ eventId: RECALL_EVENT, ctx: { pid: id } });
    return;
  }
  if (s.pending.length || now(s) < (s.flags.refugeNext ?? 0)) return;
  if (s.flags.refugeVisit && (s.flags.refugeDone ?? 0) & CT.table) {
    const done = s.flags.refugeDone ?? 0;
    const k = (Object.keys(VT) as VisitScene[]).find((x) => !(done & VT[x]));
    if (!k) { s.flags.refugeNext = now(s) + 6; return; }
    s.flags.refugeDone = done | VT[k];
    s.pending.push({ eventId: VISIT_EVENT[k], ctx: { pid: id, k: rulerNow(s, id) ?? '' } });
    s.flags.refugeNext = now(s) + (s.flags.refugeGap ?? 3);
    return;
  }
  const next = nextScene(s, id);
  if (!next) { s.flags.refugeNext = now(s) + 6; return; }
  s.flags.refugeDone = (s.flags.refugeDone ?? 0) | CT[next.k];
  const c: Ctx = { pid: id, k: rulerNow(s, id) ?? '', ...next.c };
  if (next.k === 'table') c.o = rollOpening(s, COURT_EVENT.table, TABLE_OPEN, c);
  s.pending.push({ eventId: COURT_EVENT[next.k], ctx: c });
  s.flags.refugeNext = now(s) + (s.flags.refugeGap ?? refugeGap(s));
}

// —— The refuge in the Your-house view (ui/map.tsx houseLine) ——
/** Where a refuge of the house was, as its record keeps it: "at the court of King Micipsa of Numidia at Cirta", "in the
 *  hall of the chief Vercingetorix of the Gauls at Gergovia", "at Ctesiphon among the Parthians" when no one ruled. Pure. */
export function refugePlace(r: Refuge): string {
  const d = POWER_DEFS[r.id];
  if (!d) return 'abroad';
  const at = atPlace(d, r.from);
  if (!r.king) return `${at} among ${d.people}`;
  const h = d.rulers.find((x) => x.name === r.king && x.from <= r.from && r.from <= x.to) ?? d.rulers.find((x) => x.name === r.king);
  let t = h?.title || d.title;
  if (h?.queen) t = t.replace(/king/i, (m) => (m[0] === 'K' ? 'Queen' : 'queen'));
  const who = /^[A-Z]/.test(t) ? `${r.king} of ${d.name}` : /^(king|queen)$/i.test(t) ? `${cap1(t.toLowerCase())} ${r.king} of ${d.name}` : `the ${t.toLowerCase()} ${r.king} of ${d.kind === 'tribes' ? d.people : d.name}`;
  if (d.kind === 'tribes') return `in the hall of ${who} ${at}`;
  if ((d.kind === 'city' || d.kind === 'league') && !/^(king|queen)$/i.test(t)) return `${at}, under ${who}`;
  return `at the court of ${who} ${at}`;
}
/** The years of a refuge: "63–60 BC", "AD 5–9", "since 63 BC" while he is there; one year for a record from before R440. */
function refugeSpan(r: Refuge, open: boolean): string {
  if (r.to === undefined) return open ? `since ${yearLabel(r.from)}` : yearLabel(r.from);
  if (r.to === r.from) return yearLabel(r.from);
  if (r.from < 0 && r.to < 0) return `${-r.from}–${-r.to} BC`;
  if (r.from > 0) return `AD ${r.from}–${r.to}`;
  return `${yearLabel(r.from)}–${yearLabel(r.to)}`;
}
/** The house's refuges abroad, for the Your-house view's summary line: "your refuge at the court of Orodes II of Parthia
 *  at Ctesiphon, 63–60 BC"; "…, since 63 BC" while he is there; "…, the recall refused"; "…, until Numidia fell". Pure. */
export function refugeSummary(s: GameState): string[] {
  const list = houseRefuges(s);
  const openAt = s.sflags.refugeCourt ? list.map((r) => r.id === s.sflags.refugeCourt && r.to === undefined).lastIndexOf(true) : -1;
  return list.map((r, i) => {
    const open = i === openAt;
    const tail = r.how === 'stay' || (open && s.flags.refugeStay) ? ', the recall refused' : r.how === 'fell' ? `, until ${POWER_DEFS[r.id]?.name ?? 'the kingdom'} fell` : '';
    return `your refuge ${refugePlace(r)}, ${refugeSpan(r, open)}${tail}`;
  });
}

// —— The chapter's scenes: their openings and their words ——
const friendOf = (s: GameState, id: string) => foreignView(s, id)?.friend;
const royalAt = (s: GameState, c: Ctx) => !!rulerNow(s, String(c.pid)) && courtSort(s, c) === 'royal';
const chiefAt = (s: GameState, c: Ctx) => !!rulerNow(s, String(c.pid)) && courtSort(s, c) === 'tribes';
/** The ruler's table: how a court, a chief's hall or a city's council receives the exile. */
const TABLE_OPEN: Opening[] = [
  { ok: royalAt, text: (s, c) => { const id = String(c.pid); return `${rulerStyle(s, id)} receives you ${atPlace(POWER_DEFS[id], s.year)} as ${his(s, id)} guest, and on your first evening you are given a place at ${his(s, id)} table, below ${his(s, id)} kinsmen and above ${his(s, id)} generals.`; } },
  { ok: (s, c) => royalAt(s, c) && !!friendOf(s, String(c.pid)), text: (s, c) => { const id = String(c.pid); return `Your guest-friend ${friendOf(s, id)} presents you at court ${atPlace(POWER_DEFS[id], s.year)}. ${cap1(theTitle(s, id))} looks the Roman ${player(s).exiled ? 'exile' : 'guest'} over for a long moment, asks after the Senate as a man asks after an old enemy's health, and has a place made for you at ${his(s, id)} table.`; } },
  { ok: chiefAt, text: (s, c) => { const id = String(c.pid); return `${rulerStyle(s, id)} takes you into ${his(s, id)} hall ${atPlace(POWER_DEFS[id], s.year)}, among ${his(s, id)} sworn men, and gives you a seat by the fire in the place of a guest.`; } },
  { ok: (s, c) => chiefAt(s, c) && !!friendOf(s, String(c.pid)), text: (s, c) => { const id = String(c.pid); return `Your guest-friend ${friendOf(s, id)} brings you to the hall of ${rulerMid(s, id)} ${atPlace(POWER_DEFS[id], s.year)}. The warriors look the Roman over and say nothing, until ${theTitle(s, id)} sends you ${his(s, id)} own cup, and the hall is loud again.`; } },
  { ok: (s, c) => !!rulerNow(s, String(c.pid)) && courtSort(s, c) === 'council', text: (s, c) => { const id = String(c.pid); return `The councillors ${atPlace(POWER_DEFS[id], s.year)} receive you in their council house, and ${rulerMid(s, id)} gives you a seat among the guests of the city.`; } },
  { ok: (s, c) => !rulerNow(s, String(c.pid)), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `No one man rules ${d.people} this year. The chief men receive you ${atPlace(d, s.year)}, give you a place at their feasts, and watch what you do there.`; } },
];
/** A court with no line of its own in data/courtWays.ts, by its kind. */
const WAYS_BY_SORT: Record<CourtSort | 'none', string> = {
  royal: 'The court has an order of its own, and a stranger is watched until he learns it: who sits nearest the throne, who may speak first, and what gift is owed, and when.',
  tribes: 'In the hall the men sit by rank and boast of their deeds over the drink; a guest is safe at the hearth, and never allowed to forget that he is a guest.',
  council: 'The city is governed by its council, and its quarrels are argued in the open, where every word a Roman says is weighed.',
  none: 'With no one man over them, the chief men quarrel over everything, and each would like the Roman guest on his own side.',
};
function tableTitle(s: GameState, id: string): string {
  const r = rulerNow(s, id), d = POWER_DEFS[id];
  if (!r) return `Among ${d.people}`;
  const k = courtSort(s, { pid: id });
  return k === 'tribes' ? `In the Hall of ${r}` : k === 'council' ? `A Guest of ${seatIn(d, s.year).name}` : `At the Table of ${r}`;
}
function tableText(s: GameState, c: Ctx): string {
  const id = String(c.pid);
  const ruler = rulerNow(s, id);
  const ways = courtWays(s, id, ruler ?? '') || WAYS_BY_SORT[ruler ? courtSort(s, c) : 'none'];
  const g0 = godsIn(id, s.year);
  // the court's ways may already have named the god's shrine (the grove of Daphne): name it once (R458)
  const shrine = g0?.match(/, worshipped (?:in|at) ([^,]+)/);
  const g = shrine && ways.includes(shrine[1].replace(/^the /, '').split(' outside ')[0]) ? g0!.replace(shrine[0], '') : g0;
  return [openingText(TABLE_OPEN, s, c), ways, g ? `Their worship is their own: ${g}.` : '', 'How you live among them will be watched here, and reported in Rome.'].filter(Boolean).join(' ');
}
/** What a man who lives as his hosts live does: at Jerusalem a stranger keeps the Law at table and sends an offering to
 *  the Temple (Tacitus, Histories 5.5); elsewhere he stands with them at their sacrifices. */
const livesAs = (id: string) => (id === 'judaea'
  ? 'You put off the toga, keep their Law at table, and send an offering to the Temple. By the end of the season the court has stopped calling you the Roman'
  : 'You put off the toga for the dress of the court, eat what they eat, and stand with them at their sacrifices. By the end of the season the court has stopped calling you the Roman');
/** What a host shows a guest of his country, by its kind: a people of tribes, a city, a kingdom. */
function sightsOf(d: PowerDef): string {
  if (d.kind === 'tribes') return 'his herds and his horses, the hill where his fathers are buried, and the ford where his people beat their neighbours';
  if (d.kind === 'city' || d.kind === 'league') return 'the harbour, the council house and the temples, the market, and the walls the city built against its enemies';
  return 'the royal city and the king\'s hunting parks, the temples, and the farms of the river country';
}
/** Asking a host how his country is ruled: intrigue. */
const visitAskOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 9);
/** Where a man in disgrace goes to ask for shelter at this court. */
function seatOf(s: GameState, id: string): string {
  if (!rulerNow(s, id)) return 'the chief men';
  const k = courtSort(s, { pid: id });
  return k === 'tribes' ? 'the hall' : k === 'council' ? 'the council house' : 'the palace';
}
/** The news a Roman trader brings from Italy: this year's consuls, by name. */
function romeNews(s: GameState): string {
  const cs = (s.magistrates.consul ?? []).map((pid) => s.people[pid]).filter((p): p is Person => !!p).slice(0, 2);
  return cs.length === 2 ? `${shortName(cs[0])} and ${shortName(cs[1])} are consuls this year` : 'the grain ships still come up the Tiber, and the Senate still sits';
}
/** Why a senator cannot shorten this exile. */
function recallBar(s: GameState): string | null {
  const term = exileTerm(s);
  if (term === undefined) return s.flags.refugeStay ? 'You have told Rome you will not come home.' : 'Your exile has no term to shorten.';
  if (yearsBetween(s.year, term) <= 1) return 'Your exile already ends with the new year.';
  return null;
}
/** A year off the exile, wherever its term is kept. */
function shortenExile(s: GameState): number {
  const pc = player(s);
  const t = addYears(exileTerm(s) ?? s.year, -1);
  if (pc.exiledUntil !== undefined) pc.exiledUntil = t;
  else s.flags.exileUntil = t;
  return t;
}
/** Men who chose, by the year: who stayed (Themistocles: Thucydides 1.138; Hannibal, from his death in 183 BC: Livy
 *  39.51; Rutilius Rufus, who refused his return to Sulla: Seneca, Letters 24.4, and grew old at Smyrna: Ovid, Letters
 *  from Pontus 1.3.63–64); who went home (Camillus: Livy 5.32, 5.46; Metellus Numidicus, recalled in 98 BC: Appian,
 *  Civil Wars 1.33, and "for Rome's sake": Seneca, Letters 24.4; Cicero, home in the sixteenth month: Plutarch, Cicero
 *  33); and the exile who begged to come home and was never let (Ovid at Tomis, dead by AD 18). A man who only withdrew
 *  hears, from his death in 183 BC, of Scipio Africanus, who left Rome for Liternum under no sentence and lived out his
 *  life there without missing the city (Livy 38.52–53); plain Publius Scipio where this game's Zama was not his to win
 *  (`africanus` false: you won it in his place, Round 481). Pure. */
export function precedents(y: number, withdrawn = false, africanus = true): string {
  const stay = withdrawn && y >= -183 ? `${africanus ? 'Scipio Africanus' : 'Publius Scipio'} left Rome for his farm at Liternum under no sentence at all, and never came back`
    : y >= -81 ? 'Rutilius Rufus would not come home even when Sulla recalled him, and grew old at Smyrna'
    : y >= -183 ? 'Hannibal lived at King Prusias\' court until Rome sent for him, and took poison rather than be handed over'
      : 'Themistocles, driven out of Athens, lived out his life at the Persian court on the revenues of three cities the king gave him';
  const home = y >= -57 ? 'Cicero came home in the sixteenth month of his exile, and the towns of Italy came out to meet him'
    : y >= -98 ? 'Metellus Numidicus went home when Rome recalled him, for Rome\'s sake rather than his own'
      : 'Camillus came back from exile at Ardea to save Rome from the Gauls';
  const ovid = y >= 18 ? ' Ovid begged from Tomis for years to be let home, and died there.' : '';
  return `Men have chosen both ways. ${stay}; ${home}.${ovid}`;
}
const YEARS_WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
function recallText(s: GameState, c: Ctx): string {
  const id = String(c.pid), d = POWER_DEFS[id];
  const why = s.flags.withdrawn ? 'Your friends write from Rome that the storm has passed: you may come home in January'
    : emperor(s) ? 'A letter comes under Caesar\'s seal: he has pardoned you, and you may come home in January'
      : 'A letter comes from Rome: a friendly tribune has carried a law for your recall, and you may come home in January';
  const offer = !rulerNow(s, id) ? 'land, and a place among them for the rest of your life'
    : d.kind === 'tribes' ? `land and cattle, and a place in ${his(s, id)} hall for the rest of your life`
      : `an estate near ${seatIn(d, s.year).name}, a place at ${his(s, id)} side, and ${his(s, id)} protection for the rest of your life`;
  const years = Math.floor((now(s) - (s.flags.refugeFrom ?? now(s))) / 12);
  const lived = years >= 1 ? ` You have lived among them for ${years <= 12 ? YEARS_WORD[years] : years} year${years === 1 ? '' : 's'}.` : '';
  return `${why}.${lived} ${cap1(rulerMid(s, id))} ${vb(s, id, 'sends', 'send')} for you the same day. ${cap1(hostHe(s, id))} would keep you: ${offer}. ${precedents(s.year, !!s.flags.withdrawn, asHistory(s, 'hannibal', 'zama'))}`;
}
/** Go home: the ruler's parting gift and good will go with him; the exile itself ends in January (exile_ends). */
function goHome(s: GameState, id: string): string {
  const pc = player(s), d = POWER_DEFS[id];
  s.flags.refugeHome = 1;
  s.player.houseHistory.push(`${yl(s)}: ${pc.praenomen} ${pc.nomen}, recalled from exile, took leave of ${rulerNow(s, id) ? `the court of ${rulerMid(s, id)}` : d.people} to come home.`);
  return fx.join(`${cap1(rulerMid(s, id))} ${vb(s, id, 'lets', 'let')} you go with a good grace and a parting gift, and ${vb(s, id, 'makes', 'make')} you promise to write. Whatever you become in Rome, ${d.people} will remember that you were their guest`, fx.money(s, partingGift(s, id)), shift(s, id, 3, 8));
}
/** Stay: the exile has no end (no term, and no letter in January), the Roman career is over, and the life and the house
 *  go on; the court's life comes round every STAY_GAP months. */
function stayAbroad(s: GameState, id: string): string {
  const pc = player(s), d = POWER_DEFS[id];
  delete s.flags.exileUntil;
  delete pc.exiledUntil;
  s.pending = s.pending.filter((e) => e.eventId !== 'exile_ends');
  s.flags.refugeStay = 1;
  s.flags.refugeGap = STAY_GAP;
  s.flags.refugeNext = now(s) + STAY_GAP;
  s.player.houseHistory.push(`${yl(s)}: ${pc.praenomen} ${pc.nomen} would not come home ${s.flags.withdrawn ? 'when the storm had passed' : 'when Rome recalled him'}, and stayed among ${d.people}.`);
  return fx.join(`You write to Rome that you will not come home. ${cap1(rulerMid(s, id))} ${vb(s, id, 'gives', 'give')} you ${rulerNow(s, id) ? 'an estate' : 'land'} near ${seatIn(d, s.year).name}, and you make a Roman's house of it`, fx.money(s, estateGift(s, id)), shift(s, id, 0, 10), fx.stress(s, -10), favour(s, !!emperor(s), -5));
}
/** The chapter's scenes hold while he lives in exile at that court, it stands, and it is not at war with Rome. */
const atCourt = (s: GameState, c: Ctx) => !!player(s).exiled && !townShut(s, String(c.pid)) && s.sflags.refugeCourt === String(c.pid) && standsNow(s, String(c.pid)) && !atWarWithRome(s, String(c.pid));
/** A ruler's request holds while the ruler who made it reigns. */
const sameRuler = (s: GameState, c: Ctx) => atCourt(s, c) && !!c.k && rulerNow(s, String(c.pid)) === String(c.k);
const imp = (s: GameState) => !!emperor(s);

/** Wire into turn.ts: news from your guest-friends, the refuge in exile, the embassy in hand, and the offers. */
export function abroadMonthly(s: GameState): void {
  if (s.gameOver) return;
  const pc = player(s);
  if (!pc?.alive) return;
  const exile = exileStart(s, 'abroadExile'); // the exile in hand, by its start: a recall that shortens it is the same one
  exileStart(s, 'refugeExile'); // the one refuge's exile, kept in step every month so it is cleared between exiles
  refugeWatch(s); // the court he lives at in exile: closed when he is home, a new sentence begins, or the court falls
  newsFromFriends(s);
  if (seasonMonth(s)) return; // a season abroad of his own choosing (R465): no offers while he is away
  if (s.sflags.abroadMission) { missionMonth(s); return; }
  if (pc.exiled) {
    const key = exile ?? s.year;
    const list = refuges(s);
    // no door is offered with less than five months to run: there is no time to go (R449)
    if (list.length && s.flags.abroadRefuge !== key && s.pending.length <= 1 && (monthsLeft(s) ?? 99) >= 5 && refugeOpen(s)) {
      s.flags.abroadRefuge = key; // once in each exile
      s.pending.push({ eventId: 'abroad_refuge', ctx: { pid: pick(s, list).id } });
    }
    refugeMonthly(s); // life at the court that took him in: its scenes, and the recall
    return;
  }
  if (age(s, pc) < 18 || s.pending.length) return;
  if (s.flags.abroadHospesYear !== s.year) {
    const ready = powersNow(s).filter((d) => { const f = s.foreign?.[d.id]; return !!f && !f.friend && (f.you ?? 0) >= HOSPES_REGARD && !atWarWithRome(s, d.id); });
    if (ready.length && chance(s, 0.25)) { queueHospes(s, pick(s, ready).id); return; }
  }
  // an embassy takes most of a year: it is not offered when one of the age's crises is due in Rome (arcs.ts)
  if (envoyReady(s) && now(s) - (s.flags.abroadLegatioAt ?? -999) >= OFFER_GAP && !arcSoon(s, 12)) {
    const list = embassyCourts(s);
    if (list.length && chance(s, OFFER_CHANCE)) {
      s.flags.abroadLegatioAt = now(s);
      const c: Ctx = { pid: pick(s, list).id, imp: emperor(s) ? 1 : 0 };
      c.o = rollOpening(s, 'abroad_legatio_offer', OFFER_OPEN, c);
      s.pending.push({ eventId: 'abroad_legatio_offer', ctx: c });
    }
  }
}

/** One line on your ties with a court, for the World tab. */
export function foreignTieHint(s: GameState, id: string): string {
  const f = foreignView(s, id);
  const d = POWER_DEFS[id];
  if (!f || !d) return '';
  const parts = [f.you === undefined ? 'Your name is not known at their court' : `Their regard for you ${num(f.you)}: ${regardWord(f.you).replace(/\.$/, '').toLowerCase()}`];
  if (f.friend) parts.push(`your guest-friend there is ${f.friend}`);
  const at = s.flags[`abroadLetter_${id}`];
  if (at !== undefined && now(s) - at < LETTER_GAP) parts.push(`you wrote ${now(s) === at ? 'this month' : `${now(s) - at} month${now(s) - at === 1 ? '' : 's'} ago`}`);
  if (s.sflags.abroadMission === id) parts.push('you are on an embassy there now');
  if (s.sflags.refugeCourt === id) parts.push(s.flags.refugeStay ? 'you live among them, and will not go home' : 'you live among them in exile');
  return parts.join('; ') + '.';
}

const pOf = (c: Ctx) => POWER_DEFS[String(c.pid)];
const youNow = (s: GameState, c: Ctx) => foreignView(s, String(c.pid))?.you ?? 0;
/** The guest-friend's letter to a man out of Rome (R449): to a man condemned, where the sentence sent him; to a man who
 *  withdrew of his own will, no word of a sentence; with a year or less to run, an invitation for the season. */
function refugeLetter(s: GameState, c: Ctx): string {
  const d = pOf(c), f = foreignView(s, d.id)!;
  const house = `a house ${atSeat(hostTown(d.id, f.friend, s.year))}, ${placeAt(s, d)}`;
  if (visitNow(s)) return `Your guest-friend ${f.friend} has heard that you are away from Rome for a season, and writes to ask you to spend it with him: ${house}, and the run of his country. A visit to a friend beyond the frontier is no crime, though men in Rome will remark on it.`;
  if (s.flags.withdrawn) return `Your guest-friend ${f.friend} has heard that you have left Rome until the storm there passes. His letter offers you ${house}, and the protection of a power Rome cannot reach for as long as you choose to stay away. Romans have gone to kings before, and Rome did not forget it.`;
  const at = exileAt(s);
  return `Your guest-friend ${f.friend} has heard ${inExileCamp(s) ? 'that you have left Rome' : 'of your sentence'}. His letter finds you${at ? ` ${at}` : ''}, and offers you ${house}, and the protection of a power Rome cannot reach. Roman exiles have gone to kings before, and Rome did not forget it.`;
}

// —— A season abroad of his own choosing (R465) ——
// A Roman with no office, command or candidacy might spend a season abroad: to see the world, to stay with a guest-friend
// at a foreign court, to hear the philosophers. Scipio Aemilianus toured the East in 140/139 BC and walked the fat
// Ptolemy VIII through Alexandria on foot ("the Alexandrians owe us this: they have seen their king walk": Diodorus
// 33.28b; Justin 38.8.8–11; Plutarch, Sayings of Romans, Scipio the Younger 13); Germanicus went up the Nile to Thebes,
// where an old priest read him the inscriptions, and on to Elephantine, and was rebuked for entering Egypt without
// Tiberius' leave (Tacitus, Annals 2.59–61); Cicero spent two years in Athens, Asia and Rhodes and declaimed for Molon
// (Brutus 314–316; Plutarch, Cicero 4); Lucullus, at Alexandria on Sulla's business in 86 BC, would not go up to see
// Memphis: that was for a man at leisure (Plutarch, Lucullus 2); Cicero, initiated at Eleusis, wrote that Athens gave
// the world nothing better than its Mysteries (On the Laws 2.36); Lucius Scipio climbed to the citadel of Ilium to
// sacrifice to Athena in 190 BC (Livy 37.37), and Caesar walked the ruins of Troy in 48 BC, where a guide told him not
// to tread on Hector's ghost (Lucan 9.961–999). From 30 BC no senator entered Egypt without Caesar's leave (Tacitus,
// Annals 2.59; Dio 51.17.1). What each place shows in its year is in placeSights, with its sources.
// The way out and home stages engine/iter.ts's crossing scenes (a storm at sea, a night at an inn, a man in the
// ditch); they hold while he is abroad on no post, for their ctx names no province and he holds none (iter.ts still).
// The visit's own scenes are the court table at a guest-friend's court or at Alexandria under its kings
// (COURT_EVENT.table), and the visit's sights and talk through the night (VISIT_EVENT), here for a place as well.
// State: sflags.seasonAt ('court:<power>' or a place), sflags.seasonWho (the man who went: a new head of the house
// clears it), flags.seasonFrom / seasonMonths / seasonDone (the scene bits, SB), and flags.seasonBack with
// sflags.seasonBackBy for the gap between seasons; sflags.seasonSeen counts a man's visits to each place.
/** What a season abroad costs and gives beyond the visit's scenes: his age, the months at home between seasons, the
 *  Caesar's opinion that gives a senator leave to enter Egypt, and each place's own outing. */
export const SEASON = {
  minAge: 18, gap: 36, egyptLeave: 30,
  nileFee: 800, nileStress: -8, nileHealth: -3,
  eleusisFee: 300, eleusisPietas: 3, eleusisStress: -8,
  delphiFee: 500, delphiPietas: 2, delphiStress: -4,
  iliumFee: 300, iliumPietas: 2, iliumPop: 2,
  rhodesFee: 400, rhodesDiff: 10, rhodesDig: 2, rhodesStress: 3,
} as const;
export type PlaceId = 'alexandria' | 'athens' | 'rhodes' | 'delphi' | 'troy';
type Road = 'appia' | 'flaminia' | 'aurelia';
/** How he travels: by sea from a port, by road over the mountains, or both (down the Appian Way to Brundisium and
 *  across); a long voyage is the riskier crossing; [where he sails from going out, where he waits to sail home]. */
interface Way { way: 'sea' | 'road' | 'both'; long: boolean; ports: [string, string]; road: Road }
interface Place extends Way { name: string; at: string; title: string; months: number; cost: number; shut?: (y: number) => string | undefined }
/** The places a Roman went to see. Athens was Mithridates' in 88–87 BC until Sulla took it in March 86 (Plutarch, Sulla
 *  12–14); Mithridates besieged Rhodes in 88 BC (Appian, Mithridatic Wars 24–27), and Cassius took and stripped it in
 *  42 BC (Appian, Civil Wars 4.65–74); the coast of Asia was the king's in 88–86, and Fimbria sacked Ilium in 85 BC
 *  (Appian, Mithridatic Wars 53); Theodosius' laws shut the temples in AD 391–392 (Theodosian Code 16.10.10–12). */
export const PLACES: Record<PlaceId, Place> = {
  alexandria: { name: 'Alexandria', at: 'at Alexandria', title: 'The City of Alexander', months: 6, cost: 3_000, way: 'sea', long: true, ports: ['Puteoli', 'Alexandria'], road: 'appia' },
  athens: { name: 'Athens and Eleusis', at: 'at Athens', title: 'The School of Greece', months: 5, cost: 2_000, way: 'both', long: false, ports: ['Brundisium', 'Piraeus'], road: 'appia',
    shut: CITY_SHUT.athens },
  rhodes: { name: 'Rhodes', at: 'on Rhodes', title: 'The Island of the Sun', months: 5, cost: 2_500, way: 'both', long: true, ports: ['Brundisium', 'Rhodes'], road: 'appia',
    shut: CITY_SHUT.rhodes },
  delphi: { name: 'Delphi', at: 'at Delphi', title: 'The Navel of the World', months: 4, cost: 2_000, way: 'both', long: false, ports: ['Brundisium', 'Patrae'], road: 'appia',
    shut: (y) => (y >= TEMPLES_SHUT ? 'The god\'s temple at Delphi is shut by the emperor\'s law.' : undefined) },
  troy: { name: 'Ilium, which was Troy', at: 'at Ilium', title: 'Where Troy Stood', months: 5, cost: 2_500, way: 'both', long: true, ports: ['Brundisium', 'Alexandria Troas'], road: 'appia',
    shut: (y) => (y >= -88 && y <= -86 ? 'The coast of Asia is in King Mithridates\' hands.' : y === -85 ? 'Fimbria\'s legions have sacked Ilium, and the town is a ruin.' : undefined) },
};
/** The town the map of a life marks for each place. */
const SEASON_TOWN: Record<PlaceId, string> = { alexandria: 'Alexandria', athens: 'Athens', rhodes: 'Rhodes', delphi: 'Delphi', troy: 'Ilium' };
/** Each road's stages, as engine/iter.ts ROADS has them: where a night on the road may catch him. */
const ROAD_TOWNS: Record<Road, string[]> = {
  appia: ['Aricia', 'Forum Appii', 'Tarracina', 'Capua', 'Beneventum', 'Canusium'],
  flaminia: ['Ocriculum', 'Narnia', 'Fanum Fortunae', 'Ariminum'],
  aurelia: ['Alsium', 'Cosa', 'Pisae', 'Luna'],
};
const ROAD_NAME: Record<Road, string> = { appia: 'the Appian Way', flaminia: 'the Flaminian Way', aurelia: 'the Aurelian Way' };
/** A court beyond Africa is reached by sea from Ostia; beyond the western provinces by road (the Aurelian Way for Gaul,
 *  Spain and Britain); anywhere else down the Appian Way and across, to the port of the province it borders. */
const WEST = new Set(['gallia_cisalpina', 'gallia_transalpina', 'pannonia', 'italia', 'hispania_citerior', 'hispania_ulterior', 'britannia', 'dacia']);
const AURELIA = new Set(['gallia_transalpina', 'hispania_citerior', 'hispania_ulterior', 'britannia']);
const HOME_PORT: Record<string, string> = { asia: 'Ephesus', syria: 'Seleucia', cilicia: 'Tarsus', aegyptus: 'Alexandria', macedonia: 'Dyrrachium', moesia: 'Dyrrachium' };
const LONG_SEA = new Set(['asia', 'syria', 'cilicia', 'aegyptus']);
function courtWay(s: GameState, pid: string): Way {
  const d = POWER_DEFS[pid];
  const b = d ? bordersIn(d, s.year) : [];
  const east = b.find((p) => !!HOME_PORT[p]);
  // Carthage, refounded as a colony, was the port of Africa from Augustus on (as engine/iter.ts portOf has it)
  if (!east && b.includes('africa')) return { way: 'sea', long: false, ports: ['Ostia', s.year >= -29 ? 'Carthage' : 'Utica'], road: 'appia' };
  if (!east && b.some((p) => WEST.has(p))) return { way: 'road', long: false, ports: ['', ''], road: b.some((p) => AURELIA.has(p)) ? 'aurelia' : 'flaminia' };
  const cap = d?.capital;
  const home = east ? HOME_PORT[east] : cap && cap.lat < 30 ? 'Alexandria' : cap && cap.lon > 34 ? 'Seleucia' : 'Dyrrachium';
  return { way: 'both', long: b.some((p) => LONG_SEA.has(p)) || kmFromRome(pid) > 1800, ports: ['Brundisium', home], road: 'appia' };
}
/** A guest-friend's court: four months and one for each thousand kilometres to his king's seat (at least five, at most
 *  ten); 1,000 denarii and one for each kilometre, to the 500 (passage, the stay and the gifts a guest brings). */
export const courtMonths = (pid: string): number => clamp(4 + Math.ceil(kmFromRome(pid) / 1000), 5, 10);
export const courtCost = (pid: string): number => Math.round((1000 + kmFromRome(pid)) / 500) * 500;

/** A season abroad in hand: his, and not his father's (a new head of the house is home). */
export const seasonOn = (s: GameState): boolean => !!s.sflags.seasonAt && s.sflags.seasonWho === s.playerId;
const placeOf = (s: GameState): PlaceId | undefined => { const at = s.sflags.seasonAt; return at && at in PLACES ? (at as PlaceId) : undefined; };
/** Alexandria under its kings: before Octavian took it in 30 BC, a guest there is the king's guest. */
const kingsAlexandria = (s: GameState) => s.year < -30 && standsNow(s, 'ptolemies') && !!rulerNow(s, 'ptolemies');
/** The court he is a guest at this season: his guest-friend's, or the Ptolemies' at Alexandria. */
function seasonPid(s: GameState): string | undefined {
  const at = s.sflags.seasonAt ?? '';
  if (at.startsWith('court:')) return at.slice(6);
  return at === 'alexandria' && kingsAlexandria(s) ? 'ptolemies' : undefined;
}
/** The court's scenes hold for a guest there while it stands and is not at war with Rome. */
const guestAt = (s: GameState, c: Ctx) => seasonOn(s) && !townShut(s, String(c.pid)) && !player(s).exiled && seasonPid(s) === String(c.pid) && standsNow(s, String(c.pid)) && !atWarWithRome(s, String(c.pid));
// —— R492 hook (engine/aula.ts): the court he is at now, for its people's scenes ——
/** The court he lives at this month, if any: a season as a guest there, an exile's refuge, or an embassy waiting on
 *  the king; `since` is the month he came (each stay is one visit). Pure. */
export function courtHere(s: GameState): { pid: string; how: 'season' | 'refuge' | 'embassy'; since: number } | undefined {
  const pid = seasonPid(s);
  if (pid && guestAt(s, { pid })) return { pid, how: 'season', since: s.flags.seasonFrom ?? now(s) };
  const r = s.sflags.refugeCourt;
  if (r && atCourt(s, { pid: r })) return { pid: r, how: 'refuge', since: s.flags.refugeFrom ?? now(s) };
  const m = s.sflags.abroadMission;
  if (m && !player(s).exiled && standsNow(s, m) && !atWarWithRome(s, m)) return { pid: m, how: 'embassy', since: s.flags.abroadFrom ?? now(s) };
  return undefined;
}
/** A place's scenes hold while he is there. */
const placeOn = (s: GameState, c: Ctx) => seasonOn(s) && !player(s).exiled && s.sflags.seasonAt === String(c.place);
/** How many seasons this man has spent at a place, this one included (sflags.seasonSeen: "<man>|athens,rhodes"). */
function seenAt(s: GameState, place: string): number {
  const [who, list] = (s.sflags.seasonSeen ?? '').split('|');
  return who === s.playerId ? (list ?? '').split(',').filter((x) => x === place).length : 0;
}
function markSeen(s: GameState, place: string): void {
  const [who, list] = (s.sflags.seasonSeen ?? '').split('|');
  const old = who === s.playerId ? (list ?? '').split(',').filter(Boolean) : [];
  s.sflags.seasonSeen = `${s.playerId}|${[...old, place].slice(-12).join(',')}`;
}

/** A destination as the picker shows it. */
interface Dest { value: string; goal: string; label: string; months: number; cost: number; w: Way; line: string; bar?: string }
/** What a place is this year, in a line for the picker. */
function placeLine(s: GameState, id: PlaceId): string {
  const y = s.year;
  if (id === 'alexandria') return y < -30
    ? `The city of ${rulerNow(s, 'ptolemies') ? rulerMid(s, 'ptolemies') : 'the Ptolemies'}: the lighthouse on the Pharos, the Museum and its scholars, Alexander in his tomb, and the Nile beyond.`
    : `Egypt is Caesar's, and a Roman prefect governs it from the palace of its kings: the lighthouse on the Pharos, the Museum${y < 200 ? ', Alexander in his tomb' : ''} and the Nile beyond.`;
  if (id === 'athens') return `${y < -88 ? 'A free city and Rome\'s friend, living on its schools and its past' : y < 267 ? 'Still the school of the Greek world, though Sulla sacked it' : 'The Heruli burned its lower town, but the schools go on'}: the Acropolis, the Painted Porch, the Academy and the Lyceum${y < TEMPLES_SHUT ? ', and the Mysteries at Eleusis' : ''}.`;
  if (id === 'rhodes') return 'An island republic of seamen and rhetors: its harbours, the fallen Colossus of the Sun, and the schools where Romans learn to declaim.';
  if (id === 'delphi') return `Apollo's oracle under Parnassus${y < -86 ? ', where kings and cities still send to ask the god' : ', quieter than it was: the god still answers, though fewer come to ask'}.`;
  return 'The hill where Troy stood, and the small town of Ilium on it, which greets Romans as kin for Aeneas\' sake.';
}
/** Why he cannot go there now, or undefined. */
function destBar(s: GameState, t: Dest, place?: PlaceId): string | undefined {
  const pc = player(s);
  const shut = place ? (s.year === -42 && !idesCame(s) ? undefined : PLACES[place].shut?.(s.year)) : undefined; // no Cassius, no sack of Rhodes
  if (shut) return shut;
  if (place === 'alexandria') {
    if (s.year < -30 && atWarWithRome(s, 'ptolemies')) return 'Rome is at war with the Egyptians: no Roman goes to Alexandria now.';
    const pr = emperor(s);
    const leave = !!pr && ((!!s.flags.amicus && s.sflags.amicusOf === pr.id) || pr.opinion >= SEASON.egyptLeave);
    if (s.year >= -30 && pc.senator && !leave) return `Since Egypt became Caesar's, no senator may set foot in it without his leave (his opinion of you ${SEASON.egyptLeave} or better, or his friendship), and you do not have it.`;
  }
  if (townShut(s, t.value.slice(6))) return 'Massilia has shut its gates, and Caesar\'s legate is building a ramp against its walls.';
  if (t.w.way !== 'road' && seaSeason(s.month) === 'closed') return 'The sea is shut from November to the end of March: no ship sails until April.';
  if (s.player.money < t.cost) return `You need ${den(t.cost)} for the journey, and you ${inHand(s)}.`;
  return undefined;
}
/** Where he can go this season: each guest-friend's court not at war with Rome (the Ptolemies' is Alexandria), then the
 *  places, each with why it is shut, if it is. */
export const PROMISE = { fare: 400, months: 30, regard: 4 } as const;
export const promisedTo = (s: GameState, pid: string): boolean => s.sflags.cometo === pid && s.sflags.cometoBy === s.playerId && now(s) - (s.flags.cometoAt ?? -1e9) < PROMISE.months;
export function promiseToCome(s: GameState, pid: string): void { s.sflags.cometo = pid; s.sflags.cometoBy = s.playerId; s.flags.cometoAt = now(s); }
function seasonDests(s: GameState): Dest[] {
  const out: Dest[] = [];
  for (const d of powersNow(s)) {
    const f = s.foreign?.[d.id];
    if (!f?.friend || d.id === 'ptolemies' || atWarWithRome(s, d.id)) continue;
    const town = hostTown(d.id, f.friend, s.year);
    const r = rulerNow(s, d.id);
    const t: Dest = { value: `court:${d.id}`, goal: `to stay with your guest-friend ${f.friend} ${atSeat(town)}`, label: `Your guest-friend ${f.friend} ${atSeat(town)}`,
      months: courtMonths(d.id), cost: courtCost(d.id), w: courtWay(s, d.id),
      line: `${f.friend} keeps a house ${atSeat(town)} among ${d.people}${r ? `, and can bring you to ${courtOf(s, d.id)}` : ''}.` };
    // a promise to come, given to a man who offered to pay for it, holds for two years and a half (R603)
    if (promisedTo(s, d.id)) { t.cost = Math.min(t.cost, PROMISE.fare); t.line = `You promised ${f.friend} to come, and he still means to pay for all but your fare. ${t.line}`; }
    t.bar = destBar(s, t);
    out.push(t);
  }
  for (const id of Object.keys(PLACES) as PlaceId[]) {
    const p = PLACES[id];
    const t: Dest = { value: id, goal: `for ${p.name}`, label: p.name, months: p.months, cost: p.cost, w: p, line: placeLine(s, id) };
    t.bar = destBar(s, t, id);
    out.push(t);
  }
  return out;
}
/** The chance the way out passes quietly: at sea no storm, on the road no trouble; both, one leg or the other. */
function quietOdds(s: GameState, w: Way): number {
  const storm = stormOdds(seaSeason(s.month), w.long);
  return w.way === 'sea' ? 1 - storm : w.way === 'road' ? 1 - SCENE_CHANCE : 1 - (SCENE_CHANCE + storm) / 2;
}
function wayLine(s: GameState, w: Way): string {
  const storm = pct(stormOdds(seaSeason(s.month), w.long));
  if (w.way === 'sea') return `By sea from ${w.ports[0]}: a storm on the crossing ${storm} this month.`;
  if (w.way === 'road') return `By ${ROAD_NAME[w.road]} and over the mountains: trouble on the road ${pct(SCENE_CHANCE)}.`;
  return `Down ${ROAD_NAME[w.road]} to ${w.ports[0]}, then across the sea: trouble on the road ${pct(SCENE_CHANCE)}, or a storm at sea ${storm} this month.`;
}
/** Why he cannot go abroad for a season now, or null. */
function seasonBar(s: GameState): string | null {
  const pc = player(s);
  if (seasonOn(s)) return 'You are abroad already.';
  if (pc.currentOffice) return 'You hold an office: it keeps you in Rome until your year is out.';
  const elect = designateBar(s);
  if (elect) return elect;
  if (s.player.candidacy) return 'You are standing for office: a candidate is seen in the Forum, not abroad.';
  if (serving(s)) return 'You are in Rome\'s service, and it keeps you where it sent you.';
  if (s.player.trial) return 'You have a case before the courts: it will not wait for you.';
  if (!s.player.inRome) return 'You are away from Rome already.';
  const back = s.flags.seasonBack;
  if (back !== undefined && s.sflags.seasonBackBy === s.playerId && now(s) - back < SEASON.gap) {
    const ago = now(s) - back, wait = SEASON.gap - ago;
    return `You came home from abroad ${ago === 0 ? 'this month' : `${ago} month${ago === 1 ? '' : 's'} ago`}: your affairs in Rome need you for a while (wait ${wait} more month${wait === 1 ? '' : 's'}).`;
  }
  const list = seasonDests(s);
  return list.some((t) => !t.bar) ? null : list[0]?.bar ?? 'There is nowhere you can go this season.';
}
/** He sets out: the season in hand, away from Rome, the cost paid. */
function setOut(s: GameState, arg?: string, asked?: Dest): string {
  const bar = seasonBar(s);
  if (bar) return bar;
  const t = asked ?? seasonDests(s).find((x) => x.value === arg);
  if (!t) return 'That journey is not open to you now.';
  if (t.bar) return t.bar;
  s.sflags.seasonAt = t.value;
  s.sflags.seasonWho = s.playerId;
  s.flags.seasonFrom = now(s);
  s.flags.seasonMonths = t.months;
  s.flags.seasonDone = 0;
  const kept = t.value.startsWith('court:') && promisedTo(s, t.value.slice(6)) ? t.value.slice(6) : undefined;
  if (kept) { delete s.sflags.cometo; delete s.sflags.cometoBy; delete s.flags.cometoAt; }
  s.player.inRome = false;
  const place = placeOf(s);
  if (place) markSeen(s, place);
  // the map of a life (engine/iterVitae.ts): the place, or the court at its king's seat
  const court = seasonPid(s);
  if (place) noteJourney(s, SEASON_TOWN[place], 'season', PLACES[place].name);
  else if (court) noteJourney(s, court, 'season', rulerNow(s, court) ? `the court of ${rulerMid(s, court)}` : `the court of ${POWER_DEFS[court]?.people ?? 'a king'}`);
  const how = t.w.way === 'sea' ? ` by sea from ${t.w.ports[0]}` : t.w.way === 'road' ? ` by ${ROAD_NAME[t.w.road]}` : `, down ${ROAD_NAME[t.w.road]} to ${t.w.ports[0]} and across the sea`;
  return fx.join(`You set out ${t.goal}${how}, with your slaves, your baggage and letters to men who will receive you. You will be away ${t.months} months: no Forum, no morning crowd at your door and no say in Rome's affairs until you are home`, fx.money(s, -t.cost), kept ? keptWord(s, kept) : '');
}
function keptWord(s: GameState, pid: string): string {
  const f = foreignOf(s, pid), was = f.you ?? 0;
  f.you = Math.min(100, was + PROMISE.regard);
  return `you kept your promise, and he had not counted on it (their regard for you +${f.you - was})`;
}
/** A guest-friend beyond the frontier has asked him to come (engine/tieLetter.ts): the same season as above, by the same
 *  road or sea and with the same evenings, but his host pays all of it except `fare`. Undefined where he keeps no house. */
export function askedAbroad(s: GameState, pid: string, fare: number): { bar: string | null; months: number; way: string; go: () => string } | undefined {
  const t0 = seasonDests(s).find((x) => x.value === (pid === 'ptolemies' ? 'alexandria' : `court:${pid}`));
  if (!t0) return undefined;
  const t: Dest = { ...t0, cost: fare };
  t.bar = destBar(s, t, pid === 'ptolemies' ? 'alexandria' : undefined);
  return { bar: seasonBar(s) ?? t.bar ?? null, months: t.months, way: wayLine(s, t.w), go: () => setOut(s, undefined, t) };
}

ACTIONS.push({
  id: 'abroad_season', name: 'A Season Abroad', category: 'social',
  desc: 'Leave Rome for a season to see the world: a guest-friend\'s court beyond the frontier, Alexandria, Athens and Eleusis, Rhodes, Delphi, or Ilium, which was Troy. It costs money and months away from Rome, the sea and the road have their dangers, and the people you meet abroad will remember your house.',
  visible: (s) => { const pc = player(s); return pc.alive && !pc.exiled && age(s, pc) >= SEASON.minAge && s.princepsId !== s.playerId; },
  blocked: (s) => seasonBar(s),
  odds: (s, arg) => { const t = seasonDests(s).find((x) => (arg ? x.value === arg : !x.bar)); return t ? quietOdds(s, t.w) : 1 - SCENE_CHANCE; },
  gain: () => `${(Object.values(PLACES)).map((p) => `${p.name}: ${p.months} months, ${den(p.cost)}`).join('; ')}; a guest-friend's court: 5–10 months and 1,500–7,000 denarii by its distance. While you are away you are out of Rome: no Forum, no canvass, no clients at your door, and no new season for ${SEASON.gap} months after you are home. The way out and home may bring a storm at sea (${pct(stormOdds('open', false))}–${pct(stormOdds('doubtful', true))} a crossing, by the season and the length of the voyage; no ship sails from November to March) or a night of trouble on the road (${pct(SCENE_CHANCE)}). The odds shown are for a quiet way out. The people you meet abroad join your house's list.`,
  arg: {
    kind: 'route', label: 'Where?',
    options: (s) => seasonDests(s).map((t) => ({ value: t.value, label: `${t.label} (${t.months} months, ${den(t.cost)})`, detail: `${t.line} ${wayLine(s, t.w)}${t.w.way === 'road' ? '' : seaRaidLine(s, seaOf(t.value))}`, disabled: t.bar })),
  },
  run: (s, arg) => setOut(s, arg),
});

/** The scenes of a season, as bits in flags.seasonDone, and the month after setting out when each is due. */
const SB = { out: 1, table: 2, sights: 4, talk: 8, home: 16, met: 32 } as const;
type SeasonScene = 'out' | 'table' | 'sights' | 'talk' | 'home';
function seasonPlan(s: GameState): [SeasonScene, number][] {
  const last = (s.flags.seasonMonths ?? 4) - 1;
  return seasonPid(s) ? [['out', 0], ['table', 1], ['sights', 2], ['talk', 3], ['home', last]] : [['out', 0], ['sights', 1], ['talk', 2], ['home', last]];
}
function seasonWay(s: GameState): Way | undefined {
  const place = placeOf(s);
  if (place) return PLACES[place];
  const at = s.sflags.seasonAt ?? '';
  return at.startsWith('court:') ? courtWay(s, at.slice(6)) : undefined;
}
const crossing = (s: GameState, eventId: string, ctx: Ctx) => { s.flags.iterAt = now(s); s.pending.push({ eventId, ctx }); };
/** The sea a season sails, for its raiders (engine/praedones.ts, R488): its place, or its guest-friend's people. */
const seaOf = (value: string): string => value.replace(/^court:/, '');
/** Where a season's crossing sails to: home to Italy, or out to its place or the guest-friend's town. */
function seasonTo(s: GameState, dir: 'out' | 'home'): string {
  if (dir === 'home') return 'Italy';
  const place = placeOf(s);
  if (place) return SEASON_TOWN[place];
  const pid = seaOf(s.sflags.seasonAt ?? '');
  return POWER_DEFS[pid] ? hostTown(pid, s.foreign?.[pid]?.friend ?? '', s.year) : 'the East';
}
/** The way out or home: at sea a storm by the season (a winter voyage home sails late, and against the season); on the
 *  road, one night in two, an inn or a man in the ditch. The ctx names no province (iter.ts still). */
function seasonCrossing(s: GameState, dir: 'out' | 'home'): void {
  const w = seasonWay(s);
  if (!w) return;
  const season = seaSeason(s.month);
  const ctx: Ctx = { who: s.playerId, dir, what: 'season', season, long: w.long ? 1 : 0 };
  const port = w.ports[dir === 'out' ? 0 : 1];
  if (port) ctx.port = port;
  if (w.way === 'sea' || (w.way === 'both' && chance(s, 0.5))) {
    // in the raiders' years the crossing may fall to them instead (R488); thrown here once, and the watch in
    // engine/praedones.ts does not throw it again ('taken': a capture for this crossing already waits) (R502)
    const raid = crossingRaid(s, dir, seaOf(s.sflags.seasonAt ?? ''), seasonTo(s, dir));
    if (raid === 'taken') return;
    if (raid) { crossing(s, raid.eventId, { ...ctx, ...raid.ctx }); return; }
    if (chance(s, stormOdds(season, w.long))) crossing(s, 'iter_tempestas', season === 'closed' ? { ...ctx, late: 1 } : ctx);
    return;
  }
  if (chance(s, SCENE_CHANCE)) crossing(s, pick(s, ['iter_caupona', 'iter_viator']), { ...ctx, road: w.road, town: pick(s, ROAD_TOWNS[w.road]) });
}
/** The men a talk through the night may bring him, by the place: at Alexandria under the prefects the traders of the
 *  Red Sea and the south (Strabo 2.5.12, 17.1.13); at the schools and shrines of Greece the young nobles and envoys of
 *  the kings (Diodorus 31.19.8; Plutarch, On the Obsolescence of Oracles 8); anywhere, failing them, the East. */
const TALK_PEOPLES: Record<PlaceId, string[]> = {
  alexandria: ['india', 'kush', 'arabia_felix', 'nabataeans'],
  athens: ['cappadocia', 'pontus', 'bithynia', 'pergamon', 'bosporus', 'thracians', 'commagene', 'judaea', 'armenia', 'macedon', 'seleucids', 'ptolemies', 'achaeans', 'aetolians', 'rhodes'],
  rhodes: ['pergamon', 'bithynia', 'pontus', 'cappadocia', 'ptolemies', 'seleucids', 'galatians', 'commagene', 'cretans', 'armenia', 'achaeans'],
  // the Aetolians held Delphi and the Amphictyons' council in the third century (Polybius 4.25.8), until Rome's war
  // with them in 191 BC; the Syracusans kept a treasury on the Sacred Way (Pausanias 10.11.5)
  delphi: ['macedon', 'pergamon', 'bithynia', 'pontus', 'seleucids', 'ptolemies', 'thracians', 'cappadocia', 'bosporus', 'commagene', 'aetolians', 'achaeans', 'syracuse', 'rhodes'],
  troy: ['bithynia', 'pergamon', 'pontus', 'thracians', 'bosporus', 'galatians', 'cappadocia', 'armenia'],
};
const TALK_FALLBACK = ['armenia', 'persia', 'parthia'];
/** The man he talks with at a place, chosen when the scene is queued: a people standing and at peace with Rome, and a
 *  man of theirs your house has not met, if there is one. */
function partnerCtx(s: GameState, place: PlaceId): Ctx | undefined {
  const ok = (id: string) => !!POWER_DEFS[id] && standsNow(s, id) && !atWarWithRome(s, id);
  let pool = TALK_PEOPLES[place].filter(ok);
  if (!pool.length) pool = TALK_FALLBACK.filter(ok);
  if (!pool.length) return undefined;
  const pid = pick(s, pool);
  const names = hostNames(s, pid);
  const fresh = names.filter((n) => !recordsNamed(s, pid, n).length);
  const list = fresh.length ? fresh : names;
  return list.length ? { place, pid, name: pick(s, list) } : undefined;
}
/** Queue one scene of the season (a crossing may bring none). */
function seasonScene(s: GameState, k: SeasonScene, t: number): void {
  if (k === 'out' || k === 'home') {
    if (k === 'home' || t <= 1) seasonCrossing(s, k); // a way out not met by the second month is long behind him
    return;
  }
  const pid = seasonPid(s), place = placeOf(s);
  if (k === 'table') {
    if (!pid) return;
    const c: Ctx = { pid, k: rulerNow(s, pid) ?? '' };
    c.o = rollOpening(s, COURT_EVENT.table, TABLE_OPEN, c);
    s.pending.push({ eventId: COURT_EVENT.table, ctx: c });
    return;
  }
  if (k === 'sights') {
    if (place) s.pending.push({ eventId: VISIT_EVENT.sights, ctx: { place, n: seenAt(s, place) } });
    else if (pid) s.pending.push({ eventId: VISIT_EVENT.sights, ctx: { pid, k: rulerNow(s, pid) ?? '' } });
    return;
  }
  if (pid) { s.pending.push({ eventId: VISIT_EVENT.talk, ctx: { pid, k: rulerNow(s, pid) ?? '' } }); return; }
  const c = place ? partnerCtx(s, place) : undefined;
  if (c) s.pending.push({ eventId: VISIT_EVENT.talk, ctx: c });
}
/** On arrival his hosts join the house's list: the guest-friend who took him in, and the ruler who received him. */
function meetHosts(s: GameState): void {
  const pid = seasonPid(s);
  if (!pid) return;
  const alex = s.sflags.seasonAt === 'alexandria';
  const f = foreignView(s, pid)?.friend, r = rulerNow(s, pid);
  if (f) knowExterus(s, pid, f, 'friend', { note: alex ? 'showed you Alexandria for a season' : 'took you into his house for a season' });
  if (r && r !== f) knowExterus(s, pid, r, 'king', { note: alex ? 'received you at Alexandria for a season' : `received you at ${his(s, pid)} court for a season` });
}
function clearSeason(s: GameState): void {
  delete s.sflags.seasonAt;
  delete s.sflags.seasonWho;
  delete s.flags.seasonFrom;
  delete s.flags.seasonMonths;
  delete s.flags.seasonDone;
}
/** "Alexandria", "Cirta": where he is home from. */
function seasonName(s: GameState): string {
  const place = placeOf(s);
  if (place) return PLACES[place].name;
  const pid = seasonPid(s) ?? '';
  return hostTown(pid, foreignView(s, pid)?.friend, s.year);
}
/** He comes home: in Rome again (unless a sentence or Rome's service has taken him elsewhere), the house's chronicle
 *  keeps the season, and the gap before the next begins. A charge in Rome brings him home early. */
function seasonHome(s: GameState, trial = false): void {
  const pc = player(s);
  const months = now(s) - (s.flags.seasonFrom ?? now(s));
  const place = placeOf(s), pid = seasonPid(s);
  const name = seasonName(s);
  if (!pc.exiled && !postedAway(s)) s.player.inRome = true;
  log(s, trial ? `Word reaches you ${place ? PLACES[place].at : atSeat(name)} that you are accused in Rome, and you take the first ship home to answer the charge.`
    : `You are home from ${name} after ${months} months.`, 'info');
  const friend = pid ? foreignView(s, pid)?.friend : undefined;
  const where = place ? PLACES[place].at : friend && pid ? `with his guest-friend ${friend} among ${POWER_DEFS[pid]?.people ?? 'strangers'}` : `${atSeat(name)}`;
  s.player.houseHistory.push(`${yl(s)}: ${pc.praenomen} ${pc.nomen} spent a season abroad ${where}.`);
  s.flags.seasonBack = now(s);
  s.sflags.seasonBackBy = s.playerId;
  clearSeason(s);
}
/** Every month while a season lasts: home when its months are out (or a charge calls him back), his hosts met on
 *  arrival, and the next scene when it is due and little else waits. True while a season is in hand; one that is no
 *  longer his (a new head of the house, a sentence, Rome's service) is dropped without bringing anyone home. */
function seasonMonth(s: GameState): boolean {
  if (!s.sflags.seasonAt) return false;
  const pc = player(s);
  if (s.sflags.seasonWho !== s.playerId || !pc.alive || pc.exiled || postedAway(s) || s.player.post) { clearSeason(s); return false; }
  const t = now(s) - (s.flags.seasonFrom ?? now(s));
  if (s.player.trial) { seasonHome(s, true); return true; }
  if (t >= (s.flags.seasonMonths ?? 0)) { seasonHome(s); return true; }
  s.player.inRome = false; // still abroad: a reload's repair (game.ts migrate) may have brought him home early
  if (t >= 1 && !((s.flags.seasonDone ?? 0) & SB.met)) { s.flags.seasonDone = (s.flags.seasonDone ?? 0) | SB.met; meetHosts(s); }
  if (s.pending.length > 1) return true;
  const next = seasonPlan(s).find(([k, at]) => !((s.flags.seasonDone ?? 0) & SB[k]) && at <= t);
  if (next) {
    s.flags.seasonDone = (s.flags.seasonDone ?? 0) | SB[next[0]];
    seasonScene(s, next[0], t);
  }
  return true;
}

// —— What a place shows a Roman in its year (the visit's sights, and each place's own outing) ——
/** Alexandria: the Pharos and the Heptastadion, and streets wide enough for chariots (Strabo 17.1.6–10); the Museum's
 *  common table (Strabo 17.1.8) and the books burned in Caesar's war (Seneca, On Tranquillity 9.5; Plutarch, Caesar 49);
 *  Alexander's coffin of gold, then of glass (Strabo 17.1.8), the young Caesar who broke the nose (Dio 51.16.5), the tomb
 *  Severus shut (Dio 76.13.2); Scipio's joke (Plutarch, Sayings of Romans, Scipio the Younger 13); Cleopatra buried with
 *  Antony (Plutarch, Antony 86); the palace quarter ruined in Aurelian's war (Ammianus 22.16.15); the Serapeum pulled down
 *  in AD 391 (Rufinus, Church History 11.22–27). */
function alexandriaSights(y: number): string[] {
  return [
    'Alexandria comes up out of the sea as your ship runs in: first the lighthouse on the Pharos, then the long mole that ties the island to the city, then streets laid out straight as a camp and wide enough for two chariots abreast.',
    y < -47 ? 'At the Museum the Ptolemies keep scholars at a common table, and the Library holds more books than all Italy.'
      : y < 272 ? 'At the Museum the scholars still dine at a common table, though a fire in the harbour once burned books by the tens of thousands.'
        : 'The Museum went down with the palace quarter in Aurelian\'s war, and its scholars teach where they can.',
    y < -89 ? 'Alexander lies in his tomb in the middle of the city, in a coffin of gold.'
      : y < -30 ? 'Alexander lies in his tomb in a coffin of glass: a king short of money melted down the gold one.'
        : y < 200 ? 'Alexander lies in his tomb in a coffin of glass. When the young Caesar took the city he went to look on the dead king\'s face, and they say a piece of the nose came away in his hand.'
          : 'Alexander\'s tomb has been shut since Severus sealed it, so that no one else would look on him.',
    y >= -139 && y < -30 ? 'The Alexandrians still laugh at how the Roman Scipio made their fat king walk beside him through the streets, and said the city owed him that much: thanks to him, it had seen its king walk.' : '',
    y >= -30 && y < 272 ? 'A Roman prefect lives in the palace of the Ptolemies now, and Cleopatra lies with Antony in her tomb by the sea.' : '',
    y < 391 ? 'On its hill the Serapeum, the great temple of Serapis, looks down on it all.' : 'On its hill the Serapeum, the greatest temple of the city, has been pulled down at the bishop\'s word, and a church of the martyrs is going up where it stood.',
    'Everywhere the city shouts, sells and argues in Greek, and a Roman is one stranger among thousands.',
  ];
}
/** Athens: the Acropolis, the Painted Porch, the Academy and the Lyceum (Pausanias 1); a free city and Rome's friend until
 *  it went over to Mithridates; Sulla's sack, the groves of the Academy cut for siege timber (Plutarch, Sulla 12–14) and
 *  the Piraeus left a village (Strabo 9.1.15); Cicero's six months with Antiochus (Brutus 315); the temple of Rome and
 *  Augustus before the Parthenon (its inscription, after 27 BC); Hadrian's Olympieion and library (Pausanias 1.18.6–9);
 *  Marcus' chairs for the four schools (Dio 72.31.3; Philostratus, Lives of the Sophists 2.2); the Heruli in AD 267
 *  (Historia Augusta, Gallienus 13.8). */
function athensSights(y: number): string[] {
  return [
    'Athens is smaller than you imagined, and older. The Acropolis stands over everything, with Athena\'s temple on its rock and her statue of gold and ivory inside it; below are the market and the Painted Porch, where Zeno taught, and outside the walls the groves of the Academy and the Lyceum.',
    y < -88 ? 'It is a free city still, Rome\'s friend, and lives on its schools and its past.' : '',
    y >= -86 && y < 0 ? 'Sulla\'s men sacked it in the war with Mithridates and cut down the groves of the Academy for siege timber, and the Piraeus has been a village since he burned its arsenal.' : '',
    y >= -78 && y < -30 ? 'Cicero spent six months here as a young man, hearing Antiochus at the Academy.' : '',
    y >= -19 ? 'A little round temple of Rome and Augustus stands before the Parthenon.' : '',
    y >= 132 ? 'Hadrian finished the temple of Olympian Zeus, which the tyrants began more than six hundred years before him, and gave the city a library.' : '',
    y >= 176 ? 'Marcus endowed a paid chair for each of the four schools of philosophy, and young men come from every province to sit under them.' : '',
    y >= 267 ? 'The Heruli came by sea and burned the lower town, and what is left of the city lives inside a new wall.' : '',
  ];
}
/** Rhodes: its order and its harbours, and the fallen Colossus whose thumb few men can embrace (Pliny, Natural History
 *  34.41; Strabo 14.2.5); its fleet against the pirates until Delos was made a free port in 166 BC (Polybius 30.31);
 *  Molon, who taught Cicero and then Caesar (Brutus 316; Suetonius, Julius 4); Posidonius, at whose door Pompey had his
 *  rods lowered in 62 BC (Pliny, Natural History 7.112); Cassius, who left the Rhodians only the chariot of the Sun
 *  (Valerius Maximus 1.5.8); Tiberius' years at Rhodes, 6 BC to AD 2 (Suetonius, Tiberius 11–13). */
function rhodesSights(y: number): string[] {
  return [
    'Rhodes is the best-ordered city you have ever seen: straight streets, clean harbours full of ships, and the bronze Colossus of the Sun lying where the earthquake threw it down, so huge that few men can get their arms around its thumb.',
    `${y < -166 ? 'Its fleet keeps the sea clear of pirates, and its' : 'Its'} rhetors keep schools that young Romans cross the sea to hear.`,
    y >= -77 ? `Molon taught Cicero to declaim here${y >= -74 ? ', and the young Caesar after him' : ''}.` : '',
    y >= -66 && y <= -51 ? `Posidonius the philosopher teaches here${y >= -62 ? ', and Pompey, coming home from the East, had his lictors lower their rods at the old man\'s door' : ''}.` : '',
    y >= -42 ? 'Cassius took the city by storm in the war after Caesar\'s murder, and carried off every treasure and statue but the chariot of the Sun.' : '',
    y >= -6 && y < 2 ? 'Tiberius, Caesar\'s stepson, lives here as a private man, in a Greek cloak, and goes to hear the philosophers like any student.' : '',
    y >= 2 && y < 100 ? 'They show you the house where Tiberius lived his years away from Rome.' : '',
  ];
}
/** Delphi: the Sacred Way, the treasuries, "Know thyself", the Castalian spring and the navel stone (Pausanias 10.8–24;
 *  Strabo 9.3.6); the serpent column of Plataea (Herodotus 9.81) until Constantine took it to his city (Eusebius, Life
 *  of Constantine 3.54; Zosimus 2.31); Sulla's seizure of the treasures (Plutarch, Sulla 12) and the Thracian raid of 83
 *  BC; the oracle neglected (Strabo 9.3.4); Nero's five hundred bronzes (Pausanias 10.7.1); Plutarch, priest at Delphi,
 *  on the one Pythia where there were three (On the Obsolescence of Oracles 8; On the Pythian Oracles). */
function delphiSights(y: number): string[] {
  return [
    'Delphi clings to the side of Parnassus under two great cliffs. The Sacred Way climbs past the treasuries the cities built to outdo each other, up to the temple of Apollo with "Know thyself" cut above its door; below it is the Castalian spring, where pilgrims wash, and inside the stone they call the navel of the world.',
    y < -86 ? 'Kings and cities still send to ask the god, and fill the treasuries with their gifts.' : '',
    y >= -86 && y < 0 ? `Sulla emptied its treasuries to pay his legions${y >= -83 ? ', and Thracian raiders burned the temple soon after' : ''}.` : '',
    y < 324 ? 'By the altar stand three bronze serpents twined into a column, which the Greeks set up from the spoils of Plataea.' : 'The bronze serpents of Plataea are gone: Constantine has carried them off to his new city on the Bosporus.',
    y >= 67 ? 'Nero carried off five hundred of its bronzes when he toured Greece.' : '',
    y >= 95 && y <= 125 ? 'Plutarch of Chaeronea serves here as one of Apollo\'s priests, and grumbles that one Pythia now answers where once there were three, and in prose.'
      : y >= -30 ? 'The oracle is quiet now: few cities send to ask the god anything.' : '',
  ];
}
/** Ilium: the town on Troy's hill, Athena's temple, the mounds of Achilles and Ajax, and the kinship with Rome (Strabo
 *  13.1.25–32; Livy 37.37); Lucius Scipio's sacrifice of 190 BC (Livy 37.37.1–3); Fimbria's sack of 85 BC and his boast
 *  (Appian, Mithridatic Wars 53); Caesar among the ruins and Hector's ghost (Lucan 9.961–999); Athena's temple rebuilt
 *  under Augustus (Strabo 13.1.27); Nero's speech of AD 53 (Suetonius, Nero 7.2; Tacitus, Annals 12.58); Caracalla's
 *  Achilles (Herodian 4.8.4–5); Constantine's city begun on the plain (Sozomen 2.3.2); the bishop who kept the temple's
 *  keys (Julian, Letter 79). */
function troySights(y: number): string[] {
  return [
    'Ilium stands on the hill where Troy stood: a small town with a great name, Athena\'s temple on the citadel, and on the plain below, toward the sea, the mounds they call the tombs of Achilles and Ajax. The men of Ilium greet a Roman as kin, for Rome is Aeneas\' city, and Aeneas was theirs.',
    y >= -190 && y < -85 ? 'Lucius Scipio climbed to the citadel to sacrifice to Athena on his way to fight King Antiochus, and the town came out to hail the Romans as their own blood.' : '',
    y >= -84 && y < -20 ? 'Fimbria\'s legions sacked the town in the war with Mithridates, and he boasted that he had taken in eleven days what took Agamemnon ten years.' : '',
    y >= -47 && y < 100 ? 'Caesar walked here in the year of Pharsalus, where not a stone of Troy was left to see, and a guide told him to mind where he stepped: he was treading on Hector\'s ghost.' : '',
    y >= -20 ? 'Augustus rebuilt Athena\'s temple on the citadel.' : '',
    y >= 53 ? 'The young Nero won the town freedom from tribute with a speech in Greek, for Aeneas\' sake.' : '',
    y >= 214 ? 'Caracalla came here to play Achilles, and burned his freedman Festus on a pyre as Achilles burned Patroclus.' : '',
    y >= 324 ? 'Constantine began his new city on the plain here before he chose Byzantium, and its half-built gates still stand.' : '',
    y >= 354 ? 'The bishop himself keeps the keys of Athena\'s temple, and shows the old gods to visitors with care.' : '',
  ];
}
const SIGHTS: Record<PlaceId, (y: number) => string[]> = { alexandria: alexandriaSights, athens: athensSights, rhodes: rhodesSights, delphi: delphiSights, troy: troySights };
const placeId = (c: Ctx): PlaceId => (String(c.place) in PLACES ? String(c.place) : 'athens') as PlaceId;
function placeSights(s: GameState, c: Ctx): string {
  const p = placeId(c);
  const again = Number(c.n) >= 2 ? `You are back ${PLACES[p].at}, and see it with older eyes.` : '';
  return [again, ...SIGHTS[p](s.year)].filter((x) => x && (!x.includes('Caesar\'s murder') || idesCame(s))).join(' ');
}
/** Each place's own outing: up the Nile, initiation at Eleusis, a question to the god at Delphi, a sacrifice to Athena of
 *  Ilium, a declamation before the rhetors of Rhodes. */
interface Outing { label: (s: GameState) => string; fee: number; why: (s: GameState) => string | null; hint: (s: GameState) => string; run: (s: GameState) => string }
/** The old gods' rites, for a man who keeps them, while their temples stand. */
const ritesBar = (what: string) => (s: GameState): string | null => (ritesBanned(s) ? `${what} are ended by the emperor's law.` : isChristian(s) ? `You are a Christian: ${what.charAt(0).toLowerCase()}${what.slice(1)} are not for you.` : null);
/** The Rhodian rhetors' verdict on a Roman's declamation: oratory. */
export const rhodesOdds = (s: GameState): number => fx.checkChance(s, 'oratory', SEASON.rhodesDiff);
/** Up the Nile: Memphis and the Pyramids, Thebes; the colossus of Memnon, cracked in the earthquake of 27 BC, sang at
 *  dawn like a broken lyre string until Severus mended it (Strabo 17.1.46; Pausanias 1.42.3); Germanicus went up to
 *  Elephantine (Tacitus, Annals 2.61); Lucullus would not (Plutarch, Lucullus 2). */
function nileText(y: number): string {
  return [
    'A Nile boat takes you up the river between the fields of wheat to Memphis and the Pyramids, and on to Thebes, whose temples were old when Troy fell.',
    y >= -26 && y < 200 ? 'At dawn the broken statue of Memnon sings, as they promised you it would: a sound like a lyre string snapping.' : '',
    y >= 19 ? 'Germanicus came this way, and went on up to Elephantine, where the empire ends.' : '',
    y >= -86 && y < -30 ? 'Lucullus, here on Sulla\'s business, would not come up to Memphis: he said it was a sight for a man at leisure. You are one.' : '',
  ].filter(Boolean).join(' ');
}
const OUTINGS: Record<PlaceId, Outing> = {
  alexandria: {
    label: () => 'Go up the Nile to Memphis and Thebes.', fee: SEASON.nileFee, why: () => null,
    hint: () => `−${den(SEASON.nileFee)}; stress ${num(SEASON.nileStress)}; health ${num(SEASON.nileHealth)} (the heat of the south); learning +1`,
    run: (s) => fx.join(nileText(s.year), fx.money(s, -SEASON.nileFee), fx.stress(s, SEASON.nileStress), fx.health(s, SEASON.nileHealth), fx.improve(s, 'learning')),
  },
  athens: {
    label: () => 'Be initiated into the Mysteries at Eleusis.', fee: SEASON.eleusisFee, why: ritesBar('The Mysteries of Eleusis'),
    hint: () => `−${den(SEASON.eleusisFee)}; pietas +${SEASON.eleusisPietas}; stress ${num(SEASON.eleusisStress)}`,
    run: (s) => fx.join(`You walk the Sacred Way to Eleusis with the crowd of initiates, fast, drink the barley drink, and are shown by torchlight in the Hall of Initiation what no initiate may tell${s.year >= -52 ? '. Cicero, who was initiated here, wrote that Athens gave the world nothing better: the Mysteries teach men to live with joy, and to die with a better hope' : ''}`,
      fx.money(s, -SEASON.eleusisFee), pietas(s, SEASON.eleusisPietas), fx.stress(s, SEASON.eleusisStress)),
  },
  rhodes: {
    label: () => 'Declaim before the rhetors of Rhodes.', fee: SEASON.rhodesFee, why: () => null,
    hint: (s) => `−${den(SEASON.rhodesFee)} for the master's fee; oratory +1 either way; ${pct(rhodesOdds(s))} (oratory) they applaud (dignitas +${SEASON.rhodesDig}), otherwise they pick your Greek apart (stress +${SEASON.rhodesStress})`,
    run: (s) => {
      const paid = fx.money(s, -SEASON.rhodesFee);
      if (chance(s, rhodesOdds(s))) return fx.join(s.year >= -77 ? 'The master sits silent while the others applaud, as Molon once sat silent for Cicero, and then says he pities Greece: its eloquence is going to Rome' : 'The rhetors applaud, and the master asks where you learned your Greek', paid, fx.improve(s, 'oratory'), fx.dignitas(s, SEASON.rhodesDig));
      return fx.join('The master stops you three times, and the young Greeks on the benches grin at every Latin turn in your Greek. You learn more from it than from any praise', paid, fx.improve(s, 'oratory'), fx.stress(s, SEASON.rhodesStress));
    },
  },
  delphi: {
    label: () => 'Put a question to the god.', fee: SEASON.delphiFee, why: ritesBar('The oracle\'s answers'),
    hint: () => `−${den(SEASON.delphiFee)} for the cake and the victim; pietas +${SEASON.delphiPietas}; stress ${num(SEASON.delphiStress)}`,
    run: (s) => fx.join(`You buy the cake and the goat, wait your turn among the envoys of the cities, and give your question to the priests. The answer comes back ${s.year < 50 ? 'in verse' : 'in plain prose'}, and means whatever you need it to mean`,
      fx.money(s, -SEASON.delphiFee), pietas(s, SEASON.delphiPietas), fx.stress(s, SEASON.delphiStress)),
  },
  troy: {
    label: (s) => (s.year >= -190 ? 'Sacrifice to Athena of Ilium, as Lucius Scipio did.' : 'Sacrifice to Athena of Ilium.'), fee: SEASON.iliumFee, why: ritesBar('The sacrifices of Ilium'),
    hint: () => `−${den(SEASON.iliumFee)}; pietas +${SEASON.iliumPietas}; popularity +${SEASON.iliumPop} (Rome likes to hear of a Roman honouring Aeneas' city)`,
    run: (s) => fx.join('You climb to the citadel and offer a heifer to Athena of Ilium, and the men of the town crowd round to watch a Roman honour the goddess of his fathers',
      fx.money(s, -SEASON.iliumFee), pietas(s, SEASON.iliumPietas), fx.popularity(s, SEASON.iliumPop)),
  },
};
const outingOf = (c: Ctx): Outing | undefined => (c.place && String(c.place) in PLACES ? OUTINGS[String(c.place) as PlaceId] : undefined);
function outingBar(s: GameState, c: Ctx): string | null {
  const o = outingOf(c);
  if (!o) return 'There is nothing more to do here.';
  return o.why(s) ?? (s.player.money < o.fee ? `You need ${den(o.fee)}.` : null);
}
/** The talk through the night at a place, with a man of a foreign people met there. */
const TALK_WHERE: Record<PlaceId, string> = { alexandria: 'At a merchant\'s table by the Great Harbour', athens: 'In a portico under the Acropolis', rhodes: 'At a banker\'s house by the harbour', delphi: 'In the guest-house below the temple', troy: 'At the inn of Ilium' };
const TALK_WHY: Record<PlaceId, string> = { alexandria: 'come down to the sea with the goods of his country', athens: 'in Athens to hear the philosophers', rhodes: 'come to Rhodes to hear the rhetors', delphi: 'come to ask the god a question for his people', troy: 'come to see where Troy stood' };
function partnerText(s: GameState, c: Ctx): string {
  const p = placeId(c), d = POWER_DEFS[String(c.pid)];
  return `${TALK_WHERE[p]} you fall in with ${String(c.name)}, one of ${d?.people ?? 'the strangers here'}, ${TALK_WHY[p]}. He keeps you talking until the lamps burn down: Rome's armies and its feuds, its laws and its great men, and what ${!emperor(s) ? 'the Senate means' : s.year >= 286 && s.year < 324 ? 'the emperors mean' : 'Caesar means'} to do next in the East.`;
}
/** The man met at a place joins the house's list. */
function metPartner(s: GameState, c: Ctx): void {
  const pid = String(c.pid);
  if (POWER_DEFS[pid] && c.name) knowExterus(s, pid, String(c.name), 'met', { note: `talked with you through a night ${PLACES[placeId(c)].at}` });
}

const EV: Record<string, EventDef> = {
  abroad_hospes: {
    id: 'abroad_hospes', image: '🤝', title: (_s, c) => `A Guest-Friend Among ${pOf(c)?.people ?? 'a Foreign People'}`,
    valid: (s, c) => standsNow(s, String(c.pid)) && !foreignView(s, String(c.pid))?.friend,
    text: (s, c) => `${openingText(HOSPES_OPEN, s, c)} If you take it, ${pOf(c).people} will count you a friend of one of their own; news of their court will reach you before it reaches the Senate; and if Rome ever turns you out, there is a house beyond the frontier that will open its door.`,
    options: [
      { label: 'Take the half-token: my house to yours.',
        hint: (s, c) => `Their regard for you +10 (now ${num(youNow(s, c))} → ${num(Math.min(100, youNow(s, c) + 10))}); from now on news of their court reaches you first; if you are ever exiled, a refuge at their court; +10% to your odds in any embassy there`,
        effect: (s, c) => {
          const id = String(c.pid);
          const d = POWER_DEFS[id];
          const f = foreignOf(s, id);
          const y0 = f.you ?? 0;
          f.friend = String(c.name);
          knowExterus(s, id, f.friend, 'friend', { token: true, note: `swore guest-friendship with you at his court` });
          f.you = Math.min(100, y0 + 10);
          s.sflags[`abroadNews_${id}`] = rulerNow(s, id) ?? '';
          s.player.houseHistory.push(`${yl(s)}: guest-friendship was sworn with ${String(c.name)}, a noble of ${d.people}.`);
          return fx.join(`The half-token goes into the box by the household gods. ${String(c.name)} of ${d.people} is your guest-friend, and his house is yours`, `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`);
        } },
      { label: 'Thank him, and keep your house to yourself.',
        hint: (s, c) => `Nothing is sworn and nothing lost: their regard for you stays at ${num(youNow(s, c))}`,
        effect: (_s, c) => `${String(c.name)} puts the halves of the token away with a good grace. There is no offence taken, and no tie made.` },
    ],
  },
  abroad_legatio_offer: {
    id: 'abroad_legatio_offer', image: '📜', title: (s, c) => (c.imp && emperor(s) ? 'Caesar\'s Companion' : 'Named an Envoy'),
    valid: (s, c) => standsNow(s, String(c.pid)) && !!rulerNow(s, String(c.pid)) && !atWarWithRome(s, String(c.pid)) && envoyReady(s) && !s.sflags.abroadMission,
    text: (s, c) => {
      const d = pOf(c), f = foreignView(s, d.id)!;
      const client = footingIn(d, s.year) === 'client';
      return `${openingText(OFFER_OPEN, s, c)} ${cap1(d.people)} are ${towards(f.attitude)}${client ? ', and clients of the Roman people who must be reminded what that means' : ''}, and ${strength(d, f.might)}. It means ${MISSION_MONTHS} months away from Rome: no vote in the Senate, no morning crowd at your door, no cases in the Forum.${f.friend ? ` Your guest-friend ${f.friend} is at that court.` : ''}`;
    },
    options: [
      { label: 'Accept, and go.',
        hint: (s, c) => { const id = String(c.pid); return `Away from Rome ${MISSION_MONTHS} months (what can only be done in Rome waits); health −3 for the journey${crossingHint(s, id)}. After a month, an audience: plain words ${pct(plainOdds(s, id))}, flattery ${pct(flatterOdds(s, id))}, threats ${pct(threatOdds(s, id))}, or a gift of ${den(audienceGift(s, id))} (certain)${edgeNote(s, id) && `${edgeNote(s, id)} on plain words and flattery`}`; },
        effect: (s, c) => startMission(s, c) },
      { label: 'Decline.', labelFn: (s) => (s.player.inRome ? 'Decline: your affairs keep you in Rome.' : 'Decline: you have work enough where you are.'),
        hint: (s, c) => `${cap1(favourWord(s, !!c.imp, -3))}; another man goes in your place`,
        effect: (s, c) => fx.join(`Another senator goes in your place, and ${c.imp && emperor(s) ? 'Caesar notes who would not leave Rome for him' : 'the House notes who would not leave Rome for it'}`, favour(s, !!c.imp, -3)) },
    ],
  },
  abroad_audience: {
    id: 'abroad_audience', image: '🏛', title: (s, c) => `Before ${rulerStyle(s, String(c.pid))}`,
    valid: (s, c) => missionOn(s, c) && standsNow(s, String(c.pid)) && !!rulerNow(s, String(c.pid)) && !atWarWithRome(s, String(c.pid)),
    text: (s, c) => {
      const d = pOf(c), f = foreignView(s, d.id)!;
      const client = footingIn(d, s.year) === 'client';
      const ask = client ? 'a client of the Roman people is to keep faith with Rome\'s friends, pay what it owes, and ask Rome\'s leave before it makes war' : `${theTitle(s, d.id)} is to keep ${his(s, d.id)} armies back from Rome's frontier and give no shelter to Rome's enemies`;
      return `${openingText(AUDIENCE_OPEN, s, c)} ${cap1(masters(s))}'s message is plain: ${ask}. ${cap1(d.people)} are ${towards(f.attitude)}, and ${strength(d, f.might)}.${f.friend ? ` Your guest-friend ${f.friend} stands among the nobles, and catches your eye.` : ''}`;
    },
    options: [
      { label: 'Speak plainly, as the Senate instructed.', labelFn: (s) => `Speak plainly, as ${masters(s)} instructed.`,
        hint: (s, c) => `${pct(plainOdds(s, String(c.pid)))} (oratory${edgeNote(s, String(c.pid))}): attitude to Rome +10, their regard for you +5, dignitas +4, ${favourWord(s, imperial(s), 3)}; if ${he(s, String(c.pid))} refuses: attitude −5, regard −5, dignitas −2${failTail(s, c)}`,
        effect: (s, c) => {
          const id = String(c.pid), hostile = hostileCourt(s, id);
          if (chance(s, plainOdds(s, id))) { s.flags.abroadDone = 1; return fx.join(`You say what ${masters(s)} sent you to say, without ornament, and ${theTitle(s, id)} hears it out and agrees to it`, moveCourt(s, id, 10, 5, 4), favour(s, imperial(s), 3)); }
          return fx.join(`${cap1(theTitle(s, id))} hears you out and refuses every point`, moveCourt(s, id, -5, -5, -2), refusedAt(s, c, hostile));
        } },
      { label: 'Flatter the king and his ministers.', labelFn: (s, c) => `Flatter ${theTitle(s, String(c.pid))} and the ministers.`,
        hint: (s, c) => `${pct(flatterOdds(s, String(c.pid)))} (intrigue${edgeNote(s, String(c.pid))}): attitude to Rome +8, their regard for you +12, dignitas +2; if they see through it: attitude −5, regard −3, dignitas −4 (Rome hears that you fawned)${failTail(s, c)}`,
        effect: (s, c) => {
          const id = String(c.pid), hostile = hostileCourt(s, id);
          if (chance(s, flatterOdds(s, id))) { s.flags.abroadDone = 1; return fx.join('You praise the wisdom of the throne and the wit of the ministers, a little more for the ones who matter, and get what you came for', moveCourt(s, id, 8, 12, 2)); }
          return fx.join('The ministers smile at each other while you speak. Word of the fawning Roman reaches Rome before you do', moveCourt(s, id, -5, -3, -4), refusedAt(s, c, hostile));
        } },
      { label: 'Threaten him with Rome\'s legions.', labelFn: (s, c) => `Threaten ${theTitle(s, String(c.pid))} with Rome's legions.`,
        hint: (s, c) => `${pct(threatOdds(s, String(c.pid)))} (martial and dignitas; harder at a strong court): attitude to Rome +12, their regard for you −5, dignitas +8, ${favourWord(s, imperial(s), 4)}; if ${he(s, String(c.pid))} calls your bluff: attitude −20, regard −10, dignitas −5${failTail(s, c)}`,
        effect: (s, c) => {
          const id = String(c.pid), hostile = hostileCourt(s, id);
          if (chance(s, threatOdds(s, id))) { s.flags.abroadDone = 1; return fx.join(`You remind ${theTitle(s, id)} what became of the kings who tried Rome's patience. There is a long silence, and then ${he(s, id)} yields`, moveCourt(s, id, 12, -5, 8), favour(s, imperial(s), 4)); }
          return fx.join(`${cap1(theTitle(s, id))} laughs, and asks where these legions are. ${cap1(his(s, id))} nobles laugh with ${him(s, id)}`, moveCourt(s, id, -20, -10, -5), refusedAt(s, c, hostile));
        } },
      { label: 'Give him a gift of your own.', labelFn: (s, c) => `Give a gift of your own (${den(audienceGift(s, String(c.pid)))}).`,
        hint: (s, c) => `Costs ${den(audienceGift(s, String(c.pid)))}. Certain: attitude to Rome +6, their regard for you +12, dignitas +1`,
        blocked: (s, c) => (s.player.money < audienceGift(s, String(c.pid)) ? `You need ${den(audienceGift(s, String(c.pid)))}.` : null),
        effect: (s, c) => {
          const id = String(c.pid);
          s.flags.abroadDone = 1;
          return fx.join('A gift from your own purse, beyond the gifts of the state, and chosen for the man: the court talks of nothing else for a week, and the business goes through', fx.money(s, -audienceGift(s, id)), moveCourt(s, id, 6, 12, 1));
        } },
    ],
  },
  abroad_refuge: {
    // the letter reads what kind of absence it is (R449): a sentence; a withdrawal from Rome until the storm passes, as
    // Scipio left for Liternum under no sentence (Livy 38.52–53); or, with a year or less to run, a season's visit to a
    // friend abroad, as Scipio Aemilianus' embassy was shown Egypt up the Nile to Memphis (Diodorus 33.28b)
    id: 'abroad_refuge', image: '🏺', title: (s) => (visitNow(s) ? 'An Invitation Beyond the Frontier' : 'A Door Beyond the Frontier'),
    valid: (s, c) => !!player(s).exiled && freeToGo(s) && !refugeTaken(s) && standsNow(s, String(c.pid)) && !!foreignView(s, String(c.pid))?.friend && !atWarWithRome(s, String(c.pid)),
    text: (s, c) => refugeLetter(s, c),
    options: [
      { label: 'Go to your guest-friend\'s country.', labelFn: (s) => (visitNow(s) ? 'Spend the season with your guest-friend.' : 'Go to your guest-friend\'s country.'),
        hint: (s, c) => `Stress −12; his purse +1,500 denarii; their regard for you +5; ${favourWord(s, !!emperor(s), -3)} (${visitNow(s) ? 'men say you have gone visiting a foreign court' : 'men say you have gone over to a foreign court'}); ${visitNow(s) ? 'you are his guest until you go home' : s.flags.withdrawn ? 'you live among them while you stay away from Rome' : 'you live among them while the exile lasts'}${crossingHint(s, String(c.pid), 'the crossing')}`,
        effect: (s, c) => {
          const why = cannotGo(s);
          if (why) return `You cannot go. ${why}`;
          const id = String(c.pid), visit = visitNow(s), away = !!s.flags.withdrawn;
          takeRefuge(s);
          const f = foreignOf(s, id); const y0 = f.you ?? 0; f.you = Math.min(100, y0 + 5);
          enterCourt(s, id, f.friend, visit);
          const people = POWER_DEFS[id].people;
          return fx.join(visit ? `${f.friend} meets you at the frontier with horses and a purse, and a list of everything he means to show you` : `${f.friend} meets you at the frontier with horses and a purse. ${away ? 'A man who has only withdrawn from Rome is still a man Rome has lost sight of' : 'Exile among friends is still exile'}, but it is warmer`,
            fx.stress(s, -12), fx.money(s, 1500), `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`, favour(s, !!emperor(s), -3),
            visit ? `You will be his guest among ${people} until you go home` : away ? `You will live among ${people} while you stay away from Rome` : `You will live among ${people} while your exile lasts`);
        } },
      { label: 'Stay where the sentence sends you, and thank him.', labelFn: (s) => (s.flags.withdrawn ? 'Stay where you are, and thank him.' : 'Stay where the sentence sends you, and thank him.'),
        hint: () => 'Stress −3: it is something, to be wanted somewhere',
        effect: (s, c) => fx.join(`You write back to ${foreignView(s, String(c.pid))?.friend ?? 'him'} with thanks, and stay where Rome can see you`, fx.stress(s, -3)) },
    ],
  },
  // —— the chapter of a refuge (R440): the table, the ruler's requests, Romans with news, the recall ——
  abroad_court_table: {
    // the middle way, the court's dress and your own gods, as Rabirius wore the Greek cloak at Ptolemy's court and
    // Rutilius at Mytilene (Cicero, For Rabirius Postumus 25–27)
    id: 'abroad_court_table', image: '🍷', title: (s, c) => tableTitle(s, String(c.pid)),
    // an exile at the court that took him in, or a guest there for a season (R465)
    valid: (s, c) => atCourt(s, c) || guestAt(s, c),
    text: (s, c) => tableText(s, c),
    options: [
      { label: 'Live as they live: their dress, their table, their gods.',
        hint: (s) => `Their regard for you +8; stress −4; ${favourWord(s, imp(s), -3)} (Rome hears that you have turned foreigner)`,
        effect: (s, c) => { const id = String(c.pid); return fx.join(livesAs(id), shift(s, id, 0, 8), fx.stress(s, -4), favour(s, imp(s), -3)); } },
      { label: 'Wear their dress at court, and keep your own gods.',
        hint: () => 'Their regard for you +4; stress −2',
        effect: (s, c) => fx.join('You wear what the court wears and eat what it eats, and keep your household gods in your own room. No one at court minds, and no one in Rome can say you have forgotten what you are', shift(s, String(c.pid), 0, 4), fx.stress(s, -2)) },
      { label: 'Keep the toga, and the gods of Rome.',
        hint: () => 'Their regard for you −2; dignitas +3 (Rome hears that you have not forgotten what you are)',
        effect: (s, c) => fx.join('You come to table in the toga, and pour your own wine for your own gods. The court thinks you proud, and says so; Rome hears of it, and thinks the better of you', shift(s, String(c.pid), 0, -2), fx.dignitas(s, 3)) },
    ],
  },
  abroad_court_letter: {
    id: 'abroad_court_letter', image: '✉', title: () => 'A Letter to the Governor',
    valid: (s, c) => sameRuler(s, c) && !!manOf(s, c)?.alive && !manOf(s, c)?.exiled,
    text: (s, c) => {
      const id = String(c.pid), prov = provinceNameIn(String(c.prov), s.year);
      const m = MATTERS[Number(c.m)] ?? MATTERS[0];
      return `${cap1(theTitle(s, id))} sends for you. ${m.t(s, id, prov)}. ${manName(s, c)}, who governs ${prov} for ${imp(s) ? 'Caesar' : 'Rome'} this year, will read a letter from a Roman of rank sooner than he will hear an envoy, and ${he(s, id)} asks you to write it.`;
    },
    options: [
      { label: 'Plead the case to the governor in your own name.',
        hint: (s, c) => `${pct(courtOdds.plead(s, c))} (oratory, and ${manName(s, c)}'s opinion of you) the governor gives way: attitude to Rome +5, their regard for you +10, a gift of ${den(courtThanks(s, String(c.pid)))}, ${manName(s, c)}'s opinion of you +3; if he refuses: their regard for you −4, ${manName(s, c)}'s opinion of you −5, ${favourWord(s, imp(s), -3)} (Rome hears that an exile writes for a foreign court)`,
        effect: (s, c) => {
          const id = String(c.pid), g = manOf(s, c);
          if (chance(s, courtOdds.plead(s, c))) return fx.join(`Your letter goes to ${manName(s, c)} in your own name, and it is the letter of a man who knows how Romans are persuaded. The governor gives way, and ${theTitle(s, id)} sends you ${his(s, id)} thanks in silver`, shift(s, id, 5, 10), fx.money(s, courtThanks(s, id)), opinionOf(g, 3, 'a letter from an exile'));
          return fx.join(`${manName(s, c)} sends your letter back unanswered, and tells his staff what he thinks of an exile who writes for a foreign court`, shift(s, id, 0, -4), opinionOf(g, -5, 'a letter from an exile'), favour(s, imp(s), -3));
        } },
      { label: 'Tell your host plainly what Rome will grant, and write only that.',
        hint: (s, c) => `${pct(courtOdds.truth(s, c))} (oratory, and their regard for you) ${he(s, String(c.pid))} takes it well: attitude to Rome +8, their regard for you +4, ${favourWord(s, imp(s), 3)}; if not: their regard for you −6`,
        effect: (s, c) => {
          const id = String(c.pid);
          if (chance(s, courtOdds.truth(s, c))) return fx.join(`You tell ${theTitle(s, id)} what Rome will grant and what it will not, and write only that. ${cap1(he(s, id))} takes it well, and the governor grants the little that was asked`, shift(s, id, 8, 4), favour(s, imp(s), 3));
          return fx.join(`You tell ${theTitle(s, id)} what Rome will not grant. ${cap1(he(s, id))} hears it as an exile's cowardice`, shift(s, id, 0, -6));
        } },
      { label: 'Refuse: an exile does not write to Rome\'s governors.',
        hint: (s) => `Their regard for you −6; ${favourWord(s, imp(s), 2)} (Rome hears that you would not meddle)`,
        effect: (s, c) => { const id = String(c.pid); return fx.join(`You will not write to Rome's governors for a foreign court, and say so. ${cap1(theTitle(s, id))} does not ask again`, shift(s, id, 0, -6), favour(s, imp(s), 2)); } },
    ],
  },
  abroad_court_tutor: {
    // Sertorius schooled the sons of the Spanish chiefs in Greek and Latin at Osca (Plutarch, Sertorius 14)
    id: 'abroad_court_tutor', image: '📖', title: () => 'A Prince to Teach',
    valid: (s, c) => sameRuler(s, c),
    text: (s, c) => { const id = String(c.pid); return `${cap1(theTitle(s, id))} has a son of fourteen who will one day have to deal with Rome, and ${he(s, id)} asks you to teach him: to read and speak Latin, to know how Romans make their laws, and how they keep their word, and when they break it.`; },
    options: [
      { label: 'Teach him Latin and the laws of the Romans.',
        hint: (s) => `${pct(courtOdds.latin(s))} (learning) the boy learns: attitude to Rome +6, their regard for you +10; if he will not: their regard for you −4`,
        effect: (s, c) => {
          const id = String(c.pid);
          if (chance(s, courtOdds.latin(s))) return fx.join('The boy learns quickly: within the year he reads Latin aloud at court, and argues points of Roman law with you over dinner', shift(s, id, 6, 10));
          return fx.join('The boy would rather ride than read, and complains of his Roman teacher to anyone who will listen', shift(s, id, 0, -4));
        } },
      { label: 'Teach him to speak in public, as young Romans are taught.',
        hint: (s) => `${pct(courtOdds.rhetor(s))} (oratory) he takes to it: their regard for you +8, and teaching sharpens your own speaking (oratory +1); if he takes against you: their regard for you −3`,
        effect: (s, c) => {
          const id = String(c.pid);
          if (chance(s, courtOdds.rhetor(s))) return fx.join('You teach him as you were taught, from the first exercises up, and teaching it sharpens your own', shift(s, id, 0, 8), fx.improve(s, 'oratory'));
          return fx.join('He takes every correction as an insult, and the lessons stop', shift(s, id, 0, -3));
        } },
      { label: 'Teach him, and ask a teacher\'s fees for it.',
        hint: (s, c) => `+${den(tutorFee(s, String(c.pid)))} in fees; their regard for you −2 (a guest who asks for wages)`,
        effect: (s, c) => { const id = String(c.pid); return fx.join(`You teach him, and take a teacher's fees for it, as any Greek rhetor would. ${cap1(theTitle(s, id))} pays, and thinks a little less of you`, fx.money(s, tutorFee(s, id)), shift(s, id, 0, -2)); } },
    ],
  },
  abroad_court_counsel: {
    // Demaratus before Xerxes (Herodotus 7.101–105); Hannibal before Antiochus (Livy 36.7)
    id: 'abroad_court_counsel', image: '🏛', title: () => 'Envoys from Rome',
    valid: (s, c) => sameRuler(s, c),
    text: (s, c) => { const id = String(c.pid); return `Word comes up the road that envoys from ${imp(s) ? 'Caesar' : 'the Senate'} are three days from ${seatIn(POWER_DEFS[id], s.year).name}. ${cap1(theTitle(s, id))} sends for you at night. What do they want? How should ${he(s, id)} receive them? What will Rome do if ${he(s, id)} says no? Xerxes once asked the Spartan exile Demaratus the same about the Greeks, and laughed at the answer.`; },
    options: [
      { label: 'Counsel peace: give Rome what it asks.',
        hint: (s) => `Certain: attitude to Rome +10; their regard for you −3 (the young nobles call you Rome's man); ${favourWord(s, imp(s), 4)}`,
        effect: (s, c) => { const id = String(c.pid); return fx.join(`You tell ${theTitle(s, id)} to give the envoys what they ask, and quickly. ${cap1(he(s, id))} does, with a bad grace, and the young nobles call you Rome's man behind your back`, shift(s, id, 10, -3), favour(s, imp(s), 4)); } },
      { label: 'Counsel firmness: Rome respects a ruler who bargains.',
        hint: (s) => `${pct(courtOdds.firm(s))} (intrigue) the envoys give way: attitude to Rome −4, their regard for you +10; if they go home angry: attitude to Rome −8, their regard for you +4, ${favourWord(s, imp(s), -6)} (Rome hears whose counsel it was)`,
        effect: (s, c) => {
          const id = String(c.pid);
          if (chance(s, courtOdds.firm(s))) return fx.join(`You tell ${theTitle(s, id)} how ${imp(s) ? 'Caesar\'s men bargain, and where they give way' : 'the Senate bargains, and where it gives way'}. The envoys go home with less than they came for, and ${theTitle(s, id)} knows whom to thank`, shift(s, id, -4, 10));
          return fx.join(`${cap1(theTitle(s, id))} bargains as you taught ${him(s, id)}, and the envoys go home angry. Rome hears whose counsel it was`, shift(s, id, -8, 4), favour(s, imp(s), -6));
        } },
      { label: 'Ask to meet the envoys yourself.',
        hint: (s) => `${pct(courtOdds.meet(s))} (oratory) they will talk to you: attitude to Rome +6, their regard for you +6, ${favourWord(s, imp(s), 3)}, dignitas +3; if they will not speak to an exile: dignitas −4, their regard for you −3`,
        effect: (s, c) => {
          const id = String(c.pid);
          if (chance(s, courtOdds.meet(s))) return fx.join('The envoys meet you at dinner as if by chance, and between the courses you settle what the audience will only have to announce', shift(s, id, 6, 6), favour(s, imp(s), 3), fx.dignitas(s, 3));
          return fx.join('The envoys will not speak to an exile, and make sure the court sees them turn away from you', fx.dignitas(s, -4), shift(s, id, 0, -3));
        } },
    ],
  },
  abroad_court_trader: {
    // Italian traders at Cirta and Vaga (Sallust, Jugurtha 26, 47) and at Petra (Strabo 16.4.21)
    id: 'abroad_court_trader', image: '⚖', title: () => 'A Roman Trader',
    valid: (s, c) => atCourt(s, c),
    text: (s, c) => { const id = String(c.pid); return `A Roman trader comes ${toPlace(POWER_DEFS[id], s.year)} to buy ${goodsIn(id, Number(c.g) || 0)}, and seeks you out: a Roman face at court is worth more to him than a letter of credit. He brings news from Italy, months old: ${romeNews(s)}. He also asks a favour: a word in the right ear, so that his goods go through the tolls untaxed.`; },
    options: [
      { label: 'Speak for him at court.',
        hint: (s, c) => `${pct(courtOdds.trader(s, c))} (their regard for you) it works: a share of his profit, +${den(traderShare(s, String(c.pid)))}, and attitude to Rome +3; if the toll-masters take offence: their regard for you −4`,
        effect: (s, c) => {
          const id = String(c.pid);
          if (chance(s, courtOdds.trader(s, c))) return fx.join('A word at the right supper, and his goods go through untaxed. He pays you a share of his profit before he leaves, in good Roman silver', fx.money(s, traderShare(s, id)), shift(s, id, 3, 0));
          return fx.join('The toll-masters hear who asked, and make sure the whole court knows that the Roman exile is a trader\'s man', shift(s, id, 0, -4));
        } },
      { label: 'Give him letters to carry home.',
        hint: () => 'Influence +3, stress −3: your friends in Rome hear from you before the season closes',
        effect: (s) => fx.join('He takes a packet of letters to Italy: to your family, your freedmen, and every friend you have left', fx.influence(s, 3), fx.stress(s, -3)) },
      { label: 'Buy his Italian wine for your hosts\' table.',
        hint: () => `Costs ${den(WINE_COST)}; their regard for you +6`,
        blocked: (s) => (s.player.money < WINE_COST ? `You need ${den(WINE_COST)}.` : null),
        effect: (s, c) => fx.join('You buy the best of his wine and send it to your hosts with your compliments. It is drunk the same night', fx.money(s, -WINE_COST), shift(s, String(c.pid), 0, 6)) },
    ],
  },
  abroad_court_envoy: {
    id: 'abroad_court_envoy', image: '🦅', title: () => 'A Senator at Court',
    valid: (s, c) => atCourt(s, c) && !!manOf(s, c)?.alive && !manOf(s, c)?.exiled,
    text: (s, c) => {
      const id = String(c.pid), p = manOf(s, c);
      const tie = !p ? '' : p.opinion >= 20 ? ' He was your friend in Rome, and still is.' : p.opinion <= -20 ? ' He was no friend of yours in Rome, and his greeting is cold.' : '';
      return `${manName(s, c)} comes ${toPlace(POWER_DEFS[id], s.year)} on ${imp(s) ? 'Caesar\'s' : 'the Senate\'s'} business, and the whole court watches to see whether the Roman envoy will greet the Roman exile. He does, after the audience, where few can see.${tie} He has news of your friends and your enemies, and he leaves within the month.`;
    },
    options: [
      { label: 'Tell him what you know of the court.',
        hint: (s, c) => `Attitude to Rome +5 (the envoy, well briefed, handles the court well); their regard for you −5 (the court learns whom you talked to); ${manName(s, c)}'s opinion of you +5; ${favourWord(s, imp(s), 3)}`,
        effect: (s, c) => { const id = String(c.pid); return fx.join(`You tell ${manName(s, c)} who matters at court and who only looks it, and what ${theTitle(s, id)} ${vb(s, id, 'wants', 'want')} more than ${hostHe(s, id)} will say. He handles the audience well, and the court learns whom he talked to`, shift(s, id, 5, -5), opinionOf(manOf(s, c), 5, 'news of a foreign court'), favour(s, imp(s), 3)); } },
      { label: 'Ask him to speak for your recall.',
        hint: (s, c) => `${pct(courtOdds.plea(s, c))} (his opinion of you, and your influence) your exile is cut by a year; if he will not: stress +5; either way their regard for you −3 (the court sees you begging Rome)`,
        blocked: (s) => recallBar(s),
        effect: (s, c) => {
          const id = String(c.pid);
          if (chance(s, courtOdds.plea(s, c))) { const t = shortenExile(s); return fx.join(`${manName(s, c)} promises to speak for you, and keeps his word: a year is taken off your exile, which now ends in ${yearLabel(t)}`, shift(s, id, 0, -3)); }
          return fx.join(`${manName(s, c)} listens politely, and promises nothing`, fx.stress(s, 5), shift(s, id, 0, -3));
        } },
      { label: 'Keep away from him.',
        hint: (s, c) => `Their regard for you +4 (the court sees where your loyalty lies now); ${manName(s, c)}'s opinion of you −3`,
        effect: (s, c) => fx.join('You keep to your house while the envoy is at court, and send him no message. The court notices, as it was meant to', shift(s, String(c.pid), 0, 4), opinionOf(manOf(s, c), -3, 'kept away from him abroad')) },
    ],
  },
  abroad_court_exile: {
    // exiles found each other abroad: Brutus visited Marcellus at Mytilene (Seneca, Consolation to Helvia 9.4–8)
    id: 'abroad_court_exile', image: '🕯', title: () => 'Another Exile',
    valid: (s, c) => atCourt(s, c) && !!manOf(s, c)?.alive && !!manOf(s, c)?.exiled,
    text: (s, c) => {
      const id = String(c.pid), p = manOf(s, c);
      const tie = !p ? '' : p.opinion >= 20 ? ' He was your friend in Rome.' : p.opinion <= -20 ? ' He was no friend of yours in Rome, and he knows that you remember it.' : '';
      return `${manName(s, c)} comes ${toPlace(POWER_DEFS[id], s.year)} with two slaves and a box of books, driven out of Rome as you were, and with fewer friends abroad. He comes to your door before he goes to ${seatOf(s, id)}.${tie}`;
    },
    options: [
      { label: 'Take him into your house.',
        hint: (s, c) => `Costs ${den(KEEP_COST)} for his keep; stress −4 (a Roman to talk to); ${manName(s, c)}'s opinion of you +20`,
        blocked: (s) => (s.player.money < KEEP_COST ? `You need ${den(KEEP_COST)}.` : null),
        effect: (s, c) => fx.join(`${manName(s, c)} lives under your roof through the winter, and you talk of Rome every night until the lamps go out`, fx.money(s, -KEEP_COST), fx.stress(s, -4), opinionOf(manOf(s, c), 20, 'took him in, in exile')) },
      { label: 'Present him at court.',
        hint: (s, c) => `${pct(courtOdds.present(s, c))} (their regard for you) your hosts take him in: their regard for you +3, ${manName(s, c)}'s opinion of you +10; if not: their regard for you −6 (one Roman exile is enough)`,
        effect: (s, c) => {
          const id = String(c.pid);
          if (chance(s, courtOdds.present(s, c))) return fx.join(`${cap1(rulerMid(s, id))} ${vb(s, id, 'takes', 'take')} him in for your sake, and ${manName(s, c)} does not forget who asked`, shift(s, id, 0, 3), opinionOf(manOf(s, c), 10, 'presented him at a foreign court'));
          return fx.join(`${cap1(rulerMid(s, id))} ${vb(s, id, 'gives', 'give')} him a meal and a purse and ${vb(s, id, 'sends', 'send')} him on his way. The court wonders aloud how many more Romans you mean to bring`, shift(s, id, 0, -6));
        } },
      { label: 'Turn him away.',
        hint: (s, c) => `Their regard for you +2; stress +4; ${manName(s, c)}'s opinion of you −20`,
        effect: (s, c) => fx.join('You send word that you cannot receive him. He goes on toward the coast, and you do not sleep well', shift(s, String(c.pid), 0, 2), fx.stress(s, 4), opinionOf(manOf(s, c), -20, 'turned him away in exile')) },
    ],
  },
  // —— a guest's season (R449): the scenes of a short withdrawal spent with a guest-friend abroad; and of a season abroad
  //    of his own choosing (R465), at a guest-friend's court or at a place (ctx.place: Alexandria, Athens, Rhodes,
  //    Delphi, Ilium) ——
  abroad_visit_sights: {
    // a host showed a Roman guest his country: Ptolemy VIII took Scipio Aemilianus' embassy up the Nile to Memphis, and
    // they marvelled at the land and its people (Diodorus 33.28b); what a place shows in its year is placeSights
    id: 'abroad_visit_sights', image: '🏹', title: (s, c) => (c.place ? PLACES[placeId(c)].title : `The Country of ${friendOf(s, String(c.pid)) ?? 'Your Host'}`),
    valid: (s, c) => (c.place ? placeOn(s, c) : atCourt(s, c) || guestAt(s, c)),
    text: (s, c) => {
      if (c.place) return placeSights(s, c);
      const d = POWER_DEFS[String(c.pid)];
      return `${friendOf(s, d.id) ?? 'Your host'} ${player(s).exiled ? 'keeps his word' : 'is as good as his letters'}. For a month he shows you his country as a host shows a guest he hopes to see again: ${sightsOf(d)}. Everywhere you go ${d.people} come out to look at the Roman, and you look back at them.`;
    },
    options: [
      { label: 'Ride out with him, and see everything.', labelFn: (_s, c) => (c.place ? 'See everything there is to see.' : 'Ride out with him, and see everything.'),
        hint: (_s, c) => (c.place ? 'Stress −6; health −2 (the roads)' : 'Their regard for you +5; stress −6; health −2 (the roads)'),
        effect: (s, c) => (c.place
          ? fx.join(`You see everything ${PLACES[placeId(c)].at} from first light to the lamps, and come back footsore and full of things to tell`, fx.stress(s, -6), fx.health(s, -2))
          : fx.join('You ride where he rides, eat what his herdsmen eat, and come back burned by the sun and full of things to tell', shift(s, String(c.pid), 0, 5), fx.stress(s, -6), fx.health(s, -2))) },
      { label: 'Write down what you see of their country.', labelFn: (_s, c) => (c.place ? 'Write down everything you see.' : 'Write down what you see of their country.'),
        hint: (s) => `Learning +1 (or the chance of it); influence +2 (${emperor(s) ? 'Caesar' : 'the Senate'} will want to hear what you saw); stress −3`,
        effect: (s, c) => fx.join(c.place ? `You fill tablet after tablet ${PLACES[placeId(c)].at}: what things cost, who governs whom, and every inscription you can read`
          : `Your host laughs at the Roman who writes down the depth of every ford, and answers every question. ${cap1(POWER_DEFS[String(c.pid)].people)} have fewer secrets from you now`, fx.improve(s, 'learning'), fx.influence(s, 2), fx.stress(s, -3)) },
      // each place's own outing (R465): up the Nile, Eleusis, the oracle, Athena of Ilium, the rhetors of Rhodes
      { label: 'Do what the place is famous for.', labelFn: (s, c) => outingOf(c)?.label(s) ?? 'Do what the place is famous for.',
        hidden: (s, c) => { const o = outingOf(c); return !o || !!o.why(s); }, blocked: (s, c) => outingBar(s, c),
        hint: (s, c) => outingOf(c)?.hint(s) ?? 'Stress −4',
        effect: (s, c) => outingOf(c)?.run(s) ?? fx.stress(s, -4) },
    ],
  },
  abroad_visit_talk: {
    // a king and his Roman guest talked through the night: Masinissa kept the young Scipio Aemilianus at table late into
    // the night in 150 BC, speaking of nothing but the elder Africanus (Cicero, On the Republic 6.9–10); at a place, a
    // man of a foreign people met there (partnerCtx), who joins the house's list
    id: 'abroad_visit_talk', image: '🍽', title: () => 'Talk Through the Night',
    valid: (s, c) => (c.place ? placeOn(s, c) && standsNow(s, String(c.pid)) && !atWarWithRome(s, String(c.pid)) : atCourt(s, c) || guestAt(s, c)),
    text: (s, c) => {
      if (c.place) return partnerText(s, c);
      const id = String(c.pid), host = rulerNow(s, id) ? rulerMid(s, id) : friendOf(s, id) ?? 'your host';
      return `Before you go, ${host} keeps you at table until the lamps burn down, asking about Rome: its consuls and its armies, its feuds and its laws, the men who matter there and the men who only think they do. Nobody else at the table is allowed to speak.`;
    },
    options: [
      { label: 'Answer him freely.',
        hint: () => 'Their regard for you +6; stress −3',
        effect: (s, c) => {
          if (!c.place) return fx.join('You talk until the slaves are asleep against the walls. At dawn your host says he has learned more of Rome in a night than from all its envoys', shift(s, String(c.pid), 0, 6), fx.stress(s, -3));
          metPartner(s, c);
          return fx.join(`You talk until the lamps gutter. At dawn ${String(c.name)} says he has learned more of Rome in a night than from all its envoys, and promises to write`, shift(s, String(c.pid), 0, 6), fx.stress(s, -3));
        } },
      { label: 'Ask him in turn how his country is ruled.',
        hint: (s) => `${pct(visitAskOdds(s))} (intrigue): influence +4 (you can tell ${emperor(s) ? 'Caesar' : 'the Senate'} what you learned) and their regard for you +2; if he takes you for a spy: their regard for you −4`,
        effect: (s, c) => {
          const id = String(c.pid);
          if (c.place) metPartner(s, c);
          if (chance(s, visitAskOdds(s))) return fx.join(c.place ? 'He answers as one stranger to another far from home, and tells you more than he means to: who matters among his people, what his country trades, and what it fears from Rome'
            : 'He answers as one host to another, and tells you more than he means to: who his rivals are, what his treasury holds, and what he fears from Rome', fx.influence(s, 4), shift(s, id, 0, 2));
          return fx.join(c.place ? 'He goes quiet, finds a reason to leave early, and is gone from the city by morning'
            : 'The table goes quiet. He answers with a story about a guest who asked too many questions, and the evening ends early', shift(s, id, 0, -4));
        } },
    ],
  },
  abroad_court_recall: {
    // go home, as Metellus Numidicus did, or stay, as Rutilius Rufus did (Seneca, Letters 24.4): staying ends the
    // career and not the life or the house. Option 0 is the bots' choice.
    id: 'abroad_court_recall', image: '🏠', title: (s) => (s.flags.withdrawn ? 'The Road Home' : 'The Recall'),
    valid: (s, c) => atCourt(s, c) && !s.flags.refugeHome && !s.flags.refugeStay && exileTerm(s) !== undefined,
    text: (s, c) => recallText(s, c),
    options: [
      { label: 'Go home to Rome.',
        hint: (s, c) => `In January you go home, and your exile ends. A parting gift of ${den(partingGift(s, String(c.pid)))}; attitude to Rome +3 and their regard for you +8: you take their good will home with you`,
        effect: (s, c) => goHome(s, String(c.pid)) },
      { label: 'Stay where you are for the rest of your life.',
        hint: (s, c) => `You will never go home: your exile has no end, and no office in Rome will be yours again, though your house goes on. An estate worth ${den(estateGift(s, String(c.pid)))}; their regard for you +10; stress −10; ${favourWord(s, imp(s), -5)}`,
        effect: (s, c) => stayAbroad(s, String(c.pid)) },
    ],
  },
};
Object.assign(EVENTS, EV);
