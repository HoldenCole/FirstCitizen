// The people your house knows abroad, as a cast you can act on (R438; consultant review 33, proposal 2). Everyone in
// the house's record (engine/exteri.ts) who lives, is not under your roof and whose people still stand can be written
// to from the World tab or the Actions tab: a letter, a letter with a gift, a question about his court, a young man of
// your house commended to him, a debt the record shows called in, and, while his people are at war with Rome, a letter
// in secret. Each costs what such a thing cost (a messenger's journey, a gift, a young man's road and keep), states its
// odds, and is answered months later, in a line or a scene that names him. Each keeps his own regard for your house
// (Exterus.regard; his court's regard for you still moves by a quarter of his), the date and manner of his last answer,
// and one letter on the road at a time (Exterus.wait); written to again within a year, he answers more coldly.
// Romans wrote to their friends abroad by their own couriers or by traders going that way, and commended their young
// men and freedmen to friends in the provinces and beyond (Cicero, Letters to Friends 13 passim; Pliny, Letters
// 10.4–6, 10.11); a gift was answered with a gift, as guest-friends had always answered (Homer, Iliad 6.215–236); a
// friend's letter brought news of a king's mind before any envoy did, as Antiochus of Commagene and Tarcondimotus wrote
// to Cicero of the Parthians at the Euphrates (Cicero, Letters to Friends 15.1.2, 15.3.1); Rabirius Postumus went to
// Alexandria to collect what Ptolemy XII owed him (Cicero, For Rabirius Postumus 22–28); the young Caesar spent a season
// at the court of Nicomedes of Bithynia (Suetonius, Julius 2); and a letter to Rome's enemies taken on the road was read
// in the House, as Lentulus' letter to Catiline, seized with the Allobroges at the Mulvian bridge, was read in 63 BC
// (Sallust, Catiline 44–47). Wire amiciExteriMonthly into turn.ts after abroadMonthly.
import { livesAt } from './place';
import type { Exterus, ExterusAsk, ExterusLetter, GameState, Person } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type EventOption, type Opening } from './events';
import { ACTIONS, type ActionDef } from './actions';
import { clamp, pick, rand } from './rng';
import { addOpinion, addYears, age, log, player, playerFamilyMembers, sgn, signed, stat, yearLabel, yearsBetween, inHand } from './util';
import * as fx from './effects';
import { atWarWithRome, attitudeWord, foreignOf, foreignView, mightWord, powersNow, rulerNow, sitsStill } from './foreignState';
import { POWER_DEFS, bordersIn, rulerIn, seatIn, type PowerDef } from '../data/powers';
import { monthsFor, provinceNameIn } from '../data/world';
import { capitalIn } from '../data/mapRegions';
import { exterKey, exteriOf, guestRole, isHouseFriend, isWoman, moveRegard, noteExterus, plainName, regardFromRecord, regardOf, regardWordOf } from './exteri';
import { hostTown } from './hospites';
import { refugeCourt } from './abroadState';
import { failingHeir } from './regisMors';
import { tongueLevel, tongueName, tongueOf } from './linguae';

type Ctx = Record<string, string | number>;

/** Written to again within this many months of your house's last letter, he answers more coldly. */
export const PRESS_GAP = 12;
/** An answer caught by a war between his people and Rome waits this many months for the peace, then is lost. */
export const WAR_WAIT = 24;
/** An answer told as a scene waits this many months for a quiet one, then comes whatever else waits. */
export const QUIET_WAIT = 3;
/** Past this age (guessed where the record has no birth year) he is no longer written to. */
export const OLD_AGE = 75;
/** The loan a go-between back with his half of the token asks (engine/vicinus.ts TOKEN.loan; tests/r438 keeps them
 *  equal). */
export const LOAN = 2000;
/** What each answer does: to his own regard (his court's takes a quarter of it, in whole points: courtShare), and to
 *  you. */
export const AMICUS = {
  letterWarm: 5, letterCool: 1, letterCold: -2,
  giftWarm: 10, giftCool: 5, giftCold: 1, nobleGift: 500, giftBack: 0.75, goodsDig: 1, kingGoodsDig: 2,
  newsGuarded: 1, newsCold: -2, newsCarryDig: 2, newsCarryInf: 3, newsCarry: -3, newsKeep: 3,
  keep: 400, commendWell: 6, commendBad: -3, commendLearning: 1, commendClients: 1, commendInf: 2, commendBadInf: -1, commendEvery: 5,
  debtRefused: -5, debtRefusedDig: -1, debtTake: -3, debtRelease: 10, debtReleaseDig: 1, debtWord: 10, debtVoice: 8, debtVoiceDig: 2,
  nobleDebt: 1000, loanInterest: 500, loanPrincipal: 3,
  secretDig: -8, secretInf: -5, secretCaesar: -10, secretRegard: -10, secretCarryInf: 3, secretCarryDig: 2, secretCarry: -5, secretKeep: 5, secretPeace: 5,
} as const;

const now = (s: GameState): number => s.stats.monthsPlayed;
const den = (n: number): string => `${n.toLocaleString('en-US')} denarii`;
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const num = (n: number): string => (n < 0 ? `−${-n}` : `${n}`);
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const r2 = (p: number): number => Math.round(p * 100) / 100;
const poss = (n: string): string => (n.endsWith('s') ? `${n}'` : `${n}'s`);
const stands = (s: GameState, id: string): boolean => powersNow(s).some((d) => d.id === id);
const peopleOf = (x: Exterus): string => POWER_DEFS[x.power]?.people ?? 'his people';
const townOf = (s: GameState, x: Exterus): string => hostTown(x.power, x.name, s.year);
const tribal = (x: Exterus): boolean => POWER_DEFS[x.power]?.kind === 'tribes';
/** "at Cirta", but "in the Hercynian forest". */
const atPlace = (t: string): string => (/^(the|his|her|that) /.test(t) ? `in ${t}` : `at ${t}`);

/** His pronouns, or hers. */
interface Pro { he: string; him: string; his: string; He: string; His: string; king: string; lord: string }
const MAN: Pro = { he: 'he', him: 'him', his: 'his', He: 'He', His: 'His', king: 'king', lord: 'master' };
const WOMAN: Pro = { he: 'she', him: 'her', his: 'her', He: 'She', His: 'Her', king: 'queen', lord: 'mistress' };
export const pro = (x: Exterus | undefined): Pro => (x && isWoman(x) ? WOMAN : MAN);
/** "his court", or "his people" for one of the tribes. */
const courtWord = (x: Exterus): string => `${pro(x).his} ${tribal(x) ? 'people' : 'court'}`;
/** "his court's regard for you" (or his people's). */
const courtsRegard = (x: Exterus): string => `${pro(x).his} ${tribal(x) ? 'people\'s' : 'court\'s'} regard for you`;
/** A Caesar on the throne who is not you, under the Principate (as engine/court.ts reigningPrinceps reads it). */
function caesar(s: GameState): Person | undefined {
  if (s.era !== 'principate' || !s.princepsId || s.princepsId === s.playerId) return undefined;
  const p = s.people[s.princepsId];
  return p?.alive ? p : undefined;
}

// —— distance, time and price ——
const ROME = { lon: 12.48, lat: 41.9 };
/** How far his people's chief place lies from Rome, in kilometres (on a flat map, which is near enough). */
export function kmFromRome(power: string): number {
  const c = POWER_DEFS[power]?.capital;
  if (!c) return 1500;
  const r = Math.PI / 180;
  const dx = (c.lon - ROME.lon) * r * Math.cos(((c.lat + ROME.lat) / 2) * r);
  const dy = (c.lat - ROME.lat) * r;
  return Math.round(6371 * Math.sqrt(dx * dx + dy * dy));
}
/** Months until his answer comes, there and back: a month for each thousand kilometres and one more, at least two and
 *  at most ten (two to Cirta, three to Alexandria, four to Ctesiphon, nine to the kings of India). The game's
 *  estimate: a letter from Rome took weeks to reach the East, and the answer as long again. */
export const answerMonths = (power: string): number => clamp(1 + Math.ceil(kmFromRome(power) / 1000), 2, 10);
/** A messenger's journey there and back: 100 denarii and a tenth of the kilometres, to the 50 (200 to Cirta, 300 to
 *  Alexandria, 400 to Ctesiphon, 850 to India). */
export const courierCost = (power: string): number => Math.max(100, Math.round((100 + kmFromRome(power) / 10) / 50) * 50);
/** The least and the most over all the powers, for the action's summary ("150–850"). */
function spanOf(f: (power: string) => number): string {
  const v = Object.keys(POWER_DEFS).map(f);
  return `${Math.min(...v).toLocaleString('en-US')}–${Math.max(...v).toLocaleString('en-US')}`;
}
/** He reigns over his people now. */
export const reignsNow = (s: GameState, x: Exterus): boolean => rulerNow(s, x.power) === x.name;
/** He sat on a throne: a king your house knows, or the prince it raised who took his. */
const wasKing = (x: Exterus): boolean => x.role === 'king' || (x.role === 'prince' && x.notes.some((n) => /took his throne/.test(n.t)));
/** His people's ruler list (or the game's own ruler of them) names him, so the game knows when his reign ends; a king
 *  it does not name (a king of one tribe among the Germans) is written to while he lives. */
const listed = (s: GameState, x: Exterus): boolean => !!POWER_DEFS[x.power]?.rulers.some((r) => plainName(r.name) === x.name)
  || plainName(s.foreign?.[x.power]?.ruler ?? '') === x.name;
/** The gift that rides with a letter: to a king who reigns, a king's gift by his court's might (2,000–15,000 denarii,
 *  as a letter to a court sends one: engine/abroad.ts letterGift); to anyone else, a silver cup or fine cloth. */
export const giftOf = (s: GameState, x: Exterus): number => (reignsNow(s, x) ? Math.round((2000 + 130 * (foreignView(s, x.power)?.might ?? 40)) / 500) * 500 : AMICUS.nobleGift);
/** What comes back for a gift answered in coin: three-quarters of it, to the 50. */
export const giftReturn = (g: number): number => Math.round((g * AMICUS.giftBack) / 50) * 50;
// —— where the letter sets out from (R450; consultant defect I8) ——
/** Where a letter of yours sets out from, what its messenger costs there and back, and in how many months the answer
 *  comes. From the seat of the province you govern, to a people on its border (data/powers.ts bordersIn): half the
 *  messenger's price from Rome, to the 50 (at least 50), and the answer in half the time (at least a month), as Cicero
 *  wrote from Cilicia to King Deiotarus of Galatia and to Ariobarzanes III of Cappadocia (Cicero, Letters to Friends
 *  15.2, 15.4). From exile at a court abroad (engine/abroad.ts), to a man of that court: 50 denarii, and the answer
 *  within the month. Otherwise from Rome's roads, at Rome's price, an exile's letters too, which went by the same
 *  traders and messengers (Ovid wrote to King Cotys of Thrace from Tomis: Ex Ponto 2.9). Pure. */
