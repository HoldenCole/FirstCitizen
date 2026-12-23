// March on until something happens (R725): the empty months of a man in the ranks go by in one press. A file of its own, for
// only the page asks for it, and what it needs (engine/passtime.ts) must not be loaded before the rest of the game.
import type { GameState, StatKey } from './types';
import { passBlocked, passTime } from './passtime';
import { tentAuto } from './papilio';
import { tentOf } from './papilioState';
import { player, STAT_NAMES } from './util';

export interface March { months: number; lines: string[]; why: string }
/** March on until something happens: a scene, a fight, a choice, the day, a man lost, or his own bad health. */
export function marchOn(s: GameState, most = 12): March {
  const lines: string[] = [], me = s.playerId; let months = 0, why = '';
  if (passBlocked(s)) return { months, lines, why: 'something is waiting' };
  while (months < most) {
    const t0 = tentOf(s); if (!t0) { why = 'You are out of the ranks'; break; }
    if (!t0.c) { why = 'There is something to choose'; break; }
    const men = t0.men.map((m) => m.n).join(), hurt = t0.men.filter((m) => m.hurt !== undefined).length, skill = { ...player(s).stats }, well = player(s).health >= 35;
    tentAuto(s);
    const early = tentOf(s)?.end; if (early || s.pending.length) { why = 'It is decided'; break; }
    passTime(s, 1); months++;
    if (s.gameOver || s.playerId !== me) { why = ''; break; }
    const t = tentOf(s);
    for (const k of Object.keys(skill) as StatKey[]) if (player(s).stats[k] > skill[k]) lines.push(`${STAT_NAMES[k]} ${player(s).stats[k]}`);
    if (!t) { why = 'You are out of the ranks'; break; }
    lines.push(...t.news);
    if (s.pending.length) { why = 'Something happens'; break; }
    if (t.end) { why = 'It is decided'; break; }
    if (!t.c) { why = 'There is something to choose'; break; }
    if (t.men.map((m) => m.n).join() !== men) { why = 'You have lost a man'; break; }
    if (t.men.filter((m) => m.hurt !== undefined).length > hurt) { why = 'A man is hurt'; break; }
    if (well && player(s).health < 35) { why = 'You are not well'; break; }
  }
  const t = tentOf(s); if (t && months) t.news = [`${months === 1 ? 'A month' : `${months} months`} gone by`, ...[...new Set(lines)].slice(-5)];
  return { months, lines, why };
}
