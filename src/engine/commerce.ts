// Trade, professions and markets: callings practised month by month, ventures financed and waited on,
// the prices of grain, wine and oil, and improvements to property. Data in data/trades.ts.
import { exileBar } from './exsiliumState';
import { lineOf } from './casusState';
import { estateBonus, juristMin, studied } from './education';
import { sideEdge, sidePay } from './parergonState';
import { firmBuild, firmTrade } from './societasState';
import { kinOf, leaveCalling, missingFor, progress, schooling, stepPay, stepMonth } from './professioState';
import type { GameState, Property } from './types';
import { tradeLost } from './galliae';
import { CALLINGS, CALLING_XP, VENTURES, MARKET_NAMES, type Commodity } from '../data/trades';
import { PROPERTY_TYPES } from '../data/world';
import { chance, clamp, gauss, pick, rand } from './rng';
import { aOrAn, fmtMoney, lawEnacted, log, player, rankOf, stat, isPrinceps } from './util';
import * as fx from './effects';
import { isWard } from './childState';
import { POWER_DEFS, powerExists } from '../data/powers';
import { atWarWithRome, attitudeWord, foreignView } from './foreignState';
import { PIRATE_ODDS, PIRATE_WATERS, TRADE_ROADS, roadOfVenture } from '../data/tradeRoads';
import { tollsOn } from './portoria';
import { ventureEdge, ventureEdgeNote } from './institorState';
import { isTripVenture, onTrip } from './mercatorState';
import { sceneNums } from './sceneRules';


const absMonth = (s: GameState): number => s.year * 12 + s.month;

// ————— markets —————
export const COMMODITIES: Commodity[] = ['grain', 'wine', 'oil'];
export const price = (s: GameState, c: Commodity): number => s.flags[`mkt_${c}`] ?? 100;

/** News that has its season: a frost in August killed the young olives (R836). Every list keeps one line that can come in any month. */
const SEASON: [RegExp, number[]][] = [[/^A hard frost/, [11, 0, 1, 2]], [/^Hail flattens/, [4, 5, 6, 7]], [/^Every grove/, [9, 10, 11]], [/harvest is the best/, [5, 6, 7, 8]]];
const inSeason = (s: GameState, l: string[]): string[] => l.filter((t) => { const m = SEASON.find(([re]) => re.test(t)); return !m || m[1].includes(s.month); });

const SHOCKS: Record<Commodity, { up: string[]; down: string[] }> = {
  grain: { up: ['The Sicilian grain fleet is late, and the bakers are hoarding', 'Locusts in Africa: the grain ships come back half empty'], down: ['A glut of Egyptian wheat comes up the Tiber', 'The Sicilian harvest is the best in memory, and it all comes to Rome'] },
  wine: { up: ['Hail flattens the Campanian vines', 'Blight in the Falernian vineyards: the good wine is scarce'], down: ['A wine glut: every cellar in Campania is full', 'The Gallic chiefs stop buying Italian wine this year'] },
  oil: { up: ['A hard frost kills the young olives across Sabine country', 'The oil fleet is lost in a storm'], down: ['A glut of oil at Ostia', 'Every grove in Italy bears at once, and oil is cheap'] },
};

/** The harvest for the year to come, rolled each July: good, poor or ordinary. Moves the grain price for a year. */
export const harvestShift = (s: GameState): number => (s.flags.harvestUntil !== undefined && absMonth(s) < s.flags.harvestUntil ? s.flags.harvest ?? 0 : 0);
const shockShift = (s: GameState, c: Commodity): number => (absMonth(s) < (s.flags[`shockUntil_${c}`] ?? -Infinity) ? s.flags[`shock_${c}`] ?? 0 : 0);
/** What armies at war eat and burn: grain dear, and oil. */
const warShift = (s: GameState, c: Commodity): number => {
  const n = Math.min(3, s.world.wars.length);
  return c === 'grain' ? n * 6 : c === 'oil' ? n * 3 : 0;
};

/** Why prices stand where they do, for the market panel. */
export function marketCauses(s: GameState): string[] {
  const out: string[] = [];
  if (s.world.grain < 40) out.push('the grain supply is short');
  const h = harvestShift(s);
  if (h > 0) out.push('last summer\'s harvest was poor'); else if (h < 0) out.push('last summer\'s harvest was good');
  if (s.world.wars.length) out.push(`${s.world.wars.length === 1 ? 'a war' : `${s.world.wars.length} wars`} to feed`);
  for (const c of COMMODITIES) { const k = shockShift(s, c); if (k) out.push(`${MARKET_NAMES[c].toLowerCase()} ${k > 0 ? 'scarce' : 'in glut'}`); }
  return out;
}

/** Prices wander, revert to a target, and answer to the harvest, the grain supply, wars and sudden gluts or shortages. */
export function marketMonthly(s: GameState, lines: string[] = []): void {
  if (s.month === 6) {
    const r = rand(s);
    const h = r < 0.2 ? 25 : r < 0.45 ? -18 : 0;
    s.flags.harvest = h;
    s.flags.harvestUntil = absMonth(s) + 12;
    if (h) lines.push(h > 0 ? 'Market: the harvest is poor across Italy. Grain will be dear for a year: good for your fields, bad for a bakery.' : 'Market: there is corn enough and more. Grain will be cheap for a year.');
  }
  for (const c of COMMODITIES) {
    if (absMonth(s) >= (s.flags[`shockUntil_${c}`] ?? -Infinity) && chance(s, 0.015)) {
      const up = chance(s, 0.5);
      s.flags[`shock_${c}`] = up ? 30 : -25;
      s.flags[`shockUntil_${c}`] = absMonth(s) + 6;
      lines.push(`Market: ${pick(s, inSeason(s, SHOCKS[c][up ? 'up' : 'down']))}. ${MARKET_NAMES[c]} will be ${up ? 'dear' : 'cheap'} for some months.`);
    }
    let target = 100 + shockShift(s, c) + warShift(s, c);
    if (c === 'grain') target += (50 - s.world.grain) * 0.8 + harvestShift(s) + (s.month >= 3 && s.month <= 5 ? 10 : s.month >= 6 && s.month <= 8 ? -10 : 0);
    if (c === 'wine' && s.month === 9) target -= 15; // the vintage
    if (c === 'oil' && (s.month === 11 || s.month === 0)) target -= 10; // the olive harvest
    const v = price(s, c);
    s.flags[`mkt_${c}`] = Math.round(clamp(v + (target - v) * 0.15 + gauss(s) * 4, 50, 200));
  }
  if (price(s, 'grain') >= 140 && famineEligible(s)) s.pending.push({ eventId: 'grain_famine', ctx: {} });
}

