// Wars between the powers beyond the frontier, which are not Rome's (the old quarrels are in data/rivalries.ts).
// Each January every such war is fought for a year and may end in a peace, and each quiet quarrel may flare.
// Rome is no party to them, but a friend of the Roman people who is losing begs the Senate's help: a senator in
// Rome hears the envoys (scene fw_plea) and can move that Rome order the invader out; otherwise the Senate, or
// Caesar from AD 14, answers without him. Might won and lost here is pulled back towards history's curve by the
// year's drift (engine/foreign.ts), so a war changes a power for some years, not for ever. After a peace the two powers
// rest: neither that quarrel nor any other between them flares again for REST_YEARS years, unless a dated steer of
// history (data/rivalries.ts) falls in the year. Kin and sworn allies (data/alliances.ts, engine/foreignBonds.ts) do not
// fall out while their bond holds, and one may come into the other's war when it is losing. Every line of these wars is
// world news (log kind 'world'), not Rome's.
// Round 452: a quarrel flares only inside the windows of years history gives its wars (data/rivalries.ts `windows`), and
// a war ends by the end of its own window. The wars the sources date (`dated`) are history's own: each begins in its
// year, once a game (flags fwDated_<quarrel>_<first year>), with its sides and its own line, is fought to its end with
// no early peace and no plea, and makes its peace in its own words; Rome's wars do not stop it (Odaenathus fought Shapur
// in Rome's name). A client king under a Roman governor opens no war of his own (clientOfRome).
// Round 461: the world tells only what Rome knew. A war between two powers Rome has not met is fought, but nothing of it
// is told; a war of a power Rome knows against one it has not met is told as a rumour of a people (data/firstContact.ts
// knownToRome, rumour), and no plea comes of it. A war whose answer a dated line gives (history's own war, a dated line
// of the world's news, the first meeting that sends Rome's envoys between the kings) hears no plea beside it (answered).
// Round 473: under the emperors the plea comes to Caesar, and a man Caesar would call to his council hears it there
// (scene fw_plea_caesar, at most once a year); Caesar answers as he leans (engine/foreign.ts leanOf).
import { namesHold } from './historyNames';
import type { ForeignWar, GameState } from './types';
import { EVENTS, openingText, rollOpening, type EventDef } from './events';
import { POWER_DEFS, bordersIn, footingIn, powerExists, rulerIn } from '../data/powers';
import { RIVALRIES, type RivalryDef, type WarWindow } from '../data/rivalries';
import { PROVINCES } from '../data/world';
import { FIRST_CONTACT, knownToRome, rumourOf } from '../data/firstContact';
import { FOREIGN_NEWS } from '../data/foreignNews';
import { chapterState } from './firstContact';
import { provinceActive } from './provstate';
import { atWarWithRome, foreignOf, foreignView, rulerNow } from './foreignState';
import { allyMight, allyNote, bonded, clearAllies, fighting, foreignBondsMonthly, joinWar, recallAllies } from './foreignBonds';
import { fidesRegumMonthly } from './fidesRegum';
import { COUNCIL, COUNCIL_OPEN, LEAN_SHORT, caesarOp, councilCaesar, leanOf, onRoad, type Lean } from './foreign';
import { caesarAbroad as roadWhere } from './comitatus';
import { ruleScale } from './rules';
import { fastiOnRails } from './fasti';
import { chance, clamp } from './rng';
import { log, player, yearLabel, yearsBetween } from './util';
import * as fx from './effects';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** a possessive: "Persia's", "the Nabataeans'" (a name ending in s takes the apostrophe alone) */
export const poss = (n: string): string => (n.endsWith('s') ? `${n}'` : `${n}'s`);

/** wars between powers at one time, at most */
export const MAX_WARS = 3;
/** the most years such a war lasts */
export const MAX_YEARS = 4;
/** might lost by the side that loses a year's fighting, and by the side that wins it */
export const LOSS = 7;
export const COST = 2;
/** a peace with a winner: the winner's might rises by this, the loser's falls by it */
export const SPOILS = 4;
/** after a peace (or a withdrawal Rome orders) the same two powers rest this many years before any quarrel between them flares again */
export const REST_YEARS = 5;
/** the envoys come in some month of the year after the plea is made (certain by November) */
export const PLEA_CHANCE = 0.3;
/** without you, the Senate (or Caesar) sends envoys this often */
export const NPC_SENDS = 0.5;
/** your motion to order the invader out: obeyed, or refused with an insult */
export const ORDER = { allyAtt: 15, allyRegard: 15, foeAtt: -10, foeRegard: -10, dignitas: 3, failAllyRegard: 5, failFoeAtt: -15, failDignitas: -2 };
/** you speak against meddling in the quarrels of kings */
export const REFUSE = { allyAtt: -10, allyRegard: -15, foeRegard: 10 };

const RIV: Record<string, RivalryDef> = Object.fromEntries(RIVALRIES.map((r) => [r.id, r]));
const def = (id: string) => POWER_DEFS[id];
const stands = (s: GameState, id: string) => !!def(id) && powerExists(def(id), s.year) && !s.foreign?.[id]?.gone;
const might = (s: GameState, id: string) => foreignView(s, id)?.might ?? 0;
const other = (w: ForeignWar, id: string) => (w.by === id ? w.on : w.by);
const name = (id: string) => def(id)?.name ?? id;
const people = (id: string) => def(id)?.people ?? id;

/** The window of its quarrel's years a war belongs to: the one it flared, or began, in (data/rivalries.ts). A war made
 *  by hand, or kept from an older save, outside every window belongs to none, and ends by the quarrel's last year. */
export function warWindow(r: RivalryDef | undefined, w: ForeignWar): WarWindow | undefined {
  return r?.windows.find((x) => x.from <= w.started && w.started < x.to);
}
/** the January a war is over by, and the side history gives it then */
const endOf = (r: RivalryDef, win?: WarWindow): number => win?.to ?? r.to;
const victorOf = (r: RivalryDef, win?: WarWindow): string | undefined => (win ? win.victor : r.victor);
/** the flag that keeps the first year of history's own war once it has begun in this game (data/rivalries.ts `dated`) */
export const datedKey = (r: RivalryDef, win: WarWindow): string => `fwDated_${r.id}_${win.from}`;
/** History's own war, dated in data/rivalries.ts and begun as such in this game: its window, else undefined. */
export function isDated(s: GameState, w: ForeignWar): WarWindow | undefined {
  const r = RIV[w.id];
  const win = warWindow(r, w);
  return r && win?.dated && s.flags[datedKey(r, win)] === w.started ? win : undefined;
}
/** A client king under a Roman governor: Rome's client, on the frontier of a province Rome holds now. He opens no war of
 *  his own (Round 452); the dated wars such kings fought were made on Rome's orders or with its leave (Herod's Arabian
 *  war on Antony's, Pharasmanes' in Armenia with Tiberius'). */
