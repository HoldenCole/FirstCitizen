// Thrasea's empty seat. Under a bad Caesar a principled senator had three ways. He could vote his conscience: Thrasea
// Paetus walked out when the Senate voted thanks for the murder of Agrippina in AD 59 (Tacitus, Annals 14.12) and spoke
// against a death sentence in AD 62 (14.48-49). He could stay away from the Curia: Thrasea kept away for three years,
// and his absence was itself the charge in AD 66 (16.21-22, 16.28). Or he could die among friends: Thrasea talked of
// the soul with Demetrius the Cynic in his gardens, opened his veins with Demetrius and his son-in-law Helvidius in the
// room, and sprinkled the blood as a libation to Jupiter the Liberator (16.34-35). His friends wrote such deaths up
// afterwards, and under a bad Caesar that too could kill: Arulenus Rusticus died for praising Thrasea, under Domitian
// (Tacitus, Agricola 2). A walkout from a treason vote (maiestas.ts, walkedOutOnCaesar) counts as one stand here.
// The one scene under a good Caesar: Vespasian sent word to Helvidius Priscus not to come to the Senate, and Helvidius
// answered that while he was a senator he must attend, and say what seemed right (Epictetus, Discourses 1.2.19-24);
// Vespasian banished him (Suetonius, Vespasian 15).
// The death-sentence vote itself and its walkout are maiestas.ts; the flood of honours is adulatio.ts. This module is
// the long road after them: the shameful motions of a bad reign, the empty seat, the charge it brings, and the ending.
// Motions by reign where the history is known: thanks for the elder Agrippina's death, AD 33 (Annals 6.25); divine
// honours for Drusilla, AD 38 (Dio 59.11); praetorian insignia for the freedman Pallas, AD 52 (Annals 12.53); thanks
// for Agrippina's murder, AD 59 (14.12); gifts to the temples for Octavia's death, AD 62 (14.64); thanks to the gods
// and special honour to the Sun after Piso's conspiracy, AD 65 (15.74). Otherwise the motion is kept generic.
import { isChristian } from './religionState';
import type { GameState, Person } from './types';
import { EVENTS, openingText, rollOpening, type EventDef, type Opening } from './events';
import { chance, clamp, pick, randInt } from './rng';
import { addOpinion, age, log, player, shortName, yearLabel } from './util';
import { playerDies } from './family';
import { heirNote } from './heirNote';
import { reigningPrinceps } from './court';
import { informerAge, walkedOutOnCaesar } from './amicusCaesaris';
import { mannerOf } from './convivaCaesar';
import { exilePlayer } from './courts';
import { withdraw } from './arcs';
import { enemyOf } from './rivalState';
import * as fx from './effects';

type Ctx = Record<string, string | number>;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const signed = (d: number) => `${d >= 0 ? '+' : '−'}${Math.abs(d)}`;

/** Which historical Caesar he is, read as informerAge reads it. */
const histKey = (pr: Person): string => pr.hist ?? (pr.praenomen === 'Nero' && pr.nomen === 'Claudius' ? 'nero_f' : '');
/** The Caesar you live under (not you, and only under the Principate). */
const caesar = (s: GameState): Person | undefined => (s.era === 'principate' && s.princepsId !== s.playerId ? reigningPrinceps(s) : undefined);
/** A bad reign: the informers are busy (informerAge 1.3 or more), Nero from his mother's murder, or a cruel Caesar in
 * an ordinary reign. Never under the good emperors (informerAge below 1, Nero's first years apart). */
export function badCaesar(s: GameState): boolean {
  const pr = caesar(s);
  if (!pr) return false;
  const ia = informerAge(s);
  // Nero from his mother's murder: the vote of thanks for it is where Thrasea's road began (Annals 14.12)
  const nero = histKey(pr) === 'nero_f' && s.year >= 59;
  return ia >= 1.3 || nero || (ia >= 1 && mannerOf(pr) === 'cruel');
}
/** A good reign, for the friends who write up the death afterwards: the informers are quiet. */
export const goodCaesar = (s: GameState): boolean => !!caesar(s) && !badCaesar(s) && informerAge(s) <= 0.7;

