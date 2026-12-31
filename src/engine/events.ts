import { LAST_MUNUS, whoseName } from './util';
import { notNow } from './malaTempora';
import { dirtW, spendHold } from './indicia';
import { sourceOf } from '../data/sources';
import { christianStatus } from './faithState';
import { homeRitesBanned, ritesBanned, ritesShut } from './riteLaw';
import { regardNow, withUnsaid } from './unsaid';
import { atTheGrave } from './vitaeState';
import { COURSES } from '../data/schools';
import { fileLines, fileUnder, sceneDate } from './sceneDate';
import { nextEntryText } from './romanYear';
import { benchWords, courtKind, oneJudge } from './bench';
import { eligibility, senateChooses } from './elections';
import { emperorNames, neededWhy } from './historyLock';
import { retell } from './retold';
import { defeatOf } from './tally';
import { HOME_SCENES, holdHomeScenes, keptForHome, releaseHomeScenes, tooFarFor } from './homeScenes';
import type { Faction, GameState, PendingEvent, Person, StatKey } from './types';
import { eraFactionWords, factionName, imperialNames } from './factionNames';
import { rulerWords } from './rulerWords';
import { OFFICES } from '../data/offices';
import { chance, clamp, pick, rand, randInt, weightedPick } from './rng';
import { addBond, bonded, bonds, friendly } from './bonds';
import { remember } from './rivalState';
import {
  addHonour, addOpinion, addRelation, withCause, age, fullName, lawEnacted, log, ownTriumphs, player, playerFamilyMembers, rankOf, sgn, shortName, stat, STAT_NAMES, yearLabel, gentes, hasWife, houseHasMasks, vary, wearsPurple, isPrinceps } from './util';
import { forget } from './memo';
import * as fx from './effects';
import { inExileCamp, isCaptive, wifeAtHome } from './exsiliumState';
import { said, togaText } from './togaDay';
import { advocateChance, advocateCost, benchLine, bribeCost, CALLED_ON, CHARGES, deciders, findAdvocate, isInformer, PATRONS_EDGE, resolveTrial, scheduleTrial, trialStakes, trialChance, trialPushWasted, absMonth } from './courts';
import { isChristian } from './religionState';
import { forHim, mayMeet, whoNow } from './whoNow';
import { heirsElder, isWard } from './childState';
import { tooYoung } from './heirAge';
import { relationLabel } from './family';
import { wordsNow } from './castellumWords';
import { saidOf } from './saidOf';
import { DECORATIONS } from '../data/histwars';
import { PROVINCES, provinceNameIn } from '../data/world';
import { capitalIn } from '../data/mapRegions';
import { provState } from './provstate';
import { ensureRoster } from './campaign';
import { addressAs, wellBorn } from './station';
import { houseManInRome, inRomeNow } from './presence';
import { truthHolds } from './truthGate';
import { mayStillSpeak } from './timeline';
import { isFreedSon, shutToFreed } from './libertusState';
import { inUse } from '../data/datedThings';
import { setEdge, stageEdge } from './stageEdge';
import type { StageAsk } from './stage';
import { markHeard, newFirst, tellIndex, told } from './told';
import { COURT, VOTE_PRICE, WALLS } from '../data/petitio';
import { askedHer, birthText, feasted, quiet, satWithHer, withHer } from './partus';
import { herElection } from './matresState';
import { startRace } from './raceState';
import { noteChoice } from './sui';
import { AMBUSH, STAFF_AMBUSH, STAFF_ROBBERS } from '../data/toldTexts';

export interface EventOption {
  label: string;
  /** a label that depends on the situation (a general's name, a province); falls back to label */
  labelFn?: (s: GameState, ctx: Ctx) => string;
  /** shown under the label: costs, odds, consequences */
  hint?: (s: GameState, ctx: Ctx) => string;
  /** the working behind the choice, for a hover or a line of small print: what someone will think of it, how the odds are
   *  made up. The hint leaves out what the player should find out by choosing (engine/veil.ts) */
  details?: (s: GameState, ctx: Ctx) => string;
  /** null = allowed; string = reason disabled */
  blocked?: (s: GameState, ctx: Ctx) => string | null;
  /** the answer left when every other is shut (engine/lastAnswer.ts); what weighs the others does not count it */
  last?: true;
  /** not shown at all (an empty slot in a list of choices); it should also be blocked, for the bots */
  hidden?: (s: GameState, ctx: Ctx) => boolean;
  effect: (s: GameState, ctx: Ctx) => string;
}

type Ctx = Record<string, string | number>;

export interface EventDef {
  id: string;
  title: (s: GameState, ctx: Ctx) => string;
  text: (s: GameState, ctx: Ctx) => string;
  options: EventOption[];
  /** random pool: weight function (0 = not eligible) */
  weight?: (s: GameState) => number;
  /** months between repeats */
  cooldown?: number;
  once?: boolean;
  /** a conversation: an answer may open the next turn of the same scene, in the same window (engine/sermo.ts) */
  goesOn?: boolean;
  /** the year and month (0 to 11) history gives the scene, which may be the month before it is shown (engine/sceneDate.ts) */
  date?: [number, number];
  /** if present and false, the pending event is silently discarded (its premise vanished) */
  valid?: (s: GameState, ctx: Ctx) => boolean;
  /** what takes the event's place when `valid` fails: a choice still due though its scene has moved (else it is dropped) */
  orElse?: (s: GameState, ctx: Ctx) => PendingEvent | undefined;
  image?: string; // emoji/glyph for flavour
  /** a stage of a crisis (engine/arcs.ts): the event is shown as a scene */
  arc?: { id: string; stage: number; of: number };
  /** shown full screen on the stage (engine/stage.ts StageAsk says what may be asked, ui/stage.tsx draws it):
   *  `stage: { kind: 'battle', step: 1, of: 3 }`, or a function of the state */
  stage?: StageAsk | ((s: GameState, ctx: Ctx) => StageAsk | undefined);
  /** fills the context when picked at random; returning undefined means it cannot happen now */
  ctx?: (s: GameState) => Ctx | undefined;
}

const pct = (p: number) => `${Math.round(p * 100)}%`;
const odds = (s: GameState, k: StatKey, d: number) => `${STAT_NAMES[k]} check: ${pct(fx.checkChance(s, k, d))}`;

/**
 * Openings for scenes that come round often, so the same words are not read twice running. Each opening may say when
 * it fits (era, place, office, how it went last time). The opening is chosen when the scene is queued (rollOpening,
 * which throws the dice) and kept in its ctx as `o`; text() only reads it, so the text is a pure function of state and ctx.
 */
export interface Opening { ok?: (s: GameState, c: Ctx) => boolean; text: (s: GameState, c: Ctx) => string }
export const fitting = (list: Opening[], s: GameState, c: Ctx): number[] => list.map((o, i) => (!o.ok || o.ok(s, c) ? i : -1)).filter((i) => i >= 0);
/** Choose an opening that fits, never the one shown last time when another fits (kept in flags.open_<key>). Call when queuing. */
export function rollOpening(s: GameState, key: string, list: Opening[], c: Ctx): number {
  const fits = fitting(list, s, c);
  const last = s.flags[`open_${key}`];
  // those that this player has read in no life of his go first (told.ts); as many dice are thrown either way
  const pool = newFirst(s, `open_${key}`, fits.length > 1 ? fits.filter((i) => i !== last) : fits);
  const v = pool.length ? pool[Math.floor(rand(s) * pool.length)] : 0;
  markHeard(s, `open_${key}`, fits, v);
  s.flags[`open_${key}`] = v;
  return v;
}
/** Which opening openingText shows: the one chosen at queuing if it still fits, else the first that fits (old saves,
 *  tests). Pure, so an option can answer the opening the player read. */
