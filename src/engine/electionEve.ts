// The night before the vote. The month before the comitia, a candidate in Rome gets one last decision, with his
// chances shown before and after: pay the divisores in the tribes, walk the Campus at dawn with every client he
// has, or spread a story about the man running against him. Or sleep, and trust what he has built.
import { pollYear, toPolls } from './romanYear';
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { OFFICES, officeship } from '../data/offices';
import { chance, pick } from './rng';
import { addOpinion, log, seatsFor, shortName, vary } from './util';
import { emperorNames } from './historyLock';
import { canvassed, crowding, holdElections, projectRace, senateChooses, SUREST, winChance } from './elections';
import * as fx from './effects';
import { sceneLevel, sceneNums } from './sceneRules';

const pct = (p: number) => `${Math.round(p * 100)}%`;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** What a last move does to the chance shown: "your chance becomes 64%". When it cannot move the number (the chance is
 *  already certain, or the gain is too small to show) the hint says so instead of promising 100% → 100%. */
export function chanceAfter(now: number, after: number): string {
  const a = Math.round(now * 100), b = Math.round(after * 100);
  if (b !== a) return `your chance becomes ${b}%`;
  return a >= 100 ? 'your chance is already certain (100%)' : certain(now) ? `your chance is already as good as it can be (${a}%)` : `your chance stays at ${a}%`;
}
/** The best chance there is: silver, influence or sweat spent on it would buy nothing, so those moves are blocked. */
const certain = (p: number) => p >= SUREST;
export const CERTAIN = 'Your chance is already as good as it can be: this would buy nothing.';
/** A purchase that would not move the chance shown is not sold: it says why. */
const spentOut = (now: number, after: number, why: string): string | null => (Math.round(after * 100) === Math.round(now * 100) ? `${why} (your chance would stay at ${Math.round(now * 100)}%)` : null);
const BOUGHT = 'One night of silver would change nothing now';
const SHOWN = 'One more morning on the Campus would change nothing now';
const eveCertain = (s: GameState) => { const c = s.player.candidacy; return !!c && certain(winChance(s, c.office)); };
/** The men an election fills: "consuls", "tribunes of the plebs". */
export const officePlural = (office: string) => (office === 'tribune_plebs' ? 'tribunes of the plebs' : `${(OFFICES[office]?.name ?? office).toLowerCase()}s`);
const BRIBE = 20_000;
const WALK = 6;
/** The chance after a change to the candidacy, measured and then undone. */
function chanceIf(s: GameState, f: (c: NonNullable<GameState['player']['candidacy']>) => () => void): number {
  const c = s.player.candidacy!;
  const undo = f(c);
  const p = winChance(s, c.office);
  undo();
  return p;
}
const withBribe = (s: GameState) => chanceIf(s, (c) => { c.spent += BRIBE; return () => { c.spent -= BRIBE; }; });
const withWalk = (s: GameState) => chanceIf(s, (c) => { c.effort += WALK; return () => { c.effort -= WALK; }; });
const withSmear = (s: GameState) => chanceIf(s, (c) => { const r = c.rival!; r.push -= 4; return () => { r.push += 4; }; });
/** Feeding the procession: 25 denarii a client. */
const walkCost = (s: GameState) => s.player.clients * 25;
const OMEN = 3;
/** The count at the baskets comes in this share of contested elections (R531). */
export const BASKETS = 0.25;
const GREET = 2;
const TRIBES = ['tribe Romilia', 'tribe Pollia', 'tribe Galeria', 'tribe Fabia', 'tribe Cornelia', 'tribe Aemilia', 'tribe Voltinia'];
/** The prerogative century's vote moves the rest: applied once, when polling day is resolved. */
const omen = (s: GameState) => (s.flags.omenYear === s.year ? 0 : s.flags.prerogFor ? OMEN : -OMEN);
/** The least the omen is worth in votes. It works through the canvassing; for a man who has canvassed all that can be
 *  canvassed that alone would move nothing, and the others do follow the first (Cicero, On Divination 1.103). */
