// R732: a siege, played from outside the wall and from within, in a life and by itself.
import { describe, expect, it } from 'vitest';
import * as O from '../src/engine/obsidio';
import * as N from '../src/engine/navalia';
import { beginPugna, battleKind, endPugna, groundsNow, movePugna, pugnaOver, settlePugna, signalPugna } from '../src/engine/pugna';
import { sampleGame } from '../src/engine/samples';
import { ACTIONS } from '../src/engine/actions';
import { resolveEvent } from '../src/engine/events';
import type { GameState } from '../src/engine/types';

const HOLD: O.Way[] = ['bold', 'stubborn', 'cunning', 'many'], COME: O.Way[] = ['romans', 'host', 'punic'], SITES: O.Site[] = ['plain', 'rock', 'harbour'];
type Dice = { rng: number };
type Play = (s: Dice, o: O.Obsidio) => O.Move[];
const wise: Play = (_s, o) => O.wiseMoves(o);
/** the same orders every turn, wherever they can be given */
const only = (...acts: string[]): Play => (_s, o) => { let l: O.Move[] = []; for (const a of acts) for (const i of [1, 0, 2]) { const m = O.movesFor(o, i).find((x) => x.act === a); if (m && l.length < 2 && !l.some((x) => O.same(x, m))) l = O.giveMove(l, m); } return l; };
const wins = (side: O.Side, p: number, f: Play, n: number, x: Partial<O.Setup> = {}): number => {
  let w = 0, all = 0;
  for (const way of side === 'out' ? HOLD : COME) for (const site of SITES) for (let k = 0; k < n; k++) { const s = { rng: k * 7919 + 13 }, o = O.playOut(s, O.newObsidio(s, { p, side, way, site, eye: true, ...x }), f); all++; if (o.over === 'won') w++; expect(o.turn).toBeLessThanOrEqual(o.of); }
  return w / all;
};

describe('the siege', () => {
  it('needs nothing but dice, and the same dice give the same siege', () => {
    const go = () => { const s = { rng: 99 }; return JSON.stringify(O.playOut(s, O.newObsidio(s, { p: 0.5, side: 'out', way: 'bold' }), wise)); };
    expect(go()).toBe(go()); expect(JSON.stringify(JSON.parse(go()))).toBe(go());
  });
  for (const side of ['out', 'in'] as const) {
    it(`${side}: good play beats random play, and the strength he was given counts`, () => {
      const good = wins(side, 0.5, wise, 8), rash = wins(side, 0.5, O.rashMoves, 8);
      expect(good).toBeGreaterThan(rash + 0.45); expect(good).toBeGreaterThan(0.75);
      expect(wins(side, 0.88, O.rashMoves, 10)).toBeGreaterThan(wins(side, 0.1, O.rashMoves, 10));
      expect(wins(side, 0.8, wise, 8)).toBeGreaterThan(wins(side, 0.05, wise, 8) + 0.1);
    }, 60_000);
  }
  it('no plan wins by itself', () => {
    for (const f of [only('ram', 'storm'), only('storm'), only('tower', 'storm'), only('mine', 'guard', 'storm'), only('ring', 'guard'), only('ring', 'herald', 'shoot'), only('shoot')]) expect(wins('out', 0.5, f, 6)).toBeLessThan(0.4);
    for (const f of [only('sally'), only('fire', 'counter', 'man'), only('mend', 'man'), only('man'), only('ration', 'treat', 'man')]) expect(wins('in', 0.5, f, 6)).toBeLessThan(0.45);
  }, 60_000);
  it('the good player uses all of it', () => {
    const done: Record<string, number> = {};
    for (const side of ['out', 'in'] as const) for (const way of side === 'out' ? HOLD : COME) for (const site of SITES) for (let k = 0; k < 8; k++) { const s = { rng: k * 101 + 7 }, o = O.playOut(s, O.newObsidio(s, { p: 0.4, side, way, site }), wise); for (const [a, n] of Object.entries(o.done)) done[a] = (done[a] ?? 0) + n!; }
    for (const a of ['ram', 'tower', 'mine', 'shoot', 'guard', 'storm', 'ring', 'herald', 'sally', 'fire', 'counter', 'mend', 'man', 'ration', 'treat']) expect(done[a], a).toBeGreaterThan(2);
  }, 60_000);
  it('a stratagem helps: a bribed gate, and a town that does not expect him', () => {
    const plain = wins('out', 0.1, wise, 8);
    expect(wins('out', 0.1, wise, 8, { bribed: true })).toBeGreaterThan(plain); expect(wins('out', 0.1, wise, 8, { surprise: true })).toBeGreaterThanOrEqual(plain);
    expect(wins('out', 0.3, wise, 6, { men: 50 })).toBeLessThan(wins('out', 0.3, wise, 6));
  }, 60_000);
  it('a siege that is fated is lost, whatever is done', () => { expect(wins('out', 0.8, wise, 3, { fate: 'lost' })).toBe(0); expect(wins('in', 0.8, wise, 3, { fate: 'lost' })).toBe(0); }, 60_000);
  it('its lines are short', () => {
    for (let k = 0; k < 60; k++) { const s = { rng: k * 31 + 3 }, side = k % 2 ? 'out' : 'in', o = O.newObsidio(s, { p: 0.5, side, way: (side === 'out' ? HOLD : COME)[k % 3], site: SITES[k % 3] }); while (!o.over) for (const x of O.takeTurn(s, o, O.rashMoves(s, o)).says) expect(x.split(/\s+/).length, x).toBeLessThanOrEqual(12); }
  });
});

