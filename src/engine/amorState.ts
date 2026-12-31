// Whom the head of the house is courting (R874), read by the systems that would otherwise marry her off or ask him to marry
// somebody else. A state module: no events, no scenes. The courting itself is engine/amor.ts.
import type { Amor, GameState, Person } from './types';
import { player } from './util';

export const amorOf = (s: GameState): Amor | undefined => s.player.amor;
/** She: a woman of the lists, or a neighbour's daughter, who is written into the world only when she marries into the house. */
export const herOf = (s: GameState): Person | undefined => { const a = s.player.amor; return a ? a.own?.person ?? s.people[a.id] : undefined; };
/** The man to whom she says yes on some days. */
export const rivalOfHeart = (s: GameState): Person | undefined => { const id = s.player.amor?.riv?.id; return id ? s.people[id] : undefined; };
/** Betrothed: the ring is on her finger and the day is set. */
export const betrothed = (s: GameState): boolean => s.player.amor?.yes !== undefined;
/** Nobody else marries her while you are at her door, nor him while he is: that is played out, and not drawn by lot in January. */
export const spokenFor = (s: GameState, id: string): boolean => !!s.player.amor && (s.player.amor.id === id || s.player.amor.riv?.id === id);
/** It is over, whatever ended it: nothing is left on either of them. */
export function clearAmor(s: GameState): void {
  const a = s.player.amor; if (!a) return;
  const pc = player(s), w = s.people[a.id];
  if (pc?.betrothedTo === a.id) delete pc.betrothedTo;
  if (w && w.betrothedTo) delete w.betrothedTo;
  s.player.amorPast = [...(s.player.amorPast ?? []).filter((x) => x !== a.id), a.id].slice(-12);
  delete s.player.amor;
}
