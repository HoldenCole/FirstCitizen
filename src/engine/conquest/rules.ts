// Conquest: a war, turn by turn (R731). You march, you meet or take what is there, you buy; then he does the same by the same
// rules (foe.ts), a step at a time, so that each can be seen and what falls on you can be fought. The whole of it is here and
// in proelium.ts: no screen, no clock, and one seeded die.
import { rand, shuffle, clamp } from '../rng';
import { warOf, type Chief, type Kind, type WarId } from '../../data/conquest';
import { OWN_SENSE, type Acies } from '../acies';
import { foretold, weighFoe } from './augur';
import { taughtSea } from './usus';
import { standIn, manyGates, bleed, chanceFor, COST, costOfField, rollDay, setField, SHARP, usable, type Cost } from './proelium';
import { aidEdge, aidFor, arrange, drawUp, lineEdge, menOf as menInLine, remember } from './line';
import { told, wake as wakeFoe } from './wits';
import type { Obsidio } from '../obsidio';
import { MODULES } from './seam';
import { cheaper, giver, shutRoad } from './boons';
import { closeAsks, morning } from './ask';
import { fleetOver } from './fleet';
import { aftermath, before, type Honour } from './honours';
import { hides, lying, POOR, sally } from './orders';
import { blown, dawn, thin, tollOf } from './seasons';
import { TWISTS } from './twists';
import { duxAfter, duxFree, duxTook, duxWake } from './duxWar';
import { befall, LEANS } from './begin';
import { dashes } from './habits';
import { isFirst } from './first';
import { look, sees } from './sight';
import { shortOf } from './strategy';
import { green, homeOf, armiesOf, armyAt, CAP, dice, did, eats, fed, has, held, income, leads, near, other, placeOf, sideOf, steps, war, worthOf, yearAt, type Army, type Conquest, type Fight, type FightKind, type Level, type News, type Strat, type Unit, type Who } from './state';

export const FULL = { open: 0, walls: 3, seat: 5 } as const;
export const START_GARR = { open: 0, walls: 2, seat: 5 } as const;
const band = (k: Kind, name?: string): Unit => ({ k, men: 100, vet: 0, ...(name ? { name } : {}) });

export function newConquest(id: WarId, me: Who, level: Level, seed: number): Conquest {
  const w = warOf(id);
  const c: Conquest = { v: 1, war: id, seed, rng: seed | 0, me, level, turn: 1, of: w.of, towns: {}, armies: [], next: 1, silver: [0, 0], ships: [w.sides[0].ships, w.sides[1].ships], strat: [undefined, undefined], hired: [], sent: [false, false], ill: [0, 0], phase: 'mine', queue: [], plan: [], news: [], tally: { turns: 0, won: 0, lost: 0, bands: 0, hisBands: 0, taken: 0, line: 0 } };
  const s = dice(c);
  for (const [k, p] of Object.entries(w.places)) c.towns[k] = { owner: p.of, garr: p.men ?? (p.of === 2 ? (p.rank === 'open' ? 2 : 3) : START_GARR[p.rank]) };
  for (const side of [0, 1] as const) {
    c.silver[side] = w.sides[side].silver + Math.floor(rand(s) * 3) - 1;
    for (const a of w.sides[side].armies) {
      const at = a.or && rand(s) < 0.5 ? a.or : a.at, chief = [w.sides[side].general, ...w.sides[side].chiefs].find((x) => x.name === a.chief)!;
      const units = a.units.flatMap(([k, n]) => Array.from({ length: n }, () => band(k)));
      // no two years find an army quite the same
      if (rand(s) < 0.5) units.push(band(w.sides[side].units.light && rand(s) < 0.5 ? 'light' : 'foot'));
      c.armies.push({ id: c.next++, side, at, units: units.slice(0, CAP), chief: { name: chief.name, gift: chief.gift, health: 100, ...(chief === w.sides[side].general ? { general: true as const } : {}) }, steps: 1 });
      c.hired.push(chief.name);
    }
  }
  for (const a of armiesOf(c, me)) a.steps = has(a, 'march') ? 2 : 1;
  TWISTS[id]?.begin?.(c);
  return c;
}
/** Who can be had now: three at a time, in an order that belongs to this war. */
export function offered(c: Conquest, side: Who): Chief[] {
  const own = duxFree(c, side), rng = { rng: c.seed ^ (side + 17) } as never, y = yearAt(c);
  return [...(own ? [own] : []), ...shuffle(rng, [...sideOf(c, side).chiefs]).filter((x) => !c.hired.includes(x.name) && (x.from === undefined || x.from <= y))].slice(0, 3);
}