export function clientOfRome(s: GameState, id: string): boolean {
  const d = def(id);
  return !!d && footingIn(d, s.year) === 'client' && bordersIn(d, s.year).some((p) => !!PROVINCES[p] && provinceActive(s, PROVINCES[p]));
}

/** "Mithridates VI of Pontus", or the people when no one rules them alone ("the Germans") */
export function who(s: GameState, id: string): string {
  const r = rulerNow(s, id);
  return r ? `${r} of ${name(id)}` : people(id);
}
/** "Mithridates VI of Pontus has" / "the Germans have" */
const whoHas = (s: GameState, id: string) => (rulerNow(s, id) ? `${who(s, id)} has` : `${people(id)} have`);
/** a ruler, or a people who act together: "he obeys" / "they obey" */
const he = (s: GameState, id: string) => (rulerNow(s, id) ? 'he' : 'they');
const verb = (s: GameState, id: string, one: string, many: string) => (rulerNow(s, id) ? one : many);
/** "their king" / "their queen" */
const theirRuler = (s: GameState, id: string) => { const r = rulerIn(def(id), s.year, s.month); return `their ${r?.queen ? 'queen' : r?.title ?? def(id).title}`; };

// —— what Rome hears of it (Round 461) ——
/** What Rome knows of a war between two powers: both sides, one (the other is a rumour of a people), or neither, when
 *  nothing of it is told. The World tab can read it. Pure. */
export function heardOf(s: GameState, w: ForeignWar): 'both' | 'one' | 'none' {
  const a = knownToRome(s, w.by), b = knownToRome(s, w.on);
  return a && b ? 'both' : a || b ? 'one' : 'none';
}
/** In a war Rome knows one side of: that side, and the rumour that names the other ("the horsemen from beyond the
 *  Euphrates"). */
const knownSide = (s: GameState, w: ForeignWar): string => (knownToRome(s, w.by) ? w.by : w.on);
const rumour = (id: string): string => rumourOf(id, people(id));
/** Tell a line of the war as Rome hears it: as written when it knows both sides, as the rumour when it knows one, and
 *  not at all when it knows neither. */
function tell(s: GameState, w: ForeignWar, plain: () => string, rum: () => string): void {
  const h = heardOf(s, w);
  if (h !== 'none') log(s, h === 'both' ? plain() : rum(), 'world');
}

/** History's own wars told while Rome knows only one side: the same events as the dated lines of data/rivalries.ts,
 *  with no king's name for the court Rome has not met (the Seleucid king before the envoys of 200 BC, the Parthians
 *  before Orobazus, Pharnaces of Pontus and Aretas of the Nabataeans before their first dealings). Keyed by quarrel and
 *  the window's first year; an `end` with no victor Rome knows is told without the line of whose favour it ends in. */
const RUMOUR_DATED: Record<string, { begin?: string; lines?: { year: number; text: string }[]; end?: string }> = {
  'syria_egypt|-219': {
    begin: 'Word comes from Alexandria that King Ptolemy of Egypt is at war with the king of Syria for Coele-Syria. The Syrian took back Seleucia in Pieria last year, and Ptolemy\'s governor Theodotus has gone over to him with Tyre and Ptolemais.',
    end: 'At Raphia, at the edge of the desert before Egypt, King Ptolemy\'s phalanx has beaten the king of Syria, who has asked for peace and given back the towns of Coele-Syria he took',
  },
  'syria_egypt|-202': {
    begin: 'Word comes from Alexandria that the king of Syria has marched into Coele-Syria to take it from Egypt, whose king is a boy and whose ministers are fighting over him.',
  },
  'syria_parthia|-141': {
    begin: 'War beyond the frontier: a people of horsemen from beyond the Euphrates, whose name is hardly known in Rome, has come down out of Media against the Seleucid king Demetrius, to take the land between the rivers.',
    end: 'With King Demetrius a prisoner of the horsemen of the East, the Syrians have given up the fight for the land between the rivers',
  },
  'syria_parthia|-131': {
    begin: 'War beyond the frontier: King Antiochus of Syria has marched east to win back Babylon and free his brother Demetrius, with eighty thousand soldiers and three hundred thousand camp followers, most of them cooks, bakers and actors.',
    lines: [{ year: -130, text: 'From the East: King Antiochus of Syria has won three battles against the horsemen of the East and taken back Babylon, and the peoples of the East are coming over to him.' }],
    end: 'The horsemen of the East, whose king let the captive King Demetrius go home to make trouble behind his brother, keep the land between the rivers',
  },
  'pontus_pergamon|-183': {
    begin: 'War beyond the frontier: the king of Pontus, on the Black Sea, has seized the Greek city of Sinope for his capital and sent his army into Galatia and Paphlagonia. King Eumenes of Pergamon and his father-in-law, King Ariarathes of Cappadocia, are marching against him.',
  },
  'nabataea_judaea|-65': {
    begin: 'War beyond the frontier: an Arab king of the desert has marched on Judaea with fifty thousand men, to put Hyrcanus, who fled to him, on the throne in place of his brother Aristobulus. Aristobulus has been beaten and is shut up in the Temple at Jerusalem.',
  },
};
const rumourDated = (w: ForeignWar): (typeof RUMOUR_DATED)[string] | undefined => {
  const win = warWindow(RIV[w.id], w);
  return win ? RUMOUR_DATED[`${w.id}|${win.from}`] : undefined;
};
/** A war's opening as a rumour: the side Rome knows by its king, the other as a people heard of. */
function rumourBegin(s: GameState, w: ForeignWar, r: RivalryDef): string {
  const k = knownSide(s, w), u = other(w, k);
  return w.by === k ? `War beyond the frontier: ${whoHas(s, k)} marched on ${rumour(u)}, over ${r.over}.`
    : [`War beyond the frontier: ${rumour(u)} have crossed into ${name(k)}, over ${r.over}.`,
      `Traders bring word that ${who(s, k)} ${verb(s, k, 'is', 'are')} at war with ${rumour(u)}, over ${r.over}.`][Math.abs(s.year) % 2];
}
/** A year of a war as a rumour, to the side that won it. */
function rumourYear(s: GameState, w: ForeignWar, r: RivalryDef, winner: string): string {
  const k = knownSide(s, w), u = other(w, k), kp = people(k);
  const won = winner === k;
  return [
    `The war over ${r.over} goes on between ${kp} and ${rumour(u)}: this year ${won ? `${kp} have the better of it` : `it goes against ${kp}`}.`,
    `Word from ${name(k)}: another year of its war with ${rumour(u)}, and this one ${won ? `goes to ${kp}` : `goes against ${kp}`}.`,
    `Traders bring word of another year of war between ${kp} and ${rumour(u)}${won ? `, with ${kp} ahead` : `, and it has gone against ${kp}`}.`,
  ][Math.abs(s.year) % 3];
}

