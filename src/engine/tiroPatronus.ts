// The great man's apprentice: the tirocinium fori. When a young Roman put on the toga of manhood he was placed with an
// eminent man to learn public life. Cicero's father took him to Q. Mucius Scaevola the Augur the day he assumed the toga,
// so that he should never leave the old man's side, and when the Augur died he went to Scaevola the pontifex (Cicero,
// De Amicitia 1); the Augur taught by answering the men who came to consult him on the law (Brutus 306). Caelius Rufus
// was put in Cicero's charge and Crassus' (Pro Caelio 9-10); Tacitus followed Aper and Secundus to the courts and to
// their homes (Dialogus 2). The young man stood at the morning salutatio, followed his man to the Forum, took notes,
// carried letters, canvassed for his friends (Q. Cicero, Commentariolum Petitionis, on the young men and the escort that
// walk with a candidate), and when he stood himself, his patron commended him: Cicero's letters of commendation fill a
// whole book (Ad Familiares 13). Under the emperors it went on: Corellius Rufus was Pliny's guide (Pliny, Letters 4.17),
// and Verginius Rufus, his guardian, supported him as a candidate (2.1); Pliny went round the houses for his own protégé
// (2.9), and the great read their works to invited friends (1.13). At a funeral a son or a kinsman spoke (Polybius 6.53),
// but when Sulla's son was a boy the best orator of the day gave the speech (Appian, Civil Wars 1.106).
//
// The module adds the PATRON on top of the monthly 'tirocinium' action (actions.ts), the old man's own pupils (elder.ts,
// decisionsMore.ts 'tirocinium_fori') and a son's apprenticeship (household.ts). From 16 to 23, not yet a senator, in Rome:
// two or three named men offer to take you (sflags.tiroPatron, owned by sflags.tiroOf). Each season he sets a task (one
// a season, never in two months running, none of the last three again). When you first stand for office his house
// endorses you: the candidacy's endorsements, which elections.ts already counts. At 24, a senator, or in office, he lets
// you go with a letter of commendation. If he dies, you may speak at his funeral; if he is condemned, you stand by him or
// step away. Diocletian's accession (AD 284) ends it: from then a career is made at the emperor's court and in his armies.
import { MASTERS } from './masters';
import { pollYear, toPolls } from './romanYear';
import { isFreedman } from './libertusState';
import type { GameState, Person, Faction } from './types';
import { isFastiMan } from './fasti';
import { EVENTS, type EventDef, type EventOption } from './events';
import { chance, clamp, rand } from './rng';
import { talkAfter } from './sermo';
import { dealMagnus, foreseen } from './magnus';
import { magnusOf, memToken, openLine, remember, seenOf, speech } from './magnusState';
import { tellMore, told } from './told';
import { ERRANDS } from '../data/toldTexts';
import * as fx from './effects';
import { freshlyDead, addOpinion, addRelation, age, fullName, hasHeld, log, player, servedUnder, sgn, shortName, stat, yearLabel } from './util';
import { factionName, imperialNames } from './factionNames';
import { isWard } from './childState';
import { togaNew } from './station';
import { awayFromRome, inRomeNow, stateEnemy } from './presence';
import { candidateScore, eligibility, senateChooses, winChance } from './elections';
import { OFFICES } from '../data/offices';
import { inUse } from '../data/datedThings';
import { dayInstead } from './cotidieState';
import { courtDay } from './diesForensis';
import { figureOf } from '../data/contemporaries';
import { waits } from './primordiaState';
import { hisHour } from './horaSua';

type Ctx = Record<string, string | number>;

/** Diocletian's accession: no new patrons, tasks or commendations from this year. */
export const TIRO_END = 284;
export const TIRO_MIN_AGE = 16;
export const TIRO_MAX_AGE = 23;
/** The apprenticeship ends at this age (or with a seat in the Senate, or an office). */
export const GRADUATE_AGE = 24;
/** The chance of a task in the first, second and last month of a season: it always lands in the season. */
export const TASK_CHANCE = [0.35, 0.55, 1];
/** Choosing him. */
export const TAKE = { opinion: 10, standing: 3, influence: 1 };
/** Months before the offer comes again, after you said no, or after you lost a patron. */
export const ASK_AGAIN = 12;
export const AFTER_LOSS = 3;
/** Months a patron may be out of Rome before his pupil is free of him. */
export const GONE_MONTHS = 12;
/** The escort to the Forum adds this to your canvass. */
export const DEDUCTIO_EFFORT = 3;
export const DEDUCTIO_MIN_OPINION = 40;
export const DEDUCTIO_COST = -5;
export const OWN_NAME = { dignitas: 2, opinion: -3 };
export const STAND_BY = { opinion: 15, house: 10, foes: -4, dignitas: 1 };
export const STEP_AWAY = { opinion: -30, house: -10 };
export const FUNERAL = { win: { popularity: 3, dignitas: 3, house: 10 }, lose: { dignitas: 1, stress: 3, house: 5 }, walk: { dignitas: 1, house: 5 }, away: { house: -5 } };

const pct = (x: number) => `${Math.round(x * 100)}%`;
const P = (s: GameState, c: Ctx): Person => s.people[String(c.pid)];
export const patron = (s: GameState): Person | undefined => (s.sflags.tiroPatron ? s.people[s.sflags.tiroPatron] : undefined);
const republic = (s: GameState) => s.year < -27 && !imperialNames(s);

// ——— Odds: the same helper in every hint and every effect ———
export const notesOdds = (s: GameState) => fx.checkChance(s, 'learning', 8);
/** Watching him speak teaches only if he speaks better than you (as the monthly action: actions.ts tiroLearnChance). */
export const watchOdds = (s: GameState, p: Person) => { const d = stat(p, 'oratory') - stat(player(s), 'oratory'); return d > 0 ? Math.min(0.9, 0.5 + d * 0.05) : 0; };
export const slipOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 9);
export const sealOdds = (s: GameState) => fx.checkChance(s, 'intrigue', 10);
export const namesOdds = (s: GameState) => fx.checkChance(s, 'learning', 9);
export const troublesOdds = (s: GameState) => fx.checkChance(s, 'oratory', 7);
export const witOdds = (s: GameState) => fx.checkChance(s, 'oratory', 10);
export const verseOdds = (s: GameState) => fx.checkChance(s, 'learning', 8);
export const responsaOdds = (s: GameState) => fx.checkChance(s, 'learning', 9);
export const askOdds = (s: GameState) => fx.checkChance(s, 'oratory', 8);
export const accountsOdds = (s: GameState) => fx.checkChance(s, 'stewardship', 9);
export const shoutOdds = (s: GameState) => fx.checkChance(s, 'oratory', 9);
export const shieldOdds = (s: GameState) => fx.checkChance(s, 'martial', 8);
export const critiqueOdds = (s: GameState) => fx.checkChance(s, 'learning', 10);
export const tavernOdds = (s: GameState) => fx.checkChance(s, 'martial', 7);
export const canvassOdds = (s: GameState) => fx.checkChance(s, 'oratory', 8);
export const officeOdds = (s: GameState) => fx.checkChance(s, 'stewardship', 8);
export const readOdds = (s: GameState) => fx.checkChance(s, 'learning', 7);
export const eulogyOdds = (s: GameState) => fx.checkChance(s, 'oratory', 8);

/** A season: winter (December to February), spring, summer, autumn; December counts with the next year's winter. */
export const seasonKey = (s: GameState) => (s.year + (s.month === 11 ? 1 : 0)) * 4 + Math.floor(((s.month + 1) % 12) / 3);
export const taskChance = (s: GameState) => TASK_CHANCE[(s.month + 1) % 3];

/** An index not among the last `keep` chosen under this key (stored in flags `${key}_1`…). */
function fresh(s: GameState, key: string, n: number, keep: number, ok: (i: number) => boolean = () => true): number {
  const recent: number[] = [];
  for (let k = 1; k <= keep; k++) { const v = s.flags[`${key}_${k}`]; if (v !== undefined) recent.push(v); }
  const all = Array.from({ length: n }, (_, i) => i).filter(ok);
  let pool = all.filter((i) => !recent.includes(i));
  for (let k = recent.length - 1; !pool.length && k > 0; k--) pool = all.filter((i) => !recent.slice(0, k).includes(i)); // the one told longest ago first
  if (!pool.length) pool = all.length ? all : [0];
  const v = pool[Math.floor(rand(s) * pool.length)];
  for (let k = keep; k > 1; k--) { const prev = s.flags[`${key}_${k - 1}`]; if (prev !== undefined) s.flags[`${key}_${k}`] = prev; }
  s.flags[`${key}_1`] = v;
  return v;
}

// ——— Who will take you ———

