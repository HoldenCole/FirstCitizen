// Where a triumph stands: waited for outside the walls, voted while the general is away, or put off to January. Kept
// apart from the scenes (engine/triumph.ts) so that the Senate and the emperors' journeys can ask.
import type { GameState } from './types';
import { chance, pick, rand } from './rng';
import { log } from './util';

export const waitingForTriumph = (s: GameState) => (s.flags.triumphWaitUntil ?? -1) > s.stats.monthsPlayed;

/** The Senate has voted his triumph: one tribune can still stand in the way, and then comes the day. A man who is away
 *  from Rome when it is voted has both when he is home. */
export function stageTriumph(s: GameState): void {
  if (!s.player.inRome) {
    if (s.flags.triumphVoted === undefined) log(s, 'The Senate votes your triumph while you are away. The day will be set when you are back at the gates.', 'politics');
    s.flags.triumphVoted = 1;
    return;
  }
  const clear = s.flags.triumphVoted === 2;
  delete s.flags.triumphVoted;
  const tribunes = (s.magistrates.tribune_plebs ?? []).map((id) => s.people[id]).filter((p) => p?.alive && p.familyId !== s.playerFamilyId && p.opinion < 10);
  const t = !clear && tribunes.length && chance(s, 0.35) ? pick(s, tribunes) : undefined;
  s.pending.push(t ? { eventId: 'triumph_veto', ctx: { tid: t.id } } : { eventId: 'triumph', ctx: { verse: Math.floor(rand(s) * 5) } });
}
/** A day already set when something took him from Rome, an embassy or a command: it is put by until he is back, and a
 *  tribune who had dropped his veto (or never raised one) is not asked twice. */
export function triumphWaits(s: GameState): void {
  if (s.player.inRome) return;
  const day = s.pending.find((e) => e.eventId === 'triumph' || e.eventId === 'triumph_veto');
  if (!day) return;
  s.pending = s.pending.filter((e) => e.eventId !== 'triumph' && e.eventId !== 'triumph_veto');
  if (s.people[s.playerId]?.exiled) return; // a condemned man has no triumph
  s.flags.triumphVoted = day.eventId === 'triumph' ? 2 : 1;
  log(s, 'Your triumph must wait until you are home: nobody rides in one from far away.', 'politics');
}
/** He is waiting for a triumph, or has one voted: he will not leave the walls for another man's journey. */
export const triumphPending = (s: GameState): boolean => waitingForTriumph(s) || s.flags.triumphDelayed !== undefined || s.flags.triumphVoted !== undefined || s.pending.some((e) => e.eventId === 'triumph' || e.eventId === 'triumph_veto');
