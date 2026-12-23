// R719: the battle is a game on the field. The rules are fair (good play beats random play, and no single order wins by
// itself), the days that history lost stay lost as often as they were, and what is played ends in the same books as before.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { giveCommand } from '../src/engine/military';
import { beginBattle } from '../src/engine/battle';
import { chapterBest } from '../src/engine/histwars';
import { giveOrder, newAcies, ordersFor, ordersLeft, playOut, rashOrders, takeTurn, wiseOrders, type Acies, type Order, type Style } from '../src/engine/acies';
import { deeds, doDeed, fightOn, newOrdo, rashDeed, talkOf, wiseDeed, type Deed, type Ordo } from '../src/engine/ordo';
import { battleKind, beginPugna, deedPugna, endPugna, foregone, groundsNow, orderPugna, pugnaNow, pugnaOver, settlePugna } from '../src/engine/pugna';
import { HIST_BY_ID } from '../src/data/histwars';
import type { GameState } from '../src/engine/types';

const game = (o: Record<string, unknown> = {}): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', cognomen: 'Varro', background: 'nobilis', seed: 7, scenario: 'gracchi', ...o } as never);
function general(name = 'the Cimbri', seed = 3, strength = 60): GameState {
  const s = game({ seed }); const pc = s.people[s.playerId];
  pc.birthYear = s.year - 40; pc.stats.martial = 12; pc.offices.push({ office: 'praetor', year: s.year - 3 });
  s.world.wars = [{ id: 'wx', name, province: 'gallia_transalpina', enemyStrength: strength, startedYear: s.year, progress: 0, severity: 2 }];
  s.pending = []; giveCommand(s, 'consul', 'gallia_transalpina', { years: 3 }); s.pending = [];
  const cmd = s.player.command!; cmd.war = 'wx'; cmd.campaign!.advance = 60; cmd.loyalty = 55;
  cmd.staff = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.id !== s.playerId).slice(0, 2).map((p) => p.id);
  return s;
}
function recruit(seed = 7, ctx: Record<string, string | number> = { war: 'w1', scene: 5, say: 0 }): GameState {
  const s = game({ background: 'miles', startAge: 19, seed });
  s.world.wars = [{ id: 'w1', name: 'the Celtiberians', province: s.player.soldier!.province, enemyStrength: 50, progress: 10, severity: 2, startedYear: s.year } as never];
  s.pending = [{ eventId: 'soldier_fight', ctx }];
  return s;
}
/** in command at a chapter of a great war */
function chapter(hw: string, ch: string, year: number, prov: string, seed = 5): GameState {
  const s = game({ scenario: 'hannibal', seed }); s.year = year;
  const pc = s.people[s.playerId]; pc.birthYear = year - 45; pc.stats.martial = 14;
  s.world.wars = [{ id: 'wh', name: 'Hannibal of Carthage', province: prov, enemyStrength: 80, startedYear: -218, progress: 0, severity: 3, hist: hw, chapter: 0 } as never];
  s.pending = []; giveCommand(s, 'consul', prov, { years: 2 }); s.player.command!.war = 'wh';
  s.pending = [{ eventId: `hwc_${hw}_${ch}`, ctx: { war: 'wh' } }];
  return s;
}
const STYLES: Style[] = ['punic', 'host', 'riders', 'mailed', 'pikes', 'hillmen', 'romans', 'slaves'];
type Play = (s: GameState, a: Acies) => Order[];
const wise: Play = (_s, a) => wiseOrders(a);
/** the same order every turn, as often as it can be given */
const only = (act: Order["act"]): Play => (_s, a) => {
  let out: Order[] = [];
  const lanes = a.mine.map((_b, i) => i).filter((i) => ordersFor(a, i).some((o) => o.act === act)).sort((x, y) => a.mine[x].nerve - a.mine[y].nerve);
  for (const i of lanes) { const o = ordersFor(a, i).find((x) => x.act === act)!; if (ordersLeft(a, out) > 0) out = giveOrder(a, out, o); }
  return out;
};
const GROUND = ['plain', 'hills', 'river', 'forest'] as const;
const wins = (play: Play, style: Style, p: number, n: number, small = false): number => {
  let w = 0;
  for (let k = 0; k < n; k++) { const s = { rng: k * 7919 + 13 } as GameState, a = newAcies(s, { p, style, ground: GROUND[k % 4], small, eye: true, beasts: style === 'punic' && k % 3 === 0 }); if (playOut(s, a, play).over === 'won') w++; }
  return w / n;
};