const FOLLOW = 2;
const follow = (c: NonNullable<GameState['player']['candidacy']>, x: number): number => {
  const k = crowding(c.office), moved = canvassed(c.effort + x, k) - canvassed(c.effort, k);
  return x > 0 ? Math.max(0, FOLLOW - moved) : x < 0 ? Math.min(0, -FOLLOW - moved) : 0;
};
const applyOmen = (s: GameState) => { if (s.flags.omenYear !== s.year) { const c = s.player.candidacy!, x = omen(s); const f = follow(c, x); if (f) c.omen = f; c.effort = Math.max(0, c.effort + x); s.flags.omenYear = s.year; } };
/** The chance today, with the omen counted and `d` more canvassing; `quiet`: the omen is undone. */
export const withDay = (s: GameState, d: number, quiet = false) => chanceIf(s, (c) => { const o = quiet ? 0 : omen(s), was = c.omen, x = o + d, f = follow(c, o); c.effort += x; if (f) c.omen = f; return () => { c.effort -= x; c.omen = was; if (was === undefined) delete c.omen; }; });
export const liveRival = (s: GameState) => { const r = s.player.candidacy?.rival; return r && !r.withdrawn && s.people[r.id]?.alive ? r : undefined; };

export function electionEveMonthly(s: GameState): void {
  const c = s.player.candidacy;
  if (!c || c.play || c.year !== pollYear(s) || toPolls(s) !== 1 || !s.player.inRome || s.flags.eveYear === s.year) return;
  s.flags.eveYear = s.year;
  // from AD 14 the Senate chooses the magistrates (Tacitus, Annals 1.15): no tribes, no Campus, no prerogative century
  if (senateChooses(s)) { queueSenateEve(s, c.office); return; }
  // the night before is a scene the first time, and later when the vote is in doubt or the consulship is at stake; a
  // sure thing either way is slept through (R531: four scenes for every election was too many)
  const w = winChance(s, c.office);
  const lv = sceneLevel(s, 'eve'), doubt = sceneNums(s, 'eve').doubt; // the player's setting (engine/sceneRules.ts)
  // a race already won has nothing left to decide the night before: only the first one is shown
  const won = certain(w) && !!s.flags.eveSeen;
  if (lv !== 'less' && !won && ((lv === 'normal' && !s.flags.eveSeen) || c.office === 'consul' || (w >= doubt && w <= 1 - doubt))) { s.flags.eveSeen = 1; s.pending.push({ eventId: 'election_eve', ctx: {} }); }
  s.flags.prerogFor = chance(s, w) ? 1 : 0; // the lot for the prerogative century, drawn now and shown on the day
  // a race nothing done on the day could save is a line in the day-book, not a scene (R558)
  if (lv !== 'more' && Math.max(withDay(s, GREET), withDay(s, 0, true), w) < 0.01) {
    log(s, vary(s, HOPELESS, s.year)(officeship(c.office)), 'politics');
    return;
  }
  s.pending.push({ eventId: 'polling_day', ctx: {} });
  // written tablets came in with the ballot laws of 139–107 BC (the Senate's own vote, from AD 14, returned above)
  const tablets = s.year >= -139;
  if (tablets && !certain(w) && s.player.candidacy?.rival && chance(s, BASKETS)) s.pending.push({ eventId: 'polling_baskets', ctx: {} }); // the count, at the ballot baskets
}

const HOPELESS: ((o: string) => string)[] = [
  (o) => `Polling day for the ${o}. You stand on the Campus in the white toga from dawn, and by noon even your own clients have stopped looking at you.`,
  (o) => `They vote for the ${o} today. Your name is on the board, and you hear it read out, and hear nothing after it.`,
  (o) => `The vote for the ${o}. You walk down to the Campus because a candidate must, and stand where the shade is.`,
  (o) => `Polling day. Nobody has told you to your face that the ${o} is out of your reach this year; they have all been very kind.`,
];
const DAY = new Set(['election_eve', 'senate_eve', 'polling_day', 'prima_linea', 'prima_funis', 'prima_extrema', 'polling_baskets']);
/** The last thing a candidate can do on the day has been done: the votes are counted at once, and what they came to is the
 *  next scene. Only the window calls this (ui/stage.tsx), as with the first steps of a scene (stageBeats.ts); played by a
 *  bot, or by a man who was away, the vote is held when the month ends, as it always was. True if it was held. */
export function holdCount(s: GameState, answered: string): boolean {
  const c = s.player.candidacy;
  if (!DAY.has(answered) || !c || c.year !== pollYear(s) || toPolls(s) !== 0 || s.gameOver || s.pending.some((p) => DAY.has(p.eventId))) return false;
  const waiting = s.pending.splice(0);
  holdElections(s);
  const told = s.pending.filter((p) => p.eventId === 'election_won' || p.eventId === 'election_lost');
  s.pending = [...told, ...waiting, ...s.pending.filter((p) => !told.includes(p))];
  return true;
}

