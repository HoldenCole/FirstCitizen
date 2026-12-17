// Trade, professions and markets: callings practised month by month, ventures financed and waited on,
// the prices of grain, wine and oil, and improvements to property. Data in data/trades.ts.
import { estateBonus, juristMin, studied } from './education';
import type { GameState, Property } from './types';
import { CALLINGS, CALLING_XP, VENTURES, MARKET_NAMES, type Commodity } from '../data/trades';
import { PROPERTY_TYPES } from '../data/world';
import { chance, clamp, gauss, rand } from './rng';
import { aOrAn, fmtMoney, log, player, rankOf, stat, vary } from './util';
import * as fx from './effects';
import { isWard } from './childState';

const absMonth = (s: GameState): number => s.year * 12 + s.month;

// ————— markets —————
export const COMMODITIES: Commodity[] = ['grain', 'wine', 'oil'];
export const price = (s: GameState, c: Commodity): number => s.flags[`mkt_${c}`] ?? 100;

/** Prices wander, revert to 100, and answer to the harvest: grain is dear before it and when the supply is short. */
export function marketMonthly(s: GameState): void {
  for (const c of COMMODITIES) {
    let target = 100;
    if (c === 'grain') target += (50 - s.world.grain) * 0.8 + (s.month >= 3 && s.month <= 5 ? 10 : s.month >= 6 && s.month <= 8 ? -10 : 0);
    if (c === 'wine' && s.month === 9) target -= 15; // the vintage
    if (c === 'oil' && (s.month === 11 || s.month === 0)) target -= 10; // the olive harvest
    const v = price(s, c);
    s.flags[`mkt_${c}`] = Math.round(clamp(v + (target - v) * 0.12 + gauss(s) * 4, 50, 200));
  }
}

export function marketLine(s: GameState): string {
  return COMMODITIES.map((c) => `${MARKET_NAMES[c]} ${price(s, c)}`).join(' · ');
}

// ————— property —————
export const MAX_LEVEL = 2;
export const improveCost = (pr: Property): number => Math.round(PROPERTY_TYPES[pr.type].cost * 0.4 * ((pr.level ?? 0) + 1));

