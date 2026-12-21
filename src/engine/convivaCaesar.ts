// Caesar at your table. Under the emperors the highest honour a private house could have was Caesar on its middle
// couch, and the most dangerous. Augustus refused almost no one who asked him to dinner, and once whispered to a host
// who had fed him an everyday meal, "I did not think I was such a close friend of yours" (Macrobius, Saturnalia
// 2.4.13); at his own table he served three courses, or six when he was most lavish (Suetonius, Augustus 74), and ate
// coarse bread, small fish, cheese pressed by hand and green figs (Augustus 76). Tiberius, to set an example of thrift,
// served yesterday's half-eaten dishes and half a boar, which he said had all the same parts as a whole one (Tiberius
// 34.1). Gaius drank pearls dissolved in vinegar and served his guests loaves and meats of gold, saying a man should be
// either frugal or Caesar (Caligula 37.1). Nero had his friends give him dinners: one cost four million sesterces, and
// a dinner of roses more (Nero 27.3). Vitellius had himself asked to a different house for breakfast, lunch and dinner
// on the same day, and no such spread cost its host less than 400,000 sesterces (Vitellius 13.1). When a guest was
// thought to have stolen a gold cup, Claudius asked him again the next day and set an earthenware cup before him
// (Claudius 32).
//
// The heart of it is Vedius Pollio's dinner. A slave broke a crystal cup with Augustus at the table; Vedius ordered
// him thrown to the huge lampreys he kept in his fishpond; the boy slipped free, fell at Augustus' feet and begged only
// to die some other way than as food; Augustus had him let go, every crystal cup broken before his eyes, and the pond
// filled in (Seneca, On Anger 3.40.2-4; Dio 54.23.1-4). Pliny says Vedius used lampreys because in no other creature
// could he watch a man torn apart all at once (Natural History 9.77); Seneca, that everyone hated Vedius worse than his
// own slaves did (On Mercy 1.18.2). How a Caesar takes such a moment is the Caesar's own: Augustus loathed it; Gaius,
// who had a slave's hands cut off at a public banquet for prising a strip of silver off the couches, would not
// (Caligula 32.2), nor Vitellius, quick to kill anyone for any reason (Vitellius 14.1); Titus took the chief priesthood
// to keep his hands clean of blood (Titus 9.1); Tiberius loved dissimulation above all his virtues (Tacitus, Annals
// 4.71). Other emperors are read by their natures.
//
// Caesar must be in Rome to dine there. Tiberius never came back after AD 26; Trajan left for the East in 113; Marcus
// spent 170-175 and 179-180 at the Danube front; Severus was in the East from 198 to 201 and in Britain from 208;
// Maximinus never came at all; Galba reached Rome only in the autumn of 68 and Vespasian only in 70; and from Diocletian
// the emperors kept their courts at Nicomedia, Milan, Trier and Constantinople (Maxentius, who held Rome, excepted).
//
// A consular, or a senator who has been praetor, rich and in Rome, whom the reigning Caesar regards well (his opinion
// REGARD or more, or his friendship: amicusCaesaris.ts), may have him to dinner once in a reign. Which dinner it is,
// and how the evening opens, is chosen when it is queued: the crystal cup (once in a house), the gold cup, or the bill
// of fare (always the bill of fare for Vitellius, who asked himself). Registered into EVENTS on import.
// What it keeps: flags.convivaAt (the month of the last dinner), sflags.convivaOf (the Caesar who has dined, so once a
// reign), flags.convivaOpen (the last opening, never used twice running) and flags.convivaCrystal (the crystal cup has
// been broken in this house). None is cleared at succession: Caesar dined with the house.
import type { GameState, Person } from './types';
import { EVENTS, type EventDef } from './events';
import { chance, clamp, pick, weightedPick } from './rng';
import * as fx from './effects';
import { addOpinion, addRelation, fmtMoney, gentes, hasHeld, player, sgn, shortName, yearLabel } from './util';
import { reigningPrinceps } from './court';
import { isAmicus } from './amicusCaesaris';
import { factionName } from './factionNames';
import { household } from './householdState';
import { caesarAwayAt } from '../data/itinera';

type Ctx = Record<string, string | number>;
type Kind = 'crystal' | 'gold' | 'fare';
/** How a Caesar takes cruelty at your table: Augustus himself, a cruel man, a humane one, or one who keeps his counsel. */
export type Manner = 'augustus' | 'cruel' | 'humane' | 'closed';
/** What a Caesar wants on the table: Augustus' measure, Tiberius' thrift, or a glutton's feast. */
export type Taste = 'measure' | 'thrift' | 'glutton';

const pct = (p: number) => `${Math.round(p * 100)}%`;

