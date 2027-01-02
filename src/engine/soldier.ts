// The soldier's path: from conscript in the levy to first spear of the legion, and out into the
// equestrian order and the Forum. Service is meant to be quick and clear, not a grind: a few camp
// actions a month, a fight now and then (one decision each), promotion when your renown and your
// officers' regard are high enough. You will be wounded, but you die only by pressing forward when
// you are already badly hurt, and the odds always say so.
import { levyText } from './togaDay';
import type { GameState, Soldier, StatKey } from './types';
export { comradeMid, enlist, makeComrade } from './soldierState';
import { EVENTS, type EventDef } from './events';
import { ACTIONS, masteredBlock, learnPart, study } from './actions';
import { HIST_BY_ID, SKIRMISH_SCENES, WALL_SCENES } from '../data/histwars';
import { PROVINCES, isRomanIn } from '../data/world';
import { comradeMid, enemyHere, keepMates, nickOf } from './soldierState';
import { legionLine } from './noviciusState';
import { dayOf, type DayGain, type DayWay } from '../data/dayChoices'; // what each dated day asks of a common soldier (R555)
import { dischargeCitizenship, isCitizen } from './citizenState';
import { BRONZE_FROM, fortAge, FULL_TERM, served } from './castellumState';
import { isChristian } from './religionState';
import { christianStatus } from './faithState';
import { chance, clamp, pick, rand, randInt } from './rng';
import { addOpinion, addRelation, fmtMoney, log, newId, player, shortName, stat, yearLabel, yearsBetween } from './util';
import { absMonth } from './courts';
import { tentMonthly } from './papilio'; // his seven, and the man in the next tent (R725)
import { governorOf } from './provstate';
import { playerDies } from './family';
import { heirNote } from './heirNote';
import { tell, tellIndex, tellMore, told } from './told';
import { BROKE_IN, CENTURY_IN, CENTURY_STOPPED, HELD, THROWN_BACK, MAN_DOWN, MAN_LOST, MAN_SAVED, SKIRMISHES } from '../data/toldTexts';
import { RAIDS } from '../data/castra';
import * as fx from './effects';
import { noteJourney } from './iterVitae'; // the map of a life (R463): each camp the legion marches to
import { aimMet, renownOf, talkOf, type Ordo } from './ordo';
import { edge, followed, helped, noteDeeds, noteFight, tallyOf } from './manus'; // what he has done with his own hands (R884)
import { avengeIn, contuberniumMonthly, loseComrade } from './contubernium'; // the ones beside you (R529)
import { cladesMonthly } from './clades'; // the great defeats lived from the line, and the end of his wars (R529)

/** Camp ways for a month of drill or letters to come to nothing. */
const CAMP_FAILS = {
  martial: ['The centurion\'s vine-staff finds your back more often than the post does.', 'A blister on your sword hand keeps you off the drill ground.', 'Twenty miles under full pack, and no time left to learn anything.'],
  learning: ['The clerk of the cohort has no time for you this month.', 'You are on guard every night the clerk is free.', 'Your tablet is lost in a river crossing.'],
};

const pct = (p: number) => `${Math.round(p * 100)}%`;
const provName = (id: string) => PROVINCES[id]?.name ?? id;

export const SOLDIER_RANKS = [
  { name: 'Miles', title: 'a legionary', pay: 12 },
  { name: 'Tesserarius', title: 'tesserarius, keeper of the watchword', pay: 18 },
  { name: 'Optio', title: 'optio, the centurion\'s second', pay: 25 },
  { name: 'Centurion', title: 'centurion', pay: 60 },
  { name: 'Pilus Prior', title: 'senior centurion of a cohort', pay: 100 },
  { name: 'Primus Pilus', title: 'primus pilus, first spear of the legion', pay: 180 },
];
/** The highest ranks have other names in a cohort or a wing: only a legion has a first spear (R586). */
const COHORT_RANKS: Record<number, { name: string; title: string }> = {
  4: { name: 'Senior Centurion', title: 'senior centurion of the cohort' },
  5: { name: 'Centurio Princeps', title: 'centurio princeps, first of the cohort\'s centurions' },
};
export const rankIn = (sol: { rank: number; unit?: string }, i = sol.rank): { name: string; title: string; pay: number } => ({ ...(SOLDIER_RANKS[i] ?? SOLDIER_RANKS[0]), ...(unitWord(sol) === 'cohort' ? COHORT_RANKS[i] : undefined) });
/** His rank as he would say it: an ally's or a provincial's cohort is no legion, and he is no legionary. */
export const rankTitle = (sol: { rank: number; unit?: string }): string => (sol.rank === 0 && sol.unit === 'auxilia' ? 'an auxiliary' : sol.rank === 0 && sol.unit === 'ala' ? 'a soldier of the allied cohorts' : rankIn(sol).title ?? 'a legionary');
/** "legion", or "cohort" for an ally or an auxiliary */
export const unitWord = (sol: { unit?: string } | undefined): string => (sol?.unit === 'auxilia' || sol?.unit === 'ala' ? 'cohort' : 'legion');
/** renown needed to be considered for each rank */
export const RENOWN_FOR = [0, 12, 30, 55, 85, 120];
/** campaigns of seniority needed for each rank */
export const CAMPAIGNS_FOR = [0, 1, 2, 4, 6, 9];
/** The men who lived through Cannae serve on under the Senate's decree until Hannibal is out of Italy (engine/cannenses.ts,
 *  s.flags.cannensis): no discharge, no orders that take them out of their province, and none of the winter's offers
 *  that would (engine/season.ts). Before the decree comes (March 215 BC), a man who cut his way out of the ring
 *  (flags.cannRanks) is held under arms with the rest of the survivors until the Senate has judged them (Round 503: the
 *  remnant gathered at Canusium went to Sicily whole, Livy 22.54–57, 23.25.7); before, he could take his discharge in
 *  the winter after Cannae and slip the decree. */
export const decreeHolds = (s: GameState): string | null => (s.flags.cannensis ? 'The Senate\'s decree keeps the men of Cannae under arms until Hannibal is out of Italy.'
  : s.flags.cannRanks ? 'The men who lived through Cannae are held under arms until the Senate decides what is to be done with them.' : null);

/** bounty on discharge, by rank */
const PRAEMIA = [1500, 2500, 4000, 10_000, 22_000, 60_000];

/** You asked to be kept out of the war against your own people (engine/citizenship.ts): while it lasts no order takes you
 *  to Italy. */
export const keptFromItaly = (s: GameState): boolean => s.sflags.alliedChoice === 'away' && s.world.wars.some((w) => w.hist === 'social');
/** The wars a legion may be sent to. */
const openWars = (s: GameState, except?: string) =>
  s.world.wars.filter((w) => w.province !== except && PROVINCES[w.province] && isRomanIn(PROVINCES[w.province], s.year) && !(PROVINCES[w.province].theatre && keptFromItaly(s)));

/** A legion marches to the war next to it before one at the other end of the world: of several, the ones no farther off
 *  than half as far again as the nearest. A great war is never dropped: the Senate sends whom it must. */
function nearest<W extends { province: string; hist?: string }>(wars: W[], from?: string): W[] {
  const p = from ? PROVINCES[from] : undefined;
  if (!p || wars.length < 2 || wars.some((w) => w.hist)) return wars;
  const far = (w: W): number => Math.hypot((PROVINCES[w.province].lon - p.lon) * 0.75, PROVINCES[w.province].lat - p.lat);
  const least = Math.min(...wars.map(far));
  return wars.filter((w) => far(w) <= least * 1.5);
}
/** Why the legion is moved, by what it has been doing: the war here won, a camp hardly dug, or months of nothing. */
function ordersWhy(s: GameState): string {
  const sol = s.player.soldier!;
  const men = sol.unit === 'auxilia' ? 'The cohort' : sol.unit === 'ala' && !isCitizen(s) ? 'The allied wing' : 'The legion';
  const fought = s.flags.soldierWarYear !== undefined && s.year - s.flags.soldierWarYear <= 1;
  if (fought) return `The war in ${provName(sol.province)} is over, and ${men.toLowerCase()} is wanted where there is another.`;
  if (s.year - sol.enlistedYear < 1) return `You have hardly learned the way to the latrines when the trumpet calls everyone out. ${men} is needed elsewhere, and recruits march as well as anybody.`;
  return `${men} has been idle too long.`;
}

