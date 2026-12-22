// "Caesar" is a title only from Caesar's heirs on. A game may put another man on the throne long before them (a Sulpicius
// in 165 BC): the scenes written for the emperors then speak of the Princeps. Types only, so any file may import it.
import type { GameState } from './types';

/** No Caesar has ruled yet, and none lives who will: the man on the throne is of another house. */
export function beforeCaesar(s: Pick<GameState, 'era' | 'year' | 'princepsId' | 'people'>): boolean {
  if (s.era !== 'principate' || !s.princepsId || s.year >= -27 || s.people[s.princepsId]?.nomen === 'Julius') return false;
  return !Object.values(s.people).some((p) => p.alive && p.hist === 'caesar');
}

/** The ruler's title in a scene, as the year has it: "Refer it to Caesar" becomes "Refer it to the Princeps". */
export function rulerWords(s: Pick<GameState, 'era' | 'year' | 'princepsId' | 'people'>, text: string): string {
  if (!text || !text.includes('Caesar') || !beforeCaesar(s)) return text;
  // a man's own name keeps it ("C. Julius Caesar", "Sex. Caesar")
  return text
    .replace(/(Julius |[A-Z][a-z]?\. |[a-z]us )?\bCaesar(['’]s)?/g, (m, name: string | undefined, poss: string | undefined, at: number, all: string) => {
      if (name) return m;
      const before = all.slice(0, at).trimEnd();
      const opens = !before || /[.!?:"“\n]$/.test(before) || /\n\s*$/.test(all.slice(0, at));
      return `${opens ? 'The' : 'the'} Princeps${poss ? '’' === poss[0] ? '’' : '\'' : ''}`;
    });
}
