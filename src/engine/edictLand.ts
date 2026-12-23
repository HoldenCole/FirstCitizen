// ————————————————— Where the edicts of the Great Persecution ran —————————————————
// Diocletian's edicts were the law of the whole empire, but each emperor enforced them in his own lands. Constantius
// in Gaul and Britain pulled down a few churches and went no further (Lactantius, De mort. pers. 15.7), and the
// Donatists asked for Gallic judges because Gaul had no traditors (Optatus 1.22). In the rest of the West the
// persecution died with Diocletian's abdication on 1 May 305, after less than two years (Eusebius, Martyrs of
// Palestine 13.12). In the East Galerius enforced it until his edict of toleration in April 311, and Maximinus Daia
// renewed it in Syria, Egypt and Asia Minor that autumn, until Licinius beat him at the end of April 313.

import type { GameState } from './types';

export type EdictLand = 'constantius' | 'west' | 'east' | 'maximinus';
const CONSTANTIUS_LANDS = new Set(['gallia_transalpina', 'britannia']);
const WEST_LANDS = new Set(['italia', 'gallia_cisalpina', 'sicilia', 'sardinia', 'africa', 'hispania_citerior', 'hispania_ulterior']);
const MAXIMINUS_LANDS = new Set(['syria', 'aegyptus', 'cilicia', 'asia']);
/** absolute months: the West's persecution ends with the abdication (1 May 305), Galerius' with his edict (30 April
 *  311); Maximinus renews it in November 311 and loses at Tzirallum on 30 April 313 */
export const ABDICATION = 305 * 12 + 4, GALERIUS_EDICT = 311 * 12 + 4, MAXIMINUS_RENEWS = 311 * 12 + 10, MAXIMINUS_FALLS = 313 * 12 + 4;

/** Whose edicts reach the player, by where he is: in Rome (or at home in Italy), else his province. */
export function edictLand(s: GameState): EdictLand {
  const p = s.player;
  const prov = p.inRome ? undefined : p.command?.province ?? p.staffPost?.province ?? p.soldier?.province ?? p.post?.province;
  if (!prov || WEST_LANDS.has(prov)) return 'west';
  if (CONSTANTIUS_LANDS.has(prov)) return 'constantius';
  return MAXIMINUS_LANDS.has(prov) ? 'maximinus' : 'east';
}

/** Is this edict of the Great Persecution enforced where the player is, this month? The first (AD 303: the scriptures
 *  and the churches) or the fourth (AD 304: every man to sacrifice, or die). */
export function edictHere(s: GameState, edict: 'first' | 'fourth'): boolean {
  if (s.year < (edict === 'first' ? 303 : 304)) return false;
  if (s.princepsId === s.playerId) return false; // the emperor's own commissioners do not summon the emperor

  const land = edictLand(s);
  if (land === 'constantius') return false;
  const now = s.year * 12 + s.month;
  if (s.flags.persecution && (now < ABDICATION || (land !== 'west' && now < GALERIUS_EDICT))) return true;
  return edict === 'fourth' && land === 'maximinus' && !!s.flags.hb_galerius && now >= MAXIMINUS_RENEWS && now < MAXIMINUS_FALLS;
}

/** Is anyone hunted for the faith where he is? Before 303 an edict ran everywhere; after it, where its emperor cared to. */
export const huntedHere = (s: GameState): boolean => s.year < 303 || edictHere(s, 'first') || edictHere(s, 'fourth');
