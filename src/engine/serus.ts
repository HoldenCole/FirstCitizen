// The later years (R594): from forty-four on, about once a year, a scene that belongs to no other age. Each comes once in a
// life and the order is the man's own; the words are data/serus.ts.
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { SERUS, type Late, type LateScene } from '../data/serus';
import { about } from './forma';
import { isWard } from './childState';
import { nameOf, steady } from './intima';
import { isPrinceps } from './util';
import { isChristian } from './religionState';
import { headOf, rivals } from './rivalState';
import { inRomeNow } from './presence';
import { told, type Ctx } from './scenae';
import { age, player, shortName } from './util';

export const LATE_FROM = 44;
/** Months between two of them. */
const EVERY = 11;
const now = (s: GameState): number => s.stats.monthsPlayed;
const foe = (s: GameState): Person | undefined => rivals(s).map((r) => headOf(s, s.families[r.famId])).find((p): p is Person => !!p?.alive && !p.exiled && p.gender === 'm' && age(s, p) >= 45 && inRomeNow(s, p));
const child = (s: GameState): Person | undefined => player(s).childrenIds.map((id) => s.people[id]).filter((c): c is Person => !!c?.alive && !c.exiled && age(s, c) >= 18).sort((a, b) => b.opinion - a.opinion || a.birthYear - b.birthYear)[0];
function late(s: GameState, c?: Ctx): Late {
  const a = about(s), pc = player(s), p = c?.pid ? s.people[String(c.pid)] : undefined, k = p?.fatherId === pc.id ? p : child(s), r = p && p !== k ? p : foe(s);
  return {
    name: pc.praenomen, age: age(s, pc), wife: a.wife, child: k ? nameOf(k) : '', childF: k?.gender === 'f', childAge: k ? age(s, k) : 0, friend: a.friend, steward: a.steward, rival: r ? shortName(r) : '',
    senator: !!pc.senator, soldier: pc.traits.includes('veteran') || pc.traits.includes('scarred'), rich: s.player.money > 50_000, pagan: !isChristian(s), emperor: isPrinceps(s), year: s.year,
  };
}
const byId = (c: Ctx): LateScene => SERUS.find((x) => x.id === c.k) ?? SERUS[0];

export function lateScene(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  const a = age(s, player(s));
  if (a < LATE_FROM || !s.player.inRome || s.player.soldier || isWard(s) || player(s).exiled || isPrinceps(s) || s.gameOver) return undefined;
  if (now(s) - (s.flags.lateAt ?? -99) < EVERY) return undefined;
  const seen = (s.sflags.lateSeen ?? '').split(' '), l = late(s);
  const fits = (x: LateScene) => !seen.includes(x.id) && a >= x.from && (!x.to || a <= x.to) && (!x.rival || !!l.rival) && (!x.child || !!l.child) && (x.ok?.(l) ?? true);
  const turn = (id: string): number => steady(s.seed, `${id}${s.seed % 9973}`, id); // his own order
  const x = SERUS.filter(fits).sort((p, q) => turn(p.id) - turn(q.id))[0];
  if (!x) return undefined;
  s.flags.lateAt = now(s);
  s.sflags.lateSeen = [...seen.filter(Boolean), x.id].join(' ');
  const pid = x.rival ? foe(s)?.id : x.child ? child(s)?.id : undefined;
  return { eventId: 'serus', ctx: { k: x.id, ...(pid ? { pid } : {}) } };
}
Object.assign(EVENTS, {
  serus: told({
    id: 'serus', image: '🍂', title: (_s, c) => byId(c).title, valid: (s, c) => s.player.inRome && (!c.pid || !!s.people[String(c.pid)]?.alive),
  }, { beat: (s, c) => byId(c).beat(late(s, c)), who: (s, c) => s.people[String(c.pid ?? '')], acts: 1 }),
});
