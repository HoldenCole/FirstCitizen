// R736: the rules of Conquest's battles. What the staff say is what comes true, however the battle is fought on.
import { describe, expect, it } from 'vitest';
import { GAVE_UP } from '../src/engine/mens';
import { WARS } from '../src/data/conquest';
import { giveOrder, newAcies, rashOrders, takeTurn as fieldTurn, wiseOrders, type Acies, type Order } from '../src/engine/acies';
import type { Design } from '../src/engine/consilia';
import { aftermath, choicesAfter, outcome } from '../src/engine/conquest/after';
import { arrange, drawFor, drawUp, edgeOf, menOf, moveBand, REAR, shapeLine, SHAPES, siteOf, type Shape } from '../src/engine/conquest/line';
import { unpack } from '../src/engine/conquest/save';
import type { GameState } from '../src/engine/types';
import { giveMove, left, takeTurn as siegeTurn, type Obsidio } from '../src/engine/obsidio';
import { foretold, plainMoves, plainOrders, plainSignals } from '../src/engine/conquest/augur';
import { soundMoves, soundOrders } from '../src/engine/consulta';
import { takeTurn as seaTurn, type Navalia } from '../src/engine/navalia';
import '../src/engine/conquest/modules';
import { MODULES } from '../src/engine/conquest/seam';
import { byNight, canGo, chanceNow, march, newConquest, openFight, settleFight, sweep, weigh } from '../src/engine/conquest/rules';
import { amid, canJoin, join, leaveRank, quitRank } from '../src/engine/conquest/rank';
import { doDeed, wiseDeed } from '../src/engine/ordo';
import { armiesOf, dice, near, other, type Conquest, type Fight, type Unit, type Who } from '../src/engine/conquest/state';

