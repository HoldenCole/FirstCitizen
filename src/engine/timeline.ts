// One timeline (R526). The game plays its own history: a rebel or a famous man can take the throne early (engine/era.ts),
// men die when the dice say, a consul flees or is exiled. The dated scenes, history lines and war beats were written for
// the real one. This module is the one place that answers what is true in THIS game: whether a famous man (by his
// data/contemporaries.ts key) is alive, exiled, fled or on the throne; who holds the throne now and since when; whether
// the Republic stands; and whether, and from which year and for which men, the game's history has left the real one.
//
// Divergences are recorded as they happen, in sflags with a `tl_` prefix:
//   tl_init          the first month was seen (the start's own ruler is history's, not a divergence)
//   tl_throne        the id of the man who holds the throne as last seen; tl_throneAt "year:month" he took it
//   tl_since         the first year the game's history left the real one
//   tl_off_<key>     how a famous man's history left the real one ("throne:-52", "died:-60", "exiled:-70")
//   tl_off_throne    a throne held off history's course by a man who is no famous man ("<id>:<year>")
//   tl_fled_<key>    the year a famous man fled Rome (Marius to Africa in 88 BC), while he is away
//   tl_side          the side a man took when a rising broke out in his own province (engine/eraEvents.ts tl_rising)
//   tl_rising_<id>   a dated rising in a province, told once (RISINGS)
//
// Dated content states the premises it rests on with `premise(id, {...})`: who must be alive, who must hold power,
// whether the Republic stands, whether the player is in the province concerned. The registry (GATES) is what the
// R526 audit gated; an event's `valid` built from it drops a scene whose premise has failed (engine/events.ts
// cleanPending), and a leg, a war beat or a history line asks `holds` before it is told.
//
// Pure: no dice and no imports of event-registering modules (it is imported by era.ts and the scene files it gates).
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { figureOf } from '../data/contemporaries';
import { SCENARIO_BY_ID } from '../data/scenarios';
import { governorOf } from './provstate';
import { lastHeld, log, shortName, yearsBetween } from './util';

// ————— who is who —————

/** The famous man of this key in the game, living or dead (a man of the player's own house counts too). */
export function figure(s: GameState, key: string): Person | undefined {
  if (asked && asked.has(key)) return asked.get(key);
  let who: Person | undefined;
  for (const p of Object.values(s.people)) if (p.hist === key) { who = p; break; }
  asked?.set(key, who);
  return who;
}
/** What has been looked up while a question is put to every man in the state (stillLife): nobody is born, dies or changes his
 *  name in the middle of it. */
let asked: Map<string, Person | undefined> | undefined;
/** Put one question to many men, looking each famous man up once. `ask` must change nothing. */
export function stillLife<T>(ask: () => T): T {
  if (asked) return ask();
  asked = new Map();
  try { return ask(); } finally { asked = undefined; }
}
/** The game has seated this man at some time. */
export const known = (s: GameState, key: string): boolean => !!figure(s, key);
/** Alive (a man the game never seated is not alive). */
export function isAlive(s: GameState, key: string): boolean {
  const p = figure(s, key);
  return !!p && p.alive;
}
/** Fled Rome and not yet back (tl_fled_<key>). */
export const hasFled = (s: GameState, key: string): boolean => s.sflags[`tl_fled_${key}`] !== undefined;
/** Alive, not in exile and not fled: free to play the part history gave him. */
export function isFree(s: GameState, key: string): boolean {
  const p = figure(s, key);
  return !!p && p.alive && !p.exiled && !hasFled(s, key);
}
/** May a line set in his years still have him speaking in Rome? Not if this game has buried or banished him. One the game
 *  has not seated leaves the line to its years. */
export const mayStillSpeak = (s: GameState, ...keys: string[]): boolean => !keys.some((k) => known(s, k) && !isFree(s, k));
/** He wears the purple now (the player's own house excluded: then the player is Caesar). */
export function onThrone(s: GameState, key: string): boolean {
  const r = ruler(s);
  return !!r && r.hist === key;
}
/** He has held the throne at some time in this game. */
export function heldThrone(s: GameState, key: string): boolean {
  const p = figure(s, key);
  return !!p && p.offices.some((o) => o.office === 'princeps');
}