export function openingIndex(list: Opening[], s: GameState, c: Ctx): number {
  const fits = fitting(list, s, c);
  const o = Number(c?.o);
  return Number.isInteger(o) && fits.includes(o) ? o : (fits[0] ?? 0);
}
/** The opening to show (openingIndex). Pure. */
export function openingText(list: Opening[], s: GameState, c: Ctx): string {
  return list[openingIndex(list, s, c)].text(s, c);
}
function hashOf(x: string): number { let h = 2166136261; for (let i = 0; i < x.length; i++) h = Math.imul(h ^ x.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; }
/**
 * For a scene queued in another file (no ctx of ours): a pure pick seeded by what makes this occasion unique, never the
 * one shown last time when another fits. The scene's effects record it with markOpening.
 */
export function steadyOpening(list: Opening[], s: GameState, c: Ctx, key: string, seed: string): number {
  const fits = fitting(list, s, c);
  const last = s.flags[`open_${key}`];
  const pool = fits.length > 1 ? fits.filter((i) => i !== last) : fits;
  return pool.length ? pool[hashOf(seed) % pool.length] : 0;
}
const inNewRome = (s: GameState) => s.sflags.novaRoma === 'went' && s.year >= 330;
const atHome = (s: GameState) => !player(s).exiled && s.player.inRome;

// election_lost is queued by elections.ts, so its opening is a steady pick (seeded by the election) that its effects record.
const lostUnit = (c: Ctx) => (OFFICES[String(c.office)]?.assembly === 'centuriate' ? 'centuries' : 'tribes');
const lostWinner = (s: GameState, c: Ctx) => s.people[String(c.winner)];
const lostSeats = (s: GameState, c: Ctx) => (s.player.lastElection?.office === c.office ? s.player.lastElection.seats : 1);
const repulsae = (s: GameState, c: Ctx) => s.flags[`repulsa_${c.office}`] ?? 1;
const nth = (n: number) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'][n - 1] ?? `${n}th`;
const LOST_OPEN: Opening[] = [
  { text: (_s, c) => `The tally is read and your name is not among the winners: you placed ${c.place} of ${c.of}. Your rivals smirk as they pass. There will be other years — but every defeat is remembered.` },
  { ok: (s, c) => !senateChooses(s) && Number(c.place) === lostSeats(s, c) + 1 && defeatOf(s, c) === 'near', text: (_s, c) => `A few more of the ${lostUnit(c)} and the seat was yours. You placed ${c.place} of ${c.of}, the first name below the line, and the men who swore you their votes are suddenly hard to find in the Forum.` },
  { ok: (s, c) => Number(c.place) >= lostSeats(s, c) + 3 && defeatOf(s, c) === 'rout', text: (_s, c) => `It is not close. You placed ${c.place} of ${c.of}, and the votes you counted as yours went to other men. A candidate learns more from a defeat like this than from a victory, if he can bear the lesson.` },
  { ok: (s, c) => repulsae(s, c) === 2, text: (_s, c) => `A second defeat for the same office. Rome forgives a candidate one repulsa; the second, men begin to remember. You placed ${c.place} of ${c.of}, and your friends are careful not to meet your eye.` },
  { ok: (s, c) => repulsae(s, c) >= 3, text: (s, c) => `Again. You placed ${c.place} of ${c.of}, your ${nth(repulsae(s, c))} defeat for this office in a few years, and the wits of the Forum have begun to call you the eternal candidate.` },
  { ok: (s) => senateChooses(s), text: (_s, c) => `The senators give their voices one by one, and the list the presiding consul reads out does not hold your name: you placed ${c.place} of ${c.of}. The elections are the Senate's now, and the Senate has a long memory for who stands well with Caesar.` },
  { ok: (s, c) => !!lostWinner(s, c), text: (s, c) => `${shortName(lostWinner(s, c))} takes the seat you wanted, and his clients make sure you see them cheering. You placed ${c.place} of ${c.of}. You will meet him in the Senate house for the rest of your life.` },
  { ok: (s, c) => !senateChooses(s) && lostUnit(c) === 'centuries' && defeatOf(s, c) === 'rout', text: (_s, c) => `The centuries of the first class voted early, and they did not vote for you. By the time the poorer centuries were called, the seats were filled: you placed ${c.place} of ${c.of}.` },
  { ok: (s, c) => !senateChooses(s) && lostUnit(c) === 'tribes', text: (_s, c) => `Tribe after tribe is announced from the platform, and your name is read too rarely. You placed ${c.place} of ${c.of}: the rustic tribes, where you have few clients, decided it.` },
  { ok: (s, c) => defeatOf(s, c) === 'near', text: (_s, c) => `You were on your feet already, and somebody behind you had begun to cheer. Then the herald read another man's name. You placed ${c.place} of ${c.of}, and you sit down again as if you had only wanted to see better.` },
  { ok: (s, c) => defeatOf(s, c) === 'near', text: (_s, c) => `For an hour it was yours. The men around you had stopped counting, and one of them had sent home for wine. You placed ${c.place} of ${c.of}. When the wine comes nobody likes to send it back.` },
  { ok: (s, c) => defeatOf(s, c) === 'rout', text: (_s, c) => `You placed ${c.place} of ${c.of}. You walk home by the back streets with your secretary and the boy who carries the tablets, and none of the three of you can think of anything to say.` },
  { ok: (s, c) => defeatOf(s, c) === 'rout', text: (_s, c) => `The men who came down with you this morning have remembered their shops. You placed ${c.place} of ${c.of}. A boy asks whether you have finished with the bench.` },
];
/** The emperors named another man: one wording for each time, in turn. */
const NOT_NAMED: ((place: string) => string)[] = [
  (p) => `The letter from the court is read out in the Curia, with the names of next year's consuls, and yours is not in it. It stood ${p} that were put before the emperors. No one tells you who spoke against you, or whether anyone spoke at all.`,
  (p) => `This year the letter has two names in it, and you had only wanted to be one of them. Yours had stood ${p} on the list that went to the palace. The Senate cheers both men by name, eleven times each, and you cheer with it.`,
  (p) => `A friend at court has written ahead, so that you should not hear it standing up. Another man is to be consul. You were ${p} on the list, he says, and it was looked at, and somebody said that there was no hurry.`,
  (p) => `The names come from the palace with the month's oil and the lamp wicks. You know before the reader has opened his mouth, because he does not look for you. You stood ${p}. Afterwards several people tell you how well you are looking.`,
  (p) => `They have named a man who did not ask for it. You did, and stood ${p}. In the porch of the Curia he takes your arm, and says that he hardly knows what one does all day.`,
];
const OMEN_LIVER = ['The liver is clean on both sides, and he shows it to you as a fishmonger would', 'He finds a small mark near the edge, and thinks about it, and says that it refers to somebody else', 'The bull goes quietly, which is half of it. He tells you to begin nothing before the Kalends', 'He is a long time over it, with his sleeves rolled up. "It has been dealt with," he says at last', 'It takes two sheep. The first was not satisfactory, and he would rather not say why'];
const OMEN_YES = ['The people agree: the gods mark you for greatness.', 'By evening there are three versions of it in the street, and in all of them you come out well.', 'An old man says that he saw the same thing in his father\'s time, before a great year. You could embrace him.', 'You say it with such a straight face that you half believe it. They believe the whole of it.'];
const OMEN_NO = ['People snigger.', 'Somebody at the back makes the noise of thunder with his lips.', '"Jupiter might have sent a letter," says a man with a basket, and he gets the laugh that you had wanted for the god.', 'They hear you out politely, and look at the sky, and then at you.'];
const OMEN_IDLE = ['Nothing happens. People find something else to talk about.', 'Nothing comes of it. In a week you have forgotten what it was, and so has everyone else.', 'You step round it, and the day goes on, and is a day like another.', 'You say that it is weather. It is weather the next day as well.'];
const lostSeed = (s: GameState, c: Ctx) => `${c.office}|${s.year}|${c.place}|${s.stats.electionsLost}`;
/** The openings of a defeat that this house has read, one bit each: none comes twice while another fits (R728). */
/** open_lost: one bit for each opening read, and above them the last one, plus 1: once every one that fits has been read they begin again, and never with the last. */
const LAST_AT = 20;
const freshLost = (s: GameState, c: Ctx): [number[], number[]] => {
  const read = s.flags.open_lost ?? 0, fits = LOST_OPEN.map((_o, i) => i).filter((i) => LOST_OPEN[i].ok?.(s, c) !== false), fresh = fits.filter((i) => !(read & (1 << i)));
  return [fresh, fits.length > 1 ? fits.filter((i) => i + 1 !== read >> LAST_AT) : fits];
};
const lostOpening = (s: GameState, c: Ctx): number => {
  const [fresh, again] = freshLost(s, c), pool = fresh.length ? fresh : again;
  return pool.length ? pool[hashOf(lostSeed(s, c)) % pool.length] : 0;
};
/** Record the defeat's opening as shown, so the next defeat opens differently. Every election_lost effect calls it first. */
const markLost = (s: GameState, c: Ctx) => { const i = lostOpening(s, c), old = freshLost(s, c)[0].length ? (s.flags.open_lost ?? 0) & ((1 << LAST_AT) - 1) : 0; s.flags.open_lost = old | (1 << i) | ((i + 1) << LAST_AT); };

// The trial's three beats. trial_day is queued by turn.ts, so its opening is a steady pick seeded by the trial and
// recorded in nextBeat; the speech and the verdict are queued here, and roll their openings then. A civil suit is heard
// by one judge (iudex) with his advisers; a criminal charge by a jury.
const civil = (s: GameState) => s.player.trial?.charge === 'civil';
const defending = (s: GameState) => s.player.trial?.playerRole === 'defendant';
const trialOpp = (s: GameState) => { const t = s.player.trial!; return s.people[t.playerRole === 'defendant' ? t.prosecutorId : t.defendantId]; };
const claimOf = (s: GameState) => s.player.trial?.claim ?? CHARGES.civil.latin.replace('in a civil suit, ', '');
const latinOf = (s: GameState) => CHARGES[s.player.trial?.charge ?? 'civil']?.latin ?? '';
const DAMAGES = 'If you lose, you pay damages: a fifth of your money, and some of your name.';
const EXILE = 'If condemned, you face a heavy fine and exile.';
const accuserNote = (s: GameState) => benchWords(s, accuserNoteOf(s));
const accuserNoteOf = (s: GameState) => { const opp = trialOpp(s); return `${opp && opp.dignitas >= 200 ? ' A man of his standing has the best advocates in Rome, and the jurors know whose dinners they eat.' : ' His advocates are among the best in Rome.'}${isInformer(s) ? ' Some of the jurors are smiling: they know you, the informer, and they wonder who paid you this time.' : ''}`; };
const byJury = (s: GameState) => courtKind(s) === 'jury';
const byPeople = (s: GameState) => courtKind(s) === 'people';
const byBoard = (s: GameState) => courtKind(s) === 'recoverers';
const byPrefect = (s: GameState) => courtKind(s) === 'prefect';
const TRIAL_DAY_OPEN: Opening[] = [
  // defending a civil suit, before one judge
  { ok: (s) => defending(s) && civil(s), text: (s) => `The judge sits on his tribunal in the Forum, with his advisers beside him. ${shortName(trialOpp(s))} brings his suit against you ${claimOf(s)}. ${DAMAGES}` },
  { ok: (s) => defending(s) && civil(s), text: (s) => `The praetor has given you a judge, and the judge has fixed the day. He sits on a folding chair with his advisers, ${shortName(trialOpp(s))} and his witnesses on one side of him and you on the other. The claim: ${claimOf(s)}. ${DAMAGES}` },
  { ok: (s) => defending(s) && civil(s) && s.year >= -179, text: (s) => `Rain drives the hearing indoors, into the Basilica ${s.year >= -46 ? 'Julia' : 'Aemilia'}, where three other suits are heard at once and the advocates shout across each other. Your judge leans forward to hear ${shortName(trialOpp(s))}'s claim: ${claimOf(s)}. ${DAMAGES}` },
  { ok: (s) => defending(s) && civil(s), text: (s) => `Your friends have come in clean togas to sit on your side, to show the judge whose word is worth more. ${shortName(trialOpp(s))} brings his suit against you ${claimOf(s)}. ${DAMAGES}` },
  // a criminal charge once the juries were gone: before the prefect of the city
  { ok: (s) => defending(s) && byPrefect(s), text: (s) => `The prefect of the city takes his seat with his advisers beside him, and the usher calls your name. There is no jury now, only this one man. ${shortName(trialOpp(s))} rises to accuse you ${latinOf(s)}. ${EXILE}` },
  { ok: (s) => defending(s) && byPrefect(s), text: (s) => `You wait two hours in the prefect's porch among the petitioners before the curtain is drawn back. The shorthand clerks have their tablets ready. ${shortName(trialOpp(s))} accuses you ${latinOf(s)}. ${EXILE}` },
  { ok: (s) => !defending(s) && byPrefect(s), text: (s) => `The prefect of the city takes his seat with his advisers beside him, and nods. You rise to accuse ${shortName(trialOpp(s))} ${latinOf(s)}.${accuserNote(s)}` },
  { ok: (s) => !defending(s) && byPrefect(s), text: (s) => `The curtain is drawn back, the shorthand clerks bend over their tablets, and the prefect asks who accuses. You rise, and name ${shortName(trialOpp(s))}, ${latinOf(s)}.${accuserNote(s)}` },
  // before there were jury courts: a magistrate accuses before the people, who vote by tribes
  { ok: (s) => defending(s) && byPeople(s), text: (s) => `You were given a day, and it has come. A tribune of the plebs stands on the Rostra with ${shortName(trialOpp(s))}, who has put him up to it, and the people stand below. You are accused ${latinOf(s)}. This is the third hearing. When it is over the tribes will vote. ${EXILE}` },
  { ok: (s) => defending(s) && byPeople(s), text: (s) => `The horn is blown from the walls and from the Capitol to call the people, and once more before your own door, so that you cannot say you did not hear. ${shortName(trialOpp(s))} speaks beside the tribune, and accuses you ${latinOf(s)}. ${EXILE}` },
  { ok: (s) => defending(s) && byPeople(s), text: (s) => `You go down to the Forum unshaven, in an old toga, with your friends behind you, and take the hands of men you do not know. ${shortName(trialOpp(s))} and his tribune accuse you ${latinOf(s)} before the whole people. ${EXILE}` },
  { ok: (s) => !defending(s) && byPeople(s), text: (s) => `You have found a tribune to bring the charge, and he gives you the Rostra. Below you stands the people, thirty-five tribes of it. You rise to accuse ${shortName(trialOpp(s))} ${latinOf(s)}.${accuserNote(s)}` },
  { ok: (s) => !defending(s) && byPeople(s), text: (s) => `It is the third hearing. At the first two ${shortName(trialOpp(s))} said that he was needed elsewhere. Today he has come, with everyone who ever dined with him. The tribune nods to you, and you accuse him ${latinOf(s)}.${accuserNote(s)}` },
  { ok: (s) => !defending(s) && byPeople(s), text: (s) => `The people have been standing since dawn, and have brought bread. ${shortName(trialOpp(s))} goes among them in mourning with his small sons. You go up beside the tribune and accuse him ${latinOf(s)}.${accuserNote(s)}` },
  // and for a governor's victims, a board of senators to recover what he took
  { ok: (s) => defending(s) && byBoard(s), text: (s) => `The Senate has heard the envoys of your province, and has told the praetor to give them recoverers: five senators, on one bench. ${shortName(trialOpp(s))} speaks for the provincials and accuses you ${latinOf(s)}. ${EXILE}` },
  { ok: (s) => defending(s) && byBoard(s), text: (s) => `The five recoverers have taken their places. You have sat beside all of them in the Senate, and you owe one of them a dinner. The provincials stand in front of them in their own dress, and ${shortName(trialOpp(s))}, who is their patron in this, accuses you ${latinOf(s)}. ${EXILE}` },
  { ok: (s) => !defending(s) && byBoard(s), text: (s) => `The provincials went to the Senate on their knees, and the Senate gave them five recoverers and a patron to speak for them. The patron is you. You rise to accuse ${shortName(trialOpp(s))} ${latinOf(s)}.${accuserNote(s)}` },
  { ok: (s) => !defending(s) && byBoard(s), text: (s) => `Five senators sit on one bench to judge a sixth. They have all governed something, or hope to. The interpreter is sworn, and you rise to accuse ${shortName(trialOpp(s))} ${latinOf(s)}.${accuserNote(s)}` },
  // defending a criminal charge, before a jury
  { ok: (s) => defending(s) && byJury(s), text: (s) => `The jury of fifty is seated in the Forum. ${shortName(trialOpp(s))} rises to accuse you ${latinOf(s)}. ${EXILE}` },
  { ok: (s) => defending(s) && byJury(s), text: (s) => `The jurors' names are drawn from the urn; each side strikes out the men it fears, and the fifty who are left take their seats. ${shortName(trialOpp(s))} rises to accuse you ${latinOf(s)}. ${EXILE}` },
  { ok: (s) => defending(s) && !civil(s), text: (s) => `A crowd has come to the Forum to watch a great man brought low. ${shortName(trialOpp(s))} accuses you ${latinOf(s)}, and his slaves carry in boxes of accounts and letters to prove it. ${EXILE}` },
  { ok: (s) => defending(s) && byJury(s) && s.player.trial?.charge === 'repetundae', text: (s) => `The provincials have come all the way to Rome to accuse you: a deputation in foreign dress sits beside ${shortName(trialOpp(s))}, who accuses you ${latinOf(s)}. The jurors study their faces. ${EXILE}` },
  { ok: (s) => defending(s) && byJury(s) && s.player.trial?.charge === 'ambitus', text: (s) => `Half the jurors on the benches have bought votes in their time, and every one of them will vote as if he had never heard of such a thing. ${shortName(trialOpp(s))} accuses you ${latinOf(s)}. ${EXILE}` },
  { ok: (s) => defending(s) && s.player.trial?.charge === 'maiestas', text: (s) => `A charge of treason empties the benches around you: no one wants to be seen at your side. ${shortName(trialOpp(s))} accuses you ${latinOf(s)}. ${EXILE}` },
  { ok: (s) => defending(s) && byJury(s), text: (s) => `You walk down to the Forum in your oldest toga with your family behind you, and the crowd makes a lane for you without a word. The jury is seated. ${shortName(trialOpp(s))} rises to accuse you ${latinOf(s)}. ${EXILE}` },
  { ok: (s) => defending(s) && byJury(s), text: (s) => `${shortName(trialOpp(s))} speaks without notes, and looks at the jurors one after another as he accuses you ${latinOf(s)}. Behind him his friends nod at every sentence. ${EXILE}` },
  // bringing the case
  { ok: (s) => !defending(s) && byJury(s), text: (s) => `The jury is seated. You rise to accuse ${shortName(trialOpp(s))} ${latinOf(s)}.${accuserNote(s)}` },
  { ok: (s) => !defending(s) && byJury(s), text: (s) => `${shortName(trialOpp(s))} has come in mourning, unshaven, his children around him, to win the jurors' pity before a word is said. You rise to accuse him ${latinOf(s)}.${accuserNote(s)}` },
  { ok: (s) => !defending(s) && byJury(s), text: (s) => `To accuse a great man is the old road to fame, and the Forum has come to see whether you are equal to it. The jury is seated. You rise to accuse ${shortName(trialOpp(s))} ${latinOf(s)}.${accuserNote(s)}` },
  { ok: (s) => !defending(s) && byJury(s) && s.player.trial?.charge === 'repetundae', text: (s) => `The provincials who brought the complaint sit behind you, and their eyes follow every word. The jury is seated. You rise to accuse ${shortName(trialOpp(s))} ${latinOf(s)}.${accuserNote(s)}` },
  { ok: (s) => !defending(s) && byJury(s), text: (s) => `You did not sleep, and went over the opening until your secretary fell asleep over it. Now the jury is seated, the herald calls for silence and gets some of it, and you rise to accuse ${shortName(trialOpp(s))} ${latinOf(s)}.${accuserNote(s)}` },
  { ok: (s) => !defending(s) && byJury(s), text: (s) => `${shortName(trialOpp(s))} has filled the front benches with consulars, and each of them turns to look at you as you come in. The jury is seated. You rise to accuse him ${latinOf(s)}.${accuserNote(s)}` },
  { ok: (s) => !defending(s) && byJury(s), text: (s) => `The praetor takes his chair, the jurors are sworn, and the boxes of tablets you have gathered are carried in and opened. You rise to accuse ${shortName(trialOpp(s))} ${latinOf(s)}.${accuserNote(s)}` },
  { ok: (s) => !defending(s) && byJury(s) && winter(s), text: (s) => `It is a cold bright morning and every step around the court is taken. ${shortName(trialOpp(s))} smiles at the jury, and some of the jury smile back. You rise to accuse him ${latinOf(s)}.${accuserNote(s)}` },
  { ok: (s) => !defending(s) && civil(s), text: (s) => `Your judge has asked both sides to be brief, and ${shortName(trialOpp(s))}'s advocate has promised to be, which makes everyone laugh. You rise to press your claim.` },
  { ok: (s) => !defending(s) && civil(s), text: (s) => `The judge takes his seat on the tribunal, his advisers beside him. You rise to press your suit against ${shortName(trialOpp(s))}.` },
  { ok: (s) => !defending(s) && civil(s), text: (s) => `The judge has heard a hundred suits like yours, and looks it. You rise to press your claim against ${shortName(trialOpp(s))}, while his advisers take notes.` },
];
/** What happened when he tried it, with somebody in it who has a name: never the same twice in a life while there is another. */
const inCourt = (s: GameState, k: keyof typeof COURT, won: boolean): string => {
  const list = COURT[k][won ? 'won' : 'lost'], b = oneJudge(s) ? 'the judge' : byPeople(s) ? 'the tribune' : byBoard(s) ? 'the eldest of the recoverers' : 'one of the jurors';
  return list[tellIndex(s, `court_${k}${won ? 'W' : 'L'}`, [...list.keys()])](b);
};
const trialDayOpening = (s: GameState) => steadyOpening(TRIAL_DAY_OPEN, s, {}, 'trialDay', s.player.trial?.id ?? '');
const SPEECH_OPEN: Opening[] = [
  { ok: (s) => s.year >= -52, text: () => 'The witnesses have been heard. Now the speeches: the water-clock is filled, and when it runs dry you must be silent.' },
  { ok: (s) => s.year < -52, text: () => 'The witnesses have been heard. Now the speeches, and no law yet limits them: an advocate may talk until the light fails, and the benches shift and sigh.' },
  { ok: (s) => defending(s), text: () => 'The witnesses have been heard. The accuser spoke first, and long; now it is the turn of the defence, and the crowd presses closer to hear.' },
  { ok: (s) => !defending(s), text: () => 'The witnesses have been heard. You speak first, as the accuser must, and every word will be answered when you sit down.' },
  { ok: (s) => civil(s), text: () => 'The witnesses have been heard. There is no jury to sway, only one man on a folding chair with his advisers whispering beside him: you must persuade the judge, not a crowd.' },
  { ok: (s) => byJury(s) && s.year >= -52, text: () => 'Midday. The court breaks for an hour, and you walk in the colonnade going over your speech while friends bring word of how the jurors are talking. When you come back, the water-clock has been filled.' },
  { text: () => 'The witnesses have been heard. A ring of onlookers stands three deep around the court: a famous speaker always draws a crowd, and so does a man in danger. Now the speeches.' },
  { text: () => 'The witnesses have been heard. Your friends\' advice is all different: speak short, speak long, weep, never weep. Now the speeches.' },
  { text: () => 'The witnesses have been heard. Your mouth is dry, and the cup of water they give you is warm. You find the first sentence. After it, you hope, the others will come. Now the speeches.' },
  { text: () => 'The witnesses have been heard. A boy has climbed up behind a statue to see better, and he is the one you find yourself looking at. If he listens, they will all listen. Now the speeches.' },
  { ok: (s) => !defending(s), text: () => 'The witnesses have been heard. There was one moment, in the middle of them, when the whole court stopped fidgeting. You have moved it to the front of your speech. Now you stand up to give it.' },
  { ok: (s) => defending(s), text: () => 'The witnesses have been heard. You have written down everything the accuser said, and drawn a line through whatever was true. It leaves you enough to talk about. Now the speeches.' },
];
const VERDICT_OPEN: Opening[] = [
  { ok: (s) => byPrefect(s), text: () => 'The speeches are over. The prefect asks his advisers a question behind his hand, and then another, and calls for the tablet on which the sentence will be written.' },
  { ok: (s) => byPrefect(s), text: () => 'The speeches are over. The curtain is drawn while the prefect confers with his advisers. Everybody in the porch lowers his voice, as if that would help him to hear.' },
  { ok: (s) => byPeople(s), text: () => 'The speeches are over. The tribune sends the people to their tribes, and ropes are stretched across the Forum to keep one from another. Each man will say his vote aloud to the teller as he passes, and his patron will be standing near enough to hear it.' },
  { ok: (s) => byPeople(s), text: () => 'The speeches are over. A lot is drawn for the tribe that votes first, and the herald calls its name. While one tribe is still to vote the accused may walk out of the gate into exile, and no one will stop him.' },
  { ok: (s) => byPeople(s), text: () => 'The speeches are over. The tellers stand at the ropes and make a scratch for every voice. You cannot hear what is said. You can see the scratches.' },
  { ok: (s) => byBoard(s), text: () => 'The speeches are over. The five draw their stools together, and one of them asks for the accounts again, and does sums on his fingers.' },
  { ok: (s) => byBoard(s), text: () => 'The speeches are over. The five recoverers send everybody out of hearing. They talk for some time, and once one of them laughs.' },
  { ok: (s) => byJury(s), text: () => 'The speeches are over. Each juror is given a wax tablet marked A for absolvo on one side and C for condemno on the other, and the urn goes round.' },
  { ok: (s) => byJury(s), text: () => 'The speeches are over. The jurors file past the urn one by one, each with his tablet face down in his palm, and drop it in without a word.' },
  { ok: (s) => byJury(s), text: () => 'The light is going, and the president of the court wants his dinner. The tablets are handed out, A for absolvo and C for condemno, and each juror rubs out the letter he will not use.' },
  { ok: (s) => !civil(s) && s.year >= -59 && !imperialNames(s), text: () => 'The speeches are over. Since the law of Fufius the votes of each order are counted apart, so all Rome will know whether the senators, the knights or the treasury tribunes condemned you, or saved you. The urn goes round.' },
  { ok: (s) => civil(s), text: () => 'The speeches are over. The judge withdraws with his advisers into the shade of the colonnade, and you watch them talk with their heads together.' },
  { ok: (s) => civil(s), text: () => 'The speeches are over. The judge could swear the matter is not clear to him and send you all home to begin again; today, by his face, he means to decide.' },
  { ok: (s) => civil(s), text: (s) => `The speeches are over. The judge's advisers, three old men learned in the law, murmur over the statutes while he looks at you and then at ${shortName(trialOpp(s))}.` },
  { text: () => 'The speeches are over. Your friends have stopped talking to you, the way men stop talking at a sickbed.' },
  { ok: (s) => byJury(s), text: () => 'The speeches are over. You look along the benches for a face that will tell you something. One juror is looking for his sandal. The urn is set on its stand, and the tablets are given out.' },
  { ok: (s) => byJury(s), text: () => 'The speeches are over, and the jurors get up stiffly to vote. The tablets make a small sound as they go into the urn, and every man in the court is counting them.' },
  { ok: (s) => !civil(s), text: () => 'The speeches are over. A man is going through the crowd taking bets, and he stops in front of you, sees who you are, and goes round.' },
  { text: () => 'The speeches are over. You have thought already of the thing that you should have said. It is very good, and you will go on thinking of it for years.' },
];

/** ctx for a random scene: its opening rolled now (pickRandomEvent calls this when the scene is chosen). */
const openCtx = (s: GameState, key: string, list: Opening[], c: Ctx = {}): Ctx => { c.o = rollOpening(s, key, list, c); return c; };
const GRAIN_PROVS = ['sicilia', 'africa', 'aegyptus'];
/** A war in a province that feeds Rome closes the sea lanes the grain comes by. */
export const grainWar = (s: GameState) => s.world.wars.some((w) => GRAIN_PROVS.includes(w.province));
const winter = (s: GameState) => s.month >= 10 || s.month <= 1;
const GRAIN_OPEN: Opening[] = [
  { ok: (s) => !inNewRome(s), text: () => 'Grain is scarce and prices have tripled. A crowd has smashed the stalls of the grain dealers near the Tiber and is marching on the Forum.' },
  { ok: (s) => s.year < -123 && !imperialNames(s), text: () => 'The aediles have bought what grain they could, and it is not enough. Bread costs three times what it did at the new year, and a crowd that has not eaten properly in a week is marching on the Forum, shouting the aediles\' names.' },
  { ok: (s) => s.year >= -123 && s.year < -58 && !imperialNames(s), text: () => 'The public granaries Gaius Gracchus built below the Aventine are nearly bare, and the cheap grain his law promised cannot be had at any price. A crowd has broken open a dealer\'s warehouse by the river and is marching on the Forum.' },
  { ok: (s) => s.year >= -58 && s.year < -27 && !imperialNames(s), text: (s) => `The free grain that Clodius's law gives every citizen has run short${s.year >= -57 && s.year <= -52 ? ', for all that Pompey holds the care of the grain supply' : ''}, and every man on the lists thinks he was cheated of his share. A crowd has smashed the dealers' stalls by the Tiber and is marching on the Forum.` },
  { ok: (s) => imperialNames(s) && s.year >= 8 && !inNewRome(s), text: () => 'The prefect of the grain supply swears the ships are coming. The crowd does not believe him: the dole has been cut, bread costs three times what it did, and a mob has smashed the bakers\' stalls by the Tiber and is marching on the Forum.' },
  { ok: (s) => s.year >= -30 && s.year < 332 && !inNewRome(s), text: () => 'The grain fleet from Alexandria is late, and every day the crowd goes down to the river to look for sails that do not come. Today the waiting turned to anger: the dealers\' stalls are smashed, and the crowd is marching on the Forum.' },
  { ok: (s) => s.year >= 332 && !inNewRome(s), text: () => 'Since the grain of Egypt was turned to the New Rome on the Bosporus, the old city lives on Africa\'s, and Africa\'s fleet is late. Bread has tripled, and a crowd is marching on the Forum.' },
  { ok: (s) => inNewRome(s), text: () => 'The grain fleet from Alexandria is held at sea, and the free bread Constantine promised his city has failed three days running. A crowd from the harbour quarters is marching up the Mese towards the palace.' },
  { ok: (s) => inNewRome(s), text: () => 'Bread is short in the New Rome. The crowds who were promised the grain of Egypt for ever have smashed the bakers\' stalls by the Golden Horn and are pouring into Constantine\'s forum.' },
  { ok: (s) => grainWar(s) && !inNewRome(s), text: () => 'War has closed the sea lanes from the grain provinces, and the dealers who still have stocks have tripled their prices. A crowd has smashed their stalls by the Tiber and is marching on the Forum.' },
  { ok: (s) => winter(s) && !inNewRome(s), text: () => 'The sea is closed for the winter, and the granaries must last until the spring sailings. They will not. A crowd that has watched prices triple has smashed the dealers\' stalls by the river and is marching on the Forum.' },
  { ok: (s) => s.world.grain < 25, text: () => 'There is no grain in the markets this morning: not dear, not hidden, none. A crowd of women with empty baskets has become a crowd of men with clubs, and it is marching on the Forum.' },
];
const PLAGUE_OPEN: Opening[] = [
  { ok: (s) => !inNewRome(s), text: () => 'A pestilence sweeps through the crowded city. Funeral pyres burn day and night on the Esquiline.' },
  { ok: (s) => !inNewRome(s) && s.month >= 7 && s.month <= 10 && !pestilenceOf(s, 'italia'), text: () => 'The late-summer fever has come early and stayed late. In the low streets by the river whole tenements are down with it, and the undertakers at the grove of Libitina cannot hire men enough.' },
  { ok: (s) => s.world.grain < 35, text: () => 'First the hunger, then the sickness: men weakened by a lean year are dying of a fever a fed man would shake off in a week. The undertakers\' carts go through the streets at night.' },
  { ok: (s) => pestilenceOf(s, 'italia') === 'antonine', text: (s) => `The pestilence the legions brought back from the East has reached the city: fever, then the rash, then the flux. ${s.year === 189 ? 'Two thousand die in a single day, men say,' : 'The carts take the dead out by the cartload,'} and the physicians have no answer.` },
  { ok: (s) => pestilenceOf(s, 'italia') === 'cyprian', text: () => 'A new pestilence has come out of the East: it begins in the eyes and the throat and ends in the bowels, and those who live are often lame or blind. The streets smell of smoke and death.' },
  { ok: (s) => !imperialNames(s) && !inNewRome(s), text: () => 'A pestilence is in the city, and the Senate has ordered the Sibylline Books consulted. While the priests read, the pyres on the Esquiline burn day and night.' },
  { ok: (s) => inNewRome(s), text: () => 'A pestilence has come in on the ships to the Golden Horn. In the crowded quarters by the harbour whole streets lie shuttered, and the dead are carried out past Constantine\'s wall by night.' },
  { ok: (s) => inNewRome(s), text: () => 'Fever runs through the new city faster than its builders raised it. The masons have left their scaffolding, and the bells of the carts that take away the dead are heard in every street.' },
  { text: () => 'Sickness has come to the city with the heat. Every morning there are fewer at your salutation, and the undertakers have raised their prices twice.' },
];
const MERCHANT_OPEN: Opening[] = [
  { text: (s) => `A freedman merchant seeks a silent partner: ${cargo(s).what}. He needs 10,000 denarii.` },
  { ok: (s) => s.year >= -166 && s.year <= -88, text: (s) => `A freedman back from Delos, where the free port has made men rich in a single season, wants a partner who asks no questions: ${cargo(s).what}. He needs 10,000 denarii.` },
  { ok: (s) => s.year >= -194 && s.year <= 100, text: (s) => `A Syrian trader who keeps a warehouse at Puteoli comes to your door with a sample wrapped in cloth and a proposal: ${cargo(s).what}. He needs 10,000 denarii.` },
  { ok: (s) => s.year >= 64 && !inNewRome(s), text: (s) => `An Alexandrian shipper with an office at Portus has a hull, a crew and a cargo, and lacks only a partner: ${cargo(s).what}. He needs 10,000 denarii.` },
  { ok: (s) => s.flags.merchantLast === 1, text: (s) => `The freedman whose ship came home heavy with your silver is back, with the same smile and a new proposal: ${cargo(s).what}. He needs 10,000 denarii.` },
  { ok: (s) => s.flags.merchantLast === 2, text: (s) => `A merchant comes to your door, and your steward reminds you, unasked, of the last ship you put money in, which lies at the bottom of the sea. This one swears his is sound: ${cargo(s).what}. He needs 10,000 denarii.` },
  { ok: (s) => s.flags.merchantLast === 3, text: (s) => `Another merchant, another proposal. You turned the last one away; this one hopes you have changed your mind about the sea: ${cargo(s).what}. He needs 10,000 denarii.` },
  { ok: (s) => player(s).senator, text: (s) => `The law forbids a senator to own a sea-going ship, so the thing is done as senators always do it, through a freedman: ${cargo(s).what}. He needs 10,000 denarii.` },
  { text: (s) => `Your steward brings in a man with salt-stained boots and a bundle of tablets: a shipper in want of a silent partner, ${cargo(s).what}. He needs 10,000 denarii.` },
  { ok: (s) => inNewRome(s), text: (s) => `A shipper from the Golden Horn, where the new city's harbours are crowded with hulls, wants a partner: ${cargo(s).what}. He needs 10,000 denarii.` },
];
const GAVE = '"We gave Rome everything. What does Rome give us?"';
const VETERANS_OPEN: Opening[] = [
  { ok: (s) => s.year < -205, text: () => `A delegation of grizzled veterans who fought the Gauls on the Po stops you in the Forum. They came home to find their farms sold for debt. ${GAVE}` },
  { ok: (s) => s.year >= -205 && s.year < -100, text: () => `A delegation of grizzled veterans who fought in Spain stops you in the Forum. They came home to find their farms sold for debt. ${GAVE}` },
  { ok: (s) => s.year >= -100 && s.year < 6, text: () => `A knot of old soldiers stops you in the Forum. Their general promised them land when they enlisted; the Senate will not vote it, and they have been sleeping in the porticoes for a month. ${GAVE}` },
  { ok: (s) => s.year >= 6, text: () => `A delegation of veterans stops you in the Forum. Kept under the standards years past their twenty, they were discharged at last with a plot of marsh on the frontier and a bounty that has not been paid. ${GAVE}` },
  { ok: (s) => s.year >= -80 && s.year <= -60, text: () => `Some of Sulla's old soldiers, settled on confiscated land in Etruria, have lost their farms to debt and come to Rome to look for the next man who will need an army. They stop you in the Forum. ${GAVE}` },
  { ok: (s) => s.year >= -47 && s.year <= -36, text: () => `A knot of Caesar's veterans, scars and all, stops you in the Forum. They were promised land in Campania, and the surveyors have not come. ${GAVE}` },
  { ok: (s) => s.flags.veteransLast === 1, text: () => `The veterans you pledged to support are back, more of them this time, and they want to know what came of your promise. ${GAVE}` },
  { ok: (s) => s.flags.veteransLast === 2, text: () => `Word has got round that you once gave money to old soldiers. A new delegation, with new scars and old grievances, waits outside your door at dawn. ${GAVE}` },
  { ok: (s) => s.flags.veteransLast === 3, text: () => 'The old soldiers you walked past last time are still in the Forum, and this time they block your way. "We gave Rome everything," their spokesman says, louder than before. "What does Rome give us?"' },
  { ok: (s) => imperialNames(s) && s.year >= 6, text: () => `Petitioners from a veterans' colony on the frontier have come all the way to Rome: their discharge bounties are years late, and the treasury clerks send them from office to office. ${GAVE}` },
  { text: () => `An old centurion with one arm stands at the foot of the Rostra every day, showing his scars to anyone who will stop. Today he catches your eye. ${GAVE}` },
  { text: () => `Outside the temple of Saturn, where the treasury is kept, a line of old soldiers waits with petitions no clerk will take. One of them, a standard-bearer by his scars, knows your face. ${GAVE}` },
  { text: () => `A veteran with a ruined knee sits every day at the corner of your street. Today he has brought his old comrades, and they stand in your way. ${GAVE}` },
];
const LICTORS = ['consul', 'praetor', 'dictator'];
const ASSASSIN_OPEN: Opening[] = [
  { text: () => 'One of your informants brings word: men are being paid to kill you on your way to the Senate.' },
  { text: () => 'A slave from a hostile house slips into your atrium at dusk and will not speak until the door is shut: his master\'s freedmen are hiring men with knives, and your name was spoken.' },
  { text: () => 'Someone has left an unsealed letter in your litter: no name, a crude hand, and a list of the streets you take to the Senate, with one of them marked.' },
  { ok: (s) => hasWife(s), text: (s) => `Your wife wakes you before dawn: she dreamed of you lying on the Senate steps in a bloody toga${s.year > -44 ? ', as Calpurnia dreamed of Caesar' : ''}. Then your steward brings something worse than a dream: men have been asking which way you walk to the Senate.` },
  { ok: (s) => s.year >= -57 && s.year <= -52 && !imperialNames(s), text: () => 'The gangs of Clodius and Milo fight in the streets every week, and one of them has taken money to settle somebody\'s quarrel with you. Your informants say it will be on the road to the Senate.' },
  { ok: (s) => imperialNames(s), text: () => 'A freedman at court who owes you a favour sends a note by a slave: someone near the throne has paid men to see that you never reach the Senate again.' },
  { ok: (s) => LICTORS.includes(player(s).currentOffice ?? ''), text: () => 'Your chief lictor, an old soldier who has walked before many magistrates, asks to speak to you alone: there are men in the crowd who should not be there, and they watch you, not the business of the day.' },
  { ok: (s) => s.year >= -100, text: () => 'In the steam of the baths an old client sits down beside you and speaks without looking at you: men are being paid to kill you on your way to the Senate, and he knows the price.' },
];
/** a captive of the enemy (engine/captivitas.ts captive, read here without importing it) */
const heldCaptive = (s: GameState) => !!s.sflags.capt && s.sflags.captId === s.playerId;
const inExileTown = (s: GameState) => !!player(s).exiled && !inExileCamp(s);
const abroadFree = (s: GameState) => !s.player.inRome && !player(s).exiled && !s.player.soldier && !heldCaptive(s);
const OMEN_OPEN: Opening[] = [
  // at home in Rome
  { ok: (s) => atHome(s), text: () => 'Lightning strikes the roof of your house during the night. By morning the whole street is whispering.' },
  { ok: (s) => atHome(s), text: (s) => `A swarm of bees settles on ${houseHasMasks(s) ? 'the statue of your ancestor in the atrium' : 'the lintel of your door'}. The household slaves will not go near it.` },
  { ok: (s) => atHome(s) && !inNewRome(s) && !tooYoung(s), text: () => 'A cow, they say, spoke in the cattle market this morning, and it spoke your name. The whole Forum has heard by noon.' },
  { ok: (s) => atHome(s) && !inNewRome(s) && !tooYoung(s), text: () => 'An eagle drops a hare at your feet on the Capitol steps. Half the crowd saw it.' },
  { ok: (s) => atHome(s) && s.year < 100 && !isChristian(s), text: () => 'The sacred chickens of your household shrine refuse their grain three days running. Your steward is frightened.' },
  { ok: (s) => atHome(s), text: () => 'Two snakes are found coiled together in your bedchamber. Your steward wants to kill them; the women of the house will not let him.' },
  { ok: (s) => atHome(s) && houseHasMasks(s), text: () => 'In the night one of the wax masks of your ancestors falls from its cupboard in the atrium and cracks across the face.' },
  { ok: (s) => atHome(s) && inNewRome(s), text: () => 'An eagle settles on the porphyry column in Constantine\'s forum and screams three times as you pass beneath it. The whole street saw it.' },
  // abroad, on campaign or in a province
  { ok: (s) => !s.player.inRome && !player(s).exiled && !!s.player.command, text: () => 'A swarm of bees settles on the standards outside your tent. The soldiers will not go near them.' },
  // a gentleman abroad with his own horse and escort, not a man in the ranks or a captive (R529: a prisoner at Corfinium
  // was told of "your escort")
  { ok: (s) => abroadFree(s), text: () => 'Lightning strikes the roof of the house where you are lodging, far from Rome. By morning the whole town is whispering.' },
  { ok: (s) => abroadFree(s), text: () => 'An eagle drops a hare at your horse\'s feet on the road. Your escort saw it, and by nightfall the whole province will have heard.' },
  { ok: (s) => abroadFree(s), text: () => 'A two-headed calf is born on the estate where you are lodging, and by evening the whole district has come to look at it, and at you.' },
  { ok: (s) => abroadFree(s), text: () => 'The lamp by your bed goes out three nights running, with oil in it and the shutters closed. The slave who fills it has asked to sleep somewhere else.' },
  { ok: (s) => abroadFree(s), text: () => 'A wolf walks in at the gate of the town in full daylight, passes everybody by, and lies down in front of the door where you are staying. Nobody will be the first to move it.' },
  { ok: (s) => !s.player.inRome && !player(s).exiled && !!s.player.soldier && !heldCaptive(s), text: () => 'An eagle circles the camp three times and settles on the rampart above your tent. The whole cohort saw it, and by evening every man in the legion is looking at you.' },
  { ok: (s) => !s.player.inRome && !player(s).exiled && !!s.player.soldier && !heldCaptive(s), text: () => 'Lightning splits the post your century\'s standard leans on, and leaves the standard untouched. The men will talk of nothing else for a week.' },
  { ok: (s) => heldCaptive(s), text: () => 'In the yard where you are held, an eagle drops a hare at your feet. Your guards step back from you and make signs against the evil eye.' },
  // in an army's camp, with his name on a list in Rome
  { ok: inExileCamp, text: () => 'Lightning splits a tent-pole two tents from yours, and leaves the man who was asleep under it asleep. By noon there is nobody in the camp who has not been to look at him.' },
  { ok: inExileCamp, text: () => 'An eagle settles on the rampart of the camp above your tent, and sits there all day, looking towards Italy.' },
  // in exile
  { ok: inExileTown, text: () => 'Lightning strikes the roof of the house you rent in exile. Your few slaves are sure the gods are speaking to you.' },
  { ok: inExileTown, text: () => 'An eagle settles on the roof of your house in exile and sits there all day, looking towards Italy.' },
  { ok: inExileTown, text: () => 'A swarm of bees settles on the lintel of your door in exile. The townsfolk come to stare.' },
  { ok: inExileTown, text: () => 'The well in your yard has turned as red as wine, overnight. It is clear again by noon. The slave who drew the bucket says that it was warm.' },
  { ok: inExileTown, text: () => 'A mule has given birth at the inn. There are people walking in from the villages to see it, and they all want to know from you what it means at Rome when that happens.' },
  { ok: inExileTown, text: () => 'You find a snake asleep in the toga that you had not taken out of the chest since you came. It is in the folds, where the arm goes. It is in no hurry.' },
  { ok: inExileTown, text: () => 'There was a ring round the sun at midday, and two smaller suns in the ring. It was as quiet as a house where somebody is ill. The dogs lay down.' },
  { ok: inExileTown, text: () => 'Your household gods have fallen on their faces in the night, all three of them, towards the door. Nothing else on the shelf has moved, not even the salt.' },
  // with an army in a civil war, of his own will (engine/exsiliumState.ts CAMPS): under canvas, and not condemned
  { ok: (s) => inExileCamp(s), text: () => 'A swarm of bees settles on the pole of the tent where you sleep. The men who share it with you have gone to sleep somewhere else.' },
  { ok: (s) => inExileCamp(s), text: () => 'In the last watch a light like a torch goes over the camp from one end to the other, without a sound, and goes out above the enemy. Everyone who saw it has a different idea of whose it was.' },
  { ok: (s) => inExileCamp(s), text: () => 'The standards had to be pulled out of the ground this morning by two men, though it had not rained. You were standing by. By noon it is said that it was your hand on the staff.' },
  { ok: (s) => inExileCamp(s), text: () => 'An eagle drops a hare between the tents, and it lands at your feet. The whole line saw it, and now the whole line is looking at you.' },
];

/** Where a letter from home finds the head of the house (as household.ts says of a son's coming of age). */
function farFromHome(s: GameState): string {
  if (inExileCamp(s)) return 'with the army';
  if (player(s).exiled) return 'in exile';
  const prov = s.player.command?.province ?? s.player.staffPost?.province ?? s.player.post?.province;
  return prov ? `in ${PROVINCES[prov]?.name ?? prov}` : 'far from Rome';
}
/** The first choice of a life, true to his birth and his age (Round 530): only a man with ancestors serves "as my
 *  ancestors did", and under the emperors there is no Republic to swear by. */
function introServeLabel(s: GameState): string {
  const what = imperialNames(s) ? 'Rome and the Senate' : 'the Republic';
  return wellBorn(s) ? `I will serve ${what}, as my ancestors did.` : `I will serve ${what}, and make a name my fathers never had.`;
}

/** Where the child is laid down: a Christian house has no household gods, and after 392 no house may be seen with them. */
const lararium = (s: GameState) => (isChristian(s) || homeRitesBanned(s) ? '' : ' before the household gods');
/** Who lifts a newborn from the floor before the household gods when the father is away. */
function standInFor(s: GameState, kid?: Person): string {
  const pc = player(s);
  const here = (p?: Person): p is Person => !!p && p.alive && !p.exiled && p.gender === 'm' && p.id !== kid?.id && p.id !== s.playerId && age(s, p) >= 16;
  const grandfather = pc.fatherId ? s.people[pc.fatherId] : undefined;
  if (here(grandfather)) return `your father ${shortName(grandfather)}`;
  const men = playerFamilyMembers(s).filter(here);
  const brother = men.find((p) => !!pc.fatherId && p.fatherId === pc.fatherId);
  if (brother) return `your brother ${shortName(brother)}`;
  if (men[0]) return `your kinsman ${shortName(men[0])}`;
  const friend = bonds(s).filter((b) => b.kind === 'amicitia' && b.broken === undefined).map((b) => s.people[b.pid]).find(here);
  return friend ? `your sworn friend ${shortName(friend)}` : 'your steward, by your written order,';
}

/** The tenement that catches fire: one still standing. */
function burning(s: GameState) {
  return [...s.player.properties].filter((p) => p.type === 'insula').sort((a, b) => b.condition - a.condition)[0];
}

function hasProp(s: GameState, type: string) {
  return s.player.properties.some((p) => p.type === type);
}

/** The funeral speech: what the dead man himself did, spoken by his heir (or, for a boy, by the eldest man of the house). */
/** He died condemned for the Christian faith, while the magistrates still put Christians to death. */
/** What his mother holds up to him: only what was so of his own father. */
function sonsOfFather(s: GameState): string {
  const pc = player(s), dad = s.people[pc.fatherId ?? ''];
  if (!dad) return 'Your father was a married man at your age.';
  const at = dad.birthYear + age(s, pc); // the year in which his father was as old as he is now
  const sons = Object.values(s.people).filter((p) => p.gender === 'm' && p.fatherId === dad.id && p.birthYear <= at).length;
  return sons >= 2 ? 'Your father had two sons by your age.' : sons === 1 && pc.birthYear <= at ? 'Your father was a married man by your age, with you on his knee.' : 'Your father was a married man at your age.';
}
/** Killed by those who hold the city this month (the Senate's men in 133 and 121 BC, Marius' guard, the triumvirs' soldiers):
 *  no house carried such a man through the Forum, and nobody asks his killer to speak for him (R570). */
const slain = (c: Ctx): boolean => /beside (?:Tiberius|Gaius) Gracchus$|by Marius' guard|to the triumvirs' soldiers/.test(String(c.cause ?? ''));
/** In the hills with the army of Italia, after he deserted to it (engine/citizenship.ts), and not in an exile's house. */
const withItalia = (s: GameState): boolean => !!s.flags.italiaRebel && !!s.flags.withdrawn && s.year <= -88;
const mourners = (s: GameState, c: Ctx): void => atTheGrave(s, c, !!c.hostis || slain(c) || condemned(s, c));
const condemned = (s: GameState, c: Ctx): boolean => !!c.exsul || s.year < 313 && /^a martyr\b/.test(String(c.cause ?? ''));
function eulogy(s: GameState, deadId: string, heir: Person, crowns = '', high = ''): string {
  const d = s.people[deadId];
  // a boy under fourteen does not speak from the Rostra: an uncle or the eldest man of the house does it for him
  const elder = heir && age(s, heir) < 14 ? Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId === s.playerFamilyId && p.id !== heir.id && p.id !== deadId && age(s, p) >= 20).sort((a, b) => age(s, b) - age(s, a))[0] : undefined;
  const you = !!heir && heir.id === s.playerId && age(s, heir) >= 14; // the new head of the house is the reader
  const who = you ? 'you' : !heir ? 'his heir'
    : age(s, heir) >= 14 ? `his ${heir.fatherId === deadId ? 'son' : 'kinsman'} ${shortName(heir)}`
    : elder ? `his ${d && elder.fatherId && elder.fatherId === d.fatherId ? 'brother' : 'kinsman'} ${shortName(elder)}, speaking for the boy,`
    : 'an old friend of the house, speaking for the boy,';
  if (!d) return `${who} ${you ? 'recount' : 'recounts'} the honours of the house.`;
  const seen = new Set<string>();
  // each office once, with every year in which he held it (R835: a second consulship was left out)
  const again = (o: { office: string; year: number }): string => d.offices.filter((x) => x.office === o.office && x.year !== o.year && ['consul', 'praetor', 'censor', 'dictator', 'tribune_plebs'].includes(x.office)).map((x) => ` and again in ${yearLabel(x.year)}`).slice(0, 3).join('');
  const offices = d.offices.filter((o) => OFFICES[o.office] && o.office !== 'military_tribune' && !seen.has(o.office) && seen.add(o.office)).map((o) => `${OFFICES[o.office].name.toLowerCase()} in ${yearLabel(o.year)}${again(o)}`);
  const deeds: string[] = [];
  if (offices.length) deeds.push(`he was ${offices.join(', ')}`);
  // his own triumphs and crowns, not the house's (the crowns were taken down from his door at his death and are in the context)
  const won = ownTriumphs(s, d);
  if (won) deeds.push(won > 1 ? `he triumphed ${won} times` : 'he rode in triumph up the Capitol');
  const crownList = crowns.split(',').filter(Boolean);
  if (crownList.length) deeds.push(`he wore the ${crownList.map((x) => x === 'civica' ? 'oak-leaf crown' : x === 'muralis' ? 'mural crown' : x === 'graminea' ? 'grass crown' : x).join(' and the ')}`);
  // the wars, the exile, the great friends (engine/highPoints.ts, taken on the day he died)
  deeds.push(...high.split('|').filter(Boolean));
  const kids = d.childrenIds.map((id) => s.people[id]).filter((k) => k?.alive).length;
  if (kids) deeds.push(`he leaves ${kids === 1 ? 'one child' : `${kids} children`} to carry his name`);
  return deeds.length ? `${who} ${you ? 'tell' : 'tells'} the crowd what he was: ${deeds.join('; ')}.` : `${who} ${you ? 'speak' : 'speaks'} of a man who served his house and asked for little.`;
}

