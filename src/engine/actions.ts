import { apOf, MOST_PUSH, noPoints, PUSH } from './puncta';
import { drawnHook as drawn } from './vocatioState';
import { LAST_MUNUS } from './util';
import { stillDone } from './malaTempora';
import { honosMine, honosOf } from './honosState';
import { greet } from './natura';
import { bonded } from './bonds';
import { tooYoung } from './heirAge';
import { CHILD_ACTIONS, CHILD_MAX_AGE, CHILD_MIN_AGE, isWard, TENT_ACTIONS, TOGA_AGE } from './childState';
import { notYours, onThrone } from './whoNow';
import { ageHides } from './gradusState';
import { riteBar } from './riteLaw';
import { boyPrinceps, PUER_ACTIONS } from './puerState';
import { hasLand } from './house';
import { vetoCheck, vetoChance } from './backlashState';
import { orphanBoy } from './solusState';
import { pleaBonus, abroadNote, attend, attendBlocked, callBonus, courseBlocked, nothingToEnrolIn, enrol, feeOf, restFactor } from './education';
import { bearsOn, schoolLine } from './professioState';
import { COURSES, TIER_NAMES } from '../data/schools';
import type { GameState, Person, StatKey } from './types';
import { OFFICES } from '../data/offices';
import { LAST_BILL, LAWS, lawOfAge, repealable } from '../data/laws';
import { eraFactionWords, factionName, imperialNames } from './factionNames';
import { headHere, headOf, remember } from './rivalState';
import { dirtW, holdHouse } from './indicia';
import { notBroughtYet } from './libertusState';
import { chance, clamp, rand, randInt, pick } from './rng';
import { clericHouse } from '../data/contemporaries';
import { applauded, chanted, heckled, lostCase, noteRepeat, ownLine, tookClients, wonCase } from './casusState';
import { rung } from './cotidieState';
import {
  addOpinion, addRelation, withCause, yearLabel, age, debtorSenators, fmtMoney, lawEnacted, log, player, rankOf, shortName, stat, STAT_NAMES, propertyValue, estateValue, strippedOf, gentes, vary, yearsBetween, wearsPurple, isPrinceps, onTheMarch } from './util';
import { forget } from './memo';
import { houseManInRome, inRomeNow, stateEnemy } from './presence';
import { monthsFor, PROPERTY_TYPES, propertyWords } from '../data/world';
import { pollMonth, pollYear } from './romanYear';
import { noteFollowed } from './followingState';
import { patronGrowth } from './faithState';
import { decisionGrowth } from './decisionState';
import { tell, type Line } from './told';
import { sideLine } from './magnusState';
import { AT_HIS_SIDE } from '../data/toldTexts';
import { armsBar, readBar, rostraBar } from './oldAgeState';
import * as fx from './effects';
import { MASTERS } from './masters';
import { studentSeaLine } from './praedones';
import { captiveBar, exileBar, inExileCamp } from './exsiliumState';
import { eligibility, senateChooses } from './elections';
import { emperorNames, neededWhy } from './historyLock';
import { chargeFor, doubleJeopardy, estimateConviction, evidenceAgainst, informerCount, prosecutionTargets, scheduleTrial } from './courts';
import { battleOdds, drillLegions, extort, governJustly } from './military';
import { beginBattle } from './battle';
import { tribuneDuty } from './tribunate';
import { HITCH_CHANCE, maybeHitch } from './games';
import { auditBailiff } from './householdState';
import { kinWarning, salonShut } from './iraState';
import { courtFoe, fiveDoors } from './visitState';
import { lawAvailable, makeLawMotion, openDebate } from './senate';
import { CALLINGS, VENTURES } from '../data/trades';
import { callingBlocked, contractorDiscount, financeVenture, practiseBlocked, practiseCalling, takeCalling, ventureAvailable, ventureBlocked, routeNote, ventureOdds, ventureReturn } from './commerce';
import { onTrip } from './mercatorState';
import { ON_MAP } from '../data/conquest/theatres';

export type ActionCategory = 'self' | 'trade' | 'social' | 'politics' | 'law' | 'command' | 'office' | 'camp' | 'religion' | 'boyhood';

export interface ActionArgSpec {
  kind: 'person' | 'family' | 'law' | 'amount' | 'stat' | 'route';
  label: string;
  options: (s: GameState) => { value: string; label: string; detail?: string; disabled?: string }[];
  /** how many stand in the list at first; the rest are behind one line */
  lead?: number;
}

export interface ActionDef {
  id: string;
  name: string;
  category: ActionCategory;
  desc: string;
  /** the name and the words of an action that is another thing away from Rome (read by actionName and actionDesc) */
  nameNow?: (s: GameState) => string;
  descNow?: (s: GameState) => string;
  /** Money cost shown on the button (may depend on state) */
  cost?: (s: GameState) => number;
  /** returns null if allowed, else a reason */
  blocked?: (s: GameState) => string | null;
  /** probability of success to display (optional) */
  odds?: (s: GameState, arg?: string) => number | undefined;
  arg?: ActionArgSpec;
  /** hidden entirely unless this holds */
  visible?: (s: GameState) => boolean;
  run: (s: GameState, arg?: string) => string;
  ap?: number;
  /** what success (and failure) gives, shown with the odds */
  gain?: (s: GameState) => string;
}

export const actionName = (s: GameState, a: ActionDef): string => a.nameNow?.(s) ?? a.name;
export const actionDesc = (s: GameState, a: ActionDef): string => a.descNow?.(s) ?? a.desc;
/** In camp, at the head of an army, abroad or in exile there is no country house to go to: rest is rest where he is. */
const farFromHome = (s: GameState): boolean => !s.player.inRome || !!s.player.soldier || !!player(s).exiled;

export function growthChance(s: GameState, k: StatKey): number {
  const v = player(s).stats[k];
  const pc = player(s);
  let p = 0.66 - v * 0.045;
  if (pc.traits.includes('diligent')) p += 0.08;
  if (pc.traits.includes('lazy')) p -= 0.08;
  p += patronGrowth(s, k) + decisionGrowth(s, k);
  if (age(s, pc) > 50) p -= 0.15;
  // diminishing returns for studying the same thing every month
  const last = s.player.lastStudy[k];
  if (last !== undefined && s.stats.monthsPlayed - last < 2) p -= 0.15;
  return clamp(p + fx.pushed(), 0.05, 0.9);
}

/** A master has nothing left to learn by practice: skill 15 or more, and the odds of growth at their floor. */
export const mastered = (s: GameState, k: StatKey, p = growthChance(s, k)): boolean => stat(player(s), k) >= 15 && p <= 0.05;
/** The odds shown for a month of practice: none for a master, whom it can teach nothing. */
export const studyOdds = (s: GameState, k: StatKey): number | undefined => { const p = growthChance(s, k); return mastered(s, k, p) ? undefined : p; };
/** What the odds are for, where the work gives something besides; a master is told that only the rest is left. */
const forPoint = (s: GameState, k: StatKey, what: string): string => (mastered(s, k) ? `You are a master: it can teach you nothing more (${STAT_NAMES[k]} ${stat(player(s), k)}).` : what);
/** What a won case pays, said as the law of the year has it: gifts were forbidden to an advocate from 204 BC, and small
 *  presents came all the same; Claudius allowed a fee in AD 47 (Tacitus, Annals 11.5-7; engine/honorarium.ts has the
 *  large purses that can be charged against you). */
const thanksFor = (s: GameState): string => (s.year < -204 ? 'a grateful gift of' : s.year < 47 ? 'small presents, too small for the Cincian law to notice, worth' : 'a lawful fee of');
const feeWord = (s: GameState): string => (s.year < -204 ? 'a gift' : s.year < 47 ? 'small presents' : 'a fee');
/** A case pleaded for another man: his voice, and what he has studied (R897). */
export const pleaOdds = (s: GameState): number => clamp(fx.checkChance(s, 'oratory', 8) + pleaBonus(s), 0.05, 0.95);
/** The courts take more name than they give when he loses as often as he wins. */
export const courtsCost = (s: GameState): boolean => pleaOdds(s) <= ((s.flags[`pleas${s.year}`] ?? 0) < 3 ? 0.5 : 0.75);

/** For `blocked`: training that could teach a master nothing is closed, so it cannot waste his actions. */
export const masteredBlock = (s: GameState, k: StatKey): string | null =>
  (mastered(s, k) ? `You are a master (${STAT_NAMES[k]} ${stat(player(s), k)}): training has nothing left to teach you.` : null);

/** The same number of lines as STUDY_FAILS.stewardship, for a man with no land: the dice fall as they did. */
const NO_LAND_FAILS = ['You count it, and count it again, and it is still what it was.', 'An old corn dealer explains to you how one buys before the harvest. You have nothing to buy with.', 'A month of small sums, and none the wiser.', 'The man at the money table has an answer for every question, and none of them adds up.', 'You keep a list of what you spend. It turns out that you spend it on lamp oil, for writing the list.'];
/** Where the tent is played (R725) a skill fills by parts: the odds are the part of the next point, so that it comes as fast as by the dice. */
export function learnPart(s: GameState, k: StatKey, by: number): string {
  const l = s.player.soldier!.tent!.learn, n = (l[k] ?? 0) + by;
  if (n >= 1) { l[k] = n - 1; return fx.improve(s, k); }
  l[k] = n; return `${STAT_NAMES[k]} ${Math.round(n * 100)}% of the way to ${stat(player(s), k) + 1}`;
}
export function study(s: GameState, k: StatKey, flavour: [string, string], fails?: string[]): string {
  const p = growthChance(s, k);
  s.player.lastStudy[k] = s.stats.monthsPlayed;
  // a master has nothing left to learn here: say so, instead of failing him month after month
  if (mastered(s, k, p)) { const said = pick(s, MASTERY[k]); return tooYoung(s) ? `${BOY_MASTERY[k][s.stats.monthsPlayed % BOY_MASTERY[k].length]} (There is no more to be learned from it at your age.)` : `${said} (You are a master: training has nothing left to teach you.)`; }
  if (s.player.soldier?.tent) return `${learnPart(s, k, p)}.`;
  if (rand(s) < p) return `${flavour[0]} ${fx.improve(s, k)}.`;
  const poor = k === 'stewardship' && !fails && !hasLand(s) && !onThrone(s) ? NO_LAND_FAILS : undefined; // no bailiff, no vineyard (R545e)
  const far = k === 'stewardship' && !s.player.inRome ? STUDY_FAILS[k].filter((t) => !/bailiff/.test(t)) : undefined; // the bailiff is in Italy
  return `${pick(s, [flavour[1], ...(fails ?? poor ?? far ?? STUDY_FAILS[k])]).replace(/\.$/, '')} (no improvement this time)`;
}