/** The wars a power is fighting with its neighbours now. */
export function warsOf(s: GameState, id: string): ForeignWar[] {
  return (s.foreignWars ?? []).filter((w) => w.by === id || w.on === id);
}

/** The side that is losing (none while the score is even). */
export function loserOf(w: ForeignWar): string | undefined {
  return w.score < 0 ? w.by : w.score > 0 ? w.on : undefined;
}

/** For the World tab: a war seen from one side ("At war with Bithynia since 90 BC, over …; Pontus marched first; the Pontic armies have the better of it"). */
/** A side of a kings' war as Rome can name it: itself once Rome knows it, else as rumour names it (R461). */
const peopleSeen = (s: GameState, id: string): string => (knownToRome(s, id) ? people(id) : rumour(id));
const nameSeen = (s: GameState, id: string): string => (knownToRome(s, id) ? name(id) : rumour(id));
export function foreignWarLine(s: GameState, w: ForeignWar, id: string): string {
  const r = RIV[w.id];
  const first = w.by === id ? 'they marched first' : `${peopleSeen(s, w.by)} marched first`;
  const lead = w.score === 0 ? 'neither side has the better of it yet' : `${peopleSeen(s, w.score > 0 ? w.by : w.on)} have the better of it`;
  return `At war with ${nameSeen(s, other(w, id))} since ${yearLabel(w.started)}, over ${r?.over ?? 'old quarrels'}: ${first}, and ${lead}${allyNote(s, w)}.`;
}

/** For the map: such a war in one line ("Pontus marched on Bithynia in 90 BC, over …; the men of Pontus have the better of it."),
 *  with a partner who fights beside a side when the state is given (", with the Armenians beside them"; engine/foreignBonds.ts). */
export function foreignWarSummary(w: ForeignWar, s?: GameState): string {
  const r = RIV[w.id];
  const ppl = (id: string) => (s ? peopleSeen(s, id) : people(id));
  const nm = (id: string) => (s ? nameSeen(s, id) : name(id));
  const lead = w.score === 0 ? 'neither side has the better of it yet' : `${ppl(w.score > 0 ? w.by : w.on)} have the better of it`;
  return `${cap(nm(w.by))} marched on ${nm(w.on)} in ${yearLabel(w.started)}, over ${r?.over ?? 'old quarrels'}; ${lead}${s ? allyNote(s, w) : ''}.`;
}

/** The chance the side that marched first wins a year's fighting, from the two powers' might, each with the share of
 *  might a partner fighting beside it adds (engine/foreignBonds.ts). */
export function yearOdds(s: GameState, w: ForeignWar): number {
  return clamp(0.5 + (might(s, w.by) + allyMight(s, w, w.by) - might(s, w.on) - allyMight(s, w, w.on)) / 120, 0.15, 0.85);
}

/** The chance an invader obeys Rome's order to withdraw: Rome's arms against his own, and how he stands to Rome. */
export function orderOdds(s: GameState, foe: string): number {
  const f = foreignView(s, foe);
  if (!f) return 0;
  return clamp(0.5 + (s.world.militaryStrength - 55) / 100 + (50 - f.might) / 100 + f.attitude / 200, 0.1, 0.85);
}

/** a friend of Rome who may beg its help: Rome's ally, client or friend, and well disposed */
function friendOfRome(s: GameState, id: string): boolean {
  const st = footingIn(def(id), s.year);
  return (st === 'ally' || st === 'client' || st === 'friend') && (foreignView(s, id)?.attitude ?? 0) >= 20;
}
/** a power Rome will not be asked to order about: its own ally or client */
function boundToRome(s: GameState, id: string): boolean {
  const st = footingIn(def(id), s.year);
  return st === 'ally' || st === 'client';
}

function regard(s: GameState, id: string, d: number): string {
  const f = foreignOf(s, id);
  f.you = clamp((f.you ?? 0) + d, -100, 100);
  return `the regard of ${poss(name(id))} court for you ${sg(d)}`;
}
function attitude(s: GameState, id: string, d: number): string {
  const f = foreignOf(s, id);
  f.attitude = clamp(f.attitude + d, -100, 100);
  return `${poss(name(id))} attitude to Rome ${sg(d)}`;
}
function hurt(s: GameState, id: string, d: number): void {
  const f = foreignOf(s, id);
  f.might = clamp(f.might - d, 0, 100);
}

function endWar(s: GameState, w: ForeignWar): void {
  s.foreignWars = (s.foreignWars ?? []).filter((x) => x !== w);
  clearAllies(s, w);
}

/** the flag that keeps the year a quarrel's war ended in a peace */
export const restKey = (id: string): string => `fwRest_${id}`;
/** A war ends in a peace (or a withdrawal Rome orders): its two powers rest from each other (see `resting`). */
function endInPeace(s: GameState, w: ForeignWar): void {
  endWar(s, w);
  s.flags[restKey(w.id)] = s.year;
}
const peaceWithin = (s: GameState, id: string): boolean => {
  const y = s.flags[restKey(id)];
  return y !== undefined && y <= s.year && yearsBetween(y, s.year) < REST_YEARS;
};
/** A quarrel's two powers (in either order) made peace over it, or over another quarrel between them, less than
 *  REST_YEARS ago: it does not flare, unless history steers a year of its battles to this one (data/rivalries.ts). */
export function resting(s: GameState, r: RivalryDef): boolean {
  if (r.steer?.some((x) => x.from <= s.year && s.year <= x.to)) return false;
  return RIVALRIES.some((q) => ((q.a === r.a && q.b === r.b) || (q.a === r.b && q.b === r.a)) && peaceWithin(s, q.id));
}

/** The side history gives a year's battles in this quarrel (data/rivalries.ts): a dated `steer`, or in the quarrel's
 *  last year its sourced `victor`. Undefined: the year is fought on might alone. */
export function historysSide(r: RivalryDef | undefined, year: number): string | undefined {
  if (!r) return undefined;
  const st = r.steer?.find((x) => x.from <= year && year <= x.to)?.side;
  return st ?? (year >= r.to ? r.victor : undefined);
}