/** Clients who get into trouble: name, trade, what happened. */
const CLIENT_TROUBLE: [string, string, string][] = [
  ['Felix', 'a baker', 'has been arrested after a brawl with the slaves of a powerful senator'],
  ['Eros', 'a freedman fuller', 'is accused of stealing a cloak left with him to clean, and the owner is a knight'],
  ['Philargyrus', 'a goldsmith on the Sacred Way', 'is charged with mixing lead into a senator\'s silver'],
  ['Sextus Naevius', 'a carter', 'ran down a magistrate\'s lictor in the Vicus Tuscus'],
  ['Cerdo', 'a cobbler', 'struck a tax-collector\'s man who came to seize his tools'],
  ['Hilarus', 'a tavern-keeper by the Circus', 'is accused of dicing for money and of watering his wine'],
  ['Marcus Pupius', 'an old soldier', 'has been seized by his creditors and will be sold into bondage for debt'],
];

/** Has any earlier man of the player's house (or its long ancestry, for an old noble house) been consul? */
/** What a seat in the House is, by the age (R613): the Republic's counsels, Caesar's audience, and at last a city's council. */
const seatWords = (s: GameState): [string, string] => ['a voice in the counsels of the Republic.', s.year < -27 ? 'a voice in the counsels of the Republic.'
  : s.year < 284 ? 'a bench among the great houses, and a turn to be asked what you think, somewhere after the men who know what Caesar thinks.'
    : `a bench among the richest men in the world${s.year >= 330 ? ', though there is a second Senate now, on the Bosporus, with newer cushions' : ''}. The emperor makes the laws, and sends them here to be read out. The House is asked about games, drains, statues, and gold.`];
function playerHouseHadConsul(s: GameState): boolean {
  // the birth he chose says that his grandfather was consul: the mask is there from the first day
  if (s.families[s.playerFamilyId].prestige >= 50 || s.sflags.background === 'nobilis') return true;
  return Object.values(s.people).some((p) => p.familyId === s.playerFamilyId && p.id !== s.playerId && p.offices.some((o) => o.office === 'consul'));
}

/** the merchant's cargo, by the age: wine for free Gaul in the Republic, eastern luxuries under the emperors */
function cargo(s: GameState): { what: string; wreck: string } {
  return vary(s, [
    s.year < -12 ? { what: 'a cargo of Campanian wine for Gaul, where a single amphora buys a slave', wreck: 'off Corsica' } : s.year >= 407 ? { what: 'a cargo of African oil and red dishes for the shops of Rome', wreck: 'off Sardinia' } : { what: 'a cargo of Gallic pottery and Baetican oil for the legions on the Rhine', wreck: 'in the Bay of Biscay' },
    { what: 'a hold of Alexandrian linen and papyrus for the shops of Puteoli', wreck: 'in the straits off Sicily' },
    { what: 'jars of Spanish fish sauce from Gades, which the dinner tables of Rome cannot get enough of', wreck: 'off the Balearic islands' },
    s.year >= 1 ? { what: 'pepper and silk, bought from the Indian ships at a Red Sea port and carried across the desert to the Nile', wreck: 'in a storm off Crete' } : { what: 'Chian wine and Coan silk from the Aegean islands', wreck: 'off Cape Malea' },
  ], 3);
}
/** the circus factions: none in the early Republic, Reds and Whites by the 70s BC, Greens and Blues under the emperors */
/** The four at the gates, in the order of their colours, and which of them is the one you backed. */
export function fourTeams(s: GameState, who: string): { mine: number; names: string[] } {
  if (inUse('greens', s.year)) { const names = ['the Greens', 'the Blues', 'the Reds', 'the Whites']; return { mine: Math.max(0, names.indexOf(who)), names }; }
  return { mine: 0, names: [who, ...(inUse('reds', s.year) ? ['the Whites\' first team', 'the Reds\' second team', 'the Whites\' second team'] : ['the Campanian team', 'the Sicilian team', 'the outsiders'])] };
}
function colours(s: GameState): [string, string, string] {
  if (!inUse('reds', s.year)) return ['favourite', '', 'The four-horse chariots are lined up in the gates, and the betting is fierce.'];
  if (!inUse('greens', s.year)) return ['Reds', 'Whites', 'The Reds and the Whites are neck and neck in the betting.'];
  return vary(s, [['Greens', 'Blues', 'The Greens and the Blues are neck and neck in the betting.'], ['Blues', 'Greens', 'The Blues have won six races running, and the Greens\' partisans are in an ugly mood.']], 5) as [string, string, string];
}

const raceFor = (s: GameState, n: number) => (inUse('greens', s.year) ? `for the ${['Greens', 'Blues', 'Reds', 'Whites'][n % 4]}` : inUse('reds', s.year) ? `for the ${['Reds', 'Whites'][n % 2]}` : 'at the Roman Games');

/** The games that end in chariot races, by the month they were held (and from the year they were founded). */
const CIRCUS_GAMES: Record<number, [string, number]> = { 3: ['games of Ceres', -202], 6: ['games of Apollo', -212], 8: ['Roman Games', -9999], 10: ['Plebeian Games', -220] };
const circusGames = (s: GameState): string | null => { const g = CIRCUS_GAMES[s.month]; return g && s.year >= g[1] ? g[0] : null; };

/** The laudatio's odds: oratory, and the dead man's fame to speak of. */
const laudChance = (s: GameState) => clamp(0.35 + stat(player(s), 'oratory') * 0.04 + stageEdge(s), 0.1, 0.9);
/** The greatest living consular outside your house who thinks well enough of it to speak at its funeral. */
/** What the dead man was to the heir: "father", "brother", "uncle". */
const deadTie = (s: GameState, c: Record<string, unknown>): string => { const d = s.people[String(c.deadId ?? '')]; const r = d ? relationLabel(s, d) : ''; return r && !r.includes('(') ? r : 'kinsman'; };
/** The heir is head of the house, unless the old man whose heir he is still lives. */
/** The new head of the house is himself in exile, and was not at the funeral. */
const banished = (s: GameState, c: Record<string, string | number>): boolean => { const h = s.people[String(c.heirId)]; return !!h?.exiled && h.id === s.playerId; };
const headNow = (s: GameState): string => { const e = heirsElder(s); return e ? `, and the heir now. ${shortName(e)}, your ${relationLabel(s, e)}, is still head of the house` : ', head of the house'; };
const laudator = (s: GameState): Person | undefined => Object.values(s.people)
  .filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.opinion >= 0 && !wearsPurple(s, p) && p.offices.some((o) => o.office === 'consul'))
  .sort((a, b) => b.dignitas - a.dignitas)[0];
/** Defending a will before the hundred judges. */
const willChance = (s: GameState) => clamp(0.45 + stat(player(s), 'oratory') * 0.025, 0.1, 0.9);

/** Sons who can run up debts on your name (son_debts): grown, and not disowned in the Forum. */
const debtorSons = (s: GameState): Person[] => playerFamilyMembers(s).filter((p) => p.alive && p.gender === 'm' && player(s).childrenIds.includes(p.id) && age(s, p) >= 17 && age(s, p) <= 30 && !s.flags[`sonDebtBarred_${p.id}`]);
/** What a son spends money he does not have on (son_debts): the base sum, which grows by half each time he does it again. */
export const SON_DEBTS: { base: number; ok?: (s: GameState, p: Person) => boolean; text: (s: GameState, sum: string, p: Person | undefined) => string }[] = [
  { base: 6000, text: (_s, sum) => `gambling debts of ${sum} denarii at the dice tables of the Subura, owed to some very unpleasant people` },
  { base: 12_000, text: (s, sum, p) => `${sum} denarii for a team of racehorses he means to race ${raceFor(s, Math.abs(p?.birthYear ?? 0))}; the dealer wants paying` },
  { base: 8000, text: (_s, sum) => `${sum} denarii on a mistress, a freedwoman who sings, kept in an apartment on the Aventine with jewels, a litter and eight bearers, all on credit` },
  { base: 15_000, text: (s, sum) => `${sum} denarii for a party ${s.year >= -100 ? 'at Baiae' : 'on the Bay of Naples'} that is still talked about, with a hired yacht, a hundred guests and roses floating on the water` },
  { base: 10_000, text: (_s, sum) => `${sum} denarii promised to a dancing girl from Gades, whose manager has come to collect` },
  { base: 20_000, ok: (s, p) => !imperialNames(s) && age(s, p) >= 24, text: (_s, sum) => `a loan of ${sum} denarii to buy his first election, which he lost; the lenders are at your door` },
  { base: 9000, text: (_s, sum) => `a friend's loan of ${sum} denarii, for which he stood surety before the friend fled to Massilia` },
];
const sonDebt = (c: Record<string, unknown>) => SON_DEBTS[Math.abs(Math.trunc(Number(c.k) || 0)) % SON_DEBTS.length];
/** the sum asked: fixed when the scene is queued, half as much again for each time before (an old save's scene: 6,000) */
const sonDebtSum = (c: Record<string, unknown>) => Number(c.sum) || 6000;

/** The ways word of restless slaves comes from your great estate (EVENTS.slave_unrest). */
const SLAVE_UNREST = [
  'Your overseer writes from the south: the slaves on your estate are muttering, and two have run to the hills. There is talk of a prophet among them.',
  'A letter from your bailiff in the south: the field gangs refuse the night work, and the chains in the slave barracks were found filed through. He asks what you want done.',
  'Your overseer\'s freedman rides up from the estate with bad news: a Syrian among the slaves breathes fire from his mouth, says the Goddess speaks to him, and the gangs listen.',
  'The neighbours write before your own people do: your slaves have been seen meeting by night in the olive groves, and a shepherd says they are gathering sickles.',
  'Your overseer writes that the herdsmen on the estate, who go armed against wolves, have begun robbing travellers on the road, and the field slaves are slipping away to join them.',
] as const;