export interface Road { from: 'rome' | 'province' | 'court'; town: string; cost: number; months: number }
/** The province you govern borders his people this year. */
const bordersYours = (s: GameState, power: string): boolean => {
  const cmd = s.player.command, d = POWER_DEFS[power];
  return !!cmd && !!d && bordersIn(d, s.year).includes(cmd.province);
};
/** The seat of the province you govern ("Tarsus"), or its name where the map gives it none. */
export const seatOfCommand = (s: GameState): string => {
  const p = s.player.command?.province ?? '';
  return capitalIn(p, s.year)?.[0] ?? provinceNameIn(p, s.year);
};
export function roadOf(s: GameState, power: string): Road {
  const cost = courierCost(power), months = answerMonths(power);
  if (bordersYours(s, power)) return { from: 'province', town: seatOfCommand(s), cost: Math.max(50, Math.round(cost / 100) * 50), months: Math.max(1, Math.ceil(months / 2)) };
  const d = POWER_DEFS[power];
  if (d && player(s)?.exiled && refugeCourt(s) === power) return { from: 'court', town: seatIn(d, s.year).name, cost: 50, months: 1 };
  return { from: 'rome', town: 'Rome', cost, months };
}
/** "1 month", "3 months". */
const monthsWord = (n: number): string => `${n} month${n === 1 ? '' : 's'}`;
/** A letter's price, from its messenger's: with a gift, the gift as well; for a young man, his road there and back and
 *  his keep for a season; for a secret letter, a man who can pass the lines, at three times the price. */
const priced = (s: GameState, x: Exterus, k: ExterusAsk, c: number): number => (k === 'gift' ? c + giftOf(s, x) : k === 'commend' ? 2 * c + AMICUS.keep : k === 'secret' ? 3 * c : c);
/** What the letter costs, its messenger setting out from where you are (roadOf). */
export const costOf = (s: GameState, x: Exterus, k: ExterusAsk): number => priced(s, x, k, roadOf(s, x.power).cost);
/** What it would cost from Rome, for the comparison the details give. */
const romeCostOf = (s: GameState, x: Exterus, k: ExterusAsk): number => priced(s, x, k, courierCost(x.power));
/** A king's gift when he pays a debt: 3,000 to 6,000 denarii by his court's might (as engine/regisAurum.ts goldGift). */
export const kingGold = (s: GameState, x: Exterus): number => 1000 * Math.round(2 + (foreignView(s, x.power)?.might ?? 50) / 25);
/** The share of his regard's change that his court's regard for you takes: a quarter, in whole points. */
export const courtShare = (d: number): number => Math.trunc(d / 4);

// —— who can be written to ——
/** His age: from the record's birth year, else guessed from how your house met him (a grown man of thirty; a youth of
 *  sixteen for a guest, a boy, a hostage or a prince). */
export const ageOf = (s: GameState, x: Exterus): number => yearsBetween(x.born ?? x.since - (['guest', 'boy', 'hostage', 'prince'].includes(x.role) ? 16 : 30), s.year);
/** His reign is over: a king the dated list names, who no longer reigns. */
const reignOver = (s: GameState, x: Exterus): boolean => wasKing(x) && listed(s, x) && !reignsNow(s, x);
/** "The Persians are not yet a people of their own" while the people's years have not begun (data/powers.ts `from`),
 *  "... no longer ..." once they have fallen, or in a gap in their years (R479). */
const notOwn = (s: GameState, power: string, people: string): string => {
  const d = POWER_DEFS[power];
  return `${people} are ${d && s.year < d.from ? 'not yet' : 'no longer'} a people of their own`;
};
/** Why no letter of your house can reach him now, or undefined: dead or gone, under your roof, his people not yet or no
 *  longer a people of their own, his reign over, or past the age a man is still written to. Pure. */
export function beyondReach(s: GameState, x: Exterus): string | undefined {
  const p = pro(x);
  if (x.at === 'dead') return `${p.He} is dead.`;
  if (x.at === 'gone') return `${p.He} is gone, and no letter can find ${p.him}.`;
  if (x.at === 'house') return `${p.He} is under your roof: you need no letter to speak to ${p.him}.`;
  const d = POWER_DEFS[x.power];
  if (!d || !stands(s, x.power)) return `${cap(notOwn(s, x.power, d?.people ?? `${p.his} people`))}, and no letter can find ${p.him}.`;
  if (reignOver(s, x)) { const r = rulerNow(s, x.power); return `${p.His} reign is over${r ? ` (${r} rules ${atPlace(seatIn(d, s.year).name)} now)` : ''}, and no letter of yours can find ${p.him}.`; }
  if (ageOf(s, x) > OLD_AGE) return `${p.He} would be past ${OLD_AGE} if ${p.he} lived, and no word of ${p.him} has come in years.`;
  return undefined;
}
/** The people your house can write to now, oldest acquaintance first. */
export const reachable = (s: GameState): Exterus[] => exteriOf(s).filter((x) => !beyondReach(s, x));
/** Turned on Rome, turned from your door, or would not own a debt: hosts no young man of yours and owes nothing. */
const turned = (x: Exterus): boolean => x.notes.some((n) => /turned on Rome|was turned away|would not own the debt/.test(n.t));
/** A house to take a young man into: grown (a guest, a boy or a hostage once raised in your house, at 25 or more), and
 *  never turned on Rome or from your door. */
export const canHost = (s: GameState, x: Exterus): boolean => !turned(x) && (!['guest', 'boy', 'hostage'].includes(x.role) || ageOf(s, x) >= 25);
/** The son of your house who would go: the eldest from 16 to 25, living and not in exile, not the head of the house. */
export function sonToSend(s: GameState): Person | undefined {
  return playerFamilyMembers(s).filter((p) => p.gender === 'm' && p.fatherId === s.playerId && p.id !== s.playerId && !p.exiled && age(s, p) >= 16 && age(s, p) <= 25)
    .sort((a, b) => a.birthYear - b.birthYear || a.birthMonth - b.birthMonth)[0];
}

/** What your house once did for him, as his record shows it. */
export interface Debt { kind: 'loan' | 'raised' | 'son' | 'saved' | 'daughter' | 'spoke' | 'place' | 'cohort' | 'lodged' | 'refuge' | 'market'; what: string }
/** The son of his your house raised, by name: the go-between's note, or a boy's record that names him as father. */
function sonOfHis(s: GameState, x: Exterus): string | undefined {
  for (const n of x.notes) { const m = /gave his son (.+) to your house to raise/.exec(n.t); if (m) return m[1]; }
  const key = exterKey(x.power, x.name);
  return Object.values(s.exteri ?? {}).find((y) => y.of === key && y.role === 'boy')?.name;
}
/** The debt the record shows, the most binding first: a loan made on his word, a boy raised (himself or his son), his
 *  life saved, his daughter or his people spoken for, a brother's place, a cohort for his border, a guest's season,
 *  refuge in your house, an open border. Undefined when there is none, when it was called in already (unless asked
 *  for that: the scene that answers it), or when he turned on Rome or from your door. Pure. */
