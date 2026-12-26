// Every order has its place (R744): the same button stands on the same spot in every turn and for every part of the line, and where
// it cannot be given its place is empty. Which places a battle has is settled when it is first seen, out of what can ever be ordered
// in it (a battle without slingers has no place for them); the numbers on the keys are the places, so they do not move either.
import './orders.css';
import { OWN, type Acies, type Order } from '../engine/acies';
import { OWN as OWN_WALL, ringFull, type Move, type Obsidio } from '../engine/obsidio';
import { OWN as OWN_SEA, type Navalia, type Signal } from '../engine/navalia';
import { FEW } from '../engine/conquest/firstDay';
import { whole } from '../engine/conquest/read';

/** the name of a place: the order, and to which side it goes */
export const slotOf = (o: { act: string; lane?: number; to?: number }): string => (o.to === undefined ? o.act : /* the long way round stands where a wing has no neighbour to wheel to (R755) */ o.act === 'wheel' && Math.abs(o.to - (o.lane ?? 0)) > 1 ? (o.lane === 0 ? 'wheel<' : 'wheel>') : `${o.act}${o.to < (o.lane ?? 0) ? '<' : '>'}`);
const FIELD = ['hold', 'press', 'give', 'reserve', 'wheel<', 'wheel>', 'ride', 'scout', 'volley', 'loose', 'own', 'down'];
/** by the ways into a town (R796): break the wall, climb it, starve them, and what keeps your own men alive meanwhile */
const OUT = ['ram', 'mine', 'tower', 'storm', 'ring', 'herald', 'shoot', 'guard', 'scout', 'own', 'down'];
const IN = ['man', 'sally', 'fire', 'mend', 'counter', 'ration', 'treat', 'scout', 'own', 'down'];
const SEA = ['ram', 'shear', 'board', 'back', 'round<', 'round>', 'fire', 'reserve', 'scout', 'cut', 'own', 'down'];

const known = new WeakMap<object, string[]>();
function places(x: object, all: readonly string[], can: () => Iterable<{ act: string; lane?: number; to?: number }>, own: boolean, down: boolean): string[] {
  const k = whole(x); let l = known.get(k);
  if (!l) { const on = new Set([...can()].map(slotOf)); l = all.filter((s) => (s === 'own' ? own || on.has(s) : s === 'down' ? down : on.has(s))); known.set(k, l); }
  return l;
}
/** Those that this battle can ever have; `down`: he may go down there himself, today. */
export const fieldSlots = (a: Acies, own: boolean, down: boolean, few?: boolean): string[] => few ? FIELD.filter((s) => FEW.includes(s)) : places(a, FIELD, () => a.mine.flatMap((_b, lane) => {
  const l: Order[] = [{ lane, act: 'hold' }, { lane, act: 'press' }, { lane, act: 'give' }, ...[lane - 1, lane + 1].filter((to) => a.mine[to]).map((to): Order => ({ lane, act: 'wheel', to })), { lane, act: 'ride' }, ...(a.mind ? [{ lane, act: 'scout' as const }] : []), ...(a.reserve ? [{ lane, act: 'reserve' as const }] : []), ...(a.volleys ? [{ lane, act: 'volley' as const }] : []), ...(a.tusks ? [{ lane, act: 'loose' as const }] : [])];
  return (a.rule && OWN[a.rule]?.orders?.(a, lane, l)) || l;
}), own, down);
export const wallSlots = (o: Obsidio, own: boolean, down: boolean): string[] => places(o, o.side === 'out' ? OUT : IN, () => [0, 1, 2].flatMap((at) => {
  const l = (o.side === 'out' ? ['ram', 'tower', ...(o.site === 'plain' ? ['mine'] : []), 'storm', 'shoot', 'guard', ...(o.ring < ringFull(o) ? ['ring'] : []), 'herald'] : ['man', 'sally', 'fire', 'mend', ...(o.site === 'plain' ? ['counter'] : []), 'ration', ...(o.treated ? [] : ['treat'])]).concat(o.mind ? ['scout'] : []).map((act) => ({ at, act }) as Move);
  return (o.rule && OWN_WALL[o.rule]?.moves?.(o, at, o.side, l)) || l;
}), own, down);
export const seaSlots = (n: Navalia, own: boolean, down: boolean): string[] => places(n, SEA, () => n.mine.flatMap((_b, lane) => {
  const l = [...['ram', 'shear', 'board', 'back', 'cut', ...(n.pots > 0 ? ['fire'] : []), ...(n.reserve ? ['reserve'] : []), ...(n.mind ? ['scout'] : [])].map((act) => ({ lane, act }) as Signal), ...[lane - 1, lane + 1].filter((to) => n.mine[to]).map((to): Signal => ({ lane, act: 'round', to }))];
  return (n.rule && OWN_SEA[n.rule]?.signals?.(n, lane, l)) || l;
}), own, down);
/** The orders in their places: a place without one is empty. What nobody foresaw comes last. */
export const inPlace = <T extends { act: string; lane?: number; to?: number }>(slots: readonly string[], can: readonly T[]): (T | undefined)[] => { const l = slots.filter((s) => s !== 'down'); return [...l.map((s) => can.find((o) => slotOf(o) === s)), ...can.filter((o) => !l.includes(slotOf(o)))]; };
