// Whom a blow against another house strikes at home (R711): a man of the house that his wife, his mother or his daughter's
// husband came from. A leaf: the courts and the money-lenders ask it; the scenes are engine/domusIra.ts. No dice.
import type { GameState, Person } from './types';
import { houseOfBirth } from './gensName';
import { motherNow, nameOf, wifeNow } from './intima';
import { age, player } from './util';

export type Side = 'wife' | 'daughter' | 'mother';
export type Deed = 'sued' | 'exiled' | 'ruined' | 'raised';
export interface Touch { side: Side; who: Person; /** what he is to her: "brother" */ rel: string }

const relOf = (s: GameState, w: Person, p: Person): string => {
  if (w.spouseId === p.id) return 'husband';
  if (p.id === w.fatherId) return 'father';
  if (w.fatherId && p.fatherId === w.fatherId) return 'brother';
  const d = age(s, p) - age(s, w);
  return d > 22 ? 'uncle' : d < -22 ? 'nephew' : 'cousin';
};
const hisKin = (h: Person, p: Person): string => (h.id === p.id ? 'husband' : p.id === h.fatherId ? 'husband\'s father' : h.fatherId && p.fatherId === h.fatherId ? 'husband\'s brother' : 'husband\'s kinsman');

/** Who at home is touched by what is done to this man, the nearest first. */
export function touches(s: GameState, p: Person): Touch[] {
  if (p.familyId === s.playerFamilyId || p.id === s.playerId) return [];
  const out: Touch[] = [], w = wifeNow(s), m = motherNow(s);
  if (w && houseOfBirth(s, w)?.id === p.familyId) out.push({ side: 'wife', who: w, rel: relOf(s, w, p) });
  for (const id of player(s).childrenIds) {
    const d = s.people[id], h = d?.alive && d.gender === 'f' && d.spouseId ? s.people[d.spouseId] : undefined;
    if (h?.alive && !h.exiled && h.familyId === p.familyId && age(s, d) >= 18) { out.push({ side: 'daughter', who: d, rel: hisKin(h, p) }); break; }
  }
  if (m && !m.exiled && houseOfBirth(s, m)?.id === p.familyId) out.push({ side: 'mother', who: m, rel: relOf(s, m, p) });
  return out;
}
const SAY: Record<Side, string> = { wife: 'your wife', daughter: 'your daughter', mother: 'your mother' };
/** For the list of men whom he may accuse: "he is your wife Appuleia's brother, and she will hear of it". */
export function kinWarning(s: GameState, p: Person): string {
  const t = touches(s, p)[0];
  return t ? `${SAY[t.side]} ${nameOf(t.who)}'s ${t.rel}: she will have something to say` : '';
}

/** What has been done to him. The evening it is known she speaks; a man condemned or ruined is spoken of a month or two later. */
export function strike(s: GameState, p: Person, deed: Deed): void {
  if (s.gameOver || player(s).exiled || !player(s).alive || !s.player.inRome) return;
  const t = touches(s, p)[0];
  if (!t) return;
  if (deed === 'exiled' || deed === 'ruined') { s.sflags.iraAfter = `${t.side}|${t.who.id}|${p.id}|${deed}|${s.stats.monthsPlayed + 1}|${t.rel}`; return; }
  const seen = `ira_${deed}_${t.who.id}`;
  if (deed === 'raised' && (s.flags[seen] !== undefined || t.rel === 'husband')) return; // she has thanked him once
  s.flags[seen] = s.stats.monthsPlayed;
  const eventId = deed === 'sued' ? 'ira_accuses' : 'ira_raised';
  if (!s.pending.some((e) => e.eventId === eventId)) s.pending.push({ eventId, ctx: { side: t.side, pid: t.who.id, him: p.id, rel: t.rel } });
}
/** Her salon is shut: she is not receiving for him (engine/domusIra.ts). */
export const salonShut = (s: GameState): boolean => (s.flags.iraSalon ?? -1) > s.stats.monthsPlayed && s.sflags.iraWife === player(s).spouseId;
