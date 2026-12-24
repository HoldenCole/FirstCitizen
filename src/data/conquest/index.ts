// All the wars of Conquest, in the order of the list. One file a war; what a war is made of is in shape.ts.
import type { War, WarId } from './shape';
import { HANNIBAL } from './hannibal';
import { GAUL } from './gaul';
import { PHARSALUS } from './pharsalus';
import { MITHRIDATES } from './mithridates';
import { AURELIAN } from './aurelian';
export * from './shape';

export const WARS: readonly War[] = [HANNIBAL, GAUL, PHARSALUS, MITHRIDATES, AURELIAN];
/** The map of a war in a life (R742, engine/conquest/vita.ts): made from the game's own places and kept in the life's save, lent here while it is open. */
const LENT = new Map<string, War>();
export const lendWar = (w: War): void => { LENT.set(w.id, w); };
export const warOf = (id: WarId): War => WARS.find((w) => w.id === id) ?? LENT.get(id)!;
