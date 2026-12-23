// The merchant's roads (R493, consultant review 36, proposal 4): a man who is not a senator goes abroad with a cargo of
// his own instead of only financing it, as the age allows: wine up the Rhône to the Aedui before Caesar's war, grain from
// Panticapaeum, the caravans of Palmyra, amber from the northern shore, pepper from Muziris (data/trades.ts
// MERCHANT_ROADS, with their sources). The cargo is one of his ventures (engine/commerce.ts), worth more and likelier to
// come home with his own eye on it; he is away for the road's months, with no say in Rome's affairs. On the way: the
// pirates or the Gothic sea-raiders of the crossing in their years (engine/praedones.ts seaRaidScene), a cargo he was
// not sent for at the market, his partner's son to take home as an apprentice, and the customs on the way home, to pay
// or to cheat; a war on the road, Rome's or between the peoples on the way, shuts it (engine/mercatorState.ts
// roadClosed). The partner joins the house's list of people abroad (engine/exteri.ts) and writes some months after the
// homecoming; the map of a life marks the journey (engine/iterVitae.ts noteJourney). A senator may not go: the lex
// Claudia of 218 BC forbade a senator, or a senator's son, a sea-going ship of more than three hundred amphorae, and
// all trade was held beneath the order (Livy 21.63.3–4); he can send a freedman instead (engine/institor.ts).
// The state it keeps, all in flags, is listed in engine/mercatorState.ts. Every dice roll is made when a scene is
// queued or chosen, never while it is read.
import type { Exterus, GameState, Venture } from './types';
import { EVENTS, type EventDef } from './events';
import { ACTIONS } from './actions';
import * as fx from './effects';
import { clamp, pick, rand, randInt } from './rng';
import { age, fmtMoney, log, player } from './util';
import { MERCHANT_ROADS, VENTURES, type MerchantRoad } from '../data/trades';
import { MAX_VENTURES, SAILING_CLOSED, ventureOdds, ventureReturn } from './commerce';
import { exterKey, exterus, knowExterus, moveRegard, noteExterus, recordsNamed, regardOf, regardWordOf } from './exteri';
import { noteJourney } from './iterVitae';
import { seaRaidLine, seaRaidScene } from './praedones';
import { postedAway, serving } from './exsiliumState';
import { isWard } from './childState';
import { freshVariant } from './provinces';
import { TRIP, TRIP_MOMENT, onTrip, partnerOn, roadClosed, roadYears, roadsNow, shortPartner, sonEdge, tripVenture } from './mercatorState';

type Ctx = Record<string, string | number>;

const now = (s: GameState): number => s.year * 12 + s.month;
const den = (n: number): string => `${fmtMoney(n)} denarii`;
const pct = (p: number): string => `${Math.round(p * 100)}%`;
const cap1 = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const round100 = (x: number): number => Math.max(100, Math.round(x / 100) * 100);
const signed = (d: number): string => (d < 0 ? `−${-d}` : `+${d}`);
/** The variant a scene was given when it was queued (ctx.v), read back without dice. */
const at = <T,>(xs: readonly T[], i: unknown): T => xs[Math.abs(Math.trunc(Number(i) || 0)) % xs.length];
const NUMS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** "a year ago", "three years ago" */
const agoWord = (months: number): string => { const y = Math.max(1, Math.round(months / 12)); return y === 1 ? 'a year ago' : `${NUMS[y] ?? y} years ago`; };

/** The lex Claudia, for a senator who would go himself (Livy 21.63.3–4). */
export const LEX_CLAUDIA = 'A senator does not go to market: the lex Claudia forbids a senator a sea-going ship of more than three hundred amphorae, and holds all trade beneath the order. A freedman can go for you (Send a Freedman Abroad).';

// —— the words of each road (its facts and sources are in data/trades.ts) ——
interface RoadWords {
  /** the market scene's title */
  market: string;
  /** his first coming, with the partner's short name and trade */
  arrive: (s: GameState, p: string, trade: string) => string;
  /** a later coming to the same partner (a variant each time, never the last two running) */
  again: ((p: string, ago: string) => string)[];
  /** the partner's son, as his father speaks of him */
  son: (son: string) => string;
  /** the customs on the way home (the first time, then the later ones), and its scene's title */
  customs: ((s: GameState) => string)[];
  customsTitle: string;
  /** who takes it, and where he would hide what he does not declare */
  collectors: string;
  hide: string;
  /** what a war stops */
  stopped: string;
  /** how the cargo is lost, when it is */
  lost: string[];
  /** how the partner's letter comes, and what he offers to send */
  post: string;
  offer: string;
  /** the gift sent back to him */
  gift: string;
}