/** And a boy who has got so far before his toga: nobody gathers to hear him, and he has no informants (R701b). */
const BOY_MASTERY: Record<StatKey, string[]> = {
  oratory: ['You say the whole of it without the tablet, and your teacher forgets to correct you.', 'You say it backwards, for a bet, and it is still rather moving.', 'A man who had only come about the drains stays to the end of it.'],
  martial: ['You beat the boys who are two years older, and they stop asking you to play.', 'You are told to go easy on the big ones.', 'They come at you in twos now, and then in threes.'],
  intrigue: ['You know what everybody in the kitchen thinks of everybody else.', 'Two people tell you the same secret in one day, and each of them says that you are the only one.', 'They have begun to send you out of the room before they say it.'],
  stewardship: ['You find a mistake in the steward\'s sum. He gives you a fig, and asks you not to do it again.', 'You have the answer while the others are looking for the tablet.', 'Somebody asks you what it will come to. You had worked it out already, in case they did.'],
  learning: ['You correct your teacher\'s Greek, gently.', 'You have read it. You have read the other one as well.', 'You find the place before he has finished asking for it.'],
};
/** What a master does with a month of practice. */
const MASTERY: Record<StatKey, string[]> = {
  oratory: ['The young men gather to hear you declaim, and take notes.', 'You speak for an hour without a note, and nobody looks away.'],
  martial: ['You spar with three men at once, and the centurions bring recruits to watch.', 'You teach the others; there is no one left here to teach you.', 'You put the drill-master on his back, politely.'],
  intrigue: ['You already know everything they tell you, and some of what they do not.', 'Your informants have started informing on each other to you.'],
  stewardship: ['You find the error in the accounts before the clerk has finished reading them.', 'Your freedmen bring you their own ledgers to check.'],
  learning: ['You correct your tutor\'s Greek, gently.', 'You write a commentary that the Greeks borrow.'],
};

/** Other ways a month of study can come to nothing, so the same line does not end every failure. */
const STUDY_FAILS: Record<StatKey, string[]> = {
  oratory: ['You lose your thread halfway through the peroration, twice.', 'Your voice gives out by the third hour.', 'The rhetor says you sound like a man selling fish.', 'You practise with pebbles in your mouth, like Demosthenes, and nearly choke.', 'You shrug as you speak. The rhetor hangs a sword over your shoulder, as Demosthenes did, and you spend the month flinching.', 'A sore throat: the doctor prescribes silence and leeks.', 'You begin the proof before the narration, and the rhetor makes you deliver the whole speech again, in order, nine times.', 'You declaim to an empty courtyard; only the cook applauds, which is worse.'],
  martial: ['A wrenched shoulder keeps you off the Campus for half the month.', 'Rain turns the Campus to mud; you mostly fall in it.', 'Your sparring partner is better than you and enjoys showing it.', 'You throw the javelin well enough; you cannot hit anything with it.', 'Your horse refuses the ditch, and you go over his head and into it.'],
  intrigue: ['Your informant sells the same rumours to three other men.', 'Everyone at the dinner is more careful than you hoped.', 'You learn a great deal that turns out to be false.', 'The freedman you paid for news was paid more by the other side.', 'You lose the thread of who owes whom, and the dinner moves on without you.'],
  stewardship: ['The accounts do not balance and you cannot see why.', 'Your bailiff explains the olive harvest; you understand half of it.', 'A month of ledgers leaves you none the wiser.', 'Your steward has an answer for every question, and none of them adds up.', 'You walk the rows with a bailiff and come back knowing the names of the slaves, not the yield.'],
  learning: ['The Greek is harder than you remembered.', 'You fall asleep over Plato, again.', 'Your tutor and you quarrel about Epicurus and get nowhere.', 'The copyist has left half a book out, and you notice too late.', 'You read the same page of Thucydides five times and cannot say what it said.'],
};

/** Where a month at arms is spent, and what can spoil it: the Campus Martius in Rome; the drill-field of the camp for a
 *  man serving abroad (a command, a staff, the ranks, an imperial post); wherever he can for an exile. */
export function armsGround(s: GameState): { flavour: [string, string]; fails?: string[] } {
  if (s.player.inRome && !player(s).exiled) return { flavour: ['On the Campus Martius you ride, run and swim the Tiber in armour: you are harder and quicker than last month.', 'A sprained wrist slows your progress.'] };
  if (inExileCamp(s) || (!player(s).exiled && (s.player.command || s.player.staffPost || s.player.aide || s.player.soldier || s.player.post))) return {
    flavour: ['You drill with the legionaries on the parade ground outside the camp: you are harder and quicker than last month.', 'A sprained wrist slows your progress.'],
    fails: ['A wrenched shoulder keeps you off the drill-field for half the month.', 'Rain turns the parade ground to mud; you mostly fall in it.', 'The centurion who spars with you is better than you and enjoys showing it.'],
  };
  return {
    flavour: ['Far from home you train where you can, with sword and javelin in the mornings and a hard ride before dark: you are harder and quicker than last month.', 'A sprained wrist slows your progress.'],
    fails: ['A wrenched shoulder keeps you from the sword for half the month.', 'It rains for a fortnight; you mostly lift stones in the portico.', 'The only man who will spar with you is better than you and enjoys showing it.'],
  };
}

/** the age a bill is judged by: a civil war fought under the emperors is not the Republic come back (as senate.ts lawAvailable has it) */
const lawEra = (s: GameState) => (imperialNames(s) ? 'principate' : s.era);
/** From Diocletian the House passes no laws: the emperor's letters are the law (R613). */
const housePasses = (s: GameState) => !imperialNames(s) || s.year <= LAST_BILL;

/** At home in Rome to a caller: not away, not an outlaw, and not Caesar, who has his own morning (court.ts). */
const canCallOn = (s: GameState, p: Person): boolean => inRomeNow(s, p) && !stateEnemy(s, p) && p.id !== s.princepsId;

export const notInRome = (s: GameState): string | null => {
  if (player(s).exiled) return exileBar(s);
  if (!s.player.inRome) return 'You are away from Rome.';
  return null;
};

function debtorsAfter(book: number): number {
  return book <= 0 ? 0 : Math.min(90, Math.floor(Math.sqrt(book / 20_000) * 4));
}

export type Style = 'frugal' | 'fitting' | 'splendid';
/** The household's monthly cost by rank (boy or pleb → princeps). */
export const STYLE_BASE = [25, 250, 700, 1100, 1800, 2400, 3000, 6000];
/** Household cost for a style (engine/fortune.ts): frugal is cheap and fixed; fitting and splendid grow with what you have. */
export function styleCost(s: GameState, st: Style = s.player.style ?? 'fitting'): number {
  const r = rankOf(s, player(s));
  const base = STYLE_BASE[r];
  const cash = Math.max(0, s.player.money);
  const c = st === 'frugal' ? base * 0.6 : st === 'splendid' ? base * 1.8 + cash * 0.005 : base + (r >= 1 ? cash * 0.002 : 0);
  return Math.round(c * (lawEnacted(s, 'lex_sumptuaria') ? 0.9 : 1));
}

export function upkeepPerMonth(s: GameState): number {
  // a boy with nobody has no house to keep: he is fed where he is, or he is not (engine/solusState.ts, R875)
  if (orphanBoy(s)) return 0;
  // a boy whose father left no land: the shop, or whatever his people live by, pays for bread and rent, and his few coins are for school (R878: it all came out of
  // the 600 denarii before, and every such boy was some 3,000 in debt at his toga, whatever he did)
  if (isWard(s) && !s.player.properties.length) return 0;
  // in the ranks, the army feeds you (and docks it from your pay)
  if (s.player.soldier) return 4;
  if (s.player.aide && s.flags.solus && s.player.generation === 1) return 0; // he eats what the general eats, and has no house (R876)
  // The great live greatly: a rich senator is expected to keep a lavish household (engine/fortune.ts styles).
  return styleCost(s);
}

export function banquetCost(s: GameState): number {
  return 300 + rankOf(s, player(s)) * 500;
}

export function gamesCost(level: number): number {
  return [15_000, 50_000, 150_000][level];
}

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

/** The first thief is easy to find; once you have hanged a few, the rest have hidden their tracks. */
const auditOdds = (s: GameState) => 0.35 / (1 + (s.flags.auditYear === s.year ? s.flags.auditFinds ?? 0 : 0));
const TREASURY_FAILS = ['The scribes of the treasury have lost the key to the chest of receipts, again.', 'Every account balances to the as, which in the aerarium is itself suspicious.', 'You spend a week on the contracts for the Via Aurelia and find nothing but bad Latin.', 'The old freedman who really runs the treasury is ill, and nobody else can find anything.'];

/** Called after the player lays a bill before the House (a hostile colleague may answer it: engine/collega.ts). */
export const proposeHooks: ((s: GameState) => void)[] = [];

/** What the Forum does when a tribune denounces the few. */
const ROUSED: Line[] = [
  'The crowd roars against the "few".',
  [-110, 9999, 'You name three men and their fishponds. The Forum laughs, and it is not a kind laugh.'],
  [-9999, -111, 'You name three men, and how many of the people\'s acres each of them has under the plough. The Forum laughs, and it is not a kind laugh.'],
  'They carry you home on their shoulders, by the longest way.',
  'You ask who has eaten meat this month. Nobody answers, and then everybody does.',
  [-150, 9999, 'A senator\'s litter turns back at the corner of the Forum when they hear you.'],
  [-9999, -151, 'A senator on his way down to the Forum hears you, and goes home by another street.'],
  'You hold up a loaf and tell them what it cost. They know. They shout it back at you.',
  'An old soldier is lifted up beside you, and says it better than you did.',
  'By evening your words are on the walls of the Subura, spelled four ways.',
];

/** Whom a young man might follow: the one he follows already, the best speaker, the one who likes him best, the greatest name,
 *  and one of the other party. These five lead the list; the rest come after, the best speakers first. */
