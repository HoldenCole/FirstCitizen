// The great wars of the age, in chapters (data/histwars.ts). They break out in their year and unfold chapter by
// chapter. A commander decides each chapter himself, with the odds shown. A soldier in the ranks lives it from the line.
// The war cannot be won before its last chapter.
//
// A great war breaks out in its year (Round 503; outbreak, startHistWars): a war the sources date breaks out in January
// of the year of its first chapter, as its battles keep their years (Round 481), with no dice: the Cimbri in 113 BC,
// Mithridates in 88, Spartacus in 73, Gaul in 58. One held back that January (a civil war at Rome, another great war in
// its province, its own `when`) breaks out in the first month it can, up to the end of its `to`. Before, each rolled its
// chance every January inside a window of years, and one that broke out late fought its past chapters at once: the
// Gallic War could begin in 56 BC with the Helvetii and the Sambre. Only two wars keep a roll, because the sources leave
// their year loose and their first chapter has none: Eunus' slave war in Sicily (Diodorus 34/35.2 tells the rising
// without a year; reckonings run from 139 to 135 BC) and Sertorius' war in Spain (Plutarch gives the white fawn no year,
// and his return from Africa is put in 81 or 80 BC: Sertorius 9–12).
//
// History holds unless he moves it (Round 481). A day the player has no hand in goes as history went (data/histwars.ts
// `history`): Cannae is lost and Zama won. A day he has a hand in (his place in that army, a king's counsel he gave) is
// rolled at odds anchored on history and moved by his part, told to him before it (handIn, npcChapterOdds). A war
// history won is not lost in the field nor ended on terms (engine/paxSenatus.ts endCome): it ends at its last battle won
// or by its date. A war the player does not command keeps each chapter's year (heldBy). What he changes the world keeps:
// sflags hwc_<war>_<chapter> says how the day went, hwy_ that he fought it himself (data/histwars.ts asHistory).
//
// A war ends by its date (Round 437): one that runs late is ended in October of its last year (data/peaces.ts
// WAR_ENDS) with its own last chapter, fought as history fought it, so that no life sees Spartacus in arms after the
// Silarus (Appian, Civil Wars 1.116–120). The chapters it skips stay unfought, and what waited on them never comes
// (beatDue below). A last battle that history lost (Carrhae, Abritus) ends its war with it, as its news says.
//
// A battle the sources date to its month keeps it (Round 451; data/histwars.ts `month`): Cannae is fought in August
// 216 BC and Carrhae in June 53 BC, whatever the gap since the last chapter or the dice, never earlier, and the war
// fights each chapter still before it in time, one a month, so that nothing it waits on is skipped (Tigranes is in his
// son-in-law's war after Cabira before Lucullus meets him at Tigranocerta). A war held back from its chapters (no
// chapter at all in a month after the last) still waits, and ends by its date as above.
//
// A war that history broke off with a peace is fought in two (Round 479; data/histwars.ts `truce`): Trajan's first
// Dacian war ends, won, at the peace of autumn 102 (truceMonthly), and the second breaks out in January 105 on the chapter
// after it (resumeWars). Between the two the war is off the map, and a dated item that waits on one of the second war's
// beats waits with it (beatDue).
import { holdOutcome } from './sceneDate';
import { awayFromWar } from './historyNames';
import { asSeated, lostChair } from './fastiPassed';
import type { Person, GameState, War } from './types';
import { EVENTS, type EventDef } from './events';
import { HANNIBAL_BEGINS, HIST_BY_ID, HIST_GENERALS, HIST_WARS, type HistChapter, type HistTruce, type HistWarDef, type WarBeat } from '../data/histwars';
import { END_MONTH, WAR_ENDS, type WarEnd } from '../data/peaces';
import { PROVINCES, isRomanIn, provinceNameIn } from '../data/world';
import { chance, clamp } from './rng';
import { edge, noteFight } from './manus'; // what fighting has taught him (R885)
import { addYears, applyWorldDeltas, log, newId, player, sgn, shortName, STAT_NAMES, yearLabel, yearsBetween, isPrinceps } from './util';
import { absMonth } from './courts';
import { governorOf } from './provstate';
import { endWar } from './military';
import { HIST_WAR_POWER } from './foreignState';
import { endure } from './paxSenatus';
import * as fx from './effects';
import { actsAsHistory, isFree } from './timeline';
import { handOver } from './provstate';
import { killPerson } from './family';
import { giveName, noEnlisting } from './soldierState';
import { adest } from './adest';
import { LIVED, NOT_FOUGHT, type Lived } from './lived';
import { staffBattle } from './provinces';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const CAMPAIGN_MONTHS = new Set([2, 3, 4, 5, 6, 7, 8, 9]);
/** What a lost war takes from the dignitas of the man who commanded it (military.ts endWar), for the hints. */
export const WAR_LOST_DIGNITAS = 30;

export function histWarOf(war: War): HistWarDef | undefined {
  return war.hist ? HIST_BY_ID[war.hist] : undefined;
}

export function currentChapter(war: War): HistChapter | undefined {
  return war.hist ? HIST_BY_ID[war.hist]?.chapters[war.chapter ?? 0] : undefined;
}

// ————— one clock: the dated items that tell a war's beats wait for them —————
// A great war can break out late (held back from its year, or rolled inside its window) and its chapters can run late,
// so a visit to Rome, a line of the world's news or a power's end that history dates by the war waits for the war in
// this game (Round 417): Decebalus' envoys before the Senate after the first war's last battle (Dio 68.9–10), "Dacia is
// a kingdom no longer" after Sarmizegetusa (Dio 68.14). The war's state is what this module keeps: sflags hw_<war> (the
// year it broke out, or 'missed'), hwc_<war>_<chapter> ('won' or 'lost'), and the War itself (war.hist) while it burns.

/** The chapter has been fought in this game, won or lost. */
export function chapterFought(s: GameState, warId: string, chapterId: string): boolean {
  return s.sflags[`hwc_${warId}_${chapterId}`] !== undefined;
}

/** A great war against the power (foreignState.ts HIST_WAR_POWER) burns now, its last chapter not yet won: the power is
 *  not yet gone (engine/foreign.ts foreignYearly), whatever the calendar says. */
export function warOpen(s: GameState, powerId: string): boolean {
  return s.world.wars.some((w) => !!w.hist && HIST_WAR_POWER[w.hist] === powerId);
}

/** Where a dated item that tells a war's beat stands in this game: 'wait' while the war burns and the beat has not come
 *  (its chapter not yet fought; the last chapter not yet won, for a lost assault is fought again), or while the war is
 *  broken off by its peace and has yet to break out again (truceHolds); 'never' once the war has ended without it (lost,
 *  or given up for terms), so the item's premise is gone; else 'due': the beat has come, or the war never broke out (it
 *  missed its window, or the game began after it) and the item keeps its own date. */
export function beatDue(s: GameState, beat: WarBeat | undefined): 'due' | 'wait' | 'never' {
  if (!beat) return 'due';
  const ch = HIST_BY_ID[beat.war]?.chapters.find((c) => c.id === beat.chapter);
  const began = s.sflags[`hw_${beat.war}`];
  if (!ch || began === undefined || began === 'missed') return 'due';
  if (ch.final ? s.sflags[`hwc_${beat.war}_${ch.id}`] === 'won' : chapterFought(s, beat.war, ch.id)) return 'due';
  if (s.world.wars.some((w) => w.hist === beat.war)) return 'wait';
  return truceHolds(s, beat.war) ? 'wait' : 'never';
}