const play = (s: GameState, f: Play = wise) => { const g = beginPugna(s)!; while (!pugnaOver(g)) movePugna(s, f(s, g.b!)); return g; };
describe('a siege in a life', () => {
  it('a day of a great war at a wall is played, and goes into the books', () => {
    const seen = new Set<string>();
    for (const [id, key] of [['siege', 'hwc_mithridates_athens'], ['wall', 'hwc_gaul_alesia']] as const) for (let k = 1; k <= 8; k++) {
      const s = sampleGame(id, k * 77)!; expect(battleKind(s)).toBe('siege');
      const g = play(s, k % 2 ? wise : O.rashMoves), over = g.b!.over, e = endPugna(s)!; expect(e.won).toBe(over); expect(s.sflags[key]).toBe(over); expect(s.pugna).toBeUndefined(); expect(e.counts.length).toBeGreaterThan(0); seen.add(over!);
    }
    expect(seen.size).toBe(2);
  }, 60_000);
  it('it can be settled by the old dice', () => { const s = sampleGame('siege', 5)!, e = settlePugna(s)!; expect(e.won).toBe(s.sflags.hwc_mithridates_athens); expect(s.pugna).toBeUndefined(); });
  const before = (seed: number, progress = 60): GameState => { const s = sampleGame('acies', seed)!; s.pending = []; delete s.player.command!.battle; s.player.command!.campaign!.siege = { town: 'Clastidium', progress }; return s; };
  it('the town that he besieges may be stormed before the works are done', () => {
    const a = ACTIONS.find((x) => x.id === 'campaign_storm')!, seen = new Set<string>();
    expect(a.blocked!(before(1, 10))).toBeTruthy(); expect(a.blocked!(before(1))).toBeNull();
    for (let k = 1; k <= 10; k++) {
      const s = before(k); a.run(s); expect(battleKind(s)).toBe('siege');
      const g = play(s, k % 2 ? wise : O.rashMoves), over = g.b!.over!; endPugna(s); seen.add(over);
      if (over === 'won') expect(s.pending[0].eventId).toBe('town_falls'); else { expect(s.pending.length).toBe(0); expect(s.player.command!.campaign!.siege!.progress).toBe(30); }
    }
    expect(seen.size).toBe(2);
    const s = before(3); a.run(s); resolveEvent(s, 1); expect(s.pending.length).toBe(0); expect(s.player.command!.campaign!.siege!.progress).toBe(60);
  }, 60_000);
});