function fiveMasters(s: GameState, men: Person[]): Person[] {
  const out: Person[] = [], n = MASTERS.followed(s);
  const add = (p?: Person) => { if (p && !out.includes(p)) out.push(p); };
  const by = (f: (p: Person) => number) => [...men].sort((a, b) => f(b) - f(a)).find((p) => !out.includes(p));
  add(men.filter((p) => n[p.id]).sort((a, b) => n[b.id] - n[a.id])[0]);
  add(men.find((p) => p.id === s.sflags.tiroPatron));
  add(by((p) => stat(p, 'oratory'))); add(by((p) => p.opinion)); add(by((p) => p.dignitas));
  add(men.find((p) => !out.some((o) => o.faction === p.faction) && !out.includes(p)));
  while (out.length < Math.min(5, men.length)) add(by((p) => stat(p, 'oratory')));
  return [...out.slice(0, 5), ...men.filter((p) => !out.slice(0, 5).includes(p)).sort((a, b) => stat(b, 'oratory') - stat(a, 'oratory'))];
}
export const ACTIONS: ActionDef[] = [
  // ——— Self ———
  {
    id: 'study_rhetoric', name: 'Study Rhetoric', category: 'self', desc: 'Hire a Greek rhetor and declaim until your throat is raw.',
    cost: (s) => 60 + rankOf(s, player(s)) * 40, odds: (s) => studyOdds(s, 'oratory'),
    // the Senate's expulsions never lasted: the rhetors drift back within a couple of years
    blocked: (s) => (s.flags.lastExpulsion !== undefined && s.year - s.flags.lastExpulsion < 2 && s.player.inRome ? 'The Senate has expelled the Greek rhetoricians; they will drift back within a year or two.' : masteredBlock(s, 'oratory')),
    run: (s) => {
      fx.money(s, -(60 + rankOf(s, player(s)) * 40));
      const strain = fx.stress(s, 3);
      return fx.join(study(s, 'oratory', ['Your periods grow rounder, your gestures surer.', 'You hear your own voice crack at the end of a sentence.']), strain);
    },
  },
  {
    // the Campus Martius at home; abroad, the drill-field of the camp, or wherever an exile can find a sparring partner.
    // Like any study it may be taken more than once a month (a standing focus does), at falling odds (growthChance).
    id: 'train_arms', name: 'Train at Arms', category: 'self', desc: 'Sword, javelin, horse, and a river swum in full kit.',
    odds: (s) => studyOdds(s, 'martial'), blocked: (s) => armsBar(s) ?? masteredBlock(s, 'martial'),
    run: (s) => {
      const hp = fx.health(s, 1), strain = fx.stress(s, 1);
      const g = armsGround(s);
      return fx.join(study(s, 'martial', g.flavour, g.fails), player(s).health >= 100 ? '' : hp, strain);
    },
  },
  {
    id: 'study_philosophy', name: 'Read Philosophy', category: 'self', desc: 'Plato, Panaetius, Epicurus. Calms the mind and sharpens it.',
    cost: () => 40, odds: (s) => studyOdds(s, 'learning'), blocked: readBar,
    gain: (s) => `Stress −4. ${forPoint(s, 'learning', 'The odds are for a point of learning.')}`,
    run: (s) => {
      fx.money(s, -40);
      const calm = fx.stress(s, -4);
      let out = study(s, 'learning', ['A new idea takes root.', 'The Greek is hard going this month.']);
      const pc = player(s);
      if (stat(pc, 'learning') >= 9 && !pc.traits.includes('stoic') && !pc.traits.includes('epicurean') && chance(s, 0.12)) {
        out += ' ' + fx.addTrait(s, chance(s, 0.6) ? 'stoic' : 'epicurean') + '.';
      }
      return fx.join(out, calm);
    },
  },
  {
    id: 'manage_estates', name: 'Manage Your Affairs', category: 'self', desc: 'Go over the accounts, repair what you own, chase debtors.',
    gain: (s) => `Repairs every property (condition +12) and squeezes out about ${Math.round((0.1 + stat(player(s), 'stewardship') / 60) * 100)}% of their monthly income again. ${forPoint(s, 'stewardship', 'The odds are for a point of stewardship.')}`,
    odds: (s) => studyOdds(s, 'stewardship'),
    run: (s) => {
      let bonus = 0;
      for (const pr of s.player.properties) {
        pr.condition = clamp(pr.condition + 12, 0, 100);
        bonus += PROPERTY_TYPES[pr.type].income * (0.1 + stat(player(s), 'stewardship') / 60);
      }
      bonus = Math.round(bonus);
      auditBailiff(s);
      const g = study(s, 'stewardship', ['You find savings everywhere.', 'The ledgers defeat you.']);
      const n = s.player.properties.length;
      return `${/[.!?]\)?$/.test(g) ? g : `${g}.`} ${bonus > 0 ? fx.money(s, bonus) + ' from tighter management. ' : ''}${n ? `${n} ${n === 1 ? 'property' : 'properties'} repaired (condition +12).` : onThrone(s) ? 'The palace is mended by other people.' : 'There is no roof of your own to mend.'}`;
    },
  },
  {
    id: 'enrol_course', name: 'Enrol in a Course', category: 'self', desc: 'The ladder of learning: letters, grammar, rhetoric, and then the law, philosophy in Athens, the masters of Rhodes, the art of war, agronomy, medicine or sacred law.',
    blocked: (s) => (s.player.soldier ? 'You are serving in the ranks.' : nothingToEnrolIn(s)),
    arg: {
      kind: 'route', label: 'Which course?',
      options: (s) => Object.values(COURSES).filter((c) => !(s.player.diplomas ?? []).includes(c.id)).map((c) => ({
        value: c.id,
        label: `${c.name} (${c.latin}) — ${TIER_NAMES[c.tier]}, ${c.months} months ${feeOf(s, c) ? `at ${fmtMoney(c.fee)}/mo` : 'that cost you nothing'}${c.abroad ? `, in ${c.abroad}` : ''}`,
        detail: `${s.player.schooling && s.player.schooling.course !== c.id ? `You would give up ${COURSES[s.player.schooling.course].name} (${s.player.schooling.months} of ${COURSES[s.player.schooling.course].months} months done). ` : ''}${c.desc} Gains: ${Object.entries(c.gains).map(([k, n]) => `${STAT_NAMES[k as StatKey]} +${n}`).join(', ')}${c.trait ? `, ${c.trait}` : ''}. ${c.perk}${bearsOn(s, c.id)}${c.abroad ? ` ${abroadNote(c)}${studentSeaLine(s, c.abroad)}` : ''}`,
        disabled: courseBlocked(s, c.id) ?? undefined,
      })),
    },
    run: (s, id) => enrol(s, id!),
  },
  {
    id: 'attend_course', name: 'Attend Your Studies', category: 'self', desc: 'A month at your course. Finish it and you keep what it teaches for good.',
    visible: (s) => !!s.player.schooling,
    cost: (s) => (s.player.schooling ? feeOf(s, COURSES[s.player.schooling.course]) : 0),
    blocked: attendBlocked,
    run: (s) => attend(s),
  },
  {
    id: 'take_calling', name: 'Take Up a Calling', category: 'trade', desc: 'A trade or profession to practise month by month: the courts, the law, the Treasury\'s books, a school, a ship, a bank, the state\'s contracts. Study opens others, a physician\'s, an architect\'s, a philosopher\'s and a writer\'s, and what you have studied adds to the pay of them all.',
    blocked: (s) => (isPrinceps(s) ? 'You are Princeps: Caesar follows no trade.' : player(s).exiled ? exileBar(s) : s.player.soldier ? 'You are serving in the ranks.' : null),
    arg: {
      kind: 'route', label: 'Which calling?',
      options: (s) => {
        const opts = Object.values(CALLINGS).map((c) => ({
          value: c.id,
          label: `${c.name} (${c.latin}) — ${c.pay[4] ? `${fmtMoney(c.pay[0] || c.pay[1])}–${fmtMoney(c.pay[4])}/mo` : '+5% per rank on rural land'}${c.capital ? `; set-up ${fmtMoney(c.capital)} denarii` : ''}`,
          detail: `${rung(s, 'calling', c).desc} ${c.perk}${c.senatorial ? '' : ' Not for senators.'}${schoolLine(s, c.id)}`,
          disabled: callingBlocked(s, c.id) ?? undefined,
        }));
        if (s.player.calling) opts.push({ value: 'none', label: `Give up your calling (${CALLINGS[s.player.calling.id].name})`, detail: 'Experience is lost, and the places that came with it.', disabled: undefined });
        return opts;
      },
    },
    run: (s, id) => takeCalling(s, id!),
  },
  {
    id: 'practise_calling', name: 'Work at Your Calling', category: 'trade', desc: 'A month given wholly to your trade or profession: four times the usual experience, and extra pay.',
    visible: (s) => !!s.player.calling,
    blocked: practiseBlocked,
    run: (s) => { const t = practiseCalling(s); WORK.case?.(s); return t; },
  },
  {
    id: 'finance_venture', name: 'Finance a Venture', category: 'trade', desc: 'Stake money on a cargo or a contract and wait for it to come home. Ships do not sail in winter.',
    arg: {
      kind: 'route', label: 'Which venture?',
      options: (s) => Object.values(VENTURES).filter((v) => ventureAvailable(s, v.id)).map((v) => ({
        value: v.id,
        label: `${v.name} — stake ${fmtMoney(v.stake)} denarii, ${v.months} months, ${Math.round(ventureOdds(s, v.id) * 100)}% to return ~${fmtMoney(ventureReturn(s, v.id, v.stake))} denarii`,
        detail: routeNote(s, v.id) ? `${v.desc} (${routeNote(s, v.id)})` : v.desc,
        disabled: ventureBlocked(s, v.id) ?? undefined,
      })),
    },
    run: (s, id) => financeVenture(s, id!),
  },
  {
    id: 'cultivate_informants', name: 'Cultivate Informants', category: 'self', desc: 'Slaves, barbers and bath attendants hear everything. Pay them to tell you.',
    cost: () => 150, odds: (s) => studyOdds(s, 'intrigue'),
    gain: (s) => `Influence +1. ${forPoint(s, 'intrigue', 'The odds are for a point of intrigue.')}`,
    run: (s) => {
      fx.money(s, -150);
      const g = study(s, 'intrigue', ['Your web of whispers grows.', 'Your informants bring only gossip.']);
      return `${fx.join(g, fx.influence(s, 1))}.`;
    },
  },
  {
    id: 'rest', name: 'Retire to the Country', category: 'self', desc: 'Leave the city’s noise for a few weeks. Reduces stress and restores health.',
    nameNow: (s) => (farFromHome(s) ? 'Take Some Rest' : 'Retire to the Country'),
    descNow: (s) => (farFromHome(s) ? 'A few weeks of plain food and early nights, and no more work than you must do. Reduces stress and restores health.' : 'Leave the city’s noise for a few weeks. Reduces stress and restores health.'),
    run: (s) => {
      const away = farFromHome(s);
      const villa = !away && s.player.properties.some((p) => p.type === 'villa');
      const r = restFactor(s);
      return `${villa ? 'Your seaside villa works its magic.' : away ? 'You do what must be done and no more, and sleep.' : 'Fresh air and simple food.'}${r > 1 ? ' You have learned, in the Garden, how to rest.' : ''} ${fx.stress(s, (villa ? -30 : -18) * r)}, ${fx.health(s, villa ? 6 : 3)}.`;
    },
  },
  {
    id: 'tirocinium', name: 'Follow a Great Man', category: 'social', desc: 'The tirocinium fori: attach yourself to an eminent senator, carry his documents, watch him in the Forum and the courts.',
    visible: (s) => age(s, player(s)) < 24 && !player(s).senator,
    blocked: (s) => notInRome(s) ?? (s.flags.followAt === s.year * 12 + s.month ? 'You have carried a great man’s papers this month already.' : null),
    arg: {
      kind: 'person', label: 'Whose shadow will you be?', lead: 5,
      options: (s) => fiveMasters(s, Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.senator && !p.exiled && !s.families[p.familyId].isPlayer && !wearsPurple(s, p) && canCallOn(s, p) && p.offices.some((o) => o.office === 'consul' || o.office === 'praetor'))
        .sort((a, b) => b.dignitas - a.dignitas).slice(0, 25)) // a few men who differ, told by what they are like and not by a table
        .map((p, i, l) => { const m = i < 5 ? MASTERS.seen(s, l.slice(0, 5))[i] : '', lc = tiroLearnChance(s, p); return { value: p.id, label: shortName(p), detail: `${m ? `${m}. ` : ''}${factionName(s, p.faction)}; ${p.opinion >= 25 ? 'he likes you' : p.opinion <= -10 ? 'he does not care for you' : 'he hardly knows you'}; ${lc ? `${Math.round(lc * 100)}% a month to learn oratory from him` : 'he speaks no better than you'}` }; }),
    },
    gain: () => 'His opinion +4 to +8, his house +3 and your standing with his faction +2 (until he thinks the world of you, at 60); dignitas +1 and influence +1 for the first four months a year; a chance to learn oratory if he speaks better than you (shown by each name).',
    run: (s, pid) => {
      const m = s.people[pid!];
      // a great man's favour grows only so far, and the Forum notices a shadow only a few times a year
      const warm = m.opinion < 60;
      const key = `tiro${s.year}`;
      const seen = (s.flags[key] = (s.flags[key] ?? 0) + 1) <= 4;
      if (warm) { addOpinion(m, randInt(s, 4, 8)); addRelation(s, m.familyId, 3); s.player.standing[m.faction] = clamp(s.player.standing[m.faction] + 2, -100, 100); }
      const lc = tiroLearnChance(s, m);
      s.flags.followAt = s.year * 12 + s.month;
      noteFollowed(s, m.id); // whose heels: the offer of a patron names him first (engine/tiroPatronus.ts)
      const learn = lc > 0 && rand(s) < lc;
      const gains = seen ? ` ${fx.dignitas(s, 1)}, ${fx.influence(s, 1)}.` : ' The Forum has seen you at his heels all year: no more dignitas or influence from it this year.';
      return `You spend the month at ${shortName(m)}'s side. ${sideLine(s, m) || tell(s, 'atSide', AT_HIS_SIDE)}${warm ? '' : ' He already counts you as his own: his favour can grow no further this way.'}${learn ? ' Watching him speak teaches you more than any rhetor. ' + fx.improve(s, 'oratory') + '.' : ''}${gains}`;
    },
  },
  {
    // the whole of it is in engine/tabernaculum.ts, which fills this in; it keeps its place in the list here (R876)
    id: 'contubernium', name: 'Join a General\u2019s Staff', category: 'social', desc: '', visible: () => false, run: () => '',
  },
  // ——— Social ———
  {
    id: 'spouse_salon', name: 'Your Wife’s Salon', category: 'social',
    desc: 'Roman matrons ran politics from their dining rooms. Your wife gathers the wives and mothers of senators — and hears everything.',
    visible: (s) => { const sp = player(s).spouseId ? s.people[player(s).spouseId!] : undefined; return !!sp && sp.alive; },
    blocked: (s) => notInRome(s) ?? (salonShut(s) ? 'She has a headache. She has had it since you laid a charge against one of hers.' : s.flags.salonMonth === s.stats.monthsPlayed ? 'She hosts once a month.' : null),
    gain: (s) => { const sp = s.people[player(s).spouseId ?? '']; return sp ? `Influence +${salonInfluence(sp)}, her opinion +2; ${Math.round(salonSecretChance(sp) * 100)}% she overhears a secret.` : ''; },
    run: (s) => {
      const sp = s.people[player(s).spouseId!];
      s.flags.salonMonth = s.stats.monthsPlayed;
      const inf = salonInfluence(sp);
      const lines = [`${shortName(sp)} hosts the wives of the great. ${fx.influence(s, inf)}`];
      if (rand(s) < salonSecretChance(sp)) {
        if (s.sflags.nemesis && dirtW(s, headHere(s, s.sflags.nemesis) ?? headOf(s, s.families[s.sflags.nemesis])) < 3) {
          holdHouse(s, s.sflags.nemesis);
          lines.push(`Over the honey cakes she learns where the ${gentes(s.families[s.sflags.nemesis].nomen)} hide their money. You now have evidence against them.`);
        } else {
          const f = (['optimates', 'moderates', 'populares'] as const)[randInt(s, 0, 2)];
          lines.push(`She learns which way the ${f} will vote before they know themselves. ${fx.standing(s, f, 3)}`);
        }
      }
      addOpinion(sp, 2);
      return lines.join(' ');
    },
  },
  {
    id: 'banquet', name: 'Host a Banquet', category: 'social', desc: 'Dine with the great and good. Gains influence and the goodwill of one house.',
    cost: (s) => banquetCost(s),
    blocked: notInRome,
    arg: {
      kind: 'family', label: 'Guest of honour from which house?',
      options: (s) => Object.values(s.families).filter((f) => !f.isPlayer && !clericHouse(f)).sort((a, b) => b.prestige - a.prestige).map((f) => ({ value: f.id, label: `${f.nomen} ${f.cognomen ?? ''}`, detail: `Relation ${f.relation}`, disabled: houseManInRome(s, f.id) ? undefined : 'No man of the house is in Rome this month' })),
    },
    run: (s, fid) => {
      const c = banquetCost(s);
      const paid = fx.money(s, -c);
      const r = rankOf(s, player(s));
      const fam = fid ? s.families[fid] : undefined;
      let rel = '';
      if (fam) {
        const d = randInt(s, 5, 10) + (player(s).traits.includes('generous') ? 3 : 0);
        addRelation(s, fam.id, d);
        const head = fam.headId ? s.people[fam.headId] : undefined;
        if (head) addOpinion(head, d);
        rel = ` The ${gentes(fam.nomen)} are charmed (+${d} relation).`;
      }
      const menu = ownLine(s, 'menu') ?? vary(s, ['Dormice in honey, Falernian wine, a poet reciting.', 'Oysters from the Lucrine lake, a boar carved at the table, and a lyre-player nobody listens to.', 'Peacock, cheap wine in good jars, and a quarrel about Greek philosophy that ends in laughter.', 'A simple country dinner, as the old Romans ate it; your guests say it is charming and eat everything.', 'Fish sauce from Spain, sow\'s udder stuffed with sea urchins, and dancers from Gades.', 'A dinner in the garden under the vines, with the best talk in Rome and the worst cook.'], s.stats.monthsPlayed);
      return `${menu} ${fx.join(paid, fx.influence(s, 3 + r), fx.stress(s, -4)).replace(/([^.!?])$/, rel ? '$1.' : '$1')}${rel}`;
    },
  },
  {
    id: 'befriend', name: 'Pay a Call', category: 'social', desc: 'Visit an important man at home. Improves his opinion of you and his family’s.',
    gain: (s) => { const b = Math.round(stat(player(s), 'oratory') / 4) + callBonus(s); return `His opinion +${4 + b} to +${12 + b}; his house half as much.`; },
    blocked: notInRome,
    arg: {
      kind: 'person', label: 'Whom will you visit?',
      lead: 5,
      options: (s) => fiveDoors(s, Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && !p.exiled && !s.families[p.familyId].isPlayer && age(s, p) >= 18 && canCallOn(s, p) && (p.senator || s.families[p.familyId].headId === p.id))
        .sort((a, b) => b.dignitas - a.dignitas).slice(0, 40))
        .map(({ p, line }) => ({ value: p.id, label: shortName(p), disabled: courtFoe(s, p) ?? (p.opinion >= 100 ? 'He thinks as well of you as a man can: another call would gain you nothing.' : undefined), detail: `${line ? `${line} ` : ''}${OFFICES[p.currentOffice ?? '']?.name ?? (p.senator ? 'Senator' : 'Head of house')} · age ${age(s, p)} · opinion ${p.opinion}` })),
    },
    run: (s, pid) => {
      const p = s.people[pid!], shut = courtFoe(s, p);
      if (shut) return shut;
      const d = randInt(s, 4, 12) + Math.round(stat(player(s), 'oratory') / 4) + callBonus(s);
      const before = p.opinion;
      addOpinion(p, d);
      addRelation(s, p.familyId, Math.round(d / 2));
      const real = p.opinion - before;
      const line = greet(s, p), said = line ? ` “${line}”` : ''; // his own voice (natura.ts)
      return real > 0 ? `You spend an afternoon with ${shortName(p)}.${said} He seems to like you better (+${real} opinion).` : `You spend an afternoon with ${shortName(p)}.${said} He could hardly think better of you than he does (opinion ${p.opinion}); his family warms a little.`;
    },
  },
  {
    id: 'patronage', name: 'Take On Clients', category: 'social', desc: 'Help small men with loans, lawsuits and introductions. They will greet you each morning — and vote as you ask.',
    gain: (s) => `About ${5 + Math.round(player(s).dignitas / 40)}–${10 + Math.round(player(s).dignitas / 40)} new clients for 500 denarii. Clients add influence each month (one per 25); in elections they count, with diminishing returns.`,
    cost: () => 500, blocked: notInRome,
    run: (s) => {
      fx.money(s, -500);
      const n = randInt(s, 5, 10) + Math.round(player(s).dignitas / 40) + (player(s).traits.includes('generous') ? 3 : 0);
      return `${tookClients(s)} ${fx.clients(s, n)}.`;
    },
  },
  // ——— Politics ———
  {
    id: 'speech_rostra', name: 'Speak from the Rostra', category: 'politics', desc: 'Address the crowd in the Forum. Wins popularity — if it goes well.',
    gain: () => 'Success: popularity +5 (a quarter of the time +9 and dignitas +2). Failure: popularity −2.',
    blocked: (s) => notInRome(s) ?? (age(s, player(s)) < 17 ? 'You are too young: a man addresses the people from the age of 17.' : rostraBar(s)),
    odds: (s) => fx.checkChance(s, 'oratory', 7),
    run: (s) => {
      const p = fx.checkChance(s, 'oratory', 7);
      if (rand(s) < p) {
        const great = rand(s) < 0.25;
        return great ? `${chanted(s)} ${fx.popularity(s, 9)}, ${fx.dignitas(s, 2)}.` : `${applauded(s)} ${fx.popularity(s, 5)}.`;
      }
      return `${heckled(s)} ${fx.popularity(s, -2)}.`;
    },
  },
  {
    id: 'plead_case', name: 'Plead a Case', category: 'law', visible: (s) => s.player.calling?.id !== 'advocate', // an advocate has his own list to choose from (engine/professio.ts, R897)
    desc: 'Act as advocate in the courts — the classic way for a young man to make his name. The first three cases of a year make the most noise; after that the Forum has heard you before.',
    gain: (s) => { const fresh = (s.flags[`pleas${s.year}`] ?? 0) < 3; const warn = courtsCost(s) ? ' At these odds the courts take more dignitas than they give, and wear you down: study rhetoric first.' : ''; return (fresh ? `Win: influence +3, clients +2, dignitas +1 and ${feeWord(s)} of ${fmtMoney(200 * (1 + rankOf(s, player(s))))} to ${fmtMoney(900 * (1 + rankOf(s, player(s))))} denarii. Lose: dignitas −1, stress +4. (Your first three cases this year count fully.)` : `Win: influence +1, clients +1, ${s.year >= 47 ? 'a smaller fee' : 'smaller presents'}. Lose: dignitas −1, stress +4. (The Forum has heard you three times this year: later cases count for less.)`) + warn; },
    blocked: (s) => notInRome(s) ?? (age(s, player(s)) < 17 ? 'You are too young: a man pleads from the age of 17.' : null) ?? notBroughtYet(s, 'court'),
    odds: pleaOdds,
    run: (s) => {
      const p = pleaOdds(s);
      const key = `pleas${s.year}`;
      const n = (s.flags[key] = (s.flags[key] ?? 0) + 1);
      if (rand(s) < p) {
        s.flags.casesWon = (s.flags.casesWon ?? 0) + 1;
        const fresh = n <= 3;
        const fee = Math.round(randInt(s, 200, 900) * (1 + rankOf(s, player(s))) * (fresh ? 1 : 0.5));
        return `${wonCase(s)} ${fresh ? fx.dignitas(s, 1) + ', ' : ''}${fx.influence(s, fresh ? 3 : 1)}, ${fx.clients(s, fresh ? 2 : 1)}, and ${thanksFor(s)} ${fee.toLocaleString()} denarii.${(fx.money(s, fee), '')}${fresh ? '' : ` (Your ${ordinal(n)} case this year: the Forum has heard you before, so half the reward.)`}`;
      }
      return `${lostCase(s)} ${fx.dignitas(s, -1)}, ${fx.stress(s, 4)}.`;
    },
  },
  {
    id: 'prosecute', name: 'Prosecute a Senator', category: 'law', desc: 'Bring charges against a powerful man. Win and you are famous; lose and you have a mortal enemy. The trial is next month. A magistrate in office or a governor cannot be charged. The greater the man, the better his advocates; and from the fourth prosecution in ten years you are an informer, trusted less and rewarded less.',
    blocked: (s) => notInRome(s) ?? (s.player.trial ? 'You are already involved in a trial.' : age(s, player(s)) < 20 ? 'You are too young: a man prosecutes from the age of 20.' : null),
    arg: {
      kind: 'person', label: 'Whom will you accuse?',
      options: (s) => prosecutionTargets(s).map((p) => ({ value: p.id, label: shortName(p), disabled: neededWhy(s, p) ?? doubleJeopardy(s, p), detail: `Dignitas ${p.dignitas} · ${factionName(s, p.faction)} · evidence ${evidenceAgainst(s, p)}% · conviction ${Math.round(estimateConviction(s, p) * 100)}% unprepared${informerCount(s) >= 3 ? ` · your ${ordinal(informerCount(s) + 1)} prosecution in ten years: juries trust an informer less` : ''}${bonded(s, p.id) ? ' · YOU ARE BOUND TO HIM: prosecuting him breaks faith' : ''}${kinWarning(s, p) ? ` · ${kinWarning(s, p)}` : ''}` })),
    },
    run: (s, pid) => {
      const p = s.people[pid!];
      const charge = chargeFor(p);
      const broke = scheduleTrial(s, { charge, prosecutorId: s.playerId, defendantId: p.id, playerRole: 'prosecutor', strength: evidenceAgainst(s, p) });
      addOpinion(p, -30);
      addRelation(s, p.familyId, -15);
      remember(s, p.familyId, `you prosecuted ${shortName(p)}`, 'court');
      log(s, `You lay charges against ${shortName(p)}. The trial is set for next month.`, 'politics');
      return fx.join(`You file the charge with the praetor. ${shortName(p)} is now your enemy. Prepare well: the trial is next month.`, broke);
    },
  },
  {
    id: 'prepare_case', name: 'Prepare Your Case', category: 'law', desc: 'Gather witnesses, documents and precedents for the coming trial.',
    visible: (s) => !!s.player.trial, blocked: (s) => (s.player.trial!.prepared >= 3 ? 'You are as prepared as you can be.' : null),
    run: (s) => {
      s.player.trial!.prepared++;
      return `Your case grows stronger (preparation ${s.player.trial!.prepared}/3). ${fx.stress(s, 3)}.`;
    },
  },
  {
    id: 'canvass', name: 'Canvass for Votes', category: 'politics', desc: 'Walk the Forum with a nomenclator whispering names. Shake every hand.',
    visible: (s) => !!s.player.candidacy && !s.player.candidacy.play, blocked: notInRome,
    run: (s) => {
      const c = s.player.candidacy!;
      const gain = 1 + (stat(player(s), 'oratory') >= 10 ? 1 : 0) + (player(s).traits.includes('charismatic') ? 1 : 0);
      c.effort += gain;
      return `Your canvassing pays off (+${gain} campaign). ${fx.stress(s, 4)}.`;
    },
  },
  {
    id: 'largitio', name: 'Distribute Largesse', category: 'politics', desc: 'Free dinners, and "gifts" to the men who can deliver the votes. Effective, illegal and risky.',
    visible: (s) => !!s.player.candidacy && !s.player.candidacy.play, blocked: notInRome,
    arg: {
      kind: 'amount', label: 'How much will you spend?',
      options: (s) => [5_000, 20_000, 60_000, 150_000].map((v) => ({ value: String(v), label: `${v.toLocaleString()} denarii`, disabled: s.player.money < v ? 'Not enough money' : undefined })),
    },
    run: (s, amt) => {
      const v = Number(amt);
      fx.money(s, -v);
      s.player.candidacy!.spent += v;
      const risk = Math.round((v / 2500) * (lawEnacted(s, 'lex_ambitus') ? 2 : 1));
      s.player.bribeRisk += risk;
      return `${senateChooses(s) ? 'The money goes from door to door among the fathers.' : 'The money flows through the tribes.'} Exposure to bribery charges +${risk}.`;
    },
  },
  {
    id: 'endorsement', name: 'Seek an Endorsement', category: 'politics', desc: 'Ask a great house to lend you its name and its clients.',
    visible: (s) => !!s.player.candidacy, blocked: notInRome,
    arg: {
      kind: 'family', label: 'Which house will you ask?',
      options: (s) => Object.values(s.families).filter((f) => !f.isPlayer && !clericHouse(f) && !s.player.candidacy?.endorsements.includes(f.id)).sort((a, b) => b.relation - a.relation)
        .map((f) => ({ value: f.id, label: `${f.nomen} ${f.cognomen ?? ''}`, detail: `Relation ${f.relation} · chance ${Math.round(endorseChance(s, f.id) * 100)}%`, disabled: f.relation < 0 ? 'They dislike you' : undefined })),
    },
    // with no house chosen yet, the best chance among the houses you may ask
    odds: (s, fid) => (fid && s.families[fid] ? endorseChance(s, fid) : Math.max(0, ...Object.values(s.families).filter((f) => !f.isPlayer && f.relation >= 0 && !s.player.candidacy?.endorsements.includes(f.id)).map((f) => endorseChance(s, f.id)))),
    run: (s, fid) => {
      const f = s.families[fid!];
      if (rand(s) < endorseChance(s, f.id)) {
        s.player.candidacy!.endorsements.push(f.id);
        return `The ${gentes(f.nomen)} declare for you. Their clients will vote your way.`;
      }
      addRelation(s, f.id, -2);
      return `The ${gentes(f.nomen)} will not commit. "Perhaps next time."`;
    },
  },
  {
    id: 'private_games', name: 'Sponsor Gladiatorial Games', category: 'politics', desc: 'A munus in honour of the dead of your house: pairs of gladiators, a feast for the people.',
    visible: (s) => s.year < LAST_MUNUS,
    blocked: notInRome,
    arg: {
      kind: 'amount', label: 'How lavish?',
      options: (s) => [0, 1, 2].map((l) => ({ value: String(l), label: `${['Modest', 'Splendid', 'Legendary'][l]} — ${gamesCost(l).toLocaleString()} denarii`, detail: `Popularity +${[7, 15, 26][l]}, dignitas +${[3, 8, 18][l]} (half as much again as aedile)`, disabled: s.player.money < gamesCost(l) ? 'Not enough money' : undefined })),
    },
    gain: () => `${Math.round(HITCH_CHANCE.munus * 100)}% the day goes wrong (the beasts do not come, or the crowd demands a gladiator's freedom), and you must decide what to do.`,
    run: (s, lvl) => {
      const l = Number(lvl);
      const paid = fx.money(s, -gamesCost(l));
      // the day may go wrong (engine/games.ts stages it): panthers that never came, or a crowd that wants mercy
      maybeHitch(s, 'munus', gamesCost(l));
      const aedile = player(s).currentOffice === 'aedile';
      const pop = [7, 15, 26][l] * (aedile ? 1.5 : 1);
      const dig = [3, 8, 18][l] * (aedile ? 1.5 : 1);
      return `${aedile ? 'As aedile you stage the official games with unheard-of splendour.' : 'The arena roars your name.'} ${paid}, ${fx.popularity(s, Math.round(pop))}, ${fx.dignitas(s, Math.round(dig))}.`;
    },
  },
  {
    id: 'endow_building', name: 'Endow a Public Building', category: 'politics', desc: 'Rebuild a temple or raise a basilica bearing your family’s name. Lasting glory for your house. Your masons restore one temple in a year, and what has been rebuilt needs no rebuilding for a generation.',
    blocked: (s) => notInRome(s) ?? (rankOf(s, player(s)) < 2 ? 'Only senators build in the Forum.' : null),
    arg: {
      kind: 'amount', label: 'What will you build?',
      options: (s) => [
        { v: 100_000, l: 'Restore a temple' }, { v: 400_000, l: 'Raise a portico' }, { v: 1_200_000, l: `Basilica ${s.families[s.playerFamilyId].nomen.replace(/us$/, 'a')}` },
      ].map((o) => { const c = Math.round(o.v * (1 - contractorDiscount(s))); const why = buildBlock(s, o.v); return { value: String(o.v), label: `${o.l} — ${fmtMoney(c)} denarii${c < o.v ? ' (built by your own gangs)' : ''}`, disabled: why ? why : s.player.money < c ? 'Not enough money' : undefined }; }),
    },
    run: (s, amt) => {
      const v = Number(amt);
      const why = buildBlock(s, v);
      if (why) return why;
      const paid = fx.money(s, -Math.round(v * (1 - contractorDiscount(s))));
      const scale = v / 100_000;
      const fam = s.families[s.playerFamilyId];
      fam.prestige += Math.round(2 * Math.sqrt(scale) * 2);
      const kind = v >= 1_200_000 ? 'basilica' : v >= 400_000 ? 'portico' : 'temple';
      (s.player.works ??= []).push({ kind, year: s.year, name: kind === 'temple' ? templeWork(nextTemple(s)!) : houseWork(s, kind) });
      s.player.houseHistory.push(`${s.year < 0 ? -s.year + ' BC' : 'AD ' + s.year}: ${shortName(player(s))} ${v >= 1_200_000 ? 'built a basilica' : v >= 400_000 ? 'built a portico' : 'restored a temple'} for the Roman people.`);
      return `The work begins. Generations will see your name carved in stone. ${paid}, ${fx.dignitas(s, Math.round(20 * Math.sqrt(scale)))}, ${fx.popularity(s, Math.round(5 * Math.sqrt(scale)))}, house prestige +${Math.round(2 * Math.sqrt(scale) * 2)}.`;
    },
  },
  {
    id: 'lend_senators', name: 'Keep a Loan Book', category: 'politics', desc: 'Put money out among many small debtors at once: half the Senate lives beyond its means. Lend at easy interest, and a debtor learns to vote as his creditor wishes.',
    visible: (s) => player(s).senator || (s.flags.loanBook ?? 0) > 0,
    blocked: (s) => notInRome(s),
    arg: {
      kind: 'amount', label: 'Your loan book',
      options: (s) => {
        const book = s.flags.loanBook ?? 0;
        const opts = [100_000, 500_000, 2_000_000].map((v) => ({ value: String(v), label: `Lend ${fmtMoney(v)} denarii — about ${debtorsAfter(book + v) - debtorSenators(s)} more senators in your debt`, disabled: s.player.money < v ? 'Not enough money' : undefined }));
        if (book > 0) opts.push({ value: 'call', label: `Call in your loans — recover ~${fmtMoney(Math.round(book * 0.85))} denarii; your ${debtorSenators(s)} debtors will hate you`, disabled: undefined });
        return opts;
      },
    },
    run: (s, amt) => {
      const book = s.flags.loanBook ?? 0;
      if (amt === 'call') {
        const back = Math.round(book * 0.85);
        const n = debtorSenators(s);
        // the goodwill the loans bought goes with them
        const lost = Math.max(Math.round(n / 4), Math.round(s.flags.loanInfluence ?? 0));
        s.flags.loanBook = 0;
        delete s.flags.loanInfluence;
        return `You call in your debts. Senators sell their villas to pay you. ${fx.money(s, back)}, ${fx.standing(s, 'optimates', -Math.round(n / 6))}, ${fx.standing(s, 'moderates', -Math.round(n / 8))}, ${fx.influence(s, -lost)}`;
      }
      const v = Number(amt);
      const before = debtorSenators(s);
      s.flags.loanBook = book + v;
      const inf = Math.round(v / 100_000);
      s.flags.loanInfluence = (s.flags.loanInfluence ?? 0) + inf;
      const net = s.era === 'republic' ? '~1.8%' : 'a loss of ~4%';
      return `${fx.money(s, -v)}. ${debtorSenators(s) - before} more senators now owe you money — ${debtorSenators(s)} in all. They will vote with you. Interest is 4.8% a year, but each January some debtors default (${s.era === 'republic' ? '3%' : '9% in these hard times'}): ${net} a year net. ${fx.influence(s, inf)}`;
    },
  },
  {
    id: 'propose_law', name: 'Propose a Law', category: 'office', desc: 'Put a bill before the Senate — or, as tribune in the Republic, straight to the Plebeian Council.',
    visible: (s) => housePasses(s) && !!player(s).currentOffice && !!OFFICES[player(s).currentOffice!]?.canPropose,
    blocked: (s) => notInRome(s) ?? (s.senate.motion ? 'Another motion is before the House this month.' : player(s).currentOffice === 'tribune_plebs' && lawEnacted(s, 'lex_tribunicia_limit') ? 'Tribunes may no longer legislate.' : s.player.influence < 10 ? 'Requires 10 Influence.' : null),
    arg: {
      kind: 'law', label: 'Which law will you propose?',
      options: (s) => [
        ...Object.values(LAWS).filter((l) => lawOfAge(l, s.year, lawEra(s))).map((l) => {
          const his = honosOf(s), before = !!his && his.phase === 'count' && his.bill === `l:${l.id}` && honosMine(s, his); // the one he goes round for himself is carried or lost there
          const lost = !!his && his.bill === `l:${l.id}` && his.won === 0 && honosMine(s, his) && s.stats.monthsPlayed - his.day < 12; // three months' work was thrown out, and one press carried it (R846)
          const a = lost ? { ok: false, why: 'It was voted down this year. Nobody will hear it again so soon.' } : before ? { ok: false, why: 'You are going round for it already: see your Overview.' } : lawAvailable(s, l.id);
          const veto = vetoChance(s, l.id);
          const vetoNote = veto > 0 ? ` Some bloc hates it: ${Math.round(veto * 100)}% a tribune vetoes it, and if it passes, expect a backlash.` : '';
          return { value: l.id, label: `${l.name} — ${l.short}`, detail: (l.history ? `${l.effectsText} ${l.history}` : l.effectsText) + vetoNote, disabled: a.ok ? undefined : a.why };
        }),
        ...s.laws.filter((x) => repealable(x.id, s.year, imperialNames(s))).map((x) => ({ value: 'repeal:' + x.id, label: `Repeal the ${LAWS[x.id].name}`, detail: LAWS[x.id].short })),
      ],
    },
    run: (s, lawArg) => {
      const pc = player(s);
      const repeal = lawArg!.startsWith('repeal:');
      const id = repeal ? lawArg!.slice(7) : lawArg!;
      // under the emperors the Plebeian Council no longer meets: a tribune's bill goes to the Senate too
      const tribune = pc.currentOffice === 'tribune_plebs' && !imperialNames(s);
      s.player.influence -= 10;
      s.senate.motion = makeLawMotion(s, id, pc, repeal ? 'repeal' : 'law', tribune ? 'tribal' : 'senate');
      if (!tribune) openDebate(s, s.senate.motion);
      vetoCheck(s, id, repeal);
      for (const h of proposeHooks) h(s);
      if (tribune) {
        fx.standing(s, 'optimates', -6);
        s.flags.tribalLaws = (s.flags.tribalLaws ?? 0) + 1;
      }
      return tribune
        ? `You promulgate the bill before the Plebeian Council, bypassing the Senate. The vote is at the end of the month. The Optimates are outraged.`
        : `Your bill is laid before the Senate. Debate and vote this month — go to the Senate to argue for it.`;
    },
  },
  {
    id: 'carry_bill', name: 'Persuade a Magistrate to Carry Your Bill', category: 'politics',
    desc: 'Most laws were written by one man and carried by another. Win over a sitting consul, praetor or tribune to put your bill before the House in his name; if it passes, Rome will know whose it was.',
    visible: (s) => housePasses(s) && player(s).senator && !(player(s).currentOffice && OFFICES[player(s).currentOffice!]?.canPropose),
    blocked: (s) => notInRome(s) ?? (s.senate.motion ? 'Another motion is before the House this month.' : s.player.influence < 20 ? 'Requires 20 Influence.' : !carriers(s).length ? 'No sitting magistrate can put a bill to the House.' : null),
    arg: {
      kind: 'law', label: 'Which bill will you ask him to carry?',
      options: (s) => Object.values(LAWS).filter((l) => lawOfAge(l, s.year, lawEra(s))).map((l) => {
        const a = lawAvailable(s, l.id);
        const [who, p] = bestCarrier(s, l.id);
        return { value: l.id, label: `${l.name} — ${l.short}`, detail: who ? `${shortName(who)} would carry it: ${Math.round(p * 100)}% he agrees. ${l.effectsText}` : l.effectsText, disabled: a.ok ? undefined : a.why };
      }),
    },
    // with no bill chosen yet, the best chance among the bills you may bring
    odds: (s, id) => (id ? bestCarrier(s, id)[1] : Math.max(0, ...Object.values(LAWS).filter((l) => lawOfAge(l, s.year, lawEra(s)) && lawAvailable(s, l.id).ok).map((l) => bestCarrier(s, l.id)[1]))),
    run: (s, id) => {
      const [who, p] = bestCarrier(s, id!);
      s.player.influence -= 20;
      if (!who) return 'No one will carry it. Influence −20';
      if (rand(s) >= p) { addOpinion(who, -3); return `${shortName(who)} hears you out and declines: he has his own bills. Influence −20`; }
      const m = makeLawMotion(s, id!, who, 'law', 'senate');
      m.params = { ...(m.params ?? {}), sponsor: s.playerId };
      s.senate.motion = m;
      openDebate(s, m);
      return `${shortName(who)} agrees to carry your bill. It is laid before the Senate in his name this month — go to the Senate to speak for it. Influence −20`;
    },
  },
  // ——— Office duties ———
  {
    id: 'serve_legions', name: 'Serve with the Legions', category: 'office', desc: 'March and drill with your legion. A chance to distinguish yourself in action.',
    gain: (s) => `${forPoint(s, 'martial', 'The chance is of a point of martial skill.')} Now and then a duty to decide (the levy, the watch, a road, a quarrel; an ambush if Rome is at war), at most once in three months.`,
    visible: (s) => player(s).currentOffice === 'military_tribune',
    run: (s) => {
      const g = study(s, 'martial', ['You learn the trade of command.', 'Long marches, little learning.'], [s.month >= 10 || s.month <= 2 ? 'The legion sits in winter quarters and you inspect latrines.' : 'The legion digs ditches and fills them in again, and you inspect latrines.', 'You spend the month on the accounts of the grain wagons.', 'A fever in the camp keeps you on your back for a fortnight.', 'The legate keeps his tribunes for errands, not for command.', 'Twenty miles a day through the hills, and nothing to show for it.']);
      // now and then a duty that needs a decision: the levy, the watch, the road, a quarrel, an ambush in wartime
      tribuneDuty(s);
      return g;
    },
  },
  {
    id: 'audit_treasury', name: 'Audit the Treasury', category: 'office', desc: 'As quaestor, comb the accounts of the aerarium. Who has been stealing?',
    // only the urban quaestor keeps the aerarium's books (engine/offices.ts draws the lots)
    visible: (s) => player(s).currentOffice === 'quaestor' && (!s.sflags.quaestorPost || s.sflags.quaestorPost === 'urbanus'), blocked: notInRome,
    odds: (s) => auditOdds(s),
    run: (s) => {
      const g = study(s, 'stewardship', ['You master the public accounts.', 'Columns of figures blur together.'], TREASURY_FAILS);
      s.world.corruption = clamp(s.world.corruption - 1, 0, 100);
      const found = rand(s) < auditOdds(s);
      if (found) {
        s.flags.auditFinds = (s.flags.auditFinds ?? 0) + 1; s.flags.auditYear = s.year;
        const recovered = randInt(s, 50, 200) * 1000;
        s.world.treasury += recovered;
        return `${g} You uncover embezzlement and recover ${recovered.toLocaleString()} denarii for the state! ${fx.dignitas(s, 5)}.`;
      }
      return `${g} ${fx.dignitas(s, 1)}.`;
    },
  },
  {
    id: 'grain_supply', name: 'Secure the Grain Supply', category: 'office', desc: 'As aedile, lean on the grain merchants and inspect the markets.',
    visible: (s) => player(s).currentOffice === 'aedile', blocked: notInRome,
    run: (s) => {
      s.world.grain = clamp(s.world.grain + 6 + stat(player(s), 'stewardship') / 3, 0, 100);
      s.world.plebUnrest = clamp(s.world.plebUnrest - 2, 0, 100);
      return `Bread is cheaper in the markets this month. ${fx.popularity(s, 3)}, ${fx.dignitas(s, 2)}.`;
    },
  },
  {
    id: 'hold_court', name: 'Preside over the Courts', category: 'office', desc: 'As praetor, issue edicts and judge cases. Earn a reputation for justice — or for favours.',
    visible: (s) => player(s).currentOffice === 'praetor', blocked: notInRome,
    run: (s) => {
      return `Your edicts are sensible and your judgements quick. ${fx.dignitas(s, 2)}, ${fx.influence(s, 4)}, ${fx.clients(s, 4)}.`;
    },
  },
  {
    id: 'rouse_plebs', name: 'Harangue the Plebs', category: 'office', desc: 'As tribune, summon the people and denounce the arrogance of the nobles.',
    gain: (s) => `Popularity +7. ${factionName(s, 'populares')} +4, ${factionName(s, 'optimates')} −4. The city is a little less quiet.`,
    visible: (s) => player(s).currentOffice === 'tribune_plebs', blocked: notInRome,
    run: (s) => {
      s.world.popularPower = clamp(s.world.popularPower + 1, 0, 100);
      s.world.plebUnrest = clamp(s.world.plebUnrest + 1, 0, 100);
      return `${tell(s, 'rouse_plebs', ROUSED)} ${fx.popularity(s, 7)}, ${fx.standing(s, 'populares', 4)}, ${fx.standing(s, 'optimates', -4)}.`;
    },
  },
  // ——— Command ———
  {
    id: 'govern', name: 'Govern Justly', category: 'command', desc: 'Hear petitions, curb the men who gather the taxes, build goodwill among the provincials.',
    visible: (s) => !!s.player.command && !onTheMarch(s), run: (s) => governJustly(s),
  },
  {
    id: 'extort', name: 'Squeeze the Province', category: 'command', desc: 'Every governor does it. Fill your strongbox — and risk prosecution for extortion on your return.',
    visible: (s) => !!s.player.command && !onTheMarch(s), run: (s) => extort(s),
  },
  {
    id: 'drill', name: 'Drill the Legions', category: 'command', desc: 'Train your men and pay a donative from your own purse. Raises their loyalty to you.',
    visible: (s) => !!s.player.command?.legions, cost: (s) => (s.player.command?.legions ?? 0) * 2000, run: (s) => drillLegions(s),
  },
  {
    id: 'give_battle', name: 'Seek Battle', category: 'command', desc: 'March against the enemy and force a battle: choose the ground (advance into his country first, or he chooses), the tactic, and what to do in the crisis of the day.',
    visible: (s) => !!s.player.command?.war,
    blocked: (s) => {
      if (s.flags.foughtThisMonth) return 'You have already fought this month.';
      const war = s.world.wars.find((w) => w.id === s.player.command?.war);
      if (war?.hist && war.progress >= 90) return 'The enemy refuses battle. The war waits on its next turning point (an event will come).';
      return null;
    },
    odds: (s) => battleOdds(s, 'steady'),
    run: (s) => {
      s.flags.foughtThisMonth = 1;
      beginBattle(s);
      return 'Your scouts go out to find the enemy, and ground to fight him on.';
    },
  },
];