/** The war has stopped for its peace (data/histwars.ts `truce`) and not yet broken out again: sflags hwt_<war> holds the
 *  year of the peace, hwr_<war> the year the war broke out again ('missed' if its years ran out first). */
export function truceHolds(s: GameState, warId: string): boolean {
  return !!HIST_BY_ID[warId]?.truce && s.sflags[`hwt_${warId}`] !== undefined && s.sflags[`hwr_${warId}`] === undefined;
}
/** The years a great war broken off by its peace was at peace in this game (R494): from the year of the peace to the year
 *  before it broke out again, or with no end while it has not; undefined for a war that made no such peace. The map of a
 *  life (ui/map.tsx asOf) draws no war in them, as Dacia was at peace with Rome from autumn 102 to January 105. */
export function truceYears(s: GameState, warId: string): [number, number] | undefined {
  const made = s.sflags[`hwt_${warId}`];
  if (!HIST_BY_ID[warId]?.truce || made === undefined) return undefined;
  const again = Number(s.sflags[`hwr_${warId}`]);
  return [Number(made), Number.isFinite(again) ? addYears(again, -1) : Infinity];
}
/** When a war began, as its card says it: its year, or for a great war that broke out again after its peace, the year it
 *  broke out again, with the first war's years: "AD 105, after the first war of AD 101–102" (R494). Before, the second
 *  Dacian war's card said it began in AD 101, the year its chapters are still counted from (chapterDue). */
export function warBegan(s: GameState, war: War): string {
  const gap = war.hist ? truceYears(s, war.hist) : undefined;
  if (!gap || !Number.isFinite(gap[1])) return yearLabel(war.startedYear);
  const a = war.startedYear, b = gap[0];
  const first = a === b ? yearLabel(a) : a < 0 && b < 0 ? `${-a}–${-b} BC` : a > 0 ? `AD ${a}–${b}` : `${yearLabel(a)}–${yearLabel(b)}`;
  return `${yearLabel(addYears(gap[1], 1))}, after the first war of ${first}`;
}

/** When a dated great war breaks out (Round 503): January of `from`, the year the sources give it (its first chapter's
 *  year; Numantia's 140 BC, the year the game's own 140 BC start finds it burning), or its first chapter's month where
 *  that chapter is dated to the same year (the Trebia, December 218 BC, and Hannibal's war burns from the 218 BC
 *  start), unless the war names its own month (`breaks`: the Goths cross the Danube in January 250, and Beroe is
 *  fought in July; Round 509). Undefined for a war whose year the sources leave loose (chance below 1): it keeps its
 *  roll. */
export function outbreak(def: HistWarDef): { year: number; month: number } | undefined {
  if (def.chance < 1) return undefined;
  const first = def.chapters[0];
  return { year: def.from, month: def.breaks ?? (first?.year === def.from ? first.month ?? 0 : 0) };
}

/** A historical war breaks out; a generic war in the same province becomes it. A dated war (outbreak) breaks out in its
 *  year, with no dice, checked every month so that one held back in January (a civil war at Rome, another great war in
 *  its province, its own `when`) breaks out in the first month it can, up to the end of `to`. A war whose year the
 *  sources leave loose is rolled for each January inside its window, the last year certain (`january`). */
function startHistWars(s: GameState, january: boolean): void {
  if (s.era === 'civil_war') return;
  for (const def of HIST_WARS) {
    const key = `hw_${def.id}`;
    if (s.sflags[key]) continue;
    const dated = outbreak(def);
    if (!dated && !january) continue;
    if (s.year > def.to) { s.sflags[key] = 'missed'; continue; }
    if (dated ? absMonth(s) < dated.year * 12 + dated.month : s.year < def.from) continue;
    if (PROVINCES[def.province] && !isRomanIn(PROVINCES[def.province], s.year) && s.year < (PROVINCES[def.province].armies ?? 9999)) continue;
    // a dated war held back by its `when` tries again next month, and is missed only once `to` has passed (above)
    if (def.when && !def.when(s)) { if (!dated && s.year >= def.to) s.sflags[key] = 'missed'; continue; }
    if (!dated) {
      const first = def.chapters[0]?.year;
      if (first !== undefined && s.year < first) continue; // a war does not break out before its first battle's year
      if (s.year < def.to && !chance(s, def.chance)) continue;
    }
    let war = s.world.wars.find((w) => w.province === def.province);
    if (war && war.hist) continue; // another great war already burns there; try again (next month, or next January)
    if (war) {
      war.name = def.name;
      war.enemyStrength = Math.max(war.enemyStrength, def.strength);
      war.severity = Math.max(war.severity, def.severity);
    } else {
      war = { id: newId(s, 'w'), name: def.name, province: def.province, enemyStrength: def.strength, startedYear: s.year, progress: 0, severity: def.severity };
      s.world.wars.push(war);
    }
    war.hist = def.id;
    war.chapter = 0;
    war.startedYear = s.year;
    s.sflags[key] = String(s.year);
    log(s, def.id === 'hannibal' ? HANNIBAL_BEGINS : `WAR: ${def.title} begins${/ in /.test(def.title) ? '' : ` in ${provinceNameIn(def.province, s.year)}`}.`, 'war');
    s.pending.push({ eventId: 'hw_begins', ctx: { hw: def.id } });
  }
}

/** A great war broken off by its peace breaks out again in January of its year (data/histwars.ts `truce`), on the chapter
 *  after the peace, its chapters still counted from the year the first war broke out (chapterDue). A generic war in the
 *  same province becomes it, as in startHistWars, and a governor there with no war of his own is given it to fight. */
function resumeWars(s: GameState): void {
  if (s.era === 'civil_war') return;
  for (const def of HIST_WARS) {
    const t = def.truce;
    if (!t || s.year < t.again || !truceHolds(s, def.id)) continue;
    const lastYear = def.chapters[def.chapters.length - 1]?.year;
    if (lastYear !== undefined && s.year > lastYear) { s.sflags[`hwr_${def.id}`] = 'missed'; continue; } // its years are gone
    if ((PROVINCES[def.province] && !isRomanIn(PROVINCES[def.province], s.year)) || (def.when && !def.when(s))) continue;
    let war = s.world.wars.find((w) => w.province === def.province);
    if (war && war.hist) continue; // another great war burns there; try again next January
    if (war) {
      war.name = def.name;
      war.enemyStrength = Math.max(war.enemyStrength, def.strength);
      war.severity = Math.max(war.severity, def.severity);
    } else {
      war = { id: newId(s, 'w'), name: def.name, province: def.province, enemyStrength: def.strength, startedYear: s.year, progress: 0, severity: def.severity };
      s.world.wars.push(war);
    }
    war.hist = def.id;
    war.chapter = def.chapters.findIndex((c) => c.id === t.after) + 1;
    war.startedYear = Number(s.sflags[`hw_${def.id}`]) || s.year;
    s.sflags[`hwr_${def.id}`] = String(s.year);
    const cmd = s.player.command;
    if (cmd && cmd.province === def.province && !cmd.war && cmd.legions) cmd.war = war.id;
    log(s, `WAR: ${t.title} begins in ${provinceNameIn(def.province, s.year)}.`, 'war');
    s.pending.push({ eventId: 'hw_begins', ctx: { hw: def.id, again: 1 } });
  }
}