/** Choose where a legion is needed: a great war first, then any war, else a garrison in Spain. */
export function legionPosting(s: GameState, except?: string): string {
  const wars = nearest(openWars(s, except), except);
  const great = wars.filter((w) => w.hist);
  if (great.length) return pick(s, great).province;
  if (wars.length) return pick(s, wars).province;
  return s.sflags.garrison ?? 'hispania_citerior';
}

/** What his officers must think of him before he is given the next rank. */
export const regardFor = (s: GameState, sol: Soldier): number => (s.flags.peregrinus && sol.rank + 1 >= 3 ? 60 : sol.rank + 1 >= 3 ? 50 : 35);
export function promotionBlock(s: GameState): string | null {
  const sol = s.player.soldier;
  if (!sol || sol.rank >= 5) return `You hold the highest rank in the ${unitWord(sol)}.`;
  const need = RENOWN_FOR[sol.rank + 1];
  if (sol.renown < need) return `Renown ${sol.renown}/${need}`;
  // a non-citizen is promoted to the centurionate only after longer service, and only if his officers think the world of him
  const alien = !!s.flags.peregrinus && sol.rank + 1 >= 3;
  const camp = CAMPAIGNS_FOR[sol.rank + 1] + (alien ? 1 : 0);
  if (sol.campaigns < camp) return `Seniority: ${sol.campaigns}/${camp} campaigns${alien ? ' (longer for a non-citizen)' : ''}`;
  const reg = regardFor(s, sol);
  if (sol.regard < reg) return `Your officers' regard ${sol.regard}/${reg}`;
  if (sol.rank + 1 >= 2 && stat(player(s), 'learning') < 4) return 'An optio keeps the rolls: you must be able to read (Learning 4)';
  return null;
}

export const atWar = (s: GameState, sol: Soldier) => s.world.wars.find((w) => w.province === sol.province);
const winter = (m: number) => m >= 10 || m <= 1;

export function soldierMonthly(s: GameState): void {
  // for every player, soldier or not: deaths of the people he knows, vows coming due, the end of a war he was in (R529)
  contuberniumMonthly(s);
  cladesMonthly(s);
  const sol = s.player.soldier;
  if (!sol || !player(s).alive) return;
  const pc = player(s);
  if (pc.health < 85) pc.health = clamp(pc.health + 2, 0, 100);
  const war = atWar(s, sol);
  if (war) s.flags.soldierWarYear = s.year;
  const pending = (id: string) => s.pending.some((p) => p.eventId === id);
  // the legion goes where it is needed
  if (!war) s.flags.soldierIdle = (s.flags.soldierIdle ?? 0) + 1;
  else s.flags.soldierIdle = 0;
  if ((s.flags.soldierIdle ?? 0) >= 4 && openWars(s, sol.province).length && !pending('soldier_orders') && !decreeHolds(s)) {
    s.flags.soldierIdle = -6;
    s.pending.push({ eventId: 'soldier_orders', ctx: { to: legionPosting(s, sol.province) } });
  }
  // where the tent is played the next rank is what he and the other man are after (engine/papilio.ts), unless that was lost once
  if (!promotionBlock(s) && (!sol.tent || sol.tent.rankLost) && absMonth(s) - (s.flags.promoDeclined ?? -1e6) >= 12 && absMonth(s) - (s.flags.lastPromo ?? -1e6) >= 10 && !pending('soldier_promotion')) {
    s.pending.push({ eventId: 'soldier_promotion', ctx: {} });
  }
  if (s.month === 11) {
    // a year at a quiet post counts too, if he was twice in a fight there (R892): he could not be promoted at all without a war
    if (s.flags.soldierWarYear === s.year || (s.flags.casRaids ?? 0) >= (yearsBetween(sol.enlistedYear, s.year) > 5 ? 1 : 2)) sol.campaigns++;
    delete s.flags.casRaids;
    // asked once, and then every third year until his time is up: it used to be asked every December (R586)
    if ((sol.campaigns >= 6 || sol.rank === 5) && !(sol.province === 'italia' && s.year < -210 && s.world.wars.some((w) => w.hist === 'hannibal')) /* nobody was sent home with Hannibal in Italy (R846) */ && !pending('soldier_discharge') && !pending('cst_roll') && !decreeHolds(s) && s.year - (s.flags.cst_stay ?? -1e6) >= STAY_YEARS && !(fortAge(s) && sol.rank < 3 && served(s) >= FULL_TERM - 1)) s.pending.push({ eventId: 'soldier_discharge', ctx: {} });
  }
  tentMonthly(s);
}

/** A man who has said that he will stay is not asked again for so many Decembers. He may still ask himself (legion_leave). */
export const STAY_YEARS = 3;
/** He asks to go before his time is anywhere near served: fewer than three campaigns and fewer than six years. */
export const leavesEarly = (s: GameState): boolean => { const sol = s.player.soldier; return !!sol && sol.campaigns < 3 && s.year - sol.enlistedYear < 6; };

/** Leave the legion: a bounty, land, your comrades as clients, and perhaps a general as your patron. */
export function endService(s: GameState, early = false): string {
  const sol = s.player.soldier!;
  const pc = player(s);
  const fam = s.families[s.playerFamilyId];
  const parts: string[] = [];
  if (early) parts.push('Your name is struck from the roll. You have not served your time, and there is neither bounty nor land for you');
  else parts.push(fx.money(s, PRAEMIA[sol.rank]));
  if (!early && !s.player.properties.some((p) => p.type === 'farm')) {
    s.player.properties.push({ id: newId(s, 'pr'), type: 'farm', name: 'veteran\'s allotment', condition: 70, boughtYear: s.year });
    parts.push('a farm on veteran\'s land');
  }
  parts.push(fx.clients(s, 4 + sol.rank * 5 + Math.round(sol.bond / 10)));
  parts.push(fx.popularity(s, 2 + sol.rank * 2));
  if (sol.rank >= 5) {
    s.flags.equestrian = 1;
    s.flags.primipilaris = 1;
    fam.prestige += 10;
    parts.push(fx.dignitas(s, 15), 'You are enrolled among the equites');
  } else if (sol.rank >= 3) {
    fam.prestige += 4;
    parts.push(fx.dignitas(s, 6));
  }
  const patron = sol.patronId ? s.people[sol.patronId] : undefined;
  if (patron?.alive && sol.regard >= 50) {
    addOpinion(patron, 20);
    addRelation(s, patron.familyId, 15);
    parts.push(`${shortName(patron)}, under whom you served, will remember you (his house: relation +15)`);
  }
  const born = isCitizen(s);
  const civ = dischargeCitizenship(s, sol.rank, sol.campaigns, termBronze(s));
  if (civ) parts.push(civ);
  s.flags.veteran = 1;
  s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${pc.praenomen} ${pc.nomen} left the ${unitWord(sol) === 'cohort' ? 'army' : 'legions'} as ${rankIn(sol).name} ${sol.campaigns ? `after ${sol.campaigns} campaign${sol.campaigns === 1 ? '' : 's'}` : 'before his first campaign was over'}.`);
  log(s, `You leave the ${unitWord(sol) === 'cohort' ? 'army' : 'legions'} as ${rankIn(sol).name}.`, 'good');
  keepMates(s); // some of them come back, by name (engine/contubernales.ts)
  delete s.player.soldier;
  delete s.flags.soldierIdle;
  s.player.inRome = true;
  // an ally or auxiliary who leaves without the citizenship goes back to his own people, and has no vote to canvass for
  const home = early ? (isCitizen(s) ? 'You go home to Rome.' : 'You go home to your own people.') : !isCitizen(s) ? 'You go home to your own people, a veteran.'
    : `${born ? 'You go home to Rome, a veteran.' : 'You go to Rome a veteran, and a Roman like any other.'} Your comrades will canvass for you if you stand for office.`;
  return `${fx.join(...parts)}. ${home}`;
}

/** What endService will give, for option hints (pure). `withPatron` false leaves out the old general's thanks. */
/** An auxiliary who has served his twenty-five years has the bronze, whatever he has fought (R586). */
export const termBronze = (s: GameState): boolean => s.player.soldier?.unit === 'auxilia' && s.year >= BRONZE_FROM && served(s) >= FULL_TERM;
export function dischargeHint(s: GameState, withPatron = true): string {
  const sol = s.player.soldier;
  if (!sol) return '';
  const aux = sol.unit === 'auxilia';
  const born = isCitizen(s);
  const civ = !born && ((sol.rank >= 3 && (aux || sol.campaigns >= 4)) || (aux && (sol.campaigns >= 6 || termBronze(s))));
  const patron = withPatron && sol.patronId ? s.people[sol.patronId] : undefined;
  return [
    `+${PRAEMIA[sol.rank].toLocaleString()} denarii`,
    s.player.properties.some((p) => p.type === 'farm') ? '' : 'a farm',
    `clients +${4 + sol.rank * 5 + Math.round(sol.bond / 10)}`,
    `popularity +${2 + sol.rank * 2}`,
    sol.rank >= 5 ? 'dignitas +15, house prestige +10; you become an eques' : sol.rank >= 3 ? 'dignitas +6, house prestige +4' : '',
    patron?.alive && sol.regard >= 50 ? `${shortName(patron)}'s opinion +20, his house +15` : '',
    civ ? 'the citizenship' : '',
    born ? 'you go home to Rome' : civ ? 'you go to Rome' : 'no citizenship: you go home to your own people',
  ].filter(Boolean).join('; ');
}