describe('the field', () => {
  it('good play beats random play clearly, against every way of war', () => {
    for (const st of STYLES) { const good = wins(wise, st, 0.5, 60), rash = wins(rashOrders, st, 0.5, 60); expect(good, st).toBeGreaterThan(rash + 0.3); expect(good, st).toBeGreaterThan(0.6); }
  }, 60_000);
  it('no single order wins by itself', () => {
    for (const st of STYLES) { const good = wins(wise, st, 0.5, 60); for (const act of ['hold', 'press', 'give', 'wheel', 'ride', 'reserve'] as const) { const one = wins(only(act), st, 0.5, 60); expect(one, `${st} ${act}`).toBeLessThan(good - 0.2); expect(one, `${st} ${act}`).toBeLessThan(0.55); } }
  }, 60_000);
  it('the good player gives different orders, and the army he was given still counts', () => {
    const done: Record<string, number> = {};
    for (let k = 0; k < 80; k++) { const s = { rng: k * 101 + 7 } as GameState, a = newAcies(s, { p: 0.5, style: STYLES[k % 8], ground: GROUND[k % 4] }); while (!a.over) { const o = wiseOrders(a); for (const x of o) done[x.act] = (done[x.act] ?? 0) + 1; takeTurn(s, a, o); } }
    const all = Object.values(done).reduce((x, y) => x + y, 0);
    for (const act of ['hold', 'press', 'give', 'wheel', 'ride', 'reserve']) { expect(done[act], act).toBeGreaterThan(all * 0.01); expect(done[act], act).toBeLessThan(all * 0.6); }
    for (const st of STYLES) expect(wins(rashOrders, st, 0.85, 40)).toBeGreaterThan(wins(rashOrders, st, 0.2, 40) + 0.25);
  }, 60_000);
  it('the officer with his three bodies plays the same game', () => {
    let good = 0, rash = 0; for (const st of STYLES) { good += wins(wise, st, 0.5, 40, true); rash += wins(rashOrders, st, 0.5, 40, true); }
    expect(good).toBeGreaterThan(rash + 1.6);
  }, 60_000);
  it('a day that is fated is lost however it is played, and good play brings more men off', () => {
    let good = 0, rash = 0;
    for (let k = 0; k < 40; k++) for (const how of [0, 1]) { const s = { rng: k * 77 + 5 } as GameState, a = playOut(s, newAcies(s, { p: 0.5, style: 'punic', ground: 'plain', fate: 'lost' }), how ? wise : rashOrders); expect(a.over).toBe('lost'); const up = a.mine.filter((b) => b.up).length; if (how) good += up; else rash += up; }
    expect(good).toBeGreaterThan(rash);
  });
});

