// The news of a new ruler comes with its scene (R556). The throne changes in the working of the month, and the scenes that tell
// it are read afterwards; until the last of them has been answered, the log and the panels beside them keep the ruler he knew.
//
// sflags.throneTold: the man on the throne as the player last closed a month, with nothing left to read.
import { holdOutcome } from './sceneDate';
import type { GameState, Person } from './types';
import { addYears, fullName, shortName } from './util';

/** The scenes that tell him who rules now. */
const TELLS = new Set(['imperial_succession', 'npc_princeps']);
/** Scenes of the great days that end in a change of ruler (engine/ponsMulvius.ts, engine/romaUltima.ts). */
const DAYS = /^hg_(pons|frig)_/;
const waiting = (s: GameState): string | undefined => s.pending.filter((e) => TELLS.has(e.eventId) || DAYS.test(e.eventId)).map((e) => e.eventId).pop();

/** At the start of a month's working, when he has read everything. */
export function throneSeen(s: GameState): void { if (s.princepsId) s.sflags.throneTold = s.princepsId; else delete s.sflags.throneTold; }

/** The ruler as the player knows him today: the last one, while the scenes of the change are still to be read. */
export function shownRuler(s: GameState): Person | undefined {
  const now = s.princepsId ? s.people[s.princepsId] : undefined;
  const told = s.people[s.sflags.throneTold ?? ''];
  return told && told.id !== s.princepsId && s.princepsId !== s.playerId && waiting(s) ? told : now;
}

/** The lines of this month and the last that name the new ruler wait for the scene. */
export function holdThroneNews(s: GameState): void {
  const last = waiting(s), now = s.princepsId ? s.people[s.princepsId] : undefined;
  if (!last || !now || now.id === s.playerId || shownRuler(s)?.id === now.id) return;
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tells = new RegExp(`\\b(?:${[shortName(now), fullName(now)].map(esc).join('|')})\\b.*\\b(?:Princeps|emperor|master of Rome|Augustus|rules?|purple|powers|hailed|throne|empire|West)\\b|\\b(?:Princeps|emperor|master of Rome|succeeds|rules|hailed)\\b.*\\b(?:${[shortName(now), fullName(now)].map(esc).join('|')})\\b`);
  holdOutcome(s, s.month ? [s.year, s.month - 1] : [addYears(s.year, -1), 11], last, tells);
  holdOutcome(s, [s.year, s.month], last, tells);
}