/** Grain to sell in a famine: what your grain lands and warehouses bring in a month. */
export function grainStock(s: GameState): number {
  let n = 0;
  for (const pr of s.player.properties) {
    if (commodityOf(pr) === 'grain' && !PROPERTY_TYPES[pr.type].inverse) n += PROPERTY_TYPES[pr.type].income * (pr.condition / 100) * (1 + (pr.level ?? 0) / 3);
    if (pr.type === 'horrea') n += 400;
  }
  return Math.round(n);
}
function famineEligible(s: GameState): boolean {
  if (grainStock(s) < 150 || !s.player.inRome || player(s).exiled) return false;
  if (s.flags.famineAt !== undefined && absMonth(s) - s.flags.famineAt < 36) return false;
  if (s.pending.some((e) => e.eventId === 'grain_famine')) return false;
  s.flags.famineAt = absMonth(s);
  return true;
}

export function marketLine(s: GameState): string {
  return COMMODITIES.map((c) => `${MARKET_NAMES[c]} ${price(s, c)}`).join(' · ');
}

// ————— property —————
export const MAX_LEVEL = 2;
export const improveCost = (pr: Property): number => Math.round(PROPERTY_TYPES[pr.type].cost * 0.4 * ((pr.level ?? 0) + 1));

// ————— running an estate: crops, labour, guards —————
export type Crop = 'grain' | 'wine' | 'oil' | 'pasture';
/** What a farm or estate can be turned over to: income ×, variance ×, and months to come in. */
export const CROPS: Record<Crop, { name: string; mult: number; variance: number; months: number; desc: string }> = {
  grain: { name: 'grain', mult: 1, variance: 1, months: 6, desc: 'Wheat and barley: follows the grain price, which a famine or a war drives up.' },
  wine: { name: 'vines', mult: 1.25, variance: 1.6, months: 18, desc: 'Vines pay best and swing hardest; the vintage floods the market each autumn.' },
  oil: { name: 'olives', mult: 1.1, variance: 0.9, months: 24, desc: 'Olives are slow to come in and steady once they do.' },
  pasture: { name: 'sheep and cattle', mult: 0.85, variance: 0.5, months: 4, desc: 'Flocks on the hills: less money, no market to fear, few hands needed.' },
};
/** Only these can change what they grow: groves and vineyards are what they are. */
export const canReplant = (pr: Property): boolean => pr.type === 'farm' || pr.type === 'latifundium';
export const cropOf = (pr: Property): Crop | undefined => pr.crop ?? (canReplant(pr) ? 'grain' : undefined);
export function commodityOf(pr: Property): Commodity | undefined {
  const c = pr.crop;
  if (c === 'pasture') return undefined;
  return c ?? PROPERTY_TYPES[pr.type].commodity;
}
/** Who works it: an estate defaults to slaves, a farm to tenants. */
export const labourOf = (pr: Property): 'slaves' | 'tenants' | undefined => (PROPERTY_TYPES[pr.type].rural ? pr.labour ?? (pr.type === 'latifundium' ? 'slaves' : 'tenants') : undefined);
export const LABOUR = {
  slaves: { income: 1.15, upkeep: 1.3, variance: 1, risk: 1.6, desc: 'Slaves in chain-gangs earn more and cost their keep; they run off, and they rise.' },
  tenants: { income: 0.9, upkeep: 1, variance: 0.6, risk: 0.7, desc: 'Free tenants (coloni) pay a rent: less, but steady, and they do not run.' },
} as const;
/** A fire watch, a sea-wall, armed guards: a monthly cost against the property's disaster. */
export const guardCost = (pr: Property): number => Math.max(15, Math.round(PROPERTY_TYPES[pr.type].cost * 0.0015));
export const GUARD_NAMES: Record<string, string> = {
  insula: 'a fire watch with buckets and hooks', bakery: 'a night watchman for the ovens', workshop: 'a night watchman for the kilns', baths: 'a skilled furnace-man',
  ship: 'marines on board, and a better pilot', horrea: 'a flood wall along the wharf', vineyard: 'sulphur and smoke-fires against blight', olive: 'straw and braziers against the frost',
  farm: 'a cistern against drought', ludus: 'iron bars and more guards', latifundium: 'armed overseers on horseback', mine: 'timber props in every gallery',
  brickworks: 'a kiln-master who knows his trade', villa: 'a breakwater below the terrace', domus: 'a private fire brigade',
};

