// Money as the page shows it: a bare number, on the scale of the year on screen (data/coinage.ts).
import { bare, treasuryShown } from '../data/coinage';
import { shownYear } from './datedWords';

export const coins = (n: number): string => bare(n, shownYear() ?? 0);
export const stateCoins = (n: number): string => treasuryShown(n, shownYear() ?? 0);
