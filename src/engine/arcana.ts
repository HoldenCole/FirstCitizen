// The secrets of the house (R545). The basket in the storeroom, the clay pit and the steward's savings came in every life;
// now each is one of fifteen, and a life has two or three of them (engine/sui.ts HOUSE_SECRETS says which come first: those
// that no life of this player has met). The scenes are data/arcana.ts; this file gives each its thread, and one event plays
// them all.
import { orphan } from './solusState';
import type { GameState, Person } from './types';
import { EVENTS } from './events';
import { ARCANA, type Arcanum, type ArcanumTold } from '../data/arcana';
import { ARC_DEFS, arcOf, finish, HOUSE_SECRETS, onward, type Ctx } from './sui';
import { childrenNow, nameOf, wifeNow } from './intima';
import { hasAtrium, hasSlaves, meansOf, newToRome } from './house';
import { isFreedman } from './libertusState';
import { told } from './scenae';
import { humbleBorn } from './station';
import { age, houseHasMasks, player } from './util';

const PRE = 'arc_';
/** Those that a man new to the city, with his kin in another town, may have all the same. */
const ANYWHERE = new Set(['dice', 'runaway']);
/** Of the rest, those that ask for no old steward, no books going back to a grandfather, and no family tomb with rooms in it:
 *  for a house that was one room up a stair a generation ago (R611). */
const NEW_HOUSE = new Set([...ANYWHERE, 'flowers']);
const newHouse = (s: GameState): boolean => humbleBorn(s) && s.player.generation <= 2;
const smallChild = (s: GameState): Person | undefined => childrenNow(s).filter((p) => age(s, p) >= 6 && age(s, p) <= 10).sort((a, b) => a.birthYear - b.birthYear)[0];
function whoFor(s: GameState, a: Arcanum): string | undefined {
  const me = player(s), old = age(s, me), father = me.fatherId ? s.people[me.fatherId] : undefined;
  if ((a.from !== undefined && s.year < a.from) || (a.to !== undefined && s.year > a.to)) return undefined;
  if (isFreedman(s) || !hasAtrium(s) || meansOf(s) === 'poor' || old < 22 || old > 62 || (newToRome(s) && !ANYWHERE.has(a.id)) || (newHouse(s) && !NEW_HOUSE.has(a.id))) return undefined;
  // these three turn on his father's face in his own: not for a son by adoption (R701b)
  if (me.adoptedBy && (a.need === 'fatherless' || a.id === 'likeness')) return undefined;
  if (a.id === 'uncle' && !houseHasMasks(s)) return undefined; // his face hangs in the hall, in wax
  switch (a.need) {
    case 'fatherless': return father?.alive || !me.fatherId ? undefined : 'house';
    case 'wife': { const w = wifeNow(s); return w && age(s, w) >= 22 && age(s, w) <= 48 ? w.id : undefined; }
    case 'child': return smallChild(s)?.id;
    case 'slaves': return hasSlaves(s) ? 'house' : undefined;
    case 'nurse': return hasSlaves(s) && old >= 28 && !(s.flags.fosterMet ?? 0) ? 'house' : undefined;
    default: return 'house';
  }
}
/** Months from one scene to the next: the boy in the kitchen has to grow, the aunt to grow old. */
const GAPS: Record<string, [number, number]> = { likeness: [58, 44], runaway: [5, 70], key: [18, 20], flowers: [12, 24], porter: [10, 30] };

for (const a of ARCANA) {
  const key = PRE + a.id;
  HOUSE_SECRETS.push(key);
  ARC_DEFS.push({
    key, place: 'rome',
    start: (s) => { const w = whoFor(s, a); return w && !(w === 'house' && orphan(s)) ? { w, ev: 'arcanum' } : undefined; },
    holds: (s, x) => {
      if (x.w === 'house') return true;
      const p = s.people[x.w];
      return !!p?.alive && !p.exiled && (a.need === 'wife' ? wifeNow(s)?.id === x.w : player(s).childrenIds.includes(x.w));
    },
  });
}

const of = (c: Ctx): Arcanum | undefined => ARCANA.find((a) => PRE + a.id === String(c.k));
const toldTo = (s: GameState, c: Ctx): ArcanumTold => { const p = s.people[String(c.pid ?? '')]; return { name: p ? nameOf(p) : '', did: arcOf(s, String(c.k))?.did ?? [], he: p?.gender === 'f' ? 'she' : 'he', orphan: s.people[player(s).fatherId ?? '']?.alive === false, grave: s.year >= 250 }; };

Object.assign(EVENTS, {
  arcanum: told({
    id: 'arcanum', image: '🗝', title: (_s, c) => of(c)?.titles[Number(c.n)] ?? 'A Family Matter',
    valid: (s, c) => { const x = arcOf(s, String(c.k)), d = ARC_DEFS.find((y) => y.key === c.k); return !!x && x.st === 'arcanum' && x.did.length === Number(c.n) && !!d?.holds(s, x); },
  }, {
    beat: (s, c) => of(c)?.scenes[Number(c.n)]?.(toldTo(s, c)),
    who: (s, c) => s.people[String(c.pid ?? '')],
    then: (s, c, i, x) => {
      const a = of(c)!, n = Number(c.n), what = x.k ?? String(i);
      if (n + 1 >= a.scenes.length) finish(s, String(c.k), what); else onward(s, String(c.k), what, 'arcanum', (GAPS[a.id] ?? [16, 22])[n]);
    },
  }),
});