/** A month's chance of disaster: rarer than it was, and much rarer for a guarded property. */
export function propertyRisk(pr: Property): number {
  const t = PROPERTY_TYPES[pr.type];
  const l = labourOf(pr);
  return t.risk * 0.6 * (pr.guarded ? 0.35 : 1) * (l ? LABOUR[l].risk : 1);
}
export function propertyVariance(pr: Property): number {
  const t = PROPERTY_TYPES[pr.type];
  const c = canReplant(pr) ? cropOf(pr) : undefined;
  const l = labourOf(pr);
  return t.variance * (c ? CROPS[c].variance : 1) * (l ? LABOUR[l].variance : 1);
}
export function propertyUpkeep(pr: Property): number {
  const t = PROPERTY_TYPES[pr.type];
  const l = labourOf(pr);
  return Math.round(t.upkeep * (l ? LABOUR[l].upkeep : 1) + (pr.guarded ? guardCost(pr) : 0));
}

/** What the market, improvements, crop, labour and a gentleman farmer's care do to a property's income. */
export function propertyFactor(s: GameState, pr: Property): number {
  const t = PROPERTY_TYPES[pr.type];
  let f = 1 + (pr.level ?? 0) / 3;
  const com = commodityOf(pr);
  if (com) {
    const p = price(s, com) / 100;
    f *= t.inverse ? clamp(2 - p, 0.5, 1.5) : p;
  }
  if (canReplant(pr)) f *= CROPS[cropOf(pr)!].mult;
  const l = labourOf(pr);
  if (l) f *= LABOUR[l].income;
  if (pr.replantedUntil !== undefined && absMonth(s) < pr.replantedUntil) f *= 0.5;
  const c = s.player.calling;
  if (t.rural && c?.id === 'agricola') f *= 1 + 0.05 * callingRank(c.xp);
  if (t.rural) f *= estateBonus(s);
  return f;
}

export function improveBlocked(s: GameState, pr: Property): string | null {
  const t = PROPERTY_TYPES[pr.type];
  if (isWard(s)) return 'Your guardian manages the estate until you come of age.';
  if (t.income <= 0) return 'It earns nothing to improve.';
  if ((pr.level ?? 0) >= MAX_LEVEL) return 'Already improved as far as it will go.';
  if (s.player.money < improveCost(pr)) return `Costs ${fmtMoney(improveCost(pr))} denarii.`;
  return null;
}

const IMPROVEMENTS: Record<string, [string, string]> = {
  farm: ['new oxen and a press-house', 'drained and marled the lower fields'], bakery: ['a second mill and a bigger oven', 'a shop front on the main street'],
  olive: ['a new oil press', 'young trees between the old'], vineyard: ['better vines from Aminaea', 'new cellars and dolia'],
  insula: ['two more storeys', 'shops on the ground floor'], workshop: ['more freedmen and a kiln', 'a shop in the Argiletum'],
  ship: ['a second ship', 'a bigger hull'], horrea: ['a new wing on the wharf', 'strongrooms for luxuries'], baths: ['a heated pool', 'a garden and a reading room'],
  brickworks: ['new kilns', 'a clay pit of your own'], ludus: ['a trainer from Capua', 'a better class of fighter'], latifundium: ['an aqueduct for the fields', 'another hundred iugera'],
  mine: ['a deeper shaft', 'a new washing floor'],
};

export function improveProperty(s: GameState, id: string): string {
  const pr = s.player.properties.find((p) => p.id === id);
  if (!pr) return 'No such property.';
  const why = improveBlocked(s, pr);
  if (why) return why;
  const t = PROPERTY_TYPES[pr.type];
  const cost = improveCost(pr);
  const what = IMPROVEMENTS[pr.type]?.[pr.level ?? 0] ?? 'improvements';
  pr.level = (pr.level ?? 0) + 1;
  pr.condition = clamp(pr.condition + 15, 0, 100);
  log(s, `You improve your ${t.name.toLowerCase()}: ${what}.`, 'info');
  return `${t.name}: ${what}. ${fx.money(s, -cost)}; its income rises by a third of the base (now ×${(1 + pr.level / 3).toFixed(2)}), condition +15.`;
}

// ————— callings —————
/** A calling's rank as it reads in a sentence: "a careful farmer", "an oracle of the law", "a second Cato", "a builder of
 *  Rome". Only the first letter is lowered (names inside keep their capitals), and a rank with its own article keeps it. */
export function rankPhrase(rank: string): string {
  const r = rank.charAt(0).toLowerCase() + rank.slice(1);
  return /^(a|an|the) /.test(r) ? r : aOrAn(r);
}

export const callingRank = (xp: number): number => CALLING_XP.filter((x) => xp >= x).length - 1;

export function callingBlocked(s: GameState, id: string): string | null {
  const c = CALLINGS[id];
  const pc = player(s);
  if (s.player.calling?.id === id) return 'This is already your calling.';
  if (pc.exiled) return exileBar(s);
  if (isPrinceps(s)) return 'You are Princeps: the world is your calling.';
  if (s.player.soldier) return 'You are serving in the ranks.';
  if (pc.senator && !c.senatorial) return 'Not for a senator.';
  const min = id === 'jurist' ? juristMin(s) : c.minStat;
  if (stat(pc, c.stat) < min) return `Needs ${c.stat} ${min}.`;
  if ((id === 'scriba' || id === 'teacher' || id === 'jurist') && !studied(s, 'letters')) return 'You must be able to read (Letters).';
  if (id === 'teacher' && !studied(s, 'grammar')) return 'You must have studied Grammar.';
  const unlearnt = missingFor(s, id); if (unlearnt) return unlearnt;
  if (c.minRank && rankOf(s, pc) < c.minRank) return 'Needs equestrian rank (a fortune of 100,000 denarii).';
  if (c.capital && s.player.money < c.capital) return `Needs ${fmtMoney(c.capital)} denarii to set up.`;
  if (id === 'agricola' && !s.player.properties.some((p) => PROPERTY_TYPES[p.type].rural)) return 'You need a farm, grove, vineyard or estate.';
  return null;
}

