// Station (Round 530): who the player is, for the words the world uses to him. A scene that calls him "a young man of
// good family", has him addressed as a senator, or gives him "a kinsman among Pompey's friends" must be true of the man
// playing: a shopkeeper's son from the Subura is none of those things, and a man of fifty is not young. These helpers
// read his birth (the background he began with, or, for an heir, what his father made of the house), his rank (in the
// Senate or not, a knight or not) and his age, and give the phrase that fits. Pure reads: no dice, no state.
//
// Roman usage behind the words: nobilis was the man whose ancestors had held curule office (Cicero, Verrines 2.5.180;
// Pro Murena 17); a new man (novus homo) was the first of his house in the Senate; the Luperci and the young men who
// rode in the parade of knights were of equestrian birth or better (Dionysius 6.13.4; Valerius Maximus 2.2.9); a young
// man went to war in a general's tent through a kinsman or a friend of his house (Tacitus, Agricola 5.1; Cicero, Pro
// Plancio 27, on Plancius in the tent of A. Torquatus).

import type { GameState, Person } from './types';
import { freedHouse } from './libertusState';
import { age, houseHasMasks, kinSenators, playerFamilyMembers, player, yearsBetween } from './util';

/** What he was born, as the world sees it. */
export type Birth = 'patrician' | 'noble' | 'eques' | 'newman' | 'subura' | 'conscript' | 'ally' | 'provincial' | 'freedman' | 'freedson';

const CURULE = ['aedile', 'praetor', 'consul', 'censor', 'dictator'];

/** Has a man of the house before him held a curule office (the mark of a noble house)? His own offices do not count:
 *  a new man who becomes consul makes his sons noble, not himself. */
function ancestorsCurule(s: GameState): boolean {
  const me = s.playerId;
  if (playerFamilyMembers(s).some((p) => p.id !== me && p.offices.some((o) => CURULE.includes(o.office)))) return true;
  // the dead, too: the house's history names them
  return s.player.generation > 1 && s.player.houseHistory.some((h) => /\b(consul|praetor|aedile|censor|dictator)\b/i.test(h));
}

/** His birth. A man who began the game has the birth of his background; his heir is born into what the house became. */
export function birthOf(s: GameState): Birth {
  const fam = s.families[s.playerFamilyId];
  if (fam?.patrician) return 'patrician';
  const bg = s.sflags.background;
  if (bg === 'nobilis' || bg === 'heir') return 'noble';
  if (freedHouse(s) && s.player.generation <= 2) return s.player.generation <= 1 ? 'freedman' : 'freedson';
  if (s.player.generation > 1) {
    if (ancestorsCurule(s)) return 'noble';
    if (s.flags.equestrian || (fam?.prestige ?? 0) >= 25 || playerFamilyMembers(s).some((p) => p.id !== s.playerId && p.senator)) return 'eques';
  }
  if (bg === 'novus') return 'newman';
  if (bg === 'miles') return s.player.generation > 1 ? 'subura' : 'conscript';
  if (bg === 'socius') return s.player.generation > 1 ? 'subura' : 'ally';
  if (bg === 'provincial') return s.player.generation > 1 ? 'subura' : 'provincial';
  return 'subura';
}

/** Born to a house of rank: patrician, or noble (a consul or praetor among his forebears). */
export const wellBorn = (s: GameState): boolean => ['patrician', 'noble'].includes(birthOf(s));
/** Born humble: the street, the ranks, the allied cohorts, the provinces. */
export const humbleBorn = (s: GameState): boolean => ['subura', 'conscript', 'ally', 'provincial', 'freedman', 'freedson'].includes(birthOf(s));
/** A man of standing now: well born, a knight by birth or by the gold ring, or in the Senate. */
export const ofStanding = (s: GameState): boolean => !humbleBorn(s) || !!s.flags.equestrian || isSenator(s);
/** He has the broad stripe already: a senator's or a consul's son wears it by birth, and Caesar's officer by his place. */
export function broadStriped(s: GameState): boolean {
  const f = s.people[player(s).fatherId ?? ''];
  return isSenator(s) || !!s.flags.latusClavus || (s.year >= -27 && !!f && (f.senator || f.offices.some((o) => o.office !== 'princeps'))) || (s.player.postsHeld ?? []).includes('trib_lat') || s.player.post?.id === 'trib_lat';
}
/** He sits in the Senate. */
export const isSenator = (s: GameState): boolean => !!player(s)?.senator;

