import { homeRitesBanned, ritesBanned, ritesShut, ritesUnpaid } from './riteLaw';
import { dictatorCaesar } from './rulerWords';
import { hasSlaves } from './house';
import { imperialNames } from './factionNames';
import { passio } from './martyr';
import { LAST_VOTE, MEMORY } from '../data/consecratio';
import { figureOf } from '../data/contemporaries';
import { addBond } from './bonds';
// The gods of Rome. Religion here is politics and texture, as it was for a Roman senator: the peace
// with the gods (pax deorum) is a public matter the Senate must keep; priesthoods are offices held for
// life with real powers (an augur can stop an assembly); a general takes the auspices and vows temples;
// the household keeps its festivals; private men seek salvation in the mysteries. Under the Principate
// come the emperor's cult and, slowly, the Christians.
import { caesarInRome } from './presence';
import { priestBonus } from './education';
import { isWard } from './childState';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS, notInRome } from './actions';
import { chance, clamp, pick, rand, randInt } from './rng';
import { onRomanSoil } from './place';
import { isFreedman } from './libertusState';
import { lawGrowth } from './legesSacrae';
import { addOpinion, addRelation, age, houseHasMasks, log, player, rankOf, sgn, shortName, stat, gentes } from './util';
import { absMonth } from './courts';
import { playerDies } from './family';
import { heirNote } from './heirNote';
import { PROVINCES } from '../data/world';
import { OFFICES } from '../data/offices';
import {
  CULTS, COLLEGES, christianShare, collegeOf, collegeTitle, isChristian, sibylKeepers, rel, type College,
  MEGALESIA_FROM, childAged, churchAge, flushRites, gravestWar, homeName, kinWord, newlyDead, queueRite, riteDue, riteLine, riteLog, riteOpening, riteYears, standing, type Opening,
} from './religionState';
import { GROWTH, christianStatus, hunted, leaveChurch, mayBeDenounced, readmit, readmitHint } from './faithState';

// The pestilence of an angry heaven tells its own age (R506). The pits and pyres of the Esquiline were the Republic's:
// Maecenas laid his gardens over them about 35 BC (Horace, Satires 1.8.7-16). The Romans burned their dead until the
// second century and buried them after it (Macrobius, Saturnalia 7.7.5). From Decius to the Great Persecution the
// pagans blamed the Christians for the plague, and Cyprian answered them (To Demetrianus 2-5; Tertullian, Apology
// 40.2); once the Church was the Empire's, the old families blamed the plague and the famine on the gods' desertion
// (Symmachus, Relatio 3.15-16, AD 384). The Christians of Alexandria nursed the sick in the plague and died of it
// (Dionysius in Eusebius, Church History 7.22.7-10). A dictator drove the nail into the wall of Jupiter's temple to end
// a pestilence (Livy 7.3.3-8, 363 BC), and there were no dictators after 44 BC (Cicero, Philippics 1.3); under the
// emperors the Senate decreed a supplication and set the gods' images on couches at a feast (Livy 5.13.6; Historia
// Augusta, Marcus 13.1-2). Once sacrifice is forbidden (the Church of the Empire), no public rite of the old gods is
// offered, and a Christian asks the bishop only when the Church may worship openly.
const inNewRome = (s: GameState) => s.sflags.novaRoma === 'went' && s.year >= 330;
export function pestDead(s: GameState): string {
  if (inNewRome(s)) return 'The dead are carried out past Constantine\'s wall by night';
  if (s.year < -35) return 'The pyres burn day and night on the Esquiline';
  if (s.year < 150) return 'The pyres burn day and night outside the gates';
  return 'The undertakers\' carts go out to the tombs along the roads day and night';
}
export function pestBlame(s: GameState): string {
  const st = christianStatus(s);
  if (st >= 4) return 'the bishops say God is punishing the city for its sins, and the old families whisper that the gods are punishing Rome for deserting them';
  if (s.year >= 250 && s.year < 313 && st <= 2) return 'men say the gods have turned their faces from Rome, and the priests of the old gods say it is the Christians\' fault';
  return 'men say the gods have turned their faces from Rome';
}
type PestRite = 'nail' | 'supplication' | 'bishop';
const PEST_RITE: Record<PestRite, { label: string; done: string }> = {
  nail: { label: 'Call for a dictator to drive the nail into the temple wall, as in the old days.', done: 'A dictator is named for the one day, and drives the bronze nail into the wall of Jupiter\'s temple' },
  supplication: { label: 'Move in the Senate for a supplication: every temple open, and the gods at a feast on their couches.', done: 'For three days every temple stands open, and the gods\' images recline on cushions before the feast set out for them' },
  bishop: { label: 'Ask the bishop to lead the city in prayer.', done: 'The bishop leads the city through the streets with psalms, and some who are not Christians walk behind him' },
};
export function pestRite(s: GameState): PestRite | undefined {
  if (isChristian(s)) return christianStatus(s) >= 2 ? 'bishop' : undefined;
  if (christianStatus(s) >= 4 || ritesBanned(s) || !player(s).senator) return undefined; // such a thing is moved in the Senate
  // no dictator was named from 202 to 82 BC: in those years the Senate decreed a supplication (Livy 40.19 and 37)
  return s.year < -44 && (s.year < -202 || s.year >= -82) ? 'nail' : 'supplication';
}
import * as fx from './effects';
import { humbleBorn, ofStanding } from './station';
import { festGap, festOff } from './sceneRules';
import { inUse } from '../data/datedThings';
import { prodigyOf } from './curiaDay';
import { waits } from './primordiaState';

/** The Books burned with the Capitol on 6 July 83 BC, and new ones were not gathered until 76 (Dionysius 4.62; Tacitus, Annals 6.12). */
const booksBurnt = (s: GameState): boolean => (s.year > -83 || (s.year === -83 && s.month >= 6)) && s.year < -76;
const BOOKS_GONE = 'The Books burned with the Capitol, and nobody has gathered new ones yet.';
const pending = (s: GameState, id: string) => s.pending.some((e) => e.eventId === id);
const pct = (p: number) => `${Math.round(p * 100)}%`;
const yl = (s: GameState) => (s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`);

export function pietas(s: GameState, d: number): string {
  const r = rel(s);
  const before = r.pietas;
  r.pietas = clamp(r.pietas + d, 0, 100);
  const got = Math.round(r.pietas - before);
  return got ? `Pietas ${sgn(got)}` : '';
}
export function pax(s: GameState, d: number): string {
  const r = rel(s);
  const before = r.pax;
  r.pax = clamp(r.pax + d, 0, 100);
  const got = Math.round(r.pax - before);
  return got ? `Peace with the gods ${sgn(got)}` : '';
}

/** Fortuna, Bellona, Victoria and Juno keep their side as goddesses */
const theGod = (god: string): string => (/^(?:Fortuna|Bellona|Victoria|Juno)\b/.test(god) ? 'The goddess has kept her' : 'The god has kept his');
const GODS = ['Jupiter Stator', 'Mars Gradivus', 'Bellona', 'Fortuna Huiusce Diei', 'Hercules Victor', 'Victoria', 'Juno Sospita'];

/** what an initiation looks like, so the result says what you joined */
/** A cult's name inside a sentence: only its article loses the capital ("the Great Mother (Cybele)"). */
export const inSentence = (name: string): string => name.replace(/^The /, 'the ');
const INITIATION: Record<string, string> = {
  bacchus: 'By torchlight in a grove outside the city you are initiated into the Bacchic mysteries: wine, drums, and a secret you swear never to tell.',
  isis: 'Shaven priests in white linen lead you through ten days of fasting to the night of initiation in the temple of Isis. You come out a new man, they say.',
  magna_mater: 'You join the brotherhood of the Great Mother, and take your turn to give the dinner at the Megalesia, as the great houses do for one another.',
  mithras: 'In a cave lit by lamps, under the image of the god slaying the bull, you are made a Raven, the first of the seven grades of Mithras.',
};

// ————————————————— Monthly —————————————————

/** Months between two lists of prodigies that he sits through; the ones between are a line in the log. */
const PRODIGY_SCENE = 72;
export function religionMonthly(s: GameState): void {
  const r = rel(s);
  const pc = player(s);
  // the peace with the gods drifts back toward an uneasy calm; a just Pontifex Maximus keeps it
  r.pax = clamp(r.pax + (55 - r.pax) * 0.02 + (pc.currentOffice === 'pontifex_maximus' || !!s.magistrates.pontifex_maximus?.includes(pc.id) ? 0.4 : 0), 0, 100);
  // piety fades unless renewed
  r.pietas = clamp(r.pietas - 0.35, 0, 100);
  // the Church grows about 3.4% a year, faster or slower with the law (history's curve when nothing changes)
  if ((s.era === 'principate' || s.era === 'civil_war') && s.year >= 33) {
    if (r.christians <= 0) r.christians = christianShare(s.year);
    const st = christianStatus(s);
    // an emperor's favour brings converts of convenience on top: office-seekers, courtiers, whole households
    r.christians = Math.min(92, r.christians * Math.pow(1 + 0.034 * GROWTH[st] * lawGrowth(s) * (1 - r.christians / 100), 1 / 12) + // the more there are, the fewer are left to win (R835)
       (st === 3 ? 0.06 : st === 4 ? 0.2 : 0) / 12);
  }
  if (r.pietas < 15 && !isChristian(s)) r.pietas = 15; // a baseline of household rites

  // the law of 391 ends the vow made in the battle line: no temple may be built to pay it
  if (ritesBanned(s) && r.vow) {
    log(s, `You vowed a temple to ${r.vow.god}, and the emperors' law forbids it. The priests who would have asked you for it are no longer priests.`, 'event');
    r.vow = undefined; delete s.flags.vowDelays;
  }

  // prodigies: read out, and paid for, until the sacrifices were forbidden
  if (!ritesUnpaid(s) && absMonth(s) - r.prodigyAt >= 4 && chance(s, 0.035 + (r.pax < 40 ? 0.03 : 0))) {
    r.prodigyAt = absMonth(s);
    const text = prodigyOf(s), scene = pc.senator && s.player.inRome && !isChristian(s) && absMonth(s) - (s.flags.prodigySeen ?? -1e6) >= PRODIGY_SCENE; // the prodigy of its year, or one of the common kinds (engine/curiaDay.ts, data/prodigia.ts)
    if (scene && !pending(s, 'prodigy')) { s.flags.prodigySeen = absMonth(s); s.pending.push({ eventId: 'prodigy', ctx: { text } }); }
    else {
      log(s, `PRODIGIES: ${text} The Senate orders sacrifices to expiate them.`, 'event');
      r.pax = clamp(r.pax - 3, 0, 100);
    }
  }
  // a vow is made for one war: when another man has ended it, or it burned out, the god is owed nothing
  if (r.vow && !r.vow.won && (r.vow.war ? !s.world.wars.some((w) => w.id === r.vow!.war) : !s.player.command?.war)) {
    log(s, `The war for which you vowed a temple to ${r.vow.god} is over, and it was not you who won it. The pontiffs say that nothing is owed.`, 'event');
    r.vow = undefined;
  }
  // the gods' anger shows
  if (r.pax < 25 && chance(s, 0.04) && !pending(s, 'pestilence') && (s.player.inRome && !pc.exiled && !s.player.soldier && !isWard(s) || void log(s, 'There is a sickness in Rome. The letters from home are short, and smell of vinegar.', 'event'))) s.pending.push({ eventId: 'pestilence', ctx: {} });

  // festivals of the year: a scene every few years or when something is at stake, a line in the log the other years
  // (the yearly rites, below); quiet months passed at your focus (engine/passtime.ts) only ever get the line
  flushRites(s);
  const quiet = s.player.quietUntil !== undefined && absMonth(s) < s.player.quietUntil;
  if (!s.player.soldier && !s.gameOver && s.player.inRome && !isWard(s)) {
    // this runs before the calendar turns, and the festival is shown in the month that begins (Lupercalia in February...)
    if (s.month === 0 && !pending(s, 'parentalia_friends')) februaryRites(s, quiet);
    if (s.month === 10) saturnalia(s, quiet);
    if (s.month === 2 && s.year >= MEGALESIA_FROM && !ritesBanned(s)) megalesia(s, quiet);
  }
  // a vowed temple falls due
  if (r.vow?.won && r.vow.dueBy !== undefined && absMonth(s) >= r.vow.dueBy && !pending(s, 'vow_due')) s.pending.push({ eventId: 'vow_due', ctx: { late: 1 } });

  // cult crises
  if (r.cults.includes('bacchus') && s.year >= -186 && s.year <= -185 && !s.flags.bacchanaliaHit) { s.flags.bacchanaliaHit = 1; s.pending.push({ eventId: 'bacchanalia', ctx: {} }); }
  if (r.cults.includes('isis') && s.year >= -58 && s.year <= -48 && !s.flags.isisHit && chance(s, 0.08)) { s.flags.isisHit = 1; s.pending.push({ eventId: 'isis_banned', ctx: {} }); }

  // the Principate: the emperor's cult and the deified dead
  if (s.era === 'principate' && s.princepsId) {
    if (r.lastPrinceps && r.lastPrinceps !== s.princepsId) {
      const dead = s.people[r.lastPrinceps];
      const m = memoryOf(s, dead);
      if (dead && !dead.alive && dead.id !== s.playerId && s.princepsId === s.playerId) {
        // the man you had thrown in the river is no god, on anybody's motion (Round 571)
        if (s.sflags.thr_foe === dead.id && s.sflags.thr_fate === 'river') log(s, `Nobody in the Senate moves that ${shortName(dead)} be made a god, and nobody moves that he be cursed. They look at you, and go on to the corn.`, 'politics');
        else if (s.year < LAST_VOTE && !isChristian(s) && dead.familyId !== s.playerFamilyId && !pending(s, 'deification_mine') && s.sflags.memorySettled !== dead.id) s.pending.push({ eventId: 'deification_mine', ctx: { pid: dead.id } }); }
      else if (dead && !dead.alive && dead.id !== s.playerId && !pending(s, 'deification')) {
        if (m?.fate === 'none') { if (m.text) log(s, m.text, 'politics'); } // history put no vote: what was done instead (data/consecratio.ts)
        else if (m?.fate !== 'told' && pc.senator && !s.player.inRome && (m || s.year < LAST_VOTE)) log(s, `The Senate sits on the memory of ${shortName(dead)}, and you are not there. A letter will tell you how it was settled.`, 'politics');
        else if (m?.fate !== 'told' && pc.senator && (m || s.year < LAST_VOTE)) s.pending.push({ eventId: 'deification', ctx: { pid: dead.id } });
      }
    }
    r.lastPrinceps = s.princepsId;
    if (s.month === 11 && s.princepsId !== s.playerId && rankOf(s, pc) >= 1 && !s.player.soldier && !isWard(s) && christianStatus(s) < 3 && !s.gameOver) imperialVows(s); // a Christian emperor's vows are prayers in church, not sacrifice; a boy makes none // December's hook: shown on the 3rd of January
  } else r.lastPrinceps = undefined;

  // Christians in the Empire
  if (r.christians > 0 && imperialNames(s)) {
    const cmd = s.player.command;
    const east = cmd && ['asia', 'syria', 'cilicia', 'aegyptus', 'macedonia', 'africa'].includes(cmd.province);
    // once the Church is tolerated (311) no governor hears charges of being a Christian, and no informer denounces one
    if (christianStatus(s) < 2 && east && s.year >= (cmd.province === 'africa' ? AFRICA_TRIED : PLINY_YEAR) && chance(s, 0.02 + r.christians / 200) && !s.flags.plinyAt && !pending(s, 'christians_accused')) { s.flags.plinyAt = s.year; s.pending.push({ eventId: 'christians_accused', ctx: { province: cmd.province } }); }
    if (!isChristian(s) && !s.flags.christianHouse && christianStatus(s) < 3 && chance(s, 0.002 + r.christians / 3000)) { s.flags.christianHouse = 1; const w = wifeOf(s); if (w) w.creed = 'christ'; s.pending.push({ eventId: 'christian_household', ctx: {} }); }
    if (mayBeDenounced(s) && isChristian(s) && s.princepsId !== s.playerId && !isWard(s) && chance(s, 0.006 * (hunted(s) ? 4 : 1) * (s.flags.houseChurch ? 1.5 : 1) * (rankOf(s, pc) >= 3 ? 2 : 1)) && !pending(s, 'christian_denounced')) s.pending.push({ eventId: 'christian_denounced', ctx: {} });
  }
}

