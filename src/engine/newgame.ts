import { entryMonth, marchYear } from './romanYear';
import { birthChristianChance, setStatus } from './faithState';
import type { Background, Faction, Family, GameRules, GameState, Person, Stats, Look } from './types';
import { GENTES, gensOf, gentesFor, PRAENOMINA_M, femaleName } from '../data/names';
import { BIRTH_TRAITS, TRAITS } from '../data/traits';
import { PROVINCES } from '../data/world';
import { begunIn, boyhoodOf, scenarioOf, SCENARIOS, SCENARIO_BY_ID, TRAJAN, type Scenario } from '../data/scenarios';
import { chance, clamp, gauss, pick, randInt, rand, shuffle } from './rng';
import { addOpinion, fullName, log, newId, orderDaughters, spaceBirths, STAT_KEYS, WED_AGE } from './util';
import { fillMagistratesForYear } from './elections';
import { enlist } from './soldierState';
import { peopleTheMess } from './castellumState';
import { initReligion } from './religionState';
import { HANNIBAL_BEGINS, HIST_WARS } from '../data/histwars';
import { OFFICES } from '../data/offices';
import { OFFICE_ENDS } from '../data/imperium';
import { CONTEMPORARIES, famousNames, figuresFor, fateOf, bioScenarioOf, figureOf, houseNameOk, interludeYear, LATER_LISTS, namesakeClash, nomenKey, OWN_LIST, sameMan, START_BIOS, type Figure } from '../data/contemporaries';
import { eponyms, isFastiMan, prepareFasti } from './fasti';
import { fastiIn } from '../data/fasti';
import { seatChiefPriest } from './historyLock';
import { INTERLUDE_FIGURES } from '../data/interludes';
import { startingDiplomas } from './education';
import { remember } from './rivalState';
import { beginWardship, pickGuardian } from './childState';
import { leftAlone, tookOf, toMan } from './solusState';
import { DEFAULT_RULES } from './rules';
import { seedForeign } from './foreignState';
import { inheritTie } from './tieAbroad';
import { beginAvitum, HEIRS } from './avitumState';
import { newTongues, townTongue } from './linguae';
import { bornAt, mayBeAlone, patria } from './origoState';
import { freedAge, makePatron, SERVILE } from './libertusState';
import { army, commandStart, IN_COMMAND, IN_OFFICE, IN_STAFF, legateStart, makeCenturion, officeStart, seatOfficer } from './inOffice';

export const SAVE_VERSION = 18;

export interface NewGameOptions {
  praenomen: string;
  nomen: string;
  cognomen?: string;
  background: Background;
  difficulty?: GameState['difficulty'];
  seed?: number;
  traits?: string[];
  /** start date (data/scenarios.ts); default the Gracchan age */
  scenario?: string;
  /** the faith you were raised in (the Empire only): chosen, or left to the odds of your birth */
  faith?: 'pagan' | 'christian' | 'fate';
  /** begin as a boy (3 to 13) under a guardian, rather than at sixteen (engine/childhood.ts); Roman houses only; or at
   *  IN_OFFICE (30), a man already in office (engine/inOffice.ts), where the birth and the year allow it; IN_COMMAND (40), a general with a war (engine/inCastris.ts); IN_STAFF (31), a legate in another man's (engine/columna.ts) */
  startAge?: number;
  /** the face made on the new-game screen (ui/lookEditor.tsx); none: left to blood and fashion */
  look?: Look;
  /** where he was born and of what people, from the pages of the birthplace and the family (engine/origo.ts, R870); left out, a game goes on as it always did */
  origin?: import('./origoState').Origin;
  /** the dials on the new-game screen (engine/rules.ts); any left out are ordinary */
  rules?: Partial<GameRules>;
  /** the war that his house won before him, brought from Conquest (engine/conquest/domum.ts); for a house of consuls only */
  avitum?: import('./avitumState').Legacy;
  /** a boy who begins in the start's earlier year, where it has one (data/scenarios.ts boyhood) */
  boyhood?: boolean;
  /** what the player has been told in earlier games (engine/told.ts), kept by the page; none: nothing is held back */
  heard?: Record<string, number>;
}

/** Full names the player cannot take in this game: those of the famous men whose lives touch his (born before he is
 *  old, not dead before he is born), and of the scenario's emperor and pretender. */
function reservedNames(scenario?: string): Set<string> {
  const sc = scenarioOf(scenario);
  const key = (p: string, n: string, c?: string) => `${p}|${nomenKey(n)}|${c ?? ''}`;
  const out = new Set<string>();
  for (const [list, figures] of [...Object.entries(CONTEMPORARIES), ...Object.entries(INTERLUDE_FIGURES)]) for (const f of list === OWN_LIST && sc.id !== OWN_LIST ? [] : figures) {
    if (f.born <= sc.year + 70 && (f.dies ?? f.born + 80) >= sc.year - 16) out.add(key(f.praenomen, f.nomen, f.cognomen));
  }
  for (const r of [sc.princeps ?? (sc.npcPrinceps ? TRAJAN : undefined), sc.pretender]) if (r) out.add(key(r.praenomen, r.nomen, r.cognomen));
  return out;
}

/** The praenomen the player will bear. Two living men of exactly the same name read as one man in the lists: if
 *  history gave the player's full name to a famous Roman of his lifetime (or to the scenario's emperor), the famous
 *  man keeps it and the player takes the first praenomen that is free. Ordinary Romans who share his name are renamed
 *  instead (createNewGame), so this is the only change to his name, and the new-game form can show it beforehand. */
export function playerPraenomen(o: { praenomen: string; nomen: string; cognomen?: string; scenario?: string }): string {
  const taken = reservedNames(o.scenario);
  const free = (p: string) => !taken.has(`${p}|${nomenKey(o.nomen)}|${o.cognomen ?? ''}`);
  return free(o.praenomen) ? o.praenomen : PRAENOMINA_M.find(free) ?? o.praenomen;
}

/** Backgrounds that can begin in boyhood: the houses of Rome, not the heir (whose father lives) or the soldiers. */
export const CHILD_START_OK = (b: Background) => !['heir', 'miles', 'socius', 'provincial', 'libertus'].includes(b);

