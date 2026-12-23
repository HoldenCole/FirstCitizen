// The hour that only this man could give you (R606), told once by the great man you follow (engine/tiroPatronus.ts sets it in
// the place of an errand). The words are data/horaSua.ts; what you did in it he remembers as anybody would.
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { HIS_HOUR, type HisHour } from '../data/horaSua';
import { told, type Ctx } from './scenae';

const his = (s: GameState, p: Person | undefined): HisHour | undefined => {
  const h = p?.hist ? HIS_HOUR[p.hist] : undefined;
  return h && s.year >= (h.from ?? -999) && s.year <= (h.to ?? 999) ? h : undefined;
};
const man = (s: GameState, c: Ctx): Person | undefined => s.people[String(c.pid)];

const SEASON: Record<string, [number, number]> = { laelius: [3, 9], pompey: [6, 8] };
/** Whether he has such an hour, and has not told it yet to this man. */
export const hourWaits = (s: GameState, p: Person): boolean =>
  !!his(s, p) && s.sflags.horaSua !== `${s.playerId} ${p.hist}`
  // a beach and a thrush each want their season
  && (!SEASON[p.hist!] || (s.month >= SEASON[p.hist!][0] && s.month <= SEASON[p.hist!][1]))
  // the beach needs both of them
  && (p.hist !== 'laelius' || Object.values(s.people).some((q) => q.hist === 'aemilianus' && q.alive));

export function hisHour(s: GameState, p: Person): boolean {
  if (!hourWaits(s, p)) return false;
  s.sflags.horaSua = `${s.playerId} ${p.hist}`;
  s.pending.push({ eventId: `hora_${p.hist}`, ctx: { pid: p.id } });
  return true;
}

for (const [k, h] of Object.entries(HIS_HOUR)) {
  EVENTS[`hora_${k}`] = told({ id: `hora_${k}`, image: h.image, title: () => h.title, valid: (s, c) => !!man(s, c)?.alive }, { beat: () => h, who: man });
}