const WORDS: Record<string, RoadWords> = {
  muziris: {
    market: 'The Pepper Market at Muziris',
    arrive: (_s, p, trade) => `Forty days on the open sea from the mouth of the Red Sea, with the summer wind behind you, and Muziris at last. The ships lie far out, as the pilots warned, and your cargo goes ashore in boats loaded to the gunwales. Your partner here is ${p}, ${trade}, whose people write their names in their own letters on the jars they send to Berenice. He has your pepper in his warehouses, sacks of it to the rafters.`,
    again: [
      (p, ago) => `Muziris again, after forty days on the open sea, and ${p} is on the beach before your boat touches it: the pilots told him that the Roman who came ${ago} was back. Your pepper is waiting in his warehouses.`,
      (p, ago) => `The summer wind brings you to Muziris once more. ${p} has been watching for your sail since the first ships of the season came in, and your pepper is bagged and waiting, as he promised ${ago}.`,
      (p, ago) => `Muziris, the warehouses on the river, and ${p} with his accounts under his arm. Since you were here ${ago} the price of pepper has gone up, he says, as it always does, but not for you.`,
    ],
    son: (son) => `His son ${son}, who is fifteen, already speaks the Greek of the ship captains and wants to see the city the pepper goes to.`,
    customsTitle: 'The Quarter at Alexandria',
    customs: [
      () => 'Down the Nile from Coptos, and at Alexandria your cargo goes into the customs warehouse, where the officials of the quarter take a fourth of every bale in kind, as they take it from every cargo that comes up from the Red Sea. A clerk with ink on his fingers counts your sacks, and looks at you while he counts.',
      () => 'Alexandria again, and the customs warehouse again. The clerks of the quarter know your seal by now; one of them greets you by name, and none of them counts any faster for it.',
      () => 'The river barges from Coptos tie up at Alexandria behind a dozen others, all waiting for the officials of the quarter. It is three days before a clerk reaches your sacks, and he weighs every one.',
    ],
    collectors: 'the clerks of the quarter', hide: 'among your own baggage',
    stopped: 'No ship sails for India now, and no caravan crosses the desert to Coptos.',
    lost: ['the ship that carried it broke up on the coast of Arabia', 'the camels were lost in a sandstorm between Berenice and Coptos'],
    post: 'with the India ships and down the Nile', offer: 'He has pepper and malabathrum put by for you at the old price.',
    gift: 'a jar of Falernian, the Italian wine his customers prize above their own',
  },
  palmyra: {
    market: 'The Caravan Yards of Palmyra',
    arrive: (_s, p, trade) => `Across the desert from Emesa, and Palmyra comes up out of the sand: colonnades, temples, and among the columns the statues that the council and people have set up to the caravan leaders who brought the caravans home safe from Vologesias and Charax, each named in Greek and in Palmyrene. Your partner is ${p}, ${trade}. The caravan sets out for the Euphrates within the month, and your silver goes with it, and so do you.`,
    again: [
      (p, ago) => `Palmyra again, and ${p} meets you in the caravan yards as if you had left ${ago} and not a day more. The camels are being loaded for the Euphrates, and a place is kept for you.`,
      (p) => `Back across the desert to Palmyra, where ${p} has a place for your silver in the next caravan already: a camel-driver at Emesa told him you were on the road. The caravan leaves within the month.`,
      (p, ago) => `Palmyra once more. ${p} takes you to the temple to give thanks for the road before there is any talk of business, as he did when you came ${ago}; then the camels are loaded for the Euphrates.`,
    ],
    son: (son) => `His son ${son}, who is fifteen, has ridden with two caravans already and writes Greek as well as Palmyrene.`,
    customsTitle: 'The Gate of Palmyra',
    customs: [
      (s) => (s.year >= 137
        ? 'Back at Palmyra, the tax-farmer\'s men stop your loads at the gate and read them against the tariff the council has had cut in stone, item by item, so that the merchants and the tax-farmers stop quarrelling over what is owed.'
        : 'Back at Palmyra, the tax-farmer\'s men stop your loads at the gate. Nothing about the dues is written down: what is owed is what custom says, and the tax-farmer says what custom is.'),
      () => 'Palmyra again, and the tax-farmer\'s men at the gate remember you and your camels. They unload every pack onto the paving and go through them one by one while the caravan waits.',
      () => 'The caravan comes in from the desert at dusk, and the gate of Palmyra is shut until morning. At first light the tax-farmer\'s men are waiting with their tablets, and they start with your loads.',
    ],
    collectors: 'the tax-farmer\'s men', hide: 'in the packs of the caravan\'s own camels',
    stopped: 'No caravan will go down to the Euphrates now.',
    lost: ['the caravan was robbed by nomads on the way back from the Euphrates', 'the caravan lost its way in a sandstorm, and the goods with it'],
    post: 'with a caravan to Emesa and a ship from Antioch', offer: 'He has silk and pepper put by for you from the last caravan, at the old price.',
    gift: 'a set of Campanian bronze cups for his table',
  },
  amber: {
    market: 'The Amber Shore',
    arrive: (s, p, trade) => `Six weeks north of Carnuntum, through forest and marsh, the trees open on a grey shore and a grey sea. The Aestii gather the amber in the shallows and along the beach after the storms; they have no use for it themselves, and they take your silver and wonder at the price. Your partner is ${p}, ${trade}.${s.year >= 69 ? ' Men have known how far it is since the knight who bought amber for Nero\'s games came home with enough to knot the nets of the arena: six hundred miles from Carnuntum.' : ''}`,
    again: [
      (p, ago) => `North again from Carnuntum, six weeks through the forest, and ${p} is waiting on the shore with sacks of amber, as he promised ${ago}.`,
      (p, ago) => `The forest road north again, and the grey shore at the end of it. ${p}'s people have been gathering since the spring storms, and the amber is heaped in baskets in his hut, as he promised ${ago}.`,
      (p, ago) => `Six weeks north of the Danube, ${p} meets you a day short of the shore, with men to guide your wagons through the marsh, which has moved since you came ${ago}.`,
    ],
    son: (son) => `His son ${son}, who is fifteen, has never seen a wall of stone, and asks you about Rome every evening.`,
    customsTitle: 'The King\'s Toll-House',
    customs: [
      () => 'On the way back to the Danube, the king\'s men stop you at his toll-house and weigh the amber on a steelyard: the kings beyond the river have taken their share of the amber road since Vannius grew rich on plunder and tolls.',
      () => 'The king\'s toll-house again, on the way back to the Danube. His men know the road\'s merchants by sight now, and they weigh your amber twice, once for the king and once to be sure.',
      () => 'A day short of the Danube, the king\'s men ride out to meet your wagons before you reach the toll-house, so that nothing can be left in the forest and fetched afterwards.',
    ],
    collectors: 'the king\'s men', hide: 'in the bottom of the wagons, under the furs',
    stopped: 'No wagon goes north from the Danube now.',
    lost: ['a chief in the forest seized the wagons, who wanted the amber more than your friendship', 'the rivers were in flood, and the wagons went down at a ford with the amber'],
    post: 'by a trader coming down to Carnuntum', offer: 'He has a store of amber put by for you at the old price.',
    gift: 'a bronze cauldron and a set of glass cups',
  },
  euxine: {
    market: 'The Grain Wharves of Panticapaeum',
    arrive: (_s, p, trade) => `Panticapaeum climbs its hill above the strait, with houses all round it and the acropolis on the top; below, the harbour has docks for thirty ships, and every one of them is taking on grain. Your partner is ${p}, ${trade}, who tells you, as every man here does sooner or later, that King Leucon once sent two million measures of grain to Athens.`,
    again: [
      (p, ago) => `Panticapaeum again, and ${p} has your grain bought and waiting on the wharf, as he promised ${ago}.`,
      (p) => `Through the straits and across the Black Sea once more, and ${p} is on the mole at Panticapaeum to meet your ship. The harvest was good, he says, and your grain is in his granary already.`,
      (p, ago) => `Panticapaeum on its hill, and ${p} in his counting-room above the harbour, where he has kept your letters since you came ${ago}. The grain ships are loading, and your hold will be full within the week.`,
    ],
    son: (son) => `His son ${son}, who is fifteen, has crossed to Sinope with the grain ships and wants to see Rome before he settles to the trade.`,
    customsTitle: 'The King\'s Thirtieth',
    customs: [
      () => 'At the harbour the king\'s men take a thirtieth of all the grain that goes out, as the kings here have done since Leucon\'s day, though Leucon let the Athenians off it.',
      () => 'The king\'s harbour men at Panticapaeum remember your ship from the last time. They take the thirtieth as before, measure by measure, with the king\'s own measure.',
      () => 'At the harbour mouth the king\'s guard boat comes alongside before you can cast off, and the harbour men climb aboard to take the king\'s thirtieth of what is in your hold.',
    ],
    collectors: 'the king\'s harbour men', hide: 'under the ballast',
    stopped: 'No ship crosses the Black Sea now.',
    lost: ['the grain ship went down in a storm off the Thracian coast', 'the grain spoiled in the hold, and was thrown overboard at Byzantium'],
    post: 'with the grain ships', offer: 'He has a shipload of wheat put by for you at the old price.',
    gift: 'a jar of Falernian',
  },
  gallia: {
    market: 'The Wine Market at Bibracte',
    arrive: (_s, p, trade) => `Up the Rhône and the Arar by boat, then over the plains by wagon, and Bibracte on its hill, where the chiefs of the Aedui drink their wine unmixed and the broken jars lie in heaps outside the gates. Your partner is ${p}, ${trade}. The price is what the old men in Rome told you, and what you did not believe: a slave for a jar of wine.`,
    again: [
      (p, ago) => `Bibracte again, and ${p} sends his men down to the river to meet your wagons, as he promised ${ago}.`,
      (p) => `Up the Rhône and the Arar again, and over the plains to Bibracte, where ${p} will not talk of business until your first jars have been opened at his table. The price is the old one: a slave for a jar.`,
      (p, ago) => `Bibracte on its hill, and ${p} at the gate. The boatmen on the Arar told him your wagons were coming, and he has buyers waiting for every jar, as he promised ${ago}.`,
    ],
    son: (son) => `His son ${son}, who is fifteen, wears a gold torque and has learned a little Latin from the wine merchants.`,
    customsTitle: 'The Toll on the Arar',
    customs: [
      () => 'On the way back down the Arar, the toll-house of the Aedui stops every boat. The tolls are farmed to whichever noble bids for them, and the farmer\'s men are thorough.',
      () => 'The toll-house on the Arar again. The farmer\'s men know your boats and wave you to the bank; this year\'s farmer is a new man, and new men are the most thorough of all.',
      () => 'Low water on the Arar, and the boats queue at the toll-house of the Aedui while the farmer\'s men go through them one by one. Your turn comes on the second day.',
    ],
    collectors: 'the toll-farmer\'s men', hide: 'under the empty jars',
    stopped: 'No boat goes up the Rhône to the Aedui now.',
    lost: ['a chief on the way took the wagons and did not care to pay', 'the boats overturned in the rapids of the Rhône'],
    post: 'by a wine merchant coming down to Massilia', offer: 'He has buyers waiting for another cargo of your wine, at the old price.',
    gift: 'a set of silver cups for his feasts',
  },
};

