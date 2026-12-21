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
import type { GameState, Person } from './types';
import { EVENTS, fitting, openingText, rollOpening, type EventDef, type Opening } from './events';
import { ACTIONS } from './actions';
import { chance, clamp, pick, rand } from './rng';
import { addOpinion, age, log, netWorth, player, stat } from './util';
import { factionName } from './factionNames';
import * as fx from './effects';
import { atWarWithRome, attitudeWord, foreignOf, foreignView, mightWord, powersNow, regardWord, rulerNow } from './foreignState';
import { POWER_DEFS, footingIn, rulerIn, type PowerDef } from '../data/powers';
import { arcSoon } from './arcs';
import { MISSION_FLAGS, abroadSuccession, clearMission, exileStart, refugeOpen, refugeTaken, takeRefuge } from './abroadState';
import { hostNames, hostTown } from './hospites';
import { knowExterus } from './exteri';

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
const isQueen = (s: GameState, id: string) => { const d = POWER_DEFS[id]; const h = d ? rulerIn(d, s.year) : undefined; return !!h?.queen && h.name === rulerNow(s, id); };
const his = (s: GameState, id: string) => (isQueen(s, id) ? 'her' : 'his');
const he = (s: GameState, id: string) => (isQueen(s, id) ? 'she' : 'he');
const him = (s: GameState, id: string) => (isQueen(s, id) ? 'her' : 'him');
function titleOf(s: GameState, id: string): string {
  const d = POWER_DEFS[id];
  if (!d) return 'king';
  const h = rulerIn(d, s.year);
  const title = (h && h.name === rulerNow(s, id) && h.title) || d.title;
  return isQueen(s, id) ? title.replace(/king/i, (m) => (m[0] === 'K' ? 'Queen' : 'queen')) : title;
}
/** How a line names the ruler of a power now: "King Jugurtha of Numidia"; a title that is a name of its own ("King of
 *  Kings") is left to theTitle, so the name reads in any sentence: "Orodes II of Parthia". */
export function rulerStyle(s: GameState, id: string): string {
  const d = POWER_DEFS[id];
  if (!d) return id;
  const name = rulerNow(s, id);
  if (!name) return `the chiefs of ${d.people}`;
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
  if (!name) return `the chiefs of ${d.people}`;
  const t = titleOf(s, id);
  if (/^[A-Z]/.test(t)) return `${name} of ${d.name}`;
  if (/^(king|queen)$/i.test(t)) return `${cap1(t.toLowerCase())} ${name} of ${d.name}`;
  return `the ${t.toLowerCase()} ${name} of ${d.kind === 'tribes' ? d.people : d.name}`;
}
/** "the king", "the queen", "the King of Kings"; "the chiefs" for a people with no single ruler. */
const theTitle = (s: GameState, id: string) => (rulerNow(s, id) ? `the ${titleOf(s, id)}` : 'the chiefs');
/** The court a noble belongs to: "the court of King Jugurtha of Numidia", or the people itself. */
const courtOf = (s: GameState, id: string) => (rulerNow(s, id) ? (POWER_DEFS[id]?.kind === 'tribes' ? `the hall of ${rulerMid(s, id)}` : `the court of ${rulerMid(s, id)}`) : POWER_DEFS[id]?.people ?? id);
/** The powers with a ruler now, who can read a letter and receive an embassy. */
const courts = (s: GameState): PowerDef[] => powersNow(s).filter((d) => !!rulerNow(s, d.id));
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
  return { who: 'the chiefs', plural: true, pos: 'their', name: `The chiefs of ${d.people}` };
}
/** The letter's address, for its line in the list: the ruler, your guest-friend among his people, or their chiefs. */
const addressLabel = (s: GameState, d: PowerDef): string => (rulerNow(s, d.id) ? rulerStyle(s, d.id)
  : foreignView(s, d.id)?.friend ? `Your guest-friend ${foreignView(s, d.id)!.friend} among ${d.people}, who follow no one man this year` : `The chiefs of ${d.people}, who follow no one man this year`);