/** The chance a month at a great man's side teaches you oratory: only from a better speaker than you. */
function tiroLearnChance(s: GameState, m: Person): number {
  const d = stat(m, 'oratory') - stat(player(s), 'oratory');
  return d > 0 ? Math.min(0.95, 0.5 + d * 0.05) : 0;
}

const salonInfluence = (sp: Person) => 2 + Math.round(stat(sp, 'intrigue') / 3 + stat(sp, 'oratory') / 4);
const salonSecretChance = (sp: Person) => 0.12 + stat(sp, 'intrigue') * 0.03;

export function endorseChance(s: GameState, fid: string): number {
  const f = s.families[fid];
  const pc = player(s);
  return clamp(0.2 + f.relation / 120 + (f.faction === pc.faction ? 0.1 : -0.05) + (s.flags[`alliance_${fid}`] ? 0.35 : 0), 0.02, 0.95);
}


/** Whether an action belongs on the player's list at all: a ward sees only what a boy can do. */
export function actionShown(s: GameState, a: ActionDef): boolean {
  if (boyPrinceps(s)) { if (!PUER_ACTIONS.has(a.id)) return false; } // the boy on the throne has days of his own (puerAugustus.ts)
  else if (isWard(s) && s.player.aide && !TENT_ACTIONS.has(a.id)) return false; // he is in a general's tent, a province away (tabernaculum.ts)
  else if (isWard(s) && (!CHILD_ACTIONS.has(a.id) || age(s, player(s)) > (CHILD_MAX_AGE[a.id] ?? 99))) return false;
  if (s.vita && ON_MAP.has(a.id)) return false; // his war is on the map (engine/conquest/vita.ts, R742)
  if (ageHides(s, a.id)) return false; // an old man's list is another (gradusState.ts, R877)
  if (notYours(s, a.id)) return false; // Caesar pleads no cases, a soldier gives no dinners (data/ranks.ts)
  if (!stillDone(s, a.id)) return false; // the city is shut in, or taken: a few things only (engine/malaTempora.ts, R709)
  return !a.visible || a.visible(s);
}

