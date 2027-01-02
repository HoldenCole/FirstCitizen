// A young man in a general's tent (R876): who he is there, and what every other page may ask of it. The scenes and the work
// are engine/tabernaculum.ts; the words are data/tabernaculum.ts. He is no officer, so none of the officers' scenes come to
// him (s.player.staffPost is theirs). No events and no dice here.
import type { Aide, GameState, Person } from './types';
import { provinceNameIn } from '../data/world';
import { staffOf } from './officiumState';
import { shortName } from './util';

export const aideOf = (s: GameState): Aide | undefined => s.player.aide;
/** Whom he serves, in the tent or as an officer. */
export const hisGeneral = (s: GameState): Person | undefined => staffOf(s)?.g;
/** What the army says of him, from 0 to 100. He keeps it from one general to the next. */
export const armyName = (s: GameState): number => Math.max(0, Math.min(100, s.flags.tab_name ?? 0));
export const tentWar = (s: GameState): boolean => s.world.wars.some((w) => w.province === staffOf(s)?.prov);
/** "aide to Marcus Fulvius", or for a boy "the general's boy". */
export const aideWord = (s: GameState, boy = s.sflags.ward === s.playerId): string => { const g = hisGeneral(s); return boy ? (g ? `the boy in ${shortName(g)}${shortName(g).endsWith('s') ? '\'' : '\'s'} tent` : 'the general\'s boy') : g ? `aide to ${shortName(g)}` : 'a general\'s aide'; };
/** The small thing that he has been given to look after, 1 to 4 (data/tabernaculum.ts DUTIES), while he is in a tent. */
export const chargeOf = (s: GameState): number => (s.player.aide ? s.flags.tab_charge ?? 0 : 0);

/** He leaves the tent and is in Rome again; the chronicle has it in the words that the map of a life looks for (iterVitae.ts). */
export function leaveTent(s: GameState, home = true): void {
  const a = s.player.aide; if (!a) return;
  const word = aideWord(s);
  delete s.player.aide;
  if (!home) return;
  s.player.inRome = true;
  s.player.houseHistory.push(`${s.year < 0 ? `${-s.year} BC` : `AD ${s.year}`}: ${shortName(s.people[s.playerId])} returned from service as ${word} in ${provinceNameIn(a.province, s.year)}.`);
}