export const YIELD_DIGNITAS = -3;
export const YIELD_OPINION = 3;
export const SPEAK_DIGNITAS = 4;
export const SPEAK_TRAD = 3;
export const SPEAK_OPINION = -8;
export const WALK_DIGNITAS = 3;
export const WALK_TRAD = 2;
export const WALK_OPINION = -12;
export const AWAY_STRESS = -5;
export const CLEARED_DIGNITAS = 5;
export const ESTATE_YEARS = 5;
export const ESTATE_STRESS = -5;
export const EXILE_YEARS = 10;
export const DEATH_DIGNITAS = 8;
export const WRITEUP_DIGNITAS = 3;
export const ABSENCE_MIN = 12;
export const ABSENCE_MAX = 36;
/** Months between shameful motions at the least, and the monthly chance of one after that. */
export const VOTE_COOLDOWN = 12;
export const VOTE_CHANCE = 0.035;
export const HELV_CHANCE = 0.01;
export const HELV_EXILE = 0.2;
export const HELV_EXILE_YEARS = 5;
export const HELV_STAY_DIGNITAS = -2;
export const HELV_STAY_OPINION = 3;
export const HELV_SILENT_OPINION = -3;
export const HELV_SPEAK_DIGNITAS = 5;
export const HELV_SPEAK_OPINION = -15;

/** Speaking against the motion: the chance an informer starts to watch you. */
export const speakWatchOdds = (s: GameState): number => clamp(0.25 * informerAge(s), 0.1, 0.6);
/** Walking out: the chance an informer starts to watch you. */
export const walkWatchOdds = (s: GameState): number => clamp(0.35 * informerAge(s), 0.15, 0.75);
/** Staying away from the Curia: the chance that, 12-36 months on, the absence itself is charged. */
export const absenceChargeOdds = (s: GameState): number => clamp(0.3 + 0.2 * (informerAge(s) - 1) + (s.flags.sellaWatch ? 0.2 : 0), 0.15, 0.85);
/** Defending yourself against the charge of absence before the Senate. */
export const defendOdds = (s: GameState): number => clamp(0.15 + fx.checkChance(s, 'oratory', 10) * 0.3 + (caesar(s)?.opinion ?? 0) / 200, 0.05, 0.6);

const watched = (s: GameState) => !!s.flags.sellaWatch;
const since = (s: GameState, k: string) => s.stats.monthsPlayed - (s.flags[k] ?? -9999);
const op = (s: GameState, d: number): string => { const p = caesar(s); if (!p) return ''; addOpinion(p, d); return `Caesar's opinion ${signed(d)}, now ${p.opinion}`; };
const resetArc = (s: GameState) => { for (const k of ['sellaDefy', 'sellaAway', 'sellaChargeAt', 'sellaCharged', 'sellaWatch', 'sellaOffered']) delete s.flags[k]; delete s.sflags.sellaUnder; };
const prName = (s: GameState, c: Ctx) => { const p = s.people[String(c.pid)]; return p ? shortName(p) : 'Caesar'; };

/** The motion before the House, chosen when the scene is queued: by reign and year where the history is known. */
function motionFor(s: GameState, pr: Person): string {
  const h = histKey(pr);
  const y = s.year;
  // each from the month in which the thing happened, not from the January before it
  const m = s.month;
  if (h === 'tiberius_c' && y === 33 && m >= 9) return 'agrippina33';
  if (h === 'caligula' && y === 38 && m >= 5) return 'drusilla';
  if (h === 'claudius_e' && y === 52) return 'pallas';
  if (h === 'nero_f' && ((y === 59 && m >= 2) || y === 60)) return 'agrippina59';
  if (h === 'nero_f' && ((y === 62 && m >= 5) || y === 63)) return 'octavia';
  if (h === 'nero_f' && y === 65 && m >= 3) return 'piso';
  return pick(s, ['thanks', 'favourite']);
}
const MOTION: Record<string, (s: GameState, c: Ctx) => string> = {
  agrippina33: () => 'Caesar has written to the Senate that Agrippina, Germanicus\' widow, is dead on her island, and boasts that he did not have her strangled. The motion is thanks to him, and a gift to Jupiter every eighteenth of October, the day she died and the day Sejanus died.',
  drusilla: () => 'Drusilla, Caesar\'s sister, is dead, and the motion is that she be made a goddess, with a shrine and priests of her own. A senator is ready to swear on oath that he saw her rise to heaven.',
  pallas: () => 'The consul-designate proposes praetorian insignia and fifteen million sesterces for Pallas, Caesar\'s freedman, with thanks to him for putting the good of the state before his own ancient royal line.',
  agrippina59: () => 'Caesar\'s mother is dead at her villa near Baiae, and his letter says she plotted against him. The motion is thanksgiving at every shrine for his escape, and her birthday to be counted among the unlucky days.',
  octavia: () => 'Octavia, the young wife Caesar divorced and sent to Pandateria, is dead there. The motion is gifts to the temples, in thanks.',
  piso: () => 'The conspiracy of Piso is crushed, and the men named in it are dead or going. The motion is thank-offerings to the gods, and a special honour to the Sun, who brought the plot to light.',
  thanks: (s, c) => `Men ${prName(s, c)} called conspirators have been put to death. The motion is thanks to the gods for Caesar's safety: the Senate is to thank heaven for their deaths.`,
  favourite: (s, c) => `The motion is a gilded statue in the Curia and the honours of a consul for the man who stands closest to ${prName(s, c)} this year, a man the whole House despises.`,
};

