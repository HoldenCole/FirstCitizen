// R746: the exploits and faults that were found in the field battles and in the front rank, one test to each, so that they stay mended.
import { describe, expect, it } from 'vitest';
import * as Field from '../src/engine/acies';
import { soundMoves, soundOrders, soundSignals } from '../src/engine/consulta';
import { takeTurn as wallTurn, type Obsidio } from '../src/engine/obsidio';
import { takeTurn as seaTurn, type Navalia } from '../src/engine/navalia';
import '../src/engine/conquest/modules';
import { beginBattle } from '../src/engine/battle';
import * as G from '../src/engine/conquest/pugnae';
import { WARS } from '../src/data/conquest';
import { chanceNow, newConquest, openFight, settleFight, weigh } from '../src/engine/conquest/rules';
import { amid, canJoin, join, leaveRank } from '../src/engine/conquest/rank';
import { armiesOf, dice, other, type Conquest, type Fight } from '../src/engine/conquest/state';
import { taleOf } from '../src/engine/conquest/tale';
import { createNewGame } from '../src/engine/newgame';
import { giveCommand } from '../src/engine/military';
import { doDeed, midTurn, newOrdo, wiseDeed } from '../src/engine/ordo';
import { beginPugna, groundsNow, orderPugna, pugnaOver, restOdds, settlePugna } from '../src/engine/pugna';
import type { GameState } from '../src/engine/types';

const STYLES: Field.Style[] = ['punic', 'host', 'riders', 'mailed', 'pikes', 'hillmen', 'romans', 'slaves'];
const men = (m: string) => [...m].map((x) => ({ k: ({ f: 'foot', h: 'horse', l: 'light' } as const)[x as 'f'], men: 95, vet: 0 }));
function war(k: number): Conquest & { fight: Fight } {
  const c = newConquest(WARS[k % WARS.length].id, (k % 2) as 0 | 1, 'even', k * 31 + 5), he = other(c.me), me = armiesOf(c, c.me)[0], him = armiesOf(c, he)[0], places = Object.keys(c.towns), at = places[k % 9];
  me.units = men('ffffhhl') as never; him.units = men('ffffhhl') as never; him.at = at; me.at = places.find((x) => x !== at)!; c.armies = [me, him];
  c.fight = { kind: 'field', at, from: me.at, mine: me.id, foe: him.id, attack: true, p: 0, used: [], hisUsed: [] } as unknown as Fight; weigh(c, c.fight); openFight(c); return c as Conquest & { fight: Fight };
}
function general(seed: number, strength = 55): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Volumnius', scenario: 'gracchi', background: 'nobilis', startAge: 30, seed }); s.people[s.playerId].birthYear = s.year - 40; s.people[s.playerId].stats.martial = 12;
  s.world.wars = [{ id: 'wx', name: 'the Cimbri', province: 'gallia_transalpina', enemyStrength: strength, startedYear: s.year, progress: 0, severity: 2 }] as never; s.pending = []; giveCommand(s, 'consul', 'gallia_transalpina', { years: 3 }); s.pending = [];
  const cmd = s.player.command!; cmd.war = 'wx'; cmd.campaign!.advance = 60; cmd.loyalty = 55; beginBattle(s); return s;
}
/** it goes as badly as it can without being over */
const badly = (a: Field.Acies): void => { a.mine.forEach((b, i) => { if (i < 2) { b.up = false; b.nerve = 0; } else { b.nerve = 22; b.str = 40; } }); };

describe('the ground that he chooses', () => {
  it('is worth no more points for being a ford or a wood: a man of sense wins at the odds on every ground', () => {
    const won = (lie: 'plain' | 'hills' | 'river' | 'forest', n: number): number => { let w = 0; for (const style of STYLES) for (let k = 0; k < n; k++) { const s = { rng: (k + 40) * 7919 + 13 }, a = Field.newAcies(s as never, { p: 0.5, style, ground: lie, eye: true, voice: 11, lay: Field.layOf(style, lie), mind: { w: 0.6, lie: 0.04 } }); while (!a.over) Field.takeTurn(s as never, a, soundOrders(a, { n: 4 })); if (a.over === 'won') w++; } return w / n / STYLES.length; };
    const l = (['plain', 'river', 'forest'] as const).map((x) => won(x, 12)); if (process.env.SHOW) console.log('plain, river, forest', l); expect(Math.max(...l) - Math.min(...l)).toBeLessThan(0.2); // it was 0.31
  }, 240_000);
  it('a life puts it into the scales, and Conquest weighs its fields by itself', () => {
    const q = (at: string): number => { const s = general(7); beginPugna(s, at as never); return s.pugna!.a!.foe[2].q; }, l = groundsNow(general(7)).map((g) => g.id); expect(l.length).toBeGreaterThan(1); for (const g of l) expect(q(g)).toBeGreaterThan(0);
    for (const style of STYLES) for (const small of [false, true]) { expect(Field.layOf(style, 'plain', small)).toBeLessThan(0); expect(Math.abs(Field.layOf(style, 'forest', small))).toBeLessThan(0.45); } expect(war(1).fight.a!.mine).toHaveLength(5);
  });
});

