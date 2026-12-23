// The purple: how a general takes the throne under the emperors. Not by crossing a river (the Rubicon stays the road
// of the Republic, before 27 BC: era.ts) but in the forms of AD 69 and 193. His own legions hail him and he promises
// them silver; the armies of the other frontiers declare for him or for the emperor one by one; he marches on Italy;
// the Guard names its price; one battle decides it; and in Rome the Senate confers every power by a single law. The
// whole army stands behind a reigning emperor, and a long-reigning, well-liked one is almost impossible to unseat:
// a governor who rises with two legions alone is crushed within months, as Saturninus was in 89 and Avidius Cassius
// in 175. The odds of every step are shown, and come from the same functions that roll them.
import { stageEdge } from './stageEdge';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import { LAWS } from '../data/laws';
import { clamp, rand } from './rng';
import { addOpinion, addRelation, applyWorldDeltas, fmtMoney, lawEnacted, log, player, shortName, stat, yearLabel, yearsBetween, ownTriumphs } from './util';
import { killPerson, playerDies } from './family';
import { absMonth, exilePlayer } from './courts';
import { governorOf } from './provstate';
import { TACTICS, tacticDesc, type Tactic } from './military';
import { hostisNote } from './heirNote';
import { beginCivilWar, throneClaimant } from './era';
import { beginThrone, CIVIL, throneScenes, sceneryReady } from './throneRoad';
import * as fx from './effects';

/** The first year of the imperial forms: Octavian's settlement of January 27 BC. Before it a general who marches on
 *  Rome crosses the Rubicon (era.ts beginCivilWar), as Caesar did, and nothing here applies. */
export const PURPLE_FROM = -27;
/** A donative paid on the spot, per legion; a promised one is twice as much, owed six months after victory. */
const PER_LEGION_NOW = 25_000;
const PER_LEGION_PROMISED = 50_000;
/** Your own legions' acclamation donative, paid now or promised. */
const ACCLAIM_NOW = 30_000;
const ACCLAIM_PROMISED = 60_000;
/** The Guard's accession gift from the treasury, or promised for later. */
const GUARD_GIFT = 1_000_000;
const GUARD_GIFT_PROMISED = 1_500_000;
/** What the Guard's cohorts are worth in the battle, in legions. */
const GUARD_LEGIONS = 2;
/** Months after victory before promised silver falls due. */
const DEBT_MONTHS = 6;

const pct = (p: number) => `${Math.round(p * 100)}%`;
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

// ————————————————— The armies of the frontiers —————————————————

export type ArmyId = 'rhine' | 'danube' | 'east' | 'egypt' | 'britain' | 'spain' | 'africa';
interface Army {
  id: ArmyId;
  name: (year: number) => string;
  /** where its legate sits, for the rider who comes from him */
  seat: (year: number) => string;
  provinces: string[];
  /** legions under its standards in a given year (the frontiers moved: eight on the Rhine under Tiberius, four under Severus) */
  legions: (year: number) => number;
  /** the other armies, nearest first */
  near: ArmyId[];
}

export const ARMIES: Record<ArmyId, Army> = {
  rhine: { id: 'rhine', name: (y) => (y >= 284 ? 'the field army of Gaul' : 'the legions of the Rhine'), seat: (y) => (y >= 284 ? 'Treveri' : 'Mogontiacum'), provinces: ['gallia_transalpina', 'gallia_cisalpina'], legions: (y) => (y < 70 ? 8 : y < 100 ? 6 : y < 260 ? 4 : 5), near: ['britain', 'danube', 'spain', 'east', 'egypt', 'africa'] },
  danube: { id: 'danube', name: (y) => (y >= 284 ? 'the army of Illyricum' : 'the legions of the Danube'), seat: (y) => (y >= 284 ? 'Sirmium' : 'Carnuntum'), provinces: ['pannonia', 'moesia', 'dacia', 'macedonia'], legions: (y) => (y < 70 ? 6 : y < 100 ? 8 : y < 260 ? 11 : 10), near: ['rhine', 'east', 'britain', 'egypt', 'spain', 'africa'] },
  east: { id: 'east', name: (y) => (y >= 284 ? 'the army of the East' : 'the legions of Syria'), seat: () => 'Antioch', provinces: ['syria', 'cilicia', 'asia'], legions: (y) => (y < 70 ? 4 : y < 114 ? 6 : y < 197 ? 8 : 10), near: ['egypt', 'danube', 'rhine', 'britain', 'africa', 'spain'] },
  egypt: { id: 'egypt', name: () => 'the legions of Egypt', seat: () => 'Alexandria', provinces: ['aegyptus'], legions: (y) => (y < -30 ? 0 : y < 100 ? 2 : 1), near: ['east', 'africa', 'danube', 'rhine', 'britain', 'spain'] },
  britain: { id: 'britain', name: () => 'the legions of Britain', seat: () => 'Britain', provinces: ['britannia'], legions: (y) => (y < 43 ? 0 : y < 87 ? 4 : 3), near: ['rhine', 'spain', 'danube', 'east', 'egypt', 'africa'] },
  spain: { id: 'spain', name: () => 'the army of Spain', seat: () => 'Tarraco', provinces: ['hispania_citerior', 'hispania_ulterior'], legions: (y) => (y < 70 ? 3 : 1), near: ['rhine', 'africa', 'britain', 'danube', 'east', 'egypt'] },
  africa: { id: 'africa', name: () => 'the army of Africa', seat: () => 'Carthage', provinces: ['africa', 'sicilia', 'sardinia'], legions: () => 1, near: ['egypt', 'spain', 'east', 'rhine', 'danube', 'britain'] },
};
const ORDER: ArmyId[] = ['rhine', 'danube', 'east', 'egypt', 'britain', 'spain', 'africa'];