export const BACKGROUNDS: Record<Background, { name: string; desc: string; money: number; prestige: number; patrician: boolean; stats: Partial<Stats>; faction: Faction; clients: number; popularity: number; equestrian: boolean; properties: string[] }> = {
  patrician: {
    name: 'Old Patrician House', desc: 'Your house is patrician, one of the oldest names in Rome, and its masks fill the atrium — but the family fortune has dwindled. Great name, thin purse. Patricians may never be tribunes of the plebs.',
    money: 18_000, prestige: 55, patrician: true, stats: { oratory: 5, learning: 5 }, faction: 'optimates', clients: 40, popularity: 10, equestrian: false, properties: ['farm'],
  },
  nobilis: {
    name: 'Plebeian Nobility', desc: 'Your grandfather was consul, and his mask hangs in your atrium. Your house is rich, respected and well-connected: Rome has always looked to houses like yours for its consuls.',
    money: 45_000, prestige: 40, patrician: false, stats: { oratory: 4, stewardship: 4 }, faction: 'moderates', clients: 30, popularity: 12, equestrian: true, properties: ['farm', 'insula'],
  },
  novus: {
    name: 'Equestrian New Man', desc: 'A wealthy knight from a country town. No ancestor ever held office in Rome — the nobles will sneer at the novus homo. Your money talks.',
    money: 95_000, prestige: 0, patrician: false, stats: { stewardship: 6, intrigue: 3 }, faction: 'moderates', clients: 10, popularity: 6, equestrian: true, properties: ['farm', 'workshop', 'vineyard'],
  },
  miles: {
    name: 'Conscript from the Levy', desc: 'A farmer\'s son from the hills, taken by the levy. You start in the ranks of a legion, with a few coins, a borrowed sword and seven tentmates. Rise to centurion and first spear, and from there into the equestrian order and the Forum. (Hard, a story of rags to riches)',
    money: 120, prestige: 0, patrician: false, stats: { martial: 5 }, faction: 'populares', clients: 0, popularity: 3, equestrian: false, properties: [],
  },
  heir: {
    name: 'Heir of a Great House', desc: 'Your father is consul this year, and four consuls look down from the masks in your atrium. You start with his name, his friends and an allowance; he keeps the fortune and has plans for your marriage and your politics. When he dies, his fortune, his clients and his enemies are yours. (Easy, but your father is watching)',
    money: 6_000, prestige: 70, patrician: false, stats: { oratory: 4, intrigue: 2 }, faction: 'optimates', clients: 15, popularity: 14, equestrian: false, properties: [],
  },
  socius: {
    name: 'Italian Ally', desc: 'A Samnite or Marsian farmer\'s son, levied into the allied cohorts. You fight Rome\'s wars like a Roman, but you are not a citizen: no vote, no office, and the Roman officers can flog you as they please. Win the citizenship by valour, by long service, or when Rome is finally made to share it. (Very hard)',
    money: 90, prestige: 0, patrician: false, stats: { martial: 5, stewardship: 1 }, faction: 'populares', clients: 0, popularity: 1, equestrian: false, properties: [],
  },
  provincial: {
    name: 'Provincial Auxiliary', desc: 'A Thracian, Gaul or Spaniard who has signed on for twenty-five years in the auxiliary cohorts. Serve out your time, or win a crown on the field, and you go home a Roman citizen. Your sons could sit in the Senate; in this Empire, provincials have risen higher still. (Very hard)',
    money: 100, prestige: 0, patrician: false, stats: { martial: 5, intrigue: 1 }, faction: 'moderates', clients: 0, popularity: 1, equestrian: false, properties: [],
  },
  libertus: {
    name: 'Freedman', desc: 'Libertus. You were born a slave, and this morning you are free. You take your master\'s two names and keep your own for a third; he is your patron now, and has a claim on you for life. No magistracy, no Senate, no legion, and no great house will marry you. But a freedman can grow rich, and a son born to him from today is freeborn: Horace\'s father was a freedman. (Hard, and the ladder is your son\'s)',
    money: 500, prestige: 0, patrician: false, stats: { stewardship: 4, intrigue: 3 }, faction: 'moderates', clients: 0, popularity: 4, equestrian: false, properties: [],
  },
  plebs: {
    name: 'Son of the Subura', desc: 'Born in a cramped tenement, son of a shopkeeper. You have nothing but your wits — and the friendship of the street. (Hard)',
    money: 600, prestige: 0, patrician: false, stats: { intrigue: 4, martial: 4 }, faction: 'populares', clients: 0, popularity: 18, equestrian: false, properties: [],
  },
};

/** A background's line for the chosen start date: BACKGROUNDS' desc is the Republic's; under the emperors some lines
 *  change (there are no "natural rulers of the Republic" in AD 68, and an heir's father was consul years ago, not this
 *  year: createNewGame seats him so). The new-game screen and any text that quotes the blurb should call this. */
export function backgroundDesc(k: Background, scenario?: string, centurion = false): string {
  if (centurion && k === 'miles') return 'A farmer\'s son from the hills, taken by the levy when you were a boy. Now you have eighty men, a tent of your own and a stick of vine wood. First spear is above you, and above that the equestrian order and the Forum. (Hard, a story of rags to riches)'; // the borrowed sword was twelve years ago (R852)
  const sc = scenarioOf(scenario);
  const base = BACKGROUNDS[k].desc;
  if (sc.era !== 'principate') return base;
  const late = sc.year >= 284;
  switch (k) {
    case 'provincial':
      return sc.year < 212 ? base : 'A Thracian, Gaul or Spaniard who has signed on for twenty-five years in a cohort on the frontier. You are a Roman citizen, like everybody else, and it has not made the soup any thicker. But men who began as you have begun are generals now, and one or two of them have been emperors. (Very hard)';
    case 'libertus':
      return `${base.replace(' (Hard, and the ladder is your son\'s)', '').replace('No magistracy, no Senate, no legion, and', 'No magistracy, no Senate, no legion, unless Caesar himself should one day give you the gold ring; and')} Freed at thirty, with the proper form, you are a citizen. Freed younger, among friends, you are only a Latin: you make no will, and all you have goes to your patron when you die, unless you win the citizenship first. (Hard, and the ladder is your son\'s)`;
    case 'nobilis':
      return late
        ? 'Your grandfather was consul. Your house is rich, respected and well-connected: one of the great senatorial clans of Rome, whose sons govern provinces and hold the old offices while soldiers make the emperors.'
        : 'Your grandfather was consul. Your house is rich, respected and well-connected: the old senatorial nobility, whom the Princeps courts, honours and watches.';
    case 'patrician':
      return 'Your ancestors sat in the first Senate of Rome, and few such houses are left: the emperors make new patricians to fill the old priesthoods. But your family fortune has dwindled. Great name, thin purse. Patricians may never be tribunes of the plebs.';
    case 'heir':
      return 'Your father was consul four years ago, chosen with the Princeps\' favour, and four consuls look down from the masks in your atrium. You start with his name, his friends and an allowance; he keeps the fortune and has plans for your marriage and your politics. When he dies, his fortune, his clients and his enemies are yours. (Easy, but your father is watching)';
    default:
      return base;
  }
}

function randomStats(s: GameState, base = 4, spread = 3): Stats {
  const st = {} as Stats;
  for (const k of STAT_KEYS) st[k] = clamp(Math.round(base + gauss(s) * spread * 0.6), 0, 18);
  return st;
}

function randomTraits(s: GameState, n: number): string[] {
  const out: string[] = [];
  const pool = shuffle(s, [...BIRTH_TRAITS]);
  for (const t of pool) {
    if (out.length >= n) break;
    const opp = TRAITS[t].opposite;
    if (opp && out.includes(opp)) continue;
    out.push(t);
  }
  return out;
}

/** The hunger that decides whether a man stands for office agrees with the word on his card (R534). Rolls no dice. */
export function matchHunger(p: Person): void {
  if (p.hist) return;
  if (p.traits.includes('ambitious')) p.ambition = Math.max(p.ambition, 0.65);
  else if (p.traits.includes('content')) p.ambition = Math.min(p.ambition, 0.35);
}

/** A provincial's mother is of his own people, not of a senator's house: names cut on the stones of the women of Spain,
 *  the Danube, the Rhine and Dacia, by the kin she has across the frontier or the province of the levy. Rolls no dice. */