function letterBar(s: GameState, d: PowerDef): string | undefined {
  if (atWarWithRome(s, d.id)) return `Rome is at war with ${d.people}: a letter to them now would be read as treason.`;
  if (!greatName(s) && !knowsYou(s, d.id)) return `No one at ${courtOf(s, d.id)} knows your house: until you sit in the Senate or are worth 50,000 denarii, you can write only where your family is known.`;
  const at = s.flags[`abroadLetter_${d.id}`];
  if (at !== undefined && now(s) - at < LETTER_GAP) {
    const ago = now(s) - at, wait = LETTER_GAP - ago;
    return `You wrote to ${d.name} ${ago === 0 ? 'this month' : `${ago} month${ago === 1 ? '' : 's'} ago`}: another letter so soon would read as begging (wait ${wait} more month${wait === 1 ? '' : 's'}).`;
  }
  const g = letterGift(s, d.id);
  if (s.player.money < g) return tokenLetter(s, d.id) ? `Even a token costs ${den(g)}, and you have ${den(Math.max(0, Math.floor(s.player.money)))}.` : `The gift costs ${den(g)}.`;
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
    : fx.join(`${r.name} ${verb} with a gift: ${goods}, carried to your house through the streets where all Rome can see it`, fx.dignitas(s, goodsDignitas(token)));
}
/** What a young man sends with a token letter. */
const TOKENS = ['a cloak of good Apulian wool', 'a jar of the best oil of Venafrum', 'a silver cup that was your grandfather\'s', 'a pair of good hunting dogs'];

ACTIONS.push({
  id: 'abroad_letter', name: 'Write to a King', category: 'social',
  desc: 'Write to a ruler beyond the frontier, and send a gift worthy of his court; where a people has no king, write to its chiefs or to your guest-friend among them. Kings remember the Romans who remember them, and a name known at a foreign court is worth something in the Senate and more in an embassy.',
  visible: (s) => { const pc = player(s); return pc.alive && age(s, pc) >= 16 && (greatName(s) || letterTargets(s).some((d) => knowsYou(s, d.id))); },
  blocked: (s) => (letterTargets(s).length ? null : 'No king reigns beyond the frontier this year to read a letter from you.'),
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
    const to = rulerNow(s, d.id) ? `${rulerMid(s, d.id)} at ${d.capital.name}`
      : f.friend ? `your guest-friend ${f.friend} at ${hostTown(d.id, f.friend)}, for the chiefs of ${d.people} to hear` : `the chiefs of ${d.people}, by a trader going to ${d.capital.name}`;
    const sent = token ? `in your own hand, and send what a young man of your house can: ${pick(s, TOKENS)}` : 'and send a gift worthy of the court';
    const head = fx.join(`You write to ${to}, ${sent}`, fx.money(s, -g), `their regard for you ${sg(f.you - before)} (now ${num(f.you)})`);
    return chance(s, p) ? fx.join(head, letterAnswer(s, d, g, token)) : fx.join(head, `No answer comes this season: ${r.who} ${r.plural ? 'keep' : 'keeps'} ${r.pos} own counsel (${pct(p)} chance of a reply)`);
  },
});

// —— A guest-friend across the frontier ——
// The names (HOSPITES) and towns of the nobles who could be your guest-friend are in engine/hospites.ts.
export { HOST_LISTS, hostNames, hostTown } from './hospites';

const HOSPES_OPEN: Opening[] = [
  { text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${String(c.name)}, a noble of ${courtOf(s, d.id)}, writes to you from ${hostTown(d.id, String(c.name))}. Your name is spoken well there, he says, and he would count it an honour to be your guest-friend, as great men of his country and of Rome have been before. With the letter comes half of a small bronze token, cut to fit the half he keeps.`; } },
  { ok: (s) => s.player.inRome, text: (_s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${String(c.name)} comes to Rome among the envoys of ${d.people}, and calls at your house the morning after the Senate hears them. He has heard your name in ${hostTown(d.id, String(c.name))}. Before he leaves he takes out a little bronze tablet shaped like two clasped hands, breaks it cleanly in two, and holds out one half.`; } },
  { text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `A traveller from ${hostTown(d.id, String(c.name))} brings you a letter and a gift of the country: ${String(c.name)}, a man of rank at ${courtOf(s, d.id)}, offers you his house as yours, and asks for yours as his. "Let our sons be friends, as we will be," he writes, and seals it with half of a broken token.`; } },
];