export function actionBlocked(s: GameState, a: ActionDef): string | null {
  if (s.pending.length) return 'Resolve the pending event first.';
  const c = a.cost?.(s) ?? 0;
  if (c > 0 && s.player.money < c) return `Costs ${c.toLocaleString()} denarii.`;
  // Letters to friends abroad (the ext_ actions of amiciExteri.ts) go from a province and from exile too: Cicero
  // wrote to Deiotarus and Ariobarzanes III from Cilicia (Letters to Friends 15.2, 15.4), and Ovid to King Cotys
  // from Tomis (Ex Ponto 2.9). Their own bars say which letters such a man cannot send (R450). The letter with a gift to
  // a king (abroad.ts abroad_letter) goes too, to the kings on a governor's frontier and an exile's hosts' neighbours (R465).
  const abroadLetter = a.id.startsWith('ext_') || a.id === 'abroad_letter';
  if (player(s).exiled && !abroadLetter && !['self'].includes(a.category)) return exileBar(s);
  // A prisoner's months are his captor's: the choices of a captivity (escape, word home, the captor's service) come in
  // its own scenes (engine/captivitas.ts), and nothing on this list is his to do (R480).
  if (s.sflags.capt && s.sflags.captId === s.playerId && a.id !== 'capt_day') return `You are a prisoner of ${s.sflags.captWho ?? 'the enemy'}, held in ${s.sflags.captAt ?? 'his camp'}.`;
  if (isWard(s) && !(boyPrinceps(s) ? PUER_ACTIONS : CHILD_ACTIONS).has(a.id)) return `Not until you take the toga of manhood (at ${TOGA_AGE}).`;
  if (isWard(s)) {
    const a0 = age(s, player(s));
    const min = CHILD_MIN_AGE[a.id] ?? 0;
    if (a0 < min) return a0 < 3 ? 'You are still a baby: you sleep, and grow.' : `From the age of ${min}.`;
    if (a0 > (CHILD_MAX_AGE[a.id] ?? 99)) return 'You are too old for that now.';
  }
  const not = notYours(s, a.id) ?? riteBar(s, a.id);
  if (not) return not;
  if (s.player.command && !abroadLetter && a.category !== 'command' && a.category !== 'self' && a.id !== 'prepare_case') return 'You are governing abroad.';
  // what bars it for good comes before what bars it today (R888)
  return a.blocked?.(s) ?? (s.player.actionsLeft < apOf(s, a) ? noPoints(s, apOf(s, a)) : null);
}