/** A peace: to history's victor when the war's window (or its quarrel) has one and is over, else to the side that leads.
 *  History's own war ends in its own words (`end`): with its victor's favour after them, or, with none, as they stand. */
function makePeace(s: GameState, w: ForeignWar, victor?: string, end?: string): void {
  endInPeace(s, w);
  const r = RIV[w.id];
  const win = victor === w.by || victor === w.on ? victor : end ? undefined : w.score > 0 ? w.by : w.score < 0 ? w.on : undefined;
  // as a rumour (Round 461): the dated end in its rumour's words, or plain words naming the other side as a people heard of
  const k = knownSide(s, w), u = other(w, k), kp = people(k);
  const rumEnd = end ? rumourDated(w)?.end : undefined;
  if (!win) {
    tell(s, w, () => (end ? `${end}.` : `${cap(people(w.by))} and ${people(w.on)} make peace where they began, both the poorer for the war.`),
      () => (rumEnd ? `${rumEnd}.` : `${cap(kp)} and ${rumour(u)} make peace where they began, both the poorer for the war.`));
    return;
  }
  const lose = other(w, win);
  hurt(s, win, -SPOILS);
  hurt(s, lose, SPOILS);
  const tail = `the war over ${r.over} ends in ${poss(name(win))} favour.`;
  tell(s, w, () => (end ? `${end}: ${tail}`
    : win === w.by ? `${cap(people(lose))} buy peace from ${who(s, win)}: ${tail}`
    : `${cap(people(win))} drive the invaders out, and ${people(lose)} sue for peace: ${tail}`),
  () => (rumEnd ? (win === k ? `${rumEnd}: ${tail}` : `${rumEnd}.`)
    : win === k ? `${cap(rumour(u))} sue for peace with ${who(s, k)}: ${tail}`
    : `${cap(kp)} buy peace from ${rumour(u)}: the war over ${r.over} has gone against them.`));
}

/** a year's fighting in one war, and perhaps its peace: a year history gives to one side goes to it (the same lines
 *  tell it), and in its window's last year the war ends, in its sourced victor's favour if it has one. History's own
 *  war is fought to its end, with no early peace and no plea to Rome, told in its own line for a year that has one; one
 *  that ends in a month of its last year (`endMonth`) is fought that January and makes its peace in that month
 *  (datedEnds), and one that ends with Rome's first meeting (`endsWith`) makes the plain peace if the meeting has not
 *  ended it by then */
function fightYear(s: GameState, w: ForeignWar): void {
  const r = RIV[w.id];
  const win = warWindow(r, w);
  const dated = isDated(s, w);
  const end = endOf(r, win), victor = victorOf(r, win);
  // on history's rails a war with a known victor goes his way from its first year, and an early peace is his too
  const known = s.year >= end || fastiOnRails(s) ? victor : undefined;
  const fixed = historysSide(r, s.year) ?? known;
  const won = fixed === w.by || fixed === w.on ? fixed === w.by : chance(s, yearOdds(s, w));
  const winner = won ? w.by : w.on;
  const lose = other(w, winner);
  w.score += won ? 1 : -1;
  hurt(s, lose, LOSS);
  hurt(s, winner, COST);
  const own = dated?.lines?.find((x) => x.year === s.year)?.text;
  // a dated year's own line as a rumour, while Rome knows one side (Round 461)
  const rumOwn = dated ? rumourDated(w)?.lines?.find((x) => x.year === s.year)?.text : undefined;
  if (s.year >= end) {
    if (dated?.endMonth !== undefined) { if (own) tell(s, w, () => own, () => rumOwn ?? rumourYear(s, w, r, winner)); return; } // its last campaign is still to come
    makePeace(s, w, victor, dated && !dated.endsWith ? dated.end : undefined);
    return;
  }
  if (!dated) {
    const years = yearsBetween(w.started, s.year);
    if (years >= MAX_YEARS || might(s, lose) < 15 || chance(s, 0.3 + 0.15 * Math.abs(w.score))) { makePeace(s, w, known); return; }
  }
  tell(s, w, () => own ?? [
    `The war over ${r.over} goes on: this year ${people(winner)} have the better of it.`,
    `From the war between ${name(w.by)} and ${name(w.on)}: a hard year, and it ends with ${people(winner)} ahead.`,
    `Another year of war between ${people(w.by)} and ${people(w.on)}, and this one goes to ${people(winner)}.`,
  ][Math.abs(s.year) % 3], () => (own && rumOwn) || rumourYear(s, w, r, winner));
  if (dated) return; // history's envoys are told in their own lines and scenes (data/firstContact.ts, engine/legatiRegum.ts)
  // a friend of the Roman people who is losing to a power Rome is not bound to begs the Senate's help, once a war: only
  // in a war Rome knows both sides of, and that no dated line answers this year (Round 461)
  const loser = loserOf(w);
  if (!w.plea && loser && friendOfRome(s, loser) && !boundToRome(s, other(w, loser)) && heardOf(s, w) === 'both' && !answered(s, w)) w.plea = 'due';
}

/** A war whose answer a dated line gives (Round 461): history's own war (isDated), a dated line of the world's news that
 *  tells its battle this year (data/foreignNews.ts `war`), or Rome's first meeting with a power whose line sends Rome's
 *  envoys between the kings that year (data/firstContact.ts `answers`: the envoys of 200 BC between Antiochus and the
 *  boy king of Egypt). No plea about it is heard or answered beside that line: one embassy, one ending. Pure. */
export function answered(s: GameState, w: ForeignWar): boolean {
  if (isDated(s, w)) return true;
  if (FOREIGN_NEWS.some((n) => n.war === w.id && n.year === s.year)) return true;
  return Object.values(FIRST_CONTACT).some((c) => c.answers === w.id && c.year === s.year);
}

/** A war of a dated window's quarrel already being fought when the window opens, begun inside it (made by hand, or kept
 *  from an older save), is history's war from now on: it is not begun a second time. */
function adoptDated(s: GameState): void {
  for (const w of s.foreignWars ?? []) {
    const r = RIV[w.id];
    const win = warWindow(r, w);
    if (!r || !win?.dated || s.flags[datedKey(r, win)] !== undefined || s.year < win.from || s.year >= win.to) continue;
    s.flags[datedKey(r, win)] = w.started;
  }
}

/** History's own war (data/rivalries.ts `dated`) begins in its first January, or in the first January after it that it
 *  can, counted from its first year, once a game: whatever the dice, the rest after a peace, the number of wars or the
 *  other wars its powers fight; only a side that has fallen holds it back, and an older war of the same quarrel still
 *  being fought, which it waits for. A partner history puts beside a side (`ally`) fights there from the first. */