function queueHospes(s: GameState, id: string): void {
  s.flags.abroadHospesYear = s.year; // at most one such offer a year, from any court
  const c: Ctx = { pid: id, name: pick(s, hostNames(s, id)) };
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
    && !s.player.candidacy && !pc.currentOffice && s.princepsId !== s.playerId;
}
const friendEdge = (s: GameState, id: string) => (foreignView(s, id)?.friend ? 0.1 : 0);
/** Speak plainly, as instructed: oratory, against a court's pride and its strength. Your guest-friend there +10%. */
export function plainOdds(s: GameState, id: string): number {
  const f = foreignView(s, id);
  return clamp(0.35 + stat(player(s), 'oratory') * 0.03 + (f?.attitude ?? 0) / 400 - ((f?.might ?? 40) - 40) / 400 + friendEdge(s, id), 0.05, 0.9);
}
/** Flatter the ruler and his ministers: intrigue, and what the court already thinks of you. Guest-friend +10%. */
export function flatterOdds(s: GameState, id: string): number {
  const f = foreignView(s, id);
  return clamp(0.3 + stat(player(s), 'intrigue') * 0.035 + (f?.you ?? 0) / 400 + friendEdge(s, id), 0.05, 0.9);
}
/** Threaten him with Rome's legions: martial and dignitas, much worse at a strong court. Guest-friend +10%. */
export function threatOdds(s: GameState, id: string): number {
  const f = foreignView(s, id);
  return clamp(0.25 + stat(player(s), 'martial') * 0.025 + Math.min(0.2, player(s).dignitas / 1000) - ((f?.might ?? 40) - 40) / 150 + friendEdge(s, id), 0.05, 0.85);
}
/** A gift of your own at the audience: 3,000 denarii to a broken court, 18,000 to one at its height. Certain. */
export const audienceGift = (s: GameState, id: string): number => Math.round((3000 + 150 * (foreignView(s, id)?.might ?? 40)) / 500) * 500;
/** Every chance the scenes of this file roll with, for the hints and the UI. */
export const abroadOdds = { letter: letterAnswerOdds, plain: plainOdds, flatter: flatterOdds, threat: threatOdds, wait: HOSTILE_WAIT };
const hostileCourt = (s: GameState, id: string) => (foreignView(s, id)?.attitude ?? 0) <= -30;

