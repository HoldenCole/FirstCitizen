// Who the player is now (R545e): one answer to it, asked wherever a scene is chosen or an action shown. His rank, from the
// slave-born to Caesar, and what he is besides: a ward, a man with an empty purse, a soldier, an exile, a man serving abroad.
// data/ranks.ts says who may meet what. A leaf over types and the small state helpers, so the engine's roots can import it.
import { waits } from './primordiaState';
import type { GameState } from './types';
import { ACTION_BANDS, ACTION_ROLES, FOR_BOY_PRINCEPS, FOR_WARDS, NOT_CAESAR, NOT_CAPTIVE, NOT_PAUPER, RANDOM_BANDS, type Role } from '../data/ranks';
import { isCaptive } from './captiveState';
import { isWard } from './childState';
import { orphan } from './solusState';
import { isFreedman } from './libertusState';
import { netWorth, player, rankOf } from './util';
import { riteEnded } from './riteLaw';

/** From the lowest to the highest. A soldier in the ranks counts as one whatever he owns. */
export const RANKS_OF_MEN = ['slaveborn', 'poor', 'citizen', 'soldier', 'knight', 'senator', 'consular', 'caesar'] as const;
export type RankNow = (typeof RANKS_OF_MEN)[number];
export interface WhoNow {
  rank: RankNow;
  role: Role;
  /** a boy under a guardian */
  ward: boolean;
  /** little money and nothing to sell, or in debt */
  pauper: boolean;
  exile: boolean;
  /** serving, governing or posted away from Rome */
  abroad: boolean;
  /** born a slave, whatever he has become */
  freedman: boolean;
}

/** Under this sum in hand, with nothing else to his name, a man is poor. */
export const POOR_CASH = 400;
export const POOR_WORTH = 2_500;

/** He holds the throne: under the emperors, or as First Citizen of a Republic that has fallen to him. */
export const onThrone = (s: GameState): boolean => !!s.princepsId && s.princepsId === s.playerId;
export function isPauper(s: GameState): boolean {
  if (onThrone(s) || isWard(s)) return false;
  return s.player.money < 0 || (s.player.money < POOR_CASH && netWorth(s) < POOR_WORTH);
}
export function whoNow(s: GameState): WhoNow {
  const pc = player(s), ward = isWard(s), pauper = isPauper(s), exile = !!pc.exiled, freedman = isFreedman(s);
  const r = rankOf(s, pc);
  const rank: RankNow = onThrone(s) ? 'caesar' : r >= 3 ? 'consular' : pc.senator || r === 2 ? 'senator' : s.player.soldier ? 'soldier'
    : freedman ? 'slaveborn' : r === 1 && !pauper ? 'knight' : pauper ? 'poor' : 'citizen';
  const role: Role = rank === 'caesar' ? 'caesar' : ward ? 'ward' : exile ? 'exile' : s.player.soldier ? 'soldier' : pauper ? 'pauper' : 'citizen';
  return { rank, role, ward, pauper, exile, freedman, abroad: !!(s.player.command || s.player.staffPost || s.player.aide) || !s.player.inRome };
}

const words = (t: string): string[] => t.split(/\s+/).filter(Boolean);
/** Whether a man is in a band. */
export function inBand(w: WhoNow, band: string): boolean {
  const l = words(band), from = l.find((x) => x.startsWith('from:'))?.slice(5) as RankNow | undefined;
  if (!l.includes(w.role)) return false;
  // a freedman with a knight's money is asked what a knight is asked; the ladder is only about standing
  return !from || w.role === 'caesar' || RANKS_OF_MEN.indexOf(w.rank) >= RANKS_OF_MEN.indexOf(from) || (from === 'knight' && w.freedman && !w.pauper);
}

/** A list of ids, some ending in a star, as a question. */
function matcher(list: string): (id: string) => boolean {
  const l = words(list), plain = new Set(l.filter((x) => !x.endsWith('*'))), heads = l.filter((x) => x.endsWith('*')).map((x) => x.slice(0, -1));
  return (id) => plain.has(id) || heads.some((h) => id.startsWith(h));
}
const notCaesar = matcher(NOT_CAESAR), notPauper = matcher(NOT_PAUPER), forWards = matcher(FOR_WARDS), notCaptive = matcher(NOT_CAPTIVE), forBoy = matcher(FOR_BOY_PRINCEPS);
/** The boy on the throne: neither Caesar's scenes nor the ordinary ward's are his. */
const boyOnIt = (w: WhoNow): boolean => w.ward && w.rank === 'caesar';

/** May the lot fall on this scene for him? On a prisoner of war none falls but a sign in the sky: his captors send him the rest. */
/** The lot's scenes that write to a mother who is dead: not for the man who began with nobody (R875). */
const OF_HIS_PEOPLE = new Set(['camp_letter']);
export const mayMeet = (s: GameState, id: string, w: WhoNow = whoNow(s)): boolean => !riteEnded(s, id) && !(OF_HIS_PEOPLE.has(id) && orphan(s)) && !waits(s, id) && (!isCaptive(s) || id === 'omen') && (!boyOnIt(w) || forBoy(id)) && inBand(w, RANDOM_BANDS[id] ?? 'citizen');

/** A scene in the queue: is it still for the man he is now? Most scenes that follow from an earlier one go on whatever has
 *  become of him; Caesar, a ward, a prisoner and a man with an empty purse have their own lists. */
export function forHim(s: GameState, id: string, w: WhoNow = whoNow(s)): boolean {
  if (riteEnded(s, id)) return false; // the old rites are over (engine/riteLaw.ts)
  if (isCaptive(s) && notCaptive(id)) return false;
  if (id.startsWith('fo_')) return true; // its own `valid` asks who he is (engine/fortuna.ts)
  const band = RANDOM_BANDS[id];
  if (boyOnIt(w)) return forBoy(id);
  if (w.role === 'caesar') return band ? inBand(w, band) : !notCaesar(id);
  if (w.role === 'ward') return band ? inBand(w, band) : forWards(id);
  if (w.pauper && notPauper(id)) return false;
  return band !== 'caesar';
}

const BY_ACTION: Record<string, string> = {};
for (const [k, l] of Object.entries(ACTION_BANDS)) for (const id of words(l)) BY_ACTION[id] = ACTION_ROLES[k as keyof typeof ACTION_ROLES];
export const actionBand = (id: string): string | undefined => BY_ACTION[id];
/** Why this action is not for him at all; null when it is. The page leaves such an action out. */
export function notYours(s: GameState, id: string, w: WhoNow = whoNow(s)): string | null {
  const b = BY_ACTION[id];
  if (!b || inBand(w, b)) return null;
  return w.role === 'caesar' ? 'That is a private man\'s business. You are the first man in Rome, and others do it for you.'
    : w.role === 'soldier' ? 'You are in the ranks: that is for a man with his days to himself.'
      : b === 'caesar' ? 'Only Caesar does that.' : b === 'soldier' ? 'That is done in camp.' : 'That is not for you now.';
}