// ————————————————— The yearly rites —————————————————
// A festival is a scene the first time a man keeps it, and again every few years or when something is at stake for
// him; the other years it is a line in the month's log (engine/religionState.ts). Each scene opens one of several
// ways, turned by the age, his station, his household and the year's news, and never the way it opened last time.

type Ctx = Record<string, string | number>;
/** Years after a scene of each rite before it comes as a scene again (even odds that year, certain the next), unless
 *  something is at stake. */
// the festivals come as scenes only every tenth year or so; the years between, a line, and the keep_ actions of
// engine/festa.ts let a man take part when he chooses (R531)
export const RITE_GAP = { saturnalia: 10, parentalia: 10, lupercalia: 10, megalesia: 10, vows: 4 } as const;
/** A Christian under the old laws must answer the emperor's vows every third year, as before. */
export const VOWS_GAP_HUNTED = 3;
/** A victory or a treason trial makes the vows a scene only if the last was at least this many years ago. */
export const VOWS_NEWS_GAP = 2;

const wifeOf = (s: GameState): Person | undefined => { const w = s.people[player(s).spouseId ?? '']; return w?.alive && w.gender === 'f' ? w : undefined; };
const he = (p: Person) => (p.gender === 'f' ? 'she' : 'he');
const his = (p: Person) => (p.gender === 'f' ? 'her' : 'his');
/** a person the scene named when it was queued */
const named = (s: GameState, c: Ctx, k: string): Person | undefined => (c[k] ? s.people[String(c[k])] : undefined);
const grandchildren = (s: GameState) => player(s).childrenIds.some((id) => s.people[id]?.childrenIds.some((g) => s.people[g]?.alive));

// the lot for a king of the feast is first told of Nero's Saturnalia (Tacitus, Annals 13.15); before it the house only
// turns the places at table round. The public banquet and the cry are from December 217 BC (Livy 22.1).
const lots = (s: GameState) => inUse('misrule', s.year);
const SATURNALIA: Opening[] = [
  { text: (s) => 'December, and the best of days. The schools and the courts close, the togas come off, and senators and slaves alike go about in the felt cap of a freed man. Dice are legal for a week. ' + (lots(s) ? 'In your house the lot for king of misrule falls on the kitchen boy, who orders you to sing.' : 'In your house the kitchen boy lies in your place at the table, and orders you to sing.') },
  { ok: (s) => inUse('io_saturnalia', s.year), text: () => 'The seventeenth of December. At the temple of Saturn below the Capitol the priests untie the woollen bands that bind the old god\'s feet all year round, and the Senate and people sit down together to a public banquet in the Forum. By dusk the whole city is shouting "Io Saturnalia!", and the stalls of the Sigillaria are selling wax candles and little clay dolls for presents.' },
  // the household
  { ok: (s) => !!wifeOf(s) || !!childAged(s, 4, 12), ctx: (s) => ({ wife: wifeOf(s)?.id ?? '', kid: childAged(s, 4, 12)?.id ?? '' }),
    text: (s, c) => {
      const w = named(s, c, 'wife'), k = named(s, c, 'kid');
      const kid = k ? `little ${homeName(k)}, ${lots(s) ? `who drew ${k.gender === 'f' ? 'queen' : 'king'} of misrule by lot,` : 'who has your place at the head of the table,'} orders everyone to wear their tunics inside out and you to fetch the wine` : 'the cook stands at your elbow criticising your serving';
      return `The Saturnalia, and the house turned upside down. ${w ? `${shortName(w)} has the slaves lie on the dining couches while the family carries in the dishes` : 'The slaves lie on the dining couches while you carry in the dishes'}, as the custom is, and ${kid}. Nobody in Rome does any work for a week.`;
    } },
  // a senator's week off
  { ok: (s) => player(s).senator && s.princepsId !== s.playerId,
    text: (s) => {
      const o = player(s).currentOffice;
      const off = o && o !== 'princeps' ? OFFICES[o]?.name : undefined;
      return `No Senate, no courts, no business in the Forum: for one week the Saturnalia stops even ${imperialNames(s) ? 'the business of the state' : 'the Republic'}. ${off ? `The petitioners who have waited at your door every morning since you took office as ${off} send candles instead, and expect candles back.` : 'The clients who wait at your door every morning send candles instead of coming, and expect candles back.'} Your colleagues in the Senate go about in felt caps and dinner tunics, playing dice for nuts in one another's houses.`;
    } },
  // a year of war
  { ok: (s) => !!gravestWar(s), ctx: (s) => ({ where: gravestWar(s)?.where ?? '' }),
    text: (_s, c) => `The Saturnalia comes in a year of war. There are empty places at the tables of the Subura, and between the dice games men read out the latest letters from ${c.where || 'the frontier'}. The feast goes on all the same, louder than usual, as if noise could keep the news away, and the slaves who sit at your table tonight drink to the legions.` },
  // a hungry winter
  { ok: (s) => s.world.grain < 30,
    text: () => 'A thin Saturnalia. Grain is dear this winter, the tenements of the Subura have little to feast with, and the public banquet at the temple of Saturn is mobbed. The custom says that slaves eat first and masters serve them; your steward asks, carefully, whether the household is to have its usual extra wine and pork this year, with bread the price it is.' },
  // the emperor's lottery
  { ok: (s) => s.era === 'principate' && s.year >= -27 && !churchAge(s) && !!s.princepsId && s.princepsId !== s.playerId && !!s.people[s.princepsId] && caesarInRome(s, s.people[s.princepsId]),
    text: (s) => `The Saturnalia. ${s.year >= 14 ? 'At the palace the emperor draws lots for presents as Augustus used to' : s.people[s.princepsId ?? '']?.hist === 'octavian' ? 'At his house on the Palatine Augustus draws lots for presents with his friends' : 'At his house Caesar draws lots for presents with his friends'}: tickets from an urn for prizes of wildly unequal value, a gold cup or a sponge, a book of verses or a pair of slippers. In the city the booksellers sell little books of two-line verses to send with presents, and every senator is counting what he sent against what came back.` },
  // the bishops preach against it
  { ok: churchAge,
    text: () => 'The Saturnalia, though the bishop preached against it on Sunday: no Christian, he said, should wear Saturn\'s cap or throw dice in a demon\'s honour. Half his congregation is in the streets with candles all the same, the shops sell the little clay dolls as they always have, and the Kalends of January, with its presents and its drunken New Year, is only a week away.' },
  // the emperor keeps it
  { ok: (s) => s.princepsId === s.playerId && s.year >= -27,
    text: (s) => `The Saturnalia, and an emperor is expected to play. ${s.year >= 14 ? 'Augustus drew lots for presents with his friends at dinner; the' : 'The'} palace freedmen want to know what you will give the Senate, the Guard and your own household, and whether you will sit down to dice with the slaves${lots(s) ? ' as a king of misrule should' : ''}. Half Rome will know what the presents were by morning.` },
  // a young man
  { ok: (s) => age(s, player(s)) <= 19,
    text: (s) => `A young man's Saturnalia. Not long ago you were playing for nuts at the children's end of the table; now you have money to lose at dice like everyone else, a felt cap pushed back on your head, and an invitation to a dinner on the Aventine that ${s.people[player(s).fatherId ?? '']?.alive ? 'your father' : 'the household'} need not hear about.` },
  // an old man
  { ok: (s) => age(s, player(s)) >= 60,
    text: (s) => `You have kept more Saturnalias than you can easily count, and this year you leave the dice to the young. You sit by the brazier with a cup of hot wine and watch ${grandchildren(s) ? 'your grandchildren' : 'the young people of the house'} make kings of the kitchen slaves, and remember when the Saturnalia was louder, which it was not.` },
  // a house in mourning
  { ok: (s) => newlyDead(s)?.deathYear === s.year, stake: true, ctx: (s) => ({ dead: newlyDead(s)?.id ?? '' }),
    text: (s, c) => { const d = named(s, c, 'dead'); return `A quiet Saturnalia in a house that has buried ${d ? `${kinWord(s, d)}, ${shortName(d)},` : 'one of its own'} this year. The custom is kept: the slaves sit at the table, the candles are lit, the dice come out. But nobody shouts very loudly, and the lamps in the atrium are put out early.`; } },
];

