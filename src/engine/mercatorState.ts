// The merchant on the road with his own cargo (R493), read from the save: which road he is on, whether a road is open,
// where he is. Pure: it reads the state, rolls no dice and registers no events, so that engine/commerce.ts (the venture
// he goes with, his calling while he is away) and engine/place.ts (the line under the date) can call it. The trip, its
// scenes and its month are engine/mercator.ts; the roads are data/trades.ts MERCHANT_ROADS.
//
// All of it is kept in flags under "merc:", with no change to the save's shape. While he is away: sflags 'merc:road'
// (the road), 'merc:who' (the man on it), 'merc:partner' (his partner there); flags 'merc:id' (the trip's number),
// 'merc:from' (the absolute month he set out), 'merc:months' (months away, with any delay), 'merc:stage' (the scenes
// queued: 1 the market, 2 the partner's son, 3 the customs), 'merc:war' (a war has shut the road), 'merc:xCost',
// 'merc:xBack' and 'merc:xOdds' (a cargo he was not sent for: what it cost, what it should fetch, its chance in
// hundredths), 'merc:caught' (the customs caught him), 'merc:winter' (he waits for the sea to open). His cargo is one of
// his ventures (s.player.ventures), marked with moment TRIP_MOMENT so that engine/commerce.ts venturesMonthly leaves it
// to the trip. After it: 'merc:serial' (journeys counted, the scenes' ids), 'merc:last' with sflags 'merc:lastBy' (the
// month he came home, and who); for each road flags 'merc:<road>:n' (trips made), 'merc:<road>:at' (the month of the
// last homecoming) and 'merc:<road>:sonHome' (the month the son goes home), sflags 'merc:<road>:partner' (the house's
// partner there), 'merc:<road>:met' (the partner he last came home from), 'merc:<road>:asked' (whose son was asked
// for) and 'merc:<road>:son' (the son taken home); and the partner's letter, flags 'merc:letterAt', 'merc:letterOk'
// and 'merc:letterCaught' with sflags 'merc:letterRoad', 'merc:letterP' and 'merc:letterBy'. The scenes' variants, so
// that the same words do not come round twice running (engine/provinces.ts freshVariant): 'merc:<road>:vA_1' and '_2'
// (the market on a later coming), 'merc:<road>:vC_1' (the customs on a later coming), 'merc:vL_1' and '_2' (the letter).
import type { GameState, Venture } from './types';
import type { Place, PlaceDate } from './place';
import { MERCHANT_ROADS, type MerchantRoad } from '../data/trades';
import { POWER_DEFS, powerExists } from '../data/powers';
import { atWarWithRome } from './foreignState';
import { exterus } from './exteri';
import { placeAt } from './iterVitae';

export const TRIP = {
  /** his own eye on the cargo: odds to come home */
  odds: 0.08,
  /** no partner's share: what the cargo is worth, more */
  gain: 0.2,
  /** months at home between two journeys */
  gap: 12,
  minAge: 18,
  /** the partner's son: his passage and three years' keep; how long he stays; his age; the edge he gives the road */
  sonKeep: 1500, sonYears: 3, sonAge: 15, sonEdge: 0.05,
  /** the partner's regard: on meeting, for the son taken, for the son refused */
  regardMet: 10, regardSon: 15, regardRefuse: 5,
  /** cheating the customs: the intrigue check's difficulty; caught, the hidden part forfeit (at least this share of the
   *  cargo), Dignitas and stress */
  cheatDiff: 9, forfeitMin: 0.1, caughtDig: 2, caughtStress: 6,
  /** a war on the road: wait it out (months, odds lost); sell where he is (what it is worth, odds gained, months home);
   *  go round (cost × the stake, odds lost, months more) */
  waitMonths: 4, waitOdds: 0.05, sellMult: 0.7, sellOdds: 0.1, sellMonths: 2, roundCost: 0.05, roundOdds: 0.1, roundMonths: 2,
  /** the partner's letter: months after the homecoming; his cargo (× the venture's stake) and its edge; the gift */
  letterMin: 6, letterMax: 14, letterStake: 0.5, letterEdge: 0.05, gift: 800, giftRegard: 8, thanksRegard: 3, tradeRegard: 5,
};
/** The venture he goes with is marked so (Venture.moment), so that engine/commerce.ts leaves it to the trip. */
export const TRIP_MOMENT = 2;

const absMonth = (s: GameState): number => s.year * 12 + s.month;
const cap1 = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** Does the road run in this year? */
export const roadYears = (r: MerchantRoad, year: number): boolean => year >= r.from && year <= r.until;
/** The roads that run this year, open or shut. */
export const roadsNow = (s: GameState): MerchantRoad[] => Object.values(MERCHANT_ROADS).filter((r) => roadYears(r, s.year));

