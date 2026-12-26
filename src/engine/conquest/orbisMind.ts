// Conquest: the other powers of the known world (R763). Each sees what the player sees, reckons with the same odds, and then
// throws dice: how much it dares, whom it cannot leave alone, and whether it is at sea at all is different in every game
// (orbis.ts Mood). All of them are wary of whoever has the most. Nothing of this is ever told.

import { rand } from '../rng';
import type { Kind } from '../../data/conquest';
import { alive, beside, buy, dice, endTurn, fullAt, go, hostAt, hostsOf, land, landsOf, missing, mostHosts, newTurn, oddsOf, power, priceOf, seatOf, TRICKS, wake, waysOf, whyNot, worthOf, type Host, type Orbis } from './orbis';

/** Armies of others within two marches of a place, that could be there before he is back. */
const closing = (o: Orbis, p: number, k: string): number => { const n = new Set([k, ...beside(k).map((x) => x.to)]); for (const x of [...n]) for (const y of beside(x)) if (!y.sea) n.add(y.to); return o.hosts.filter((h) => h.p !== p && n.has(h.at) && h.units.length > 4).length; };
const foes = (o: Orbis, p: number, k: string): Host[] => beside(k).flatMap((n) => { const h = hostAt(o, n.to); return h && h.p !== p ? [h] : []; }).concat(o.hosts.filter((h) => h.at === k && h.p !== p));
/** Marches through his own countries from a place to his seat; 9 when there is no such road. */
function homeward(o: Orbis, p: number, from: string): number {
  const seat = seatOf(o, p), seen = new Set([from]); let ring = [from];
  for (let n = 0; ring.length && n < 9; n++) { if (ring.includes(seat)) return n; ring = ring.flatMap((k) => beside(k).map((x) => x.to)).filter((k) => !seen.has(k) && (k === seat || o.owner[k] === p) && !!seen.add(k)); }
  return 9;
}
/** Steps from a place to the nearest country that is not his. */
function outward(o: Orbis, p: number, from: string): string | undefined {
  const seen = new Set([from]), q: [string, string | undefined][] = [[from, undefined]];
  for (let x = q.shift(); x; x = q.shift()) { const [k, first] = x; if (o.owner[k] !== p && k !== from) return first; for (const n of beside(k)) if (!seen.has(n.to)) { seen.add(n.to); q.push([n.to, first ?? n.to]); } }
  return undefined;
}
/** What he does with his silver. */
export function spend(o: Orbis, p: number): void {
  const r = o.realms[p], q = power(o, p), d = dice(o), seat = seatOf(o, p), slow = o.level === 'easy' && p !== o.me;
  if (slow && rand(d) < 0.3) return;
  if (foes(o, p, seat).length && o.garr[seat] < 8) buy(o, p, { what: 'walls', at: seat });
  const hosts = hostsOf(o, p).sort((a, b) => b.units.length - a.units.length), mix = q.men.flatMap(([k, n]) => Array.from({ length: n }, () => k));
  for (const h of hosts) if (missing(h) > 90) buy(o, p, { what: 'fill' }, h);
  if (hosts.length < mostHosts(o, p) && r.silver >= priceOf(o, p, { what: 'host', at: seat }) + 4) { const at = landsOf(o, p).filter((k) => !hostAt(o, k)).sort((a, b) => foes(o, p, b).length - foes(o, p, a).length || land(o, b).worth - land(o, a).worth)[0]; if (at) buy(o, p, { what: 'host', at }); }
  for (let i = 0; i < 6; i++) { const h = hostsOf(o, p).filter((x) => !whyNot(o, p, { what: 'band', kind: 'foot' }, x)).sort((a, b) => b.units.length - a.units.length)[0]; if (!h) break; const kind: Kind = mix[Math.floor(rand(d) * mix.length)]; if (!buy(o, p, { what: 'band', kind }, h)) buy(o, p, { what: 'band', kind: 'foot' }, h); }
  const rival = Math.max(...alive(o).filter((x) => x !== p).map((x) => o.realms[x].ships)), coast = landsOf(o, p).some((k) => beside(k).some((n) => n.sea));
  if (coast && r.ships <= rival && r.silver >= 5 && rand(d) < 0.2 + 0.6 * r.mood.sea) buy(o, p, { what: 'ship' });
  if (!r.trick && r.silver >= 6 && rand(d) < 0.3) buy(o, p, { what: 'trick', trick: TRICKS[Math.floor(rand(d) * TRICKS.length)] });
  // the frontier first, then the countries that would throw him out
  for (let i = 0; i < 4 && r.silver >= 8; i++) { const weak = landsOf(o, p).filter((k) => (foes(o, p, k).length ? o.garr[k] < fullAt(o, k) : o.garr[k] < 2)).sort((a, b) => foes(o, p, b).length - foes(o, p, a).length || land(o, b).worth - land(o, a).worth)[0]; if (!weak || !buy(o, p, { what: 'walls', at: weak })) break; }
}
/** Where an army goes, or that it stays. */
export function choose(o: Orbis, h: Host): string | undefined {
  const p = h.p, r = o.realms[p], d = dice(o), seat = seatOf(o, p), men = h.units.reduce((n, u) => n + u.men, 0) / 100, slow = o.level === 'easy' && p !== o.me, sharp = o.level === 'hard' && p !== o.me;
  if (slow && rand(d) < 0.25) return undefined;
  const first = alive(o).filter((x) => x !== p).sort((a, b) => worthOf(o, b) - worthOf(o, a))[0], close = foes(o, p, seat).filter((x) => x.units.length > 4).length, danger = close || (r.mood.bold < 0.6 ? closing(o, p, seat) : 0), home = h.at === seat;
  let best: { to?: string; v: number } = { v: (home && close ? 8 : home && danger ? 3 : 0) + (men < 3.5 && o.owner[h.at] === p ? 9 : 0) + rand(d) * 3 };
  // nobody at home, and somebody near it or before it: he turns round, however far he is (R769)
  const bare = hostAt(o, seat)?.p !== p && (close > 0 || !!danger), far = bare ? homeward(o, p, h.at) : 0;
  for (const { to, way } of waysOf(o, h)) {
    if (way === 'move') {
      const guard = (to === seat || beside(to).some((n) => n.to === seat)) && close && !hostAt(o, seat) ? (to === seat ? 12 : 8) : 0, on = to === outward(o, p, h.at) && !beside(h.at).some((n) => o.owner[n.to] !== p && !n.sea) ? 5 : 0, back = bare && far < 9 && homeward(o, p, to) < far ? (close ? 12 : 7) : 0; const v = Math.max(guard, back) + on + rand(d) * 2; if (guard + on + back > 0 && v > best.v) best = { to, v }; continue;
    }
    // before walls he reckons with the morning on which he storms them
    const s = way === 'sit' ? oddsOf(o, { ...h, at: to }, to) : oddsOf(o, h, to); if (s === undefined) continue; const q = o.owner[to], capital = q >= 0 && seatOf(o, q) === to;
    // at sea the odds are those of the ships, and the land comes after them
    const chance = way === 'land' ? s * 0.6 : way === 'sit' ? s * 0.97 + 0.02 : s; if (chance < 0.58 - 0.16 * r.mood.bold - (sharp ? 0.03 : 0)) continue;
    // nobody goes for a throne in the first year: he has a country to raise men in first
    if (capital && o.turn < 5) continue;
    const gain = 7 + land(o, to).worth * 3 + (capital ? 14 - (o.realms[q].moved ? 0 : 5) : 0) + (q >= 0 && q === r.mood.eye ? 4 : 0) + (q >= 0 && q === first ? 3 + Math.max(0, landsOf(o, q).length - 9) : 0) + (q === p ? 6 + (to === seat ? 14 : 0) : 0) + (to === h.at ? 3 : 0), risk = 10 + (home && close ? 8 : 0), v = chance * gain - (1 - chance) * risk + rand(d) * 5;
    if (v > best.v) best = { to, v };
  }
  return best.to;
}
/** One thing that one of the others does: an army of his goes somewhere, or it is the next one's turn. False when the player is on. */
export function step(o: Orbis): { h: Host; from: string; to: string } | boolean {
  if (o.phase !== 'theirs' || o.fight) return false;
  for (let guard = 0; guard < 60; guard++) {
    const p = o.queue[0]; if (p === undefined) { newTurn(o); return false; } const r = o.realms[p]; if (r.fell) { o.queue.shift(); continue; }
    // a seat that was starved out falls at the besieger's waking, and the war can end there
    if (!r.woke) { r.woke = true; wake(o, p); if ((o.phase as Orbis['phase']) === 'over') return false; if (rand(dice(o)) < 0.08) { const l = alive(o).filter((x) => x !== p); r.mood.eye = l[Math.floor(rand(dice(o)) * l.length)]; } spend(o, p); }
    const h = hostsOf(o, p).find((x) => !x.done); if (!h) { o.queue.shift(); continue; }
    const from = h.at, to = choose(o, h); h.done = to === undefined ? true : h.done; if (to === undefined) continue; if (!go(o, h, to)) { h.done = true; continue; }
    return { h, from, to };
  }
  return false;
}
/** For the tests and the tables: a turn of the player's, played as the others play. */
export function autoTurn(o: Orbis, fight: (o: Orbis) => void): void {
  spend(o, o.me); for (const h of [...hostsOf(o, o.me)]) { if (o.phase !== 'mine' || !o.hosts.includes(h) || h.done) continue; const to = choose(o, h); if (to !== undefined) { go(o, h, to); if (o.fight) fight(o); } }
  if (o.phase === 'mine') endTurn(o); for (let i = 0; i < 400 && o.phase === 'theirs'; i++) { step(o); if (o.fight) fight(o); }
}
