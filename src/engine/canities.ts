// The family after fifty (R711). One scene in eight months or so, in place of the month's chance scene, with the people who are
// still there: a wife, grown children, their children, a brother. The words are data/canities.ts; what he chose is kept
// (sflags.caniDid), and later scenes speak of it. No dice but those a choice shows.
import { CANITIES, type Kin, type Old, type OldScene, type Tie50 } from '../data/canities';
import { EVENTS } from './events';
import { hasSlaves } from './house';
import { childrenNow, nameOf, wifeNow } from './intima';
import { isWard } from './childState';
import { onThrone } from './whoNow';
import { told, type Beat, type Ctx } from './scenae';
import { untold, tellIndex } from './told';
import { age, player } from './util';
import type { GameState, Person } from './types';
import * as fx from './effects';

export const CANI_FROM = 50, CANI_GAP = 8;
const kin = (s: GameState, p: Person): Kin => ({ n: nameOf(p), a: age(s, p), f: p.gender === 'f' });
const alive = (s: GameState, ids: string[]): Person[] => ids.map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && !p.exiled);
/** What he chose in a scene with this person: a second wife does not remember the first one's. An old save has no name in it. */
const did = (s: GameState, pid: string) => (id: string): string => (s.sflags.caniDid ?? '').split('|').map((x) => x.split(':')).find((x) => x[0] === id && (!x[2] || x[2] === pid))?.[1] ?? '';
const grown = (s: GameState, sex: 'm' | 'f') => childrenNow(s).filter((k) => k.gender === sex && age(s, k) >= 18 && !k.exiled);
const small = (s: GameState): Person[] => childrenNow(s).flatMap((k) => alive(s, k.childrenIds));

/** Everyone who could stand in a scene of this kind, and who stands beside them in it. */
function candidates(s: GameState, x: OldScene): { p: Person; q?: Person }[] {
  const me = player(s), W = wifeNow(s), list: Record<Tie50, () => { p: Person; q?: Person }[]> = {
    wife: () => (W ? [{ p: W, q: x.id === 'nine' && childrenNow(s).every((k) => age(s, k) >= 18) ? childrenNow(s).find((k) => !!k.spouseId && !k.exiled) : undefined }] : []),
    son: () => grown(s, 'm').map((p) => ({ p })),
    daughter: () => grown(s, 'f').filter((p) => alive(s, [p.spouseId ?? '']).length).map((p) => ({ p, q: x.id === 'fever' ? alive(s, p.childrenIds)[0] : s.people[p.spouseId!] })),
    small: () => small(s).map((p) => ({ p })),
    sibling: () => Object.values(s.people).filter((p) => p.alive && !p.exiled && p.id !== me.id && ((me.fatherId && p.fatherId === me.fatherId) || (me.motherId && p.motherId === me.motherId)) && Math.abs(p.birthYear - me.birthYear) <= 12).map((p) => ({ p })),
    dil: () => grown(s, 'm').flatMap((q) => alive(s, [q.spouseId ?? '']).map((p) => ({ p, q }))),
  };
  const [lo, hi] = x.ages ?? [0, 120];
  return list[x.who]().filter(({ p }) => age(s, p) >= lo && age(s, p) <= hi);
}
function oldOf(s: GameState, p: Person, q?: Person): Old {
  const me = player(s), W = wifeNow(s), wed = W && s.flags[`wed_${W.id}`];
  const lost = [...me.childrenIds.map((id) => s.people[id]), ...Object.values(s.people).filter((x) => me.fatherId && x.fatherId === me.fatherId && x.id !== me.id)].find((x) => x && !x.alive && x.gender === p.gender && nameOf(x) !== nameOf(p));
  return {
    me: age(s, me), p: kin(s, p), W: W && kin(s, W), q: q && kin(s, q), dead: lost && nameOf(lost),
    years: wed === undefined ? (W ? Math.max(0, age(s, W) - 20) : 0) : Math.floor((s.year * 12 + s.month - wed) / 12),
    senator: !!me.senator, war: !!s.flags.veteran || !!s.flags.sawBattle || (s.player.decorations?.length ?? 0) > 0 || (s.player.soldier?.campaigns ?? 0) > 0,
    slaves: hasSlaves(s), did: did(s, p.id), odds: (k, d) => fx.checkChance(s, k, d),
  };
}
const holds = (s: GameState, x: OldScene, p: Person, q?: Person): boolean => (x.from ?? CANI_FROM) <= age(s, player(s)) && (x.ok?.(oldOf(s, p, q)) ?? true) && (x.id !== 'nine' || !!q);
const quiet = (s: GameState): boolean => !s.gameOver && s.player.inRome && !player(s).exiled && !isWard(s) && !onThrone(s) && !s.player.soldier && !s.player.command && !s.player.staffPost && age(s, player(s)) >= CANI_FROM && player(s).gender === 'm';

/** The scene that is due, or nothing. It takes the place of the month's chance scene (turn.ts). */
export function canitiesScene(s: GameState): { eventId: string; ctx: Ctx } | undefined {
  if (!quiet(s) || s.player.trial || s.stats.monthsPlayed - (s.flags.caniAt ?? -99) < CANI_GAP) return undefined;
  const who = new Map<number, { p: Person; q?: Person }>();
  CANITIES.forEach((x, i) => { const c = candidates(s, x).find(({ p, q }) => holds(s, x, p, q)); if (c) who.set(i, c); });
  const fits = untold(s, 'canities', [...who.keys()]);
  if (!fits.length) return undefined;
  const last = s.sflags.caniWho, other = fits.filter((i) => CANITIES[i].who !== last); // not his wife twice running, if there is anybody else
  const i = tellIndex(s, 'canities', other.length ? other : fits), { p, q } = who.get(i)!;
  s.flags.caniAt = s.stats.monthsPlayed;
  s.sflags.caniWho = CANITIES[i].who;
  return { eventId: `cani_${CANITIES[i].id}`, ctx: { pid: p.id, ...(q ? { q: q.id } : {}) } };
}
const P = (s: GameState, c: Ctx): Person | undefined => { const p = s.people[String(c.pid)]; return p?.alive ? p : undefined; };
function beatOf(s: GameState, x: OldScene, c: Ctx): Beat | undefined {
  const p = P(s, c), q = c.q ? s.people[String(c.q)] : undefined;
  if (!p || (c.q && !q?.alive)) return undefined;
  const b = x.beat(oldOf(s, p, q)), him = p.gender === 'f' ? 'her' : 'him';
  const named = (g?: { said?: string }) => (g?.said ? { ...g, said: g.said.replace('{him}', him) } : g);
  return { text: b.text, opts: b.opts.map((o) => ({ ...o, g: named(o.g), bg: named(o.bg) })) };
}
for (const x of CANITIES) EVENTS[`cani_${x.id}`] = told({ id: `cani_${x.id}`, image: x.image, title: () => x.title, valid: (s, c) => !!P(s, c) && s.player.inRome && !player(s).exiled }, {
  beat: (s, c) => beatOf(s, x, c), who: P,
  then: (s, c, i, k) => { s.sflags.caniDid = [s.sflags.caniDid, `${x.id}:${k.k ?? i}:${c.pid}`].filter(Boolean).join('|'); },
});