const VOTE_OPENINGS: Opening[] = [
  { text: () => 'The Senate is summoned for the Kalends. The night before, your freedman brings word of what the consuls will put to the House.' },
  { text: () => 'In the Curia the benches are fuller than usual, and quieter. The consul-designate, asked first, is already on his feet with a written speech.' },
  { text: () => 'At the morning salutation a friend takes you aside. "Tomorrow they put a motion. Stay at home if you can." You go to the Curia.' },
];
const AWAY_OPENINGS: Opening[] = [
  { text: () => 'You have stood against the House twice under this Caesar, and men have started to leave a space on the bench around you.' },
  { text: () => 'Your friends come in the evening, one by one. They say the same thing in different words: you cannot go on doing this in the Curia.' },
  { text: () => 'A slave you do not know hands your porter a note with no name on it: "They are writing down what you say."' },
];
const HELV_OPENINGS: Opening[] = [
  { text: (s, c) => `A freedman from ${prName(s, c)}'s household is waiting in your atrium before the clients have gone.` },
  { text: () => 'The note comes sealed with Caesar\'s ring, and it is short.' },
  { text: (s, c) => `At the salutation ${prName(s, c)} takes you by the arm, kindly, and speaks low so the others cannot hear.` },
];
const CHARGE_OPENINGS: Opening[] = [
  { text: (s) => `It has been ${Math.max(1, Math.round(since(s, 'sellaAway') / 12))} year${since(s, 'sellaAway') >= 18 ? 's' : ''} since you last sat in the Curia.` },
  { text: () => 'Your seat in the Curia has stood empty so long that the young senators no longer know whose it is.' },
  { text: () => 'A friend comes from the Senate at a run, still in his toga, and will not sit down.' },
];