/** Where the player stands in the army of a war he does not command: its ranks, or its general's staff (a staff post,
 *  a military tribune's year among them, or a post of Caesar's in its province). Only the service he holds now: a
 *  tribune's year long past puts no proconsul in a later rout (R480). Read by the rout of a lost chapter
 *  (engine/captivitas.ts). */
export function routSeat(s: GameState, war: War): 'ranks' | 'staff' | undefined {
  const pc = player(s);
  if (!pc?.alive || pc.exiled || s.player.command?.war === war.id) return undefined;
  if (s.player.soldier?.province === war.province) return 'ranks';
  if (s.player.staffPost?.province === war.province || s.player.post?.province === war.province) return 'staff';
  return undefined;
}

/** What a friendly king's counsel, taken before it, did to Rome's odds in a chapter (engine/regesComites.ts): a flag per
 *  war and chapter, −0.3…0.3, kept for the game. */
export const counselKey = (hw: string, ch: string): string => `rcs_${hw}_${ch}`;
export const counselShift = (s: GameState, hw: string | undefined, ch: string): number => (hw ? s.flags[counselKey(hw, ch)] ?? 0 : 0);

// ————— his hand in a day he does not command (Round 481) —————
// A battle of a dated great war that the player has no hand in goes as history went (data/histwars.ts `history`):
// Cannae is lost and Zama won in every game where he is not there. Where he is there (in that army's ranks, at the head
// of a century in them, or on its general's staff) or has given a king's counsel for the day (engine/regesComites.ts),
// the day is rolled at odds anchored on history and moved by his part, and he is told them before the battle (handLine;
// a soldier's own scene says them too: engine/soldier.ts). His own command is his own scene, at his own odds.

/** The odds of a day he has a hand in. History's way at 85%: a battle history won was rarely a sure thing (Zama hung
 *  until Masinissa's horse came back on Hannibal's rear: Polybius 15.14; Alesia on its last day: Caesar, Gallic War
 *  7.85–88), so six days in seven go as history went and one in seven turns, whether the man who is there wanted it to
 *  or not; a disaster history dealt (Cannae) is Rome's at 15%. His part then moves Rome's odds: a man in the line a
 *  little, a centurion more, a man of the general's staff more again; a king's counsel by its own shift (at most 30
 *  points either way); Rome's military strength by a point for every 3 above or below 55, at most 5 either way, so that
 *  no weakness of the Republic turns a day history won into a coin flip. */
export const HAND = {
  history: 0.85,
  ranks: 0.03,
  centurion: 0.05,
  staff: 0.08,
  /** military strength moves the odds by (strength − 55) ÷ this, at most `militaryCap` either way */
  military: 300,
  militaryCap: 0.05,
  floor: 0.05,
  ceiling: 0.95,
} as const;

export type HandSeat = 'ranks' | 'centurion' | 'staff';
/** His hand in a day: his place in that army, if he has one there, and a king's counsel he gave for it (0 if none). */
export interface Hand { seat?: HandSeat; counsel: number }

/** The player's hand in a chapter an NPC general leads: his place in that army (routSeat: its ranks, a centurion's post
 *  in them, or its general's staff; at Cannae a place among the young officers who rode out with the eight legions,
 *  engine/arcCannae.ts; at Zama the line of the legions of Cannae that crossed to Africa, engine/cannenses.ts), and a
 *  king's counsel he gave for the day (counselShift). Undefined: he has no hand in it, and it goes as history went.
 *  Read-only. */
const NO_FIELD = new Set(['social.asculum']); // Romans killed in a theatre and in their houses (Appian, Civil Wars 1.38): there was no line to stand in
export function handIn(s: GameState, war: War, ch: HistChapter): Hand | undefined {
  if (NO_FIELD.has(`${war.hist}.${ch.id}`)) return undefined;
  const counsel = counselShift(s, war.hist, ch.id);
  const pc = player(s);
  const line: HandSeat = (s.player.soldier?.rank ?? 0) >= 3 ? 'centurion' : 'ranks';
  const r = routSeat(s, war);
  let seat: HandSeat | undefined = r === 'staff' ? 'staff' : r === 'ranks' ? line : undefined;
  if (!seat && war.hist === 'hannibal' && pc?.alive && !pc.exiled && s.player.command?.war !== war.id) {
    if (ch.id === 'cannae' && s.flags.cannaeArmy === 1) seat = 'staff';
    else if (ch.id === 'zama' && s.flags.cannAfrica && s.player.soldier?.province === 'africa') seat = line;
  }
  return seat || counsel ? { seat, counsel } : undefined;
}

const SEAT_PART: Record<HandSeat, string> = { ranks: 'your place in the line', centurion: 'your century in the line', staff: 'your place on the general\'s staff' };

/** What moves Rome's odds in a day he has a hand in, each with its share, for the odds and for the line that tells them. */
export function oddsParts(s: GameState, hand: Hand | undefined): [string, number][] {
  const out: [string, number][] = [];
  if (hand?.seat) out.push([SEAT_PART[hand.seat], HAND[hand.seat]]);
  if (hand?.counsel) out.push(['a king\'s counsel', hand.counsel]);
  const mil = clamp((s.world.militaryStrength - 55) / HAND.military, -HAND.militaryCap, HAND.militaryCap);
  if (Math.round(mil * 100) !== 0) out.push(['Rome\'s military strength', mil]);
  return out;
}
/** The parts in words: "your place in the line +3%, Rome's military strength −5%". */
export const oddsWhy = (parts: [string, number][]): string =>
  parts.map(([what, d]) => `${what} ${d >= 0 ? '+' : '−'}${Math.abs(Math.round(d * 100))}%`).join(', ');

/** Rome's odds in a chapter an NPC general leads and the player has a hand in (Round 481): history's way at HAND.history
 *  (a day history won at 85% for Rome, a day it lost at 15%), moved by his part (oddsParts). With no hand there is no
 *  roll: the day goes as history went (fight). */
export function npcChapterOdds(s: GameState, war: War, ch: HistChapter, hand: Hand | undefined = handIn(s, war, ch)): number {
  const base = ch.history === 'won' ? HAND.history : 1 - HAND.history;
  return clamp(base + oddsParts(s, hand).reduce((a, [, d]) => a + d, 0), HAND.floor, HAND.ceiling);
}

/** A general's name as the despatch has it ("the consul Junius") is this man's: his nomen, and his cognomen if he has one. */
const namesMan = (general: string, p: Person): boolean => general.includes(p.nomen) && (!p.cognomen || general.includes(p.cognomen.split(' ')[0]));
/** The line before the battle, for a man who has a hand in it: where he stands, and Rome's odds with what moves them. */
function handLine(ch: HistChapter, general: string, hand: Hand, p: number, why: string, chief?: string, same = false): string {
  // the general may be two consuls (the Metaurus): no possessive, no verb that must agree with him
  // named alone at the head of his own news, he is "The consul Rutilius Lupus"; here he stands inside a sentence
  general = general.replace(/^The /, 'the ');
  const where = hand.seat === 'staff' ? (chief && !same && !general.includes(chief) ? `you are there on the staff of ${chief}, who has joined ${general}` : `you are on the staff of ${general}`)
    : hand.seat === 'centurion' ? `you lead a century in the army of ${general}`
      : hand.seat === 'ranks' ? `you stand in the line under ${general}`
        : 'the army fights it on the counsel you weighed';
  return `${ch.title}. ${where.charAt(0).toUpperCase()}${where.slice(1)}. Rome's odds: ${pct(p)}${why ? ` (${why})` : ''}.`;
}