/** Months between dinners, whoever reigns, and the chance in a month once a man is fit to give one. */
export const GAP = 36;
export const CHANCE = 0.03;
/** Vitellius had himself asked out every day of his reign. */
export const VITELLIUS_CHANCE = 0.3;
/** Rich enough to have Caesar to dinner: denarii in hand. */
export const RICH = 100_000;
/** Caesar's opinion of you that brings him to your table (his friendship does it too); Vitellius came to anyone who could pay. */
export const REGARD = 20;
/** From Diocletian the emperors kept court away from Rome. */
export const LATE_COURT = 285;

// ————— the crystal cup —————
/** Your crystal: a share of the money you have in hand. */
export const CRYSTAL_SHARE = 0.06;
export const crystalValue = (s: GameState) => Math.round((Math.max(0, s.player.money) * CRYSTAL_SHARE) / 100) * 100;
/** Caesar's opinion of you, by his manner, for each way of dealing with the boy. */
export const CUP: Record<Manner, { lampreys: number; flog: number; pardon: number }> = {
  augustus: { lampreys: -25, flog: -2, pardon: 6 },
  humane: { lampreys: -20, flog: -2, pardon: 6 },
  cruel: { lampreys: 8, flog: 3, pardon: -4 },
  closed: { lampreys: -6, flog: 0, pardon: 2 },
};
/** Your crystal broken before he can speak: Augustus, a humane Caesar and a cruel one each take it their own way. */
export const SMASH_OP: Record<Exclude<Manner, 'closed'>, number> = { augustus: 15, humane: 8, cruel: -12 };
/** A Caesar who keeps his counsel takes it as grace or as a lesson read to him, as well as you read him (intrigue). */
export const SMASH_READ = { grace: 8, rebuke: -10 };
export const readOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 10);
/** The lampreys: the whole city hears of it, and the old houses say your name as they said Vedius Pollio's. */
export const LAMPREYS = { dignitas: -6, trad: -4, loyalty: -10 };
export const SMASH = { dignitas: 4, trad: 2 };
/** Your household's loyalty when the boy is spared. */
export const SPARED = 5;

// ————— the gold cup —————
export const GOLD_CUP = 2_000;
/** The cup taken back at table: the thief and his house remember; the old houses do not like a senator shamed before Caesar. */
export const SHAMED = { thief: -30, house: -10, trad: -3 };
/** Caesar's opinion when you take the cup back at table: a cruel Caesar enjoys the squirming, most dislike a scene. */
export const EXPOSE_OP: Record<Manner, number> = { augustus: -3, humane: -3, cruel: 4, closed: 0 };
/** The earthenware cup the next day; Claudius loves the jest best. */
export const JEST = { thief: -10, dignitas: 3, caesar: 5, claudius: 12 };

// ————— the bill of fare —————
/** Caesar's opinion of you, by his taste, for the dinner you set before him. */
export const FARE: Record<Taste, { feast: number; proper: number; plain: number }> = {
  measure: { feast: 3, proper: 6, plain: -5 },
  thrift: { feast: -6, proper: 2, plain: 8 },
  glutton: { feast: 12, proper: -6, plain: -15 },
};
/** What Vitellius' hosts spent on a single spread: four hundred thousand sesterces. */
export const VITELLIUS_FEAST = 100_000;
export const FEAST_MIN = 20_000;
export const PROPER_MIN = 2_000;
export const PLAIN = 300;
export const FEAST = { dignitas: 4, trad: -3 };
export const PLAIN_FX = { dignitas: -2, trad: 2 };

// ————— who is at the table —————
/** the Nero of the AD 68 start is seated without a history key (circus.ts), so know him by name */
const histOf = (p?: Person): string | undefined => p?.hist ?? (p && p.praenomen === 'Nero' && p.nomen === 'Claudius' ? 'nero_f' : undefined);
const NAMES: Record<string, string> = {
  tiberius_c: 'Tiberius', caligula: 'Gaius', claudius_e: 'Claudius', nero_f: 'Nero', otho: 'Otho', vitellius: 'Vitellius', vespasian: 'Vespasian',
  titus: 'Titus', domitian: 'Domitian', nerva: 'Nerva', trajan_f: 'Trajan', hadrian: 'Hadrian', antoninus: 'Antoninus', marcus: 'Marcus',
  commodus: 'Commodus', pertinax: 'Pertinax', severus: 'Severus', caracalla: 'Caracalla', severus_a: 'Alexander',
  carus: 'Carus', carinus: 'Carinus', diocletian_r: 'Diocletian',
};
export function caesarName(s: GameState, pr?: Person): string {
  if (!pr) return 'Caesar';
  const h = histOf(pr);
  if (h === 'octavian') return s.year >= -27 ? 'Augustus' : 'Caesar';
  return (h && NAMES[h]) || shortName(pr);
}
const poss = (name: string) => (name.endsWith('s') ? `${name}'` : `${name}'s`);

