// The colours of the Circus. Four companies, the factions, owned the horses, the stables and the drivers and hired them
// out to the magistrates who gave the games: the Reds and the Whites, and the Greens and the Blues, who outgrew them.
// The Circus Maximus held something like 150,000. Pliny the Elder found in the annals that at the funeral of Felix, a
// driver for the Reds, one of his partisans threw himself on the pyre, and the other colours said the perfumes had
// overcome him (Natural History 7.186). Gaius Caesar was so given to the Greens that he dined and slept in their
// stables, gave the driver Eutychus two million sesterces at one party, and kept his horse Incitatus in a marble stall
// with an ivory manger and purple blankets, with soldiers ordering silence round its stable the day before the races
// (Suetonius, Caligula 55). Nero, who drove for the Greens, had the Circus strewn with green copper dust (Pliny 33.90).
// Under Nero the masters of the factions grew so insolent with the magistrates that a praetor, Aulus Fabricius, trained
// dogs to pull the chariots; the Reds and the Whites raced at once, the Greens and the Blues only when the emperor put
// up the prizes himself (Dio 61.6.2-3). Vitellius put men of the common people to death for speaking against the
// Blues, sure they meant it against him (Suetonius, Vitellius 14.3). Domitian added two colours of his own, the Gold
// and the Purple (Suetonius, Domitian 7.1), and they did not outlive him. The driver Scorpus died at twenty-six with
// 2,048 victories, and Martial wrote that envious Lachesis, counting his palms, took him for an old man (10.53); the
// Lusitanian Diocles raced for twenty-four years, AD 122-146, won 1,462 times and earned nearly thirty-six million
// sesterces (CIL 6.10048). Curse tablets of lead, folded and nailed, were buried at the starting gates and the turning
// posts to bind the legs and the eyes of a rival's horses. Cicero read the applause and the hisses at the games as the
// people's verdict, and in 59 BC a crowd at the gladiators cheered young Curio and met Caesar in silence (To Atticus 2.19.3;
// For Sestius 115-118). Pliny the Younger could not see why grown men cared: "they love a rag" (Letters 9.6, about
// AD 107), and the bishops called the Circus the devil's pomp, renounced at baptism (Tertullian, On the Shows 7, 16).
//
// A man chooses his colour once (or none, like Pliny); a young driver of his colour may ask him for horses, a curse
// may be dug up with the driver's name on it, and he may fall at the turning post; as aedile, praetor or consul he must
// deal with the masters of the factions; an emperor with a colour of his own asks about yours; the crowd in the Circus
// cheers or hisses him; and a Christian hears the bishop preach against it. Betting on a race is leisure.ts.
//
// What it keeps: sflags.circusColour (green, blue, red, white or none) for the head named in sflags.circusOf, so an
// heir chooses again; sflags.circusStar (the driver's name) with flags.circusStarAge, circusStarWins, circusStarSince
// and circusStarPatron; flags.circusCursed (a curse dug up for this driver), circusFallAt (the month it brings him down), circusAt (the last
// scene), circusNoStar (the year he sent a driver away), circusLastName, circusMastersYr, circusChantYr, circusBishop, and
// circusCaesar_<emperor key> once a reign. Every key but the last two is cleared at succession in family.ts (an heir
// is not asked about his colour twice by one emperor, and the driver names keep turning over).
import { tellIndex } from './told';
import { waits } from './primordiaState';
import { ritesBanned } from './riteLaw';
import { imperialNames } from './factionNames';
import { caesarInRome } from './presence';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, pick, randInt, weightedPick } from './rng';
import * as fx from './effects';
import { addOpinion, age, fmtMoney, isPrinceps, log, player, sgn, shortName } from './util';
import { atLeisure } from './scaena';
import { reigningPrinceps } from './court';
import { isChristian } from './religionState';
import { pietas } from './religion';
import { merit, meritGain } from './faith';
import { crowdColour } from './leisure';
import { inUse } from '../data/datedThings';
import { isSenator, manOfYourRank, wellBorn } from './station';

type Ctx = Record<string, string | number>;
export type Colour = 'green' | 'blue' | 'red' | 'white';
const COLOURS: Colour[] = ['green', 'blue', 'red', 'white'];
const NAME: Record<Colour, string> = { green: 'the Greens', blue: 'the Blues', red: 'the Reds', white: 'the Whites' };
const TUNIC: Record<Colour, string> = { green: 'green', blue: 'blue', red: 'red', white: 'white' };

/** the colours are known as the city's passions from the years after Sulla (Felix of the Reds): the Reds and the Whites
 *  only, until the Greens and the Blues come in under the emperors (data/datedThings.ts) */