function woundChance(kind: 'hold' | 'forward' | 'comrade' | 'lead', ok: boolean): number {
  if (kind === 'hold') return 0.12;
  return ok ? 0.15 : 0.65;
}
/** risk of death: only pressing forward while already badly wounded */
export function deathRisk(s: GameState, success: number): number {
  const h = player(s).health;
  return h >= 35 ? 0 : (1 - success) * (0.5 - h / 100);
}

function wound(s: GameState, min: number, max: number): string {
  const pc = player(s);
  const sol = s.player.soldier!;
  const d = randInt(s, min, max);
  const before = pc.health;
  pc.health = clamp(pc.health - d, Math.min(before, 15), 100);
  sol.wounds++;
  const scar = sol.wounds >= 3 ? fx.addTrait(s, 'scarred') : '';
  return fx.join(`You are wounded (−${before - pc.health} Health)`, scar);
}

export function noticed(s: GameState, sol: Soldier, renown: number, regard: number): string {
  sol.renown += renown;
  sol.regard = clamp(sol.regard + regard, 0, 100);
  const gov = governorOf(s, sol.province);
  if (gov && regard >= 4) {
    addOpinion(gov, 2);
    if (sol.regard >= 50) sol.patronId = gov.id;
  }
  return `Renown +${renown}${regard ? `, officers' regard ${regard > 0 ? '+' : '−'}${Math.abs(regard)}` : ''}`;
}

export function fightScene(c: Record<string, string | number>): string {
  if (c.hw && c.ch) {
    const def = HIST_BY_ID[String(c.hw)];
    const ch = def?.chapters.find((x) => x.id === c.ch);
    // a last battle lost once and fought again is told under the second battle's name and place (histwars.ts asFought)
    const day = ch && c.again && ch.again ? { ...ch, ...ch.again } : ch;
    const turned = ch?.against && c.good !== undefined && (Number(c.good) ? 'won' : 'lost') !== ch.history;
    if (day) return `${def.title}: ${day.title}.\n\n${turned ? ch.against : day.scene}`;
  }
  return skirmishText(c);
}
/** A small engagement in words this life has not had: the choice is made when it is queued (`say`), and read here. */
export const skirmishSay = (s: GameState, scene: number): number => tellMore(s, `fight${scene}`, SKIRMISHES[scene] ?? []);
export const skirmishText = (c: Record<string, string | number>): string => { if (c.raid !== undefined) return RAIDS[Number(c.raid)] ?? RAIDS[0]; const n = Number(c.scene ?? 0); return told(SKIRMISH_SCENES[n] ?? SKIRMISH_SCENES[0], SKIRMISHES[n] ?? [], c.say); };
/** A fight at a post where there is no war (R892): robbers, pirates, a village that has had enough. */
export const raidCtx = (s: GameState): Record<string, string | number> => ({ scene: 0, mine: 1, raid: Math.max(0, tellIndex(s, 'raids', RAIDS.map((_x, i) => i))) });
/** …and one in a war, with a scene of its own. */
export const SKIRMISH_OF = (s: GameState, war: { id: string }): Record<string, string | number> => { const scene = randInt(s, 0, SKIRMISH_SCENES.length - 1); return { war: war.id, scene, say: skirmishSay(s, scene) }; };
export function isWall(c: Record<string, string | number>): boolean {
  if (c.hw && c.ch) return !!HIST_BY_ID[String(c.hw)]?.chapters.find((x) => x.id === c.ch)?.wall;
  return WALL_SCENES.has(Number(c.scene ?? -1));
}

export function forwardOdds(s: GameState): number {
  const sol = s.player.soldier!;
  return clamp(fx.checkChance(s, 'martial', 7 + sol.rank) + edge(s), 0.05, 0.95);
}
export function leadOdds(s: GameState): number {
  return clamp(fx.checkChance(s, 'martial', 9) + (s.player.soldier?.bond ?? 0) / 500 + followed(s) + edge(s), 0.05, 0.95);
}

function after(s: GameState, c: Record<string, string | number>, sol: Soldier, ok: boolean, push: number, mourned = false): string {
  sol.lastFight = absMonth(s);
  const war = s.world.wars.find((w) => w.id === c.war);
  if (war && ok) war.progress = Math.min(war.hist ? 90 : 100, war.progress + push);
  const lines: string[] = [];
  if (Number(c.good) && sol.season?.year === s.year) sol.season.days = (sol.season.days ?? 0) + 1;
  if (c.good !== undefined) lines.push(Number(c.good) ? 'The day is Rome\'s.' : 'The day goes badly for Roman arms.');
  if (c.good !== undefined && !Number(c.good) && !mourned && sol.comrades.length > 1 && chance(s, 0.25)) {
    const dead = loseComrade(s, 'battle'); // his death is a scene of its own (engine/contubernium.ts, R529)
    lines.push(`${comradeMid(dead)} does not come back from the field.`);
    sol.bond = clamp(sol.bond - 5, 0, 100);
  }
  if (player(s).health < 35) lines.push('The surgeon says one more wound could kill you. Stay in the line until you heal.');
  return lines.join(' ');
}

export type FightKind = 'hold' | 'forward' | 'comrade' | 'lead';

/** One fight, resolved. Used by the detailed fight event and by brief (stance) mode alike. */
/** Going back for a fallen man: harder than holding the line, and it takes you out of it. */
/** the chance the man you failed to drag out of the press was one of your tentmates */
export const TENTMATE_FALLEN = 0.3;
export const comradeOdds = (s: GameState) => clamp(fx.checkChance(s, 'martial', 8) + helped(s) + edge(s), 0.05, 0.95);
/** a fight that was not played is counted too: one of them for a man who went in, one of ours for a man who went back */
function tolled(s: GameState, add: { kills?: number; saved?: number }): string { const name = noteDeeds(s, add); return `${add.kills ? `You kill ${add.kills === 1 ? 'a man' : 'two'}` : 'You save a man'} (${tallyOf(s.player.deeds!)} in all).${name ? ` ${name}` : ''}`; }
const comradeBond = (bond: number) => Math.max(3, 10 - Math.floor(bond / 10));