/** Whether the man himself is at work (in Rome, and allowed to be), or a freedman runs it for him. */
export function practising(s: GameState): 'self' | 'agent' | 'idle' {
  const c = s.player.calling && CALLINGS[s.player.calling.id];
  if (!c) return 'idle';
  const away = !s.player.inRome || player(s).exiled || !!s.player.soldier;
  // a merchant away with his own cargo is at his trade, not away from it (engine/mercator.ts, R493)
  if (away) return c.personal ? 'idle' : c.id === 'negotiator' && onTrip(s) ? 'self' : 'agent';
  if (isPrinceps(s)) return c.personal ? 'idle' : 'agent'; // Caesar pleads no cases and keeps no shop
  if (player(s).senator && !c.senatorial) return 'agent';
  return 'self';
}

/** A month's expected pay from your calling. */
export function callingPay(s: GameState): number {
  const cl = s.player.calling;
  if (!cl) return 0;
  const c = CALLINGS[cl.id];
  const mode = practising(s);
  if (mode === 'idle') return 0;
  const base = c.pay[callingRank(cl.xp)] * (0.5 + stat(player(s), c.stat) / 30);
  // what he has studied, and the places that his career has brought him (engine/professioState.ts, R897)
  return Math.round(base * (1 + schooling(s, cl.id)) * (1 + stepPay(s) + sidePay(s, cl.id)) * (mode === 'agent' ? 0.4 : 1) + (mode === 'self' ? stepMonth(s) : 0));
}

export function takeCalling(s: GameState, id: string): string {
  if (id === 'none') {
    const old = s.player.calling;
    if (!old) return 'You have no calling to give up.';
    const c = CALLINGS[old.id];
    delete s.player.calling;
    leaveCalling(s);
    const back = c.capital ? Math.round(c.capital * 0.8) : 0;
    return `You give up your life as ${aOrAn(c.name.toLowerCase())}.${back ? ` You sell the business: ${fx.money(s, back)}.` : ''}`;
  }
  const why = callingBlocked(s, id);
  if (why) return why;
  const c = CALLINGS[id];
  const old = s.player.calling ? CALLINGS[s.player.calling.id] : undefined;
  let text = '';
  if (old?.capital) text += ` You sell your old business: ${fx.money(s, Math.round(old.capital * 0.8))}.`;
  if (c.capital) text += ` Setting up: ${fx.money(s, -c.capital)}.`;
  const kept = old && kinOf(old.id, id) ? Math.floor(s.player.calling!.xp / 2) : 0;
  if (kept) text += ` Half of what you learnt as ${aOrAn(old!.name.toLowerCase())} goes with you: experience ${kept}.`;
  leaveCalling(s);
  s.player.calling = { id, xp: kept, since: s.year };
  log(s, `You take up a new calling: ${c.name.toLowerCase()} (${c.latin}).`, 'info');
  return `You become ${rankPhrase(c.ranks[callingRank(kept)])}: ${c.name}, ${c.latin}.${text} ${callingPay(s) > 0 ? `It pays about ${fmtMoney(callingPay(s))} denarii a month to begin with, more as you rise.` : 'It pays nothing at first: the reward comes as you rise.'}`;
}

/** A month at your calling: experience, pay, and what the trade brings besides. Returns the pay. */
export function callingMonthly(s: GameState, lines: string[]): number {
  const cl = s.player.calling;
  if (!cl) return 0;
  const c = CALLINGS[cl.id];
  const pc = player(s);
  const mode = practising(s);
  const rank = callingRank(cl.xp);
  if (mode === 'self') {
    cl.xp += (1 + stat(pc, c.stat) / 6) * (1 + progress(s, c.id));
    const now = callingRank(cl.xp);
    if (now > rank) {
      log(s, `Your reputation as ${aOrAn(c.name.toLowerCase())} grows: you are now ${rankPhrase(c.ranks[now])} (rank ${now + 1} of 5).`, 'good');
      lines.push(`Calling: you are now ${rankPhrase(c.ranks[now])}.`);
    }
  }
  let pay = callingPay(s) * (1 + (rand(s) * 2 - 1) * c.variance);
  if (mode === 'idle') return 0;
  // what each trade brings besides its pay
  if (c.id === 'advocate' && mode === 'self' && rank >= 2) {
    if (s.month % 6 === 0) s.player.influence += 1;
    if (chance(s, 0.01 * rank)) {
      const legacy = Math.round(c.pay[rank] * (3 + rand(s) * 4));
      pay += legacy;
      lines.push(`A grateful client remembers you in his will: +${fmtMoney(legacy)} denarii.`);
    }
  }
  if (c.id === 'jurist' && mode === 'self' && s.month === 0 && rank >= 2) {
    pc.dignitas += 2 * (rank - 1);
    s.player.clients += rank - 1;
    lines.push(`Your opinions on the law are sought: +${2 * (rank - 1)} dignitas, +${rank - 1} ${rank === 2 ? 'client' : 'clients'}.`);
  }
  if (c.id === 'scriptor' && mode === 'self' && s.month === 0 && rank >= 2) { pc.dignitas += 2 * (rank - 1); lines.push(`Your books are read: +${2 * (rank - 1)} dignitas.`); }
  if (c.id === 'philosophus' && mode === 'self' && rank >= 2) { s.player.stress = Math.max(0, s.player.stress - 2); if (s.month === 0) { pc.dignitas += rank - 1; lines.push(`You are spoken of as a philosopher: +${rank - 1} dignitas.`); } }
  if (c.id === 'scriba' && mode === 'self' && s.month === 0 && rank >= 2) s.player.influence += 1;
  if (c.id === 'argentarius' && chance(s, 0.03)) {
    const loss = Math.round(c.pay[rank] * (1 + rand(s) * 2));
    pay -= loss;
    lines.push(`A borrower cannot repay your bank: −${fmtMoney(loss)} denarii.`);
  }
  if (c.id === 'publicanus' && s.month === 0) s.world.corruption = clamp(s.world.corruption + 0.5, 0, 100);
  return Math.round(pay);
}