// ————— the throne —————

/** The man who holds the throne now, alive (the player too, when he is Caesar). */
export function ruler(s: GameState): Person | undefined {
  const p = s.princepsId ? s.people[s.princepsId] : undefined;
  return p?.alive ? p : undefined;
}
/** When the man on the throne took it, as the timeline saw it (year, month), if it has seen him take it. */
export function rulerSince(s: GameState): { year: number; month: number } | undefined {
  const at = s.sflags.tl_throneAt;
  if (!at || s.sflags.tl_throne !== s.princepsId) return undefined;
  const [y, m] = at.split(':').map(Number);
  return { year: y, month: m };
}
/** The man on the throne came to it within this many months (the start of a game counts his own year, not the first month played). */
export function newlyCrowned(s: GameState, months: number): boolean {
  const at = rulerSince(s), r = s.princepsId ? s.people[s.princepsId] : undefined;
  if (!at || !r) return false;
  const year = lastHeld(r, 'princeps');
  return (year === undefined || yearsBetween(year, at.year) <= 0) && (s.year - at.year) * 12 + s.month - at.month <= months;
}
/** The Republic stands: no First Citizen holds Rome, and no civil war has made one of an emperor's heir. */
export function republicStands(s: GameState): boolean {
  return !ruler(s) && !imperialNames(s);
}
/** The scenario's pretender, by his names (Galba in AD 68, Constantine in 312): history's man for the throne he takes. */
function scenarioMan(s: GameState, p: Person): boolean {
  const sc = SCENARIO_BY_ID[s.sflags.scenario ?? ''];
  return [sc?.pretender, sc?.princeps].some((r) => !!r && r.praenomen === p.praenomen && r.nomen === p.nomen && r.cognomen === p.cognomen);
}
/** History put this man on the throne about now: his reign's year is near, or his reign is scripted (the Flavians, the
 *  start's own emperor), or he is the scenario's pretender or emperor. */
export function historicalRuler(s: GameState, p: Person): boolean {
  if (p.id === s.playerId || s.families[p.familyId]?.isPlayer) return false;
  const f = figureOf(p);
  if (f && (f.ruler || f.scripted)) return true;
  if (f?.reign !== undefined && f.reign <= s.year + 1 && f.reign >= s.year - 4) return true;
  if (f?.reign !== undefined && f.reign >= 375 && f.reign <= s.year && s.year <= (f.dies ?? f.reign)) return true; // the younger Valentinian, put back in 388
  // Caesar, master of Rome from his war to the Ides (49 to 44 BC): the throne he holds is the one history gave him (R541)
  if (p.hist === 'caesar' && s.year >= -49 && s.year <= -44) return true;
  // Galba, in a game that met him as the consul of AD 33 (engine/imperialBeats.ts)
  if (s.flags.fourEmperors === 1 && p.praenomen === 'Servius' && p.nomen === 'Sulpicius' && p.cognomen === 'Galba' && p.birthYear < 5) return true;
  return scenarioMan(s, p);
}
/** The man on the throne is not the man history put there (an off-script First Citizen, or the player). */
export function offScriptRuler(s: GameState): Person | undefined {
  const r = ruler(s);
  if (!r) return undefined;
  // as the timeline saw him take it (a man crowned off history's course stays off it when his history's year comes)
  if (s.sflags.tl_throne === r.id && s.sflags.tl_throneOn !== undefined) return s.sflags.tl_throneOn === '1' ? undefined : r;
  return historicalRuler(s, r) ? undefined : r;
}

// ————— the divergence —————

/** The first year the game's history left the real one, and the famous men whose histories left it. */
export function divergence(s: GameState): { since: number; men: string[] } | undefined {
  const since = s.sflags.tl_since;
  if (since === undefined) return undefined;
  const men = Object.keys(s.sflags).filter((k) => k.startsWith('tl_off_')).map((k) => k.slice(7));
  return { since: Number(since), men };
}
/** This famous man's history has left the real one (and how), if it has. */
export const offScript = (s: GameState, key: string): string | undefined => s.sflags[`tl_off_${key}`];