export const COLOURS_FROM = -77;
const four = (s: GameState) => inUse('greens', s.year);
const twoOnly = (s: GameState) => (four(s) ? null : 'Only the Reds and the Whites race.');
/** months between scenes of the colours, and the chance in a month that one comes */
export const GAP = 14;
export const MONTHLY = 0.12;
/** the choice of a colour: likelier once he has been to the races */
export const CHOOSE = 0.2;
export const CHOOSE_COLD = 0.04;
export const COLOUR_POP = 2;
export const COLOUR_CALM = -2;
export const NONE_DIG = 1;
/** a driver of your colour asks for horses */
export const STAR_COST = 3_000;
export const STAR_POP = 2;
export const STAR_CALM = -2;
export const SNUB_DIG = 1;
/** years before another driver is offered, after one is sent away */
export const NO_STAR_YEARS = 8;
/** the driver races this many years, then retires rich */
export const RACES_YEARS = 12;
/** in September, the chance that he wins the great race of the Roman Games (a line in the log) */
export const WIN_YEAR = 0.5;
export const WIN_POP = 1;
/** the curse at the starting gate */
export const CHARM_COST = 300;
export const CHARM_PIETAS = 2;
export const CHARM_MERIT = 2;
export const FALL_CHARMED = 0.1;
export const FALL_FOUND = 0.1;
export const FALL_LOST = 0.3;
export const FALL_LAUGHED = 0.3;
export const HUNT_DIFF = 10;
export const HUNT_POP = 2;
export const HUNT_STRESS = 3;
export const LAUGH_CALM = -1;
/** the fall and the funeral */
export const TOMB_COST = 2_000;
export const TOMB_POP = 2;
export const BIER_POP = 3;
export const BIER_DIG = -2;
export const WREATH_STRESS = 2;
/** the masters of the factions */
export const MASTERS_COST = 8_000;
export const MASTERS_POP = 3;
export const HOLD_DIFF = 11;
export const HOLD_DIG = 2;
export const HOLD_POP = -3;
export const DOGS = 0.5;
export const DOGS_POP = 4;
/** an emperor's colour */
export const DINE_OP = 8;
export const DINE_DIG = -2;
export const PLEAD_OP = -3;
export const WEAR_OP = 6;
export const WEAR_DIG = -1;
export const HOLD_OUT_OP = -6;
export const HOLD_OUT_OP_BLUE = -15;
export const HOLD_OUT_DIG = 2;
export const WIT_DIFF = 11;
export const WIT_OP = 3;
export const WIT_FAIL_OP = -10;
/** the crowd */
export const CHEER_AT = 70;
export const HISS_AT = 15;
export const CHANT_YEARS = 5;
export const CHEER_POP = 3;
export const JEALOUS = 0.25;
export const JEALOUS_OP = -8;
export const BOW_OP = 4;
export const BOW_POP = 1;
export const BOW_DIG = 2;
export const SEAT_DIG = 1;
export const HISS_STRESS = 4;
export const COINS = 1_000;
export const COINS_POP = 2;
export const LEAVE_DIG = -1;
/** the bishop */
export const FORSWEAR_MERIT = 6;
export const FORSWEAR_STRESS = 3;
export const HIDE_SEEN = 0.3;
export const HIDE_MERIT = -8;
export const HIDE_CALM = -2;
export const OPEN_MERIT = -4;
export const OPEN_POP = 1;

const pct = (p: number) => `${Math.round(p * 100)}%`;
const fmt = (n: number) => fmtMoney(n);
const isColour = (v: unknown): v is Colour => COLOURS.includes(v as Colour);

// ————— who cheers what —————
/** The colour of the man now at the head of the house ('none' if he swore off them), or undefined if he has not chosen. */
export function colourOf(s: GameState): Colour | 'none' | undefined {
  if (s.sflags.circusOf !== s.playerId) return undefined;
  const c = s.sflags.circusColour;
  return c === 'none' || isColour(c) ? c : undefined;
}
const team = (s: GameState): Colour | undefined => { const c = colourOf(s); return isColour(c) ? c : undefined; };
/** The driver of your colour you know, while he still races. */
export function star(s: GameState): string | undefined {
  return team(s) && s.sflags.circusStar ? s.sflags.circusStar : undefined;
}
const starAge = (s: GameState) => (s.flags.circusStarAge ?? 20) + (s.year - (s.flags.circusStarSince ?? s.year));
const presiding = (s: GameState) => ['aedile', 'praetor', 'consul'].includes(player(s).currentOffice ?? '');
const officeName = (s: GameState) => ({ aedile: 'aedile', praetor: 'praetor', consul: 'consul' } as Record<string, string>)[player(s).currentOffice ?? ''] ?? 'magistrate';
/** a rival colour: the Greens' enemies are the Blues, and the other way round; the Reds' and the Whites' are each other */
const enemy = (c: Colour): Colour => ({ green: 'blue', blue: 'green', red: 'white', white: 'red' } as const)[c];

/** Emperors history gives a colour to: Gaius and Nero the Greens, Vitellius the Blues, Domitian his own Gold and Purple. */
const CAESARS: { hist: string; colour: Colour | 'purple'; from: number; to: number; text: string }[] = [
  { hist: 'caligula', colour: 'green', from: 37, to: 41,
    text: 'Gaius Caesar is given body and soul to the Greens. He dines in their stables and sometimes sleeps there; at one party he gave their driver Eutychus two million sesterces; his horse Incitatus has a stall of marble, a manger of ivory and purple blankets, and the day before a race soldiers go through the streets round its stable ordering silence, so that it can sleep.' },
  { hist: 'nero_f', colour: 'green', from: 54, to: 68,
    text: 'Nero cheers the Greens and drives for them himself, in a green tunic, on sand strewn with green copper dust so that the whole Circus wears his colour.' },
  { hist: 'vitellius', colour: 'blue', from: 69, to: 69,
    text: 'Vitellius is a Blue, and he has had men of the common people put to death for speaking against the Blues, sure that they meant it against himself.' },
  { hist: 'domitian', colour: 'purple', from: 81, to: 96,
    text: 'Domitian has added two colours of his own to the four, the Gold and the Purple, with their own drivers in gold and purple tunics, and the Senate is expected to cheer them.' },
];
/** the Nero of the AD 68 start is seated without a history key (his death is told by imperialBeats.ts), so know him by name */
const histOf = (p: Person) => p.hist ?? (p.praenomen === 'Nero' && p.nomen === 'Claudius' ? 'nero_f' : undefined);
/** the emperor in the imperial box, if he is not you (a player who reigns is not asked about his own colour or bowed to) */
const caesarOf = (s: GameState): Person | undefined => { const pr = reigningPrinceps(s); return pr && pr.id !== s.playerId ? pr : undefined; };
export function caesarNow(s: GameState) {
  const pr = caesarOf(s);
  return pr && caesarInRome(s, pr) ? CAESARS.find((c) => c.hist === histOf(pr) && s.year >= c.from && s.year <= c.to) : undefined;
}
const caesarName = (s: GameState) => { const pr = caesarOf(s); return pr ? shortName(pr) : 'Caesar'; };
const caesarOp = (s: GameState, d: number, why: string) => {
  const pr = caesarOf(s);
  if (!pr) return '';
  addOpinion(pr, d, why);
  return `${shortName(pr)}'s opinion of you ${sgn(d)}`;
};

// ————— names for drivers: slaves and freedmen of the stables, Greek and Latin —————
const DRIVERS = ['Hierax', 'Anicetus', 'Polynices', 'Callidromus', 'Fuscus', 'Crescens', 'Aquilo', 'Lucidus', 'Florus', 'Eutyches',
  'Pyrrhus', 'Corax', 'Nicephorus', 'Thallus', 'Victor', 'Celer', 'Hilarus', 'Phosphorus', 'Epaphras', 'Musclosus'];
