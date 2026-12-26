// Conquest: what an army can do besides marching (R735). It digs in where it stands; it goes a step farther than men can go,
// and is tired; it burns a neighbouring country for its silver, and is hated for it; it watches the road to a neighbouring
// place, to cover it or to lie in wait there; it sends half of itself away, or joins another. Each takes the place of a march,
// so that an army does one thing in a turn. Either side has the same six, and they come in one after another.
import { shutRoad } from './boons';
import { thin, tollOf } from './seasons';
import { armiesOf, armyAt, CAP, did, fit, has, leads, near, other, placeOf, seasonAt, type Army, type Conquest, type News, type Unit, type Who } from './state';
import { standIn } from './proelium';

export type Deed = 'dig' | 'force' | 'raid' | 'watch' | 'split' | 'join';
/** The turn from which each can be done: a war begins with marching. */
export const SINCE: Record<Deed, number> = { dig: 2, force: 3, raid: 3, watch: 4, join: 4, split: 5 };
const now = (c: Conquest, d: Deed): boolean => c.turn >= SINCE[d];
type Say = (c: Conquest, n: News) => void;

/** What the state of an army adds to it in a battle, or takes: `stands` when the other comes to it. */
export const DUG = 0.06, ROCK = 0.03, TIRED = 0.05, SHAKEN = 0.04, NAMED = 0.025;
export function bearing(a: Army | undefined, stands: boolean): number {
  if (!a) return 1;
  let e = NAMED * Math.min(2, a.units.filter((u) => u.title).length);
  if (stands && a.dug) e += DUG + (has(a, 'rock') ? ROCK : 0);
  if (a.tired) e -= TIRED; if (a.shaken) e -= SHAKEN;
  return Math.exp(e);
}
const idle = (c: Conquest, a: Army): boolean => a.steps > 0 && !a.struck && !c.fight;
const byRoad = (c: Conquest, a: Army, to: string): boolean => near(c, a.at).some((n) => n.to === to && !n.sea) && !shutRoad(c, a.at, to, has(a, 'march'));

/** An army that comes to relieve a town of its own is helped from the walls: this many bands come out of the gate. */
export const sally = (c: Conquest, side: Who, at: string): number => (c.towns[at].owner === side ? Math.min(2, c.towns[at].garr) : 0);

// —— dig in: whoever comes has the worse of it, until the army moves ——
export const canDig = (c: Conquest, a: Army): boolean => now(c, 'dig') && idle(c, a) && !a.dug;
export function dig(c: Conquest, a: Army): boolean { if (!canDig(c, a)) return false; a.dug = true; a.steps = 0; did(c, a.side, 'dig'); return true; }

// —— force the road: a step more, and tired until his turn is over ——
export const FORCED = 0.05;
export const canForce = (c: Conquest, a: Army): boolean => now(c, 'force') && a.steps <= 0 && !!a.marched && !a.struck && !a.camped && !a.tired && !a.watch && !c.fight;
export function force(c: Conquest, a: Army): boolean { if (!canForce(c, a)) return false; a.steps = 1; a.tired = true; thin(a, FORCED); did(c, a.side, 'force'); return true; }

// —— raid: his silver, and his people's hatred ——
export const POOR = 3;
export const raidGain = (c: Conquest, to: string): number => { const p = placeOf(c, to); return 1 + p.worth + (p.rank === 'open' && seasonAt(c) === 'Autumn' ? 1 : 0); };
export const canRaid = (c: Conquest, a: Army, to: string): boolean => now(c, 'raid') && idle(c, a) && byRoad(c, a, to) && c.towns[to].owner !== a.side && !armyAt(c, to) && (c.towns[to].poor ?? 0) <= c.turn;
export function raid(c: Conquest, a: Army, to: string, say: Say): number {
  if (!canRaid(c, a, to)) return 0;
  const g = raidGain(c, to), t = c.towns[to], p = placeOf(c, to), mine = a.side === c.me;
  c.silver[a.side] += g; a.steps = 0; a.tired = true; delete a.dug; burn(c, to); if (t.owner === 2) c.ill[a.side]++;
  did(c, a.side, 'raid'); say(c, { at: to, by: a.side, kind: 'raid', text: `${mine ? 'You burn' : `${a.chief.name} burns`} the country round ${p.name}: ${g} silver`, good: mine });
  return g;
}
/** It pays nothing for three turns, and its people take up arms. */
export function burn(c: Conquest, at: string): void { const t = c.towns[at], p = placeOf(c, at); t.poor = c.turn + POOR; if (p.rank !== 'open') t.garr = Math.max(t.garr, Math.min(p.rank === 'seat' ? 6 : 3, t.garr + 1)); } // never fewer than there were