/** Living consulars and praetorians in Rome (not out governing a province), who do not dislike you: the action's picker. */
/** `had`: those he was offered before and did not take. They are not offered again, but for the man he has followed since (R728). */
export function candidates(s: GameState, had: readonly string[] = []): Person[] {
  const pc = player(s);
  const ok = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.senator && !p.exiled && p.id !== s.playerId && !s.families[p.familyId]?.isPlayer
    && p.offices.some((o) => o.office === 'consul' || o.office === 'praetor') && p.id !== s.princepsId && p.id !== s.sflags.pretender && inRomeNow(s, p) && !stateEnemy(s, p)
    && age(s, p) < 78 && p.opinion > -10 && (s.families[p.familyId]?.relation ?? 0) > -20 && p.familyId !== s.sflags.nemesis);
  const score = (p: Person) => (p.faction === pc.faction ? 30 : 0) + (s.families[p.familyId]?.relation ?? 0) * 0.5 + p.opinion * 0.5
    + (hasHeld(p, 'consul') ? 10 : 0) + (s.families[p.familyId]?.alliance ? 15 : 0) + p.dignitas / 50 + (p.id === s.sflags.prodigyPatron ? 40 : 0) + (servedUnder(s, p.id) ? 40 : 0);
  const sorted = ok.filter((p) => !had.includes(p.id) || followedOf(s)[p.id]).sort((a, b) => score(b) - score(a) || (a.id < b.id ? -1 : 1));
  // the man you have followed most is offered first; a save from before the months were counted by name offers the one who
  // thinks best of you
  const mine = followedMost(s, sorted);
  if (mine) return [mine, ...sorted.filter((p) => p !== mine)].slice(0, 3);
  if (followedMonths(s) > 0 && sorted.length) {
    const best = [...sorted].sort((a, b) => b.opinion - a.opinion || (a.id < b.id ? -1 : 1))[0];
    return [best, ...sorted.filter((p) => p !== best)].slice(0, 3);
  }
  return sorted.slice(0, 3);
}
/** The months at each man's heels, by his id (sflags.tiroMen, kept by the 'tirocinium' action for the man himself). */
export function followedOf(s: GameState): Record<string, number> {
  const [me, rest] = (s.sflags.tiroMen ?? '').split('|');
  if (me !== s.playerId || !rest) return {};
  return Object.fromEntries(rest.split(',').map((x) => { const i = x.lastIndexOf(':'); return [x.slice(0, i), Number(x.slice(i + 1))]; }));
}
MASTERS.followed = followedOf;
function followedMost(s: GameState, men: Person[]): Person | undefined {
  const n = followedOf(s);
  return men.filter((p) => n[p.id]).sort((a, b) => n[b.id] - n[a.id])[0];
}
/** Months spent this year and last at a great man's heels with the 'tirocinium' action. */
export const followedMonths = (s: GameState) => (s.flags[`tiro${s.year}`] ?? 0) + (s.flags[`tiro${s.year - 1}`] ?? 0);

/** A real consul of the lists who is no figure of the game has only the dice's gifts: what is known of him is told, or
 *  nothing is. The Mucii Scaevolae were the jurists of their age (Cicero, Brutus 145-155). */
const known = (s: GameState, p: Person): string | undefined =>
  (!isFastiMan(s, p.id) || p.hist ? undefined : p.nomen === 'Mucius' && p.cognomen === 'Scaevola' ? 'learned in the law, consulted in his own atrium' : '');
const SKILL = (p: Person, said: string[]): string => {
  const best = (['oratory', 'martial', 'learning', 'stewardship', 'intrigue'] as const).map((k) => [k, stat(p, k)] as const).sort((a, b) => b[1] - a[1])[0];
  if (best[1] < 9) return 'a careful man who keeps his friends';
  const ways = GIFTS[best[0]];
  const key = p.hist ?? shortName(p);
  const at = [...key].reduce((h, x) => (h * 31 + x.charCodeAt(0)) >>> 0, 7);
  const line = ways.map((_, i) => ways[(at + i) % ways.length]).find((w) => !said.includes(w)) ?? ways[at % ways.length];
  said.push(line);
  return line;
};
/** The same gift said of different men in different words: no two men of a year are "a man who knows every secret". */
const GIFTS: Record<'oratory' | 'martial' | 'learning' | 'stewardship' | 'intrigue', string[]> = {
  oratory: ['one of the best speakers in the courts', 'heard in silence whenever he gets up', 'a speaker people come in from the porticoes to hear'],
  martial: ['a hard soldier the legions trust', 'happier in camp than in the Senate', 'his old centurions still walk behind him to the Forum'],
  learning: ['learned in the law, consulted in his own atrium', 'a man who quotes the old statutes from memory', 'well read, and patient with people who are not'],
  stewardship: ['a shrewd manager of the treasury and of his estates', 'nobody has ever found a mistake in his accounts', 'careful with money, his own and the state\'s'],
  intrigue: ['a man who knows every secret in the Senate', 'he is seldom seen to hurry, and seldom surprised', 'people lower their voices when he comes by', 'he remembers who owes whom, and since when'],
};
/** What Rome says of the men history knows (R599): each his own line, and nothing that has not happened yet. */
const OWN: Record<string, string> = {
  fabius: 'he has never been seen to hurry, and Rome cannot decide whether to laugh', marcellus: 'he killed a king with his own hand, and hung up the armour',
  paullus: 'he quarrels with crowds, and they pay him back', varro: 'they say that his father was a butcher, and he does not deny it', cato_e: 'red hair, grey eyes, and an opinion of what your cook cost',
  laelius: 'Scipio\'s oldest friend; he speaks low, and the court leans forward to hear', aemilianus: 'he took Carthage, and does not talk about it', macedonicus: 'he has four sons, and tells other men to have more',
  pulcher: 'a Claudius: he explains it to nobody', nasica: 'he can say what the law is before you have finished asking', scaevola: 'he will play ball with you in the morning and tell you the law in the afternoon',
  opimius: 'he likes a list, and a thing finished', popillius: 'he keeps his voice down until it matters', philippus: 'he speaks best when he is angry, and he is often angry',
  drusus: 'he gives to everybody, and asks them to remember it', sulla: 'he dines with actors, and nobody has ever surprised him', crassus_o: 'he turns pale when he rises to speak; then nobody else in the room matters',
  scaurus: 'when he nods, the Senate has decided', catulus: 'he speaks a Latin so clean that people come only to hear that', cicero: 'he can make a jury weep and a witness laugh, and he will tell you so',
  pompey: 'he triumphed before he shaved, and he is waiting for you to mention it', crassus: 'he knows the price of your house, and of the one that is burning next to it', cato: 'he walks barefoot to court, and nobody dares ask him why',
  bibulus: 'he has been standing next to somebody more famous all his life', cremutius: 'he is writing down what happened, all of it', afer: 'the best voice in the courts, and nobody he has accused has slept well since',
  verginius: 'the legions offered him Rome, and he said no', frontinus: 'he can tell you how much water comes into the city, and who is stealing it', spurinna: 'he walks three miles every morning, at an age when other men are carried',
  pliny: 'he answers every letter the day it comes, and keeps the copies', tacitus: 'he says very little at dinner, and looks as if he will remember it',
};
/** What he is known for: his highest office and his gift. */
export function knownFor(p: Person, said: string[] = [], s?: GameState): string {
  const ranked = ['censor', 'consul', 'praetor'].find((o) => hasHeld(p, o)) ?? 'praetor';
  const year = Math.max(...p.offices.filter((o) => o.office === ranked).map((o) => o.year));
  const gift = (p.hist && OWN[p.hist]) ?? (s && known(s, p)) ?? SKILL(p, said);
  return `${OFFICES[ranked].name.toLowerCase()} in ${yearLabel(year)}${gift ? `; ${gift}` : ''}`;
}
const describe = (s: GameState, p: Person, said: string[]) => `${shortName(p)} (${factionName(s, p.faction)}, oratory ${stat(p, 'oratory')}): ${knownFor(p, said, s)}`;

// ——— His business, which the tasks fit ———

/** A son of his, 15 to 27, alive and in Rome. */
export function sonOf(s: GameState, p: Person): Person | undefined {
  return p.childrenIds.map((id) => s.people[id]).find((k) => !!k && k.alive && k.gender === 'm' && !k.exiled && k.id !== s.playerId && inRomeNow(s, k) && age(s, k) >= 15 && age(s, k) <= 27);
}
/** Who speaks over him: 1 a grown son of any age, 2 a grown kinsman of his house (his candidate of last year is one), 0 nobody. */
function speakerFor(s: GameState, p: Person): number {
  const men = Object.values(s.people).filter((k) => k.alive && k.gender === 'm' && !k.exiled && k.id !== p.id && k.id !== s.playerId && age(s, k) >= 15);
  if (men.some((k) => k.fatherId === p.id || p.childrenIds.includes(k.id))) return 1;
  return men.some((k) => k.familyId === p.familyId && k.familyId !== s.playerFamilyId) ? 2 : 0;
}
const RUNGS = ['military_tribune', 'quaestor', 'aedile', 'praetor'];
/** A man of his house who can stand this year, before the election: his candidate. */
export function hisCandidate(s: GameState, p: Person): { q: Person; office: string } | undefined {
  if (toPolls(s) <= 0) return undefined;
  for (const q of Object.values(s.people)) {
    if (q.familyId !== p.familyId || q.id === p.id || !q.alive || q.gender !== 'm' || q.exiled || q.id === s.playerId || !inRomeNow(s, q)) continue;
    const office = RUNGS.find((o) => eligibility(s, q, o).ok && (o === 'military_tribune' || !hasHeld(q, o)));
    if (office) return { q, office };
  }
  return undefined;
}
const OFFICE_WORK: Record<string, string> = {
  consul: 'He is consul, and his lictors clear the street before him. His secretary is drowning in dispatches from the provinces and the armies: he wants a young man he trusts to sort them before the Senate meets.',
  praetor: 'He is praetor, and sits on his tribunal in the Forum from morning to dusk. Petitioners crowd the steps: he wants someone to take their names and their papers in order, and to keep the cheats out.',
  censor: 'He is censor, and the roll of the citizens must be made again: every man\'s name, tribe, property and family. His clerks are behind, and he asks you to help check their lists.',
  aedile: 'He is aedile, and his games are a month away. Beasts, gladiators, painters and the men who sell the awnings all want paying, and he suspects half of them of cheating him.',
  tribune_plebs: 'He is tribune of the plebs, and by law his door stands open day and night to any citizen who needs help. He wants a young man at his bench to hear the petitions and sort the real from the mad.',
  quaestor: 'He is quaestor, keeping the treasury\'s accounts in the temple of Saturn, and the scribes there are a law unto themselves. He asks you to sit with him over the ledgers.',
  pontifex_maximus: 'As Pontifex Maximus he keeps the calendar and the records of the priests. He asks you to help his clerks copy the year\'s records.',
};
const unwell = (s: GameState, p: Person) => p.health < 45 || age(s, p) >= 70;