const HORSES = ['Tuscus', 'Aquilo', 'Hirpinus', 'Passerinus', 'Victor', 'Pompeianus', 'Delicatus', 'Cotynus', 'Ingenuus', 'Glaucus',
  'Corax', 'Callidromus', 'Arbustus', 'Ferox', 'Lucidus', 'Polydoxus'];

// ————— the month —————
interface Made { eventId: string; ctx: Ctx }
export function circusMonthly(s: GameState): void {
  const pc = player(s);
  if (s.gameOver || !pc?.alive || pc.exiled || s.year < COLOURS_FROM) return;
  if (s.plays) { inPlay(s); return; }
  const st = star(s);
  // the driver's career runs on whether or not you are in Rome
  if (st) {
    if (s.year - (s.flags.circusStarSince ?? s.year) >= RACES_YEARS) {
      log(s, `${st}, who drove for ${NAME[team(s)!]}, retires from the Circus at ${starAge(s)}, rich, with ${s.flags.circusStarWins ?? 0} victories.`, 'info');
      endStar(s);
    } else if (s.month === 8 && chance(s, WIN_YEAR)) {
      s.flags.circusStarWins = (s.flags.circusStarWins ?? 0) + randInt(s, 20, 60);
      if (atLeisure(s)) {
        const pop = s.flags.circusStarPatron ? fx.popularity(s, WIN_POP) : '';
        log(s, fx.join(`${st} wins the great race of the Roman Games for ${NAME[team(s)!]}, and the men of your colour chant your name with his`, pop), 'info');
      }
    }
  }
  if (s.pending.length || !atLeisure(s) || age(s, pc) < 16) return;
  // a curse that worked: the fall comes in its month
  if (st && s.flags.circusFallAt !== undefined && s.stats.monthsPlayed >= s.flags.circusFallAt) {
    delete s.flags.circusFallAt;
    s.flags.circusAt = s.stats.monthsPlayed;
    s.pending.push({ eventId: 'circus_crash', ctx: { name: st, age: starAge(s), wins: s.flags.circusStarWins ?? 0, patron: s.flags.circusStarPatron ? 1 : 0 } });
    return;
  }
  if (colourOf(s) === undefined) {
    if (!waits(s, 'circus') && chance(s, s.flags.raceMonth !== undefined ? CHOOSE : CHOOSE_COLD)) { s.flags.circusAt = s.stats.monthsPlayed; s.pending.push({ eventId: 'circus_colour', ctx: {} }); }
    return;
  }
  if (s.stats.monthsPlayed - (s.flags.circusAt ?? -999) < GAP || !chance(s, MONTHLY)) return;
  const open: { w: number; make: () => Made }[] = [];
  const col = team(s);
  if (presiding(s) && s.flags.circusMastersYr !== s.year) open.push({ w: 5, make: () => { s.flags.circusMastersYr = s.year; return { eventId: 'circus_masters', ctx: {} }; } });
  const cz = caesarNow(s);
  if (cz && s.flags[`circusCaesar_${cz.hist}`] === undefined) {
    open.push({ w: 5, make: () => {
      s.flags[`circusCaesar_${cz.hist}`] = s.year;
      return { eventId: col && col === cz.colour ? 'circus_caesar_dine' : 'circus_caesar_ask', ctx: { hist: cz.hist } };
    } });
  }
  if (col && !st && s.year - (s.flags.circusNoStar ?? -999) >= NO_STAR_YEARS) {
    open.push({ w: 3, make: () => {
      const last = s.flags.circusLastName;
      const pool = DRIVERS.filter((_, i) => i !== last);
      const name = pick(s, pool);
      s.flags.circusLastName = DRIVERS.indexOf(name);
      return { eventId: 'circus_star', ctx: { name, age: randInt(s, 18, 23), wins: randInt(s, 30, 90) } };
    } });
  }
  if (st && s.flags.circusFallAt === undefined && !s.flags.circusCursed) {
    open.push({ w: 2, make: () => {
      s.flags.circusCursed = 1;
      const [a, b, c] = [pick(s, HORSES), pick(s, HORSES), pick(s, HORSES)];
      return { eventId: 'circus_curse', ctx: { name: st, horses: [...new Set([a, b, c])].join(', ') } };
    } });
  }
  if (s.year - (s.flags.circusChantYr ?? -999) >= CHANT_YEARS) {
    // the crowd's chant and hiss are for a subject: the man in the imperial box hears acclamations of another kind
    const subject = !(imperialNames(s) && s.princepsId === s.playerId);
    if (subject && s.player.popularity >= CHEER_AT) open.push({ w: 2, make: () => { s.flags.circusChantYr = s.year; return { eventId: 'circus_cheer', ctx: {} }; } });
    else if (subject && s.player.popularity <= HISS_AT) open.push({ w: 2, make: () => { s.flags.circusChantYr = s.year; return { eventId: 'circus_hiss', ctx: { v: tellIndex(s, 'circus_hiss', [0, 1, 2, 3]) } }; } });
  }
  if (col && isChristian(s) && s.year >= 200 && !s.flags.circusBishop) open.push({ w: 3, make: () => { s.flags.circusBishop = s.year; return { eventId: 'circus_bishop', ctx: {} }; } });
  const sc = weightedPick(s, open, (x) => x.w);
  if (!sc) return;
  s.flags.circusAt = s.stats.monthsPlayed;
  s.pending.push(sc.make());
}

/** While the races are played (quadrigae.ts, R723) the colour, the driver, his fall, the crowd and Caesar's colour are all met
 *  in the Circus itself. Only what happens elsewhere still comes to his door: the masters of the companies, and the bishop. */
function inPlay(s: GameState): void {
  if (s.pending.length || !atLeisure(s) || age(s, player(s)) < 16 || s.stats.monthsPlayed - (s.flags.circusAt ?? -999) < GAP || !chance(s, MONTHLY)) return;
  if (presiding(s) && s.flags.circusMastersYr !== s.year) { s.flags.circusMastersYr = s.year; s.flags.circusAt = s.stats.monthsPlayed; s.pending.push({ eventId: 'circus_masters', ctx: {} }); }
  else if (team(s) && isChristian(s) && s.year >= 200 && !s.flags.circusBishop) { s.flags.circusBishop = s.year; s.flags.circusAt = s.stats.monthsPlayed; s.pending.push({ eventId: 'circus_bishop', ctx: {} }); }
}

