// All the events of chance, file by file. A file is one kind of man or matter: each life draws some of the sets of each file
// (engine/fortuna.ts), so that a soldier's sets and a senator's are both there whichever he becomes.
import type { Fors } from './types';
import { COMMON } from './common';

export const FILES: Record<string, Fors[]> = {
  common: COMMON,
};
export const FORTUNA: Fors[] = Object.values(FILES).flat();
export const FORS: Record<string, Fors> = Object.fromEntries(FORTUNA.map((f) => [f.id, f]));