// —— the numbers ——
/** What the cargo is likely to do with his own eye on it: the venture's odds, his eye, and his partner's son. */
export function tripOdds(s: GameState, r: MerchantRoad): number {
  return clamp(ventureOdds(s, r.venture) + TRIP.odds + sonEdge(s, r), 0.1, 0.95);
}
/** What the cargo should fetch at home, at today's prices, with no partner's share taken. */
export const tripReturn = (s: GameState, r: MerchantRoad): number => ventureReturn(s, r.venture, VENTURES[r.venture].stake, 1 + TRIP.gain);

const roadOf = (c: Ctx): MerchantRoad | undefined => MERCHANT_ROADS[String(c?.road ?? '')];
const wordsOf = (c: Ctx): RoadWords => WORDS[String(c?.road ?? '')] ?? WORDS.euxine;
const partnerName = (c: Ctx): string => String(c?.p || 'your partner');
const pShort = (c: Ctx): string => shortPartner(partnerName(c));
/** The cargo he goes with, while it is this journey's. */
const cargo = (s: GameState, c: Ctx): Venture | undefined => (onTrip(s) && Number(c?.t) === s.flags['merc:id'] ? tripVenture(s) : undefined);
/** What the cargo and the one he was not sent for should fetch at home now, before any loss. */
function worth(s: GameState, c: Ctx): number {
  const x = cargo(s, c);
  const main = x ? ventureReturn(s, x.kind, x.stake, x.mult) : tripReturnOf(c);
  return main + Math.round(s.flags['merc:xBack'] ?? 0);
}
/** A fallback worth for a scene read with no journey under way (a test, an old pending scene). */
const tripReturnOf = (c: Ctx): number => { const r = roadOf(c); return r ? Math.round(VENTURES[r.venture].stake * VENTURES[r.venture].mult * (1 + TRIP.gain)) : 30_000; };
const dutyShare = (c: Ctx): number => roadOf(c)?.duty.share ?? 0.1;
const forfeitShare = (c: Ctx): number => Math.min(0.6, Math.max(TRIP.forfeitMin, dutyShare(c) * 2));
const cheatOdds = (s: GameState): number => fx.checkChance(s, 'intrigue', TRIP.cheatDiff);
/** Who helps him when a war shuts the road: his partner, once he has met him at the market. */
const helper = (c: Ctx): string => (Number(c?.met) === 1 ? pShort(c) : 'A merchant of the town');
/** The trip's scenes stand while the journey they belong to goes on. */
const live = (s: GameState, c: Ctx): boolean => onTrip(s) && Number(c?.t) === s.flags['merc:id'] && !!roadOf(c);
/** Scale what the cargo, and the one he was not sent for, will fetch. */
function scale(s: GameState, c: Ctx, k: number): void {
  const x = cargo(s, c);
  if (x) x.mult = Math.round((x.mult ?? 1) * k * 1000) / 1000;
  if (s.flags['merc:xBack'] !== undefined) s.flags['merc:xBack'] = Math.round(s.flags['merc:xBack'] * k);
}
/** "Korran's regard for your house +8, now warm (38)": the change as it fell, and where it stands. */
const regardMoved = (s: GameState, who: string, f: Exterus, d: number): string => `${who}'s regard for your house ${signed(d)}, now ${regardWordOf(regardOf(s, f))} (${regardOf(s, f)})`;

// —— can he go, and where ——
function roadBar(s: GameState, r: MerchantRoad): string | null {
  const why = roadClosed(s, r);
  if (why) return why;
  if (r.sea && SAILING_CLOSED.has(s.month)) return 'The sea is closed for the winter: no ship sails until April.';
  const stake = VENTURES[r.venture].stake;
  if (s.player.money < stake) return `You need ${den(stake)} for the cargo.`;
  return null;
}

function roadChoices(s: GameState): { value: string; label: string; detail?: string; disabled?: string }[] {
  return roadsNow(s).map((r) => {
    const v = VENTURES[r.venture];
    const known = partnerOn(s, r);
    const pirates = r.sea ? seaRaidLine(s, r.sea) : '';
    return {
      value: r.id,
      label: `${r.name}: stake ${fmtMoney(v.stake)} denarii, about ${r.months} months away, ${pct(tripOdds(s, r))} the cargo comes home with you, worth ~${fmtMoney(tripReturn(s, r))} denarii`,
      detail: `${cap1(r.way)}.${known ? ` Your partner there is ${shortPartner(known)}.` : ''}${pirates}`,
      disabled: roadBar(s, r) ?? undefined,
    };
  });
}

