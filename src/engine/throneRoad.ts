// How he came to the throne, and what is remembered of it (R554). The record is kept in s.sflags and s.flags under thr_ and
// dies with him (successionKeys.ts); engine/highPoints.ts reads it for the eulogy and engine/vitaeState.ts for the grave.
// The scenes themselves are engine/acclamatio.ts; this module registers nothing, so that purple.ts and court.ts may read it.
import type { GameState, PendingEvent, Person } from './types';
import type { StageAsk, StageSet } from './stage';
import { shortName } from './util';

export type How = 'battle' | 'decree' | 'guard' | 'vacant' | 'plot' | 'heir' | 'held' | 'republic';
type Ctx = Record<string, string | number>;

/** Every scene of the way to the throne, in whatever order a road brings them: they are played on one stage. */
export const THRONE_SCENES = new Set(['throne_field', 'throne_ring', 'throne_envoys', 'throne_gate', 'throne_box', 'throne_known', 'purple_guard', 'purple_fallen', 'purple_memory', 'purple_senate', 'purple_passes', 'palat_night', 'palat_guard', 'palat_widow', 'palat_senate', 'palat_family', 'became_princeps']);

/** Write down how it was done. `at`: the field, by its name; `n`: the legions that followed him; `foe`: the man before him. */
export function beginThrone(s: GameState, how: How, o: { at?: string; n?: number; foe?: Person } = {}): void {
  for (const k of Object.keys(s.sflags)) if (k.startsWith('thr_')) delete s.sflags[k];
  for (const k of Object.keys(s.flags)) if (k.startsWith('thr_')) delete s.flags[k];
  s.sflags.thr_how = how;
  if (how !== 'republic') delete s.player.candidacy; // Caesar stands for no office
  if (o.at) s.sflags.thr_at = o.at;
  if (o.foe) { s.sflags.thr_foe = o.foe.id; s.sflags.thr_name = shortName(o.foe); }
  if (o.n) s.flags.thr_legions = o.n;
  s.flags.thr_month = s.stats.monthsPlayed;
  s.flags.thr_seen = 0;
}
export const howOf = (s: GameState): How | undefined => s.sflags.thr_how as How | undefined;
/** The man he took it from, or came after. */
export const foeOf = (s: GameState): string => s.sflags.thr_name ?? 'the last man';
/** His fate, or what became of his letters: hand, soldiers, stairs, spared; given, night, kept, river; burnt, read, handed. */
export const fateOf = (s: GameState): string => s.sflags.thr_fate ?? '';
/** It was won by an army, his own or one that held for him. */
export const byWar = (s: GameState): boolean => ['battle', 'decree', 'held'].includes(howOf(s) ?? '');

/** The scenes between the news and the first quiet evening. */
export function throneScenes(how: How, o: { guard?: boolean; old?: 'alive' | 'dead' } = {}): PendingEvent[] {
  const fall = o.old === 'alive' ? ['purple_fallen'] : o.old === 'dead' ? ['purple_memory'] : [];
  const g = o.guard ? ['purple_guard'] : [];
  const ids = how === 'battle' || how === 'decree' ? ['throne_field', 'throne_gate', ...g, ...fall, 'purple_senate', 'palat_night', 'throne_known']
    : how === 'guard' ? ['throne_ring', 'throne_gate', ...g, ...fall, 'purple_senate', 'palat_night', 'throne_known']
      : how === 'vacant' ? ['throne_envoys', 'throne_gate', ...g, ...fall, 'purple_senate', 'palat_night', 'throne_known']
        : how === 'heir' ? ['purple_passes', 'throne_box', 'throne_known']
          : how === 'held' ? ['throne_field', 'throne_box', 'throne_known']
            : how === 'republic' ? ['throne_gate', 'became_princeps', 'throne_known'] : [];
  return ids.map((eventId) => ({ eventId, ctx: {} }));
}
const DEATHS = new Set(['mors_lectus', 'mors_subita', 'succession', 'exsequiae']);
/** Put scenes behind the dead man's: his last hour and his funeral are read before anyone is told who reigns now. */
export function afterTheDead(s: GameState, scenes: PendingEvent[]): void {
  const at = s.pending.reduce((n, e, i) => (DEATHS.has(e.eventId) ? i + 1 : n), 0);
  s.pending.splice(at, 0, ...scenes);
}

/** Where this scene stands among those of its road: what has been answered, and what still waits. */
export function throneStage(set: StageSet, place?: string | ((s: GameState) => string), title?: string): (s: GameState, c: Ctx) => StageAsk {
  return (s) => {
    const seen = s.flags.thr_seen ?? 0, left = s.pending.filter((e) => THRONE_SCENES.has(e.eventId)).length;
    return { kind: 'throne', set, title: title ?? 'The throne', place: typeof place === 'function' ? place(s) : place ?? 'The palace', step: seen + 1, of: seen + Math.max(1, left) };
  };
}
/** The eulogy's line for it. */
export function throneDeed(s: GameState): string {
  const how = howOf(s), who = s.sflags.thr_name, at = s.sflags.thr_at, f = fateOf(s);
  if (!how) return '';
  const end = f === 'spared' ? ', and let him live' : f === 'hand' ? ', and gave him an hour to himself' : f === 'soldiers' ? ', and did not ask how he died' : f === 'stairs' ? ', and had him thrown down the Stairs' : '';
  if (how === 'battle' || how === 'decree') return `he took the empire by the sword${at ? ` at ${at}` : ''}${who ? ` from ${who}${end}` : ''}`;
  if (how === 'guard') return `the Guard sold him the empire${who ? `, and ${who} with it` : ''}, and he bought it`;
  if (how === 'vacant') return 'the Senate came out to his camp in the rain and asked him to be emperor';
  if (how === 'plot') return `he was one of those who killed ${who ?? 'the last emperor'}, and slept that night in his bed${f === 'given' ? ', and walked behind him to the grave' : ''}`;
  if (how === 'held') return `he was left the empire, and had to win it${who ? ` from ${who}` : ''} all the same${f === 'burnt' ? ', and burnt the letters he found without reading them' : ''}`;
  if (how === 'heir') return `he had the empire from ${who ?? 'the man before him'}${f === 'burnt' ? ', and burnt the box under the bed without opening it' : ''}`;
  return 'he found Rome a Republic, and did not leave it one';
}

/** A war for the throne: the legions that march with him, those that declared for him among them, and the odds of the day
 *  (purple.ts and eraEvents.ts, which know them, put them here). */
export interface CivilDay { legions?: number; odds?: number }
export const CIVIL: Record<'purple' | 'war', ((s: GameState) => CivilDay) | undefined> = { purple: undefined, war: undefined };

/** Scenes of other files that this road takes up (engine/acclamatio.ts). Files load in an order that depends on which is asked
 *  for first, so a change waits here until its scene is there; the file that defines the scene calls `sceneryReady`. */
const waiting: { id: string; change: () => void }[] = [];
export function takeUp(events: Record<string, unknown>, id: string, change: () => void): void {
  if (events[id] && !waiting.some((w) => w.id === id)) change(); else waiting.push({ id, change });
}
export function sceneryReady(events: Record<string, unknown>): void {
  for (let i = 0; i < waiting.length;) { if (!events[waiting[i].id]) { i++; continue; } waiting.splice(i, 1)[0].change(); }
}