function startDated(s: GameState, r: RivalryDef, win: WarWindow): void {
  const key = datedKey(r, win);
  if (win.begin && !namesHold(s, win.begin)) return; // a war made by an order nobody gave here (Herod's on Malichus, 32 BC; R542)
  if (s.flags[key] !== undefined || s.year < win.from || s.year >= win.to || !stands(s, r.a) || !stands(s, r.b)) return;
  const wars = (s.foreignWars ??= []);
  if (wars.some((w) => w.id === r.id)) return;
  const first = win.by ?? r.attacker;
  const by = first === r.b ? r.b : r.a;
  const on = by === r.a ? r.b : r.a;
  s.flags[key] = win.from;
  wars.push({ id: r.id, by, on, started: win.from, score: 0 });
  // the partner beside a side, kept as engine/foreignBonds.ts keeps one that came in (sflags fbAlly_<quarrel>_<side>)
  if (win.ally && (win.ally.side === r.a || win.ally.side === r.b) && stands(s, win.ally.power)) s.sflags[`fbAlly_${r.id}_${win.ally.side}`] = `${win.ally.power}|${win.from}`;
  const w = wars[wars.length - 1];
  tell(s, w, () => win.begin ?? `War beyond the frontier: ${whoHas(s, by)} marched on ${name(on)}, over ${r.over}.`,
    () => RUMOUR_DATED[`${r.id}|${win.from}`]?.begin ?? rumourBegin(s, w, r));
}

/** History's own wars that end in a month of their last year: in `endMonth`, or in the month Rome's first meeting with a
 *  power that ended it is told (data/firstContact.ts; Scaurus orders Aretas away from Jerusalem, 65 BC), each in its own
 *  words. */
function datedEnds(s: GameState): void {
  for (const w of [...(s.foreignWars ?? [])]) {
    const win = isDated(s, w);
    if (!win) continue;
    const byMonth = win.endMonth !== undefined && s.year === win.to && s.month >= win.endMonth;
    const fc = win.endsWith ? FIRST_CONTACT[win.endsWith] : undefined;
    const byMeeting = !!fc && fc.year === s.year && s.flags[`fc_${win.endsWith}`] === s.year && chapterState(s, fc.after) === 'due';
    if (!byMonth && !byMeeting) continue;
    if (!stands(s, w.by) || !stands(s, w.on)) { endWar(s, w); continue; }
    makePeace(s, w, win.victor, win.end);
  }
}

/** quarrels that flare into war this year: history's own wars in their years, then the others, by chance, inside their
 *  windows of years (Round 452) */
function flare(s: GameState): void {
  for (const r of RIVALRIES) for (const win of r.windows) if (win.dated) startDated(s, r, win);
  const wars = (s.foreignWars ??= []);
  for (const r of RIVALRIES) {
    if (wars.length >= MAX_WARS) return;
    // only in a window history gives the quarrel's wars; a war that flared in its last year would first be fought after it is over
    const win = r.windows.find((x) => !x.dated && x.from <= s.year && s.year < x.to);
    if (!win || !stands(s, r.a) || !stands(s, r.b)) continue;
    // a power already at war with a neighbour (or fighting beside one) does not open a second war, nor one at war with Rome
    if (fighting(s, r.a) || fighting(s, r.b) || atWarWithRome(s, r.a) || atWarWithRome(s, r.b)) continue;
    // kin and sworn allies do not fall out while their bond holds (engine/foreignBonds.ts)
    if (bonded(s, r.a, r.b)) continue;
    // two powers that have just made peace rest from each other, unless history dates a year of this quarrel's battles now
    if (resting(s, r)) continue;
    // the side history names marches first, but a client king under a Roman governor opens no war of his own
    const named = win.by ?? r.attacker;
    const fixed = named === r.a || named === r.b ? named : undefined;
    if (fixed && clientOfRome(s, fixed)) continue;
    if (!chance(s, (win.chance ?? r.chance) * ruleScale(s, 'frontiers'))) continue;
    // otherwise the stronger usually marches first, or the other if the stronger is such a client
    const ma = might(s, r.a), mb = might(s, r.b);
    let by = fixed ?? (chance(s, ma >= mb ? 0.7 : 0.3) ? r.a : r.b);
    if (!fixed && clientOfRome(s, by)) by = by === r.a ? r.b : r.a;
    if (clientOfRome(s, by)) continue;
    const on = by === r.a ? r.b : r.a;
    const w: ForeignWar = { id: r.id, by, on, started: s.year, score: 0 };
    wars.push(w);
    const line = [
      `War beyond the frontier: ${whoHas(s, by)} marched on ${name(on)}, over ${r.over}.`,
      `${cap(people(by))} have crossed into ${name(on)}: the old quarrel over ${r.over} is open again.`,
      `Traders bring word that ${who(s, by)} is at war with ${who(s, on)}, over ${r.over}.`,
    ][(Math.abs(s.year) + wars.length) % 3];
    tell(s, w, () => (rulerNow(s, by) || !line.includes(' is at war') ? line : `Traders bring word that ${people(by)} are at war with ${who(s, on)}, over ${r.over}.`),
      () => rumourBegin(s, w, r));
  }
}

/** Rome's war comes first (Round 427): a power at war with Rome gives up its war with a neighbour the next January, as
 *  Mithridates fought his neighbours while at peace with Rome but not in the middle of Lucullus' war (Appian, Mithridatic
 *  Wars 10–17, 68–69). The war ends where it stands, with no spoils, and the two powers rest from each other as after
 *  any peace (REST_YEARS). Returns true when the war has ended. */
export function romeFirst(s: GameState, w: ForeignWar): boolean {
  const side = atWarWithRome(s, w.by) ? w.by : atWarWithRome(s, w.on) ? w.on : undefined;
  if (!side) return false;
  endInPeace(s, w);
  const foe = other(w, side);
  const line = (them: string) => `${cap(who(s, side))}, at war with Rome, ${verb(s, side, 'makes', 'make')} peace with ${them} to face the legions: the war over ${RIV[w.id]?.over ?? 'old quarrels'} ends where it stands.`;
  tell(s, w, () => line(people(foe)), () => line(knownToRome(s, foe) ? people(foe) : rumour(foe)));
  return true;
}

/** January: each war is fought for a year (a war whose side has fallen simply ends, one whose window is already over
 *  makes its peace unfought, and one whose side is at war with Rome is given up: romeFirst, though not history's own),
 *  then history's wars begin in their years and quiet quarrels may flare. */