/** The army your province belongs to (none for a command in Italy itself). */
export function homeArmy(s: GameState): ArmyId | undefined {
  const p = s.player.command?.province;
  return p ? ORDER.find((a) => ARMIES[a].provinces.includes(p)) : undefined;
}
const ownLegions = (s: GameState) => s.player.command?.legions ?? 0;
/** Legions of an army besides your own: what is left of your own province's army counts with it. */
export function legionsOf(s: GameState, a: ArmyId): number {
  return Math.max(0, ARMIES[a].legions(s.year) - (a === homeArmy(s) ? ownLegions(s) : 0));
}
const list = (s: GameState, k: string): ArmyId[] => (s.sflags[k] ? (s.sflags[k].split(',').filter((x) => x in ARMIES) as ArmyId[]) : []);
function setList(s: GameState, k: string, xs: readonly ArmyId[]): void {
  if (xs.length) s.sflags[k] = xs.join(',');
  else delete s.sflags[k];
}
const names = (s: GameState, xs: readonly ArmyId[]) => {
  const n = xs.map((a) => ARMIES[a].name(s.year));
  return n.length <= 1 ? n.join('') : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`;
};

export interface Forces { own: number; declared: number; loyal: number }
/** Legions on each side: yours, the armies that declared for you, and every other legion of the empire (they obey Rome). */
export function forces(s: GameState, withArmies: readonly ArmyId[] = list(s, 'purpleWith')): Forces {
  let declared = 0, loyal = 0;
  for (const a of ORDER) {
    const n = legionsOf(s, a);
    if (withArmies.includes(a)) declared += n;
    else loyal += n;
  }
  return { own: ownLegions(s), declared, loyal };
}

// ————————————————— The emperor and the soldiers —————————————————

/** The emperor you march against (the reigning one, or the man the Senate raised when he died). */
export function foe(s: GameState): Person | undefined {
  const id = s.sflags.purpleFoe ?? s.princepsId;
  const p = id ? s.people[id] : undefined;
  return p && p.id !== s.playerId ? p : undefined;
}
const foeName = (s: GameState) => { const f = foe(s); return f ? shortName(f) : 'the emperor'; };
/** An emperor reigning under the Principate, not you. */
function reigning(s: GameState): Person | undefined {
  if (s.era !== 'principate' || !s.princepsId || s.princepsId === s.playerId) return undefined;
  const p = s.people[s.princepsId];
  return p?.alive ? p : undefined;
}
const rulesNow = (s: GameState) => s.era === 'principate' && s.princepsId === s.playerId;

/** When the emperors a scenario seats came to the throne: their office record begins only with the game. */
const ACCESSION: Record<string, number> = { tiberius_c: 14, decius: 249, diocletian: 284, maxentius: 306 };
/** Whole years since he put it on. */
export function reignYears(s: GameState, p: Person): number {
  const rec = p.offices.find((o) => o.office === 'princeps')?.year;
  const since = Math.min(rec ?? s.year, (p.hist && ACCESSION[p.hist]) || s.year);
  return Math.max(0, yearsBetween(since, s.year));
}

/** The emperors the Senate hated: their names were cut from the stones (engine/damnatio.ts), and a rival found friends. */
const HATED = new Set(['caligula', 'nero_f', 'domitian', 'commodus', 'caracalla', 'elagabal', 'maximinus']);
export function senateHates(p: Person): boolean {
  return (!!p.hist && HATED.has(p.hist)) || (p.traits.includes('wrathful') && (p.traits.includes('deceitful') || p.traits.includes('greedy')));
}
const GOOD = ['honest', 'generous', 'pious', 'calm', 'stoic', 'brave', 'charismatic', 'diligent'];
const BAD = ['wrathful', 'deceitful', 'greedy', 'craven', 'lazy', 'drunkard', 'epicurean', 'cynical'];
const character = (p: Person) => clamp((p.traits.filter((t) => GOOD.includes(t)).length - p.traits.filter((t) => BAD.includes(t)).length) * 0.04, -0.12, 0.12);

/** The emperor's hold on the armies, 0.05–0.95: years on the throne, a quiet empire, his character, the Senate's
 *  hatred and an empty treasury. A dead emperor holds nothing. */
export function emperorHold(s: GameState): number {
  const pr = foe(s);
  if (!pr?.alive) return 0.1;
  let h = 0.3 + Math.min(0.25, reignYears(s, pr) * 0.025);
  h += (s.world.stability - 50) / 150 - Math.max(0, s.world.plebUnrest - 40) / 200 + character(pr);
  if (senateHates(pr)) h -= 0.15;
  if (s.world.treasury < 0) h -= 0.1;
  return clamp(h, 0.05, 0.95);
}
const holdWord = (h: number) => (h >= 0.75 ? 'iron' : h >= 0.55 ? 'firm' : h >= 0.35 ? 'shaken' : 'failing');

/** What the soldiers of the empire think of you, 0–1: your generalship, your own men's loyalty, triumphs, fame and the
 *  people's love. */
export function soldiersAppeal(s: GameState, loyalty = s.player.command?.loyalty ?? 50): number {
  const pc = player(s);
  let a = 0.15 + stat(pc, 'martial') * 0.02 + (loyalty - 60) / 200 + Math.min(3, ownTriumphs(s)) * 0.05 + Math.min(0.2, pc.dignitas / 4000) + (s.player.popularity - 50) / 500;
  if (pc.traits.includes('imperator')) a += 0.05;
  return clamp(a, 0, 1);
}

export type Approach = 'paid' | 'promised' | 'letters';
const APPROACH: Record<Approach, number> = { paid: 0.25, promised: 0.18, letters: 0 };

/** The legate who commands an army now (the governor of its first province that has one). */
export function legateOf(s: GameState, a: ArmyId): Person | undefined {
  for (const p of ARMIES[a].provinces) {
    const g = governorOf(s, p);
    if (g?.alive && g.id !== s.playerId) return g;
  }
  return undefined;
}

/** Everything the odds of a bid depend on, read from the state; extraLoyalty is a donative about to be paid. */
interface Bid { appeal: number; hold: number; loyalty: number; martial: number; home?: ArmyId }
function bidOf(s: GameState, extraLoyalty = 0): Bid {
  const loyalty = clamp((s.player.command?.loyalty ?? 50) + extraLoyalty, 0, 100);
  return { appeal: soldiersAppeal(s, loyalty), hold: emperorHold(s), loyalty, martial: stat(player(s), 'martial'), home: homeArmy(s) };
}
function declareP(b: Bid, a: ArmyId, how: Approach, withN: number, againstN: number, legateOpinion: number): number {
  const x = b.appeal + APPROACH[how] + withN * 0.1 - againstN * 0.05 + (a === b.home ? 0.25 : 0) + clamp(legateOpinion, -60, 60) / 300 - 1.6 * b.hold - 0.5;
  return clamp(1 / (1 + Math.exp(-3.2 * x)), 0.02, 0.92);
}
/** The chance an army declares for you when asked this way: your appeal to soldiers against the emperor's hold, silver
 *  or a promise, the armies already declared (each makes the next bolder) or refused, its legate's feeling for you, and
 *  the rest of your own province's army, which knows you best. */
export function declareOdds(s: GameState, a: ArmyId, how: Approach): number {
  return declareP(bidOf(s), a, how, list(s, 'purpleWith').length, list(s, 'purpleAgainst').length, legateOf(s, a)?.opinion ?? 0);
}

interface BattleMods { r: number; l: number; guard: boolean }
const battleMods = (s: GameState): BattleMods => ({ r: (s.flags.purpleR ?? 100) / 100, l: (s.flags.purpleL ?? 100) / 100, guard: !s.flags.purpleGuard });
function battleP(b: Bid, t: Tactic, f: Forces, m: BattleMods): number {
  // an army that declares leaves a quarter of its men to hold the frontier; so does one that stays loyal, and the
  // loyal legions fight as hard as their emperor deserves
  const mine = (f.own + 0.75 * f.declared) * (1 + (b.martial - 10) * 0.03) * (0.6 + b.loyalty / 250) * m.r;
  const theirs = (0.75 * f.loyal + (m.guard ? GUARD_LEGIONS : 0)) * (0.7 + 0.6 * b.hold) * m.l;
  const x = (2.5 * Math.log(Math.max(0.2, mine) / Math.max(0.2, theirs)) + TACTICS[t].bonus * 0.04) / TACTICS[t].spread;
  return clamp(1 / (1 + Math.exp(-x)), 0.03, 0.95);
}
/** The chance of winning the battle that decides the throne with a tactic, as things stand. */
export function battleOdds(s: GameState, t: Tactic): number {
  return clamp(battleP(bidOf(s), t, forces(s), battleMods(s)) + stageEdge(s), 0.03, 0.95);
}
CIVIL.purple = (s) => { const f = forces(s); return { legions: f.own + f.declared, odds: s.player.command ? battleOdds(s, 'steady') : undefined }; };
/** The tactic (as an option index of purple_battle) with the best odds: for the bots. */
export function bestPurpleTactic(s: GameState): number {
  const ts: Tactic[] = ['aggressive', 'steady', 'cautious'];
  let best = 0;
  ts.forEach((t, i) => { if (battleOdds(s, t) > battleOdds(s, ts[best])) best = i; });
  return best;
}

/** The armies still to choose, nearest first: the rest of your own province's army, its neighbours, the far frontiers.
 *  A lone legion far away (Spain, Africa) is not asked: it obeys whoever holds Rome. Egypt always is: it holds the grain. */
function freshQueue(s: GameState): ArmyId[] {
  const home = homeArmy(s);
  const order: ArmyId[] = home ? [home, ...ARMIES[home].near] : ['danube', 'rhine', 'east', 'egypt', 'britain', 'spain', 'africa'];
  return order.filter((a) => { const n = legionsOf(s, a); return n > 0 && (a === home || a === 'egypt' || n >= 2); });
}

/**
 * Your chance of the throne from here, if every army still to choose is promised a donative, the march and the Guard
 * change nothing, and you hold the line in the battle. Each later scene shows its own exact odds. extraLoyalty: a
 * donative to your own legions about to be paid.
 */
export function throneOdds(s: GameState, extraLoyalty = 0): number {
  const b = bidOf(s, extraLoyalty);
  const queue = s.sflags.purple ? list(s, 'purpleQueue') : freshQueue(s);
  const ops = queue.map((a) => legateOf(s, a)?.opinion ?? 0);
  const go = (i: number, w: ArmyId[], against: number): number => {
    if (i >= queue.length) return battleP(b, 'steady', forces(s, w), { r: 1, l: 1, guard: true });
    const p = declareP(b, queue[i], 'promised', w.length, against, ops[i]);
    return p * go(i + 1, [...w, queue[i]], against) + (1 - p) * go(i + 1, w, against + 1);
  };
  return go(0, list(s, 'purpleWith'), list(s, 'purpleAgainst').length);
}

// ————————————————— The course of the bid —————————————————

type Stage = 'armies' | 'alone' | 'march' | 'guard' | 'battle';
const SCENE: Record<Stage, string> = { armies: 'purple_army', alone: 'purple_alone', march: 'purple_march', guard: 'purple_bribe', battle: 'purple_battle' };
const stage = (s: GameState): Stage | undefined => (s.sflags.purple && s.sflags.purple in SCENE ? (s.sflags.purple as Stage) : undefined);
const acclaimCost = (s: GameState) => Math.max(1, ownLegions(s)) * ACCLAIM_NOW;
const acclaimPromise = (s: GameState) => Math.max(1, ownLegions(s)) * ACCLAIM_PROMISED;

/** True while you are marching on Rome for the purple. */
export const purpleRunning = (s: GameState): boolean => !!stage(s);

/** Your legions hail you emperor (how: the donative paid now, promised, or a war already begun by another road). */
export function beginUsurpation(s: GameState, how: 'paid' | 'promised' | 'adopted'): string {
  const cmd = s.player.command;
  const parts: string[] = [];
  if (how === 'paid' && cmd) {
    parts.push(fx.money(s, -acclaimCost(s)));
    cmd.loyalty = clamp(cmd.loyalty + 10, 0, 100);
    s.flags.purplePaid = 1;
    parts.push('your legions\' loyalty +10');
  }
  if (how === 'promised') {
    s.flags.purpleOwed = (s.flags.purpleOwed ?? 0) + acclaimPromise(s);
    parts.push(`you owe them ${fmtMoney(acclaimPromise(s))} denarii on the day of victory`);
  }
  const emperor = s.princepsId;
  if (how !== 'adopted') {
    beginCivilWar(s, s.playerId, 'senate'); // era.ts: the war, you the rebel, the news in the log
    s.pending = s.pending.filter((e) => e.eventId !== 'rubicon');
    parts.push(fx.standing(s, 'optimates', -20));
  }
  if (emperor && emperor !== s.playerId) s.sflags.purpleFoe = emperor;
  s.sflags.purple = 'armies';
  setList(s, 'purpleQueue', freshQueue(s));
  s.flags.purpleAt = absMonth(s);
  s.flags.purpleTick = absMonth(s); // the first rider comes next month
  if (!list(s, 'purpleQueue').length) s.sflags.purple = 'march';
  return fx.join(...parts);
}

/** Every flag of a bid in progress (debts, the fallen emperor and the island are kept: they outlive the march). */
function endPurple(s: GameState): void {
  for (const k of ['purple', 'purpleQueue', 'purpleWith', 'purpleAgainst', 'purpleFoe']) delete s.sflags[k];
  for (const k of ['purpleAt', 'purpleR', 'purpleL', 'purpleGuard', 'purpleAlone', 'purpleMonths', 'purplePaid']) delete s.flags[k];
}
function clearWar(s: GameState): void {
  delete s.flags.cwProgress;
  delete s.flags.cwMonths;
  delete s.sflags.cwFromPrincipate;
  delete s.sflags.throneClaim;
}

/** The bid is over and lost: the Principate goes on under the emperor, and you are a public enemy without an army. */
function standDown(s: GameState): void {
  const em = foe(s);
  endPurple(s);
  clearWar(s);
  delete s.flags.purpleOwed;
  delete s.flags.purpleDue;
  s.era = 'principate';
  if (em?.alive) { s.princepsId = em.id; addOpinion(em, -80, 'you took the purple against him'); }
  s.flags.cwCooldown = 120;
  s.flags.wasHostis = 1;
  s.player.command = undefined;
}
/** The battle for the throne, won or lost. */
export function purpleFought(s: GameState, won: boolean): string {
  const at = road(s).at;
  if (!won) return lose(s, `Your line breaks at ${at}. By evening your legions are surrendering by cohorts to ${foeName(s)}'s generals.`);
  takeThrone(s, 'battle');
  return `At nightfall his line breaks at ${at}. His legions throw down their standards and hail you emperor. ${THRONE_GAIN}`;
}
function lose(s: GameState, why: string): string {
  standDown(s);
  log(s, why, 'war');
  s.pending.unshift({ eventId: 'purple_lost', ctx: {} });
  return why;
}