function goBar(s: GameState): string | null {
  const pc = player(s);
  if (isWard(s)) return 'Not until you take the toga of manhood: your guardian keeps the house.';
  if (pc.senator) return LEX_CLAUDIA;
  if (age(s, pc) < TRIP.minAge) return `You are too young to go abroad on your own account (at ${TRIP.minAge}).`;
  if (pc.exiled) return 'You are in exile: no market will deal with a banished man on his own account.';
  if (onTrip(s)) return 'You are on the road with your cargo already.';
  if (pc.currentOffice) return 'You hold an office: it keeps you in Rome until your year is out.';
  if (Object.values(s.electedNext ?? {}).some((ids) => ids.includes(s.playerId))) return 'You are elected to office for next year: a magistrate-designate stays in Rome.';
  if (s.player.candidacy) return 'You are standing for office: a candidate is seen in the Forum, not in a market abroad.';
  if (serving(s)) return 'You are in Rome\'s service, and it keeps you where it sent you.';
  if (s.player.trial) return 'You have a case before the courts: it will not wait for you.';
  if (!s.player.inRome) return 'You are away from Rome already.';
  const last = s.flags['merc:last'];
  if (last !== undefined && s.sflags['merc:lastBy'] === s.playerId && now(s) - last < TRIP.gap) {
    const ago = now(s) - last, wait = TRIP.gap - ago;
    return `You came home from your last journey ${ago === 0 ? 'this month' : `${ago} month${ago === 1 ? '' : 's'} ago`}: your affairs in Rome need you for a while (wait ${wait} more month${wait === 1 ? '' : 's'}).`;
  }
  if ((s.player.ventures?.length ?? 0) >= MAX_VENTURES) return `You already have ${MAX_VENTURES} ventures out, and the cargo you go with would be one more.`;
  const roads = roadChoices(s);
  if (!roads.length) return 'No road is open to a merchant in these years.';
  if (roads.some((o) => !o.disabled)) return null;
  // every road barred: the purse, if some road is open but too dear; else the war or the winter sea that shuts them
  const why = (r: MerchantRoad): string | null => roadClosed(s, r) ?? (r.sea && SAILING_CLOSED.has(s.month) ? roadBar(s, r) : null);
  const open = roadsNow(s).filter((r) => !why(r));
  if (open.length) return `You need at least ${den(Math.min(...open.map((r) => VENTURES[r.venture].stake)))} for a cargo on any road open to you now.`;
  return why(roadsNow(s)[0]) ?? 'No road is open to you now.';
}

/** A partner on the road for a house that has none there (or has lost him): a man it does not know yet, if any. */
function choosePartner(s: GameState, r: MerchantRoad): string {
  const fresh = r.partners.filter((n) => !recordsNamed(s, r.people, n).length);
  return pick(s, fresh.length ? fresh : r.partners);
}

function setOut(s: GameState, arg?: string): string {
  const bar = goBar(s);
  if (bar) return bar;
  const r = (arg ? MERCHANT_ROADS[arg] : undefined) ?? roadsNow(s).find((x) => !roadBar(s, x));
  if (!r || !roadYears(r, s.year)) return 'That road is not open to you now.';
  const why = roadBar(s, r);
  if (why) return why;
  const v = VENTURES[r.venture];
  const known = partnerOn(s, r);
  const partner = known ?? choosePartner(s, r);
  const odds = tripOdds(s, r), back = tripReturn(s, r);
  const id = (s.flags['merc:serial'] ?? 0) + 1;
  s.flags['merc:serial'] = id;
  s.flags['merc:id'] = id;
  s.flags['merc:from'] = now(s);
  s.flags['merc:months'] = r.months;
  s.flags['merc:stage'] = 0;
  for (const k of ['merc:war', 'merc:xCost', 'merc:xBack', 'merc:xOdds', 'merc:caught', 'merc:winter']) delete s.flags[k];
  delete s.sflags['merc:xWhat'];
  s.sflags['merc:road'] = r.id;
  s.sflags['merc:who'] = s.playerId;
  s.sflags['merc:partner'] = partner;
  s.sflags[`merc:${r.id}:partner`] = partner;
  (s.player.ventures ??= []).push({ kind: r.venture, stake: v.stake, due: now(s) + r.months, odds, partner: shortPartner(partner), mult: 1 + TRIP.gain, moment: TRIP_MOMENT });
  s.player.inRome = false;
  noteJourney(s, r.town, 'season', r.note);
  // the crossing out: the pirates' years and the Gothic sea raids (engine/praedones.ts, R488)
  if (r.sea) { const q = seaRaidScene(s, r.sea, r.port); if (q) s.pending.push(q); }
  const meet = known ? `${shortPartner(partner)} will be waiting for you at ${r.market}, as before` : `You carry a letter of introduction to ${shortPartner(partner)}, ${r.trade}`;
  return fx.join(`You set out with your own cargo ${r.way}. ${meet}. You will be away about ${r.months} months: no Forum, no morning crowd at your door and no say in Rome's affairs until you are home. The cargo is ${pct(odds)} likely to come home with you, worth ~${den(back)} at today's prices`, fx.money(s, -v.stake));
}

ACTIONS.push({
  id: 'mercator_go', name: 'Go with the Cargo', category: 'trade',
  desc: 'Go abroad with a venture of your own and trade it yourself, on whichever merchant road your century allows: wine up the Rhône to the Gauls, grain from the Bosporus, the caravans of Palmyra, amber from the northern sea or pepper from Muziris. You are away for months, with no say in Rome\'s affairs, and your house will know your partner there long after. A war on the road shuts it. A senator may not go: the lex Claudia keeps the order out of trade.',
  visible: (s) => { const pc = player(s); return !!pc?.alive && !isWard(s) && age(s, pc) >= TRIP.minAge && roadsNow(s).length > 0; },
  blocked: (s) => goBar(s),
  odds: (s, arg) => { const r = (arg ? MERCHANT_ROADS[arg] : undefined) ?? roadsNow(s).find((x) => !roadBar(s, x)) ?? roadsNow(s)[0]; return r ? tripOdds(s, r) : 0.5; },
  gain: () => `The odds shown are that the cargo comes home with you. With your own eye on it, it is ${pct(TRIP.odds)} likelier to come home than a cargo you only finance, and worth ${pct(TRIP.gain)} more (no partner's share). On the way you choose: a cargo you were not sent for, your partner's son to take home as an apprentice, and the customs, paid or cheated. Your partner joins the people your house knows abroad, and writes afterwards. One journey a year at most.`,
  arg: { kind: 'route', label: 'Which road?', options: (s) => roadChoices(s) },
  run: (s, arg) => setOut(s, arg),
});