/** From Antoninus Pius on, a general's reward is a statue. */
const ORNAMENTS_END = 138;
export const EVENTS: Record<string, EventDef> = {
  // ————————————————— System / scripted —————————————————
  intro: {
id: 'intro', image: '🏛', title: () => 'The Toga of Manhood',
    stage: (s) => ({ kind: 'honour', set: s.player.clients < 1 ? 'garret' : 'toga' }),
    text: togaText,
    options: [
      { label: 'I will serve the Republic, as my ancestors did.', labelFn: (s) => introServeLabel(s), hint: () => 'Optimates +5; dignitas +2', effect: (s) => said(s, 0, fx.standing(s, 'optimates', 5), fx.dignitas(s, 2)) },
      { label: 'I will serve the people of Rome.', labelFn: (s) => (imperialNames(s) ? 'I will serve Caesar, and the people of Rome.' : 'I will serve the people of Rome.'), hint: () => 'Populares +5; popularity +3', effect: (s) => said(s, 1, fx.standing(s, 'populares', 5), fx.popularity(s, 3)) },
      { label: 'I will serve my own house first.', hint: () => '+500 denarii; influence +3', effect: (s) => said(s, 2, fx.money(s, 500), fx.influence(s, 3)) },
    ],
  },
  election_won: {
    id: 'election_won', image: '🗳', title: (s, c) => (emperorNames(s, String(c.office)) ? 'The Emperors Name You Consul' : `Elected ${OFFICES[String(c.office)].name}!`),
    text: (s, c) => {
      const o = OFFICES[String(c.office)];
      // from AD 14 the Senate votes in the Curia (senateChooses): no tally of centuries or tribes
      if (emperorNames(s, String(c.office))) return `The letter from the court is read out in the Curia. The Senate does not vote on it: the emperors name the consuls, and of the ${c.of} names their friends had put before them this year yours was taken. The fathers shout their thanks a counted number of times, and your clients carry you home from the door.\n\nYou will take office ${nextEntryText(s)}. ${o.duties}`;
      return `${senateChooses(s) ? 'The presiding consul reads out the Senate\'s vote' : `The returning officer reads out the tally of the ${o.assembly === 'centuriate' ? 'centuries' : 'tribes'}`}, and your name is among the victors — ${Number(c.place) === 1 ? 'at the head of the poll' : `placed ${c.place} of ${c.of}`}. ${senateChooses(s) ? 'Your clients, waiting outside the Curia, carry you home on their shoulders.' : 'Your clients carry you on their shoulders across the Forum.'}\n\nYou will take office ${nextEntryText(s)}. ${o.duties}${o.senator && !player(s).senator ? `\n\n${o.id === 'quaestor' ? 'The quaestorship' : 'The office'} will also enrol you in the Senate of Rome, for life.` : ''}`;
    },
    options: [{ label: 'Give thanks to Jupiter Optimus Maximus.', labelFn: (s) => (isChristian(s) ? (christianStatus(s) >= 2 ? 'Give thanks to God, in church, before the whole city.' : 'Give thanks to God, quietly, among the brethren.') : ritesBanned(s) ? 'Give thanks for it at home, with the door shut.' : 'Give thanks to Jupiter Optimus Maximus.'), hint: () => 'Dignitas +2, stress −10',
      // the smoke on the Capitol (data/sentences.ts) is for the man who may light it
      effect: (s, c) => { const hers = herElection(s, String(c.office)); return fx.join(isChristian(s) ? (christianStatus(s) >= 2 ? 'You stand at the front, with a candle. The whole church looks at the back of your head' : 'There are nine of you in the upstairs room, and one of them has brought a cake. They pray for you by name, and then they pray for the men who lost') : ritesBanned(s) ? 'You say the old words in the dining room, not very loud. The doorkeeper stands outside and coughs when anybody comes' : '', fx.dignitas(s, 2), fx.stress(s, -10))
        + (hers ? `\n\n${hers}` : ''); } }],
  },
  election_lost: {
    id: 'election_lost', image: '🗳', title: (s, c) => (emperorNames(s, String(c.office)) ? 'Another Man Is Named' : defeatOf(s, c) === 'near' ? 'Lost by a Few Votes' : 'Defeated at the Polls'),
    text: (s, c) => emperorNames(s, String(c.office)) ? NOT_NAMED[Math.max(0, repulsae(s, c) - 1) % NOT_NAMED.length](`${nth(Number(c.place))} of the ${c.of}`) : LOST_OPEN[lostOpening(s, c)].text(s, c),
    options: [
      { label: 'Accept it with dignity.', hint: () => 'Dignitas +1; stress +5', effect: (s, c) => { markLost(s, c); return fx.join(s.people[String(c.winner)]?.alive ? '' : 'You thank the men who came with you, one at a time, and send them home before you go home yourself', fx.dignitas(s, 1), fx.stress(s, 5)); } },
      { label: 'Blame bribery by your rivals, loudly.', hint: () => 'Popularity +2; optimates −3; stress +2', effect: (s, c) => { markLost(s, c); return fx.join(fx.popularity(s, 2), fx.standing(s, 'optimates', -3), fx.stress(s, 2)); } },
      { label: 'Call at the winner\'s house, and congratulate him.', labelFn: (s, c) => (s.people[String(c.winner)] ? `Call on ${shortName(s.people[String(c.winner)])}, who took the last seat, and congratulate him.` : 'Call at the winner\'s house, and congratulate him.'),
        hint: () => 'His opinion +15; 35% he offers his friendship (amicitia), and a man who beat you once may canvass for you next time',
        blocked: (s, c) => (!s.people[String(c.winner)]?.alive ? 'There is no one to call on' : null), hidden: (s, c) => !s.people[String(c.winner)]?.alive,
        effect: (s, c) => { markLost(s, c); const w = s.people[String(c.winner)]; addOpinion(w, 15, 'He came to congratulate me after I beat him'); if (chance(s, 0.35)) { addBond(s, 'amicitia', w.id, 'he came to your door the day after you beat him'); return `${shortName(w)} embraces you on his own threshold. "Next year," he says, "my clients will walk for you." (his opinion +15; sworn friends)`; } return `${shortName(w)} receives you graciously, and is a little ashamed of the money he spent (his opinion +15)`; } },
      { label: 'Prosecute him for electoral bribery.', labelFn: (s, c) => (s.people[String(c.winner)] ? `Prosecute ${shortName(s.people[String(c.winner)])} for bribery.` : 'Prosecute the winner for bribery.'),
        hint: (s, c) => `A trial next month (de ambitu); a conviction may unseat him. His house becomes your enemy whatever the verdict (−15)${bonded(s, String(c.winner)) ? '. He is bound to you: prosecuting him breaks faith' : ''}`,
        blocked: (s, c) => (!s.people[String(c.winner)]?.alive ? 'There is no one to accuse' : s.player.trial ? 'You already have a case in the courts' : neededWhy(s, s.people[String(c.winner)]) ?? null), hidden: (s, c) => !s.people[String(c.winner)]?.alive,
        effect: (s, c) => { markLost(s, c); const w = s.people[String(c.winner)]; const broke = scheduleTrial(s, { charge: 'ambitus', prosecutorId: s.playerId, defendantId: w.id, playerRole: 'prosecutor', strength: randInt(s, 35, 70) }); addRelation(s, w.familyId, -15); remember(s, w.familyId, 'you dragged their man into the bribery court after he beat you', 'court'); return fx.join('You lay the charge before the praetor. Everyone in the Forum knows why (his house −15)', broke); } },
    ],
  },
  succession: {
    id: 'succession', image: '⚱', title: (_s, c) => `The Death of ${c.deceased}`,
    text: (s, c) => {
      const h = s.people[String(c.heirId)];
      // no public enemy was carried through the Forum
      if (c.hostis) return `${c.deceased} is dead at ${c.age}${c.cause ? `, ${c.cause}` : ''}. He died an enemy of the state. There is no procession and no speech from the Rostra; the household does what it can for him at night, outside the walls, and men who dined with him for years do not know the way to your door.${Number(c.fine) ? `\n\nThe treasury has taken a quarter of what he had: ${Number(c.fine).toLocaleString()} denarii.` : ''}\n\nYou are now ${fullName(h)}, aged ${age(s, h)}${headNow(s)}. ${houseHasMasks(s) ? 'The masks in the atrium watch you, and there will be no new one beside them.' : 'There are no masks in your atrium.'}`;
      // nor a man killed by the party that holds the city
      if (slain(c)) return `${c.deceased} is dead at ${c.age}, ${c.cause}. ${/Gracchus/.test(String(c.cause)) ? 'The bodies went into the Tiber that night, all of them, and nobody was allowed to look for his own. There is no procession and no speech from the Rostra. The household lights one lamp, with the shutters closed.' : 'The men who did it hold the city. There is no procession and no speech from the Rostra; the household does what it can for him at night, outside the walls, and the neighbours keep their lamps out until it has gone by.'}\n\nWhat had to be paid came to ${Number(c.funeral).toLocaleString()} denarii.\n\nYou are now ${fullName(h)}, aged ${age(s, h)}${headNow(s)}. ${houseHasMasks(s) ? 'The masks in the atrium watch you.' : 'There are no masks in your atrium yet.'}`;
      // nor a man who died under sentence of exile (R834)
      if (c.exsul) return `${c.deceased} is dead in exile at ${c.age}${c.cause ? `, ${c.cause}` : ''}. There is no procession through the Forum for a condemned man. His ashes come home in a jar, and the household puts them in the family tomb, with nobody else there.${Number(c.funeral) > 0 ? `\n\nWhat had to be paid came to ${Number(c.funeral).toLocaleString()} denarii.` : ''}\n\nYou are now ${fullName(h)}, aged ${age(s, h)}${headNow(s)}. ${houseHasMasks(s) ? 'The masks in the atrium watch you.' : 'There are no masks in your atrium yet.'}`;
      // nor was a Christian condemned by a magistrate: his brethren asked for the body
      if (condemned(s, c)) return `${c.deceased} is dead at ${c.age}, ${c.cause}. The law gave him no procession, no masks and no speech from the Rostra. His brethren asked for the body, and it is buried at night in their own ground, with psalms and very few lamps.\n\nWhat had to be paid came to ${Number(c.funeral).toLocaleString()} denarii.\n\nYou are now ${fullName(h)}, aged ${age(s, h)}${headNow(s)}.`;
      // his heir is serving out a sentence of his own, and may not come (R715d)
      if (banished(s, c)) return `${c.deceased} is dead at ${c.age}${c.cause ? `, ${c.cause}` : ''}. You have it from a letter. They have buried him by the time that it comes; another man of the family walked in front, and nobody at the Rostra said your name.${Number(c.funeral) > 0 ? `\n\nThe funeral and legacies cost ${Number(c.funeral).toLocaleString()} denarii.` : ''}\n\nYou are now ${fullName(h)}, aged ${age(s, h)}${headNow(s)}, and still in exile${s.flags.exileUntil !== undefined ? ` until ${yearLabel(s.flags.exileUntil)}` : ''}.`;
      return `${c.deceased} is dead at ${c.age}${c.cause ? `, ${c.cause}` : ''}. The funeral procession winds through the Forum; ${houseHasMasks(s) ? 'actors wear the wax masks of the ancestors, and ' : ''}from the Rostra ${eulogy(s, String(c.deadId ?? ''), h, String(c.crowns ?? ''), String(c.high ?? ''))}${Number(c.funeral) > 0 ? `\n\nThe funeral and legacies cost ${Number(c.funeral).toLocaleString()} denarii.` : ''}\n\nYou are now ${fullName(h)}, aged ${age(s, h)}${headNow(s)}. ${houseHasMasks(s) ? 'The masks in the atrium watch you. Live up to them.' : 'There are no masks in your atrium yet. Earn the first.'}`;
    },
    options: [
      { label: 'Take up the burden of the house.', hint: () => 'A plain rite: stress +5', effect: (s, c) => { mourners(s, c); return fx.join(fx.stress(s, 5)); } },
      { label: 'Speak the laudatio yourself, from the Rostra.', hint: (s) => `Your oratory ${stat(player(s), 'oratory')}: a fine speech ${Math.round(laudChance(s) * 100)}% (dignitas +8, popularity +3); a poor one dignitas −2, stress +4`,
        hidden: (s, c) => !!c.hostis || slain(c) || condemned(s, c) || banished(s, c),
        blocked: (s, c) => (banished(s, c) ? 'You may not come to Rome.' : c.hostis ? 'No one speaks for a public enemy.' : slain(c) ? 'His killers hold the Forum.' : age(s, player(s)) < 12 ? 'You are too young to speak in the Forum.' : null),
        effect: (s, c) => { mourners(s, c); return rand(s) < laudChance(s) ? fx.join('The Forum falls silent, then weeps. Men say a new voice has been heard in Rome', fx.dignitas(s, 8), fx.popularity(s, 3)) : fx.join('Your voice breaks; the crowd drifts away before you finish', fx.dignitas(s, -2), fx.stress(s, 4)); } },
      { label: 'Ask a great man to give the laudatio.', labelFn: (s) => { const l = laudator(s); return l ? `Ask ${shortName(l)} to give the laudatio.` : 'Ask a great man to give the laudatio.'; },
        hint: () => 'Dignitas +10, house prestige +3, he takes an interest in you (opinion +15); it costs influence 5: you owe him',
        hidden: (s, c) => !!c.hostis || slain(c) || condemned(s, c),
        blocked: (s, c) => (c.hostis ? 'No one speaks for a public enemy.' : slain(c) ? 'His killers hold the Forum.' : !laudator(s) ? 'No great man of Rome is friendly enough to speak for your house.' : null),
        effect: (s, c) => { mourners(s, c); const l = laudator(s)!; addOpinion(l, 15, `He spoke at your ${deadTie(s, c)}'s funeral`); s.families[s.playerFamilyId].prestige += 3; return fx.join(`${shortName(l)} speaks of the dead as of a friend, and of you as his hope`, fx.dignitas(s, 10), fx.influence(s, -5), 'house prestige +3'); } },
      { label: 'Give funeral games at the tomb: gladiators for the dead.', hint: () => '−30,000 denarii; popularity +10, dignitas +4', hidden: (s, c) => s.year >= LAST_MUNUS || !!c.hostis || slain(c) || condemned(s, c), blocked: (s, c) => (c.hostis ? 'No games are given for a public enemy.' : s.year >= LAST_MUNUS ? 'There are no gladiators any more.' : slain(c) ? 'His killers hold the Forum.' : s.player.money < 30_000 ? 'You need 30,000 denarii.' : null),
        effect: (s, c) => { mourners(s, c); return fx.join('Three days of games in his memory. The crowd chants his name, and yours', fx.money(s, -30_000), fx.popularity(s, 10), fx.dignitas(s, 4)); } },
    ],
  },
  will_contested: {
    id: 'will_contested', image: '⚖', title: (s, c) => `${shortName(s.people[String(c.pid)])} Contests the Will`,
    valid: (s, c) => !!s.people[String(c.pid)]?.alive,
    text: (s, c) => `${shortName(s.people[String(c.pid)])}, cut out of the will, brings a suit before the centumviral court: the hundred judges who hear inheritance cases ${s.year >= -46 ? 'in the Basilica Julia' : 'in the Forum'}. He claims the will is undutiful, made against a son by a father not in his right mind. Half of Rome comes to watch a family tear itself apart.`,
    options: [
      { label: 'Defend the will in court.', hint: (s) => `Your chance: ${Math.round(willChance(s) * 100)}%. Win: dignitas +4. Lose: a quarter of the estate goes to him, dignitas −4`,
        effect: (s, c) => {
          const son = s.people[String(c.pid)];
          if (rand(s) < willChance(s)) { addOpinion(son, -20); return fx.join('The judges uphold the will. Your brother leaves Rome', fx.dignitas(s, 4)); }
          const share = Math.round(Math.max(0, s.player.money) * 0.25);
          return fx.join('The judges break the will as undutiful', fx.money(s, -share), fx.dignitas(s, -4));
        } },
      { label: 'Settle: give him a tenth of the estate.', hint: (s) => `−${Math.round(Math.max(0, s.player.money) * 0.1).toLocaleString()} denarii; his opinion rises to 0`,
        effect: (s, c) => { const son = s.people[String(c.pid)]; son.opinion = Math.max(son.opinion, 0); return fx.join('You settle out of court. He takes the money and the bitterness with him', fx.money(s, -Math.round(Math.max(0, s.player.money) * 0.1))); } },
    ],
  },
  birth: {
    id: 'birth', image: '👶', title: (_s, c) => (Number(c.male) ? 'A Son Is Born' : 'A Daughter Is Born'),
    valid: (s, c) => !!s.people[String(c.childId)]?.alive, // a child put out of the house on its naming day is not announced
    text: (s, c) => {
      const told = birthText(s, c, farFromHome(s), (k) => standInFor(s, k)); // his wife is there, and says so (engine/partus.ts, R711)
      if (told) return told;
      const kid = s.people[String(c.childId)];
      const him = Number(c.male) ? 'him' : 'her';
      const open = atHome(s) || inNewRome(s)
        ? `The midwife washes the child and lays ${him} on the floor${lararium(s)}, where by old custom a father takes up the children he means to raise: ${fullName(kid)}, to be purified and named on the ${Number(c.male) ? 'ninth' : 'eighth'} day.`
        : player(s).exiled && !(s.people[player(s).spouseId ?? ''] && wifeAtHome(s, s.people[player(s).spouseId!]))
        // she followed him into exile (the day-book says the same: engine/family.ts birthTick)
        ? `The child is born here, ${farFromHome(s)}, for your wife followed you into exile. There is no altar of your own to lay ${him} before: the midwife puts ${him} down on a blanket, on a hired floor, and you take up ${fullName(kid)} in your arms as your father did with you. The naming day comes and goes with four guests.`
        : `A letter from home finds you ${farFromHome(s)}. The midwife laid the child on the floor${lararium(s)}, where by old custom a father takes up the children he means to raise, and ${standInFor(s, kid)} lifted ${him} up in your place: ${fullName(kid)}, purified and named on the ${Number(c.male) ? 'ninth' : 'eighth'} day while you were away.`;
      return open;
    },
    options: [
      { label: 'Hold a feast for the clients.', labelFn: (s) => (atHome(s) || inNewRome(s) ? 'Hold a feast for the clients.' : 'Write home: hold a feast for the clients in your name.'), hint: () => '−1,000 denarii; clients +3, stress −5', effect: (s) => fx.join(atHome(s) || inNewRome(s) ? feasted(s) : 'Your steward writes that they ate everything, and drank to you in a corner of the garden, facing roughly the way that you had gone', fx.money(s, -1000), fx.clients(s, 3), fx.stress(s, -5)) },
      { label: 'A quiet family celebration.', labelFn: (s) => (atHome(s) || inNewRome(s) ? 'A quiet family celebration.' : 'Drink to the child with the men around you, and write home.'), hint: () => 'Stress −3', effect: (s) => fx.join(atHome(s) || inNewRome(s) ? quiet(s) : 'They drink to the child, and then to you, and your letter goes home with the next rider', fx.stress(s, -3)) },
      { label: 'Send the callers away, and sit with her.', hint: () => 'Her opinion +8, her health +3; influence −2: some of them had business', hidden: (s, c) => !withHer(s, c), blocked: (s, c) => (withHer(s, c) ? null : 'She is not here.'), effect: (s, c) => satWithHer(s, c) },
      { label: 'Ask her what she wants for this one.', hint: () => 'Her opinion +3; one of the child\'s abilities +1, as she would have it', hidden: (s, c) => !withHer(s, c), blocked: (s, c) => (withHer(s, c) ? null : 'She is not here.'), effect: (s, c) => askedHer(s, c) },
    ],
  },
  death_in_family: {
    id: 'death_in_family', image: '⚱', title: () => 'Mourning',
    text: (_s, c) => `Your ${c.rel}, ${c.name}, has died.${c.note ? ` ${c.note}` : ''} The house goes into mourning; the hearth is cold for nine days.\n\nHow will you bury ${String(c.rel).match(/^(wife|mother|daughter|sister|aunt|niece|grandmother|granddaughter|kinswoman|stepmother|daughter-in-law|sister-in-law)$/) ? 'her' : 'him'}?`,
    options: [
      // burned until the second century, buried after it (Macrobius, Saturnalia 7.7.5); a Christian house buries its dead
      // with the priest's prayers (R506)
      { label: 'Quietly, with the family alone.', hint: () => 'Stress +12', effect: (s) => fx.join(isChristian(s) ? 'At dusk the priest says the prayers, and the body is laid in the family tomb to wait for the resurrection'
        : s.year >= 150 ? 'At dusk the body is carried out to the family tomb by the road and laid in a coffin of carved stone'
        : 'The pyre is lit at dusk outside the city, and the ashes go into the family tomb', fx.stress(s, 12)) },
      {
        label: 'A funeral procession and a eulogy from the Rostra.',
        labelFn: (s) => (houseHasMasks(s) ? 'A funeral procession with the ancestor masks, and a eulogy from the Rostra.' : 'A funeral procession through the Forum, and a eulogy from the Rostra.'),
        hint: () => '−3,000 denarii; dignitas +3, popularity +3; the grief weighs a little less (stress +6)',
        blocked: (s, c) => (Number(c.age ?? 99) < 12 ? 'Rome gives no public funeral to a child: the little ones are buried quietly, by night.' : age(s, player(s)) < 12 ? 'You are too young to speak in the Forum.' : !s.player.inRome ? 'You are far from Rome.' : s.player.money < 3000 ? 'You need 3,000 denarii.' : null),
        effect: (s) => fx.join(houseHasMasks(s) ? 'Actors wearing the masks of your ancestors walk before the bier, and the Forum stops to listen as you speak of the dead and of all the honours of your house' : 'Hired mourners and flute-players walk before the bier, and the Forum stops to listen as you speak of the dead', fx.money(s, -3000), fx.dignitas(s, 3), fx.popularity(s, 3), fx.stress(s, 6)),
      },
      { label: 'Bury your grief in work.', hint: () => 'Stress +4; dignitas −1: people think it cold', effect: (s) => fx.join(s.player.inRome ? 'You are back in the Forum the next morning. People talk' : 'You are back at your duties the next morning. People talk', fx.stress(s, 4), fx.dignitas(s, -1)) },
    ],
  },
  command_assigned: {
    id: 'command_assigned', image: '🦅', title: (_s, c) => `Governor of ${c.province}`,
    valid: (s) => !!s.player.command, // the text reads the command; a command lost while the scene waits drops it
    text: (s, c) => `Your year in Rome is done. By lot and by the Senate's decree you go out as ${c.rank === 'consul' ? 'proconsul' : 'propraetor'} to govern ${c.province}.${c.war ? `\n\nThe province is at war with ${c.war}. Glory awaits — or disaster.` : '\n\nThe province is quiet. There is money to be made, honestly or otherwise.'}\n\nWhile abroad you cannot attend the Senate or canvass in Rome.${s.player.command ? ` Your command runs to the end of ${yearLabel(s.player.command.untilYear)}; until you come home you cannot campaign in Rome, so the first summer elections you can canvass for are those of ${yearLabel(s.player.command.untilYear + (s.player.command.untilYear === -1 ? 2 : 1))}.` : ''}`,
    options: [{ label: 'Set out with your lictors and staff.', effect: () => '' }],
  },
  triumph_request: {
    id: 'triumph_request', image: '🏆', title: () => 'Petition for a Triumph', valid: (s) => !player(s).exiled,
    text: () => 'Your war is won. Outside the sacred boundary of the city, with your legions camped on the Campus Martius, you may petition the Senate for the highest honour Rome can give: a triumph.',
    options: [
      { label: 'Petition the Senate, and wait outside the walls.', hint: () => 'You keep your command and wait beyond the sacred boundary until the vote: you cannot stand for office meanwhile (up to 6 months)',
        effect: (s) => { s.flags.triumphPetition = 1; s.sflags.triumphPetitionId = s.playerId; s.flags.triumphWaitUntil = s.stats.monthsPlayed + 6; return 'Your petition will come before the Senate. You take a villa outside the walls and receive your friends at the gate.'; } },
      { label: 'Cross the boundary and stand for the consulship.', hint: (s) => `You give up the triumph to canvass${s.year >= -59 ? ' (as Caesar did)' : ''}; dignitas +6, Populares +3`,
        blocked: (s) => (eligibility(s, player(s), 'consul').ok ? null : 'You could not stand for the consulship this year anyway'),
        effect: (s) => fx.join('You lay down your command at the gate and walk into the Forum in a white toga. The boni are furious: they had hoped the triumph would keep you out of the race.', fx.dignitas(s, 6), fx.standing(s, 'populares', 3)) },
      { label: 'Decline. The victory speaks for itself.', hint: () => 'You give up the triumph; dignitas +10, Optimates +4', effect: (s) => fx.join(fx.dignitas(s, 10), fx.standing(s, 'optimates', 4)) },
    ],
  },
  triumph_ornaments: {
    id: 'triumph_ornaments', image: '🌿', title: (s) => (s.year < -19 ? 'A Thanksgiving, and a Statue' : s.year >= ORNAMENTS_END ? 'A Statue for Your War' : 'The Triumphal Ornaments'),
    // The last man known to have been voted the ornaments is Julius Severus, for Judaea under Hadrian (ILS 1056); under
    // Marcus the great generals had statues in Trajan's Forum (ILS 1098).
    // the triumphal ornaments in place of a triumph belong to the settled Principate (after 19 BC); before that, a
    // thanksgiving and a statue granted at the first man's nod
    text: (s) => (s.year >= ORNAMENTS_END ? `Your war is won, and the victory is the emperor's: it was won under his auspices, and his titles will be longer by a word. For you ${s.year >= 282 ? 'he allows' : 'the Senate, at his suggestion, votes'} a statue in the Forum of Trajan, among the great generals of the past.\n\nThe triumphal ornaments are not given any more. It is the highest honour a man outside the imperial house can hope for.` : s.year < -19
      ? 'Your war is won, but the triumph is not to be yours: the first man in Rome has let it be known that no one outside his house will ride in the chariot now. Instead the Senate, at his nod, decrees a public thanksgiving to the gods in your name and a bronze statue in the Forum among the great generals of the past.\n\nIt is the highest honour a man outside his house can hope for.'
      : `Your war is won, but the triumph belongs to the Princeps now: the victory was won under his auspices. Instead the Senate, at his suggestion, votes you the triumphal ornaments: the embroidered toga and the laurel, and a bronze statue ${s.year >= -2 ? 'in the Forum of Augustus' : 'in the Forum'} among the great generals of the past.\n\nIt is the highest honour a man outside the imperial house can hope for.`),
    options: [{
      label: 'Thank the Princeps for his generosity.', labelFn: (s) => (s.year < -27 ? 'Thank the first man in Rome for his generosity.' : 'Thank the Princeps for his generosity.'), hint: (s) => `Dignitas +25, popularity +6; house prestige +4${s.princepsId ? '; the Princeps\' opinion +3' : ''}`, effect: (s) => {
        addHonour(s);
        s.families[s.playerFamilyId].prestige += 4;
        s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} ${s.year < -19 ? 'was voted a thanksgiving and a statue in the Forum for his war' : s.year >= ORNAMENTS_END ? 'was voted a statue in Trajan\'s Forum for his war' : 'received the triumphal ornaments'}.`);
        const pr = s.princepsId ? s.people[s.princepsId] : undefined;
        if (pr) addOpinion(pr, 3);
        return fx.join(fx.dignitas(s, 25), fx.popularity(s, 6), pr ? 'The Princeps\' opinion +3' : '');
      },
    }, {
      label: 'Accept them coldly: a triumph was your due.', hint: (s) => `Dignitas +25, Optimates +3${s.princepsId ? '; the Princeps\' opinion −8' : ''}`, effect: (s) => {
        addHonour(s);
        const pr = s.princepsId ? s.people[s.princepsId] : undefined;
        if (pr) addOpinion(pr, -8);
        return fx.join(fx.dignitas(s, 25), fx.standing(s, 'optimates', 3), pr ? 'The Princeps\' opinion −8' : '');
      },
    }],
  },
  faction_leader: {
    id: 'faction_leader', image: '🏛', title: (s, c) => `Leader of the ${factionName(s, c.f as Faction)}`,
    text: (s, c) => `The great men of the ${factionName(s, c.f as Faction)} now come to your house before every debate to learn how you will vote. When you rise in the Senate, a third of the benches watch you, and follow.\n\nAs long as you keep their confidence (standing 60+), you lead the bloc: your vote swings theirs, your name carries weight at the polls, and influence flows to you.`,
    options: [{ label: 'Lead them well.', effect: (s) => fx.join(fx.dignitas(s, 10), fx.influence(s, 10)) }],
  },
  favour_called: {
    id: 'favour_called', image: '🤝', title: (s, c) => `${shortName(s.people[String(c.person)])} Calls In a Favour`,
    valid: (s, c) => s.senate.motion?.id === c.motion && !!s.people[String(c.person)]?.alive,
    text: (s, c) => `${shortName(s.people[String(c.person)])} takes your arm on the steps of the Curia. "You remember our arrangement. On '${s.senate.motion?.title}', I need you to vote ${c.want === 'for' ? 'AYE' : 'NAY'}."\n\nA Roman's word is his fortune. But so is his conscience.`,
    options: [
      { label: 'Give your word: you will vote as he asks.', hint: () => 'You must vote as he asks at the division: keep your word and the debt is cleared; break it and all Rome will know', effect: (s, c) => {
        s.sflags.boundMotion = String(c.motion);
        s.sflags.boundTo = String(c.person);
        s.sflags.boundVote = String(c.want);
        s.player.favours = s.player.favours.filter((f) => !(f.personId === c.person && f.dir === 'owed'));
        return 'He nods, satisfied. Vote as promised at the division and the debt is cleared. Break your word and all Rome will know it.';
      } },
      { label: 'Refuse. Your vote is not for sale twice.', hint: () => 'The debt is cancelled; his opinion −30, his house −10; dignitas −8', effect: (s, c) => {
        const p = s.people[String(c.person)];
        s.player.favours = s.player.favours.filter((f) => !(f.personId === c.person && f.dir === 'owed'));
        addOpinion(p, -30);
        addRelation(s, p.familyId, -10);
        return `${shortName(p)} turns away without a word. His house will not forget. ${fx.dignitas(s, -8)}`;
      } },
    ],
  },
  scu_threat: {
    id: 'scu_threat', image: '⚔', title: () => 'The Final Decree',
    text: () => 'The Senate has passed the senatus consultum ultimum. Armed senators and their slaves patrol the Forum. Men known as friends of the people are being rounded up, and some are found in the Tiber. Your name is mentioned.',
    options: [
      { label: 'Lie low until the storm passes.', hint: () => 'Popularity −6, Populares −5; stress +10', effect: (s) => fx.join(fx.popularity(s, -6), fx.standing(s, 'populares', -5), fx.stress(s, 10)) },
      { label: 'Defy them publicly.', hint: (s) => `${odds(s, 'intrigue', 9)}: they dare not touch you (popularity +12, Populares +10); otherwise a mob catches you (health −30, popularity +8). Optimates −10 either way`, effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'intrigue', 9))) return `You stand on the steps of the Temple of Castor and dare them. They don't. ${fx.join(fx.popularity(s, 12), fx.standing(s, 'populares', 10), fx.standing(s, 'optimates', -10))}`;
        return `A mob of senatorial clients catches you near the Capitol. You escape with your life, barely. ${fx.join(fx.health(s, -30), fx.popularity(s, 8), fx.standing(s, 'optimates', -10))}`;
      } },
    ],
  },
  prosecuted: {
    id: 'prosecuted', image: '⚖', title: (_s, c) => `Charged with ${CHARGES[String(c.charge)].name.toLowerCase()}`,
    valid: (s) => !s.player.trial && !isPrinceps(s),
    text: (s, c) => `${ACCUSED_OPEN[(s.flags.timesAccused ?? 0) % ACCUSED_OPEN.length](CHARGES[String(c.charge)].latin)} ${String(c.charge) === 'repetundae' ? 'The provincials have sent a delegation to testify about your governorship.' : 'Witnesses claim to have seen your agents with bags of coin.'} The trial will be held next month.`,
    options: [{
      label: 'Prepare a defence.',
      effect: (s, c) => {
        const pros = pick(s, Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && !s.families[p.familyId].isPlayer && !friendly(s, p.id) && age(s, p) >= 22 && age(s, p) <= 40));
        s.flags.timesAccused = (s.flags.timesAccused ?? 0) + 1;
        const charge = String(c.charge);
        const risk = charge === 'repetundae' ? s.player.repetundaeRisk : s.player.bribeRisk;
        scheduleTrial(s, { charge, prosecutorId: pros.id, defendantId: s.playerId, playerRole: 'defendant', strength: clamp(30 + risk / 2, 10, 95) });
        return `The prosecutor is ${shortName(pros)}. Use "Prepare Your Case" this month to strengthen your defence.`;
      },
    }],
  },
  // A trial in three beats, all in one month: the witnesses, the speech, the verdict. What each beat wins or
  // loses is kept on the trial (t.edge) and moves the odds of the next, which every option shows.
  trial_day: {
    valid: (s) => !!s.player.trial,
    id: 'trial_day', image: '⚖', title: (s, c) => `Trial: ${CHARGES[s.player.trial?.charge ?? c?.charge ?? 'civil']?.name ?? 'A suit'}`, // ctx keeps the charge for the log after the verdict
    text: (s) => `${TRIAL_DAY_OPEN[trialDayOpening(s)].text(s, {})}\n\nFirst, the witnesses. Your chance now: ${pct(trialChance(s, 'self'))}.`,
    options: [
      { label: 'Call your own witnesses, and let them speak.', hint: (s) => `${pct(witnessOdds(s))}, better the more you prepared: your chance +7%, or −3% if they stumble`,
        effect: (s) => fx.roll(s, witnessOdds(s)) ? nextBeat(s, 0.07, inCourt(s, 'own', true)) : nextBeat(s, -0.03, inCourt(s, 'own', false)) },
      { label: 'Break their witnesses under cross-examination.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 9))}: your chance +10%, or −7%`,
        effect: (s) => fx.roll(s, fx.checkChance(s, 'oratory', 9)) ? nextBeat(s, CROSS_WON, inCourt(s, 'cross', true)) : nextBeat(s, CROSS_LOST, inCourt(s, 'cross', false)) },
      { label: 'Read out the letters.', hint: () => 'Certain: your chance +12%. The evidence you were sold is spent',
        hidden: (s) => !lettersFor(s), blocked: (s) => (lettersFor(s) ? null : 'You have no letters against him.'),
        effect: (s) => { const t = s.player.trial!; { const d = s.people[t.defendantId]; if (d) spendHold(s, d); } if (s.sflags.witnessAgainst === t.defendantId) delete s.sflags.witnessAgainst; return nextBeat(s, 0.12, 'You read the letters aloud, slowly, with the dates. His advocate gets up, and asks to see the seal, and looks at it, and sits down again. He has moved his stool a little way off from his client'); } },
      { label: 'Stand your family and your scars before the jury.', labelFn: (s) => `Stand your family and your scars before ${deciders(s)}.`, hint: () => 'Certain: your chance +5%. Romans pity a man with children or wounds',
        hidden: (s) => !pityFor(s), blocked: (s) => (pityFor(s) ? null : 'You have no children or wounds to show.'),
        effect: (s) => nextBeat(s, 0.05, player(s).childrenIds.some((id) => s.people[id]?.alive) ? `${kidsBeside(s)} in mourning grey, and ${oneJudge(s) ? 'one of the judge\'s advisers' : benchWords(s, 'a juror')} wipes his eyes.` : 'You pull aside your tunic and show the scars you took for Rome.') },
    ],
  },
  trial_speech: {
    valid: (s) => !!s.player.trial,
    id: 'trial_speech', image: '🗣', title: () => 'The Speech',
    text: (s, c) => `${openingText(SPEECH_OPEN, s, c)} Your chance now: ${pct(trialChance(s, 'self'))}.`,
    options: [
      { label: 'Speak to the law: statutes and precedents.', hint: (s) => `Learning check ${pct(fx.checkChance(s, 'learning', 8))}: your chance +6%, or −2%`,
        effect: (s) => fx.roll(s, fx.checkChance(s, 'learning', 8)) ? toVerdict(s, 0.06, inCourt(s, 'law', true)) : toVerdict(s, -0.02, inCourt(s, 'law', false)) },
      { label: 'Speak to their hearts.', hint: (s) => `Oratory check ${pct(fx.checkChance(s, 'oratory', 10))}: your chance +12%, or −8%`,
        effect: (s) => fx.roll(s, fx.checkChance(s, 'oratory', 10)) ? toVerdict(s, 0.12, inCourt(s, 'heart', true)) : toVerdict(s, -0.08, inCourt(s, 'heart', false)) },
      { label: 'Retain an advocate to speak for you.',
        labelFn: (s) => { const a = findAdvocate(s); return a ? `Retain ${shortName(a)} to speak for you.` : 'Retain an advocate to speak for you.'; },
        hint: (s) => { const a = findAdvocate(s); if (!a) return 'No advocate is free'; return trialPushWasted(s, 'advocate') ?? `His oratory is ${stat(a, 'oratory')}: your chance goes to ${pct(advocateChance(s, a))} · costs ${advocateCost(s).toLocaleString()} denarii (more against a greater man)`; },
        blocked: (s) => (!findAdvocate(s) ? 'No advocate is free to take your case.' : s.player.money < advocateCost(s) ? 'Not enough money' : trialPushWasted(s, 'advocate')),
        effect: (s) => { const a = findAdvocate(s)!; const cost = advocateCost(s); const t = s.player.trial!; t.advocate = shortName(a); t.advocateOratory = stat(a, 'oratory'); addOpinion(a, 3, 'You retained him'); return toVerdict(s, 0, fx.join(`${shortName(a)} speaks for you, and the Forum fills to hear him`, fx.money(s, -cost))); } },
    ],
  },
  trial_verdict: {
    valid: (s) => !!s.player.trial,
    id: 'trial_verdict', image: '🗳', title: () => 'The Verdict',
    text: (s, c) => `${openingText(VERDICT_OPEN, s, c)} Your chance: ${pct(trialChance(s, 'self'))}.${benchLine(s)}`,
    options: [
      { label: 'Await the verdict.', hint: (s) => `Chance: ${pct(trialChance(s, 'self'))}; ${trialStakes(s)}`, effect: (s) => resolveTrial(s, 'self').text },
      { label: 'Have your friends call on the jurors\' patrons.', labelFn: (s) => `Have your friends call on ${CALLED_ON[courtKind(s)]}.`, hint: (s) => trialPushWasted(s, 'patrons') ?? `Influence −10: chance ${pct(trialChance(s, 'self', PATRONS_EDGE))}; the stakes are the same`,
        blocked: (s) => (s.player.influence < 10 ? 'Not enough influence (10)' : trialPushWasted(s, 'patrons')),
        effect: (s) => { s.player.influence -= 10; return fx.join(resolveTrial(s, 'self', PATRONS_EDGE).text, '(Influence −10)'); } },
      { label: 'Bribe the jury.', labelFn: (s) => (byPeople(s) ? 'Send silver round the tribes.' : `Bribe ${deciders(s)}.`), hint: (s) => trialPushWasted(s, 'bribe') ?? `Chance: ${pct(trialChance(s, 'bribe'))} · costs ${bribeCost(s).toLocaleString()} denarii · bribery exposure +${20 + 10 * (s.flags.juryBribes ?? 0)}${s.flags.juryBribes ? ` (you have done it ${s.flags.juryBribes === 1 ? 'once' : `${s.flags.juryBribes} times`} before: each costs more, and is talked of more)` : ''}; the stakes are the same`,
        blocked: (s) => (s.player.money < bribeCost(s) ? 'Not enough money' : trialPushWasted(s, 'bribe')), effect: (s) => resolveTrial(s, 'bribe').text },
    ],
  },
  tribune_skirmish: {
    id: 'tribune_skirmish', image: '🛡', title: () => 'Ambush in the Pass',
    text: (_s, c) => {
      if (Number(c.aide) === 1) return `The general has sent you up to the army in ${PROVINCES[String(c.prov)]?.name ?? 'the war country'} with his letters and an escort of eighty men. In a narrow pass the rocks begin to come down. The centurion of the escort is dead in the first minute. The men look at you.`;
      return told('', c.staff ? (Number(c.war) ? STAFF_AMBUSH : STAFF_ROBBERS) : AMBUSH, 1 + Number(c.say ?? 0));
    },
    options: [
      { label: 'Lead a charge up the slope.', hint: (s) => { const again = (s.player.decorations ?? []).includes('civica'); return `${odds(s, 'martial', 7)}: you break the ambush (martial +1, the veteran trait, and dignitas +8, or ${again ? '5%' : '20%'} the civic crown in its place: dignitas +${again ? Math.round(DECORATIONS.civica.dignitas / 3) : DECORATIONS.civica.dignitas}); otherwise a spear in the thigh (health −15, scarred, dignitas +3)`; }, effect: (s) => {
        if (fx.roll(s, fx.checkChance(s, 'martial', 7))) {
          // the civic crown is rare, and rarer for a man who already wears one
          const crown = chance(s, (s.player.decorations ?? []).includes('civica') ? 0.05 : 0.2);
          return `You break the ambush. ${crown ? 'A legionary whose life you saved presents you with the oak-leaf crown. The Senate will rise when you enter. ' + fx.decorate(s, 'civica', 'for saving a citizen\'s life in an ambush') + '. ' : ''}${fx.join(crown ? '' : fx.dignitas(s, 8), fx.improve(s, 'martial'), fx.addTrait(s, 'veteran'))}`;
        }
        return `The charge falters; you take a spear in the thigh. ${fx.join(fx.health(s, -15), fx.addTrait(s, 'scarred'), fx.dignitas(s, 3))}`;
      } },
      { label: 'Form a testudo and withdraw in order.', hint: () => 'Dignitas +2', effect: (s) => `A sound, unheroic retreat. The legate notes your discipline. ${fx.dignitas(s, 2)}` },
    ],
  },

  // ————————————————— Random events —————————————————
  fire_insula: {
    id: 'fire_insula', image: '🔥', title: () => 'Fire in the Subura',
    weight: (s) => (s.player.properties.some((p) => p.type === 'insula' && p.condition > 20) ? 3 : 0), cooldown: 36, // not a block that is already a shell
    text: (s) => (s.year >= 6
      ? 'Fire! One of your tenement blocks is ablaze, and the flames are leaping to the next street. The vigiles of the watch come running with their buckets and hooks, but the block is already lost unless you act.'
      : 'Fire! One of your tenement blocks is ablaze. The fire spreads to the neighbouring buildings. A gang of "fire-fighters" arrives — and their leader offers to buy the burning properties for a pittance before they will lift a bucket.'),
    options: [
      { label: 'Pay your own slaves to fight the fire.', hint: () => '−3,000 denarii; the insula is saved, though badly damaged (condition −30); popularity +2', effect: (s) => { const pr = burning(s); pr.condition = Math.max(10, pr.condition - 30); return `The building is saved, though badly damaged. ${fx.money(s, -3000)}, ${fx.popularity(s, 2)}`; } },
      { label: 'Let it burn; rebuild later.', hint: () => 'The insula is left a shell (condition 5); popularity −3', effect: (s) => { const pr = burning(s); pr.condition = 5; return `Your insula is a smoking shell. ${fx.popularity(s, -3)}`; } },
      { label: 'Buy the neighbouring ruins cheap.', hint: () => '−8,000 denarii, gain a damaged insula (condition 25); popularity −4', blocked: (s) => (s.player.money < 8000 ? 'Not enough money' : null), effect: (s) => {
        s.player.properties.push({ id: `pr${s.nextId++}`, type: 'insula', name: '', condition: 25, boughtYear: s.year });
        return `A shrewd if unlovely deal. ${fx.money(s, -8000)}, ${fx.popularity(s, -4)}, +1 insula (damaged)`;
      } },
    ],
  },
  client_in_trouble: {
    id: 'client_in_trouble', image: '🤝', title: () => 'A Client in Trouble',
    weight: (s) => (s.player.clients > 10 && s.player.inRome ? 3 : 0), cooldown: 20,
    text: (_s, c) => { const [n, trade, crime] = CLIENT_TROUBLE[Number(c.v ?? 0) % CLIENT_TROUBLE.length]; return `One of your clients, ${trade} named ${n}, ${crime}. His family begs you to speak for him. A patron who abandons his clients soon has none.`; },
    options: [
      { label: 'Defend him in court.', hint: (s) => `${odds(s, 'oratory', 7)}: he walks free (clients +6, influence +2, popularity +2); otherwise he is flogged and fined (clients +1)`, effect: (s, c) => fx.roll(s, fx.checkChance(s, 'oratory', 7)) ? `${CLIENT_TROUBLE[Number(c.v ?? 0) % CLIENT_TROUBLE.length][0]} walks free. The story spreads through the neighbourhood. ${fx.join(fx.clients(s, 6), fx.influence(s, 2), fx.popularity(s, 2))}` : `${CLIENT_TROUBLE[Number(c.v ?? 0) % CLIENT_TROUBLE.length][0]} is flogged and fined. At least you tried. ${fx.clients(s, 1)}` },
      { label: 'Pay his fine quietly.', hint: () => '−800 denarii; clients +3', effect: (s) => fx.join(fx.money(s, -800), fx.clients(s, 3)) },
      { label: 'Abandon him.', hint: () => 'Clients −6; dignitas −1', effect: (s) => fx.join(fx.clients(s, -6), fx.dignitas(s, -1)) },
    ],
  },
  omen: {
    id: 'omen', image: '⚡', title: () => 'An Omen',
    weight: () => 2, cooldown: 24,
    ctx: (s) => openCtx(s, 'omen', OMEN_OPEN),
    // where you are decides what can be seen: no Capitol steps in exile, no ancestors' masks in a tent
    text: (s, c) => `${openingText(OMEN_OPEN, s, c)} What does it mean?`,
    options: [
      { label: 'Consult the haruspices and sacrifice.', hint: (s) => `−400 denarii; stress ${player(s).traits.includes('pious') ? '−10' : '−4 (−10 for a pious man)'}; popularity +1`, blocked: (s) => (isCaptive(s) ? 'You are a prisoner: nobody will bring you a priest and a sheep.' : isChristian(s) ? 'A Christian does not sacrifice.' : ritesShut(s)), effect: (s) => fx.join(vary(s, OMEN_LIVER, 1), fx.money(s, -400), player(s).traits.includes('pious') ? fx.stress(s, -10) : fx.stress(s, -4), fx.popularity(s, 1)) },
      { label: 'Declare it a sign of Jupiter’s favour!', hidden: tooYoung, blocked: (s) => (tooYoung(s) ? 'Nobody takes a sign from a boy.' : isCaptive(s) ? 'There is nobody here to tell but your guards.' : isChristian(s) ? 'A Christian does not speak for Jupiter.' : ritesBanned(s) ? 'Nobody says that name in the Forum now.' : null), hint: (s) => `${odds(s, 'oratory', 8)}: popularity +5, dignitas +2; otherwise people snigger (popularity −2)`, effect: (s) => fx.roll(s, fx.checkChance(s, 'oratory', 8)) ? `${vary(s, OMEN_YES, 2)} ${fx.join(fx.popularity(s, 5), fx.dignitas(s, 2))}` : `${vary(s, OMEN_NO, 3)} ${fx.popularity(s, -2)}` },
      { label: 'It is weather. Ignore it.', hint: (s) => (player(s).traits.includes('pious') ? 'You are pious: stress +10' : 'Nothing happens (only a pious man would fret: stress +10)'), effect: (s) => (player(s).traits.includes('pious') ? fx.stress(s, 10) : vary(s, OMEN_IDLE, 4)) },
    ],
  },
  street_gang: {
    id: 'street_gang', image: '🗡', title: () => 'Thugs in the Street',
    weight: (s) => (s.player.inRome ? 1 + s.world.plebUnrest / 30 : 0), cooldown: 30,
    text: (s) => `${vary(s, ['Walking home after dark, you are surrounded by a gang of club-wielding toughs.', 'In an alley of the Subura your torch-bearer drops his torch and runs. Five men with cudgels step out of a doorway.', 'Coming back from a dinner on the Esquiline, you find the street blocked by a knot of men with clubs and no smiles.', 'At the crossroads shrine a gang lounges on the steps. They stand up as you pass.'])} "A toll for passage, ${addressAs(s)}."`,
    options: [
      { label: 'Fight your way through.', hint: (s) => `${odds(s, 'martial', 8)}: they scatter (popularity +2, dignitas +1); otherwise you are beaten and robbed (health −18, −300 denarii)`, effect: (s) => fx.roll(s, fx.checkChance(s, 'martial', 8)) ? `You break one man's nose and the rest scatter. The tale does you no harm. ${fx.join(fx.popularity(s, 2), fx.dignitas(s, 1))}` : `You are beaten and robbed. ${fx.join(fx.health(s, -18), fx.money(s, -300))}` },
      { label: 'Pay them.', hint: () => '−200 denarii', effect: (s) => fx.money(s, -200) },
      { label: 'Hire them.', hint: (s) => `−1,500 denarii · ${odds(s, 'intrigue', 7)}: they become your street muscle at election time (influence +4, ${imperialNames(s) ? 'Traditionalists' : 'Optimates'} −2); otherwise they vanish with the money`, blocked: (s) => (s.player.money < 1500 ? 'Not enough money' : null), effect: (s) => {
        const paid = fx.money(s, -1500);
        if (fx.roll(s, fx.checkChance(s, 'intrigue', 7))) { s.flags.gang = (s.flags.gang ?? 0) + 1; return `They become your street muscle. Useful at election time. ${fx.join(paid, fx.influence(s, 4), fx.standing(s, 'optimates', -2))}`; }
        return fx.join('They take your money and vanish', paid);
      } },
    ],
  },
  philosopher: {
    id: 'philosopher', image: '📜', title: () => 'A Greek Philosopher',
    weight: (s) => (age(s, player(s)) < 45 ? 1.5 : 0.5), cooldown: 30,
    text: (s) => (s.year < -149 ? `A Greek philosopher has come to Rome with an embassy from Athens. He lectures daily to crowds of young nobles, arguing for justice one day and against it the next. ${s.year >= -184 && mayStillSpeak(s, 'cato_e') ? 'Old Cato wants him sent home before he spoils the youth.' : 'The old senators want him sent home before he spoils the youth.'}`
      : s.year < -27 ? 'A famous philosopher from Rhodes has arrived in Rome with an embassy. He lectures daily to crowds of young nobles; the elder Cato would have had him expelled.'
      : s.year < 312 ? 'A bearded Stoic, famous in every city of the Greek East, is lecturing in a hall near the Forum. Young senators crowd in, and the Princeps\' freedmen take note of who attends.'
      : 'A Platonist from Alexandria is lecturing on the One and the soul\'s ascent to it. Half his hearers are Christians, and the other half think the Christians fools.'),
    options: [
      { label: 'Attend his lectures.', hint: (s) => `−600 denarii; learning +1, and 40%: oratory +1; ${imperialNames(s) ? 'Traditionalists' : 'Optimates'} −1`, effect: (s) => fx.join(fx.money(s, -600), fx.improve(s, 'learning'), chance(s, 0.4) ? fx.improve(s, 'oratory') : '', fx.standing(s, 'optimates', -1)) },
      { label: 'Denounce Greek corruption of Roman youth.', hint: () => 'Optimates +4; popularity +1', effect: (s) => fx.join(fx.standing(s, 'optimates', 4), fx.popularity(s, 1)) },
      { label: 'Ignore him.', hint: () => 'Nothing', effect: () => 'You have better things to do.' },
    ],
  },
  merchant_venture: {
    id: 'merchant_venture', image: '⛵', title: () => 'A Merchant’s Proposal',
    weight: (s) => (s.player.money > 12000 ? 1.5 : 0), cooldown: 40,
    ctx: (s) => openCtx(s, 'merchant', MERCHANT_OPEN),
    text: (s, c) => openingText(MERCHANT_OPEN, s, c),
    options: [
      { label: 'Invest.', hint: () => '−10,000 now; 60%: +22,000', effect: (s) => { fx.money(s, -10000); if (rand(s) < 0.6) { s.flags.merchantLast = 1; fx.money(s, 22000); return `The ship returns heavy with silver. +22,000 denarii (net +12,000).`; } s.flags.merchantLast = 2; return `The ship is lost ${cargo(s).wreck}. Your 10,000 denarii lie at the bottom of the sea.`; } },
      { label: 'Decline.', hint: () => 'Nothing', effect: (s) => { s.flags.merchantLast = 3; return 'Better safe.'; } },
    ],
  },
  fever: {
    id: 'fever', image: '🤒', title: () => 'Fever',
    weight: (s) => 1 + (s.player.stress > 60 ? 1 : 0) + (player(s).traits.includes('sickly') ? 1.5 : 0) + (s.month >= 6 && s.month <= 8 ? 1 : 0), cooldown: 10,
    text: (s) => (s.month >= 6 && s.month <= 8
      ? vary(s, ['The summer fever of the city takes hold of you. Your skin burns; you drift in and out of sleep.', 'A tertian fever: one day you shake with cold under three blankets, the next you burn, and the day after it starts again.', 'The air off the Tiber marshes is foul this summer, and half your street is down with fever. Now you are too.'])
      : vary(s, ['A cold wind off the Apennines, a cough, and then a fever that will not break. Your steward sends for the physician.', 'Something at last night\'s dinner disagreed with you, violently. Two days later you are still too weak to stand.', 'A heaviness in the chest, a fever at night. Your household moves quietly around your bed.'])),
    options: [
      { label: 'Summon a Greek physician.', hint: () => '−1,000 denarii; the fever runs a milder course (health −6); stress +3', blocked: (s) => (s.player.money < 1000 ? 'You cannot pay a physician.' : null), effect: (s) => fx.join(fx.money(s, -1000), fx.health(s, -6), fx.stress(s, 3)) },
      { label: 'Trust in rest and the gods.', hint: () => 'Health −8 to −22; stress +5', effect: (s) => fx.join(fx.health(s, -randInt(s, 8, 22)), fx.stress(s, 5)) },
      { label: 'Leave for the hills.', hint: () => '−2 actions next month; health −4, stress −6', effect: (s) => { s.flags.lostActions = 2; return fx.join(fx.health(s, -4), fx.stress(s, -6)); } },
    ],
  },
  grain_riot: {
    id: 'grain_riot', image: '🌾', title: () => 'Bread Riot',
    // a real shortage: grain under 30, or under 40 while a war closes the sea lanes from Sicily, Africa or Egypt
    weight: (s) => (s.player.inRome && (s.world.grain < 30 || (s.world.grain < 40 && grainWar(s))) ? 3 : 0), cooldown: 36,
    ctx: (s) => openCtx(s, 'grainRiot', GRAIN_OPEN),
    text: (s, c) => openingText(GRAIN_OPEN, s, c),
    options: [
      { label: 'Distribute grain from your own stores.', blocked: (s) => (s.player.money < 2000 + rankOf(s, player(s)) * 1500 ? `You need ${(2000 + rankOf(s, player(s)) * 1500).toLocaleString()} denarii.` : null), hint: (s) => `−${(2000 + rankOf(s, player(s)) * 1500).toLocaleString()} denarii; popularity +10, ${s.era === 'principate' ? 'Courtiers' : 'Populares'} +4`, effect: (s) => fx.join(fx.money(s, -(2000 + rankOf(s, player(s)) * 1500)), fx.popularity(s, 10), fx.standing(s, 'populares', 4)) },
      { label: 'Speak to calm the crowd.', hint: (s) => `${odds(s, 'oratory', 9)}: the crowd disperses (popularity +6, dignitas +3); otherwise a stone hits you (health −10, popularity −2)`, effect: (s) => fx.roll(s, fx.checkChance(s, 'oratory', 9)) ? `The crowd disperses, and remembers who spoke to them. ${fx.join(fx.popularity(s, 6), fx.dignitas(s, 3))}` : `A stone hits you in the head. ${fx.join(fx.health(s, -10), fx.popularity(s, -2))}` },
      { label: 'Stay indoors.', hint: () => 'Popularity −2', effect: (s) => fx.popularity(s, -2) },
    ],
  },
  allied_envoys: {
    id: 'allied_envoys', image: '🏺', title: () => 'Envoys of the Italians',
    weight: (s) => (s.player.inRome && rankOf(s, player(s)) >= 1 && s.world.alliesDiscontent > 45 ? 2 : 0), cooldown: 24,
    text: () => 'Leading men of the Marsi and Samnites call on you. Their peoples have bled in every Roman war, yet they have no vote and no protection from Roman magistrates. Will you champion their cause?',
    options: [
      { label: 'Promise to champion citizenship for the allies.', hint: () => 'Allied discontent −3; Populares +3, Optimates −4; popularity −2; influence +4', effect: (s) => { s.world.alliesDiscontent = clamp(s.world.alliesDiscontent - 3, 0, 100); return fx.join(fx.standing(s, 'populares', 3), fx.standing(s, 'optimates', -4), fx.popularity(s, -2), fx.influence(s, 4)); } },
      { label: 'Receive them courteously, promise nothing.', hint: () => 'Influence +1', effect: (s) => fx.influence(s, 1) },
      { label: 'Send them away. Rome is for Romans.', hint: () => 'Allied discontent +3; popularity +3, Optimates +2', effect: (s) => { s.world.alliesDiscontent = clamp(s.world.alliesDiscontent + 3, 0, 100); return fx.join(fx.popularity(s, 3), fx.standing(s, 'optimates', 2)); } },
    ],
  },
  publicani: {
    id: 'publicani', image: '💰', title: () => 'The Tax-Farmers’ Offer',
    weight: (s) => (rankOf(s, player(s)) >= 2 && s.year >= -123 && s.year <= -48 && s.player.inRome && !s.player.command && s.era !== 'civil_war' ? 2 : 0), cooldown: 24,
    text: () => 'A company of equestrian publicani offers you a "share" in their Asian tax contract — on the understanding that you will speak for their interests in the Senate.',
    options: [
      { label: 'Accept the share.', hint: () => '+15,000 denarii; corruption', effect: (s) => { s.world.corruption = clamp(s.world.corruption + 2, 0, 100); s.flags.publicaniFriend = 1; return fx.join(fx.money(s, 15000), fx.standing(s, 'moderates', 4), fx.standing(s, 'optimates', -2)); } },
      { label: 'Refuse — a senator does not trade.', hint: () => 'Dignitas +3; Optimates +3, Silent Benches −3', effect: (s) => fx.join(fx.dignitas(s, 3), fx.standing(s, 'optimates', 3), fx.standing(s, 'moderates', -3)) },
    ],
  },
  dinner_invitation: {
    id: 'dinner_invitation', image: '🍷', title: (s, c) => `An Invitation from the ${s.families[String(c.fam)] ? gentes(s.families[String(c.fam)].nomen) : 'nobles'}`,
    weight: (s) => (s.player.inRome ? 2.5 : 0), cooldown: 10,
    text: (s, c) => {
      const f = s.families[String(c.fam)];
      const man = houseManInRome(s, f.id); // the head of the house may be governing a province, or be Caesar at Nicomedia
      const host = man ? shortName(man) : 'The head of the house';
      const scenes = [
        `${host} invites you to dine. The guest list includes half the Senate. It is an honour — and an expensive one to return.`,
        `${host} is giving a dinner for his son's betrothal, nine couches in the summer dining room. You are asked to recline at the host's right hand.`,
        `${host} has a new Greek cook and wants the whole city to know it. Peacock tongues are rumoured, and a dancer from Gades.`,
        `A quiet supper at ${host}'s villa on the Pincian: only five guests, and no one says why you were chosen.`,
        `${host} is feasting the college of priests after a festival, and asks you to join them. Even the wine is said to be a hundred years old.`,
      ];
      return scenes[(s.flags.seq_dinner_invitation ?? 0) % scenes.length];
    },
    options: [
      { label: 'Attend and charm the company.', hint: (s) => `${odds(s, 'oratory', 6)}: the wit of the evening (influence +4, stress −3, their house +10); otherwise a pleasant evening (their house +2)`, effect: (s, c) => { const ok = fx.roll(s, fx.checkChance(s, 'oratory', 6)); addRelation(s, String(c.fam), ok ? 10 : 2); return ok ? `You are the wit of the evening. ${fx.join(fx.influence(s, 4), fx.stress(s, -3))} (+10 relation)` : 'A pleasant, unremarkable evening. (+2 relation)'; } },
      { label: 'Attend and listen for secrets.', hint: (s) => `Their house +3; ${odds(s, 'intrigue', 7)}: you overhear next year's election deals (influence +7); otherwise nothing`, effect: (s, c) => { addRelation(s, String(c.fam), 3); return fx.roll(s, fx.checkChance(s, 'intrigue', 7)) ? `You overhear who is backing whom in next year's elections. ${fx.influence(s, 7)}` : 'You learn nothing worth the indigestion.'; } },
      { label: 'Decline politely.', hint: () => 'Their house −3', effect: (s, c) => { addRelation(s, String(c.fam), -3); return 'They notice.'; } },
    ],
  },
  poet: {
    id: 'poet', image: '🎭', title: () => 'A Poet Seeks a Patron',
    // a house keeps one poet at a time (for about ten years)
    weight: (s) => ((s.flags.poetUntil ?? -1e9) > absMonth(s) ? 0 : rankOf(s, player(s)) >= 2 ? 1.5 : 0.4), cooldown: 36, once: false,
    text: (s) => `A young poet from ${['Cisalpine Gaul', 'Spain', 'Campania', 'Umbria', 'Africa'][(s.flags.seq_poet ?? 0) % 5]} — clever, rude and penniless — offers to write verses in your honour, in return for patronage.`,
    options: [
      { label: 'Become his patron.', hint: () => '−2,000 denarii; dignitas +6, popularity +2', effect: (s) => { s.flags.poetUntil = absMonth(s) + 120; return fx.join(fx.money(s, -2000), fx.dignitas(s, 6), fx.popularity(s, 2)); } },
      { label: 'Send him away.', hint: () => 'Nothing', effect: () => 'Later you hear he has written a scurrilous epigram about you.' },
    ],
  },
  bribe_offer: {
    id: 'bribe_offer', image: '💰', title: () => 'A Purse for Your Vote',
    weight: (s) => (player(s).senator && s.senate.motion ? 2 : 0), cooldown: 36,
    text: (s, c) => VOTE_PRICE[(Number(c.v) || 0) % VOTE_PRICE.length](s.senate.motion?.title ?? 'the motion'),
    options: [
      { label: 'Take the money and do as asked.', hint: () => '+8,000 denarii; stress +4; the motion loses 3% support in every faction, and you must vote against it', effect: (s) => { const m = s.senate.motion; if (m) for (const f of ['optimates', 'moderates', 'populares'] as const) m.support[f] = clamp(m.support[f] - 0.03, 0, 1); s.flags.mustVoteAgainst = 1; return fx.join(fx.money(s, 8000), fx.stress(s, 4)); } },
      { label: 'Refuse indignantly.', hint: (s) => `Dignitas +2${player(s).traits.includes('honest') ? '; stress −3 (honest)' : ''}`, effect: (s) => fx.join(fx.dignitas(s, 2), player(s).traits.includes('honest') ? fx.stress(s, -3) : '') },
      { label: 'Take the money and vote as you please.', hint: (s) => `+8,000 denarii; ${odds(s, 'intrigue', 10)}: nobody can prove a thing; otherwise word gets out (influence −8, dignitas −4)`, effect: (s) => { fx.money(s, 8000); if (fx.roll(s, fx.checkChance(s, 'intrigue', 10))) return 'Nobody can prove a thing. +8,000 denarii'; return `Word gets out that you can't be trusted. +8,000 denarii, ${fx.join(fx.influence(s, -8), fx.dignitas(s, -4))}`; } },
    ],
  },
  mother_marriage: {
    id: 'mother_marriage', image: '👪', title: () => 'Your Mother Speaks',
    valid: (s) => !player(s).spouseId && !!(player(s).motherId && s.people[player(s).motherId!]?.alive),
    weight: (s) => { const pc = player(s); const m = pc.motherId ? s.people[pc.motherId] : undefined; return m?.alive && !pc.spouseId && !pc.childrenIds.length && age(s, pc) >= 22 && age(s, pc) < 36 && (s.flags[`motherNag_${s.playerId}`] ?? 0) < 3 ? 3 : 0; }, cooldown: 18,
    text: (s) => (s.flags[`motherNag_${s.playerId}`] ?? 0) === 1 ? `Your mother has brought her sewing into your study, which she never does. "I met a woman at the baths," she says, "with a daughter. I say nothing. I only say that I met her." She sews. "I shall not be here for ever, you know, to ${houseHasMasks(s) ? 'dust the masks' : 'count the spoons'}."`
      : (s.flags[`motherNag_${s.playerId}`] ?? 0) >= 2 ? '"I have stopped asking," says your mother. "I told your aunt so. I said, he knows his own mind, and I have stopped asking." She waits. "Your aunt says that there is a very good girl in her street."'
      : `"You are past twenty and still unmarried. ${sonsOfFather(s)} Who will ${houseHasMasks(s) ? 'carry the masks of this house' : 'keep the name of this house'} when you are gone? Find a wife — a good family, a good dowry. I can give you three names before you have your sandals on."`,
    options: [
      { label: '"Yes, mother."', hint: () => 'Stress +3', effect: (s) => { s.flags[`motherNag_${s.playerId}`] = (s.flags[`motherNag_${s.playerId}`] ?? 0) + 1; return fx.stress(s, 3); } },
      { label: '"I am married to the Republic."', labelFn: (s) => (!imperialNames(s) ? '"I am married to the Republic."' : '"I am married to my work."'), hint: () => 'Stress +6', effect: (s) => { s.flags[`motherNag_${s.playerId}`] = (s.flags[`motherNag_${s.playerId}`] ?? 0) + 1; return fx.stress(s, 6); } },
    ],
  },
  drink: {
    id: 'drink', image: '🍷', title: () => 'The Comfort of Wine',
    weight: (s) => (s.player.stress > 65 && !player(s).traits.includes('drunkard') ? 3 : 0), cooldown: 12,
    text: () => 'The pressure is unbearable. Every evening you find yourself reaching for the wine jug a little earlier.',
    options: [
      { label: 'Drink. It helps.', hint: () => 'Stress −25; 50%: you become a drunkard (trait)', effect: (s) => fx.join(fx.stress(s, -25), chance(s, 0.5) ? fx.addTrait(s, 'drunkard') : '') },
      { label: 'Master yourself.', hint: (s) => `${odds(s, 'learning', 7)}: stress −5; otherwise you drink anyway (stress −15, and 30%: you become a drunkard)`, effect: (s) => fx.roll(s, fx.checkChance(s, 'learning', 7)) ? `Discipline wins. ${fx.stress(s, -5)}` : `You fail, and drink anyway. ${fx.join(fx.stress(s, -15), chance(s, 0.3) ? fx.addTrait(s, 'drunkard') : '')}` },
    ],
  },
  melancholy: {
    id: 'melancholy', image: '🌑', title: () => 'Black Bile',
    weight: (s) => (s.player.stress > 80 ? 4 : 0), cooldown: 12,
    text: () => 'You wake each morning exhausted and stare at the ceiling. The physicians speak of an excess of black bile.',
    options: [
      { label: 'Withdraw from public life for a while.', hint: () => 'Stress −40; you lose next month’s actions', effect: (s) => { s.flags.lostActions = 3; return fx.join(fx.stress(s, -40)); } },
      { label: 'Push on.', hint: () => 'Health −8; 60%: you fall into melancholy (depressed trait)', effect: (s) => fx.join(chance(s, 0.6) ? fx.addTrait(s, 'depressed') : '', fx.health(s, -8)) },
    ],
  },
  veterans: {
    id: 'veterans', image: '🛡', title: () => 'The Old Soldiers',
    weight: (s) => (s.player.inRome ? 1.2 : 0), cooldown: 60,
    ctx: (s) => openCtx(s, 'veterans', VETERANS_OPEN),
    text: (s, c) => openingText(VETERANS_OPEN, s, c),
    options: [
      { label: 'Pledge to fight for land for veterans.', hint: () => 'Populares +4, popularity +4; Optimates −2', effect: (s) => { s.flags.veteransLast = 1; return fx.join(fx.standing(s, 'populares', 4), fx.popularity(s, 4), fx.standing(s, 'optimates', -2)); } },
      { label: 'Give them money from your purse.', hint: () => '−1,500 denarii; popularity +3, clients +6', effect: (s) => { s.flags.veteransLast = 2; return fx.join(fx.money(s, -1500), fx.popularity(s, 3), fx.clients(s, 6)); } },
      { label: '"Such is fortune." Walk on.', hint: () => 'Popularity −2', effect: (s) => { s.flags.veteransLast = 3; return fx.popularity(s, -2); } },
    ],
  },
  friend_loan: {
    id: 'friend_loan', image: '🪙', title: (s, c) => `${shortName(s.people[String(c.pid)])} Needs a Loan`,
    weight: (s) => (s.player.money > 30000 ? 1.5 : 0), cooldown: 16,
    text: (s, c) => `${shortName(s.people[String(c.pid)])}, a senator of your acquaintance, is drowning in debt after an expensive campaign. He asks for 20,000 denarii "for a few months".`,
    options: [
      { label: 'Lend the money.', hint: () => '−20,000; 85% he repays 23,000 within six to eighteen months (if he lives); his opinion +30', effect: (s, c) => { const lent = fx.money(s, -20000); const p = s.people[String(c.pid)]; addOpinion(p, 30); addRelation(s, p.familyId, 10); s.flags[`loan_${p.id}`] = absMonth(s) + randInt(s, 6, 18); return `${shortName(p)} is deeply grateful (${lent}, +30 opinion).`; } },
      { label: 'Refuse.', hint: () => 'His opinion −10', effect: (s, c) => { addOpinion(s.people[String(c.pid)], -10); return 'He leaves stiffly.'; } },
    ],
  },
  rhodes: {
    id: 'rhodes', image: '🏛', title: () => 'The Schools of Rhodes',
    weight: (s) => { const a = age(s, player(s)); return a >= 18 && a <= 32 && s.player.inRome && !s.player.diplomas?.includes('rhodes') && !player(s).senator && s.year >= COURSES.rhodes.from! && s.year <= 100 ? 1.5 : 0; }, once: true, // its masters of speaking are those of the late Republic and the first emperors (data/schools.ts)
    text: () => 'The greatest teachers of rhetoric live on Rhodes. A season there would transform your oratory — but it will cost money and time away from Rome.',
    options: [
      { label: 'Sail for Rhodes.', hint: () => '−5,000 denarii, no actions next month; +2 to +3 Oratory, +1 Learning, stress −15', blocked: (s) => (s.player.money < 5000 ? 'Not enough money' : null), effect: (s) => { s.flags.lostActions = 3; return fx.join(fx.money(s, -5000), 'You will be at sea all next month', fx.improve(s, 'oratory', randInt(s, 2, 3)), fx.improve(s, 'learning'), fx.stress(s, -15)); } },
      { label: 'Rome is the only school I need.', hint: () => 'Nothing', effect: () => '' },
    ],
  },
  chariot_races: {
    id: 'chariot_races', image: '🏇', title: () => 'Day at the Circus',
    weight: (s) => (!s.plays && s.player.inRome && circusGames(s) ? 5 : 0), cooldown: 8,
    text: (s) => `The whole city is at the Circus Maximus for the ${circusGames(s) ?? 'games'}. ${colours(s)[2]} Your companions urge you to wager.`,
    options: [
      { label: 'Bet 1,000.', hint: () => '48%: +1,000 denarii; otherwise −1,000 denarii', labelFn: (s) => `Bet 1,000 denarii on the ${colours(s)[0]}.`, effect: (s) => { const who = `the ${colours(s)[0]}`; startRace(s, { ...fourTeams(s, who), who, p: 0.48, stake: 1000, gain: 1000 }); return 'The man with the tablets has your name down before you have finished saying it. The trumpet goes'; } },
      { label: 'Cheer with the crowd and be seen.', hint: () => 'Popularity +2; stress −5', effect: (s) => fx.join(fx.popularity(s, 2), fx.stress(s, -5)) },
    ],
  },
  rival_smear: {
    id: 'rival_smear', image: '🐍', title: (s, c) => `Slander from the ${gentes(s.families[String(c.fam)]?.nomen ?? '')}`,
    weight: (s) => (Object.values(s.families).some((f) => f.relation < -30) ? 2 : 0), cooldown: 60,
    text: (s, c) => WALLS[(Number(c.v) || 0) % WALLS.length](gentes(s.families[String(c.fam)].nomen)),
    options: [
      { label: 'Answer with wit from the Rostra.', hint: (s) => `${odds(s, 'oratory', 9)}: your retort sticks (popularity +4, dignitas +2); otherwise you draw more attention to it (popularity −5)`, effect: (s) => (fx.roll(s, fx.checkChance(s, 'oratory', 9)) ? `You read out the best verse from the Rostra yourself, and correct the grammar, and add two lines. The two lines are about them. By evening they are on every wall that yours were on. ${fx.join(fx.popularity(s, 4), fx.dignitas(s, 2))}` : `You tell them that it is a disgrace. "What does it say, then?" they shout. They would like you to read it to them. You find that you cannot leave until somebody has. ${fx.popularity(s, -5)}`) },
      { label: 'Respond in kind with your own graffiti.', hint: (s) => `Their house −10; ${odds(s, 'intrigue', 8)}: the city laughs at them (popularity +2); otherwise your scribblers are caught (dignitas −4, popularity −3)`, effect: (s, c) => { addRelation(s, String(c.fam), -10); return fx.roll(s, fx.checkChance(s, 'intrigue', 8)) ? `Your man has a better hand than theirs, and a gift for ears. In two days there is not a boy in Rome who cannot draw the head of their house with a turnip. ${fx.popularity(s, 2)}` : `The watchman catches your man on a ladder with the brush in his hand, and he gives your name before he is asked for it. ${fx.join(fx.dignitas(s, -4), fx.popularity(s, -3))}`; } },
      { label: 'Ignore it, as a Roman should.', hint: () => 'Popularity −3; stress +4', effect: (s) => fx.join(fx.popularity(s, -3), fx.stress(s, 4)) },
    ],
  },
  treasure: {
    id: 'treasure', image: '🏺', title: () => 'Buried Treasure',
    weight: (s) => (hasProp(s, 'farm') ? 0.4 : 0), once: true,
    text: (s) => `A tenant ploughing your farm strikes a buried jar full of old silver coins, hidden, perhaps, ${s.year <= -201 ? 'when Pyrrhus was in Italy' : s.year < 70 ? 'during Hannibal’s war' : 'in one of the civil wars'} by a man who did not live to dig it up.`,
    options: [
      { label: 'Keep it all.', hint: () => '+6,000 denarii', effect: (s) => fx.money(s, 6000) },
      { label: 'Dedicate a tenth to the gods.', labelFn: (s) => (isChristian(s) || ritesBanned(s) ? 'Give a tenth to the poor.' : 'Dedicate a tenth to the gods.'), hint: (s) => `+5,400 denarii; popularity +2${player(s).traits.includes('pious') ? '; stress −8 (pious)' : ''}`, effect: (s) => fx.join(fx.money(s, 5400), fx.popularity(s, 2), player(s).traits.includes('pious') ? fx.stress(s, -8) : '') },
    ],
  },
  slave_unrest: {
    id: 'slave_unrest', image: '⛓', title: () => 'Restless Slaves',
    weight: (s) => (hasProp(s, 'latifundium') && s.world.slaveUnrest > 40 ? 3 : 0), cooldown: 12,
    // five ways the news comes, so a long life on a great estate does not hear the same letter every year (the fire-
    // breathing Syrian prophet is Eunus of the first slave war in Sicily, and the armed herdsmen turned robbers its
    // beginning: Diodorus 34/35.2.5–7, 2.27–31)
    text: (s) => vary(s, SLAVE_UNREST, 13),
    options: [
      { label: 'Crack down hard.', hint: () => 'Slave unrest +2; 25%: a revolt (your latifundium condition −40)', effect: (s) => { s.world.slaveUnrest = clamp(s.world.slaveUnrest + 2, 0, 100); return chance(s, 0.25) ? (() => { const farm = s.player.properties.find((p) => p.type === 'latifundium'); if (farm) farm.condition = Math.max(0, farm.condition - 40); return 'The crackdown sparks a revolt, and buildings burn before it is crushed. Slave unrest +2, your latifundium\'s condition −40'; })() : 'Order is restored by the whip. Slave unrest +2'; } },
      { label: 'Improve their rations and promise manumission for the loyal.', hint: () => '−3,000 denarii; Populares +1', effect: (s) => fx.join('The two who ran come back down from the hills within the week', fx.money(s, -3000), fx.standing(s, 'populares', 1)) },
    ],
  },
  // Rome's own pestilence (ROME_ONLY); a man serving abroad meets plague_abroad instead
  plague: {
    id: 'plague', image: '☠', title: () => 'Pestilence',
    // a known pestilence year, or late summer's fevers, or a hungry city
    weight: (s) => (pestilenceOf(s, 'italia') ? 1 : (s.month >= 7 && s.month <= 9 ? 0.35 : 0.08) + (s.world.grain < 35 ? 0.6 : 0)), cooldown: 84,
    valid: (s) => s.player.inRome && !player(s).exiled,
    ctx: (s) => openCtx(s, 'plague', PLAGUE_OPEN),
    text: (s, c) => openingText(PLAGUE_OPEN, s, c),
    options: [
      { label: 'Flee to the countryside with the household.', hint: () => 'One action fewer next month; popularity −3; stress −3', effect: (s) => { s.flags.lostActions = 1; return fx.join(fx.popularity(s, -3), fx.stress(s, -3)); } },
      { label: 'Stay and help organise relief.', hidden: (s) => isWard(s), blocked: (s) => (isWard(s) ? 'Your guardian has already told them to pack.' : null), hint: () => 'Popularity +7, dignitas +3; 35%: you catch it (health −30)', effect: (s) => fx.join(fx.popularity(s, 7), fx.dignitas(s, 3), chance(s, 0.35) ? fx.health(s, -30) : '') },
    ],
  },
  // The pestilence where a man serving abroad is: the camp of an army in the field, the province he governs, or the
  // staff or post he holds under another. The great ones have their own words: the plague that came out of the East
  // with the army of Lucius Verus in AD 165 and went round the empire until 189 (HA Verus 8; Dio 72.14), the plague
  // of Cyprian from AD 249 (De mortalitate 14), which came back with the Gothic war of 269-270 (Zosimus 1.46), and
  // the autumn of 212 BC in the marshes before Syracuse (Livy 25.26).
  plague_abroad: {
    id: 'plague_abroad', image: '☠', title: (s, c) => { const k = pestilenceOf(s, String(c.prov)); return k === 'antonine' ? 'The Pestilence from the East' : k === 'cyprian' ? 'The Great Pestilence' : c.role === 'army' ? 'Pestilence in the Camp' : 'Pestilence in the Province'; },
    weight: (s) => { const st = plagueStation(s); return !st ? 0 : pestilenceOf(s, st.prov) ? 3 : 0.3; }, cooldown: 60,
    ctx: (s) => { const st = plagueStation(s); return st ? openCtx(s, 'plagueAbroad', PLAGUE_ABROAD_OPEN, { prov: st.prov, role: st.role, n: s.flags.plagueAbroadN ?? 0 }) : undefined; },
    // gone if he came home, or changed posts, while it waited
    valid: (s, c) => { const st = plagueStation(s); return !!st && st.prov === c.prov && st.role === c.role; },
    text: (s, c) => plagueText(s, c),
    options: [
      { label: 'March the legions to clean, high ground.', labelFn: (s, c) => (pestilenceOf(s, String(c.prov)) === 'syracuse' ? 'Take the men off the marsh, into the houses of the captured quarter.' : 'March the legions to clean, high ground.'),
        hidden: (s, c) => plagueRole(s, c) !== 'army', blocked: (s, c) => (plagueRole(s, c) !== 'army' ? 'You have no army in the field.' : null),
        hint: (s, c) => plagueHint(s, c, 'march'), effect: (s, c) => plagueDo(s, c, 'march', pestilenceOf(s, String(c.prov)) === 'syracuse' ? 'The cohorts leave the river flats for the stone houses of the quarter you hold, out of the fog and the sun.' : 'You break camp and march the legions up out of the river flats to a dry ridge in the wind, leaving the old lines and their dead behind.') },
      { label: 'Isolate the sick in their own lines, and burn the dead.',
        hidden: (s, c) => plagueRole(s, c) !== 'army', blocked: (s, c) => (plagueRole(s, c) !== 'army' ? 'You have no army in the field.' : null),
        hint: (s, c) => plagueHint(s, c, 'isolate'), effect: (s, c) => plagueDo(s, c, 'isolate', 'The sick are carried to a camp of their own downwind; the dead are burned in the ditch each evening. The men hate leaving their tentmates to die among strangers, but the sickness slows.') },
      { label: 'Pay the cities\' public physicians to stay at their posts.',
        hidden: (s, c) => plagueRole(s, c) !== 'governor', blocked: (s, c) => (plagueRole(s, c) !== 'governor' ? 'You do not govern the province.' : s.player.money < PLAGUE_PHYSICIANS ? `You need ${PLAGUE_PHYSICIANS.toLocaleString()} denarii.` : null),
        hint: (s, c) => plagueHint(s, c, 'physicians'), effect: (s, c) => plagueDo(s, c, 'physicians', 'The public doctors, who were packing to follow the rich to the hills, stay at the governor\'s pay; you go round the sick-houses with them, so the cities can see you do.') },
      { label: 'Have the dead burned outside the walls, and the sick kept apart.',
        hidden: (s, c) => plagueRole(s, c) !== 'governor', blocked: (s, c) => (plagueRole(s, c) !== 'governor' ? 'You do not govern the province.' : null),
        hint: (s, c) => plagueHint(s, c, 'burials'), effect: (s, c) => plagueDo(s, c, 'burials', 'Your soldiers carry the dead out to pyres beyond the walls and shut the sick in their houses. Families fight them in the streets for their dead, but the sickness slows.') },
      { label: 'Go among the sick yourself.',
        hidden: (s, c) => plagueRole(s, c) !== 'officer', blocked: (s, c) => (plagueRole(s, c) !== 'officer' ? 'You have men of your own to answer for.' : null),
        hint: (s, c) => plagueHint(s, c, 'tend'), effect: (s, c) => plagueDo(s, c, 'tend', 'You sit with the sick in the hospital tents, write their last letters home, and see the dead decently burned. The men notice who came.') },
      { label: 'Sacrifice to Apollo the Healer.', labelFn: (s, c) => { const k = pestilenceOf(s, String(c.prov)); return k === 'antonine' ? `Write the oracle's verse over the ${c.role === 'army' ? 'camp gate' : 'gates'}: "Phoebus the unshorn keeps off the cloud of plague."` : k === 'cyprian' ? 'Sacrifice to Apollo Salutaris, Apollo the Saviour, whose name is on the new coins.' : 'Sacrifice to Apollo the Healer.'; },
        blocked: (s) => (isChristian(s) ? 'A Christian does not sacrifice.' : ritesBanned(s) ? ritesShut(s) : s.player.money < PLAGUE_SACRIFICE ? `You need ${PLAGUE_SACRIFICE.toLocaleString()} denarii.` : null),
        hint: (s, c) => plagueHint(s, c, 'apollo'), effect: (s, c) => plagueDo(s, c, 'apollo', 'The victims are led to the altar with gilded horns, and the smoke goes up straight. The sick go on dying, but no one can say the gods were not asked.') },
      { label: 'Keep to your quarters until it passes.',
        hint: (s, c) => plagueHint(s, c, 'quarters'), effect: (s, c) => plagueDo(s, c, 'quarters', 'You shut yourself in with sulphur burning in every room and see no one who has not been seen in daylight. Outside, it runs its course.') },
    ],
  },
  son_debts: {
    id: 'son_debts', image: '🎲', title: (s, c) => `${whoseName(shortName(s.people[String(c.pid)]))} Debts${Number(c.n) >= 1 ? ', Again' : ''}`,
    weight: (s) => (debtorSons(s).length ? 1.5 : 0), cooldown: 36,
    // which son, what for (never one of the last two follies), and how much: the sum grows by half each time he does it again
    ctx: (s) => {
      const sons = debtorSons(s);
      if (!sons.length) return undefined;
      const p = pick(s, sons);
      const n = s.flags[`sonDebtN_${p.id}`] ?? 0;
      s.flags[`sonDebtN_${p.id}`] = n + 1;
      const recent = [s.flags.sonDebtK_1, s.flags.sonDebtK_2];
      const fits = SON_DEBTS.map((d, i) => (!d.ok || d.ok(s, p) ? i : -1)).filter((i) => i >= 0);
      const fresh = fits.filter((i) => !recent.includes(i));
      const k = pick(s, fresh.length ? fresh : fits);
      if (s.flags.sonDebtK_1 !== undefined) s.flags.sonDebtK_2 = s.flags.sonDebtK_1;
      s.flags.sonDebtK_1 = k;
      return { pid: p.id, k, n, sum: Math.round((SON_DEBTS[k].base * (1 + n / 2)) / 100) * 100 };
    },
    valid: (s, c) => !!s.people[String(c.pid)]?.alive,
    text: (s, c) => {
      const name = shortName(s.people[String(c.pid)]);
      const n = Number(c.n) || 0;
      const what = sonDebt(c).text(s, sonDebtSum(c).toLocaleString(), s.people[String(c.pid)]);
      const nth = ['third', 'fourth', 'fifth', 'sixth', 'seventh'][n - 2];
      return n >= 2 ? `${nth ? `For the ${nth} time` : 'Yet again'}, your son ${name} needs money. This time it is ${what}. Each time the sum is larger, and each time he swears it is the last.`
        : n === 1 ? `Your son ${name} has done it again: ${what}. He swore, the last time, that it would never happen again.`
        : `Your son ${name} has run up debts: ${what}.`;
    },
    options: [
      { label: 'Pay, and give him a lecture.', hint: (_s, c) => `−${sonDebtSum(c).toLocaleString()} denarii`, blocked: (s, c) => (s.player.money < sonDebtSum(c) ? `You don't have ${sonDebtSum(c).toLocaleString()} denarii.` : null), effect: (s, c) => fx.money(s, -sonDebtSum(c)) },
      { label: 'Refuse. Let him learn.', hint: () => 'His creditors beat him (his health −20); his opinion −20', effect: (s, c) => { const p = s.people[String(c.pid)]; p.health = clamp(p.health - 20, 1, 100); addOpinion(p, -20); return `He is beaten by his creditors. He blames you.`; } },
      { label: 'Pay, and declare in the Forum that you will never pay his debts again.', hint: (_s, c) => `−${sonDebtSum(c).toLocaleString()} denarii; dignitas −2; his opinion −10; no lender will trust him again`, blocked: (s, c) => (s.player.money < sonDebtSum(c) ? `You don't have ${sonDebtSum(c).toLocaleString()} denarii.` : null),
        effect: (s, c) => { const p = s.people[String(c.pid)]; s.flags[`sonDebtBarred_${p.id}`] = 1; addOpinion(p, -10); return fx.join('The bankers of the Forum take note: no one will lend to him now on your name', fx.money(s, -sonDebtSum(c)), fx.dignitas(s, -2), 'his opinion −10'); } },
    ],
  },
  assassination_plot: {
    id: 'assassination_plot', image: '🗡', title: () => 'A Plot Against You',
    weight: (s) => (rankOf(s, player(s)) >= 4 && s.world.stability < 40 ? 2 : 0), cooldown: 36,
    ctx: (s) => openCtx(s, 'assassination', ASSASSIN_OPEN),
    text: (s, c) => openingText(ASSASSIN_OPEN, s, c),
    options: [
      { label: 'Surround yourself with armed clients.', hint: () => '−4,000 denarii', effect: (s) => fx.join(fx.money(s, -4000), fx.standing(s, 'optimates', -2), 'The attack never comes.') },
      { label: 'Uncover the conspirators.', hint: (s) => `${odds(s, 'intrigue', 12)}: you expose the plot in the Senate (dignitas +12, popularity +6); otherwise the assassins strike (health −45, stress +20)`, effect: (s) => fx.roll(s, fx.checkChance(s, 'intrigue', 12)) ? `You expose the plot in the Senate. ${fx.join(fx.dignitas(s, 12), fx.popularity(s, 6))}` : `The assassins strike. ${fx.join(fx.health(s, -45), fx.stress(s, 20))}` },
    ],
  },
  vestal_scandal: {
    id: 'vestal_scandal', image: '🔥', title: () => 'Scandal of the Vestals',
    weight: (s) => (player(s).senator && s.year < 382 && !Object.values(s.people).some((p) => p.alive && p.familyId === s.playerFamilyId && p.vestal !== undefined) ? 0.6 : 0), cooldown: 60,
    text: () => 'Three Vestal Virgins are accused of unchastity. The city is in religious panic. The pontiffs want them buried alive; the accused have powerful relatives.',
    options: [
      { label: 'Demand the full rigour of the law.', hint: (s) => `Optimates +4; dignitas ${player(s).traits.includes('pious') ? '+4 (pious)' : '+1'}`, effect: (s) => fx.join(fx.standing(s, 'optimates', 4), player(s).traits.includes('pious') ? fx.dignitas(s, 4) : fx.dignitas(s, 1)) },
      { label: 'Call it a political witch-hunt.', hint: () => 'Populares +3, Optimates −3', effect: (s) => fx.join(fx.standing(s, 'populares', 3), fx.standing(s, 'optimates', -3)) },
      { label: 'Say nothing.', hint: () => 'Nothing', effect: () => 'Wise, perhaps.' },
    ],
  },
  heir_comes_of_age: {
    id: 'heir_comes_of_age', image: '🎓', title: (s, c) => `${shortName(s.people[String(c.pid)])} Comes of Age`,
    text: (s, c) => `Your son ${fullName(s.people[String(c.pid)])} puts on the toga virilis. He is a man of Rome now, with ${Object.entries(s.people[String(c.pid)].stats).sort((a, b) => b[1] - a[1])[0][0]} his strongest talent. What path will you set him on?`,
    options: [
      { label: 'Send him to serve with the legions.', hint: (s, c) => `His martial +2${s.people[String(c.pid)]?.traits.includes('veteran') ? '' : '; 50%: he comes back a veteran (trait)'}`, effect: (s, c) => { const p = s.people[String(c.pid)]; p.stats.martial += 2; if (!p.traits.includes('veteran') && chance(s, 0.5)) p.traits.push('veteran'); return 'He leaves for Spain with a cohort.'; } },
      { label: 'Apprentice him to a great orator.', hint: () => 'His oratory +2', effect: (s, c) => { const p = s.people[String(c.pid)]; p.stats.oratory += 2; return 'He follows a famous advocate through the courts.'; } },
      { label: 'Teach him to run the estates.', hint: () => 'His stewardship +2', effect: (s, c) => { const p = s.people[String(c.pid)]; p.stats.stewardship += 2; return 'He learns to read a ledger.'; } },
    ],
  },
  exile_ends: {
    // a man who only withdrew to his estates (engine/arcs.ts withdraw) was never condemned: he simply comes home
    id: 'exile_ends', image: '🏛', title: (s) => (s.flags.withdrawn ? 'Back to Rome' : 'Recalled from Exile'),
    text: (s) => (s.flags.withdrawn && withItalia(s) ? 'The war is over. Italia is a name on some silver coins, and everybody who fought for her is to be a citizen of the city he fought. You come down the road into Rome with a bundle on a stick, among a great many others from your part of the country, and nobody at the gate asks what you did.' : s.flags.withdrawn ? 'The storm has passed. You come back into the city by the gate you left it by, and your own doorkeeper looks at you twice before he opens; your enemies say you hid, your friends that you were wise.' : imperialNames(s) ? 'Caesar has pardoned you. A letter under the imperial seal grants you his indulgence: you may come home. Friends meet you on the Appian Way, and some who were never your friends.' : 'A friendly tribune has carried a law recalling you from exile. The whole of Italy seems to turn out to greet you on the Appian Way.'),
    options: [{ label: 'Return to Rome.', effect: (s) => { const pc = player(s), camp = withItalia(s); pc.exiled = false; s.player.inRome = true; delete s.flags.exileUntil; const quiet = !!s.flags.withdrawn; delete s.flags.withdrawn; return quiet ? fx.join(camp ? 'You find a room, and a great many people on the stairs who talk as you do' : 'You sleep in your own bed. By the next evening it is as if you had been away a week', fx.stress(s, -8)) : fx.join(fx.popularity(s, 8), fx.stress(s, -15)); } }],
  },
  exile_letters: {
    id: 'exile_letters', image: '✉', title: () => 'Letters from Rome',
    weight: (s) => (player(s).exiled && !withItalia(s) && !inExileCamp(s) ? 3 : 0), cooldown: 8,
    text: (s) => `A ship from Ostia brings a bundle of letters: who was elected, who was prosecuted, who dines with whom. ${s.flags.exileUntil !== undefined ? `Your exile has ${Math.max(0, s.flags.exileUntil - s.year)} year${s.flags.exileUntil - s.year === 1 ? '' : 's'} left to run.` : ''} Rome goes on without you.`,
    options: [
      { label: 'Write back to every friend you have.', hint: () => 'Influence +3, stress −4', effect: (s) => fx.join(fx.influence(s, 3), fx.stress(s, -4)) },
      {
        label: 'Beg a friendly tribune to move your recall.',
        // under the emperors there is no recall by the people's vote: only Caesar's pardon (indulgentia)
        labelFn: (s) => (imperialNames(s) ? 'Petition Caesar for his pardon.' : 'Beg a friendly tribune to move your recall.'),
        hint: (s) => `Costs 15 influence · ${Math.round(recallChance(s) * 100)}% chance your exile is cut by a year; otherwise stress +5`,
        blocked: (s) => (s.player.influence < 15 ? 'You need 15 influence.' : s.flags.exileUntil === undefined ? 'Your exile has no term to shorten.' : null),
        effect: (s) => {
          s.player.influence -= 15;
          if (rand(s) < recallChance(s)) { s.flags.exileUntil = (s.flags.exileUntil ?? s.year) - 1; return fx.join(imperialNames(s) ? 'Caesar\'s answer comes by the imperial post: a year off your exile, by his indulgence' : 'The bill passes the Plebeian Council: a year off your exile', 'Influence −15'); }
          return fx.join(imperialNames(s) ? 'Your petition lies unanswered on Caesar\'s desk' : 'Your enemies talk the bill out', 'Influence −15', fx.stress(s, 5));
        },
      },
      { label: 'Read the philosophers, as exiles do.', hint: () => '+1 Learning (or the chance of it), stress −6', effect: (s) => fx.join(fx.improve(s, 'learning'), fx.stress(s, -6)) },
    ],
  },
  loan_repaid: {
    id: 'loan_repaid', image: '🪙', title: () => 'A Debt Repaid',
    text: (s, c) => `${shortName(s.people[String(c.pid)])} repays the 20,000 denarii he borrowed — with interest.`,
    options: [{ label: 'Excellent.', effect: (s) => fx.money(s, 23000) }],
  },
  equestrian_status: {
    id: 'equestrian_status', image: '🐎', title: () => 'Enrolled Among the Knights', valid: (s) => !player(s).senator,
    // before Gaius Gracchus the courts were the senators'; under the emperors a consul's son already wears the broad stripe
    text: (s) => {
      const f = s.people[player(s).fatherId ?? ''];
      const broad = s.year >= -27 && !!f && (f.senator || f.offices.some((o) => o.office !== 'princeps'));
      const jury = s.year >= -122 && inUse('jury', s.year) && !(s.year >= -81 && s.year < -70);
      const how = s.year >= -27 ? 'Your fortune exceeds 100,000 denarii, the knights\' census, and the emperor\'s list has your name.' : 'The census confirms your fortune exceeds 100,000 denarii.';
      return `${how} You are enrolled in the equestrian order: you may wear ${broad ? 'the gold ring, with the broad stripe you already have as a senator\'s son' : s.year < -133 ? 'the gold ring' : 'the narrow purple stripe and the gold ring'}${jury ? ', and you are eligible to sit on juries' : ''}.${!isFreedSon(s) ? '' : s.year >= 23 ? ' By the rule of the time a man should have a freeborn father and grandfather to wear it. The clerk reads your father\'s name, and what stands after it, and then he looks at the sum, and writes.' : ' Your father had the money too, and could never be written down here.'}`;
    },
    options: [{ label: 'Wear the gold ring with pride.', effect: (s) => { s.flags.equestrian = 1; return fx.dignitas(s, 5); } }],
  },
  senate_enrolled: {
    id: 'senate_enrolled', image: '🏛', title: () => 'Senator of Rome',
    text: (s) => ((s.year >= -81 && player(s).currentOffice !== 'quaestor' ? 'The clerk has had your name on his list since your quaestorship, and you have been away. Today for the first time you take your seat in the Curia' : s.year < -81 ? 'As a former quaestor you can expect the censors to enrol you in the Senate at the next review. In the meantime you may already attend and speak' : `As quaestor you take your seat in the Curia among the ${s.year < -45 ? 'six hundred' : 'senators'}`) + '. You are a senator now — the broad purple stripe on your tunic, a voice in the counsels of the Republic. Every month you may now attend the Senate, speak in debate and cast your vote.').replace(...seatWords(s)),
    options: [{ label: 'Take your seat.', effect: (s) => fx.dignitas(s, 5) }],
  },
  consul_year: {
    id: 'consul_year', image: '🦅', title: () => 'Consul of Rome',
    text: (s) => `The year will be known as the year of your consulship. Twelve lictors bearing the fasces walk before you. You preside over the Senate: each month you may set its agenda with "Propose a Law". Next year you will govern a great province.\n\n${playerHouseHadConsul(s) ? 'Your consular mask will hang in the atrium beside those of your ancestors.' : 'No man of your house has been consul before you: your house is now forever noble.'}`,
    options: [{ label: 'Take the auspices on the Capitol.', effect: (s) => { if (!s.player.achievements.includes('consul')) s.player.achievements.push('consul'); s.families[s.playerFamilyId].prestige += 10; return fx.join(fx.popularity(s, 5), fx.stress(s, 5)); } }],
  },
};