/** Each month: the friends' account of a death among friends; the empty seat and its charge; the shameful vote. */
export function sellaVacuaMonthly(s: GameState): void {
  if (s.gameOver || s.pending.length || player(s).exiled) return;
  // His friends write up his death, a year or more after it, for whoever now heads the house.
  if (s.flags.sellaDied !== undefined && since(s, 'sellaDiedAt') >= 12 && player(s).alive && chance(s, 0.1)) {
    const who = s.sflags.sellaDiedName || 'your predecessor';
    log(s, `The friends of ${who} have written down his last hours, the libation and the last words, and read it aloud among themselves.`, 'info');
    if (goodCaesar(s)) {
      const d = fx.dignitas(s, WRITEUP_DIGNITAS);
      log(s, `Under this Caesar it can be read openly, and men look at your house with respect for it. ${d}`, 'good');
    } else log(s, 'They read it only behind closed doors: under this Caesar a eulogy of such a man can cost the writer his life.', 'info');
    delete s.flags.sellaDied; delete s.flags.sellaDiedAt; delete s.sflags.sellaDiedName;
    return;
  }
  const pc = player(s);
  const pr = caesar(s);
  // A new reign: the old Caesar's grudges die with him, and an empty seat can be filled again.
  if (s.sflags.sellaUnder && s.sflags.sellaUnder !== pr?.id) {
    if (s.flags.sellaAway !== undefined) log(s, 'With a new Caesar on the Palatine, you take your seat in the Curia again.', 'info');
    resetArc(s);
  }
  // Vespasian asks you to keep away from the Senate, once in a life (the Helvidius scene)
  if (pr && histKey(pr) === 'vespasian' && pc.senator && age(s, pc) >= 25 && s.player.inRome && s.flags.sellaHelv === undefined && pc.dignitas >= 30 && chance(s, HELV_CHANCE)) {
    s.flags.sellaHelv = s.year;
    const c: Ctx = { pid: pr.id };
    c.o = rollOpening(s, 'sella_helvidius', HELV_OPENINGS, c);
    s.pending.push({ eventId: 'sella_helvidius', ctx: c });
    return;
  }
  if (!pr || !badCaesar(s) || !pc.senator || age(s, pc) < 25) return;
  // The empty seat: no more votes to sit through, until the absence itself is charged.
  if (s.flags.sellaAway !== undefined) {
    if (s.stats.monthsPlayed < (s.flags.sellaChargeAt ?? Infinity)) return;
    if (s.flags.sellaCharged) {
      delete s.flags.sellaChargeAt;
      const acc = enemyOf(s, (p) => p.id !== pr.id);
      const c: Ctx = { pid: pr.id, aid: acc?.id ?? '' };
      c.o = rollOpening(s, 'sella_charge', CHARGE_OPENINGS, c);
      s.pending.push({ eventId: 'sella_charge', ctx: c });
    } else {
      delete s.flags.sellaChargeAt; s.flags.sellaCharged = 0;
      log(s, 'No one has made a charge of your empty seat. In the Curia they have stopped looking at it.', 'info');
    }
    return;
  }
  if (!s.player.inRome) return;
  // Twice against the House: friends urge the empty seat.
  const defy = (s.flags.sellaDefy ?? 0) + (walkedOutOnCaesar(s) ? 1 : 0);
  if (defy >= 2 && defy > (s.flags.sellaOffered ?? 0) && chance(s, 0.25)) {
    s.flags.sellaOffered = defy;
    const c: Ctx = { pid: pr.id };
    c.o = rollOpening(s, 'sella_away', AWAY_OPENINGS, c);
    s.pending.push({ eventId: 'sella_away', ctx: c });
    return;
  }
  if (since(s, 'sellaAt') < VOTE_COOLDOWN || !chance(s, VOTE_CHANCE)) return;
  s.flags.sellaAt = s.stats.monthsPlayed;
  const c: Ctx = { pid: pr.id, m: motionFor(s, pr) };
  c.o = rollOpening(s, 'sella_vote', VOTE_OPENINGS, c);
  s.pending.push({ eventId: 'sella_vote', ctx: c });
}

const sameCaesar = (s: GameState, c: Ctx) => !!caesar(s) && caesar(s)!.id === String(c.pid) && !player(s).exiled;
const defied = (s: GameState, c: Ctx) => { s.flags.sellaDefy = (s.flags.sellaDefy ?? 0) + 1; s.sflags.sellaUnder = String(c.pid); };
/** Roll whether an informer starts to watch you; the line says what happened. */
const watchRoll = (s: GameState, p: number): string => {
  if (chance(s, p)) { s.flags.sellaWatch = 1; return 'Across the House a man you barely know is writing something down'; }
  return 'No one seems to be writing anything down';
};
const watchNote = (s: GameState) => (watched(s) ? ' (one already watches you)' : '');