describe('leaving the rest of a day to others, in a life', () => {
  it('before the first blow it is the old roll, and after it the odds are those of the field', () => {
    const s = general(7); beginPugna(s, groundsNow(s)[0].id); expect(restOdds(s)).toBeUndefined(); orderPugna(s, []); const g = s.pugna!; if (pugnaOver(g)) return; const now = restOdds(s)!; badly(g.a!); expect(restOdds(s)!).toBeLessThan(now - 0.15); g.a!.turn = 5; expect(restOdds(s)!).toBeLessThan(0.25);
  });
  it('a day that goes badly is no longer won by settling it', () => {
    let won = 0, said = 0; const n = 24; for (let k = 0; k < n; k++) { const s = general(k + 2, 40); beginPugna(s, groundsNow(s)[0].id); orderPugna(s, soundOrders(s.pugna!.a!, { n: 3 })); if (!pugnaOver(s.pugna!)) { s.pugna!.a!.turn = 5; badly(s.pugna!.a!); said += restOdds(s)! / n; } const e = settlePugna(s)!; expect(s.pugna).toBeUndefined(); if (e.won === 'won') won++; }
    if (process.env.SHOW) console.log('settled when losing: said', said, 'won', won / n); expect(won / n).toBeLessThan(0.25);
  }, 240_000);
  it('what is shown is what is rolled, and a day that history lost stays lost', () => {
    let won = 0, said = 0, n = 0; for (let k = 0; k < 40; k++) { const s = general(k + 2, 50); beginPugna(s, groundsNow(s)[0].id); for (let t = 0; t < 2; t++) orderPugna(s, soundOrders(s.pugna!.a!, { n: 3 })); if (pugnaOver(s.pugna!)) continue; n++; said += restOdds(s)!; if (settlePugna(s)!.won === 'won') won++; }
    if (process.env.SHOW) console.log('settled in the middle: said', said / n, 'won', won / n); expect(Math.abs(won - said) / n).toBeLessThan(0.17);
    const s = general(5); beginPugna(s, groundsNow(s)[0].id); s.pugna!.a!.fate = 'lost'; expect(restOdds(s)).toBe(0); expect(settlePugna(s)!.won).toBe('lost');
  }, 240_000);
});