function yearOfWars(s: GameState): void {
  adoptDated(s);
  for (const w of [...(s.foreignWars ?? [])]) {
    const r = RIV[w.id];
    if (!r || !stands(s, w.by) || !stands(s, w.on)) { endWar(s, w); continue; }
    const win = warWindow(r, w);
    const dated = isDated(s, w);
    if (s.year > endOf(r, win)) { makePeace(s, w, victorOf(r, win), dated && !dated.endsWith ? dated.end : undefined); continue; }
    if (!dated && romeFirst(s, w)) continue;
    recallAllies(s, w); // a partner beside a side goes home if Rome is at war with it (engine/foreignBonds.ts)
    // a partner of the losing side may come in beside it (engine/foreignBonds.ts), but not in its window's last year, nor
    // into history's own war, where history names the partners
    if (!dated && s.year < endOf(r, win)) joinWar(s, w);
    fightYear(s, w);
  }
  flare(s);
}

/** The Senate (or Caesar) answers a plea without you. */
function npcAnswer(s: GameState, w: ForeignWar, ally: string, foe: string): void {
  if (answered(s, w)) return; // a dated line gives this war its answer (Round 461)
  const senate = s.year < 14;
  const asks = senate ? `Envoys of ${who(s, ally)} beg the Senate's help against ${who(s, foe)}.` : `Envoys of ${who(s, ally)} come to Caesar for help against ${who(s, foe)}.`;
  if (!chance(s, NPC_SENDS)) {
    log(s, `${asks} ${senate ? 'The Senate thanks them and does nothing.' : 'Caesar hears them and does nothing.'}`, 'politics');
    return;
  }
  if (chance(s, orderOdds(s, foe))) {
    endInPeace(s, w);
    foreignOf(s, ally).attitude = clamp(foreignOf(s, ally).attitude + ORDER.allyAtt, -100, 100);
    log(s, `${asks} ${senate ? `Three envoys go to order ${who(s, foe)} out of ${name(ally)}` : `Caesar writes to ${who(s, foe)}`}, and ${he(s, foe)} ${verb(s, foe, 'obeys', 'obey')}: the war is over.`, 'politics');
  } else {
    foreignOf(s, foe).attitude = clamp(foreignOf(s, foe).attitude + ORDER.failFoeAtt, -100, 100);
    log(s, `${asks} ${senate ? `Three envoys go to order ${who(s, foe)} out of ${name(ally)}, and ${he(s, foe)} ${verb(s, foe, 'sends', 'send')} them home with an insult` : `Caesar writes to ${who(s, foe)}, and has no answer`}. ${cap(people(ally))} fight on alone.`, 'politics');
  }
}

/** a plea that is due: the envoys come to Rome some month of the year */
function hearPlea(s: GameState, w: ForeignWar): void {
  const ally = loserOf(w);
  if (!ally) { w.plea = undefined; return; } // the war has turned: they no longer need Rome
  // a dated line answers the war this year, or Rome no longer knows both sides: the plea is spent unheard (Round 461)
  if (answered(s, w) || heardOf(s, w) !== 'both') { w.plea = 'heard'; return; }
  const foe = other(w, ally);
  if (s.month < 10 && !chance(s, PLEA_CHANCE)) return;
  w.plea = 'heard';
  const pc = player(s);
  if (s.year < 14 && pc.senator && s.player.inRome && !pc.exiled && !s.pending.some((p) => p.eventId === 'fw_plea')) {
    const o = ((s.flags.fwPleaOpen ?? -1) + 1) % OPENINGS.length;
    s.flags.fwPleaOpen = o;
    s.pending.push({ eventId: 'fw_plea', ctx: { war: w.id, ally, foe, o } });
    return;
  }
  if (s.year >= 14 && pleaInCouncil(s, w, ally, foe)) return;
  npcAnswer(s, w, ally, foe);
}

/** Under the emperors the plea comes to Caesar, who heard the business of the empire with the friends he called to his
 *  council: Tiberius asked twenty of the leading men to advise him on public business (Suetonius, Tiberius 55), and
 *  Pliny sat three days on Trajan's council at Centumcellae (Pliny, Letters 6.31). A man Caesar would call to it now
 *  (engine/foreign.ts councilCaesar: a senator in Rome in Caesar's favour while Caesar is there, or a companion riding
 *  with him on a dated journey, R470) hears the plea in the council (scene fw_plea_caesar), at most once a year
 *  (flags.fwCaesarYear) and never beside another embassy in the council. Caesar answers as he leans (leanOf): one who
 *  leans to war writes to the invader, one who leans to peace writes to no one, whatever his friends say. R473. */
function pleaInCouncil(s: GameState, w: ForeignWar, ally: string, foe: string): boolean {
  if (s.flags.fwCaesarYear === s.year || s.pending.some((p) => p.eventId === 'fw_plea_caesar' || p.eventId === 'foreign_consilium')) return false;
  const pr = councilCaesar(s);
  if (!pr) return false;
  s.flags.fwCaesarYear = s.year;
  const c: C = { war: w.id, ally, foe, power: ally, pr: pr.id, lean: leanOf(pr) };
  if (onRoad(s)) c.where = roadWhere(s) ?? '';
  c.o = rollOpening(s, 'fconp', COUNCIL_OPEN, c);
  s.pending.push({ eventId: 'fw_plea_caesar', ctx: c });
  return true;
}

export function foreignWarsMonthly(s: GameState): void {
  if (s.gameOver) return;
  fidesRegumMonthly(s); // kings caught between Rome and its enemy choose, before their bonds and wars (engine/fidesRegum.ts)
  foreignBondsMonthly(s); // kin and allies beyond the frontier, before January's wars (engine/foreignBonds.ts)
  if (s.month === 0 && s.flags.fwYear !== s.year) { s.flags.fwYear = s.year; yearOfWars(s); }
  datedEnds(s); // history's wars that end in a month of their last year (Round 452)
  for (const w of [...(s.foreignWars ?? [])]) if (w.plea === 'due') hearPlea(s, w);
}

// —— the plea, heard in the Curia ——
type C = Record<string, string | number>;
const W = (s: GameState, c: C) => (s.foreignWars ?? []).find((w) => w.id === String(c.war));
const A = (c: C) => String(c.ally);
const F = (c: C) => String(c.foe);
const over = (c: C) => RIV[String(c.war)]?.over ?? 'old quarrels';

