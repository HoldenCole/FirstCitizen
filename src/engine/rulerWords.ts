// "Caesar" is a title only from Caesar's heirs on. A game may put another man on the throne long before them (a Sulpicius
// in 165 BC): the scenes written for the emperors then speak of the Princeps. A leaf module (types and
// the dated words), so any file may import it.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { dated } from '../data/datedThings';
import { houseWords } from './house';
import { asSeated } from './fastiPassed';

/** No Caesar has ruled yet, and none lives who will: the man on the throne is of another house. */
export function beforeCaesar(s: Pick<GameState, 'era' | 'year' | 'princepsId' | 'people'>): boolean {
  const r = s.princepsId ? s.people[s.princepsId] : undefined;
  if (!imperialNames(s) || !r || s.year >= 68 || r.nomen === 'Julius' || r.hist === 'octavian') return false; // Caesar's heir is Caesar from 44 BC: no "the young the Princeps" (R584)
  // after 27 BC too, if the man on the throne is none of history's and none of them, nor any Julius, has ever sat there (R542): a man who kills Tiberius is Caesar after him
  if (s.year >= -27 && (r.hist || Object.values(s.people).some((p) => (p.hist || p.nomen === 'Julius') && p.offices.some((o) => o.office === 'princeps')))) return false;
  return !Object.values(s.people).some((p) => p.alive && p.hist === 'caesar');
}

/** Caius Julius Caesar himself rules, as dictator: there is no First Citizen yet, and everyone calls him Caesar. */
export function dictatorCaesar(s: Pick<GameState, 'year' | 'princepsId' | 'people'>): boolean {
  return s.year < -27 && !!s.princepsId && s.people[s.princepsId]?.hist === 'caesar';
}

/** The words of a shown text as the year has them: the ruler's title ("Refer it to Caesar" becomes "Refer it to the
 *  Princeps"), and the coins, courts, authors and rites of data/datedThings.ts,
 *  the house he lives in (engine/house.ts), and the consul there is where a line has one who was passed over
 *  (engine/fastiPassed.ts). */
export function rulerWords(s: Pick<GameState, 'era' | 'year' | 'princepsId' | 'people'>, text: string): string {
  return dated(caesarWords(s, 'player' in s ? asSeated(s as GameState, houseWords(s as GameState, text)) : text), s.year);
}
function caesarWords(s: Pick<GameState, 'era' | 'year' | 'princepsId' | 'people'>, text: string): string {
  // the dictator Caesar never bore the name of Princeps: what is said of the Princeps is said of him by his own (R570)
  if (text && dictatorCaesar(s)) return text.replace(/\b(?:[Tt]he )?(?:new )?Princeps\b(?! Senatus)(['’]s?(?![a-z]))?/g, (_m, poss: string | undefined) => `Caesar${poss ? `${poss[0]}s` : ''}`);
  if (!text || !text.includes('Caesar') || !beforeCaesar(s)) return text;
  // a man's own name keeps it ("C. Julius Caesar", "Sex. Caesar")
  return text.replace(/\bnew Caesar\b/g, 'new Princeps')
    .replace(/(Julius |[A-Z][a-z]?\. |[a-z]us )?\bCaesar(['’]s)?/g, (m, name: string | undefined, poss: string | undefined, at: number, all: string) => {
      if (name) return m;
      const before = all.slice(0, at).trimEnd();
      const opens = !before || /[.!?:"“\n]$/.test(before) || /\n\s*$/.test(all.slice(0, at));
      return `${opens ? 'The' : 'the'} Princeps${poss ? '’' === poss[0] ? '’' : '\'' : ''}`;
    });
}