export function endStar(s: GameState): void {
  delete s.sflags.circusStar;
  for (const k of ['circusStarAge', 'circusStarWins', 'circusStarSince', 'circusStarPatron', 'circusFallAt', 'circusCursed']) delete s.flags[k];
}
export function setColour(s: GameState, c: Colour | 'none'): void { s.sflags.circusColour = c; s.sflags.circusOf = s.playerId; }

// ————— the choice of a colour —————
function chooseText(s: GameState): string {
  const games = s.month === 8 ? 'the Roman Games' : 'a day of races';
  const people = crowdColour(s) ? ' Under the emperors the Greens have become the crowd\'s colour.' : '';
  const late = s.year >= 380 ? '\n\nMen say that for the Roman people the Circus is temple, home, assembly and the whole of their hopes, and on a race day the city stands empty.' : '';
  return `It is ${games}, and the Circus Maximus is full from the starting gates to the turning post: ${s.year >= -46 ? 'a hundred and fifty thousand people on the benches' : 'the whole city on wooden benches and on the slopes behind them'}, and the dust already rising from the track. ${four(s) ? 'Four' : 'Two'} companies own the horses, the stables and the drivers, and hire them out to the magistrates who give the games: the Reds${four(s) ? ', the Whites, the Greens and the Blues' : ' and the Whites'}. Every man on the benches wears or waves his colour.${people}${late}\n\nYour friends have kept you a place among their own, and they want to know which colour is yours. A man chooses once.`;
}
const colourHint = (s: GameState, c: Colour) => (c === 'green' && crowdColour(s) ? `Popularity ${sgn(COLOUR_POP)} (the crowd's colour); stress ${sgn(COLOUR_CALM)}` : `Stress ${sgn(COLOUR_CALM)}`);
function chooseColour(s: GameState, c: Colour): string {
  setColour(s, c);
  const pop = c === 'green' && crowdColour(s) ? fx.popularity(s, COLOUR_POP) : '';
  const line = {
    green: 'You stand up in green with the rest of the benches, and the roar when the Greens come out of the gates takes the breath out of you',
    blue: 'You take a blue cloth from your friend\'s hand and wave it with the men round you, and when the Blues come round the turning post first you find you are on your feet, shouting',
    red: four(s) ? 'The Reds, then, the oldest of the colours, and the smallest crowd: the men on the benches near you clap you on the back as if you had come home' : 'The Reds, then: the men on the benches near you clap you on the back as if you had come home',
    white: four(s) ? 'The Whites, the least of the colours, always somebody\'s second: the men near you look at you as if you had chosen a wife for love' : 'The Whites, then: you take a white cloth from your friend\'s hand and wave it with the men round you',
  }[c];
  return fx.join(line, pop, fx.stress(s, COLOUR_CALM));
}

// ————— the driver —————
const NAME_OF = (c: Ctx) => String(c.name ?? 'the driver');
function starText(s: GameState, c: Ctx): string {
  const col = team(s) ?? 'green';
  const era = s.year >= 95 && s.year <= 99 ? '\n\nScorpus died at the turning post a little while ago, twenty-six years old with 2,048 victories, and the Circus wants a new hero.'
    : s.year >= 135 && s.year <= 146 ? '\n\nDiocles the Lusitanian has won more than a thousand races and is richer than most senators, and every boy in the stables means to be the next.'
    : '';
  return `${NAME_OF(c)}, a driver for ${NAME[col]}, is ${c.age} years old and has won ${c.wins} races in two seasons. He was born a slave in the stables, and the master of the faction has given him a four-horse team at last. He stands in your atrium in his ${TUNIC[col]} tunic, with the leather bands still wound round his chest and the curved knife at his belt that cuts a driver free of the reins when he falls.\n\nHe asks whether ${isPrinceps(s) ? 'Caesar' : manOfYourRank(s)} will put his name behind him. The horses that win the great races come from Spain and Cappadocia, and cost more than the faction will spend on a boy.${era}`;
}

// ————— the curse at the gates —————
const charmLabel = (s: GameState) => (ritesBanned(s)
  ? 'Pay a holy man to pray over the horses and bless the stables.'
  : 'Pay a haruspex to undo it: a sacrifice, and a counter-charm buried at the turning post.');
const charmFaith = (s: GameState) => (ritesBanned(s) ? `${meritGain(s, CHARM_MERIT) ? `; standing in the Church ${sgn(meritGain(s, CHARM_MERIT))}` : ''}` : `; pietas ${sgn(CHARM_PIETAS)}`);
/** in the month after the curse, the roll that says whether he falls within the year */
function scheduleFall(s: GameState, p: number): boolean {
  if (!chance(s, p)) return false;
  s.flags.circusFallAt = s.stats.monthsPlayed + randInt(s, 2, 10);
  return true;
}

// ————— the masters of the factions —————
const dogsLabel = (s: GameState) => (s.year >= 55 ? 'Train dogs to pull the chariots, as Aulus Fabricius did under Nero.' : 'Train dogs to pull the chariots, and see who laughs.');

// ————— the emperor's colour —————
const CZ = (c: Ctx) => CAESARS.find((x) => x.hist === c.hist) ?? CAESARS[0];
const theirColour = (c: Ctx) => { const cz = CZ(c); return cz.colour === 'purple' ? 'the Purple' : NAME[cz.colour]; };
const holdOutOp = (c: Ctx) => (CZ(c).hist === 'vitellius' ? HOLD_OUT_OP_BLUE : HOLD_OUT_OP);
const yours = (s: GameState) => { const c = colourOf(s); return isColour(c) ? NAME[c] : 'no colour at all'; };