/** The emperor on the throne, if it is another man and he is alive. */
const otherEmperor = (s: GameState): Person | undefined => {
  const pr = s.princepsId && s.princepsId !== s.playerId ? s.people[s.princepsId] : undefined;
  return pr?.alive ? pr : undefined;
};
/** The chance after the best move left tonight: the consulars' doors, or their dinners. */
const bestMove = (s: GameState, p: number) => (s.player.candidacy ? Math.max(p, withWalk(s), withGifts(s)) : p);
/** What hangs on the Senate's vote this year: the emperor's favour or his coldness, a rival at the same doors, a defeat
 *  still fresh, a count too close to call. '' when nothing does: the race is settled, won (90% or better, and no move
 *  left tonight adds 5 points) or lost (10% or worse, and no move left tonight lifts it above 10%). */
export function senateStake(s: GameState, office: string, p = winChance(s, office)): string {
  const best = bestMove(s, p);
  if ((p >= 0.9 && best - p < 0.05) || (p <= 0.1 && best <= 0.1)) return '';
  const pr = otherEmperor(s);
  if (pr && pr.opinion >= 30) return 'caesar';
  if (pr && pr.opinion <= -20) return 'cold';
  if (liveRival(s)) return 'rival';
  if ((s.flags[`repulsaYear_${office}`] ?? -9999) >= s.year - 3) return 'defeat';
  return p >= 0.3 && p <= 0.7 ? 'close' : 'plain';
}
/** The eve of the Senate's vote. A full scene when something is at stake; a settled race is one line in the annals.
 *  The scene's opening is drawn here, when it is queued, and is never the one shown the last time. */
function queueSenateEve(s: GameState, office: string): void {
  const p = winChance(s, office);
  const lv = sceneLevel(s, 'eve'); // the player's setting: every election, only when something hangs on it, or never
  const stake = senateStake(s, office, p) || (lv === 'more' ? 'plain' : '');
  if (!stake || lv === 'less') {
    const lines = (emperorNames(s, office) ? SETTLED_COURT : SETTLED)[p >= 0.9 ? 'sure' : p <= 0.1 ? 'lost' : 'open'];
    const k = pick(s, lines.map((_, i) => i).filter((i) => i !== s.flags.senateEveLineLast));
    s.flags.senateEveLineLast = k;
    log(s, lines[k](office, pct(p)), 'politics');
    return;
  }
  // each opening once before any comes again (the years that he has seen are bits of one number)
  const fit = SENATE_OPENINGS.map((_, i) => i).filter((i) => i !== s.flags.senateEveLast && SENATE_OPENINGS[i].when(s, office)), seen = s.flags.senateEveSeen ?? 0, fresh = fit.filter((i) => !(seen & (1 << i))), open = fresh.length ? fresh : fit;
  const v = open.length ? pick(s, open) : 0;
  s.flags.senateEveLast = v; s.flags.senateEveSeen = (fresh.length ? seen : 0) | (1 << v);
  const presider = (s.magistrates.consul ?? []).find((id) => s.people[id]?.alive && id !== s.playerId) ?? '';
  s.pending.push({ eventId: 'senate_eve', ctx: { v, stake, names: projectRace(s, office).length, seats: seatsFor(s, office), presider, war: s.world.wars[0]?.name ?? '' } });
}

