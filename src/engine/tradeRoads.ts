// The trade roads' state this month, for the map's Trade view (ui/map.tsx): open; uneasy, when a people on the way
// is cold to Rome or pirates are out on a sea road; shut by a war with a people it crosses; or, for a sea road, closed
// for the winter like a sea venture (commerce.ts SAILING_CLOSED). A venture along a road feels the same things in its
// odds (commerce.ts ventureOdds: routeOdds, piratesOn).
import { TRADE_ROADS, type TradeRoad } from '../data/tradeRoads';
import { POWER_DEFS, powerExists } from '../data/powers';
import type { GameState } from './types';
import { tradeLost } from './galliae';
import { atWarWithRome, attitudeWord, foreignView } from './foreignState';
import { SAILING_CLOSED, piratesOnRoad } from './commerce';

export type RoadState = 'open' | 'uneasy' | 'war' | 'winter';
export const ROAD_STATE_WORD: Record<RoadState, string> = { open: 'Open', uneasy: 'Uneasy', war: 'Shut by war', winter: 'Closed for the winter' };

export interface RoadView {
  road: TradeRoad;
  /** what it carries this year, and its course (a road can end sooner in a later age) */
  desc: string;
  pts: [number, number][];
  state: RoadState;
  /** why, in words: "the Germans are at war with Rome"; "the Cilician pirates are out" */
  why: string;
  /** the peoples it crosses this year (power ids) */
  peoples: string[];
}

export const roadIn = (r: TradeRoad, year: number): boolean => (r.from === undefined || year >= r.from) && (r.until === undefined || year <= r.until);

/** The peoples a road crosses this year, while they stand. */
export function roadPeoples(s: GameState, r: TradeRoad): string[] {
  return (r.through ?? [])
    .filter((t) => (t.from === undefined || s.year >= t.from) && (t.until === undefined || s.year <= t.until))
    .map((t) => t.id)
    .filter((id) => { const d = POWER_DEFS[id]; return !!d && powerExists(d, s.year) && !s.foreign?.[id]?.gone; });
}

export function roadView(s: GameState, r: TradeRoad): RoadView {
  const late = r.later && s.year >= r.later.from ? r.later : undefined;
  const base = { road: r, desc: late?.desc ?? r.desc, pts: late?.end ? r.pts.slice(0, late.end) : r.pts };
  const peoples = roadPeoples(s, r);
  const people = (id: string) => POWER_DEFS[id].people;
  const war = peoples.find((id) => atWarWithRome(s, id));
  if (war) return { ...base, state: 'war', why: `${people(war)} are at war with Rome`, peoples };
  const gone = tradeLost(s, r.id); // the West from 407 (engine/galliae.ts)
  if (gone) return { ...base, state: 'war', why: gone, peoples };
  if (r.sea && SAILING_CLOSED.has(s.month)) return { ...base, state: 'winter', why: 'no ship sails from November to March', peoples };
  const tempers = peoples.map((id) => ({ id, f: foreignView(s, id) })).filter((x) => !!x.f);
  const told = tempers.map(({ id, f }) => `${people(id)} are ${attitudeWord(f!.attitude)}${f!.friend ? `, and your guest-friend ${f!.friend} lives among them` : ''}`);
  const pirates = r.sea ? piratesOnRoad(s, r.id) : undefined;
  if (pirates) return { ...base, state: 'uneasy', why: [`the ${pirates} are out`, ...told].join('; '), peoples };
  if (tempers.some(({ f }) => f!.attitude <= -10)) return { ...base, state: 'uneasy', why: told.join('; '), peoples };
  return { ...base, state: 'open', why: told.length ? told.join('; ') : r.sea ? 'Roman waters all the way' : 'Roman roads all the way', peoples };
}

/** The roads that run this year, with their state. */
export const tradeRoads = (s: GameState): RoadView[] => TRADE_ROADS.filter((r) => roadIn(r, s.year)).map((r) => roadView(s, r));