/** Work hard at it for a month: an action. */
export function practiseCalling(s: GameState): string {
  const cl = s.player.calling!;
  const c = CALLINGS[cl.id];
  const before = callingRank(cl.xp);
  const gain = (4 + stat(player(s), c.stat) / 3) * (1 + progress(s, c.id));
  cl.xp += gain;
  const after = callingRank(cl.xp);
  const extra = Math.round(Math.max(callingPay(s), c.pay[0] === 0 ? 0 : 30));
  // what a month of each trade is like
  const lines: Record<string, string[]> = {
    advocate: ['You take three cases in a month and win two of them.', 'You win a clever case for a stupid man, and lose a plain one for an honest one.', 'You spend the month on a will with nine heirs. By the end there are eight.', 'A dispute over a boundary wall takes the whole month, and you win it.', 'You defend a freedman on a charge of theft and get him off with a fine.'],
    jurist: ['Your atrium fills before dawn with men who want an opinion.', 'You draft a will so tight that no nephew will ever break it.', 'A praetor asks your view on a point of the edict, and follows it.'],
    agricola: ['You ride round the estates, sack a bailiff and sell the old oxen.', 'You walk the fields with the vilicus and decide what to plant next year.', 'You buy a neighbour\'s wood lot cheap and set the slaves to clearing it.'],
    scriba: ['You work late on the quaestors\' ledgers and find an error that saves them face.', 'A quaestor signs forty tablets without reading them. You read them.', 'The spring receipts come in by the cartload, and you are the only one who can read the man from Capua.', 'You copy the Senate\'s decrees into the treasury\'s books, every word.', 'A magistrate takes you on for his year, and pays well for a careful hand.'],
    teacher: ['You explain the dative to eleven boys, and then you explain it to them again.', 'Your pupils declaim on "Should Alexander cross the Ocean?" and the parents are pleased.', 'A new pupil from a good family joins the school, and pays in advance.', 'Your pupils recite Homer for their fathers, and nobody forgets a line.'],
    negotiator: ['You buy cheap at Puteoli and sell dear in Rome.', 'You are offered a bargain in Spanish oil, and smell it, and walk on.', 'You sell the same bale of cloth twice in one morning, and make it right with both of them by evening.', 'A cargo of wool from Tarentum turns a fair profit.', 'You beat down a ship\'s captain on the price of his oil, and sell it on the same day.'],
    argentarius: ['A stranger tries to pass you a clipped coin, and leaves with a bent one.', 'You run three auctions and change a mountain of foreign coin.', 'A senator needs a loan before the elections; you name your rate.', 'You settle a bill of exchange for a merchant bound for Alexandria.'],
    redemptor: ['The mortar will not set, and you have it all out and do it again before anyone comes to look.', 'You win the contract to repair a stretch of the Via Appia, at the lowest bid.', 'Your gangs finish a warehouse at Ostia a week early.', 'You bid for the upkeep of a temple roof and win it.'],
    medicus: ['You see forty people in the month, and thirty-six of them would have got better anyhow.', 'You grind, and boil, and label. You label everything twice.', 'You sit up with a child, and are paid in eggs.', 'A bad month for coughs, and so a good one for you.', 'You go out to a villa, and treat the master, and the cook, and a goose.'],
    architectus: ['You stand in a trench for a good part of the month, and the trench is right.', 'You draw it eleven times, and the client likes the first.', 'The lime is bad. You send it back, and the next lot is worse, and you send that back.', 'You argue with a plumber, and the plumber is right.', 'You pace out a square in the rain with two men and a rope.'],
    philosophus: ['You talk about courage to six young men, and a dog gets in, and there is a practical part.', 'You write a letter to a friend upon old age. He writes back that he is forty.', 'You spend the month on one page of a dead man, and it is a good page.', 'You are asked to three dinners, and go to two, and speak at one.', 'You give up wine for a month, to see. You see.'],
    scriptor: ['You write two tombstones, a cup and the end of a speech.', 'You read nine books to write a page.', 'The bookseller has sold six. He had thought that it would be five.', 'You write every morning until the sixth hour, and throw away the afternoons.', 'You find out what colour the old consul\'s horse was. It takes the whole month.'],
    publicanus: ['You attend the company\'s meetings and make sure the collectors in the province are collecting.', 'The company\'s dividend comes in, and you have a word with the auditors.', 'You buy more shares in the company while the price is low.'],
  };
  // each line once before any comes again, however often in one month (engine/casusState.ts)
  const flavour = (id: string) => lineOf(s, `opus_${id}`, lines[id] ?? ['']);
  const rose = after > before ? ` You are now ${rankPhrase(c.ranks[after])}.` : '';
  const xpText = `+${gain.toFixed(0)} experience (${Math.floor(cl.xp)}${after < 4 ? `/${CALLING_XP[after + 1]} for the next rank` : ''})`;
  if (c.id === 'agricola') {
    let bonus = 0;
    for (const pr of s.player.properties) if (PROPERTY_TYPES[pr.type].rural) { pr.condition = clamp(pr.condition + 10, 0, 100); bonus += PROPERTY_TYPES[pr.type].income * 0.3; }
    return `${flavour('agricola')} ${xpText}. ${fx.money(s, Math.round(bonus))}; your rural properties are repaired (condition +10).${rose}`;
  }
  return `${flavour(c.id)} ${xpText}. ${fx.money(s, extra)}.${rose}`;
}

