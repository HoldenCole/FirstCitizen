// The later years (R594): from forty-four on, about once a year, a scene that belongs to no other age. Each comes once in a
// life and the order is the man's own; the words are data/serus.ts and data/anniSeri.ts. And no year at home from forty-five
// on is left thin (R612): in a quarter that has brought him nothing but markets, omens, votes and accounts, one comes then.
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { SERUS as FIRST, type Late, type LateScene } from '../data/serus';
import { ANNI_SERI } from '../data/anniSeri';
import { about } from './forma';
import { isWard } from './childState';
import { nameOf, steady } from './intima';
import { isPrinceps } from './util';
import { isChristian } from './religionState';
import { headOf, rivals } from './rivalState';
import { inRomeNow } from './presence';
import { told, type Ctx } from './scenae';
import { bornInRome } from './place';
import { age, player, shortName } from './util';

export const LATE_FROM = 44;
const SERUS: LateScene[] = [...FIRST, ...ANNI_SERI];
/** Months between two of them. */
const EVERY = 11;
const now = (s: GameState): number => s.stats.monthsPlayed;
const foe = (s: GameState): Person | undefined => rivals(s).map((r) => headOf(s, s.families[r.famId])).find((p): p is Person => !!p?.alive && !p.exiled && p.gender === 'm' && age(s, p) >= 45 && inRomeNow(s, p));
const child = (s: GameState): Person | undefined => player(s).childrenIds.map((id) => s.people[id]).filter((c): c is Person => !!c?.alive && !c.exiled && age(s, c) >= 18).sort((a, b) => b.opinion - a.opinion || a.birthYear - b.birthYear)[0];
/** What he did in them, and when: "dice:1:348 dog:0:352". */
const did = (s: GameState): string[][] => (s.sflags.lateDid ?? '').split(' ').filter(Boolean).map((x) => x.split(':'));
function late(s: GameState, c?: Ctx): Late {
  const a = about(s), pc = player(s), p = c?.pid ? s.people[String(c.pid)] : undefined, k = p?.fatherId === pc.id ? p : child(s), r = p && p !== k ? p : foe(s);
  return {
    name: pc.praenomen, age: age(s, pc), wife: a.wife, child: k ? nameOf(k) : '', childF: k?.gender === 'f', childAge: k ? age(s, k) : 0, friend: a.friend, steward: a.steward, rival: r ? shortName(r) : '',
    parent: !!pc.childrenIds.length, incomer: !bornInRome(s), senator: !!pc.senator, soldier: pc.traits.includes('veteran') || pc.traits.includes('scarred'), rich: s.player.money > 50_000, pagan: !isChristian(s), emperor: isPrinceps(s), year: s.year,
    did: (id) => Number(did(s).find((x) => x[0] === id)?.[1] ?? -1),
  };
}
const byId = (c: Ctx): LateScene => SERUS.find((x) => x.id === c.k) ?? SERUS[0];

type Scene = { eventId: string; ctx: Ctx };
/** His own days, in Rome, at that age. */
const atHome = (s: GameState, from: number): boolean => age(s, player(s)) >= from && s.player.inRome && !s.player.soldier && !isWard(s) && !player(s).exiled && !isPrinceps(s) && !s.gameOver;
/** The next of them that fits him: one that comes back to him first. */
function next(s: GameState): Scene | undefined {
  const a = age(s, player(s)), seen = (s.sflags.lateSeen ?? '').split(' '), l = late(s), done = did(s);
  const back = (x: LateScene) => { const m = done.find((y) => y[0] === x.after?.[0])?.[2]; return m !== undefined && now(s) - Number(m) >= x.after![1]; };
  const fits = (x: LateScene) => !seen.includes(x.id) && a >= x.from && (!x.to || a <= x.to) && (!x.months || x.months.includes(s.month)) && (!x.rival || !!l.rival) && (!x.child || !!l.child) && (!x.after || back(x)) && (x.ok?.(l) ?? true);
  const turn = (id: string): number => steady(s.seed, `${id}${s.seed % 9973}`, id); // his own order
  const x = SERUS.filter(fits).sort((p, q) => Number(!p.after) - Number(!q.after) || turn(p.id) - turn(q.id))[0];
  if (!x) return undefined;
  s.flags.lateAt = now(s);
  s.sflags.lateSeen = [...seen.filter(Boolean), x.id].join(' ');
  const pid = x.rival ? foe(s)?.id : x.child ? child(s)?.id : undefined;
  return { eventId: 'serus', ctx: { k: x.id, ...(pid ? { pid } : {}) } };
}
export const lateScene = (s: GameState): Scene | undefined => (!atHome(s, LATE_FROM) || now(s) - (s.flags.lateAt ?? -99) < EVERY ? undefined : next(s));

/** What does not count as a scene of his year: markets, feasts, omens, dreams, the business of votes and courts and money,
 *  and the small things of a day that the household sees to when he lets the months pass (engine/passtime.ts). */
export const NOT_A_SCENE = /^(nundinae|fest_|prodig|omen|dream|compitalia|caristia|robigalia|october_horse|imperial_vows|post_ends|post_offer|post_recalled|proconsul_lot|suffect_offer|candidacy|election_|polling_day|canvass_|rc_|quoted|trial_|loan_repaid|birth$|haruspic|familia_hire|debt_due|senate_eve|discessio|salutatio|casus_|cotidie$|honorarium_gift|acq_(?:meet|back)_client|tribules|balneae_|circus_|scaena_star|ripa_(?:market|feast)|tie_reply)/;
export const THIN_FROM = 45, SCENES_A_YEAR = 4;
/** At the end of each month's work: what the year has brought him is counted, and a quarter that brought nothing is given one,
 *  in its second month, so that a crowded month still leaves room before the year is out. */
export function thinYear(s: GameState): void {
  if (s.gameOver || !player(s)?.alive) return;
  if (s.flags.scenesYear !== s.year) { s.flags.scenesYear = s.year; s.flags.scenesN = 0; }
  s.flags.scenesN = (s.flags.scenesN ?? 0) + s.pending.filter((p) => !NOT_A_SCENE.test(p.eventId)).length;
  if (!atHome(s, THIN_FROM) || s.flags.scenesN >= Math.floor(((s.month + 2) * SCENES_A_YEAR) / 12) || s.pending.length > 1) return;
  const x = next(s);
  if (x) { s.pending.push(x); s.flags.scenesN++; }
}
Object.assign(EVENTS, {
  serus: told({
    id: 'serus', image: '🍂', title: (_s, c) => byId(c).title, valid: (s, c) => s.player.inRome && (!c.pid || !!s.people[String(c.pid)]?.alive),
  }, { beat: (s, c) => byId(c).beat(late(s, c)), who: (s, c) => s.people[String(c.pid ?? '')], acts: 1,
    then: (s, c, i) => { s.sflags.lateDid = [...did(s).map((x) => x.join(':')), `${String(c.k)}:${i}:${now(s)}`].join(' '); } }),
});