/** Wax masks of forebears in his atrium: a well-born house has them; a new house has them only once a father or
 *  grandfather held curule office (his own first mask makes him an ancestor, not a descendant). */
export const ancestorsMasked = (s: GameState): boolean => wellBorn(s) || (s.player.generation > 1 && houseHasMasks(s));

/** "young man" to 29, "man" after. */
export const youngMan = (s: GameState): string => (age(s, player(s)) < 30 ? 'young man' : 'man');
/** He is young enough to be spoken of as a young man. */
export const isYoung = (s: GameState): boolean => age(s, player(s)) < 30;

/** How he is described in a line about him: "a young man of good family", "a shopkeeper's son from the Subura". */
export function birthLine(s: GameState): string {
  const m = youngMan(s);
  switch (birthOf(s)) {
    case 'patrician': return `a ${m} of an old patrician house`;
    case 'noble': return `a ${m} of good family`;
    case 'eques': return `a ${m} of an equestrian house`;
    case 'newman': return `a knight's son from a country town`;
    case 'conscript': return `a farmer's son who learned his trade in the ranks`;
    case 'ally': return `an Italian of the allied cohorts`;
    case 'provincial': return `a provincial who served in the auxiliary cohorts`;
    case 'freedman': return `a freedman, born a slave`;
    case 'freedson': return `a freedman's son`;
    default: return s.player.generation > 1 ? `a ${m} of no great family` : `a shopkeeper's son from the Subura`;
  }
}

/** How a stranger in the street hails him: "senator" only if he sits in the Senate. */
export function addressAs(s: GameState): string {
  if (isSenator(s)) return 'senator';
  if (wellBorn(s)) return 'noble sir';
  if (ofStanding(s)) return 'sir';
  return 'friend';
}

/** "a man of your rank", said truly: a senator, a man of your house, a knight, or a man of your means. */
export function manOfYourRank(s: GameState): string {
  if (isSenator(s)) return 'a senator';
  if (wellBorn(s)) return 'a man of your house';
  if (s.flags.equestrian) return 'a knight of Rome';
  return 'a man of your means';
}

/** A living kinsman of rank he can claim: a senator of his own house, or one of a house bound to his by marriage. */
export function greatKinsman(s: GameState): Person | undefined {
  const own = playerFamilyMembers(s).filter((p) => p.id !== s.playerId && p.gender === 'm' && p.senator && !p.exiled);
  return own[0] ?? kinSenators(s)[0];
}
/** He can claim kin among the great: a noble house has them, or a living senator is his kinsman. */
export const hasGreatKin = (s: GameState): boolean => wellBorn(s) || !!greatKinsman(s);

/** What a man on a governor's staff is called. A legate was a senator (Digest 1.18; Cicero, Verrines 2.1.44: legates come
 *  from the Senate); a man who was not one went out as a comes, one of the governor's companions. */
export const staffWord = (s: GameState, role: 'legate' | 'quaestor' | 'tribune'): string =>
  (role === 'quaestor' ? 'quaestor' : role === 'tribune' ? 'military tribune' : isSenator(s) ? 'legate' : 'companion');

/** His age in whole months. */
export function ageMonths(s: GameState, p: Person = player(s)): number {
  return yearsBetween(p.birthYear, s.year) * 12 + s.month - p.birthMonth;
}
/** Months since he put on the toga of manhood: at the game's start if he began a man, else about his sixteenth year
 *  (an early toga, before sixteen, counts as just now). */
export function monthsSinceToga(s: GameState): number {
  const am = ageMonths(s);
  const atStart = am - (s.stats.monthsPlayed ?? 0);
  if (s.player.generation <= 1 && atStart >= 16 * 12) return s.stats.monthsPlayed ?? 0;
  return Math.max(0, am - 16 * 12);
}
/** The toga is new on him: three months or less. */
export const togaNew = (s: GameState): boolean => monthsSinceToga(s) <= 3;