// —— the scenes ——
const EV: Record<string, EventDef> = {
  merc_merx: {
    id: 'merc_merx', image: '🏺', title: (_s, c) => wordsOf(c).market,
    valid: (s, c) => live(s, c),
    text: (s, c) => {
      const r = roadOf(c);
      const w = wordsOf(c);
      const open = Number(c.again) === 1 ? at(w.again, c.v)(pShort(c), agoWord(Number(c.ago) || 12)) : w.arrive(s, pShort(c), r?.trade ?? 'a merchant');
      const ex = r?.extras[Number(c.x) || 0];
      return `${open}\n\n${pShort(c)} has something else for you that nobody in Rome sent you for: ${ex?.what ?? 'a cargo of his own'}. It would cost ${den(Number(c.cost) || 5000)} of your own money; at home it should fetch about ${den(Number(c.back) || 10_000)}, if it comes through (${Number(c.odds) || 75}%).`;
    },
    options: [
      { label: 'Buy it with your own money.',
        hint: (_s, c) => `−${den(Number(c.cost) || 5000)}; ${Number(c.odds) || 75}% it comes home with you and sells for ~${den(Number(c.back) || 10_000)}`,
        blocked: (s, c) => (s.player.money < (Number(c.cost) || 5000) ? `You have only ${den(Math.max(0, Math.round(s.player.money)))}, and it costs ${den(Number(c.cost) || 5000)}.` : null),
        effect: (s, c) => {
          const cost = Number(c.cost) || 5000;
          const r = roadOf(c);
          s.flags['merc:xCost'] = cost;
          s.flags['merc:xBack'] = Number(c.back) || cost * 2;
          s.flags['merc:xOdds'] = Number(c.odds) || 75;
          s.sflags['merc:xWhat'] = r?.extras[Number(c.x) || 0]?.short ?? 'goods';
          return fx.join(`You buy it, and ${pShort(c)} has it packed with your own cargo.`, fx.money(s, -cost), `If it comes home with you (${Number(c.odds) || 75}%), it should fetch about ${den(Number(c.back) || cost * 2)}`);
        } },
      { label: 'Keep to the cargo you came for.',
        hint: (s, c) => { const x = cargo(s, c); return `Nothing spent (0 denarii): only your own cargo comes home with you (${pct(x?.odds ?? 0.6)})`; },
        effect: (_s, c) => `You thank ${pShort(c)} and keep to your own cargo. He shrugs: somebody else will buy it before the week is out.` },
    ],
  },
  merc_filius: {
    id: 'merc_filius', image: '👦', title: (_s, c) => `${pShort(c)}'s Son`,
    valid: (s, c) => live(s, c),
    text: (_s, c) => `${pShort(c)} has a favour to ask before you go. ${wordsOf(c).son(shortPartner(String(c.son || 'the boy')))} His father wants him to learn the trade at the Roman end, in your counting-house in Rome: how a Roman house keeps its books, buys its ships and pays its debts. The boy would come home with you and stay ${NUMS[TRIP.sonYears]} years.`,
    options: [
      { labelFn: (_s, c) => `Take ${shortPartner(String(c.son || 'the boy'))} home with you.`, label: 'Take the boy home with you.',
        hint: (_s, c) => `−${den(TRIP.sonKeep)} for his passage and ${NUMS[TRIP.sonYears]} years' keep; ${pShort(c)}'s regard for your house +${TRIP.regardSon}, and your cargoes on this road ${pct(TRIP.sonEdge)} likelier to come home while his father lives`,
        blocked: (s) => (s.player.money < TRIP.sonKeep ? `You need ${den(TRIP.sonKeep)} for his passage and keep.` : null),
        effect: (s, c) => {
          const r = roadOf(c)!;
          const son = String(c.son);
          const father = partnerName(c);
          knowExterus(s, r.people, son, 'boy', { born: s.year - TRIP.sonAge, of: exterKey(r.people, father), at: 'house', note: `came to your counting-house at ${TRIP.sonAge} to learn the trade, the son of ${shortPartner(father)}` });
          const f = knowExterus(s, r.people, father, 'met', { note: `sent his son ${shortPartner(son)} to learn the trade in your house` });
          const d = moveRegard(s, f, TRIP.regardSon);
          s.sflags[`merc:${r.id}:son`] = son;
          s.flags[`merc:${r.id}:sonHome`] = now(s) + 12 * TRIP.sonYears;
          return fx.join(`${shortPartner(son)} comes with you, with a chest of clothes and a list of instructions from his father as long as your arm.`, fx.money(s, -TRIP.sonKeep), `${regardMoved(s, shortPartner(father), f, d)}; your cargoes on this road +${Math.round(TRIP.sonEdge * 100)}% to come home while he lives`);
        } },
      { labelFn: (_s, c) => `Tell ${pShort(c)} your house has no room for a boy.`, label: 'Tell him your house has no room for a boy.',
        hint: (_s, c) => `Nothing spent (0 denarii); ${pShort(c)}'s regard for your house −${TRIP.regardRefuse}`,
        effect: (s, c) => {
          const r = roadOf(c)!;
          const f = knowExterus(s, r.people, partnerName(c), 'met');
          const d = moveRegard(s, f, -TRIP.regardRefuse);
          return fx.join(`${pShort(c)} says he understands, and does not mention it again.`, regardMoved(s, pShort(c), f, d));
        } },
    ],
  },
  merc_portorium: {
    id: 'merc_portorium', image: '🧾', title: (_s, c) => wordsOf(c).customsTitle,
    valid: (s, c) => live(s, c),
    text: (s, c) => {
      const r = roadOf(c);
      const w = worth(s, c), share = dutyShare(c);
      return `${at(wordsOf(c).customs, c.v)(s)}\n\nDeclared in full, the cargo owes ${r?.duty.name ?? 'the duty'}: ${pct(share)} of what you carry, about ${den(Math.round(w * share))} of the ${den(w)} it should fetch at home. Some of it could go ${wordsOf(c).hide}, where ${wordsOf(c).collectors} might not look.`;
    },
    options: [
      { labelFn: (_s, c) => `Declare it all and pay ${roadOf(c)?.duty.name ?? 'the duty'}.`, label: 'Declare it all and pay.',
        hint: (s, c) => { const w = worth(s, c), share = dutyShare(c); return `Certain: −${den(Math.round(w * share))} from the cargo, which should fetch ~${den(Math.round(w * (1 - share)))} at home if it comes through (${pct(cargo(s, c)?.odds ?? 0.6)})`; },
        effect: (s, c) => {
          const w = worth(s, c), share = dutyShare(c);
          scale(s, c, 1 - share);
          return `You declare everything, and ${wordsOf(c).collectors} take their ${pct(share)}: about ${den(Math.round(w * share))} of the cargo's worth. What is left should fetch about ${den(Math.round(w * (1 - share)))} at home.`;
        } },
      { labelFn: (_s, c) => `Hide part of the cargo from ${wordsOf(c).collectors}.`, label: 'Hide part of the cargo.',
        hint: (s, c) => { const w = worth(s, c); return `Intrigue check ${pct(cheatOdds(s))}: you keep the ${den(Math.round(w * dutyShare(c)))} the duty would take; if caught, what you hid is forfeit (−${den(Math.round(w * forfeitShare(c)))} from the cargo), Dignitas −${TRIP.caughtDig} and stress +${TRIP.caughtStress}`; },
        effect: (s, c) => {
          const w = worth(s, c);
          if (fx.roll(s, cheatOdds(s))) return `Part of the cargo goes ${wordsOf(c).hide}, and ${wordsOf(c).collectors} count what they are shown. You keep the ${den(Math.round(w * dutyShare(c)))} the duty would have taken: the cargo should fetch about ${den(w)} at home.`;
          scale(s, c, 1 - forfeitShare(c));
          s.flags['merc:caught'] = 1;
          return fx.join(`${cap1(wordsOf(c).collectors)} know every trick, and this one first. What you hid is forfeit, about ${den(Math.round(w * forfeitShare(c)))} of the cargo's worth, and the story goes ahead of you`, fx.dignitas(s, -TRIP.caughtDig), fx.stress(s, TRIP.caughtStress));
        } },
    ],
  },
  merc_bellum: {
    id: 'merc_bellum', image: '⚔', title: () => 'War on the Road',
    valid: (s, c) => live(s, c),
    text: (_s, c) => `${String(c.why || 'A war has shut the road.')} ${wordsOf(c).stopped} ${Number(c.met) === 1 ? `${pShort(c)} says` : 'The men who know the road say'} no man with any sense would try it, and you are still far from home with your cargo.`,
    options: [
      { label: 'Wait where you are until the road opens.',
        hint: (s, c) => { const p = cargo(s, c)?.odds ?? 0.6; return `Home ${TRIP.waitMonths} months later; the cargo ${pct(p)} → ${pct(Math.max(0.1, p - TRIP.waitOdds))} likely to come home (some of it spoils)`; },
        effect: (s, c) => {
          const x = cargo(s, c);
          if (x) x.odds = Math.max(0.1, Math.round((x.odds - TRIP.waitOdds) * 100) / 100);
          delay(s, TRIP.waitMonths);
          return `You wait ${Number(c.met) === 1 ? `with ${pShort(c)}` : 'where you are'}, and the months go by. You will be home ${NUMS[TRIP.waitMonths]} months later than you meant${x ? `, and the cargo is now ${pct(x.odds)} likely to come home` : ''}.`;
        } },
      { label: 'Sell what you have where you are, and come home at once.',
        hint: (s, c) => { const p = cargo(s, c)?.odds ?? 0.6; return `The cargo is worth ${pct(1 - TRIP.sellMult)} less (~${den(Math.round(worth(s, c) * TRIP.sellMult))}), but ${pct(p)} → ${pct(Math.min(0.95, p + TRIP.sellOdds))} likely to come home, in ${TRIP.sellMonths} months`; },
        effect: (s, c) => {
          const x = cargo(s, c);
          scale(s, c, TRIP.sellMult);
          if (x) x.odds = Math.min(0.95, Math.round((x.odds + TRIP.sellOdds) * 100) / 100);
          const left = now(s) - (s.flags['merc:from'] ?? now(s)) + TRIP.sellMonths;
          s.flags['merc:months'] = Math.min(s.flags['merc:months'] ?? left, left);
          s.flags['merc:stage'] = Math.max(s.flags['merc:stage'] ?? 0, 2);
          if (x) x.due = (s.flags['merc:from'] ?? now(s)) + (s.flags['merc:months'] ?? left);
          return `${helper(c)} finds you buyers, at a war's prices. You start for home within the month: the cargo should fetch about ${den(worth(s, c))}${x ? `, and it is ${pct(x.odds)} likely to come home` : ''}.`;
        } },
      { label: 'Go round by another way, and pay for guides.',
        hint: (s, c) => { const p = cargo(s, c)?.odds ?? 0.6; return `−${den(round100((cargo(s, c)?.stake ?? 20_000) * TRIP.roundCost))}; the cargo ${pct(p)} → ${pct(Math.max(0.1, p - TRIP.roundOdds))} likely to come home; home ${TRIP.roundMonths} months later`; },
        blocked: (s, c) => { const cost = round100((cargo(s, c)?.stake ?? 20_000) * TRIP.roundCost); return s.player.money < cost ? `You need ${den(cost)} for guides and bribes.` : null; },
        effect: (s, c) => {
          const x = cargo(s, c);
          const cost = round100((x?.stake ?? 20_000) * TRIP.roundCost);
          if (x) x.odds = Math.max(0.1, Math.round((x.odds - TRIP.roundOdds) * 100) / 100);
          delay(s, TRIP.roundMonths);
          return fx.join(`${helper(c)} finds you guides who know another way, for a price, and you go round the war`, fx.money(s, -cost), `home ${NUMS[TRIP.roundMonths]} months later${x ? `; the cargo is now ${pct(x.odds)} likely to come home` : ''}`);
        } },
    ],
  },
  merc_epistula: {
    id: 'merc_epistula', image: '✉', title: (_s, c) => `A Letter from ${pShort(c)}`,
    valid: (s, c) => { const r = roadOf(c); const x = r ? exterus(s, r.people, partnerName(c)) : undefined; return !!player(s)?.alive && !!x && x.at !== 'dead' && x.at !== 'gone'; },
    text: (s, c) => {
      const r = roadOf(c);
      const w = wordsOf(c);
      const son = r ? s.sflags[`merc:${r.id}:son`] : undefined;
      const sonRec = r && son ? exterus(s, r.people, son) : undefined;
      const on = NUMS[Number(c.on) || 3] ?? 'three', from = r?.market ?? 'his market';
      const parts = [at([
        `A letter has come from ${pShort(c)} at ${from}, ${w.post}, ${on} months on the way.`,
        `News from ${from}: a letter from ${pShort(c)}, which came ${w.post}, ${on} months on the way.`,
        `A traveller brings you a letter from ${pShort(c)} at ${from}; it came ${w.post}, ${on} months on the way.`,
      ], c.v)];
      if (sonRec?.at === 'house') parts.push(`"Tell my son ${shortPartner(son!)} that his mother sends her love, and that he is to mind your steward," he writes.`);
      else if (sonRec) parts.push(`"My son is home, and talks of nothing but Rome," he writes.`);
      parts.push(Number(c.ok) === 1 ? 'He has heard that your cargo came home and sold well, and he is glad of it.' : 'He has heard that your cargo was lost, and he grieves for it as if it had been his own.');
      if (Number(c.caught) === 1) parts.push(`He adds that ${w.collectors} still tell the story of the Roman who tried to cheat them.`);
      const shut = r ? roadClosed(s, r) : null;
      parts.push(shut ? `He cannot send you anything now: ${shut.charAt(0).toLowerCase()}${shut.slice(1)}` : `${w.offer} If you send the silver, he will send it on your account with his own people.`);
      return parts.join(' ');
    },
    options: [
      { label: 'Send the silver for his cargo.',
        hint: (s, c) => { const o = offerOf(s, c); return `−${den(o.stake)}; ${pct(o.odds)} it comes home in about ${o.months} months, worth ~${den(o.back)}; his regard for your house +${TRIP.tradeRegard}`; },
        blocked: (s, c) => {
          const r = roadOf(c);
          if (!r) return 'He has nothing to send.';
          const shut = roadClosed(s, r);
          if (shut) return shut;
          if ((s.player.ventures?.length ?? 0) >= MAX_VENTURES) return `You already have ${MAX_VENTURES} ventures out.`;
          const o = offerOf(s, c);
          return s.player.money < o.stake ? `You need ${den(o.stake)}.` : null;
        },
        effect: (s, c) => {
          const r = roadOf(c)!;
          const o = offerOf(s, c);
          (s.player.ventures ??= []).push({ kind: r.venture, stake: o.stake, due: now(s) + o.months, odds: o.odds, partner: pShort(c) });
          const f = knowExterus(s, r.people, partnerName(c), 'met', { note: 'shipped a cargo on your account' });
          const d = moveRegard(s, f, TRIP.tradeRegard);
          return fx.join(`You send the silver by the next courier, and ${pShort(c)} writes that the cargo is on its way.`, fx.money(s, -o.stake), `It is ${pct(o.odds)} likely to come home in about ${o.months} months, worth ~${den(o.back)}`, regardMoved(s, pShort(c), f, d));
        } },
      { labelFn: (_s, c) => `Send ${pShort(c)} your thanks and ${wordsOf(c).gift}.`, label: 'Send him your thanks and a gift.',
        hint: (_s, c) => `−${den(TRIP.gift)}; ${pShort(c)}'s regard for your house +${TRIP.giftRegard}`,
        blocked: (s) => (s.player.money < TRIP.gift ? `You need ${den(TRIP.gift)}.` : null),
        effect: (s, c) => {
          const r = roadOf(c)!;
          const f = knowExterus(s, r.people, partnerName(c), 'met');
          const d = moveRegard(s, f, TRIP.giftRegard);
          return fx.join(`The gift goes back ${wordsOf(c).post}.`, fx.money(s, -TRIP.gift), regardMoved(s, pShort(c), f, d));
        } },
      { label: 'Answer him with your thanks, and no more.',
        hint: (_s, c) => `Free (0 denarii); ${pShort(c)}'s regard for your house +${TRIP.thanksRegard}`,
        effect: (s, c) => {
          const r = roadOf(c)!;
          const f = knowExterus(s, r.people, partnerName(c), 'met');
          const d = moveRegard(s, f, TRIP.thanksRegard);
          return fx.join('You write back with the prices at Rome and your thanks.', regardMoved(s, pShort(c), f, d));
        } },
    ],
  },
};
Object.assign(EVENTS, EV);