/** The chapter as this game fights it next (R524, consultant review 38 L9): a last battle in the field that history won,
 *  lost here (sflags hwc 'lost'), comes again under its `again` name, place and choices; once that second battle has been
 *  fought (sflags hwa_<war>_<chapter>), the day keeps that name. Zama is fought once. */
export function asFought(s: GameState, warId: string | undefined, ch: HistChapter): HistChapter {
  if (!ch.again || !warId) return ch;
  const k = `${warId}_${ch.id}`;
  return s.sflags[`hwc_${k}`] === 'lost' || s.sflags[`hwa_${k}`] ? againOf(ch) : ch;
}
const againOf = (ch: HistChapter): HistChapter => (ch.again ? { ...ch, ...ch.again, choices: ch.again.choices ?? ch.choices } : ch);
/** The name the day went by as it was last fought in this game: the second battle's, if it came to one (R524). */
export function dayName(s: GameState, warId: string, chId: string): string {
  const ch = HIST_BY_ID[warId]?.chapters.find((c) => c.id === chId);
  if (!ch) return chId;
  return ch.again && s.sflags[`hwa_${warId}_${chId}`] ? ch.again.title : ch.title;
}

/** History lost this war's last battle (data/peaces.ts WAR_ENDS): Carrhae, Abritus. */
const lostInHistory = (warId: string | undefined): boolean => !!warId && WAR_ENDS[warId]?.won === false;

/** The war has run past its date: October of its last year (data/peaces.ts WAR_ENDS), or any month after. */
function overdue(s: GameState, war: War): WarEnd | undefined {
  const end = war.hist ? WAR_ENDS[war.hist] : undefined;
  return end && (s.year > end.by || (s.year === end.by && s.month >= END_MONTH)) ? end : undefined;
}

/** Sulla cannot finish a war in Italy while he fights Mithridates in Greece (engine/sullaAway.ts). */
const elsewhere = awayFromWar;

/** The man who leads a chapter without you: the man history gave the battle, if he is alive and in the game; otherwise
 *  the chapter's own general, or whoever governs the province. */
const histGeneral = (s: GameState, def: HistWarDef, ch: HistChapter): Person | undefined =>
  (HIST_GENERALS[`${def.id}.${ch.id}`] ?? []).map((k) => Object.values(s.people).find((p) => p.alive && p.hist === k && !elsewhere(s, def.id, p) && !lostChair(s, p.id, s.year))).find(Boolean); // nor a man passed over for that year's consulship
function npcGeneral(s: GameState, war: War, def: HistWarDef, ch: HistChapter): string {
  const hg = histGeneral(s, def, ch);
  const gov = governorOf(s, war.province);
  // the man history gave the day is in arms at home, or rules: the governor leads it, and not a man who is not there (R542)
  const gone = (HIST_GENERALS[`${def.id}.${ch.id}`] ?? []).some((k) => Object.values(s.people).some((p) => p.alive && p.hist === k && elsewhere(s, def.id, p)));
  return hg ? shortName(hg) : (gone || !ch.npcGeneral ? undefined : asSeated(s, ch.npcGeneral, true)) ?? (gov ? shortName(gov) : 'the consul');
}

/** Apply a chapter's outcome to the war and the Republic, and move the story on. Returns the news. */
export function applyChapter(s: GameState, war: War, chapter: HistChapter, good: boolean, general: string, npc = false): string {
  // a last battle lost once is fought again under the second battle's name (asFought), read before the flags move
  const ch = asFought(s, war.hist, chapter);
  if (ch !== chapter && war.hist) s.sflags[`hwa_${war.hist}_${ch.id}`] = '1';
  // an NPC-led chapter with a known history tells it with history's names, not the governor's
  // ...while the man history gave the day is alive and free to have fought it, where the game has him (R526: no "Jerusalem
  // falls to Titus" in a game where Titus is dead; engine/timeline.ts actsAsHistory)
  const histMen = war.hist ? HIST_GENERALS[`${war.hist}.${chapter.id}`] ?? [] : [];
  const histHolds = histMen.every((k) => actsAsHistory(s, k) && !Object.values(s.people).some((p) => p.alive && p.hist === k && elsewhere(s, war.hist, p))) || histMen.some((k) => isFree(s, k) && !Object.values(s.people).some((p) => p.alive && p.hist === k && elsewhere(s, war.hist, p)));
  const src = npc && ch.npcNews && histHolds ? ch.npcNews : ch.news;
  const told = asSeated(s, good ? src[0] : src[1], true).replace(/\{gov\}/g, general);
  const news = isPrinceps(s) ? yourWords(told, !npc) : told;
  war.chapterAt = absMonth(s);
  // the consul who swore the treaty is handed over naked at Numantia's gate: he leads no army next year (provstate.ts)
  if (npc && !good && war.hist === 'numantia' && ch.id === 'treaty') {
    const m = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.nomen === 'Hostilius' && p.cognomen === 'Mancinus' && p.offices.some((o) => o.office === 'consul' && o.year === s.year));
    if (m) { handOver(s, m.id); for (const w of s.world.wars) if (w.commanderId === m.id) w.commanderId = undefined; }
  }
  if (war.hist) {
    s.sflags[`hwc_${war.hist}_${ch.id}`] = good ? 'won' : 'lost';
    // you fought it: a man history has leading it was not there. Fought again by an NPC general (a last assault you lost,
    // won after you), the day is his (Round 481: the man who beat Hannibal at Zama is the man who won it last)
    if (!npc) s.sflags[`hwy_${war.hist}_${ch.id}`] = '1';
    else delete s.sflags[`hwy_${war.hist}_${ch.id}`];
    // and which man of the house it was, for the lines that name him once play has passed to his heir (Round 495)
    if (!npc) s.sflags[`hwp_${war.hist}_${ch.id}`] = s.playerId;
    else delete s.sflags[`hwp_${war.hist}_${ch.id}`];
    s.flags[`hwm_${war.hist}`] = absMonth(s); // the month the war last told a day: one a month (histWarsMonthly)
  }
  const deltas = ch.world?.[good ? 0 : 1];
  if (deltas) applyWorldDeltas(s, deltas);
  const slain = good && ch.kills ? Object.values(s.people).find((p) => p.alive && p.hist === ch.kills && p.id !== s.playerId) : undefined;
  if (slain) { const lines = s.log.length; killPerson(s, slain, '', true); s.log.splice(lines); } // the news of the day tells it
  log(s, `${ch.title}: ${news}`, good ? 'war' : 'bad');
  if (ch.final && good) {
    war.chapter = (war.chapter ?? 0) + 1;
    endWar(s, war, true);
    return news;
  }
  war.progress = clamp(war.progress + ch.swing[good ? 0 : 1], -100, 90);
  endure(s, war); // not lost before its last battle or its year (engine/paxSenatus.ts, R459)
  if (!ch.final) war.chapter = (war.chapter ?? 0) + 1;
  // a last battle that history lost is not fought again: its news has ended the war (Plutarch, Crassus 31; Zosimus 1.24)
  if (war.progress <= -100 || (ch.final && lostInHistory(war.hist))) endWar(s, war, false);
  return news;
}

/** A war that has run past its date (data/peaces.ts WAR_ENDS) ends with its last chapter, fought as history fought it:
 *  by the man history gave it, or by you if it is your war. The chapters between stay unfought. */
