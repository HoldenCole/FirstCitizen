// The first three times that you sit down with your mother, your wife or a child, it is a scene (R545). The action itself
// (coniunx.ts near_talk) does what it always did; this gives the evening its words, and the wish that it may bring out is
// told at the end of it. No dice: engine/told.ts keeps two of your children from saying the same thing.
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { SESSION_FIT, SESSION_TITLES, SESSIONS, type SatWith, type SessionKind } from '../data/sessions';
import { motherWidowed, nameOf } from './intima';
import { hasAtrium, hasSlaves } from './house';
import { isFreedman, wasSlave } from './libertusState';
import { isChristian } from './religionState';
import { keepEvening, materEvening, materHome } from './matresState';
import { satWithFirst } from './coniunx';
import { tellIndex } from './told';
import { told, type Ctx } from './scenae';
import { age, player } from './util';

export const FIRST_TALKS = 3;
const kindOf = (s: GameState, p: Person): SessionKind | undefined => {
  const me = player(s);
  if (me.spouseId === p.id) return 'uxor';
  if (me.motherId === p.id) return 'mater';
  return me.childrenIds.includes(p.id) ? (age(s, p) < 13 ? 'parvus' : 'grandis') : undefined;
};
const satWith = (s: GameState, p: Person): SatWith => {
  const f = p.gender === 'f', he = f ? 'she' : 'he';
  return { n: nameOf(p), f, he, He: f ? 'She' : 'He', his: f ? 'her' : 'his', him: f ? 'her' : 'him', age: age(s, p), father: !isFreedman(s), year: s.year,
    me: player(s).praenomen, first: (s.player.generation ?? 1) <= 1, home: materHome(s, p), hall: hasAtrium(s), slaves: hasSlaves(s), xian: isChristian(s), widow: motherWidowed(s), freed: wasSlave(s, p.id), long: s.year * 12 + s.month - (s.flags[`wed_${p.id}`] ?? -1e9) >= 6 };
};
/** The evening itself is worth a little of the other's regard and of your own peace, and the answer that was given moves both again: one
 *  figure of each is told, and not two. */
export function oneOpinion(out: string, tail: string): string {
  const n = (x: string): number => Number(x.replace('−', '-')), sg = (v: number): string => `${v < 0 ? '−' : '+'}${Math.abs(v)}`;
  let said = out, rest = tail;
  for (const [re, cut] of [
    [/\b(?:[Hh]er|[Hh]is) opinion ([+−]\d+)/, /(^|[,;.] )(?:[Hh]er|[Hh]is) opinion [+−]\d+[,;]? ?/],
    [/([+−]\d+) Stress\b/, /(^|[,;.] )[+−]\d+ Stress[,;]? ?/],
  ] as const) {
    const a = re.exec(said), b = re.exec(rest); if (!a || !b) continue;
    const v = n(a[1]) + n(b[1]);
    said = said.replace(a[0], v || !/Stress/.test(a[0]) ? a[0].replace(a[1], sg(v)) : 'Stress unchanged');
    rest = rest.replace(cut, '$1');
  }
  if (rest === tail) return `${out}\n\n${tail}`;
  rest = rest.replace(/^[,;. ]+|[,; ]+$/g, '').replace(/([.!?] )([a-z])/g, (_x, a: string, b: string) => a + b.toUpperCase());
  return rest ? `${said}\n\n${rest[0].toUpperCase()}${rest.slice(1)}` : said;
}
/** Called when the evening has been chosen: opens the scene, if this is one of the first three, with what the talk itself
 *  brought out to be told at the end of it. */
export function openSession(s: GameState, p: Person, tail: string): boolean {
  const k = kindOf(s, p), key = `sat_${p.id}`, n = s.flags[key] ?? 0;
  if (!k || n >= FIRST_TALKS) return false;
  const t = satWith(s, p), fit = SESSION_FIT[k];
  const i = k === 'mater' ? materEvening(s, t, p.id, n) : tellIndex(s, `sat_${k}`, SESSIONS[k].map((_x, j) => j).filter((j) => fit[j]?.(t) ?? true));
  s.flags[key] = n + 1;
  s.pending.unshift({ eventId: 'sessio', ctx: { k, i, pid: p.id, tail } });
  return true;
}
satWithFirst(openSession);

Object.assign(EVENTS, {
  sessio: told({
    id: 'sessio', image: '🕯', goesOn: true, title: (_s, c) => SESSION_TITLES[String(c.k) as SessionKind]?.[Number(c.i)] ?? 'An Evening at Home',
    valid: (s, c) => !!s.people[String(c.pid)]?.alive,
  }, {
    beat: (s, c) => { const p = s.people[String(c.pid)]; return p && SESSIONS[String(c.k) as SessionKind]?.[Number(c.i)]?.(satWith(s, p)); },
    who: (s, c) => s.people[String(c.pid)],
    then: (s: GameState, c: Ctx, i, x, out, ok) => { if (c.k === 'mater') keepEvening(s, String(c.pid), Number(c.i), x.k ?? String(i), ok); return c.tail ? oneOpinion(out, String(c.tail)) : out; },
  }),
});