type Opening = { when: (s: GameState, office: string) => boolean; text: (s: GameState, office: string, c: Record<string, string | number>) => string };
// the secret ballot in the Senate came in under Trajan (Pliny, Letters 3.20); at one vote some tablets carried jokes
// and obscenities instead of names (Letters 4.25). Under the emperors few men would stand for the aedileship or the
// tribunate, and Augustus had to fill them by lot from ex-quaestors (Cassius Dio 54.26, 54.30).
const SENATE_OPENINGS: Opening[] = [
  { when: () => true, text: (s, o) => `Tomorrow the consuls read out the names of the candidates for the ${officeship(o)}, and the fathers in the Curia ${s.year >= 103 ? 'write their choice on tablets, unseen' : 'choose'}.` },
  { when: (s, o) => projectRace(s, o).length > seatsFor(s, o), text: (_s, o, c) => `The list is up in the Curia: ${c.names} names for ${c.seats} place${Number(c.seats) === 1 ? '' : 's'} in the ${officeship(o)}. Tomorrow the fathers choose.` },
  { when: () => true, text: (_s, o) => `All day the litters of the candidates for the ${officeship(o)} have gone up and down the Palatine and the Esquiline, from one consular's door to the next. Tomorrow the Senate chooses.` },
  { when: (s) => (s.magistrates.consul ?? []).some((id) => s.people[id]?.alive && id !== s.playerId), text: (s, o, c) => `${c.presider && s.people[String(c.presider)] ? shortName(s.people[String(c.presider)]) : 'The consul'} presides tomorrow when the Senate chooses next year's ${officePlural(o)}. He has said nothing to you, which is what consuls say.` },
  { when: (_s, o) => o === 'consul', text: () => 'The consulship is the emperor\'s to give, and everyone knows it; but the forms are kept, and tomorrow the fathers will vote as though it were still theirs.' },
  { when: (_s, o) => o === 'aedile' || o === 'tribune_plebs', text: (_s, o) => `Fewer men stand for the ${officeship(o)} every year: it costs a fortune and leads nowhere in particular. Tomorrow the fathers look hard at those who still do.` },
  { when: (s) => s.year >= 104, text: (_s, o) => `Tomorrow the fathers drop their tablets for the ${officeship(o)} into the urn. Since the secret ballot nobody can tell who keeps his word: at the last vote someone wrote a joke on his tablet instead of a name.` },
  { when: (s, o) => s.year >= 284 && o !== 'consul', text: (_s, o) => `Tomorrow the Senate names the ${officePlural(o)}, and the emperor's letter will be read out before the vote, as it always is.` },
  // the year's mood: a war on the frontier, a hard year in the city, a quiet one
  { when: (s) => s.world.wars.length > 0, text: (_s, o, c) => `All month the Curia has talked of nothing but the war against ${c.war || 'the enemy'}. Tomorrow, between the despatches, the fathers will remember to choose the ${officePlural(o)}.` },
  { when: (s) => s.world.stability < 35 || s.world.plebUnrest > 60, text: (_s, o) => `It has been a hard year in the city, bread dear and tempers short, and the fathers want safe men. Tomorrow they choose the ${officePlural(o)}.` },
  { when: (s) => s.world.stability >= 65 && !s.world.wars.length, text: (_s, o) => `A quiet year: the frontiers hold, the grain ships come in, and the only excitement left in the Curia is tomorrow's vote for the ${officeship(o)}.` },
];
/** The last word of the scene, on the chance itself (read, not rolled). */
function closing(p: number, stake: string): string {
  if (stake === 'close') return `Their best guess puts your chance at ${pct(p)}.`;
  if (p >= 0.7) return `Your friends put your chance at ${pct(p)}, and would bet on you.`;
  if (p <= 0.3) return `Your friends put your chance at ${pct(p)}, and do not quite meet your eye.`;
  return `Your friends put your chance at ${pct(p)}.`;
}
/** What is at stake, after the opening. */
function stakeLine(s: GameState, office: string, stake: string, p: number, v = 0): string {
  const r = liveRival(s);
  const lost = s.flags[`repulsaYear_${office}`];
  switch (stake) {
    // his good will is known, and he has not lent it to this vote: no word from above beside a chance of one in fifty
    case 'caesar': if (p <= 0.1) return 'The emperor is known to think well of you. Nobody has heard him say that he is thinking of you for this, and the fathers have asked.'; if (p <= 0.3) return 'Word has come down from the Palatine that the emperor would be glad to see your name carried. He has let the same be said, it seems, of several of the others.'; return 'Word has come down from the Palatine that the emperor would be glad to see your name carried, and the fathers have heard it too.';
    case 'cold': return 'The emperor has not said your name all year, and the fathers know how to read a silence on the Palatine.';
    case 'rival': if (r) { const n = shortName(s.people[r.id]); return [`${n} is going round the same doors, and the same old men are promising him the same nothing.`, `${n} wants it as well, and has been at every dinner that you were at, one couch higher.`, `${n} has let it be known that he is not worried about you. He has let it be known three times.`][v % 3]; } break;
    case 'defeat': if (lost !== undefined) return `${lost === s.year - 1 ? 'Last year' : 'Not long ago'} they passed you over for the ${officeship(office)}. Nobody mentions it; everybody remembers it.`; break;
    case 'close': return 'Your friends have counted the Senate twice and cannot agree: it will be close.';
  }
  return `There is no crowd on the Campus to win now, only ${s.year < 300 ? 'six hundred men' : 'the fathers'} who know you, and remember what you said about them.`;
}
/** A race with nothing in doubt, or an open one the player has chosen to sleep through: one line in the annals, not a scene. */
const SETTLED: Record<'sure' | 'lost' | 'open', ((office: string, p: string) => string)[]> = {
  open: [
    (o, p) => `The Senate chooses next year's ${officePlural(o)} tomorrow. You have asked every man you mean to ask, and you go to bed (your chance: ${p}).`,
    (o, p) => `On the eve of the Senate's vote for the ${officeship(o)} you put out the lamp early. The fathers will do as they please (your chance: ${p}).`,
  ],
  sure: [
    (o, p) => `The Senate chooses next year's ${officePlural(o)} tomorrow. Your friends have counted the fathers and find nothing to fear (your chance: ${p}); you sleep well.`,
    (o, p) => `On the eve of the Senate's vote for the ${officeship(o)} the consulars' doors are open to you, and their porters smile (your chance: ${p}).`,
    (o, p) => `Tomorrow the fathers choose the ${officePlural(o)}. Men who never greeted you before stop you in the Forum to wish you well (your chance: ${p}).`,
  ],
  lost: [
    (o, p) => `The Senate chooses next year's ${officePlural(o)} tomorrow. Your friends have counted the fathers, and do not meet your eye (your chance: ${p}).`,
    (o, p) => `On the eve of the Senate's vote for the ${officeship(o)} the consulars are not at home to you (your chance: ${p}).`,
    (o, p) => `Tomorrow the fathers choose the ${officePlural(o)}. Your name will be read out with the rest, and passed over with most of them (your chance: ${p}).`,
  ],
};

