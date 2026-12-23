// Which of the days of data/staffDays.ts an officer on the staff in Italy is living this year (R562, R574): the scene in
// provinces.ts tells it, and stage.ts draws its ground.
import type { GameState } from './types';
import { STAFF_DAYS, type StaffDay } from '../data/staffDays';

/** This year's own battle, for an officer on the staff in Italy while Hannibal is there. */
export function staffDay(s: GameState): StaffDay | undefined {
  const d = s.player.staffPost?.province === 'italia' ? STAFF_DAYS[s.year] : undefined;
  if (!d || !s.world.wars.some((w) => w.province === 'italia' && w.hist === 'hannibal')) return undefined;
  return s.sflags.hwc_hannibal_cannae === 'won' && s.year <= -214 ? undefined : d; // no dead men's mail, and no bought legions, where there was no Cannae
}