function endByDate(s: GameState, war: War, def: HistWarDef, end: WarEnd, mine: boolean): void {
  const i = def.chapters.length - 1;
  const fin = def.chapters[i];
  war.chapter = i;
  const again = asFought(s, def.id, fin) !== fin ? 1 : 0;
  const led = ledBy(s, war, def, fin); // read before the day, which may kill him
  const own = mine || again || end.won !== (fin.history === 'won') ? undefined : LIVED[`${def.id}.${fin.id}`];
  const lived = !!own?.who(s);
  applyChapter(s, war, fin, end.won, mine ? shortName(player(s)) : npcGeneral(s, war, def, fin), !mine);
  if (s.world.wars.includes(war)) endWar(s, war, end.won); // a war whose last chapter is not marked final still ends
  const sol = s.player.soldier;
  if (!mine && sol && sol.province === war.province) {
    s.pending.push({ eventId: 'soldier_fight', at: [s.year, s.month], ctx: { war: war.id, hw: def.id, ch: fin.id, good: end.won ? 1 : 0, ...led, ...(again ? { again } : {}) } });
    holdDay(s, asFought(s, def.id, fin).title, war.name);
  } else if (!mine && !(lived && ownScenes(s, own!, fin.title, war, end.won))) staffDayOf(s, war, def, fin, asFought(s, def.id, fin).title, end.won, !lived);
}

/** The day a scene shows and the man who held the command on it, for the soldier who fought there (stageField.ts generalOf). */
type Led = { day: number; gen: string; genId?: string };
function ledBy(s: GameState, war: War, def: HistWarDef, ch: HistChapter): Led {
  const leader = histGeneral(s, def, ch) ?? (ch.npcGeneral ? undefined : governorOf(s, war.province));
  return { day: absMonth(s), gen: npcGeneral(s, war, def, ch), ...(leader ? { genId: leader.id } : {}) };
}
const plain = (t: string): string => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** What the month's log says of a day he stood in, the war's end it brought included, waits until he has fought it (R542:
 *  a war was read of as won, and its battle fought the month after). */
function holdDay(s: GameState, title: string, war: string, peace?: string, scene = 'soldier_fight'): void {
  const ends = `The war against ${plain(war)} |DISASTER: Roman arms are defeated by ${plain(war)} `;
  holdOutcome(s, [s.year, s.month], scene, new RegExp(`^(${plain(title)}: |${ends}${peace ? `|PEACE: ${plain(peace)}` : ''})`));
}

/** The scenes a day has of its own (engine/lived.ts), and its result behind the last of them (R610). */
function ownScenes(s: GameState, own: Lived, title: string, war: War, good: boolean, odds?: string): boolean {
  const ids = own.scenes?.(s, good) ?? [];
  for (const eventId of ids) s.pending.push({ eventId, at: [s.year, s.month], ctx: { man: s.playerId, ...(odds ? { odds } : {}) } });
  if (ids.length) { s.flags.staffBattleYear = s.year; holdDay(s, title, war.name, undefined, ids[ids.length - 1]); }
  return ids.length > 0;
}
/** The officer's battle of this year is this one, in its own month (R610): before, he read of it in June and fought it in the autumn. */
function staffDayOf(s: GameState, war: War, def: HistWarDef, ch: HistChapter, title: string, good: boolean, scene: boolean): void {
  const sp = s.player.staffPost;
  if (!sp || sp.province !== war.province || sp.role === 'quaestor' || NOT_FOUGHT.has(`${def.id}.${ch.id}`)) return;
  s.flags.staffBattleYear = s.year;
  if (!scene) return;
  staffBattle(s, war, { fought: 1, wn: war.name, hw: def.id, ch: ch.id, good: good ? 1 : 0, walls: ch.wall ? 1 : 0 }, [s.year, s.month]);
  holdDay(s, title, war.name, undefined, 'staff_battle');
}

/** The war's peace has come (data/histwars.ts `truce`): its month or any after it, before the January the war breaks out
 *  again, and not yet made in this game. */
function truceDue(s: GameState, def: HistWarDef): HistTruce | undefined {
  const t = def.truce;
  if (!t || s.sflags[`hwt_${def.id}`] !== undefined || s.year >= t.again) return undefined;
  return s.year > t.year || (s.year === t.year && s.month >= t.month) ? t : undefined;
}

/** The first war ends with its peace, won (Round 479): a chapter up to the peace still waiting is fought now, as history
 *  fought it, by the man history gave it or by you if it is your war; then the war is over (military.ts endWar) and the
 *  peace is told. The second war comes in January of `again` (resumeWars). */
function truceMonthly(s: GameState, war: War, def: HistWarDef, t: HistTruce, mine: boolean): void {
  const k = def.chapters.findIndex((c) => c.id === t.after);
  let last: HistChapter | undefined, led: Led | undefined;
  while (s.world.wars.includes(war) && (war.chapter ?? 0) <= k) {
    last = def.chapters[war.chapter ?? 0];
    led = ledBy(s, war, def, last);
    applyChapter(s, war, last, last.history !== 'lost', mine ? shortName(player(s)) : npcGeneral(s, war, def, last), !mine);
  }
  s.sflags[`hwt_${def.id}`] = String(s.year);
  if (s.world.wars.includes(war)) endWar(s, war, true);
  log(s, `PEACE: ${t.made}`, 'war');
  const sol = s.player.soldier;
  if (last && !mine && sol && sol.province === war.province) {
    s.pending.push({ eventId: 'soldier_fight', at: [s.year, s.month], ctx: { war: war.id, hw: def.id, ch: last.id, good: 1, ...led } });
    holdDay(s, last.title, war.name, t.made);
  }
}

/** The month a chapter's day in history comes (year × 12 + month, as courts.ts absMonth), if the sources give one. */
export function datedAt(ch: HistChapter): number | undefined {
  return ch.year !== undefined && ch.month !== undefined ? ch.year * 12 + ch.month : undefined;
}

/** The month by which a war the player does not command fights a chapter the sources date to its year only (Round
 *  481): October of that year (data/peaces.ts END_MONTH), so that no dice put an NPC general's day in a later year.
 *  Numantia falls in 133 BC, after some fifteen months of siege (Appian, Iberica 90–98), not a winter late; the
 *  Metaurus is fought in 207 BC and Zama in 202. */
export function heldBy(ch: HistChapter): number | undefined {
  return ch.year !== undefined && ch.month === undefined ? ch.year * 12 + (ch.by ?? END_MONTH) : undefined;
}

/** The war must fight its chapter now to keep the day of its next dated battle (data/histwars.ts `month`): the battle
 *  itself in its month, and each chapter still before it one month earlier for each chapter between (never before
 *  that chapter's own year). A dated battle already fought, and to be fought again (a last assault that failed), keeps
 *  the ordinary pace. A war the player does not command (`npc`) also keeps each chapter's year (heldBy): a chapter is
 *  fought by October of its year at the latest, and those still before it a month earlier each. */
export function dueByDate(s: GameState, war: War, def: HistWarDef, npc = false): boolean {
  const i = war.chapter ?? 0;
  const ch = def.chapters[i];
  if (!ch || (ch.year !== undefined && s.year < ch.year)) return false;
  for (let j = i; j < def.chapters.length; j++) {
    const day = datedAt(def.chapters[j]);
    const at = day ?? (npc ? heldBy(def.chapters[j]) : undefined);
    if (at === undefined) continue;
    if (chapterFought(s, def.id, def.chapters[j].id)) return false;
    if (absMonth(s) >= at - (j - i)) return true;
    if (day !== undefined) return false; // a battle's own day: the chapters after it wait for it
  }
  return false;
}