/** Things that happen to a man in the city: not to one serving abroad (Round 43; the list is in homeScenes.ts). Rome's
 *  pestilence too: abroad it is plague_abroad. */
export const ROME_ONLY = HOME_SCENES;

// ————— the pestilence abroad (plague_abroad) —————
type PlagueRole = 'army' | 'governor' | 'officer';
/** health lost by a man who takes the pestilence himself */
export const PLAGUE_HEALTH = 25;
const PLAGUE_PHYSICIANS = 3000;
const PLAGUE_SACRIFICE = 1000;
/** Where a man serving abroad is, and as what: in command of an army in the field, governing a province, or on the
 *  staff or in the post of another. Nothing for a man in Rome, an exile, or a soldier in the ranks (whose camp has
 *  its own fevers, soldier.ts camp_fever). */
export function plagueStation(s: GameState): { prov: string; role: PlagueRole } | undefined {
  const p = s.player;
  if (p.inRome || p.soldier || player(s).exiled) return undefined;
  if (p.command) return { prov: p.command.province, role: p.command.war && p.command.legions > 0 ? 'army' : 'governor' };
  if (p.staffPost) return { prov: p.staffPost.province, role: 'officer' };
  if (p.post?.province) return { prov: p.post.province, role: p.post.id === 'praef_aegypti' ? 'governor' : 'officer' };
  return undefined;
}
const plagueRole = (s: GameState, c: Ctx): PlagueRole => (c.role as PlagueRole | undefined) ?? plagueStation(s)?.role ?? 'officer';
/** Verus' army at Antioch and on the Euphrates, where it began in AD 165; the Danube armies of the Gothic war of 269-270 */
const EAST_165 = new Set(['syria', 'cilicia']);
const GOTHIC_WAR = new Set(['pannonia', 'moesia', 'macedonia', 'dacia']);
/** The great pestilences, by year and province (an ordinary one otherwise). */
export function pestilenceOf(s: GameState, prov: string): 'antonine' | 'cyprian' | 'syracuse' | undefined {
  const y = s.year;
  if (y === -212 && prov === 'sicilia' && s.month >= 6) return 'syracuse';
  if ((y === 165 && EAST_165.has(prov)) || (y >= 166 && y <= 172) || (y >= 178 && y <= 180) || y === 189) return 'antonine';
  if ((y === 249 && prov === 'aegyptus') || (y >= 250 && y <= 262) || ((y === 269 || y === 270) && GOTHIC_WAR.has(prov))) return 'cyprian';
  return undefined;
}
/** The province as its year names it (Hispania Citerior is Tarraconensis from 27 BC: data/world.ts provinceNameIn) and
 *  the town its governor sits in (data/mapRegions.ts capitalIn). */