describe('the rank', () => {
  const fights = (how: (s: GameState, o: Ordo) => Deed, n = 300) => { let t = 0, dead = 0; for (let k = 0; k < n; k++) { const s = { rng: k * 7919 + 1 } as GameState, o = fightOn(s, newOrdo(s, { sword: 0.5, pull: 0.5, health: 80, tide: k % 2 ? 0.6 : -0.6, names: ['A', 'B', 'C', 'D'] }), how); t += talkOf(o); if (o.dead) dead++; } return { t: t / n, dead: dead / n }; };
  const first = (...l: Deed[]) => (_s: GameState, o: Ordo): Deed => l.find((d) => deeds(o).includes(d)) ?? 'shield';
  it('good play beats random play, and no one deed is enough', () => {
    const good = fights((_s, o) => wiseDeed(o)).t;
    expect(good).toBeGreaterThan(fights(rashDeed).t + 15);
    for (const one of [first('shield'), first('left'), first('right'), first('foe1', 'foe0', 'foe2'), first('drag', 'left'), first('gap', 'standard')]) expect(fights(one).t).toBeLessThan(good - 10);
  });
  it('it may kill him, but seldom', () => { const d = fights((_s, o) => wiseDeed(o), 1500).dead; expect(d).toBeGreaterThan(0); expect(d).toBeLessThan(0.03); });
});