export function debtOf(s: GameState, x: Exterus, evenIfCalled = false): Debt | undefined {
  if ((x.called !== undefined && !evenIfCalled) || turned(x)) return undefined;
  const p = pro(x);
  const has = (re: RegExp): boolean => x.notes.some((n) => re.test(n.t));
  if (has(/you lent him what he asked/)) return { kind: 'loan', what: `your house lent ${p.him} ${den(LOAN)} on ${p.his} word` };
  if (x.role === 'prince' || x.role === 'boy' || (x.role === 'hostage' && has(/raised as a son of it|went home from your house Rome's friend/))) return { kind: 'raised', what: `your house raised ${p.him}` };
  const son = sonOfHis(s, x);
  if (son) return { kind: 'son', what: `your house raised ${p.his} son ${son}` };
  if (has(/your physician saved him/)) return { kind: 'saved', what: `your house's physician saved ${p.his} life` };
  if (has(/daughter/) && has(/spoke for/)) return { kind: 'daughter', what: `your house spoke for ${p.his} daughter's return` };
  if (has(/spoke for(?! Armenia)|speak for|had his people heard|worked for them/)) return { kind: 'spoke', what: `your house spoke for ${p.him} and for ${peopleOf(x)}` };
  if (has(/found his brother a place/)) return { kind: 'place', what: `your house found ${p.his} brother a place among the horsemen who serve Rome` };
  if (has(/asked for a cohort on his lord's border, and had it/)) return { kind: 'cohort', what: `your house gave ${p.him} a cohort to guard ${p.his} lord's border` };
  if (x.role === 'guest' && has(/lodged in your house/)) return { kind: 'lodged', what: `your house lodged ${p.him} for a season` };
  for (const n of x.notes) { const m = /^(.+) spent a season under your roof/.exec(n.t); if (m) return { kind: 'lodged', what: `your house lodged ${m[1]} for a season` }; }
  if (has(/refuge in your house|sheltered in your house|hid in your house/)) return { kind: 'refuge', what: `your house gave ${p.him} refuge` };
  if (has(/granted an open border/)) return { kind: 'market', what: `your house opened the border to the traders of ${peopleOf(x)}` };
  return undefined;
}
/** How a debt is paid: a loan is repaid, a king who reigns pays as a king, anyone else as one of rank. */
const debtWay = (s: GameState, x: Exterus, d: Debt): 'loan' | 'king' | 'noble' => (d.kind === 'loan' ? 'loan' : reignsNow(s, x) ? 'king' : 'noble');

// —— the odds ——
/** The game month your house last wrote to him: its letters to him, and (when he reigns) a letter to his court
 *  (engine/abroad.ts keeps abroadLetter_<power> in game months). */
function lastWrote(s: GameState, x: Exterus): number | undefined {
  const k = reignsNow(s, x) ? s.flags[`abroadLetter_${x.power}`] : undefined;
  return x.wrote === undefined ? k : k === undefined ? x.wrote : Math.max(x.wrote, k);
}
/** Written to within PRESS_GAP months of your house's last letter: he answers more coldly. */
export const pressed = (s: GameState, x: Exterus): boolean => { const w = lastWrote(s, x); return w !== undefined && now(s) - w < PRESS_GAP; };
/** The chance a secret letter is taken on the road: 35%, less 2 points for each point of intrigue, at least 10%. */
export const caughtOdds = (s: GameState): number => r2(clamp(0.35 - stat(player(s), 'intrigue') * 0.02, 0.1, 0.35));
/** The chance the letter goes well, by what it asks and his regard (a warm answer, a frank one, a young man well
 *  received, a debt owned), halved when he was written to within a year; for a secret letter, the chance it gets
 *  through. Rounded to the percent shown, and rolled when the letter is sent. Pure. */
export function oddsOf(s: GameState, x: Exterus, k: ExterusAsk): number {
  if (k === 'secret') return r2(1 - caughtOdds(s));
  const r = regardOf(s, x);
  const p = k === 'gift' ? clamp(0.45 + r / 200, 0.15, 0.9) : k === 'news' ? clamp(0.4 + r / 150, 0.1, 0.9)
    : k === 'commend' ? clamp(0.55 + r / 200, 0.25, 0.9) : k === 'debt' ? clamp(0.5 + r / 150, 0.1, 0.95) : clamp(0.3 + r / 200, 0.05, 0.8);
  return r2(pressed(s, x) ? p / 2 : p);
}

// —— dates ——
/** A date in the game's months ("Mar 57 BC"), from year × 12 + month. */
export function dateOf(abs: number): string {
  const y = Math.floor(abs / 12), m = abs - y * 12;
  return `${monthsFor(y)[m]?.slice(0, 3) ?? ''} ${yearLabel(y)}`.trim();
}
/** The calendar n months from now, as year × 12 + month (stepping over the year that does not exist between 1 BC and
 *  AD 1). */
function absAfter(s: GameState, n: number): number {
  let y = s.year, m = s.month + Math.max(0, n);
  while (m >= 12) { m -= 12; y = addYears(y, 1); }
  return y * 12 + m;
}
/** When his answer to your letter on the road is due ("due about Iun 57 BC"), or that it waits on a war. */
export function dueText(s: GameState, x: Exterus): string {
  const w = x.wait;
  if (!w) return '';
  if (w.k !== 'secret' && w.k !== 'commend' && atWarWithRome(s, x.power)) return 'held up by the war';
  return w.at <= now(s) ? 'due any day' : `due about ${dateOf(absAfter(s, w.at - now(s)))}`;
}

// —— the actions ——
interface AskDef { k: ExterusAsk; id: string; name: string; desc: string; label: string; button: string }
const ASK_DEFS: AskDef[] = [
  { k: 'letter', id: 'ext_letter', name: 'Write a Letter Abroad', label: 'To whom?', button: 'Write to him',
    desc: 'Write to someone your house knows beyond the frontier, by a messenger of your own or a trader going that way. A friendship kept up by letters is there when it is needed; but a man written to too often answers more coldly.' },
  { k: 'gift', id: 'ext_gift', name: 'Send a Gift Abroad', label: 'To whom?', button: 'Send a gift',
    desc: 'Send someone your house knows beyond the frontier a letter and a gift fit for the station: a silver cup or fine cloth for a man of rank, a gift worthy of a court for a king. A gift is answered with a gift, or with thanks.' },
  { k: 'news', id: 'ext_news', name: 'Ask Abroad for News', label: 'Whom will you ask?', button: 'Ask for news',
    desc: 'Ask someone your house knows beyond the frontier how things stand there: who rules, how firmly, and how the people feel towards Rome. A frank answer can be carried to the men who decide such things, or kept in confidence.' },
  { k: 'commend', id: 'ext_commend', name: 'Commend a Young Man Abroad', label: 'To whose house?', button: 'Commend a young man',
    desc: 'Send a son of your house, or a young man of your following, to spend a season in the house of someone you know beyond the frontier, with a letter commending him, as Romans commended their young men and freedmen to friends abroad.' },
  { k: 'debt', id: 'ext_debt', name: 'Call In a Debt Abroad', label: 'From whom?', button: 'Call in the debt',
    desc: 'Remind someone beyond the frontier of what your house once did for him (a son raised, his people spoken for, a loan, a life saved) and ask for it to be repaid. A debt can be called in once, and an ungrateful man may refuse.' },
  { k: 'secret', id: 'ext_secret', name: 'Write in Secret Across the Lines', label: 'To whom?', button: 'Write in secret',
    desc: 'Write to someone your house knows among a people at war with Rome, by a messenger who can pass the lines. A letter taken on the road is read in Rome as treason; one that gets through may bring an answer in secret, with news of the enemy.' },
];

/** Whom an action of this kind is offered for: anyone your house can reach, for a letter, a gift or a question; one
 *  with a house of his own, for a young man; one whose record shows a debt, for the debt; and a secret letter only to
 *  one whose people are at war with Rome. */
export function offered(s: GameState, x: Exterus, k: ExterusAsk): boolean {
  if (beyondReach(s, x)) return false;
  if (k === 'secret') return atWarWithRome(s, x.power);
  if (k === 'commend') return canHost(s, x);
  if (k === 'debt') return !!debtOf(s, x);
  return true;
}
/** Why this letter cannot go to him now, or undefined. Pure. */
/** clients a house needs before a young man of its following, no son of it, can be sent abroad under its name */
export const AMICUS_YOUTH = 10;
export function barOf(s: GameState, x: Exterus, k: ExterusAsk): string | undefined {
  const reach = beyondReach(s, x);
  if (reach) return reach;
  const p = pro(x);
  const war = atWarWithRome(s, x.power);
  // an exile may write abroad (actions.ts actionBlocked lets these letters through, R450), but not to Rome's enemies:
  // a banished man's letter to them would be read in Rome as proof of treason
  if (war && player(s)?.exiled) return `You are in exile, and ${peopleOf(x)} are at war with Rome: a banished Roman who writes to Rome's enemies, openly or in secret, gives his enemies at home the proof of treason they want.`;
  if (k !== 'secret' && war) return `${cap(peopleOf(x))} are at war with Rome: ${p.he} cannot answer a Roman's letter now, except in secret.`;
  if (k === 'secret' && !war) return `${cap(peopleOf(x))} are at peace with Rome: write to ${p.him} openly.`;
  if (livesAt(s, townOf(s, x))) return `${p.He} lives ${atPlace(townOf(s, x))}, and so do you: there is nothing to write that you cannot say to ${p.him}.`;
  if (x.wait) return `Your last letter to ${p.him} is still on the road (${p.his} answer ${dueText(s, x)}).`;
  if (k === 'commend') {
    if (!sonToSend(s) && s.player.clients < AMICUS_YOUTH) return 'No son of your house is of an age to go, and you have too few clients for a young man of good family to go under your name.';
    if (!canHost(s, x)) return `${p.He} has no house of ${p.his} own to take a young man into.`;
    if (x.commended !== undefined && yearsBetween(x.commended, s.year) < AMICUS.commendEvery) {
      const n = AMICUS.commendEvery - yearsBetween(x.commended, s.year);
      return `Your house commended a young man to ${p.him} in ${yearLabel(x.commended)}: wait ${n} more year${n === 1 ? '' : 's'}.`;
    }
  }
  if (k === 'debt' && !debtOf(s, x)) return x.called !== undefined ? `Your house called in what ${p.he} owed it in ${yearLabel(x.called)}.` : `Your house has done nothing for ${p.him} that ${p.he} owes it.`;
  const c = costOf(s, x, k);
  if (s.player.money < c) return `It costs ${den(c)}, and you ${inHand(s)}.`;
  return undefined;
}

/** Who he is to your house, in a few words, for the picker and the map's marks (ui/map.tsx). Pure. */
export function roleShort(s: GameState, x: Exterus): string {
  const p = pro(x);
  if (isHouseFriend(s, x.power, x.name)) return 'your guest-friend';
  if (reignsNow(s, x)) return x.role === 'prince' ? `the ${p.king} your house raised` : 'reigning';
  const r: Record<Exterus['role'], string> = { friend: 'a friend of your house', go: 'a go-between', prince: 'raised in your house', hostage: 'once a hostage in your house', boy: 'the boy your house raised', guest: `once ${guestRole(x)}`, envoy: 'an envoy your house received', king: `a ${p.king} your house knows`, met: 'met abroad' };
  return r[x.role];
}
/** ", his court's +1", for the details: what his court's regard for you takes of his change. */
const courtPart = (x: Exterus, d: number): string => (courtShare(d) ? `, ${pro(x).his} ${tribal(x) ? 'people\'s' : 'court\'s'} ${sgn(courtShare(d))}` : '');

/** What the letter would cost, bring and risk, with its odds, in words for the picker and the World tab. Pure. */
export function detailOf(s: GameState, x: Exterus, k: ExterusAsk): string {
  const p = pro(x);
  const P = oddsOf(s, x, k);
  const pr = k !== 'secret' && pressed(s, x);
  const c = costOf(s, x, k);
  const road = roadOf(s, x.power);
  const m = road.months;
  const son = k === 'commend' ? sonToSend(s) : undefined;
  const ago = pr ? now(s) - (lastWrote(s, x) ?? now(s)) : 0;
  const tail = k === 'letter' ? `, and a brief answer costs ${p.his} regard` : k === 'gift' ? `, and ${p.his} thanks are curt` : k === 'news' ? `, and a guarded answer costs ${p.his} regard` : '';
  const press = pr ? ` Your house wrote to ${p.him} ${ago === 0 ? 'this month' : `${ago} month${ago === 1 ? '' : 's'} ago`}: written to so soon, ${p.he} is half as likely to answer well${tail}.` : '';
  // from a province on his border, or from the court you live at in exile: where it sets out, and what Rome would cost
  const from = road.from === 'rome' ? '' : ` from ${road.town}`;
  const vsRome = road.from === 'rome' ? '' : ` (from Rome ${den(romeCostOf(s, x, k))}, and ${monthsWord(answerMonths(x.power))})`;
  const head = k === 'gift' ? `A messenger${from} and a gift: ${den(c)} (the gift ${den(giftOf(s, x))}).` : k === 'commend' ? `The young man's road${from} there and back and his keep for a season: ${den(c)}.`
    : k === 'secret' ? `A man who can pass the lines${from}: ${den(c)}.` : `A messenger's journey${from} to ${townOf(s, x)}: ${den(c)}.`;
  const when = (k === 'commend' ? ` ${son ? son.praenomen : 'He'} comes home in about ${monthsWord(m)}` : ` ${p.His} answer in about ${monthsWord(m)}`) + `${vsRome}.`;
  let what = '';
  if (k === 'letter') what = `Odds of a warm answer: ${pct(P)} (${p.his} regard ${sgn(AMICUS.letterWarm)}${courtPart(x, AMICUS.letterWarm)}); else a brief one (${sgn(pr ? AMICUS.letterCold : AMICUS.letterCool)}).`;
  else if (k === 'gift') {
    const back = reignsNow(s, x) && sitsStill(s, x.power) ? `no gift of ${p.his} own while ${p.he} sits still in Rome's war`
      : `a gift in return, at even chances coin worth ${den(giftReturn(giftOf(s, x)))} or goods of ${p.his} country (Dignitas ${sgn(reignsNow(s, x) ? AMICUS.kingGoodsDig : AMICUS.goodsDig)})`;
    const cool = pr ? AMICUS.giftCold : AMICUS.giftCool;
    what = `Odds ${p.he} answers in kind: ${pct(P)} (${p.his} regard ${sgn(AMICUS.giftWarm)}${courtPart(x, AMICUS.giftWarm)}, and ${back}); else with thanks (${sgn(cool)}${courtPart(x, cool)}).`;
  } else if (k === 'news') what = `Odds of a frank answer: ${pct(P)} (a scene: carry it to the men who decide such things, Dignitas ${sgn(AMICUS.newsCarryDig)} and Influence ${sgn(AMICUS.newsCarryInf)}, ${p.his} regard ${sgn(AMICUS.newsCarry)}; or keep the confidence, ${p.his} regard ${sgn(AMICUS.newsKeep)}); else a guarded one (${p.his} regard ${sgn(pr ? AMICUS.newsCold : AMICUS.newsGuarded)}).`;
  else if (k === 'commend') {
    const gain = son ? `${poss(son.praenomen)} Learning ${sgn(AMICUS.commendLearning)}` : `Clients ${sgn(AMICUS.commendClients)} and Influence ${sgn(AMICUS.commendInf)}, his family bound to your house`;
    what = `${son ? `Your son ${son.praenomen} goes.` : 'A young man of your following goes (no son of your house is of an age to go).'} Odds he is well received: ${pct(P)} (${p.his} regard ${sgn(AMICUS.commendWell)}${courtPart(x, AMICUS.commendWell)}, and ${gain}); else they part coolly (${p.his} regard ${sgn(AMICUS.commendBad)}${son ? '' : `, Influence ${sgn(AMICUS.commendBadInf)}`}). If Rome and ${peopleOf(x)} go to war first, he comes home at once.`;
  } else if (k === 'debt') {
    const d = debtOf(s, x);
    if (d) {
      const way = debtWay(s, x, d);
      const offer = way === 'loan' ? `${den(LOAN + AMICUS.loanInterest)}, the loan and ${den(AMICUS.loanInterest)} for the years`
        : way === 'king' ? `a ${p.king}'s gift of ${den(kingGold(s, x))}, or ${p.his} word for Rome among ${peopleOf(x)}` : `goods worth ${den(AMICUS.nobleDebt)}, or ${p.his} voice for your house among the men who matter there`;
      what = `The record shows that ${d.what}. Odds ${p.he} owns the debt: ${pct(P)} (a scene: ${p.he} offers ${offer}, or you may release ${p.him} from it, ${p.his} regard ${sgn(AMICUS.debtRelease)}); else ${p.he} will not (${p.his} regard ${sgn(AMICUS.debtRefused)}${courtPart(x, AMICUS.debtRefused)}, Dignitas ${sgn(AMICUS.debtRefusedDig)}). A debt is called in once.`;
    }
  } else {
    const venue = caesar(s) ? `carried to Caesar: Dignitas ${sgn(AMICUS.secretDig)}, Influence ${sgn(AMICUS.secretInf)}, Caesar's opinion ${sgn(AMICUS.secretCaesar)}` : `read aloud in the House: Dignitas ${sgn(AMICUS.secretDig)}, Influence ${sgn(AMICUS.secretInf)}`;
    what = `Odds the letter is taken on the road: ${pct(caughtOdds(s))} (it is ${venue}, and ${p.his} regard ${sgn(AMICUS.secretRegard)}); else ${p.he} answers in secret with news of the war (a scene), or openly if peace comes first (${p.his} regard ${sgn(AMICUS.secretPeace)}${courtPart(x, AMICUS.secretPeace)}).`;
  }
  const r = regardOf(s, x);
  return `${head}${when} ${what}${press} ${p.His} regard for your house: ${regardWordOf(r)} (${signed(r)}).`;
}

/** The picker's line: the name, the town, who he is to your house and his people, and the cost; from a province on
 *  his border (or the court you live at in exile), where it sets out and how soon he answers. */
function labelOf(s: GameState, x: Exterus, k: ExterusAsk): string {
  const road = roadOf(s, x.power);
  const from = road.from === 'rome' ? '' : ` from ${road.town}, answer in ${monthsWord(road.months)}`;
  return `${x.name} of ${townOf(s, x)} (${roleShort(s, x)}, ${peopleOf(x)}) · ${den(costOf(s, x, k))}${from}`;
}
/** The choices of one kind of letter, one for each person it fits. */
function optionsFor(s: GameState, k: ExterusAsk): { value: string; label: string; detail: string; disabled?: string }[] {
  return exteriOf(s).filter((x) => offered(s, x, k)).map((x) => ({ value: exterKey(x.power, x.name), label: labelOf(s, x, k), detail: detailOf(s, x, k), disabled: barOf(s, x, k) }));
}
/** The record behind a choice. */
const recOf = (s: GameState, key: string | number | undefined): Exterus | undefined => (key === undefined ? undefined : s.exteri?.[String(key)]);
/** The first person this kind of letter can go to now (an action run without a choice, as the bots run it). */
const firstOpen = (s: GameState, k: ExterusAsk): Exterus | undefined => exteriOf(s).find((y) => offered(s, y, k) && !barOf(s, y, k));

/** Where you write from, for the action's details: the peoples on the border of the province you govern, at half the
 *  price and half the time; the court you live at in exile; and the letters an exile cannot send. */
function roadNote(s: GameState): string {
  const cmd = s.player.command;
  const near = cmd ? powersNow(s).filter((d) => bordersYours(s, d.id)).map((d) => d.people) : [];
  const out: string[] = [];
  if (near.length) out.push(`Governing, you write from ${seatOfCommand(s)}: to ${near.join(', ')} on your province's border the messenger costs half as much, and the answer comes in half the time.`);
  if (player(s)?.exiled) {
    const c = refugeCourt(s), d = c ? POWER_DEFS[c] : undefined;
    out.push(`In exile you may write to anyone but a people at war with Rome${d ? `; to ${d.people}, among whom you live, for ${den(50)} and an answer within the month` : ''}.`);
  }
  return out.length ? ` ${out.join(' ')}` : '';
}
/** Each kind of letter in short, for the action's details (the picker gives each person's own numbers). */
const GAIN: Record<ExterusAsk, (s: GameState) => string> = {
  letter: () => `A messenger there and back: ${spanOf(courierCost)} denarii by the distance, and the answer comes in ${spanOf(answerMonths)} months. A warm answer: his own regard for your house ${sgn(AMICUS.letterWarm)}, his court's a quarter of that in whole points; a brief one ${sgn(AMICUS.letterCool)}. Written to within ${PRESS_GAP} months of your house's last letter, he is half as likely to answer warmly, and a brief answer costs regard (${sgn(AMICUS.letterCold)}).`,
  gift: () => `The messenger, and a gift of ${den(AMICUS.nobleGift)} (to a king who reigns, 2,000–15,000 by his court's might). Answered in kind: his regard ${sgn(AMICUS.giftWarm)} and a gift in return, coin worth three-quarters of yours or goods of his country (Dignitas ${sgn(AMICUS.goodsDig)}; from a king ${sgn(AMICUS.kingGoodsDig)}); answered with thanks: ${sgn(AMICUS.giftCool)}.`,
  news: () => `The messenger. A frank answer is a scene: carry the news to the men who decide such things (Dignitas ${sgn(AMICUS.newsCarryDig)}, Influence ${sgn(AMICUS.newsCarryInf)}, his regard ${sgn(AMICUS.newsCarry)}) or keep the confidence (his regard ${sgn(AMICUS.newsKeep)}). A guarded one: his regard ${sgn(AMICUS.newsGuarded)}.`,
  commend: () => `The young man's road and keep: twice the messenger and ${den(AMICUS.keep)}. Well received: his host's regard ${sgn(AMICUS.commendWell)}, and your son's Learning ${sgn(AMICUS.commendLearning)} (a young man of your following: Clients ${sgn(AMICUS.commendClients)}, Influence ${sgn(AMICUS.commendInf)}). Once in ${AMICUS.commendEvery} years to the same house.`,
  debt: () => `The messenger. Owned: a scene in which the debt is paid as the debtor can (a king's gift or his word for Rome; goods worth ${den(AMICUS.nobleDebt)} or his voice among his own people; a loan repaid with interest), or you release him (his regard ${sgn(AMICUS.debtRelease)}, Dignitas ${sgn(AMICUS.debtReleaseDig)}). Refused: his regard ${sgn(AMICUS.debtRefused)}, Dignitas ${sgn(AMICUS.debtRefusedDig)}. Once only.`,
  secret: (s) => `Three times the messenger's price. Taken on the road (35% less 2 points for each point of intrigue, at least 10%; now ${pct(caughtOdds(s))}): Dignitas ${sgn(AMICUS.secretDig)}, Influence ${sgn(AMICUS.secretInf)}${caesar(s) ? `, Caesar's opinion ${sgn(AMICUS.secretCaesar)}` : ''}, and the writer's regard ${sgn(AMICUS.secretRegard)}. Through: a scene with news of the war.`,
};

/** The gifts sent to one of rank. */
const GIFTS = ['a silver cup of Campanian work', 'a bale of fine Tarentine wool', 'a pair of Corinthian bronzes', 'a jar of the best Falernian wine, sealed', 'a cloak of Tyrian purple'];

/** Send the letter: pay, roll how it will go at the odds shown, and set his answer on the road. */
function send(s: GameState, x: Exterus, k: ExterusAsk): string {
  const p = pro(x);
  const odds = oddsOf(s, x, k); // the odds the player was shown, before the letter changes anything
  const pr = k !== 'secret' && pressed(s, x);
  const cost = costOf(s, x, k);
  const road = roadOf(s, x.power);
  const months = road.months;
  const d = k === 'debt' ? debtOf(s, x) : undefined;
  const king = reignsNow(s, x);
  x.regard ??= regardFromRecord(s, x); // from the first letter on, his regard is his own
  const w: ExterusLetter = { k, at: now(s) + months, by: s.playerId, ok: fx.roll(s, odds) ? 1 : 0 };
  if (pr) w.pr = 1;
  if (k === 'gift') { w.g = giftOf(s, x); w.ret = rand(s) < 0.5 ? 'coin' : 'goods'; }
  const son = k === 'commend' ? sonToSend(s) : undefined;
  if (son) w.son = son.id;
  if (k === 'debt') x.called = s.year;
  if (k === 'commend') x.commended = s.year;
  x.wrote = now(s);
  x.wait = w;
  const N = x.name, T = townOf(s, x);
  // from the seat of your province, or from exile (R450): where you write from, and who carries it
  const W = `${N} ${atPlace(T)}${road.from === 'province' ? ` from ${road.town}` : player(s)?.exiled ? ' from your exile' : ''}`;
  const by = road.from === 'province' ? ['a courier of your staff', 'a trooper of your escort', 'a freedman of your house'] : road.from === 'court' ? ['a slave of your house'] : ['a freedman of your house', `a trader going ${p.his} way`, 'a slave of your house who knows the roads'];
  const text = k === 'letter' ? `You write to ${W} in your own hand, and send it by ${pick(s, by)}.`
    : k === 'gift' ? `You write to ${W}, and send with the letter ${king ? `a gift worthy of a ${p.king}` : pick(s, GIFTS)}.`
      : k === 'news' ? `You write to ${W}, and ask what a Roman should know of ${courtWord(x)}: who rules, how firmly, and how ${peopleOf(x)} feel towards Rome.`
        : k === 'commend' ? (son ? `Your son ${son.praenomen} sets out for ${T} with a letter commending him to ${N}.` : `A young man of your following sets out for ${T} with your letter commending him to ${N}.`)
          : k === 'debt' ? `You write to ${W}, and recall, as gently as such things can be put, that ${d?.what ?? `your house once stood by ${p.him}`}.`
            : `You find a man who can pass the lines, and send him to ${N} among ${peopleOf(x)} with a letter that carries no seal.`;
  const back = k === 'commend' ? `${son ? son.praenomen : 'He'} should be home in about ${monthsWord(months)}.` : `${p.His} answer should come in about ${monthsWord(months)}.`;
  return fx.join(text, fx.money(s, -cost), back);
}

/** The actions, one for each kind of letter (the World tab offers them beside each person). */
export const AMICUS_ACTIONS: ActionDef[] = ASK_DEFS.map((d) => ({
  id: d.id, name: d.name, category: 'social', desc: d.desc,
  visible: (s) => { const pc = player(s); return !!pc?.alive && age(s, pc) >= 16 && exteriOf(s).some((x) => offered(s, x, d.k)); },
  blocked: (s) => {
    const bars = exteriOf(s).filter((x) => offered(s, x, d.k)).map((x) => barOf(s, x, d.k));
    return bars.some((b) => !b) ? null : bars[0] ?? 'There is no one abroad to write to now.';
  },
  odds: (s, arg) => { const x = recOf(s, arg) ?? firstOpen(s, d.k); return x ? oddsOf(s, x, d.k) : 0; },
  gain: (s) => GAIN[d.k](s) + roadNote(s),
  arg: { kind: 'route', label: d.label, options: (s) => optionsFor(s, d.k) },
  run: (s, arg) => {
    const x = recOf(s, arg) ?? firstOpen(s, d.k);
    if (!x || !offered(s, x, d.k)) return 'No one your house can write to now.';
    return barOf(s, x, d.k) ?? send(s, x, d.k);
  },
}));
ACTIONS.push(...AMICUS_ACTIONS);

// —— the answers ——
const ANSWERS = ['ext_news_answer', 'ext_debt_answer', 'ext_secret_answer'];
/** "your letter", "your father's letter", or a letter sent before you headed the house. */
function letterOf(s: GameState, w: ExterusLetter): string {
  if (w.by === s.playerId) return 'your letter';
  return player(s)?.fatherId === w.by ? 'your father\'s letter' : 'the letter your house sent before you were its head';
}
/** Move his regard and say so with its numbers ("his regard for your house +5 (now 27)"). */
function regardText(s: GameState, x: Exterus, d: number): string {
  const his = pro(x).his;
  const real = moveRegard(s, x, d);
  if (!real) return d > 0 ? `${his} regard for your house can rise no higher (${num(regardOf(s, x))})` : d < 0 ? `${his} regard for your house can fall no lower (${num(regardOf(s, x))})` : '';
  return `${his} regard for your house ${sgn(real)} (now ${num(regardOf(s, x))})`;
}
/** His court's regard for you takes a quarter of his change; say so when it moves. */
function courtText(s: GameState, x: Exterus, d: number): string {
  const share = courtShare(d);
  if (!share) return '';
  const f = foreignOf(s, x.power);
  const y0 = f.you ?? 0;
  f.you = clamp(y0 + share, -100, 100);
  const real = f.you - y0;
  return real ? `${courtsRegard(x)} ${sgn(real)} (now ${num(f.you)})` : '';
}
/** Both, for an answer. */
const moveBoth = (s: GameState, x: Exterus, d: number): string => fx.join(regardText(s, x, d), courtText(s, x, d));
/** He has answered: when and how, for the World tab. */
function answered(s: GameState, x: Exterus, how: string): void {
  x.answered = s.year * 12 + s.month;
  x.answer = how;
}
/** "Your son Gaius comes", "You come" (he heads the house now) or "The young man of your following comes". */
function whoComes(s: GameState, w: ExterusLetter): string {
  const son = w.son ? s.people[w.son] : undefined;
  return son?.id === s.playerId ? 'You come' : son ? `Your son ${son.praenomen} comes` : 'The young man of your following comes';
}
const say = (s: GameState, text: string, kind: 'good' | 'info' | 'bad'): void => log(s, fx.tidy(/[.!?]$/.test(text) ? text : `${text}.`), kind);

/** Each month: the answers that are due. One that can be told in a line comes at once; one told as a scene waits for a
 *  quiet month (up to QUIET_WAIT); one whose writer's people are at war with Rome waits for the peace (up to WAR_WAIT),
 *  except an answer in secret, and a young man in his house comes home at once; one to a man who has died, or whose
 *  people are no more, never comes. */
export function amiciExteriMonthly(s: GameState): void {
  if (s.gameOver || !s.exteri || !player(s)?.alive) return;
  let scene = s.pending.some((p) => ANSWERS.includes(p.eventId));
  for (const [key, x] of Object.entries(s.exteri)) {
    const w = x.wait;
    if (!w || now(s) < w.at) continue;
    if (x.at === 'dead' || x.at === 'gone' || !stands(s, x.power)) {
      delete x.wait;
      const p = pro(x);
      const fell = notOwn(s, x.power, peopleOf(x));
      if (w.k !== 'commend') say(s, `No answer will come from ${x.name} of ${townOf(s, x)}: ${x.at === 'dead' ? `${p.he} died before ${letterOf(s, w)} reached ${p.him}` : x.at === 'gone' ? `${p.he} is gone, and no one knows where` : fell}`, 'info');
      else if (!w.son || s.people[w.son]?.alive) say(s, `${whoComes(s, w)} home from ${townOf(s, x)} with nothing to show for the journey: ${x.at === 'dead' ? `${x.name} died before he came` : x.at === 'gone' ? `${x.name} is gone, and no one knows where` : fell}`, 'info');
      continue;
    }
    const war = atWarWithRome(s, x.power);
    if (w.k !== 'secret' && war) {
      if (w.k === 'commend') { commendWar(s, x, w); continue; }
      if (now(s) - w.at < WAR_WAIT) continue;
      delete x.wait;
      if (w.k === 'debt') delete x.called;
      say(s, `No answer has come from ${x.name} of ${townOf(s, x)}: ${peopleOf(x)} went to war with Rome while ${letterOf(s, w)} was on the road, and it is lost in the war`, 'info');
      continue;
    }
    if (w.ok && (w.k === 'news' || w.k === 'debt' || (w.k === 'secret' && war))) {
      if (scene || (s.pending.length && now(s) - w.at < QUIET_WAIT)) continue;
      scene = true;
      queueAnswer(s, key, x, w);
      continue;
    }
    answerLine(s, x, w);
  }
}

/** A young man in his house when Rome and his people go to war: sent home at once, with an escort to the frontier. */
function commendWar(s: GameState, x: Exterus, w: ExterusLetter): void {
  delete x.wait;
  const son = w.son ? s.people[w.son] : undefined;
  if (w.son && !son?.alive) return;
  say(s, `${whoComes(s, w)} home early from ${townOf(s, x)}: Rome and ${peopleOf(x)} are at war, and ${x.name} sent ${son?.id === s.playerId ? 'you' : 'him'} to the frontier with an escort and a letter of regret`, 'info');
  answered(s, x, 'sending the young man home before the war');
}

/** An answer told in a line: a letter's, a gift's, a guarded one, the young man's coming home, a refused debt, a secret
 *  letter answered openly after the peace, or the secret letter taken on the road. */
function answerLine(s: GameState, x: Exterus, w: ExterusLetter): void {
  delete x.wait;
  const p = pro(x);
  const N = x.name, T = townOf(s, x), L = letterOf(s, w);
  if (w.k === 'letter') {
    if (w.ok) {
      say(s, fx.join(pick(s, [
        `${N} answers ${L} from ${T} at length, and in ${p.his} own hand: it was read aloud at ${p.his} table, ${p.he} writes, and ${p.he} drank to your house.`,
        `An answer comes from ${T}: ${N} thanks you for remembering ${p.him}, asks after your family by name, and sends a jar of the wine of ${p.his} country for your table.`,
        `${poss(N)} answer comes from ${T} with the next traders, warm and unhurried, full of ${p.his} household and ${p.his} horses, and ends with a promise to write again before the winter.`,
      ]), moveBoth(s, x, AMICUS.letterWarm)), 'good');
      answered(s, x, 'warmly');
    } else if (w.pr) {
      say(s, fx.join(pick(s, [
        `${N} answers ${L} from ${T}, briefly: ${p.he} has had your letters, ${p.he} writes, and has nothing new to tell you.`,
        `${cap(L)} reached ${T} too soon after the last, and ${poss(N)} answer is three lines long; the third is about the cost of messengers.`,
      ]), moveBoth(s, x, AMICUS.letterCold)), 'bad');
      answered(s, x, 'coldly');
    } else {
      say(s, fx.join(pick(s, [
        `${N} answers ${L} from ${T} in a few lines, in a secretary's hand: ${p.he} is well, and thanks you.`,
        `A short answer comes back from ${T}: ${N} returns your greetings, and no more.`,
      ]), moveBoth(s, x, AMICUS.letterCool)), 'info');
      answered(s, x, 'briefly');
    }
  } else if (w.k === 'gift') {
    const g = w.g ?? AMICUS.nobleGift;
    if (w.ok) {
      const king = reignsNow(s, x);
      const goods = POWER_DEFS[x.power]?.goods ?? [];
      const back = king && sitsStill(s, x.power) ? `${N} answers your gift from ${T} with thanks and no gift of ${p.his} own: while Rome's war goes on, ${p.he} writes, ${p.he} sends nothing to a Roman.`
        : w.ret === 'coin' ? fx.join(`${N} answers your gift from ${T} in kind, with a purse and a letter that calls your house ${p.his} own.`, fx.money(s, giftReturn(g)))
          : fx.join(`${N} sends back ${goods.length ? pick(s, goods) : 'the best of that country'} with ${p.his} answer from ${T}, ${seenBy(s)}.`, fx.dignitas(s, king ? AMICUS.kingGoodsDig : AMICUS.goodsDig));
      say(s, fx.join(back, moveBoth(s, x, AMICUS.giftWarm)), 'good');
      answered(s, x, 'in kind, to your gift');
    } else if (w.pr) {
      say(s, fx.join(`${N} thanks you for one more gift from ${T}, in a letter as short as courtesy allows.`, moveBoth(s, x, AMICUS.giftCold)), 'info');
      answered(s, x, 'curtly, to your gift');
    } else {
      say(s, fx.join(pick(s, [`${N} thanks you for your gift from ${T}, correctly and no more.`, `Your gift reached ${T}, and ${N} has written to say so, politely.`]), moveBoth(s, x, AMICUS.giftCool)), 'info');
      answered(s, x, 'with thanks for your gift');
    }
  } else if (w.k === 'news') {
    const news = newsOf(s, x);
    say(s, fx.join(w.pr ? `${N} answers your questions from ${T} as briefly as ${p.he} can: ${news}.` : `${N} answers your questions from ${T} carefully, as one writes who knows the letter may be read: ${news}.${ownTongue(s, x)}`, moveBoth(s, x, w.pr ? AMICUS.newsCold : AMICUS.newsGuarded)), 'info');
    answered(s, x, 'guardedly');
  } else if (w.k === 'commend') {
    const son = w.son ? s.people[w.son] : undefined;
    const you = son?.id === s.playerId;
    if (w.son && !son?.alive) {
      say(s, `${N} writes from ${T} to grieve with your house for your son ${son?.praenomen ?? ''}, who was to have been ${p.his} guest`.replace(' ,', ','), 'info');
      answered(s, x, 'in grief for your son');
    } else if (w.ok) {
      const gain = son ? sonLearns(s, son) : fx.join(fx.clients(s, AMICUS.commendClients), fx.influence(s, AMICUS.commendInf));
      say(s, fx.join(`${whoComes(s, w)} home from ${poss(N)} house ${atPlace(T)} after a season, with a horse of the country, a few words of its tongue and a great deal to say about it; ${N} writes that ${p.he} would take ${you ? 'you' : 'him'} again.`, gain, moveBoth(s, x, AMICUS.commendWell)), 'good');
      noteExterus(s, x, son ? `took your son ${son.praenomen} into ${p.his} house for a season` : `took a young man of your following into ${p.his} house for a season`, { regard: false });
      answered(s, x, son ? `taking your son ${son.praenomen} in` : 'taking in the young man you sent');
    } else {
      say(s, fx.join(`${whoComes(s, w)} home early from ${T}: ${you ? 'you' : 'he'} and ${poss(N)} household did not take to each other, and ${poss(N)} letter says so, politely.`, son ? '' : fx.influence(s, AMICUS.commendBadInf), moveBoth(s, x, AMICUS.commendBad)), 'bad');
      answered(s, x, 'coolly, of the young man you sent');
    }
  } else if (w.k === 'debt') {
    say(s, fx.join(pick(s, [
      `${N} answers from ${T} with fair words and nothing else: the debt your house thought ${p.he} owed it, ${p.he} does not remember owing.`,
      `${poss(N)} answer from ${T} is all courtesy and no substance: ${p.he} is sorry, ${p.he} writes, that the times allow ${p.him} nothing.`,
    ]), moveBoth(s, x, AMICUS.debtRefused), fx.dignitas(s, AMICUS.debtRefusedDig)), 'bad');
    noteExterus(s, x, 'would not own the debt your house called in', { regard: false });
    answered(s, x, 'refusing the debt');
  } else if (w.ok) {
    // the secret letter got through, and the peace came before the answer: it comes openly
    say(s, fx.join(`${N} answers your secret letter openly from ${T}, now that the war is over, and thanks you for writing when no other Roman would.`, moveBoth(s, x, AMICUS.secretPeace)), 'good');
    answered(s, x, 'openly, after the war');
  } else {
    // the secret letter taken on the road
    const c = caesar(s);
    if (c) addOpinion(c, AMICUS.secretCaesar, 'a letter to Rome\'s enemies');
    say(s, fx.join(`Your messenger to ${N} is taken on the road, and your letter is ${c ? 'carried to Caesar' : 'read aloud in the House'}: a Roman writing to one of ${peopleOf(x)} while Rome is at war with them.`,
      fx.dignitas(s, AMICUS.secretDig), fx.influence(s, AMICUS.secretInf), c ? `Caesar's opinion ${sgn(AMICUS.secretCaesar)}` : '', regardText(s, x, AMICUS.secretRegard)), 'bad');
    noteExterus(s, x, `your secret letter to ${p.him} was taken on the road, in a war between ${p.his} people and Rome`, { regard: false });
  }
}
/** Where a gift in return is seen coming in: in Rome's streets; at the seat of the province you govern; at your door
 *  in exile. */