const NATIVE_WOMEN: Record<string, [string, string]> = {
  batavian_kin: ['Louba', 'Louba'], across_danube: ['Zia', 'Zia'], hispania_citerior: ['Ambata', 'Boutia'], pannonia: ['Adnamata', 'Ategnata'],
};
function nativeMother(s: GameState, prov: string): void {
  const m = s.people[s.people[s.playerId].motherId ?? ''];
  const names = NATIVE_WOMEN[s.sflags.tieAbroad ?? ''] ?? NATIVE_WOMEN[prov];
  if (m && names) m.nomen = names[m.birthMonth % 2];
}

export function makePerson(s: GameState, opts: Partial<Person> & { familyId: string; gender: 'm' | 'f'; birthYear: number; nomen: string; /** a real man of the fasti, named on purpose (engine/fasti.ts) */ keepName?: boolean }): Person {
  const p: Person = {
    id: newId(s),
    praenomen: opts.gender === 'm' ? opts.praenomen ?? pick(s, PRAENOMINA_M) : '',
    nomen: opts.nomen,
    cognomen: opts.cognomen,
    gender: opts.gender,
    birthYear: opts.birthYear,
    birthMonth: opts.birthMonth ?? randInt(s, 0, 11),
    familyId: opts.familyId,
    alive: true,
    stats: opts.stats ?? randomStats(s),
    traits: opts.traits ?? randomTraits(s, randInt(s, 1, 3)),
    faction: opts.faction ?? 'moderates',
    dignitas: opts.dignitas ?? 0,
    health: opts.health ?? randInt(s, 70, 100),
    childrenIds: [],
    opinion: opts.opinion ?? 0,
    offices: [],
    senator: false,
    ambition: opts.ambition ?? rand(s),
    fatherId: opts.fatherId,
    motherId: opts.motherId,
  };
  if (s.stats?.monthsPlayed && opts.ambition === undefined) matchHunger(p); // in play; at the start, createNewGame does it for everyone
  // Romans shared names freely, but two living men called exactly the same read as one man in the lists:
  // a newcomer whose full name is taken gets another praenomen (famous men keep theirs)
  if (p.gender === 'm' && !opts.hist && !opts.keepName) {
    const key = (x: Person) => `${x.thrown ?? x.praenomen}|${nomenKey(x.nomen)}|${x.cognomen ?? ''}`;
    // and, for a man whose praenomen was drawn at random, every famous man of any age (Nero or a famous man being seated is named on purpose)
    const taken = new Set([...Object.values(s.people).filter((x) => x.alive && x.gender === 'm').map(key), ...(opts.praenomen === undefined ? famousNames(s.sflags.scenario) : [])]);
    for (let i = 0; i < 6 && taken.has(key(p)); i++) p.praenomen = pick(s, PRAENOMINA_M);
    // six throws can all land on a living cousin's name: take one nobody of the house bears, without a die, while there is one
    if (opts.praenomen === undefined && taken.has(key(p))) {
      const free = PRAENOMINA_M.filter((x) => !taken.has(`${x}|${nomenKey(p.nomen)}|${p.cognomen ?? ''}`));
      if (free.length) p.praenomen = evenly(free, p.birthYear + p.nomen.length);
    }
    // a crowded house can run out of free names: a living cousin's name will do, a famous man's will not (R527)
    if (opts.praenomen === undefined && famousNames(s.sflags.scenario).has(key(p))) {
      const free = PRAENOMINA_M.filter((x) => !famousNames(s.sflags.scenario).has(`${x}|${nomenKey(p.nomen)}|${p.cognomen ?? ''}`));
      if (free.length) p.praenomen = evenly(free, p.birthYear + p.nomen.length); // without a die
    }
  }
  if (p.gender === 'm' && !opts.hist && !opts.keepName) { const name = usual(s, p, p.praenomen === opts.praenomen); if (name !== p.praenomen) { p.thrown = p.praenomen; p.praenomen = name; } }
  s.people[p.id] = p;
  return p;
}

const RARE = ['Aulus', 'Decimus', 'Servius', 'Tiberius', 'Manius', 'Spurius', 'Sextus'];
/** A house gives its sons the few names it always gave: no Servius Porcius, no Publius Metellus. If living men bear all of these, one of the
 *  common names does; without a die, so that no life goes otherwise by it. A name that was given to him stays, if no living man has it. */
function usual(s: GameState, p: Person, given: boolean): string {
  const own = gensOf(p.nomen, s.year)?.praenomina; if (!own) return p.praenomen;
  const key = (x: string): string => `${x}|${nomenKey(p.nomen)}|${p.cognomen ?? ''}`, taken = new Set([...Object.values(s.people).filter((x) => x.alive && x.gender === 'm').map((x) => `${x.praenomen}|${nomenKey(x.nomen)}|${x.cognomen ?? ''}`), ...(given ? [] : famousNames(s.sflags.scenario))]); // the emperor himself, seated by his name, is one of the famous (R819)
  if (!taken.has(key(p.praenomen)) && (given || own.includes(p.praenomen))) return p.praenomen;
  const free = own.filter((x) => !taken.has(key(x))), common = PRAENOMINA_M.filter((x) => !RARE.includes(x) && !taken.has(key(x)));
  return free.length ? evenly(free, p.birthYear + p.nomen.length) : common.length && (RARE.includes(p.praenomen) || taken.has(key(p.praenomen))) ? evenly(common, p.birthYear + p.nomen.length) : p.praenomen;
}

/** One of a list by a number that may be below zero (a year BC), without a die. */
const evenly = <T>(list: readonly T[], n: number): T => list[((n % list.length) + list.length) % list.length];

/** A save from before round 536 can hold men with no praenomen (born BC into a crowded house): each gets one now, one
 *  no living man of his name has if there is such. */
export function nameTheNameless(s: GameState): void {
  const name = (x: Person) => `${x.praenomen}|${x.nomen}|${x.cognomen ?? ''}`;
  const people = Object.values(s.people);
  for (const p of people) {
    if (p.gender !== 'm' || p.praenomen || p.hist || s.sflags[`fastiMan_${p.id}`]) continue; // no source gives a late consul's (data/fasti.ts)
    const taken = new Set([...people.filter((x) => x.alive && x.praenomen).map(name), ...famousNames(s.sflags.scenario)]);
    const free = PRAENOMINA_M.filter((x) => !taken.has(`${x}|${p.nomen}|${p.cognomen ?? ''}`));
    p.praenomen = evenly(free.length ? free : PRAENOMINA_M, p.birthYear + p.nomen.length);
  }
}