// —— what silver buys ——
export type Buy = { what: 'band'; kind: Kind } | { what: 'fill' } | { what: 'pick' } | { what: 'aide'; name: string } | { what: 'army'; at: string } | { what: 'ships' } | { what: 'strat'; strat: Strat } | { what: 'walls'; at: string };
export const STRATS: Record<Strat, number> = { ambush: 4, night: 3, gate: 4, fresh: 3, omen: 2 };
/** Gates that this side has bought and used: the watch is doubled everywhere, and the next one costs two silver more, up to six (R748). */
export const bribed = (c: Conquest, side: Who): number => c.did?.[side].bribe ?? 0;
/** ...and so it is with ambushes that were paid for: his scouts look behind every wood by now, and the next one costs a silver more, up to three (R765). */
export const laid = (c: Conquest, side: Who): number => c.did?.[side].laid ?? 0;
export const missing = (a: Army): number => a.units.reduce((n, u) => n + 100 - u.men, 0);
export function priceOf(c: Conquest, b: Buy, a?: Army, side: Who = a?.side ?? c.me): number {
  switch (b.what) { case 'band': return cheaper(c, side, b.kind, COST[b.kind]); case 'fill': return a ? cheaper(c, side, 'fill', Math.ceil(missing(a) / 45)) : 0; case 'aide': return 4; case 'army': return armiesOf(c, side).length >= 3 ? 11 : 7; case 'pick': return 3; case 'ships': return cheaper(c, side, 'ships', 3) + Math.max(0, c.ships[side] - c.ships[other(side)]); /* the further ahead at sea, the dearer the next: two at a silver each gave Rome the war for Sicily on its first day (R769) */ case 'strat': return STRATS[b.strat] + (b.strat === 'gate' ? 2 * Math.min(3, bribed(c, side)) : b.strat === 'ambush' ? Math.min(3, laid(c, side)) : 0); default: return 3; }
}
export const MOST_ARMIES = 4, MOST_SHIPS = 8;
/** The band of foot that has earned better arms. */
export const best = (a: Army): Unit | undefined => a.units.filter((u) => u.k === 'foot' && u.vet > 0 && !u.name).sort((x, y) => y.vet - x.vet || Number(!!y.title) - Number(!!x.title) || y.men - x.men)[0];
/** Men are raised only where the army stands on ground of its own that is fed, with nobody before the walls. */
export const canLevy = (c: Conquest, a: Army): boolean => c.towns[a.at].owner === a.side && fed(c, a.side).has(a.at);
export const musters = (c: Conquest, side: Who): string[] => { const f = fed(c, side), w = war(c); return held(c, side).filter((k) => f.has(k) && (w.places[k].rank !== 'open' || w.places[k].feeds === side) && !armyAt(c, k)); };
/** Why no man can join him where he stands. */
export const noLevy = (c: Conquest, a?: Army): string => { if (!a || c.towns[a.at].owner !== a.side) return 'Only in a town of your own'; const home = homeOf(c, a.side); return home ? `No road of yours leads from here to ${placeOf(c, home).name}` : 'You have no walled town left'; };
/** Why it cannot be bought, or nothing. */
export function whyNot(c: Conquest, side: Who, b: Buy, a?: Army): string | undefined {
  if (side === c.me && c.phase === 'his') return 'Not while he moves'; // the levy opened over his turn (R748)
  if ((b.what === 'band' || b.what === 'fill' || b.what === 'aide') && (!a || !canLevy(c, a))) return noLevy(c, a);
  if (b.what === 'band' && a!.units.length >= CAP) return 'The army is full';
  if (b.what === 'band' && !sideOf(c, side).units[b.kind]) return 'You have none';
  if (b.what === 'band' && b.kind === 'light' && a!.units.filter((u) => u.k === 'light').length >= 3) return 'Three are enough';
  if (b.what === 'band' && b.kind === 'beasts' && a!.units.filter((u) => u.k === 'beasts').length >= 2) return 'Two are enough';
  if (b.what === 'pick' && (!a || !canLevy(c, a))) return noLevy(c, a);
  if (b.what === 'pick' && !best(a!)) return 'No band of foot has won a battle';
  if (b.what === 'fill' && !missing(a!)) return 'No man is missing';
  if (b.what === 'aide' && a!.aide) return `${a!.aide.name} serves here already`;
  if (b.what === 'army' && armiesOf(c, side).length >= MOST_ARMIES) return 'Four armies are the most';
  if (b.what === 'army' && mourns(c, side)) { const on = c.fallen![side] + MOURNS + 1; return on > c.of ? 'An army was lost: no new one before the war ends' : `An army was lost: no new one for ${on - c.turn === 1 ? 'one more turn' : `${on - c.turn} turns`}`; }
  if (b.what === 'army' && !musters(c, side).includes(b.at)) return 'Not there';
  if (b.what === 'ships' && c.ships[side] >= MOST_SHIPS) return 'The docks are full';
  if (b.what === 'ships' && built(c, side) >= (mending(c, side) ? 1 : YARDS)) return mending(c, side) ? 'The yards mend what came back: one in a turn' : 'The yards build two in a turn';
  if (b.what === 'ships' && !held(c, side).some((k) => placeOf(c, k).port)) return 'You have no port';
  if (b.what === 'strat' && c.strat[side] && (side !== c.me || c.strat[side] === b.strat)) return 'You hold it'; // another may be bought in its place: the first is gone, and so is its price (R769)
  if (b.what === 'walls' && (c.towns[b.at].owner !== side || placeOf(c, b.at).rank === 'open' || c.towns[b.at].garr >= FULL[placeOf(c, b.at).rank] || armyAt(c, b.at, other(side)))) return 'The walls are full';
  return priceOf(c, b, a, side) > c.silver[side] ? 'Not enough silver' : undefined;
}
/** What the yards of a side can build in one turn: a fleet that was beaten is not whole again by spring (R745). */
export const YARDS = 2;
/** ...and for two turns after a battle that was lost at sea it builds one: whoever had won the sea found the whole of the other fleet before him again on the next morning, and nothing came of it (R752) */
export const MENDS = 2;
const mending = (c: Conquest, side: Who): boolean => { const n = c.sunk?.[side] ?? 0; return n > 0 && c.turn - n <= MENDS; };
/** For two turns after an army of his was destroyed a side that still has another in the field raises no new one: whoever had cut the last man of it down met the next, under another name, on the morrow (R772). */
export const MOURNS = 2;
export const mourns = (c: Conquest, side: Who): boolean => { const n = c.fallen?.[side] ?? 0; return n > 0 && c.turn - n <= MOURNS && armiesOf(c, side).length > 0; };
export function armyFell(c: Conquest, side: Who): void { const n: [number, number] = [...(c.fallen ?? [0, 0])]; n[side] = c.turn; c.fallen = n; }
export function beatenAtSea(c: Conquest, side: Who): void { const n: [number, number] = c.sunk ?? [0, 0]; n[side] = c.turn; c.sunk = n; }
const built = (c: Conquest, side: Who): number => (c.yards?.turn === c.turn ? c.yards.n[side] : 0);
export function buy(c: Conquest, side: Who, b: Buy, a?: Army): boolean {
  if (whyNot(c, side, b, a)) return false;
  c.silver[side] -= priceOf(c, b, a, side);
  if (b.what === 'band') a!.units.push(band(b.kind));
  else if (b.what === 'fill') for (const u of a!.units) { if (u.men < 45 && u.vet) u.vet--; u.men = 100; }
  else if (b.what === 'pick') best(a!)!.k = 'guard';
  else if (b.what === 'aide') { const x = offered(c, side).find((q) => q.name === b.name); if (!x) { c.silver[side] += 4; return false; } const slow = !has(a!, 'march'); a!.aide = x; c.hired.push(x.name); if (slow && x.gift === 'march' && a!.steps === 1) a!.steps = 2; }
  else if (b.what === 'army') { const g = sideOf(c, side).general, old = !duxFree(c, side) && (g.from ?? -999) <= yearAt(c) && !c.armies.some((x) => x.chief.name === g.name) && !c.hired.includes(`+${g.name}`), x = old ? g : offered(c, side)[0]; c.armies.push({ id: c.next++, side, at: b.at, units: [band('foot'), band('foot')], chief: { name: x?.name ?? standIn(c, side), ...(x ? { gift: x.gift } : {}), health: 100, ...(old ? { general: true as const } : {}) }, steps: 0 }); if (x) c.hired.push(x.name); }
  else if (b.what === 'ships') { c.ships[side]++; const n: [number, number] = [built(c, 0), built(c, 1)]; n[side]++; c.yards = { turn: c.turn, n }; }
  else if (b.what === 'strat') c.strat[side] = b.strat;
  else c.towns[b.at].garr++;
  return true;
}
/** A night march is not kept for a battle: the army that makes it goes on tonight. Men who have fought today do not: whoever had beaten an army could go after it in the
 *  dark and beat it again, and a war began with one side gone (R752). His never could (foe.ts). */
export function nightMarch(c: Conquest, a: Army): boolean { if (c.strat[a.side] !== 'night' || a.steps > 1 || a.struck) return false; a.steps++; c.strat[a.side] = undefined; return true; }

// —— those of neither side ——
export const thirds = (c: Conquest): string[] => Object.keys(c.towns).filter((k) => c.towns[k].owner === 2);
export const WOO = 3;
/** The chance that a place of neither side comes over: how the war goes, and whom you have marched against. */
export const wooChance = (c: Conquest, side: Who, at?: string): number => clamp((at !== undefined && c.lean?.[at] !== undefined ? (c.lean[at] === side ? LEANS : -LEANS) : 0) + 0.4 + (worthOf(c, side) - worthOf(c, other(side))) * 0.012 + (side === c.me ? c.tally.won - c.tally.lost : c.tally.lost - c.tally.won) * 0.04 - c.ill[side] * 0.25, 0.08, 0.85);
export function woo(c: Conquest, side: Who, at: string): boolean | undefined {
  if (c.sent[side] || c.silver[side] < WOO || c.towns[at]?.owner !== 2 || armyAt(c, at)) return undefined;
  c.silver[side] -= WOO; c.sent[side] = true;
  const p = placeOf(c, at), ok = rand(dice(c)) < wooChance(c, side, at); did(c, side, 'woo');
  if (!ok) { say(c, { at, by: side, kind: 'refuse', text: `${p.folk ?? p.name} will wait and see`, good: side !== c.me }); return false; }
  c.towns[at].owner = side; join(c, side, at); if (masters(c, side) && !fightsOn(c, other(side))) end(c, side, 'map');
  return true;
}
function join(c: Conquest, side: Who, at: string): void {
  const p = placeOf(c, at), d = steps(c, at), a = armiesOf(c, side).filter((x) => x.units.length < CAP).sort((x, y) => (d[x.at] ?? 99) - (d[y.at] ?? 99))[0];
  if (p.sends && a) a.units.push(band(...p.sends));
  say(c, { at, by: side, kind: 'join', text: `${p.folk ?? p.name} ${plural(p.folk ?? p.name) ? 'join' : 'joins'} ${side === c.me ? 'you' : sideOf(c, side).name}${p.sends && a ? `: ${p.sends[1]} for ${shortOf(a.chief.name)}` : ''}`, good: side === c.me });
}
const plural = (t: string): boolean => /^The (?!Rhine|Dalmatian|camp )| and /.test(t);
export const say = (c: Conquest, n: News): void => { c.news.push({ ...n, text: n.text.replace(/(?<=[a-z,] )The (?=[a-z])/g, 'the ') }); if (c.news.length > 24) c.news.shift(); };