/** The cargo the partner offers in his letter: half the venture's stake, its odds with his eye on it (and his son's
 *  if the son was taken), the venture's months, and its worth at today's prices. */
function offerOf(s: GameState, c: Ctx): { stake: number; odds: number; months: number; back: number } {
  const r = roadOf(c) ?? MERCHANT_ROADS.euxine;
  const v = VENTURES[r.venture];
  const stake = round100(v.stake * TRIP.letterStake);
  return { stake, odds: clamp(ventureOdds(s, r.venture) + TRIP.letterEdge + sonEdge(s, r), 0.1, 0.95), months: v.months, back: ventureReturn(s, r.venture, stake) };
}

/** Months more on the road: the journey and the cargo's due month both move. */
function delay(s: GameState, months: number): void {
  s.flags['merc:months'] = (s.flags['merc:months'] ?? 0) + months;
  const x = tripVenture(s);
  if (x) x.due = (s.flags['merc:from'] ?? now(s)) + s.flags['merc:months'];
}

// —— the month ——
/** When each of the journey's scenes comes, in months from setting out: the market, the son, the customs. */
function stageAt(r: MerchantRoad, total: number): [number, number, number] {
  const a = Math.max(1, Math.round(r.months * 0.3));
  const b = Math.max(a + 1, Math.round(r.months * 0.55));
  return [a, b, Math.max(b + 1, total - 1)];
}