/** No record says he held an office that was no longer filled (data/imperium.ts OFFICE_ENDS, R545d); his dice and his name are the same. */
/** The last pair of private men was named in 22 BC; the four censors after them were emperors, or colleagues of one. */
const wasFilled = (office: string, year: number): boolean => !(office === 'censor' && year > -22) && year <= (OFFICE_ENDS[office] ?? Infinity);
/** Simulates the past career of an NPC so the world starts populated with ex-magistrates. */
function backfillCareer(s: GameState, p: Person, fam: Family): void {
  const ladder: [string, number, number][] = [
    ['military_tribune', 21, 0.7],
    ['quaestor', 31, 0.45 + fam.prestige / 300],
    ['aedile', 37, 0.3],
    ['praetor', 40, 0.45],
    ['consul', 43, 0.3 + fam.prestige / 400],
    ['censor', 50, 0.15],
  ];
  const a = s.year - p.birthYear;
  let reached = true;
  for (const [office, minAge, prob] of ladder) {
    if (!reached) break;
    if (a < minAge + 1) break;
    if (office === 'aedile' && !chance(s, prob)) continue; // aedileship is optional
    if (!chance(s, prob * (0.6 + p.ambition * 0.6))) {
      if (office !== 'military_tribune') reached = false;
      continue;
    }
    const year = p.birthYear + minAge + randInt(s, 0, Math.max(0, Math.min(4, a - minAge - 1)));
    if (year >= s.year) break;
    if (wasFilled(office, year)) p.offices.push({ office, year });
    if (office === 'quaestor' || office === 'aedile' || office === 'praetor' || office === 'consul' || office === 'censor') p.senator = true;
    p.dignitas += { military_tribune: 8, quaestor: 20, aedile: 25, praetor: 45, consul: 100, censor: 120 }[office] ?? 0;
  }
  if (!p.senator && fam.prestige > 40 && a > 35 && chance(s, 0.4)) p.senator = true; // enrolled by censors
  if (!fam.patrician && a > 28 && a < 45 && chance(s, 0.2 * p.ambition)) {
    const y = p.birthYear + randInt(s, 28, Math.min(a - 1, 40));
    if (y < s.year) {
      if (wasFilled('tribune_plebs', y)) p.offices.push({ office: 'tribune_plebs', year: y });
      p.dignitas += 18;
    }
  }
}

function createGensFamily(s: GameState, g: (typeof GENTES)[number]): Family {
  const fam: Family = {
    id: newId(s, 'f'),
    nomen: g.nomen,
    // a house name out of its years is not given (no Gracchi after 121 BC, no Bibulus before Caesar's colleague)
    // (drawn from the whole list, so the dice fall as before; a name out of its years gives way to one in them, or none)
    cognomen: ((c) => (c === undefined || houseNameOk(g.nomen, c, s.year) ? c : g.cognomina.find((x) => houseNameOk(g.nomen, x, s.year))))(g.cognomina.length ? pick(s, g.cognomina) : undefined),
    patrician: g.patrician,
    prestige: g.prestige + randInt(s, -10, 10),
    wealth: Math.round(g.wealth * (0.6 + rand(s) * 0.8)),
    faction: g.faction,
    relation: randInt(s, -15, 15),
  };
  s.families[fam.id] = fam;
  const praen = g.praenomina ?? [...PRAENOMINA_M];
  const fac = (): Faction => (chance(s, 0.8) ? g.faction : pick(s, ['optimates', 'populares', 'moderates'] as Faction[]));
  // Head of house, maybe a brother, and a cadet line.
  const heads = randInt(s, 1, 3);
  const girls: Person[] = []; // of all the brothers' lines, so no two cousins are both 'Maior'
  for (let h = 0; h < heads; h++) {
    const headAge = randInt(s, 34, 66);
    const head = makePerson(s, {
      familyId: fam.id, gender: 'm', birthYear: s.year - headAge, nomen: g.nomen, cognomen: fam.cognomen,
      praenomen: pick(s, praen), faction: fac(), stats: randomStats(s, 6, 4),
    });
    head.opinion = fam.relation + randInt(s, -10, 10);
    backfillCareer(s, head, fam);
    if (h === 0) fam.headId = head.id;
    // Wife from another (unnamed) house
    if (chance(s, 0.85)) {
      const wifeGens = pick(s, gentesFor(s.year));
      const wifeBorn = head.birthYear + randInt(s, 8, 18);
      const wife = makePerson(s, {
        familyId: fam.id, gender: 'f', birthYear: Math.min(wifeBorn, s.year - WED_AGE - 1), nomen: femaleName(wifeGens.nomen),
      });
      wife.spouseId = head.id;
      head.spouseId = wife.id;
      const kids = randInt(s, 0, 4);
      // eldest first, so the 'Maior' is the elder sister
      const births = Array.from({ length: kids }, () => wifeBorn + randInt(s, 17, 36)).sort((a, b) => a - b);
      for (const by of births) {
        if (by >= s.year) continue;
        const male = chance(s, 0.5);
        const kid = makePerson(s, {
          familyId: fam.id, gender: male ? 'm' : 'f', birthYear: by, nomen: male ? g.nomen : femaleName(g.nomen),
          cognomen: male ? fam.cognomen : undefined, praenomen: male ? pick(s, praen) : undefined,
          faction: fac(), fatherId: head.id, motherId: wife.id,
        });
        kid.opinion = fam.relation + randInt(s, -10, 10);
        head.childrenIds.push(kid.id);
        wife.childrenIds.push(kid.id);
        if (male) backfillCareer(s, kid, fam); else girls.push(kid);
      }
    }
  }
  orderDaughters(girls);
  return fam;
}

