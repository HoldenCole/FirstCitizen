// Land for the veterans. Until the end of the second century BC a Roman army was its citizen farmers, called up for a
// campaign and sent home to their own fields when it was over. Then Marius, consul for the war with Jugurtha in 107 BC,
// enrolled any man who would come, the head-count who owned nothing, "contrary to law and custom" (Plutarch, Marius 9;
// Sallust, Jugurtha 86), and an army that came home had nothing to go home to. From then until Actium every war ended
// with the question what the men would get, and from whom. Saturninus gave Marius' veterans a hundred iugera each in
// Africa (103 BC), and in 100 BC their votes and their clubs carried his law for land in Gaul (Appian, Civil Wars
// 1.29-30); Sulla settled twenty-three legions on land taken from the towns that had fought him (1.96, 1.100), some
// hundred and twenty thousand men (1.104), whose ruined colonists marched for Catiline (Sallust, Catiline 16, 28);
// Cicero talked Rullus' land bill to death in 63 (On the Agrarian Law); Pompey, home from the East with the greatest
// army Rome had sent out, could not get land for his men (Cassius Dio 37.50) until Caesar carried it in his consulship
// over Bibulus and a basket of dung (Plutarch, Pompey 48; Suetonius, Julius 20); Caesar scattered his own colonies so
// that no owner was turned out (Julius 38); the triumvirs promised their legions eighteen of the richest towns of Italy
// (Appian 4.3), and in 41 BC the farmers of those towns came to Rome with their wives and children to ask what crime
// they had done (5.12-14), as Virgil's Meliboeus leaves his fields to "some godless soldier" (Eclogues 1.70) and Mantua
// lies "too near to wretched Cremona" (9.28). Augustus ended it by paying: he bought the land he gave (Res Gestae 3,
// 16), fixed the soldier's years and his bounty (Cassius Dio 54.25, 55.23) and in AD 6 set up a military treasury to pay
// it, fed by a tax on inheritances (Res Gestae 17; Cassius Dio 55.24-25; Suetonius, Augustus 49). What was left to
// complain of was service dragged past its term and, at the end of it, "the bogs of marshes and the waste of mountains"
// for a farm (Tacitus, Annals 1.17).
//
// The module watches the player's command itself (military.ts, campaign.ts and provinces.ts are not touched): while he
// holds one it keeps flags.veteraniLeg (the most legions he had), veteraniMon (cmd.months, to notice a new command given
// in the same month the old one ended) and veteraniLoy, and sflags.veteraniProv, veteraniLegion (his first legion's
// name) and veteraniOf (whose command it was). When the command is gone, it closes out: before 107 BC the men go home to
// their farms (a line in the log); from 107 to 31 BC their centurions come to his door in Rome two to four months later
// (sflags.veteraniKind 'petition'), unless he is great enough that engine/greatness.ts gives him its own veterans scene,
// in which case a colony it founds within eight months is remembered for the payoffs (flags.veteraniGreatCol/At,
// sflags.veteraniGreatBy); from 13 BC under a Princeps his old soldiers write about the years they are kept past their
// term ('marsh'). The cause keeps flags.veteraniN, veteraniDue, veteraniEnd, veteraniAsks, veteraniLoyal, veteraniPoach
// and sflags.veteraniBy, veteraniFrom, veteraniTroop. A colony he settles keeps sflags.veteraniColony (the town and
// region), veteraniColonyTown, veteraniColonyProv ('' in Italy), veteraniColonyKind ('law', 'bought', 'taken' or
// 'great') and veteraniColonyBy, and flags.veteraniColonyYear, veteraniColonyN, veteraniPatronDue and, on confiscated
// land, veteraniFarmerDue; each call on it is made once (flags.veteraniVoteYear, sflags.veteraniWarOf,
// veteraniStreetOf). Settled legions add to flags.colonies and angry ones set flags.veteransAngry, both read by
// engine/era.ts#playerArmyStrength (3 a settled legion, at most 15; −6 while angry); flags.veteraniAngry counts down the
// months of anger this module promised, and outside the Republic's eras (where greatness.ts does not count it down)
// carries veteransAngry down with it. flags.veteraniAt paces the scenes. A cause and a colony remember whose they are:
// at a succession the module drops the cause and lets a son keep his father's colony, so no key needs clearing.
import { pollYear, toPolls, winterPolls } from './romanYear';
import { imperialNames } from './factionNames';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, randInt } from './rng';
import * as fx from './effects';
import { addOpinion, adjustWorld, currentOfficeHolders, fmtMoney, log, player, sgn, shortName, stat, vary, yearLabel, yearsBetween } from './util';
import { isWard } from './childState';
import { caesarLost, idesCame } from './timeline';
import { isPrinceps, reigningPrinceps } from './court';
import { isGreat, pactPartners } from './greatness';
import { living } from './arcs';
import { enemyOf } from './rivalState';
import { immuneFromTrial, scheduleTrial } from './courts';
import { provState } from './provstate';
import { senateChooses, winChance } from './elections';
import { OFFICES } from '../data/offices';
import { PROVINCES } from '../data/world';
import { ancestorsMasked } from './station';

type Ctx = Record<string, string | number>;
export type ColonyKind = 'law' | 'bought' | 'taken' | 'great';
type Site = { town: string; where: string; prov: string };

/** Marius enrols the head-count (Plutarch, Marius 9): from now an army comes home with nowhere to go. */
export const MARIUS_YEAR = -107;
/** After Actium the land question is no longer a senator's to answer. */
export const ACTIUM_YEAR = -31;
/** Service fixed at sixteen years, with money instead of land at the end of it (Cassius Dio 54.25). */
export const TERMS_YEAR = -13;
/** Twenty years for a legionary (Cassius Dio 55.23). */
export /** From Vespasian on the terms of Augustus and the mutinies of AD 14 are old stories. */
const LATER = 70;
const TWENTY_FROM = 5;
/** The military treasury (Res Gestae 17; Cassius Dio 55.24-25). */
export const AERARIUM_YEAR = 6;
/** The mutinies of AD 14 are behind us (Tacitus, Annals 1.17, 1.37, 1.52). */
export const MUTINY_AFTER = 15;
/** The Principate's end: after it the scene of the kept-on veterans no longer comes. */
export const PRINCIPATE_END = 284;
/** The most legions one cause or colony counts. */
export const MAX_LEGIONS = 6;
/** Months after the command ends before the men come; months before they come back; how often they ask. */
export const DUE = [2, 4] as const;
export const RETURN = [12, 18] as const;
export const MAX_ASKS = 3;
/** A cause that could not be heard for two years (the man was abroad) is over. */
export const STALE = 24;
/** Months between two scenes of this module. */
export const GAP = 6;
/** Months after a great man's command ends in which a colony he founds through greatness.ts is remembered here. */
export const GREAT_WATCH = 8;
// engine/era.ts#playerArmyStrength: each legion settled in a colony adds 3 (at most 15); angry veterans take 6
export const COLONY_STRENGTH = 3;
export const COLONY_CAP = 15;
export const ANGRY_STRENGTH = 6;
export const ANGRY_MONTHS = 24;

// what each choice does, named once so that the hints and the effects cannot drift apart
// —— the petition (107–31 BC) ——
export const BILL_INFLUENCE = 6;
export const BILL_STANDING = 5;
export const BILL_POPULARITY = 4;
export const BILL_CLIENTS = 2; // a legion
export const BILL_FAIL_DIGNITAS = -5;
export const BILL_BASE = 0.3;
/** A man who can put the bill to the people himself carries it better; a dictator best of all. */
export const OFFICE_BONUS: Record<string, number> = { dictator: 0.4, consul: 0.25, tribune_plebs: 0.15, praetor: 0.05 };
export const PACT_BONUS = 0.15;
export const BONI_MALUS = 0.15;
export const BUY_COST = 20_000; // a legion
export const BUY_CLIENTS = 4; // a legion
export const BUY_POPULARITY = 2;
export const TAKE_COST = 3_000; // a legion
export const TAKE_CLIENTS = 3; // a legion
export const TAKE_POPULARITY = -4;
export const TAKE_DISCONTENT = 6;
export const WAIT_POPULARITY = -3;
// —— a rival takes them up ——
export const RIVAL_OPINION = -10;
export const DENOUNCE_DIFF = 10;
export const DENOUNCE_DIGNITAS = 3;
export const DENOUNCE_STANDING = 4;
export const DENOUNCE_FAIL_DIGNITAS = -3;
export const DENOUNCE_BACK = 6;
export const LETGO_POPULARITY = -2;
export const LETGO_DIGNITAS = -2;
// —— marsh and mountain (from 13 BC) ——
export const SPEAK_CLIENTS = 3; // a legion
export const SPEAK_DIGNITAS = 2;
export const SPEAK_FAIL_OPINION = -8;
export const PAY_COST = 2_000; // a legion
export const PAY_CLIENTS = 4; // a legion
export const HEARD = 0.25;
export const HEARD_OPINION = -12;
export const SILENT_OPINION = 2;
export const SILENT_STRESS = 3;
// —— the colony ——
export const PATRON_AFTER = [24, 72] as const;
export const PATRON_CLIENTS = 8;
export const PATRON_DIGNITAS = 3;
export const DECLINE_DIGNITAS = 1;
/** engine/elections.ts, "Your provincial clients": 2 a province, at most 6. */
export const PROVINCE_PATRON = 2;
export const PROVINCE_PATRON_CAP = 6;
/** Years the settled men still answer a call. */
export const CALL_YEARS = 30;
export const WAR_COST = 5_000; // a legion
export const VOTE_COST = 1_000; // a legion
export const VOTE_MIN = 2_000;
export const VOTE_CHANCE = 0.5;
export const STREET_MEN = 2;
export const STREET_DIGNITAS = -2;
export const HOME_DIGNITAS = 1;
// —— the farmer turned off his land ——
export const FARMER_AFTER = [12, 30] as const;
export const FARM_PRICE = 5_000;
export const FARM_POPULARITY = 1;
export const IGNORE_POPULARITY = -1;
export const ACCUSER = 0.3;
export const SUIT_STRENGTH = 50;
export const PLEA_POPULARITY = 2;
export const PLEA_DIGNITAS = 2;
export const PLEA_CLIENTS = -2;
export const PLEA_FAIL_OPINION = -5;
export const PLEA_FAIL_INFLUENCE = -3;
export const PLEA_DIFF = 9;