const OPENINGS = [
  (s: GameState, c: C) => `Envoys of ${who(s, A(c))} stand in the Curia in mourning clothes. ${cap(whoHas(s, F(c)))} marched on their country over ${over(c)}, and the year's battles have gone against them. ${cap(theirRuler(s, A(c)))}, they remind the Fathers, is a friend of the Roman people: will Rome order the invader out?`,
  (s: GameState, c: C) => `The consul brings envoys of ${name(A(c))} before the House. They lay ${theirRuler(s, A(c))}'s letter on the floor of the Curia and read it out: ${people(F(c))} have taken the towns, the treasury is empty, and there is no friend left in the world but the Roman people.`,
  (s: GameState, c: C) => `Old men with olive branches, the envoys of ${who(s, A(c))}, wait at the door of the Curia. ${cap(people(F(c)))} are in their country, fighting over ${over(c)}, and ${theirRuler(s, A(c))} asks the Senate to send envoys and order the invader home.`,
];

/** What binds you to either side: a letter from your guest-friend at the suppliants' court, a gift from the invader's
 *  (on Caesar's road it finds your lodging, not your house). Pure. */
function ties(s: GameState, c: C, road = false): string[] {
  const out: string[] = [];
  const friend = s.foreign?.[A(c)]?.friend;
  if (friend) out.push(`A letter from ${friend}, your guest-friend at their court, reached you a week ago: he begs you to speak for them.`);
  if ((s.foreign?.[F(c)]?.you ?? 0) >= 40) out.push(`${cap(who(s, F(c)))} ${verb(s, F(c), 'counts you a friend: a man of his', 'count you a friend: a man of theirs')} ${road ? 'found your lodging' : 'called at your house'} last night, and left a gift.`);
  return out;
}

const plea: EventDef = {
  id: 'fw_plea', image: '🏛',
  title: (_s, c) => `Envoys from ${name(A(c))}`,
  valid: (s, c) => { const w = W(s, c); return !!w && stands(s, A(c)) && stands(s, F(c)) && !answered(s, w); },
  text: (s, c) => [OPENINGS[Math.abs(Number(c.o) || 0) % OPENINGS.length](s, c), ...ties(s, c)].join('\n\n'),
  options: [
    {
      label: 'Move that envoys go and order the invader out.',
      labelFn: (s, c) => `Move that envoys go and order ${who(s, F(c))} out of ${name(A(c))}.`,
      hint: (s, c) => `${pct(orderOdds(s, F(c)))} that ${he(s, F(c))} ${verb(s, F(c), 'obeys', 'obey')} (Rome's arms against ${verb(s, F(c), 'his', 'theirs')}, and how ${he(s, F(c))} ${verb(s, F(c), 'stands', 'stand')} to Rome): the war ends; ${poss(name(A(c)))} attitude to Rome ${sg(ORDER.allyAtt)} and its court's regard for you ${sg(ORDER.allyRegard)}; ${poss(name(F(c)))} attitude ${sg(ORDER.foeAtt)} and its regard for you ${sg(ORDER.foeRegard)}; Dignitas ${sg(ORDER.dignitas)}. Otherwise ${he(s, F(c))} ${verb(s, F(c), 'sends', 'send')} the envoys home with an insult: ${poss(name(F(c)))} attitude ${sg(ORDER.failFoeAtt)} and its regard for you ${sg(ORDER.foeRegard)}; ${poss(name(A(c)))} regard for you ${sg(ORDER.failAllyRegard)}; Dignitas ${sg(ORDER.failDignitas)}.`,
      effect: (s, c) => {
        const w = W(s, c);
        if (!w) return 'The war is already over.';
        if (fx.roll(s, orderOdds(s, F(c)))) {
          endInPeace(s, w);
          return fx.join(`The House votes your motion. Three envoys go out with the Senate's decree, and ${who(s, F(c))} ${verb(s, F(c), 'reads it and goes', 'read it and go')} home: the war is over, and ${name(A(c))} owes it to you.`,
            attitude(s, A(c), ORDER.allyAtt), regard(s, A(c), ORDER.allyRegard), attitude(s, F(c), ORDER.foeAtt), regard(s, F(c), ORDER.foeRegard), fx.dignitas(s, ORDER.dignitas));
        }
        return fx.join(`The House votes your motion, and the envoys go. ${cap(who(s, F(c)))} ${verb(s, F(c), 'keeps them waiting a month, then sends', 'keep them waiting a month, then send')} them home with an insult for the Senate and a word for the man who moved the decree. The war goes on.`,
          attitude(s, F(c), ORDER.failFoeAtt), regard(s, F(c), ORDER.foeRegard), regard(s, A(c), ORDER.failAllyRegard), fx.dignitas(s, ORDER.failDignitas));
      },
    },
    {
      label: 'Speak against meddling in the quarrels of kings.',
      hint: (_s, c) => `The Senate does nothing and the war goes on: ${poss(name(A(c)))} attitude to Rome ${sg(REFUSE.allyAtt)} and its court's regard for you ${sg(REFUSE.allyRegard)}; ${poss(name(F(c)))} regard for you ${sg(REFUSE.foeRegard)}.`,
      effect: (s, c) => fx.join(`Rome has wars enough of its own, you tell the House, without taking up every king's quarrel. The envoys leave the Curia in silence.`,
        attitude(s, A(c), REFUSE.allyAtt), regard(s, A(c), REFUSE.allyRegard), regard(s, F(c), REFUSE.foeRegard)),
    },
    {
      label: 'Keep silent.',
      hint: (s, c) => `The Senate decides without you: ${pct(NPC_SENDS)} that it sends envoys, who are obeyed ${pct(orderOdds(s, F(c)))} of the time. Nothing changes for you.`,
      effect: (s, c) => {
        const w = W(s, c);
        if (!w) return 'The war is already over.';
        npcAnswer(s, w, A(c), F(c));
        return 'You say nothing. The House decides without you: the outcome is in the log.';
      },
    },
  ],
};

// —— the plea, heard in Caesar's council (from AD 14; R473) ——
// The council's openings and leans are engine/foreign.ts's (COUNCIL_OPEN, leanOf, COUNCIL): the plea is one more piece
// of business before the same friends. Rome's answer is Caesar's, as he leans; what you say moves only what Caesar and
// the two courts think of you.
const leanC = (c: C): Lean => (c.lean === 'war' ? 'war' : 'peace');
/** Caesar's opinion of your counsel: up when it goes his way, down when it goes against him (COUNCIL.agree). */
const agreeD = (c: C, way: Lean): number => (leanC(c) === way ? COUNCIL.agree : -COUNCIL.agree);
const PLEA_ASK = (s: GameState, c: C): string => `They have come as suppliants, in mourning. ${cap(whoHas(s, F(c)))} marched on their country over ${over(c)}, and the year's battles have gone against them. ${cap(theirRuler(s, A(c)))} is a friend of the Roman people, they say, and asks Caesar for one letter: that the invader go home.`;
const PLEA_LEAN: Record<Lean, string> = {
  war: 'Caesar likes to be feared beyond the frontier, and a king who disobeyed his letter would hand him a war he half wants: the friends who know him best expect it to be written tonight.',
  peace: "Caesar will not stake a legion on another king's quarrel, and the friends who know him best expect the envoys to go home with presents and kind words.",
};
/** Rome's answer, which every option shows: a Caesar who leans to war writes to the invader, who obeys at orderOdds
 *  (the war ends) or does not; one who leans to peace writes to no one, and the war goes on. Pure. */