function note(s: GameState, key: string, what: string): void {
  if (s.sflags[`tl_off_${key}`] === undefined) s.sflags[`tl_off_${key}`] = what;
  if (s.sflags.tl_since === undefined || Number(s.sflags.tl_since) > s.year) s.sflags.tl_since = String(s.year);
}
/** A famous man flees Rome on history's day or off it (Marius to Africa in 88 BC): out of the city's affairs until he
 *  returns (recordReturn). He counts as exiled for the censors and the courts while he is away. */
export function recordFlight(s: GameState, p: Person, untilYear: number, historical = false): void {
  if (!p.hist) return;
  s.sflags[`tl_fled_${p.hist}`] = String(s.year);
  p.exiled = true;
  p.exiledUntil = untilYear;
  if (!historical) note(s, p.hist, `fled:${s.year}`);
}
/** He is back in Rome. */
export function recordReturn(s: GameState, p: Person): void {
  if (!p.hist) return;
  delete s.sflags[`tl_fled_${p.hist}`];
  if (p.alive) { p.exiled = false; delete p.exiledUntil; }
}

/** A famous man died off history's course: history gave him a death year two or more years from his. */
export function diedOffScript(s: GameState, key: string): boolean {
  return diedOffScriptP(figure(s, key));
}
/** The same, for a man already in hand (the monthly sweep, which would otherwise search the people once per man). */
function diedOffScriptP(p: Person | undefined): boolean {
  const f = figureOf(p);
  if (!p || p.alive || !f) return false;
  if (f.dies === undefined || p.deathYear === undefined) return false;
  return Math.abs(p.deathYear - f.dies) >= 2;
}
/** He died the death history gave him, about its year, without having worn a purple history never gave him. */
export function diedOnScript(s: GameState, key: string): boolean {
  const p = figure(s, key);
  const f = figureOf(p);
  if (!p || p.alive || !f) return false;
  if (p.offices.some((o) => o.office === 'princeps') && f.reign === undefined && !f.ruler && !f.scripted) return false;
  return !diedOffScript(s, key);
}
/** Caesar's war came in this game and he has not lost it: he leads it now, or it made him master of Rome. What history
 *  hangs on that war (Massilia's surrender, his pardons, Pompey's beach in Egypt, Cato at Utica) asks this (R536). */
export function caesarsWar(s: GameState): boolean {
  if (s.era === 'civil_war' && s.people[s.sflags.cwRebel ?? '']?.hist === 'caesar') return true;
  return heldThrone(s, 'caesar');
}
/** Caesar was killed on the Ides of March of 44 BC, as history has it (or the game never seated him, and nothing in it says
 *  otherwise). Without that day there is no young Caesar with his name and his soldiers, no pact of Three and no Philippi:
 *  what the years after it tell of them asks this first (R584). */
export function idesCame(s: GameState): boolean {
  const c = figure(s, 'caesar');
  return !c || (!c.alive && c.deathYear === -44);
}
/** Caesar marched, and was beaten (engine/era.ts endCivilWar): the Republic has its own history from then on. */
export const caesarLost = (s: GameState): boolean => s.flags.hg_salva !== undefined;
/** The years after the Ides are history's in this game: Caesar won his war (or has not fought it yet), and from April of
 *  44 BC on he was murdered on the day. Where he lost it, or lived, there is no war of his heirs, no Antony in the East,
 *  no Octavian with his name and no Augustus, and nothing dated that rests on them is told (R601). */
export const heirsHistory = (s: GameState): boolean => !caesarLost(s) && (s.year < -44 || (s.year === -44 && s.month < 3) || idesCame(s));
/** He held a post abroad that was Caesar's to give, and has started for home (engine/triumviri.ts idesFallen): until he is
 *  there the days after the Ides reach him on the road, as news (R601). */
export const onIdesRoad = (s: GameState): boolean => s.flags.idesRoad !== undefined && s.year * 12 + s.month < s.flags.idesRoad;
/** Men whose deeds after the Ides are history's only as Caesar's heirs. */
const HEIRS = new Set(['antony', 'octavian', 'agrippa']);
/** Men whose told deaths belong to a war or a proscription that this game may never have had. */
const DEATH_NEEDS: Record<string, (s: GameState) => boolean> = {
  pompey: caesarsWar, pompey_m: caesarsWar, cato: caesarsWar,
  cicero: (s) => s.sflags.triumviri !== undefined,
  pliny: (s) => !offScriptRuler(s), licinius: (s) => !offScriptRuler(s), // Trajan's legate; the man Constantine broke (R542)
};
/** A death history tells in its detail ("stabbed on a beach in Egypt") is not true of a man who wore a purple history
 *  never gave him, or of a man the game has made a fugitive: his end is no longer history's. */
