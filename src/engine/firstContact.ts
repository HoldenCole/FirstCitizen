// The first meetings with the peoples beyond the frontier (R418): in the year and month Rome first dealt with a people
// (data/firstContact.ts), a world line tells how, once, unless a dated line of data/foreignNews.ts tells it already
// (Orobazus on the Euphrates, the sack of Histria). The line waits while its news may still come this month or later,
// so it reads the same whether it runs before or after engine/foreign.ts foreignMonthly. Each line is kept in
// flags fc_<power> (the year it was told): Rome's memory, not the house's, so an heir keeps it.
import { namesHold } from './historyNames';
import type { GameState } from './types';
import { FIRST_CONTACT, contactMonth, type FirstContact } from '../data/firstContact';
import { FOREIGN_NEWS } from '../data/foreignNews';
import { newsMonth } from './foreign';
import { heirsHistory } from './timeline';
import { log } from './util';

/** Whether the great war's chapter a meeting follows has come: 'due' once it is won (or if the war never began), 'wait'
 *  while the war burns without it, 'never' if the war ended without it or the chapter was lost (data/histwars.ts keeps
 *  sflags hw_<war> when a war begins and hwc_<war>_<chapter> when a chapter is fought). */
export function chapterState(s: GameState, after: FirstContact['after']): 'due' | 'wait' | 'never' {
  if (!after) return 'due';
  const began = s.sflags[`hw_${after.war}`];
  if (began === undefined || began === 'missed') return 'due';
  const fought = s.sflags[`hwc_${after.war}_${after.chapter}`];
  if (fought !== undefined) return fought === 'won' ? 'due' : 'never';
  return s.world.wars.some((w) => w.hist === after.war) ? 'wait' : 'never';
}

/** Each month: the meetings whose year and month have come, told once. */
export function firstContactMonthly(s: GameState): void {
  if (s.gameOver) return;
  for (const [id, c] of Object.entries(FIRST_CONTACT)) {
    if (c.year !== s.year || c.quiet || s.flags[`fc_${id}`] !== undefined || s.month < contactMonth(id)) continue;
    if (s.foreign?.[id]?.gone) continue;
    const news = FOREIGN_NEWS.filter((n) => c.told?.includes(n.id));
    if (news.some((n) => s.flags[`fn_${n.id}`] !== undefined)) {
      s.flags[`fc_${id}`] = s.year; // the dated news told it
      continue;
    }
    if (news.some((n) => n.year === s.year && newsMonth(n) >= s.month)) continue; // its news may still come
    if (c.waits?.some((nid) => s.flags[`fn_${nid}`] === undefined)) continue; // what it follows is not heard yet
    const ch = chapterState(s, c.after);
    if (ch === 'wait') continue;
    s.flags[`fc_${id}`] = s.year;
    if (ch === 'never' || (c.heirs && !heirsHistory(s)) || !namesHold(s, c.how)) continue; // the war went another way: the meeting is not told
    log(s, c.how, 'world');
  }
}