/** Filled by engine/negotia.ts: a month given to his calling may bring him a case. */
export const WORK: { case?: (s: GameState) => void } = {};
/** Filled by engine/certamen.ts, which reads this table and so cannot be read by it. */
export const CONTEST: { deed?: (s: GameState, id: string) => string } = {};
/** The odds with so much more put into it, if that helps at all. */
export function pushedOdds(s: GameState, a: ActionDef, arg: string | undefined, by: number): number | undefined {
  const was = a.odds?.(s, arg), p = was === undefined ? undefined : fx.withPush(by * PUSH, () => a.odds!(s, arg)); return p !== undefined && p > was! + 0.005 ? p : undefined;
}
/** `by`: how many times two more points are put into it than it asks (engine/puncta.ts). */
export function performAction(s: GameState, id: string, arg?: string, by = 0): string {
  forget();
  const a = ACTIONS.find((x) => x.id === id);
  if (!a) throw new Error(`Unknown action ${id}`);
  const why = actionBlocked(s, a);
  if (why) return why;
  // a choice the picker shows as unavailable costs nothing: say why and keep the action
  if (a.arg && arg !== undefined) {
    const opt = a.arg.options(s).find((o) => o.value === arg);
    if (!opt) return 'That choice is not open to you now.';
    if (opt.disabled) return opt.disabled;
  }
  const ap = apOf(s, a), push = Math.max(0, Math.min(by, MOST_PUSH, Math.floor(s.player.actionsLeft - ap)));
  s.player.actionsLeft -= ap + push;
  if (!ap && s.voc?.way) delete s.voc.way; // the first step on his road is made
  drawn(s, id);
  const text = eraFactionWords(s, fx.withPush(push * PUSH, () => fx.answer(withCause(actionName(s, a), () => a.run(s, arg)))));
  // an evening that is played writes itself down, with what it was worth, when it is over (engine/sessions.ts)
  if (!(id === 'near_talk' && s.pending[0]?.eventId === 'sessio')) log(s, `${actionName(s, a)}: ${text}`, 'info');
  const moved = id === 'feud_dirt' && !/^You hold /.test(text) ? '' : CONTEST.deed?.(s, id); if (moved) log(s, moved, 'info'); // what he does in the city moves the contest he has set himself (engine/certamen.ts)
  noteRepeat(s, id); // the second time in a month, one of them may have a face (engine/casus.ts)
  return moved ? `${text} ${moved}` : text;
}

