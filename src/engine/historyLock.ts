// The historical lock (round 541). While a game's history runs on its rails (engine/fasti.ts fastiOnRails) the dice do not
// contradict what is known: who was censor, suffect, dictator, first man of the Senate and chief priest, when a real
// consul died, which laws were carried and by whom, and where the Republic fought (data/historyLock.ts). The player's own
// acts are free: what he wins, proposes, repeals or prevents stands, and nothing here undoes it.
// What the tables date to a month comes in it from engine/historyDays.ts; this file only answers what they say.
import { holdersWords, threeHold } from './elections';
import type { GameState, Person, War } from './types';
import { addYears, shortName, yearsBetween } from './util';
import { FASTI, fastiIn, hasYear, readFasti } from '../data/fasti';
import { CENSORS, CHIEF_PRIESTS, COLONY_YEARS, DATED_LAWS, DEATHS, FIRST_MEN, FREE_LAWS, LAST_SEEN, NO_NAMES, PROVINCE_WARS, type AsWent, type DatedDeath } from '../data/historyLock';
import { figureOf, fateOf } from '../data/contemporaries';
import { aside, colleagueFor, eponyms, passedOver, openingPrinces, fastiOnRails, freeName, isFastiMan, mintConsul } from './fasti';
import { imperialNames } from './factionNames';
import { caesarsWar, idesCame } from './timeline';
import { marchYear, pollYear } from './romanYear';

/** A man of history in a game that keeps to it: famous, or a real consul or censor of the tables. The dice do not try,
 *  exile, censure or kill him, nor build him a temple; the player may, once his last dated deed is done (neededByHistory). */
export const realMan = (s: GameState, p: Person): boolean => ofHistory(s, p) && fastiOnRails(s);
/** Famous, met as a real consul or censor, or bearing the full name of a consul of these years: the game may yet find it is he. */
const ofHistory = (s: GameState, p: Person): boolean => !!p.hist || isFastiMan(s, p.id)
  || (consulsNames().get(keyOf(p)) ?? []).some((y) => hasYear(s, y) && Math.abs(yearsBetween(s.year, y)) <= 30);
let byName: Map<string, number[]> | undefined;
function consulsNames(): Map<string, number[]> {
  if (byName) return byName;
  byName = new Map();
  for (const [y, list] of Object.entries(FASTI)) for (const e of list) {
    const m = readFasti(e).man;
    if (m) { const k = `${m.praenomen}|${m.nomen}|${m.cognomen ?? ''}`; byName.set(k, [...(byName.get(k) ?? []), Number(y)]); }
  }
  return byName;
}
/** A man of the game's making who bears the full name of a consul of the next fifty years, while history runs on its rails:
 *  that name is another man's. */
export const consulToCome = (s: GameState, p: Person): boolean => fastiOnRails(s) && !p.hist && !isFastiMan(s, p.id) && (consulsNames().get(keyOf(p)) ?? []).some((y) => hasYear(s, y) && y > s.year && yearsBetween(s.year, y) <= 50);
/** The men the dice may dispose of: everyone the game made. All of them, once history has left its rails. */
export const freeMen = (s: GameState, ps: Person[]): Person[] => (fastiOnRails(s) ? ps.filter((p) => !ofHistory(s, p)) : ps);

// ————— finding a man of the tables —————