export function createNewGame(opts: NewGameOptions): GameState {
  const seed = opts.seed ?? Math.floor(Math.random() * 2 ** 31);
  // a boy may begin before the start's own year (R879)
  const early = !!opts.boyhood && !!scenarioOf(opts.scenario).boyhood && CHILD_START_OK(opts.background) && (opts.startAge ?? 16) < 12;
  const sc = early ? boyhoodOf(scenarioOf(opts.scenario)) : scenarioOf(opts.scenario);
  const s: GameState = {
    version: SAVE_VERSION,
    seed,
    rng: seed,
    year: sc.year,
    month: entryMonth(sc.year), // a year opens with its consuls: on the Ides of March before 153 BC (engine/romanYear.ts)
    era: sc.era,
    difficulty: opts.difficulty ?? 'normal',
    rules: { ...DEFAULT_RULES, ...opts.rules },
    playerId: '',
    playerFamilyId: '',
    people: {},
    families: {},
    player: {
      money: 0, influence: 10, popularity: 10, stress: 10, actionsLeft: 3, clients: 0, properties: [], inRome: true,
      houseHistory: [], generation: 1, gloryTotal: 0, achievements: [], favours: [], repetundaeRisk: 0, bribeRisk: 0,
      standing: { optimates: 0, populares: 0, moderates: 0 }, triumphs: 0, lastStudy: {},
    },
    world: {
      treasury: 6_000_000, stability: 68, plebUnrest: 42, alliesDiscontent: 38, corruption: 35, grain: 62,
      militaryStrength: 55, slaveUnrest: 30, popularPower: 35, wars: [],
    },
    senate: { seats: { optimates: 135, moderates: 105, populares: 60 }, history: [] },
    laws: [],
    provinces: {},
    pending: [],
    log: [],
    flags: { ...(marchYear(sc.year) ? { seatedYear: sc.year } : {}), stagesOn: 1, ...(early ? { boyhood: 1 } : {}) }, // a young man's list opens to him by stages (gradusState.ts, R877)
    sflags: {},
    ...(opts.heard ? { heard: { ...opts.heard } } : {}),
    nextId: 1,
    magistrates: {},
    electedNext: {},
    stats: { monthsPlayed: 0, electionsWon: 0, electionsLost: 0, lawsPassed: 0, battlesWon: 0, trialsWon: 0 },
  };
  for (let i = 0; i < 4; i++) rand(s); // warm up
  s.sflags.scenario = sc.id;
  s.sflags.garrison = sc.garrison;
  Object.assign(s.world, sc.world);
  if (sc.seats) s.senate.seats = { ...sc.seats };
  // laws already in force carry the year history gave them (or a plausible one)
  const HIST_YEAR: Record<string, number> = { lex_frumentaria: -123, lex_repetundae: -149, lex_tabellaria: -139, lex_militaris: -107, lex_civitate: -90, lex_cornelia_magistratibus: -81, lex_gabinia: -67, lex_ambitus: -181, lex_maiestas: -103, lex_viae: -123, lex_aqua: -144, lex_claudia: -218, lex_publicani: -123, lex_aurelia: -70, lex_papia: -65 };
  for (const id of sc.laws) s.laws.push({ id, enactedYear: HIST_YEAR[id] !== undefined && HIST_YEAR[id] < sc.year ? HIST_YEAR[id] : sc.year - randInt(s, 3, 40), proposerId: '' });

  for (const g of gentesFor(s.year)) createGensFamily(s, g);

  // Player house
  const bg = BACKGROUNDS[opts.background];
  // a freedman's third name is the name he had as a slave; his freeborn sons do not take it
  if (opts.background === 'libertus' && !opts.cognomen) opts = { ...opts, cognomen: pick(s, SERVILE) };
  const fam: Family = {
    id: newId(s, 'f'), nomen: opts.nomen, cognomen: opts.background === 'libertus' ? undefined : opts.cognomen, patrician: bg.patrician, prestige: bg.prestige,
    wealth: bg.money, faction: bg.faction, relation: 100, isPlayer: true,
  };
  s.families[fam.id] = fam;
  s.playerFamilyId = fam.id;
  if (bg.prestige < 25) s.sflags.startedNovus = '1';
  const freed = opts.background === 'libertus';
  // a man in office at about thirty (R716): the dice of the other starts stay as they were
  const alone = !!opts.origin?.alone && mayBeAlone(opts.background); // nobody left, and nothing (R875): he begins at sixteen, or as a boy
  const office = alone ? undefined : !freed && opts.startAge === IN_OFFICE ? officeStart(sc.year, opts.background) : !freed && opts.startAge === IN_COMMAND ? commandStart(sc.year, opts.background) : !freed && opts.startAge === IN_STAFF ? legateStart(sc.year, opts.background) : undefined, older = office ? office.age - 16 : 0;
  const startAge = office ? office.age : freed ? freedAge(sc.era === 'principate', opts.startAge) : opts.startAge && opts.startAge < 16 && CHILD_START_OK(opts.background) ? Math.max(3, opts.startAge) : 16;
  const stats = randomStats(s, 3, 2);
  for (const [k, v] of Object.entries(bg.stats)) stats[k as keyof Stats] += v as number;
  // a boy has his gifts but not yet his learning: the rest he earns in the schoolroom and the street
  if (startAge < 16) for (const k of Object.keys(stats) as (keyof Stats)[]) stats[k] = Math.max(1, Math.round(stats[k] * (0.3 + startAge * 0.035)));
  const traits = opts.traits && opts.traits.length ? [...opts.traits] : randomTraits(s, 2);
  // the player keeps the name he chose (unless a famous man of his day bears it: playerPraenomen); a Roman of
  // another house who happens to bear the very same name takes another praenomen instead
  const praenomen = playerPraenomen(opts);
  const nameKey = (x: Person) => `${x.praenomen}|${x.nomen}|${x.cognomen ?? ''}`;
  const mine = `${praenomen}|${opts.nomen}|${opts.cognomen ?? ''}`;
  const men = Object.values(s.people).filter((x) => x.alive && x.gender === 'm');
  const names = new Set(men.map(nameKey));
  for (const x of men.filter((m) => nameKey(m) === mine)) {
    for (let i = 0; i < 6; i++) {
      x.praenomen = pick(s, PRAENOMINA_M.filter((n) => n !== praenomen));
      if (!names.has(nameKey(x))) break;
    }
    names.add(nameKey(x));
  }
  const pc = makePerson(s, {
    familyId: fam.id, gender: 'm', birthYear: s.year - startAge, birthMonth: 0, nomen: opts.nomen, cognomen: opts.cognomen,
    praenomen, stats, traits, faction: bg.faction, health: 90, ambition: 1, opinion: 100,
  });
  s.playerId = pc.id;
  if (opts.look && Object.keys(opts.look).length) pc.look = { ...opts.look };
  fam.headId = pc.id;
  // Old houses inherit old enmities (inimicitiae) from the father's generation
  if (bg.prestige >= 30) {
    const foe = pick(s, Object.values(s.families).filter((f) => !f.isPlayer && f.prestige >= 30));
    if (foe) {
      foe.relation = -32;
      s.sflags.inheritedFoe = foe.id;
      remember(s, foe.id, 'the two houses had already hated each other for twenty years', 'insult');
      s.sflags.nemesis = foe.id;
      for (const p of Object.values(s.people)) if (p.familyId === foe.id) p.opinion = -32 + randInt(s, -8, 8);
    }
  }
  // a freedman has no father in law, and those of his own who are still slaves are his patron's property (engine/libertus.ts)
  if (freed) {
    makePatron(s, praenomen, opts.nomen, makePerson);
    if (sc.era === 'principate' && startAge < 30) s.flags.latinus = 1;
  } else {
    // Widowed mother and maybe siblings
    const motherGens = pick(s, gentesFor(s.year));
    const mother = makePerson(s, { familyId: fam.id, gender: 'f', birthYear: s.year - randInt(s, 34, 42) - older, nomen: femaleName(motherGens.nomen), opinion: 80 });
    mother.childrenIds.push(pc.id);
    pc.motherId = mother.id;
    if (opts.background === 'heir') makeFather(s, fam, pc, mother, bg.faction, older);
    const sibs = randInt(s, 0, 2);
    const sisters: Person[] = [];
    for (let i = 0; i < sibs; i++) {
      const male = chance(s, 0.5);
      const sib = makePerson(s, {
        familyId: fam.id, gender: male ? 'm' : 'f', birthYear: s.year - (startAge < 16 ? randInt(s, 1, startAge + 3) : randInt(s, 8, 14) + older), nomen: male ? opts.nomen : femaleName(opts.nomen),
        cognomen: male ? opts.cognomen : undefined, motherId: mother.id, opinion: 60,
        praenomen: male ? pick(s, PRAENOMINA_M.filter((n) => n !== pc.praenomen && !mother.childrenIds.some((id) => s.people[id]?.praenomen === n))) : undefined,
      });
      mother.childrenIds.push(sib.id);
      if (!male) sisters.push(sib);
    }
    spaceBirths(mother.childrenIds.map((id) => s.people[id]), pc.id);
    orderDaughters(sisters);
  }

  const p = s.player;
  p.money = bg.money;
  p.clients = bg.clients;
  p.popularity = bg.popularity;
  if (bg.equestrian) s.flags.equestrian = 1;
  s.sflags.background = opts.background;
  p.standing[bg.faction] = 15;
  for (const t of bg.properties) {
    p.properties.push({ id: newId(s, 'pr'), type: t, name: '', condition: 80, boughtYear: s.year });
  }
  // the rich have schooled their sons; the poor learned what they could (engine/education.ts)
  p.diplomas = startAge < 16 ? (bg.money < 5000 ? [] : startAge >= 12 ? ['letters', 'grammar'] : startAge >= 9 ? ['letters'] : []) : bg.money >= 5000 ? ['letters', 'grammar'] : startingDiplomas(s).filter((d) => d === 'letters');
  if (opts.difficulty === 'easy') p.money = Math.round(p.money * 1.5) + 5000;
  if (opts.difficulty === 'hard') p.money = Math.round(p.money * 0.6);

  if (sc.year > 0 && sc.year < 60) acrossTheEra(s);
  s.religion = initReligion(s);
  // the powers beyond the frontier, as history has them in the opening year (engine/foreignState.ts)
  s.foreign = seedForeign(s);
  // Under the Principate, a Princeps already rules.
  if (sc.npcPrinceps) crownPrinceps(s, seatPrinceps(s, sc.princeps ?? TRAJAN));
  if (sc.pretender) s.sflags.pretender = seatPrinceps(s, sc.pretender);
  // The famous men of the age, in the offices history gave them this year.
  seatContemporaries(s, sc.id);
  renameNamesakes(s);
  // the consuls history gave this year and the next (data/fasti.ts): this year's sit now, next year's stand this summer
  prepareFasti(s, s.year);
  // Fill this year's magistrates from the NPC pool, and seed some history.
  fillMagistratesForYear(s, s.year);
  prepareFasti(s, s.year + 1 === 0 ? 1 : s.year + 1);
  const father = s.sflags.heirFather ? s.people[s.sflags.heirFather] : undefined;
  if (father && s.era !== 'principate') {
    // the heir's father holds the consulship this year
    const cons = s.magistrates.consul ?? [];
    // (never Cicero in 63 BC, whose consulship the year's story is about)
    const out = cons.find((id) => !s.people[id]?.hist) ?? cons.find((id) => s.people[id]?.hist !== 'cicero') ?? cons[0];
    if (out && s.people[out]) { delete s.people[out].currentOffice; s.people[out].offices = s.people[out].offices.filter((o) => !(o.office === 'consul' && o.year === s.year)); }
    s.magistrates.consul = [father.id, ...cons.filter((id) => id !== out)];
    father.currentOffice = 'consul';
    father.offices.push({ office: 'consul', year: s.year });
  } else if (father) {
    father.offices.push({ office: 'consul', year: s.year - 4 });
  }

  clearFalseConsuls(s);
  seatChiefPriest(s);

  // Great wars already burning when the game opens (Numantia in 140 BC)
  for (const def of HIST_WARS.filter((d) => d.from <= s.year && d.to >= s.year && d.chance >= 1 && (!d.when || d.when(s)))) {
    s.world.wars.push({ id: newId(s, 'w'), name: def.name, province: def.province, enemyStrength: def.strength, startedYear: s.year, progress: 0, severity: def.severity, hist: def.id, chapter: 0 });
    s.sflags[`hw_${def.id}`] = String(s.year);
    // the war with Hannibal opens with the game: in January 218 BC he is still in Spain (he crosses the Alps in the autumn)
    log(s, def.id === 'hannibal' && s.year === -218 ? HANNIBAL_BEGINS : `WAR: ${def.title} rages in ${PROVINCES[def.province].name}.`, 'war');
  }
  s.flags.hwYear = s.year;
  // the Christians' standing in law when the game opens
  if (s.era === 'principate' && s.year >= 40) setStatus(s, sc.persecution ? 0 : s.year >= 313 ? 3 : s.year >= 311 || (s.year >= 260 && s.year < 303) ? 2 : 1);
  // the faith you were raised in
  if (opts.origin) bornAt(s, opts.origin, opts.background, sc.auxLevy ?? sc.levy);
  const town = opts.origin ? patria(s) : undefined;
  const origin = town ? town.prov : opts.background === 'provincial' || opts.background === 'socius' ? sc.auxLevy ?? sc.levy : 'italia';
  const odds = s.era === 'principate' ? birthChristianChance(s.year, origin) : 0;
  const christian = opts.faith === 'christian' ? odds > 0 || s.year >= 50 : opts.faith === 'fate' ? rand(s) < odds : false;
  if (christian && s.era === 'principate' && s.year >= 50) {
    s.religion.cults.push('christ');
    s.flags.heardGospel = 1;
    for (const id of [pc.fatherId, pc.motherId, ...pc.childrenIds]) if (id && s.people[id]?.alive) s.people[id].creed = 'christ'; // the house he was baptised in
    s.player.houseHistory.push(`${s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`}: ${pc.praenomen} ${pc.nomen} ${s.year - pc.birthYear > 18 || s.year - pc.birthYear < 14 ? 'was' : 'came of age'} a Christian, baptised as a child${opts.faith === 'fate' ? ' in a Christian household' : ''}.`);
  }
  // the house's one friendship beyond the frontier, inherited with its name (engine/tieAbroad.ts; rolls no dice)
  if (!alone) inheritTie(s, opts.background);
  if (opts.avitum && (HEIRS as readonly string[]).includes(opts.background)) beginAvitum(s, opts.avitum);
  if (opts.background === 'provincial') nativeMother(s, town?.prov ?? sc.auxLevy ?? sc.levy);
  // the tongues he speaks (engine/linguae.ts, R472): Latin, the Greek his schooling gave him, a provincial's own tongue
  s.player.tongues = newTongues(s, opts.background === 'provincial' ? town?.prov ?? sc.auxLevy ?? sc.levy : undefined);
  if (town && opts.background !== 'provincial') townTongue(s, town);
  if (alone) {
    leftAlone(s, opts.origin!, startAge);
    if (tookOf(s) === 'friend') { const h = startAge < 16 ? beginWardship(s) : pickGuardian(s); if (h) { s.sflags.solHost = h.id; if (startAge >= 16) addOpinion(h, 10, 'He had you in his house'); } } else if (startAge < 16) s.sflags.ward = s.playerId;
    if (startAge >= 16) toMan(s);
  }
  if (opts.background === 'miles' || opts.background === 'socius' || opts.background === 'provincial') {
    const where = opts.background === 'provincial' ? sc.auxLevy ?? sc.levy : sc.levy;
    const sol = enlist(s, where);
    if (opts.background !== 'miles') {
      if (s.year < 212) s.flags.peregrinus = 1; // since Caracalla every free man is a citizen (R613)
      s.sflags.origin = opts.background;
      sol.unit = opts.background === 'socius' ? 'ala' : 'auxilia';
      peopleTheMess(s); // the men of a cohort of the provinces have the names of their peoples (R586); no dice
    }
    // the levy's army, where the start names one: it stays where it is for its months (Pompey's legions in Syria, 63 BC)
    const army = where === sc.levy ? sc.levyWith : undefined;
    if (where === sc.levy && sc.levyStays) s.flags.soldierIdle = 4 - sc.levyStays;
    if (!office) log(s, `${pc.praenomen} ${pc.nomen} swears the soldier's oath and marches for ${PROVINCES[where].name}${army ? ` to join ${army}` : ''}.`, 'event');
    if (office) { makeCenturion(s); s.pending.push({ eventId: 'intro_centurio', ctx: {} }); return s; }
    s.pending.push({ eventId: 'intro_miles', ctx: {} });
    return s;
  }
  if (freed) {
    log(s, `${fullName(pc)} is freed: until this morning he was ${pc.cognomen}, a slave of ${fullName(s.people[s.sflags.libPatron])}.`, 'event');
    s.pending.push({ eventId: 'intro_libertus', ctx: {} });
    for (const p of Object.values(s.people)) if (p.id !== s.playerId) matchHunger(p);
    return s;
  }
  if (office) {
    seatOfficer(s, office, makePerson);
    if (office.office === 'army') army.take?.(s); else if (office.office === 'staff') army.join?.(s); else s.pending.push({ eventId: 'intro_honos', ctx: {} });
    for (const p of Object.values(s.people)) if (p.id !== s.playerId) matchHunger(p);
    return s;
  }
  if (father) {
    log(s, `${pc.praenomen} ${pc.nomen} assumes the toga virilis in the house of his father, ${father.praenomen} ${father.nomen}.`, 'event');
    s.pending.push({ eventId: 'intro_heir', ctx: {} });
    return s;
  }
  if (alone) {
    log(s, `${pc.praenomen} ${pc.nomen}, aged ${startAge}, is the last of his house. ${startAge < 16 ? 'He has nobody, and nothing.' : 'He puts on the toga of a man, and it is a borrowed one.'}`, 'event');
    s.pending.push({ eventId: startAge < 16 ? 'intro_orbus' : 'intro_solus', ctx: {} });
    for (const p of Object.values(s.people)) if (p.id !== s.playerId) matchHunger(p);
    return s;
  }
  if (startAge < 16) {
    const g = beginWardship(s);
    log(s, `${pc.praenomen} ${pc.nomen}, aged ${startAge}, is head of his house; ${g ? `${g.praenomen} ${g.nomen} is his guardian` : 'the praetor will name a guardian'}.`, 'event');
    s.pending.push({ eventId: 'intro_child', ctx: {} });
    return s;
  }
  log(s, `${pc.praenomen} ${pc.nomen} assumes the toga virilis. At sixteen, you are a man of Rome — and the head of your house.`, 'event');
  // under the emperors a year an emperor opened as consul bears his name (data/fasti.ts); the college sits as his suffects
  const named = eponyms(s);
  log(s, named ? `The year bears the names of its consuls, ${named.join(' and ')}.` : `The consuls for the year are ${s.magistrates.consul?.map((id) => fullName(s.people[id])).join(' and ')}.`, 'politics');
  s.pending.push({ eventId: 'intro', ctx: {} });
  for (const p of Object.values(s.people)) if (p.id !== s.playerId) matchHunger(p); // after the past is told, so the same seed still makes the same Rome
  return s;
}