export function doFight(s: GameState, c: Record<string, string | number>, kind: FightKind, way?: DayWay, seen?: { ok: boolean }): string {
  const sol = s.player.soldier!;
  const renown0 = sol.renown;
  const wounds0 = sol.wounds;
  const bonus = (sol.crack ? 1 : 0) + (sol.role === 'scouts' ? 1 : 0);
  const parts: string[] = [];
  let ok = true;
  let push = 1;
  if (kind === 'hold') {
    parts.push(`${way ? named(s, way.doing) : tell(s, 'held', HELD)} ${noticed(s, sol, randInt(s, 1, 2), sol.role === 'guard' ? 3 : 1)}`);
    if (chance(s, woundChance('hold', true))) parts.push(wound(s, 3, 8));
  } else if (kind === 'forward') {
    const p = forwardOdds(s);
    const d = deathRisk(s, p);
    ok = fx.roll(s, p);
    push = 2;
    if (ok) {
      const vow = avengeIn(s); // a vow of vengeance for a fallen tentmate, paid here (engine/contubernium.ts)
      if (vow) parts.push(`${vow}.`);
      parts.push(`${way ? named(s, way.doing) : pick(s, BROKE_IN)} ${noticed(s, sol, randInt(s, 3, 6) + bonus, sol.role === 'guard' ? 6 : 4)}`);
      if (chance(s, 0.3)) parts.push(fx.improve(s, 'martial'));
      if (isWall(c) && chance(s, sol.role === 'engineers' ? 0.35 : 0.25)) parts.push(fx.decorate(s, 'muralis', 'for being first over an enemy wall'));
      else if (chance(s, 0.1)) parts.push(fx.decorate(s, sol.rank >= 3 ? 'phalerae' : 'armillae', 'for valour in the line'));
      if (!way) parts.push(tolled(s, { kills: 1 }));
      if (chance(s, woundChance('forward', true))) parts.push(wound(s, 4, 10));
    } else {
      if (d && rand(s) < d) {
        playerDies(s, 'of wounds taken in the front rank');
        return 'You go forward once too often. Your comrades carry you back on your shield.';
      }
      parts.push(`${way ? named(s, way.bad!) : tell(s, 'thrownBack', THROWN_BACK)} ${noticed(s, sol, 1, 0)}`, wound(s, 10, 22));
    }
  } else if (kind === 'comrade') {
    ok = fx.roll(s, comradeOdds(s));
    if (ok) {
      // the tentmates' bond grows less the closer it already is; the civic crown is rare, and rarer for a man who has one
      const gain = comradeBond(sol.bond);
      sol.bond = clamp(sol.bond + gain, 0, 100);
      parts.push(`${way ? named(s, way.doing) : `${tell(s, 'manDown', MAN_DOWN)} ${tell(s, 'manSaved', MAN_SAVED)}`} ${noticed(s, sol, 2, 1)}, bond with your tentmates +${gain}`);
      if (chance(s, (s.player.decorations ?? []).includes('civica') ? 0.02 : 0.08)) parts.push(fx.decorate(s, 'civica', 'for saving a citizen\'s life in battle'));
      if (!way) parts.push(tolled(s, { saved: 1 }));
    } else {
      // the man you went back for may be one of your own tent (engine/contubernium.ts tells his death, R529)
      const mate = !way && sol.comrades.length > 1 && chance(s, TENTMATE_FALLEN) ? loseComrade(s, 'battle') : '';
      const lost = way ? named(s, way.bad!) : `${tell(s, 'manDown', MAN_DOWN)} ${tell(s, 'manLost', MAN_LOST)}`;
      parts.push(mate ? `${lost} It is ${mate}.` : lost, wound(s, 6, 14));
    }
  } else {
    const p = leadOdds(s);
    const d = deathRisk(s, p);
    ok = fx.roll(s, p);
    push = 3;
    if (ok) {
      const vow = avengeIn(s);
      if (vow) parts.push(`${vow}.`);
      parts.push(`${tell(s, 'centuryIn', CENTURY_IN)} ${noticed(s, sol, randInt(s, 5, 8) + bonus, 6)}`);
      if (chance(s, 0.15)) parts.push(fx.decorate(s, 'phalerae', 'for leading his century into the breach'));
      parts.push(tolled(s, { kills: 2 }));
    } else {
      if (d && rand(s) < d) {
        playerDies(s, 'leading his century into the breach');
        return 'Your century goes in behind you. You do not come out.';
      }
      parts.push(`${tell(s, 'centuryStopped', CENTURY_STOPPED)} ${noticed(s, sol, 2, -2)}`, wound(s, 8, 18));
    }
  }
  parts.push(counted(s, sol, ok, renown0, wounds0));
  if (seen) seen.ok = ok;
  return fx.join(...parts, after(s, c, sol, ok, push));
}
/** A fight that was played, blow by blow, in the ranks (engine/ordo.ts, set up by engine/pugna.ts). What it is worth is measured in the
 *  same coin as the answers of the scene; `fell` is the comrade who died beside him. */
export function fightPlayed(s: GameState, c: Record<string, string | number>, o: Ordo, fell?: string): string {
  const sol = s.player.soldier!, renown0 = sol.renown, wounds0 = sol.wounds, talk = talkOf(o), h0 = s.player.houseHistory.length, ok = talk >= 12 && o.over !== 'driven';
  if (o.dead) {
    playerDies(s, o.last === 'gap' ? 'of wounds taken alone among the enemy' : o.last === 'standard' ? 'with the standard in his hands' : o.last === 'lead' ? 'leading his century into the breach' : 'of wounds taken in the front rank');
    return 'Your comrades carry you back on your shield.';
  }
  const bonus = talk >= 30 ? (sol.crack ? 1 : 0) + (sol.role === 'scouts' ? 1 : 0) : 0, guard = sol.role === 'guard' ? 2 : 0;
  const parts = [`${o.left0 ? 'You go back through the ranks.' : o.over === 'driven' ? 'The rank is driven back.' : o.over === 'broke' ? 'They break in front of you.' : 'The rank holds.'} ${noticed(s, sol, renownOf(o) + bonus, clamp(Math.round(talk / 12), -3, 6) + (ok ? guard : 0))}`];
  if (o.aim) parts.push(aimMet(o) ? 'What the centurion asked for is done.' : 'It is not what the centurion asked for.');
  if (ok) { const vow = o.kills ? avengeIn(s) : ''; if (vow) parts.push(`${vow}.`); }
  if (o.saved || o.covered > 1) { const was = sol.bond; sol.bond = clamp(sol.bond + (o.saved ? comradeBond(sol.bond) : 0) + (o.covered > 1 ? 2 : 0), 0, 100); if (sol.bond > was) parts.push(`bond with your tentmates +${Math.round(sol.bond - was)}`); }
  if (o.hurt) { const pc = player(s), was = pc.health; pc.health = clamp(was - o.hurt, Math.min(was, 12), 100); sol.wounds++; parts.push(`You are wounded (−${Math.round(was - pc.health)} Health)`, sol.wounds >= 3 ? fx.addTrait(s, 'scarred') : ''); }
  if (talk >= 40 && chance(s, 0.3)) parts.push(fx.improve(s, 'martial'));
  if (o.took && chance(s, sol.role === 'engineers' ? 0.55 : 0.45)) parts.push(fx.decorate(s, 'muralis', 'for being first over an enemy wall'));
  else if (o.saved && chance(s, (s.player.decorations ?? []).includes('civica') ? 0.03 : 0.12)) parts.push(fx.decorate(s, 'civica', 'for saving a citizen\'s life in battle'));
  else if (talk >= 45 && chance(s, 0.2)) parts.push(fx.decorate(s, sol.rank >= 3 ? 'phalerae' : 'armillae', 'for valour in the line'));
  if (fell) { const d = comradeMid(loseComrade(s, 'battle', fell)); parts.push(`${d.charAt(0).toUpperCase()}${d.slice(1)} is dead`); };
  parts.push(counted(s, sol, ok, renown0, wounds0));
  if (dayOf(c)) { // a dated day is remembered of him, by what he did in it
    const i = !ok ? 3 : o.saved ? 2 : o.went || o.led || o.standard === 'mine' ? 1 : 0, y = HIST_BY_ID[String(c.hw)]?.chapters.find((x) => x.id === c.ch)?.year ?? s.year;
    if (i < 3) s.player.houseHistory.splice(h0, 0, `${yearLabel(y)}: ${shortName(player(s))} ${wayOf(c, i)!.mark}.`);
    s.sflags.dies = [...(s.sflags.dies ?? '').split('|').filter(Boolean), `${c.hw}.${c.ch}:${i}:${Number(c.good) ? 1 : 0}:${sol.wounds > wounds0 ? 1 : 0}:${absMonth(s)}`].slice(-6).join('|');
  }
  return fx.join(...parts, after(s, c, sol, ok, ok ? 2 : 1, !!fell || !!sol.tent));
}
function counted(s: GameState, sol: Soldier, ok: boolean, renown0: number, wounds0: number): string {
  const season = sol.season, step = noteFight(s, ok);
  if (!season || season.year !== s.year) return step;
  season.fights++;
  if (ok) season.won++;
  season.renown += sol.renown - renown0;
  season.wounds += sol.wounds - wounds0;
  return step;
}