function clearTrip(s: GameState): void {
  for (const k of ['merc:id', 'merc:from', 'merc:months', 'merc:stage', 'merc:war', 'merc:xCost', 'merc:xBack', 'merc:xOdds', 'merc:caught', 'merc:winter']) delete s.flags[k];
  for (const k of ['merc:road', 'merc:who', 'merc:partner', 'merc:xWhat']) delete s.sflags[k];
}

/** The journey ends without him (he died abroad, or exile or Rome's service took him): his cargo comes home as any
 *  venture does, when it is due; a living man is told where he left it. */
function abandon(s: GameState, why?: 'exile' | 'service'): void {
  const r = MERCHANT_ROADS[s.sflags['merc:road'] ?? ''];
  const partner = s.sflags['merc:partner'];
  const x = s.player.ventures?.find((y) => y.moment === TRIP_MOMENT);
  for (const y of s.player.ventures ?? []) if (y.moment === TRIP_MOMENT) y.moment = 1;
  clearTrip(s);
  if (!why || !r) return;
  const where = /^the /.test(r.market) ? `on ${r.market}` : `at ${r.market}`;
  const m = x ? Math.max(1, x.due - now(s)) : 0;
  const first = why === 'exile' ? 'The sentence of exile reaches you on the road' : 'Rome\'s service calls you away from the road';
  log(s, `${first}: you leave your cargo ${partner ? `with ${shortPartner(partner)} ` : ''}${where}, and it will come home as any venture does${x ? `, ${pct(x.odds)} likely, in about ${m} month${m === 1 ? '' : 's'}` : ''}.`, 'info');
}

function queueStage(s: GameState, r: MerchantRoad, stage: number): void {
  const id = s.flags['merc:id']!;
  const partner = s.sflags['merc:partner'] ?? r.partners[0];
  if (stage === 0) {
    // the market: he meets his partner (the house's list of people abroad) and is offered a cargo he was not sent for
    const again = s.sflags[`merc:${r.id}:met`] === partner && !!exterus(s, r.people, partner);
    const lastAt = s.flags[`merc:${r.id}:at`];
    const f = knowExterus(s, r.people, partner, 'met', { note: again ? `traded with you again at ${r.market}` : `traded with you at ${r.market}` });
    moveRegard(s, f, again ? Math.round(TRIP.regardMet / 2) : TRIP.regardMet);
    const xi = randInt(s, 0, r.extras.length - 1);
    const ex = r.extras[xi];
    const cost = round100(VENTURES[r.venture].stake * ex.cost);
    const v = again ? freshVariant(s, `merc:${r.id}:vA`, (WORDS[r.id] ?? WORDS.euxine).again.length) : 0;
    s.pending.push({ eventId: 'merc_merx', ctx: { t: id, road: r.id, p: partner, again: again ? 1 : 0, ago: lastAt !== undefined ? now(s) - lastAt : 12, x: xi, cost, back: round100(cost * ex.mult), odds: Math.round(ex.odds * 100), v } });
  } else if (stage === 1) {
    // his son, once of each partner
    const i = Math.max(0, r.partners.indexOf(partner));
    const son = r.sons[i] ?? r.sons[0];
    if (s.sflags[`merc:${r.id}:asked`] === partner || exterus(s, r.people, son)) return;
    s.sflags[`merc:${r.id}:asked`] = partner;
    s.pending.push({ eventId: 'merc_filius', ctx: { t: id, road: r.id, p: partner, son } });
  } else {
    // the full scene the first time the road's customs are met, then one of the others, never the same twice running
    const v = (s.flags[`merc:${r.id}:n`] ?? 0) === 0 ? 0 : 1 + freshVariant(s, `merc:${r.id}:vC`, (WORDS[r.id] ?? WORDS.euxine).customs.length - 1, 1);
    s.pending.push({ eventId: 'merc_portorium', ctx: { t: id, road: r.id, p: partner, v } });
  }
}