const seenBy = (s: GameState): string => (s.player.command ? `carried into your residence at ${seatOfCommand(s)} before your whole staff`
  : player(s)?.exiled ? 'carried to your door in exile, where your neighbours and every traveller from Rome can see it' : 'carried to your door through streets where all Rome can see it');
/** A son of the house home from a season abroad: Learning +1, on his own record (or yours, if he heads the house now). */
function sonLearns(s: GameState, son: Person): string {
  if (son.id === s.playerId) return fx.improve(s, 'learning', AMICUS.commendLearning);
  const before = son.stats.learning;
  son.stats.learning = clamp(before + AMICUS.commendLearning, 0, 25);
  const real = son.stats.learning - before;
  return real ? `${poss(son.praenomen)} Learning ${sgn(real)}` : '';
}

/** Queue an answer told as a scene: a frank account of his court, a debt owned, a letter in secret from the war. */
function queueAnswer(s: GameState, key: string, x: Exterus, w: ExterusLetter): void {
  delete x.wait;
  const c: Ctx = { key, by: w.by };
  if (w.k === 'debt') {
    const d = debtOf(s, x, true) ?? { kind: 'spoke', what: `your house once stood by ${pro(x).him}` };
    const goods = POWER_DEFS[x.power]?.goods ?? [];
    c.v = debtWay(s, x, d);
    c.what = d.what;
    c.gold = kingGold(s, x);
    c.goods = goods.length ? pick(s, goods) : 'the best of that country';
    c.o = rollOpening(s, 'ext_debt', DEBT_OPEN, c);
    answered(s, x, 'owning the debt');
  } else if (w.k === 'news') {
    c.o = rollOpening(s, 'ext_news', NEWS_OPEN, c);
    answered(s, x, 'frankly, with news');
  } else {
    c.o = rollOpening(s, 'ext_secret', SECRET_OPEN, c);
    answered(s, x, 'in secret, from the war');
  }
  s.pending.push({ eventId: w.k === 'debt' ? 'ext_debt_answer' : w.k === 'news' ? 'ext_news_answer' : 'ext_secret_answer', ctx: c });
}

