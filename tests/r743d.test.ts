// R743: whoever fights a battle of a war by hand is not worse off than whoever presses the button. The odds on the map are the odds on the
// button. Until R765 they were what a fair general wins, who weighs every pair of orders against ten plans by the numbers; and a man who gave
// the plain answer to every sign won one battle in four where even was told. Now that man does nearly as well as the button, one who also thinks
// does better, and the fair general much better, but not so much that the odds mean nothing: in the field, before a wall, behind one and at sea.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { WARS, type Kind as Band } from '../src/data/conquest';
import { takeTurn as fieldTurn } from '../src/engine/acies';
import { plainMoves, plainOrders, plainSignals } from '../src/engine/conquest/augur';
import { drawUp } from '../src/engine/conquest/line';
import { closeFight, oddsAt, newConquest, openFight, seaChance, settleFight, watched, weigh } from '../src/engine/conquest/rules';
import { armiesOf, dice, near, other, type Conquest, type Fight, type Level, type Unit, type Who } from '../src/engine/conquest/state';
import { whyAt, whyFight } from '../src/engine/conquest/why';
import { soundMoves, soundOrders, soundSignals } from '../src/engine/consulta';
import { takeTurn as seaTurn, type Navalia } from '../src/engine/navalia';
import { takeTurn as siegeTurn, type Obsidio } from '../src/engine/obsidio';

type What = 'field out' | 'field in' | 'siege out' | 'siege in' | 'sea';
const ARMY = { gauls: ['foot', 'foot', 'foot', 'foot', 'foot', 'horse', 'horse'], legion: ['guard', 'foot', 'foot', 'foot', 'foot', 'horse', 'light'], east: ['foot', 'foot', 'foot', 'horse', 'horse', 'light', 'light'] } satisfies Record<string, Band[]>;
const PEOPLES = Object.keys(ARMY) as (keyof typeof ARMY)[];
/** One day of a war, k by k through all the wars, both sides and the three armies: an army and its enemy, each with thinner or fuller ranks. */
function day(what: What, k: number, level: Level): { c: Conquest; army: keyof typeof ARMY } {
  let h = Math.imul(k + 1, 0x9e3779b1) ^ (what.length * 7919); const rnd = (): number => { h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h ^= h >>> 13; return ((h >>> 0) % 10007) / 10007; }; rnd(); rnd();
  const w = WARS[k % 10], me = (Math.floor(k / 10) % 2) as Who, army = PEOPLES[k % 3], c = newConquest(w.id, me, level, k * 131 + 17), a = armiesOf(c, me)[0], l = armiesOf(c, other(me)), b = l[k % l.length], towns = Object.keys(c.towns), out = what === 'sea' ? k % 4 < 2 : what.endsWith('out');
  const men = 58 + rnd() * 42, theirs = 58 + rnd() * 42, his = b.units.map((u) => u.k), band = (x: Band, m: number): Unit => ({ k: x, men: Math.round(m), vet: 0 });
  a.units = ARMY[army].map((x) => band(x, men)); b.units = Array.from({ length: 7 }, (_, i) => band(his[i % his.length], theirs)); c.armies = [a, b];
  const base = { from: a.at, attack: out, p: 0, used: [], hisUsed: [] };
  if (what.startsWith('field')) { b.at = towns[k % towns.length]; a.at = towns[(k + 1) % towns.length]; c.fight = { ...base, kind: 'field', at: out ? b.at : a.at, from: out ? a.at : b.at, mine: a.id, foe: b.id } as Fight; drawUp(c, c.fight); }
  else if (what === 'sea') { c.ships = [2 + Math.floor(rnd() * 4), 2 + Math.floor(rnd() * 4)]; c.fight = { ...base, kind: 'sea', at: towns[k % towns.length], mine: a.id, foe: b.id } as Fight; }
  else { const at = towns.filter((x) => c.towns[x].owner === (out ? other(me) : me)), t = at[k % at.length], garr = 1 + Math.floor(rnd() * 5), who = out ? a : b; c.towns[t].garr = garr; c.armies = [who]; who.units = who.units.slice(0, 4 + Math.floor(rnd() * 4)); c.fight = { ...base, kind: 'siege', at: t, from: who.at, garr, ...(out ? { mine: a.id } : { foe: b.id }) } as Fight; }
  weigh(c, c.fight); return { c, army };
}
const plainly = (c: Conquest): boolean => {
  openFight(c); const f = c.fight!;
  if (f.a) { while (!f.a.over) fieldTurn(dice(c), f.a, plainOrders(f.a)); return f.a.over === 'won'; }
  if (f.kind === 'siege') { const o = f.x as Obsidio; while (!o.over) siegeTurn(dice(c), o, plainMoves(o)); return o.over === 'won'; }
  const n = f.x as Navalia; while (!n.over) seaTurn(dice(c), n, plainSignals(n)); return n.over === 'won';
};
const byHand = (c: Conquest): boolean => {
  openFight(c); const f = c.fight!;
  if (f.a) { while (!f.a.over) fieldTurn(dice(c), f.a, soundOrders(f.a)); return f.a.over === 'won'; }
  if (f.kind === 'siege') { const o = f.x as Obsidio; while (!o.over) siegeTurn(dice(c), o, soundMoves(o)); return o.over === 'won'; }
  const n = f.x as Navalia; while (!n.over) seaTurn(dice(c), n, soundSignals(n)); return n.over === 'won';
};
/** told and won, over so many days that are not decided beforehand; and the same for each of the three armies */
function tally(what: What, level: Level, n: number, from = 0, fights = byHand) {
  let told = 0, won = 0, m = 0; const by = Object.fromEntries(PEOPLES.map((p) => [p, [0, 0]])) as Record<string, [number, number]>;
  for (let k = from; m < n; k++) { const { c, army } = day(what, k, level), p = c.fight!.p; if (p < 0.08 || p > 0.92) continue; const w = fights(c) ? 1 : 0; told += p; won += w; m++; by[army][0] += w - p; by[army][1]++; }
  if (process.env.SHOW) console.log(level, what, 'told', (told / n).toFixed(2), 'won', (won / n).toFixed(2), Object.entries(by).map(([p, [d, q]]) => `${p} ${(d / q).toFixed(2)}`).join(' '));
  return { gap: (won - told) / n, by: PEOPLES.map((p) => by[p]) };
}