/** What the market, improvements and a gentleman farmer's care do to a property's income. */
export function propertyFactor(s: GameState, pr: Property): number {
  const t = PROPERTY_TYPES[pr.type];
  let f = 1 + (pr.level ?? 0) / 3;
  if (t.commodity) {
    const p = price(s, t.commodity) / 100;
    f *= t.inverse ? clamp(2 - p, 0.5, 1.5) : p;
  }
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
export const callingRank = (xp: number): number => CALLING_XP.filter((x) => xp >= x).length - 1;

export function callingBlocked(s: GameState, id: string): string | null {
  const c = CALLINGS[id];
  const pc = player(s);
  if (s.player.calling?.id === id) return 'This is already your calling.';
  if (pc.exiled) return 'You are in exile.';
  if (s.player.soldier) return 'You are serving in the ranks.';
  if (pc.senator && !c.senatorial) return 'Senators are barred from trade (or think themselves above it).';
  const min = id === 'jurist' ? juristMin(s) : c.minStat;
  if (stat(pc, c.stat) < min) return `Needs ${c.stat} ${min}.`;
  if ((id === 'scriba' || id === 'teacher' || id === 'jurist') && !studied(s, 'letters')) return 'You must be able to read (Letters).';
  if (id === 'teacher' && !studied(s, 'grammar')) return 'You must have studied Grammar.';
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
  if (away) return c.personal ? 'idle' : 'agent';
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
  return Math.round(base * (mode === 'agent' ? 0.4 : 1));
}

export function takeCalling(s: GameState, id: string): string {
  if (id === 'none') {
    const old = s.player.calling;
    if (!old) return 'You have no calling to give up.';
    const c = CALLINGS[old.id];
    delete s.player.calling;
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
  s.player.calling = { id, xp: 0, since: s.year };
  log(s, `You take up a new calling: ${c.name.toLowerCase()} (${c.latin}).`, 'info');
  return `You become ${aOrAn(c.ranks[0].toLowerCase())}: ${c.name}, ${c.latin}.${text} ${callingPay(s) > 0 ? `It pays about ${fmtMoney(callingPay(s))} a month to begin with, more as you rise.` : 'It pays nothing at first: the reward comes as you rise.'}`;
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
    cl.xp += 1 + stat(pc, c.stat) / 6;
    const now = callingRank(cl.xp);
    if (now > rank) {
      log(s, `Your reputation as ${aOrAn(c.name.toLowerCase())} grows: you are now ${aOrAn(c.ranks[now].toLowerCase())} (rank ${now + 1} of 5).`, 'good');
      lines.push(`Calling: you rise to ${c.ranks[now]}.`);
    }
  }
  let pay = callingPay(s) * (1 + (rand(s) * 2 - 1) * c.variance);
  if (mode === 'idle') return 0;
  // what each trade brings besides its pay
  if (c.id === 'advocate' && mode === 'self' && rank >= 2) {
    if (s.month % 6 === 0) s.player.influence += 1;
    if (chance(s, 0.02 * rank)) {
      const legacy = Math.round(c.pay[rank] * (4 + rand(s) * 6));
      pay += legacy;
      lines.push(`A grateful client remembers you in his will: +${fmtMoney(legacy)} denarii.`);
    }
  }
  if (c.id === 'jurist' && mode === 'self' && s.month === 0 && rank >= 2) {
    pc.dignitas += 2 * (rank - 1);
    s.player.clients += rank - 1;
    lines.push(`Your opinions on the law are sought: +${2 * (rank - 1)} dignitas, +${rank - 1} clients.`);
  }
  if (c.id === 'scriba' && mode === 'self' && s.month === 0 && rank >= 2) s.player.influence += 1;
  if (c.id === 'argentarius' && chance(s, 0.03)) {
    const loss = Math.round(c.pay[rank] * (1 + rand(s) * 2));
    pay -= loss;
    lines.push(`A borrower at your bank defaults: −${fmtMoney(loss)} denarii.`);
  }
  if (c.id === 'publicanus' && s.month === 0) s.world.corruption = clamp(s.world.corruption + 0.5, 0, 100);
  return Math.round(pay);
}

/** Work hard at it for a month: an action. */
export function practiseCalling(s: GameState): string {
  const cl = s.player.calling!;
  const c = CALLINGS[cl.id];
  const before = callingRank(cl.xp);
  const gain = 4 + stat(player(s), c.stat) / 3;
  cl.xp += gain;
  const after = callingRank(cl.xp);
  const extra = Math.round(Math.max(callingPay(s), c.pay[0] === 0 ? 0 : 30));
  // two or three months of each trade, chosen by the date
  const lines: Record<string, string[]> = {
    advocate: ['You take three cases in a month and win two of them.', 'A dispute over a boundary wall takes the whole month, and you win it.', 'You defend a freedman on a charge of theft and get him off with a fine.'],
    jurist: ['Your atrium fills before dawn with men who want an opinion.', 'You draft a will so tight that no nephew will ever break it.', 'A praetor asks your view on a point of the edict, and follows it.'],
    agricola: ['You ride round the estates, sack a bailiff and sell the old oxen.', 'You walk the vineyards with the vilicus and decide what to plant next year.', 'You buy a neighbour\'s wood lot cheap and set the slaves to clearing it.'],
    scriba: ['You work late on the quaestors\' ledgers and find an error that saves them face.', 'You copy the Senate\'s decrees into the treasury\'s books, every word.', 'A magistrate takes you on for his year, and pays well for a careful hand.'],
    teacher: ['Your pupils declaim on "Should Alexander cross the Ocean?" and the parents are pleased.', 'A new pupil from a good family joins the school, and pays in advance.', 'Your pupils recite Homer for their fathers, and nobody forgets a line.'],
    negotiator: ['You buy cheap at Puteoli and sell dear in Rome.', 'A cargo of wool from Tarentum turns a fair profit.', 'You beat down a ship\'s captain on the price of his oil, and sell it on the same day.'],
    argentarius: ['You run three auctions and change a mountain of foreign coin.', 'A senator needs a loan before the elections; you name your rate.', 'You settle a bill of exchange for a merchant bound for Alexandria.'],
    redemptor: ['You win the contract to repair a stretch of the Via Appia, at the lowest bid.', 'Your gangs finish a warehouse at Ostia a week early.', 'You bid for the upkeep of a temple roof and win it.'],
    publicanus: ['You attend the company\'s meetings and make sure the collectors in the province are collecting.', 'The company\'s dividend comes in, and you have a word with the auditors.', 'You buy more shares in the company while the price is low.'],
  };
  const flavour = (id: string) => vary(s, lines[id] ?? [''], s.stats.monthsPlayed);
  const rose = after > before ? ` You are now a ${c.ranks[after].toLowerCase()}.` : '';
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
  if (player(s).exiled) return 'You are in exile.';
  if (!s.player.inRome || s.player.soldier) return 'You are away from Rome.';
  if (player(s).senator && !c.senatorial) return 'A senator cannot be seen at it: a freedman runs it for you.';
  return null;
}

/** A teacher's own children learn as if with a tutor (family.ts education). */
export const teacherBonus = (s: GameState): number => (s.player.calling?.id === 'teacher' && callingRank(s.player.calling.xp) >= 1 ? 1 : 0);
/** A contractor builds for less (actions.ts endow_building). */
export const contractorDiscount = (s: GameState): number => (s.player.calling?.id === 'redemptor' ? 0.04 * callingRank(s.player.calling.xp) : 0);

// ————— ventures —————
export const MAX_VENTURES = 3;
export const SAILING_CLOSED = new Set([10, 11, 0, 1, 2]); // mare clausum: November to March

export function ventureAvailable(s: GameState, kind: string): boolean {
  const v = VENTURES[kind];
  return (v.from === undefined || s.year >= v.from) && (v.until === undefined || s.year <= v.until) && (!v.war || s.world.wars.length > 0);
}

export function ventureBlocked(s: GameState, kind: string): string | null {
  const v = VENTURES[kind];
  if ((s.player.ventures?.length ?? 0) >= MAX_VENTURES) return `You already have ${MAX_VENTURES} ventures out.`;
  if (v.sea && SAILING_CLOSED.has(s.month)) return 'The sea is closed for winter: no ship sails until April.';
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
  return clamp(p, 0.1, 0.95);
}

/** What the stake comes home as, at today's prices. */
export function ventureReturn(s: GameState, kind: string, stake: number): number {
  const v = VENTURES[kind];
  const c = s.player.calling;
  let m = v.mult;
  if (v.commodity) m = 1 + (m - 1) * (price(s, v.commodity) / 100);
  if (c?.id === 'negotiator') m *= 1 + 0.05 * callingRank(c.xp);
  return Math.round(stake * m);
}

export function financeVenture(s: GameState, kind: string): string {
  const why = ventureBlocked(s, kind);
  if (why) return why;
  const v = VENTURES[kind];
  const odds = ventureOdds(s, kind);
  (s.player.ventures ??= []).push({ kind, stake: v.stake, due: absMonth(s) + v.months, odds });
  let text = `${v.name}: ${fx.money(s, -v.stake)}. It comes home in about ${v.months} months (${Math.round(odds * 100)}% likely), worth ~${fmtMoney(ventureReturn(s, kind, v.stake))} at today's prices.`;
  if (player(s).senator) text += ` A senator in trade: the lex Claudia says no, and men talk. ${fx.dignitas(s, -2)}.`;
  return text;
}

/** Ventures that are due come home, or do not. */
export function venturesMonthly(s: GameState, lines: string[]): void {
  const vs = s.player.ventures;
  if (!vs?.length) return;
  const now = absMonth(s);
  for (const x of [...vs]) {
    if (x.due > now) continue;
    const v = VENTURES[x.kind];
    // ships do not sail in winter: a cargo due then waits in port until spring
    if (v.sea && SAILING_CLOSED.has(s.month)) continue;
    s.player.ventures = s.player.ventures!.filter((y) => y !== x);
    if (rand(s) < x.odds) {
      const back = ventureReturn(s, x.kind, x.stake);
      s.player.money += back;
      const t = `Your venture comes home: ${v.name}. +${fmtMoney(back)} denarii (staked ${fmtMoney(x.stake)}).`;
      log(s, t, 'good');
      lines.push(t);
    } else {
      const salvage = Math.round(x.stake * 0.2 * rand(s));
      s.player.money += salvage;
      const why = v.sea ? 'the ship went down off the coast' : x.kind === 'army_supply' ? 'the quartermasters refuse to pay' : x.kind === 'asia_taxes' ? 'the province cannot pay' : 'the caravan never came back';
      const t = `Your venture is lost: ${v.name}, ${why}. ${salvage ? `You salvage ${fmtMoney(salvage)} of the ${fmtMoney(x.stake)} staked.` : `The whole ${fmtMoney(x.stake)} is gone.`}`;
      log(s, t, 'bad');
      lines.push(t);
    }
  }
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