/** From AD 284 the emperors name the consuls, and no vote is held (engine/historyLock.ts emperorNames). */
const SETTLED_COURT: typeof SETTLED = {
  open: [
    (_o, p) => `The emperors' letter with next year's consuls is on the road. You have asked every man at court you mean to ask, and you go to bed (your chance: ${p}).`,
    (_o, p) => `Next year's consuls are settled at court, and the letter is expected any day. You put out the lamp early (your chance: ${p}).`,
  ],
  sure: [
    (_o, p) => `The emperors' letter with next year's consuls is on the road. Your friends at court write that your name is well thought of (your chance: ${p}); you sleep well.`,
    (_o, p) => `Next year's consuls are settled at court. Men who never greeted you before stop you in the Forum to wish you well (your chance: ${p}).`,
  ],
  lost: [
    (_o, p) => `The emperors' letter with next year's consuls is on the road. Your friends at court have stopped writing (your chance: ${p}).`,
    (_o, p) => `Next year's consuls are settled at court, and no one there has said your name (your chance: ${p}).`,
  ],
};

export const CHALLENGE = 4;
export const STUFF = 3;
export const STUFF_CAUGHT = 0.3;
const challengeOdds = (s: GameState) => fx.checkChance(s, 'oratory', 8);
/** The Senate's eve: a night at the consulars' doors, or a dinner and a gift for each of them. */
export const CALLS_INFLUENCE = 8;
export const GIFTS = 10_000;
export const GIFTS_EXPOSURE = 6;
const withGifts = (s: GameState) => chanceIf(s, (c) => { c.spent += GIFTS; return () => { c.spent -= GIFTS; }; });