/** The careers the new game made up may not put a stranger's name to a year whose consuls the fasti give (a "consul of
 *  70 BC" beside Pompey and Crassus): under the Republic, where every consul of the year is known, he was never consul;
 *  and every pair of censors is known, so no made-up man was one. Under the emperors a year had suffects besides, whom no list gives in full. Rolls no dice. */
function clearFalseConsuls(s: GameState): void {
  if (s.year >= -27) return;
  for (const p of Object.values(s.people)) {
    if (p.hist || isFastiMan(s, p.id) || s.families[p.familyId]?.isPlayer) continue;
    p.offices = p.offices.filter((o) => !(o.year < s.year && (o.office === 'censor' || (o.office === 'consul' && fastiIn(s, o.year)))));
  }
}

/** A man the new game made who bears a famous man's name in that man's generation (a Marcus Livius Drusus beside the
 *  tribune of 91) reads as the famous man in every list: once the world is built, and its dice drawn, he takes another
 *  praenomen of his house, one no famous man and no living kinsman of his name bears. Rolls no dice (R527). */
function renameNamesakes(s: GameState): void {
  for (const p of Object.values(s.people)) {
    // the Princeps and the pretender the start seats are the men themselves, not namesakes of them
    if (!p.alive || p.gender !== 'm' || p.hist || p.id === s.playerId || p.id === s.princepsId || p.id === s.sflags.pretender || p.id === s.sflags.libPatron || p.currentOffice === 'princeps' || isFastiMan(s, p.id)) continue;
    const clash = (x: string) => !!namesakeClash({ ...p, praenomen: x }, s.year, false, s.sflags.scenario);
    if (!clash(p.praenomen)) continue;
    const living = new Set(Object.values(s.people).filter((x) => x.alive && x.gender === 'm' && x.id !== p.id && x.nomen === p.nomen && x.cognomen === p.cognomen).map((x) => x.praenomen));
    const names = [...(GENTES.find((g) => g.nomen === p.nomen)?.praenomina ?? []), ...PRAENOMINA_M];
    const free = names.find((x) => !clash(x) && !living.has(x)) ?? names.find((x) => !clash(x));
    if (free) p.praenomen = free;
  }
}