/** The usurper died (his heir heads the house now): the rebellion dies with him, and the emperor takes his share. */
function collapse(s: GameState): void {
  const em = foe(s);
  endPurple(s);
  clearWar(s);
  delete s.flags.purpleOwed;
  delete s.flags.purpleDue;
  s.era = 'principate';
  if (em?.alive) { s.princepsId = em.id; addOpinion(em, -30, 'your house rose against him'); }
  s.flags.cwCooldown = 120;
  const fine = Math.round(Math.max(0, s.player.money) * 0.25);
  s.player.money -= fine;
  log(s, `The rebellion dies with the man the legions hailed, and his soldiers swear the old oath again. ${em?.alive ? shortName(em) : 'The treasury'} takes a quarter of the estate (${fmtMoney(fine)} denarii).`, 'war');
}

/** The man the Senate raises when the emperor dies during your march. */
function crownLoyal(s: GameState, p: Person): void {
  s.princepsId = p.id;
  s.sflags.purpleFoe = p.id;
  if (s.sflags.pretender === p.id) delete s.sflags.pretender; // a scenario's pretender raised to the throne rises no more
  p.currentOffice = 'princeps';
  if (!p.offices.some((o) => o.office === 'princeps')) p.offices.push({ office: 'princeps', year: s.year });
}

/** What the throne brings, for the lines that tell it (takeThrone). */
const THRONE_GAIN = '+300 Dignitas, house prestige +40';
const THRONE_HINT = 'dignitas +300, the prestige of your house +40';

/**
 * You are emperor, in the imperial forms: the old emperor loses the office (his fate is yours to decide next), the
 * Senate's law confers the powers, the Guard waits for its gift. No dictatorship and no Republican office: the
 * Principate goes on, under you. how: 'battle' won, the 'guard' sold him, the throne fell 'vacant', or by 'decree'.
 */