/** Free (no action point) declaration of candidacy */
export function declareCandidacy(s: GameState, office: string): string {
  if (isWard(s)) return `Not until you take the toga of manhood (at ${TOGA_AGE}).`;
  // a candidate declared himself in person in Rome (Caesar gave up his triumph to do it in 60 BC: Suetonius, Julius
  // 18): not from a season abroad (engine/abroad.ts, R465)
  if (s.sflags.seasonAt && s.sflags.seasonWho === s.playerId) return 'You are abroad for the season: a man declares his candidacy in person, in Rome.';
  // nor from a journey with his own cargo (engine/mercator.ts, R493)
  if (onTrip(s)) return 'You are away with your cargo: a man declares his candidacy in person, in Rome.';
  const e = eligibility(s, player(s), office);
  if (!e.ok) return e.reasons.join(' ');
  s.player.candidacy = { office, year: pollYear(s), effort: 0, spent: 0, endorsements: [] };
  if (emperorNames(s, office)) {
    log(s, 'You have your name put before the emperors for the consulship of next year.', 'politics');
    return `Your name goes to the court for next year's consulship. The emperors name the consuls, and their letter comes in ${monthsFor(s.year)[pollMonth(s)]}.`;
  }
  log(s, `You declare your candidacy for ${OFFICES[office].name}. You don the whitened toga candida.`, 'politics');
  return `You are now a candidate for ${OFFICES[office].name}. The election is held in ${monthsFor(s.year)[pollMonth(s)]}.`;
}