// —— watch: whoever comes to that place meets this army there ——
export const canWatch = (c: Conquest, a: Army, to: string): boolean => now(c, 'watch') && idle(c, a) && byRoad(c, a, to) && !armyAt(c, to);
/** Where the country hides an army, it falls on him from the side of the road. */
export const hides = (c: Conquest, a: Army, to: string): boolean => placeOf(c, to).ground !== 'plain' || has(a, 'snare');
export function watch(c: Conquest, a: Army, to: string): boolean { if (!canWatch(c, a, to)) return false; a.watch = to; a.steps = 0; delete a.dug; did(c, a.side, 'watch'); return true; }
/** The army of the other side that waits for whoever comes there. */
export const lying = (c: Conquest, side: Who, to: string): Army | undefined => armiesOf(c, other(side)).filter((a) => a.watch === to).sort((x, y) => y.units.length - x.units.length)[0];

// —— one army out of two, and two out of one ——
export const MOST = 4;
export const canSplit = (c: Conquest, a: Army, to: string): boolean => a.id !== c.column?.id && now(c, 'split') && idle(c, a) && a.units.length >= 4 && armiesOf(c, a.side).length < MOST && byRoad(c, a, to) && !armyAt(c, to) && !lying(c, a.side, to) && (c.towns[to].owner === a.side || (placeOf(c, to).rank === 'open' && c.towns[to].garr <= 0));
/** The second man takes half of the bands, and marches; `stand` puts him there (rules.ts). */
export function split(c: Conquest, a: Army, to: string, stand: (b: Army) => void): Army | undefined {
  if (!canSplit(c, a, to)) return undefined;
  const l = a.units.slice().sort((x, y) => x.k.localeCompare(y.k) || y.vet - x.vet || y.men - x.men), out: Unit[] = l.filter((_, i) => i % 2 === 1);
  const chief = a.aide ? leads(a.aide) : { name: standIn(c, a.side), health: 100 }; delete a.aide;
  a.units = a.units.filter((u) => !out.includes(u));
  const b: Army = { id: c.next++, side: a.side, at: a.at, units: out, chief, steps: 0, marched: true, ...(a.shaken ? { shaken: a.shaken } : {}) };
  const cold = tollOf(c, b, to); if (cold) thin(b, cold);
  c.armies.push(b); did(c, a.side, 'split'); stand(b); return b;
}
export const canJoin = (c: Conquest, a: Army, to: string): boolean => { const b = armyAt(c, to, a.side); return (!c.column || (a.id !== c.column.id && b?.id !== c.column.id)) && now(c, 'join') && idle(c, a) && !!b && b.units.length < CAP && near(c, a.at).some((n) => n.to === to) && !shutRoad(c, a.at, to, has(a, 'march')); };
/** All of them if there is room; if not, as many as there is room for. The greater man commands. */
export function join(c: Conquest, a: Army, to: string): boolean {
  if (!canJoin(c, a, to)) return false;
  const b = armyAt(c, to, a.side)!, room = CAP - b.units.length, all = a.units.length <= room, go = all ? a.units : a.units.slice().sort((x, y) => y.men - x.men).slice(0, room);
  b.units.push(...go); a.units = a.units.filter((u) => !go.includes(u)); a.steps = 0; delete a.dug; did(c, a.side, 'join');
  if (all) {
    const [first, second] = a.chief.general || (!b.chief.general && (a.chief.wins ?? 0) > (b.chief.wins ?? 0)) ? [a.chief, b.chief] : [b.chief, a.chief]; b.chief = first;
    if (!b.aide && second.gift) b.aide = { name: second.name, gift: second.gift, ...(second.health < 100 ? { health: second.health } : {}), ...(second.knows ? { knows: second.knows } : {}), ...(second.wins ? { wins: second.wins } : {}) }; else free(c, second.name);
    if (a.aide) { if (!b.aide) b.aide = a.aide; else free(c, a.aide.name); }
    c.armies = c.armies.filter((x) => x !== a);
  }
  return true;
}
/** A man without an army is among those who can be had again. */
export const free = (c: Conquest, name: string): void => { c.hired = c.hired.filter((x) => x !== name); };

/** Whose men dig in wherever they stop: at the end of the turn they have. */
export function dusk(c: Conquest, side: Who): void { for (const a of armiesOf(c, side)) if (a.chief.knows?.includes('rock') && fit(a.chief) && !a.struck && !a.watch) a.dug = true; }