export const buyCost = (n: number) => BUY_COST * n;
export const takeCost = (n: number) => TAKE_COST * n;
export const payCost = (n: number) => PAY_COST * n;
export const warCost = (n: number) => WAR_COST * n;
export const voteCost = (n: number) => Math.max(VOTE_MIN, VOTE_COST * n);
/** War progress the settled men bring to your side. */
export const warPush = (n: number) => Math.min(12, 4 + 2 * n);
/** Canvassing points they add to your candidacy. */
export const voteEffort = (n: number) => Math.min(8, 3 + n);

const now = (s: GameState) => s.stats.monthsPlayed;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const dn = (n: number) => `${fmtMoney(n)} denarii`;
/** Odds rounded to the percent shown, so the chance used is the chance read. */
const r2 = (p: number) => Math.round(p * 100) / 100;
const legs = (c: Ctx) => clamp(Math.round(Number(c.n) || 1), 1, MAX_LEGIONS);
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
/** "three", or the figure past twenty. */
const word = (n: number) => WORDS[n] ?? String(n);
const legWord = (n: number) => (n === 1 ? 'one legion' : `${word(n)} legions`);
const colonyN = (s: GameState) => clamp(Math.round(s.flags.veteraniColonyN ?? 1), 1, MAX_LEGIONS);
const colonyName = (s: GameState) => s.sflags.veteraniColony ?? 'your colony';
const colonyTown = (s: GameState) => s.sflags.veteraniColonyTown ?? 'the colony';
const ownColony = (s: GameState) => !!s.sflags.veteraniColony && s.sflags.veteraniColonyBy === s.playerId;
const provName = (id?: string) => (!id ? 'the provinces' : id === 'italia' ? 'Italy' : PROVINCES[id]?.name ?? 'the provinces');
/** Home in Rome and free: no army, no staff post, no ranks, no post abroad. */
const atHome = (s: GameState) => s.player.inRome && !s.player.command && !s.player.staffPost && !s.player.soldier && !s.player.post?.province;
const ORD: Record<string, string> = { I: 'First', II: 'Second', III: 'Third', IV: 'Fourth', V: 'Fifth', VI: 'Sixth', VII: 'Seventh', VIII: 'Eighth', IX: 'Ninth', X: 'Tenth', XI: 'Eleventh', XII: 'Twelfth', XIII: 'Thirteenth', XIV: 'Fourteenth', XV: 'Fifteenth', XVI: 'Sixteenth', XVII: 'Seventeenth', XVIII: 'Eighteenth', XIX: 'Nineteenth', XX: 'Twentieth' };
/** "the Tenth", from the roster's "Legio X"; "your legions" when there was none. */
const troop = (s: GameState) => { const m = /^Legio ([IVXL]+)/.exec(s.sflags.veteraniTroop ?? ''); return m && ORD[m[1]] ? `the ${ORD[m[1]]}` : 'your legions'; };

/** What n more legions in colonies add to your army's strength in a civil war (engine/era.ts#playerArmyStrength). */
export function colonyStrength(s: GameState, n: number): number {
  const c = s.flags.colonies ?? 0;
  return Math.min(COLONY_CAP, (c + n) * COLONY_STRENGTH) - Math.min(COLONY_CAP, c * COLONY_STRENGTH);
}
const coloniesHint = (s: GameState, n: number) => { const g = colonyStrength(s, n); return `colonies of your veterans +${n} (civil war strength +${g}${g ? '' : `: already at its limit of ${COLONY_CAP}`})`; };
const coloniesText = (n: number, g: number) => `Colonies of your veterans +${n} (civil war strength +${g}${g ? '' : `: already at its limit of ${COLONY_CAP}`})`;
const angerHint = () => `your veterans angry for ${ANGRY_MONTHS} months (civil war strength −${ANGRY_STRENGTH})`;

/** Who can give a farm back: Caesar, a dictator, or in the triumvirs' years Caesar's heir; never you. */
export function ruler(s: GameState): Person | undefined {
  const pr = reigningPrinceps(s);
  if (pr) return pr;
  const d = s.sflags.dictator ? s.people[s.sflags.dictator] : undefined;
  if (d?.alive && d.id !== s.playerId) return d;
  const dict = currentOfficeHolders(s, 'dictator').find((p) => p.alive && p.id !== s.playerId);
  if (dict) return dict;
  if (s.year >= -43 && s.year <= -28 && idesCame(s)) return living(s, 'octavian');
  return undefined;
}
/** Augustus from 27 BC; before that Caesar's heir is "the young Caesar". */
export function rulerName(s: GameState, p: Person | undefined): string {
  if (!p) return 'Caesar';
  if (p.hist === 'octavian') return s.year >= -27 ? 'Augustus' : 'the young Caesar';
  return shortName(p);
}
const caesarName = (s: GameState) => rulerName(s, reigningPrinceps(s));
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** "Augustus'", "Agricola's". */
const poss = (name: string) => (name.endsWith('s') ? `${name}'` : `${name}'s`);
/** "Augustus' opinion of you −8", for an effect's result (a sentence of its own). */
const opinionText = (name: string, d: number) => `${cap(poss(name))} opinion of you ${sgn(d)}`;

/** A man who can put a bill to the people himself. */
const proposer = (s: GameState) => { const o = player(s).currentOffice; return !!o && o !== 'princeps' && !!OFFICES[o]?.canPropose; };

export type VeteraniOdds = 'bill' | 'poach' | 'denounce' | 'speak' | 'plea';
/** Every chance this module rolls, read by the hints and the effects alike. */
export function veteraniOdds(s: GameState, k: VeteraniOdds): number {
  const pc = player(s);
  if (k === 'bill') {
    const office = pc.currentOffice ?? '';
    const seats = s.senate?.seats;
    const total = seats ? seats.optimates + seats.moderates + seats.populares : 0;
    const optShare = seats && total > 0 ? seats.optimates / total : 0.45;
    const boni = (s.flags.boniUntil ?? -9999) >= s.year ? BONI_MALUS : 0;
    const pact = pactPartners(s).length ? PACT_BONUS : 0;
    return r2(clamp(BILL_BASE + (OFFICE_BONUS[office] ?? 0) + pact - boni + s.player.standing.populares / 250 - Math.max(0, optShare - 0.35) * 0.6, 0.05, 0.85));
  }
  if (k === 'poach') return r2(clamp(0.5 - (s.flags.veteraniLoyal ?? 60) / 200, 0.15, 0.5));
  if (k === 'denounce') return r2(fx.checkChance(s, 'oratory', DENOUNCE_DIFF));
  if (k === 'speak') return r2(clamp(0.3 + (reigningPrinceps(s)?.opinion ?? 0) / 200 + (stat(pc, 'oratory') - 8) * 0.03, 0.1, 0.85));
  const r = ruler(s);
  return r2(r ? clamp(0.3 + r.opinion / 200, 0.1, 0.8) : fx.checkChance(s, 'oratory', PLEA_DIFF));
}