const FLEETS: N.Way[] = ['tall', 'raiders', 'rowers', 'romans'];
const sea = (seed: number, way: N.Way, x: Partial<N.Setup> = {}) => { const s = { rng: seed }; return { s, n: N.newNavalia(s, { p: 0.5, way, eye: true, ...x }) }; };
describe('the sea battle', () => {
  it('wants nothing of a life but the dice, is the same twice, and ends', () => {
    for (const way of FLEETS) for (let k = 1; k <= 6; k++) {
      const play = () => { const { s, n } = sea(k * 977, way, { crow: k % 2 === 0 }); N.playOut(s, n, N.rashSignals); return JSON.stringify([s, n]); };
      expect(play()).toBe(play());
      const n = JSON.parse(play())[1] as N.Navalia;
      expect(n.over).toMatch(/won|lost/); expect(n.turn).toBeLessThanOrEqual(n.of);
      for (const b of [...n.mine, ...n.foe]) for (const v of [b.hull, b.men, b.oars]) expect(v).toBeGreaterThanOrEqual(0);
    }
  });
  it('shows what they will do, and does it: the plan is made before the signals', () => {
    const { s, n } = sea(5, 'rowers');
    for (let k = 0; k < 3 && !n.over; k++) { expect(n.plan.length).toBeGreaterThan(0); for (const o of n.plan) expect(N.signalsFor(n, o.lane, 1).some((x) => N.same(x, o))).toBe(true); N.takeTurn(s, n, []); }
  });
  it('one who looks wins more than one who does not, and no single trick wins it', () => {
    const share = (f: (s: N.Dice, n: N.Navalia) => N.Signal[], k: number) => { let won = 0; for (const way of FLEETS) for (let i = 0; i < k; i++) { const { s, n } = sea(i * 7919 + 13, way); if (N.playOut(s, n, f).over === 'won') won++; } return won / (k * 4); };
    const wise = share((_s, n) => N.wiseSignals(n), 4), rash = share(N.rashSignals, 20);
    expect(wise).toBeGreaterThan(0.7); expect(rash).toBeLessThan(0.3);
    for (const act of ['ram', 'shear', 'board', 'fire', 'back', 'round'] as const) expect([act, share((_s, n) => { let l: N.Signal[] = []; for (const i of [2, 1, 3, 4, 0]) { const o = N.signalsFor(n, i).find((x) => x.act === act); if (o && l.length < 2) l = N.giveSignal(l, o); } return l; }, 20) < 0.6]).toEqual([act, true]);
  });
  it('a ram wants a side, fire wants the wind, oars are the ship, and big ships ground', () => {
    const { n } = sea(9, 'tall', { shallows: true, wind: 'ours', mine: ['heavy', 'light', 'heavy', 'light', 'heavy'] }); n.plan = [{ lane: 1, act: 'round', to: 2 }, { lane: 3, act: 'back' }];
    const hit = (o: N.Signal) => N.foresee(n, [], o);
    expect(hit({ lane: 1, act: 'ram' }).foe).toBeGreaterThan(hit({ lane: 3, act: 'ram' }).foe * 3);
    const fair = hit({ lane: 2, act: 'fire' }); n.wind = 'theirs'; const foul = hit({ lane: 2, act: 'fire' });
    expect(fair.foe).toBeGreaterThan(foul.foe * 2); expect(foul.mine).toBeGreaterThan(fair.mine);
    const whole = hit({ lane: 2, act: 'ram' }).foe; n.foe[2].oars = 20; expect(hit({ lane: 2, act: 'ram' }).foe).toBeGreaterThan(whole);
    expect(hit({ lane: 0, act: 'back' }).mine).toBeGreaterThan(10); n.shallows = false; expect(hit({ lane: 0, act: 'back' }).mine).toBeLessThan(10);
  });
  it('the crow holds a ship that would have slipped the hooks, and grappled ships can only fight or cut loose', () => {
    const at = (crow: boolean) => { const { s, n } = sea(3, 'raiders', { crow }); n.plan = [{ lane: 2, act: 'back' }]; N.takeTurn(s, n, [{ lane: 2, act: 'board' }]); return n; };
    expect([at(false).locked[2], at(true).locked[2]]).toEqual([false, true]);
    expect(N.signalsFor(at(true), 2).map((o) => o.act)).toEqual(['board', 'cut', 'reserve']);
  });
  it('a day that history lost is lost, however it is played', () => { for (let k = 1; k < 5; k++) { const { s, n } = sea(k * 31, 'rowers', { fate: 'lost', p: 0.9 }); expect(N.playOut(s, n, (_x, y) => N.wiseSignals(y)).over).toBe('lost'); } });
  it('says it in twelve words', () => { for (const way of FLEETS) for (let k = 1; k < 12; k++) { const { s, n } = sea(k * 131, way, { crow: k % 3 === 0 }); while (!n.over) for (const t of N.takeTurn(s, n, N.rashSignals(s, n)).says) expect([t, t.split(' ').length <= 12]).toEqual([t, true]); } });
  it('is what a general gets against pirates, and the prefect of the fleet, at the odds that he was shown', () => {
    const s = sampleGame('sea', 11)!; s.pending = [{ eventId: 'classis_pugna', ctx: {} }]; s.player.post = { id: 'praef_classis', since: 0, until: 9e9, merit: 0 } as unknown as typeof s.player.post;
    expect(battleKind(s)).toBe('sea'); const g = beginPugna(s)!; expect(g.n!.way).toBe('raiders');
    for (let k = 0; k < 12 && !g.n!.over; k++) signalPugna(s, N.wiseSignals(g.n!));
    const end = endPugna(s)!; expect(end.won).toBe(g.n!.over); expect(end.text).toMatch(/tow four|among the islands/); expect(s.pending.some((e) => e.eventId === 'classis_pugna')).toBe(false); expect(s.pugna).toBeUndefined();
  });  it('a war with pirates is fought on the water, whole or settled', () => {
    for (const quick of [false, true]) {
      const s = sampleGame('acies', 5)!; const war = s.world.wars.find((w) => w.id === s.player.command!.war)!; war.name = 'Cilician pirates';
      expect(battleKind(s)).toBe('sea'); expect(groundsNow(s)).toEqual([]);
      if (quick) { expect(settlePugna(s)!.won).toMatch(/won|lost/); continue; }
      const g = beginPugna(s)!; for (let k = 0; k < 12 && !g.n!.over; k++) signalPugna(s, N.wiseSignals(g.n!));
      const end = endPugna(s)!; expect(end.won).toBe(g.n!.over); expect(end.text).toMatch(/open sea|nearest harbour/);
    }
  });
});