const MANNER_OF: Record<string, Manner> = { octavian: 'augustus', tiberius_c: 'closed', hadrian: 'closed', caligula: 'cruel', vitellius: 'cruel', trajan_f: 'humane', titus: 'humane' };
export function mannerOf(pr?: Person): Manner {
  if (!pr) return 'closed';
  const h = histOf(pr);
  if (h && MANNER_OF[h]) return MANNER_OF[h];
  const t = pr.traits;
  if (t.includes('wrathful') || t.includes('deceitful')) return 'cruel';
  if (['honest', 'pious', 'calm', 'generous', 'stoic'].some((x) => t.includes(x))) return 'humane';
  return 'closed';
}
const TASTE_OF: Record<string, Taste> = { octavian: 'measure', tiberius_c: 'thrift', caligula: 'glutton', nero_f: 'glutton', vitellius: 'glutton' };
export function tasteOf(pr?: Person): Taste {
  if (!pr) return 'measure';
  const h = histOf(pr);
  if (h && TASTE_OF[h]) return TASTE_OF[h];
  if (pr.traits.includes('epicurean') || pr.traits.includes('drunkard')) return 'glutton';
  if (pr.traits.includes('stoic')) return 'thrift';
  return 'measure';
}

/** Caesar must be in Rome to dine there: not on a dated journey or in a year the sources put him in his camps or at his
 *  court abroad (data/itinera.ts caesarAwayAt, R470), nor in the years below. */
export function caesarInRome(s: GameState, pr: Person): boolean {
  const h = histOf(pr), y = s.year;
  if (y >= LATE_COURT) return h === 'maxentius';
  if (caesarAwayAt(y, s.month, h)) return false;
  if (h === 'tiberius_c') return y < 26;
  if (h === 'trajan_f') return y < 114;
  if (h === 'marcus') return !((y >= 170 && y <= 175) || y >= 179);
  if (h === 'severus') return !((y >= 198 && y <= 201) || y >= 208);
  if (h === 'maximinus') return false;
  if (h === 'vespasian') return !(y === 69 || (y === 70 && s.month < 6));
  if (pr.cognomen === 'Galba') return !(y === 68 && s.month < 9);
  return true;
}

/** A consular or praetorian senator in Rome, rich, whom the reigning Caesar regards well, and not yet his host this reign. */
export function canHost(s: GameState): boolean {
  const pc = player(s), pr = reigningPrinceps(s);
  if (!pr || pc.exiled || !s.player.inRome || !pc.senator || pr.familyId === s.playerFamilyId) return false;
  if (!hasHeld(pc, 'praetor') && !hasHeld(pc, 'consul')) return false;
  if (s.player.money < RICH || s.sflags.convivaOf === pr.id) return false;
  if (pr.opinion < (histOf(pr) === 'vitellius' ? 0 : REGARD) && !isAmicus(s)) return false;
  return caesarInRome(s, pr);
}

/** The other senators who might be on your couches that night. */
const guests = (s: GameState, pr: Person) => Object.values(s.people).filter((p) => p.alive && !p.exiled && p.senator && p.gender === 'm'
  && p.id !== s.playerId && p.id !== pr.id && p.familyId !== s.playerFamilyId && p.familyId !== pr.familyId);

/** The ways the evening opens: one is chosen when the dinner is queued, never the one used last. */
export const OPENINGS: ((n: string) => string)[] = [
  (n) => `A freedman from the Palatine has been to look over your dining room, taste your wine and ask who else will be on the couches: ${n} is to dine with you.`,
  (n) => `For a month your house has talked of nothing else. Your steward has hired cooks, borrowed silver from your friends, counted the couches twice and had the floors strewn with fresh sawdust: ${n} is to dine with you.`,
  (n) => `Soldiers of the Guard have been through your house, opening cupboards and looking behind the hangings. The whole street knows why: ${n} is to dine with you, and half the Senate will want to know what was said.`,
  (n) => `Three senators have asked you for a place on your couches, and one has offered to lend you his cook. The whole city knows that ${n} is to dine at your house.`,
];
function chooseOpening(s: GameState): number {
  const last = s.flags.convivaOpen;
  const v = pick(s, OPENINGS.map((_, i) => i).filter((i) => i !== last));
  s.flags.convivaOpen = v;
  return v;
}