// —— the march ——
export type Way = 'move' | 'take' | 'field' | 'siege' | 'sit' | 'sea';
/** What it means to go there: an open road, a town for the taking, a battle, walls. */
export function wayTo(c: Conquest, a: Army, to: string): Way | undefined {
  const step = near(c, a.at).find((n) => n.to === to); if (!step || armyAt(c, to, a.side) || (!step.sea && shutRoad(c, a.at, to, has(a, 'march')))) return undefined;
  const t = c.towns[to], he = other(a.side);
  if (step.sea && watched(c, a.side, to)) return 'sea';
  if (armyAt(c, to, he)) return 'field';
  if (t.owner === a.side) return 'move';
  if (t.owner === 2 && placeOf(c, to).rank === 'open' && t.garr > 0) return 'field';
  return placeOf(c, to).rank === 'open' || t.garr <= 0 ? 'take' : 'sit';
}
/** The side with more ships holds the sea, and lets nobody land who has fewer; between two ports of your own you slip through, and while his ships are out burning a coast nobody watches his. */
export const watched = (c: Conquest, side: Who, to: string): boolean => c.towns[to].owner !== side && (TWISTS[c.war]?.watched?.(c, side) ?? c.ships[side] < c.ships[other(side)]) && !c.sailed?.[other(side)];
export const seaChance = (c: Conquest, side: Who): number => clamp(0.5 + (c.ships[side] - c.ships[other(side)]) * 0.11 + (TWISTS[c.war]?.sea?.(c, side) ?? 0) + seaSharp(c, side) + taughtSea(c, side), 0.08, 0.92);
/** the same on the water as on land: on Hard his captains are the better (proelium.ts SHARP) */
export function seaSharp(c: Conquest, side: Who): number { return c.level !== 'hard' ? 0 : side === c.me ? -SHARP.sea : SHARP.sea; }
export const canGo = (c: Conquest, a: Army): { to: string; way: Way }[] => (a.steps <= 0 ? [] : near(c, a.at).map((n) => ({ to: n.to, way: wayTo(c, a, n.to)! })).filter((x) => x.way));

/** The chance of an army against whatever stands at a place, for the staff and for the map. */
export function oddsAt(c: Conquest, a: Army, at: string, used: readonly Strat[] = [], /** what the other has up his sleeve, where that is known (read.ts trickOf) */ his: readonly Strat[] = []): number | undefined {
  const t = c.towns[at], he = armyAt(c, at, other(a.side));
  if (a.at !== at && near(c, a.at).some((n) => n.to === at && n.sea) && watched(c, a.side, at)) return seaChance(c, a.side);
  if (he) return chanceFor(c, a, he, t.owner === other(a.side) ? Math.min(2, t.garr) : 0, at, 'field', used, his, sally(c, a.side, at), aidEdge(c, a, at) - aidEdge(c, he, at));
  if (t.owner === a.side || t.garr <= 0) return undefined;
  const field = placeOf(c, at).rank === 'open'; return chanceFor(c, a, undefined, t.garr, at, field ? 'field' : 'siege', used, [], 0, aidFor(c, a, at, field ? 'field' : 'siege'));
}

/** The same for an army that has yet to march there: what the cold takes on the road is gone before the battle (R754). The map said 36 and the next page 29. */
export function chilled(c: Conquest, a: Army, to: string): Army { const cold = a.at === to ? 0 : tollOf(c, a, to); if (!cold) return a; const x: Army = { ...a, units: a.units.map((u) => ({ ...u })) }; thin(x, cold); return x; }
export const oddsGoing = (c: Conquest, a: Army, to: string, used: readonly Strat[] = [], his: readonly Strat[] = []): number | undefined => oddsAt(c, chilled(c, a, to), to, used, his);
/** What waits behind the water, for one who has to fight at sea first: the chance on land once he has landed, and nothing where nobody he knows of meets him on the shore (R752).
 *  The number at sea stood alone beside "Fight at sea and land", and who won at 63 was asked for his next battle at 26. `foe`: the army that he can see there. */
export function ashore(c: Conquest, a: Army, at: string, foe: Army | undefined, used: readonly Strat[] = [], his: readonly Strat[] = []): number | undefined {
  const t = c.towns[at], he = other(a.side); if (foe) return chanceFor(c, a, foe, t.owner === he ? Math.min(2, t.garr) : 0, at, 'field', [], his, sally(c, a.side, at), aidEdge(c, a, at) - aidEdge(c, foe, at));
  return t.owner === a.side || t.garr <= 0 ? undefined : chanceFor(c, { ...a, at }, undefined, t.garr, at, placeOf(c, at).rank === 'open' ? 'field' : 'siege', used, [], 0, 0);
}

/** The same army when it has done by its next turn what it can: the men who ran are back, the ranks are filled, and new bands stand in them as far
    as the silver goes; nothing, where it can raise nobody (R745). Before it marches it may do that, and a number that forgets it is a trap: he was
    beaten, stood at 86 for you, and came back at 37 with the same men and three bands more (R789b). */