const bands = (n: number): Unit[] => Array.from({ length: n }, (_, i) => ({ k: i % 4 === 3 ? 'horse' : 'foot', men: 95, vet: 0 }) as Unit);
/** a siege of so many bands against so many, with the odds that the war itself gives it */
function siegeOf(k: number, n: number, garr: number, attack = true): Conquest & { fight: Fight } {
  const c = newConquest(WARS[k % 5].id, (k % 2) as Who, 'even', k * 31 + 5), side = attack ? c.me : other(c.me), h = armiesOf(c, side)[0], towns = Object.keys(c.towns).filter((x) => c.towns[x].owner === other(side)), at = towns[k % towns.length];
  h.units = bands(n); c.towns[at].garr = garr; c.fight = { kind: 'siege', at, from: h.at, mine: attack ? h.id : -1, ...(attack ? {} : { foe: h.id }), attack, garr, p: 0, used: [], hisUsed: [] };
  weigh(c, c.fight); openFight(c); return c as Conquest & { fight: Fight };
}
describe('what the staff say (R736)', () => {
  it('a siege by hand is worth what was said, and the garrison is the men who are there', () => {
    const rows: [number, number, number, number][] = [];
    for (const [n, garr] of [[8, 1], [8, 4], [5, 3], [6, 5]]) { let said = 0, won = 0, men = 0; const N = 48; for (let k = 0; k < N; k++) { const c = siegeOf(k, n, garr), o = c.fight.x as Obsidio; said += c.fight.p; men += o.posts.reduce((x, p) => x + p.men, 0); while (!o.over) siegeTurn(dice(c), o, soundMoves(o)); /* what is said is a fair general's chance, not the rough man's (R743) */ if (o.over === 'won') won++; } rows.push([garr, said / N, won / N, men / N]); }
    for (const [garr, said, won] of rows) expect([garr, Math.abs(said - won) < 0.2, said.toFixed(2), won.toFixed(2)]).toEqual([garr, true, said.toFixed(2), won.toFixed(2)]);
    expect(rows[0][2]).toBeGreaterThan(0.9); expect(rows[0][3]).toBeLessThan(rows[1][3] * 0.6); // one band is not drawn as a full wall
    const c = siegeOf(3, 8, 1), o = c.fight.x as Obsidio; expect(left(o).foe).toBeGreaterThan(0.85); expect(left(o).mine).toBe(1);
  }, 240_000);
  it('the chance moves by steps that can be followed, and ends where the siege ends', () => {
    let far = 0, n = 0;
    for (let k = 0; k < 6; k++) { const c = siegeOf(k, 8, 4), o = c.fight.x as Obsidio; let was = chanceNow(c); expect(was).toBeCloseTo(Math.min(0.98, c.fight.p), 1); while (!o.over) { siegeTurn(dice(c), o, plainMoves(o)); if (o.over) break; const now = chanceNow(c); far += Math.abs(now - was); n++; was = now; } }
    expect(far / n).toBeLessThan(0.2);
  }, 240_000);
  it('on the field too: a reserve that nobody sent is not counted at dusk', () => {
    const c = newConquest('hannibal', 0, 'even', 3); for (const a of armiesOf(c, 0)) { const g = canGo(c, a).find((x) => x.way === 'field'); if (g && !c.fight) march(c, a, g.to); } if (!c.fight) c.fight = { kind: 'field', at: Object.keys(c.towns)[3], from: 'roma', mine: armiesOf(c, 0)[0].id, foe: armiesOf(c, 1)[0].id, attack: true, p: 0.5, used: [], hisUsed: [] };
    openFight(c); const a = c.fight!.a as Acies; a.turn = a.of; a.reserve = true; a.foeReserve = false; a.mine.forEach((b) => { b.nerve = 50; }); a.foe.forEach((b) => { b.nerve = 62; });
    const kept = JSON.parse(JSON.stringify(a)) as Acies; kept.reserve = false; const say = foretold('field', a); let won = 0; for (let k = 0; k < 60; k++) { const x = JSON.parse(JSON.stringify(a)) as Acies; fieldTurn({ rng: k * 977 + 3 } as never, x, plainOrders(x)); if (x.over === 'won') won++; }
    expect(Math.abs(say - won / 60)).toBeLessThan(0.3); expect(foretold('field', kept)).toBeLessThanOrEqual(say + 0.02);
  });
  it('asking the staff does not move the dice of the war', () => { const c = siegeOf(2, 6, 3), was = c.rng; chanceNow(c); foretold('siege', c.fight.x as Obsidio); expect(c.rng).toBe(was); expect(MODULES.siege!.at(c.fight.x).tide).toBe(foretold('siege', c.fight.x as Obsidio)); });
  it('an order too many pushes out the oldest, which is the one that is named', () => {
    const a = { lead: -1, small: false } as Acies, given: Order[] = [{ lane: 1, act: 'reserve' }, { lane: 2, act: 'hold' }], next = (o: Order) => given.filter((x) => !giveOrder(a, given, o).includes(x));
    expect(next({ lane: 3, act: 'press' })).toEqual([given[0]]); expect(next({ lane: 2, act: 'press' })).toEqual([given[1]]); expect(giveMove([{ at: 0, act: 'ram' }, { at: 1, act: 'shoot' }], { at: 2, act: 'ram' })).toEqual([{ at: 1, act: 'shoot' }, { at: 2, act: 'ram' }]);
  });
});