function chapterDue(s: GameState, war: War, ch: HistChapter, mine: boolean): boolean {
  // a battle keeps to its year in history: never earlier, and a commander who drives the war on brings it a year early at most
  if (ch.year !== undefined && s.year < (mine ? addYears(ch.year, -1) : ch.year)) return false;
  // ...and to its month, where the sources give it, for anyone (its first fighting: dueByDate brings it then)
  const at = datedAt(ch);
  if (at !== undefined && absMonth(s) < at) return false;
  const since = absMonth(s) - (war.chapterAt ?? -1e6);
  const yrs = yearsBetween(war.startedYear, s.year);
  // a commander who drives the war forward brings its turning points on quickly
  // but a season apart at least, and the last turning point waits until you have won battles of your own
  if (mine) {
    // ...except in the war's last year (data/peaces.ts WAR_ENDS), when the last battle comes to you without them
    const last = !!war.hist && WAR_ENDS[war.hist] !== undefined && s.year >= WAR_ENDS[war.hist].by;
    if (ch.final && !last && (s.player.command?.campaign?.wins ?? 0) < 2) return false;
    return since >= 4 && (yrs >= ch.at || war.progress >= (ch.gate ?? 40) || war.progress >= 85);
  }
  if (since < 8 || !CAMPAIGN_MONTHS.has(s.month)) return false;
  return yrs >= ch.at || (ch.gate !== undefined && war.progress >= ch.gate);
}

export function histWarsMonthly(s: GameState): void {
  const january = s.flags.hwYear !== s.year;
  if (january) s.flags.hwYear = s.year;
  startHistWars(s, january); // a dated war every month (Round 503); a war that keeps its roll in January only
  if (january) resumeWars(s);
  for (const war of [...s.world.wars]) {
    const ch = currentChapter(war);
    if (!ch || !s.world.wars.includes(war)) continue;
    // the chapter waits on its own scene, and on a king's counsel before it (regesComites.ts)
    if (s.pending.some((p) => p.ctx.war === war.id && (p.eventId.startsWith('hwc_') || p.eventId.startsWith('regcons_')))) continue;
    // ...and tells one day a month at most: after a day its commander fought this month, its peace or its end by date
    // waits for the next (Round 481: a lost Zama refought, then ended by date, was told twice in one month)
    if (s.flags[`hwm_${war.hist}`] === absMonth(s)) continue;
    const cmd = s.player.command;
    // a man whom his legions have hailed marches for himself: Rome's war has another general
    const mine = !!cmd && cmd.province === war.province && cmd.war === war.id && !(s.era === 'civil_war' && s.sflags.cwRebel === s.playerId);
    const def = histWarOf(war)!;
    const truce = truceDue(s, def);
    if (truce) { truceMonthly(s, war, def, truce, mine); continue; }
    const end = overdue(s, war);
    if (end) { endByDate(s, war, def, end, mine); continue; }
    if (mine && s.vita?.war === war.id) continue; // he fights it on the map: its days are his own (conquest/vita.ts, R742)
    // a battle's day in history (and the chapters it waits on) comes without the dice, a month after the last at least;
    // in a war you do not command, so does each chapter's year (Round 481)
    if (dueByDate(s, war, def, !mine)) {
      if (absMonth(s) - (war.chapterAt ?? -1e6) >= 1) fight(s, war, def, ch, mine);
      continue;
    }
    if (!chapterDue(s, war, ch, mine) || !chance(s, mine ? 0.6 : 0.35)) continue;
    fight(s, war, def, ch, mine);
  }
}

/** The chapter is fought now: put to the commander as his decision, or led by the NPC general, with the soldier in the
 *  ranks there living it from the line. A day the player has no hand in goes as history went; one he has a hand in is
 *  rolled at odds anchored on history, which he is told before it (Round 481). */
function fight(s: GameState, war: War, def: HistWarDef, ch: HistChapter, mine: boolean): void {
  if (mine) {
    war.chapterAt = absMonth(s);
    s.pending.push({ eventId: `hwc_${def.id}_${ch.id}`, ctx: { war: war.id, day: absMonth(s) } });
    return;
  }
  const field = !NO_FIELD.has(`${def.id}.${ch.id}`);
  const seat = field ? routSeat(s, war) : undefined; // read before the chapter moves the war on (a last battle lost ends it)
  const led = ledBy(s, war, def, ch), general = led.gen; // read before the day, which may kill him
  const hand = handIn(s, war, ch);
  const p = hand ? npcChapterOdds(s, war, ch, hand) : undefined;
  const why = hand ? oddsWhy(oddsParts(s, hand)) : '';
  // the man whose staff he is on, who may not be the man history gave the day
  const boss = s.people[s.player.staffPost?.governorId ?? ''];
  const chief = boss?.alive && s.player.staffPost?.province === war.province ? shortName(boss) : undefined;
  const shown = asFought(s, def.id, ch); // the second battle, if the first was lost (R524)
  const good = p === undefined ? ch.history === 'won' : chance(s, p);
  // a day with scenes of its own for the man who is there is told by them alone (engine/lived.ts, R610)
  const own = shown === ch ? LIVED[`${def.id}.${ch.id}`] : undefined;
  const lived = !!own?.who(s) && (!!own.both || good === (ch.history === 'won'));
  if (!lived && hand && p !== undefined) log(s, handLine(shown, general, hand, p, why, chief, !!boss && namesMan(general, boss)), 'war');
  applyChapter(s, war, ch, good, general, true);
  // a man of the army that lost the day may be caught in its rout: engine/captivitas.ts reads this the same month
  // (the emperor's friends run with his officers on the day that ends the war; from a day before it he brings them off with
  // himself, as Decius did at Beroe. They had no hand in it, so its odds are history's; R587)
  const train = field && !seat && !!ch.final && !player(s).exiled && adest(s, { prov: war.province }) === 'train';
  if (!good && (seat || train) && !(lived && own!.scenes)) s.sflags.hwLost = [war.id, def.id, ch.id, ...(seat ? [seat] : ['staff', 'train'])].join('|');
  const odds = p === undefined ? undefined : `${pct(p)}${why ? ` (${why})` : ''}`;
  const shownOwn = lived && ownScenes(s, own!, shown.title, war, good, odds);
  const sol = s.player.soldier;
  if (field && sol && sol.province === war.province) {
    const ctx: Record<string, string | number> = { war: war.id, hw: def.id, ch: ch.id, good: good ? 1 : 0, ...led, ...(shown !== ch ? { again: 1 } : {}) };
    if (p !== undefined) { ctx.odds = Math.round(p * 100); ctx.why = why; } // the soldier's scene says them (engine/soldier.ts)
    s.pending.push({ eventId: 'soldier_fight', at: [s.year, s.month], ctx }); // headed with the month of the battle (engine/sceneDate.ts)
    holdDay(s, shown.title, war.name); // he fights it before he reads how it went
  } else if (seat === 'staff' && !shownOwn) staffDayOf(s, war, def, ch, shown.title, good, !lived);
}