/** The years counted back from a start in the first century pass from AD 1 to 1 BC: there was no year 0. Those the house
 *  lists reckoned by plain subtraction are put right, a year earlier, before anyone's years are read. */
function acrossTheEra(s: GameState): void {
  for (const p of Object.values(s.people)) {
    if (p.birthYear <= 0) p.birthYear -= 1;
    for (const o of p.offices) if (o.year <= 0) o.year -= 1;
  }
  for (const l of s.laws) if (l.enactedYear === 0) l.enactedYear = -1;
}

function seatPrinceps(s: GameState, who: NonNullable<Scenario['princeps']>): string {
  const fam: Family = { id: newId(s, 'f'), nomen: who.nomen, cognomen: who.cognomen, patrician: true, prestige: 90, wealth: 3_000_000, faction: 'moderates', relation: 0 };
  s.families[fam.id] = fam;
  const pr = makePerson(s, {
    familyId: fam.id, gender: 'm', birthYear: s.year - who.age, nomen: who.nomen, cognomen: who.cognomen, praenomen: who.praenomen, faction: 'moderates',
    stats: { ...who.stats }, traits: who.traits.filter((t) => TRAITS[t]), health: who.health ?? 80, ambition: 0.6,
  });
  fam.headId = pr.id;
  if (who.hist) pr.hist = who.hist;
  if (who.styled) pr.styled = who.styled;
  if (who.bornIn !== undefined) pr.birthMonth = who.bornIn;
  // the career behind him, and none ahead: a young emperor (Nero at thirty) was not praetor in his first year nor consul five years on
  const ladder: [string, number][] = [['military_tribune', 20], ['quaestor', 25], ['praetor', 30], ['consul', 35]];
  if (who.held) for (const [office, year] of who.held) pr.offices.push({ office, year });
  else for (const [office, at] of ladder) if (s.year - who.age + at < s.year) pr.offices.push({ office, year: s.year - who.age + at });
  pr.senator = true;
  pr.dignitas = who.dignitas ?? 600;
  return pr.id;
}

function crownPrinceps(s: GameState, id: string): void {
  const pr = s.people[id];
  pr.offices.push({ office: 'princeps', year: s.year });
  pr.currentOffice = 'princeps';
  s.princepsId = pr.id;
}