export function toldDeathHolds(s: GameState, p: Person): boolean {
  const f = figureOf(p);
  if (!f || !p.hist) return true;
  if (p.offices.some((o) => o.office === 'princeps') && f.reign === undefined && !f.ruler && !f.scripted) return false;
  if (DEATH_NEEDS[p.hist] && !DEATH_NEEDS[p.hist](s)) return false;
  return !(offScript(s, p.hist)?.startsWith('throne'));
}

/** A dated line or day that has a famous man act as history tells it can be told: the game never seated him (so nothing
 *  contradicts it), or he is alive and free; and, in the Republic's years, no man holds Rome off history's course but
 *  he (a consul's deeds do not happen while Princeps Pompey rules). Pure. */
export function actsAsHistory(s: GameState, key: string): boolean {
  if (HEIRS.has(key) && !heirsHistory(s)) return false;
  if (!known(s, key)) return true;
  if (!isFree(s, key)) return false;
  if (s.year < -27) { const r = offScriptRuler(s); if (r && r.hist !== key) return false; }
  return true;
}

// ————— the premises of dated content —————

export interface Premise {
  /** famous men (keys) who must be alive and free, where the game has seated them */
  alive?: string[];
  /** famous men who must be alive, free and seated (a man the game never seated fails it) */
  present?: string[];
  /** famous men who must have died history's death (a man the game never seated passes) */
  deadAsHistory?: string[];
  /** the man (key) who must hold the throne; null: no man may hold it */
  rules?: string | null;
  /** the Republic must stand (no First Citizen) */
  republic?: boolean;
  /** no man holds the throne off history's course (a usurper, an early First Citizen, the player) */
  noUsurper?: boolean;
  /** the player serves or governs in one of these provinces */
  province?: string[];
  /** anything else the scene rests on */
  test?: (s: GameState) => boolean;
}

/** Does this premise hold in this game now? Pure. */
export function holds(s: GameState, p: Premise): boolean {
  for (const k of p.alive ?? []) if (known(s, k) && !isFree(s, k)) return false;
  for (const k of p.present ?? []) if (!isFree(s, k)) return false;
  for (const k of p.deadAsHistory ?? []) if (known(s, k) && !diedOnScript(s, k)) return false;
  if (p.rules === null && ruler(s)) return false;
  if (typeof p.rules === 'string' && !onThrone(s, p.rules)) return false;
  if (p.republic && !republicStands(s)) return false;
  if (p.noUsurper && offScriptRuler(s)) return false;
  if (p.province && !playerProvinces(s).some((x) => p.province!.includes(x))) return false;
  if (p.test && !p.test(s)) return false;
  return true;
}

/** Every premise the R526 audit put on dated content, by the scene's or the leg's id (for the report and the tests). */
export const GATES: Record<string, Premise> = {};
/** Register a premise for dated content and get its test (for an event's `valid`, a leg's LEAD_OK, a line's guard). */
export function premise(id: string, p: Premise): (s: GameState) => boolean {
  GATES[id] = p;
  return (s: GameState) => holds(s, p);
}
/** Put a premise on events already defined (an event's own `valid`, if any, must hold too). */
export function gateEvents(events: Record<string, { valid?: (s: GameState, c: Record<string, string | number>) => boolean }>, ids: string[], p: Premise): void {
  for (const id of ids) {
    const ev = events[id];
    if (!ev) continue;
    const test = premise(id, p);
    const prev = ev.valid;
    ev.valid = prev ? (s, c) => test(s) && prev(s, c) : (s) => test(s);
  }
}

// ————— the player's province —————

/** The provinces where the player serves or governs now: his legion's, his command's, his governor's staff's, his post's. */
export function playerProvinces(s: GameState): string[] {
  return [s.player.soldier?.province, s.player.command?.province, s.player.staffPost?.province, s.player.post?.province].filter((x): x is string => !!x);
}
/** Where a scenario's pretender raised his standard with his own legions: Galba in Hispania Tarraconensis (Suetonius,
 *  Galba 10), Constantine in Gaul and Britain with his father's army (Lactantius, On the Deaths of the Persecutors 24). */