interface Named { praenomen: string; nomen: string; cognomen?: string; key: string; of?: number; other: boolean }
export function read(entry: string): Named {
  const [name, of] = entry.split('@');
  const { man } = readFasti(name);
  return { ...man!, key: `${man!.praenomen}|${man!.nomen}|${man!.cognomen ?? ''}`, of: of ? Number(of) : undefined, other: !!man!.other };
}
const keyOf = (p: Person) => `${p.praenomen}|${p.nomen}|${p.cognomen ?? ''}`;
const heldHigh = (p: Person, y: number) => p.offices.some((o) => (o.office === 'consul' || o.office === 'censor') && o.year === y);
const seatedIn = (s: GameState, id: string, y: number) => !!s.sflags[`fasti_${y}`]?.split(',').includes(id);
/** The year data/fasti.ts makes a man of this name consul, the last at or before `year` (within a working life of it). */
function consulYear(s: GameState, n: Named, year: number): number | undefined {
  if (n.of !== undefined) return n.of;
  for (let y = year; yearsBetween(y, year) <= 40; y = addYears(y, -1)) if (fastiIn(s, y)?.some((e) => { const m = readFasti(e).man; return !!m && `${m.praenomen}|${m.nomen}|${m.cognomen ?? ''}` === n.key; })) return y;
  return undefined;
}
/** The man a table names for `year`, dead or alive, or undefined if this game has never had him. */
export function lookUp(s: GameState, n: Named, year: number): Person | undefined {
  const all = Object.values(s.people).filter((p) => p.gender === 'm' && keyOf(p) === n.key && p.id !== s.playerId && !s.families[p.familyId]?.isPlayer && (p.hist || isFastiMan(s, p.id)));
  if (n.other && n.of === undefined) return all.find((p) => s.sflags[`fastiMan_${p.id}`] === String(year));
  const of = consulYear(s, n, year);
  const score = (p: Person) => (of !== undefined && (heldHigh(p, of) || seatedIn(s, p.id, of)) ? 4 : 0) + (p.hist ? 2 : 0) + (p.alive ? 1 : 0);
  // a namesake seated for another year is not the man (the Flaccus of 86 is not the Flaccus of 100)
  return all.filter((p) => of === undefined || p.hist || score(p) >= 4).sort((a, b) => score(b) - score(a))[0];
}
/** The man a table names, living and free to serve; made now, on dice of their own, if this game has never had him.
 *  Undefined if he has died here or gone into exile: history has moved, and no one takes his name. */
export function seat(s: GameState, entry: string, year: number): Person | undefined {
  const n = read(entry);
  const had = lookUp(s, n, year);
  if (had) return had.alive && !had.exiled ? had : undefined;
  const of = consulYear(s, n, year);
  freeName(s, n);
  let made: Person | undefined;
  aside(s, year * 31 + n.key.length, () => {
    made = mintConsul(s, n, of ?? addYears(year, 4)); // a censor who was not yet consul (Crassus Dives in 210 BC)
    if (of !== undefined && of < s.year) { made.offices.push({ office: 'consul', year: of }); made.dignitas += 60; }
    s.sflags[`fastiMan_${made.id}`] = String(of !== undefined && !n.other ? of : year);
  });
  return made;
}

// ————— did it go so in this game? —————

/** Did what a dated line rests on go as history has it (data/historyLock.ts AsWent)? 'wait': the man it says is dead still
 *  lives, or the war it speaks of has not come to that day. A day no war of this game has fought goes as history went. */
export function asItWent(s: GameState, x: AsWent): 'yes' | 'no' | 'wait' {
  const lives = (k: string) => Object.values(s.people).some((p) => p.hist === k && p.alive);
  if (x.day) {
    const fought = s.sflags[`hwc_${x.day[0]}`];
    if (fought && fought !== x.day[1]) return 'no';
    if (!fought && s.world.wars.some((w) => w.hist === x.day![0].split('_')[0])) return 'wait';
  }
  if (x.needs?.some((k) => !lives(k))) return 'no';
  return x.gone?.some(lives) ? 'wait' : 'yes';
}
/** What is said of a dated thing in this game: its own line, the other line it keeps for a day that went another way, or nothing. */
export const toldAs = (s: GameState, x: AsWent & { text: string }): string | undefined => (asItWent(s, x) === 'yes' ? x.text : x.other);

// ————— censors —————