export function practiseBlocked(s: GameState): string | null {
  const cl = s.player.calling;
  if (!cl) return 'You have no calling.';
  const c = CALLINGS[cl.id];
  if (player(s).exiled) return exileBar(s);
  if (isPrinceps(s)) return 'You are Princeps: a freedman runs it for you.';
  if (!s.player.inRome || s.player.soldier) return 'You are away from Rome.';
  if (player(s).senator && !c.senatorial) return 'A senator cannot be seen at it: a freedman runs it for you.';
  return null;
}

/** A teacher's own children learn as if with a tutor (family.ts education). */
export const teacherBonus = (s: GameState): number => (s.player.calling?.id === 'teacher' && callingRank(s.player.calling.xp) >= 1 ? 1 : 0);
/** A contractor builds for less (actions.ts endow_building). */
export const contractorDiscount = (s: GameState): number => Math.min(0.5, ((s.player.calling?.id === 'redemptor' ? 0.04 * callingRank(s.player.calling.xp) : s.player.calling?.id === 'architectus' ? 0.05 * callingRank(s.player.calling.xp) : 0) + (studied(s, 'geometry') ? 0.05 : 0)) + sideEdge(s, 'build') + firmBuild(s));

// ————— ventures —————
export const MAX_VENTURES = 3;
export const SAILING_CLOSED = new Set([10, 11, 0, 1, 2]); // mare clausum: November to March

export function ventureAvailable(s: GameState, kind: string): boolean {
  const v = VENTURES[kind];
  return (v.from === undefined || s.year >= v.from) && (v.until === undefined || s.year <= v.until) && (!v.war || s.world.wars.length > 0) && !tradeLost(s, kind);
}

export function ventureBlocked(s: GameState, kind: string): string | null {
  const v = VENTURES[kind];
  if ((s.player.ventures?.length ?? 0) >= MAX_VENTURES) return `You already have ${MAX_VENTURES} ventures out.`;
  if (v.sea && SAILING_CLOSED.has(s.month)) return 'The sea is closed for winter: no ship sails until April.';
  if ((kind === 'oil_spain' || kind === 'tin_britain') && s.year >= -218 && s.year <= -205) return 'There is war with Carthage in Spain, and no captain will go.'; // 218 to 206 BC
  if (s.player.money < v.stake) return `Needs ${fmtMoney(v.stake)} denarii.`;
  return null;
}

export function ventureOdds(s: GameState, kind: string): number {
  const v = VENTURES[kind];
  const c = s.player.calling;
  let p = v.odds + (stat(player(s), 'stewardship') - 8) * 0.01;
  if (c?.id === 'negotiator') p += 0.03 * callingRank(c.xp);
  if (s.player.properties.some((x) => x.type === 'horrea')) p += 0.03;
  if (s.era === 'civil_war') p -= 0.12;
  if (kind === 'asia_taxes') p -= s.world.wars.some((w) => /asia|pontus|mithrid/i.test(`${w.name} ${w.province}`)) ? 0.4 : 0;
  if (v.route) p += routeOdds(s, v.route);
  if (piratesOn(s, kind)) p -= PIRATE_ODDS;
  p += firmTrade(s); // a trading house of his own (engine/societas.ts, R899)
  p += sideEdge(s, 'trade'); // the roads he has mapped (engine/parergon.ts, R898)
  p += ventureEdge(s, kind); // your freedman at the port it sails through (engine/institor.ts, R477)
  return clamp(p, 0.1, 0.95);
}

/** The pirates or sea-raiders out on a sea road while their war burns (data/tradeRoads.ts PIRATE_WATERS): their war's name. */
export function piratesOnRoad(s: GameState, roadId: string): string | undefined {
  return s.world.wars.find((w) => PIRATE_WATERS[w.name]?.includes(roadId))?.name;
}
/** …on the road a sea venture sails (−8% to its odds while they are out). */
export function piratesOn(s: GameState, kind: string): string | undefined {
  // a venture no road names as its own may name its road (data/trades.ts VentureDef.road: Bosporan grain, R493)
  const road = VENTURES[kind]?.road;
  const r = roadOfVenture(kind) ?? (road ? TRADE_ROADS.find((t) => t.id === road) : undefined);
  return r?.sea ? piratesOnRoad(s, r.id) : undefined;
}

/** A venture through a foreign people's lands, while they stand: their temper towards Rome (up to ±8 points), a war
 *  with Rome (−20), a guest-friend at their court (+4) and what their court thinks of you (up to ±3). */
export function routeOdds(s: GameState, id: string): number {
  const def = POWER_DEFS[id];
  const f = foreignView(s, id);
  if (!def || !f || f.gone || !powerExists(def, s.year)) return 0;
  let d = clamp(f.attitude / 600, -0.08, 0.08);
  if (atWarWithRome(s, id)) d -= 0.2;
  if (f.friend) d += 0.04;
  d += clamp((f.you ?? 0) / 2000, -0.03, 0.03);
  return Math.round(d * 100) / 100;
}

/** The road's part in a venture's odds, in words, for the venture list ("the Germans are at war with Rome: −20%";
 *  "the Cilician pirates are out: −8%"); '' when it does not matter. */
export function routeNote(s: GameState, kind: string): string {
  const v = VENTURES[kind];
  if (!v) return '';
  const out: string[] = [];
  const d = v.route ? routeOdds(s, v.route) : 0;
  if (v.route && d !== 0) {
    const def = POWER_DEFS[v.route];
    const f = foreignView(s, v.route)!;
    const why = atWarWithRome(s, v.route) ? 'at war with Rome' : f.friend ? `home to your guest-friend ${f.friend}` : attitudeWord(f.attitude);
    out.push(`${def.people} are ${why}: ${d > 0 ? '+' : '−'}${Math.round(Math.abs(d) * 100)}%`);
  }
  const pir = piratesOn(s, kind);
  if (pir) out.push(`the ${pir} are out: −${Math.round(PIRATE_ODDS * 100)}%`);
  const man = ventureEdgeNote(s, kind);
  if (man) out.push(man);
  return out.join('; ');
}

