// The men who served under him in a war that was fought on the map, and what is still between them and him (R808). A leaf: the war
// (conquest/vita.ts) begins it when it is over, and the scenes are in commilitones.ts.
import type { GameState } from './types';
import { absMonth } from './courts';

export interface Milites {
  /** the war by its name, who it was that led there, and the general he served under (none, if he was the general himself) */
  war: string; who: string; gov?: string;
  /** the centurion of his best band: he comes to every scene */
  man: string;
  /** the scene that is to come, and its month */
  next: number; at: number;
  /** what the men have had from him: it is what they will do for him */
  owe: number;
  /** what became of the silver: told of, kept by the men, or halved with him; and where the men live */
  box?: 'told' | 'kept' | 'half'; land?: 'his' | 'public' | 'none';
}
export const LAST = 5;
/** Men of the towns of Italy, who may have been centurions in any age. */
const MEN = ['Marcus Caelidius', 'Gaius Varenius', 'Sextus Orfius', 'Titus Gavius', 'Numerius Stallius', 'Quintus Decidius', 'Aulus Tettius', 'Lucius Herennuleius', 'Publius Salvidenus', 'Gaius Vesonius', 'Marcus Titucius', 'Titus Aufustius'];
/** Which of them: no dice are thrown, so the rest of the life goes as it would have gone. */
const pickMan = (s: GameState, war: string): string => { let h = 0; for (const c of `${s.playerId}${war}${s.year}`) h = (h * 31 + c.charCodeAt(0)) >>> 0; return MEN[h % MEN.length]; };

/** The war is over for him, and his men go home. One story at a time: whoever still has one going keeps the men that he had. */
export function menGoHome(s: GameState, war: string, gov?: string): void {
  const me = s.people[s.playerId]; if (s.gameOver || !me?.alive || (s.milites && s.milites.who === s.playerId && s.milites.next <= LAST)) return;
  s.milites = { war, who: s.playerId, ...(gov ? { gov } : {}), man: pickMan(s, war), next: 1, at: absMonth(s) + 2, owe: 0 };
}