const PRETENDER_HOME: Record<string, string[]> = { nero: ['hispania_citerior'], constantine: ['gallia_transalpina', 'britannia'] };
/** The provinces a rebel rises in: the one he governs, and where a scenario's pretender raised his standard. */
export function rebelProvinces(s: GameState, rebelId: string): string[] {
  const r = s.people[rebelId];
  if (!r) return [];
  const out: string[] = [];
  if (r.hist === 'constantine') out.push(...PRETENDER_HOME.constantine);
  else if (scenarioMan(s, r)) out.push(...(PRETENDER_HOME[s.sflags.scenario ?? ''] ?? []));
  for (const prov of playerProvinces(s)) if (governorOf(s, prov)?.id === rebelId && !out.includes(prov)) out.push(prov);
  return out;
}
/** The player's own province, if the rebel rises in it. */
export function risingHere(s: GameState, rebelId: string): string | undefined {
  if (rebelId === s.playerId) return undefined;
  const home = rebelProvinces(s, rebelId);
  return playerProvinces(s).find((p) => home.includes(p));
}

// ————— dated risings history fixes to a province (the year AD 68–69) —————

export interface Rising {
  id: string;
  year: number;
  month: number;
  /** the man who rises, by name, and his key if the game seats him */
  who: string;
  hist?: string;
  provinces: string[];
  /** the line all Rome hears */
  news: string;
  /** what the scene says of the rising in the player's province */
  here: string;
  /** what it costs to swear to him, when he is no man of the game with an opinion to give */
  withHint?: string;
  /** true while the history the line tells is the game's */
  ok: (s: GameState) => boolean;
}
const flavian = (s: GameState): boolean => s.flags.fourEmperors === 1;
// Vindex rose in Gaul in March 68 and wrote to Galba; the Rhine legions under Verginius Rufus crushed him at Vesontio in
// May, and he killed himself (Plutarch, Galba 4–6; Dio 63.22–25; Suetonius, Nero 40–41). The legions of Lower Germany
// hailed Vitellius on 2 January 69 (Tacitus, Histories 1.57). The prefect of Egypt had his legions swear to Vespasian on
// 1 July 69, and Judaea and Syria followed within days (Tacitus, Histories 2.79–81; Suetonius, Vespasian 6).
export const RISINGS: Rising[] = [
  { id: 'vindex', year: 68, month: 2, who: 'Vindex', provinces: ['gallia_transalpina'], ok: (s) => flavian(s) && !!ruler(s),
    news: 'News from Gaul: Gaius Julius Vindex, governor of Lugdunensis and a Gaul of the old royal blood, has risen against Nero with the levies of the Gallic peoples, and has written to Galba in Spain to take the lead.',
    here: 'Gaius Julius Vindex, the governor of Lugdunensis, has risen against Nero with the Gallic levies, and his riders are in the towns of your province asking the garrisons to declare for him. The legions of the Rhine have not moved yet.' },
  { id: 'vitellius', year: 69, month: 0, who: 'Vitellius', hist: 'vitellius', provinces: ['gallia_transalpina'], ok: (s) => flavian(s) && isFree(s, 'vitellius'),
    news: 'On the second of January the legions of the Rhine tear down Galba\'s images and hail their own general, Aulus Vitellius, emperor.',
    here: 'On the second of January the legions of the Rhine tear down Galba\'s images and hail their own general, Aulus Vitellius. His officers are already counting the cohorts that will march on Italy, and yours is among them.' },
  { id: 'vespasian', year: 69, month: 6, who: 'Vespasian', hist: 'vespasian', provinces: ['syria', 'aegyptus'], ok: (s) => flavian(s) && isFree(s, 'vespasian') && !onThrone(s, 'vespasian'),
    news: 'On the first of July the legions in Egypt swear to Vespasian, and those in Judaea and Syria follow within days. Mucianus, the governor of Syria, sets out for Italy with the eastern army.',
    here: 'On the first of July the legions in Egypt swear to Vespasian, and the army in Judaea hails him in his own camp days later. Mucianus is gathering the eastern legions for the march on Italy, and every camp in your province is being asked to swear.' },
  // R545d: Postumus, governor on the lower Rhine, after Valerian was taken; Saloninus and his guardian Silvanus given up at
  // Cologne (Zosimus 1.38; Zonaras 12.24; Historia Augusta, Thirty Tyrants 3). What followed is engine/galliae.ts.
  { id: 'postumus', year: 260, month: 8, who: 'Postumus', provinces: ['gallia_transalpina', 'britannia', 'hispania_citerior', 'hispania_ulterior'],
    ok: (s) => onThrone(s, 'gallienus') || onThrone(s, 'valerian'), withHint: 'You stay where you are, under Postumus, and it will be held against you in Rome when you come home',
    news: 'The army of the lower Rhine has hailed its general, Postumus, emperor. He had shared out among his men the plunder they took back from the Franks; the prefect Silvanus, who kept the emperor\'s young son Saloninus at Cologne, ordered them to hand it in. They have besieged Cologne, and the town has given up both, and both are dead. Gaul and the Rhine obey Postumus.',
    here: 'The army of the lower Rhine has hailed its general, Postumus. The emperor\'s young son Saloninus and his guardian were given up to him at Cologne, and are dead. Now his letter has come to your province, with a new face on the seal. He does not mean to march on Rome, it says. He means to keep the Franks out, which somebody must. The towns have sworn already.' },
];