// —— what he writes ——
/** "their kingdom is strong" or "the tribes are at the height of their power". */
function mightLine(d: PowerDef, m: number): string {
  return d.kind === 'tribes' ? `the tribes are ${mightWord(m).replace(' its ', ' their ')}` : `their ${d.kind} is ${mightWord(m)}`;
}
/** A war of his people with another beyond the frontier, as he would tell it. */
function warLine(s: GameState, x: Exterus): string {
  const w = (s.foreignWars ?? []).find((v) => v.by === x.power || v.on === x.power);
  const other = w ? POWER_DEFS[w.by === x.power ? w.on : w.by] : undefined;
  if (!w || !other) return '';
  const losing = (w.score < 0 && w.by === x.power) || (w.score > 0 && w.on === x.power);
  return `; they are at war with ${other.people}, and ${w.score === 0 ? 'neither side has the better of it' : losing ? 'are getting the worst of it' : 'have the better of it'}`;
}
/** Who rules his people, and how firmly, as he would write it (a ruler whose reign the dated list ends within three
 *  years is failing). */
function rulerLine(s: GameState, x: Exterus): string {
  const d = POWER_DEFS[x.power];
  if (!d) return '';
  const p = pro(x);
  const r = rulerNow(s, x.power);
  const tribes = d.kind === 'tribes';
  if (!r) return tribes ? `no one leads ${d.people} this year, and the chiefs quarrel over who should`
    : d.kind === 'city' || d.kind === 'league' ? `no one speaks for ${d.name} this year, and the magistrates are at odds`
      : `the throne of ${d.name} stands empty, and the nobles quarrel over who should fill it`;
  const dated = rulerIn(d, s.year, s.month);
  const own = !!dated && dated.name === r;
  const failing = own && dated!.to - s.year <= 3;
  const nobles = tribes ? 'chiefs' : 'nobles';
  if (r === x.name) return failing ? `${p.his} own health is failing, and ${p.his} ${nobles} are already choosing whom to follow after ${p.him}` : `${p.his} own hold on ${tribes ? `${p.his} people` : 'the throne'} is firm`;
  const q = own && !!dated!.queen;
  const since = own ? ` has ${tribes ? 'led them' : 'reigned'} since ${yearLabel(dated!.from)}, and` : '';
  // the heir the court looks to, where the dated deathbeds name one (engine/regisMors.ts failingHeir, R470)
  const heir = failing ? failingHeir(s, x.power) : undefined;
  return `${r}${since} ${failing ? `is failing: men are already choosing whom to follow after ${q ? 'her' : 'him'}${heir ? `, and most look to ${heir}` : ''}` : tribes ? 'holds them firmly' : `holds ${q ? 'her' : 'his'} throne firmly`}`;
}
/** What he writes of his people now, read from the world as it stands: who rules and how firmly, their temper towards
 *  Rome, their strength and their wars. Pure. */