describe('down into the line and up again', () => {
  it('a few blows struck in the middle of a turn take one of its orders, and he cannot go down twice in it', () => {
    let seen = 0; for (let k = 0; k < 12; k++) {
      const c = war(k), f = c.fight, a = f.a!; if (!canJoin(c, f, 2)) continue; join(c, f, 2); doDeed(dice(c), f.o!, 'shove'); amid(c, f); if (f.o!.over) continue; expect(midTurn(f.o!)).toBe(true); doDeed(dice(c), f.o!, 'back'); amid(c, f); leaveRank(c, f); if (a.over) continue; seen++;
      expect(Field.ordersLeft(a, [])).toBe(1); expect([0, 1, 2, 3, 4].some((i) => canJoin(c, f, i))).toBe(false); Field.takeTurn(dice(c), a, []); if (!a.over) expect(Field.ordersLeft(a, [])).toBe(2);
    } expect(seen).toBeGreaterThan(6);
  });
  it('a turn that he has fought through costs nothing more: his officers gave its orders', () => {
    const c = war(3), f = c.fight, a = f.a!; join(c, f, 2); for (let i = 0; i < 3 && !f.o!.over; i++) { doDeed(dice(c), f.o!, wiseDeed(f.o!)); amid(c, f); } if (f.o!.over || a.over) return; expect(midTurn(f.o!)).toBe(false); doDeed(dice(c), f.o!, 'back'); leaveRank(c, f); expect(Field.ordersLeft(a, [])).toBe(2);
  });
  it('to dip and then settle gains nothing', () => {
    let up = 0, n = 0; for (let k = 0; k < 14; k++) { const c = war(k + 20), f = c.fight, was = chanceNow(c); if (!canJoin(c, f, 2)) continue; join(c, f, 2); for (let i = 0; i < 2 && !f.o!.over; i++) { doDeed(dice(c), f.o!, wiseDeed(f.o!)); amid(c, f); } if (!f.o!.over) doDeed(dice(c), f.o!, 'back'); leaveRank(c, f); if (f.a!.over) continue; n++; up += chanceNow(c) - was; }
    if (process.env.SHOW) console.log('two blows and back: chance', up / n); expect(up / n).toBeLessThan(0.06);
  }, 240_000);
  it('who has lost half his men has lost them when the staff end the day, and is told no better odds for the hour it is (R752)', () => {
    for (const kind of ['siege', 'sea'] as const) {
      const make = (): Conquest => { const c = newConquest('sicily', 0, 'even', 77), me = armiesOf(c, 0)[0], him = armiesOf(c, 1)[0]; me.units = men('ffffhhl') as never; him.units = men('ffffhhl') as never; c.armies = [me, him]; c.ships = [4, 4]; const at = kind === 'siege' ? Object.keys(c.towns).find((x) => c.towns[x].owner === 1)! : 'lipara'; if (kind === 'siege') { c.towns[at].garr = 3; him.at = 'carthago'; } else him.at = at; c.fight = { kind, at, from: me.at, mine: me.id, ...(kind === 'siege' ? { garr: 3 } : { foe: him.id }), attack: true, p: 0.5, used: [], hisUsed: [] } as unknown as Fight; openFight(c); return c; };
      const fresh = make(), worn = make(), x = worn.fight!.x as Obsidio & Navalia; for (const c of [fresh, worn]) (c.fight!.x as Obsidio).turn = 3;
      if (kind === 'siege') x.out.men *= 0.4; else for (const q of x.mine) { q.men *= 0.4; q.hull *= 0.4; }
      expect(chanceNow(worn), kind).toBeLessThan(chanceNow(fresh)); const l = settleFight(fresh, 1)!, w = settleFight(worn, 1)!; expect(l.won && w.won).toBe(true); expect(w.men, `${kind} ${w.men} of ${l.men}`).toBeLessThan(l.men * (kind === 'sea' ? 0.97 : 0.92));
    }
  });
  it('to break them in an open gate, or to kill their captain, moves the day, and the line says from where to where (R752)', () => {
    let up = 0, n = 0; for (let k = 0; k < 12; k++) {
      const c = newConquest('sicily', 0, 'even', k * 17 + 3), me = armiesOf(c, 0)[0]; me.units = men('ffffhhl') as never; c.armies = [me]; const at = Object.keys(c.towns).find((x) => c.towns[x].owner === 1)!; c.towns[at].garr = 5; c.fight = { kind: 'siege', at, from: me.at, mine: me.id, garr: 5, attack: true, p: 0.5, used: [], hisUsed: [] } as unknown as Fight; openFight(c);
      const f = c.fight!, x = f.x as Obsidio; x.posts[1].wall = 0; if (!join(c, f, 1)) continue; const was = f.went!, heart = x.in.heart; f.o!.over = 'broke'; f.o!.line = 3; f.o!.kills = 3; leaveRank(c, f); n++; expect(x.in.heart).toBeLessThan(heart - 10); up += chanceNow(c) - was;
      expect(f.went).toBeUndefined(); expect(f.back!.line).toBe(Math.round(was * 100) === Math.round(chanceNow(c) * 100) ? 'You hurt them there. The day stands as it did.' : `You hurt them there. The day: ${Math.round(was * 100)}% before, ${Math.round(chanceNow(c) * 100)}% now.`); expect(f.back!.line.split(' ').length).toBeLessThanOrEqual(12);
    } if (process.env.SHOW) console.log('an open gate broken is worth', up / n, n); expect(n).toBeGreaterThan(8); expect(up / n).toBeGreaterThan(0.03); expect(up / n).toBeLessThan(0.2);
  });
  it('an hour on a wall or on a deck, where no turn passes, is a help and not the day', () => {
    let before = 0, after = 0, n = 0; for (let k = 0; k < 8; k++) for (const kind of ['siege', 'sea'] as const) {
      const c = newConquest(WARS[k % 5].id, (k % 2) as 0 | 1, 'even', k * 31 + 5), he = other(c.me), me = armiesOf(c, c.me)[0], him = armiesOf(c, he)[0], places = Object.keys(c.towns), towns = places.filter((x) => c.towns[x].owner === he), at = kind === 'siege' ? towns[k % towns.length] : places[k];
      me.units = men('ffffhhl') as never; if (kind === 'siege') c.towns[at].garr = 5; else { him.units = men('ffffhhl') as never; him.at = at; me.at = places.find((x) => x !== at)!; } c.armies = [me, him]; c.ships = [4, 4];
      const f = c.fight = { kind, at, from: me.at, mine: me.id, ...(kind === 'siege' ? { garr: 5 } : { foe: him.id }), attack: true, p: 0.5, used: [], hisUsed: [] } as unknown as Fight; openFight(c);
      const x = f.x as Obsidio & Navalia, go = (): number | undefined => [1, 0, 2].find((i) => canJoin(c, f, i)); for (let i = 0; i < 6 && !x.over && go() === undefined; i++) if (kind === 'siege') wallTurn(dice(c), x, soundMoves(x, { n: 2 })); else seaTurn(dice(c), x, soundSignals(x, { n: 2 }));
      const lane = go(); if (lane === undefined) continue; const there = (): number => (kind === 'siege' ? x.posts : x.foe)[lane].men; before += there(); join(c, f, lane); while (!f.o!.over) doDeed(dice(c), f.o!, wiseDeed(f.o!)); leaveRank(c, f); n++; after += there();
    } if (process.env.SHOW) console.log('an hour on a wall takes of those before him', 1 - after / before, n); expect(n).toBeGreaterThan(9); expect(1 - after / before).toBeLessThan(0.07); /* it was 0.11 */ expect(after).toBeLessThan(before);
  });
  it('in a great battle he comes back to one order, and it is said so; where there is none to give, none is taken', () => {
    const g = G.newGreat('zama', 0, 'even', 11), a = g.a!; G.goDown(g, 2); while (!g.o!.over) doDeed(g as never, g.o!, wiseDeed(g.o!)); G.comeUp(g); expect(Field.ordersLeft(a, [])).toBe(1);
    const none = { ...a, busy: true, lead: 2 }; expect(Field.ordersLeft(none, [])).toBe(0); expect(Field.giveOrder(none, [], { lane: 1, act: 'hold' })).toEqual([]);
  });
});