/** What the stake comes home as, at today's prices. */
export function ventureReturn(s: GameState, kind: string, stake: number, mult?: number): number {
  const v = VENTURES[kind];
  const c = s.player.calling;
  let m = v.mult;
  if (v.commodity) m = 1 + (m - 1) * (price(s, v.commodity) / 100);
  if (c?.id === 'negotiator') m *= 1 + 0.05 * callingRank(c.xp);
  return Math.round(stake * m * (mult ?? 1));
}

const SHIPS = ['Fortuna', 'Isis', 'Concordia', 'Felicitas', 'Castor', 'Delphinus', 'Victoria', 'Pax', 'Spes', 'Minerva', 'Neptunus', 'Aurora', 'Tyche', 'Europa', 'Ceres'];
const PARTNERS = ['Lucius Rufus of Puteoli', 'Gnaeus Octavius the shipper', 'the freedman Philargyrus', 'a Syrian called Barsimso', 'Aulus Caecina of Ostia', 'the brothers Seius', 'a Greek of Delos named Nicanor', 'the old soldier Titus Pinnius', 'Marcus Vettius of Puteoli', 'the Alexandrian Theon'];
/** "the brothers Seius manage", "Theon manages" */
export const partnerVerb = (partner: string, one: string, many: string): string => (/^the brothers /.test(partner) ? many : one);
const CARAVANS = ['a mule train', 'a column of wagons', 'a string of forty pack-ponies'];
/** Camels go by the desert, not through the German forests. */
const DESERT = ['a caravan of forty camels', 'a caravan of sixty camels', 'a caravan of a hundred camels'];
/** Men of the eastern ports, who do not lead a train to the northern sea. */
const EASTERN = /Syrian|Delos|Alexandrian/;

/** "the Fortuna" or "a mule train": what the venture travels in. */
export const carrier = (x: { kind: string; ship?: string }): string => (x.ship ? `the ${x.ship}` : VENTURES[x.kind].sea ? 'the ship' : 'the caravan');

export function financeVenture(s: GameState, kind: string): string {
  const why = ventureBlocked(s, kind);
  if (why) return why;
  const v = VENTURES[kind];
  const odds = ventureOdds(s, kind);
  const ship = v.sea ? pick(s, SHIPS) : kind === 'army_supply' || kind === 'asia_taxes' ? undefined : pick(s, kind === 'palmyra_caravan' ? DESERT : CARAVANS);
  const partner = pick(s, kind === 'amber' ? PARTNERS.filter((p) => !EASTERN.test(p)) : PARTNERS);
  (s.player.ventures ??= []).push({ kind, stake: v.stake, due: absMonth(s) + v.months, odds, ship: v.sea ? ship : undefined, partner });
  const how = v.sea ? `The ${ship} sails with ${partner} as your partner on board.` : ship ? `${ship.replace(/^./, (x) => x.toUpperCase())} sets out under ${partner}.` : `${partner.replace(/^./, (x) => x.toUpperCase())} ${partnerVerb(partner, 'manages', 'manage')} it for you.`;
  let text = `${v.name}: ${fx.money(s, -v.stake)}. ${how} It comes home in about ${v.months} months (${Math.round(odds * 100)}% likely), worth ~${fmtMoney(ventureReturn(s, kind, v.stake))} denarii at today's prices. Something may happen on the way, and you may have a decision to make.`;
  if (player(s).senator) text += ` A senator in trade: ${s.year > -150 || lawEnacted(s, 'lex_claudia') ? 'the law on senators\' ships says no, and men talk' : 'men talk'}. ${fx.dignitas(s, -2)}.`;
  return text;
}

const HOME_GOOD = [
  (c: string, p: string, sea: boolean) => `${c.replace(/^./, (x) => x.toUpperCase())} ${sea ? 'ties up at Ostia, low in the water,' : 'comes in off the road, the animals heavy laden,'} and ${p} ${partnerVerb(p, 'comes', 'come')} to your door with the accounts.`,
  (c: string, p: string) => `${p.replace(/^./, (x) => x.toUpperCase())} ${partnerVerb(p, 'brings', 'bring')} ${c} home a week early and ${partnerVerb(p, 'sells', 'sell')} before the market turns.`,
  (c: string) => (c === 'the cargo' ? 'The cargo comes in late but whole, and sells at once.' : `${c.replace(/^./, (x) => x.toUpperCase())} comes home battered but whole, and the cargo sells at once.`),
];
/** How a ship is lost, by the road she sails: three ends to each, so that the dice fall as they always did. Pirates are
 *  on the western roads only before Pompeius swept the sea in 67 BC. */