export function newsOf(s: GameState, x: Exterus): string {
  const d = POWER_DEFS[x.power];
  const f = foreignView(s, x.power);
  if (!d || !f) return '';
  const w = attitudeWord(f.attitude);
  const a = Math.round(f.attitude);
  const mood = /Rom/.test(w) ? `${d.people} count themselves ${w} (attitude ${num(a)})` : `${d.kind === 'tribes' ? 'the chiefs are' : 'the court is'} ${w} towards Rome (attitude ${num(a)})`;
  return `${rulerLine(s, x)}; ${mood}, and ${mightLine(d, f.might)}${warLine(s, x)}`;
}
/** He writes in his own tongue, which you read (engine/linguae.ts, R472): one more true line, past any secretary and any
 *  reader on the road, with the numbers his court keeps to itself. '' when you do not read it. Pure. */
export function ownTongue(s: GameState, x: Exterus): string {
  const t = tongueOf(x.power);
  const f = foreignView(s, x.power);
  if (!t || !f || tongueLevel(s, t) < 1) return '';
  const p = pro(x);
  const who = POWER_DEFS[x.power]?.kind === 'tribes' ? 'the chiefs\' regard' : 'the court\'s regard';
  return ` ${p.He} writes it in ${tongueName(t, s.year)}, which you read, and so adds what ${p.he} would trust to no secretary: ${who} for you stands at ${num(Math.round(f.you ?? 0))}, and their strength at ${Math.round(f.might)} in a hundred.`;
}
/** What one among Rome's enemies writes of the war, read from the world: who leads them, their strength, and whether
 *  they would take terms. Pure. */