describe('when it is over, and what is said', () => {
  it('neither a field nor a rank goes on after its end', () => {
    const s = { rng: 77 }, a = Field.newAcies(s as never, { p: 0.5, style: 'host', ground: 'plain' }); while (!a.over) Field.takeTurn(s as never, a, []); const was = JSON.stringify([s, a]); Field.takeTurn(s as never, a, [{ lane: 2, act: 'press' }]); expect(JSON.stringify([s, a])).toBe(was);
    const o = newOrdo(s as never, { sword: 0.5, pull: 0.5, health: 90, tide: 0, names: ['A', 'B', 'C', 'D'] }); while (!o.over) doDeed(s as never, o, wiseDeed(o)); const end = JSON.stringify([s, o]); doDeed(s as never, o, 'shield'); expect(JSON.stringify([s, o])).toBe(end);
  });
  it('the danger of riding to a body lies between the two numbers beside the order', () => {
    let wide = 0; for (let k = 0; k < 32; k++) { const s = { rng: k * 7919 + 13 }, a = Field.newAcies(s as never, { p: 0.4, style: STYLES[k % 8], ground: (['plain', 'hills', 'river', 'forest'] as const)[k % 4], beasts: k % 8 === 0, small: k % 5 === 0 }); while (!a.over) { a.mine.forEach((_b, lane) => { const o = Field.ordersFor(a, lane).find((x) => x.act === 'ride'); if (!o) return; const [lo, hi] = Field.rideRisk(a, [], o), is = Field.foresee(a, [], o).danger; expect(is).toBeLessThanOrEqual(hi + 1e-9); expect(is).toBeGreaterThanOrEqual(lo - 1e-9); if (hi - lo > 0.05) wide++; }); Field.takeTurn(s as never, a, []); } } expect(wide).toBeGreaterThan(20);
  });
  it('a body that is called by a people is spoken of as many', () => {
    const said = new Set<string>(); for (let k = 0; k < 30; k++) { const g = G.newGreat(k % 2 ? 'cannae' : 'aquae', 1, 'even', 600 + k); while (!G.overOf(g)) { G.fieldTurn(g, k % 3 ? [] : [2, 1].map((lane) => ({ lane, act: 'hold' as const })).filter((o) => g.a!.mine[o.lane].up && g.a!.foe[o.lane].up)); } for (const t of [taleOf(g as never, G.overOf(g) === 'won', g.p) ?? '', ...G.tellings(g)]) said.add(t); }
    for (const t of said) expect(t).not.toMatch(/\b(Gauls|Libyans|Teutones|Ambrones|Numidians)[^.:,]*,? (and )?(was|has|its)\b/);
  }, 240_000);
});
