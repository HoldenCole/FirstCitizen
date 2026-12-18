// The web of obligation. A Roman life was held together by bonds with names: amicitia (sworn political friendship),
// gratia (a service done that must be repaid), fides (your word, your protection). Other modules make bonds and
// test them; breaking one is a named breach that the man, his house and all your other friends hear about.
// This is a state module: it pushes no events, so any module (core ones included) can import it.
import type { Bond, BondKind, GameState, Person } from './types';
import { addOpinion, addRelation, kinSenators, log, player, shortName } from './util';
import { chance } from './rng';
import { rel } from './religionState';

export const BOND_NAME: Record<BondKind, string> = { amicitia: 'Sworn friend (amicitia)', gratia: 'You owe him (gratia)', beneficium: 'He owes you (beneficium)', fides: 'Your word given (fides)' };
/** What a breach costs. */
export const BREACH = { opinion: -25, house: -15, dignitas: -4, others: -5 };

export const bonds = (s: GameState): Bond[] => s.player.bonds ?? [];
/** Live (unbroken) bonds with a man, of any kind or of one kind. */
export const bondsWith = (s: GameState, pid: string, kind?: BondKind): Bond[] => bonds(s).filter((b) => b.pid === pid && b.broken === undefined && (!kind || b.kind === kind));
export const bonded = (s: GameState, pid: string, kind?: BondKind): boolean => bondsWith(s, pid, kind).length > 0;

/** Make a bond (one of each kind per man). */
export function addBond(s: GameState, kind: BondKind, pid: string, why: string): void {
  if (!s.people[pid] || pid === s.playerId || bonded(s, pid, kind)) return;
  (s.player.bonds ??= []).push({ kind, pid, since: s.stats.monthsPlayed, why });
  // the first bond of each kind explains itself, once a life
  const seen = `bondSeen_${kind}`;
  if (!s.flags[seen]) { s.flags[seen] = 1; log(s, `${BOND_NAME[kind]}: ${EXPLAIN[kind]} (Threads, on the Overview, keeps the ledger.)`, 'event'); }
}
/** What each kind of bond means, said once, the first time you make one. */
export const EXPLAIN: Record<BondKind, string> = {
  amicitia: 'a sworn friend canvasses for you, sits on your benches at trial and remembers you in his will. Votes against him cost his regard; prosecute him or savage him in the Senate and you break faith, which every man bound to you hears about.',
  gratia: 'you owe him a service. After a year he may call it in: a vote, his son brought forward, money. Refusing is ingratitude, a breach. If he dies, his son inherits the claim.',
  fides: 'you have given your word. Abandon him and you break faith.',
  beneficium: 'he owes you. Call it in from Politics: votes at your election, his following, or a purse. He sits on your benches at trial.',
};

/** A debt of gratia repaid: the bond is discharged with honour. */
export function repay(s: GameState, pid: string): string {
  const b = bondsWith(s, pid, 'gratia')[0];
  if (!b) return '';
  s.player.bonds = bonds(s).filter((x) => x !== b);
  const p = s.people[pid];
  if (p) addOpinion(p, 5, 'You repaid what you owed him');
  return p ? `your debt to ${shortName(p)} is repaid (his opinion +5)` : '';
}

/** You have broken faith with a man you were bound to. Returns the effect text, or '' if there was no bond. */
/** A bond sworn before the gods (an oath, a marriage) broken is perjury: the pietas lost, and the percent chance that
 *  Fides sends a sign (a prodigy to expiate). */