/** Monthly: a man fit to have Caesar to dinner may find Caesar coming, once in a reign. */
export function convivaCaesarMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled || !canHost(s)) return;
  if (s.flags.convivaAt !== undefined && s.stats.monthsPlayed - s.flags.convivaAt < GAP) return;
  const pr = reigningPrinceps(s)!;
  const h = histOf(pr);
  if (!chance(s, h === 'vitellius' ? VITELLIUS_CHANCE : CHANCE)) return;
  const pool = guests(s, pr);
  const kinds: { id: Kind; w: number }[] = h === 'vitellius' ? [{ id: 'fare', w: 1 }] : [
    { id: 'crystal', w: s.flags.convivaCrystal ? 0 : h === 'octavian' ? 8 : 4 },
    { id: 'gold', w: !pool.length ? 0 : h === 'claudius_e' ? 5 : 2 },
    { id: 'fare', w: h === 'octavian' || h === 'tiberius_c' || h === 'caligula' || h === 'nero_f' ? 3 : 2 },
  ];
  const kind = weightedPick(s, kinds, (k) => k.w)!.id;
  const ctx: Ctx = { pid: pr.id, v: chooseOpening(s) };
  if (kind === 'gold') ctx.tid = pick(s, pool).id;
  if (kind === 'crystal') s.flags.convivaCrystal = 1;
  s.flags.convivaAt = s.stats.monthsPlayed;
  s.sflags.convivaOf = pr.id;
  s.pending.push({ eventId: `conviva_${kind}`, ctx });
}

// ————— helpers for the scenes —————
const guest = (s: GameState, c: Ctx): Person | undefined => (c.pid !== undefined ? s.people[String(c.pid)] : reigningPrinceps(s));
const N = (s: GameState, c: Ctx) => caesarName(s, guest(s, c));
const opening = (s: GameState, c: Ctx) => OPENINGS[(Number(c.v) || 0) % OPENINGS.length](N(s, c));
const stillHere = (s: GameState, c: Ctx) => !!reigningPrinceps(s) && reigningPrinceps(s)!.id === String(c.pid) && s.player.inRome && !player(s).exiled;

const opHint = (s: GameState, c: Ctx, d: number) => `${poss(N(s, c))} opinion of you ${d ? sgn(d) : 'does not change'}`;
const tradHint = (s: GameState, d: number) => `standing with the ${factionName(s, 'optimates')} ${sgn(d)}`;
const loyalHint = (s: GameState, d: number) => (household(s).length ? `; your household's loyalty ${sgn(d)}` : '');

function caesarOp(s: GameState, c: Ctx, d: number, why: string): string {
  const pr = guest(s, c);
  if (!pr || !d) return '';
  addOpinion(pr, d, why);
  return `${poss(caesarName(s, pr))} opinion of you ${sgn(d)} → ${pr.opinion}`;
}
/** Seneca: everyone hated Vedius worse than his own slaves did. Your slaves and freedmen watch what you do with the boy. */
function loyalty(s: GameState, d: number): string {
  const hh = household(s);
  if (!hh.length) return '';
  for (const x of hh) x.loyalty = clamp(x.loyalty + d, 0, 100);
  return `your household's loyalty ${sgn(d)}`;
}
function chronicle(s: GameState, c: Ctx, more = ''): void {
  s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} had ${N(s, c)} to dinner${more}.`);
}

/** The story everyone at the table knows (Vedius died in 15 BC; his dinner with Augustus came before). */
function vediusLine(s: GameState, pr?: Person): string {
  if (s.year < -15) return '';
  if (histOf(pr) === 'octavian') return ' Every guest knows what happened at Vedius Pollio\'s, where a boy who broke a crystal cup was ordered thrown to the lampreys, and every guest knows what the man on your middle couch did then.';
  return ` Every guest knows the story of Vedius Pollio, who ordered a boy thrown to his lampreys for a broken crystal cup with ${s.year > 14 ? 'the deified Augustus' : 'Augustus'} at his table, and what Augustus did then.`;
}
function faceLine(s: GameState, pr?: Person): string {
  const n = caesarName(s, pr), h = histOf(pr);
  if (h === 'tiberius_c') return ' No one at the table can read Tiberius\' face; no one ever can.';
  if (h === 'hadrian') return ' Hadrian is a man of many moods, and nobody at the table can tell which one this is.';
  const m = mannerOf(pr);
  if (m === 'cruel') return ` ${n} is watching you over the rim of his cup, and smiling.`;
  if (m === 'closed') return ` ${poss(n)} face shows nothing at all.`;
  return ` ${n} has set down his cup.`;
}

const smashOp = (m: Manner): number | undefined => (m === 'closed' ? undefined : SMASH_OP[m]);
function lampreyHint(s: GameState, c: Ctx): string {
  const m = mannerOf(guest(s, c)), n = N(s, c);
  const what = m === 'augustus' ? `${n} will have the boy let go, every crystal cup in your house broken before his eyes (${fmtMoney(-crystalValue(s))} denarii) and your fishpond filled in`
    : m === 'humane' ? `${n} will ask you for the boy's life, and you will give it`
    : m === 'cruel' ? `The boy dies, and ${n} enjoys it`
    : `The boy dies, and ${n} watches without a word`;
  return `${what}: ${opHint(s, c, CUP[m].lampreys)}; dignitas ${sgn(LAMPREYS.dignitas)}; ${tradHint(s, LAMPREYS.trad)}${loyalHint(s, LAMPREYS.loyalty)}`;
}
function smashHint(s: GameState, c: Ctx): string {
  const m = mannerOf(guest(s, c)), n = N(s, c), d = smashOp(m);
  const how = d === undefined ? `Intrigue check ${pct(readOdds(s))}: ${n} takes it as grace (${poss(n)} opinion of you ${sgn(SMASH_READ.grace)}), otherwise as a lesson read to him (${sgn(SMASH_READ.rebuke)})`
    : m === 'cruel' ? `${n} takes it as a lesson read to him: ${opHint(s, c, d)}` : opHint(s, c, d);
  return `${fmtMoney(-crystalValue(s))} denarii (every crystal cup in your house); ${how}; dignitas ${sgn(SMASH.dignitas)}; ${tradHint(s, SMASH.trad)}${loyalHint(s, SPARED)}`;
}