// ——— The monthly hook ———

function clearPatron(s: GameState, lostName?: string): void {
  if (lostName) s.sflags.tiroLost = lostName;
  delete s.sflags.tiroPatron;
  delete s.flags.tiroDone;
  delete s.flags.tiroGoneAt;
  s.flags.tiroNext = s.stats.monthsPlayed + AFTER_LOSS;
}

/** A man's first stand for office: a candidacy this year, before the vote, and no election of his own behind him. */
export function firstCandidacy(s: GameState): boolean {
  const c = s.player.candidacy;
  const pc = player(s);
  return !!c && c.year === pollYear(s) && toPolls(s) >= 0 && !(s.player.lastElection?.rows ?? []).some((r) => r.id === pc.id)
    && !pc.offices.some((o) => o.office !== 'military_tribune' || !imperialNames(s));
}

export function tiroPatronusMonthly(s: GameState): void {
  const pc = player(s);
  // a new head of the house does not inherit his father's patron, or his father's apprenticeship: a boy no more than a man (R834)
  if (s.sflags.tiroOf && s.sflags.tiroOf !== s.playerId) {
    for (const k of ['tiroPatron', 'tiroOf', 'tiroLost']) delete s.sflags[k];
    for (const k of ['tiroDone', 'tiroCommended', 'tiroNext', 'tiroTaskAt', 'tiroSeason', 'tiroTasks', 'tiroGoneAt']) delete s.flags[k];
  }
  if (s.gameOver || pc.exiled || !s.player.inRome || isWard(s)) return;
  // his patron's funeral does not wait for a quiet month: other scenes stood before it until he was told, half a year
  // later, that the man had been carried out without him (R570)
  const gone = s.sflags.tiroOf === s.playerId ? patron(s) : undefined;
  if (s.pending.length && !(gone && !gone.alive && freshlyDead(s, gone))) return;
  const p = patron(s);
  if (s.sflags.tiroPatron) {
    if (!p || !p.alive) {
      const name = p ? shortName(p) : 'your patron';
      // a death long past (you were abroad) is news, not a funeral
      // and a man killed in arms against the state has no funeral
      if (p && stateEnemy(s, p)) log(s, `${name}, who took you to the Forum when you were young, died an enemy of the state. There is no funeral to walk in, and his house keeps its shutters closed.`, 'bad');
      else if (p && freshlyDead(s, p)) s.pending.push({ eventId: 'tiro_funeral', ctx: { pid: p.id, o: fresh(s, 'tiroFunOpen', 3, 1), son: speakerFor(s, p) } });
      else log(s, `${name}, who took you to the Forum when you were young, is dead, and he was carried out without you.`, 'info');
      clearPatron(s, name);
      return;
    }
    if (p.exiled) {
      if (s.flags[`ver_told_${p.id}`] !== undefined) { clearPatron(s, shortName(p)); return; } // told already, while he was abroad (engine/versurae.ts ver_ruina)
      s.pending.push({ eventId: 'tiro_exile', ctx: { pid: p.id, o: fresh(s, 'tiroExOpen', 3, 1), foe: foesOf(s, p.faction) } });
      clearPatron(s, shortName(p));
      return;
    }
    if (p.id === s.princepsId) { log(s, `${shortName(p)} is Caesar now: the Palatine has no use for a young man's errands.`, 'info'); clearPatron(s); return; }
    if (stateEnemy(s, p)) {
      log(s, `${shortName(p)}, whose pupil you were, is in arms against the state. His door is shut, and you do not remind anyone how often you stood at it.`, 'bad');
      clearPatron(s, shortName(p));
      return;
    }
    // he is out of Rome: no errands, no commendation, until he is home; after a year a young man looks for another
    const gone = awayFromRome(s, p);
    if (gone) {
      s.flags.tiroGoneAt ??= s.stats.monthsPlayed;
      if (s.stats.monthsPlayed - s.flags.tiroGoneAt >= GONE_MONTHS) {
        log(s, `${shortName(p)}, whose pupil you are, has been a year away, ${gone}. You thank him by letter, and are free to follow another man.`, 'info');
        clearPatron(s, shortName(p));
      }
      return;
    }
    delete s.flags.tiroGoneAt;
    if (s.year < TIRO_END && !s.flags.tiroCommended && firstCandidacy(s)) {
      s.flags.tiroCommended = 1;
      s.pending.push({ eventId: 'tiro_commend', ctx: { pid: p.id } });
      return;
    }
    if (s.flags.tiroDone) return;
    if (age(s, pc) >= GRADUATE_AGE || pc.senator || pc.offices.length) {
      s.flags.tiroDone = 1;
      s.pending.push({ eventId: 'tiro_graduate', ctx: { pid: p.id, n: s.flags.tiroTasks ?? 0 } });
      return;
    }
    if (s.year >= TIRO_END) return; // no more errands, but he is let go as every young man was (R834)
    // one task a season, never in two months running
    if (s.flags.tiroSeason === seasonKey(s)) return;
    if (s.flags.tiroTaskAt !== undefined && s.stats.monthsPlayed - s.flags.tiroTaskAt < 2) return;
    if (!chance(s, taskChance(s))) return;
    const ok = TASKS.map((t) => t.ok(s, p));
    if (!ok.some(Boolean)) return;
    const i = fresh(s, 'tiroTask', TASKS.length, 8, (k) => ok[k]);
    const t = TASKS[i];
    s.flags.tiroSeason = seasonKey(s);
    s.flags.tiroTaskAt = s.stats.monthsPlayed;
    s.flags.tiroTasks = (s.flags.tiroTasks ?? 0) + 1;
    // the first errand is a day in court (engine/diesForensis.ts)
    if (courtDay(s, p)) return;
    // the second is an hour that only he could give (engine/horaSua.ts)
    if (s.flags.tiroTasks >= 2 && hisHour(s, p)) return;
    // a day at his side as this age had it, in the turn of an errand (data/dailyLife.ts)
    const day = dayInstead(s, 'mentor');
    if (day) { s.pending.push({ eventId: 'cotidie_magister', ctx: { pid: p.id, day } }); return; }
    s.pending.push({ eventId: t.id, ctx: { pid: p.id, o: fresh(s, 'tiroOpen', OPENINGS.length, 1), b: tellMore(s, t.id.slice(5), ERRANDS[t.id] ?? []), ...t.ctx(s, p) } });
    return;
  }
  // the offer: 16 to 23, a citizen in Rome and his own master, not yet in the Senate
  const a = age(s, pc);
  if (a < TIRO_MIN_AGE || !mayFollow(s)) return;
  if (waits(s, 'tiro') || (s.flags.tiroNext !== undefined && s.stats.monthsPlayed < s.flags.tiroNext)) return;
  // the same men are not offered twice: he can still ask one himself (R728)
  const had = (s.sflags.tiroThree ?? '').split(',').filter(Boolean), men = candidates(s, had);
  if (!men.some((m) => !had.includes(m.id))) return;
  s.sflags.tiroThree = [...new Set([...had, ...men.map((m) => m.id)])].join();
  // the first opening says the toga is a few weeks old: only while it is (Round 530)
  const ctx: Ctx = { o: fresh(s, 'tiroPickOpen', 3, 1, (i) => i !== 0 || togaNew(s)), fol: followedMonths(s), folN: men[0] ? followedOf(s)[men[0].id] ?? 0 : 0 };
  men.forEach((m, i) => { ctx[`m${i}`] = m.id; });
  if (had.length) ctx.nth = Math.min(OFFER.length - 1, Math.ceil(had.length / 3));
  s.sflags.tiroOf = s.playerId;
  s.pending.push({ eventId: 'tiro_pick', ctx });
}