const OFFER_OPEN: Opening[] = [
  { ok: (_s, c) => !c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `The Senate has heard enough about ${d.people}, and likes none of it. It votes to send three envoys to ${rulerMid(s, d.id)} at ${d.capital.name}, to tell ${him(s, d.id)} in person what the Roman people expect of ${him(s, d.id)}; and when the consul reads out the names, yours is the second.`; } },
  { ok: (_s, c) => !c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `A lictor finds you at the baths: the consul asks for you at the Senate house. The conduct of ${rulerMid(s, d.id)} is before the House, and the fathers want it told to ${his(s, d.id)} face. Three envoys are to go, and the consul proposes you; nobody objects, which is how such honours are given.`; } },
  { ok: (_s, c) => !c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `"Who here knows ${d.people}?" asks the presiding consul, and an old senator who owes you a favour says your name. Before the light goes, the House has voted three envoys to ${rulerMid(s, d.id)}, with you among them.`; } },
  { ok: (_s, c) => !!c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `Caesar is sending a mission to ${rulerMid(s, d.id)} at ${d.capital.name}, and the word comes from the Palace: he wants you among the companions who go with his envoy.`; } },
  { ok: (_s, c) => !!c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `A freedman of Caesar's household brings a note in Caesar's own hand. ${cap1(courtOf(s, d.id))} needs watching, and Caesar's envoy needs men of rank about him. You are to be one of his companions.`; } },
  { ok: (_s, c) => !!c.imp, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `At the morning greeting Caesar draws you aside. Envoys are going to ${rulerMid(s, d.id)}, and he wants a man at their side whose report he can trust. "Go with them, and tell me what you see."`; } },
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
  { ok: (s, c) => !c.w && sortIs(s, c, 'royal'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${d.capital.name}. You are received in a long hall full of courtiers, and ${rulerMid(s, d.id)} hears you from a raised throne, with ${his(s, d.id)} ministers about ${him(s, d.id)} and ${his(s, d.id)} guards along the walls.`; } },
  { ok: (s, c) => !c.w && sortIs(s, c, 'royal'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${rulerStyle(s, d.id)} receives you not in ${his(s, d.id)} palace but on the road to a hunt, on horseback, as though Rome's envoys were one more amusement of the season. ${cap1(his(s, d.id))} nobles rein in around you to listen.`; } },
  { ok: (s, c) => !c.w && attOf(s, c) <= -10 && sortIs(s, c, 'royal', 'council'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `You are kept three days among the petitioners at ${d.capital.name} before you are called in, and when you are, ${rulerMid(s, d.id)} keeps you standing.`; } },
  { ok: (s, c) => !c.w && attOf(s, c) > -10 && sortIs(s, c, 'royal'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${rulerStyle(s, d.id)} comes down from ${his(s, d.id)} throne to greet you and has you seated beside ${him(s, d.id)}; every courtier in the hall at ${d.capital.name} watches how ${he(s, d.id)} treats Rome.`; } },
  { ok: (_s, c) => !!c.w, text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `Two months on, after the presents of every other embassy have been received and admired, ${rulerMid(s, d.id)} sends for you at last.`; } },
  // a banquet
  { ok: (s, c) => !c.w && sortIs(s, c, 'royal'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${rulerStyle(s, d.id)} will not talk business before dinner. You are given the place of honour at a banquet in the palace at ${d.capital.name}, and Rome's message is heard between the courses, while the musicians wait at the door.`; } },
  // the court's law-day
  { ok: (s, c) => !c.w && sortIs(s, c, 'royal', 'council'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return courtSort(s, c) === 'royal'
    ? `It is the day ${rulerMid(s, d.id)} sits in judgement, and you are heard at the palace gate at ${d.capital.name} between a quarrel over a boundary stone and a charge of murder, with half the city listening.`
    : `It is a court day at ${d.capital.name}, and you are heard in the market place between a quarrel over a boundary stone and a charge of murder, with ${rulerMid(s, d.id)} on the magistrates' bench and half the city listening.`; } },
  // a temple feast
  { ok: (s, c) => !c.w && sortIs(s, c, 'royal', 'council'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `You reach ${d.capital.name} on the great feast of its god, and ${rulerMid(s, d.id)} hears you in the temple court after the sacrifice, with the smoke still going up and the priests listening to every word.`; } },
  // a review of troops
  { ok: (s, c) => !c.w && sortIs(s, c, 'royal', 'tribes'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return courtSort(s, c) === 'royal'
    ? `${rulerStyle(s, d.id)} hears you on the parade ground outside ${d.capital.name}, while ${his(s, d.id)} army passes in review, horse and foot, as though Rome's envoys should see what Rome would face.`
    : `${rulerStyle(s, d.id)} hears you in an open meadow, while ${his(s, d.id)} warriors ride past in their arms, shouting, as though Rome's envoys should see what Rome would face.`; } },
  // a garden
  { ok: (s, c) => !c.w && sortIs(s, c, 'royal'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `You are taken not to the hall but to the gardens of the palace at ${d.capital.name}, where ${rulerMid(s, d.id)} walks among ${his(s, d.id)} fruit trees and hears you out beside the fishponds, with two ministers in earshot and no one else.`; } },
  // the sickroom
  { ok: (_s, c) => !c.w, text: (s, c) => { const d = POWER_DEFS[String(c.pid)], k = courtSort(s, c); return `${rulerStyle(s, d.id)} is unwell, and ${k === 'royal' ? 'the court' : k === 'tribes' ? 'the hall' : 'the city'} speaks of it in lowered voices. You are brought in to ${his(s, d.id)} bedside and heard there, with the ${k === 'tribes' ? 'healers' : 'physicians'} waiting at the door.`; } },
  // a people's chiefs: the feast, the armed assembly, the hunt, a hostile welcome
  { ok: (s, c) => !c.w && sortIs(s, c, 'tribes'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${rulerStyle(s, d.id)} hears Rome's business where ${d.people} settle such things, at a feast. You sit in the ring of chief men about ${him(s, d.id)}, each in the place his rank gives him, while the meat and the drink go round and the talk turns from hunting to war and peace and back.`; } },
  { ok: (s, c) => !c.w && sortIs(s, c, 'tribes'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `The chief men of ${d.people} meet under the open sky, armed, and ${rulerMid(s, d.id)} has you heard before them all. What pleases them they cheer with a clash of spears; what does not, they drown in a murmur.`; } },
  { ok: (s, c) => !c.w && sortIs(s, c, 'tribes'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${rulerStyle(s, d.id)} will not keep ${his(s, d.id)} hounds waiting for Rome. You are heard out on the hunting grounds, on horseback among the huntsmen, as though Rome's envoys were one more quarry of the season, and ${his(s, d.id)} chief men rein in around you to listen.`; } },
  // a city's council: its council house, its walls
  { ok: (s, c) => !c.w && sortIs(s, c, 'council'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${d.capital.name}. You are heard in the council house before the elders of the city, and ${rulerMid(s, d.id)} answers for them, while clerks take down every word.`; } },
  { ok: (s, c) => !c.w && sortIs(s, c, 'council'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `${rulerStyle(s, d.id)} has no time for a hall. You are heard walking the walls of ${d.capital.name}, where masons are at work on the towers, and every word is said over the noise of the hammers.`; } },
  // kept waiting: two more ways the summons comes at last
  { ok: (s, c) => !!c.w && sortIs(s, c, 'royal', 'council'), text: (s, c) => { const d = POWER_DEFS[String(c.pid)]; return `The weeks go by in the guest-house at ${d.capital.name}, with the presents of other embassies carried past your door; then one morning, before you have dressed, word comes that ${rulerMid(s, d.id)} will hear Rome now.`; } },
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
    return `${cap1(theTitle(s, id))} will not see you again for ${WAIT_MONTHS} months: you wait at ${d.capital.name}, and Rome waits for you (home ${WAIT_MONTHS} months later)`;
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
  s.flags.abroadFrom = now(s);
  s.flags.abroadImp = c.imp ? 1 : 0;
  s.flags.abroadAudienceAt = now(s) + 1;
  s.flags.abroadReturnAt = now(s) + MISSION_MONTHS;
  s.player.inRome = false;
  return fx.join(`You set out for ${d.capital.name} with the other envoys, a train of slaves and the gifts of ${c.imp ? 'Caesar' : 'the Roman people'}. You will be away ${MISSION_MONTHS} months`, fx.health(s, -3));
}

function comeHome(s: GameState): void {
  const id = s.sflags.abroadMission!;
  const d = POWER_DEFS[id];
  const pc = player(s);
  if (!pc.exiled && !s.player.command && !s.player.soldier && !s.player.post && !s.player.staffPost) s.player.inRome = true;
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
  if (!s.player.command && !s.player.soldier && !s.player.post && !s.player.staffPost) s.player.inRome = false;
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
    const town = hostTown(d.id, f.friend);
    const k = `abroadNews_${d.id}`;
    const old = s.sflags[k];
    if (old === undefined) s.sflags[k] = r;
    else if (old !== r) {
      s.sflags[k] = r;
      const tribal = d.kind === 'tribes';
      const gone = old ? (tribal ? `${old} leads them no longer` : `${old} reigns no longer`) : '';
      log(s, r
        ? `A letter from ${f.friend} at ${town}, weeks before the news reaches the Senate: ${tribal
          ? `${gone || 'the chiefs have chosen one man to lead them'}, and ${r} leads ${d.people} now`
          : `${gone || 'the throne is filled again'}, and ${rulerMid(s, d.id)} holds it`}.`
        : `A letter from ${f.friend} at ${town}, weeks before the news reaches the Senate: ${gone}, and no one man ${tribal ? 'leads' : 'rules'} ${d.people} now.`, 'politics');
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

/** Where the house took refuge in exile, kept for the Your-house view (ui/map.tsx houseDeeds) as "power:year" entries in
 *  sflags.refugeAt, which outlive the man (the house's deed), and as a note in the friend's record (engine/exteri.ts). */
function refugeDeed(s: GameState, id: string, friend?: string): void {
  const list = (s.sflags.refugeAt ?? '').split(',').filter(Boolean);
  list.push(`${id}:${s.year}`);
  s.sflags.refugeAt = list.slice(-6).join(',');
  if (friend) knowExterus(s, id, friend, 'friend', { note: 'took you into his house when Rome exiled you' });
}
/** The years your house took refuge at a court in exile. */
export const refugeYears = (s: GameState, id: string): number[] =>
  (s.sflags.refugeAt ?? '').split(',').filter(Boolean).map((e) => e.split(':')).filter(([p]) => p === id).map(([, y]) => Number(y));

/** The courts where your guest-friend could take you in: standing, not at war with Rome. */
const refuges = (s: GameState): PowerDef[] => powersNow(s).filter((d) => !!s.foreign?.[d.id]?.friend && !atWarWithRome(s, d.id));

/** Wire into turn.ts: news from your guest-friends, the refuge in exile, the embassy in hand, and the offers. */
export function abroadMonthly(s: GameState): void {
  if (s.gameOver) return;
  const pc = player(s);
  if (!pc?.alive) return;
  const exile = exileStart(s, 'abroadExile'); // the exile in hand, by its start: a recall that shortens it is the same one
  exileStart(s, 'refugeExile'); // the one refuge's exile, kept in step every month so it is cleared between exiles
  newsFromFriends(s);
  if (s.sflags.abroadMission) { missionMonth(s); return; }
  if (pc.exiled) {
    const key = exile ?? s.year;
    const list = refuges(s);
    if (list.length && s.flags.abroadRefuge !== key && s.pending.length <= 1 && refugeOpen(s)) {
      s.flags.abroadRefuge = key; // once in each exile
      s.pending.push({ eventId: 'abroad_refuge', ctx: { pid: pick(s, list).id } });
    }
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
  return parts.join('; ') + '.';
}

const pOf = (c: Ctx) => POWER_DEFS[String(c.pid)];
const youNow = (s: GameState, c: Ctx) => foreignView(s, String(c.pid))?.you ?? 0;

const EV: Record<string, EventDef> = {
  abroad_hospes: {
    id: 'abroad_hospes', image: '🤝', title: (_s, c) => `A Guest-Friend among ${pOf(c)?.people ?? 'a Foreign People'}`,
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
        hint: (s, c) => { const id = String(c.pid); return `Away from Rome ${MISSION_MONTHS} months (what can only be done in Rome waits); health −3 for the journey. After a month, an audience: plain words ${pct(plainOdds(s, id))}, flattery ${pct(flatterOdds(s, id))}, threats ${pct(threatOdds(s, id))}, or a gift of ${den(audienceGift(s, id))} (certain)`; },
        effect: (s, c) => startMission(s, c) },
      { label: 'Decline: your affairs keep you in Rome.',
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
        hint: (s, c) => `${pct(plainOdds(s, String(c.pid)))} (oratory): attitude to Rome +10, their regard for you +5, dignitas +4, ${favourWord(s, imperial(s), 3)}; if ${he(s, String(c.pid))} refuses: attitude −5, regard −5, dignitas −2${failTail(s, c)}`,
        effect: (s, c) => {
          const id = String(c.pid), hostile = hostileCourt(s, id);
          if (chance(s, plainOdds(s, id))) { s.flags.abroadDone = 1; return fx.join(`You say what ${masters(s)} sent you to say, without ornament, and ${theTitle(s, id)} hears it out and agrees to it`, moveCourt(s, id, 10, 5, 4), favour(s, imperial(s), 3)); }
          return fx.join(`${cap1(theTitle(s, id))} hears you out and refuses every point`, moveCourt(s, id, -5, -5, -2), refusedAt(s, c, hostile));
        } },
      { label: 'Flatter the king and his ministers.', labelFn: (s, c) => `Flatter ${theTitle(s, String(c.pid))} and the ministers.`,
        hint: (s, c) => `${pct(flatterOdds(s, String(c.pid)))} (intrigue): attitude to Rome +8, their regard for you +12, dignitas +2; if they see through it: attitude −5, regard −3, dignitas −4 (Rome hears that you fawned)${failTail(s, c)}`,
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
    id: 'abroad_refuge', image: '🏺', title: () => 'A Door beyond the Frontier',
    valid: (s, c) => !!player(s).exiled && !refugeTaken(s) && standsNow(s, String(c.pid)) && !!foreignView(s, String(c.pid))?.friend && !atWarWithRome(s, String(c.pid)),
    text: (s, c) => { const d = pOf(c), f = foreignView(s, d.id)!; return `Your guest-friend ${f.friend} has heard of your sentence almost before you have. His letter offers you a house at ${hostTown(d.id, f.friend)}, ${placeAt(s, d)}, and the protection of a power Rome cannot reach. Roman exiles have gone to kings before, and Rome did not forget it.`; },
    options: [
      { label: 'Go to your guest-friend\'s country.',
        hint: (s) => `Stress −12; his purse +1,500 denarii; their regard for you +5; ${favourWord(s, !!emperor(s), -3)} (men say you have gone over to a foreign court)`,
        effect: (s, c) => { takeRefuge(s); const id = String(c.pid); const f = foreignOf(s, id); const y0 = f.you ?? 0; f.you = Math.min(100, y0 + 5); refugeDeed(s, id, f.friend); return fx.join(`${f.friend} meets you at the frontier with horses and a purse. Exile among friends is still exile, but it is warmer`, fx.stress(s, -12), fx.money(s, 1500), `their regard for you ${sg(f.you - y0)} (now ${num(f.you)})`, favour(s, !!emperor(s), -3)); } },
      { label: 'Stay where the sentence sends you, and thank him.',
        hint: () => 'Stress −3: it is something, to be wanted somewhere',
        effect: (s, c) => fx.join(`You write back to ${foreignView(s, String(c.pid))?.friend ?? 'him'} with thanks, and stay where Rome can see you`, fx.stress(s, -3)) },
    ],
  },
};
Object.assign(EVENTS, EV);