function lostAtSea(s: GameState, kind: string): string[] {
  const free = s.year >= -66;
  switch (kind) {
    case 'grain_sicily': return ['went down off the Lucanian coast with all hands', free ? 'was driven ashore below Rhegium and broke up' : 'was taken by pirates in sight of Sicily', 'struck in the strait by Messana and broke up'];
    case 'wine_gaul': return ['went down off the Ligurian coast with all hands', free ? 'was wrecked at the mouths of the Rhône' : 'was taken by pirates off the islands by Massilia', 'ran on the rocks of Corsica and broke up'];
    case 'oil_spain': return ['went down off the Spanish coast with all hands', free ? 'was wrecked in the strait between Corsica and Sardinia' : 'was taken by pirates off the Balearic Isles', 'ran on the rocks of Sardinia and broke up'];
    case 'tin_britain': return ['went down in the Ocean with all hands', 'was driven ashore on the coast of Gaul and stripped by the people there', 'sailed north from Gades and was not seen again'];
    case 'grain_egypt': return ['went down off Crete with all hands', 'was driven on the rocks of Malta', 'ran aground in the Syrtes and broke up'];
    case 'east_luxuries': return ['went down in the monsoon with all hands', 'was taken by pirates on the coast of India', 'struck a reef in the Red Sea and broke up'];
    case 'grain_euxine': return ['went down in the Black Sea with all hands', 'was driven ashore on the coast of Thrace and stripped by the people there', 'struck on the rocks at the mouth of the straits and broke up'];
    default: return ['went down off the coast with all hands', free ? 'was wrecked on a lee shore' : 'was taken by pirates', 'ran aground and broke up'];
  }
}
const HOME_BAD: Record<string, string[]> = {
  land: ['never came back from the forests', 'was ambushed in the passes', 'was seized by a chieftain who wanted it more than he wanted your friendship'],
  army_supply: ['the quartermasters refuse to pay: the legion has moved on', 'the general\'s accounts are seized, and your bills with them'],
  cloaks_gaul: ['the cloaks were taken at the pass by the quartermaster of a legion, who gave your man a receipt', 'the moth was in the bales before they left Tornacum, and there are more holes than hoods', 'the drover sold the cloaks at Mediolanum, and the mules after them, and has not written'],
  asia_taxes: ['the province cannot pay', 'the company\'s collectors are driven out of the cities'],
};

/** Ventures that are due come home, or do not; halfway there, something may happen that needs a decision. */
export function venturesMonthly(s: GameState, lines: string[]): void {
  const vs = s.player.ventures;
  if (!vs?.length) return;
  const now = absMonth(s);
  for (const x of [...vs]) {
    // the cargo a merchant goes with himself comes home with him (engine/mercator.ts, R493)
    if (isTripVenture(s, x)) continue;
    const v = VENTURES[x.kind];
    if (x.due > now) {
      // halfway: storm, pirates, a crash in the price, a partner who wants more
      if (!x.moment && now >= x.due - Math.ceil(v.months / 2)) {
        x.moment = 1;
        // a quarter of voyages bring news on the way, and not two within half a year (R531: a merchant with many
        // cargoes heard from every one of them)
        const news = sceneNums(s, 'ventures'); // the player's setting (engine/sceneRules.ts)
        if (chance(s, news.chance) && s.stats.monthsPlayed - (s.flags.ventureMomentAt ?? -999) >= news.gap && !s.pending.some((e) => e.eventId === 'venture_moment')) {
          s.flags.ventureMomentAt = s.stats.monthsPlayed;
          s.pending.push({ eventId: 'venture_moment', ctx: { i: s.player.ventures!.indexOf(x), due: x.due, stake: x.stake, what: x.kind, kind: momentKind(s, x) } });
        }
      }
      continue;
    }
    // ships do not sail in winter: a cargo due then waits in port until spring
    if (v.sea && SAILING_CLOSED.has(s.month)) continue;
    s.player.ventures = s.player.ventures!.filter((y) => y !== x);
    const c = x.ship ? carrier(x) : v.sea ? 'the ship' : 'the cargo';
    const p = x.partner ?? 'your partner';
    if (rand(s) < x.odds) {
      const back = ventureReturn(s, x.kind, x.stake, x.mult);
      s.player.money += back;
      const t = `${v.name}: ${pick(s, HOME_GOOD)(c, p, !!v.sea)} +${fmtMoney(back)} denarii (staked ${fmtMoney(x.stake)} denarii).`;
      log(s, t, 'good');
      lines.push(t);
    } else {
      const salvage = Math.round(x.stake * 0.2 * rand(s));
      s.player.money += salvage;
      const pool = HOME_BAD[x.kind] ?? (v.sea ? lostAtSea(s, x.kind) : HOME_BAD.land);
      const why = HOME_BAD[x.kind] ? pick(s, pool) : `${c} ${pick(s, pool)}`;
      const t = `Your venture is lost: ${v.name}, ${why}. ${salvage ? `You salvage ${fmtMoney(salvage)} denarii of the ${fmtMoney(x.stake)} denarii staked.` : `The whole ${fmtMoney(x.stake)} denarii is gone.`}`;
      log(s, t, 'bad');
      lines.push(t);
    }
  }
}

/** What goes wrong halfway, for a venture of this kind. */
export function momentKind(s: GameState, x: { kind: string }): string {
  const v = VENTURES[x.kind];
  if (x.kind === 'army_supply') return 'quartermaster';
  if (x.kind === 'asia_taxes') return 'revolt';
  const pool = ['partner'];
  if (v.sea) pool.push('storm', 'storm', s.year < -67 ? 'pirates' : 'storm', s.year < -67 ? 'pirates' : 'partner');
  else pool.push('bandits', 'bandits');
  if (v.commodity) pool.push('crash');
  if (tollsOn(s, v.route)) pool.push('tolls', 'tolls'); // the toll-men of a people on the road (engine/portoria.ts)
  return pick(s, pool);
}

/** Expected months until a venture is home, for the UI. */
export const ventureLeft = (s: GameState, due: number): number => Math.max(0, due - absMonth(s));

/** Yearly: a senator who owns sordid property (ships, a gladiator school) loses a little face. */
export function sordidYearly(s: GameState): void {
  if (!player(s).senator) return;
  const n = s.player.properties.filter((p) => PROPERTY_TYPES[p.type].sordid).length;
  if (n) {
    player(s).dignitas = Math.max(0, player(s).dignitas - n);
    log(s, `Men say a senator should not own ${n === 1 ? 'such a business' : 'such businesses'}: −${n} dignitas.`, 'info');
  }
}