/** Two armies of the same men, face to face in the field. */
function fieldOf(k: number, men = 'ffffhhl', attack = true): Conquest & { fight: Fight } {
  const c = newConquest(WARS[k % 5].id, (k % 2) as Who, 'even', k * 31 + 5), me = armiesOf(c, c.me)[0], him = armiesOf(c, other(c.me))[0], kind = { f: 'foot', g: 'guard', h: 'horse', l: 'light', b: 'beasts' } as const;
  for (const a of [me, him]) a.units = [...men].map((x) => ({ k: kind[x as 'f'], men: 95, vet: 0 }) as Unit);
  c.armies = [me, him]; const at = Object.keys(c.towns)[k % 9]; him.at = at; me.at = Object.keys(c.towns).find((x) => x !== at)!;
  c.fight = { kind: 'field', at, from: me.at, mine: me.id, foe: him.id, attack, p: 0, used: [], hisUsed: [] }; drawUp(c, c.fight); weigh(c, c.fight); return c as Conquest & { fight: Fight };
}
const DESIGNS: Design[] = ['line', 'envelop', 'oblique', 'wedge', 'feign', 'ditch', 'rush', 'harass'];
const against = (c: Conquest & { fight: Fight }, d: Design, shape: Shape, lane?: number): number => { c.fight.his = drawFor(c, c.fight, d, lane); shapeLine(c, c.fight, shape); return weigh(c, c.fight); };
describe('the line and the plan (R736)', () => {
  it('a life has none of it, and fights the battles that it fought', () => {
    const styles = ['punic', 'host', 'pikes', 'hillmen', 'romans', 'slaves'] as const, grounds = ['plain', 'hills', 'river', 'forest'] as const; let h = 7;
    for (let k = 0; k < 120; k++) {
      const s = { rng: k * 7919 + 1 } as GameState, a = newAcies(s, { p: 0.2 + (k % 7) / 10, style: styles[k % 6], ground: grounds[k % 4], small: k % 5 === 0, eye: k % 3 === 0, beasts: k % 4 === 1, blind: k % 6 === 0, horse: k % 3 }); for (const x of ['design', 'prize', 'aid', 'late', 'night', 'must']) expect(x in a).toBe(false);
      while (!a.over) fieldTurn(s, a, k % 2 ? rashOrders(s, a) : k % 9 ? [] : wiseOrders(a)); let all = JSON.stringify(a); for (const t of GAVE_UP) all = all.replaceAll(t, GAVE_UP[0]); /* one thing is said in four ways since R765: the fight is the same */ all = all.replaceAll('Their general changed his mind, and', 'He changed his mind, and').replaceAll('and their general saw it.', 'and he saw it.').replace(/They are running before ([^"]+)/g, 'They are running, over against $1'); /* ...and two lines name him since R785 */ for (const x of all + s.rng) h = (h * 31 + x.charCodeAt(0)) | 0;
    }
    expect(h).toBe(-1999676793); // R880: men who only come on, and find the line standing firm, are struck back as the button says
    // the same to the letter, until somebody means to change it: R743 gave the generals of a life minds of their own, and weighed them again
  });
  it('those who all ride shoot, give way and charge, and do not run from orders without a thought', () => {
    for (const [style, small] of [['riders', false], ['riders', true], ['mailed', false], ['mailed', true]] as const) {
      const did: Record<string, number> = {}; let all = 0, won = 0, games = 0, line = 0, came = 0, sound = 0;
      for (const p of [0.3, 0.5, 0.7]) for (const how of [0, 1]) for (let k = 0; k < 60; k++) {
        const s = { rng: k * 7919 + 13 } as GameState, a = newAcies(s, { p, style, ground: (['plain', 'hills', 'river', 'forest'] as const)[k % 4], small, eye: k % 2 === 0 }), had = a.foeReserve;
        while (!a.over) { a.plan.forEach((q, i) => { if (a.foe[i].up) { did[q.act] = (did[q.act] ?? 0) + 1; all++; } }); fieldTurn(s, a, how ? rashOrders(s, a) : soundOrders(a)); }
        games++; if (a.over === 'won') { won++; if (!how) sound++; } if (had) { line++; if (!a.foeReserve) came++; }
      }
      const share = (x: string) => (did[x] ?? 0) / all; expect(share('shoot'), style).toBeGreaterThan(0.2); expect(share('feign'), style).toBeGreaterThan(0.06); expect(share('rest'), style).toBeGreaterThan(0.04); expect(share('charge'), style).toBeGreaterThan(style === 'mailed' ? 0.08 : 0.01);
      if (style === 'mailed' && !small) expect(came / line).toBeGreaterThan(0.6); expect(won - sound, `${style} without a thought`).toBeLessThan(games * (small ? 0.18 : 0.1));
    }
  }, 240_000);
  it.each([['riders', false], ['riders', true], ['mailed', false], ['mailed', true]] as const)('a life has the chances against the %s (small: %s) that it is told: 420 days, each with dice of its own', (style, small) => {
    const n = 140, at = [0.3, 0.5, 0.7].map((p) => { let w = 0; for (let k = 0; k < n; k++) { const s = { rng: Math.imul((k + 1) * 31 + Math.round(p * 10) * 100003 + (small ? 7000021 : 0), 0x9e3779b1) ^ 0x5bd1e995 } as GameState, a = newAcies(s, { p, style, ground: (['plain', 'hills', 'river', 'forest'] as const)[k % 4], small, eye: k % 2 === 0 }); while (!a.over) fieldTurn(s, a, soundOrders(a)); if (a.over === 'won') w++; } return w / n; }), mean = (at[0] + at[1] + at[2]) / 3;
    if (process.env.SHOW) console.log(style, small ? 'small' : 'large', at.map((x) => x.toFixed(2)).join(' '), 'mean', mean.toFixed(3)); expect(Math.abs(mean - 0.5), `${mean.toFixed(2)}, and he is told 0.50 of these days`).toBeLessThan(0.1); expect(at[2] - at[0], 'better odds are better').toBeGreaterThan(0.2);
  }, 240_000);
  it('the common line is worth what the map said, and every design has a line that answers it and one that does not', () => {
    const best: Partial<Record<Design, Shape[]>> = { envelop: ['wings'], ditch: ['wings'], oblique: ['left'] };
    for (const d of DESIGNS) { const gain: Record<string, number> = {}; let base = 0;
      for (let k = 0; k < 10; k++) { const c = fieldOf(k), even = against(c, d, 'even'); base += even / 10; for (const s of SHAPES) gain[s] = (gain[s] ?? 0) + (against(c, d, s) - even) / 10; }
      expect(base).toBeGreaterThan(0.3); expect(base).toBeLessThan(0.7); const v = Object.values(gain); expect(gain.even).toBeCloseTo(0, 6);
      if (d !== 'line') expect(Math.max(...v) - Math.min(...v), d).toBeGreaterThan(0.08); for (const x of v) expect(Math.abs(x), d).toBeLessThan(0.24);
      for (const s of best[d] ?? []) expect(gain[s], `${d} ${s}`).toBeGreaterThan(0.03);
    }
    const c = fieldOf(4); against(c, 'wedge', 'even', 2); const was = c.fight.p; let up = 0; for (let i = 0; i < c.fight.line!.at.length; i++) for (let to = 0; to <= REAR; to++) { const old = c.fight.line!.at[i]; moveBand(c, c.fight, i, to); if (weigh(c, c.fight) > was + 0.04) up++; moveBand(c, c.fight, i, old); } expect(up).toBeGreaterThan(0); // the band that is moved tells at once
  });
  it('what is said on the morning comes true, whatever he plans', () => {
    let said = 0, won = 0; const N = 80;
    for (let k = 0; k < N; k++) { const c = fieldOf(k), d = DESIGNS[k % 8]; against(c, d, SHAPES[(k * 5) % 6]); openFight(c); said += c.fight.p / N; while (!c.fight.a!.over) fieldTurn(dice(c), c.fight.a!, soundOrders(c.fight.a!)); if (c.fight.a!.over === 'won') won += 1 / N; } // the odds are those of a man of sense, who does not know the plan (R743)
    expect(won - said, `said ${said.toFixed(2)} won ${won.toFixed(2)}`).toBeGreaterThan(-0.04); expect(won - said).toBeLessThan(0.3); // the machine that orders here reads better than the man whose odds they are (R765)
  }, 240_000);
  it('he learns: after five battles in one way he comes with the answer to it', () => {
    const count = (habit?: Shape[]) => { let good = 0, knows = 0; for (let k = 0; k < 60; k++) { const c = fieldOf(k); delete c.fight.line; delete c.fight.his; c.level = 'hard'; if (habit) c.habit = habit; drawUp(c, c.fight); good += edgeOf(menOf(c, c.fight), arrange(menOf(c, c.fight), 'left'), siteOf(c, c.fight.at, true), c.fight.his!); if (c.fight.his!.knows) knows++; } return { good, knows }; };
    const plain = count(), used = count(['left', 'left', 'left', 'left', 'left']); expect(plain.knows).toBe(0); expect(used.knows).toBeGreaterThan(40); expect(used.good).toBeLessThan(plain.good); expect(count(['left', 'left', 'left']).knows).toBe(0);
  });
  it('the night brings the odds nearer to even, and help comes up the road on the fourth turn', () => {
    const c = fieldOf(6, 'ffffhhl'), day = (c.fight.p = 0, weigh(c, c.fight)); byNight(c); const dark = c.fight.p; expect(Math.abs(dark - 0.5)).toBeLessThanOrEqual(Math.abs(day - 0.5)); byNight(c); expect(c.fight.p).toBeCloseTo(day, 9);
    let seen = 0; for (let k = 0; k < 12; k++) { const x = fieldOf(k), next = near(x, x.fight.at).find((n) => !n.sea && n.to !== armiesOf(x, x.me)[0].at); if (!next) continue; const without = x.fight.p, own = armiesOf(x, x.me)[0]; x.armies.push({ ...JSON.parse(JSON.stringify(own)), id: 99, at: next.to }); expect(weigh(x, x.fight)).toBeGreaterThan(without); openFight(x); expect(x.fight.a!.aid?.mine?.name).toBe(own.chief.name); let here = false; while (!x.fight.a!.over) { const b = fieldTurn(dice(x), x.fight.a!, []); if (b.says.some((y) => y === `${own.chief.name} is here`)) here = true; } if (here) seen++; }
    expect(seen).toBeGreaterThan(0);
  });
  it('the ground is that of the place, seen from your own side', () => {
    for (const w of WARS) for (const at of Object.keys(w.places)) { const c = newConquest(w.id, 0, 'even', 3), x = siteOf(c, at, true), y = siteOf(c, at, false); expect(x.land).toHaveLength(5); if (x.prize) { expect(x.prize.lane).toBe(4 - y.prize!.lane); if (x.prize.k === 'ford') expect(['ford', 'bridge']).toContain(x.land[x.prize.lane]); } }
  });
  it('the evening does what its buttons say, and a war that was kept can be opened again', () => {
    for (let k = 0; k < 40; k++) {
      const c = fieldOf(k), r = settleFight(c)!; const l = choicesAfter(c, r); if (r.won && c.armies.some((a) => a.id === r.foe)) expect(l).toEqual(['chase', 'hold', 'camp']);
      if (!l.length) continue; const x = l[k % l.length], o = outcome(c, r, x), purse = c.silver[c.me], got = aftermath(c, r, x); if (!got.bad) expect([got.mine, got.his, got.silver]).toEqual([o.mine, o.his, o.silver]); expect(c.silver[c.me]).toBe(Math.max(0, purse + o.silver)); sweep(c); expect(c.armies.every((a) => a.units.length > 0)).toBe(true);
    }
    const c = fieldOf(2); byNight(c); c.habit = ['wings']; const again = unpack(JSON.stringify(c))!; expect(again.fight!.line).toEqual(c.fight.line); openFight(again); expect(again.fight!.a).toBeTruthy();
    const old = fieldOf(2); delete old.fight.line; delete old.fight.his; const o2 = unpack(JSON.stringify(old))!; openFight(o2); expect(o2.fight!.a).toBeTruthy(); expect(o2.fight!.a!.design).toBeUndefined();
  });
});
/** A sea fight between fleets of four and four. */
function seaOf(k: number): Conquest & { fight: Fight } {
  const c = newConquest(WARS[k % WARS.length].id, (k % 2) as Who, 'even', k * 31 + 5), a = armiesOf(c, c.me)[0], h = armiesOf(c, other(c.me))[0]; c.ships = [4, 4];
  c.fight = { kind: 'sea', at: Object.keys(c.towns)[k % 7], from: a.at, mine: a.id, foe: h.id, attack: k % 2 === 0, p: 0, garr: 0, used: [], hisUsed: [] }; weigh(c, c.fight); openFight(c); return c as Conquest & { fight: Fight };
}
describe('left to the staff, and fought in the front rank (R736)', () => {
  it('whoever settles in the middle of a fight has exactly the chance on the button', () => {
    for (const make of [(k: number) => siegeOf(k, 6, 3), (k: number) => siegeOf(k, 6, 3, false), (k: number) => { const c = fieldOf(k); openFight(c); return c; }, seaOf]) for (const turns of [0, 2, 4]) {
      let said = 0, won = 0, n = 0;
      for (let k = 0; k < 6; k++) {
        const c = make(k), f = c.fight, s = dice(c);
        for (let i = 0; i < turns; i++) { if (f.a) { if (!f.a.over) fieldTurn(s, f.a, plainOrders(f.a, i % 2 === 0)); } else if (f.kind === 'siege') { const o = f.x as Obsidio; if (!o.over) siegeTurn(s, o, plainMoves(o, i % 2 === 0)); } else { const x = f.x as Navalia; if (!x.over) seaTurn(s, x, plainSignals(x, i % 2 === 0)); } }
        if ((f.a ?? (f.x as { over?: string })).over) continue;
        const p = chanceNow(c), text = JSON.stringify(c); for (let r = 0; r < 100; r++) { const one = JSON.parse(text) as Conquest; one.rng = (r * 7919 + k * 104729 + 13) | 0; said += p; n++; if (settleFight(one)!.won) won++; }
      }
      if (n) expect(Math.abs(won - said) / n, `${turns} turns, said ${(said / n).toFixed(2)}, won ${(won / n).toFixed(2)}`).toBeLessThan(0.075);
    }
  });
  it('in the front rank a rival comes, a careful man turns the line, and it can be left or settled from there', () => {
    let joined = 0, rivals = 0, fell = 0, shift = 0;
    for (let k = 0; k < 40; k++) {
      const c = fieldOf(k); openFight(c); const f = c.fight, s = dice(c); fieldTurn(s, f.a!, plainOrders(f.a!, false)); if (f.a!.over) continue;
      const l = [2, 1, 3, 0, 4].find((i) => canJoin(c, f, i)); if (l === undefined) continue; const before = chanceNow(c); joined++; const o = join(c, f, l)!; expect(o.war).toBeTruthy();
      if (k % 8 === 7) { quitRank(c, f); expect(f.o).toBeUndefined(); const p = chanceNow(c); expect(p).toBeGreaterThan(0); expect(settleFight(c, p)).toBeTruthy(); continue; }
      while (!f.o!.over) { doDeed(s, f.o!, wiseDeed(f.o!)); amid(c, f); } if (f.o!.rival) { rivals++; if (f.o!.rival.down) fell++; }
      leaveRank(c, f); expect(f.o).toBeUndefined(); if (!f.a!.over) shift += chanceNow(c) - before;
    }
    expect(joined).toBeGreaterThan(25); expect(rivals).toBeGreaterThan(joined * 0.4); expect(fell).toBeGreaterThan(3); expect(shift / joined).toBeGreaterThan(0.03);
  });
});
