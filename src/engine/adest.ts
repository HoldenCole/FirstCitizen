// Is he there? (R587) A dated day has a place, and a man may be in it in a dozen ways: he governs there, he is on a
// governor's staff or a post, he serves in the ranks, he rides in the emperor's train, a king holds him, he is on a season's
// visit, he studies, he was banished there. The scenes of the great days asked only for a staff, and a man who had ridden to
// the Danube with Decius was told of Abritus by nobody. One question, one answer, from engine/place.ts and the road
// (engine/comitatus.ts). Pure: it rolls no dice and registers no events.
import type { GameState } from './types';
import { placeOf, type Place } from './place';
import { comesIn } from './comitatus';

/** How he comes to be there. */
export type Seat = 'command' | 'staff' | 'post' | 'ranks' | 'train' | 'captive' | 'guest' | 'student' | 'envoy' | 'exile' | 'home';
/** Where the day is: a province (data/world.ts), a town by its name, or a court (data/powers.ts). Any one that fits is enough. */
export interface Spot { prov?: string | string[]; at?: string | string[]; power?: string }

const SEAT: Record<Place['kind'], Seat> = {
  rome: 'home', home: 'home', province: 'command', staff: 'staff', post: 'post', camp: 'ranks', road: 'train', prisoner: 'captive',
  season: 'guest', wedding: 'guest', court: 'exile', exile: 'exile', school: 'student', embassy: 'envoy',
};
const list = (x?: string | string[]): string[] => (x === undefined ? [] : Array.isArray(x) ? x : [x]);

/** Is he there, and as what? Undefined when he is somewhere else. */
export function adest(s: GameState, spot: Spot): Seat | undefined {
  if (s.gameOver || !s.people[s.playerId]?.alive) return undefined;
  // a province: the men who serve in it, and the man who rides through it with his emperor (who may hold a post there too)
  for (const v of list(spot.prov)) {
    if (s.sflags.capt && s.sflags.captId === s.playerId) break;
    if (s.player.command?.province === v) return 'command';
    if (s.player.staffPost?.province === v) return 'staff';
    if (s.player.post?.province === v) return 'post';
    if (s.player.soldier?.province === v) return 'ranks';
    if (comesIn(s, v)) return 'train';
  }
  const pl = placeOf(s);
  if (list(spot.at).includes(pl.at) || (spot.power && pl.power === spot.power)) return SEAT[pl.kind];
  return undefined;
}
/** He is there as one of these. */
export const adestAs = (s: GameState, spot: Spot, ...as: Seat[]): boolean => { const x = adest(s, spot); return !!x && as.includes(x); };