// ————— the crowd —————
const underCaesar = (s: GameState) => !!caesarOf(s);
/** Caesar is in his box: he reigns, he is not you, and he is in Rome (engine/presence.ts) */
const boxed = (s: GameState): boolean => underCaesar(s) && caesarInRome(s, s.people[s.princepsId!]);
const bowLabel = (s: GameState) => (boxed(s) ? 'Turn to the imperial box and bow, as if they cheered Caesar.' : 'Turn to the consuls\' seats and bow, as a modest man should.');
const bowHint = (s: GameState) => (boxed(s) ? `${caesarName(s)}'s opinion of you ${sgn(BOW_OP)}; popularity ${sgn(BOW_POP)}` : `Dignitas ${sgn(BOW_DIG)}`);

const DEFS: Record<string, EventDef> = {
  circus_colour: {
    id: 'circus_colour', image: '🏇', title: () => 'Your Colour',
    valid: (s) => atLeisure(s) && colourOf(s) === undefined,
    text: (s) => chooseText(s),
    options: [
      { label: 'The Greens.', hidden: (s) => !four(s), blocked: twoOnly, hint: (s) => colourHint(s, 'green'), effect: (s) => chooseColour(s, 'green') },
      { label: 'The Blues.', hidden: (s) => !four(s), blocked: twoOnly, hint: (s) => colourHint(s, 'blue'), effect: (s) => chooseColour(s, 'blue') },
      { label: 'The Reds.', hint: (s) => colourHint(s, 'red'), effect: (s) => chooseColour(s, 'red') },
      { label: 'The Whites.', hint: (s) => colourHint(s, 'white'), effect: (s) => chooseColour(s, 'white') },
      { label: 'None: you cannot see why grown men love a coloured tunic.',
        labelFn: (s) => (s.year >= 107 ? 'None: like Pliny, you cannot see why grown men love a rag.' : 'None: you cannot see why grown men love a coloured tunic.'),
        hint: () => `Dignitas ${sgn(NONE_DIG)}; no more scenes of the colours`,
        effect: (s) => { setColour(s, 'none'); return fx.join('You watch the first race, and then the people watching it, and go home before the seventh. Your friends think you very grand; the old senators think you very sound', fx.dignitas(s, NONE_DIG)); } },
    ],
  },
  circus_star: {
    id: 'circus_star', image: '🏇', title: (_s, c) => `${NAME_OF(c)} Asks for Horses`,
    valid: (s) => atLeisure(s) && !!team(s) && !star(s),
    text: (s, c) => starText(s, c),
    options: [
      { label: 'Put your name behind him, and pay for the horses.',
        hint: () => `−${fmt(STAR_COST)} denarii; popularity ${sgn(STAR_POP)}; his wins at the Roman Games will add popularity ${sgn(WIN_POP)}`,
        blocked: (s) => (s.player.money < STAR_COST ? `You need ${fmt(STAR_COST)} denarii` : null),
        effect: (s, c) => {
          s.sflags.circusStar = NAME_OF(c); s.flags.circusStarAge = Number(c.age) || 20; s.flags.circusStarWins = Number(c.wins) || 0;
          s.flags.circusStarSince = s.year; s.flags.circusStarPatron = 1;
          return fx.join(`Four Spanish greys come up from the coast in the spring, and ${NAME_OF(c)} kisses their noses in front of the whole stable. The men of your colour learn your name`, fx.money(s, -STAR_COST), fx.popularity(s, STAR_POP));
        } },
      { label: 'Cheer him from the benches, and leave the horses to his master.',
        hint: () => `Stress ${sgn(STAR_CALM)}; you follow his races`,
        effect: (s, c) => {
          s.sflags.circusStar = NAME_OF(c); s.flags.circusStarAge = Number(c.age) || 20; s.flags.circusStarWins = Number(c.wins) || 0;
          s.flags.circusStarSince = s.year; s.flags.circusStarPatron = 0;
          return fx.join(`You give him a cup of wine and your good wishes, and from then on you look for his ${TUNIC[team(s) ?? 'green']} at the gates before any other`, fx.stress(s, STAR_CALM));
        } },
      { label: 'Send him away: a senator does not keep company with drivers.',
        labelFn: (s) => (isSenator(s) ? 'Send him away: a senator does not keep company with drivers.' : wellBorn(s) ? 'Send him away: a man of your house does not keep company with drivers.' : 'Send him away: you have a name to make, and drivers will not make it.'),
        hint: () => `Dignitas ${sgn(SNUB_DIG)}; no driver will ask again for ${NO_STAR_YEARS} years`,
        effect: (s, c) => { s.flags.circusNoStar = s.year; return fx.join(`Your steward sees ${NAME_OF(c)} to the door. ${player(s).senator ? 'The old men of the Senate approve' : 'The old men on the steps approve'}`, fx.dignitas(s, SNUB_DIG)); } },
    ],
  },
  circus_curse: {
    id: 'circus_curse', image: '📜', title: (_s, c) => `A Curse on ${NAME_OF(c)}`,
    valid: (s, c) => atLeisure(s) && star(s) === NAME_OF(c),
    text: (s, c) => {
      const col = team(s) ?? 'green';
      return `A stable boy brings you a thin sheet of lead, folded small and pierced through with a nail, that the sweepers dug up under the starting gates. Scratched on it, in bad Greek and worse Latin:\n\n"I call on you, spirits below: bind ${NAME_OF(c)}, driver of ${NAME[col]}, and his horses ${c.horses}. Bind their legs, their running, their strength and their eyes, so that they cannot see, and stumble at the turning post, and fall, and drag him."\n\nThe men of ${NAME[enemy(col)]} swear by every god they know nothing of it. ${NAME_OF(c)} has not slept since he heard.`;
    },
    options: [
      { label: 'Pay a haruspex to undo it.', labelFn: (s) => charmLabel(s),
        hint: (s) => `−${fmt(CHARM_COST)} denarii${charmFaith(s)}; his chance of a fall this year ${pct(FALL_CHARMED)}`,
        blocked: (s) => (s.player.money < CHARM_COST ? `You need ${fmt(CHARM_COST)} denarii` : null),
        effect: (s, c) => {
          const faith = ritesBanned(s) ? merit(s, CHARM_MERIT) : pietas(s, CHARM_PIETAS);
          scheduleFall(s, FALL_CHARMED);
          return fx.join(ritesBanned(s) ? `The holy man prays over the horses and sprinkles the stalls, and ${NAME_OF(c)} sleeps that night` : `A black lamb is killed at the turning post, and a tablet of your own goes into the ground beside it, binding the binder. ${NAME_OF(c)} sleeps that night`, fx.money(s, -CHARM_COST), faith);
        } },
      { label: 'Find the man who buried it.',
        hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', HUNT_DIFF))}: you find him, and the men of your colour cheer you (popularity ${sgn(HUNT_POP)}; his chance of a fall this year ${pct(FALL_FOUND)}); otherwise stress ${sgn(HUNT_STRESS)} and his chance of a fall ${pct(FALL_LOST)}`,
        effect: (s) => {
          const col = team(s) ?? 'green';
          if (chance(s, fx.checkChance(s, 'intrigue', HUNT_DIFF))) {
            scheduleFall(s, FALL_FOUND);
            return fx.join(`Your freedmen find him in a wine shop by the Circus: a sorcerer paid by a stable hand of ${NAME[enemy(col)]}. The tablet is dug up from where he buried two more, and the men of your colour carry him round the stables on a pole`, fx.popularity(s, HUNT_POP));
          }
          scheduleFall(s, FALL_LOST);
          return fx.join('Your freedmen ask in every wine shop round the Circus, and come back with nothing but the bill', fx.stress(s, HUNT_STRESS));
        } },
      { label: 'Laugh at it: lead cannot make a horse stumble.',
        hint: () => `Stress ${sgn(LAUGH_CALM)}; his chance of a fall this year ${pct(FALL_LAUGHED)}`,
        effect: (s, c) => { scheduleFall(s, FALL_LAUGHED); return fx.join(`You throw the tablet in the brazier and tell ${NAME_OF(c)} to drive his horses, not his fears`, fx.stress(s, LAUGH_CALM)); } },
    ],
  },
  circus_crash: {
    id: 'circus_crash', image: '🏇', title: (_s, c) => `${NAME_OF(c)} Falls at the Turning Post`,
    valid: (s, c) => atLeisure(s) && star(s) === NAME_OF(c),
    text: (s, c) => {
      const col = team(s) ?? 'green';
      const felix = col === 'red' && s.year < -27 ? '\n\nWhen Felix of the Reds was burned, one of his partisans threw himself on the pyre; the other colours said the perfumes overcame him. Tonight the men of the Reds look at the fire as if one of them might.' : '';
      const martial = s.year >= 96 ? '\n\nMartial wrote of Scorpus that envious Lachesis, counting his victories, took him for an old man.' : '';
      return `In the seventh lap ${NAME_OF(c)} takes the turning post too close. The inside wheel catches the stone, the chariot goes over, and the horses drag him a length of the course, wound in the reins, before he can get the knife to them. They carry him out under the benches. He dies that night, ${c.age} years old, with ${c.wins} victories.${felix}${martial}\n\nThe men of ${NAME[col]} want him buried like a consul.`;
    },
    options: [
      { label: 'Raise him a tomb with his victories carved on it.',
        hint: () => `−${fmt(TOMB_COST)} denarii; popularity ${sgn(TOMB_POP)}`,
        blocked: (s) => (s.player.money < TOMB_COST ? `You need ${fmt(TOMB_COST)} denarii` : null),
        effect: (s, c) => { endStar(s); return fx.join(`A tomb on the Flaminian Way, with ${NAME_OF(c)} in relief standing in his chariot and every victory counted on the stone. The men of your colour leave wreaths on it every race day`, fx.money(s, -TOMB_COST), fx.popularity(s, TOMB_POP)); } },
      { label: 'Walk behind his bier with the men of your colour.',
        hint: () => `Popularity ${sgn(BIER_POP)}; dignitas ${sgn(BIER_DIG)}`,
        effect: (s, c) => { endStar(s); return fx.join(`You walk bareheaded behind ${NAME_OF(c)} with the stable hands and the drivers, and the crowd at the gate makes room for you. The Senate hears of it`, fx.popularity(s, BIER_POP), fx.dignitas(s, BIER_DIG)); } },
      { label: 'Send a wreath, and stay away.',
        hint: () => `Stress ${sgn(WREATH_STRESS)}`,
        effect: (s, c) => { endStar(s); return fx.join(`Your wreath goes on the pyre with the others. You find you think of ${NAME_OF(c)} more than you expected to`, fx.stress(s, WREATH_STRESS)); } },
    ],
  },
  circus_masters: {
    id: 'circus_masters', image: '🏟', title: () => 'The Masters of the Colours',
    valid: (s) => atLeisure(s) && presiding(s),
    text: (s) => {
      const fab = s.year >= 55 ? '\n\nEveryone remembers what Aulus Fabricius did as praetor under Nero: he refused their price and trained dogs to pull the chariots, and the Reds and the Whites came running back at once; the Greens and the Blues held out until the emperor put up the prizes himself.' : '';
      return `The masters of the ${four(s) ? 'four' : 'two'} colours call on you together, in good togas, as men who own a thousand horses can afford. As ${officeName(s)} you are giving games, and they want ${fmt(MASTERS_COST)} denarii for their teams, twice what the last man paid, and they will not race a single heat for less. Without them there are no races, and without races your games are a fair with a play in it.${fab}`;
    },
    options: [
      { label: 'Pay their price.',
        hint: () => `−${fmt(MASTERS_COST)} denarii; popularity ${sgn(MASTERS_POP)}`,
        blocked: (s) => (s.player.money < MASTERS_COST ? `You need ${fmt(MASTERS_COST)} denarii` : null),
        effect: (s) => fx.join('You pay, and the races of your games are the best in years: twenty-four heats, and a crash at the turning post that the city talks about for a month', fx.money(s, -MASTERS_COST), fx.popularity(s, MASTERS_POP)) },
      { label: 'Hold out: the Reds and the Whites will race for the old fee, and the others will come round.',
        labelFn: (s) => (four(s) ? 'Hold out: the Reds and the Whites will race for the old fee, and the others will come round.' : 'Hold out: one of the two will race for the old fee, and the other will come round.'),
        hint: (s) => `Intrigue check ${pct(fx.checkChance(s, 'intrigue', HOLD_DIFF))}: they come round (dignitas ${sgn(HOLD_DIG)}); otherwise half-empty races (popularity ${sgn(HOLD_POP)})`,
        effect: (s) => (chance(s, fx.checkChance(s, 'intrigue', HOLD_DIFF))
          ? fx.join(!four(s) ? 'You let it be known that the Whites have signed, and that private men will bring their own cars against them. The master of the Reds is back in your atrium by the next morning, at the old fee' : 'You let it be known that the Reds and the Whites have signed, and that their drivers will have the Greens\' and the Blues\' best heats. The other two masters are back in your atrium by the next morning, at the old fee', fx.dignitas(s, HOLD_DIG))
          : fx.join(!four(s) ? 'The Reds stay away. The Whites race each other all afternoon, and the crowd jeers every heat' : 'The Greens and the Blues stay away. The Reds and the Whites race each other all afternoon, and the crowd jeers every heat', fx.popularity(s, HOLD_POP))) },
      { label: 'Train dogs to pull the chariots.', labelFn: (s) => dogsLabel(s),
        hint: () => `${pct(DOGS)}: the city laughs with you and the masters give in (popularity ${sgn(DOGS_POP)}); otherwise it laughs at you (popularity ${sgn(-DOGS_POP)})`,
        effect: (s) => (chance(s, DOGS)
          ? fx.join('The dogs come out of the gates in harness, yapping, and the Circus laughs until it cries. By the end of the day the masters of the colours have sent word that their teams will race for whatever you think fair', fx.popularity(s, DOGS_POP))
          : fx.join('The dogs come out of the gates, see the crowd, and lie down. The Circus laughs for a month, and not with you', fx.popularity(s, -DOGS_POP))) },
    ],
  },
  circus_caesar_dine: {
    id: 'circus_caesar_dine', image: '👑', title: (s) => `Dinner in the Stables with ${caesarName(s)}`,
    valid: (s, c) => atLeisure(s) && caesarNow(s)?.hist === c.hist,
    text: (_s, c) => `${CZ(c).text}\n\nYour colour is his colour, and he has heard it. Tonight he dines in the stables of ${theirColour(c)}, on couches among the stalls with the drivers and the grooms, and you are asked.`,
    options: [
      { label: 'Go, and drink with the drivers.',
        hint: (s) => `${caesarName(s)}'s opinion of you ${sgn(DINE_OP)}; dignitas ${sgn(DINE_DIG)}`,
        effect: (s) => fx.join(`You dine among the horses with ${caesarName(s)}, who knows every driver's victories by heart and makes you drink a toast to each. The Senate hears where you spent the night`, caesarOp(s, DINE_OP, 'you dined in the stables'), fx.dignitas(s, DINE_DIG)) },
      { label: 'Plead a fever.',
        hint: (s) => `${caesarName(s)}'s opinion of you ${sgn(PLEAD_OP)}`,
        effect: (s) => fx.join('Your letter of regret goes to the stables with a doctor\'s note. Caesar reads it aloud to the drivers, who laugh', caesarOp(s, PLEAD_OP, 'you would not dine in the stables')) },
    ],
  },
  circus_caesar_ask: {
    id: 'circus_caesar_ask', image: '👑', title: (s) => `${caesarName(s)} Asks About Your Colour`,
    valid: (s, c) => atLeisure(s) && caesarNow(s)?.hist === c.hist,
    text: (s, c) => `${CZ(c).text}\n\nAt the races ${caesarName(s)} leans out of the imperial box, in front of the whole Senate, and asks you why a man of sense would cheer ${yours(s)}, when he could cheer ${theirColour(c)}.`,
    options: [
      { label: 'Wear his colour today.',
        labelFn: (_s, c) => `Cheer ${theirColour(c)} today.`,
        hint: (s) => `${caesarName(s)}'s opinion of you ${sgn(WEAR_OP)}; dignitas ${sgn(WEAR_DIG)}`,
        effect: (s, c) => fx.join(`You cheer ${theirColour(c)} all afternoon. ${caesarName(s)} sends you a cup of wine; the men of your own colour see it`, caesarOp(s, WEAR_OP, 'you cheered his colour'), fx.dignitas(s, WEAR_DIG)) },
      { label: 'Hold to your colour, politely.',
        hint: (s, c) => `${caesarName(s)}'s opinion of you ${sgn(holdOutOp(c))}; dignitas ${sgn(HOLD_OUT_DIG)}`,
        effect: (s, c) => fx.join(`"A man keeps his colour as he keeps his wife, Caesar." ${caesarName(s)} looks at you a long moment and turns back to the track. The old senators near you sit a little straighter`, caesarOp(s, holdOutOp(c), 'you would not cheer his colour'), fx.dignitas(s, HOLD_OUT_DIG)) },
      { label: 'Answer with a joke.',
        hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', WIT_DIFF))}: he laughs (his opinion ${sgn(WIT_OP)}); otherwise his opinion ${sgn(WIT_FAIL_OP)}`,
        effect: (s) => (chance(s, fx.checkChance(s, 'oratory', WIT_DIFF))
          ? fx.join('"I cheer the losers, Caesar, so that someone in Rome is always disappointed but me." He laughs, and repeats it to the box', caesarOp(s, WIT_OP, 'you made him laugh at the races'))
          : fx.join('The joke dies before it reaches the box. Caesar does not ask you anything again that day', caesarOp(s, WIT_FAIL_OP, 'a joke at the races fell flat'))) },
    ],
  },
  circus_cheer: {
    id: 'circus_cheer', image: '📣', title: () => 'The Circus Chants Your Name',
    valid: (s) => atLeisure(s),
    text: (s) => {
      const curio = !boxed(s) && s.year > -59 ? '\n\nIn the year Caesar was first consul, the crowd at a show of gladiators stood up for young Curio and met Caesar in silence, and every man in Rome knew what it meant.' : '';
      const box = boxed(s) ? ` In the imperial box ${caesarName(s)} turns his head to see whom they are cheering.` : '';
      return `You come into the Circus late, ${isSenator(s) ? 'along the front of the senators\' seats' : 'climbing to your bench'}, and someone on the benches sees you. The chant starts by the starting gates and runs the length of the course: your name, over and over, from a hundred thousand throats.${box}${curio}`;
    },
    options: [
      { label: 'Stand and raise your hand to them.',
        hint: (s) => `Popularity ${sgn(CHEER_POP)}${boxed(s) ? `; ${pct(JEALOUS)} ${caesarName(s)} does not like it (his opinion ${sgn(JEALOUS_OP)})` : ''}`,
        effect: (s) => {
          const jealous = boxed(s) && chance(s, JEALOUS);
          return fx.join('You raise your hand, and the roar doubles', fx.popularity(s, CHEER_POP), jealous ? fx.join('Caesar watches it with no expression at all', caesarOp(s, JEALOUS_OP, 'the Circus cheered you')) : '');
        } },
      { label: 'Turn and bow to the box.', labelFn: (s) => bowLabel(s),
        hint: (s) => bowHint(s),
        effect: (s) => (boxed(s)
          ? fx.join('You turn to the imperial box and bow low, and the crowd, a little puzzled, cheers Caesar', caesarOp(s, BOW_OP, 'you turned the cheers to him'), fx.popularity(s, BOW_POP))
          : fx.join('You bow to the consuls\' seats and sit down. The old senators like it better than the crowd does', fx.dignitas(s, BOW_DIG))) },
      { label: 'Take your seat and watch the track.',
        hint: () => `Dignitas ${sgn(SEAT_DIG)}`,
        effect: (s) => fx.join('You sit down without a sign, and the chant dies away into the noise of the gates opening', fx.dignitas(s, SEAT_DIG)) },
    ],
  },
  circus_hiss: {
    id: 'circus_hiss', image: '📣', title: () => 'The Circus Hisses You',
    valid: (s) => atLeisure(s),
    text: (s, c) => { const way = isSenator(s) ? 'along the front of the senators\' seats' : 'by the steps near the starting gates'; return [
      `You come into the Circus ${way}, and the benches by the starting gates see you. The hissing starts there and runs along the course after you like a wind through reeds, and somebody throws a fig.`,
      `You come in ${way}, and it goes quiet. You had been quite pleased with that, for three steps or so. Then it begins at the back, with one man, and by the time you have found your cushion there are forty thousand of them.`,
      `They have a song about you. You come in ${way}, and the far side of the course gets up and sings it, and the near side hisses in the places where there is a rest. It is not a bad tune.`,
      `You come in ${way}, and a child points at you, and his father tells him who you are. You do not hear what he says. The child begins to hiss, and then the bench does, and then the Circus.`][Number(c.v ?? 0) % 4]; },
    options: [
      { label: 'Sit it out, and watch the track.',
        hint: () => `Stress ${sgn(HISS_STRESS)}`,
        effect: (s) => fx.join('You sit through three races with your face like a mask, and the hissing tires before you do', fx.stress(s, HISS_STRESS)) },
      { label: 'Throw coins to the benches.',
        hint: () => `−${fmt(COINS)} denarii; popularity ${sgn(COINS_POP)}`,
        blocked: (s) => (s.player.money < COINS ? `You need ${fmt(COINS)} denarii` : null),
        effect: (s) => fx.join('Your slaves throw handfuls of coins up into the benches, and the hissing turns into a scramble, and then into something like a cheer', fx.money(s, -COINS), fx.popularity(s, COINS_POP)) },
      { label: 'Leave before the first race.',
        hint: () => `Dignitas ${sgn(LEAVE_DIG)}`,
        effect: (s) => fx.join('You go out the way you came in, and the hissing follows you to the street', fx.dignitas(s, LEAVE_DIG)) },
    ],
  },
  circus_bishop: {
    id: 'circus_bishop', image: '⛪', title: () => 'The Bishop Preaches Against the Races',
    valid: (s) => atLeisure(s) && isChristian(s) && !!team(s),
    text: (s) => `On the Lord's day the bishop preaches against the Circus. At your baptism, he says, you renounced the devil and his pomp, and what is the Circus but his pomp: the images of the gods carried round the track before the races, the shrieking, the madness, the curses, men who swear by a coloured tunic as they should swear by God. He looks along the benches of the faithful as he speaks, and his eye finds you, and the ${TUNIC[team(s) ?? 'green']} thread at your wrist.`,
    options: [
      { label: 'Give up the races.',
        hint: (s) => `${meritGain(s, FORSWEAR_MERIT) ? `Standing in the Church ${sgn(meritGain(s, FORSWEAR_MERIT))}; ` : ''}stress ${sgn(FORSWEAR_STRESS)}; no more scenes of the colours`,
        effect: (s) => { setColour(s, 'none'); endStar(s); return fx.join('You cut the thread from your wrist. On race days you hear the roar from the Circus across the whole city, and stay at home', merit(s, FORSWEAR_MERIT), fx.stress(s, FORSWEAR_STRESS)); } },
      { label: 'Go on going, and sit where the clergy cannot see you.',
        hint: (s) => `${pct(HIDE_SEEN)} you are seen${meritGain(s, HIDE_MERIT) ? ` (standing in the Church ${sgn(meritGain(s, HIDE_MERIT))})` : ''}; otherwise stress ${sgn(HIDE_CALM)}`,
        effect: (s) => (chance(s, HIDE_SEEN)
          ? fx.join('A deacon sits three rows behind you at the Roman Games, and the bishop knows by the Lord\'s day', merit(s, HIDE_MERIT))
          : fx.join('You sit high up among strangers, under a hood, and nobody from the church sees you', fx.stress(s, HIDE_CALM))) },
      { label: 'Go openly: a man may love God and his colour.',
        hint: (s) => `${meritGain(s, OPEN_MERIT) ? `Standing in the Church ${sgn(meritGain(s, OPEN_MERIT))}; ` : ''}popularity ${sgn(OPEN_POP)}`,
        effect: (s) => fx.join('You go to the races in your colour, as before. The bishop does not greet you at the door; the men on the benches do', merit(s, OPEN_MERIT), fx.popularity(s, OPEN_POP)) },
    ],
  },
};
Object.assign(EVENTS, DEFS);

/** for tests and the guard lists: every event this module registers */
export const CIRCUS_IDS = Object.keys(DEFS);
