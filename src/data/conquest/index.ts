// All the wars of Conquest, in the order of the list. One file a war; what a war is made of is in shape.ts.
import type { War, WarId } from './shape';
import { HANNIBAL } from './hannibal';
import { GAUL } from './gaul';
import { PHARSALUS } from './pharsalus';
import { MITHRIDATES } from './mithridates';
import { AURELIAN } from './aurelian';
export * from './shape';

export const WARS: readonly War[] = [HANNIBAL, GAUL, PHARSALUS, MITHRIDATES, AURELIAN];
export const warOf = (id: WarId): War => WARS.find((w) => w.id === id)!;