export function grown(c: Conquest, a: Army): Army | undefined {
  if (!canLevy(c, a)) return undefined; const x: Army = { ...a, units: a.units.map((u) => ({ ...u, men: a.ran ? Math.min(100, u.men + STRAYS) : u.men })) }; let left = c.silver[a.side] + income(c, a.side, c.turn + 1);
  const fill = priceOf(c, { what: 'fill' }, x); if (fill && fill <= left) { left -= fill; for (const u of x.units) u.men = 100; }
  const has = sideOf(c, a.side).units, n = (k: Kind): number => x.units.filter((u) => u.k === k).length;
  while (x.units.length < CAP) {
    const k = (['guard', 'horse', 'foot'] as const).find((q) => has[q] && (q !== 'horse' || n(q) < 2) && priceOf(c, { what: 'band', kind: q }, a) <= left); if (!k) break;
    left -= priceOf(c, { what: 'band', kind: k }, a); x.units.push(band(k));
  }
  return x;
}
/** The last turn on which a side went for something that is not its own. A general who has sat still for long grows impatient (foe.ts). */
const stir = (c: Conquest, side: Who): void => { const n: [number, number] = [c.stirred?.[0] ?? 0, c.stirred?.[1] ?? 0]; n[side] = c.turn; c.stirred = n; };
/** An army goes a step. If that brings a battle, it waits in `fight` when it is yours, and is settled when it is not. */
export function march(c: Conquest, a: Army, to: string): boolean {
  const way = wayTo(c, a, to); if (!way || a.steps <= 0 || c.fight || c.phase === 'over') return false;
  a.steps--; delete a.dug; delete a.watch; a.marched = true;
  const cold = tollOf(c, a, to); if (cold) thin(a, cold);
  if (blown(c, a, to)) { a.steps = 0; did(c, a.side, 'storm'); say(c, { at: a.at, by: a.side, kind: 'snow', text: `A storm drives ${a.chief.name} back into harbour`, good: a.side !== c.me }); return true; }
  if (way === 'sea') { meet(c, a, to, 'sea'); return true; }
  arrive(c, a, to);
  return true;
}
function arrive(c: Conquest, a: Army, to: string): void {
  const t = c.towns[to], he = armyAt(c, to, other(a.side)), w = he ? undefined : lying(c, a.side, to);
  // somebody was waiting for this: he comes up, or falls on them from the side of the road
  if (w) { const lair = hides(c, w, to); w.back = w.at; w.at = to; delete w.watch; a.steps = 0; did(c, w.side, 'sprung'); meet(c, a, to, 'field', lair); return; }
  if (he || (t.owner === 2 && t.garr > 0 && placeOf(c, to).rank === 'open')) { a.steps = 0; meet(c, a, to, 'field'); return; }
  stand(c, a, to);
}
/** He is there, with nobody in the way: an open town is his, and walls are looked at from outside. */
function stand(c: Conquest, a: Army, to: string): void {
  const t = c.towns[to]; a.from = a.at; a.at = to; a.went = c.turn; if (t.owner !== a.side) stir(c, a.side); if (a.side === c.me && dashes(c, to)) did(c, c.me, 'dash');
  if (t.owner === a.side) return;
  if (placeOf(c, to).rank === 'open' || t.garr <= 0) take(c, a.side, to);
  else { a.steps = 0; a.camped = true; }
}
export function take(c: Conquest, side: Who, at: string): void {
  const p = placeOf(c, at), t = c.towns[at], was = t.owner, ate = was === 2 ? [] : c.armies.filter((a) => a.side === was && a.at !== at && eats(c, a));
  if (was === 2) c.ill[side]++;
  t.owner = side; t.garr = p.rank === 'open' ? 0 : 1; if (p.of === side) delete t.poor; else t.poor = Math.max(t.poor ?? 0, c.turn + POOR); c.silver[side] += p.rank === 'open' ? 1 : 2;
  if (side === c.me) { c.tally.taken++; c.fresh = c.turn; }
  // where a side is called after its general, it is the man who is there that takes it
  const s = sideOf(c, side), who = armyAt(c, at, side), his = side === c.me && !!c.column && !!who && who.id !== c.column.id, by = his ? shortOf(who.chief.name) : s.name === s.general.name ? who?.chief.name ?? s.name : s.name;
  say(c, { at, by: side, kind: 'take', text: `${side === c.me && !his ? 'You take' : `${by} ${by.startsWith('The ') ? 'take' : 'takes'}`} ${p.name}`, good: side === c.me });
  if (p.rank === 'seat' && p.of === was && was !== side) { const next = homeOf(c, was as Who); if (next && was === c.me) say(c, { at: next, by: was, kind: 'word', text: `Men are raised from ${placeOf(c, next).name} now, a silver dearer`, good: false }); }
  if (p.rank === 'seat' && p.of === other(side)) { const loot = Math.max(0, Math.floor(c.silver[other(side)] / 2)); /* an empty chest has nothing in it to take, and no debts either */ c.silver[other(side)] -= loot; c.silver[side] += loot; }
  // the bread that came through it comes no more, and that is told on the day and not when the first man falls down (R745)
  const starve = ate.filter((a) => c.armies.includes(a) && !eats(c, a) && (a.side === c.me || sees(c, a.at)));
  if (starve.length) say(c, { at, by: side, kind: 'hunger', text: `Bread came ${p.rank === 'seat' ? 'from' : 'through'} ${p.name.replace(/^The /, 'the ')}: ${starve.length > 1 ? `${starve.length} ${was === c.me ? 'of your' : 'of his'} armies are` : `${starve[0].chief.name} is`} cut off`, good: side === c.me });
  duxTook(c, side, at);
  TWISTS[c.war]?.took?.(c, side, at, was);
  if (masters(c, side) && !fightsOn(c, other(side))) end(c, side, 'map');
}
/** The seat of a side. */
export const seatOf = (c: Conquest, side: Who): string => Object.keys(c.towns).find((k) => placeOf(c, k).rank === 'seat' && placeOf(c, k).of === side)!;
/** The war is won with two places in three, and his seat among them. */
export const masters = (c: Conquest, side: Who): boolean => TWISTS[c.war]?.masters?.(c, side) ?? standard(c, side);
const standard = (c: Conquest, side: Who): boolean => c.towns[seatOf(c, other(side))].owner === side && held(c, side).length >= toWin(c);
/** One place more, and the war is his (or yours): the last that has to fall, when that is a seat. */
export const oneMore = (c: Conquest, side: Who): string | true | undefined => (TWISTS[c.war]?.masters ? TWISTS[c.war]?.edge?.(c, side) : held(c, side).length < toWin(c) - 1 ? undefined : c.towns[seatOf(c, other(side))].owner === side ? true : seatOf(c, other(side)));
export const toWin = (c: Conquest): number => Math.ceil(Object.keys(c.towns).length * 2 / 3);
/** The gate that he has paid for lets him in on the day he comes, but not into a capital (R765). */
export const opens = (c: Conquest, a: Army, at: string): boolean => c.strat[a.side] === 'gate' && !manyGates(c, at);
/** Storm the walls that an army stands before: ladders and engines take the time of a turn, unless a gate has been bought. */
export const canStorm = (c: Conquest, a: Army): boolean => !a.struck && (!a.camped || opens(c, a, a.at) || !!giver(c, a.side, 'engineers')) && c.towns[a.at].owner !== a.side && c.towns[a.at].garr > 0 && !c.fight;
export function storm(c: Conquest, a: Army): boolean {
  if (!canStorm(c, a)) return false; a.steps = 0; a.struck = true; meet(c, a, a.at, 'siege');
  // the gate that was bought is opened: the odds on the map counted with it, and he who came without ladders has no other way in
  if (a.side === c.me && c.strat[c.me] === 'gate' && c.fight?.kind === 'siege' && !c.fight.used.includes('gate')) playStrat(c);
  return true;
}

/** Two sides meet. */
function meet(c: Conquest, a: Army, to: string, kind: FightKind, lair = false): void { stir(c, a.side);
  const he = other(a.side), foe = armyAt(c, to, he), t = c.towns[to], garr = !foe ? t.garr : t.owner === he ? Math.min(2, t.garr) : 0, attack = a.side === c.me;
  a.struck = true;
  const base = { kind, at: to, from: a.at, attack, garr: kind === 'sea' ? 0 : garr, used: [] as Strat[], hisUsed: [] as Strat[] };
  const f: Fight = attack ? { ...base, mine: a.id, ...(foe ? { foe: foe.id } : {}), p: 0 } : { ...base, mine: foe?.id ?? -1, foe: a.id, p: 0 };
  if (lair) { f.lair = true; (attack ? f.hisUsed : f.used).push('ambush'); }
  did(c, a.side, kind); const his = c.strat[other(c.me)];
  if (kind !== 'sea' && (foe || !attack) && usable(his, kind, !attack) && his !== 'night' && !f.hisUsed.includes(his!)) { f.hisUsed.push(his!); }
  drawUp(c, f); weigh(c, f);
  // what does not touch you, or is fought by a fleet without a module, is settled at once
  const third = !attack && !foe && t.owner === 2;
  c.fight = f; delete c.off;
  if (third || (kind === 'sea' && !attack && !MODULES.sea)) settleFight(c);
}
/** Your chance, with what each has up his sleeve. */
export function weigh(c: Conquest, f: Fight, /** what it is, for one who knew his design: nobody is told */ really = false): number {
  if (f.kind === 'sea') { f.p = seaChance(c, c.me); return f.p; }
  const mine = c.armies.find((x) => x.id === f.mine), foe = c.armies.find((x) => x.id === f.foe), t = c.towns[f.at];
  // the two lines, seen or half seen, and who is on the road to help (line.ts)
  const aid = f.kind === 'field' ? aidEdge(c, mine, f.at) - aidEdge(c, foe, f.at) : f.attack ? aidFor(c, mine, f.at, f.kind) : -aidFor(c, foe, f.at, f.kind), at = (e: number): number => (f.attack ? chanceFor(c, mine, foe, f.garr ?? 0, f.at, f.kind, f.used, f.hisUsed, foe ? sally(c, c.me, f.at) : 0, aid + e)
    : 1 - chanceFor(c, foe, mine, t.owner === c.me || !mine ? (mine ? Math.min(2, t.garr) : t.garr) : 0, f.at, f.kind, f.hisUsed, f.used, mine ? sally(c, other(c.me), f.at) : 0, -aid - e)), day = (p: number): number => (f.night ? 1 / (1 + Math.exp(-Math.log(p / (1 - p)) * NIGHT)) : p);
  if (really) return day(at(lineEdge(c, f, true)[0][0]));
  f.p = day(lineEdge(c, f).reduce((n, [e, w]) => n + at(e) * w, 0));
  return f.p;
}
/** In the dark nobody is as strong as he was by day: a night attack brings any odds nearer to even. */
export const NIGHT = 0.5;
export const canNight = (c: Conquest): boolean => { const f = c.fight; return !!f && f.kind === 'field' && f.attack && f.foe !== undefined && !f.a; };
export function byNight(c: Conquest): void { const f = c.fight; if (!f || !canNight(c)) return; if (f.night) delete f.night; else f.night = true; weigh(c, f); }
/** He came this turn, and has no ladders: it is the gate or nothing. */
export const noLadders = (c: Conquest, a: Army | undefined): boolean => !!a?.camped && !giver(c, a.side, 'engineers');
/** What the staff say of a battle before the men are drawn up: a common line. What your own line adds nobody tells you before the first blow (R745), or there would be nothing to choose. */
export function evenly(c: Conquest, f: Fight): Fight { if (!f.line || f.line.shape === 'even') return f; const x: Fight = { ...f, line: { at: arrange(menInLine(c, f), 'even'), shape: 'even' } }; weigh(c, x); return x; }
/** What a way of standing is worth beside an even line, in points of the chance: at the worst and at the best of what he may mean to do, as far as he can be seen (R789b). Six buttons
 *  moved no number at all, and nobody knew that they mattered. One number would be the answer to look for: two of them say what is staked. Nothing, where he cannot be judged. */
