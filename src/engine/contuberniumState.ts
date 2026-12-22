// Which deaths in the house are told as a scene of their own (engine/contubernium.ts, R529) instead of the plain
// Mourning (events.ts death_in_family). Kept free of event imports so that family.ts can ask it.
import type { GameState, Person } from './types';
import { age, player } from './util';

/** The kin whose deaths are scenes: a wife, a child old enough to have been mourned (Numa: not under three, Plutarch,
 *  Numa 12), a brother or sister, a father or mother. Uncles, cousins and in-laws keep the plain Mourning. */
export const KIN_SCENE_RELS = ['wife', 'son', 'daughter', 'brother', 'sister', 'father', 'mother'] as const;
export type KinRel = (typeof KIN_SCENE_RELS)[number];
export const KIN_SCENE_MIN_AGE = 3;

/** The scene for this death in the house, if it is one: a grown head of the house, and a near kinsman. Pure. */
export function kinSceneFor(s: GameState, p: Person, rel: string): boolean {
  const pc = player(s);
  if (!pc?.alive || p.id === pc.id || age(s, pc) < 16) return false;
  if (!(KIN_SCENE_RELS as readonly string[]).includes(rel)) return false;
  return age(s, p) >= KIN_SCENE_MIN_AGE;
}

/** The pending entry for a death in the house: the kin scene, or the plain Mourning with the same context. */
export function deathScene(s: GameState, p: Person, rel: string, ctx: Record<string, string | number>): { eventId: string; ctx: Record<string, string | number> } {
  return kinSceneFor(s, p, rel) ? { eventId: 'contub_kin', ctx: { ...ctx, pid: p.id, rel, dn: (s.flags.kinDeathN = (s.flags.kinDeathN ?? 0) + 1) } } : { eventId: 'death_in_family', ctx: { ...ctx, dead: p.id } };
}