// —— where they are settled ——
const S = (town: string, where: string, prov = ''): Site => ({ town, where, prov });
/** Public land the Italian allies had farmed for generations (the Gracchan boundary stones stand in Apulia, the Hirpinian hills and Lucania). */
const ALLIED: Site[] = [S('Luceria', 'in Apulia'), S('Aeclanum', 'in the Hirpinian hills'), S('Grumentum', 'in Lucania')];
/** Sulla's colonies on land taken from the towns that fought him (Appian, Civil Wars 1.96, 1.100). */
const SULLAN: Site[] = [S('Praeneste', 'in Latium'), S('Faesulae', 'in Etruria'), S('Arretium', 'in Etruria'), S('Pompeii', 'in Campania'), S('Nola', 'in Campania'), S('Clusium', 'in Etruria')];
/** Towns given to the triumvirs' veterans (Appian 4.3, 5.12-14; Virgil, Eclogues 9.28). */
const TRIUMVIRAL: Site[] = [S('Cremona', 'in Cisalpine Gaul'), S('Beneventum', 'in Samnium'), S('Venusia', 'in Apulia'), S('Nuceria', 'in Campania'), S('Ariminum', 'in Umbria'), S('Capua', 'in Campania')];
/** Land bought from willing sellers. */
const BOUGHT: Site[] = [S('Hispellum', 'in Umbria'), S('Tuder', 'in Umbria'), S('Luca', 'in Etruria'), S('Ateste', 'in Venetia'), S('Venafrum', 'in Samnium'), S('Minturnae', 'in Latium'), S('Sora', 'in Latium'), S('Sutrium', 'in Etruria')];
/** By law: Marius' men in Africa (Saturninus' law of 103 BC) and on Corsica (Pliny, Natural History 3.80); the public
 *  land of Campania (Rullus' bill of 63, Caesar's law of 59); Caesar's colonies abroad (Suetonius, Julius 42). */
const MARIAN: Site[] = [S('Uchi Maius', 'in Africa', 'africa'), S('Thibaris', 'in Africa', 'africa')];
const CORSICA = S('Mariana', 'on Corsica', 'sardinia');
const CAMPANIAN: Site[] = [S('Calatia', 'in Campania'), S('Casilinum', 'in Campania'), S('Capua', 'in Campania')];
const OVERSEAS: Site[] = [S('Urso', 'in Further Spain', 'hispania_ulterior'), S('Arelate', 'in Transalpine Gaul', 'gallia_transalpina'), S('Narbo', 'in Transalpine Gaul', 'gallia_transalpina'), S('Corinth', 'in Achaea', 'macedonia')];
export function sitesFor(s: GameState, kind: ColonyKind): Site[] {
  const y = s.year;
  if (kind === 'bought') return BOUGHT;
  if (kind === 'taken') return y <= -89 ? ALLIED : y <= -50 ? SULLAN : TRIUMVIRAL;
  if (y <= -89) return y >= -100 ? [...MARIAN, CORSICA] : MARIAN;
  return y <= -49 ? CAMPANIAN : OVERSEAS;
}
const FARMERS = ['Marcus Ofellius', 'Lucius Aufidius', 'Gaius Titinius', 'Quintus Vibius', 'Aulus Paccius', 'Sextus Numisius'];

/** Settle them: the colony is remembered for its payoffs, and (but for a great man's, which greatness.ts counted) it adds to flags.colonies. */
function found(s: GameState, kind: ColonyKind, n: number): { site: string; gain: number } {
  const site = pick(s, sitesFor(s, kind));
  const gain = kind === 'great' ? 0 : colonyStrength(s, n);
  if (kind !== 'great') s.flags.colonies = (s.flags.colonies ?? 0) + n;
  const name = `${site.town}, ${site.where}`;
  s.sflags.veteraniColony = name; s.sflags.veteraniColonyTown = site.town; s.sflags.veteraniColonyProv = site.prov;
  s.sflags.veteraniColonyKind = kind; s.sflags.veteraniColonyBy = s.playerId;
  s.flags.veteraniColonyYear = s.year; s.flags.veteraniColonyN = n;
  s.flags.veteraniPatronDue = now(s) + randInt(s, PATRON_AFTER[0], PATRON_AFTER[1]);
  if (kind === 'taken') s.flags.veteraniFarmerDue = now(s) + randInt(s, FARMER_AFTER[0], FARMER_AFTER[1]);
  else delete s.flags.veteraniFarmerDue;
  delete s.flags.veteraniVoteYear; delete s.sflags.veteraniWarOf; delete s.sflags.veteraniStreetOf;
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${player(s).praenomen} settled the veterans of ${legWord(n)} at ${name}.`);
  return { site: name, gain };
}

const CAUSE_FLAGS = ['veteraniN', 'veteraniDue', 'veteraniEnd', 'veteraniAsks', 'veteraniLoyal', 'veteraniPoach'];
const CAUSE_SFLAGS = ['veteraniKind', 'veteraniBy', 'veteraniFrom', 'veteraniTroop'];
const COLONY_FLAGS = ['veteraniColonyYear', 'veteraniColonyN', 'veteraniPatronDue', 'veteraniFarmerDue', 'veteraniVoteYear'];
const COLONY_SFLAGS = ['veteraniColony', 'veteraniColonyTown', 'veteraniColonyProv', 'veteraniColonyKind', 'veteraniColonyBy', 'veteraniWarOf', 'veteraniStreetOf'];
const TRACK_FLAGS = ['veteraniLeg', 'veteraniMon', 'veteraniLoy'];
const TRACK_SFLAGS = ['veteraniProv', 'veteraniOf', 'veteraniLegion'];
const GREAT_FLAGS = ['veteraniGreatCol', 'veteraniGreatAt'];
function clear(s: GameState, flags: string[], sflags: string[]): void { for (const k of flags) delete s.flags[k]; for (const k of sflags) delete s.sflags[k]; }
const endCause = (s: GameState) => clear(s, CAUSE_FLAGS, CAUSE_SFLAGS);
const dropColony = (s: GameState) => clear(s, COLONY_FLAGS, COLONY_SFLAGS);

/** They go away angry: the strength of an army you might raise falls for two years. */
function anger(s: GameState): string {
  s.flags.veteransAngry = Math.max(s.flags.veteransAngry ?? 0, ANGRY_MONTHS);
  s.flags.veteraniAngry = ANGRY_MONTHS;
  return `Your veterans angry for ${ANGRY_MONTHS} months (civil war strength −${ANGRY_STRENGTH})`;
}
/** They will come back in a year or so, unless this was the last time they asked. */
function comeBack(s: GameState, last: boolean): string {
  if (last) { endCause(s); return 'They will not come to your door again'; }
  s.flags.veteraniDue = now(s) + randInt(s, RETURN[0], RETURN[1]);
  return `They will be back in ${RETURN[0]} to ${RETURN[1]} months`;
}

function openCause(s: GameState, kind: 'petition' | 'marsh', n: number, prov: string | undefined, legion: string | undefined, loyalty: number): void {
  s.sflags.veteraniKind = kind; s.sflags.veteraniBy = s.playerId;
  if (prov) s.sflags.veteraniFrom = prov; else delete s.sflags.veteraniFrom;
  if (legion) s.sflags.veteraniTroop = legion; else delete s.sflags.veteraniTroop;
  s.flags.veteraniN = n; s.flags.veteraniEnd = now(s); s.flags.veteraniDue = now(s) + randInt(s, DUE[0], DUE[1]);
  s.flags.veteraniAsks = 0; s.flags.veteraniLoyal = Math.round(loyalty);
  delete s.flags.veteraniPoach;
}

/** The command is over (or was swapped for another): what do the men expect, in this age? */
function closeOut(s: GameState): void {
  const n = Math.min(MAX_LEGIONS, Math.round(s.flags.veteraniLeg ?? 0));
  const by = s.sflags.veteraniOf, prov = s.sflags.veteraniProv, legion = s.sflags.veteraniLegion, loyalty = s.flags.veteraniLoy ?? 60;
  clear(s, TRACK_FLAGS, TRACK_SFLAGS);
  const pc = s.people[s.playerId];
  if (n < 1 || by !== s.playerId || !pc?.alive || pc.exiled || isWard(s) || isPrinceps(s)) return;
  const where = provName(prov);
  if (s.year < MARIUS_YEAR) {
    log(s, `Your legions from ${where} are discharged. They are citizen farmers with farms to go back to, and they go back to them with their share of the booty; no one asks you for land.`, 'info');
    return;
  }
  const pr = reigningPrinceps(s);
  if (s.year <= ACTIUM_YEAR && !pr && !imperialNames(s)) {
    // a great man's veterans are greatness.ts's scene: remember what it settles, for the payoffs.
    // greatnessMonthly runs before this hook in the same month, so it has either asked already (veterans_land waits)
    // or still holds these legions on its books (flags.vetLegions) and will ask once its own scene clears. A command
    // it never counted (held wholly in civil war, when greatness.ts sleeps) has no one else to ask: the petition is ours.
    if (s.pending.some((e) => e.eventId === 'veterans_land') || ((s.flags.vetLegions ?? 0) > 0 && isGreat(s))) {
      s.flags.veteraniGreatCol = s.flags.colonies ?? 0; s.flags.veteraniGreatAt = now(s); s.sflags.veteraniGreatBy = s.playerId;
      return;
    }
    // the men of an earlier command still waiting: these join them
    if (s.sflags.veteraniKind === 'petition') { s.flags.veteraniN = Math.min(MAX_LEGIONS, Math.max(n, s.flags.veteraniN ?? 0)); return; }
    openCause(s, 'petition', n, prov, legion, loyalty);
    return;
  }
  if (!pr) return;
  if (s.year < TERMS_YEAR) {
    log(s, `Your legions from ${where} are discharged, and ${caesarName(s)} settles them himself: he buys the land from the towns, and pays for it.`, 'info');
    return;
  }
  if (s.year <= PRINCIPATE_END && !s.sflags.veteraniKind) openCause(s, 'marsh', n, prov, legion, loyalty);
}

/** Follow the command the player holds; close out the one he held when it is gone. */
function watch(s: GameState): void {
  const cmd = s.player.command;
  if (s.sflags.veteraniProv !== undefined) {
    const gone = !cmd || s.sflags.veteraniOf !== s.playerId || cmd.province !== s.sflags.veteraniProv || (cmd.months ?? 0) < (s.flags.veteraniMon ?? 0);
    if (gone) closeOut(s);
  }
  if (!cmd) return;
  const same = s.sflags.veteraniProv !== undefined;
  s.sflags.veteraniProv = cmd.province; s.sflags.veteraniOf = s.playerId;
  s.flags.veteraniLeg = Math.max(same ? s.flags.veteraniLeg ?? 0 : 0, cmd.legions);
  s.flags.veteraniMon = cmd.months ?? 0;
  s.flags.veteraniLoy = Math.round(cmd.loyalty);
  const legion = (cmd.roster ?? []).find((l) => !l.auxilia);
  if (legion) s.sflags.veteraniLegion = legion.name;
}

/** The month's housekeeping: successions, stale causes, old colonies, a great man's colony, the anger running down. */
function keepUp(s: GameState): void {
  const pc = player(s), t = now(s);
  const kind = s.sflags.veteraniKind;
  if (kind) {
    if (s.sflags.veteraniBy !== s.playerId) endCause(s);
    else if (kind === 'petition' && s.year > ACTIUM_YEAR) {
      endCause(s);
      log(s, 'The land question is no longer a senator\'s to answer. Your old soldiers will get their land, or not, from whoever rules Rome now.', 'info');
    } else if (kind === 'marsh' && !reigningPrinceps(s)) endCause(s);
    else if (t - (s.flags.veteraniDue ?? t) > STALE) {
      endCause(s);
      log(s, 'Your old soldiers have stopped coming to your door. They have found other patrons, or other ways to live.', 'info');
    }
  }
  if (s.sflags.veteraniColony) {
    const by = s.sflags.veteraniColonyBy;
    if (by !== s.playerId) {
      if (by && pc.alive && pc.fatherId === by) {
        s.sflags.veteraniColonyBy = s.playerId; delete s.flags.veteraniFarmerDue;
        log(s, `The veterans your father settled at ${colonyName(s)} send word that they are his son's men now.`, 'info');
      } else dropColony(s);
    }
    if (s.sflags.veteraniColony && yearsBetween(s.flags.veteraniColonyYear ?? s.year, s.year) > CALL_YEARS) dropColony(s);
  }
  if (s.flags.veteraniFarmerDue !== undefined && t - s.flags.veteraniFarmerDue > STALE) delete s.flags.veteraniFarmerDue;
  if (s.flags.veteraniGreatAt !== undefined) {
    if (s.sflags.veteraniGreatBy !== s.playerId || t - s.flags.veteraniGreatAt > GREAT_WATCH) clear(s, GREAT_FLAGS, ['veteraniGreatBy']);
    else if ((s.flags.colonies ?? 0) > (s.flags.veteraniGreatCol ?? 0)) {
      const n = Math.min(MAX_LEGIONS, (s.flags.colonies ?? 0) - (s.flags.veteraniGreatCol ?? 0));
      clear(s, GREAT_FLAGS, ['veteraniGreatBy']);
      found(s, 'great', n);
    }
  }
  const a = s.flags.veteraniAngry ?? 0;
  if (a > 0) {
    if (a > 1) s.flags.veteraniAngry = a - 1; else delete s.flags.veteraniAngry;
    // greatness.ts counts the anger down in the Republic's eras; elsewhere this module keeps its promise of two years
    const counted = (s.era === 'republic' || s.era === 'crisis') && !pc.exiled;
    if (!counted && (s.flags.veteransAngry ?? 0) > 0) s.flags.veteransAngry = Math.max(0, s.flags.veteransAngry! - 1);
  }
}