/** A young man whom a great man may still take: not in the Senate, a born citizen, his own master, and in the Rome of the orators. */
export function mayFollow(s: GameState): boolean {
  const pc = player(s);
  return s.year < TIRO_END && age(s, pc) <= TIRO_MAX_AGE && !pc.senator && !pc.offices.length && !isFreedman(s) && !s.flags.peregrinus && !s.player.soldier && !s.player.command && !s.player.staffPost;
}

/** His enemies: the other side; a moderate's are the bloc that holds more seats in the Senate. */
export function foesOf(s: GameState, f: Faction): Faction {
  if (f === 'optimates') return 'populares';
  if (f === 'populares') return 'optimates';
  return (s.senate.seats.populares ?? 0) > (s.senate.seats.optimates ?? 0) ? 'populares' : 'optimates';
}

// ——— Effects shared by the tasks ———

const opn = (s: GameState, c: Ctx, d: number, why: string) => { const p = P(s, c); addOpinion(p, d, why); return `${shortName(p)}'s opinion ${sgn(d)}`; };
const stand = (s: GameState, c: Ctx, d: number) => fx.standing(s, P(s, c).faction, d);
const GOOD = 'You served him well in your year at his side';
const POOR = 'You let him down in your year at his side';
/** A check: the effect rolls the same odds the hint shows. */
const check = (s: GameState, odds: number, win: () => string, lose: () => string) => ((done = chance(s, odds)) ? win() : lose());
/** How the errand in hand went: set and read within the one effect. */
let done = true;
/** An errand, and what he will remember of it (data/magni.ts SERVED). */
function errand(s: GameState, c: Ctx, id: string, i: number, run: () => string): string {
  const p = P(s, c), before = p?.opinion ?? 0;
  if (p) dealMagnus(s, p);
  done = true;
  const out = run();
  if (p && out) remember(s, p.id, memToken(id.slice(7), i, done, p.opinion >= before));
  return out;
}

const OPENINGS: ((s: GameState, p: Person) => string)[] = [
  (_s, p) => `Before dawn a slave of ${shortName(p)}'s is at your door with a message.`,
  (_s, p) => `At the end of his morning salutatio, when the clients have gone, ${shortName(p)} keeps you back.`,
  (_s, p) => `${shortName(p)}'s freedman finds you in the Forum and draws you aside.`,
  (_s, p) => `${shortName(p)} sends for you after dinner, and talks to you while his slaves clear the couches.`,
];
const open = (s: GameState, c: Ctx) => openLine(s, P(s, c), Number(c.o)) ?? OPENINGS[Number(c.o) % OPENINGS.length](s, P(s, c));
const live = (s: GameState, c: Ctx) => { const p = P(s, c); return !!p?.alive && !p.exiled && s.sflags.tiroPatron === p.id && s.player.inRome; };

interface Task { id: string; ok: (s: GameState, p: Person) => boolean; ctx: (s: GameState, p: Person) => Ctx }
const always = () => true;
const none = (): Ctx => ({});
export const TASKS: Task[] = [
  { id: 'tiro_t_notes', ok: always, ctx: none },
  { id: 'tiro_t_letter', ok: always, ctx: none },
  { id: 'tiro_t_names', ok: always, ctx: none },
  { id: 'tiro_t_dinner', ok: (s, p) => !unwell(s, p), ctx: none },
  { id: 'tiro_t_law', ok: always, ctx: none },
  { id: 'tiro_t_accounts', ok: always, ctx: none },
  { id: 'tiro_t_quarrel', ok: (s) => republic(s), ctx: none },
  { id: 'tiro_t_reading', ok: (s, p) => !republic(s) && !unwell(s, p), ctx: none }, // a dying man gives no readings
  { id: 'tiro_t_son', ok: (s, p) => !!sonOf(s, p), ctx: (s, p) => ({ son: sonOf(s, p)!.id }) },
  { id: 'tiro_t_canvass', ok: (s, p) => !!hisCandidate(s, p), ctx: (s, p) => { const h = hisCandidate(s, p)!; return { cand: h.q.id, office: h.office }; } },
  { id: 'tiro_t_office', ok: (_s, p) => !!p.currentOffice && !!OFFICE_WORK[p.currentOffice], ctx: (_s, p) => ({ office: p.currentOffice! }) },
  { id: 'tiro_t_sick', ok: (s, p) => unwell(s, p), ctx: none },
];

// numbers of the tasks
export const T = {
  notes: { win: 5, lose: -2, stress: 3, dignitas: 1 }, watch: { win: 2, stress: 2 }, slip: { win: 7, standing: 2, lose: -4, stress: 2 },
  ride: { health: -3, opinion: 4 }, seal: { influence: 3, lose: -15, dignitas: -2 }, barge: { opinion: 1, stress: -2 },
  names: { win: 5, influence: 2, lose: -2, stress: 3 }, troubles: { clients: 2, opinion: 2, stress: 2 },
  wit: { win: 6, influence: 2, lose: -4, stress: 4 }, verse: { win: 4, dignitas: 1, stress: 2 }, hush: { opinion: 1, stress: -2 },
  responsa: { win: 2, stress: 2 }, ask: { win: 5, dignitas: 1, lose: -2 },
  accounts: { win: 6, lose: -1, stress: 3 }, sign: { opinion: 1 },
  shout: { win: 6, standing: 3, popularity: -2, lose: 1 }, shield: { win: 8, dignitas: 1, health: -6, lose: 3 }, aside: { opinion: -4 },
  applaud: { opinion: 2, stress: 1 }, critique: { win: 7, dignitas: 1, lose: -6 },
  tavern: { win: 8, son: 5, health: -4, lose: 2 }, bribe: { money: 200, opinion: 5 }, tell: { opinion: 3, son: -15 },
  canvass: { win: 7, standing: 3, lose: 1, stress: 3 }, feast: { money: 300, opinion: 5, standing: 2 }, excuse: { opinion: -3 },
  office: { win: 6, influence: 2, lose: -3, stress: 3 }, seen: { dignitas: 1, popularity: 1, opinion: 1 },
  read: { win: 6, lose: 2 }, doctor: { money: 300, health: 10, opinion: 6 },
};

const task = (id: string, image: string, title: (s: GameState, c: Ctx) => string, text: (s: GameState, c: Ctx) => string, options: EventOption[], valid?: (s: GameState, c: Ctx) => boolean): EventDef =>
  ({ id, image, title, goesOn: true, text: (s, c) => `${open(s, c)} ${told(text(s, c), ERRANDS[id] ?? [], c.b).replace(/\bHIS SON\b/g, s.people[String(c.son)] ? shortName(s.people[String(c.son)]) : 'his son')}`, options: options.map((o, i) => ({ ...o, effect: (s, c) => talkAfter(s, String(c.pid), () => errand(s, c, id, i, () => o.effect(s, c))) })), valid: (s, c) => live(s, c) && (!valid || valid(s, c)) });

// ——— The commendation, the letter, the funeral, the fall ———

/** The state as it would be with his house's endorsement (and `effort` more canvass): a copy, the game untouched. */
function commended(s: GameState, effort: number): GameState {
  const c = s.player.candidacy!;
  const fid = patron(s)?.familyId ?? '';
  return { ...s, player: { ...s.player, candidacy: { ...c, effort: c.effort + effort, endorsements: c.endorsements.includes(fid) ? c.endorsements : [...c.endorsements, fid] } } };
}
/** What his commendation adds to your score in the vote, and your chance before and after: the election's own maths. */
export function commendGain(s: GameState, effort = 0): { score: number; from: number; to: number } {
  const c = s.player.candidacy!;
  const t = commended(s, effort);
  return { score: candidateScore(t, player(s), c.office).total - candidateScore(s, player(s), c.office).total, from: winChance(s, c.office), to: winChance(t, c.office) };
}
/** His letter when he lets you go, by what he thinks of you. */
export const letterStanding = (p: Person) => clamp(Math.round(p.opinion / 10), 0, 8);
export const letterInfluence = (p: Person) => clamp(Math.round(p.opinion / 6), 0, 12);
const otherSide = (f: Faction): Faction | undefined => (f === 'optimates' ? 'populares' : f === 'populares' ? 'optimates' : undefined);
export const LABEL_COST = -2;