// ————— each month —————

/** Called each month (engine/era.ts checkEra): record the throne and the famous men's divergences, and queue the dated
 *  risings in the player's own province. */
export function timelineMonthly(s: GameState): void {
  const first = s.sflags.tl_init === undefined;
  s.sflags.tl_init = '1';
  // the throne
  const holder = s.princepsId ?? '';
  if (s.sflags.tl_throne !== holder) {
    s.sflags.tl_throne = holder;
    s.sflags.tl_throneAt = `${s.year}:${s.month}`;
    const r = holder ? s.people[holder] : undefined;
    const on = !!r && (first || historicalRuler(s, r));
    s.sflags.tl_throneOn = on ? '1' : '0';
    if (r && !on) note(s, r.hist ?? (r.id === s.playerId ? 'player' : 'throne'), r.hist ? `throne:${s.year}` : `${r.id}:${s.year}`);
  }
  // the famous men: a death off history's course, an exile; a flight ends with his death or a recall
  for (const p of Object.values(s.people)) {
    if (!p.hist) continue;
    if (hasFled(s, p.hist) && (!p.alive || !p.exiled)) delete s.sflags[`tl_fled_${p.hist}`];
    if (s.sflags[`tl_off_${p.hist}`] !== undefined) continue;
    if (!p.alive && diedOffScriptP(p)) note(s, p.hist, `died:${p.deathYear}`);
    else if (p.alive && p.exiled && !hasFled(s, p.hist)) note(s, p.hist, `exiled:${s.year}`);
  }
  // the risings history dates to a province
  for (const r of RISINGS) {
    if (s.year !== r.year || s.month < r.month || s.flags[`tl_rising_${r.id}`] || !r.ok(s)) continue;
    s.flags[`tl_rising_${r.id}`] = 1;
    log(s, r.news, 'war');
    const prov = playerProvinces(s).find((p) => r.provinces.includes(p));
    if (prov) s.pending.push({ eventId: 'tl_rising', ctx: { kind: 'script', id: r.id, prov } });
  }
  // Vindex's end, when his rising was told (Plutarch, Galba 6; Dio 63.24)
  if (s.flags.tl_rising_vindex && !s.flags.tl_vindexEnd && s.year === 68 && s.month >= 4 && flavian(s)) {
    s.flags.tl_vindexEnd = 1;
    log(s, 'The legions of the Rhine under Verginius Rufus have cut Vindex\'s Gauls to pieces before Vesontio, and Vindex has killed himself. The soldiers offered Verginius the throne; he refused it, and said the Senate and people must choose.', 'war');
  }
}

/** The name a scene gives a rising's man. */
export function risingWho(s: GameState, id: string): string {
  const r = RISINGS.find((x) => x.id === id);
  const p = r?.hist ? figure(s, r.hist) : undefined;
  return p ? shortName(p) : r?.who ?? 'the rebel';
}