const thief = (s: GameState, c: Ctx): Person | undefined => (c.tid !== undefined ? s.people[String(c.tid)] : undefined);
const T = (s: GameState, c: Ctx) => { const t = thief(s, c); return t ? shortName(t) : 'your guest'; };
const houseOf = (s: GameState, c: Ctx) => { const t = thief(s, c); const f = t ? s.families[t.familyId] : undefined; return f ? `the ${gentes(f.nomen)}` : 'his house'; };
const isClaudius = (s: GameState, c: Ctx) => histOf(guest(s, c)) === 'claudius_e';
const jestOp = (s: GameState, c: Ctx) => (isClaudius(s, c) ? JEST.claudius : JEST.caesar);
/** After AD 54 the earthenware cup is known as the deified Claudius' joke. */
const claudiusNote = (s: GameState, c: Ctx) => (isClaudius(s, c) ? ' It is just the kind of trick Claudius plays on his own guests.' : s.year > 54 ? ' The trick is the deified Claudius\' own.' : '');

const isVitellius = (s: GameState, c: Ctx) => histOf(guest(s, c)) === 'vitellius';
const isTiberius = (s: GameState, c: Ctx) => histOf(guest(s, c)) === 'tiberius_c';
const isAugustus = (s: GameState, c: Ctx) => histOf(guest(s, c)) === 'octavian';
/** A feast to be talked of: a tenth of what you have (Vitellius' price for Vitellius); a proper dinner, a fiftieth. */
export const feastCost = (s: GameState, c: Ctx) => (isVitellius(s, c) ? VITELLIUS_FEAST : Math.max(FEAST_MIN, Math.round((Math.max(0, s.player.money) * 0.1) / 1000) * 1000));
export const properCost = (s: GameState) => Math.max(PROPER_MIN, Math.round((Math.max(0, s.player.money) * 0.02) / 100) * 100);
function fareNote(s: GameState, pr?: Person): string {
  const n = caesarName(s, pr), h = histOf(pr);
  if (h === 'octavian') return ` At his own table ${n} serves three courses, or six when he is most lavish, and eats little of them: coarse bread, small fish, cheese pressed by hand, green figs. He refuses almost no one who asks him to dinner, and he notices what he is given.`;
  if (h === 'tiberius_c') return ' Tiberius, to set the city an example of thrift, serves yesterday\'s half-eaten dishes at his own formal dinners, and half a boar, saying it has all the same parts as a whole one.';
  if (h === 'caligula') return ' Gaius drinks pearls dissolved in vinegar and sets loaves and meats of gold before his own guests: a man, he says, should be either frugal or Caesar.';
  if (h === 'nero_f') return ' Nero has his friends give him dinners: one of them spent four million sesterces on a single dinner, and another more than that on a dinner of roses.';
  const t = tasteOf(pr);
  if (t === 'glutton') return ` ${n} is known for the length of his dinners, and he will expect yours to be talked of.`;
  if (t === 'thrift') return ` ${n} keeps a plain table himself, and the city knows it.`;
  return ` ${n} likes a good dinner and dislikes a vulgar one.`;
}

