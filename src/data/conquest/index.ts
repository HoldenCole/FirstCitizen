// All the wars of Conquest, in the order of their years. One file a war; what a war is made of is in shape.ts, and the rule of
// its own that a war may have is in engine/conquest/twists.ts.
import type { War, WarId } from './shape';
import { SCIPIO } from './scipio';
import { SICILY } from './sicily';
import { HANNIBAL } from './hannibal';
import { MITHRIDATES } from './mithridates';
import { SPARTACUS } from './spartacus';
import { GAUL } from './gaul';
import { PHARSALUS } from './pharsalus';
import { ACTIUM } from './actium';
import { FOUR } from './four';
import { DACIA } from './dacia';
import { AURELIAN } from './aurelian';
export * from './shape';

export const WARS: readonly War[] = [SICILY, HANNIBAL, MITHRIDATES, SPARTACUS, GAUL, PHARSALUS, ACTIUM, FOUR, DACIA, AURELIAN];
/** the small war that teaches (R733): it is not one of the great wars, and is not counted among them */
export const FIRST: War = SCIPIO;
/** The map of a war in a life (R742, engine/conquest/vita.ts): made from the game's own places and kept in the life's save, lent here while it is open. */
const LENT = new Map<string, War>();
export const lendWar = (w: War): void => { LENT.set(w.id, w); };
/** A war of the player's own making (R741): its id is its code, and engine/conquest/factum.ts reads it. */
export const MAKER: { make?: (id: string) => War | undefined } = {};
export const warOf = (id: WarId): War => (id === FIRST.id ? FIRST : WARS.find((w) => w.id === id) ?? LENT.get(id) ?? MAKER.make?.(id))!;
/** The list by age: a heading, and the year before which it holds. */
export const AGES: readonly { name: string; until: number }[] = [{ name: 'The Republic', until: -60 }, { name: 'The end of the Republic', until: 0 }, { name: 'The emperors', until: 999 }];
export const warsOf = (i: number): readonly War[] => WARS.filter((w) => w.year < AGES[i].until && (i === 0 || w.year >= AGES[i - 1].until));