const warCall = (s: GameState) => s.era === 'civil_war' && (s.sflags.cwSide === 'rebel' || s.sflags.cwSide === 'loyalist') && !s.sflags.purple && ownColony(s);
const voteCall = (s: GameState) => { const c = s.player.candidacy; return !!c && c.year === pollYear(s) && toPolls(s) >= 0 && !senateChooses(s) && ownColony(s); };
const streetCall = (s: GameState) => !!s.sflags.gangLead && ownColony(s);

/** Monthly (turn.ts story hook): the watcher, then at most one scene. */
export function veteraniMonthly(s: GameState): void {
  if (s.gameOver || !s.people[s.playerId]) return;
  keepUp(s);
  watch(s);
  const pc = player(s);
  if (s.pending.length || !pc.alive || pc.exiled || isWard(s) || isPrinceps(s)) return;
  const t = now(s);
  if (t - (s.flags.veteraniAt ?? -1e9) < GAP) return;
  const push = (id: string, ctx: Ctx): void => { s.flags.veteraniAt = t; s.pending.push({ eventId: id, ctx }); };
  const home = atHome(s);
  const kind = s.sflags.veteraniKind;
  if (kind && home && t >= (s.flags.veteraniDue ?? Infinity)) {
    const n = clamp(Math.round(s.flags.veteraniN ?? 1), 1, MAX_LEGIONS);
    if (kind === 'marsh') return push('veterani_marsh', { n });
    if (s.flags.veteraniPoach) {
      delete s.flags.veteraniPoach;
      const foe = enemyOf(s);
      if (foe) return push('veterani_poached', { n, pid: foe.id });
    }
    const ask = (s.flags.veteraniAsks ?? 0) + 1;
    s.flags.veteraniAsks = ask;
    return push('veterani_petition', { n, ask });
  }
  if (!ownColony(s)) return;
  if (home && s.flags.veteraniFarmerDue !== undefined && t >= s.flags.veteraniFarmerDue && s.sflags.veteraniColonyKind === 'taken') {
    delete s.flags.veteraniFarmerDue;
    return push('veterani_farmer', { name: pick(s, FARMERS) });
  }
  if (home && s.flags.veteraniPatronDue !== undefined && t >= s.flags.veteraniPatronDue) {
    delete s.flags.veteraniPatronDue;
    return push('veterani_patron', {});
  }
  if (warCall(s) && s.sflags.veteraniWarOf !== (s.sflags.cwRebel ?? '?') && (home || s.player.command)) {
    s.sflags.veteraniWarOf = s.sflags.cwRebel ?? '?';
    return push('veterani_war', {});
  }
  if (home && voteCall(s) && toPolls(s) > 0 && s.flags.veteraniVoteYear !== s.year && chance(s, VOTE_CHANCE)) {
    s.flags.veteraniVoteYear = s.year;
    return push('veterani_vote', {});
  }
  if (home && streetCall(s) && s.sflags.veteraniStreetOf !== s.sflags.gangLead) {
    s.sflags.veteraniStreetOf = s.sflags.gangLead ?? '?';
    push('veterani_street', {});
  }
}