const PICK_OPEN = [
  'The toga is a few weeks old on your shoulders, and a young man who wears one must be seen in the Forum at somebody\'s side. Your mother has talked of nothing else.',
  'Your mother has been writing letters. A young man in his first toga is placed with an eminent man, to learn the Forum at his heels; and men have answered.',
  'You have watched the great men come down to the Forum each morning with their trains behind them. Word has gone round that you are looking for one to follow.',
];
/** To one of whom he thinks little he does not offer his name. */
const coldWord = (s: GameState, p: Person): string | undefined => { const m = magnusOf(s, p.id); return m && `"${m.says[2]}"`; };
const slot = (s: GameState, c: Ctx, i: number): Person | undefined => (c[`m${i}`] ? s.people[String(c[`m${i}`])] : undefined);
const pickOption = (i: number): EventOption => ({
  label: ['Ask the first to take you.', 'Ask the second to take you.', 'Ask the third to take you.'][i],
  labelFn: (s, c) => { const p = slot(s, c, i); if (!p) return 'Ask him to take you.'; const twin = [0, 1, 2].map((k) => slot(s, c, k)).some((q) => !!q && q !== p && shortName(q) === shortName(p)); return `Ask ${twin ? `${fullName(p)}, ${age(s, p)},` : shortName(p)} to take you.`; },
  hint: (s, c) => { const p = slot(s, c, i); const lc = p ? watchOdds(s, p) : 0; return `His opinion +${TAKE.opinion}; standing with the ${p ? factionName(s, p.faction) : 'his faction'} +${TAKE.standing}; Influence +${TAKE.influence}${p ? (lc ? `; ${pct(lc)} to learn oratory from him in court` : '; he speaks no better than you') : ''}`; },
  hidden: (s, c) => !slot(s, c, i),
  blocked: (s, c) => { const p = slot(s, c, i); return !p ? 'No such man' : !p.alive || p.exiled ? 'He is gone' : null; },
  effect: (s, c) => {
    const p = slot(s, c, i)!, men = [0, 1, 2].map((k) => slot(s, c, k)).filter((x): x is Person => !!x);
    const sort = dealMagnus(s, p, foreseen(s, men)[men.indexOf(p)]);
    s.sflags.tiroPatron = p.id; s.sflags.tiroOf = s.playerId;
    delete s.flags.tiroDone; s.flags.tiroTaskAt = s.stats.monthsPlayed;
    addOpinion(p, TAKE.opinion, 'He took you to the Forum as a young man');
    return fx.join(speech(s, p, 'take', sort) ?? `${shortName(p)} looks you over, and says you may walk behind him tomorrow`, `his opinion +${TAKE.opinion}`, fx.standing(s, p.faction, TAKE.standing), fx.influence(s, TAKE.influence));
  },
});

