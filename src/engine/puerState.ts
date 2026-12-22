// The boy on the throne (R554): who rules for him, how much of it he does himself, and how near the danger stands. The
// scenes are engine/puerAugustus.ts; this module registers nothing, so that court.ts, actions.ts and the pages may read it.
// All of it is kept under puer_ in s.sflags and s.flags, and goes when he dies or loses the throne.
import type { GameState, PendingEvent, Person } from './types';
import { guardianOf, isWard } from './childState';
import { nameOf } from './intima';
import { onThrone } from './whoNow';
import { player, shortName } from './util';

/** An emperor who has not come of age: in law he is under a guardian like any other boy. */
export const boyPrinceps = (s: GameState): boolean => isWard(s) && onThrone(s);
export type RegentKind = 'mother' | 'tutor' | 'prefect' | 'council';
const living = (s: GameState, id?: string): Person | undefined => { const p = s.people[id ?? '']; return p?.alive && !p.exiled ? p : undefined; };
const motherOf = (s: GameState): Person | undefined => living(s, player(s).motherId);

/** Those who could take his hand: only people the save holds. */
export function regents(s: GameState): { kind: RegentKind; p?: Person }[] {
  const m = motherOf(s), g = living(s, guardianOf(s)?.id), f = living(s, s.sflags.prefect);
  return [...(m ? [{ kind: 'mother' as const, p: m }] : []), ...(g && g.gender === 'm' ? [{ kind: 'tutor' as const, p: g }] : []), ...(f && f.id !== g?.id ? [{ kind: 'prefect' as const, p: f }] : []), { kind: 'council' as const }];
}
export const regentKind = (s: GameState): RegentKind | undefined => s.sflags.puer_kind as RegentKind | undefined;
export const regent = (s: GameState): Person | undefined => (regentKind(s) === 'council' ? undefined : living(s, s.sflags.puer_regent));
export const herRule = (s: GameState): boolean => regentKind(s) === 'mother';
/** As the boy would say it: "your mother", "Lucius Fabius", "the council". */
export const regentName = (s: GameState): string => { const p = regent(s), k = regentKind(s); return k === 'mother' && p ? 'your mother' : p ? shortName(p) : 'the council'; };
/** With her name, for a page that lists people. */
export const regentTitle = (s: GameState): string => { const p = regent(s), k = regentKind(s); return !k ? 'nobody yet' : k === 'mother' && p ? `${nameOf(p)}, your mother` : k === 'tutor' && p ? `${shortName(p)}, your guardian` : k === 'prefect' && p ? `${shortName(p)}, the commander of the Guard` : 'a council of old senators'; };
export function setRegent(s: GameState, kind: RegentKind, p?: Person): void {
  s.sflags.puer_kind = kind;
  if (p) s.sflags.puer_regent = p.id; else delete s.sflags.puer_regent;
}
/** What he can do with a month, and nothing of the ordinary ward's (childState.ts CHILD_ACTIONS). */
export const PUER_ACTIONS = new Set(['puer_council', 'puer_games', 'puer_camp', 'puer_sit', 'puer_play', 'puer_out', 'rest', 'enrol_course', 'attend_course']);
export const grip = (s: GameState): number => Math.round(s.flags.puer_grip ?? 10);
export const danger = (s: GameState): number => Math.round(s.flags.puer_danger ?? 20);
export const gripWord = (n: number): string => (n < 15 ? 'none of it' : n < 30 ? 'very little' : n < 50 ? 'some of it' : n < 70 ? 'a good deal' : 'most of it');
export const dangerWord = (n: number): string => (n < 15 ? 'quiet' : n < 30 ? 'watchful' : n < 50 ? 'uneasy' : n < 70 ? 'bad' : 'very bad');
/** The first of his scenes, in place of a grown heir's. */
export const boyScenes = (_s: GameState): PendingEvent[] => [{ eventId: 'puer_ring', ctx: {} }];
export function endBoyhood(s: GameState, all = false): void {
  for (const k of ['puer_grip', 'puer_danger', 'puer_last']) delete s.flags[k];
  if (all) { for (const k of Object.keys(s.flags)) if (k.startsWith('puer_')) delete s.flags[k]; for (const k of Object.keys(s.sflags)) if (k.startsWith('puer_')) delete s.sflags[k]; }
}
