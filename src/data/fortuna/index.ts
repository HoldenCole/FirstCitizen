// All the events of chance, file by file. A file is one kind of man or matter: each life draws some of the sets of each file
// (engine/fortuna.ts), so that a soldier's sets and a senator's are both there whichever he becomes.
import type { Fors } from './types';
import { COMMON } from './common';
import { DOMUS } from './domus';
import { PECUNIA } from './pecunia';
import { SENATOR } from './senator';
import { URBS } from './urbs';

export const FILES: Record<string, Fors[]> = {
  common: COMMON,
  senator: SENATOR,
  pecunia: PECUNIA,
  domus: DOMUS,
  urbs: URBS,
};
export const FORTUNA: Fors[] = Object.values(FILES).flat();
export const FORS: Record<string, Fors> = Object.fromEntries(FORTUNA.map((f) => [f.id, f]));