export function lineWorth(c: Conquest, f: Fight, at: readonly number[]): [worst: number, best: number] | undefined {
  const l = c.two ? undefined : f.his?.may?.filter((x) => x.w >= 0.06); if (!f.line || !l?.length) return undefined;
  const p = (own: readonly number[], m: (typeof l)[number]): number => weigh(c, { ...f, line: { at: [...own], shape: 'own' }, his: { ...f.his!, may: [m] } }), even = arrange(menInLine(c, f), 'even'), d = l.map((m) => Math.round((p(at, m) - p(even, m)) * 100));
  return [Math.min(...d), Math.max(...d)];
}
/** Use the trick in hand, or keep it. */
export function playStrat(c: Conquest): void {
  const f = c.fight, x = c.strat[c.me]; if (!f || f.a || f.x) return;
  const own: Strat[] = f.lair && !f.attack ? ['ambush'] : [], me = c.armies.find((a) => a.id === f.mine); if (f.used.includes('gate') && noLadders(c, me)) return;
  if (f.used.length > own.length) f.used = own; else if (usable(x, f.kind, f.attack) && !own.includes(x!)) f.used = [...own, x!];
  weigh(c, f);
}
/** Where a beaten or a careful army goes: the nearest town of its own beside it with room. */
export function refuge(c: Conquest, a: Army, not?: string): string | undefined {
  const l = near(c, a.at).filter((n) => n.to !== not && (c.towns[n.to].owner === a.side || (!!TWISTS[c.war]?.wild?.(c, a.side) && !n.sea && (c.towns[n.to].garr <= 0 || c.towns[n.to].owner === 2))) && !armyAt(c, n.to)), f = fed(c, a.side);
  if (a.back && !armyAt(c, a.back)) return a.back;
  return l.sort((x, y) => Number(x.sea) - Number(y.sea) || Number(f.has(y.to)) - Number(f.has(x.to)) || placeOf(c, y.to).worth - placeOf(c, x.to).worth)[0]?.to;
}
/** He may give the place up before a blow is struck. */
export const canYield = (c: Conquest): boolean => { const f = c.fight, a = f && c.armies.find((x) => x.id === f.mine); return !!f && !f.attack && !!a && !f.a && !f.x && f.kind === 'field' && !!refuge(c, a, f.from); };
export function yieldGround(c: Conquest): void {
  const f = c.fight; if (!f || !canYield(c)) return;
  const a = c.armies.find((x) => x.id === f.mine)!, he = c.armies.find((x) => x.id === f.foe)!, to = refuge(c, a, f.from)!;
  a.at = to; delete a.back; delete a.dug; delete c.fight; say(c, { at: to, by: c.me, kind: 'battle', text: `${a.chief.name} falls back on ${placeOf(c, to).name}`, good: false }); stand(c, he, f.at);
}

/** Who has walked into an ambush can cut his way back to where he came from, at a price. */
export const CUT = 0.25;
export const canCut = (c: Conquest): boolean => { const f = c.fight; return !!f?.lair && f.attack && !f.a && !f.x; };
export function cutBack(c: Conquest): void {
  const f = c.fight; if (!f || !canCut(c)) return;
  const a = c.armies.find((x) => x.id === f.mine)!, he = c.armies.find((x) => x.id === f.foe)!; delete c.fight; thin(a, CUT);
  if (he.back && !armyAt(c, he.back)) he.at = he.back; delete he.back;
  say(c, { at: a.at, by: other(c.me), kind: 'battle', text: `${a.chief.name} cuts his way back to ${placeOf(c, a.at).name}`, good: false });
}

/** The sea is won, and who waits on the shore is too many: the ships are still there, and nobody has to go up the beach. The day is gone (R752).
 *  Whoever had won at sea at 92 in a hundred stood before an army at 8, and there was no way back. Out of an ambush there is only the way that costs men. */
export const canSail = (c: Conquest): boolean => !!c.fight?.ashore && !c.fight.a && !c.fight.x;
export function sailHome(c: Conquest): void {
  const f = c.fight; if (!f || !canSail(c)) return;
  const a = c.armies.find((x) => x.id === f.mine)!, he = c.armies.find((x) => x.id === f.foe); delete c.fight; a.steps = 0;
  if (he?.back && !armyAt(c, he.back)) he.at = he.back; if (he) delete he.back;
  say(c, { at: a.at, by: c.me, kind: 'landing', text: `${a.chief.name} sails back to ${placeOf(c, a.at).name}` });
}

/** Who came to fight may think better of it when he sees what stands there: nobody is lost, but the turn is (R764). Out of an ambush, or off a
 *  shore that was won, there are ways of their own. */
export const canTurn = (c: Conquest): boolean => { const f = c.fight; return !!f?.attack && !f.lair && !f.fleet && !f.ashore && !f.a && !f.x && c.armies.some((x) => x.id === f.mine); };
export function turnBack(c: Conquest): void {
  const f = c.fight; if (!f || !canTurn(c)) return;
  const a = c.armies.find((x) => x.id === f.mine)!, walls = a.at === f.at; delete c.fight; a.steps = 0; a.struck = true; c.off = true;
  say(c, { at: a.at, by: c.me, kind: 'battle', text: walls ? `${a.chief.name} calls off the storm of ${placeOf(c, f.at).name}` : `${a.chief.name} turns back before ${placeOf(c, f.at).name}`, good: false });
}

/** The game that this battle is played as: the field, or the module for it. */
/** A legate's first fight is against men who came for cattle (R806): with no order at all four in five are won, and with some attention nearly every one. */
const RAW = 0.88;
export function openFight(c: Conquest): void {
  const f = c.fight; if (!f || f.a || f.x) return;
  if (f.kind === 'field' && f.line && f.line.shape !== 'even') f.plain = evenly(c, f).p;
  spend(c, f); remember(c, f);
  // before the first blow the staff try it: the enemy is as good as makes the odds that were said come true
  const m = f.kind === 'field' ? undefined : MODULES[f.kind];
  if (m) { f.x = m.begin(dice(c), c, f); wakeFoe(c, f, f.x as Obsidio, f.kind as 'siege'); f.t0 = m.at(f.x).tide; } else { const a = setField(c, f); const p = f.his?.may ? clamp(weigh(c, f, true), 0.05, 0.95) : f.p; f.a = weighFoe('field', p, (q) => { const x = JSON.parse(JSON.stringify(a)) as Acies; for (const b of x.foe) b.q *= q; return x; }, c.level); wakeFoe(c, f, f.a, 'field'); if (green(c)) for (const b of f.a.foe) b.q *= RAW; if (!c.two && (c.level === 'easy' || isFirst(c) || green(c))) f.a.own = OWN_SENSE; /* 97 in a hundred was said to him, and whoever ordered the middle alone won 39 (R789) */ f.t0 = foretold('field', f.a); }
}
/** What was bought is used up; an ambush that was only a good place is not. */
function spend(c: Conquest, f: Fight): void { if (f.used.includes('gate')) did(c, c.me, 'bribe'); if (f.hisUsed.includes('gate')) did(c, other(c.me), 'bribe'); const n = (mine: boolean): number => (f.lair && f.attack !== mine ? 1 : 0); for (const [w, l, own] of [[c.me, f.used, n(true)], [other(c.me), f.hisUsed, n(false)]] as const) if (l.length > own) { if (c.strat[w] === 'ambush') did(c, w, 'laid'); c.strat[w] = undefined; } }
/** An army whose last men ran in the evening is off the map, and with the last army the war (after.ts). */
export function sweep(c: Conquest): void { c.armies = c.armies.filter((a) => a.units.length); if (c.phase !== 'over') armiesGone(c); }
/** The bodies on the field lose fewer men in seven turns than the staff reckon for such a day, and a war is won by what the days leave behind: whoever had to destroy
 *  an army did it by the button and not by hand. So a day by hand costs the enemy what the staff's day costs him, and one's own men, who are looked after, a little less (R743). */
const BLOOD = { mine: 1.3, foe: 1.4 };
const bloody = (x: Cost, k: number): Cost => ({ mid: Math.min(0.9, x.mid * k), wing: Math.min(0.9, x.wing * k) });
/** The end of a battle that was played. */
export function closeFight(c: Conquest): Result | undefined {
  const f = c.fight; if (!f) return undefined;
  if (f.a?.over) { const x = costOfField(f.a); return finish(c, f.a.over === 'won', bloody(x.mine, BLOOD.mine), bloody(x.foe, BLOOD.foe)); }
  const m = f.kind === 'field' ? undefined : MODULES[f.kind], won = f.x && m ? m.over(f.x) : undefined;
  return won && m ? (({ mine, foe }) => finish(c, won === 'won', mine, foe))(m.cost(f.x)) : undefined;
}
/** Whoever is before a wall may break off when he has seen enough (R765): from the second round on. It is a day lost, with the men that it has cost by then;
 *  and the garrison is the smaller for it only if his storm has thinned it, or a wall could be worn away by coming and going. */