/** how the scene at the ballot baskets opens (it turns with the year) */
const BASKET_OPEN = [
  'The afternoon wears on. You wait in the shade of the Villa Publica while the tablets are counted, and one of your guards at the baskets comes running:',
  'The count drags on into the heat of the day. A guard you posted at the baskets pushes through the crowd to you, out of breath:',
  'You are eating figs in the Villa Publica, pretending not to care how the count goes, when one of your guards finds you:',
  'Halfway through the count a slave of yours comes back from the baskets with a face that tells you something is wrong before he speaks:',
];
const EV: Record<string, EventDef> = {
  // Under the emperors the consuls read out the candidates and the fathers voted; from Trajan's time by secret ballot
  // (Pliny, Letters 3.20, 4.25). Candidates still went round the houses of the consulars, and the Senate asked Trajan
  // to curb their dinners and presents (Letters 6.19).
  senate_eve: {
    id: 'senate_eve', image: '🌙', title: (s) => (s.player.candidacy && emperorNames(s, s.player.candidacy.office) ? 'Before the Letter Comes' : 'The Night Before the Senate Votes'),
    valid: (s) => !!s.player.candidacy && s.player.candidacy.year === pollYear(s),
    // the opening and what is at stake were drawn when the scene was queued (queueSenateEve): reading it rolls nothing
    text: (s, ctx) => {
      const c = s.player.candidacy!;
      const open = SENATE_OPENINGS[Number(ctx.v ?? 0)] ?? SENATE_OPENINGS[0];
      const stake = String(ctx.stake ?? 'plain');
      if (emperorNames(s, c.office)) return `The emperors name the consuls, and the Senate only hears the names. The letter is expected any day now. The great men who have the ear of the court are still in Rome, and what they write tonight may yet arrive before the list is closed. ${closing(winChance(s, c.office), stake)}`;
      return `${open.text(s, c.office, ctx)} ${stakeLine(s, c.office, stake, winChance(s, c.office), Number(ctx.v) || 0)} ${closing(winChance(s, c.office), stake)}`;
    },
    options: [
      { label: 'Sleep. You have done what you can.', hint: (s) => `Stress +2; your chance stays at ${pct(winChance(s, s.player.candidacy!.office))}`, effect: (s) => fx.join('You sleep badly, and rise before dawn', fx.stress(s, 2)) },
      { label: 'Spend the night going round the consulars\' doors.', hint: (s) => `Influence −${CALLS_INFLUENCE}; stress +4; ${chanceAfter(winChance(s, s.player.candidacy!.office), withWalk(s))}`,
        blocked: (s) => (eveCertain(s) ? CERTAIN : s.player.influence < CALLS_INFLUENCE ? `You need ${CALLS_INFLUENCE} influence.` : spentOut(winChance(s, s.player.candidacy!.office), withWalk(s), 'One more night of doors would change nothing now')),
        effect: (s) => { s.player.candidacy!.effort += WALK; return fx.join('Door after door, lamp after lamp: old men in their night-tunics hear you out and promise nothing', fx.influence(s, -CALLS_INFLUENCE), fx.stress(s, 4)); } },
      { label: 'Send a dinner and a present to each of the consulars.', hint: (s) => `−${GIFTS.toLocaleString()} denarii; ${chanceAfter(winChance(s, s.player.candidacy!.office), withGifts(s))}; your exposure to a bribery charge grows (+${GIFTS_EXPOSURE})`,
        blocked: (s) => (eveCertain(s) ? CERTAIN : s.player.money < GIFTS ? `You need ${GIFTS.toLocaleString()} denarii.` : spentOut(winChance(s, s.player.candidacy!.office), withGifts(s), 'One more present would change nothing now')),
        effect: (s) => { s.player.candidacy!.spent += GIFTS; s.player.bribeRisk += GIFTS_EXPOSURE; return fx.join('Silver cups and Falernian go out from your house to every consular on the Palatine and the Esquiline', fx.money(s, -GIFTS), `bribery exposure +${GIFTS_EXPOSURE}`); } },
    ],
  },
  // Each candidate could post his own guards (custodes) at the baskets where the tablets were dropped (Varro, On Farming 3.5.18);
  // a basket found stuffed with tablets in one hand was a scandal, and a candidate who sat out the count at the Villa Publica
  // heard of it first.
  polling_baskets: {
    // the opening turns with the year (text may roll no dice), so a man who stands year after year hears it told four ways
    id: 'polling_baskets', image: '🧺', title: () => 'At the Ballot Baskets',
    valid: (s) => !!s.player.candidacy && s.player.candidacy.year === pollYear(s) && !!liveRival(s),
    text: (s) => `${BASKET_OPEN[Math.abs(s.year) % BASKET_OPEN.length]} in the ${TRIBES[(Math.abs(s.year) + 3) % TRIBES.length]}, the basket holds more tablets than there were men to vote, half of them in the same hand, and all for ${shortName(s.people[liveRival(s)!.id])}.`,
    options: [
      { label: 'Challenge the basket before the presiding consul.', hint: (s) => `Oratory check ${pct(challengeOdds(s))}: the false tablets are thrown out (your rival's support −${CHALLENGE}); otherwise the consul rules the count good, and you look a bad loser (dignitas −2)`,
        effect: (s) => {
          const r = liveRival(s)!;
          if (fx.roll(s, challengeOdds(s))) { r.push = Math.max(0, r.push - CHALLENGE); r.bribing = true; return `You hold up a fistful of tablets in one hand, all in one slanting script, and the consul has the basket recounted. (Your rival's support −${CHALLENGE}; he is now known to be buying votes)`; }
          return fx.join('The consul looks at the tablets, and at you, and rules the count good.', fx.dignitas(s, -2));
        } },
      { label: 'Have your own guards even the score.', hint: () => `Your support +${STUFF}; ${pct(STUFF_CAUGHT)} it is seen: dignitas −8, and bribery exposure +10`,
        effect: (s) => {
          s.player.candidacy!.effort += STUFF;
          if (chance(s, STUFF_CAUGHT)) { s.player.bribeRisk += 10; return fx.join(`Your guards drop a few hundred tablets of their own into the next basket, and a juror's freedman sees them do it. (Support +${STUFF}; bribery exposure +10)`, fx.dignitas(s, -8)); }
          return `Your guards drop a few hundred tablets of their own into the next basket. Nobody sees. (Support +${STUFF})`;
        } },
      { label: 'Let it go: the count is the count.', hint: () => 'Nothing changes', effect: () => 'You go back to the shade and wait.' },
    ],
  },

  election_eve: {
    id: 'election_eve', image: '🌙', title: () => 'The Night Before the Vote',
    valid: (s) => !!s.player.candidacy && s.player.candidacy.year === pollYear(s),
    text: (s) => {
      const c = s.player.candidacy!;
      const r = liveRival(s);
      return `Tomorrow the ${OFFICES[c.office].assembly === 'centuriate' ? 'centuries' : 'tribes'} gather on the Campus Martius to elect next year's ${officePlural(c.office)}. Your whitened toga is laid out. Your agents say your chance stands at ${pct(winChance(s, c.office))}.${r ? ` ${shortName(s.people[r.id])} is said to be counting his votes too.` : ''} One night is left.`;
    },
    options: [
      { label: 'Sleep. You have done what you can.', hint: (s) => `Your chance stays at ${pct(winChance(s, s.player.candidacy!.office))}`, effect: (s) => fx.join('You sleep badly, and rise before dawn', fx.stress(s, 2)) },
      { label: 'Send the divisores into the tribes with silver.', hint: (s) => `−${BRIBE.toLocaleString()} denarii; ${chanceAfter(winChance(s, s.player.candidacy!.office), withBribe(s))}; your exposure to a bribery charge grows (+12)`,
        blocked: (s) => (eveCertain(s) ? CERTAIN : s.player.money < BRIBE ? `You need ${BRIBE.toLocaleString()} denarii.` : spentOut(winChance(s, s.player.candidacy!.office), withBribe(s), BOUGHT)),
        effect: (s) => { s.player.candidacy!.spent += BRIBE; s.player.bribeRisk += 12; return fx.join('Purses change hands in the tribal halls all night', fx.money(s, -BRIBE), 'bribery exposure +12'); } },
      { label: 'Walk the Campus at dawn with every client you have.', hint: (s) => `Wine and bread for every man: −${walkCost(s).toLocaleString()} denarii; stress +6; ${chanceAfter(winChance(s, s.player.candidacy!.office), withWalk(s))}`,
        blocked: (s) => (eveCertain(s) ? CERTAIN : s.player.clients < 20 ? 'You need at least 20 clients to make a show.' : s.player.money < walkCost(s) ? `You need ${walkCost(s).toLocaleString()} denarii to feed them.` : spentOut(winChance(s, s.player.candidacy!.office), withWalk(s), SHOWN)),
        effect: (s) => { s.player.candidacy!.effort += WALK; return fx.join(`You walk down to the Campus with ${s.player.clients} men around you. Voters see a winner`, fx.money(s, -walkCost(s)), fx.stress(s, 6)); } },
      { label: 'Spread a story about your rival.', labelFn: (s) => { const r = liveRival(s); return r ? `Spread a story about ${shortName(s.people[r.id])}.` : 'Spread a story about your rival.'; },
        hint: (s) => (liveRival(s) ? `${cap(chanceAfter(winChance(s, s.player.candidacy!.office), withSmear(s)))}; 30% it is traced to you: dignitas −6` : ''),
        blocked: (s) => (!liveRival(s) ? 'No named rival is standing against you.' : eveCertain(s) ? CERTAIN : spentOut(winChance(s, s.player.candidacy!.office), withSmear(s), 'Nothing you could say of him would change a vote now')),
        effect: (s) => {
          const r = liveRival(s)!;
          r.push = Math.max(0, r.push - 4);
          const name = shortName(s.people[r.id]);
          if (chance(s, 0.3)) return fx.join(`The story about ${name} spreads, and so does the name of the man who started it`, fx.dignitas(s, -6));
          return `By morning every voter has heard what ${name} did with the grain money. Nobody knows who said it first.`;
        } },
    ],
  },
  // Polling day. The lot picks the prerogative century, which votes first, and its vote is taken as an omen by all
  // the rest. Then one last move: silver at the voting bridges, an augur's thunder to put the vote off, a greeting
  // for every century as it crosses, or a graceful withdrawal from a race you cannot win.
  polling_day: {
    id: 'polling_day', image: '🗳', title: () => 'Polling Day',
    valid: (s) => !!s.player.candidacy && s.player.candidacy.year === pollYear(s),
    text: (s) => {
      const c = s.player.candidacy!;
      const tribe = TRIBES[Math.abs(s.year) % TRIBES.length];
      const first = OFFICES[c.office].assembly === 'centuriate' ? `the juniors of the ${tribe}, the prerogative century,` : `the ${tribe}`;
      return `Dawn on the Campus Martius. The urn is shaken, and the lot falls on ${first} to vote first. ${s.flags.prerogFor ? 'They vote for you' : 'They vote against you'}. The crowd murmurs that the gods have spoken, and the others usually follow the first. Your chance now: ${pct(withDay(s, 0))}.`;
    },
    options: [
      { label: 'Let the voting run its course.', hint: (s) => `Your chance stays at ${pct(withDay(s, 0))}`, effect: (s) => { applyOmen(s); return s.pending.some((p) => p.eventId === 'prima_linea') ? 'You let the lot be, and go down to the ropes to shake hands' : 'You stand by the voting bridge and wait for the count'; } },
      { label: 'Greet every century by name as it crosses the bridge.',
        // the centuries vote for consuls and praetors; the lesser offices are voted by tribes
        labelFn: (s) => (OFFICES[s.player.candidacy?.office ?? '']?.assembly === 'centuriate' ? 'Greet every century by name as it crosses the bridge.' : 'Greet the men of every tribe by name as they cross the bridge.'),
        hint: (s) => `Stress +5; ${chanceAfter(withDay(s, 0), withDay(s, GREET))}`,
        blocked: (s) => (certain(withDay(s, 0)) ? CERTAIN : spentOut(withDay(s, 0), withDay(s, GREET), 'One more handshake would change nothing now')),
        effect: (s) => { applyOmen(s); s.player.candidacy!.effort += GREET; return fx.join('All day you shake hands and remember names: the men see a candidate who knows them', fx.stress(s, 5)); } },
      { label: 'Have a friendly augur hear thunder, and put the vote off a day.', hint: (s) => `Influence −10; the bad omen is undone: ${chanceAfter(withDay(s, 0), withDay(s, 0, true))}. 25% it is exposed: dignitas −5, and the false omen is remembered`,
        hidden: (s) => !!s.flags.prerogFor, blocked: (s) => (s.flags.prerogFor ? 'The first century voted for you.' : certain(withDay(s, 0)) ? CERTAIN : s.player.influence < 10 ? 'You need 10 influence.' : spentOut(withDay(s, 0), withDay(s, 0, true), 'The others would vote as they mean to vote')),
        effect: (s) => {
          s.flags.omenYear = s.year; // the bad omen never lands
          s.flags.falseOmens = (s.flags.falseOmens ?? 0) + 1;
          const out = fx.influence(s, -10);
          if (chance(s, 0.25)) return fx.join('The augur hears thunder from a clear sky, and everyone knows who asked him to', out, fx.dignitas(s, -5));
          return fx.join('Thunder, says the augur, on the left. The assembly is dismissed until tomorrow, and the omen of the first century is forgotten', out);
        } },
      { label: 'Withdraw with grace before the count.', hint: (s) => `You do not stand this year; dignitas +2${liveRival(s) ? `; ${shortName(s.people[liveRival(s)!.id])}'s opinion of you +15` : ''}`, hidden: (s) => !!s.flags.prerogFor, blocked: (s) => (s.flags.prerogFor ? 'The first century voted for you.' : null),
        effect: (s) => { s.flags.omenYear = s.year; const r = liveRival(s); if (r) addOpinion(s.people[r.id], 15, 'You withdrew with grace'); s.player.candidacy = undefined; return fx.join('You walk to the tribunal and withdraw your name. Men who expected a bad loser see a gentleman', fx.dignitas(s, 2)); } },
    ],
  },
};
Object.assign(EVENTS, EV);
