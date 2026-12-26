// The lives of the men in your tent (R545): the threads and the one event that plays them (the words are data/tentLives.ts).
// Each is a thread of engine/sui.ts, so that they come in turn, months apart, and end if the man does.
import type { GameState } from './types';
import { EVENTS } from './events';
import { BELT, COOKSHOP, TENT_LIVES, type TentTold } from '../data/tentLives';
import { ARC_DEFS, arcOf, finish, onward, SHARED, type Ctx } from './sui';
import { makeComrade, nickOf } from './soldierState';
import { told, type Beat } from './scenae';
import { PROVINCES } from '../data/world';
import { age, player } from './util';

const TENT = 'tent';
const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
SHARED.add('contubernalis').add('taberna_felis');
const taken = (s: GameState): string[] => [TENT, ...TENT_LIVES.map((l) => `tent_${l.id}`)].map((k) => arcOf(s, k)?.w ?? '');

// the boy comes first: his story is a new man's
for (const l of [...TENT_LIVES].sort((a, b) => Number(b.id === 'boy') - Number(a.id === 'boy'))) ARC_DEFS.push({
  key: `tent_${l.id}`, place: 'camp',
  // the Mule is the first whom you get to know; then the man on the other side of you
  start: (s) => {
    const sol = s.player.soldier;
    if (!sol || sol.bond < 15 || sol.rank > 2 || !arcOf(s, TENT)) return undefined; // a centurion has a room of his own (R701b)
    // the boy is a new man, and not somebody who has been in the tent for years
    const fresh = (n: string): boolean => (sol.came?.[n] !== undefined ? s.stats.monthsPlayed - sol.came[n] < 24 : s.year - sol.enlistedYear < 2);
    const w = sol.comrades.find((n) => !taken(s).includes(n) && (l.id !== 'boy' || fresh(n)));
    return w ? { w, ev: 'contubernalis' } : undefined;
  },
  holds: (s, a) => !!s.player.soldier?.comrades.includes(a.w) && s.player.soldier.rank <= 2 && !(l.id === 'boy' && a.did.length === l.scenes.length - 1 && s.player.soldier.rank >= 2), // he inspects the tin of a man below him
});
// years later, a smell in a street: only when the man with the belt is dead (while he lives he comes himself: contubernales.ts)
ARC_DEFS.push({
  key: 'taberna', place: 'rome',
  start: (s) => {
    const t = arcOf(s, TENT), kept = (s.player.mates ?? []).find((m) => m.n === t?.w);
    return t && t.did.length > 0 && !s.player.soldier && !kept && age(s, player(s)) < 70 ? { w: t.w, ev: 'taberna_felis' } : undefined;
  },
  holds: () => true,
});

/** His last scene takes him out of the tent, home with his discharge or to the optios' own lines: a recruit has his blanket. */
function leavesTent(s: GameState, n?: string): void {
  const sol = s.player.soldier, i = n ? sol?.comrades.indexOf(n) ?? -1 : -1;
  if (!sol || i < 0) return;
  sol.comrades.splice(i, 1);
  sol.comrades.push(makeComrade(s));
}

const told0 = (s: GameState, key: string): TentTold => {
  const a = arcOf(s, key), n = nickOf(a?.w ?? 'the Mule');
  return { n, N: cap(n), other: cap(nickOf(s.player.soldier?.comrades.find((x) => x !== a?.w) ?? 'Old Shield')), did: a?.did ?? [], place: PROVINCES[s.player.soldier?.province ?? '']?.name ?? 'the provinces' };
};
const lifeOf = (c: Ctx) => TENT_LIVES.find((l) => `tent_${l.id}` === c.k);
const beat = (s: GameState, c: Ctx): Beat | undefined => (c.k === TENT ? BELT(told0(s, TENT)) : lifeOf(c)?.scenes[Number(c.n)]?.(told0(s, String(c.k))));
const live = (s: GameState, c: Ctx, st: string): boolean => { const a = arcOf(s, String(c.k)), d = ARC_DEFS.find((x) => x.key === c.k); return !!a && a.st === st && a.did.length === Number(c.n) && !!d?.holds(s, a); };

Object.assign(EVENTS, {
  contubernalis: told({
    id: 'contubernalis', image: '🔥', title: (s, c) => (c.k === TENT ? (arcOf(s, TENT)?.did[2] === 'mended' ? 'Three Hundred' : 'Four Lines') : lifeOf(c)?.titles[Number(c.n)] ?? 'The Tent'),
    valid: (s, c) => live(s, c, 'contubernalis'),
  }, {
    beat,
    then: (s, c, i, x) => {
      const l = lifeOf(c), n = Number(c.n), k = String(c.k), what = x.k ?? String(i);
      if (!l || n + 1 >= l.scenes.length) { finish(s, k, what); if (l) leavesTent(s, arcOf(s, k)?.w); } else onward(s, k, what, 'contubernalis', l.gaps[n] ?? 8);
    },
  }),
  taberna_felis: told({
    id: 'taberna_felis', image: '🍲', title: () => 'Chickpeas', valid: (s, c) => live(s, c, 'taberna_felis'),
  }, {
    beat: (s) => COOKSHOP(told0(s, TENT)),
    then: (s, c, i, x) => { finish(s, String(c.k), x.k ?? String(i)); },
  }),
});