export function warNewsOf(s: GameState, x: Exterus): string {
  const d = POWER_DEFS[x.power];
  const f = foreignView(s, x.power);
  if (!d || !f) return '';
  const p = pro(x);
  const r = rulerNow(s, x.power);
  const tribes = d.kind === 'tribes';
  const court = tribes ? 'the chiefs' : 'the court';
  const lead = r && r !== x.name ? `${r} leads them` : r ? `${p.he} rules them still, though not every noble obeys` : 'no one leads them';
  const hold = f.might < 35 ? 'they cannot hold out for long' : f.might >= 55 ? 'they can fight on for years' : 'they can hold out a while yet';
  const mind = f.attitude > -40 ? `many among ${court} are tired of the war and would take terms` : f.attitude <= -70 ? `${court} want${tribes ? '' : 's'} the war to the end, and no one dares speak of terms` : `${court} ${tribes ? 'are' : 'is'} divided, and the war party has the louder voice`;
  return `${lead}; ${mightLine(d, f.might)}, and ${hold}; ${mind}`;
}

// —— the scenes ——
const live = (s: GameState, c: Ctx): boolean => { const x = recOf(s, c.key); return !!x && x.at !== 'dead' && x.at !== 'gone' && stands(s, x.power) && !!player(s)?.alive; };
const nameOf = (s: GameState, c: Ctx): string => recOf(s, c.key)?.name ?? 'Your friend abroad';
const townC = (s: GameState, c: Ctx): string => { const x = recOf(s, c.key); return !x ? 'that country' : livesAt(s, townOf(s, x)) ? 'his house across the town' : townOf(s, x); };
const peopleC = (s: GameState, c: Ctx): string => { const x = recOf(s, c.key); return x ? peopleOf(x) : 'that people'; };
const proC = (s: GameState, c: Ctx): Pro => pro(recOf(s, c.key));
const regC = (s: GameState, c: Ctx): number => { const x = recOf(s, c.key); return x ? regardOf(s, x) : 0; };
/** "his regard −3 (27 → 24)", for a hint. */
const regHint = (s: GameState, c: Ctx, d: number): string => `${proC(s, c).his} regard ${sgn(d)} (${num(regC(s, c))} → ${num(clamp(regC(s, c) + d, -100, 100))})`;
const courtHint = (s: GameState, c: Ctx, d: number): string => { const x = recOf(s, c.key); return courtShare(d) && x ? `, ${courtsRegard(x)} ${sgn(courtShare(d))}` : ''; };
const unchanged = (s: GameState, c: Ctx): string => `${proC(s, c).His} regard unchanged (${num(regC(s, c))})`;
/** Move his regard (and his court's) from a scene. */
const moveC = (s: GameState, c: Ctx, d: number): string => { const x = recOf(s, c.key); return x ? moveBoth(s, x, d) : ''; };
const noteC = (s: GameState, c: Ctx, t: string): void => { const x = recOf(s, c.key); if (x) noteExterus(s, x, t, { regard: false }); };
const regardLine = (s: GameState, c: Ctx): string => `${proC(s, c).His} regard for your house stands at ${num(regC(s, c))} (${regardWordOf(regC(s, c))}).`;
const reignsC = (s: GameState, c: Ctx): boolean => { const x = recOf(s, c.key); return !!x && reignsNow(s, x); };

const NEWS_OPEN: Opening[] = [
  { ok: (s, c) => !reignsC(s, c), text: (s, c) => `A letter comes from ${townC(s, c)} under ${poss(nameOf(s, c))} seal, in answer to your questions, and it is franker than you hoped.` },
  { text: (s, c) => { const p = proC(s, c); return `${nameOf(s, c)} has answered your questions at length. ${p.He} writes from ${townC(s, c)} what ${p.he} would not tell an envoy, and asks you to burn the letter when you have read it.`; } },
  { text: (s, c) => { const x = recOf(s, c.key); return `The answer from ${townC(s, c)} comes by a trader who will carry nothing back: ${nameOf(s, c)} writes of ${x ? courtWord(x) : 'that court'} as a friend writes, not as a courtier.`; } },
  { ok: (s, c) => reignsC(s, c), text: (s, c) => `${nameOf(s, c)} answers you in ${proC(s, c).his} own hand from ${townC(s, c)}, as a ${proC(s, c).king} seldom writes to a Roman: plainly.` },
];
const DEBT_OPEN: Opening[] = [
  { ok: (_s, c) => c.v !== 'loan', text: (s, c) => { const p = proC(s, c); return `${nameOf(s, c)} has your letter, and does not pretend to have forgotten that ${String(c.what)}. ${p.He} writes from ${townC(s, c)} to ask what your house would have of ${p.him}.`; } },
  { ok: (_s, c) => c.v !== 'loan', text: (s, c) => `The answer from ${townC(s, c)} is quick, as a debtor answers whose debt is old: ${nameOf(s, c)} remembers that ${String(c.what)}, and says so in the first line.` },
  { ok: (_s, c) => c.v !== 'loan', text: (s, c) => `${poss(nameOf(s, c))} messenger brings the answer by mouth as well as by letter. His ${proC(s, c).lord} has not forgotten that ${String(c.what)}, and asks only how the debt can be repaid.` },
  { ok: (_s, c) => c.v === 'loan', text: (s, c) => `${nameOf(s, c)} writes from ${townC(s, c)} that the means have come at last: ${String(c.what)}, and ${proC(s, c).he} means to repay it.` },
  { ok: (_s, c) => c.v === 'loan', text: (s, c) => `A banker's slave brings a sealed bag and a letter from ${nameOf(s, c)} ${atPlace(townC(s, c))}: ${String(c.what)}, and here it is, with thanks.` },
];
const SECRET_OPEN: Opening[] = [
  { text: (s, c) => `A man in a trader's cloak asks for you by name at the back door, and will not come in. He leaves a letter without a seal and is gone before your steward can ask his name. It is from ${nameOf(s, c)}, among ${peopleC(s, c)}.` },
  { text: (s, c) => `A Greek doctor back from the frontier brings you a little box of salve. Under the salve is a letter folded small, from ${nameOf(s, c)}, among ${peopleC(s, c)}.` },
  { text: (s, c) => `Your messenger comes back thinner than he went, by roads he will not name, with a letter sewn into his cloak: ${poss(nameOf(s, c))} answer, from among ${peopleC(s, c)}.` },
];
/** What is offered for the debt, by the way it is paid. */
function offerText(s: GameState, c: Ctx): string {
  const p = proC(s, c);
  if (c.v === 'loan') return `${p.He} sends ${den(LOAN)}, and ${den(AMICUS.loanInterest)} more for the years it was owed.`;
  if (c.v === 'king') return `${p.He} offers a ${p.king}'s gift of ${den(Number(c.gold) || 0)}, or, if your house would rather, ${p.his} word for Rome among ${peopleC(s, c)}.`;
  return `${p.He} offers ${String(c.goods || 'the best of that country')} to the worth of ${den(AMICUS.nobleDebt)}, or ${p.his} voice for your house among the men who matter there.`;
}
const NOT = 'Not this answer';
/** An option of one way of paying: hidden and blocked for the others (for the bots), as engine/tieLetter.ts does. */
const only = (v: string, o: Omit<EventOption, 'hidden'>): EventOption => ({
  ...o, hidden: (_s, c) => c.v !== v,
  blocked: (s, c) => (c.v !== v ? NOT : o.blocked ? o.blocked(s, c) : null),
});