const plagueProv = (s: GameState, c: Ctx): string => (PROVINCES[String(c.prov)] ? provinceNameIn(String(c.prov), s.year) : 'the province');
const plagueSeat = (s: GameState, c: Ctx): string => capitalIn(String(c.prov), s.year)?.[0] ?? 'the governor\'s town';
/** An ordinary pestilence in a province, in more than one set of words (consultant review 37: 67 of 70 were the same).
 *  The dead were burned until the second century AD and buried after it: by Macrobius' day "there is no burning of the
 *  bodies of the dead" (Saturnalia 7.7.5). The vows go to Asclepius before Constantine and the sick to the churches
 *  after him, as Dionysius of Alexandria tells of the Christians in the plague of his day (Eusebius, Church History 7.22). */
const PLAGUE_ABROAD_OPEN: Opening[] = [
  { text: (s, c) => `A pestilence is going through ${plagueProv(s, c)}. The shops are shut, the courts do not sit, and the only traffic in the streets is the carts of the dead.` },
  { ok: (s) => s.year < 150, text: (s, c) => `A fever came into ${plagueSeat(s, c)} with the summer's travellers, and it has gone out along the roads to every town in ${plagueProv(s, c)}. The pyres outside the gates burn day and night, and the smoke hangs over the fields.` },
  { ok: (s) => s.year >= 150, text: (s, c) => `A fever came into ${plagueSeat(s, c)} with the summer's travellers, and it has gone out along the roads to every town in ${plagueProv(s, c)}. The gravediggers outside the gates cannot dig fast enough, and the dead wait for them in rows.` },
  { text: (s, c) => `Word comes in from the villages of ${plagueProv(s, c)}: whole households are down with a fever, and the harvest is rotting in the fields because no one is well enough to bring it in. In ${plagueSeat(s, c)} men are already afraid of the winter.` },
  { ok: (s) => s.year < 313, text: (s, c) => `Sickness in ${plagueProv(s, c)}. It took the children first and now it is taking the old; at ${plagueSeat(s, c)} the temples are full of men vowing a gift to Asclepius if they are spared, and charms hang on the doors of the sick.` },
  { ok: (s) => s.year >= 313, text: (s, c) => `Sickness in ${plagueProv(s, c)}. It took the children first and now it is taking the old; at ${plagueSeat(s, c)} the sick are carried into the churches to be prayed over, and the bishop's clergy go out to bury the dead whom no one else will touch.` },
  { text: (s, c) => `The physicians of ${plagueSeat(s, c)} have a name for it and no cure. A fever is going through ${plagueProv(s, c)}, and in the great houses the slaves are dying faster than their masters can buy more.` },
];
/** How it comes near a man on a staff or in a post, in turn (ctx.n: the times he has met it). */
const PLAGUE_NEAR = [
  'It is in your own quarters too: two of your slaves have begun to cough, and the clerks and soldiers under you watch to see what you will do.',
  'The man who brings your water did not come this morning, nor the man sent to look for him. Your clerks stand about in the yard and wait for you to say something.',
  'There are three empty stools in your office, and nobody will sit on them. The soldiers at the door have hung herbs round their necks, and look at you as if you might have a better idea.',
];
function plagueText(s: GameState, c: Ctx): string {
  const prov = String(c.prov);
  const name = plagueProv(s, c);
  const role = plagueRole(s, c);
  const kind = pestilenceOf(s, prov);
  const what = kind === 'antonine'
    ? `It came out of the East with the army of Lucius Verus${s.year >= 178 ? ', and now it has come back' : ''}: the story in the camps is that a soldier at Seleucia broke open a golden casket in the temple of Apollo and let it out. A fever, then black pustules over the whole body, then a cough of blood; in nine days the sick are dead or slowly mending.`
    : kind === 'cyprian'
      ? `The pestilence that rose in Ethiopia and Egypt ${s.year >= 269 ? 'has come back with the Gothic war, and the Goths are dying of it too' : `has reached ${name}`}. The bowels give way and the strength runs out with them, the throat burns, the eyes run red with blood, and in some it rots the feet away. The temple crowds say the Christians brought it by angering the gods; the bishops tell their people not to be afraid of dying.`
      : kind === 'syracuse'
        ? 'Autumn in the marshes below Syracuse. The heat and the foul air off the Anapus have brought pestilence into both camps: the Carthaginians on the low ground by the river are dying in thousands, and your own men have begun to sicken.'
        : role === 'army'
          ? 'Sickness has come into the camp. It began in the lines nearest the water, a fever and then the flux; now men die in the hospital tents faster than the burial parties can dig, and the rest look at the ground and mutter that it is cursed.'
          : openingText(PLAGUE_ABROAD_OPEN, s, c);
  const ask = role === 'army' ? s.year < -26 ? 'The senior tribune and the surgeons are waiting outside your tent for orders.' : 'The camp prefect and the surgeons are waiting outside your tent for orders.'
    : role === 'governor' ? 'The councils of the cities send to the governor\'s residence to ask what he will do.'
      : PLAGUE_NEAR[(Number(c.n) || 0) % PLAGUE_NEAR.length];
  return `${what}\n\n${ask}`;
}
interface PlagueDeed { money?: number; str?: number; supply?: number; loyal?: number; prosper?: number; unrest?: number; regard?: number; dignitas?: number; favour?: number; stress?: number; sick: number }
/** What each answer to a pestilence abroad does, by the post you hold: `str` is each legion's strength, `favour` the
 *  governor's opinion of a staff officer (or merit in an imperial post), `sick` your own chance of taking it. */