/** How the names are brought, the first time and later: other men, and other words. */
const OFFER: [many: string, one: string, terms: string][] = [
  ['These would take you:', 'One man would take you:', `He would set you a task each season, until you are ${GRADUATE_AGE}.`],
  ['Others have room for a young man now:', 'Another man has room for you now:', `It is a task a season, and at ${GRADUATE_AGE} you are your own man.`],
  ['There are still doors that would open:', 'There is still one door that would open:', `Whoever it is will have work for you in every season up to ${GRADUATE_AGE}.`],
];
const EV: Record<string, EventDef> = {
  tiro_pick: {
    id: 'tiro_pick', image: '🏛', title: () => 'A Great Man\'s Shadow',
    valid: (s) => mayFollow(s) && s.player.inRome && !player(s).exiled, // nobody walks to the Forum behind a man from Massilia
    text: (s, c) => {
      const men = [0, 1, 2].map((i) => slot(s, c, i)).filter((p): p is Person => !!p);
      const father = s.sflags.heirFather ? s.people[s.sflags.heirFather] : undefined;
      const lost = s.sflags.tiroLost ? ` Since you lost ${s.sflags.tiroLost} you have stood at no great man's side, and a young man without one is noticed.` : '';
      const fol = Number(c.folN) > 0 && men[0] ? ` You have spent ${c.folN} month${Number(c.folN) > 1 ? 's' : ''} at ${shortName(men[0])}'s heels already, and his name comes first.`
        : Number(c.fol) > 0 && men[0] ? ` You have spent ${c.fol} month${Number(c.fol) > 1 ? 's' : ''} at a great man's heels already; of the men you followed, ${shortName(men[0])} thinks best of you, and his name comes first.` : '';
      const dad = father?.alive && !father.exiled ? ` Your father has made inquiries of his own among his friends.` : '';
      const said: string[] = [], sorts = foreseen(s, men);
      const list = men.map((p, i) => `• ${describe(s, p, said)}.${sorts[i] ? ` ${seenOf(p, sorts[i]!)}.` : ''}`).join('\n');
      const oi = Number(c.o) % PICK_OPEN.length;
      return `${PICK_OPEN[oi === 0 && !togaNew(s) ? 2 : oi]}${lost}${dad}${fol}\n\n${OFFER[Number(c.nth ?? 0)][men.length > 1 ? 0 : 1]}\n${list}\n\n${OFFER[Number(c.nth ?? 0)][2]}`;
    },
    options: [pickOption(0), pickOption(1), pickOption(2),
      { label: 'Thank them, and make your own way for now.', hint: () => `No patron; other men may offer in ${ASK_AGAIN} months`, effect: (s) => { s.flags.tiroNext = s.stats.monthsPlayed + ASK_AGAIN; return 'You thank them all. The Forum is wide, and you will find your own way across it.'; } }],
  },

  tiro_t_notes: task('tiro_t_notes', '📜', (s, c) => `${shortName(P(s, c))} in Court`, (s) => `He is pleading a case ${republic(s) ? (inUse('jury', s.year) ? 'in the Forum, before the praetor\'s tribunal and the benches of the jurors' : 'in the Forum, before the praetor\'s tribunal, with the crowd standing round') : s.year >= -46 ? 'in the Basilica Julia before the Hundred Men' : 'before the Hundred Men in the Forum, where a spear planted before the benches marks the court'}, and he wants you on the bench behind him with tablets and a stylus.`, [
    { label: 'Take down every argument, his and theirs.', hint: (s) => `Learning check ${pct(notesOdds(s))}: his opinion +${T.notes.win}, Dignitas +${T.notes.dignitas}; otherwise his opinion ${sgn(T.notes.lose)}, Stress +${T.notes.stress}`,
      effect: (s, c) => check(s, notesOdds(s), () => fx.join('Your notes catch the other side contradicting themselves, and he uses it in his reply', opn(s, c, T.notes.win, GOOD), fx.dignitas(s, T.notes.dignitas)), () => fx.join('Your tablets are a mess of half-sentences; he says nothing, which is worse', opn(s, c, T.notes.lose, POOR), fx.stress(s, T.notes.stress))) },
    { label: 'Watch how he speaks, not what he says.', hint: (s, c) => `${pct(watchOdds(s, P(s, c)))} to learn: Oratory +1, his opinion +${T.watch.win}; otherwise Stress +${T.watch.stress}`,
      blocked: (s, c) => (watchOdds(s, P(s, c)) ? null : 'He speaks no better than you'),
      effect: (s, c) => check(s, watchOdds(s, P(s, c)), () => fx.join('The pause, the lowered voice, the hand on the defendant\'s shoulder: you see how it is done', fx.improve(s, 'oratory', 1), opn(s, c, T.watch.win, GOOD)), () => fx.join('You watch all day and learn only that it is harder than it looks', fx.stress(s, T.watch.stress))) },
    { label: 'Slip him a note when their witness contradicts himself.', hint: (s) => `Intrigue check ${pct(slipOdds(s))}: his opinion +${T.slip.win}, standing with his faction +${T.slip.standing}; otherwise you interrupt him (his opinion ${sgn(T.slip.lose)}, Stress +${T.slip.stress})`,
      effect: (s, c) => check(s, slipOdds(s), () => fx.join('He reads it without breaking his sentence, and turns on the witness', opn(s, c, T.slip.win, GOOD), stand(s, c, T.slip.standing)), () => fx.join('Your note arrives at the worst moment and he loses his thread', opn(s, c, T.slip.lose, POOR), fx.stress(s, T.slip.stress))) },
  ]),

  tiro_t_letter: task('tiro_t_letter', '✉', () => 'A Sealed Letter', () => 'He gives you a letter under his seal for a ship-owner of his at Ostia, who must have it before the grain fleet sails. "Into his own hands, and nobody else\'s."', [
    { label: 'Ride through the night.', hint: () => `Health ${sgn(T.ride.health)}; his opinion +${T.ride.opinion}`, effect: (s, c) => fx.join('You are at the harbour before the first sail is set', fx.health(s, T.ride.health), opn(s, c, T.ride.opinion, GOOD)) },
    { label: 'Break the seal and read it on the road.', hint: (s) => `Intrigue check ${pct(sealOdds(s))}: you learn his friends' plans and reseal it cleanly (Influence +${T.seal.influence}); otherwise the seal shows it (his opinion ${sgn(T.seal.lose)}, Dignitas ${sgn(T.seal.dignitas)})`,
      effect: (s, c) => check(s, sealOdds(s), () => fx.join('A warm knife, a steady hand: nobody will ever know what you know', fx.influence(s, T.seal.influence)), () => fx.join('The ship-owner turns the letter over and looks at you', opn(s, c, T.seal.lose, 'You broke his seal'), fx.dignitas(s, T.seal.dignitas))) },
    { label: 'Take the river barge down to the sea, and arrive in good time.', hint: () => `His opinion +${T.barge.opinion}; Stress ${sgn(T.barge.stress)}`, effect: (s, c) => fx.join('A slow, pleasant day on the Tiber, and the letter delivered', opn(s, c, T.barge.opinion, GOOD), fx.stress(s, T.barge.stress)) },
  ]),

  tiro_t_names: task('tiro_t_names', '🚪', () => 'Three Hundred Names', () => 'He wants you beside him at the morning salutatio for a month: every client who comes through his door, name, trade and trouble, so that one day you can greet them yourself without a slave whispering in your ear.', [
    { label: 'Learn the names as they file past.', hint: (s) => `Learning check ${pct(namesOdds(s))}: his opinion +${T.names.win}, Influence +${T.names.influence}; otherwise his opinion ${sgn(T.names.lose)}, Stress +${T.names.stress}`,
      effect: (s, c) => check(s, namesOdds(s), () => fx.join('By the end of the month you greet a fuller from the Aventine by his name and his wife\'s, and he nearly weeps', opn(s, c, T.names.win, GOOD), fx.influence(s, T.names.influence)), () => fx.join('You call a senator\'s freedman by the wrong name, twice', opn(s, c, T.names.lose, POOR), fx.stress(s, T.names.stress))) },
    { label: 'Talk to the clients in the queue about their troubles.', hint: (s) => `Oratory check ${pct(troublesOdds(s))}: Clients +${T.troubles.clients}, his opinion +${T.troubles.opinion}; otherwise Stress +${T.troubles.stress}`,
      effect: (s, c) => check(s, troublesOdds(s), () => fx.join('Two of them start coming to your door as well', fx.clients(s, T.troubles.clients), opn(s, c, T.troubles.opinion, GOOD)), () => fx.join('They tell you their troubles at length and expect you to mend them', fx.stress(s, T.troubles.stress))) },
  ]),

  tiro_t_dinner: task('tiro_t_dinner', '🍷', () => 'A Place at His Table', () => 'You are on the lowest couch at his dinner, among consulars. Late in the evening the talk turns, and he looks down the table at you, as if to see what you will say.', [
    { label: 'Say something sharp about the consuls.', hint: (s) => `Oratory check ${pct(witOdds(s))}: his opinion +${T.wit.win}, Influence +${T.wit.influence}; otherwise his opinion ${sgn(T.wit.lose)}, Stress +${T.wit.stress}`,
      effect: (s, c) => check(s, witOdds(s), () => fx.join('The table laughs, and your line is all over the Forum by noon', opn(s, c, T.wit.win, GOOD), fx.influence(s, T.wit.influence)), () => fx.join('Silence. One of the consulars is the consul\'s uncle', opn(s, c, T.wit.lose, POOR), fx.stress(s, T.wit.stress))) },
    { label: 'Quote the poets at the right moment.', labelFn: (s) => (republic(s) ? 'Quote a line of Ennius at the right moment.' : 'Quote a line of Virgil at the right moment.'), hint: (s) => `Learning check ${pct(verseOdds(s))}: his opinion +${T.verse.win}, Dignitas +${T.verse.dignitas}; otherwise Stress +${T.verse.stress}`,
      effect: (s, c) => check(s, verseOdds(s), () => fx.join('An old consular finishes the line with you, and raises his cup', opn(s, c, T.verse.win, GOOD), fx.dignitas(s, T.verse.dignitas)), () => fx.join('You get the line wrong, and someone corrects you kindly', fx.stress(s, T.verse.stress))) },
    { label: 'Say nothing, and listen to the old men.', hint: () => `His opinion +${T.hush.opinion}; Stress ${sgn(T.hush.stress)}`, effect: (s, c) => fx.join('You hear more about the Senate in one night than in a year on the steps', opn(s, c, T.hush.opinion, GOOD), fx.stress(s, T.hush.stress)) },
  ]),

  tiro_t_law: task('tiro_t_law', '⚖', () => 'Questions of Law', () => 'Men come to his atrium every morning to ask him points of law, and he answers them standing, as the great jurists of Rome have always done. He says a young man learns more there than from any teacher, and you may stand at his elbow.', [
    { label: 'Write down every answer.', hint: (s) => `Learning check ${pct(responsaOdds(s))}: Learning +1, his opinion +${T.responsa.win}; otherwise Stress +${T.responsa.stress}`,
      effect: (s, c) => check(s, responsaOdds(s), () => fx.join('By the season\'s end you could answer half the questions yourself', fx.improve(s, 'learning', 1), opn(s, c, T.responsa.win, GOOD)), () => fx.join('Wills, boundaries, dowries: it blurs together', fx.stress(s, T.responsa.stress))) },
    { label: 'Ask him a question of your own, in front of them.', hint: (s) => `Oratory check ${pct(askOdds(s))}: his opinion +${T.ask.win}, Dignitas +${T.ask.dignitas}; otherwise his opinion ${sgn(T.ask.lose)}`,
      effect: (s, c) => check(s, askOdds(s), () => fx.join('"A good question," he says, and answers it at length', opn(s, c, T.ask.win, GOOD), fx.dignitas(s, T.ask.dignitas)), () => fx.join('He answers it in one word, and the room smiles', opn(s, c, T.ask.lose, POOR))) },
  ]),

  tiro_t_accounts: task('tiro_t_accounts', '🧮', () => 'His Steward\'s Books', () => 'His steward has sent the year\'s accounts from the estates, and he does not trust them. He asks you to sit with the man and go through them, since he has no time and you have young eyes.', [
    { label: 'Check every column.', hint: (s) => `Stewardship check ${pct(accountsOdds(s))}: you find what the steward hid (his opinion +${T.accounts.win}); otherwise his opinion ${sgn(T.accounts.lose)}, Stress +${T.accounts.stress}`,
      effect: (s, c) => check(s, accountsOdds(s), () => fx.join('Forty jars of oil sold twice, and a dead slave still drawing rations', opn(s, c, T.accounts.win, GOOD)), () => fx.join('The steward runs rings round you', opn(s, c, T.accounts.lose, POOR), fx.stress(s, T.accounts.stress))) },
    { label: 'Let the steward explain, and sign.', hint: () => `His opinion +${T.sign.opinion}`, effect: (s, c) => fx.join('The steward is charming and the accounts balance; perhaps they even do', opn(s, c, T.sign.opinion, GOOD)) },
  ]),

  tiro_t_quarrel: task('tiro_t_quarrel', '📣', () => 'Shouted Down', (s, c) => `He speaks at a meeting of the people, and the men of his enemies among the ${factionName(s, foesOf(s, P(s, c).faction))} have packed the front of the crowd. They jeer every sentence, and someone throws a stone.`, [
    { label: 'Shout them down from the steps.', hint: (s) => `Oratory check ${pct(shoutOdds(s))}: his opinion +${T.shout.win}, standing with his faction +${T.shout.standing}; otherwise Popularity ${sgn(T.shout.popularity)}, his opinion +${T.shout.lose}`,
      effect: (s, c) => check(s, shoutOdds(s), () => fx.join('Your voice carries, and the crowd turns on the hecklers', opn(s, c, T.shout.win, GOOD), stand(s, c, T.shout.standing)), () => fx.join('They laugh at the boy with the loud voice', fx.popularity(s, T.shout.popularity), opn(s, c, T.shout.lose, GOOD))) },
    { label: 'Put yourself between him and the crowd.', hint: (s) => `Martial check ${pct(shieldOdds(s))}: his opinion +${T.shield.win}, Dignitas +${T.shield.dignitas}; otherwise a stone finds you (Health ${sgn(T.shield.health)}, his opinion +${T.shield.lose})`,
      effect: (s, c) => check(s, shieldOdds(s), () => fx.join('You walk him off the Rostra with your arm round him, and nobody dares come close', opn(s, c, T.shield.win, GOOD), fx.dignitas(s, T.shield.dignitas)), () => fx.join('The stone meant for him opens your scalp', fx.health(s, T.shield.health), opn(s, c, T.shield.lose, GOOD))) },
    { label: 'Keep out of it.', hint: () => `His opinion ${sgn(T.aside.opinion)}`, effect: (s, c) => fx.join('He notices where you stood', opn(s, c, T.aside.opinion, POOR)) },
  ]),

  tiro_t_reading: task('tiro_t_reading', '📖', () => 'A Reading', () => 'He is to read his new speech aloud to invited friends, as the fashion is, and wants his young men in the front row.', [
    { label: 'Applaud at every pause.', hint: () => `His opinion +${T.applaud.opinion}; Stress +${T.applaud.stress}`, effect: (s, c) => fx.join('Your hands ache by the third hour', opn(s, c, T.applaud.opinion, GOOD), fx.stress(s, T.applaud.stress)) },
    { label: 'Tell him honestly afterwards what was weak.', hint: (s) => `Learning check ${pct(critiqueOdds(s))}: his opinion +${T.critique.win}, Dignitas +${T.critique.dignitas}; otherwise his opinion ${sgn(T.critique.lose)}`,
      effect: (s, c) => check(s, critiqueOdds(s), () => fx.join('He rewrites the passage, and tells his friends whose eye caught it', opn(s, c, T.critique.win, GOOD), fx.dignitas(s, T.critique.dignitas)), () => fx.join('He hears you out, and is cold for a month', opn(s, c, T.critique.lose, POOR))) },
  ]),

  tiro_t_son: task('tiro_t_son', '🍺', () => 'His Son', (s, c) => { const k = s.people[String(c.son)]; return `${k ? shortName(k) : 'His son'} has been drinking in the taverns of the Subura with gladiators and worse, and his father wants him brought home before he is in a brawl or a scandal. Quietly.`; }, [
    { label: 'Follow him from tavern to tavern and bring him home.', hint: (s) => `Martial check ${pct(tavernOdds(s))}: his opinion +${T.tavern.win}, his son's +${T.tavern.son}; otherwise a brawl (Health ${sgn(T.tavern.health)}, his opinion +${T.tavern.lose})`,
      effect: (s, c) => { const k = s.people[String(c.son)]; return check(s, tavernOdds(s), () => { if (k) addOpinion(k, T.tavern.son, 'You got me home'); return fx.join('You carry him home over your shoulder before dawn, and nobody saw', opn(s, c, T.tavern.win, GOOD), `his son's opinion +${T.tavern.son}`); }, () => fx.join('A gladiator objects to being interrupted', fx.health(s, T.tavern.health), opn(s, c, T.tavern.lose, GOOD))); } },
    { label: `Pay the tavern-keepers and the watch to look after him (${T.bribe.money} denarii).`, hint: () => `−${T.bribe.money} denarii; his opinion +${T.bribe.opinion}`, blocked: (s) => (s.player.money < T.bribe.money ? `You need ${T.bribe.money} denarii` : null),
      effect: (s, c) => fx.join('Money settles the Subura', fx.money(s, -T.bribe.money), opn(s, c, T.bribe.opinion, GOOD)) },
    { label: 'Tell his father exactly where he goes.', hint: () => `His opinion +${T.tell.opinion}; his son's opinion ${sgn(T.tell.son)}`,
      effect: (s, c) => { const k = s.people[String(c.son)]; if (k) addOpinion(k, T.tell.son, 'You told my father'); return fx.join('The young man is locked in the house for a month, and knows who to thank', opn(s, c, T.tell.opinion, GOOD), `his son's opinion ${sgn(T.tell.son)}`); } },
  ], (s, c) => !!s.people[String(c.son)]?.alive),

  tiro_t_canvass: task('tiro_t_canvass', '🗳', () => 'His Candidate', (s, c) => { const q = s.people[String(c.cand)]; const o = OFFICES[String(c.office)]?.name.toLowerCase() ?? 'office'; return `${q ? shortName(q) : 'A man of his house'} stands for ${o} this summer, and he wants every young man he has ${senateChooses(s) ? 'carrying letters round the senators\' houses, since the Senate chooses now' : 'walking the Forum for him, greeting the men of their tribes'}.`; }, [
    { label: 'Canvass for him every day until the vote.', hint: (s) => `Oratory check ${pct(canvassOdds(s))}: his opinion +${T.canvass.win}, standing with his faction +${T.canvass.standing}; otherwise his opinion +${T.canvass.lose}, Stress +${T.canvass.stress}`,
      effect: (s, c) => check(s, canvassOdds(s), () => fx.join('Men you greet by name promise their votes, and some of them mean it', opn(s, c, T.canvass.win, GOOD), stand(s, c, T.canvass.standing)), () => fx.join('Doors close on you; you were not born to this yet', opn(s, c, T.canvass.lose, GOOD), fx.stress(s, T.canvass.stress))) },
    { label: `Give a dinner for the men of your tribe (${T.feast.money} denarii).`, hint: () => `−${T.feast.money} denarii; his opinion +${T.feast.opinion}, standing with his faction +${T.feast.standing}`, blocked: (s) => (s.player.money < T.feast.money ? `You need ${T.feast.money} denarii` : null),
      effect: (s, c) => fx.join('Sausages, wine and his candidate\'s name in every toast', fx.money(s, -T.feast.money), opn(s, c, T.feast.opinion, GOOD), stand(s, c, T.feast.standing)) },
    { label: 'Excuse yourself: you have affairs of your own.', hint: () => `His opinion ${sgn(T.excuse.opinion)}`, effect: (s, c) => fx.join('He says he understands', opn(s, c, T.excuse.opinion, POOR)) },
  ], (s, c) => !!s.people[String(c.cand)]?.alive && toPolls(s) >= 0),

  tiro_t_office: task('tiro_t_office', '🏛', (s, c) => `${shortName(P(s, c))} in Office`, (_s, c) => OFFICE_WORK[String(c.office)] ?? 'He has public business, and needs a young man he trusts.', [
    { label: 'Do the work, and do it well.', hint: (s) => `Stewardship check ${pct(officeOdds(s))}: his opinion +${T.office.win}, Influence +${T.office.influence}; otherwise his opinion ${sgn(T.office.lose)}, Stress +${T.office.stress}`,
      effect: (s, c) => check(s, officeOdds(s), () => fx.join('By the end of the month his clerks come to you with their questions', opn(s, c, T.office.win, GOOD), fx.influence(s, T.office.influence)), () => fx.join('You lose a petition he needed, and he has to send for the man again', opn(s, c, T.office.lose, POOR), fx.stress(s, T.office.stress))) },
    { label: 'Stand where the crowd can see you at his side.', hint: () => `Dignitas +${T.seen.dignitas}, Popularity +${T.seen.popularity}; his opinion +${T.seen.opinion}`, effect: (s, c) => fx.join('Rome sees whose young man you are', fx.dignitas(s, T.seen.dignitas), fx.popularity(s, T.seen.popularity), opn(s, c, T.seen.opinion, GOOD)) },
  ], (s, c) => P(s, c).currentOffice === String(c.office)),

  tiro_t_sick: task('tiro_t_sick', '🛏', () => 'At His Bedside', () => 'He is ill, and old, and bored with lying still. He asks you to come and sit with him in the afternoons.', [
    { label: 'Read to him from the Greek philosophers.', hint: (s) => `Learning check ${pct(readOdds(s))}: his opinion +${T.read.win} and Learning +1; otherwise his opinion +${T.read.lose}`,
      effect: (s, c) => check(s, readOdds(s), () => fx.join('You argue about the soul until his doctor sends you away', opn(s, c, T.read.win, GOOD), fx.improve(s, 'learning', 1)), () => fx.join('Your Greek is slow, and he falls asleep, not unkindly', opn(s, c, T.read.lose, GOOD))) },
    { label: `Bring him a better Greek doctor at your own cost (${T.doctor.money} denarii).`, hint: () => `−${T.doctor.money} denarii; his health +${T.doctor.health}, his opinion +${T.doctor.opinion}`, blocked: (s) => (s.player.money < T.doctor.money ? `You need ${T.doctor.money} denarii` : null),
      effect: (s, c) => { const p = P(s, c); p.health = clamp(p.health + T.doctor.health, 0, 100); return fx.join('The new man throws out the old one\'s potions, and your patron sits up and complains', fx.money(s, -T.doctor.money), `his health +${T.doctor.health}`, opn(s, c, T.doctor.opinion, GOOD)); } },
  ]),

  tiro_commend: {
    id: 'tiro_commend', image: '🗳', title: (s, c) => `${shortName(P(s, c))} Commends You`,
    valid: (s, c) => !!s.player.candidacy && s.player.candidacy.year === pollYear(s) && !!P(s, c)?.alive && !P(s, c).exiled && s.sflags.tiroPatron === String(c.pid),
    text: (s, c) => { const p = P(s, c); const o = OFFICES[s.player.candidacy?.office ?? '']?.name.toLowerCase() ?? 'office'; return `You have put on the whitened toga to stand for ${o}, the first time your name has been read out as a candidate. ${shortName(p)}, who ${s.flags.tiroDone ? 'took you to the Forum when you were young' : 'has had you at his heels these past years'}, sends for you. ${(p.opinion < 0 ? coldWord(s, p) : speech(s, p, 'commend')) ?? `"A man who stands for the first time needs another man's name beside his own," he says. "Mine is at your service, if you want it."`}`; },
    options: [
      { label: 'Carry his letter of commendation to his friends.', hint: (s) => { const g = commendGain(s); return `His house endorses your candidacy: your score in the vote +${g.score} (your chance ${pct(g.from)} to ${pct(g.to)})`; },
        blocked: (s, c) => (P(s, c).opinion < 0 ? 'He will not put his name to you (his opinion is below 0)' : s.player.candidacy?.endorsements.includes(P(s, c).familyId) ? 'His house already endorses you' : null),
        effect: (s, c) => { const p = P(s, c); const g = commendGain(s); s.player.candidacy!.endorsements.push(p.familyId); return fx.join(`${shortName(p)}'s letters go out to every friend he has: the young man is his`, `his house endorses you (your score +${g.score}; your chance ${pct(g.from)} to ${pct(g.to)})`); } },
      { label: 'Ask him to walk you down to the Forum himself on the morning you declare.', hint: (s) => { const g = commendGain(s, DEDUCTIO_EFFORT); return `His house endorses you and your canvass +${DEDUCTIO_EFFORT}: your score +${g.score} (your chance ${pct(g.from)} to ${pct(g.to)}); a great favour asked (his opinion ${sgn(DEDUCTIO_COST)})`; },
        blocked: (s, c) => (P(s, c).opinion < DEDUCTIO_MIN_OPINION ? `He does not think that much of you yet (his opinion ${DEDUCTIO_MIN_OPINION} needed)` : s.player.candidacy?.endorsements.includes(P(s, c).familyId) ? 'His house already endorses you' : null),
        effect: (s, c) => { const p = P(s, c); const g = commendGain(s, DEDUCTIO_EFFORT); const cand = s.player.candidacy!; cand.endorsements.push(p.familyId); cand.effort += DEDUCTIO_EFFORT; addOpinion(p, DEDUCTIO_COST, 'You asked him to walk you to the Forum'); return fx.join(`The Forum sees a consular walking a young candidate down to the Forum, and draws its own conclusions`, `your score +${g.score} (your chance ${pct(g.from)} to ${pct(g.to)})`, `his opinion ${sgn(DEDUCTIO_COST)}`); } },
      { label: 'Thank him, and stand on your own name.', hint: () => `Dignitas +${OWN_NAME.dignitas}; his opinion ${sgn(OWN_NAME.opinion)}`,
        effect: (s, c) => fx.join(speech(s, P(s, c), 'own') ?? 'He shrugs: "As you like. I did the same once."', fx.dignitas(s, OWN_NAME.dignitas), opn(s, c, OWN_NAME.opinion, 'You refused his help')) },
    ],
  },

  tiro_graduate: {
    id: 'tiro_graduate', image: '📜', title: () => 'A Letter of Commendation',
    valid: (s, c) => !!P(s, c)?.alive && !P(s, c).exiled && s.sflags.tiroPatron === String(c.pid),
    text: (s, c) => { const p = P(s, c); const pc = player(s); const why = pc.senator ? 'Now that you sit in the Senate yourself' : pc.offices.length ? 'Now that the people have given you an office' : `You are ${age(s, pc)}`; const n = Number(c.n); return `${why},${pc.senator || pc.offices.length ? '' : ' and'} ${shortName(p)} says you have stood at his heels long enough${n ? `: ${n} season${n > 1 ? 's' : ''} of his errands` : ''}. He has written a letter about you to his friends, ${p.opinion >= 40 ? 'warm enough to embarrass you' : p.opinion > 0 ? 'correct and brief' : 'which he does not offer to show you'}. ${speech(s, p, 'leave') ?? '"A man must be his own," he says. "Come to my salutatio when you like. You need not come every morning."'}`; },
    options: [
      { label: 'Take his letter, and promise to remain his friend in public life.', hint: (s, c) => { const p = P(s, c); const o = otherSide(p.faction); return `Standing with the ${factionName(s, p.faction)} +${letterStanding(p)}, Influence +${letterInfluence(p)}; his opinion +5${o ? `; the ${factionName(s, o)} ${sgn(LABEL_COST)} (you are known as his man)` : ''}`; },
        blocked: (s, c) => (P(s, c).opinion <= 0 ? 'He thinks too little of you to write warmly (his opinion is 0 or below)' : null),
        effect: (s, c) => { const p = P(s, c); const o = otherSide(p.faction); const st = letterStanding(p), inf = letterInfluence(p); addOpinion(p, 5, 'You promised to remain his friend'); return fx.join('His letter goes round the great houses, and doors open that were shut', fx.standing(s, p.faction, st), fx.influence(s, inf), 'his opinion +5', o ? fx.standing(s, o, LABEL_COST) : ''); } },
      { label: 'Take the letter, and tell him you will find your own road.', hint: (s, c) => `Influence +${letterInfluence(P(s, c))}, Dignitas +1; his opinion −5`,
        blocked: (s, c) => (P(s, c).opinion <= 0 ? 'He thinks too little of you to write warmly (his opinion is 0 or below)' : null),
        effect: (s, c) => { const p = P(s, c); const inf = letterInfluence(p); addOpinion(p, -5, 'You went your own way'); return fx.join('He hands you the letter with a dry smile', fx.influence(s, inf), fx.dignitas(s, 1), 'his opinion −5'); } },
      { label: 'Thank him for everything, and take your leave.', hint: () => 'Stress −3', effect: (s) => fx.join('You walk home without anyone at your back for the first time in years', fx.stress(s, -3)) },
    ],
  },

  tiro_funeral: {
    id: 'tiro_funeral', image: '⚱', title: (s, c) => `The Funeral of ${shortName(P(s, c))}`,
    valid: (s, c) => !!P(s, c),
    text: (s, c) => { const p = P(s, c);
      // Flaminius' body was never found, though Hannibal had it looked for to bury it (Livy 22.7.5)
      if (figureOf(p)?.key === 'flaminius' && p.deathYear === -217) return `There is no bier for ${shortName(p)}. He lies somewhere beside the lake, and Hannibal himself, who wished to bury him, could not find him. His mask is carried through the Forum, with an empty purple cloak behind it. ${Number(c.son) ? `${Number(c.son) === 2 ? 'A kinsman' : 'His son'} will speak from the Rostra, and his family asks whether you, too, will say something.` : 'He leaves no son old enough to speak for him, and his family asks you, his pupil, to do it.'}`;
      const lead = [`${shortName(p)} is dead.`, `Word comes before dawn: ${shortName(p)} died in the night.`, `The house of ${shortName(p)} has hung cypress at its door.`][Number(c.o) % 3]; return `${lead} The man who ${s.flags.tiroDone ? 'once took you to the Forum' : 'took you to the Forum'} is carried through it on his bier. ${Number(c.son) ? `${Number(c.son) === 2 ? 'A kinsman' : 'His son'} will speak from the Rostra; at the pyre outside the gate his friends say their last words to him, and his family asks whether you will be one of them.` : 'He leaves no son old enough to speak for him, and his family asks you, his pupil, to give the speech from the Rostra' + (s.year > -78 ? ', as the best orator of the day spoke for Sulla while his son was a boy' : '') + '.'}`; },
    options: [
      { label: 'Speak in his praise.', hint: (s) => `Oratory check ${pct(eulogyOdds(s))}: Popularity +${FUNERAL.win.popularity}, Dignitas +${FUNERAL.win.dignitas}, his house +${FUNERAL.win.house}; otherwise Dignitas +${FUNERAL.lose.dignitas}, Stress +${FUNERAL.lose.stress}, his house +${FUNERAL.lose.house}`,
        effect: (s, c) => { const p = P(s, c); return check(s, eulogyOdds(s), () => { addRelation(s, p.familyId, FUNERAL.win.house); return fx.join('You tell the crowd what he taught you, and grown men weep in the Forum', fx.popularity(s, FUNERAL.win.popularity), fx.dignitas(s, FUNERAL.win.dignitas), `his house +${FUNERAL.win.house}`); }, () => { addRelation(s, p.familyId, FUNERAL.lose.house); return fx.join('Your voice breaks, and you sit down too soon; his family thanks you all the same', fx.dignitas(s, FUNERAL.lose.dignitas), fx.stress(s, FUNERAL.lose.stress), `his house +${FUNERAL.lose.house}`); }); } },
      { label: 'Walk behind him in a dark toga, among his clients.', hint: () => `Dignitas +${FUNERAL.walk.dignitas}; his house +${FUNERAL.walk.house}`, effect: (s, c) => { addRelation(s, P(s, c).familyId, FUNERAL.walk.house); return fx.join('You walk the whole way to the pyre', fx.dignitas(s, FUNERAL.walk.dignitas), `his house +${FUNERAL.walk.house}`); } },
      { label: 'Stay away.', hint: () => `His house ${sgn(FUNERAL.away.house)}`, effect: (s, c) => { addRelation(s, P(s, c).familyId, FUNERAL.away.house); return `His family notices the gap where you should have stood (his house ${sgn(FUNERAL.away.house)})`; } },
    ],
  },

  tiro_exile: {
    id: 'tiro_exile', image: '⚖', title: (s, c) => `The Fall of ${shortName(P(s, c))}`,
    valid: (s, c) => !!P(s, c),
    text: (s, c) => { const p = P(s, c); const lead = [`${shortName(p)} has been condemned.`, `The verdict is in: ${shortName(p)} must leave Rome.`, `They have broken ${shortName(p)}.`][Number(c.o) % 3]; return `${lead} He goes into exile within the month, and the men who brought him down among the ${factionName(s, String(c.foe) as Faction)} are watching to see who walks with him to the gate. Everyone knows whose young man you ${s.flags.tiroDone ? 'were' : 'are'}.`; },
    options: [
      { label: 'Stand by him: walk with him to the gate, and write to him in exile.', hint: (s, c) => `His opinion +${STAND_BY.opinion}, his house +${STAND_BY.house}, Dignitas +${STAND_BY.dignitas}; standing with the ${factionName(s, String(c.foe) as Faction)} ${sgn(STAND_BY.foes)}`,
        effect: (s, c) => { const p = P(s, c); addOpinion(p, STAND_BY.opinion, 'You walked with him into exile'); addRelation(s, p.familyId, STAND_BY.house); return fx.join('You walk beside his litter to the gate, and the Forum sees it', `his opinion +${STAND_BY.opinion}, his house +${STAND_BY.house}`, fx.dignitas(s, STAND_BY.dignitas), fx.standing(s, String(c.foe) as Faction, STAND_BY.foes)); } },
      { label: 'Step away: let it be known you were never close.', hint: () => `His opinion ${sgn(STEP_AWAY.opinion)}, his house ${sgn(STEP_AWAY.house)}`,
        effect: (s, c) => { const p = P(s, c); addOpinion(p, STEP_AWAY.opinion, 'You abandoned him when he fell'); addRelation(s, p.familyId, STEP_AWAY.house); return `You are busy the day he leaves. His family will not forget it (his opinion ${sgn(STEP_AWAY.opinion)}, his house ${sgn(STEP_AWAY.house)})`; } },
    ],
  },
};
Object.assign(EVENTS, EV);