const EV: Record<string, EventDef> = {
  sella_vote: {
    id: 'sella_vote', image: '🏛', title: () => 'A Motion in the Curia',
    valid: (s, c) => sameCaesar(s, c) && player(s).senator,
    text: (s, c) => `${openingText(VOTE_OPENINGS, s, c)}\n\n${(MOTION[String(c.m)] ?? MOTION.thanks)(s, c)}\n\nThe consul begins to call the senators by name for their opinions. Most rise only to say "I agree".`,
    options: [
      { label: 'Vote with the rest.', hint: () => `Dignitas ${signed(YIELD_DIGNITAS)}; Caesar's opinion ${signed(YIELD_OPINION)}`,
        effect: (s) => fx.join('You rise, say "I agree", and sit down again. It takes less time than breathing', fx.dignitas(s, YIELD_DIGNITAS), op(s, YIELD_OPINION)) },
      { label: 'Speak against the motion.', hint: (s) => `Dignitas ${signed(SPEAK_DIGNITAS)}; standing with the Traditionalists ${signed(SPEAK_TRAD)}, and the Stoics say your name with respect; Caesar's opinion ${signed(SPEAK_OPINION)}; ${pct(speakWatchOdds(s))} an informer starts to watch you${watchNote(s)}. Twice against the House under this Caesar, and your friends will urge you to stay away`,
        effect: (s, c) => { defied(s, c); return fx.join('You speak briefly and plainly. Nothing in the law requires this; you say so, and sit down. The motion passes anyway', fx.dignitas(s, SPEAK_DIGNITAS), fx.standing(s, 'optimates', SPEAK_TRAD), op(s, SPEAK_OPINION), watchRoll(s, speakWatchOdds(s))); } },
      { label: 'Rise and walk out of the Curia.', labelFn: (s) => (s.year > 59 ? 'Rise and walk out of the Curia, as Thrasea did.' : 'Rise and walk out of the Curia.'),
        hint: (s) => `Dignitas ${signed(WALK_DIGNITAS)}; standing with the Traditionalists ${signed(WALK_TRAD)}; Caesar's opinion ${signed(WALK_OPINION)}; ${pct(walkWatchOdds(s))} an informer starts to watch you${watchNote(s)}. Twice against the House under this Caesar, and your friends will urge you to stay away`,
        effect: (s, c) => { defied(s, c); return fx.join('You gather your toga and walk to the bronze doors while the consul is still calling names. Behind you the voting goes on', fx.dignitas(s, WALK_DIGNITAS), fx.standing(s, 'optimates', WALK_TRAD), op(s, WALK_OPINION), watchRoll(s, walkWatchOdds(s))); } },
    ],
  },
  sella_away: {
    id: 'sella_away', image: '🪑', title: () => 'The Empty Seat',
    valid: (s, c) => sameCaesar(s, c) && player(s).senator,
    text: (s, c) => `${openingText(AWAY_OPENINGS, s, c)}\n\nThere is another way, short of exile. A senator may simply stop coming to the Curia: plead his health, his estates, his studies, and leave his seat empty. Thrasea Paetus did it for three years under Nero. It was the empty seat, in the end, that his accusers charged.`,
    options: [
      { label: 'Stay away from the Curia.', hint: (s) => `Stress ${signed(AWAY_STRESS)}; no more shameful votes to sit through; but after ${ABSENCE_MIN}-${ABSENCE_MAX} months, ${pct(absenceChargeOdds(s))} that an accuser makes your absence itself a charge${watched(s) ? ' (an informer already watches you)' : ''}`,
        effect: (s, c) => {
          s.flags.sellaAway = s.stats.monthsPlayed; s.sflags.sellaUnder = String(c.pid);
          s.flags.sellaChargeAt = s.stats.monthsPlayed + randInt(s, ABSENCE_MIN, ABSENCE_MAX);
          s.flags.sellaCharged = chance(s, absenceChargeOdds(s)) ? 1 : 0;
          return fx.join('You send word to the consuls that your health keeps you at home, and you go back to your books and your garden', fx.stress(s, AWAY_STRESS));
        } },
      { label: 'Keep your seat.', hint: () => 'Nothing changes: the motions will keep coming, and you will keep having to answer them',
        effect: () => 'You tell your friends that a senator\'s place is in the Senate. They look at one another and do not argue' },
    ],
  },
  sella_helvidius: {
    id: 'sella_helvidius', image: '✉', title: () => 'Caesar Asks You to Stay Away',
    valid: (s, c) => sameCaesar(s, c) && player(s).senator,
    text: (s, c) => `${openingText(HELV_OPENINGS, s, c)}\n\n${prName(s, c)} would prefer that you did not come to the Senate tomorrow. It is not an order. He is not a cruel man, and the business is not shameful: only a matter on which he knows your opinion and would rather not hear it.`,
    options: [
      { label: 'Stay at home.', hint: () => `Dignitas ${signed(HELV_STAY_DIGNITAS)}; Caesar's opinion ${signed(HELV_STAY_OPINION)}`,
        effect: (s) => fx.join('You send word that you are unwell. The business passes without you', fx.dignitas(s, HELV_STAY_DIGNITAS), op(s, HELV_STAY_OPINION)) },
      { label: 'Go, but keep silent unless asked.', hint: () => `Caesar's opinion ${signed(HELV_SILENT_OPINION)}`,
        effect: (s) => fx.join('You take your seat. The consul passes over your name, and you say nothing', op(s, HELV_SILENT_OPINION)) },
      { label: 'Answer that while you are a senator, you must attend and say what you think.', hint: () => `Dignitas ${signed(HELV_SPEAK_DIGNITAS)}; Caesar's opinion ${signed(HELV_SPEAK_OPINION)}; ${pct(HELV_EXILE)} he banishes you: exile for ${HELV_EXILE_YEARS} years, a fine of 35% of your money, dignitas down by 40%, popularity −15`,
        effect: (s) => {
          const r = fx.join('You go, and when your name is called you give your opinion in full', fx.dignitas(s, HELV_SPEAK_DIGNITAS), op(s, HELV_SPEAK_OPINION));
          return chance(s, HELV_EXILE) ? fx.join(r, 'Caesar has had enough of you', exilePlayer(s, HELV_EXILE_YEARS)) : fx.join(r, 'Caesar hears you out, and lets it go');
        } },
    ],
  },
  sella_charge: {
    id: 'sella_charge', image: '⚖', title: () => 'The Charge of the Empty Seat',
    valid: (s, c) => sameCaesar(s, c) && s.flags.sellaAway !== undefined,
    text: (s, c) => {
      const a = s.people[String(c.aid)];
      return `${openingText(CHARGE_OPENINGS, s, c)}\n\n${a?.alive ? shortName(a) : 'An accuser'} has risen in the Senate to charge you, and the charge is your absence. "He has not taken the oath at the New Year. He was not here when we prayed for Caesar's safety. He sits apart and passes judgement on us all by staying away." The Fathers will hear your answer, and ${prName(s, c)} will hear what they decide.`;
    },
    options: [
      { label: 'Come to the Curia and defend yourself.', hint: (s) => `${pct(defendOdds(s))} you are cleared (dignitas ${signed(CLEARED_DIGNITAS)}, and you may keep away in peace); otherwise you are condemned: exile for ${EXILE_YEARS} years, a fine of 35% of your money, dignitas down by 40%, popularity −15`,
        effect: (s) => {
          if (chance(s, defendOdds(s))) { resetArc(s); return fx.join('You answer every charge in the speech you would have made if you had been there. The House, to its own surprise, will not condemn you', fx.dignitas(s, CLEARED_DIGNITAS)); }
          resetArc(s);
          return fx.join('The Fathers vote as Caesar wishes, and do not meet your eye', exilePlayer(s, EXILE_YEARS));
        } },
      { label: 'Leave Rome for your estate.', hint: () => `${ESTATE_YEARS} years away from Rome of your own will (no fine, no trial); stress ${signed(ESTATE_STRESS)}`,
        effect: (s) => { resetArc(s); withdraw(s, ESTATE_YEARS); return fx.join('You leave before the vote, by the Appian Way, with your books and a few slaves. The charge lapses with no one to answer it', fx.stress(s, ESTATE_STRESS)); } },
      { label: 'Die among your friends.', hint: (s) => `You die${heirNote(s)}. Dignitas ${signed(DEATH_DIGNITAS)} first, which counts to your house's glory; the house history records the manner of it; a dead man's estate is not confiscated, and his friends will write up his death`,
        effect: (s) => {
          const pc = player(s);
          const d = fx.dignitas(s, DEATH_DIGNITAS), faithful = isChristian(s);
          s.flags.sellaDied = s.year; s.flags.sellaDiedAt = s.stats.monthsPlayed; s.sflags.sellaDiedName = shortName(pc);
          resetArc(s);
          s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(pc)}, charged with his empty seat in the Senate, died among his friends rather than wait for the verdict${isChristian(s) ? '' : ', and poured his blood as a libation to Jupiter the Liberator'}.`);
          playerDies(s, 'by opening his veins among his friends, before the Senate could condemn him');
          return fx.join(faithful ? 'In the evening, in your garden, you talk with a priest about the soul while your friends wait. He has begged you not to do it, and he stays. When the consul\'s quaestor comes with the verdict you go into your bedroom and hold out both arms for the veins to be opened' : 'In the evening, in your garden, you talk with a philosopher about the soul while your friends wait. When the consul\'s quaestor comes with the verdict you go into your bedroom and hold out both arms for the veins to be opened. You sprinkle the blood on the floor and say: "We pour this to Jupiter the Liberator"', d);
        } },
    ],
  },
};
Object.assign(EVENTS, EV);