/** The throne of the emperors, not Caesar's or the triumvirs' (whose years the Republic's tables still cover). */
const empire = (s: GameState) => imperialNames(s) && s.year >= -27;
/** The Republic's years the tables cover: outside them, or off the rails, the five-year round of the game holds. */
const covered = (s: GameState, year: number) => fastiOnRails(s) && !empire(s) && year <= -14 && (!!fastiIn(s, year) || !!CENSORS[year] || year > -28);
/** Are censors chosen in the summer of `year`? undefined: the tables do not say. */
export const censorsDue = (s: GameState, year: number): boolean | undefined => (covered(s, addYears(year, 1)) ? !!CENSORS[addYears(year, 1)] : undefined);
/** The censors history chose in the summer of `year`, living and free. */
export function censorsOf(s: GameState, year: number): Person[] {
  const y = addYears(year, 1);
  if (!CENSORS[y] || !covered(s, y)) return [];
  return CENSORS[y].map((e) => seat(s, e, y)).filter((p): p is Person => !!p);
}
/** Would history give him the censorship at the elections of `year`? (reads only) */
export const censorSeat = (s: GameState, id: string, office: string, year: number): boolean => {
  if (office !== 'censor') return false;
  const y = addYears(year, 1);
  return !!CENSORS[y] && covered(s, y) && CENSORS[y].some((e) => lookUp(s, read(e), y)?.id === id);
};

// ————— the summer's news of the elections —————

/** The men who come out of the consular poll: those who gave the year its name come first (Hadrian, a suffect of AD 108,
 *  does not take Bradua's place), and a year of one consul (Caesar alone in 45 BC) has no second man elected to it. */
export function consulsOut(s: GameState, winners: string[]): string[] {
  const next = addYears(pollYear(s), 1);
  const list = fastiIn(s, next);
  if (!list || !fastiOnRails(s)) return winners;
  // the player has won one chair: the other is history's man's, so that one man and no more is passed over (R545d)
  if (winners.includes(s.playerId)) { const c = colleagueFor(s, next, winners); return c ? [s.playerId, c.id] : winners; }
  const his = (s.sflags[`fasti_${next}`] ?? '').split(',').filter((id) => s.people[id]?.alive && !s.people[id].exiled);
  if (list.length === 1 && his.length === 1 && covered(s, next)) return his;
  // a chair whose own man is dead or gone falls to one passed over before, if any lives
  const chairs = list.filter((e) => readFasti(e).man).length;
  const again = his.length < chairs ? passedOver(s, next).map((p) => p.id).filter((id) => !his.includes(id) && !Object.values(s.electedNext).some((x) => x.includes(id))).slice(0, chairs - his.length) : [];
  return [...his, ...again, ...winners.filter((id) => !his.includes(id) && !again.includes(id))].slice(0, Math.max(winners.length, his.length));
}
/** January under the emperors: a famous man whom history made suffect this year (Hadrian in AD 108) has his consulship,
 *  though the seats of the game's college are the year's first pair's. */
export function suffectOnRecord(s: GameState): void {
  if (!imperialNames(s) || !fastiOnRails(s)) return;
  for (const p of Object.values(s.people)) {
    if (!p.alive || p.exiled || !p.hist || p.id === s.playerId || heldHigh(p, s.year)) continue;
    if (!fateOf(s, figureOf(p)).some(([o, y]) => o === 'consul' && y === s.year)) continue;
    p.offices.push({ office: 'consul', year: s.year });
    p.dignitas += 60;
  }
}

/** Under the emperors of AD 284 and after, consuls are named by the emperors, not elected (Consuls of the Later Roman
 *  Empire, 1987, 13-18). */
export const consulsNamed = (year: number): boolean => year >= 284;
/** Does the emperor's word, and not the Senate's vote, make the men who hold this office next year? */
export const emperorNames = (s: GameState, office: string): boolean => office === 'consul' && imperialNames(s) && consulsNamed(s.year);
/** "The emperor" or "The emperors" who name them, with the verb "have". */
export const namers = (year: number): string => (year >= 325 && year <= 336 ? 'The emperor has' : year >= 353 && year <= 363 ? 'The emperor has' : 'The emperors have');
/** The one line the player hears when the emperors have settled the consulship he asked for (they do not wait for a vote). */
export function namedLine(s: GameState, winners: Person[], place: number, of: number): string {
  const next = addYears(pollYear(s), 1);
  const others = winners.filter((p) => p.id !== s.playerId).map((p) => shortName(p));
  const his = winners.some((p) => p.id === s.playerId);
  const pr = openingPrinces(s, next) ?? [];
  if (!his) return `${namers(s.year)} named the consuls for next year: ${(eponyms(s, next, others) ?? others).join(' and ')}. Your name was put before them with ${of - 1} others, and stood ${ordinal(place)} on the list.`;
  if (pr.length > 1) return `${namers(s.year)} named you consul for next year. ${pr.join(' and ')} open the year themselves, and you follow them in it${others[0] ? ` with ${others[0]}` : ''}.`;
  return `${namers(s.year)} named you consul for next year${pr[0] ?? others[0] ? `, with ${pr[0] ?? others[0]}` : ''}. Of the ${of} names put before them yours stood ${ordinal(place)}.`;
}
const ordinal = (n: number): string => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][n - 1] ?? `${n}th`;
/** What the city hears of next year's consuls or censors: the men who will take office, or nothing certain. `free`: the
 *  player has stood, and the poll is his story. */