/** The heir's living father: a man at the top of his career, with the house's fortune in his hands. */
function makeFather(s: GameState, fam: Family, pc: Person, mother: Person, faction: Faction, older = 0): void {
  const f = makePerson(s, {
    familyId: fam.id, gender: 'm', birthYear: s.year - randInt(s, 44, 50) - older, nomen: fam.nomen, cognomen: fam.cognomen, faction,
    stats: { oratory: randInt(s, 9, 13), martial: randInt(s, 6, 12), intrigue: randInt(s, 6, 11), stewardship: randInt(s, 5, 10), learning: randInt(s, 5, 10) },
    health: randInt(s, 60, 80), ambition: 0.9, opinion: 25,
  });
  const by = f.birthYear;
  f.offices.push({ office: 'military_tribune', year: by + 22 }, { office: 'quaestor', year: by + 31 }, { office: 'aedile', year: by + 37 }, { office: 'praetor', year: by + 40 });
  f.offices = f.offices.filter((o) => wasFilled(o.office, o.year));
  f.senator = true;
  f.dignitas = 220;
  f.spouseId = mother.id;
  mother.spouseId = f.id;
  f.childrenIds.push(pc.id);
  pc.fatherId = f.id;
  s.sflags.heirFather = f.id;
}

/**
 * History moves on: when the game reaches the year a later scenario opens, that age's famous men (those not already
 * in the game) are seated, with the careers history gave them up to now. Called each January.
 */
export function seatLaterFigures(s: GameState): void {
  const start = begunIn(s);
  if (start === undefined) return;
  for (const sc of LATER_LISTS(SCENARIOS)) {
    if (sc.id === OWN_LIST || sc.year <= start || sc.year - 1 > s.year || s.flags[`seated_${sc.id}`]) continue; // a year early, so they can stand in that summer's elections
    s.flags[`seated_${sc.id}`] = 1;
    const n = seatContemporaries(s, sc.id, true);
    if (n) { s.flags.figGen = (s.flags.figGen ?? 0) + 1; log(s, `A new generation comes forward in the Forum: ${n === 1 ? 'one man whose name' : `${n} men whose names`} history will remember.`, 'politics'); }
  }
}

/** Plebeian branches of patrician gentes. */
const PLEBEIAN_BRANCHES = new Set(['Marcellus', 'Vatia', 'Casca', 'Lentulus Sura']);
const PERSONAL_COGNOMINA = new Set(['Sapiens', 'Africanus', 'Asiaticus', 'Macedonicus', 'Numidicus', 'Creticus', 'Hybrida', 'Magnus', 'Felix', 'Augustus', 'Germanicus', 'Pius', 'Cunctator', 'Ravilla', 'Catilina']);

/** This famous man is in the game already (living or dead), under this key or the one an earlier list gave him (Pompey is
 *  'pompey' in 91 BC and 'pompey_m' in 63). A living man takes the later key, with its bio and its end; he is not seated again. */
export function sameManSeated(s: GameState, f: Figure): boolean {
  const p = Object.values(s.people).find((x) => x.hist && sameMan(figureOf(x), f));
  if (!p) return false;
  if (p.alive && p.hist !== f.key && s.year >= (bioYear(f.key) ?? Infinity) - 1) {
    for (const k of ['tl_off_', 'tl_fled_']) { const v = s.sflags[k + p.hist]; if (v !== undefined) { s.sflags[k + f.key] = v; delete s.sflags[k + p.hist]; } }
    p.hist = f.key;
  }
  return true;
}
const bioYear = (key: string): number | undefined => { const id = bioScenarioOf(key); return id === undefined ? undefined : SCENARIO_BY_ID[id]?.year ?? interludeYear(id); };

/** Seat the real men of the age (data/contemporaries.ts) in their houses, with the careers behind them. */
function seatContemporaries(s: GameState, scenario: string, later = false): number {
  let n = 0;
  for (const f of figuresFor(scenario)) {
    const a = s.year - f.born;
    // a list is seated once, so a boy whom history will make Princeps comes with it (Nero at twelve, Commodus at thirteen)
    // (Decius, the emperor of his own start, is a senator like another in a house that began before it: R587)
    if ((f.ruler && !(later && f.reign !== undefined)) || (a < 14 && !(later && f.reign !== undefined && (a >= 8 || f.reign <= s.year + 1))) || (f.dies !== undefined && f.dies < s.year)) continue;
    if (later && sameManSeated(s, f)) continue;
    n++;
    seatFigure(s, f, later || !!START_BIOS[scenario]?.[f.key]); // (a man of an earlier list comes with the career he has had since)
  }
  return n;
}

/** Seat one famous man, with the career behind him (all of it history gave him before this year, when seated late).
 *  engine/fasti.ts calls it to bring a man forward whom the fasti make consul before his own list is seated (Crassus in
 *  70 BC, in a game begun in 91). */
export function seatFigure(s: GameState, f: Figure, later = true): Person {
  {
    const a = s.year - f.born;
    // a man's own surname of honour (Sapiens, Africanus) is not his house's name
    const word = f.cognomen && !PERSONAL_COGNOMINA.has(f.cognomen.split(' ')[0]) ? f.cognomen.split(' ')[0] : undefined;
    const houses = Object.values(s.families).filter((x) => !x.isPlayer && x.nomen === f.nomen);
    // he joins his own branch; another branch of the gens (Claudii Pulchri, Claudii Marcelli) is another house
    let fam = houses.find((x) => x.cognomen === word) ?? (word ? houses.find((x) => !x.cognomen) : houses[0]);
    if (!fam) {
      const g = GENTES.find((x) => x.nomen === f.nomen);
      const h = f.cleric ? { patrician: false, prestige: 0, wealth: 20_000 } : f.house ?? (g ? { patrician: g.patrician && !PLEBEIAN_BRANCHES.has(word ?? ''), prestige: g.prestige, wealth: g.wealth } : { patrician: false, prestige: 30, wealth: 300_000 });
      fam = { id: newId(s, 'f'), nomen: f.nomen, cognomen: word, patrician: h.patrician, prestige: h.prestige, wealth: h.wealth, faction: f.faction, relation: randInt(s, -10, 10) };
      s.families[fam.id] = fam;
    }
    const [oratory, martial, intrigue, stewardship, learning] = f.stats;
    const p = makePerson(s, {
      familyId: fam.id, gender: 'm', birthYear: f.born, nomen: f.nomen, cognomen: f.cognomen, praenomen: f.praenomen, faction: f.faction, hist: f.key,
      stats: { oratory, martial, intrigue, stewardship, learning }, traits: f.traits.filter((t) => TRAITS[t]), health: 85, ambition: fateOf(s, f).length ? 0.95 : 0.6,
    });
    p.hist = f.key;
    p.opinion = fam.relation + randInt(s, -10, 10);
    if (!fam.headId || !s.people[fam.headId]?.alive || (s.people[fam.headId].birthYear > p.birthYear && a > 30)) fam.headId = p.id;
    // seated late, a man has also had the career history promised him up to now
    const career = later ? [...(f.held ?? []), ...(f.fate ?? [])].filter(([, y]) => y < s.year) : (f.held ?? []).filter(([, y]) => y <= s.year);
    for (const [office, year] of career) {
      p.offices.push({ office, year });
      p.dignitas += OFFICES[office]?.dignitas ?? 0;
      if (OFFICES[office]?.senator) p.senator = true;
      if (year === s.year && office !== 'military_tribune') {
        p.currentOffice = office;
        (s.magistrates[office] ??= []).push(p.id);
      }
    }
    if (p.offices.some((o) => o.office === 'pontifex_maximus') && !s.magistrates.pontifex_maximus?.length) { s.magistrates.pontifex_maximus = [p.id]; p.currentOffice ??= 'pontifex_maximus'; }
    return p;
  }
}