export function takeThrone(s: GameState, how: 'battle' | 'guard' | 'vacant' | 'decree'): void {
  const pc = player(s);
  const old = foe(s);
  const f = forces(s);
  // the field and the legions behind him are read now: the command is laid down below (R554)
  beginThrone(s, how, { at: how === 'battle' ? road(s).at : undefined, n: f.own + f.declared, foe: old });
  const share = how === 'decree' ? 1 : (f.own + f.declared) / Math.max(1, f.own + f.declared + f.loyal);
  const hated = !!old && senateHates(old);
  const guardDone = !!s.flags.purpleGuard;
  if (old) {
    if (old.currentOffice === 'princeps') old.currentOffice = undefined;
    s.sflags.purpleFallen = old.id;
  }
  s.era = 'principate';
  s.princepsId = pc.id;
  pc.currentOffice = 'princeps';
  pc.offices.push({ office: 'princeps', year: s.year });
  pc.dignitas += 300;
  s.families[s.playerFamilyId].prestige += 40;
  if (!s.player.achievements.includes('princeps')) s.player.achievements.push('princeps');
  s.flags.legionLoyalty = clamp(Math.round(45 + 30 * share + (s.flags.purplePaid ? 10 : 0)), 30, 85);
  s.flags.senateFavour = hated ? 50 : 30;
  s.world.stability = clamp(s.world.stability + (hated ? 8 : -5), 25, 75);
  s.world.plebUnrest = clamp(s.world.plebUnrest - 10, 0, 100);
  s.world.popularPower = 50;
  s.flags.cwCooldown = Math.max(s.flags.cwCooldown ?? 0, 36);
  s.player.command = undefined; // an emperor governs through his legates
  delete s.player.post;
  if (!pc.exiled) s.player.inRome = true;
  endPurple(s);
  clearWar(s);
  if (s.flags.purpleOwed) s.flags.purpleDue = absMonth(s) + DEBT_MONTHS;
  // a scenario's pretender, gathering legions for the same march (Galba in 68, Constantine in 312), is too late: his
  // rising (imperial.ts) was against the man you unseated, and the armies have chosen
  const pt = s.sflags.pretender ? s.people[s.sflags.pretender] : undefined;
  if (s.sflags.pretender) {
    delete s.sflags.pretender;
    if (pt?.alive && pt.id !== pc.id && pt.id !== old?.id) log(s, `${shortName(pt)}, who was gathering legions of his own for the same march, sends envoys to recognise you. The armies have chosen; he will wait.`, 'politics');
  }
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(pc)} was hailed emperor by the legions and took Rome${old ? ` from ${shortName(old)}` : ''}.`);
  log(s, `${shortName(pc)} enters Rome as emperor${old ? `; ${shortName(old)} has lost the throne` : ''}. The Senate meets to vote the powers.`, 'war');
  // the field, the gate, the Guard's gift, the fallen emperor (his memory, once he is dead: the scene that kills him calls
  // it), the Senate's law, the first night: engine/throneRoad.ts has the order and engine/acclamatio.ts the new scenes
  // the law of the powers is voted in that scene (purple_senate), and not again by the House (engine/senate.ts)
  s.sflags.senate_imperio = pc.id;
  if (!lawEnacted(s, 'lex_de_imperio')) {
    s.laws.push({ id: 'lex_de_imperio', enactedYear: s.year, proposerId: '' });
    applyWorldDeltas(s, LAWS.lex_de_imperio.onEnact);
  }
  s.pending.unshift(...throneScenes(how, { guard: !guardDone, old: old ? (old.alive ? 'alive' : 'dead') : undefined }));
}

/** For era.ts endCivilWar: a war for the throne you lead is settled in the imperial forms. */
export function settlePurple(s: GameState, won: boolean): void {
  if (won) takeThrone(s, s.sflags.purple ? 'battle' : 'decree');
  else lose(s, `Your bid for the purple ends in defeat; ${foeName(s)} is emperor still.`);
}

/** The next step after an army has chosen. */
function advance(s: GameState): void {
  const withN = list(s, 'purpleWith').length;
  const decided = withN + list(s, 'purpleAgainst').length;
  const left = list(s, 'purpleQueue').length;
  if (!withN && (decided >= 2 || !left) && !s.flags.purpleAlone) { s.flags.purpleAlone = 1; s.sflags.purple = 'alone'; return; }
  s.sflags.purple = left ? 'armies' : 'march';
}

function armyChooses(s: GameState, a: ArmyId, how: Approach): string {
  const p = declareOdds(s, a, how);
  const n = legionsOf(s, a);
  const leg = legateOf(s, a);
  const nm = cap(ARMIES[a].name(s.year));
  const parts: string[] = [];
  if (how === 'paid') parts.push(fx.money(s, -n * PER_LEGION_NOW));
  setList(s, 'purpleQueue', list(s, 'purpleQueue').filter((x) => x !== a));
  if (rand(s) < p) {
    setList(s, 'purpleWith', [...list(s, 'purpleWith'), a]);
    if (how === 'promised') { s.flags.purpleOwed = (s.flags.purpleOwed ?? 0) + n * PER_LEGION_PROMISED; parts.push(`you owe them ${fmtMoney(n * PER_LEGION_PROMISED)} denarii if you win`); }
    if (leg) addOpinion(leg, 10, 'he declared for you');
    parts.unshift(`${nm} ${many(s, [a]) ? 'hail you emperor and put your portrait on their standards' : 'hails you emperor and puts your portrait on its standards'} (${n} legion${n === 1 ? '' : 's'}).`);
    if (a === 'egypt') { s.world.grain = clamp(s.world.grain - 15, 0, 100); parts.push('Alexandria holds back the grain fleet: Rome\'s grain −15'); }
  } else {
    setList(s, 'purpleAgainst', [...list(s, 'purpleAgainst'), a]);
    if (leg) addOpinion(leg, -10, 'you asked him to betray his emperor');
    parts.unshift(`${nm} ${many(s, [a]) ? 'renew their oath' : 'renews its oath'} to ${foeName(s)}${how === 'paid' ? `, and ${many(s, [a]) ? 'keep' : 'keeps'} your silver` : ''}.`);
  }
  advance(s);
  return fx.join(...parts);
}

/** The road to Rome and the field where it is decided, by where you march from (from 330, toward the new Rome). */
function road(s: GameState): { pass: string; field: string; at: string } {
  const home = homeArmy(s) ?? 'danube';
  const east = home === 'east' || home === 'egypt';
  if (s.year >= 330) {
    if (east) return { pass: 'the roads of Asia to the Bosporus', field: 'Chrysopolis, across the water from Constantinople', at: 'Chrysopolis' };
    if (home === 'danube') return { pass: 'the military road through Naissus and Serdica', field: 'Adrianople, in Thrace', at: 'Adrianople' };
    return { pass: 'the Alps and the long road east through Illyricum', field: 'Mursa, on the Drava', at: 'Mursa' };
  }
  if (east) return { pass: 'the Cilician Gates and the crossing of the Hellespont', field: 'Cyzicus, on the Sea of Marmara', at: 'Cyzicus' };
  if (home === 'danube') return { pass: 'the Julian Alps', field: 'Cremona, on the Po', at: 'Cremona' };
  if (home === 'britain') return { pass: 'the Channel and the roads of Gaul', field: 'Lugdunum, where the Rhône meets the Saône', at: 'Lugdunum' };
  if (home === 'africa') return { pass: 'the crossing to Sicily and the coast road north', field: 'Capua, on the Appian Way', at: 'Capua' };
  return { pass: 'the Alps by the pass of the Great Saint Bernard', field: 'Bedriacum, between Cremona and Verona', at: 'Bedriacum' };
}

/** The legate on your staff best able to lead a vanguard, like Antonius Primus, who took Italy for Vespasian. */
function vanguardLegate(s: GameState): Person | undefined {
  return (s.player.command?.staff ?? []).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive)
    .sort((a, b) => stat(b, 'martial') - stat(a, 'martial'))[0];
}
/** His chance to seize the passes: his generalship against a difficulty of 10. */
const vanguardOdds = (p: Person) => clamp(0.5 + (stat(p, 'martial') - 10) * 0.045, 0.05, 0.95);
/** The defection risk while you wait for every army to gather: the stronger the emperor, the likelier one goes back. */
const waitRisk = (s: GameState) => (list(s, 'purpleWith').length ? 0.25 * emperorHold(s) : 0);

function march(s: GameState, how: 'force' | 'wait' | 'legate'): string {
  const r0 = s.flags.purpleR ?? 100, l0 = s.flags.purpleL ?? 100;
  const rd = road(s);
  let out = '';
  if (how === 'force') {
    s.flags.purpleR = Math.round(r0 * 0.92);
    s.flags.purpleL = Math.round(l0 * 0.85);
    out = `You drive the columns over ${rd.pass} at the soldiers' pace, not the baggage's, and catch the emperor's generals before his far legions come up. (Your army ×0.92, his ×0.85)`;
  } else if (how === 'wait') {
    s.flags.purpleR = Math.round(r0 * 1.12);
    s.flags.purpleL = Math.round(l0 * 1.05);
    out = 'You wait until every army that declared has joined you. (Your army ×1.12, his ×1.05)';
    const w = list(s, 'purpleWith');
    if (w.length && rand(s) < waitRisk(s)) {
      const back = w[w.length - 1];
      setList(s, 'purpleWith', w.slice(0, -1));
      setList(s, 'purpleAgainst', [...list(s, 'purpleAgainst'), back]);
      out = fx.join(out, `While you wait, ${ARMIES[back].name(s.year)} ${many(s, [back]) ? 'think better of it and go back' : 'thinks better of it and goes back'} to ${foeName(s)}.`);
    }
  } else {
    const leg = vanguardLegate(s);
    if (leg && rand(s) < vanguardOdds(leg)) {
      s.flags.purpleL = Math.round(l0 * 0.8);
      out = `${shortName(leg)} races ahead with the cavalry, seizes the passes and takes the emperor's outposts by surprise. (His army ×0.8)`;
      addOpinion(leg, 5, 'you trusted him with the vanguard');
    } else {
      s.flags.purpleR = Math.round(r0 * 0.9);
      out = `${leg ? shortName(leg) : 'Your legate'} is caught in the passes and loses half the vanguard. (Your army ×0.9)`;
    }
  }
  s.sflags.purple = 'guard';
  return out;
}

const guardName = (s: GameState) => (s.year >= 312 ? 'the palace guard' : 'the Praetorian Guard');
/** The Guard's price for abandoning the emperor: the stronger he is, the dearer they come. */
export const guardPrice = (s: GameState) => Math.round((150_000 + 500_000 * emperorHold(s)) / 5_000) * 5_000;
/** The chance the Guard takes your money and gives you Rome: they sell a weak emperor, and back the likely winner. */
export function guardOdds(s: GameState, promised: boolean): number {
  const f = forces(s);
  const share = (f.own + f.declared) / Math.max(1, f.own + f.declared + f.loyal);
  return clamp((0.6 * (1 - emperorHold(s)) + 0.3 * share - 0.05) * (promised ? 0.6 : 1), 0.03, 0.8);
}
function guardSellsHim(s: GameState): string {
  const em = foe(s);
  if (em?.alive) killPerson(s, em, s.year >= 312 ? ', killed by his own guards' : ', killed by his own Praetorians, who sold the throne');
  s.flags.purpleGuard = 1; // their price was their accession gift: they expect no second one
  takeThrone(s, 'guard');
  return `In the night the Guard's tribunes go to the palace. In the morning the Senate learns that ${em ? shortName(em) : 'the emperor'} is dead, and that you are emperor. Not a legion has had to fight. ${THRONE_GAIN}`;
}

function clemency(s: GameState): number {
  const em = foe(s);
  if (!em) return 0.3;
  const kind = em.traits.filter((t) => ['honest', 'generous', 'calm', 'stoic', 'pious'].includes(t)).length;
  const cruel = em.traits.filter((t) => ['wrathful', 'deceitful'].includes(t)).length;
  return clamp(0.1 + kind * 0.1 - cruel * 0.1, 0.03, 0.6);
}
const fleeOdds = (s: GameState) => clamp(0.3 + stat(player(s), 'intrigue') * 0.03, 0.05, 0.9);

/** Each month: the next step of a bid in progress, the death of the usurper or the emperor, the soldiers' silver when it
 *  falls due, the fallen emperor on his island. Wired from era.ts checkEra; safe to call twice a month (the tick). */