const PARENTALIA: Opening[] = [
  { text: () => 'Nine days in February belong to the dead. The temples are shut, no marriages are made, the magistrates lay aside their purple, and every family goes out to its tombs along the roads with wine, milk, bread soaked in wine, a pinch of salt and violets.' },
  { text: (s) => 'On the Appian Way the road is crowded with families and their baskets. The tombs of the great houses stand along it for miles, each with an inscription asking the passer-by to stop and read, and for the nine days of the Parentalia the passers-by do. The beggars do well. ' + (ofStanding(s) ? 'Your slaves have gone ahead to sweep the steps of the family tomb and set out the lamps.' : `${isFreedman(s) ? 'The freedmen of the house you came from' : 'Your people'} have a niche in a common tomb, behind the great ones, with a name painted under it. You have brought the lamp yourself.`) },
  // a new tomb: the reason the days of the dead are a scene this year (the dead is named in ctx when it is queued)
  { ok: (s) => !!newlyDead(s, s.sflags.riteMourned), stake: true,
    text: (s, c) => {
      const d = named(s, c, 'dead');
      if (!d) return PARENTALIA[0].text(s, c);
      const w = wifeOf(s);
      return `There is a new tomb on the road this year. ${shortName(d)}, ${kinWord(s, d)}, died ${d.deathYear === s.year ? 'this winter' : 'last year'}, and this is the first Parentalia at which ${he(d)} is among those who are fed and not those who bring the food. ${w && w.id !== d.id ? `${shortName(w)} carries the milk and the violets` : 'The household carries the milk and the violets'}; you carry the wine, and the words.`;
    } },
  { ok: (s) => !!newlyDead(s, s.sflags.riteMourned), stake: true,
    text: (s, c) => {
      const d = named(s, c, 'dead');
      if (!d) return PARENTALIA[1].text(s, c);
      const years = (d.deathYear ?? s.year) - d.birthYear, grown = years >= 14;
      return `The first Parentalia without ${shortName(d)}. ${years < 5 ? `Last year ${he(d)} was left at home with the nurse, being too small for the road` : `Not long ago ${he(d)} ${d.exiled ? 'wrote to ask that somebody should pour the wine for him, since he could not come' : grown ? 'stood beside you at the family tomb with the wine' : 'carried the violets out to the tombs for you'}`}; this February the slaves set out a new lamp, a new jar of wine and a cake on a new altar, and the stonecutter's letters on ${his(d)} tomb are still sharp.`;
    } },
  // your mother keeps the list
  { ok: (s) => !!s.people[player(s).motherId ?? '']?.alive,
    text: () => 'Your mother has the list. She keeps it in her head: which tombs, in what order, how much milk and wine for each, and which of them were neglected last year, and by whom. Nine days in February belong to the dead, and in your house they belong to her as well.' },
  // a child comes out to the tombs
  { ok: (s) => !!childAged(s, 5, 12), ctx: (s) => ({ kid: childAged(s, 5, 12)?.id ?? '' }),
    text: (s, c) => {
      const k = named(s, c, 'kid');
      if (!k) return PARENTALIA[0].text(s, c);
      return `This year ${homeName(k)} is old enough to come out to the tombs with you. ${k.gender === 'f' ? 'She' : 'He'} carries the violets, reads out the name on every stone along the road with great care and some mistakes, and wants to know whether the dead really drink the wine. Nine days in February belong to the dead: the temples are shut, and no one marries.`;
    } },
  // the masks in the atrium
  { ok: houseHasMasks,
    text: (s) => `For the days of the dead the cupboards in the atrium are opened, and the wax masks of the ${gentes(s.families[s.playerFamilyId].nomen)} are garlanded, each with its painted label of offices and triumphs. The slaves dust them with feathers. Out on the road the family's tomb waits for its wine and violets; the masks themselves go out only for a funeral.` },
  // the bishops say it is pagan
  { ok: churchAge,
    text: () => 'Fewer families go out to the tombs at the Parentalia than when you were young. The Christians take their bread and wine to the martyrs\' shrines on the martyrs\' days instead, and lately their bishops have begun to say that even that is a pagan custom and should stop. Your own people keep the old nine days: wine, milk, violets, and cakes set out on the tombs along the road.' },
  // an old man
  { ok: (s) => age(s, player(s)) >= 60,
    text: () => 'You are old enough now to have more friends among the dead than among the living, and the round of the tombs takes you three days. At each one you pour the wine and say the names. The young men of the house carry the baskets, and read the inscriptions as if they had never seen them before.' },
  // empty tombs for the war dead
  { ok: (s) => !!gravestWar(s), ctx: (s) => ({ where: gravestWar(s)?.where ?? '' }),
    text: (_s, c) => `This year there are new cenotaphs along the road: empty tombs for men who died in ${c.where || 'the wars'} and were burned where they fell, their names cut over nothing. Families stand at them with the same wine and violets as at the old tombs. Nine days in February belong to the dead, and this year the dead are many.` },
];

/** The run outlived the sacrifice: Pope Gelasius was still writing against it in the 490s. After the law no goat is killed for it in a scene. */
/** Pliny in Pontus, about AD 112, is the first governor known to have asked what is to be done with Christians (Letters
 *  10.96); in Africa the first were tried in 180 (Tertullian, To Scapula 3; the martyrs of Scillium). */
const PLINY_YEAR = 112, AFRICA_TRIED = 180;
const killed = (s: GameState) => !ritesBanned(s);
/** Augustus gave the run to young men of the knights' order (the knights who set it on their tombs are all of the Empire); before him the Luperci were
 *  young men of good houses, and Antony ran as consul (Valerius Maximus 2.2.9; Plutarch, Caesar 61). */
const runners = (s: GameState): string => (s.year >= -27 ? 'young men of the knights\' order' : 'young men of good houses');
const LUPERCALIA: Opening[] = [
  { ok: killed, text: (s) => `The fifteenth of February. At the cave below the Palatine where the she-wolf nursed the twins, goats and a dog are sacrificed, and ${runners(s)}, naked but for goatskins, run round the hill striking everyone they meet with strips of hide. Women hold out their hands: a blow brings children. You have been asked to run.` },
  { ok: killed, text: (s) => `At the Lupercal two ${runners(s)} are led to the altar, and the priest touches their foreheads with the bloody knife; others wipe the blood away with wool dipped in milk, and the two must laugh, as the rite demands. Then the goats are skinned, the hides cut into thongs, and the runners strip. One of the two at the altar is a friend of yours, and he wants you among the runners.` },
  { text: () => 'Rain on the Lupercalia. The runners come round the Palatine muddy to the knees, slipping on the stones of the Sacred Way, and the crowd roars every time one goes down; the women hold out their hands for the goatskin thongs all the same, since a blow brings children. The Luperci are a man short this year, and they have asked you.' },
  // a wife, and no children yet
  { ok: (s) => killed(s) && !!wifeOf(s) && !player(s).childrenIds.some((id) => s.people[id]?.alive), stake: true, ctx: (s) => ({ wife: wifeOf(s)?.id ?? '' }),
    text: (s, c) => { const w = named(s, c, 'wife'); return `${w ? shortName(w) : 'Your wife'} has asked you to run this year. There are no children yet, and on the fifteenth she means to stand on the Sacred Way with the other young wives and hold out her hands to the runners' goatskin thongs, as Roman wives have done since Romulus. She would rather the thong were yours. The goats are already dead at the Lupercal.`; } },
  // a candidate
  { ok: standing, stake: true,
    text: (s) => `You are standing for office this year, and there is no better place in Rome to be seen than the Lupercalia: half the city lines the route round the Palatine, and the runners, naked but for goatskins and laughing, are ${s.year >= -27 ? 'young men of the knights\' order' : 'the sons of the great houses'}. Your friends say you should run. Your rivals' friends say a candidate should keep his clothes on.` },
  // as Augustus restored it
  { ok: (s) => imperialNames(s) && s.year >= -27 && !churchAge(s),
    text: () => 'The Lupercalia, as Augustus restored it: no beardless boys among the runners, only young men of the equestrian order, so that running round the Palatine in a goatskin is something of an honour now. The crowd is the same as ever, though, and so are the women holding out their hands for the thongs, and so is the February cold. You have been asked to run.' },
  // the bishops cannot stop it
  { ok: churchAge,
    text: () => 'The Lupercalia still runs, whatever the bishops say. The runners are fewer than they were and wear rather more than goatskins, and a deacon stands at the corner of the Sacred Way telling the women that children come from God and not from a strip of hide. The women hold out their hands anyway. You have been asked to run.' },
];

/** Who gives the Great Mother's games: the aediles, until Augustus handed the games to the praetors in 22 BC (Dio 54.2). */
export const gamesGiver = (s: GameState): boolean => player(s).currentOffice === (s.year < -22 ? 'aedile' : 'praetor');
/** The goddess's own week in the years before her temple was dedicated (191 BC) and before plays were first given at it
 *  (194 BC, Livy 34.54): she was lodged in the temple of Victory (Livy 29.14), and there were only games. */
