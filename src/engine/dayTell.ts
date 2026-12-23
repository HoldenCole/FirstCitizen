// Who is told of a great day, and how (R561): the scenes themselves are in dayTold.ts. This half knows no events, so that
// engine/arcs.ts can ask it.
import type { GameState } from './types';
import { age, player } from './util';
import { pick } from './rng';
import { isCaptive } from './captiveState';
import { inRomeNow } from './presence';
import { LIVED_AT_POST } from './statioState';

type Ctx = Record<string, string | number>;
/** The stage a day belongs to, by the scene the grown man in Rome has of it. */
export const DAY_OF: Record<string, string> = { gr_veto: 'gr_veto', gr_capitol: 'gr_capitol', gg_aventine: 'gg_aventine', su_march: 'su_march', sulla_proscription: 'su_lists', su_auction: 'su_lists', id_ides: 'id_ides', han_mourning: 'han_mourning' };

const away = (s: GameState) => !s.player.inRome || !!s.player.soldier || !!s.player.staffPost || !!s.player.command;
/** A stage he is not there for: a boy's sight of it, or a letter. True if one was queued (the line of news then goes unsaid). */
export function tellDay(s: GameState, key: string): boolean {
  const pc = player(s), years = age(s, pc);
  if (!pc.alive || s.flags[`told_${key}`]) return false;
  if (key.startsWith('su_') && !Object.values(s.people).some((p) => p.hist === 'sulla' && p.alive)) return false; // another Rome, in which there is no Sulla to tell of
  const queue = (ctx: Ctx) => { s.flags[`told_${key}`] = 1; s.pending.push({ eventId: 'day_told', ctx: { day: key, ...ctx } }); return true; };
  if (years < 16) return years >= 7 && s.player.inRome && queue({ way: 'boy' });
  if (!away(s) || isCaptive(s) || LIVED_AT_POST[key]?.(s)) return false; // he has a scene of it where he stands (engine/statio.ts, R586)
  const known = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && !p.hist && !p.exiled && p.senator && p.id !== s.playerId && age(s, p) >= 30 && !p.currentOffice && p.opinion > -10 && inRomeNow(s, p)).sort((a, b) => b.opinion - a.opinion).slice(0, 5);
  return known.length > 0 && queue({ way: 'letter', w: pick(s, known).id });
}
/** The night of 6 July 83 BC, which is no stage of any arc. A grown man in Rome sees it too. */
export function daysMonthly(s: GameState): void {
  if (s.year !== -83 || s.month !== 6 || s.flags.told_su_capitol || !player(s).alive) return;
  if (tellDay(s, 'su_capitol')) return;
  if (s.player.inRome && age(s, player(s)) >= 16 && Object.values(s.people).some((p) => p.hist === 'sulla' && p.alive)) { s.flags.told_su_capitol = 1; s.pending.push({ eventId: 'day_told', ctx: { day: 'su_capitol', way: 'boy' } }); }
}