function answerHint(s: GameState, c: C): string {
  if (leanC(c) === 'peace') return `Caesar leans to peace and will write to no one, whatever is said: the war goes on, and ${poss(name(A(c)))} attitude to Rome ${sg(REFUSE.allyAtt)}.`;
  return `Caesar leans to war and will write to ${who(s, F(c))}, whatever is said: ${pct(orderOdds(s, F(c)))} that ${he(s, F(c))} ${verb(s, F(c), 'obeys', 'obey')} and the war ends (${poss(name(A(c)))} attitude to Rome ${sg(ORDER.allyAtt)}, ${poss(name(F(c)))} ${sg(ORDER.foeAtt)}); otherwise ${poss(name(F(c)))} attitude ${sg(ORDER.failFoeAtt)}, and the war goes on.`;
}
function caesarAnswers(s: GameState, c: C): { text: string; obeyed: boolean } {
  const w = W(s, c);
  if (!w) return { text: 'The war is over before Caesar can answer it', obeyed: false };
  if (leanC(c) === 'peace') return { text: fx.join('Caesar sends the envoys home with presents and kind words, and writes to no one. The war goes on', attitude(s, A(c), REFUSE.allyAtt)), obeyed: false };
  if (fx.roll(s, orderOdds(s, F(c)))) {
    endInPeace(s, w);
    return { text: fx.join(`Caesar writes to ${who(s, F(c))} that night, and ${he(s, F(c))} ${verb(s, F(c), 'reads the letter and goes', 'read the letter and go')} home: the war is over`, attitude(s, A(c), ORDER.allyAtt), attitude(s, F(c), ORDER.foeAtt)), obeyed: true };
  }
  return { text: fx.join(`Caesar writes to ${who(s, F(c))}, and has no answer. ${cap(people(A(c)))} fight on alone`, attitude(s, F(c), ORDER.failFoeAtt)), obeyed: false };
}

const pleaCaesar: EventDef = {
  id: 'fw_plea_caesar', image: '🏛',
  title: (_s, c) => `Caesar's Council: A Plea from ${name(A(c))}`,
  valid: (s, c) => {
    const w = W(s, c);
    const pr = councilCaesar(s);
    // heard on the road or in the palace, as it was queued: the opening says which
    return !!w && stands(s, A(c)) && stands(s, F(c)) && !answered(s, w) && !!pr && pr.id === String(c.pr) && !!c.where === onRoad(s);
  },
  text: (s, c) => [`${openingText(COUNCIL_OPEN, s, c)}\n\n${PLEA_ASK(s, c)} ${PLEA_LEAN[leanC(c)]}`, ...ties(s, c, !!c.where)].join('\n\n'),
  options: [
    {
      label: 'Urge Caesar to order the invader out.',
      labelFn: (s, c) => `Urge Caesar to order ${who(s, F(c))} out of ${name(A(c))}.`,
      hint: (s, c) => `Caesar's opinion ${sg(agreeD(c, 'war'))} (${LEAN_SHORT[leanC(c)]}); ${poss(name(A(c)))} court's regard for you ${sg(ORDER.allyRegard)}, ${poss(name(F(c)))} ${sg(ORDER.foeRegard)}; Dignitas ${sg(ORDER.dignitas)} if ${he(s, F(c))} ${verb(s, F(c), 'obeys', 'obey')} Caesar's letter. ${answerHint(s, c)}`,
      effect: (s, c) => {
        const lead = leanC(c) === 'war' ? 'Caesar nods as you speak: it is the letter he meant to write' : 'Caesar hears you out with a face like a shut door';
        const a = caesarAnswers(s, c);
        return fx.join(lead, a.text, caesarOp(s, c, agreeD(c, 'war')), regard(s, A(c), ORDER.allyRegard), regard(s, F(c), ORDER.foeRegard), a.obeyed ? fx.dignitas(s, ORDER.dignitas) : '');
      },
    },
    {
      label: 'Counsel Caesar to keep out of the quarrels of kings.',
      hint: (s, c) => `Caesar's opinion ${sg(agreeD(c, 'peace'))} (${LEAN_SHORT[leanC(c)]}); ${poss(name(A(c)))} court's regard for you ${sg(REFUSE.allyRegard)}, ${poss(name(F(c)))} ${sg(REFUSE.foeRegard)}. ${answerHint(s, c)}`,
      effect: (s, c) => {
        const lead = `Rome has wars enough of its own, you say, without taking up every king's quarrel. ${leanC(c) === 'peace' ? 'Caesar nods: it is what he meant to say' : 'Caesar lets you finish, and does not look at you again'}`;
        const a = caesarAnswers(s, c);
        return fx.join(lead, a.text, caesarOp(s, c, agreeD(c, 'peace')), regard(s, A(c), REFUSE.allyRegard), regard(s, F(c), REFUSE.foeRegard));
      },
    },
    {
      label: 'Say what Caesar wants to hear, and no more.',
      hint: (s, c) => `Caesar's opinion ${sg(COUNCIL.echo)}, Dignitas ${sg(-COUNCIL.echoDig)}. ${answerHint(s, c)}`,
      effect: (s, c) => {
        const a = caesarAnswers(s, c);
        return fx.join("You wait to see which way Caesar's chin is pointing, and say the same thing more warmly. One of the old consulars coughs", a.text, caesarOp(s, c, COUNCIL.echo), fx.dignitas(s, -COUNCIL.echoDig));
      },
    },
    {
      label: 'Hold your tongue: let the others speak.',
      hint: (s, c) => `Nothing changes for you. ${answerHint(s, c)}`,
      effect: (s, c) => fx.join('You keep your counsel. Caesar answers the envoys without your voice', caesarAnswers(s, c).text),
    },
  ],
};

Object.assign(EVENTS, { fw_plea: plea, fw_plea_caesar: pleaCaesar });