/** What a man can do on the day a great war begins (the hints read these). */
export const BEGIN = { boots: 5_000, bootsLoyalty: 5, levyDc: 9, levyStrength: 4, levyPop: 2, corn: 1_500, cornPop: 3, renown: 2, rankStress: 2, rankBond: 3 } as const;
type BeginCtx = Record<string, string | number>;
const warOfBegin = (s: GameState, c: BeginCtx): War | undefined => s.world.wars.find((w) => w.hist === String(c.hw));
const goesWhere = (c: BeginCtx): string | undefined => HIST_BY_ID[String(c.hw)]?.province;
const commands = (s: GameState, c: BeginCtx): boolean => !!s.player.command && s.player.command.province === goesWhere(c);
const inRanks = (s: GameState, c: BeginCtx): boolean => !!s.player.soldier && s.player.soldier.province === goesWhere(c);

/** How the news of a war is taken in the city, by the age and by the war (no dice: the scene may be read twice). */
const OPENS: { to: number; lines: string[] }[] = [
  { to: -134, lines: [
    'The consuls will hold the levy on the Capitol, and every man of an age for it is counting how many campaigns he has served.',
    'The doors of Janus stand open. The praetor has the list of the legions, and mothers go and stand under it who cannot read.',
    'The fathers will settle which consul has it. In the street they are asking who has oxen to sell, and what a pair of boots will cost by the summer.',
  ] },
  { to: -28, lines: [
    'There will be a fight in the Senate over who is to have the command, and another in the Forum over who is to pay for it.',
    'The contractors were on the steps of the treasury before the news was an hour old. Men who have never seen the place are drawing it with a stick in the dust of the Forum.',
    'The recruiting officers go out to the country towns this month. Any man with no land and good feet will be made welcome.',
  ] },
  { to: 283, lines: [
    'The despatches go up to the Palatine under seal, and the city lives on what the couriers\' grooms let fall.',
    'The legions are there already, on the frontier, and Rome will hear how it goes when it is over. At the baths there are two opinions of it, and both are held very loudly.',
    'Vows are made on the Capitol for Caesar\'s victory. In the shops they want to know only whether it will touch the price of corn.',
  ] },
  { to: 9_999, lines: [
    'The orders go out from wherever the emperor is, and he is not in Rome. Here they will know that it is won when the statues are ordered.',
    'The tax for it has come before the news of it. The prefect has the letter read out in the Forum, and it is cheered as many times as the clerk\'s paper says.',
    'The landlords have been told how many recruits they owe, and are going through their tenants for the ones they can best spare.',
  ] },
];
const opensWith = (s: GameState, hw: string): string => { const l = OPENS.find((o) => s.year <= o.to)!.lines; return l[[...hw].reduce((a, ch) => a + ch.charCodeAt(0), 0) % l.length]; };

/** History's emperor led these wars himself. When the throne is yours the lines say "you", and put you where you are: at
 *  home with the couriers, or at the head of the army (`led`). */
export function yourWords(t: string, led: boolean): string {
  return t.replace(/The Princeps, an old soldier, is going east himself/, led ? 'You are going east yourself' : 'You are sending the legions east')
    .replace(/The Princeps tears up his own clothes/, led ? 'You tear up your own clothes' : 'The general tears up his own cloak')
    .replace(/\bthis time the Princeps means\b/, 'this time you mean')
    .replace(/\bThe Princeps has decided/g, 'You have decided').replace(/\bThe Princeps wants/g, 'You want').replace(/across the Danube\. His architect/, 'across the Danube. Your architect');
}
const begins: EventDef = {
  id: 'hw_begins', image: '⚔',
  title: (_s, c) => { const def = HIST_BY_ID[String(c.hw)]; return (c.again ? def?.truce?.title : undefined) ?? def?.title ?? 'War'; },
  text: (s, c) => {
    const def = HIST_BY_ID[String(c.hw)];
    const told = (c.again ? def.truce?.broken : undefined) ?? def.intro;
    const mine = isPrinceps(s) && !s.player.command;
    const intro = mine ? yourWords(told, false) : told; // a war broken off by its peace, breaking out again
    const where = PROVINCES[def.province].name;
    const sol = s.player.soldier;
    const you = sol ? (sol.province === def.province ? '\n\nYour legion is already there.' : '\n\nYour legion may yet be sent.') : s.player.command?.province === def.province ? '\n\nThe war is in your province. It is yours to fight.' : '';
    return `${intro}\n\n${def.where ?? `The war will be fought in ${where}.`} ${mine ? 'Your generals will fight it in your name, and Rome will hold you to account for how it goes.' : opensWith(s, String(c.hw))}${you}`;
  },
  options: [
    // (a man with no part in it may always just read the news)
    { label: 'Wait for the news, like everyone else.', labelFn: (s, c) => (commands(s, c) ? 'Call the legates, and say nothing to Rome until there is something to say.' : inRanks(s, c) ? 'Sharpen your sword, and keep your thoughts to yourself.' : isPrinceps(s) ? 'Seal the generals\' orders, and wait for the couriers.' : 'Wait for the news, like everyone else.'),
      hint: () => 'Nothing gained or lost', effect: (s, c) => (inRanks(s, c) ? 'You put an edge on it that would split a hair, and then you sit and look at it. Nobody in the tent says very much' : s.player.soldier ? 'You go back to your tent. Everybody in the camp knows somebody in that army, or says so' : 'You go home. The first letters from the army will be weeks on the road, and the first rumours a good deal quicker.') },
    // its commander: his own purse for the men's boots
    { label: 'Buy the men boots and cloaks before they march.', hidden: (s, c) => !commands(s, c), blocked: (s, c) => (!commands(s, c) ? 'The war is not yours to fight.' : s.player.money < BEGIN.boots ? `You need ${BEGIN.boots.toLocaleString('en-US')} denarii.` : null),
      hint: () => `−${BEGIN.boots.toLocaleString('en-US')} denarii; loyalty +${BEGIN.bootsLoyalty}`,
      effect: (s) => { const cmd = s.player.command!; cmd.loyalty = clamp(cmd.loyalty + BEGIN.bootsLoyalty, 0, 100); return fx.join('The contractors take a month over it and rob you twice. The men have dry feet, and they know whose money it was', fx.money(s, -BEGIN.boots), `loyalty +${BEGIN.bootsLoyalty}`); } },
    // a senator in Rome
    { label: 'Speak in the Senate for a full levy.', hidden: (s) => !player(s).senator || !s.player.inRome, blocked: (s) => (!player(s).senator ? 'You do not sit in the Senate.' : !s.player.inRome ? 'You are not in Rome.' : null),
      hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', BEGIN.levyDc))}: the enemy's strength −${BEGIN.levyStrength} (the army goes out full), Dignitas +1; otherwise Popularity −${BEGIN.levyPop}`,
      effect: (s, c) => {
        if (!fx.roll(s, fx.checkChance(s, 'oratory', BEGIN.levyDc))) return fx.join('The House would sooner believe that the men already there are enough. Your speech is remembered in the streets, where the men would have to come from', fx.popularity(s, -BEGIN.levyPop));
        const w = warOfBegin(s, c); if (w) w.enemyStrength = Math.max(10, w.enemyStrength - BEGIN.levyStrength);
        return fx.join('You give them the numbers, and then you give them the names of the last men sent out with too few. The legions will go out at full strength', `the enemy's strength −${BEGIN.levyStrength}`, fx.dignitas(s, 1));
      } },
    // anyone in the city: what the war costs the street
    { label: 'Give corn to the families of the men who march.', hidden: (s, c) => !s.player.inRome || commands(s, c), blocked: (s, c) => (!s.player.inRome || commands(s, c) ? 'You are not in Rome.' : s.player.money < BEGIN.corn ? `You need ${BEGIN.corn.toLocaleString('en-US')} denarii.` : null),
      hint: () => `−${BEGIN.corn.toLocaleString('en-US')} denarii; Popularity +${BEGIN.cornPop}`,
      effect: (s) => fx.join('You have it given out at the back door, a peck to each house, and no speech made. By the next market day everybody knows', fx.money(s, -BEGIN.corn), fx.popularity(s, BEGIN.cornPop)) },
    // in its ranks
    { label: 'Ask to be put in the front rank.', hidden: (s, c) => !inRanks(s, c), blocked: (s, c) => (inRanks(s, c) ? null : 'You are not with that army.'),
      hint: () => `Renown +${BEGIN.renown}, Stress +${BEGIN.rankStress}; your tentmates' bond −${BEGIN.rankBond} (they would rather live)`,
      effect: (s) => { const sol = s.player.soldier!; sol.renown += BEGIN.renown; sol.bond = clamp(sol.bond - BEGIN.rankBond, 0, 100); return fx.join('The centurion writes it down. "Everyone asks once," he says', `Renown +${BEGIN.renown}`, `your tentmates' bond −${BEGIN.rankBond}`, fx.stress(s, BEGIN.rankStress)); } },
    // a free man of the city with nothing to keep him there
    { label: 'Give your name to the levy, and go.', hidden: (s, c) => isPrinceps(s) || noEnlisting(s) !== null || !goesWhere(c), blocked: (s, c) => noEnlisting(s) ?? (goesWhere(c) ? null : 'There is no levy for it.'),
      hint: (s, c) => `You leave Rome and serve in the ranks in ${provinceNameIn(goesWhere(c) ?? '', s.year)}: soldier's pay, battles, a centurion's stick, and in time perhaps your own${s.player.calling ? '. You give up your calling in the city' : ''}`,
      effect: (s, c) => giveName(s, goesWhere(c)!) },
  ],
};

