// Which of the days of data/staffDays.ts an officer on the staff in Italy is living this year (R562, R574): the scene in
// provinces.ts tells it, and stage.ts draws its ground.
import type { GameState, Person } from './types';
import { STAFF_DAYS, type StaffDay } from '../data/staffDays';

/** The general of the day: the man history had there, if the day is his (Marcellus at Venusia); otherwise the man you serve. */
export function chiefOf(s: GameState, d: StaffDay): Person | undefined {
  const own = s.people[s.player.staffPost?.governorId ?? ''];
  return d.under && own?.hist !== d.under ? Object.values(s.people).find((p) => p.hist === d.under && p.alive && !p.exiled) : own;
}
/** This year's own battle, for an officer on the staff in Italy while Hannibal is there. */
export function staffDay(s: GameState): StaffDay | undefined {
  const d = s.player.staffPost?.province === 'italia' ? STAFF_DAYS[s.year] : undefined;
  if (!d || !s.world.wars.some((w) => w.province === 'italia' && w.hist === 'hannibal')) return undefined;
  if (d.under && !chiefOf(s, d)) return undefined;
  return s.sflags.hwc_hannibal_cannae === 'won' && s.year <= -214 ? undefined : d; // no dead men's mail, and no bought legions, where there was no Cannae
}