export function electionNews(s: GameState, office: 'consul' | 'censor', winners: string[], free: boolean, voted = pollYear(s)): string | undefined {
  const next = addYears(voted, 1);
  let names = winners;
  if (office === 'consul' && !free && !fastiOnRails(s)) names = eponyms(s, next, winners) ?? winners;
  if (!free && fastiOnRails(s)) {
    if (office === 'consul') {
      if (NO_NAMES[next]) return NO_NAMES[next];
      names = eponyms(s, next) ?? winners;
      if (winners.length === 1 && !empire(s)) return `One consul is elected for ${marchYear(next) ? 'the year that begins on the Ides of March' : 'next year'}: ${names[0]}, without a colleague.`;
    }
  }
  if (!names.length) return undefined;
  // he has won a chair in a year that the emperor opens himself: both are said now, and not one in July and the other in January
  const opens = office === 'consul' && free && winners.includes(shortName(s.people[s.playerId])) && !consulsNamed(s.year) ? openingPrinces(s, next) ?? [] : [];
  if (opens.length === 1 && winners.length > 1) {
    const mine = shortName(s.people[s.playerId]), other = winners.find((n) => n !== mine);
    return `The consuls elected for next year: ${names.join(' and ')}. ${opens[0]} means to open the year himself, with ${mine} beside him, and ${other} stands back for him.`;
  }
  if (office === 'consul' && imperialNames(s) && consulsNamed(s.year)) return `${namers(s.year)} named the consuls for next year: ${names.join(' and ')}.`;
  if (office === 'consul' && threeHold(s)) return `${holdersWords(s).short} named the consuls for next year: ${names.join(' and ')}. Nobody was asked to vote.`;
  return `The ${office === 'consul' ? 'consuls' : 'censors'} elected for ${marchYear(next) ? 'the year that begins on the Ides of March' : 'next year'}: ${names.join(' and ')}.`;
}

// ————— an empty consulship of the Republic —————

/** Does history leave this year's empty consulships to its own men (or to no one)? The dice then elect no suffect. */
export const suffectsLocked = (s: GameState): boolean => covered(s, s.year);
// ————— first men and chief priests —————

/** The first man of the Senate the censors of this year name: his id, '' for no change or no one known, undefined when
 *  the tables do not say and the game's own rule holds. */
export function firstManOf(s: GameState): string | undefined {
  if (!covered(s, s.year)) return undefined;
  const e = FIRST_MEN[s.year];
  return (e && seat(s, e, s.year)?.id) || '';
}
/** The chief priest history gives this year, living and free, or undefined. `made`: he may be made if the game has not met him. */
export function chiefPriestOf(s: GameState): Person | undefined {
  if (!fastiOnRails(s) || s.year >= -12) return undefined;
  // Metellus Pius wore the robe until his death in the middle of 63 BC, and Caesar after him (R854)
  const i = CHIEF_PRIESTS.map(([y]) => (y === -63 && s.year === -63 ? s.month >= 6 : y <= s.year)).lastIndexOf(true);
  if (i < 0 || (s.year >= -174 && s.year <= -142)) return undefined;
  const [from, name] = CHIEF_PRIESTS[i];
  return seat(s, name, from);
}
/** The chief priest who already wears the robe as the game opens (his own election is years past). */
export function seatChiefPriest(s: GameState): void {
  if (s.magistrates.pontifex_maximus?.some((id) => s.people[id]?.alive)) return;
  const p = chiefPriestOf(s);
  if (!p) return;
  const from = CHIEF_PRIESTS.filter(([y]) => (y === -63 && s.year === -63 ? s.month >= 6 : y <= s.year)).pop()![0];
  s.magistrates.pontifex_maximus = [p.id];
  if (!p.offices.some((o) => o.office === 'pontifex_maximus')) p.offices.push({ office: 'pontifex_maximus', year: from });
}