const stands = (s: GameState, id: string): boolean => { const d = POWER_DEFS[id]; return !!d && powerExists(d, s.year) && !s.foreign?.[id]?.gone; };
const peopleOf = (id: string): string => POWER_DEFS[id]?.people ?? 'a people on the way';
/** "the war with the Blemmyes", "the war with the Alexandrian rioters" */
const theWar = (name: string): string => (/^the /i.test(name) ? `the war with ${name}` : `the war with the ${name}`);

/** The peoples the road crosses this year, while they stand (power ids). */
export function roadPeoples(s: GameState, r: MerchantRoad): string[] {
  return r.through.filter((t) => (t.from === undefined || s.year >= t.from) && (t.until === undefined || s.year <= t.until)).map((t) => t.id).filter((id) => stands(s, id));
}

/** Why the road is shut this month, or null while it is open: a war of Rome's with a people on the way or with the
 *  kingdom at its end, a war of Rome's on the way (by its name), or a war between two peoples on the way, or of the
 *  kingdom at its end with anyone. */
export function roadClosed(s: GameState, r: MerchantRoad): string | null {
  const people = roadPeoples(s, r);
  for (const id of people) if (atWarWithRome(s, id)) return `${cap1(peopleOf(id))} are at war with Rome, and the road runs through their lands.`;
  const client = r.client && stands(s, r.client) ? r.client : undefined;
  if (client && atWarWithRome(s, client)) return `${cap1(peopleOf(client))} are at war with Rome, and the road ends among them.`;
  const w = s.world.wars.find((x) => r.foes.includes(x.name));
  if (w) return `${cap1(theWar(w.name))} has shut the road.`;
  const side = new Set([...people, ...(client ? [client] : [])]);
  const fw = (s.foreignWars ?? []).find((f) => (!!client && (f.by === client || f.on === client)) || (side.has(f.by) && side.has(f.on)));
  if (fw) return `${cap1(peopleOf(fw.by))} are at war with ${peopleOf(fw.on)}, and the road runs into their war.`;
  return null;
}

/** Is the head of the house away with his cargo? */
export const onTrip = (s: GameState): boolean => s.flags['merc:from'] !== undefined && s.sflags['merc:who'] === s.playerId;
/** The road he is on. */
export const tripRoad = (s: GameState): MerchantRoad | undefined => (onTrip(s) ? MERCHANT_ROADS[s.sflags['merc:road'] ?? ''] : undefined);
/** The venture he goes with, which comes home with him. */
export const isTripVenture = (s: GameState, x: Venture): boolean => x.moment === TRIP_MOMENT && onTrip(s);
export const tripVenture = (s: GameState): Venture | undefined => (onTrip(s) ? s.player.ventures?.find((x) => x.moment === TRIP_MOMENT) : undefined);
/** The absolute month he is due home (later in winter, for a road by sea). */
export const tripDue = (s: GameState): number => (s.flags['merc:from'] ?? absMonth(s)) + (s.flags['merc:months'] ?? 0);
/** His partner's son, taken home from this road, while he is under your roof or has gone home to a living father: the
 *  father sees to your cargoes (+5% on this road). */
export function sonEdge(s: GameState, r: MerchantRoad): number {
  const son = s.sflags[`merc:${r.id}:son`];
  const father = s.sflags[`merc:${r.id}:partner`];
  if (!son || !father) return 0;
  const f = exterus(s, r.people, father);
  return f && f.at !== 'dead' && f.at !== 'gone' ? TRIP.sonEdge : 0;
}
/** The house's partner on a road: the man it has dealt with, while he lives; undefined before the first journey. */
export function partnerOn(s: GameState, r: MerchantRoad): string | undefined {
  const name = s.sflags[`merc:${r.id}:partner`];
  if (!name) return undefined;
  const x = exterus(s, r.people, name);
  return x && (x.at === 'dead' || x.at === 'gone') ? undefined : name;
}
/** A partner's name as the scenes say it: "Malku" for "Malku son of Yarhai". */
export const shortPartner = (name: string): string => name.split(' son of ')[0];

/** An absolute month as a date (no year 0), as engine/place.ts keeps dates. */
function absDate(n: number): PlaceDate {
  const y = Math.floor(n / 12);
  return { year: y === 0 ? 1 : y, month: n - y * 12 };
}

/** Where he is while he is away with his cargo, for engine/place.ts placeOf (a season abroad, at the road's market);
 *  undefined when he is not. */
export function tripPlace(s: GameState): Place | undefined {
  const r = tripRoad(s);
  if (!r) return undefined;
  const from = s.flags['merc:from']!;
  const partner = s.sflags['merc:partner'];
  const where = /^the /.test(r.market) ? `on ${r.market}` : `at ${r.market}`;
  return {
    kind: 'season', at: r.market, where, home: false, pin: placeAt(r.town, s.year), power: stands(s, r.people) ? r.people : undefined,
    with: partner ? shortPartner(partner) : undefined, since: absDate(from), until: absDate(tripDue(s)),
    text: `${cap1(where)} with your own cargo${partner ? `, the partner of ${shortPartner(partner)}` : ''}`,
  };
}