export function purpleMonthly(s: GameState): void {
  if (s.gameOver) return;
  // a war for the throne begun by another road (a pact broken, a dictator who kept his lictors) takes these forms too
  if (!s.sflags.purple && s.era === 'civil_war' && s.sflags.cwRebel === s.playerId && s.sflags.cwFromPrincipate === '1' && s.year >= PURPLE_FROM) beginUsurpation(s, 'adopted');
  if (!s.sflags.purple && !s.flags.purpleOwed && !s.sflags.exEmperor && !s.sflags.purpleFallen) { delete s.flags.purpleTick; return; } // nothing afoot: no flags, no dice
  const now = absMonth(s);
  if (s.flags.purpleTick === now) return;
  s.flags.purpleTick = now;
  const st = stage(s);
  if (!st) { delete s.sflags.purple; afterTheMarch(s, now); return; }
  if (s.sflags.cwRebel !== s.playerId || s.era !== 'civil_war') { collapse(s); return; }
  if (!s.player.command) { lose(s, 'Your army melts away without its general.'); return; }
  s.flags.purpleMonths = (s.flags.purpleMonths ?? 0) + 1;
  s.world.stability = clamp(s.world.stability - 0.5, 0, 100);
  s.world.treasury -= 150_000;
  // the emperor dies while you march: the Senate and the armies loyal to Rome raise another, unless you are already the stronger
  const em = foe(s);
  if (!em?.alive) {
    const f = forces(s);
    const next = f.own + f.declared >= f.loyal ? undefined : throneClaimant(s);
    if (!next) {
      log(s, `${em ? shortName(em) : 'The emperor'} is dead, and no one will fight for an empty throne against your legions. The Senate sends envoys to your camp. ${THRONE_GAIN}`, 'war');
      takeThrone(s, 'vacant');
      return;
    }
    crownLoyal(s, next);
    log(s, `${em ? shortName(em) : 'The emperor'} is dead. The Senate and the armies that hold to Rome hail ${shortName(next)} in his place; the war goes on against him.`, 'war');
  }
  if (s.pending.some((e) => e.eventId.startsWith('purple_'))) return; // one scene at a time
  const army = list(s, 'purpleQueue')[0];
  if (st === 'armies' && !army) { advance(s); return; }
  s.pending.push({ eventId: SCENE[st], ctx: st === 'armies' ? { army } : {} });
}

/** After the march: the promised silver falls due, and a spared emperor writes letters from his island. */
function afterTheMarch(s: GameState, now: number): void {
  const rome = rulesNow(s);
  const waiting = (id: string) => s.pending.some((e) => e.eventId === id);
  if (s.flags.purpleOwed && !rome) { delete s.flags.purpleOwed; delete s.flags.purpleDue; }
  if (s.flags.purpleOwed && now >= (s.flags.purpleDue ?? now) && !waiting('purple_debt')) s.pending.push({ eventId: 'purple_debt', ctx: {} });
  if (s.sflags.purpleFallen && !['purple_fallen', 'purple_memory', 'purple_senate'].some(waiting)) delete s.sflags.purpleFallen;
  const ex = s.sflags.exEmperor ? s.people[s.sflags.exEmperor] : undefined;
  if (s.sflags.exEmperor && (!ex?.alive || !rome)) delete s.sflags.exEmperor;
  else if (ex && !waiting('purple_island') && rand(s) < ISLAND_PLOT) s.pending.push({ eventId: 'purple_island', ctx: {} });
}
/** Each month a spared emperor lives, the chance his friends start plotting. */
const ISLAND_PLOT = 0.02;

// ————————————————— The acclamation, and the action that invites it —————————————————

function acclaim(s: GameState, how: 'paid' | 'promised'): string {
  if (s.year < PURPLE_FROM) {
    // before Augustus' settlement a march on Rome is the Republic's civil war (era.ts), as it always was
    const cmd = s.player.command;
    let paid = '';
    if (how === 'paid' && cmd) {
      paid = fx.join(fx.money(s, -acclaimCost(s)), 'loyalty +10');
      cmd.loyalty = clamp(cmd.loyalty + 10, 0, 100);
    }
    s.sflags.cwFromPrincipate = '1';
    beginCivilWar(s, s.playerId, 'senate');
    return fx.join('The legions roar your name, and the cheering does not stop until dawn. There is no going back.', paid);
  }
  // the shield is first recorded for Julian at Paris in 360 (Ammianus 20.4.17): before it, the cloak and the oath
  const hailed = s.year >= 360
    ? 'They raise you on a shield and throw a purple cloak over your shoulders.'
    : 'They hail you Imperator and Augustus, throw a purple cloak over your shoulders, and swear the oath to you, legion by legion.';
  return fx.join(`${hailed} Couriers ride for every frontier before dawn.`, beginUsurpation(s, how));
}

ACTIONS.push({
  id: 'purple_bid', name: 'Let Your Legions Hail You Emperor', category: 'command',
  desc: 'Let it be known in the camp what you would pay, and wait for the evening when they hail you Augustus and swear the oath to you. Then every army on every frontier must choose between you and the emperor in Rome, and the throne goes to the side the armies choose: your own legions alone are never enough.',
  visible: (s) => s.year >= PURPLE_FROM && !!s.player.command?.legions && !!reigning(s) && !player(s).exiled,
  blocked: (s) => {
    const cmd = s.player.command;
    if (!cmd) return 'You must command legions.';
    if (s.flags.wasHostis) return 'You have already been declared a public enemy once. No army will follow you again.';
    if (cmd.loyalty < 70) return `Your legions are not loyal enough (${cmd.loyalty}/70). Win battles and pay them.`;
    if (s.pending.some((e) => e.eventId === 'troops_acclaim')) return 'Your soldiers are already shouting your name.';
    return null;
  },
  odds: (s) => throneOdds(s),
  gain: () => 'The throne, if the armies choose you; if you lose, death or exile',
  run: (s) => {
    s.pending.push({ eventId: 'troops_acclaim', ctx: { bid: 1 } });
    return 'Your officers carry the word through the camp. By evening the soldiers are crowding round your tribunal.';
  },
});

// ————————————————— Scenes —————————————————

const armyOf = (c: Record<string, string | number>): ArmyId => (String(c.army) in ARMIES ? (String(c.army) as ArmyId) : 'danube');
/** "the legions of the Rhine" are many, though one army; "the field army of Gaul" is one */
const many = (s: GameState, xs: readonly ArmyId[]) => xs.length > 1 || xs.some((a) => / legions? /.test(` ${ARMIES[a].name(s.year)} `));
const sideNote = (s: GameState) => {
  const w = list(s, 'purpleWith'), a = list(s, 'purpleAgainst');
  return `${w.length ? `${cap(names(s, w))} ${many(s, w) ? 'have' : 'has'} declared for you.` : 'No army has declared for you yet.'}${a.length ? ` ${cap(names(s, a))} ${many(s, a) ? 'stand' : 'stands'} by ${foeName(s)}.` : ''}`;
};
/** Risings that failed, as a man of that year could know them: Scribonianus in Dalmatia, AD 42 (Suetonius, Claudius 13),
 *  Vindex in 68, Saturninus in January 89, Avidius Cassius in 175 (Dio 72.27). */
export function aloneExamples(y: number): string {
  if (y > 175) return 'Saturninus rose on the Rhine with two legions and was dead within the month; Avidius Cassius ruled the East for three months before a centurion brought his head to Marcus.';
  if (y > 88) return 'Vindex raised Gaul against Nero and was dead by the end of the spring; Saturninus rose on the Rhine with two legions and was dead within the month.';
  if (y > 68) return 'Scribonianus raised two legions in Dalmatia against Claudius, and by the fifth day they had left him; Vindex raised Gaul against Nero and was dead by the end of the spring.';
  if (y > 42) return 'Scribonianus raised two legions in Dalmatia against Claudius, and by the fifth day they had left him.';
  return 'Men remember what becomes of a general whose neighbours sit still.';
}
const strengthNote = (s: GameState) => { const f = forces(s); return `Legions: yours ${f.own}, declared for you ${f.declared}, still with ${foeName(s)} ${f.loyal}${s.flags.purpleGuard ? '' : ` and ${guardName(s)}`}.`; };
const reignNote = (s: GameState) => { const em = foe(s); return em ? `${shortName(em)} has reigned ${reignYears(s, em) < 1 ? 'less than a year' : `${reignYears(s, em)} year${reignYears(s, em) === 1 ? '' : 's'}`}; his hold on the armies is ${holdWord(emperorHold(s))}.` : ''; };
const fallen = (s: GameState) => (s.sflags.purpleFallen ? s.people[s.sflags.purpleFallen] : undefined);
const fallenHated = (s: GameState) => { const f = fallen(s); return !!f && senateHates(f); };
const fallenDead = (s: GameState) => { const f = fallen(s); return !!f && !f.alive; };
/** The fallen emperor dies, and the Senate must next decide what to do with his memory. */
function endFallen(s: GameState, cause: string): void {
  const f = fallen(s);
  if (!f) return;
  s.sflags.memorySettled = f.id; // asked here, and not a second time by engine/religion.ts
  killPerson(s, f, cause);
  s.pending.unshift({ eventId: 'purple_memory', ctx: {} });
}