describe('what it does to his life', () => {
  it('a battle of his own choosing is one game: the ground, the field, and the end in the books', () => {
    let won = 0, lost = 0;
    for (let k = 0; k < 24; k++) {
      const s = general('the Cimbri', k + 2); beginBattle(s);
      expect(battleKind(s)).toBe('legions');
      const g0 = groundsNow(s); const g = beginPugna(s, g0[0]?.id)!; const war = s.world.wars[0], was = war.progress;
      while (!pugnaOver(g)) orderPugna(s, k % 2 ? wiseOrders(g.a!) : rashOrders(s, g.a!));
      const over = g.a!.over, e = endPugna(s)!;
      expect(e.won).toBe(over); expect(s.pugna).toBeUndefined(); expect(e.text).toMatch(/[Dd]ignitas/);
      expect(s.pending.some((p) => /^battle/.test(p.eventId))).toBe(false); expect(s.player.command?.battle).toBeUndefined();
      if (over === 'won') { won++; expect(s.stats.battlesWon).toBe(1); expect(war.progress).toBeGreaterThan(was); } else { lost++; expect(s.stats.battlesWon).toBe(0); expect(war.progress).toBeLessThan(was); }
    }
    expect(won).toBeGreaterThan(0); expect(lost).toBeGreaterThan(0);
  });
  it('Cannae is lost as often as it was when it was a roll, and never by playing well enough', () => {
    const p = chapterBest(chapter('hannibal', 'cannae', -216, 'italia'), 'hannibal', 'cannae').p;
    let won = 0, fated = 0; const N = 80;
    for (let k = 0; k < N; k++) { const s = chapter('hannibal', 'cannae', -216, 'italia', k + 1); const g = beginPugna(s)!; expect(g.kind).toBe('legions'); while (!pugnaOver(g)) orderPugna(s, wiseOrders(g.a!)); const e = endPugna(s)!; if (g.a!.fate) { fated++; expect(e.won).toBe('lost'); } if (e.won === 'won') won++; expect(s.sflags.hwc_hannibal_cannae).toBe(e.won); }
    expect(fated).toBeGreaterThan(0); expect(won / N).toBeLessThan(p + 0.12); expect(won / N).toBeLessThan(0.5);
  }, 60_000);
  it('in the ranks the day was decided before he drew his sword', () => {
    for (const good of [0, 1]) for (let k = 0; k < 12; k++) {
      const s = recruit(k + 1, { hw: 'hannibal', ch: 'cannae', good, war: 'w1' }), r = s.player.soldier!.renown, g = beginPugna(s)!;
      expect(g.kind).toBe('ranks');
      while (!pugnaOver(g)) deedPugna(s, wiseDeed(g.o!));
      const e = endPugna(s)!;
      if (g.o!.dead) continue;
      expect(e.text).toContain(good ? 'The day is Rome\'s' : 'The day goes badly'); expect(s.player.soldier!.renown).toBeGreaterThanOrEqual(r); if (!good) expect(s.sflags.dies).toContain('hannibal.cannae');
    }
  });
  it('an officer plays his cohorts', () => {
    const s = game({ seed: 4 }), gov = Object.values(s.people).find((p) => p.alive && p.senator && p.id !== s.playerId)!;
    s.world.wars = [{ id: 'w1', name: 'the Celtiberians', province: 'hispania_citerior', enemyStrength: 50, progress: 10, severity: 2, startedYear: s.year } as never];
    s.player.staffPost = { governorId: gov.id, province: 'hispania_citerior', role: 'tribune', months: 0 } as never;
    s.pending = [{ eventId: 'staff_battle', ctx: { war: 'w1', say: 0 } }];
    const d = s.people[s.playerId].dignitas, g = beginPugna(s)!;
    expect(g.kind).toBe('cohorts'); expect(g.a!.mine).toHaveLength(3);
    while (!pugnaOver(g)) orderPugna(s, wiseOrders(g.a!));
    expect(endPugna(s)).toBeDefined(); expect(s.people[s.playerId].dignitas).toBeGreaterThan(d);
    // the next small one, soon after, passes in a line
    s.pending = [{ eventId: 'staff_battle', ctx: { war: 'w1', say: 1 } }];
    expect(foregone(s)).toBe(true); expect(settlePugna(s)!.text).not.toBe('');
    s.month += 0; s.year += 2; s.pending = [{ eventId: 'staff_battle', ctx: { war: 'w1', say: 1 } }]; expect(foregone(s)).toBe(false);
  });
  it('a battle in the middle is kept in the save, and belongs to its own scene', () => {
    const s = general(); beginBattle(s); const g = beginPugna(s)!; orderPugna(s, wiseOrders(g.a!));
    const t = JSON.parse(JSON.stringify(s)) as GameState;
    expect(t.pugna).toEqual(s.pugna);
    const o = wiseOrders(g.a!); orderPugna(s, o); orderPugna(t, o); expect(t.pugna).toEqual(s.pugna);
    t.pending = [{ eventId: 'cw_battle', ctx: {} }]; expect(pugnaNow(t)).toBeUndefined();
  });
  it('settled quickly it is the old scenes, rolled as they were; bots never meet the game', () => {
    let won = 0;
    for (let k = 0; k < 20; k++) { const s = general('the Cimbri', k + 2, 40); beginBattle(s); const e = settlePugna(s)!; expect(s.pending.some((p) => /^battle(_|$)/.test(p.eventId))).toBe(false); expect(e.won).toBe(s.stats.battlesWon ? 'won' : 'lost'); expect(e.counts.length).toBeGreaterThan(2); expect(e.counts.filter((c) => c.label === 'Dignitas').length).toBeLessThan(2); won += s.stats.battlesWon; }
    expect(won).toBeGreaterThan(0);
    const s = recruit(); resolveEvent(s, 0); expect(s.pugna).toBeUndefined(); expect(s.flags.pugnaAt).toBeUndefined();
  });
  it('a great day at a wall is a siege of its own, not a field (R732)', () => {
    const wall = Object.keys(EVENTS).filter((id) => /^hwc_/.test(id));
    expect(wall.length).toBeGreaterThan(10);
    const s = chapter('jewish', 'jerusalem', 70, HIST_BY_ID.jewish.province); expect(battleKind(s)).toBe('siege');
  });
  it('no line in a game is longer than twelve words', () => {
    const words = (t: string) => t.split(/\s+/).length;
    for (let k = 0; k < 60; k++) {
      const s = { rng: k * 31 + 3 } as GameState, a = newAcies(s, { p: 0.5, style: STYLES[k % 8], ground: GROUND[k % 4] }); while (!a.over) for (const x of takeTurn(s, a, rashOrders(s, a)).says) expect(words(x), x).toBeLessThanOrEqual(12);
      const o = newOrdo(s, { sword: 0.5, pull: 0.5, lead: 0.5, health: 80, tide: 0, names: ['the Mule', 'Sparrow'] }); while (!o.over) for (const x of doDeed(s, o, rashDeed(s, o)).says) expect(words(x), x).toBeLessThanOrEqual(12);
    }
  });
});
