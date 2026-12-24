// All the wars of Conquest, in the order of the list. One file a war; what a war is made of is in shape.ts.
import type { War, WarId } from './shape';
import { SCIPIO } from './scipio';
import { HANNIBAL } from './hannibal';
import { GAUL } from './gaul';
import { PHARSALUS } from './pharsalus';
import { MITHRIDATES } from './mithridates';
import { AURELIAN } from './aurelian';
export * from './shape';

export const WARS: readonly War[] = [HANNIBAL, GAUL, PHARSALUS, MITHRIDATES, AURELIAN];
/** the small war that teaches (R733): it is not one of the great wars, and is not counted among them */
export const FIRST: War = SCIPIO;
export const warOf = (id: WarId): War => (id === FIRST.id ? FIRST : WARS.find((w) => w.id === id)!);
