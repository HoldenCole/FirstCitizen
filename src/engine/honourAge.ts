// What a general could hope for, by the age he lived in (R613): Balbus in 19 BC was the last private man to ride in triumph;
// the ornaments were voted until Hadrian (ILS 1056), and after that a statue in Trajan's Forum (ILS 1098, 1222).
import { imperialNames } from './factionNames';
import type { GameState } from './types';

export type HonourAge = 'triumph' | 'ornaments' | 'statue';
export const honourAge = (s: GameState): HonourAge =>
  (!imperialNames(s) || s.princepsId === s.playerId || s.year < -19 ? 'triumph' : s.year < 138 ? 'ornaments' : 'statue');
export const HONOUR: Record<HonourAge, string> = { triumph: 'a triumph', ornaments: 'the triumphal ornaments', statue: 'a statue in Trajan\'s Forum' };