// —— a dated day, with choices of its own (data/dayChoices.ts, R555) ——
/** The man beside him, by the name that the tent calls him. */
const named = (s: GameState, t: string): string => t.replace(/\{N\}/g, nickOf(comrade(s))).replace(/(^|[.!?]"? )the (?=[A-Z])/g, '$1The ');
const KINDS: FightKind[] = ['hold', 'forward', 'comrade'];
/** What the day asks in this place, or nothing (a skirmish keeps the common three). */
const wayOf = (c: Record<string, string | number>, i: number): DayWay | undefined => dayOf(c)?.[i];
const gainText = (g: DayGain, war: boolean, push: number): string => [
  g.renown ? `renown +${g.renown}` : '', g.regard ? `officers' regard ${g.regard < 0 ? '−' : '+'}${Math.abs(g.regard)}` : '', g.bond ? `your tentmates' bond +${g.bond}` : '',
  g.health ? `health −${-g.health}` : '', g.stress ? `stress ${g.stress < 0 ? '−' : '+'}${Math.abs(g.stress)}` : '', war && push ? `the war +${push}` : '',
].filter(Boolean).join(', ');
const ownOdds = (s: GameState, w: NonNullable<DayWay['own']>): number => fx.checkChance(s, w.stat, w.dc);
const STAT_WORD: Partial<Record<StatKey, string>> = { martial: 'Martial', intrigue: 'Intrigue', oratory: 'Oratory' };
const ownHint = (s: GameState, c: Record<string, string | number>, w: NonNullable<DayWay['own']>, i: number): string => `${STAT_WORD[w.stat]} check ${pct(ownOdds(s, w))}: ${gainText(w.ok, !!c.war, i === 1 ? 2 : 1)}; otherwise ${gainText(w.bad, false, 0)}`;
function fightOwn(s: GameState, c: Record<string, string | number>, way: DayWay, i: number, seen: { ok: boolean }): string {
  const sol = s.player.soldier!, own = way.own!, renown0 = sol.renown, wounds0 = sol.wounds;
  const ok = fx.roll(s, ownOdds(s, own)), g = ok ? own.ok : own.bad;
  seen.ok = ok;
  const parts = [`${named(s, ok ? way.doing : way.bad!)} ${noticed(s, sol, g.renown ?? 0, g.regard ?? 0).replace(/^Renown \+0(?:, )?/, '').replace(/^o/, 'O')}`.trim()];
  if (g.bond) { const was = sol.bond; sol.bond = clamp(sol.bond + g.bond, 0, 100); parts.push(`bond with your tentmates +${Math.round(sol.bond - was)}`); }
  if (g.health) { if (!ok) sol.wounds++; parts.push(fx.health(s, g.health)); }
  if (g.stress) parts.push(fx.stress(s, g.stress));
  counted(s, sol, ok, renown0, wounds0);
  return fx.join(...parts, after(s, c, sol, ok, i === 1 ? 2 : 1));
}
/** He answers the day in one of its three ways, and it is remembered of him (engine/dies.ts brings it back). */
function answerDay(s: GameState, c: Record<string, string | number>, i: number): string {
  const way = wayOf(c, i);
  if (!way) return doFight(s, c, KINDS[i]);
  const w0 = s.player.soldier!.wounds, h0 = s.player.houseHistory.length;
  const seen = { ok: true };
  const out = way.own ? fightOwn(s, c, way, i, seen) : doFight(s, c, KINDS[i], way, seen);
  if (player(s).alive && s.player.soldier) {
    const y = HIST_BY_ID[String(c.hw)]?.chapters.find((x) => x.id === c.ch)?.year ?? s.year; // the scene may be read a month after the day
    if (seen.ok) s.player.houseHistory.splice(h0, 0, `${yearLabel(y)}: ${shortName(player(s))} ${way.mark}.`);
    s.sflags.dies = [...(s.sflags.dies ?? '').split('|').filter(Boolean), `${c.hw}.${c.ch}:${seen.ok ? i : 3}:${Number(c.good) ? 1 : 0}:${s.player.soldier.wounds > w0 ? 1 : 0}:${absMonth(s)}`].slice(-6).join('|');
  }
  return out;
}

/** In brief mode the stance decides; it never takes a deadly risk on its own. */
export function stanceKind(s: GameState): FightKind {
  const sol = s.player.soldier!;
  const h = player(s).health;
  const st = sol.stance ?? 'steady';
  if (st === 'careful' || h < 40) return 'hold';
  if (st === 'bold') return sol.rank >= 3 && h >= 60 ? 'lead' : 'forward';
  return h >= 60 ? (chance(s, 0.5) ? 'forward' : 'comrade') : 'hold';
}

/** A comrade named in a scene's text: fixed for the month, so reading the text draws no dice. */
export const comrade = (s: GameState): string => { const cs = s.player.soldier?.comrades ?? []; return cs.length ? cs[(((s.year * 12 + s.month) % cs.length) + cs.length) % cs.length] : 'a stranger'; }; // BC years are negative

const dayLabel = (s: GameState, c: Record<string, string | number>, i: number, common: string): string => { const w = wayOf(c, i); return w ? named(s, w.say) : common; };
const fight: EventDef = {
  id: 'soldier_fight', image: '🛡',
  title: (_s, c) => (c.hw ? HIST_BY_ID[String(c.hw)]?.chapters.find((x) => x.id === c.ch)?.title ?? 'Into the Line' /* the day by its name (R846) */ : 'A Fight'),
  valid: (s) => !!s.player.soldier,
  text: (s, c) => {
    const sol = s.player.soldier!;
    const h = player(s).health;
    // a great day you stand in is fought at odds anchored on history and moved by your place (engine/histwars.ts, R481)
    const odds = c.odds !== undefined ? `\n\nRome's odds today: ${c.odds}%${c.why ? ` (${c.why})` : ''}. What you choose here decides your own part in the day, not the day itself.` : '';
    // on the stage the day has been told by its first steps (engine/stageBeats.ts); this one is the press itself
    return `${c.press ? String(c.press) : fightScene(c)}\n\nYou are ${rankTitle(sol)}. Beside you is ${comrade(s)}.${unitWord(sol) === 'cohort' ? legionLine(s, c).replace(' Yours is one of the legions', ' Your cohort marches with one of the legions') : legionLine(s, c)}${h < 35 ? ' Your old wounds have not healed.' : ''}${odds}`;
  },
  options: [
    { label: 'Hold your place in the line.', labelFn: (s, c) => dayLabel(s, c, 0, 'Hold your place in the line.'), hint: (s, c) => wayOf(c, 0)?.own ? ownHint(s, c, wayOf(c, 0)!.own!, 0) : `Safe: renown +1 to +2, officers' regard +${s.player.soldier?.role === 'guard' ? 3 : 1}${c.war ? ', the war +1' : ''}; ${pct(woundChance('hold', true))} a light wound (health −3 to −8)`, effect: (s, c) => answerDay(s, c, 0) },
    {
      label: 'Push forward with the front rank.', labelFn: (s, c) => dayLabel(s, c, 1, 'Push forward with the front rank.'),
      hint: (s, c) => {
        const own = wayOf(c, 1)?.own;
        if (own) return ownHint(s, c, own, 1);
        const p = forwardOdds(s);
        const d = deathRisk(s, p);
        const sol = s.player.soldier;
        const bonus = sol ? (sol.crack ? 1 : 0) + (sol.role === 'scouts' ? 1 : 0) : 0;
        const crown = isWall(c) ? `${sol?.role === 'engineers' ? '35%' : '25%'} the mural crown, for first over the wall` : `10% a decoration for valour`;
        return `Distinction ${pct(p)}: renown +${3 + bonus} to +${6 + bonus}, officers' regard +${sol?.role === 'guard' ? 6 : 4}${c.war ? ', the war +2' : ''}; 30% martial +1; ${crown}; ${pct(woundChance('forward', true))} a wound (health −4 to −10). Otherwise renown +1 and a wound (health −10 to −22)${d ? `; you are badly hurt: risk of death ${pct(d)}${heirNote(s)}` : ''}`;
      },
      effect: (s, c) => answerDay(s, c, 1),
    },
    {
      label: 'Drag a fallen comrade out of the press.', labelFn: (s, c) => dayLabel(s, c, 2, 'Drag a fallen comrade out of the press.'),
      hint: (s, c) => wayOf(c, 2)?.own ? ownHint(s, c, wayOf(c, 2)!.own!, 2) : `Success ${pct(comradeOdds(s))}: your tentmates' bond +${comradeBond(s.player.soldier?.bond ?? 0)}, renown +2, officers' regard +1${c.war ? ', the war +1' : ''}, and ${(s.player.decorations ?? []).includes('civica') ? '2%' : '8%'} the civic crown; otherwise a wound (health −6 to −14)`,
      effect: (s, c) => answerDay(s, c, 2),
    },
    {
      label: 'Lead your century into the gap.',
      blocked: (s) => ((s.player.soldier?.rank ?? 0) < 3 ? 'Only a centurion leads a century.' : null),
      hint: (s, c) => {
        const p = leadOdds(s);
        const d = deathRisk(s, p);
        const sol = s.player.soldier;
        const bonus = sol ? (sol.crack ? 1 : 0) + (sol.role === 'scouts' ? 1 : 0) : 0;
        return `Success ${pct(p)}: great renown (renown +${5 + bonus} to +${8 + bonus}, officers' regard +6${c.war ? ', the war +3' : ''}; 15% the phalerae); otherwise renown +2, officers' regard −2 and a wound (health −8 to −18)${d ? `; you are badly hurt: risk of death ${pct(d)}${heirNote(s)}` : ''}`;
      },
      effect: (s, c) => doFight(s, c, 'lead'),
    },
  ],
};

const promotion: EventDef = {
  id: 'soldier_promotion', image: '🎖',
  title: (s) => `Promoted ${s.player.soldier ? rankIn(s.player.soldier, s.player.soldier.rank + 1).name : ''}`,
  valid: (s) => !!s.player.soldier && !promotionBlock(s),
  text: (s) => {
    const sol = s.player.soldier!;
    const next = rankIn(sol, sol.rank + 1);
    const gov = governorOf(s, sol.province);
    return `${sol.rank + 1 >= 3 ? `${gov ? shortName(gov) : 'The general'} himself` : 'Your centurion'} calls you out of the ranks. The ${unitWord(sol)} needs a new ${next.name.toLowerCase()}, and your name has come up.\n\nPay: ${next.pay} denarii a month (now ${rankIn(sol).pay}).${sol.rank + 1 === 3 ? ' A centurion carries the vine-staff, leads eighty men and can lead them into battle.' : ''}`;
  },
  options: [
    {
      label: 'Accept.', hint: (s) => { const sol = s.player.soldier; if (!sol) return ''; const next = rankIn(sol, sol.rank + 1); return `You become ${next.name}: pay ${next.pay} a month; officers' regard +5; dignitas +${sol.rank + 1}`; },
      effect: (s) => {
        const sol = s.player.soldier!;
        sol.rank++;
        delete sol.tent?.rankLost;
        s.flags.lastPromo = absMonth(s);
        sol.regard = clamp(sol.regard + 5, 0, 100);
        log(s, `Promoted ${rankIn(sol).name}.`, 'good');
        if (sol.rank >= 3) s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${player(s).praenomen} ${player(s).nomen} was made ${rankIn(sol).name} in ${provName(sol.province)}.`);
        return `You are now ${rankIn(sol).title}. ${fx.dignitas(s, sol.rank)}`;
      },
    },
    {
      label: 'Decline, and stay with your tentmates.', hint: () => 'Bond +10; the offer may come again next year',
      effect: (s) => {
        const sol = s.player.soldier!;
        sol.bond = clamp(sol.bond + 10, 0, 100);
        s.flags.promoDeclined = absMonth(s);
        return 'Your tentmates are delighted, and the offer may come again next year. Bond +10.';
      },
    },
  ],
};

const discharge: EventDef = {
  id: 'soldier_discharge', image: '🏠',
  title: () => 'Time to Go Home?',
  valid: (s) => !!s.player.soldier,
  text: (s) => {
    const sol = s.player.soldier!;
    const early = fortAge(s) && s.player.soldier!.rank < 3 && served(s) < FULL_TERM ? ` It is ${served(s)} years of the twenty-five that you swore to. A man goes before his time only if the legate puts his name to it, and this winter he will.` : '';
    return `You have served ${sol.campaigns} campaign${sol.campaigns === 1 ? '' : 's'} and risen to ${rankIn(sol).name}.${early} You are ${player(s).health < 50 ? 'worn and scarred' : 'hard and fit'}, and ${Math.floor((s.year - sol.enlistedYear))} years from the farm you left.\n\nOn discharge: ${PRAEMIA[sol.rank].toLocaleString()} denarii, land, and your comrades as friends for life.${sol.rank >= 5 ? ` As a former ${unitWord(sol) === 'cohort' ? 'first centurion' : 'first spear'} you would enter the equestrian order.` : sol.rank < 3 ? ' A centurion would go home with more.' : ''}`;
  },
  options: [
    { label: 'Take your discharge and go home.', hint: (s) => dischargeHint(s), blocked: decreeHolds, effect: (s) => endService(s) },
    { label: 'Sign on for another campaign.', hint: () => `Officers\' regard +3; you will not be asked again for ${STAY_YEARS} years`, effect: (s) => { const sol = s.player.soldier!; s.flags.cst_stay = s.year; sol.regard = clamp(sol.regard + 3, 0, 100); return 'Your officers are glad to keep you. Officers\' regard +3.'; } },
  ],
};

const orders: EventDef = {
  id: 'soldier_orders', image: '🦅',
  title: () => 'New Orders',
  // orders queued before the Senate's decree came are not obeyed after it (Round 503): the decree holds him where it sent him
  valid: (s) => !!s.player.soldier && !decreeHolds(s),
  text: (s, c) => {
    const war = s.world.wars.find((w) => w.province === c.to);
    return `${ordersWhy(s)} Orders come from Rome: march to ${provName(String(c.to))}${war ? `, where Rome is at war with ${war.name}` : ''}.`;
  },
  options: [
    { label: 'March.', hint: (s, c) => `Your ${unitWord(s.player.soldier)} moves to ${provName(String(c.to))}`, effect: (s, c) => { const sol = s.player.soldier!; sol.province = String(c.to); noteJourney(s, sol.province, 'ranks'); return `Weeks on the road, and then a new ${fortAge(s) ? 'fort' : 'camp'} in ${provName(sol.province)}.`; } },
    {
      label: 'Ask for your discharge instead.', hint: (s) => dischargeHint(s),
      blocked: (s) => decreeHolds(s) ?? ((s.player.soldier?.campaigns ?? 0) < 3 ? 'You need three campaigns before you may leave.' : null),
      effect: (s) => endService(s),
    },
  ],
};

// ——— Camp life: a few random scenes ———
/** The letter from home: half your savings goes to the farm, if you have saved anything worth sending. */
const SEND_MIN = 20;
const sendHome = (s: GameState) => Math.round(Math.max(0, s.player.money) / 2);
/** A recruit who is no citizen fights for the citizenship: his officers notice a man who means to stay. */
const CITIZENSHIP_REGARD = 5;
const camp: Record<string, EventDef> = {
  camp_dice_brawl: {
    id: 'camp_dice_brawl', image: '🎲', title: () => 'Loaded Dice', cooldown: 30,
    weight: (s) => (s.player.soldier ? 2 : 0),
    text: () => 'A veteran from the next century has been winning all month. You see why: his dice are loaded. Half your tent has lost its pay to him.',
    options: [
      { label: 'Expose him in front of everyone.', hint: (s) => `Strength of arm: ${pct(fx.checkChance(s, 'martial', 7))}: you put him on the ground (bond +8, +30 denarii); otherwise you end up there (health −6)`, effect: (s) => {
        const sol = s.player.soldier!;
        if (fx.roll(s, fx.checkChance(s, 'martial', 7))) { sol.bond = clamp(sol.bond + 8, 0, 100); return `He swings; you put him on the ground. The tent gets its money back. Bond +8, ${fx.money(s, 30)}.`; }
        return `He swings; you end up on the ground. ${fx.health(s, -6)}.`;
      } },
      { label: 'Tell the optio.', hint: () => 'Officers\' regard +4; bond −4', effect: (s) => { const sol = s.player.soldier!; sol.regard = clamp(sol.regard + 4, 0, 100); sol.bond = clamp(sol.bond - 4, 0, 100); return 'The cheat is flogged. Officers\' regard +4, bond −4 (nobody likes an informer).'; } },
    ],
  },
  camp_cruel_centurion: {
    id: 'camp_cruel_centurion', image: '🪵', title: () => 'The Vine-Staff', cooldown: 24,
    weight: (s) => (s.player.soldier && s.player.soldier.rank < 3 ? 1.5 : 0),
    text: (s) => `Your centurion breaks his vine-staff over a recruit's back every week and sells leave for silver. Today it is the turn of ${comrade(s)}.`,
    options: [
      { label: 'Step between them.', hint: () => 'Bond +10; officers\' regard −8; health −5', effect: (s) => { const sol = s.player.soldier!; sol.bond = clamp(sol.bond + 10, 0, 100); sol.regard = clamp(sol.regard - 8, 0, 100); return `The staff comes down on you instead. Bond +10, officers' regard −8, ${fx.health(s, -5)}.`; } },
      { label: 'Keep your head down.', hint: () => 'Bond −3', effect: (s) => { const sol = s.player.soldier!; sol.bond = clamp(sol.bond - 3, 0, 100); return 'It is not your back. Bond −3.'; } },
      { label: 'Pay him for quiet duties.', hint: () => '−40 denarii', blocked: (s) => (s.player.money < 40 ? 'Not enough money' : null), effect: (s) => { const sol = s.player.soldier!; sol.regard = clamp(sol.regard + 3, 0, 100); return `${fx.money(s, -40)}, officers' regard +3.`; } },
    ],
  },
  camp_letter: {
    id: 'camp_letter', image: '✉', title: () => 'A Letter from Home', cooldown: 24,
    weight: (s) => (s.player.soldier ? 1 : 0),
    text: () => 'A letter from home, written for your mother by the village scribe. The harvest failed; the moneylender is at the door.',
    options: [
      { label: 'Send home most of your savings.', hint: (s) => `${fmtMoney(-sendHome(s))} denarii (half your savings); stress −8`,
        blocked: (s) => (s.player.money < SEND_MIN ? `You have almost nothing saved (under ${SEND_MIN} denarii).` : null),
        effect: (s) => fx.join(fx.money(s, -sendHome(s)), fx.stress(s, -8), 'Your family keeps the farm') },
      { label: 'You have nothing to spare.', hint: () => 'Stress +8', effect: (s) => fx.join('You write that things are hard here too, and that you are well. The scribe will read it out to her. You see him doing it', fx.stress(s, 8)) },
    ],
  },
  camp_fever: {
    id: 'camp_fever', image: '🤒', title: () => 'Camp Fever', cooldown: 24,
    weight: (s) => (s.player.soldier ? 1.2 : 0),
    text: (s) => `${s.month >= 5 && s.month <= 8 ? 'Bad water and summer heat' : s.month >= 10 || s.month <= 1 ? 'Wet tents, short rations and the cold' : 'Bad water and crowded lines'}: fever runs through the camp. Men are dying in the hospital tents.`,
    options: [
      { label: 'Go to the hospital tent and rest.', hint: () => 'Health −6; stress −4', effect: (s) => { const h = fx.health(s, -6), d = fx.stress(s, -4); return `${h}, but you live.${d ? ` ${d}.` : ''}`; } },
      { label: 'Keep drilling and sweat it out.', hint: (s) => `Health check ${pct(Math.min(0.9, player(s).health / 110))}: you shake it off (officers' regard +3); otherwise it lays you flat for a month (health −14)`, effect: (s) => {
        const sol = s.player.soldier!;
        if (chance(s, Math.min(0.9, player(s).health / 110))) { sol.regard = clamp(sol.regard + 3, 0, 100); return 'You shake it off. Officers\' regard +3.'; }
        return `It lays you flat for a month. ${fx.health(s, -14)}.`;
      } },
    ],
  },
  camp_soothsayer: {
    id: 'camp_soothsayer', image: '🐔', title: (s) => ({ chickens: 'The Sacred Chickens', liver: 'The Liver', owl: 'An Owl Over the Camp' })[campOmen(s)], cooldown: 30,
    weight: (s) => (s.player.soldier && atWar(s, s.player.soldier) ? 1 : 0),
    text: (s) => ({
      chickens: 'Before the battle, the sacred chickens will not eat. The men are muttering about bad omens.',
      liver: 'Before the battle the haruspex opens the victim, and his face goes grey: the liver has no head. By noon the whole camp knows, and the men are muttering about bad omens.',
      owl: 'The legion marches under the sign of Christ now, and there are no more chickens or livers. But on the night before the battle an owl calls three times over the camp, and the old soldiers mutter that it means death.',
    })[campOmen(s)],
    options: [
      { label: 'Joke that if they will not eat, let them drink, and throw them in the river.', labelFn: (s) => ({ chickens: 'Joke that if they will not eat, let them drink, and throw them in the river.', liver: 'Joke that the beast must have been a deserter, to have lost its head before the battle.', owl: 'Joke that the owl is a deserter from the enemy, telling us their plans.' })[campOmen(s)], hint: (s) => `Oratory: ${pct(fx.checkChance(s, 'oratory', 6))}: the men laugh (bond +6); otherwise the priests report you (officers' regard −5)`, effect: (s) => {
        const sol = s.player.soldier!;
        if (fx.roll(s, fx.checkChance(s, 'oratory', 6))) { sol.bond = clamp(sol.bond + 6, 0, 100); return 'The men laugh, and the fear goes out of them. Bond +6.'; }
        sol.regard = clamp(sol.regard - 5, 0, 100);
        return 'Nobody laughs. The priests report you. Officers\' regard −5.';
      } },
      { label: 'Make a quiet offering of your own.', hint: () => '−10 denarii; stress −5', blocked: (s) => (isChristian(s) ? 'A Christian does not sacrifice.' : null), effect: (s) => fx.join(fx.money(s, -10), fx.stress(s, -5)) },
    ],
  },
};

// None of them comes more than twice in one man's service, and the second time in other words (data/retold.ts).
export const CAMP_MOST = 2;
for (const e of Object.values(camp)) {
  const key = `campN_${e.id}`, w = e.weight!;
  e.weight = (s) => ((s.flags[key] ?? 0) >= CAMP_MOST ? 0 : w(s));
  for (const o of e.options) { const was = o.effect; o.effect = (s, c) => { s.flags[key] = (s.flags[key] ?? 0) + 1; return was(s, c); }; }
}

/** What the men read before a battle: the sacred chickens until the haruspex's liver took over in the third century,
 *  and under the Christian emperors (from the Milvian Bridge) no rite at all, only an owl in the night. */
function campOmen(s: GameState): 'chickens' | 'liver' | 'owl' {
  if (s.year >= 313 && christianStatus(s) >= 2) return 'owl';
  return s.year < 200 ? 'chickens' : 'liver';
}

const intro: EventDef = {
  id: 'intro_miles', image: '🛡', title: () => 'The Levy',
  text: (s) => levyText(s, provName(s.player.soldier!.province)),
  options: [
    // an ally or an auxiliary does not fight for a city that will not let him vote: he fights to be made its citizen
    { label: 'For Rome.', labelFn: (s) => (isCitizen(s) ? 'For Rome.' : 'For the citizenship at my discharge.'),
      hint: (s) => (isCitizen(s) ? 'Optimates +3' : `Officers' regard +${CITIZENSHIP_REGARD}`),
      effect: (s) => {
        if (isCitizen(s)) return fx.join(fx.standing(s, 'optimates', 3));
        const sol = s.player.soldier!;
        sol.regard = clamp(sol.regard + CITIZENSHIP_REGARD, 0, 100);
        return `Your officers mark a man who means to serve out his time. Officers' regard +${CITIZENSHIP_REGARD}.`;
      } },
    { label: 'For my tentmates.', hint: () => 'Bond with your tentmates +10', effect: (s) => { s.player.soldier!.bond += 10; return 'Bond with your tentmates +10'; } },
    { label: 'For the plunder.', hint: () => '+40 denarii', effect: (s) => fx.money(s, 40) },
  ],
};

// a named and dated day in the ranks: the same fight, shown as a crisis scene (engine/clades.ts queues it in its place)
const battle: EventDef = { ...fight, id: 'soldier_battle', arc: { id: 'clades_battle', stage: 1, of: 1 } };
Object.assign(EVENTS, { soldier_battle: battle, soldier_fight: fight, soldier_promotion: promotion, soldier_discharge: discharge, soldier_orders: orders, intro_miles: intro }, camp);

// ——— Camp actions ———
const inService = (s: GameState) => !!s.player.soldier;
/** The chance a month of camp life also teaches you something: by your tentmates' fire, or drilling your men. */
const TENT_LEARN = 0.25;
const TRAIN_LEARN = 0.25;

/** What volunteering leads to. */
const VOLUNTEER_GAIN = 'Officers\' regard +2, then a fight in which you choose what to do; each choice shows its odds.';

ACTIONS.push(
  {
    id: 'legion_drill', name: 'Drill with Your Century', category: 'camp', desc: 'Sword, shield, pilum, the march with sixty pounds on your back. Officers notice who sweats.',
    visible: inService,
    run: (s) => {
      const sol = s.player.soldier!;
      const g = study(s, 'martial', ['The drill sticks.', 'Your arms ache and nothing new goes in.'], CAMP_FAILS.martial);
      sol.regard = clamp(sol.regard + 2, 0, 100);
      return `${g} Officers' regard +2.`;
    },
  },
  {
    id: 'legion_tentmates', name: 'Share the Fire', category: 'camp', desc: `Bread, sour wine and stories with your tentmates. They will cover your back, and later canvass for you. Bond +6, stress −6; and a little intrigue or oratory from a comrade: ${Math.round(TENT_LEARN * 100)}% of a point.`,
    visible: inService,
    run: (s) => {
      const sol = s.player.soldier!;
      sol.bond = clamp(sol.bond + 6, 0, 100);
      if (sol.tent) { for (const m of sol.tent.men) m.k = clamp(m.k + 3, 0, 100); return fx.join('Bond +6, every man\'s trust +3', fx.stress(s, -6), learnPart(s, s.month % 2 ? 'intrigue' : 'oratory', TENT_LEARN)); }
      const learn = chance(s, TENT_LEARN) ? ` ${comradeMid(pick(s, sol.comrades))} teaches you a trick or two. ${fx.improve(s, chance(s, 0.5) ? 'intrigue' : 'oratory')}.` : '';
      return `Bond +6. ${fx.stress(s, -6)}.${learn}`;
    },
  },
  {
    id: 'legion_letters', name: 'Learn Your Letters', category: 'camp', desc: 'The legion\'s clerk teaches reading for a few coins. An optio must keep the rolls, and a man who can read can rise.',
    visible: inService, cost: () => 5,
    blocked: (s) => (s.player.money < 5 ? 'Not enough money' : masteredBlock(s, 'learning')),
    run: (s) => { s.player.money -= 5; return study(s, 'learning', ['The letters start to make sense.', 'The letters swim in front of your eyes.'], CAMP_FAILS.learning); },
  },
  {
    id: 'legion_dice', name: 'Dice with the Veterans', category: 'camp', desc: 'Win a month\'s pay, or lose it. The veterans like a man who plays.',
    visible: inService, cost: (s) => SOLDIER_RANKS[s.player.soldier?.rank ?? 0].pay,
    blocked: (s) => (s.player.money < SOLDIER_RANKS[s.player.soldier?.rank ?? 0].pay ? 'Not enough money' : null),
    odds: () => 0.45,
    run: (s) => {
      const sol = s.player.soldier!;
      const stake = SOLDIER_RANKS[sol.rank].pay;
      sol.bond = clamp(sol.bond + 2, 0, 100);
      return chance(s, 0.45) ? `Venus! ${fx.money(s, stake)}, bond +2.` : `The dogs. ${fx.money(s, -stake)}, bond +2.`;
    },
  },
  {
    id: 'legion_volunteer', name: 'Volunteer for Danger', category: 'camp', desc: 'Scouting, a night raid, the storming party. Faster renown, if you are willing to risk it.',
    visible: inService,
    gain: () => VOLUNTEER_GAIN,
    blocked: (s) => {
      const sol = s.player.soldier!;
      if (player(s).health < 40) return 'You are too badly wounded.';
      if (winter(s.month)) return 'The legion is in winter quarters.';
      if (absMonth(s) - sol.lastFight < 2) return 'You fought recently. Wait for the next chance.';
      return null;
    },
    run: (s) => {
      const sol = s.player.soldier!;
      const war = atWar(s, sol);
      sol.regard = clamp(sol.regard + 2, 0, 100);
      // where there is no war there are robbers, and a man may ask to be sent after them (engine/castra.ts, R892)
      if (!war || !enemyHere(s, war)) { s.pending.push({ eventId: 'soldier_fight', ctx: raidCtx(s) }); return `${sol.rank >= 3 ? 'You put your own century down for it' : 'The centurion writes your name down'}. Officers' regard +2. There is no war here, but there are people who live by robbing the road, and you are sent to find them.`; }
      const scene = randInt(s, 0, SKIRMISH_SCENES.length - 1);
      const ctx = { war: war.id, scene, say: skirmishSay(s, scene), mine: 1 };
      // a danger he asked for is his to fight, whatever he has set for the small fights that come by themselves
      s.pending.push({ eventId: 'soldier_fight', ctx });
      return `${sol.rank >= 3 ? 'You put your own century down for it' : 'The centurion writes your name down'}. Officers' regard +2. You will be in the thick of it.`;
    },
  },
  {
    id: 'legion_train', name: 'Train Your Men', category: 'camp', desc: `Make your century the best in the legion. The general notices good centuries. Renown +1, officers' regard +3, bond +2; ${Math.round(TRAIN_LEARN * 100)}% you learn a point of martial skill.`,
    visible: (s) => (s.player.soldier?.rank ?? 0) >= 2,
    run: (s) => {
      const sol = s.player.soldier!;
      sol.renown += 1;
      sol.regard = clamp(sol.regard + 3, 0, 100);
      sol.bond = clamp(sol.bond + 2, 0, 100);
      if (sol.tent) return fx.join('Renown +1, officers\' regard +3, bond +2', learnPart(s, 'martial', TRAIN_LEARN));
      return `Your men march straighter and throw harder. Renown +1, officers' regard +3, bond +2.${chance(s, TRAIN_LEARN) ? ` ${fx.improve(s, 'martial')}.` : ''}`;
    },
  },
  {
    id: 'legion_leave', name: 'Seek Your Discharge', category: 'camp', desc: 'Go home with a bounty, a plot of land and your comrades\' friendship. The higher your rank, the richer the bounty. A man who asks to go before three campaigns or six years are behind him gets neither bounty nor land.',
    visible: inService,
    blocked: (s) => decreeHolds(s) ?? ((s.player.soldier?.campaigns ?? 0) < 3 && s.world.wars.length > 0 ? 'You must serve three campaigns first (or wait for peace).' : null),
    run: (s) => endService(s, leavesEarly(s)),
  },
);