export const PLAGUE_DO: Record<string, Partial<Record<PlagueRole, PlagueDeed>>> = {
  march: { army: { str: -3, supply: -10, sick: 0.1 } },
  isolate: { army: { str: -4, loyal: -3, sick: 0.15 } },
  physicians: { governor: { money: -PLAGUE_PHYSICIANS, prosper: -2, regard: 6, sick: 0.15 } },
  burials: { governor: { prosper: -3, unrest: 5, sick: 0.1 } },
  tend: { officer: { dignitas: 4, favour: 6, sick: 0.3 } },
  apollo: { army: { money: -PLAGUE_SACRIFICE, loyal: 3, str: -8, sick: 0.15 }, governor: { money: -PLAGUE_SACRIFICE, regard: 3, prosper: -6, sick: 0.15 }, officer: { money: -PLAGUE_SACRIFICE, stress: -4, sick: 0.15 } },
  quarters: { army: { str: -8, loyal: -5, stress: 4, sick: 0.05 }, governor: { prosper: -6, regard: -5, stress: 4, sick: 0.05 }, officer: { stress: 4, sick: 0.05 } },
};
const favourWho = (s: GameState) => (s.player.staffPost ? 'the governor\'s opinion' : 'merit');
function plagueHint(s: GameState, c: Ctx, key: string): string {
  const d = PLAGUE_DO[key][plagueRole(s, c)];
  if (!d) return '';
  const parts: string[] = [];
  if (d.money) parts.push(`${d.money < 0 ? '−' : '+'}${Math.abs(d.money).toLocaleString()} denarii`);
  if (d.str) parts.push(`each legion's strength ${sgn(d.str)}`);
  if (d.supply && s.player.command?.campaign) parts.push(`supplies ${sgn(d.supply)}`);
  if (d.loyal) parts.push(`the soldiers' loyalty ${sgn(d.loyal)}`);
  if (d.prosper) parts.push(`the province's prosperity ${sgn(d.prosper)}`);
  if (d.unrest) parts.push(`its unrest ${sgn(d.unrest)}`);
  if (d.regard) parts.push(`its regard for your house ${sgn(d.regard)}`);
  if (d.dignitas) parts.push(`dignitas ${sgn(d.dignitas)}`);
  if (d.favour) parts.push(`${favourWho(s)} ${sgn(d.favour)}`);
  if (d.stress) parts.push(`stress ${sgn(d.stress)}`);
  parts.push(`${pct(d.sick)} ${key === 'quarters' ? 'it finds you anyway' : 'you take it yourself'} (health −${PLAGUE_HEALTH})`);
  const out = parts.join('; ');
  return out.charAt(0).toUpperCase() + out.slice(1);
}
function plagueDo(s: GameState, c: Ctx, key: string, line: string): string {
  s.flags.plagueAbroadN = (s.flags.plagueAbroadN ?? 0) + 1;
  const d = PLAGUE_DO[key][plagueRole(s, c)];
  if (!d) return '';
  const parts: string[] = [line];
  const cmd = s.player.command;
  const ps = provState(s, String(c.prov));
  if (d.money) parts.push(fx.money(s, d.money));
  if (d.str && cmd) { for (const l of ensureRoster(s, cmd)) l.strength = clamp(l.strength + d.str, 0, 100); parts.push(`Each legion's strength ${sgn(d.str)}`); }
  if (d.supply && cmd?.campaign) { cmd.campaign.supply = clamp(cmd.campaign.supply + d.supply, 0, 100); parts.push(`Supplies ${sgn(d.supply)}`); }
  if (d.loyal && cmd) { cmd.loyalty = clamp(cmd.loyalty + d.loyal, 0, 100); parts.push(`The soldiers' loyalty ${sgn(d.loyal)}`); }
  if (d.prosper) { ps.prosperity = clamp(ps.prosperity + d.prosper, 0, 100); parts.push(`The province's prosperity ${sgn(d.prosper)}`); }
  if (d.unrest) { ps.unrest = clamp(ps.unrest + d.unrest, 0, 100); parts.push(`Its unrest ${sgn(d.unrest)}`); }
  if (d.regard) { ps.rep = clamp(ps.rep + d.regard, -100, 100); parts.push(`Its regard for your house ${sgn(d.regard)}`); }
  if (d.dignitas) parts.push(fx.dignitas(s, d.dignitas));
  if (d.favour) {
    const gov = s.player.staffPost ? s.people[s.player.staffPost.governorId] : undefined;
    if (gov) { addOpinion(gov, d.favour, 'He stayed with the sick in the pestilence'); parts.push(`The governor's opinion ${sgn(d.favour)}`); }
    else if (s.player.post) { s.player.post.merit = clamp(s.player.post.merit + d.favour, 0, 100); parts.push(`Merit ${sgn(d.favour)}`); }
  }
  if (d.stress) parts.push(fx.stress(s, d.stress));
  if (fx.roll(s, d.sick)) parts.push(key === 'quarters' ? 'It comes in anyway, with the bread' : 'On the tenth day you wake burning, and for a week your household waits outside your door', fx.health(s, -PLAGUE_HEALTH));
  return fx.join(...parts);
}
const recallChance = (s: GameState) => Math.min(0.75, 0.2 + s.player.popularity / 200 + stat(player(s), 'intrigue') * 0.02);