const early = (s: GameState, t: string): string => {
  const at = s.year >= -191 ? t : t.replace(/(before|in front of) (her|the Great Mother's) temple( on the Palatine)?/g, 'below the temple of Victory on the Palatine, where she is lodged,').replace(/,([.,])/g, '$1');
  return s.year >= -194 ? at : at.replace(/\bplays( on a wooden stage)?\b/g, 'games');
};
const MEGALESIA: Opening[] = [
  { text: (s) => early(s, 'April, and the Great Mother\'s week. Her eunuch priests dance through the streets to drums and cymbals, the noble houses give dinners for one another, and there are plays on a wooden stage in front of her temple on the Palatine.') },
  { text: (s) => early(s, 'The Galli come down from the Palatine behind the Great Mother\'s image with drums, cymbals and Phrygian pipes, their hair long and loose and their faces painted, collecting coins from the crowd as they go; some of them slash their arms until the blood runs. No Roman citizen may join them: a Roman may honour the goddess, but not be her priest. After the procession there are plays, and dinners.') },
  { ok: (s) => s.year >= -191, text: (s) => early(s, `April, and the Megalesian games: a week of plays on a wooden stage before the Great Mother's temple. This year the ${s.year < -22 ? 'aediles' : 'praetors'} have put on a new comedy, clever slaves and stupid masters and a lost daughter found in the last act, and the whole city is quoting it.`) },
  // the games are yours
  { ok: gamesGiver, stake: true,
    text: (s) => early(s, `This year the Megalesian games are yours. As ${s.year < -22 ? 'aedile' : 'praetor'} you sit in the front row before the Great Mother's temple in your purple-bordered toga, and the whole Palatine looks at ${s.year >= -194 ? 'the stage you paid for and the comedy you chose: if the actors are hissed, it is you they are hissing' : 'what you have paid for: if the horses are slow, it is you they are hissing'}. And there are the dinners. Every house that matters will expect to be asked.`) },
  // the first families dine one another
  { ok: (s) => s.families[s.playerFamilyId].patrician || rankOf(s, player(s)) >= 3,
    text: (s) => early(s, 'The Megalesia is the festival of the first families. For a week the leading men of Rome give dinners to one another in turn, as they have since the goddess came, and the order of the invitations is watched as closely as an election. Your own went out a month ago. The plays go on below the Palatine for anyone who wants them.') },
  // Hannibal's goddess, newly come
  { ok: (s) => s.year >= -202 && s.year <= -191,
    text: (s) => early(s, `Only ${s.year + 204} years since the Great Mother's black stone came up the Tiber from Ostia, when the Sibylline Books said she would drive Hannibal out of Italy; and she did. Her festival is new, and Rome is still not sure what to make of her Phrygian priests with their drums and their long hair. The noble houses give dinners; the aediles give plays.`) },
  // the bull over the pit
  { ok: churchAge,
    text: () => 'The Great Mother\'s week, and her priests still dance through the streets with their drums, though Christians cross the road to avoid them. On the Vatican hill the last great pagan houses still have a bull killed for her over a pit, the taurobolium, and the man in the pit below comes up drenched in its blood, born again, they say, for twenty years. The bishop calls it the devil\'s baptism.' },
];

/** Fit to run with the Luperci: not humbly born, or a knight by the gold ring since. */
const lupercusFit = (s: GameState): boolean => !humbleBorn(s) || !!s.flags.equestrian;

/** February: the days of the dead, and on the fifteenth the Lupercalia. A young man (16 to 30) is asked to run; anyone
 *  else keeps the Parentalia; a death in the house since the last days of the dead makes the Parentalia a scene. */
/** February's rite for this man: the Parentalia, or the Lupercalia for a young man fit to run. */
export function februaryKey(s: GameState): 'parentalia' | 'lupercalia' {
  const a = age(s, player(s));
  const dead = newlyDead(s, s.sflags.riteMourned);
  // the Luperci are young men, not boys, and of equestrian birth or better (Valerius Maximus 2.2.9; Round 530): a
  // shopkeeper's son or a man from the ranks is not asked to run
  return dead || a < 16 || a > 30 || !lupercusFit(s) ? 'parentalia' : 'lupercalia';
}

/** A year's rite kept by choice (the keep_ actions of engine/festa.ts, R531): its scene, as the year would have given it. */
export function keepRite(s: GameState, key: 'parentalia' | 'lupercalia' | 'saturnalia' | 'megalesia'): void {
  if (key === 'parentalia' || key === 'lupercalia') {
    const dead = key === 'parentalia' ? newlyDead(s, s.sflags.riteMourned) : undefined;
    queueRite(s, key, `fest_${key}`, key === 'parentalia' ? PARENTALIA : LUPERCALIA, dead ? { dead: dead.id } : {});
    if (dead) s.sflags.riteMourned = dead.id;
    return;
  }
  queueRite(s, key, `fest_${key}`, key === 'saturnalia' ? SATURNALIA : MEGALESIA);
}

function februaryRites(s: GameState, quiet: boolean): void {
  if (isChristian(s)) {
    riteLog(s, 'february', riteLine(s, 'february', [
      'The Parentalia: the old families carry violets and wine out to their tombs for nine days; you keep the memory of your dead with the brethren instead.',
      s.year >= 160 ? 'February, the days of the dead: you take bread and wine to a martyr\'s shrine outside the walls, and pray there for your own dead.' : null,
    ]), 1);
    return;
  }
  const dead = newlyDead(s, s.sflags.riteMourned);
  const key = februaryKey(s);
  if (key === 'parentalia' && homeRitesBanned(s)) {
    riteLog(s, key, riteLine(s, key, [
      'February, the days of the dead: the law allows them no wine and no incense now. Your household goes out to the tombs, sweeps the steps, and comes home.',
      'February, the days of the dead: no wine may be poured for them now. Your household eats beside the tombs, as it always has, and calls it a meal.',
    ]), 1);
    return;
  }
  if (!quiet && !festOff(s) && (dead || !waits(s, 'februa')) && riteDue(s, key, festGap(s, RITE_GAP[key]), !!dead)) {
    queueRite(s, key, `fest_${key}`, key === 'parentalia' ? PARENTALIA : LUPERCALIA, dead ? { dead: dead.id } : {});
    if (dead) s.sflags.riteMourned = dead.id;
    return;
  }
  riteLog(s, key, key === 'parentalia'
    ? riteLine(s, 'parentalia', [
      'The Parentalia: nine days for the dead. Your household carries wine, milk and violets out to the tombs.',
      'The Parentalia: the temples are shut, no one marries, and the roads out of the city are crowded with families carrying baskets to the tombs.',
      houseHasMasks(s) ? `The Parentalia: the masks of the ${gentes(s.families[s.playerFamilyId].nomen)} are garlanded in the atrium, and the slaves set out cakes on the family tomb.` : null,
      churchAge(s) ? 'The Parentalia: fewer families on the roads to the tombs than there used to be, but yours still goes.' : null,
    ])
    : riteLine(s, 'lupercalia', [
      'The Lupercalia: the Luperci run round the Palatine in their goatskins, and the women hold out their hands for the thongs.',
      'The Lupercalia: you watch the runners from the steps of the Sacred Way, and dodge a thong.',
      ritesBanned(s) ? null : 'The Lupercalia: goats and a dog killed at the Lupercal, the runners away round the Palatine, and the crowd roaring at every corner.',
      churchAge(s) ? 'The Lupercalia: the deacons preach against it, and the runners run anyway.' : null,
    ]), 1);
}

function saturnalia(s: GameState, quiet: boolean): void {
  if (!quiet && !festOff(s) && !waits(s, 'saturnalia') && riteDue(s, 'saturnalia', festGap(s, RITE_GAP.saturnalia))) { queueRite(s, 'saturnalia', 'fest_saturnalia', SATURNALIA); return; }
  riteLog(s, 'saturnalia', riteLine(s, 'saturnalia', [
    hasSlaves(s) ? 'The Saturnalia: a week of dice, felt caps and candles. You wait on your slaves at dinner, as the custom is, and the steward beats you at dice, for nuts.' : 'The Saturnalia: a week of dice, felt caps and candles. You have no slaves to wait on, so you wait on the neighbours\' children, who are much harder to please.',
    inUse('io_saturnalia', s.year) ? 'The Saturnalia: the city shouts "Io Saturnalia!" for a week, your friends\' candles come in, and yours go out.' : null,
    hasSlaves(s) ? 'The Saturnalia: the courts and the Senate are shut, the slaves sit at your table, and the kitchen boy ' + (lots(s) ? 'is king for a week.' : 'gives the orders for a week.') : 'The Saturnalia: the courts and the shops are shut, and on your stair the water-carrier ' + (lots(s) ? 'is king for a week.' : 'gives the orders for a week.'),
    churchAge(s) ? 'The Saturnalia: the bishop preaches against it, and the city keeps it anyway, candles, dice and all.' : null,
  ]), 1);
}

function megalesia(s: GameState, quiet: boolean): void {
  if (!quiet && !isChristian(s) && !festOff(s) && (gamesGiver(s) || !waits(s, 'megalesia')) && riteDue(s, 'megalesia', festGap(s, RITE_GAP.megalesia), gamesGiver(s))) { queueRite(s, 'megalesia', 'fest_megalesia', MEGALESIA); return; }
  riteLog(s, 'megalesia', riteLine(s, 'megalesia', [
    early(s, 'The Megalesia: the Great Mother\'s priests dance through the streets to drums and cymbals, and there are plays before her temple on the Palatine.'),
    early(s, 'The Megalesia: a week of plays below the Palatine, and the first families dining one another in turn.'),
    early(s, 'The Megalesia: the Galli go by under your windows with their drums and their begging bowls, and the city goes to the plays.'),
  ]), 1);
}

// the vows of the third of January for the ruler's safety: before Augustus took the name (27 BC), for a First Citizen
const imperial = (s: GameState) => s.year >= -27;
const ruler = (s: GameState): Person | undefined => (s.princepsId ? s.people[s.princepsId] : undefined);
/** What history made of him (data/consecratio.ts), if he is history's man. */
/** History's line about a dead emperor, if he died about when history has it and history's man, not you, came after him. */
const memoryOf = (s: GameState, p: Person | undefined) => {
  if (!p) return undefined;
  const nero = !p.hist && p.praenomen === 'Nero' && p.nomen === 'Claudius', key = nero ? 'nero_f' : p.hist;
  const dies = figureOf(p)?.dies;
  if (!key || s.princepsId === s.playerId || (dies !== undefined && p.deathYear !== undefined && Math.abs(p.deathYear - dies) > 1)) return undefined;
  return MEMORY[key];
};
const damnedCase = (s: GameState, c: Ctx): boolean => memoryOf(s, s.people[String(c.pid)])?.fate === 'damned';
const rulerName = (s: GameState, c: Ctx) => { const p = named(s, c, 'emp') ?? ruler(s); return p ? shortName(p) : imperial(s) ? 'the emperor' : 'the First Citizen'; };
/** months between a dated log line and now (1 BC is followed by AD 1) */
const monthsAgo = (s: GameState, y: number, m: number) => ((s.year < 0 ? s.year + 1 : s.year) - (y < 0 ? y + 1 : y)) * 12 + s.month - m;
/** where a war was won this past year, from the log ("The war against ... in Gaul ends in Roman victory") */
export function wonLately(s: GameState): string | undefined {
  for (let i = s.log.length - 1; i >= 0; i--) {
    const e = s.log[i];
    if (monthsAgo(s, e.year, e.month) > 12) break;
    const m = /war against .+? in (.+?) (?:ends in Roman victory|is won under your command)/.exec(e.text);
    if (m) return m[1];
  }
  return undefined;
}
/** a treason trial in the Senate this past year (engine/maiestas.ts) */
const treasonLately = (s: GameState) => s.flags.maiestasAt !== undefined && s.stats.monthsPlayed - s.flags.maiestasAt <= 12;
const consulElect = (s: GameState) => !!s.electedNext?.consul?.includes(s.playerId);
const hated = (s: GameState) => { const r = ruler(s); return !!r && (r.traits.includes('wrathful') || r.opinion <= -40); };
const loved = (s: GameState) => { const r = ruler(s); return !!r && !r.traits.includes('wrathful') && r.opinion > -40 && r.traits.some((t) => t === 'honest' || t === 'pious' || t === 'stoic'); };

const home = (s: GameState) => s.player.inRome && !s.player.soldier && !player(s).exiled;
const VOWS: Opening[] = [
  { text: (s, c) => `The third of January: across ${imperial(s) ? 'the Empire' : 'Rome and her provinces'}, magistrates, priests and soldiers renew their vows to the gods for the safety of ${rulerName(s, c)}, and pour incense before his image. Who attends, and who is generous, is noted.` },
  { ok: home, text: (s, c) => `The third of January, the day of the vows. On the Capitol the consuls pay last year's vows for the safety of ${rulerName(s, c)}, since he is still alive, and take new ones for the year to come: an ox with gilded horns for Jupiter, a cow for Juno, a cow for Minerva, if he lives. The senators stand in their ranks behind them, and a freedman with a tablet notes who has come, and who has sent excuses.` },
  // a new reign
  { ok: (s) => home(s) && !!s.sflags.riteEmp && s.sflags.riteEmp !== s.princepsId, stake: true, ctx: (s) => ({ prev: s.sflags.riteEmp ?? '' }),
    text: (s, c) => { const p = named(s, c, 'prev'); return `The first vows of a new reign. The last time you stood in the crowd for the vows, the priests prayed in the same words for the safety of ${p ? shortName(p) : 'another man'}; this morning they pray for ${rulerName(s, c)}, and nobody stumbles over the name. Who comes, and who is generous, is noted, and this year the list goes to a new master.`; } },
  // a victory
  { ok: (s) => home(s) && !!wonLately(s), stake: true, ctx: (s) => ({ where: wonLately(s) ?? '' }),
    text: (s, c) => `The vows are paid gladly this year. The war in ${c.where || 'the provinces'} is won, the laurelled dispatches have been read in the Senate, and ${rulerName(s, c)} is being hailed for it on every street corner. On the Capitol the consuls pay last year's vows and take new ones, and for once nobody needs reminding to look pleased.` },
  // a treason trial
  { ok: (s) => home(s) && treasonLately(s), stake: true,
    text: (s, c) => `The vows are taken in a frightened year. Since the treason trial in the Senate every man watches who prays loudest for the safety of ${rulerName(s, c)}, and who has a cold that morning. There are informers on the temple steps, and the freedman with the tablet takes his time over each name.` },
  // you pronounce them
  { ok: (s) => home(s) && consulElect(s), stake: true,
    text: (s, c) => `This year the vows are yours to pronounce. On the first of January you take office as consul, and on the third you lead the Senate up to the Capitol and read out the vows for the safety of ${rulerName(s, c)}, word for word from the pontiffs' text, with a priest at your elbow to prompt you. A stumble is an omen. ${imperial(s) ? 'The palace' : 'His household'} will hear how you said them.` },
  // through gritted teeth
  { ok: (s) => home(s) && hated(s),
    text: (s, c) => `On the third of January the Senate climbs to the Capitol to pray for the safety of ${rulerName(s, c)}, and men who would light a lamp to Jupiter if he died tonight say the words in clear, steady voices. Nobody looks at anybody. The incense goes up before his image, and the freedman with the tablet notes who is there, and how he looked.` },
  // and meant
  { ok: (s) => home(s) && loved(s),
    text: (s, c) => `The vows for the safety of ${rulerName(s, c)}, and this year the crowd on the Capitol means them. The old men remember worse ${imperial(s) ? 'emperors' : 'masters'}, and the young men have heard about them; when the consul prays that the gods keep him safe another year, a murmur runs through the ranks of the Senate that sounds very like a prayer of their own.` },
  // the Christians stand at the back
  { ok: (s) => home(s) && christianStatus(s) === 2 && s.year >= 250,
    text: (s, c) => `The third of January, and the vows for the safety of ${rulerName(s, c)} are taken on the Capitol as they always were. But since the edict of toleration the Christians in the Senate stand openly at the back and burn no incense, and nobody dares denounce them for it now. Who sacrifices, and who does not, is noted all the same.` },
  // away from Rome: the vows are taken in every camp and every governor's town the same day (Pliny, Letters 10.35, 10.100)
  { ok: (s) => !home(s),
    text: (s, c) => `The third of January, and you are far from the Capitol; but the vows are taken here as they are there. Before the standards or in the governor's court the words are read out for the safety of ${rulerName(s, c)}, the officers and the men of the towns repeat them, and incense is burned before his image. The names of those present go to ${imperial(s) ? 'the palace' : 'his household'} with the next dispatches.` },
];

/** The vows for the ruler's safety, every January: a scene the first time, for a new reign's first vows, when you are
 *  the consul who pronounces them, after a victory or a treason trial (two years at least since the last), every third
 *  year for a Christian under the old laws, and otherwise every few years; a line in the log between. */
function imperialVows(s: GameState): void {
  const pr = ruler(s);
  if (!pr?.alive) return; // no vows are taken for a dead man while the throne changes hands (Gallus, January 254)
  const yrs = riteYears(s, 'vows');
  const hunted = isChristian(s) && christianStatus(s) < 2;
  const stake = (!!s.sflags.riteEmp && s.sflags.riteEmp !== pr.id) || consulElect(s) || (hunted && yrs >= VOWS_GAP_HUNTED)
    || (yrs >= VOWS_NEWS_GAP && (!!wonLately(s) || treasonLately(s)));
  if ((stake || !waits(s, 'vows')) && riteDue(s, 'vows', RITE_GAP.vows, stake)) {
    queueRite(s, 'vows', 'imperial_vows', VOWS, { emp: pr.id });
    s.sflags.riteEmp = pr.id;
    return;
  }
  const n = shortName(pr);
  riteLog(s, 'vows', riteLine(s, 'vows', !home(s) && !isChristian(s)
    ? [`The third of January: the vows for the safety of ${n} are taken where you are, as they are on the Capitol, and you say the words with the rest.`]
    : isChristian(s)
    ? [
      `The vows for the safety of ${n} are renewed on the Capitol on the third of January. You keep to your house, and this year nobody comes to ask why.`,
      `The third of January: the Senate takes the vows for the safety of ${n}. You are unwell that morning, as you are most years, and no one remarks on it.`,
    ]
    : [
      `The vows for the safety of ${n} are renewed on the Capitol on the third of January, and your incense goes up with everyone else's.`,
      player(s).senator ? `The third of January: the consuls take the year's vows for the safety of ${n}, and you stand in your place in the ranks of the Senate.` : null,
      `The vows for the safety of ${n}: the priests pay last year's and take this year's, and the freedman with the tablet writes your name down with the rest.`,
    ]), 1);
}

// ——— the omens before battle ———
/** How a general asks the gods before battle in this age: the sacred chickens; in the second century their keepers
 *  (pullarii) are a fading joke; from the third a haruspex reads a victim's liver; a Christian general has the sign of
 *  Christ painted on the shields instead (Lactantius, On the Deaths of the Persecutors 44). */
export type Omen = 'chickens' | 'fading' | 'liver' | 'sign';
export const omenOf = (s: GameState): Omen => (isChristian(s) ? 'sign' : s.year >= 200 ? 'liver' : s.year >= 100 ? 'fading' : 'chickens');
const OMENS: readonly Omen[] = ['chickens', 'fading', 'liver', 'sign'];
const omenIn = (s: GameState, c: Ctx): Omen => (OMENS.includes(c.kind as Omen) ? (c.kind as Omen) : omenOf(s));
/** The battle at the Milvian Bridge was fought on 28 October 312. */
const afterMilvian = (s: GameState): boolean => s.year > 312 || (s.year === 312 && s.month >= 10);
/** The odds the whole army will carry the sign: the more Christians in the Empire, the more of them in the ranks. */
export const signOdds = (s: GameState): number => clamp(0.5 + rel(s).christians / 100, 0.5, 0.9);
const auspiceOdds = (s: GameState): number => clamp(0.6 + rel(s).pietas / 300, 0.5, 0.9);
const OMEN_GOOD: Record<Omen, string[]> = {
  chickens: [
    'The chickens fall on the grain, scattering it from their beaks: the best of omens. Battle odds +6% for two months.',
    'The keeper cries out the old words: the grain bounces from their beaks to the ground, a perfect omen, and the cheer starts in the front rank and runs back through the legion. Battle odds +6% for two months.',
  ],
  fading: [
    'The old keeper\'s chickens eat as if they had been starved for a week, which they have. The young officers laugh; the men fight the better for it all the same. Battle odds +6% for two months.',
    'The chickens eat. Half the officers think it a farce, and every man in the ranks marches the lighter for it. Battle odds +6% for two months.',
  ],
  liver: [
    'The haruspex holds up the liver: whole, smooth, the head large and well formed. "The gods consent." Battle odds +6% for two months.',
    'Three victims, three perfect livers: the haruspex has never seen the like, he says, and says it loudly. Battle odds +6% for two months.',
  ],
  sign: [
    'By morning the sign of Christ is on every shield in the army, and the men march out singing a hymn half of them do not know the words to. Battle odds +6% for two months.',
    'The Christians in the ranks paint the sign on their comrades\' shields as well as their own, and nobody objects. Battle odds +6% for two months.',
  ],
};
const OMEN_BAD: Record<Omen, string> = {
  chickens: 'The keeper opens the cage. Nothing comes out.',
  fading: 'The keeper scatters the grain. The birds turn their backs on it.',
  liver: 'The haruspex lifts the liver from the victim, and his face changes.',
  sign: 'Not every man in the army will carry the sign.',
};
const CHICKENS: Opening[] = [
  { ok: (s) => omenOf(s) === 'chickens', text: () => 'At dawn before the battle the keeper of the sacred chickens opens their cage and scatters the grain. They will not eat. They will not even come out. The men are watching. Every soldier knows what it means.' },
  { ok: (s) => omenOf(s) === 'chickens', text: () => 'The pullarius, the keeper of the sacred chickens, comes to your tent white-faced: the birds would not touch their grain. He swears he kept them hungry since yesterday, as a keeper should, which is the usual way of making sure. The tribunes have heard already, and by now so has the camp.' },
  { ok: (s) => omenOf(s) === 'chickens' && s.year > -249, text: () => 'The chickens will not eat, and every officer in your tent is thinking of the same story: Claudius Pulcher off Drepana, who threw the sacred chickens into the sea, saying "Let them drink, then, since they will not eat," and lost the fleet, and was tried for it. The men have not forgotten it either.' },
  { ok: (s) => omenOf(s) === 'chickens', text: () => 'The cage is opened in front of the legion, drawn up in the grey before dawn. One chicken comes out, looks at the grain, and walks back in. Somewhere in the ranks a man laughs, and stops.' },
  { ok: (s) => omenOf(s) === 'fading', text: () => 'The legion still carries a keeper of the sacred chickens on its rolls, an old man with a cage of thin birds whom the young officers treat as a joke and the old soldiers do not. This morning the joke will not eat. Nobody in the front ranks is laughing.' },
  { ok: (s) => omenOf(s) === 'fading', text: () => 'Hardly anyone takes the sacred chickens seriously any more, except the men who have to fight. This morning the keeper, the last of his trade in the province, scatters the grain, the birds turn their backs on it, and the word goes down the lines faster than any order.' },
  { ok: (s) => omenOf(s) === 'liver', text: () => 'The keepers of the sacred chickens are long gone: a haruspex reads the omens for the army now, in the liver of a sheep killed at dawn. He holds it up to the light, turns it, and shakes his head. The head of the liver is missing, the worst of signs, and the men nearest the altar have seen his face.' },
  { ok: (s) => omenOf(s) === 'liver', text: () => 'The haruspex will not meet your eye. The liver of the first victim is diseased; so is the second. "The gods are not ready," he says, loud enough for the tribunes to hear, and the tribunes make sure the centurions hear it too.' },
  { ok: (s) => omenOf(s) === 'sign', text: () => 'You have ordered the sign of Christ painted on the shields, as the emperor did before the battle at the Milvian Bridge: the X and the P, one stroke through the other. The Christians in the ranks cheer. The men of the old legions, who keep Sol and Mars, put down their brushes and look at their centurions.' },
  { ok: (s) => omenOf(s) === 'sign', text: () => 'The painters have finished half the cohorts when the trouble starts: a standard-bearer who has sacrificed to Mars all his life will not carry a shield with the Christians\' sign into battle, and his whole century stands with him.' },
];
/** The omen before battle came out badly: the scene opens the way this age reads the gods. */
function badOmen(s: GameState, kind: Omen): string {
  queueRite(s, 'chickens', 'chickens', CHICKENS, { kind });
  return OMEN_BAD[kind];
}

// ————————————————— Events —————————————————

const EV: Record<string, EventDef> = {
  prodigy: {
    id: 'prodigy', image: '⚡', title: () => 'Prodigies Reported to the Senate',
    text: (s, c) => `The consul reads the list to the Senate: ${c.text}\n\nThe peace between Rome and her gods (${Math.round(rel(s).pax)}) is a matter of state. The pontiffs propose a full expiation: forty days of sacrifices, a lectisternium, a public supplication. The treasury would bear it.${collegeOf(s) === 'xvvir' && !booksBurnt(s) ? `\n\nAs one of ${sibylKeepers(s.year).few}, you could propose that the Sibylline Books be consulted, and read the oracle yourself.` : ''}`,
    options: [
      { label: 'Speak for the full expiation.', hint: () => 'Treasury −300,000; peace with the gods +12; pietas +4; optimates +2', effect: (s) => { s.world.treasury -= 300_000; return fx.join('Treasury −300,000', pax(s, 12), pietas(s, 4), fx.standing(s, 'optimates', 2)); } },
      { label: 'A modest sacrifice will do.', hint: () => 'Treasury −60,000; peace with the gods +4', effect: (s) => { s.world.treasury -= 60_000; return fx.join('Treasury −60,000', pax(s, 4)); } },
      {
        label: 'Consult the Sibylline Books, and read them yourself.', hint: (s) => `${sibylKeepers(s.year).member}s only. Peace with the gods +8; influence +8; pietas +3; for six months you may produce an oracle on any motion (The Gods actions)`, blocked: (s) => (booksBurnt(s) ? BOOKS_GONE : collegeOf(s) === 'xvvir' ? null : `Only one of ${sibylKeepers(s.year).few} may open the Books.`),
        effect: (s) => { s.flags.sibylAt = absMonth(s); return fx.join(pax(s, 8), fx.influence(s, 8), pietas(s, 3), 'The Books say what Rome needs to hear, in verses only you can construe'); },
      },
      { label: 'Call it superstition for old women.', hint: (s) => (player(s).traits.includes('cynical') ? 'Peace with the gods −6; pietas −8; the populares like plain speaking' : 'Peace with the gods −6; pietas −10'), effect: (s) => fx.join(pax(s, -6), pietas(s, player(s).traits.includes('cynical') ? -8 : -10), fx.standing(s, 'populares', 1)) },
    ],
  },
  pestilence: {
    id: 'pestilence', image: '☠', title: () => 'Pestilence',
    text: (s) => `A sickness is in the city. ${pestDead(s)}; the courts are closed; ${pestBlame(s)} (peace with the gods ${Math.round(rel(s).pax)}).`,
    options: [
      { label: 'Flee to the country with your household.', hint: () => 'Safe; popularity −3, stress +5', effect: (s) => fx.join(fx.popularity(s, -3), fx.stress(s, 5)) },
      { label: 'Stay, pay for physicians and sacrifices for your district.',
        labelFn: (s) => (isChristian(s) ? 'Stay with the brethren: physicians and alms for your district, and your own hands for the sick.' : ritesBanned(s) ? 'Stay, pay for physicians and bread for your district.' : 'Stay, pay for physicians and sacrifices for your district.'),
        hint: () => '−3,000 denarii; popularity +5; pietas +5; peace with the gods +3; 25%: you fall ill (health −20)', effect: (s) => { const parts = [fx.money(s, -3000), fx.popularity(s, 5), pietas(s, 5), pax(s, 3)]; if (rand(s) < 0.25) parts.push(fx.health(s, -20)); return fx.join(...parts); } },
      { label: 'Call for a dictator to drive the nail into the temple wall, as in the old days.',
        labelFn: (s) => PEST_RITE[pestRite(s) ?? 'nail'].label,
        hint: () => 'Peace with the gods +10; pietas +3; stability +2',
        hidden: (s) => !pestRite(s),
        blocked: (s) => (pestRite(s) ? null : !isChristian(s) && !player(s).senator && !ritesBanned(s) ? 'It is for a senator to move it.' : isChristian(s) ? 'The Church may not pray in the streets while the law forbids it.' : 'The emperors\' law forbids the old sacrifices.'),
        effect: (s) => { s.world.stability = clamp(s.world.stability + 2, 0, 100); return fx.join(PEST_RITE[pestRite(s) ?? 'nail'].done, pax(s, 10), pietas(s, 3), 'Stability +2'); } },
    ],
  },
  fest_lupercalia: {
    id: 'fest_lupercalia', image: '🐺', title: () => 'The Lupercalia',
    text: (s, c) => riteOpening(s, LUPERCALIA, c),
    options: [
      { label: 'Run with the Luperci.', hint: () => 'Popularity +4; pietas +3; stress −5', effect: (s) => fx.join(fx.popularity(s, 4), pietas(s, 3), fx.stress(s, -5)) },
      { label: 'Watch from the steps with your friends.', hint: () => 'Influence +2; stress −3', effect: (s) => fx.join(fx.influence(s, 2), fx.stress(s, -3)) },
    ],
  },
  fest_parentalia: {
    id: 'fest_parentalia', image: '🕯', title: () => 'The Parentalia',
    text: (s, c) => riteOpening(s, PARENTALIA, c),
    options: [
      { label: 'Honour the ancestors with a family feast at the tombs.', labelFn: (s) => (isFreedman(s) ? 'Honour your dead with a feast at the tombs.' : 'Honour the ancestors with a family feast at the tombs.'), hint: () => '−300 denarii; pietas +5; prestige of the house +1', blocked: (s) => (s.player.money < 300 ? 'You need 300 denarii.' : null), effect: (s) => { s.families[s.playerFamilyId].prestige += 1; return fx.join(fx.money(s, -300), pietas(s, 5), 'Prestige of the house +1'); } },
      { label: 'Leave a cake and violets, and get back to work.', hint: () => 'Pietas +1', effect: (s) => pietas(s, 1) || 'The dead are content, more or less.' },
    ],
  },
  fest_saturnalia: {
    id: 'fest_saturnalia', image: '🎲', title: (s) => (inUse('io_saturnalia', s.year) ? 'Io Saturnalia!' : 'The Saturnalia'),
    text: (s, c) => riteOpening(s, SATURNALIA, c),
    options: [
      { label: 'Throw open your house: feast your clients and your household.', hint: () => '−1,500 denarii; clients +6; stress −12; your household\'s loyalty +5', blocked: (s) => (s.player.money < 1500 ? 'You need 1,500 denarii.' : null), effect: (s) => { for (const x of s.player.household ?? []) x.loyalty = Math.min(100, x.loyalty + 5); return fx.join(fx.money(s, -1500), fx.clients(s, 6), fx.stress(s, -12), (s.player.household ?? []).length ? 'your household\'s loyalty +5' : ''); } },
      { label: 'Gamble through the holiday.', hint: () => '50%: +1,000; 50%: −1,000; stress −8 either way', blocked: (s) => (s.player.money < 1000 ? 'You need 1,000 denarii to stake.' : null), effect: (s) => fx.join(fx.money(s, rand(s) < 0.5 ? 1000 : -1000), fx.stress(s, -8)) },
      { label: 'Retire to your study, away from the noise.', hint: () => 'Learning +1; stress −4', effect: (s) => fx.join(fx.improve(s, 'learning'), fx.stress(s, -4)) },
    ],
  },
  fest_megalesia: {
    id: 'fest_megalesia', image: '🥁', title: () => 'The Megalesia',
    text: (s, c) => riteOpening(s, MEGALESIA, c),
    options: [
      { label: 'Give the customary dinner for your friends.', hint: () => '−800 denarii; influence +4; pietas +1', blocked: (s) => (s.player.money < 800 ? 'You need 800 denarii.' : null), effect: (s) => fx.join(fx.money(s, -800), fx.influence(s, 4), pietas(s, 1)) },
      { label: 'Go to the plays.', labelFn: (s) => early(s, 'Go to the plays.'), hint: () => 'Popularity +1; stress −5', effect: (s) => fx.join(s.year >= -194 ? '' : 'You stand in the crowd below the temple and see one race in three. A small boy on somebody\'s shoulders tells you who is winning', fx.popularity(s, 1), fx.stress(s, -5)) },
    ],
  },
  chickens: {
    id: 'chickens', image: '🐔',
    title: (s, c) => ({ chickens: 'The Sacred Chickens Will Not Eat', fading: 'The Sacred Chickens Will Not Eat', liver: 'The Liver Is Wrong', sign: 'The Men Will Not Paint the Sign' })[omenIn(s, c)],
    // a scene queued without an opening (an old save) opens the way its age reads the gods
    text: (s, c) => (c.v === undefined ? (CHICKENS.find((o) => o.ok?.(s)) ?? CHICKENS[0]).text(s, c) : riteOpening(s, CHICKENS, c)),
    options: [
      { label: 'Wait for better omens.', labelFn: (s, c) => (omenIn(s, c) === 'liver' ? 'Sacrifice again tomorrow, until the gods consent.' : omenIn(s, c) === 'sign' ? 'Let every man carry what god he will.' : 'Wait for better omens.'),
        hint: (s, c) => (omenIn(s, c) === 'sign' ? 'No battle bonus; the men approve your forbearance (loyalty +3)' : 'No battle bonus; your men approve your piety (loyalty +3); pietas +3'),
        effect: (s, c) => { if (s.player.command) s.player.command.loyalty = clamp(s.player.command.loyalty + 3, 0, 100); s.flags.omenWait = absMonth(s); const kind = omenIn(s, c); return fx.join(kind === 'sign' ? 'They go into line as they are, some with the sign on the shield and some with a thunderbolt, and one with a duck. Nobody asks him about the duck' : kind === 'liver' ? 'It takes three more animals. The third has a liver without a mark on it, and there is a cheer all down the line, and mutton for everybody' : '', kind === 'sign' ? '' : pietas(s, 3), 'Loyalty +3'); } },
      { label: 'Fight anyway.', labelFn: (s, c) => (omenIn(s, c) === 'sign' ? 'Have it painted on every shield, by order.' : 'Fight anyway.'),
        hint: (s, c) => (omenIn(s, c) === 'sign' ? 'Battle odds −5% for two months: the men of the old gods fight sullenly' : 'Battle odds −5% for two months; pietas −4'),
        effect: (s, c) => { rel(s).auspices = { at: absMonth(s), good: false }; return omenIn(s, c) === 'sign' ? 'The sign goes on every shield, and half the army curses it under its breath' : fx.join(pietas(s, -4), 'You will fight against the auspices'); } },
      {
        label: '"If they will not eat, let them drink." Throw them in the sea.', labelFn: (s, c) => (omenIn(s, c) === 'liver' ? 'Tell the men the liver was perfect.' : '"If they will not eat, let them drink." Throw them in the sea.'),
        hint: (s, c) => `No penalty in battle; peace with the gods −8, pietas −12. If you then lose a battle, ${omenIn(s, c) === 'liver' ? 'the haruspex will talk and ' : ''}Rome will blame you (dignitas −25)`,
        hidden: (s, c) => omenIn(s, c) === 'sign', blocked: (s, c) => (omenIn(s, c) === 'sign' ? 'There are no chickens to drown.' : null),
        effect: (s, c) => {
          const liver = omenIn(s, c) === 'liver';
          rel(s).auspices = undefined; s.flags.drownedChickens = absMonth(s);
          if (liver) s.flags.drownedLiver = 1; else delete s.flags.drownedLiver;
          return fx.join(pax(s, -8), pietas(s, -12), liver ? 'The men cheer the good news. The haruspex says nothing, for now' : 'The men laugh, nervously');
        },
      },
    ],
  },
  vow_due: {
    id: 'vow_due', image: '🏛', title: () => 'Your Vow Falls Due',
    text: (s, c) => { const v = rel(s).vow!; return `${v.his ? 'In the battle line your father vowed' : 'In the battle line you vowed'} a temple to ${v.god} if Rome won. Rome won.${v.his ? ' He is dead, and a vow is a debt like any other: it comes to the heir with the house.' : ''} ${theGod(v.god)} side of the bargain; the priests ask, politely${Number(c.late) ? ' and now less politely' : ''}, when ${v.his ? 'the house will keep its own' : 'you will keep yours'}. A temple costs ${v.cost.toLocaleString()} denarii.`; },
    options: [
      {
        label: 'Build the temple, in your name.', hint: (s) => `−${rel(s).vow!.cost.toLocaleString()} denarii; dignitas +25; pietas +15; peace with the gods +5`, blocked: (s) => (s.player.money < (rel(s).vow?.cost ?? 0) ? 'You cannot afford it yet.' : null),
        effect: (s) => { const v = rel(s).vow!; rel(s).vow = undefined; delete s.flags.vowDelays; s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} dedicated a temple to ${v.god}, vowed in battle.`); return fx.join(fx.money(s, -v.cost), fx.dignitas(s, 25), pietas(s, 15), pax(s, 5)); },
      },
      { label: 'Ask for more time.', hint: (s) => `A year more; pietas −3 (${2 - (s.flags.vowDelays ?? 0)} delay${2 - (s.flags.vowDelays ?? 0) === 1 ? '' : 's'} left)`, blocked: (s) => ((s.flags.vowDelays ?? 0) >= 2 ? 'The priests will wait no longer.' : null), effect: (s) => { const v = rel(s).vow!; v.dueBy = absMonth(s) + 12; s.flags.vowDelays = (s.flags.vowDelays ?? 0) + 1; return pietas(s, -3) || 'A year more.'; } },
      { label: 'Forget the vow.', hint: () => 'Pietas −25; peace with the gods −8; dignitas −10. Rome remembers men who cheat the gods', effect: (s) => { rel(s).vow = undefined; delete s.flags.vowDelays; return fx.join(pietas(s, -25), pax(s, -8), fx.dignitas(s, -10)); } },
    ],
  },
  bacchanalia: {
    id: 'bacchanalia', image: '🍇', title: () => 'The Bacchanalia Scandal',
    text: () => 'A freedwoman has told the consul everything about the night rites of Bacchus: the oaths, the crimes said to be committed in the dark, the thousands sworn in. The Senate has decreed that the cult be hunted down across Italy. Lists are being drawn up. Your name is known to the priestess.',
    options: [
      { label: 'Denounce the cult first, and name others.', hint: () => 'Safe; your fellow initiates are ruined; pietas +5; stress +10; Optimates +4, popularity −3', effect: (s) => { const r = rel(s); r.cults = r.cults.filter((x) => x !== 'bacchus'); return fx.join('The consul\'s clerk writes down every name you give him, and leaves yours off', pietas(s, 5), fx.stress(s, 10), fx.standing(s, 'optimates', 4), fx.popularity(s, -3)); } },
      { label: 'Burn your tokens and keep silent.', hint: (s) => `${pct(0.55 + stat(player(s), 'intrigue') * 0.02)}: no one names you; otherwise dignitas −30 and a heavy fine (−${Math.round(Math.max(2000, s.player.money * 0.2)).toLocaleString()} denarii)`, effect: (s) => { const r = rel(s); r.cults = r.cults.filter((x) => x !== 'bacchus'); if (rand(s) < 0.55 + stat(player(s), 'intrigue') * 0.02) return 'No one names you.'; return fx.join(fx.dignitas(s, -30), fx.money(s, -Math.round(Math.max(2000, s.player.money * 0.2))), 'Named before the consul'); } },
    ],
  },
  isis_banned: {
    id: 'isis_banned', image: '𓋹', title: () => 'The Altars of Isis Torn Down',
    text: () => 'The Senate has ordered the altars of Isis on the Capitol destroyed. The workmen stood before the shrine and would not lift a hand; a magistrate took off his toga, picked up an axe and broke the door himself. Those known to be her devotees are being watched.',
    options: [
      { label: 'Keep your devotion private.', hint: () => 'Stress +4', effect: (s) => fx.stress(s, 4) },
      { label: 'Speak in the goddess\'s defence.', hint: () => 'Populares +4; optimates −5', effect: (s) => fx.join(fx.standing(s, 'populares', 4), fx.standing(s, 'optimates', -5)) },
    ],
  },
  imperial_vows: {
    id: 'imperial_vows', image: '🏺', title: (s) => (dictatorCaesar(s) ? 'Vows for the Safety of Caesar' : s.year < -27 ? 'Vows for the Safety of the First Citizen' : 'Vows for the Emperor\'s Safety'),
    // nobody takes vows for a dead man's safety
    valid: (s, c) => !isWard(s) && (!c.emp || (s.princepsId === String(c.emp) && !!s.people[String(c.emp)]?.alive)),
    text: (s, c) => `${riteOpening(s, VOWS, c)}${isChristian(s) ? '\n\nYou are a Christian. You cannot burn incense to his genius.' : ''}`,
    options: [
      { label: 'Sacrifice generously and be seen to do it.', hint: () => '−1,000 denarii; his opinion +5; pietas +3', blocked: (s) => (isChristian(s) ? 'Your faith forbids it.' : null), effect: (s) => { const pr = s.princepsId ? s.people[s.princepsId] : undefined; if (pr) addOpinion(pr, 5); return fx.join(fx.money(s, -1000), pietas(s, 3), 'His opinion +5'); } },
      { label: 'Attend, as everyone does.', hint: () => 'Nothing', blocked: (s) => (isChristian(s) ? 'Your faith forbids it.' : null), effect: () => 'You pour the incense with the rest.' },
      { label: 'Find a reason to be away from Rome.', labelFn: (s) => (home(s) ? 'Find a reason to be away from Rome.' : 'Find a reason to be out on the road that day.'), hint: (s) => `His opinion −4; ${isChristian(s) ? '30%' : '10%'}: an informer notices`, effect: (s) => { const pr = s.princepsId ? s.people[s.princepsId] : undefined; if (pr) addOpinion(pr, -4); const out = home(s) ? '' : player(s).exiled ? 'You are out on the hill road before it is light, and come back when the smoke has gone. In a small town a man who is not there is counted too' : 'You find that a bridge has to be looked at, eight miles off. You look at it until the evening. It is a sound bridge'; if (rand(s) < (isChristian(s) ? 0.3 : 0.1)) { s.pending.push({ eventId: isChristian(s) ? 'christian_denounced' : 'court_suspicion', ctx: {} }); return fx.join(out, 'The Princeps\' opinion −4. Someone noticed.'); } return out ? fx.join(out, 'The Princeps\' opinion −4') : 'The Princeps\' opinion −4.'; } },
    ],
  },
  // the dead man was emperor before you, and not of your making: the House looks to you
  deification_mine: {
    id: 'deification_mine', image: '🦅', title: () => 'What He Was Is Yours to Say',
    valid: (s, c) => s.princepsId === s.playerId && !!s.people[String(c.pid)],
    text: (s, c) => `${shortName(s.people[String(c.pid)])} is dead, and you have his place. The consuls have put it down for the next sitting: what is to be done about his name? There are two drafts on the table. In one he is a god, with a temple and a priest. In the other the masons go round with chisels. The House has read both, and is looking at your face.`,
    options: [
      { label: 'Let him be a god.', hint: () => 'Pietas +2; stability +2; the treasury pays for the temple (−200,000)', effect: (s, c) => { log(s, `The Senate declares ${shortName(s.people[String(c.pid)])} a god, on the emperor's word.`, 'politics'); s.world.treasury -= 200_000; s.world.stability = clamp(s.world.stability + 2, 0, 100); return fx.join('It is carried without a voice against it. Whoever sits in your chair tomorrow will know what is usual', pietas(s, 2), 'stability +2, the treasury −200,000'); } },
      { label: 'Let the matter drop.', hint: () => 'Nothing', effect: () => 'The two drafts are put away in one box. His statues stay where they are, and nobody cleans them.' },
      { label: 'Send for the masons.', hint: () => 'The city cheers (popularity +4); stability −2; Traditionalists −3', effect: (s, c) => { log(s, `The memory of ${shortName(s.people[String(c.pid)])} is damned, on the emperor's word. His name comes off the stones.`, 'politics'); s.world.stability = clamp(s.world.stability - 2, 0, 100); return fx.join('By evening there are holes in every arch in the city, the length of a name', fx.popularity(s, 4), fx.standing(s, 'optimates', -3), 'stability −2'); } },
    ],
  },
  deification: {
    // what each emperor's case was is in data/consecratio.ts; a man the game made has the old question
    id: 'deification', image: '🦅', title: (s, c) => (damnedCase(s, c) ? 'What Shall Be Done With His Name?' : s.year >= 337 ? 'His Name Among the Gods' : 'Shall He Be a God?'),
    text: (s, c) => { const d = s.people[String(c.pid)]; const m = memoryOf(s, d); if (m) return m.text; return `${shortName(d)} is dead, and the Senate must decide what he was. His successor wants him declared a god, Divus, ${s.year >= 337 ? 'as his fathers were, though he is to be buried from a church' : 'with a temple and a priest of his own'}. Some senators remember things about him that gods should not have done. Others propose that his memory be damned, his name chiselled off every monument.`; },
    options: [
      { label: 'Vote him among the gods.', labelFn: (s, c) => (damnedCase(s, c) ? 'Vote to condemn him.' : 'Vote him among the gods.'), hint: (s, c) => `The new Princeps\' opinion +8${damnedCase(s, c) ? '' : '; pietas +2'}`,
        effect: (s, c) => {
          const pr = s.princepsId ? s.people[s.princepsId] : undefined, d = s.people[String(c.pid)], bad = damnedCase(s, c);
          if (pr) addOpinion(pr, 8);
          log(s, bad ? `The Senate damns the memory of ${shortName(d)}. His acts are void, and his name comes off the stones.` : s.year >= 337 ? `The Senate enters ${shortName(d)} among the gods, as it did his predecessors. There will be no temple.` : `The Senate declares ${shortName(d)} a god.`, 'politics');
          const said = bad ? 'You vote with the rest. There is a man at the door already with a ladder' : s.year >= 337 ? 'You vote with the rest. It takes less time than the minutes' : '';
          return fx.join(said, bad ? '' : pietas(s, 2), 'The Princeps\' opinion +8');
        } },
      { label: 'Abstain, and say nothing.', hint: () => 'Nothing', effect: () => 'The vote passes without you.' },
      { label: 'Move that his memory be damned.', labelFn: (s, c) => (damnedCase(s, c) ? 'Say a word for the dead man.' : memoryOf(s, s.people[String(c.pid)]) ? 'Say what else you remember of him.' : 'Move that his memory be damned.'),
        hint: (s, c) => { const pr = s.princepsId ? s.people[s.princepsId] : undefined; const kin = pr && pr.familyId === s.people[String(c.pid)].familyId; return kin ? 'He was the new Princeps\' own kin: his opinion −30. Traditionalists +6' : `The new Princeps\' opinion −5${memoryOf(s, s.people[String(c.pid)]) ? '' : ' (he may agree in private)'}; Traditionalists +6`; },
        effect: (s, c) => {
          const pr = s.princepsId ? s.people[s.princepsId] : undefined, d = s.people[String(c.pid)], m = memoryOf(s, d); const kin = pr && pr.familyId === d.familyId;
          if (pr) addOpinion(pr, kin ? -30 : -5);
          const said = !m ? '' : m.fate === 'damned' ? 'You say that he kept the roads up. It is quite true. It is received in silence, and afterwards two old men press your hand in the porch, one after the other, without a word' : `You say it plainly, and it is heard, and the vote is taken as if you had coughed. ${shortName(d)} is a god by the evening`;
          return fx.join(said, fx.standing(s, 'optimates', 6), kin ? 'The Princeps\' opinion −30' : 'The Princeps\' opinion −5');
        } },
    ],
  },
  christians_accused: {
    id: 'christians_accused', image: '✝', title: () => 'Christians Before Your Tribunal',
    text: (_s, c) => `In ${PROVINCES[String(c.province)].name}, an anonymous pamphlet has been nailed up naming dozens of people as Christians: tradesmen, slaves, two of the town council, and a widow of good family. The temple priests say the sacrifices go unbought and the gods are neglected. The law is unclear. Those who admit it and persist are, in principle, to be executed for their obstinacy.`,
    options: [
      { label: 'Follow the emperor\'s line: do not hunt them; punish only those accused openly who refuse to sacrifice.', hint: () => 'Pietas +2; dignitas +2; some executions', effect: (s) => fx.join(pietas(s, 2), fx.dignitas(s, 2), 'A few die. Most sacrifice and go home. The pamphlet is ignored.') },
      { label: 'Make an example of them.', hint: () => 'Pietas +5 with the temples; the Christians remember you; 20%: riots in the city (your legions\' loyalty −5, if you hold a command)', blocked: (s) => (isChristian(s) ? 'You could not.' : null), effect: (s) => { s.flags.persecutor = 1; const parts = [pietas(s, 5)]; if (rand(s) < 0.2 && s.player.command) { s.player.command.loyalty = clamp(s.player.command.loyalty - 5, 0, 100); parts.push('Riots: loyalty −5'); } return fx.join(...parts, 'The arena has its victims.'); } },
      { label: 'Throw out anonymous accusations: they have no place in our age.', hint: () => 'Pietas −2; a reputation for justice (dignitas +4)', effect: (s) => fx.join(pietas(s, -2), fx.dignitas(s, 4)) },
    ],
  },
  christian_household: {
    id: 'christian_household', image: '🕊', title: () => 'A Christian in Your House',
    text: (s) => { const sp0 = s.people[player(s).spouseId ?? '']; const sp = sp0?.alive ? sp0 : undefined; return `${sp ? `Your wife, ${sp.nomen},` : 'Your steward, a freedman you trust with everything,'} has begun to slip out before dawn on certain days, and no longer joins the household at the shrine of the Lares. When you ask, the answer is honest: ${sp ? 'she has' : 'he has'} become a Christian.`; },
    options: [
      { label: 'Tolerate it quietly.', hint: () => '15%: the household is talked about (dignitas −5)', effect: (s) => (rand(s) < 0.15 ? fx.dignitas(s, -5) : 'The house keeps its secret.') },
      { label: 'Forbid it.', hint: (s) => `Pietas +2; stress +5${wifeOf(s) ? '; her opinion −6, and she does not leave them' : ''}`, effect: (s) => { const w = wifeOf(s); if (w) addOpinion(w, -6, 'You forbade me my faith'); return fx.join(w ? 'She hears you to the end. She does everything as she did it before, and the house is run as well as ever, and she does not sing in the yard any more' : '', pietas(s, 2), fx.stress(s, 5), w ? 'Her opinion −6' : ''); } },
      { label: 'Ask to hear what these people believe.', hint: () => 'Learning; a door opens (you may join the Christians later)', effect: (s) => { s.flags.heardGospel = 1; return fx.join(fx.improve(s, 'learning'), 'You listen through a long evening.'); } },
    ],
  },
  christian_denounced: {
    id: 'christian_denounced', image: '⚖', title: () => 'Denounced as a Christian',
    valid: (s) => (isChristian(s) || !!s.flags.catechumen) && mayBeDenounced(s) && s.princepsId !== s.playerId && !isWard(s) && onRomanSoil(s),
    text: (s, c) => c.again ? 'The informer has taken your money and gone back to the magistrate. You are sent for a second time. The altar is where it was, and so is the pinch of incense; the clerk who took your silver does not look up.'
      : s.player.generation % 2 === 0 ? 'Two men of the watch wait in your street until you come out. Somebody has given the magistrate a list, and your name is on it. In the court a clerk reads you what you are said to be, and asks if it is so. If it is not, there is the brazier, and there is the emperor\'s image: a little incense, a curse on Christ, and you may go home to your dinner. If it is, he will ask you twice more.'
      : 'An informer has laid a charge: you are a Christian. You are summoned before the magistrate, who is not a cruel man. He has an altar and a pinch of incense ready. Sacrifice to the gods and the emperor\'s genius, curse Christ, and you go free. Many have.',
    options: [
      { label: 'Burn the incense. God will understand, or will not.', hint: (s) => (isChristian(s) ? 'You go free; you have lapsed and leave the Church; stress +20' : 'You go free, and your name comes off the list of the catechumens; stress +20'), effect: (s) => { leaveChurch(s); return fx.join('You are free. The brethren will not look at you', fx.stress(s, 20)); } },
      { label: 'Buy off the informer and the magistrate\'s clerks.', hint: (s) => `−${Math.max(5000, Math.round(s.player.money * 0.25)).toLocaleString()} denarii; 70%: the charge is dropped, otherwise you must choose again`, effect: (s) => { const cost = Math.max(5000, Math.round(s.player.money * 0.25)); const parts = [fx.money(s, -cost)]; if (rand(s) < 0.7) return fx.join(...parts, 'The charge is dropped.'); s.pending.unshift({ eventId: 'christian_denounced', ctx: { again: 1 } }); return fx.join(...parts, 'The magistrate is not for sale.'); } },
      { label: 'Flee to a distant province.', hint: () => 'Five years in exile; you lose your office; dignitas −40', effect: (s) => { const pc = player(s); pc.exiled = true; s.player.inRome = false; s.flags.exileUntil = s.year + 5; delete pc.currentOffice; return fx.join(fx.dignitas(s, -40), 'You slip away by night with your family.'); } },
      { label: '"Christianus sum." Confess, and die.', hint: (s) => `You will be executed${heirNote(s) || '; your heir inherits'}; the Church will keep your tomb and your day`, effect: (s) => { s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} died a martyr for the Christian faith.`); const dead = player(s); playerDies(s, 'a martyr for the faith of Christ'); return passio(s, dead, 'sword'); } },
    ],
  },
};
Object.assign(EVENTS, EV);

// ————————————————— Actions —————————————————

const sacrificeCost = (s: GameState) => Math.min(3000, 150 + Math.round(Math.max(0, s.player.money) * 0.01));
const notChristian = (s: GameState) => (isChristian(s) ? 'Your faith forbids sacrifice.' : null);
/** no victims, no temples, no reading of entrails (engine/riteLaw.ts) */
const banned = ritesShut;
const inRome = (s: GameState) => (s.player.inRome ? null : 'You must be in Rome.');

ACTIONS.push(
  {
    id: 'sacrifice', name: 'Sacrifice at the Temples', category: 'religion',
    desc: 'A white bull to Jupiter on the Capitol, incense for the Lares at home, a lamb at the shrine of your family\'s god. Piety fades if it is not renewed, and Rome notices who keeps the old ways. Costs a share of your wealth.',
    visible: (s) => !isChristian(s) && !s.player.soldier,
    cost: sacrificeCost,
    blocked: (s) => notChristian(s) ?? banned(s) ?? notInRome(s) ?? (s.player.money < sacrificeCost(s) ? 'You cannot afford the victims.' : null),
    run: (s) => {
      const o = rel(s).omen, dark = !!o && o.year === s.year && !o.good && !o.averted;
      if (dark) o.averted = 1;
      return fx.join(fx.money(s, -sacrificeCost(s)), pietas(s, 8), pax(s, 0.6), fx.stress(s, player(s).traits.includes('pious') ? -8 : -3), dark ? 'The haruspex looks at this liver for a long time and nods. The dark omen is turned away, and costs you no votes' : '');
    },
  },
  {
    id: 'consult_haruspex', name: 'Consult a Haruspex', category: 'religion',
    desc: 'An Etruscan diviner reads the liver of a sheep for the year ahead. Good omens are worth votes; bad ones are best kept quiet, and can be sacrificed away.',
    visible: (s) => !isChristian(s) && !s.player.soldier,
    cost: () => 400,
    blocked: (s) => notChristian(s) ?? banned(s) ?? (rel(s).omen?.year === s.year ? 'You already know this year\'s omens.' : s.player.money < 400 ? 'You need 400 denarii.' : null),
    odds: (s) => clamp(0.55 + rel(s).pietas / 400, 0.4, 0.8),
    run: (s) => {
      const good = rand(s) < clamp(0.55 + rel(s).pietas / 400, 0.4, 0.8);
      rel(s).omen = { year: s.year, good };
      return fx.join(fx.money(s, -400), good ? 'The liver is perfect: favourable omens for the year (+3 in elections)' : 'The liver is diseased at the head: dark omens for the year (−3 in elections, unless you sacrifice them away)');
    },
  },
  {
    id: 'seek_priesthood', name: 'Seek a Priesthood', category: 'religion',
    desc: 'Win co-optation into one of the great colleges of priests: a seat for life, dignitas, and a power to use in politics.',
    visible: (s) => player(s).senator && !collegeOf(s) && !isChristian(s),
    blocked: (s) => inRome(s) ?? (s.flags.devotusVivit ? 'You devoted yourself to the gods below and lived: you may never sacrifice for Rome again.' : player(s).dignitas < 60 ? 'Requires 60 Dignitas.' : absMonth(s) - (s.flags.priestTry ?? -1e6) < 12 ? 'You were passed over within the year. Wait for the next empty chair.' : null),
    arg: { kind: 'route', label: 'Which college?', options: (s) => (Object.keys(COLLEGES) as College[]).filter((c) => c !== 'epulo' || s.year >= -196 /* the epulones are first chosen in 196 BC: Livy 33.42 */).map((c) => ({ value: c, label: collegeTitle(s.year, c).name, detail: `${COLLEGES[c].power}${priestSponsor(s) ? ` ${shortName(priestSponsor(s)!)} will nominate you (+8%), and you will owe him.` : ' No friend in the Senate thinks well enough of you to nominate you (opinion 30).'}` })) },
    odds: (s, arg) => priestOdds(s, (arg as College) ?? 'pontifex'),
    run: (s, arg) => {
      const c = ((arg as College) ?? 'pontifex');
      const sp = priestSponsor(s);
      if (rand(s) < priestOdds(s, c)) {
        if (sp) addBond(s, 'gratia', sp.id, 'he nominated you to the college');
        return fx.join(tribesChoose(s.year) ? `Seventeen tribes, drawn by lot, vote for you, and the ${collegeTitle(s.year, c).name} must take you in` : `The ${collegeTitle(s.year, c).name} co-opts you`, sp ? `${shortName(sp)} put your name forward, and you owe him for it (gratia)` : '', fx.addTrait(s, c), fx.dignitas(s, 15), pietas(s, 10));
      }
      s.flags.priestTry = absMonth(s);
      return fx.join(tribesChoose(s.year) ? 'The tribes choose another man' : 'The college chooses another man', fx.stress(s, 3));
    },
  },
  {
    id: 'watch_skies', name: 'Watch the Skies', category: 'religion',
    desc: 'As an augur, announce that you are watching the heavens for omens. No assembly may vote while an augur reports unfavourable signs: the law before the people lapses. Legal, sacred, and infuriating to its proposer.',
    visible: (s) => collegeOf(s) === 'augur',
    blocked: (s) => {
      const m = s.senate.motion;
      if (!m || m.kind === 'decree' || !m.lawId) return 'There is no law before the assemblies.';
      if (m.vetoed) return 'The motion is already blocked.';
      if (m.proposerId === s.playerId) return 'It is your own law.';
      if ((s.flags.skiesAt ?? -1e6) > absMonth(s)) return 'You have sworn to watch the skies no more.';
      if (absMonth(s) - (s.flags.skiesAt ?? -1e6) < 12) return 'Twice in a year and no one will believe your omens.';
      return null;
    },
    gain: () => 'The law cannot be voted on; its proposer\'s opinion −20, his house −15; Optimates +3, popularity −3, pietas −2',
    run: (s) => {
      const m = s.senate.motion!;
      m.vetoed = true;
      s.flags.skiesAt = absMonth(s);
      const prop = s.people[m.proposerId];
      if (prop) { addRelation(s, prop.familyId, -15); addOpinion(prop, -20); }
      return fx.join(`"Alio die!" You report lightning in the west: "${m.title}" cannot be voted on`, prop ? `The ${gentes(s.families[prop.familyId].nomen)}: relation −15, his own opinion −20` : '', fx.standing(s, 'optimates', 3), fx.popularity(s, -3), pietas(s, -2));
    },
  },
  {
    id: 'pontifical_ruling', name: 'Rule on Sacred Law', category: 'religion',
    desc: 'The pontiffs decide on adoptions, wills, burials and whether a house\'s land is consecrated. A favourable ruling for a great family puts it in your debt.',
    visible: (s) => collegeOf(s) === 'pontifex' || player(s).currentOffice === 'pontifex_maximus' || !!s.magistrates.pontifex_maximus?.includes(s.playerId),
    blocked: (s) => (absMonth(s) - (s.flags.rulingAt ?? -1e6) < 12 ? 'The college sits on such matters once a year.' : null),
    arg: { kind: 'family', label: 'Which house brings a case?', options: (s) => Object.values(s.families).filter((f) => !f.isPlayer && f.prestige >= 25).sort((a, b) => b.prestige - a.prestige).slice(0, 12).map((f) => ({ value: f.id, label: `${f.nomen}${f.cognomen ? ' ' + f.cognomen : ''}`, detail: `relation ${Math.round(f.relation)}` })) },
    run: (s, arg) => {
      const f = arg ? s.families[arg] : undefined;
      if (!f) return 'No case.';
      s.flags.rulingAt = absMonth(s);
      addRelation(s, f.id, 15);
      return fx.join(`You rule for the ${gentes(f.nomen)} on a disputed adoption`, `The ${gentes(f.nomen)}: relation +15`, fx.influence(s, 5), fx.dignitas(s, 2));
    },
  },
  {
    id: 'sibylline_oracle', name: 'Produce an Oracle', category: 'religion',
    desc: 'After a prodigy, the keepers of the Books consult the Sibylline Books. The verses are obscure; you decide what they mean. Swing the Senate for or against the motion before it.',
    visible: (s) => collegeOf(s) === 'xvvir',
    blocked: (s) => (booksBurnt(s) ? BOOKS_GONE : !s.senate.motion ? 'There is no motion before the Senate.' : absMonth(s) - rel(s).prodigyAt > 6 && absMonth(s) - (s.flags.sibylAt ?? -1e6) > 6 ? 'The Books are opened only after a prodigy (within six months).' : absMonth(s) - (s.flags.oracleAt ?? -1e6) < 12 ? 'You produced an oracle this year already.' : null),
    gain: () => 'Support for the motion ±10 points in every bloc, as you read the verses; pietas −1',
    arg: { kind: 'route', label: 'What do the Books say?', options: () => [{ value: 'for', label: 'The gods favour the motion' }, { value: 'against', label: 'The gods forbid it' }] },
    run: (s, arg) => {
      const m = s.senate.motion!;
      const d = arg === 'against' ? -0.1 : 0.1;
      for (const k of Object.keys(m.support) as (keyof typeof m.support)[]) m.support[k] = clamp(m.support[k] + d, 0, 1);
      s.flags.oracleAt = absMonth(s);
      return fx.join(`The Books are read: the gods ${arg === 'against' ? 'forbid' : 'favour'} "${m.title}". Support in every bloc ${arg === 'against' ? '−10' : '+10'} points`, pietas(s, -1));
    },
  },
  {
    id: 'sacred_feast', name: 'Lay the Feast of Jupiter', category: 'religion',
    desc: 'At the Roman and Plebeian Games the epulones lay a banquet for Jupiter, Juno and Minerva on the Capitol, and feast the Senate. You may add to it from your own purse.',
    visible: (s) => collegeOf(s) === 'epulo',
    blocked: (s) => (s.month !== 8 && s.month !== 10 ? 'Only at the Ludi Romani (September) or Plebeii (November).' : s.player.money < 3000 ? 'You need 3,000 denarii.' : (s.flags.feastYear ?? -1e6) === s.year * 12 + s.month ? 'Done this festival.' : null),
    cost: () => 3000,
    gain: () => 'Popularity +6, influence +4, pietas +4',
    run: (s) => { s.flags.feastYear = s.year * 12 + s.month; return fx.join('Jupiter reclines on his couch and Juno and Minerva sit in their chairs, and the Senate dines before them at your expense', fx.money(s, -3000), fx.popularity(s, 6), fx.influence(s, 4), pietas(s, 4)); },
  },
  {
    id: 'take_auspices', name: 'Take the Auspices', category: 'command',
    desc: 'Before battle a general asks the gods for a sign: in the old way the sacred chickens must eat greedily, in later ages the victim\'s liver must be sound. A good omen and the men fight with a will. A bad one, and every soldier knows.',
    visible: (s) => !!s.player.command?.war && !isChristian(s),
    blocked: (s) => (rel(s).auspices && absMonth(s) - rel(s).auspices!.at <= 2 ? 'You have taken the auspices for this campaign.' : s.flags.omenWait === absMonth(s) ? 'You are waiting for better omens. Ask again next month.' : null),
    odds: (s) => auspiceOdds(s),
    gain: (s) => `Good omen: battle odds +6% for two months. Bad omen (${Math.round((1 - auspiceOdds(s)) * 100)}%): you must choose what to do about it.`,
    run: (s) => {
      const kind = omenOf(s);
      if (rand(s) < auspiceOdds(s)) { rel(s).auspices = { at: absMonth(s), good: true }; return pick(s, OMEN_GOOD[kind]); }
      return badOmen(s, kind);
    },
  },
  {
    // Lactantius, On the Deaths of the Persecutors 44: Constantine was told in a dream to mark the heavenly sign of God on his soldiers' shields
    id: 'paint_sign', name: 'Paint the Sign on the Shields', category: 'command',
    desc: 'A Christian general does not ask the chickens. Before the battle at the Milvian Bridge the emperor had the sign of Christ painted on his soldiers\' shields, and won. The Christians in the ranks will fight the harder for it; the men who keep the old gods may not carry it.',
    visible: (s) => !!s.player.command?.war && isChristian(s) && afterMilvian(s),
    blocked: (s) => (rel(s).auspices && absMonth(s) - rel(s).auspices!.at <= 2 ? 'The sign is already on the shields for this campaign.' : s.flags.omenWait === absMonth(s) ? 'You have let each man carry what he will. Ask again next month.' : null),
    odds: (s) => signOdds(s),
    gain: (s) => `The whole army carries it: battle odds +6% for two months. Some refuse (${Math.round((1 - signOdds(s)) * 100)}%): you must choose what to do about it. The more Christians in the Empire, the better the odds.`,
    run: (s) => {
      if (rand(s) < signOdds(s)) { rel(s).auspices = { at: absMonth(s), good: true }; return pick(s, OMEN_GOOD.sign); }
      return badOmen(s, 'sign');
    },
  },
  {
    id: 'vow_temple', name: 'Vow a Temple', category: 'command',
    desc: 'Promise a god a temple in Rome if he gives you victory in this war. The men fight better under a general with a god in his debt (+4% battle odds), and pietas +4. Then you must pay: the god is chosen by lot, the temple 40,000 to 100,000 denarii.',
    visible: (s) => !!s.player.command?.war && !isChristian(s),
    blocked: (s) => (rel(s).vow ? `You have already vowed a temple to ${rel(s).vow!.god}.` : null),
    run: (s) => {
      const god = pick(s, GODS);
      const cost = 40_000 + randInt(s, 0, 6) * 10_000;
      rel(s).vow = { god, cost, at: absMonth(s), war: s.player.command?.war };
      return fx.join(`Before the army you vow a temple to ${god}, costing ${cost.toLocaleString()} denarii, if Rome wins this war`, pietas(s, 4), 'Battle odds +4% until the war ends');
    },
  },
  {
    id: 'join_cult', name: 'Seek Initiation', category: 'religion',
    desc: 'The public gods keep Rome safe; the mysteries promise something for you. Each cult brings comfort and friends, and risks of its own.',
    visible: (s) => !s.player.soldier && availableCults(s).length > 0,
    arg: { kind: 'route', label: 'Which mysteries?', options: (s) => availableCults(s).map((c) => ({ value: c.id, label: c.name, detail: c.id === 'christ' && s.flags.lapsed ? `${readmitHint(s)}.` : `${c.desc} Risk: ${c.risk}`, disabled: c.id === 'magna_mater' && !home(s) ? 'Her brotherhoods meet in Rome, and you are away.' : c.id === 'christ' && !s.flags.heardGospel && rel(s).christians < 2 ? 'You know no Christians who would trust you yet.' : undefined })) },
    run: (s, arg) => {
      const c = CULTS[arg ?? ''];
      if (!c) return 'Nothing happens.';
      const r = rel(s);
      r.cults.push(c.id);
      s.player.houseHistory.push(`${yl(s)}: ${shortName(player(s))} was initiated into the rites of ${inSentence(c.name)}.`);
      if (c.id === 'christ') {
        // not yet baptised: first the catechumenate, then the font at Easter
        r.cults = r.cults.filter((x) => x !== 'christ');
        s.player.houseHistory.pop();
        // baptised once and lapsed: not a catechumen again, but readmitted after penance
        if (s.flags.lapsed) { readmit(s); return fx.join('Through Lent you stand at the church door in sackcloth among the penitents, and at Easter the bishop gives you back communion', fx.stress(s, 10), fx.dignitas(s, -5)); }
        s.flags.heardGospel = 1; s.flags.catechumen = 1; s.flags.instruction = 0;
        return fx.join('A priest signs your forehead with the cross and enrols you among the catechumens', 'Attend instruction (Actions: The Gods); you can be baptised at the Easter vigil after four lessons');
      }
      const rite = INITIATION[c.id] ?? `You are initiated into ${inSentence(c.name)}.`;
      if (c.id === 'bacchus') return fx.join(rite, fx.stress(s, -15), fx.popularity(s, 3), fx.standing(s, 'optimates', -2));
      if (c.id === 'isis') return fx.join(rite, fx.stress(s, -15), fx.health(s, 5), pietas(s, 3));
      if (c.id === 'magna_mater') return fx.join(rite, pietas(s, 6), fx.influence(s, 3));
      return fx.join(rite, fx.stress(s, -10), pietas(s, 3));
    },
  },
  {
    id: 'mithraeum', name: 'Rites in the Mithraeum', category: 'camp',
    desc: 'Descend with your brothers into the cave of the bull-slayer. The mysteries of Mithras bind soldiers of every rank: a raven may sit beside a centurion.',
    visible: (s) => !!s.player.soldier && s.year >= 70,
    blocked: (s) => (isChristian(s) ? 'Your faith forbids the rites of Mithras.' : s.player.soldier && absMonth(s) - (s.flags.mithrasAt ?? -1e6) < 3 ? 'The rites come round every few months.' : null),
    run: (s) => {
      const sol = s.player.soldier!;
      const r = rel(s);
      s.flags.mithrasAt = absMonth(s);
      const first = !r.cults.includes('mithras');
      if (first) r.cults.push('mithras');
      sol.bond = clamp(sol.bond + 6, 0, 100);
      sol.regard = clamp(sol.regard + 3, 0, 100);
      const grades = ['Raven', 'Bridegroom', 'Soldier', 'Lion', 'Persian', 'Courier of the Sun', 'Father'];
      return fx.join(first ? 'You are initiated as a Raven of Mithras' : `You keep the rites as a ${grades[Math.min(6, sol.rank + 1)]}`, 'Bond +6', 'Officers\' regard +3', fx.stress(s, -6));
    },
  },
);

/** A friend in the Senate who will nominate you to the college: the senator who thinks best of you, if he thinks well enough (opinion 30+). */
export function priestSponsor(s: GameState): Person | undefined {
  return Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.id !== s.playerId && p.familyId !== s.playerFamilyId && p.opinion >= 30)
    .sort((a, b) => b.opinion - a.opinion)[0];
}
/** The lex Domitia gave the priesthoods to seventeen tribes (103 BC), Sulla gave them back, Labienus took them again in 63 (Cicero, On the Agrarian Law 2.18; Dio 37.37) */
const tribesChoose = (y: number): boolean => (y >= -103 && y < -81) || (y >= -63 && y < -14);
function priestOdds(s: GameState, c: College): number {
  const pc = player(s);
  const base = 0.1 + pc.dignitas / 600 + stat(pc, 'learning') * 0.02 + (pc.traits.includes('pious') ? 0.15 : 0) + s.families[s.playerFamilyId].prestige / 400 + rel(s).pietas / 400;
  const mod = c === 'pontifex' ? -0.05 : c === 'augur' ? -0.05 : c === 'epulo' ? 0.1 : 0;
  return clamp(base + mod + priestBonus(s) + (priestSponsor(s) ? 0.08 : 0), 0.05, 0.85);
}

function availableCults(s: GameState) {
  const r = rel(s);
  return Object.values(CULTS).filter((c) => !c.soldier && s.year >= c.from && (c.to === undefined || s.year <= c.to) && !r.cults.includes(c.id) && !isChristian(s) && !(c.id === 'christ' && s.flags.catechumen) && (!c.empire || s.era === 'principate' || s.year > 0) && (c.id === 'christ' || !ritesBanned(s)));
}