export function withdrawCandidacy(s: GameState): void {
  s.player.candidacy = undefined;
}

export { STAT_NAMES, propertyValue };

const TEMPLES = ['Saturn', 'Castor', 'Concord', 'Fortuna', 'Honos et Virtus', 'Juno Moneta', 'Hercules'];
/** Years before a building your house has restored or raised needs its builder again. */
export const REBUILD_YEARS = 20;
const templeWork = (god: string): string => `Temple of ${god}, restored`;
const houseWork = (s: GameState, kind: 'basilica' | 'portico'): string => `${kind === 'basilica' ? 'Basilica' : 'Porticus'} ${s.families[s.playerFamilyId].nomen.replace(/us$/, 'a')}`;
/** The last year your house worked on this building, if within a generation. */
const builtSince = (s: GameState, name: string): number | undefined => {
  const years = (s.player.works ?? []).filter((w) => w.name === name && yearsBetween(w.year, s.year) < REBUILD_YEARS).map((w) => w.year);
  return years.length ? Math.max(...years) : undefined;
};
/** The next temple in want of repair: they are taken in turn, passing over those your house has lately restored. */
function nextTemple(s: GameState): string | undefined {
  const n = s.player.works?.length ?? 0;
  return TEMPLES.map((_, i) => TEMPLES[(n + i) % TEMPLES.length]).find((g) => builtSince(s, templeWork(g)) === undefined);
}
/** Why this cannot be built now (`v`: its price before your own gangs' discount), or null. */
function buildBlock(s: GameState, v: number): string | null {
  if (v < 400_000) {
    const open = (s.player.works ?? []).find((w) => w.year === s.year && /^Temple of .+, restored$/.test(w.name));
    if (open) return `Your masons are still at work on the ${open.name.replace(', restored', '')} this year.`;
    return nextTemple(s) ? null : `Your house has restored every temple that wanted it within ${REBUILD_YEARS} years: their roofs are sound.`;
  }
  const name = houseWork(s, v >= 1_200_000 ? 'basilica' : 'portico');
  const y = builtSince(s, name);
  return y === undefined ? null : `The ${name} was raised in ${yearLabel(y)}, and still stands: the Senate will not grant ground for another within ${REBUILD_YEARS} years.`;
}

export function canBuyProperty(s: GameState, type: string): string | null {
  const t = PROPERTY_TYPES[type];
  if (isWard(s)) return 'Your guardian manages the estate until you come of age.';
  if (s.player.money < t.cost) return `Costs ${t.cost.toLocaleString()} denarii.`;
  if (t.requiresRank && rankOf(s, player(s)) < t.requiresRank) return 'Requires equestrian rank.';
  if (t.max && s.player.properties.filter((p) => p.type === type).length >= t.max) return `You may own at most ${t.max}.`;
  if (player(s).exiled) return exileBar(s);
  return captiveBar(s);
}

export function buyProperty(s: GameState, type: string): string {
  const why = canBuyProperty(s, type);
  if (why) return why;
  const t = PROPERTY_TYPES[type], nm = propertyWords(type, s.year).name;
  s.player.money -= t.cost;
  s.player.properties.push({ id: `pr${s.nextId++}`, type, name: '', condition: 85, boughtYear: s.year });
  player(s).dignitas += t.dignitas;
  log(s, `You purchase ${/^[aeiou]/i.test(nm) ? 'an' : 'a'} ${nm.toLowerCase()} for ${t.cost.toLocaleString()} denarii.`, 'info');
  return `Purchased: ${nm}.`;
}

export function sellProperty(s: GameState, id: string): string {
  const pr = s.player.properties.find((p) => p.id === id);
  if (!pr) return 'No such property.';
  if (isWard(s)) return 'Your guardian manages the estate until you come of age.';
  if (captiveBar(s)) return captiveBar(s)!;
  const val = estateValue(pr);
  const bare = strippedOf(pr) ? ', without its slaves' : '';
  s.player.properties = s.player.properties.filter((p) => p !== pr);
  s.player.money += val;
  player(s).dignitas = Math.max(0, player(s).dignitas - PROPERTY_TYPES[pr.type].dignitas);
  log(s, `You sell your ${propertyWords(pr.type, s.year).name.toLowerCase()} for ${val.toLocaleString()} denarii${bare}.`, 'info');
  return `Sold for ${val.toLocaleString()} denarii${bare}.`;
}

export function repairProperty(s: GameState, id: string): string {
  const pr = s.player.properties.find((p) => p.id === id);
  if (!pr) return 'No such property.';
  if (captiveBar(s)) return captiveBar(s)!;
  const cost = repairCost(pr.type, pr.condition);
  if (s.player.money < cost) return `Repairs cost ${cost.toLocaleString()} denarii.`;
  s.player.money -= cost;
  pr.condition = 100;
  return `Repaired for ${cost.toLocaleString()} denarii.`;
}

export function repairCost(type: string, condition: number): number {
  return Math.round(PROPERTY_TYPES[type].cost * ((100 - condition) / 100) * 0.4);
}

/** Sitting magistrates who could put a bill to the House (tribunes only while they may still legislate). */
function carriers(s: GameState): Person[] {
  const curb = lawEnacted(s, 'lex_tribunicia_limit');
  return Object.entries(s.magistrates).flatMap(([o, ids]) => (OFFICES[o]?.canPropose && o !== 'princeps' && !(o === 'tribune_plebs' && curb) ? ids : []))
    .map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && p.id !== s.playerId);
}

/** The magistrate most likely to carry a given bill for you, and the chance he agrees. */
function bestCarrier(s: GameState, lawId: string): [Person | undefined, number] {
  const law = LAWS[lawId];
  let best: [Person | undefined, number] = [undefined, 0];
  for (const m of carriers(s)) {
    const p = clamp(0.15 + m.opinion / 120 + (law?.stance[m.faction] ?? 0) * 0.45 + stat(player(s), 'oratory') * 0.015 + s.player.standing[m.faction] / 300, 0.03, 0.9);
    if (p > best[1]) best = [m, p];
  }
  return best;
}