export const canLift = (c: Conquest): boolean => { const f = c.fight, o = f?.x as Obsidio | undefined; return !!f && f.kind === 'siege' && f.attack && f.mine !== undefined && !c.two && !!o && !o.over && o.turn > 1 && !f.o; };
export function lift(c: Conquest): Result | undefined { if (!canLift(c)) return undefined; const f = c.fight!, x = MODULES.siege!.cost(f.x); if (x.foe.mid < 0.3) f.lifted = true; return finish(c, false, x.mine, x.foe); }
/** ...and of one that was left to the staff: from where it stands now, if it was begun. */
const logit = (p: number): number => Math.log(clamp(p, 0.02, 0.98) / (1 - clamp(p, 0.02, 0.98)));
/** What the staff would say now, with the battle half fought: how many of the ends from here are his (augur.ts), and less and less by what was thought before it. */
const WORN = 2;
export function chanceNow(c: Conquest): number {
  const f = c.fight; if (!f) return 0.5;
  // what his own line is worth shows with the first blow and not before it: whoever saw 79 where the staff had said 64 settled there and then, and whoever saw 50 fought on (R769)
  if (f.a && f.a.turn === 1 && !f.a.over && f.plain !== undefined) return f.plain;
  const m = f.x && f.kind !== 'field' ? MODULES[f.kind]?.at(f.x) : undefined, at = f.a ? { tide: foretold('field', f.a), turn: f.a.turn, of: f.a.of } : m; if (!at) return f.p;
  // one good or bad turn early in the day is not the day: it counts for more the later it is (tests/r743.test.ts: the odds stay true, and seldom move by more than 25 in a turn)
  // ...and the more so the more men it has cost him: an army half gone by the third round was still promised what it had at dawn, and could be left to the staff at ten in a hundred too much (R752)
  const gone = f.x ? MODULES[f.kind as 'siege' | 'sea']?.cost(f.x).mine.mid ?? 0 : 0;
  const d = Math.min(1, Math.max((at.turn - 1) / (at.of - (f.kind === 'siege' && f.attack ? 1 : 0) /* on the last round before a wall it counts alone (R747) */), WORN * gone)), k = (f.kind === 'field' ? 0.3 : 0.45) + 0.55 * d, was = logit(f.p); return clamp(1 / (1 + Math.exp(-(k * logit(at.tide) + (1 - k) * was - k * (1 - d) * (logit(f.t0 ?? 0.5) - was)))), 0.02, 0.98);
}
/** From the third turn on a day that stands at 95 in a hundred is his, and he may end it: nobody plays out four turns of a chase, or loses one to the dice of the button (R771). */
export const DONE = 0.95;
export const dayDone = (c: Conquest): boolean => { const f = c.fight, t = f?.a?.turn ?? (f?.x && f.kind !== 'field' ? MODULES[f.kind]?.at(f.x).turn : undefined); return t !== undefined && t >= 3 && chanceNow(c) >= DONE; };
export function settleFight(c: Conquest, p = chanceNow(c)): Result | undefined {
  const f = c.fight; if (!f) return undefined;
  if (!f.a && !f.x) { spend(c, f); remember(c, f); }
  const r = rollDay(c, p), had = f.a ? costOfField(f.a) : f.x && f.kind !== 'field' ? MODULES[f.kind]?.cost(f.x) /* who fell before a wall or on the water is not alive again because the staff end the day (R752) */ : undefined, more = (x: Cost, y?: Cost): Cost => (y ? { mid: Math.max(x.mid, y.mid), wing: Math.max(x.wing, y.wing) } : x);
  return finish(c, r.won, more(r.mine, had?.mine), more(r.foe, had?.foe));
}
export interface Result { won: boolean; at: string; kind: FightKind; /** bands lost on either side, and the men that are left to each out of what they had */ bands: number; hisBands: number; men: number; his: number; silver: number; /** the place changed hands */ taken?: boolean; destroyed?: 'mine' | 'his'; fell?: string; /** a sea battle: the ships that the beaten side lost */ sunk?: number; /** the two armies, and whether it was dark: for what is done in the evening (after.ts) */ mine?: number; foe?: number; night?: true; /** names won and lost, wounds and prisoners (honours.ts) */ honour?: Honour }
const menOf = (a: Army | undefined): number => a?.units.reduce((n, u) => n + u.men, 0) ?? 0;
/** a beaten landing: a third of the men, and every band that was thin already */
const SUNK: Cost = { mid: 0.45, wing: 0.45 };
export const seaToll = (a: Army): number => { const x = { ...a, units: a.units.map((u) => ({ ...u })) }; return bleed(x, SUNK, true); };
function finish(c: Conquest, won: boolean, mineCost: Cost, foeCost: Cost): Result {
  const f = c.fight!, me = c.armies.find((x) => x.id === f.mine), foe = c.armies.find((x) => x.id === f.foe), he = other(c.me), t = c.towns[f.at], ownerWas = t.owner;
  delete c.fight;
  if (f.fleet) return fleetOver(c, f, won, say);
  const was = [me, foe].filter((x): x is Army => !!x).map(before);
  // strong ends close behind a beaten line, and men who were kept back are still there in the evening (line.ts)
  if (f.line?.shape === 'wings' && won && foe) foeCost = { mid: Math.min(1, foeCost.mid + 0.16), wing: Math.min(1, foeCost.wing + 0.16) };
  if (f.line?.shape === 'back') mineCost = { mid: mineCost.mid * 0.72, wing: mineCost.wing * 0.85 };
  told(c, f);
  if (c.column && f.mine === c.column.id && (foe || (f.garr ?? 0) >= 2)) { if (won) c.column.won++; else c.column.lost++; }
  const m0 = me ? menOf(me) : t.garr * 85, h0 = foe ? menOf(foe) : (f.garr ?? 0) * 85, r: Result = { won, at: f.at, kind: f.kind, bands: 0, hisBands: 0, men: 0, his: 0, silver: 0, ...(me ? { mine: me.id } : {}), ...(foe ? { foe: foe.id } : {}), ...(f.night ? { night: true as const } : {}) };
  if (f.kind === 'sea') {
    const [a, k] = f.attack ? [me!, won] : [foe!, !won], loser = k ? other(a.side) : a.side;
    r.sunk = Math.min(2, c.ships[loser]); c.ships[loser] -= r.sunk; beatenAtSea(c, loser); if (won) c.tally.won++; else c.tally.lost++;
    // the men who go down with the ships are counted like all others, and an army that is gone is said to be (R787)
    const n = a.units.length, gone = (): void => { const m = n - a.units.length; if (a.side === c.me) { r.bands += m; c.tally.bands += m; } else { r.hisBands += m; c.tally.hisBands += m; } if (!a.units.length) { r.destroyed = a.side === c.me ? 'mine' : 'his'; armyFell(c, a.side); } };
    if (!k) { bleed(a, SUNK, true); gone(); say(c, { at: f.at, by: a.side, kind: 'landing', text: a.units.length ? `${a.chief.name} is beaten back to his ships` : `${a.chief.name}'s army is at the bottom of the sea`, good: a.side !== c.me }); drop(c, a); a.steps = 0; }
    else { const drowned = f.x ? clamp((f.attack ? mineCost : foeCost).mid * 0.35, 0.03, 0.2) : 0.12; bleed(a, { mid: drowned, wing: drowned }, false); gone(); if (a.units.length) { arrive(c, a, f.at); const g = c.fight as Fight | undefined; if (g && g.attack && !g.lair) g.ashore = true; if (a.camped && !c.fight && (opens(c, a, a.at) || giver(c, a.side, 'engineers'))) delete a.struck; /* the gate that was paid for opens tonight to men who come off the ships too (R752) */ } else drop(c, a); }
    r.men = me && m0 ? menOf(me) / m0 : 1; r.his = foe && h0 ? menOf(foe) / h0 : 1; /* ships alone, without an army: nobody is missing */ duxAfter(c, f, r, me, foe); if (c.phase !== 'over') armiesGone(c); return r;
  }
  // he against people of neither side: it is no battle of yours, whoever has the better of it
  const third = !f.attack && !me && ownerWas === 2;
  const real = !!foe || (f.garr ?? 0) >= 2;
  if (me) r.bands = bleed(me, mineCost, !won); else t.garr = Math.max(0, t.garr - (won ? (rand(dice(c)) < 0.6 ? 1 : 0) : 9));
  if (foe) r.hisBands = bleed(foe, foeCost, won); else if (won) r.hisBands = f.garr ?? 0; else if (!f.lifted && t.garr > 1 && rand(dice(c)) < 0.65) { t.garr--; r.hisBands = 1; }
  if (real && !third) { if (won) c.fresh = c.turn; else delete c.fresh; }
  if (!third) { c.tally.bands += r.bands; c.tally.hisBands += r.hisBands; if (won) c.tally.won++; else c.tally.lost++; }
  const had = c.silver[c.me]; if (real && !(third && won)) { const pay = f.kind === 'siege' ? 1 : 3; c.silver[won ? c.me : he] += pay; if (won) r.silver = pay; }
  if (me && me.chief.health <= 0) { r.fell = me.chief.name; if (me.id === c.column?.id) c.column.fell = true; if (me.chief.general) c.hired.push(`+${me.chief.name}`); me.chief = me.aide ? leads(me.aide) : { name: 'A tribune', health: 100 }; delete me.aide; }
  r.men = me ? (m0 ? menOf(me) / m0 : 0) : won ? 1 : 0; r.his = foe ? (h0 ? menOf(foe) / h0 : 0) : won ? 0 : 1;
  // who has the ground, and where the other goes
  const winner = won ? me : foe, loser = won ? foe : me, came = f.attack ? c.me : he, side: Who = won ? c.me : he;
  if (third) { const p = placeOf(c, f.at), folk = p.folk ?? p.name; say(c, { at: f.at, by: won ? 2 : he, kind: 'battle', text: won ? `${folk} ${plural(folk) ? 'throw' : 'throws'} ${foe!.chief.name} back` : `${foe!.chief.name} beats ${folk.replace(/^The /, 'the ')}`, good: won }); }
  else say(c, { at: f.at, by: side, kind: 'battle', text: `${c.column && f.mine !== c.column.id ? `${me ? me.chief.name : 'The garrison'} ${won ? 'wins' : 'loses'}` : won ? 'You win' : 'You lose'} at ${placeOf(c, f.at).name}`, good: won });
  if (loser) {
    const left = loser.units.length; if (loser.at === f.at || (!left && slipsOff(c, loser))) flee(c, loser, f.from); drop(c, loser); if (real) { loser.ran = true; loser.beaten = { at: f.at, on: c.turn }; }
    // what the evening shows is what is left when the running is over: he who slipped away with half his bands has lost the other half
    const off = c.armies.includes(loser) ? left - loser.units.length : 0; if (off > 0) { if (won) { r.hisBands += off; if (!third) c.tally.hisBands += off; } else { r.bands += off; c.tally.bands += off; } }
    if (won) r.his = h0 ? menOf(loser) / h0 : 0; else r.men = m0 ? menOf(loser) / m0 : 0;
    // an army that is shut in is lost to the last band, and is counted so
    if (!c.armies.includes(loser)) { r.destroyed = won ? 'his' : 'mine'; armyFell(c, loser.side); if (won) { r.hisBands += left; if (!third) c.tally.hisBands += left; } else { r.bands += left; c.tally.bands += left; } }
  }
  if (winner) drop(c, winner);
  if (me && foe) TWISTS[c.war]?.beat?.(c, won ? c.me : he, winner, loser);
  if (side === came && c.phase !== 'over') { if (f.kind === 'siege') { t.garr = 0; take(c, side, f.at); } else if (winner && c.armies.includes(winner)) { if (!foe && f.attack) t.garr = 0; stand(c, winner, f.at); if (winner.camped && opens(c, winner, winner.at)) delete winner.struck; /* the gate was bought for tonight, whoever lay before it (R777) */ } }
  if (c.towns[f.at].owner !== ownerWas) r.taken = true;
  if (r.silver) r.silver = Math.max(r.silver, c.silver[c.me] - had); // the town's own silver comes with the town, and is told with it
  // an army that came out to meet him goes back to where it lay
  for (const a of [winner, loser]) if (a?.back) { if (a === winner && a.at === f.at && !armyAt(c, a.back)) a.at = a.back; delete a.back; }
  const bands0 = me?.units.length, h = aftermath(c, f, winner, loser, was, say); if (Object.keys(h).length) r.honour = h; if (me && m0 && c.armies.includes(me) && me.units.length === bands0) r.men = Math.min(1, menOf(me) / m0); /* whoever's wounds were bound the same night counts too, but not a band that has joined them */
  duxAfter(c, f, r, me, foe);
  armiesGone(c, r.destroyed === 'his' ? loser?.chief.name : undefined);
  return r;
}
const slipsOff = (c: Conquest, a: Army, not?: string): string | undefined => TWISTS[c.war]?.slips?.(c, a, not);
/** The nearest place of his own on the coast, without an army in it, for men who are taken off a shore: the port that they sailed from is often full. */
function harbour(c: Conquest, a: Army): string | undefined { const wet = (k: string): boolean => near(c, k).some((n) => n.sea), d = steps(c, a.at); return wet(a.at) ? Object.keys(c.towns).filter((k) => k !== a.at && c.towns[k].owner === a.side && !armyAt(c, k) && wet(k)).sort((x, y) => (d[x] ?? 99) - (d[y] ?? 99))[0] : undefined; }
function flee(c: Conquest, a: Army, not?: string): void {
  const by0 = refuge(c, a, not) ? undefined : slipsOff(c, a, not); if (by0) {
    a.units = a.units.length ? a.units.slice().sort((x, y) => y.men - x.men).slice(0, Math.max(2, Math.ceil(a.units.length / 2))) : [{ ...band('guard'), men: 50 }]; a.from = a.at; a.at = by0; a.went = c.turn; a.steps = 0; delete a.dug; delete a.camped; delete a.struck;
    if (c.towns[by0].owner !== a.side) { c.towns[by0].owner = a.side; c.towns[by0].garr = 0; }
    say(c, { at: by0, by: a.side, kind: 'battle', text: `${a.chief.name} slips past by night, with half his men, to ${placeOf(c, by0).name}`, good: a.side === c.me }); return;
  }
  const by = refuge(c, a, not) ?? refuge(c, a), off = !by && c.turn < firmOf(c) ? farRefuge(c, a.side, a.at) : undefined, to = by ?? off; delete a.dug;
  // who has no road left, but the sea at his back and his own ships on it, is taken off with half his bands (R785): a landing that was beaten used to be lost to the last man
  const port = !by && c.ships[a.side] > 0 && c.ships[a.side] >= c.ships[other(a.side)] ? harbour(c, a) : undefined;
  if (port && a.units.length > 1) { a.units = a.units.slice().sort((x, y) => y.men - x.men).slice(0, Math.ceil(a.units.length / 2)); a.from = a.at; a.at = port; a.went = c.turn; a.steps = 0; say(c, { at: port, by: a.side, kind: 'battle', text: `The ships take ${a.chief.name} off, with half his men`, good: a.side === c.me }); return; }
  // in the first turns nobody is shut in for good: he gets away by night, and leaves half his bands behind
  if (off && a.units.length) { a.units = a.units.slice().sort((x, y) => y.men - x.men).slice(0, Math.max(1, Math.ceil(a.units.length / 2))); say(c, { at: off, by: a.side, kind: 'battle', text: `${a.chief.name} slips away to ${placeOf(c, off).name} with half his men`, good: a.side !== c.me }); }
  if (to) { a.from = a.at; a.at = to; a.went = c.turn; a.steps = 0; if (c.towns[to].owner !== a.side) { c.towns[to].owner = a.side; c.towns[to].garr = 0; } } else { a.units = []; say(c, { at: a.at, by: a.side, kind: 'battle', text: `${a.chief.name} has nowhere to go: his army surrenders`, good: a.side !== c.me }); }
}
/** An army without men is off the map. */
function drop(c: Conquest, a: Army): void { if (!a.units.length) c.armies = c.armies.filter((x) => x !== a); }
/** Why a side without an army raises no other: "no silver" was said to men with a hundred of it and no walled town that a road still fed (R848). */
export const noOther = (c: Conquest, side: Who): string => (c.silver[side] + income(c, side) * 2 >= 7 ? 'You have no army left, and no walled town to raise one in.' : 'You have no army left, and no silver for another.');
function armiesGone(c: Conquest, /** he was beaten just now, and his army with him */ beaten?: string): void { const own = TWISTS[c.war]?.gone?.(c); if (own !== undefined && !fightsOn(c, other(own), true)) end(c, own, 'army'); for (const w of [0, 1] as const) if (!armiesOf(c, w).length && !(c.silver[w] + income(c, w) * 2 >= 7 && musters(c, w).length) && !fightsOn(c, w, true, beaten)) end(c, other(w), 'army'); }
/** Nobody gives in at the beginning of a war. A side that would have lost it before this turn calls up every man it has, and fights on; what has been won must be held until then. */
export const FIRM = 7;
/** ...but a war in a life is as long as it is: a small people beaten in its one valley does not fight on for a year. */
export const firmOf = (c: Conquest): number => (war(c).months ? 0 : FIRM);
/** The nearest place without an army where a beaten side can stand: its own, then (for men who live off the country) anybody's open one. */
function farRefuge(c: Conquest, side: Who, from: string, any = false): string | undefined {
  const d = steps(c, from), wild = any || !!TWISTS[c.war]?.wild?.(c, side), own = (k: string): number => Number(c.towns[k].owner === side);
  return Object.keys(c.towns).filter((k) => k !== from && !armyAt(c, k) && (own(k) || (wild && placeOf(c, k).rank !== 'seat' && c.towns[k].garr <= 0))).sort((x, y) => own(y) - own(x) || (d[x] ?? 99) - (d[y] ?? 99))[0];
}
export function fightsOn(c: Conquest, side: Who, bare = false, /** whose army is no more since today: another man leads the new one, and he himself is not back within the hour (R768) */ was?: string): boolean {
  if (c.turn >= firmOf(c)) return false;
  const n = ((c.levies ??= [0, 0])[side]);
  if (!bare && !n) say(c, { at: seatOf(c, other(side)), by: side, kind: 'word', text: side === c.me ? `The war is not lost: take a place back before turn ${FIRM}` : `Hold what you have until turn ${FIRM}, and it is won`, good: side !== c.me });
  if (n && !bare) return true;
  const s = sideOf(c, side), g = s.general, seat = seatOf(c, side), at = !armyAt(c, seat) && c.towns[seat].owner === side ? seat : farRefuge(c, side, seat) ?? (bare ? farRefuge(c, side, seat, true) : undefined), led = c.armies.some((a) => a.chief.name === g.name) || (!!was && was === g.name && !TWISTS[c.war]?.gone) || (!TWISTS[c.war]?.gone && !!c.held?.some((q) => q.name === g.name));
  c.levies[side]++; if (!at || armiesOf(c, side).length >= MOST_ARMIES) return (!bare && !isFirst(c)) || !!armiesOf(c, side).length; // nowhere to stand is not the end yet: armiesGone finds him a place
  const old = !led && ((g.from ?? -999) <= yearAt(c) || !!TWISTS[c.war]?.gone), x = old ? g : offered(c, side)[0];
  if (old) { c.hired = c.hired.filter((q) => q !== `+${g.name}`); if (c.held) c.held = c.held.filter((q) => q.name !== g.name); c.asks = c.asks?.filter((q) => q.who !== g.name); }
  const units = (['foot', 'foot', 'foot', 'foot', s.units.horse ? 'horse' : 'foot', s.units.guard ? 'guard' : 'foot'] as const).slice(0, n ? 4 : 6).map((k) => band(k));
  c.armies.push({ id: c.next++, side, at, units, chief: { name: x?.name ?? standIn(c, side), ...(x ? { gift: x.gift } : {}), health: 100, ...(old ? { general: true as const } : {}) }, steps: 0 }); if (x && !old) c.hired.push(x.name);
  const rises = c.towns[at].owner !== side; if (rises) { c.towns[at].owner = side; c.towns[at].garr = 0; } did(c, side, 'levy');
  say(c, { at, by: side, kind: 'join', text: `${s.name} ${/^The /.test(s.name) ? 'call' : 'calls'} up every man: ${units.length} bands at ${placeOf(c, at).name}${rises ? ', now theirs' : old ? `, under ${shortOf(g.name)}` : ''}`, good: side === c.me });
  return true;
}
export function end(c: Conquest, w: Who, how: Conquest['how']): void { if (c.phase === 'over') return; delete c.asks; c.phase = 'over'; c.won = w; c.how = how; c.queue = []; c.plan = []; c.tally.turns = c.turn; if (!c.two) c.due = true; }