function comeHome(s: GameState, r: MerchantRoad): void {
  const x = tripVenture(s);
  const v = VENTURES[r.venture];
  const pc = player(s);
  const months = now(s) - (s.flags['merc:from'] ?? now(s));
  const partner = s.sflags['merc:partner'] ?? r.partners[0];
  const where = r.market === 'the shore of the Aestii' ? 'the amber shore' : r.market;
  const parts: string[] = [`You are home from ${where} after ${months} months.`];
  let ok = 0;
  if (x) {
    s.player.ventures = (s.player.ventures ?? []).filter((y) => y !== x);
    if (rand(s) < x.odds) {
      const back = ventureReturn(s, x.kind, x.stake, x.mult);
      s.player.money += back;
      ok = 1;
      parts.push(`${v.name}: the cargo sells for +${den(back)} (you staked ${den(x.stake)}).`);
    } else {
      const salvage = Math.round(x.stake * 0.3 * rand(s));
      s.player.money += salvage;
      parts.push(`${v.name}: the cargo is lost: ${pick(s, (WORDS[r.id] ?? WORDS.euxine).lost)}. ${salvage ? `You save ${den(salvage)} of the ${den(x.stake)} staked.` : `The whole ${den(x.stake)} is gone.`}`);
    }
  }
  const xBack = s.flags['merc:xBack'];
  if (xBack !== undefined) {
    const what = s.sflags['merc:xWhat'] ?? 'goods';
    if (rand(s) * 100 < (s.flags['merc:xOdds'] ?? 75)) {
      s.player.money += Math.round(xBack);
      parts.push(`You sell the cargo you were not sent for, the ${what}: +${den(Math.round(xBack))} (bought for ${den(s.flags['merc:xCost'] ?? 0)}).`);
    } else parts.push(`The cargo you were not sent for, the ${what}, did not survive the road: you lose the ${den(s.flags['merc:xCost'] ?? 0)} you paid.`);
  }
  const caught = s.flags['merc:caught'] ? 1 : 0;
  if (!pc.exiled && !postedAway(s)) s.player.inRome = true;
  log(s, parts.join(' '), ok ? 'good' : 'bad');
  s.flags['merc:last'] = now(s);
  s.sflags['merc:lastBy'] = s.playerId;
  s.flags[`merc:${r.id}:n`] = (s.flags[`merc:${r.id}:n`] ?? 0) + 1;
  s.flags[`merc:${r.id}:at`] = now(s);
  s.sflags[`merc:${r.id}:met`] = partner;
  clearTrip(s);
  // his partner writes some months after (unless a letter of his is already on its way)
  if (s.flags['merc:letterAt'] === undefined) {
    s.flags['merc:letterAt'] = now(s) + randInt(s, TRIP.letterMin, TRIP.letterMax);
    s.flags['merc:letterOk'] = ok;
    s.flags['merc:letterCaught'] = caught;
    s.sflags['merc:letterRoad'] = r.id;
    s.sflags['merc:letterP'] = partner;
    s.sflags['merc:letterBy'] = s.playerId;
  }
}

/** The partners' sons go home when their years in your house are up. */
function sonsHome(s: GameState): void {
  for (const r of Object.values(MERCHANT_ROADS)) {
    const at = s.flags[`merc:${r.id}:sonHome`];
    if (at === undefined || now(s) < at) continue;
    delete s.flags[`merc:${r.id}:sonHome`];
    const son = s.sflags[`merc:${r.id}:son`];
    const x = son ? exterus(s, r.people, son) : undefined;
    if (!son || !x || x.at !== 'house') continue;
    knowExterus(s, r.people, son, 'boy', { at: 'home', note: 'went home from your counting-house a merchant' });
    const f = x.of ? s.exteri?.[x.of] : undefined;
    if (f && f.at !== 'dead') noteExterus(s, f, `had his son ${shortPartner(son)} back from your house, a merchant`);
    log(s, `${shortPartner(son)}, the son of ${f ? shortPartner(f.name) : 'your partner abroad'}, goes home to ${r.market === 'the shore of the Aestii' ? 'the amber shore' : r.market} after ${NUMS[TRIP.sonYears]} years in your counting-house, a merchant, with your letters for his father.`, 'world');
  }
}

/** The partner's letter, when it is due. */
function letterDue(s: GameState): void {
  const at = s.flags['merc:letterAt'];
  if (at === undefined || now(s) < at || s.pending.some((e) => e.eventId === 'merc_epistula')) return;
  const road = s.sflags['merc:letterRoad'] ?? '';
  const p = s.sflags['merc:letterP'] ?? '';
  const by = s.sflags['merc:letterBy'];
  const ok = s.flags['merc:letterOk'] ?? 0, caught = s.flags['merc:letterCaught'] ?? 0;
  for (const k of ['merc:letterAt', 'merc:letterOk', 'merc:letterCaught']) delete s.flags[k];
  for (const k of ['merc:letterRoad', 'merc:letterP', 'merc:letterBy']) delete s.sflags[k];
  // to the man who traded with him: an heir is not written to about his father's cargo
  if (!MERCHANT_ROADS[road] || !p || by !== s.playerId) return;
  s.pending.push({ eventId: 'merc_epistula', ctx: { road, p, on: randInt(s, 2, 5), ok, caught, v: freshVariant(s, 'merc:vL', 3) } });
}

/** The merchant's month (engine/turn.ts): his sons go home, his partners write, and while he is away his journey goes
 *  on: the war that shuts the road, the market, the son, the customs, and the homecoming. */
export function mercatorMonthly(s: GameState): void {
  sonsHome(s);
  letterDue(s);
  if (s.flags['merc:from'] === undefined) return;
  const r = MERCHANT_ROADS[s.sflags['merc:road'] ?? ''];
  const pc = player(s);
  if (!r || s.sflags['merc:who'] !== s.playerId || !pc?.alive) { abandon(s); return; }
  if (pc.exiled || postedAway(s) || s.player.post) { abandon(s, pc.exiled ? 'exile' : 'service'); return; }
  s.player.inRome = false;
  if (s.pending.some((e) => e.eventId.startsWith('merc_'))) return;
  const n = now(s) - s.flags['merc:from']!;
  const total = s.flags['merc:months'] ?? r.months;
  // a war on the road, once a journey
  if (!s.flags['merc:war'] && n < total) {
    const why = roadClosed(s, r);
    if (why) {
      s.flags['merc:war'] = 1;
      s.pending.push({ eventId: 'merc_bellum', ctx: { t: s.flags['merc:id'] ?? 0, road: r.id, p: s.sflags['merc:partner'] ?? r.partners[0], why, met: (s.flags['merc:stage'] ?? 0) >= 1 ? 1 : 0 } });
      return;
    }
  }
  const stage = s.flags['merc:stage'] ?? 0;
  if (stage < 3) {
    if (n >= stageAt(r, total)[stage]) { s.flags['merc:stage'] = stage + 1; queueStage(s, r, stage); }
    return;
  }
  if (n < total) return;
  // no ship sails in winter: he waits in port for the spring
  if (r.sea && SAILING_CLOSED.has(s.month)) {
    if (!s.flags['merc:winter']) { s.flags['merc:winter'] = 1; log(s, `The sea is closed for the winter: you wait at ${r.port} with your cargo until the ships sail in April.`, 'info'); }
    return;
  }
  comeHome(s, r);
}

/** For the tests: the scenes' numbers. */
export const MERC = { stageAt, offerOf, worth, roadBar, goBar, roadChoices, WORDS };
