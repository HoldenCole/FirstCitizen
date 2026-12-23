// The end of the public rites of the old gods. The law of 24 February 391 forbade sacrifice and the temples (Codex
// Theodosianus 16.10.10); the law of 8 November 392 forbade the lamp, the incense and the wine at home as well, for the
// Lares, the Genius and the spirits of the dead (16.10.12). One answer for every rite, prodigy, festival, vow and action.
// Theodosius' word was law at Rome again after Eugenius fell (394), and nobody after him gave the temples back. A leaf.
import type { GameState } from './types';

type When = Pick<GameState, 'year' | 'month'>;
/** The laws were Christian emperors'. While the man of the house reigns himself and keeps the old gods, nobody makes them
 *  for him, and they do not hold. */
export const keepsOldGods = (s: When): boolean => { const g = s as Partial<GameState>; return !!g.princepsId && g.princepsId === g.playerId && !g.religion?.cults.includes('christ'); };

/** No victims, no temples, no reading of entrails: from March 391, when the news of February's law is known. */
export const ritesBanned = (s: When): boolean => (s.year > 391 || (s.year === 391 && s.month >= 2)) && !keepsOldGods(s);
/** Nor any rite at home, to the household gods or the dead: from November 392. */
export const homeRitesBanned = (s: When): boolean => (s.year > 392 || (s.year === 392 && s.month >= 10)) && !keepsOldGods(s);
export const RITES_SHUT = 'The emperors\' law of 391 forbids it: no man may kill a victim or enter a temple.';
export const HOME_SHUT = 'The emperors\' law of 392 forbids it, even at home.';
/** Why a rite may not be kept in public now; null when it may. */
export const ritesShut = (s: When): string | null => (ritesBanned(s) ? RITES_SHUT : null);
export const homeRitesShut = (s: When): string | null => (homeRitesBanned(s) ? HOME_SHUT : null);

/** Gratian stopped the state's money for the old rites in 382 (Symmachus, Relatio 3; Ambrose, Letters 17-18): the treasury
 *  pays for no expiation after it, though a man may still sacrifice at his own charge until the law of 391. */
export const ritesUnpaid = (s: When): boolean => (s.year > 382 || (s.year === 382 && s.month >= 10)) && !keepsOldGods(s);

const ids = (t: string) => new Set(t.split(/\s+/).filter(Boolean));
/** The scenes that are a public rite of the old gods, or turn on one: none comes once the law is known. */
export const RITE_SCENES = ids(`
  prodigy omens_questioned haruspices feriae feriae_flaw fest_megalesia robigalia october_horse compitalia oath_lapis vow_due temple_bids temple_trouble
  temple_dedication evocatio devotio domus_pontiffs vestal_scandal vestal_lot vestal_accused secular_games magna_mater pm_race
  great_sacrifice army_sacrifice imperial_vows
`);
/** And those kept at home or at the tomb. */
export const HOME_RITE_SCENES = ids('fest_parentalia parentalia_friends luctus_parentalia child_lemuria deus_hospitis');
/** The things a man does that are a rite of the old gods. */
export const RITE_ACTIONS = ids(`
  sacrifice consult_haruspex seek_priesthood watch_skies pontifical_ruling sibylline_oracle sacred_feast take_auspices vow_temple raise_temple
  mithraeum incubation keep_megalesia keep_october keep_compitalia
`);
export const HOME_RITE_ACTIONS = ids('keep_parentalia');

/** Has the law ended this scene? */
export const riteEnded = (s: GameState, id: string): boolean => (ritesBanned(s) && RITE_SCENES.has(id)) || (homeRitesBanned(s) && HOME_RITE_SCENES.has(id));
/** Why this action is against the law now; null when it is not. */
export const riteBar = (s: GameState, id: string): string | null => (RITE_ACTIONS.has(id) ? ritesShut(s) : HOME_RITE_ACTIONS.has(id) ? homeRitesShut(s) : null);