// ————— deaths —————

const BY_NAME: Record<string, DatedDeath[]> = {};
for (const d of DEATHS) (BY_NAME[d.name] ??= []).push(d);
/** The recorded death of a real consul who has no entry of his own among the famous men. */
export function deathOf(s: GameState, p: Person): DatedDeath | undefined {
  if (p.hist || !isFastiMan(s, p.id)) return undefined;
  return BY_NAME[keyOf(p)]?.find((d) => heldHigh(p, d.of) || seatedIn(s, p.id, d.of) || s.sflags[`fastiMan_${p.id}`] === String(d.of));
}
export const happens = (s: GameState, d: Pick<DatedDeath, 'battle' | 'after'>): boolean => {
  if (d.battle) return s.sflags[`hwc_${d.battle}`] !== 'won';
  if (d.after === 'caesars_war') return caesarsWar(s);
  if (d.after === 'ides') return idesCame(s);
  if (d.after === 'four_emperors') return s.flags.fourEmperors === 1 || s.year < 68 || (s.year === 68 && s.month === 0 && !s.flags.fourEmperors); // (the year itself is engine/imperialBeats.ts's to decide)
  if (d.after === 'gaius_dead') return !Object.values(s.people).some((p) => p.hist === 'gaius_g' && p.alive);
  return true;
};
/** The last year a table shows a real man alive and in office, for one whose death no source gives. */
function lastSeen(s: GameState, p: Person): number {
  let last = LAST_SEEN[keyOf(p)] ?? -9999;
  if (yearsBetween(p.birthYear, last) > 95) last = -9999; // an elder of the same name: the consul of 36 BC is not the emperor Nerva
  const key = keyOf(p);
  for (let i = 0, y = s.year; i < 30; i++, y = addYears(y, 1)) {
    if (yearsBetween(p.birthYear, y) > 80) break;
    if (seatedIn(s, p.id, y) || fastiIn(s, y)?.includes(key) || CENSORS[y]?.some((e) => { const n = read(e); return n.key === key && (n.of === undefined || heldHigh(p, n.of)); })) last = Math.max(last, y);
  }
  return last;
}
/** What a death waits for, and the year it came in: until then nobody can say that it will not, and he lives (Gabinius died in his bed before he could go to Syria, R823). */
const BEGINS: Record<string, number> = { caesars_war: -49, ides: -44 };
/** The death clock of a man of history on his rails: 0 while the tables have him alive, undefined when they are silent. */
export function lockedMortality(s: GameState, p: Person): number | undefined {
  if (!realMan(s, p)) return undefined;
  const f = figureOf(p);
  if (f?.dies !== undefined) return s.year <= f.dies && !(f.diesIn && s.sflags[`hwc_${f.diesIn}`]) ? 0 : undefined; // his year itself is engine/contemporaries.ts's
  const d = deathOf(s, p);
  if (d && s.year <= d.dies && (happens(s, d) || s.year < (BEGINS[d.after ?? ''] ?? -9999))) return 0;
  return lastSeen(s, p) >= s.year ? 0 : undefined;
}
// ————— the men history still needs (R708) —————

/** The last deed of a famous man whose entry gives no told death, no throne and no office for it. */
const LAST_DEED: Record<string, number> = {
  agrippa: -12, maecenas: -8, // his right hand to the day he died, and the man who kept the city for him: Dio 54.28, 55.7
  antony: -30, pompey: -48, cicero_y: -43, bibulus: -48, brutus: -42, // the wars, and the lists
  numidicus: -100, // it is Saturninus who drives him out: Appian, Civil Wars 1.31
  vespasian: 79, titus: 81, mucianus: 71, verginius: 97, tacitus: 97, constantine_y: 337, hosius: 325, eusebius: 325,
};
/** The last year in which history has something for this man to do: his offices and his throne, a death that is told, the
 *  lists of consuls and censors, the dated deaths; and for a few, the table above. */