const EV: Record<string, EventDef> = {
  conviva_crystal: {
    id: 'conviva_crystal', image: '🍷', title: () => 'The Crystal Cup',
    valid: stillHere,
    text: (s, c) => {
      const pr = guest(s, c), n = caesarName(s, pr);
      return `${opening(s, c)}\n\nNow he is on your middle couch in the place of honour, and the wine is going round. As the boy who pours reaches past ${n} for a cup, one of your cups of rock crystal slips from his fingers and breaks on the floor. The room goes silent.${vediusLine(s, pr)} Your lampreys are in the pond in the garden court, some of them as long as a man's arm. The boy is on his knees, looking not at you but at ${n}.${faceLine(s, pr)}`;
    },
    options: [
      { label: 'Throw him to the lampreys.', hint: lampreyHint,
        effect: (s, c) => {
          const m = mannerOf(guest(s, c)), n = N(s, c), d = CUP[m].lampreys;
          const after = [fx.dignitas(s, LAMPREYS.dignitas), fx.standing(s, 'optimates', LAMPREYS.trad), loyalty(s, LAMPREYS.loyalty)];
          if (m === 'augustus') {
            const v = crystalValue(s);
            chronicle(s, c, ', and Augustus had every crystal cup in the house broken and the fishpond filled in');
            return fx.join(`You give the order. The boy twists out of the steward's hands and throws himself at ${poss(n)} feet, begging only to die some other way than as food for fish. ${n} has him let go. Then he sends for every crystal cup in your house and has them broken on the floor in front of him, one after another, and orders your fishpond filled in. No one at the table speaks to you again that night`,
              fx.money(s, -v), caesarOp(s, c, d, 'You would have fed a slave to your lampreys at his dinner'), ...after);
          }
          chronicle(s, c, m === 'humane' ? '' : ', and threw a slave to his lampreys for a broken crystal cup');
          const text = m === 'humane' ? `You give the order. The boy twists out of the steward's hands and throws himself at ${poss(n)} feet. ${n} asks you, quietly, for the boy's life, and you give it, because no one refuses Caesar. He talks to the man on his other side for the rest of the evening`
            : m === 'cruel' ? `You give the order. ${n} rises with his cup in his hand, walks out to the edge of the pond to watch, and comes back laughing. Your other guests do not laugh. By morning the story is all over Rome`
            : `You give the order. ${n} watches it done without a word and holds out his cup for more wine. No one knows what he thought of it; by morning the whole city knows what you did`;
          return fx.join(text, caesarOp(s, c, d, m === 'cruel' ? 'You fed a slave to your lampreys for him to watch' : 'You would have fed a slave to your lampreys at his dinner'), ...after);
        } },
      { label: 'Have him flogged.', hint: (s, c) => opHint(s, c, CUP[mannerOf(guest(s, c))].flog),
        effect: (s, c) => {
          const m = mannerOf(guest(s, c)), n = N(s, c);
          chronicle(s, c);
          const text = m === 'cruel' ? `The boy is taken out to the kitchen. ${n} listens to the lash with his head on one side, as if to music`
            : m === 'closed' ? `The boy is taken out, and the lash can be heard from the kitchen. ${n} does not seem to hear it.`
            : `The boy is taken out, and the lash can be heard from the kitchen. A master may beat his own slave; ${n} says nothing, and looks at you a little longer than before`;
          return fx.join(text, caesarOp(s, c, CUP[m].flog, 'You had a slave flogged at his dinner'));
        } },
      { label: 'Pardon him.', hint: (s, c) => `${opHint(s, c, CUP[mannerOf(guest(s, c))].pardon)}${loyalHint(s, SPARED)}`,
        effect: (s, c) => {
          const m = mannerOf(guest(s, c)), n = N(s, c);
          chronicle(s, c);
          const text = m === 'cruel' ? `You tell the boy to sweep up the pieces and bring another cup. ${n} remarks to the table that your slaves must love you very much, and the table laughs because he does`
            : m === 'closed' ? `You tell the boy to sweep up the pieces and bring another cup. ${n} says nothing, but his eyes follow the boy out`
            : m === 'augustus' ? `You tell the boy to sweep up the pieces and bring another cup. ${n} nods, as if you had passed a test you did not know you were sitting`
            : `You tell the boy to sweep up the pieces and bring another cup. ${n} lifts his own cup to you`;
          return fx.join(text, caesarOp(s, c, CUP[m].pardon, 'You pardoned a slave who broke your crystal'), loyalty(s, SPARED));
        } },
      { label: 'Smash your own crystal before Caesar can speak.', hint: smashHint,
        effect: (s, c) => {
          const m = mannerOf(guest(s, c)), n = N(s, c), v = crystalValue(s);
          const d = smashOp(m) ?? (fx.roll(s, readOdds(s)) ? SMASH_READ.grace : SMASH_READ.rebuke);
          const took = d > 0 ? (m === 'augustus' ? ` ${n} looks at you a long while, then laughs and lifts his cup to you.` : ` ${n} looks at the pieces, then at you, and inclines his head.`)
            : ` ${n} smiles thinly. He knows a lesson when one is read to him at another man's table, and he does not care to be taught.`;
          chronicle(s, c, ', and broke all his crystal before him rather than punish a slave for one cup');
          return fx.join(`Before ${n} can open his mouth, you send for every crystal cup in the house and break them yourself on the floor in front of him, one after another: no cup in your house is worth a man. The boy is sent to the kitchen, alive.${took}`,
            fx.money(s, -v), caesarOp(s, c, d, d > 0 ? 'You broke your own crystal to spare a slave' : 'You read him a lesson at your table'), fx.dignitas(s, SMASH.dignitas), fx.standing(s, 'optimates', SMASH.trad), loyalty(s, SPARED));
        } },
    ],
  },
  conviva_gold: {
    id: 'conviva_gold', image: '🍷', title: () => 'The Gold Cup',
    valid: (s, c) => stillHere(s, c) && !!thief(s, c)?.alive && !thief(s, c)!.exiled,
    text: (s, c) => `${opening(s, c)}\n\nNow he is on your middle couch, and the second course is going round. Your steward bends to your ear: ${T(s, c)}, the senator on the couch across from yours, has slipped one of your gold cups under the napkin in his lap. The steward saw it go. ${T(s, c)} is telling ${N(s, c)} about his vines, and his napkin sits a little high.`,
    options: [
      { label: 'Have the cup taken back from him, there at table.',
        hint: (s, c) => `You keep the cup; ${poss(T(s, c))} opinion of you ${sgn(SHAMED.thief)} and ${houseOf(s, c)} ${sgn(SHAMED.house)}; ${opHint(s, c, EXPOSE_OP[mannerOf(guest(s, c))])}; ${tradHint(s, SHAMED.trad)}`,
        effect: (s, c) => {
          const t = thief(s, c)!, n = N(s, c), m = mannerOf(guest(s, c));
          addOpinion(t, SHAMED.thief, 'You had your gold cup taken back from him at your table');
          addRelation(s, t.familyId, SHAMED.house);
          chronicle(s, c);
          const watch = m === 'cruel' ? `${n} enjoys every moment of it` : m === 'closed' ? `${n} watches it all without a word` : `${n} looks at his plate until it is over`;
          return fx.join(`At a word from you the steward lifts ${poss(T(s, c))} napkin, and there is the cup. ${T(s, c)} says it must have fallen into his lap; nobody believes him, and ${watch}`,
            `${poss(T(s, c))} opinion of you ${sgn(SHAMED.thief)}`, `${houseOf(s, c)} ${sgn(SHAMED.house)}`, caesarOp(s, c, EXPOSE_OP[m], 'You had a guest shamed at your table'), fx.standing(s, 'optimates', SHAMED.trad));
        } },
      { label: 'Say nothing, and count the cup lost.', hint: () => `${fmtMoney(-GOLD_CUP)} denarii (the cup goes home with him); no one is offended`,
        effect: (s, c) => { chronicle(s, c); return fx.join(`You let the cup go home with him. At the door he thanks you warmly for the evening`, fx.money(s, -GOLD_CUP)); } },
      { label: 'Ask him to dine again tomorrow, and set an earthenware cup before him.',
        hint: (s, c) => `${fmtMoney(-GOLD_CUP)} denarii (he keeps the cup); ${poss(T(s, c))} opinion of you ${sgn(JEST.thief)}; dignitas ${sgn(JEST.dignitas)}; ${opHint(s, c, jestOp(s, c))}${isClaudius(s, c) ? ' (the jest is just the kind he loves)' : ''}`,
        effect: (s, c) => {
          const t = thief(s, c)!, n = N(s, c);
          addOpinion(t, JEST.thief, 'You served him on earthenware');
          chronicle(s, c);
          return fx.join(`You say nothing that night. The next evening you ask ${T(s, c)} to dine again, and when the wine goes round every guest drinks from silver but ${T(s, c)}, before whom your steward sets a cup of common red clay. By the end of the week the story has reached ${n}.${claudiusNote(s, c)}`,
            fx.money(s, -GOLD_CUP), `${poss(T(s, c))} opinion of you ${sgn(JEST.thief)}`, fx.dignitas(s, JEST.dignitas), caesarOp(s, c, jestOp(s, c), 'Your earthenware jest'));
        } },
    ],
  },
  conviva_fare: {
    id: 'conviva_fare', image: '🏺', title: (s, c) => `${N(s, c)} Comes to Dinner`,
    valid: stillHere,
    text: (s, c) => (isVitellius(s, c)
      ? 'A runner comes from the Palatine at dawn: Vitellius will dine with you today. He eats four times a day, breakfast, lunch, dinner and a drinking bout after, and has himself asked to a different house for each: this morning one senator gives him breakfast, at noon another gives him lunch, and tonight he comes to you. No such spread has yet cost its host less than four hundred thousand sesterces, which is a hundred thousand denarii. Your cook is waiting to hear what you will set before him.'
      : `${opening(s, c)}\n\nYour cook stands in the doorway with his tablets, waiting to hear what you will set before ${N(s, c)}.${fareNote(s, guest(s, c))}`),
    options: [
      { label: 'Give him a feast the city will talk of for a year.',
        labelFn: (s, c) => (isVitellius(s, c) ? 'Spend what Vitellius expects: four hundred thousand sesterces.' : 'Give him a feast the city will talk of for a year.'),
        hint: (s, c) => `${fmtMoney(-feastCost(s, c))} denarii; ${opHint(s, c, FARE[tasteOf(guest(s, c))].feast)}; dignitas ${sgn(FEAST.dignitas)}; ${tradHint(s, FEAST.trad)}`,
        blocked: (s, c) => (s.player.money < feastCost(s, c) ? `You need ${fmtMoney(feastCost(s, c))} denarii` : null),
        effect: (s, c) => {
          const pr = guest(s, c), n = N(s, c), t = tasteOf(pr), cost = feastCost(s, c);
          const text = isVitellius(s, c) ? 'The cooks work through the night. Vitellius arrives flushed from his lunch, eats every dish set before him and sends for more, and at midnight is carried off to a drinking bout at another house. You will be paying the fishmongers until the spring'
            : t === 'glutton' ? `${n} reclines from the ninth hour to midnight, through course after course, and goes home in a litter, delighted. Rome talks of nothing else for a month`
            : t === 'thrift' ? `${n} looks down the table at dish after dish and asks what it all cost. He does not stay for the dessert. Rome talks of the dinner for a month, and so, you fear, does he`
            : isAugustus(s, c) ? `${n} eats a little of everything, praises your cook and leaves early. Rome talks of the dinner for a month; he does not`
            : `${n} reclines from the ninth hour to midnight and goes home pleased. Rome talks of nothing else for a month`;
          chronicle(s, c);
          return fx.join(text, fx.money(s, -cost), caesarOp(s, c, FARE[t].feast, 'The feast you gave him'), fx.dignitas(s, FEAST.dignitas), fx.standing(s, 'optimates', FEAST.trad));
        } },
      { label: 'Three courses, or six at most, and the best wine in the house.',
        hint: (s, c) => `${fmtMoney(-properCost(s))} denarii; ${opHint(s, c, FARE[tasteOf(guest(s, c))].proper)}`,
        blocked: (s) => (s.player.money < properCost(s) ? `You need ${fmtMoney(properCost(s))} denarii` : null),
        effect: (s, c) => {
          const n = N(s, c), t = tasteOf(guest(s, c)), cost = properCost(s);
          const text = isAugustus(s, c) ? 'Three courses and good talk, as at his own table. Augustus stays later than anyone expected and is the best company on the couches'
            : t === 'glutton' ? `${n} picks at the three courses, asks whether there are more, and leaves early`
            : `Three courses, good wine and good talk. ${n} goes home content`;
          chronicle(s, c);
          return fx.join(text, fx.money(s, -cost), caesarOp(s, c, FARE[t].proper, 'The dinner you gave him'));
        } },
      { label: 'An ordinary dinner, as on any other day.',
        labelFn: (s, c) => (isTiberius(s, c) ? 'Yesterday\'s dishes, and half a boar.' : 'An ordinary dinner, as on any other day.'),
        hint: (s, c) => `${fmtMoney(-PLAIN)} denarii; ${opHint(s, c, FARE[tasteOf(guest(s, c))].plain)}; dignitas ${sgn(PLAIN_FX.dignitas)}; ${tradHint(s, PLAIN_FX.trad)}`,
        effect: (s, c) => {
          const n = N(s, c), t = tasteOf(guest(s, c));
          const text = isAugustus(s, c) ? 'Bread, a little fish, cheese and figs, as on any other day. At the door, as you wish him goodnight, Augustus leans close and murmurs: "I did not think I was such a close friend of yours." Then he is gone'
            : isTiberius(s, c) ? 'Yesterday\'s dishes and half a boar. Tiberius eats without a word of complaint, which from him is warm praise'
            : isVitellius(s, c) ? 'Vitellius looks at the table, then at you, and leaves before the second course for a house that knows how to feed an emperor'
            : t === 'glutton' ? `${n} looks at the table, then at you, and leaves before the second course`
            : t === 'thrift' ? `An ordinary dinner. ${n} eats it without comment, and seems to like you the better for it`
            : `An ordinary dinner. ${n} is polite about it, which is worse than if he were not`;
          chronicle(s, c);
          return fx.join(text, fx.money(s, -PLAIN), caesarOp(s, c, FARE[t].plain, 'The dinner you gave him'), fx.dignitas(s, PLAIN_FX.dignitas), fx.standing(s, 'optimates', PLAIN_FX.trad));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