// —— the texts ——
/** The land question as it stands in the year of the petition. */
function landLine(s: GameState): string {
  const y = s.year;
  if (y <= -100) return `Since Marius enrolled any man who would come, the head-count who owned nothing, an army no longer goes home to its farms: it has none.${y >= -103 ? ' Saturninus has carried a law giving each of Marius\' veterans of the war with Jugurtha a hundred iugera in Africa.' : ''}`; // Plutarch, Marius 9
  if (y <= -88) return 'In 100 BC Marius\' old soldiers came in from the country to vote for Saturninus\' land law, and drove the city crowd out of the Forum when it came to clubs: a general\'s veterans are a party now.'; // Appian, Civil Wars 1.29-30
  if (y <= -82) return 'Since Sulla marched his legions on Rome in 88 BC, every general knows what men who trust him will do for him, and every army knows what it is owed.';
  if (y <= -64) return 'Sulla has settled twenty-three legions on land taken from the towns that fought him, some hundred and twenty thousand men, and many of them have already drunk and gambled it away.'; // Appian, Civil Wars 1.100; 1.104
  if (y === -63) return 'This year the consul Cicero talked the tribune Rullus\' land bill to death in three speeches, and the men who were to get its farms got nothing.'; // On the Agrarian Law
  if (y <= -61) return 'Cicero talked Rullus\' land bill to death in 63, and Pompey\'s men, home from the East with him, are waiting for land of their own.';
  if (y === -60) return 'The tribune Flavius\' bill for Pompey\'s veterans has died this year: the consul Metellus Celer opposed it so hard that Flavius had him thrown in prison, and Celer had the wall knocked through so that the Senate could meet him in his cell. If Pompey cannot get land for his men, who can?'; // Cassius Dio 37.50
  if (y <= -50) return `${y === -59 ? 'This year' : 'In 59 BC'} Caesar carried the land law for Pompey's veterans in his consulship over his colleague Bibulus, who had a basket of dung emptied over his head in the Forum and went home to watch the sky for the rest of the year. It can be done, by a consul with soldiers in the Forum.`; // Plutarch, Pompey 48; Suetonius, Julius 20
  if (caesarLost(s) || (y > -44 && y < -27 && !idesCame(s))) return 'Caesar\'s old soldiers have never had the land that he promised them, and there is a man in every market town who will tell you so.';
  if (y <= -45) return `Caesar settles his own veterans in colonies scattered among the old farms, so that no owner is turned out${y >= -47 ? ', and when the Tenth mutinied for its discharge he called them "citizens" instead of "comrades", and they begged to be taken back' : ''}.`; // Suetonius, Julius 38; Julius 70
  if (y <= -43) return 'Since the Ides of March every army belongs to whoever pays it best, and every general knows it.';
  if (y === -42) return 'The triumvirs have promised their legions eighteen of the richest towns of Italy, land, houses and all.'; // Appian, Civil Wars 4.3
  return `${y === -41 ? 'This year' : 'In 41 BC'} the farmers of the eighteen towns given to the triumvirs' veterans came to Rome with their wives and children to ask what crime they had done.`; // Appian, Civil Wars 5.12-13
}