function lastDeed(s: GameState, p: Person): number {
  const f = figureOf(p), d = f ? undefined : deathOf(s, p);
  return Math.max(lastSeen(s, p), ...fateOf(s, f).map(([, y]) => y), f?.reign ?? -9999, (f && LAST_DEED[f.key]) ?? -9999,
    f?.death !== undefined && f.dies !== undefined ? f.dies : -9999, d && happens(s, d) ? d.dies : -9999);
}
/** While the game keeps to history, no act of the player's convicts, banishes or kills a man before his last dated deed. */
export const neededByHistory = (s: GameState, p: Person | undefined): boolean => !!p && p.alive && p.id !== s.playerId && !s.families[p.familyId]?.isPlayer && realMan(s, p) && lastDeed(s, p) >= s.year;
const RIGHT_HANDS = new Set(['agrippa', 'maecenas']);
/** Why no court will hear a charge against him, for a disabled choice. */
export function neededWhy(s: GameState, p: Person | undefined): string | undefined {
  if (!p || !neededByHistory(s, p)) return undefined;
  if (p.hist && RIGHT_HANDS.has(p.hist) && s.year >= -43) return 'He is Caesar\'s right hand: no praetor will write the name down. Rome still has need of him';
  const next = CENSORS[addYears(s.year, 1)]?.some((e) => read(e).key === keyOf(p)) || fastiIn(s, addYears(s.year, 1))?.includes(keyOf(p));
  if (next) return 'He is to hold the highest office next year, and no praetor will take his name before it';
  if (s.year >= 284) return 'The court has work for him, and no judge will take his name. His day is still to come';
  if (imperialNames(s)) return 'Caesar has work for him, and no praetor will take his name. His day is still to come';
  return 'Half the Senate has its hopes in him, and no praetor will take his name. His day is still to come';
}
// ————— laws and colonies —————


/** May the dice (a consul's bill, an enemy's repeal) move this law? On the rails only a law of a kind passed many times. */
export const diceMayMove = (s: GameState, id: string): boolean => !fastiOnRails(s)
  || (FREE_LAWS.has(id) && !DATED_LAWS.some((d) => d.id === id && d.act === 'law' && d.year >= s.year)); // and never before the first of its kind
/** The colonies the Senate could found this year: history's own, in their years, each once. undefined off the rails. */
export function coloniesNow(s: GameState): string[] | undefined {
  if (!fastiOnRails(s)) return undefined;
  return COLONY_YEARS.filter(([c, y]) => y === s.year && !s.senate.history.some((h) => h.title.endsWith(` at ${c}`)) && !s.flags[`hl_col_${c}`]).map(([c]) => c);
}
// ————— the wars of the Republic's provinces —————

/** The people history has at war in this province this year, not yet fought in these years of it. undefined: the tables do not hold here. */
export function provinceFoe(s: GameState, province: string): string | null | undefined {
  if (!fastiOnRails(s) || empire(s)) return undefined;
  const w = PROVINCE_WARS.find((x) => x.province === province && x.from <= s.year && s.year <= x.to && s.year - (s.flags[`hl_war_${province}`] ?? -9999) >= 5);
  return w ? w.foe : null;
}
/** Rome's generals do not lose a province's recorded war outright, nor does it burn long after its years: how low it may
 *  sink, and what each month past them brings it on. undefined: the war is not one of these. */
export function provinceWarHeld(s: GameState, war: War): { floor: number; on: number } | undefined {
  if (war.hist || !fastiOnRails(s) || empire(s)) return undefined;
  const w = PROVINCE_WARS.find((x) => x.province === war.province && x.foe === war.name && x.from <= war.startedYear && war.startedYear <= x.to);
  return !w ? undefined : { floor: -80, on: s.year > w.to ? 20 : 0 };
}