const EV: Record<string, EventDef> = {
  ext_news_answer: {
    id: 'ext_news_answer', image: '📜', title: (s, c) => `News from ${nameOf(s, c)}`,
    valid: (s, c) => live(s, c),
    text: (s, c) => { const x = recOf(s, c.key); return `${openingText(NEWS_OPEN, s, c)} ${x ? `${cap(newsOf(s, x))}.${ownTongue(s, x)}` : ''} ${regardLine(s, c)}`; },
    options: [
      { label: 'Carry the news to the men who decide such things.',
        hint: (s, c) => `Dignitas ${sgn(AMICUS.newsCarryDig)}, Influence ${sgn(AMICUS.newsCarryInf)}: you are known to have word from beyond the frontier. ${cap(regHint(s, c, AMICUS.newsCarry))}${courtHint(s, c, AMICUS.newsCarry)}, when word gets back that the letters are read aloud`,
        effect: (s, c) => fx.join('You take the letter to the men who decide such things, and they mark the name of the Roman who knew first.', fx.dignitas(s, AMICUS.newsCarryDig), fx.influence(s, AMICUS.newsCarryInf), moveC(s, c, AMICUS.newsCarry)) },
      { label: 'Keep the confidence, and write your thanks.',
        hint: (s, c) => `${cap(regHint(s, c, AMICUS.newsKeep))}${courtHint(s, c, AMICUS.newsKeep)}: a friend who can be told things`,
        effect: (s, c) => fx.join(`You burn the letter and write your thanks to ${nameOf(s, c)}. Next time there will be more in it.`, moveC(s, c, AMICUS.newsKeep)) },
    ],
  },
  ext_debt_answer: {
    id: 'ext_debt_answer', image: '⚖️', title: (s, c) => `${nameOf(s, c)} Remembers`,
    valid: (s, c) => live(s, c),
    text: (s, c) => `${openingText(DEBT_OPEN, s, c)} ${offerText(s, c)} ${regardLine(s, c)}`,
    options: [
      only('king', { label: 'Take the royal gift.',
        hint: (s, c) => `+${den(Number(c.gold) || 0)}. ${cap(regHint(s, c, AMICUS.debtTake))}: a debt paid is a debt closed`,
        effect: (s, c) => { noteC(s, c, `paid the debt ${proC(s, c).he} owed your house with a royal gift`); return fx.join(`The gift comes by ${proC(s, c).his} own envoys, and is counted in your atrium.`, fx.money(s, Number(c.gold) || 0), moveC(s, c, AMICUS.debtTake)); } }),
      only('king', { label: 'Ask for a word for Rome instead.',
        hint: (s, c) => `The attitude of ${peopleC(s, c)} to Rome ${sgn(AMICUS.debtVoice)}, Dignitas ${sgn(AMICUS.debtVoiceDig)}: Rome hears who brought a ${proC(s, c).king} to its side. ${unchanged(s, c)}`,
        effect: (s, c) => {
          const x = recOf(s, c.key);
          const f = x ? foreignOf(s, x.power) : undefined;
          const a0 = f?.attitude ?? 0;
          if (f) f.attitude = clamp(a0 + AMICUS.debtVoice, -100, 100);
          const p = proC(s, c);
          noteC(s, c, `paid the debt ${p.he} owed your house by standing by Rome`);
          return fx.join(`${nameOf(s, c)} speaks for Rome before ${p.his} nobles, and Rome hears whose friend ${p.he} is.`, f ? `the attitude of ${peopleC(s, c)} to Rome ${sgn(Math.round(f.attitude - a0))} (now ${num(Math.round(f.attitude))})` : '', fx.dignitas(s, AMICUS.debtVoiceDig));
        } }),
      only('noble', { label: 'Take what is sent.',
        hint: (s, c) => `+${den(AMICUS.nobleDebt)}. ${cap(regHint(s, c, AMICUS.debtTake))}: a debt paid is a debt closed`,
        effect: (s, c) => { noteC(s, c, `paid the debt ${proC(s, c).he} owed your house in goods`); return fx.join(`What comes to your door (${String(c.goods || 'the best of that country')}) is sold for what it is worth.`, fx.money(s, AMICUS.nobleDebt), moveC(s, c, AMICUS.debtTake)); } }),
      only('noble', { label: 'Ask instead to be spoken for among the men who matter there.',
        hint: (s, c) => { const x = recOf(s, c.key); return `${cap(x ? courtsRegard(x) : 'their regard for you')} ${sgn(AMICUS.debtWord)}. ${unchanged(s, c)}`; },
        effect: (s, c) => {
          const x = recOf(s, c.key);
          const p = proC(s, c);
          let t = '';
          if (x) { const f = foreignOf(s, x.power); const y0 = f.you ?? 0; f.you = clamp(y0 + AMICUS.debtWord, -100, 100); t = `${courtsRegard(x)} ${sgn(f.you - y0)} (now ${num(f.you)})`; }
          noteC(s, c, `paid the debt ${p.he} owed your house with ${p.his} voice among ${p.his} people`);
          return fx.join(`${nameOf(s, c)} speaks for your house where it matters, and your name is heard there with ${p.his}.`, t);
        } }),
      only('loan', { label: 'Take the money back, with the interest.',
        hint: (s, c) => `+${den(LOAN + AMICUS.loanInterest)}. ${cap(regHint(s, c, AMICUS.debtTake))}: a debt paid is a debt closed`,
        effect: (s, c) => { noteC(s, c, `repaid the loan your house made ${proC(s, c).him}, with interest`); return fx.join('You count the bag, and the account between your houses is closed.', fx.money(s, LOAN + AMICUS.loanInterest), moveC(s, c, AMICUS.debtTake)); } }),
      only('loan', { label: 'Take back what was lent, and no more.',
        hint: (s, c) => `+${den(LOAN)}. ${cap(regHint(s, c, AMICUS.loanPrincipal))}: between guest-friends there is no interest`,
        effect: (s, c) => { noteC(s, c, `repaid the loan your house made ${proC(s, c).him}, and your house would take no interest`); return fx.join('You send the interest back with a letter: between guest-friends there is no such thing.', fx.money(s, LOAN), moveC(s, c, AMICUS.loanPrincipal)); } }),
      { label: 'Release the debt, with your thanks.',
        hint: (s, c) => `Dignitas ${sgn(AMICUS.debtReleaseDig)}: men hear of it. ${cap(regHint(s, c, AMICUS.debtRelease))}${courtHint(s, c, AMICUS.debtRelease)}`,
        effect: (s, c) => { const p = proC(s, c); noteC(s, c, `was released from the debt ${p.he} owed your house`); return fx.join(`You write that ${nameOf(s, c)} owes your house nothing, and that it was glad to do what it did. The letter is read aloud where ${p.he} lives.`, fx.dignitas(s, AMICUS.debtReleaseDig), moveC(s, c, AMICUS.debtRelease)); } },
    ],
  },
  ext_secret_answer: {
    id: 'ext_secret_answer', image: '🕯', title: () => 'A Letter from the Enemy\'s Side',
    valid: (s, c) => live(s, c),
    text: (s, c) => { const x = recOf(s, c.key); const p = proC(s, c); return `${openingText(SECRET_OPEN, s, c)} ${p.He} writes at the risk of ${p.his} life: ${x ? warNewsOf(s, x) : 'the war goes on'}. ${regardLine(s, c)}`; },
    options: [
      { label: 'Take the letter to the men who command the war.',
        hint: (s, c) => `Influence ${sgn(AMICUS.secretCarryInf)}, Dignitas ${sgn(AMICUS.secretCarryDig)}. ${cap(regHint(s, c, AMICUS.secretCarry))}${courtHint(s, c, AMICUS.secretCarry)}: the letter goes into a Roman report`,
        effect: (s, c) => { noteC(s, c, `wrote to you in secret while ${proC(s, c).his} people were at war with Rome, and you gave the letter to Rome`); return fx.join('The men who command the war read the letter twice, and remember who brought it.', fx.influence(s, AMICUS.secretCarryInf), fx.dignitas(s, AMICUS.secretCarryDig), moveC(s, c, AMICUS.secretCarry)); } },
      { label: 'Burn it, and keep the secret.',
        hint: (s, c) => `${cap(regHint(s, c, AMICUS.secretKeep))}${courtHint(s, c, AMICUS.secretKeep)}: when the war is over, the secret kept will be remembered`,
        effect: (s, c) => { noteC(s, c, `wrote to you in secret while ${proC(s, c).his} people were at war with Rome, and you kept the secret`); return fx.join('You burn the letter in the brazier and tell no one.', moveC(s, c, AMICUS.secretKeep)); } },
    ],
  },
};
Object.assign(EVENTS, EV);

// —— for the World tab ——
/** His regard, his last answer and a letter on the road, in a few words. Pure. */
export function standingLine(s: GameState, x: Exterus): string {
  const p = pro(x);
  const r = regardOf(s, x);
  const parts = [`${p.His} regard: ${regardWordOf(r)} (${signed(r)})`];
  if (x.answered !== undefined) parts.push(`last answered ${dateOf(x.answered)}${x.answer ? `, ${x.answer}` : ''}`);
  else if (x.wrote === undefined) parts.push('not yet written to');
  else if (!x.wait) parts.push('no answer to your house\'s letters');
  if (x.wait) parts.push(`a letter on the road, ${p.his} answer ${dueText(s, x)}`);
  return `${parts.join(' · ')}.`;
}
/** What the house can do for or ask of this person, as the World tab offers it beside the name: each kind of letter
 *  that fits, with its button, its details (cost, odds, what it brings) and why it is closed, if it is. Pure. */
export function amicusChoices(s: GameState, x: Exterus): { a: ActionDef; value: string; button: string; detail: string; disabled?: string }[] {
  const out: { a: ActionDef; value: string; button: string; detail: string; disabled?: string }[] = [];
  ASK_DEFS.forEach((d, i) => {
    if (!offered(s, x, d.k)) return;
    const son = d.k === 'commend' ? sonToSend(s) : undefined;
    const button = son ? `Send your son ${son.praenomen}` : d.k === 'letter' ? `Write to ${pro(x).him}` : d.button;
    out.push({ a: AMICUS_ACTIONS[i], value: exterKey(x.power, x.name), button, detail: detailOf(s, x, d.k), disabled: barOf(s, x, d.k) });
  });
  return out;
}