// One event per chapter, for the player in command.
const chapterEvents: Record<string, EventDef> = {};
/** The commander's chance in a chapter: his check, moved by a king's counsel he took before it. */
const chapterCheck = (s: GameState, hw: string, ch: string, k: Parameters<typeof fx.checkChance>[1], diff: number): number =>
  clamp(fx.checkChance(s, k, diff) + edge(s) + counselShift(s, hw, ch), 0.05, 0.95);

/** What a chapter's day comes to for the man who commanded in it, won or lost by the answer `oi`. */
export function chapterPlayed(s: GameState, c: Record<string, string | number>, hw: string, chId: string, oi: number, good: boolean): string {
  const ch = HIST_BY_ID[hw].chapters.find((x) => x.id === chId)!, endsLost = !!ch.final && lostInHistory(hw);
  const war = s.world.wars.find((x) => x.id === c.war)!;
  const shown = asFought(s, hw, ch), o = shown.choices[oi];
  const parts: string[] = [good ? o.good : o.bad];
  if (o.money) parts.push(fx.money(s, o.money));
  if (o.money && o.stat === 'intrigue' && !good) s.player.bribeRisk += 20;
  parts.push(fx.dignitas(s, good ? (ch.final ? 10 : 4) : -4));
  if (good && ch.swing[1] <= -20) parts.push(fx.decorate(s, 'graminea', `when the army he led was saved from disaster (${shown.title})`));
  const before = player(s).dignitas, w0 = war.progress;
  applyChapter(s, war, ch, good, shortName(player(s)));
  const dw = Math.round(war.progress - w0);
  if (!ch.final && dw) parts.push(`war progress ${sgn(dw)}`);
  if (endsLost && !good) {
    const fell = Math.round(before - player(s).dignitas);
    parts.push(fell > 0 ? `The war is lost with the battle: ${sgn(-fell)} Dignitas` : 'The war is lost with the battle');
  }
  const cmd = s.player.command;
  if (cmd) {
    const l0 = cmd.loyalty;
    cmd.loyalty = clamp(l0 + (good ? 4 : -4), 0, 100);
    if (Math.round(cmd.loyalty - l0)) parts.push(`the legions' loyalty ${sgn(Math.round(cmd.loyalty - l0))}`);
  }
  parts.push(noteFight(s, good));
  return fx.join(...parts);
}
/** The answer with the best chance, and the chance (the one played for when the day is fought on the field). A bribe is no way to fight. */
export function chapterBest(s: GameState, hw: string, chId: string): { oi: number; p: number } {
  const ch = HIST_BY_ID[hw].chapters.find((x) => x.id === chId)!;
  return asFought(s, hw, ch).choices.map((o, oi) => ({ oi, p: o.money ? -1 : chapterCheck(s, hw, chId, o.stat, o.diff) })).sort((a, b) => b.p - a.p)[0];
}

for (const def of HIST_WARS) {
  for (const ch of def.chapters) {
    const id = `hwc_${def.id}_${ch.id}`;
    // a last battle history lost ends the war if it is lost, and the defeat is the commander's (military.ts endWar)
    const endsLost = !!ch.final && lostInHistory(def.id);
    // a last battle lost once is fought again under the second battle's name, place and choices (asFought, R524)
    const cur = (s: GameState) => asFought(s, def.id, ch);
    chapterEvents[id] = {
      id, image: ch.wall ? '🏰' : '⚔',
      title: (s) => `${def.title}: ${cur(s).title}`,
      valid: (s, c) => { const w = s.world.wars.find((x) => x.id === c.war); return !!w && s.player.command?.war === w.id; },
      text: (s) => `${isPrinceps(s) ? yourWords(cur(s).orders, true) : cur(s).orders}${ch.final ? '\n\nThis is the decisive moment of the war.' : ''}`,
      options: ch.choices.map((o0, oi) => ({
        label: o0.label,
        labelFn: (s: GameState) => cur(s).choices[oi].label,
        hint: (s: GameState) => {
          const o = cur(s).choices[oi];
          const sw = (n: number) => (n ? `, war ${n >= 0 ? '+' : '−'}${Math.abs(n)}` : '');
          const crown = ch.swing[1] <= -20 ? `, ${fx.crownHint(s)}` : '';
          const win = ch.final ? `the war is won, dignitas +10${crown}` : `dignitas +4${sw(ch.swing[0])}${crown}`;
          const money = o.money ? `${o.money > 0 ? '+' : '−'}${Math.abs(o.money).toLocaleString('en-US')} denarii either way; ` : '';
          const lose = endsLost ? `, the war is lost (dignitas −${WAR_LOST_DIGNITAS} more)` : sw(ch.swing[1]);
          const counsel = counselShift(s, def.id, ch.id);
          const from = counsel ? ` (${counsel > 0 ? '+' : '−'}${Math.abs(Math.round(counsel * 100))}% from a king's counsel)` : '';
          return `${money}${STAT_NAMES[o.stat]} check ${pct(chapterCheck(s, def.id, ch.id, o.stat, o.diff))}${from}: ${win}, loyalty +4; otherwise dignitas −4${lose}, loyalty −4${o.money && o.stat === 'intrigue' ? ', bribery risk +20' : ''}`;
        },
        effect: (s: GameState, c) => { const o = cur(s).choices[oi]; return chapterPlayed(s, c, def.id, ch.id, oi, fx.roll(s, chapterCheck(s, def.id, ch.id, o.stat, o.diff))); },
      })),
    };
  }
}

Object.assign(EVENTS, { hw_begins: begins }, chapterEvents);