/** A counter that only grows (unlike the fading repeat count), so an event's variants come round in turn from a random start. */
function nextVariant(s: GameState, id: string): number {
  const k = `seq_${id}`;
  s.flags[k] = s.flags[k] === undefined ? randInt(s, 0, 9) : s.flags[k] + 1;
  return s.flags[k];
}

/** How the news of a charge reaches you, in turn: a man is accused more than once in a long life. */
const ACCUSED_OPEN: ((latin: string) => string)[] = [
  (l) => `A young prosecutor eager to make his name has laid charges against you ${l}.`,
  (l) => `The praetor's messenger is at your door with a tablet. A man you hardly know has asked leave to accuse you ${l}, and the praetor has entered your name on the list.`,
  (l) => `You are stopped in the middle of the Forum. A young man with two witnesses at his back reads out a charge against you ${l}, slowly, so that everyone in earshot has it by heart.`,
  (l) => `A friend comes before breakfast to tell you what the rest of Rome heard last night: somebody with his name still to make has found his case, and it is you. The charge is ${l}.`,
];

/** Scenes that need somebody over you: a consul who can fine you, a curator who measures your pipe, a Princeps who lends.
 *  For the man on the throne they do not come, whoever sends them. */
export const UNDER_CAESAR = new Set(['pignoris_capio', 'water_theft', 'alimenta', 'heir_calls', 'rival_invective', 'sumptuary_lictor', 'follower_poached', 'reditus_sale', 'sea_loan', 'sea_overdue', 'defixio_offer', 'trial_jury', 'centumviri_brief', 'circus_star', 'libera_legatio', 'library_offer', 'operae', 'clients_adrift']);

/** A scene the player met in an earlier life waits behind those he has never seen (the page's memory: engine/told.ts). */
export function earlierLives(s: GameState, id: string): number {
  const n = (s.heard?.[`ev:${id}`] ?? 0) - (s.flags[`evn_${id}`] ? 1 : 0);
  return n <= 0 ? 1 : n === 1 ? 0.35 : 0.2;
}
/** The old scenes that came round and round: where chance has its own events, each comes once in a life, and seldom (R726). */
const GIVEN_WAY: ReadonlySet<string> = new Set(['omen', 'philosopher', 'fever', 'poet', 'dinner_invitation', 'veterans', 'cotidie']);
export function pickRandomEvent(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  const now = absMonth(s), who = whoNow(s);
  const eligible = Object.values(EVENTS).filter((e) => {
    if (!e.weight) return false;
    // who may meet it: Caesar, a ward, a soldier in camp, an exile and a man in debt have scenes of their own (data/ranks.ts)
    if (!mayMeet(s, e.id, who) || notNow(s, e.id)) return false;
    if (tooFarFor(s, e.id) || shutToFreed(s, e.id)) return false;
    if (s.fortuna?.had[e.id] !== undefined) return false; // once in a life, and seldom: chance has other things for him (engine/fortuna.ts)
    const last = s.flags[`ev_${e.id}`];
    if (last !== undefined) {
      if (e.once) return false;
      if (now - last < (e.cooldown ?? 6)) return false;
    }
    return e.weight(s) > 0;
  });
  // an event seen often comes round less often (the count fades by 15% each year)
  const ev = weightedPick(s, eligible, (e) => e.weight!(s) * (s.fortuna && GIVEN_WAY.has(e.id) ? 0.2 : 1) * Math.max(0.06, Math.pow(0.55, s.flags[`evn_${e.id}`] ?? 0)) * earlierLives(s, e.id));
  if (!ev) return;
  // the everyday scenes are few: one that he has had in other lives as well is let go more often than not told again
  const known = earlierLives(s, ev.id);
  if (known < 1 && chance(s, known < 0.3 ? 0.6 : 0.4)) return;
  let ctx: Ctx = {};
  if (ev.ctx) {
    const c = ev.ctx(s);
    if (!c) return;
    ctx = c;
  }
  // fill context
  if (ev.id === 'dinner_invitation') {
    const fams = Object.values(s.families).filter((f) => !f.isPlayer && f.relation > -20 && f.prestige > 30 && !!houseManInRome(s, f.id));
    if (!fams.length) return;
    ctx.fam = pick(s, fams).id;
  }
  if (ev.id === 'bribe_offer') ctx.v = tellIndex(s, 'votePrice', [...VOTE_PRICE.keys()]);
  if (ev.id === 'rival_smear') {
    ctx.v = tellIndex(s, 'walls', [...WALLS.keys()]);
    const fams = Object.values(s.families).filter((f) => f.relation < -30);
    ctx.fam = pick(s, fams).id;
  }
  if (ev.id === 'friend_loan') {
    const ps = Object.values(s.people).filter((p) => p.alive && p.senator && p.gender === 'm' && p.opinion > 10 && !s.families[p.familyId].isPlayer && inRomeNow(s, p));
    if (!ps.length) return;
    ctx.pid = pick(s, ps).id;
  }
  if (ev.id === 'client_in_trouble') ctx.v = nextVariant(s, ev.id);
  if (ev.id === 'dinner_invitation' || ev.id === 'poet') nextVariant(s, ev.id);
  if (s.heard && !s.flags[`evn_${ev.id}`]) s.heard[`ev:${ev.id}`] = (s.heard[`ev:${ev.id}`] ?? 0) + 1;
  s.flags[`ev_${ev.id}`] = now;
  if (s.fortuna && GIVEN_WAY.has(ev.id)) s.fortuna.had[ev.id] = '';
  s.flags[`evn_${ev.id}`] = (s.flags[`evn_${ev.id}`] ?? 0) + 1;
  return { eventId: ev.id, ctx };
}

/** Drop pending events whose premise no longer holds (e.g. the trial ended because the player died) or whose named man
 *  cannot be there (engine/truthGate.ts), and put by those set
 *  in Rome while he is away from it (engine/homeScenes.ts). */
export function cleanPending(s: GameState): void {
  const who = whoNow(s), caesar = who.role === 'caesar';
  s.pending = s.pending.flatMap((pe) => {
    const ev = EVENTS[pe.eventId];
    const gone = () => { if (pe.then) fileLines(s, pe.then); return []; }; // its news is told all the same (engine/sceneDate.ts)
    if (!ev || (caesar && UNDER_CAESAR.has(pe.eventId)) || !forHim(s, pe.eventId, who)) return gone();
    if (!ev.valid || ev.valid(s, pe.ctx)) return truthHolds(s, pe) ? [pe] : gone();
    const other = ev.orElse?.(s, pe.ctx);
    if (!other) return gone();
    gone();
    return [other];
  });
  holdHomeScenes(s);
  setEdge(s, s.pending[0]);
  retell(s, s.pending[0], s.pending[0] && EVENTS[s.pending[0].eventId]);
}
/** Would he be shown this scene as things stand? The rule of cleanPending, asked of one scene without touching the queue. A
 *  scene with another to put in its place counts as one he is shown. */
export function wouldShow(s: GameState, pe: PendingEvent, who = whoNow(s)): boolean {
  const ev = EVENTS[pe.eventId];
  if (!ev || (who.role === 'caesar' && UNDER_CAESAR.has(pe.eventId)) || !forHim(s, pe.eventId, who) || keptForHome(s, pe)) return false;
  if (ev.valid && !ev.valid(s, pe.ctx)) return !!ev.orElse;
  return truthHolds(s, pe);
}
/** While a month is worked, a scene that he will never be shown must not hold up the queue: most hooks give way when anything
 *  is waiting, and one scene asked for every month and dropped every month would silence them all for a whole reign or
 *  captivity. `sweep` puts such scenes by, and `back` returns them at the end for cleanPending to judge as it always has
 *  (their news told, a scene of Rome kept for his homecoming). */
export function setAside(s: GameState): { sweep: () => void; back: () => void } {
  const man = s.playerId;
  let aside: PendingEvent[] = [];
  return {
    sweep: () => {
      if (!s.pending.length) return;
      const who = whoNow(s), out = s.pending.filter((pe) => !wouldShow(s, pe, who));
      if (!out.length) return;
      aside.push(...out);
      s.pending = s.pending.filter((pe) => !out.includes(pe));
    },
    back: () => {
      const was = aside; aside = [];
      if (s.playerId !== man) { for (const pe of was) if (pe.then) fileLines(s, pe.then); return; } // the dead man's, not his heir's
      const key = (pe: PendingEvent) => `${pe.eventId}|${JSON.stringify(pe.ctx)}`, there = new Set(s.pending.map(key));
      s.pending.unshift(...was.filter((pe) => !there.has(key(pe)) && !!there.add(key(pe))));
    },
  };
}
/** Bring back a scene that waited for him, once he is home. */
export function heldScenesMonthly(s: GameState): void {
  holdHomeScenes(s);
  releaseHomeScenes(s, (pe) => { const ev = EVENTS[pe.eventId]; return !!ev && (!ev.valid || ev.valid(s, pe.ctx)) && truthHolds(s, pe) && (!ev.weight || ev.weight(s) > 0); });
}

export function optionLabel(s: GameState, o: EventOption, ctx: Ctx): string {
  return rulerWords(s, o.labelFn ? o.labelFn(s, ctx) : o.label).replace(/\((\d{2,})\)/, (_m, n: string) => `(${Number(n).toLocaleString('en-US')} denarii)`);
}

// ————— the beats of a trial (trial_day, trial_speech, trial_verdict) —————
const witnessOdds = (s: GameState) => Math.min(0.9, 0.4 + (s.player.trial?.prepared ?? 0) * 0.17);
/** letters bought against the man you accuse (an informer's dirt, a witness turned) */
const lettersFor = (s: GameState) => { const t = s.player.trial; if (!t || t.playerRole !== 'prosecutor') return false; return dirtW(s, s.people[t.defendantId]) > 0 || s.sflags.witnessAgainst === t.defendantId; };
const pityFor = (s: GameState) => s.player.trial?.playerRole === 'defendant' && (player(s).childrenIds.some((id) => s.people[id]?.alive) || (s.player.decorations?.length ?? 0) > 0 || player(s).traits.includes('scarred'));
/** Who stands there: as many as he has living, and one who cannot walk yet is held (R831). */
const kidsBeside = (s: GameState): string => {
  const l = player(s).childrenIds.map((id) => s.people[id]).filter((p) => p?.alive), old = l.filter((p) => age(s, p) >= 5);
  if (old.length > 1) return 'Your children stand by you';
  const one = old[0] ?? l[0]; if (!one) return '';
  return `Your ${age(s, one) < 18 ? 'small ' : ''}${one.gender === 'f' ? 'daughter' : 'son'}${old.length ? ' stands' : ', on the nurse\'s arm,'}${old.length ? ' by you' : ' is held up beside you'}`;
};
const CROSS_WON = 0.1, CROSS_LOST = -0.07;
function moveEdge(s: GameState, d: number): string {
  const t = s.player.trial!;
  t.edge = (t.edge ?? 0) + d;
  return d ? `(your chance ${d > 0 ? '+' : '−'}${Math.round(Math.abs(d) * 100)}%)` : '';
}
function nextBeat(s: GameState, d: number, line: string): string {
  const t = s.player.trial!; t.was = trialChance(s, 'self'); t.day = d === CROSS_WON ? 'broke' : d === CROSS_LOST ? 'beaten' : 'done'; // how it went, for the witness nobody announced (engine/trialTurn.ts)
  s.flags.open_trialDay = trialDayOpening(s); // the opening the witnesses' scene showed, so the next trial opens differently
  const out = fx.join(line, moveEdge(s, d));
  const c: Ctx = { charge: s.player.trial!.charge };
  c.o = rollOpening(s, 'trialSpeech', SPEECH_OPEN, c);
  s.pending.unshift({ eventId: 'trial_speech', ctx: c });
  return out;
}
/** exported for the words a surprise witness opens (engine/trialTurn.ts) */
export function toVerdict(s: GameState, d: number, line: string): string {
  s.player.trial!.was = trialChance(s, 'self');
  const out = fx.join(line, moveEdge(s, d));
  const c: Ctx = { charge: s.player.trial!.charge };
  c.o = rollOpening(s, 'trialVerdict', VERDICT_OPEN, c);
  s.pending.unshift({ eventId: 'trial_verdict', ctx: c });
  return out;
}

/** The scene just answered goes on: its next turn is the one now open. */
export const talkGoesOn = (s: GameState, id: string): boolean => !!EVENTS[id]?.goesOn && !!s.pending[0] && !!EVENTS[s.pending[0].eventId]?.goesOn && (Number(s.pending[0].ctx.turn) > 1 || s.pending[0].ctx.out !== undefined);

/** Told of every answer given (engine/habits.ts). */
export const answered: ((s: GameState, id: string, opt: number) => void)[] = [];
/** Told of every scene as it is answered, before anything of it changes (engine/quies.ts). */
export const reading: ((s: GameState, pe: PendingEvent) => void)[] = [];
/** So many scenes are kept for the page of notes: the oldest go first. */
const NOTED = 240;
/** A scene that a writer tells goes on the page of what really happened, once (R705). */
function noteScene(s: GameState, id: string, title: string): void {
  if (!sourceOf(id) || s.noted?.some((n) => n.id === id)) return;
  s.noted = [...(s.noted ?? []), { id, title, year: s.year, month: s.month }].slice(-NOTED);
}

/** The answer given: one of the event's own, by its number, or one that was played instead of chosen (engine/pugna.ts, R719). */
export function resolveEvent(s: GameState, answer: number | EventOption): string {
  forget();
  const asked = s.pending[0];
  cleanPending(s);
  const pe = s.pending[0];
  if (!pe || pe !== asked) return ''; // what he was asked is no longer so: his answer is not given to the scene behind it
  const ev = EVENTS[pe.eventId];
  const optionIndex = typeof answer === 'number' ? answer : -1;
  const opt = typeof answer === 'number' ? ev.options[answer] : answer;
  if (!opt) return '';
  const why = opt.blocked?.(s, pe.ctx);
  if (why) return why;
  const label = optionLabel(s, opt, pe.ctx);
  // the title as the player saw it, before the effect changes the state it reads (a promotion, a verdict)
  const title = ev.title(s, pe.ctx);
  const at = sceneDate(s, pe), lines = s.log.length;
  reading.forEach((f) => f(s, pe));
  s.pending.shift();
  const behind = s.pending[0], man = s.playerId;
  noteScene(s, pe.eventId, title);
  answered.forEach((f) => f(s, pe.eventId, optionIndex));
  const regard = regardNow(s), note = noteChoice(s);
  const dress = wordsNow(s, pe.eventId); // the fort's words, or the cohort's, for a man who is in one (R586)
  const told = (): string => { const r = opt.effect(s, pe.ctx); if (s.gameOver) return r; const said = saidOf(pe.eventId, optionIndex, r, s.stats.monthsPlayed); return dress ? dress(said) : said; };
  const text = withUnsaid(s, regard, rulerWords(s, eraFactionWords(s, fx.answer(withCause(title, told))))), out = /[A-Za-z0-9]/.test(text) ? text : ''; // (an answer with nothing after it left a dot of its own)
  note(title, label);
  setEdge(s, undefined);
  // a turn of a talk that is not over has nothing to put in the annals yet
  // the court has written its verdict into the day-book word for word: it is not written there again under the scene (R841)
  const once = pe.eventId !== 'trial_verdict' ? out : s.log.slice(lines).reduce((t, l) => (l.text.length > 60 && t.includes(l.text) ? t.replace(l.text, '').trim() : t), out), rest = /[A-Za-z0-9]/.test(once) ? once : '';
  if (out || !talkGoesOn(s, pe.eventId)) log(s, `${title}: ${label}${rest ? ' — ' + rest.replace(/\n\n/g, ' ') : ''}`, 'event');
  fileUnder(s, at, lines);
  // the next beat of the same day comes straight after this one: it has the same date, and how the day came out waits for it (R610)
  const on = s.pending[0];
  if (on && on !== behind && !s.gameOver && s.playerId === man && EVENTS[on.eventId]) {
    if (pe.then) on.then = [...pe.then, ...(on.then ?? [])];
    if (pe.at && EVENTS[pe.eventId].arc?.id === EVENTS[on.eventId].arc?.id) on.at ??= pe.at;
  } else {
    if (pe.then) fileLines(s, pe.then);
    // he fell on that day, and his last hours are told under its month (R840)
    if (on?.eventId === 'mors_subita' && on !== behind && (at[0] !== s.year || at[1] !== s.month)) on.at ??= at;
  }
  return out;
}

export { lawEnacted, stat };