describe('a battle that is fought well by hand', () => {
  const sum: Record<string, [number, number]> = {};
  it.each(['field out', 'field in', 'siege out', 'siege in', 'sea'] as const)('is won oftener than the button wins it, and not always: %s', (what) => {
    const n = 300, r = tally(what, 'even', n); expect(r.gap, what).toBeGreaterThan(0.08); expect(r.gap, what).toBeLessThan(0.3);
    r.by.forEach(([d, q], i) => { const s = (sum[PEOPLES[i]] ??= [0, 0]); s[0] += d; s[1] += q; });
  }, 240_000);
  it('with Gauls as with a legion and with the men of the east', () => { for (const p of PEOPLES) { expect(sum[p][1]).toBeGreaterThan(400); const g = sum[p][0] / sum[p][1]; expect(g, p).toBeGreaterThan(0.1); expect(g, p).toBeLessThan(0.3); } });
  it.each(['field out', 'field in', 'siege out', 'siege in', 'sea'] as const)('and by a man who only gives the plain answer to the signs, nearly as often: %s', (what) => { const { gap } = tally(what, 'even', 200, 0, plainly); expect(gap, what).toBeGreaterThan(-0.17); expect(gap, what).toBeLessThan(0.06); }, 240_000);
  it('on Hard too, where fewer are won and fewer are told', () => {
    let gap = 0; for (const what of ['field out', 'field in', 'siege out', 'siege in', 'sea'] as const) gap += tally(what, 'hard', 50, 900).gap / 5; expect(gap).toBeGreaterThan(0.02); expect(gap).toBeLessThan(0.25);
  }, 240_000);
});
describe('what a day leaves behind', () => {
  it('is much the same by hand and by the button: whoever wins by hand has not let the enemy go', () => {
    const left = (c: Conquest, id?: number): number => (c.armies.find((a) => a.id === id)?.units ?? []).reduce((n, u) => n + u.men, 0) / 700; let his = [0, 0], mine = [0, 0], n = 0;
    for (let k = 0; k < 90; k++) {
      const { c } = day('field out', k, 'even'), d = JSON.parse(JSON.stringify(c)) as Conquest, f = c.fight!; if (!byHand(c)) continue; closeFight(c); settleFight(d, 1);
      his = [his[0] + left(c, f.foe), his[1] + left(d, f.foe)]; mine = [mine[0] + left(c, f.mine), mine[1] + left(d, f.mine)]; n++;
    }
    expect(n).toBeGreaterThan(30); expect(Math.abs(his[0] - his[1]) / n).toBeLessThan(0.04); expect((mine[0] - mine[1]) / n).toBeGreaterThan(-0.08);
  }, 240_000);
});
describe('Hard, on the map', () => {
  it('says less for you, by land and by sea, for whoever comes on, and says why', () => {
    let n = 0;
    for (const w of WARS) for (const me of [0, 1] as const) {
      const c = newConquest(w.id, me, 'even', 5), h: Conquest = { ...c, level: 'hard' };
      if (!(seaChance(c, me) <= 0.08 || seaChance(c, me) >= 0.92)) expect(seaChance(h, me)).toBeLessThan(seaChance(c, me)); expect(seaChance(h, me) + seaChance(h, other(me))).toBeCloseTo(1, 6);
      for (const a of c.armies) for (const t of near(c, a.at)) { const p = oddsAt(c, a, t.to), q = oddsAt(h, a, t.to); if (p === undefined || p < 0.05 || p > 0.95) continue; const mine = a.side === me; /* past ships that watch it is a battle with your own fleet */ if (!mine && !(t.sea && watched(c, a.side, t.to)) && c.towns[t.to].owner !== me && !c.armies.some((x) => x.side === me && x.at === t.to)) { expect(q).toBe(p); continue; } n++; if (mine) expect(q!).toBeLessThan(p); else expect(q!).toBeGreaterThan(p); const y = whyAt(h, a, t.to)!; expect(y.l.find((r) => r.what === 'sharp')!.pts).toBeLessThan(0); expect(50 + y.l.reduce((s, r) => s + r.pts, 0)).toBeCloseTo(y.p * 100, 4); expect(whyAt(c, a, t.to)!.l.some((r) => r.what === 'sharp')).toBe(false); }
    }
    expect(n).toBeGreaterThan(40);
    const { c } = day('field out', 3, 'hard'); expect(whyFight(c, c.fight!).l.some((r) => r.what === 'sharp')).toBe(true);
  });
  it('a garrison can be as strong as the odds say: a siege that is told badly goes badly', () => {
    let told = 0, won = 0, m = 0; for (let k = 0; m < 60; k++) { const { c } = day('siege out', k, 'even'), p = c.fight!.p; if (p < 0.08 || p > 0.3) continue; m++; told += p; if (byHand(c)) won++; } if (process.env.SHOW) console.log('hopeless sieges: told', told / m, 'won', won / m); expect(won / m - told / m).toBeLessThan(0.15); // it was 25 points over
  }, 240_000);
});
