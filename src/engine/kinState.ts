// A family that acts: the player's kin by blood and marriage, and what they do for (or against) him.
// This module holds the helpers and the yearly upkeep; the events and the decision are in engine/kin.ts.
// It imports nothing that registers content, so elections and turn can use it without a cycle.
import type { GameState, Person } from './types';
import { kinTie } from './family';
import { addOpinion, age, fmtMoney, log, shortName } from './util';
import { chance } from './rng';

/** Your living kin outside yourself, by blood or marriage, in your house or another. */
export function kinsfolk(s: GameState, o: { minAge?: number; maxAge?: number; men?: boolean; outside?: boolean } = {}): Person[] {
  return Object.values(s.people).filter((p) => {
    if (!p.alive || p.id === s.playerId) return false;
    if (o.men && p.gender !== 'm') return false;
    if (o.outside && p.familyId === s.playerFamilyId) return false;
    const a = age(s, p);
    if (o.minAge !== undefined && a < o.minAge) return false;
    if (o.maxAge !== undefined && a > o.maxAge) return false;
    return !!kinTie(s, p);
  });
}

export const isInLaw = (s: GameState, p: Person): boolean => /-in-law/.test(kinTie(s, p) ?? '');
/** "your father-in-law Q. Fabius" */
export const kinName = (s: GameState, p: Person): string => `your ${kinTie(s, p) ?? 'kinsman'} ${shortName(p)}`;

/** Kin in the Senate canvass for a man they like, and against one they don't (each ±2, at most ±4). */
export function kinElectionParts(s: GameState): [string, number][] {
  const kin = kinsfolk(s, { minAge: 25, men: true }).filter((p) => p.senator && !p.exiled);
  const warm = kin.filter((p) => p.opinion >= 30);
  const cold = kin.filter((p) => p.opinion <= -30);
  const names = (ps: Person[]) => ps.slice(0, 3).map((p) => `${kinTie(s, p)} ${shortName(p)}`).join(', ') + (ps.length > 3 ? '…' : '');
  const out: [string, number][] = [];
  if (warm.length) out.push([`Your kin canvass for you (${names(warm)})`, Math.min(4, warm.length * 2)]);
  if (cold.length) out.push([`Kin who work against you (${names(cold)})`, -Math.min(4, cold.length * 2)]);
  return out;
}

/** Loans to kin come due each January: most pay, some can't. */
export function kinYearly(s: GameState, lines: string[]): void {
  for (const k of Object.keys(s.flags)) {
    if (!k.startsWith('kinloan_')) continue;
    const id = k.slice(8);
    const amt = s.flags[k];
    delete s.flags[k];
    const p = s.people[id];
    s.player.favours = s.player.favours.filter((f) => !(f.personId === id && f.reason === 'a loan from you'));
    if (!p?.alive || p.exiled) { lines.push(`A loan of ${fmtMoney(amt)} denarii to a kinsman is lost with him.`); continue; }
    if (chance(s, 0.8)) {
      const back = Math.round(amt * 1.1);
      s.player.money += back;
      addOpinion(p, 5, 'You lent him money when he needed it');
      const t = `${shortName(p)} repays your loan with interest: +${fmtMoney(back)} denarii.`;
      log(s, t, 'good');
      lines.push(t);
    } else {
      const t = `${shortName(p)} cannot repay the ${fmtMoney(amt)} denarii you lent him. Family is family.`;
      log(s, t, 'bad');
      lines.push(t);
    }
  }
}