const EV: Record<string, EventDef> = {
  veterani_petition: {
    id: 'veterani_petition', image: '🌾',
    title: (_s, c) => (Number(c.ask) > 1 ? 'The Veterans Come Back' : 'Your Veterans at the Door'),
    text: (s, c) => {
      const n = legs(c), ask = Number(c.ask) || 1;
      const months = Math.max(1, now(s) - (s.flags.veteraniEnd ?? now(s)));
      const head = ask <= 1
        ? `${cap(word(months))} ${months === 1 ? 'month' : 'months'} after you came home from ${provName(s.sflags.veteraniFrom)}, the old centurions of ${troop(s)} are waiting in your atrium at the morning call, in their best tunics, with their scars to show. They speak for the men of ${legWord(n)}, whose service is over and who have nowhere to go back to.`
        : `The centurions of ${troop(s)} are back in your atrium, fewer of them than last time and less polite. ${ask >= MAX_ASKS ? 'They say it is the last time they will ask.' : 'They have waited a year, as you asked.'}`;
      return `${head} ${landLine(s)} They want land, a farm each, and they want it from the general they followed. A bill costs you influence and the Optimates' goodwill, and may fail; land bought from your own purse is certain and dear; land taken from the towns is cheap, and the towns will hate you for it.`;
    },
    valid: (s) => s.sflags.veteraniKind === 'petition' && s.sflags.veteraniBy === s.playerId && s.year <= ACTIUM_YEAR,
    options: [
      {
        label: 'Back a land bill for them.',
        labelFn: (s) => (proposer(s) ? 'Carry a land bill for them yourself.' : 'Back a land bill: a friendly tribune carries it to the people.'),
        hint: (s, c) => {
          const n = legs(c), last = Number(c.ask) >= MAX_ASKS;
          return `${pct(veteraniOdds(s, 'bill'))} it passes: ${coloniesHint(s, n)}, Clients +${BILL_CLIENTS * n}, Popularity +${BILL_POPULARITY}. If it fails: Dignitas ${sgn(BILL_FAIL_DIGNITAS)}, ${angerHint()}, and ${last ? 'they will not ask again' : `they come back in ${RETURN[0]} to ${RETURN[1]} months`}. Either way: Influence −${BILL_INFLUENCE}, Populares +${BILL_STANDING}, Optimates −${BILL_STANDING}`;
        },
        blocked: (s) => (s.player.influence < BILL_INFLUENCE ? `Not enough influence (${BILL_INFLUENCE})` : null),
        effect: (s, c) => {
          const n = legs(c), last = Number(c.ask) >= MAX_ASKS, own = proposer(s);
          const passed = chance(s, veteraniOdds(s, 'bill'));
          const price = [fx.influence(s, -BILL_INFLUENCE), fx.standing(s, 'populares', BILL_STANDING), fx.standing(s, 'optimates', -BILL_STANDING)];
          if (passed) {
            const { site, gain } = found(s, 'law', n);
            endCause(s);
            return fx.join(`${own ? 'Your law' : 'Your tribune\'s law'} passes, with your veterans voting in the Forum by their old cohorts. Land commissioners go out with their surveyors' poles, and in the spring your men march to ${site}, behind their old standards`, coloniesText(n, gain), fx.clients(s, BILL_CLIENTS * n), fx.popularity(s, BILL_POPULARITY), ...price);
          }
          const dig = fx.dignitas(s, BILL_FAIL_DIGNITAS);
          return fx.join(s.year >= -60 ? 'The bill dies as Flavius\' bill for Pompey\'s men died: in a tribune\'s veto and a consul who talks until sunset' : 'A tribune in the Optimates\' pay interposes his veto, and the bill is dead', dig, ...price, anger(s), comeBack(s, last));
        },
      },
      {
        label: 'Buy them farms from your own purse.',
        labelFn: (_s, c) => `Buy them farms from your own purse (${dn(buyCost(legs(c)))}).`,
        hint: (s, c) => { const n = legs(c); return `Certain: −${dn(buyCost(n))}; ${coloniesHint(s, n)}; Clients +${BUY_CLIENTS * n} (they vote as you ask); Popularity +${BUY_POPULARITY}`; },
        blocked: (s, c) => (s.player.money < buyCost(legs(c)) ? `Not enough money (${dn(buyCost(legs(c)))})` : null),
        effect: (s, c) => {
          const n = legs(c);
          const { site, gain } = found(s, 'bought', n);
          endCause(s);
          return fx.join(`You buy up farms near ${site}, from owners glad of the price, and give them away: no law, no Senate, only you. Every man who ploughs them knows whose land it is`, fx.money(s, -buyCost(n)), coloniesText(n, gain), fx.clients(s, BUY_CLIENTS * n), fx.popularity(s, BUY_POPULARITY));
        },
      },
      {
        label: 'Settle them on land taken from the Italian towns.',
        labelFn: (s) => (s.year <= -89 ? 'Settle them on the public land the allied towns farm.' : 'Settle them on land taken from the Italian towns.'),
        hint: (s, c) => { const n = legs(c); return `Cheap: −${dn(takeCost(n))}; ${coloniesHint(s, n)}; Clients +${TAKE_CLIENTS * n}; Popularity ${sgn(TAKE_POPULARITY)}; Italian discontent +${TAKE_DISCONTENT}. The men turned off the land will not forget it, and may find an accuser`; },
        blocked: (s, c) => (s.player.money < takeCost(legs(c)) ? `Not enough money (${dn(takeCost(legs(c)))})` : null),
        effect: (s, c) => {
          const n = legs(c);
          const { site, gain } = found(s, 'taken', n);
          endCause(s);
          const before = s.world.alliesDiscontent;
          adjustWorld(s, 'alliesDiscontent', TAKE_DISCONTENT);
          const d = Math.round(s.world.alliesDiscontent - before);
          const line = s.year <= -89
            ? `Your commissioners mark out farms on the public land by ${site}, which the allied townsmen have farmed since their grandfathers' time, and turn them off it. The town sends envoys to the Senate; your veterans plough`
            : `The men of ${colonyTown(s)} backed the wrong side, or farmed the right land; it hardly matters now. Your veterans take their farms at ${site}, and they take to the roads with what they can carry`;
          return fx.join(line, fx.money(s, -takeCost(n)), coloniesText(n, gain), fx.clients(s, TAKE_CLIENTS * n), fx.popularity(s, TAKE_POPULARITY), d ? `${sgn(d)} Italian discontent` : 'Italian discontent can rise no higher');
        },
      },
      {
        label: 'Tell them to wait.',
        labelFn: (_s, c) => (Number(c.ask) >= MAX_ASKS ? 'Send them away with nothing.' : 'Tell them to wait.'),
        hint: (s, c) => {
          const last = Number(c.ask) >= MAX_ASKS;
          return `Popularity ${sgn(WAIT_POPULARITY)}; ${angerHint()}; ${last ? 'they will not come back' : `${pct(veteraniOdds(s, 'poach'))} a rival takes up their cause before they come back in ${RETURN[0]} to ${RETURN[1]} months`}`;
        },
        effect: (s, c) => {
          const last = Number(c.ask) >= MAX_ASKS;
          if (!last && chance(s, veteraniOdds(s, 'poach'))) s.flags.veteraniPoach = 1;
          const line = last
            ? 'You send them away with nothing. They go back to their villages and tell everyone what their general did for them'
            : 'You tell them the Senate will come round, and that it is not your fault it has not. They go away, and they talk';
          return fx.join(line, fx.popularity(s, WAIT_POPULARITY), anger(s), comeBack(s, last));
        },
      },
    ],
  },

  veterani_poached: {
    id: 'veterani_poached', image: '🗣',
    title: () => 'A Rival Takes Up Your Veterans',
    text: (s, c) => {
      const foe = s.people[String(c.pid)];
      const who = foe ? shortName(foe) : 'A rival of yours';
      return `${who} has been seen at the veterans' meetings by the Campus, where the old centurions of ${troop(s)} drink. He promises them land, from a tribune of his own, and they are listening. If he gets them he gets their votes and their swords, and the credit for what you left undone.`;
    },
    valid: (s, c) => s.sflags.veteraniKind === 'petition' && s.sflags.veteraniBy === s.playerId && !!s.people[String(c.pid)]?.alive,
    options: [
      {
        label: 'Outbid him: buy them farms yourself.',
        labelFn: (_s, c) => `Outbid him: buy them farms yourself (${dn(buyCost(legs(c)))}).`,
        hint: (s, c) => { const n = legs(c); const foe = s.people[String(c.pid)]; return `−${dn(buyCost(n))}; ${coloniesHint(s, n)}; Clients +${BUY_CLIENTS * n}; ${foe ? poss(shortName(foe)) : 'his'} opinion of you ${sgn(RIVAL_OPINION)}`; },
        blocked: (s, c) => (s.player.money < buyCost(legs(c)) ? `Not enough money (${dn(buyCost(legs(c)))})` : null),
        effect: (s, c) => {
          const n = legs(c), foe = s.people[String(c.pid)];
          const { site, gain } = found(s, 'bought', n);
          endCause(s);
          if (foe) addOpinion(foe, RIVAL_OPINION, 'you outbid him for your veterans');
          return fx.join(`You buy farms near ${site}, before his tribune has finished drafting, and your men are yours again`, fx.money(s, -buyCost(n)), coloniesText(n, gain), fx.clients(s, BUY_CLIENTS * n), foe ? opinionText(shortName(foe), RIVAL_OPINION) : '');
        },
      },
      {
        label: 'Denounce him in the Senate for buying soldiers.',
        hint: (s, c) => { const foe = s.people[String(c.pid)]; return `Oratory check ${pct(veteraniOdds(s, 'denounce'))}: he drops their cause (Dignitas +${DENOUNCE_DIGNITAS}, Optimates +${DENOUNCE_STANDING}) and they come back to your door in ${DENOUNCE_BACK} months; otherwise Dignitas ${sgn(DENOUNCE_FAIL_DIGNITAS)} and they are his. Either way ${foe ? poss(shortName(foe)) : 'his'} opinion of you ${sgn(RIVAL_OPINION)}`; },
        effect: (s, c) => {
          const ok = chance(s, veteraniOdds(s, 'denounce'));
          const foe = s.people[String(c.pid)];
          if (foe) addOpinion(foe, RIVAL_OPINION, 'you denounced him in the Senate');
          const op = foe ? opinionText(shortName(foe), RIVAL_OPINION) : '';
          if (ok) {
            s.flags.veteraniDue = now(s) + DENOUNCE_BACK;
            return fx.join('The House hears you in silence and then in uproar: a man who buys another general\'s soldiers is buying an army. He lets your veterans alone', fx.dignitas(s, DENOUNCE_DIGNITAS), fx.standing(s, 'optimates', DENOUNCE_STANDING), op, `Your veterans come back to your door in ${DENOUNCE_BACK} months`);
          }
          endCause(s);
          return fx.join('He answers that he only did what you would not, and the benches laugh. Your veterans are his now', fx.dignitas(s, DENOUNCE_FAIL_DIGNITAS), op);
        },
      },
      {
        label: 'Let them go to him.',
        hint: () => `Popularity ${sgn(LETGO_POPULARITY)}, Dignitas ${sgn(LETGO_DIGNITAS)}`,
        effect: (s) => { endCause(s); return fx.join('You let them go. Within the year they are voting for him, and saying why', fx.popularity(s, LETGO_POPULARITY), fx.dignitas(s, LETGO_DIGNITAS)); },
      },
    ],
  },

  veterani_marsh: {
    id: 'veterani_marsh', image: '🪖',
    title: () => 'Marsh and Mountain',
    text: (s) => {
      const y = s.year, name = caesarName(s);
      const years = y >= LATER
        ? `${y < 284 ? 'The term is twenty-five years, and men past it' : 'Men whose term is done'} are still kept with the standards until the war is over`
        : y >= TWENTY_FROM
        ? 'Their service was raised to twenty years in AD 5, and men past their twenty are still kept on under a veteran\'s banner until the war is over' // Cassius Dio 55.23
        : `Their service was fixed at sixteen years ${y === TERMS_YEAR ? 'this year' : 'in 13 BC'}, with money instead of land at the end of it, and men past their sixteen are still kept on under a veteran's banner until the war is over`; // Cassius Dio 54.25
      const land = y >= LATER
        ? ', and when one of them is offered a farm at the end it is ground that nobody else would work'
        : y >= MUTINY_AFTER
        ? ', and those who live through it are given, as the soldier Percennius told the Pannonian legions in AD 14, "the bogs of marshes and the waste of mountains" for farms' // Tacitus, Annals 1.17
        : ', and the land the discharged are given is bog and bare hillside far from anywhere';
      const pay = y >= 235
        ? ' What they are owed on the day they go comes late, in coin that buys less every year than it did the year before.'
        : y >= LATER
        ? ' The military treasury, fed by a tax of one in twenty on inheritances, owes each of them his discharge bounty, and pays late.'
        : y >= AERARIUM_YEAR
        ? ` The military treasury, set up in AD 6${reigningPrinceps(s)?.hist === 'octavian' ? ' with 170 million sesterces of Augustus\' own' : ''} and fed by a tax of one in twenty on inheritances, owes each of them his discharge bounty${y < 212 ? ' of 3,000 denarii' : ''}, and pays late.` // Res Gestae 17; Cassius Dio 55.25; 55.23
        : ` Their bounty comes out of ${poss(name)} own purse, when it comes.`;
      return `Some months after you laid down your command in ${provName(s.sflags.veteraniFrom)}, a letter comes from the winter camp of ${troop(s)}, written for the men by a centurion who remembers your hand. ${years}${land}.${pay} They ask you, who led them, to say a word for them where words are heard.`;
    },
    valid: (s) => s.sflags.veteraniKind === 'marsh' && s.sflags.veteraniBy === s.playerId && !!reigningPrinceps(s),
    options: [
      {
        label: 'Speak to Caesar for them.',
        hint: (s, c) => `${pct(veteraniOdds(s, 'speak'))}: the men past their term are let go and paid (Clients +${SPEAK_CLIENTS * legs(c)}, Dignitas +${SPEAK_DIGNITAS}); otherwise ${poss(caesarName(s))} opinion of you ${sgn(SPEAK_FAIL_OPINION)}`,
        effect: (s, c) => {
          const n = legs(c), ok = chance(s, veteraniOdds(s, 'speak')), pr = reigningPrinceps(s), name = caesarName(s);
          endCause(s);
          if (ok) return fx.join(`${name} hears you out, and the men past their term are let go with their bounty${s.year >= AERARIUM_YEAR && s.year < 235 ? ' from the military treasury' : ''}. The centurion writes again, to thank you`, fx.clients(s, SPEAK_CLIENTS * n), fx.dignitas(s, SPEAK_DIGNITAS));
          if (pr) addOpinion(pr, SPEAK_FAIL_OPINION, 'you spoke for the soldiers');
          return fx.join(`${name} listens without a word, and you are not asked to dine on the Palatine for some time. Legates who speak for the soldiers, it is said, are courting them`, pr ? opinionText(name, SPEAK_FAIL_OPINION) : '');
        },
      },
      {
        label: 'Send a gift for the men discharged this year, quietly.',
        labelFn: (_s, c) => `Send a gift for the men discharged this year, quietly (${dn(payCost(legs(c)))}).`,
        hint: (s, c) => { const n = legs(c); return `−${dn(payCost(n))}; Clients +${PAY_CLIENTS * n}; ${pct(HEARD)} ${caesarName(s)} hears of it: his opinion of you ${sgn(HEARD_OPINION)}`; },
        blocked: (s, c) => (s.player.money < payCost(legs(c)) ? `Not enough money (${dn(payCost(legs(c)))})` : null),
        effect: (s, c) => {
          const n = legs(c), heard = chance(s, HEARD), pr = reigningPrinceps(s), name = caesarName(s);
          endCause(s);
          const out = [fx.money(s, -payCost(n)), fx.clients(s, PAY_CLIENTS * n)];
          const line = `You send a sum to the camp by a freedman, with no name on it, and the men drink to you anyway${s.year >= MUTINY_AFTER && s.year < LATER ? ', as the Rhine legions drank to Germanicus when he paid their legacies out of his own and his friends\' travelling purses' : ''}`; // Tacitus, Annals 1.37
          if (heard && pr) {
            addOpinion(pr, HEARD_OPINION, 'you bought the soldiers\' favour');
            return fx.join(line, ...out, `${name} hears of it.${s.year >= MUTINY_AFTER && s.year < LATER ? ' Tiberius held it against Germanicus that he had bought the soldiers\' favour with money and quick discharges.' : ' A legate the soldiers love is a legate to watch.'}`, opinionText(name, HEARD_OPINION)); // Tacitus, Annals 1.52
          }
          return fx.join(line, ...out);
        },
      },
      {
        label: 'Keep silent: the army is Caesar\'s business.',
        hint: (s) => `${poss(caesarName(s))} opinion of you +${SILENT_OPINION}; Stress +${SILENT_STRESS}`,
        effect: (s) => {
          const pr = reigningPrinceps(s), name = caesarName(s);
          endCause(s);
          if (pr) addOpinion(pr, SILENT_OPINION, 'you left the army to him');
          return fx.join('You burn the letter. The army is Caesar\'s business, and Caesar knows who leaves it to him', pr ? opinionText(name, SILENT_OPINION) : '', fx.stress(s, SILENT_STRESS));
        },
      },
    ],
  },

  veterani_patron: {
    id: 'veterani_patron', image: '🏛',
    title: (s) => `The Colony at ${colonyTown(s)}`,
    text: (s) => {
      const years = Math.max(1, yearsBetween(s.flags.veteraniColonyYear ?? s.year, s.year));
      const kind = s.sflags.veteraniColonyKind;
      const echo = s.year >= -44
        ? ' Caesar\'s colony charters let a colony take as its patron the man who led it out, and his children after him (the charter of Urso, chapter 97).'
        : s.year >= -62 && (kind === 'taken' || s.year <= -50)
          ? ' Publius Sulla is patron of the Sullan colonists at Pompeii, and settles their quarrels with the old townsmen over the voting and the colonnades.' // Cicero, For Sulla 60-62
          : '';
      return `Two magistrates of the colony at ${colonyName(s)}, where your veterans were settled ${years === 1 ? 'a year' : `${word(years)} years`} ago, come to Rome in new togas with a bronze tablet: the colony's council has voted to take you and your house as its patrons, to speak for it in Rome and to have your statue in its forum.${echo}`;
    },
    valid: (s) => ownColony(s),
    options: [
      {
        label: 'Accept the tablet.',
        hint: (s) => {
          const prov = s.sflags.veteraniColonyProv;
          const d = provinceGain(s, prov);
          return `Clients +${PATRON_CLIENTS}, Dignitas +${PATRON_DIGNITAS}${prov && d ? `; ${provName(prov)} counts you its patron (your provincial clients in every election +${d})` : ''}`;
        },
        effect: (s) => {
          const prov = s.sflags.veteraniColonyProv;
          const d = provinceGain(s, prov);
          if (prov && PROVINCES[prov] && prov !== 'italia') { provState(s, prov).patron = true; if (!s.sflags.patronOf) s.sflags.patronOf = prov; }
          s.player.houseHistory.push(`${yearLabel(s.year)}: the colony of ${colonyTown(s)} took ${player(s).praenomen} and his descendants as its patrons.`);
          return fx.join(`The tablet goes up in your atrium${ancestorsMasked(s) ? ' beside the masks of your ancestors' : ''}; at ${colonyTown(s)} your statue goes up in the forum`, fx.clients(s, PATRON_CLIENTS), fx.dignitas(s, PATRON_DIGNITAS), prov && d ? `Your provincial clients in every election +${d}` : '');
        },
      },
      {
        label: 'Decline, modestly: the honour is theirs.',
        hint: () => `Dignitas +${DECLINE_DIGNITAS}`,
        effect: (s) => fx.join('You thank them and decline. They go home impressed, and a little puzzled', fx.dignitas(s, DECLINE_DIGNITAS)),
      },
    ],
  },

  veterani_war: {
    id: 'veterani_war', image: '⚔',
    title: () => 'The Colony Takes Up Its Arms',
    text: (s) => {
      const y = s.year;
      const echo = y >= -43 && y <= -30 && idesCame(s)
        ? ' The young Caesar raised a private army out of his father\'s veterans at Casilinum and Calatia, at five hundred denarii a man.' // Cicero, Letters to Atticus 16.8
        : y >= -49
          ? ' Pompey boasted that he had only to stamp his foot anywhere in Italy for legions to spring from the ground. Yours are already there.' // Plutarch, Pompey 57
          : y >= -63 ? ' Sulla\'s old colonists marched out of Etruria behind Manlius for Catiline.' : ''; // Sallust, Catiline 28
      return `A rider from ${colonyName(s)}: the veterans you settled there have heard which side you are on. The men of ${legWord(colonyN(s))}, grey now, with their old swords greased, wait only for your letter and the price of the road.${echo}`;
    },
    valid: (s) => warCall(s),
    options: [
      {
        label: 'Send for them.',
        labelFn: (s) => `Send for them (${dn(warCost(colonyN(s)))} for the road and a gift).`,
        hint: (s) => `−${dn(warCost(colonyN(s)))}; War +${warPush(colonyN(s))} in your favour`,
        blocked: (s) => (s.player.money < warCost(colonyN(s)) ? `Not enough money (${dn(warCost(colonyN(s)))})` : null),
        effect: (s) => {
          const n = colonyN(s), d = warPush(n);
          const sign = s.sflags.cwSide === 'rebel' ? 1 : s.sflags.cwSide === 'loyalist' ? -1 : 0;
          s.flags.cwProgress = (s.flags.cwProgress ?? 0) + d * sign;
          return fx.join('Within the month they come in over the hills by cohorts, old men in old armour, singing the songs they sang under you', fx.money(s, -warCost(n)), `(War in your favour ${d})`);
        },
      },
      {
        label: 'Leave them on their farms.',
        hint: () => 'Nothing changes; they will not be asked again in this war',
        effect: () => 'You let them be. They have earned their beds.',
      },
    ],
  },

  veterani_vote: {
    id: 'veterani_vote', image: '🗳',
    title: () => 'The Veterans Will Vote',
    text: (s) => {
      const c = s.player.candidacy;
      const office = c ? (OFFICES[c.office]?.name ?? c.office).toLowerCase() : 'office';
      const echo = s.year >= -55
        ? ' Caesar sent his soldiers home on leave from Gaul to vote for Pompey and Crassus.' // Cassius Dio 39.31
        : s.year >= -99 ? ' Marius\' veterans came in from the country to vote for Saturninus\' law, and drove the city crowd from the Forum when it came to blows.' : ''; // Appian, Civil Wars 1.29-30
      // a man who stands again and again hears it told three ways, by the year
      const told = [
        `You are standing for ${office} this ${winterPolls(s) ? 'winter' : 'summer'}, and the veterans you settled at ${colonyTown(s)} send word: if you want them, they will come up to Rome for the vote, and vote as one man.`,
        `An old centurion has come up from ${colonyTown(s)} with mud to the knee. The men have heard that you stand for ${office}. They are asking whether they should leave the ploughing and come and vote for you.`,
        `A letter from the colony at ${colonyTown(s)}, in a hand that learned its letters in camp. You want to be ${office}; the men want to know the day, and who feeds them on the road.`,
      ];
      return `${told[Math.abs(s.year) % told.length]}${echo}`;
    },
    valid: (s) => voteCall(s),
    options: [
      {
        label: 'Bring them to Rome for the vote.',
        labelFn: (s) => `Bring them to Rome for the vote (${dn(voteCost(colonyN(s)))}).`,
        hint: (s) => {
          const n = colonyN(s), add = voteEffort(n), c = s.player.candidacy;
          if (!c) return `−${dn(voteCost(n))}; Canvassing +${add}`;
          const extra = canvass(c.office, c.effort + add) - canvass(c.office, c.effort);
          const chanceNote = extra ? ` (your chance ${pct(winChance(s, c.office))} → ${pct(winChance(s, c.office, extra))})` : ' (your canvassing already counts all it can)';
          return `−${dn(voteCost(n))}; Canvassing +${add}${chanceNote}`;
        },
        blocked: (s) => (s.player.money < voteCost(colonyN(s)) ? `Not enough money (${dn(voteCost(colonyN(s)))})` : null),
        effect: (s) => {
          const n = colonyN(s), add = voteEffort(n), c = s.player.candidacy;
          if (c) c.effort += add;
          return fx.join('They come up the roads in carts and on foot, camp on the Campus, and on the day vote as one man', fx.money(s, -voteCost(n)), `+${add} Canvassing`);
        },
      },
      {
        label: 'Let them get in the harvest.',
        hint: () => 'Nothing changes',
        effect: () => 'You let them get in the harvest. Every vote you win will be your own.',
      },
    ],
  },

  veterani_street: {
    id: 'veterani_street', image: '🗡',
    title: () => 'Old Soldiers for the Streets',
    text: (s) => `${cap(s.sflags.gangLead ?? 'the gang leader')} and his clubs own the streets around your house. Your veterans at ${colonyTown(s)} have heard of it, and send word that a few dozen of them could come up to Rome with their swords under their cloaks.`,
    valid: (s) => streetCall(s),
    options: [
      {
        label: 'Call them into the city.',
        hint: () => `Your men +${STREET_MEN}; Dignitas ${sgn(STREET_DIGNITAS)} (soldiers in the city)`,
        effect: (s) => { s.flags.gang = (s.flags.gang ?? 0) + STREET_MEN; return fx.join(`Forty of your old soldiers come up from ${colonyTown(s)} and take the street outside your door (your men +${STREET_MEN})`, fx.dignitas(s, STREET_DIGNITAS)); },
      },
      {
        label: 'Keep them out of it.',
        hint: () => `Dignitas +${HOME_DIGNITAS}`,
        effect: (s) => fx.join('You send word that the city is no place for soldiers. Your enemies note that you could have, and did not', fx.dignitas(s, HOME_DIGNITAS)),
      },
    ],
  },

  veterani_farmer: {
    id: 'veterani_farmer', image: '🌿',
    title: (s) => `A Farmer from ${colonyTown(s)}`,
    text: (s, c) => {
      const y = s.year, town = colonyTown(s), name = String(c.name ?? 'An old farmer');
      const says = vary(s, [
        `"My grandfather cleared that ground of stones with his own hands. Your men's mules are in my barn, and a soldier of ${troop(s)} sleeps in my bed."`,
        '"I paid my tribute and sent my sons to the legions like everyone else. Now a soldier I never saw before walks my boundary and tells me to be gone by the Kalends."',
        '"They gave me until the vintage. I have nowhere to take my wife, and the vines are older than I am."',
      ]);
      const echo = y >= -30
        ? ' Horace wrote of such a man, Ofellus, who stayed on as a hired hand on the land that was now the veteran Umbrenus\': "now called Umbrenus\' field, lately Ofellus\', it will be no one\'s for good".' // Satires 2.2
        : y >= -38 ? ' In Virgil\'s new poems a farmer hears the incomer say "these are mine; out, you old tenants".' // Eclogues 9.4
          : y >= -41 ? ' All Italy is full of men like him, crowding into Rome with their wives and children to ask what crime they have done.' // Appian, Civil Wars 5.12-13
            : y <= -89 ? ' He is no citizen, only an ally of Rome from a town that has sent its sons to every Roman war; the Italian towns are counting what they have lost to Roman land commissioners, and some are counting their weapons.'
              : y >= -63 ? ' Men stripped of their land under Sulla followed Manlius to Faesulae for Catiline.' : ' Men stripped of their land under Sulla are still waiting for someone to promise it back.'; // Sallust, Catiline 28
      return `A grey-haired man in a patched country cloak has been sitting on your doorstep since dawn: ${name}, from the land by ${town}, where your veterans were settled. ${says} He wants his farm back, or the price of it.${echo}`;
    },
    valid: (s) => ownColony(s) && s.sflags.veteraniColonyKind === 'taken',
    options: [
      {
        label: 'Pay him the price of his farm.',
        labelFn: () => `Pay him the price of his farm (${dn(FARM_PRICE)}).`,
        hint: () => `−${dn(FARM_PRICE)}; Popularity +${FARM_POPULARITY}`,
        blocked: (s) => (s.player.money < FARM_PRICE ? `Not enough money (${dn(FARM_PRICE)})` : null),
        effect: (s) => fx.join('You pay him the price of his farm, and he goes away with it, not happy, but not cursing you', fx.money(s, -FARM_PRICE), fx.popularity(s, FARM_POPULARITY)),
      },
      {
        label: 'Send him away.',
        hint: () => `Popularity ${sgn(IGNORE_POPULARITY)}; ${pct(ACCUSER)} an enemy of yours takes up his case in the courts (a civil suit: damages, no exile)`,
        effect: (s, c) => {
          const sued = chance(s, ACCUSER);
          const out = fx.popularity(s, IGNORE_POPULARITY);
          if (sued && !s.player.trial) {
            const foe = enemyOf(s);
            if (foe) {
              scheduleTrial(s, { charge: 'civil', prosecutorId: foe.id, defendantId: s.playerId, playerRole: 'defendant', strength: SUIT_STRENGTH, claim: `over the farm by ${colonyTown(s)} that your veterans took from ${String(c.name ?? 'an old farmer')}` });
              return fx.join('Your porter shows him out', out, `${shortName(foe)} takes up his case: you will answer a civil suit over the farm ${immuneFromTrial(s) ? 'when you lay down your office' : 'next month'}`);
            }
          }
          return fx.join('Your porter shows him out. He sits on the step until dark, and then he goes', out);
        },
      },
      {
        label: 'Ask for his farm back for him.',
        labelFn: (s) => { const r = ruler(s); return r ? `Petition ${rulerName(s, r)} to give him back his farm.` : 'Ask the consuls to find your veterans other land.'; },
        hint: (s) => {
          const r = ruler(s);
          const win = `he gets his farm back and your veterans other land (Popularity +${PLEA_POPULARITY}, Dignitas +${PLEA_DIGNITAS}, Clients ${sgn(PLEA_CLIENTS)})`;
          return r ? `${pct(veteraniOdds(s, 'plea'))}: ${win}; otherwise ${poss(rulerName(s, r))} opinion of you ${sgn(PLEA_FAIL_OPINION)}` : `Oratory check ${pct(veteraniOdds(s, 'plea'))}: ${win}; otherwise Influence ${sgn(PLEA_FAIL_INFLUENCE)}`;
        },
        effect: (s) => {
          const r = ruler(s), ok = chance(s, veteraniOdds(s, 'plea'));
          if (ok) {
            const god = r?.hist === 'octavian' && s.year >= -38 ? ', as the herdsman in Virgil\'s poem kept his: "a god has made this peace for us"' : ''; // Eclogues 1.6
            return fx.join(`${r ? cap(rulerName(s, r)) : 'The consuls'} ${r ? 'gives' : 'give'} him back his farm, and your veterans are found land elsewhere. He goes home praising your name${god}`, fx.popularity(s, PLEA_POPULARITY), fx.dignitas(s, PLEA_DIGNITAS), fx.clients(s, PLEA_CLIENTS));
          }
          if (r) {
            addOpinion(r, PLEA_FAIL_OPINION, 'you asked for a farm back from his veterans');
            return fx.join(`${cap(rulerName(s, r))} has a hundred such farmers at his door and no patience for one more, and does not thank you for asking`, opinionText(rulerName(s, r), PLEA_FAIL_OPINION));
          }
          return fx.join('The consuls promise to look into it, which is to say no', fx.influence(s, PLEA_FAIL_INFLUENCE));
        },
      },
    ],
  },
};
Object.assign(EVENTS, EV);

/** engine/elections.ts#candidateScore's canvassing part, for the chance a hint shows. */
function canvass(office: string, effort: number): number {
  const crowd = office === 'consul' ? 0.7 : office === 'praetor' ? 0.85 : 1;
  return Math.round(Math.min(18, Math.sqrt(Math.max(0, effort)) * 6) * crowd);
}
/** What patronage of a colony abroad adds to "Your provincial clients" in every election (read only: no state is made). */
function provinceGain(s: GameState, prov: string | undefined): number {
  if (!prov || !PROVINCES[prov] || prov === 'italia' || s.provinces?.[prov]?.patron) return 0;
  const p0 = Object.values(s.provinces ?? {}).filter((x) => x.patron).length;
  return Math.min(PROVINCE_PATRON_CAP, (p0 + 1) * PROVINCE_PATRON) - Math.min(PROVINCE_PATRON_CAP, p0 * PROVINCE_PATRON);
}
