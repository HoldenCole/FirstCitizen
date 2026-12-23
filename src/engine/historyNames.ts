// The names in a dated line. The news of the world, the wars beyond the frontier, the first meetings and the record of the
// frontier wars were written for the real men: "Antony's general Canidius", "Labienus, whom Brutus and Cassius sent",
// "Constantine marches against them". In a game that has left history's course (another man on the throne, a man dead
// before his day, a Philippi never fought) such a line is false, whatever its own table says about it. This reads the
// line itself and asks engine/timeline.ts for each man in it (R542). Pure: no dice, no state.
import { actsAsHistory, figure, idesCame, offScriptRuler } from './timeline';
import { fastiOnRails } from './fasti';
import { sullaInTheEast } from './sullaAway';
import type { GameState, Person } from './types';

/** The men of the last Republic: the years in which a line with this name in it has him act, and his keys. */
const MEN: [name: RegExp, keys: string[], from: number, to: number][] = [
  [/\bMarius\b/, ['marius'], -107, -87],
  [/\bSulla\b/, ['sulla'], -90, -79],
  [/\bPompey\b/, ['pompey', 'pompey_m'], -83, -48],
  [/\bCaesar\b/, ['caesar'], -61, -44],
  [/\bCato\b/, ['cato'], -65, -46],
  [/\bAntony\b/, ['antony'], -44, -31],
];
/** Battles that a line looks back on, and whether they were fought here. */
const DAYS: [name: RegExp, from: number, to: number, fought: (s: GameState) => boolean][] = [
  [/\bPhilippi\b|\bBrutus and Cassius\b/, -42, -28, (s) => s.flags.trv_philippi !== undefined || (fastiOnRails(s) && !offScriptRuler(s) && idesCame(s))],
  [/\bIdes of March\b/, -44, -28, idesCame],
];
/** The men and the battles a dated line names are as history had them, so far as this game has gone. */
export function namesHold(s: GameState, text: string): boolean {
  for (const [re, keys, from, to] of MEN) {
    if (s.year < from || s.year > to || !re.test(text)) continue;
    const seated = keys.filter((k) => figure(s, k));
    if (seated.length ? !seated.some((k) => actsAsHistory(s, k)) : !!offScriptRuler(s)) return false;
  }
  return DAYS.every(([re, from, to, fought]) => s.year < from || s.year > to || !re.test(text) || fought(s));
}

/** The princes of the ruling house whom the record of the frontier wars has in the field. */
const PRINCES = /\b(Agrippa|Drusus|Tiberius|Germanicus|Constantius|Constantine|Julian|Hadrian(?!['’]s Wall)|the emperor)\b/;
/** A line of the record that has a prince of the house in it, while a man history never knew holds the throne. */
export const princeless = (s: GameState, text: string): boolean => !!offScriptRuler(s) && PRINCES.test(text);

/** A great war's general is not at that war: Sulla in arms in Italy, or master of Rome, takes no Athens; and while he is
 *  in Greece he finishes no war in Italy. */
export const awayFromWar = (s: GameState, war: string | undefined, p: Person): boolean =>
  (war === 'mithridates' ? p.hist === 'sulla' && (s.princepsId === p.id || (s.era === 'civil_war' && s.sflags.cwRebel === p.id)) : sullaInTheEast(s, p));