export const FIDES_PIETAS = 6;
export const FIDES_SIGN = 35;
export function breach(s: GameState, pid: string, how: string): string {
  const live = bondsWith(s, pid);
  const p = s.people[pid];
  if (!live.length || !p) return '';
  for (const b of live) b.broken = s.stats.monthsPlayed;
  addOpinion(p, BREACH.opinion, `You broke faith with him: ${how}`);
  addRelation(s, p.familyId, BREACH.house);
  const pc = player(s);
  pc.dignitas = Math.max(0, pc.dignitas + BREACH.dignitas);
  const others = bonds(s).filter((b) => b.broken === undefined && b.pid !== pid).map((b) => s.people[b.pid]).filter((q): q is Person => !!q?.alive);
  for (const q of new Set(others)) addOpinion(q, BREACH.others, `You broke faith with ${shortName(p)}`);
  // Fides had a temple on the Capitol: a bond sworn before the gods (an oath, a marriage) broken is perjury
  const sworn = live.some((b) => /oath|marriage|swore|sworn/.test(b.why));
  let god = '';
  if (sworn) {
    const r = rel(s);
    const before = r.pietas;
    r.pietas = Math.max(0, r.pietas - FIDES_PIETAS);
    if (s.flags.prodigyAt === undefined && chance(s, FIDES_SIGN / 100)) { s.flags.prodigyOwed = Math.max(s.flags.prodigyOwed ?? 0, 3_000); s.flags.prodigyAt = s.stats.monthsPlayed + 4; }
    god = `; it was sworn before the gods, and Fides is a goddess (pietas −${Math.round(before - r.pietas)}${s.flags.prodigyAt !== undefined ? '; the household waits for a sign' : ''})`;
  }
  const kinds = live.map((b) => b.kind).join(' and ');
  log(s, `You broke your ${kinds} with ${shortName(p)}: ${how}. Rome remembers who keeps faith.`, 'bad');
  return `You have broken your ${kinds} with ${shortName(p)}: his opinion ${BREACH.opinion}, his house ${BREACH.house}, dignitas ${BREACH.dignitas}${others.length ? `, and every man bound to you hears of it (opinion ${BREACH.others})` : ''}${god}`;
}

/** A bond that ends without fault on your side (he broke it, or the pact dissolved): removed, no breach. */
export function dissolve(s: GameState, pid: string, kind?: BondKind): void {
  s.player.bonds = bonds(s).filter((b) => b.pid !== pid || b.broken !== undefined || (kind !== undefined && b.kind !== kind));
}

/** At the heir's succession: friendships become the house's, debts pass to the son, broken faith is remembered, fides lapses. */
export function inheritBonds(s: GameState): void {
  s.player.bonds = bonds(s).filter((b) => b.kind !== 'fides' && s.people[b.pid]?.alive).map((b) => (b.broken !== undefined || b.why.startsWith('your father') ? b : { ...b, why: `your father's: ${b.why}` }));
}

/** Called when the Senate votes (senate.ts#resolveMotion): a promised vote is kept, or faith is broken. */
export function keepPledge(s: GameState, motionId: string, vote: 'for' | 'against' | 'abstain'): string {
  const pl = s.sflags.officiaPledge;
  if (!pl) return '';
  const [pid, stance, mid] = pl.split('|');
  if (mid !== motionId) return '';
  delete s.sflags.officiaPledge;
  if (vote === stance) return repay(s, pid);
  return breach(s, pid, vote === 'abstain' ? 'you stayed away from the vote you promised him' : 'you voted against him after giving your word');
}

/** Senators bound to you (sworn friends and men who owe you, still well disposed) who follow your vote. */
export function boundSenators(s: GameState, except?: string): Person[] {
  const kin = new Set(kinSenators(s).map((k) => k.id)); // kinsmen by marriage are counted as kin already
  const ids = new Set(bonds(s).filter((b) => b.broken === undefined && (b.kind === 'amicitia' || b.kind === 'beneficium')).map((b) => b.pid));
  return [...ids].map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && !!p.senator && !p.exiled && p.opinion >= 0 && p.familyId !== s.playerFamilyId && !kin.has(p.id) && p.id !== except);
}

/** A vote you promised a creditor on the motion now before the House (engine/officia.ts), if any. */
export function pledgeOf(s: GameState): { pid: string; stance: 'for' | 'against' } | undefined {
  const pl = s.sflags.officiaPledge;
  if (!pl) return undefined;
  const [pid, stance, mid] = pl.split('|');
  return mid === s.senate.motion?.id ? { pid, stance: stance as 'for' | 'against' } : undefined;
}
