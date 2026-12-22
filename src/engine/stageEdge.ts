// What the first steps of a staged affair (engine/stageBeats.ts) have won or lost for its decisive one, in parts of a
// hundred. It is written on the waiting scene (ctx.edge); events.ts puts it in flags.stageEdge while that scene is the one
// in play and takes it away after, and effects.ts checkChance adds it, so that a hint and its roll always agree.
import type { GameState, PendingEvent } from './types';

export const stageEdge = (s: GameState): number => (s.flags.stageEdge ?? 0) / 100;
/** Set the edge for the scene in play (none for most). */
export function setEdge(s: GameState, pe: PendingEvent | undefined): void {
  const e = Number(pe?.ctx.edge ?? 0);
  if (e) s.flags.stageEdge = e;
  else if (s.flags.stageEdge !== undefined) delete s.flags.stageEdge;
}