// —— the turn ——
/** What a side finds when its turn begins: silver, bread, new men on the walls, and hunger inside the walls it stands before. */
export function wake(c: Conquest, side: Who): void {
  duxWake(c, side);
  dawn(c, side, say); if (c.sailed) c.sailed[side] = false;
  TWISTS[c.war]?.wake?.(c, side);
  c.silver[side] += income(c, side) + (side !== c.me ? { easy: -1, even: 0, hard: 0 }[c.level] : 0); c.sent[side] = false;
  const f = fed(c, side);
  for (const k of held(c, side)) { const t = c.towns[k], p = placeOf(c, k); if (p.rank !== 'open' && t.garr < (p.men ?? FULL[p.rank] - 1) && f.has(k) && !armyAt(c, k, other(side)) && c.turn % 2 === 0) t.garr++; }
  for (const a of armiesOf(c, side)) {
    a.steps = has(a, 'march') ? 2 : 1; delete a.struck; delete a.camped; if (a.chief.health > 0) a.chief.health = Math.min(100, a.chief.health + 12); if (a.aide?.health) { a.aide.health += 12; if (a.aide.health >= 100) delete a.aide.health; }
    if (eats(c, a, a.at, f)) delete a.hungry; else { a.hungry = (a.hungry ?? 0) + 1; for (const u of a.units) u.men = Math.round(u.men * 0.86); a.units = a.units.filter((u) => u.men >= 30); if (side === c.me || c.two || sees(c, a.at)) /* of an army that nobody sees nobody knows it (R789b) */ say(c, { at: a.at, by: side, kind: 'hunger', text: a.units.length ? `The men of ${a.chief.name} are hungry` : `The army of ${a.chief.name} has starved: nobody is left`, good: side !== c.me }); drop(c, a); if (!a.units.length) continue; }
    if (a.ran) { delete a.ran; if (!a.hungry && c.towns[a.at].owner === side) back(c, a); }
    const t = c.towns[a.at];
    if (t.owner !== side && t.garr > 0) { t.garr--; if (t.garr <= 0) { say(c, { at: a.at, by: side, kind: 'starve', text: `Hunger opens the gates of ${placeOf(c, a.at).name}`, good: side === c.me }); take(c, side, a.at); if ((c.phase as string) === 'over') return; } }
  }
  armiesGone(c);
}
/** Men who ran find their way back to the standards, where these stand in a town of their own that is fed (R766): a beaten army used to be hit again and again with nothing between. It is so for both sides. */
export const STRAYS = 14;
function back(c: Conquest, a: Army): void { const was = menOf(a); for (const u of a.units) u.men = Math.min(100, u.men + STRAYS); if (menOf(a) - was >= STRAYS && (a.side === c.me || c.two || sees(c, a.at))) say(c, { at: a.at, by: a.side, kind: 'word', text: `Men who ran come back to ${a.chief.name}`, good: a.side === c.me }); }
/** After his last step: the next turn is yours, or the war is over with its last season. */
export function nextTurn(c: Conquest): void {
  if (c.phase === 'over') return;
  if (c.turn >= c.of) { const m = held(c, 0).length, h = held(c, 1).length, own = TWISTS[c.war]?.last?.(c); end(c, own !== undefined ? own : m === h ? other(c.me) : m > h ? 0 : 1, 'end'); return; }
  closeAsks(c); c.turn++; c.phase = 'mine'; if (c.turn === FIRM) for (const w of [0, 1] as const) if (masters(c, w)) return end(c, w, 'map');
  wake(c, c.me); if ((c.phase as string) !== 'over') { befall(c); morning(c); look(c); }
}