const PURPLE_EVENTS: Record<string, EventDef> = {
  troops_acclaim: {
    id: 'troops_acclaim', image: '👑', title: () => 'Hail, Imperator!',
    text: (s, c) => {
      const em = reigning(s);
      const who = em ? shortName(em) : 'the emperor';
      if (s.year < PURPLE_FROM) return `After the evening sacrifice the legions crowd round your tribunal. They are shouting your name, and "Imperator". If you refuse, they may kill you. If you accept, you march on ${em ? shortName(em) : 'Rome'}.`;
      const armies = freshQueue(s).map((a) => `${ARMIES[a].name(s.year)} ${legionsOf(s, a)}`).join(', ');
      return `${Number(c.bid) ? 'You have let it be known what you would pay. ' : ''}After the evening sacrifice the legions crowd round your tribunal. Someone has torn a purple cloak from a standard; they are shouting your name, and "Augustus".\n\nYour ${ownLegions(s)} legion${ownLegions(s) === 1 ? '' : 's'} cannot take Rome alone. ${who} has every other legion of the empire behind him until its army chooses otherwise: ${armies || 'none to ask'}. ${reignNote(s)}`;
    },
    valid: (s) => !!s.player.command && !!reigning(s) && !s.flags.wasHostis,
    options: [
      {
        label: 'Take the purple, and pay the donative now.',
        labelFn: (s) => (s.year < PURPLE_FROM ? 'Accept, pay them, and march on Rome.' : 'Take the purple, and pay the donative now.'),
        hint: (s) => (s.year < PURPLE_FROM
          ? `−${fmtMoney(acclaimCost(s))} denarii; loyalty +10; civil war: you are the rebel`
          : `−${fmtMoney(acclaimCost(s))} denarii (${fmtMoney(ACCLAIM_NOW)} a legion), your legions' loyalty +10 · the throne ≈ ${pct(throneOdds(s, 10))} if you promise every army a donative and hold the line in the battle`),
        blocked: (s) => (s.player.money < acclaimCost(s) ? `Not enough money (${fmtMoney(acclaimCost(s))} denarii)` : null),
        effect: (s) => acclaim(s, 'paid'),
      },
      {
        label: 'Take the purple, and promise them twice as much on the day of victory.',
        labelFn: (s) => (s.year < PURPLE_FROM ? 'Accept the purple and march on Rome.' : 'Take the purple, and promise them twice as much on the day of victory.'),
        hint: (s) => (s.year < PURPLE_FROM ? 'Civil war: you are the rebel' : `You owe ${fmtMoney(acclaimPromise(s))} denarii if you win · the throne ≈ ${pct(throneOdds(s))} if you promise every army a donative and hold the line in the battle`),
        effect: (s) => acclaim(s, 'promised'),
      },
      {
        label: 'Refuse, and send the cloak to the emperor.',
        labelFn: (s, c) => (Number(c.bid) ? 'Think better of it, and burn your letters.' : s.year < PURPLE_FROM ? 'Refuse, and send word of your loyalty to the Princeps.' : 'Refuse, and send the cloak to the emperor.'),
        hint: (_s, c) => (Number(c.bid) ? 'Loyalty −5: your officers are disappointed' : 'Loyalty −10; his opinion +15'),
        effect: (s, c) => {
          const cmd = s.player.command;
          if (cmd) cmd.loyalty = clamp(cmd.loyalty - (Number(c.bid) ? 5 : 10), 0, 100);
          if (Number(c.bid)) return 'Your officers go back to their tents. (Loyalty −5)';
          if (s.princepsId) addOpinion(s.people[s.princepsId], 15);
          return 'The soldiers mutter. In Rome, your loyalty is noted. (Loyalty −10)';
        },
      },
    ],
  },
  purple_army: {
    id: 'purple_army', image: '🦅', title: (s, c) => `A Rider from ${ARMIES[armyOf(c)].seat(s.year)}`,
    text: (s, c) => {
      const a = armyOf(c);
      const leg = legateOf(s, a);
      const n = legionsOf(s, a);
      const mood = !leg ? '' : leg.opinion >= 30 ? ', an old friend,' : leg.opinion <= -20 ? ', who has never liked you,' : '';
      return `${cap(ARMIES[a].name(s.year))} (${n} legion${n === 1 ? '' : 's'}) ${many(s, [a]) ? 'have' : 'has'} not yet taken the oath to anyone. ${many(s, [a]) ? 'Their' : 'Its'} legate${leg ? `, ${shortName(leg)}${mood || ','}` : ''} waits for your letter, and for ${foeName(s)}'s.${a === 'egypt' ? ' Egypt holds Rome\'s grain: whoever has Alexandria can starve the city.' : ''}\n\n${sideNote(s)} ${reignNote(s)} ${strengthNote(s)} If the battle were fought today you would win it ${pct(battleOdds(s, 'steady'))} of the time.`;
    },
    valid: (s, c) => s.sflags.purple === 'armies' && !!s.player.command && String(c.army) in ARMIES,
    options: [
      {
        label: 'Send silver now: a donative for every man.',
        hint: (s, c) => { const a = armyOf(c); return `−${fmtMoney(legionsOf(s, a) * PER_LEGION_NOW)} denarii, spent either way · ${pct(declareOdds(s, a, 'paid'))} they declare for you`; },
        blocked: (s, c) => (s.player.money < legionsOf(s, armyOf(c)) * PER_LEGION_NOW ? `Not enough money (${fmtMoney(legionsOf(s, armyOf(c)) * PER_LEGION_NOW)} denarii)` : null),
        effect: (s, c) => armyChooses(s, armyOf(c), 'paid'),
      },
      {
        label: 'Promise them a donative on the day of victory.',
        hint: (s, c) => { const a = armyOf(c); return `${pct(declareOdds(s, a, 'promised'))} they declare for you; if they do, you owe ${fmtMoney(legionsOf(s, a) * PER_LEGION_PROMISED)} denarii when you win`; },
        effect: (s, c) => armyChooses(s, armyOf(c), 'promised'),
      },
      {
        label: 'Write to the legate: honour, old friendship, the good of Rome.',
        hint: (s, c) => `No cost · ${pct(declareOdds(s, armyOf(c), 'letters'))} they declare for you`,
        effect: (s, c) => armyChooses(s, armyOf(c), 'letters'),
      },
    ],
  },
  purple_alone: {
    id: 'purple_alone', image: '🌑', title: () => 'No One Comes',
    text: (s) => `${sideNote(s)} The rumour runs through your camp that the emperor's legions are already marching, and your soldiers have begun to count heads. ${aloneExamples(s.year)}\n\n${strengthNote(s)}`,
    valid: (s) => s.sflags.purple === 'alone' && !!s.player.command,
    options: [
      {
        label: 'Fight on: another army may yet come over.',
        hint: (s) => `${list(s, 'purpleQueue').length} more ${list(s, 'purpleQueue').length === 1 ? 'army' : 'armies'} still to choose · the battle at today's strength: ${pct(battleOdds(s, 'steady'))}`,
        effect: (s) => { s.sflags.purple = list(s, 'purpleQueue').length ? 'armies' : 'march'; return 'You double the guard on your own tent, and wait for the riders.'; },
      },
      {
        label: 'Send the purple cloak to the emperor and beg his mercy.',
        hint: (s) => `Mercy ${pct(clamp(clemency(s) + 0.25, 0.05, 0.85))}: he sends you to an island (exile for 20 years: a fine of 35% of your money, dignitas −40%, popularity −15); otherwise you are executed${hostisNote(s)}`,
        effect: (s) => {
          const p = clamp(clemency(s) + 0.25, 0.05, 0.85);
          const name = foeName(s);
          standDown(s);
          if (rand(s) < p) return fx.join(`${name} is merciful, as emperors who have won can afford to be.`, exilePlayer(s, 20));
          playerDies(s, `executed on the orders of ${name}, after his legions had hailed him emperor`, true);
          return '';
        },
      },
      {
        label: 'Flee across the frontier before your own men sell you.',
        hint: (s) => `Escape ${pct(fleeOdds(s))}: exile for 10 years (a fine of 35% of your money, dignitas −40%, popularity −15); otherwise your own soldiers kill you for the reward${hostisNote(s)}`,
        effect: (s) => {
          const p = fleeOdds(s);
          standDown(s);
          if (rand(s) < p) return fx.join('You ride out by night with a handful of horsemen and cross the frontier.', exilePlayer(s, 10, { town: { name: 'the lands beyond the frontier', what: 'out of reach of the man you rose against' } }));
          playerDies(s, 'killed by his own soldiers, who carried his head to the emperor', true);
          return '';
        },
      },
    ],
  },
  purple_march: {
    id: 'purple_march', image: '🏔', title: () => 'The March on Rome',
    text: (s) => { const rd = road(s); return `${sideNote(s)} The road to Rome runs over ${rd.pass}. ${foeName(s)}'s generals are gathering his legions to meet you at ${rd.field}.\n\n${strengthNote(s)} At this moment you would win the battle ${pct(battleOdds(s, 'steady'))} of the time.`; },
    valid: (s) => s.sflags.purple === 'march' && !!s.player.command,
    options: [
      { label: 'Force the pace and catch him before his far legions come up.', hint: () => 'Your army ×0.92 (stragglers), his ×0.85 (reinforcements too late)', effect: (s) => march(s, 'force') },
      { label: 'Wait until every army that declared has joined you.', hint: (s) => `Your army ×1.12, his ×1.05; ${pct(waitRisk(s))} that the last army to declare goes back to him while you wait`, effect: (s) => march(s, 'wait') },
      {
        label: 'Send a legate ahead with the cavalry to seize the passes.',
        hint: (s) => { const l = vanguardLegate(s); return l ? `${shortName(l)}'s generalship: ${pct(vanguardOdds(l))} he takes the passes (his army ×0.8); otherwise the vanguard is cut up (your army ×0.9)` : 'You have no legate on your staff to send'; },
        blocked: (s) => (vanguardLegate(s) ? null : 'You have no legate on your staff to send.'),
        effect: (s) => march(s, 'legate'),
      },
    ],
  },
  purple_bribe: {
    id: 'purple_bribe', image: '🗝', title: (s) => (s.year >= 312 ? 'The Palace Guard' : 'The Guard\'s Price'),
    text: (s) => `A tribune of ${guardName(s)} comes to your camp in a merchant's cloak. ${s.year >= 193 && s.year < 312 ? 'The Guard once sold the empire at auction to Didius Julianus, and its price has not fallen since. ' : ''}${foeName(s)} pays them well; you could pay them better.\n\n${strengthNote(s)}`,
    valid: (s) => s.sflags.purple === 'guard' && !!s.player.command,
    options: [
      {
        label: 'Pay the Guard its price.',
        hint: (s) => `−${fmtMoney(guardPrice(s))} denarii · ${pct(guardOdds(s, false))} they abandon ${foeName(s)} and give you Rome without a battle (${THRONE_HINT}); otherwise they keep to their camp, and their cohorts are not in the battle`,
        blocked: (s) => (s.player.money < guardPrice(s) ? `Not enough money (${fmtMoney(guardPrice(s))} denarii)` : null),
        effect: (s) => {
          const p = guardOdds(s, false);
          const paid = fx.money(s, -guardPrice(s));
          if (rand(s) < p) return fx.join(paid, guardSellsHim(s));
          s.flags.purpleGuard = 1;
          s.sflags.purple = 'battle';
          return fx.join(paid, 'The Guard takes your silver and stays in its camp: it will fight for no one.');
        },
      },
      {
        label: 'Promise them half as much again on the day you enter Rome.',
        hint: (s) => `${pct(guardOdds(s, true))} they abandon him, and the throne is yours (${THRONE_HINT}; you owe ${fmtMoney(Math.round(guardPrice(s) * 1.5))} denarii); otherwise they fight for him`,
        effect: (s) => {
          if (rand(s) < guardOdds(s, true)) { s.flags.purpleOwed = (s.flags.purpleOwed ?? 0) + Math.round(guardPrice(s) * 1.5); return guardSellsHim(s); }
          s.sflags.purple = 'battle';
          return 'The tribune laughs. Promises, he says, are what emperors pay the Senate with.';
        },
      },
      { label: 'Send them nothing: men who sell one emperor will sell the next.', hint: () => `The Guard fights for him in the battle (its cohorts count as ${GUARD_LEGIONS} legions)`, effect: (s) => { s.sflags.purple = 'battle'; return 'You send the tribune back with nothing but a message for his men.'; } },
    ],
  },
  purple_battle: {
    id: 'purple_battle', image: '⚔', title: (s) => `The Battle of ${road(s).at}`,
    text: (s) => `The armies meet at ${road(s).field}: Roman against Roman, the same armour, the same eagles, the same drill. ${foeName(s)}'s generals have drawn up his legions across your road. Whoever holds the field tonight holds the empire.\n\n${strengthNote(s)} ${reignNote(s)}`,
    valid: (s) => s.sflags.purple === 'battle' && !!s.player.command,
    options: (['aggressive', 'steady', 'cautious'] as Tactic[]).map((t) => ({
      label: `${TACTICS[t].name}: ${TACTICS[t].desc}`,
      labelFn: (s: GameState) => `${TACTICS[t].name}: ${tacticDesc(s, t)}`,
      hint: (s: GameState) => `Victory ${pct(battleOdds(s, t))}: the throne is yours (${THRONE_HINT}); if beaten, your army breaks and your life is in the emperor's hands`,
      effect: (s: GameState) => {
        return purpleFought(s, rand(s) < battleOdds(s, t));
      },
    })),
  },
  purple_lost: {
    id: 'purple_lost', image: '☠', title: () => 'The Purple Lost',
    text: () => 'Your army is broken. Men who hailed you emperor a few months ago are tearing your portrait from their standards to save their own lives. A freedman offers you a sword.',
    options: [
      { label: 'Die by your own hand, as Otho did, to spare Rome a longer war.', hint: (s) => `You die by your own hand${hostisNote(s)}`, effect: (s) => { playerDies(s, 'by his own hand, as Otho did, after his legions were beaten', true); return ''; } },
      {
        label: 'Flee, and hide until the hunt is over.',
        hint: (s) => `Escape ${pct(fleeOdds(s))}: exile for 10 years (a fine of 35% of your money, dignitas −40%, popularity −15); otherwise you are cut down as you flee${hostisNote(s)}`,
        effect: (s) => {
          if (rand(s) < fleeOdds(s)) return exilePlayer(s, 10, { fled: true });
          playerDies(s, 'cut down while fleeing after his legions were beaten', true);
          return '';
        },
      },
      {
        label: 'Throw yourself on the emperor\'s mercy.',
        hint: (s) => `Mercy ${pct(clemency(s))}: he sends you to an island (exile for 20 years: a fine of 35% of your money, dignitas −40%, popularity −15); otherwise you are executed${hostisNote(s)}`,
        effect: (s) => {
          if (rand(s) < clemency(s)) return fx.join('He has won; he can afford to be merciful.', exilePlayer(s, 20));
          playerDies(s, 'executed as a public enemy after his legions were beaten', true);
          return '';
        },
      },
    ],
  },
  purple_guard: {
    id: 'purple_guard', image: '🛡', title: (s) => (s.year >= 312 ? 'The Palace Guard' : 'The Praetorians'),
    text: (s) => `${cap(guardName(s))} ${s.year >= 312 ? 'wait at the palace doors' : s.year >= 193 ? 'wait in their camp on the Viminal: the men who sold the empire at auction to Didius Julianus' : s.year >= 41 ? 'wait in their camp on the Viminal: the men who carried Claudius to their camp and made him emperor' : 'wait in their camp: the cohorts sworn to guard the emperor\'s person'}. They expect the gift every new emperor gives them, and they are watching your legions.`,
    valid: (s) => rulesNow(s),
    options: [
      { label: 'Pay the Guard its gift from the treasury.', hint: () => `Treasury −${fmtMoney(GUARD_GIFT)}; the Guard swears to you (legion loyalty +5)`, effect: (s) => { s.world.treasury -= GUARD_GIFT; s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + 5, 0, 100); return `The Guard swears the oath. (Treasury −${fmtMoney(GUARD_GIFT)}; legion loyalty +5)`; } },
      {
        label: 'Disband them, and make a new Guard of your own legionaries.',
        hint: () => 'Legion loyalty +10 (your soldiers take their places); Senate favour −3, stability −2: thousands of angry men turned loose on Italy',
        effect: (s) => {
          s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + 10, 0, 100);
          s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 3, 0, 100);
          s.world.stability = clamp(s.world.stability - 2, 0, 100);
          return 'You summon them unarmed to a parade, surround them with your legions and strip them of their belts. Your own veterans march into the camp. (Legion loyalty +10; Senate favour −3; stability −2)';
        },
      },
      { label: 'Promise them the gift later.', hint: () => `You owe ${fmtMoney(GUARD_GIFT_PROMISED)} denarii more when the soldiers' silver falls due; legion loyalty −3`, effect: (s) => { s.flags.purpleOwed = (s.flags.purpleOwed ?? 0) + GUARD_GIFT_PROMISED; s.flags.purpleDue ??= absMonth(s) + DEBT_MONTHS; s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) - 3, 0, 100); return 'The Guard grumbles, and waits. (Legion loyalty −3)'; } },
    ],
  },
  purple_fallen: {
    id: 'purple_fallen', image: '⛓', title: () => 'The Fallen Emperor',
    text: (s) => { const f = fallen(s); const y = f ? reignYears(s, f) : 0; return `${f ? shortName(f) : 'The fallen emperor'}${y >= 1 ? `, who reigned ${y} year${y === 1 ? '' : 's'},` : ''} is found hiding in a porter's lodge of the palace, a bed pushed against the door. The soldiers drag him out and wait for your word.`; },
    valid: (s) => rulesNow(s) && !!fallen(s)?.alive,
    options: [
      { label: 'Let him choose his own death.', hint: () => 'He dies by his own hand; Senate favour +3, dignitas +10: Rome sees an emperor with manners', effect: (s) => { endFallen(s, ', by his own hand, when the throne was lost'); s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + 3, 0, 100); return fx.join('He is given a dagger and an hour.', fx.dignitas(s, 10), 'Senate favour +3'); } },
      { label: 'Leave him to the soldiers.', hint: () => 'He is killed in the palace; legion loyalty +4, Senate favour −2', effect: (s) => { endFallen(s, ', killed by the soldiers in the palace'); s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + 4, 0, 100); s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 2, 0, 100); return 'You look away. (Legion loyalty +4; Senate favour −2)'; } },
      {
        label: 'Try him before the Senate as a public enemy, and execute him.',
        hint: (s) => (fallenHated(s) ? 'He dies on the Gemonian Stairs; popularity +5, Senate favour +4, stability −2' : 'He dies on the Gemonian Stairs; popularity −6, Senate favour −6, stability −2: Rome liked him'),
        effect: (s) => {
          const hated = fallenHated(s);
          endFallen(s, ', executed as a public enemy on the Gemonian Stairs');
          s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + (hated ? 4 : -6), 0, 100);
          s.world.stability = clamp(s.world.stability - 2, 0, 100);
          return fx.join(fx.popularity(s, hated ? 5 : -6), `Senate favour ${hated ? '+4' : '−6'}, stability −2`);
        },
      },
      {
        label: 'Spare him: an island, and a guard.',
        hint: () => `Senate favour +6, dignitas +15 (clemency); while he lives, ${pct(ISLAND_PLOT)} a month that his friends plot to restore him`,
        effect: (s) => {
          const f = fallen(s);
          if (f) { f.exiled = true; s.sflags.exEmperor = f.id; }
          s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + 6, 0, 100);
          return fx.join('He is rowed out to an island with a centurion and a cook.', fx.dignitas(s, 15), 'Senate favour +6');
        },
      },
    ],
  },
  purple_memory: {
    id: 'purple_memory', image: '🗿', title: () => 'His Memory',
    text: (s) => { const f = fallen(s); return `The Senate waits to learn what you want done with the name of ${f ? shortName(f) : 'the dead emperor'}. His statues can be thrown down and his name chiselled from every stone, as if he had never reigned; or he can be made a god, and you his avenger and heir.`; },
    valid: (s) => rulesNow(s) && fallenDead(s),
    options: [
      {
        label: 'Condemn his memory.',
        hint: (s) => (fallenHated(s) ? 'Senate favour +8; his house −30' : 'Senate favour −4: they loved him; his house −30'),
        effect: (s) => {
          const f = fallen(s);
          const hated = !!f && senateHates(f);
          if (f) addRelation(s, f.familyId, -30);
          s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + (hated ? 8 : -4), 0, 100);
          delete s.sflags.purpleFallen;
          if (f) s.player.houseHistory.push(`${yearLabel(s.year)}: the Senate condemned the memory of ${shortName(f)} at the wish of ${shortName(player(s))}.`);
          return `His name is chiselled from the stones. (Senate favour ${hated ? '+8' : '−4'}; his house −30)`;
        },
      },
      {
        label: 'Ask the Senate to make him a god.',
        hint: (s) => (fallenHated(s) ? 'Legion loyalty +5; Senate favour −8' : 'Legion loyalty +5; Senate favour +4; dignitas +10'),
        effect: (s) => {
          const f = fallen(s);
          const hated = !!f && senateHates(f);
          s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + 5, 0, 100);
          s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + (hated ? -8 : 4), 0, 100);
          delete s.sflags.purpleFallen;
          return fx.join(`A senator swears he saw his spirit rise from the pyre. (Legion loyalty +5; Senate favour ${hated ? '−8' : '+4'})`, hated ? '' : fx.dignitas(s, 10));
        },
      },
      { label: 'Let the Senate do as it pleases.', hint: () => 'Nothing changes', effect: (s) => { delete s.sflags.purpleFallen; return 'He is buried quietly in his family\'s tomb.'; } },
    ],
  },
  purple_senate: {
    id: 'purple_senate', image: '📜', title: (s) => (s.year < 235 ? 'The Law of the Powers' : s.year < 282 ? 'The Decree of the Powers' : 'The Senate Is Told'),
    text: (s) => `${s.year >= 282 ? 'The Senate meets in the Curia, to be told. The army has made you emperor, and there is nothing left to vote. It shouts its good wishes, and a clerk counts how many times' : s.year >= 235 ? 'The Senate meets in the Curia and passes the decree that confers every power at once. No one has thought of asking the people' : s.year < 69 ? 'The Senate meets in the Curia and votes you in one sitting every power Augustus gathered piece by piece' : 'The Senate meets in the Curia and passes the law that confers every power at once, as it did for Vespasian'}: the tribunician power, an imperium greater than any governor's, the right to make war and treaties, to summon the Senate and commend its candidates, and the names Imperator Caesar Augustus.\n\nThe consuls ask how the law should name you.`,
    valid: (s) => rulesNow(s),
    options: [
      { label: 'Accept the powers, and refuse the title Father of the Fatherland for now.', hint: () => 'Senate favour +10; dignitas +20', effect: (s) => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + 10, 0, 100); delete s.sflags.purpleFallen; return fx.join('The Senate is charmed by your modesty. Senate favour +10', fx.dignitas(s, 20)); } },
      { label: 'Take every name and honour they offer, today.', hint: () => 'Dignitas +60; Senate favour −10', effect: (s) => { s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 10, 0, 100); delete s.sflags.purpleFallen; return fx.join(fx.dignitas(s, 60), 'Senate favour −10'); } },
      { label: 'Date your reign from the day the legions hailed you, not from this vote.', hint: () => 'Legion loyalty +10; Senate favour −8: the soldiers made you, not the Senate, as Vespasian let it be known', effect: (s) => { s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + 10, 0, 100); s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 8, 0, 100); delete s.sflags.purpleFallen; return 'The law is dated from your acclamation. (Legion loyalty +10; Senate favour −8)'; } },
    ],
  },
  purple_debt: {
    id: 'purple_debt', image: '💰', title: () => 'The Soldiers\' Silver',
    text: (s) => `You promised the soldiers ${fmtMoney(s.flags.purpleOwed ?? 0)} denarii for the day of victory. The day has come and gone, and the centurions are asking.`,
    valid: (s) => rulesNow(s) && (s.flags.purpleOwed ?? 0) > 0,
    options: [
      { label: 'Pay it from the treasury.', hint: (s) => `Treasury −${fmtMoney(s.flags.purpleOwed ?? 0)}; legion loyalty +5`, effect: (s) => { const o = s.flags.purpleOwed ?? 0; s.world.treasury -= o; s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + 5, 0, 100); delete s.flags.purpleOwed; delete s.flags.purpleDue; return `The silver goes out to the camps. (Treasury −${fmtMoney(o)}; legion loyalty +5)`; } },
      {
        label: 'Pay it from your own purse.',
        hint: (s) => `${fmtMoney(-(s.flags.purpleOwed ?? 0))} denarii; legion loyalty +8, Senate favour +3`,
        blocked: (s) => (s.player.money < (s.flags.purpleOwed ?? 0) ? 'Not enough money' : null),
        effect: (s) => { const o = s.flags.purpleOwed ?? 0; s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) + 8, 0, 100); s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) + 3, 0, 100); delete s.flags.purpleOwed; delete s.flags.purpleDue; return fx.join(fx.money(s, -o), 'legion loyalty +8, Senate favour +3'); },
      },
      { label: 'Put them off.', hint: () => 'Legion loyalty −20: soldiers remember who paid them', effect: (s) => { s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) - 20, 0, 100); delete s.flags.purpleOwed; delete s.flags.purpleDue; return 'The centurions go back to the camps with nothing. (Legion loyalty −20)'; } },
    ],
  },
  purple_island: {
    id: 'purple_island', image: '🏝', title: () => 'The Man on the Island',
    text: (s) => `Letters have been taken between ${s.sflags.exEmperor && s.people[s.sflags.exEmperor] ? shortName(s.people[s.sflags.exEmperor]) : 'the fallen emperor'}, on his island, and officers of the legions he once paid. Nothing has happened yet.`,
    valid: (s) => rulesNow(s) && !!s.sflags.exEmperor && !!s.people[s.sflags.exEmperor]?.alive,
    options: [
      { label: 'Send a centurion to the island.', hint: () => 'He dies; Senate favour −6, stress +5', effect: (s) => { const p = s.people[s.sflags.exEmperor]; if (p) killPerson(s, p, ', killed on his island by a centurion sent from Rome'); delete s.sflags.exEmperor; s.flags.senateFavour = clamp((s.flags.senateFavour ?? 40) - 6, 0, 100); return fx.join('It is done quietly. Senate favour −6', fx.stress(s, 5)); } },
      { label: 'Move him to a smaller island and change his guard.', hint: () => '−50,000 denarii; the plot is broken up for now', blocked: (s) => (s.player.money < 50_000 ? 'Not enough money' : null), effect: (s) => fx.join(fx.money(s, -50_000), 'The letters stop.') },
      { label: 'Ignore it: an old man writing letters.', hint: () => '40%: a legion mutinies in his name (legion loyalty −15); otherwise nothing comes of it', effect: (s) => { if (rand(s) < 0.4) { s.flags.legionLoyalty = clamp((s.flags.legionLoyalty ?? 60) - 15, 0, 100); return 'A legion on the Danube tears down your portrait and shouts his name. (Legion loyalty −15)'; } return 'Nothing comes of it.'; } },
    ],
  },
};

Object.assign(EVENTS, PURPLE_EVENTS);
sceneryReady(EVENTS);
