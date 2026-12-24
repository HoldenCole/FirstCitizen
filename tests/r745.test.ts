import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { arrange, drawUp, edgeOf, SHAPE, shapeLine, SHAPES, type Shape } from '../src/engine/conquest/line';
import { buy, evenly, grown, march, newConquest, oddsAt, playStrat, settleFight, storm, take, weigh, whyNot, YARDS } from '../src/engine/conquest/rules';
import { armiesOf, eats, held, near, type Army, type Conquest, type Fight } from '../src/engine/conquest/state';
import { answerWell } from '../src/engine/conquest/ask';
import { act, foretell, handOver, hisStep, spendWell } from '../src/engine/conquest/foe';
import { adviser } from '../src/engine/conquest/advice';
import { bodyOf } from '../src/engine/conquest/duxWar';
import { manOf, newHouse } from '../src/engine/conquest/dux';
import { comeHome, enlist } from '../src/engine/conquest/duxRoad';
import { warOf } from '../src/data/conquest';
import type { Design } from '../src/engine/consilia';

const WARS = ['aurelian', 'dacia', 'four', 'gaul', 'hannibal', 'mithridates', 'sicily', 'spartacus'] as const;
/** Hannibal's war at turn 8, with his army a step before yours, in the open */
function meeting(k: number): Conquest | undefined {
  const c = newConquest('hannibal', 0, 'even', k); c.phase = 'mine'; c.turn = 8; const a = armiesOf(c, 0)[0], b = armiesOf(c, 1)[0], to = near(c, a.at).find((n) => !n.sea); if (!to) return undefined;
  b.at = to.to; c.towns[to.to].owner = 1; a.steps = 1; march(c, a, to.to); return c.fight?.kind === 'field' && c.fight.line ? c : undefined;
}
const some = (n: number): Conquest[] => { const out: Conquest[] = []; for (let k = 1; out.length < n && k < 400; k++) { const c = meeting(k); if (c) out.push(c); } return out; };

describe('the morning of a battle', () => {
  it('the number on the screen is that of a common line, however he moves his men: he cannot look for the highest', () => {
    for (const c of some(12)) {
      const f = c.fight!, said = f.p, own = SHAPES.map((s) => { shapeLine(c, f, s); weigh(c, f); return [evenly(c, f).p, f.p] as const; });
      expect(own.every(([x]) => Math.abs(x - said) < 1e-9)).toBe(true); // what is shown
      expect(new Set(own.map(([, p]) => p.toFixed(3))).size).toBeGreaterThan(2); // and what it is, which does hang on it
    }
  });
  it('what each button says a line is good against is so', () => {
    const armies: Army[] = WARS.flatMap((w) => ([0, 1] as const).flatMap((s) => armiesOf(newConquest(w, s, 'even', 11), s))), site = { land: ['open', 'open', 'open', 'open', 'open'] as never };
    const worth = (s: Shape, d: Design, lane: number): number => armies.reduce((n, a) => n + edgeOf(a.units, arrange(a.units, s), site, { d, lane }), 0) / armies.length;
    const best = (d: Design, lane: number): Shape => SHAPES.slice().sort((x, y) => worth(y, d, lane) - worth(x, d, lane))[0];
    expect(armies.length).toBeGreaterThan(25);
    expect([best('oblique', 0), SHAPE.left[1]]).toEqual(['left', 'good if he comes there; thin right']); expect([best('oblique', 4), SHAPE.right[1]]).toEqual(['right', 'good if he comes there; thin left']);
    expect([best('envelop', 2), best('ditch', 2), SHAPE.wings[1]]).toEqual(['wings', 'wings', 'good if his ends are strong, or he has dug in']);
    expect([best('feign', 2), best('rush', 2), SHAPE.back[1]]).toEqual(['back', 'back', 'good against a trap or a rush; fewer dead']);
    expect([best('wedge', 1), best('wedge', 3), SHAPE.deep[1]]).toEqual(['deep', 'deep', 'good if he strikes beside it']);
    for (const d of ['line', 'envelop', 'wedge', 'feign', 'ditch', 'rush', 'harass'] as const) expect(Math.max(...SHAPES.map((s) => worth(s, d, 2))), `${d}: an even line is never far wrong`).toBeLessThan(0.09);
  });
});

describe('what the map says and what happens', () => {
  it('a gate that was bought is open in the storm that was counted with it, and used up by it', () => {
    let n = 0; for (let k = 1; k < 20; k++) {
      const c = newConquest('hannibal', 0, 'even', k); c.phase = 'mine'; c.turn = 8; c.strat[0] = 'gate'; const a = armiesOf(c, 0)[0], at = Object.keys(c.towns).find((t) => c.towns[t].owner === 1 && c.towns[t].garr > 1 && !c.armies.some((x) => x.at === t)); if (!at) continue;
      a.at = at; a.camped = true; delete a.struck; const told = oddsAt(c, a, at, ['gate'])!; expect(storm(c, a)).toBe(true); expect(c.fight!.used).toContain('gate'); expect(c.fight!.p).toBeCloseTo(told, 2);
      playStrat(c); expect(c.fight!.used, 'who came today has no ladders, and no other way in').toContain('gate'); settleFight(c); expect(c.strat[0]).toBeUndefined(); n++;
    }
    expect(n).toBeGreaterThan(5);
  });
  it('the account of the evening agrees with itself: bands, men and armies that are no more', () => {
    let half = 0, gone = 0; for (const early of [true, false]) for (const c of some(60)) {
      if (early) c.turn = 3; const f = c.fight as Fight, me = c.armies.find((x) => x.id === f.mine)!, he = c.armies.find((x) => x.id === f.foe)!, had = [me.units.length, he.units.length], r = settleFight(c)!, now = [me, he].map((x) => (c.armies.includes(x) ? x.units.length : 0));
      if (r.destroyed) { gone++; expect(r.destroyed === 'mine' ? r.men : r.his).toBe(0); }
      // an army that was called up again after its end is another army
      expect([had[0] - now[0], had[1] - now[1]]).toEqual([r.bands, r.hisBands]); const left = r.won ? r.his : r.men; if (!r.destroyed && now[r.won ? 1 : 0] <= Math.ceil(had[r.won ? 1 : 0] / 2)) { half++; expect(left).toBeLessThan(0.62); }
    }
    expect(gone + half).toBeGreaterThan(5);
  });
  it('nobody builds a fleet in a turn', () => {
    const c = newConquest('sicily', 0, 'even', 4); c.phase = 'mine'; c.silver = [60, 60]; const from = c.ships.slice() as [number, number];
    for (const s of [0, 1] as const) { c.ships[s] = 2; let n = 0; while (buy(c, s, { what: 'ships' })) n++; expect(n).toBe(YARDS); expect(whyNot(c, s, { what: 'ships' })).toBe('The yards build two in a turn'); }
    c.turn++; expect(buy(c, 0, { what: 'ships' })).toBe(true); expect(from.length).toBe(2);
  });
  it('whoever loses at good odds without fighting is told that it was the dice, and not a cause of two in a hundred', () => {
    for (const c of some(10)) { const f = c.fight!; drawUp(c, f); f.p = 0.96; const say = adviser(c, f)(false); expect(say).toBe('At 96% one day in 25 is lost. This was it'); expect(say.split(' ').length).toBeLessThan(13); }
  });
  it('an army that loses its bread is told of on the day the town falls, and only if it did lose it', () => {
    let told = 0, calm = 0; for (const w of WARS) for (const me of [0, 1] as const) for (const at of Object.keys(newConquest(w, me, 'even', 5).towns)) {
      const c = newConquest(w, me, 'even', 5), foe = me === 0 ? 1 : 0; if (c.towns[at].owner !== me) continue;
      const mine = armiesOf(c, me).filter((a) => a.at !== at), ate = mine.filter((a) => eats(c, a)); c.news = []; take(c, foe, at);
      const cut = ate.filter((a) => c.armies.includes(a) && !eats(c, a)), line = c.news.find((n) => n.kind === 'hunger' && n.good === false); expect(!!line, `${w} ${at}`).toBe(cut.length > 0);
      if (line) { told++; expect(line.text).toMatch(/^Bread came (from|through) .+: .+ (is|are) cut off$/); expect(line.text.split(' ').length, line.text).toBeLessThanOrEqual(12); } else calm++;
    }
    expect(told).toBeGreaterThan(3); expect(calm).toBeGreaterThan(10);
  });
  it('what a commander has learnt in one war he knows in the next, whatever his rank is, and three things at the most', () => {
    for (const role of [0, 1, 2] as const) {
      const h = newHouse(77 + role, warOf('hannibal'), 0); manOf(h).role = role; const c = newConquest('hannibal', 0, 'even', 5); enlist(c, h); expect(bodyOf(c)!.knows).toBeUndefined();
      bodyOf(c)!.knows = ['care', 'purse', 'rock', 'snare']; c.phase = 'over'; c.won = 0; comeHome(h, c); expect(manOf(h).knows).toEqual(['purse', 'rock', 'snare']);
      const d = newConquest('hannibal', 0, 'even', 6); enlist(d, h); expect(bodyOf(d)!.knows).toEqual(['purse', 'rock', 'snare']); bodyOf(d)!.knows!.push('foot'); expect(manOf(h).knows!.length).toBe(3);
    }
  });
  it('a beaten army beside its own store may be whole again before it comes, and the second number says so', () => {
    let two = 0; for (const w of WARS) for (const s of [0, 1] as const) for (const b of armiesOf(newConquest(w, s, 'even', 9), s === 0 ? 1 : 0)) {
      const c = newConquest(w, s, 'even', 9), he = c.armies.find((x) => x.id === b.id)!, at = near(c, he.at).find((n) => !n.sea && !armiesOf(c, he.side).some((x) => x.at === n.to))?.to, me = armiesOf(c, s)[0]; if (!at || !me) continue;
      me.at = at; c.towns[at].owner = s; he.units = he.units.slice(0, 4); for (const u of he.units) u.men = 50; c.silver[he.side] = 20; const was = JSON.stringify(c), x = grown(c, he); expect(JSON.stringify(c)).toBe(was); if (!x) continue;
      two++; expect(x.units.length).toBeGreaterThan(4); expect(x.units.every((u) => u.men === 100)).toBe(true); expect(oddsAt(c, x, at)!).toBeGreaterThanOrEqual(oddsAt(c, he, at)!); c.silver[he.side] = -90; expect(grown(c, he)!.units).toEqual(he.units);
    }
    expect(two).toBeGreaterThan(5);
  });
  it('he does not wait for the end of a war in which nobody comes: five quiet turns together are the exception', () => {
    let long = 0, still = 0; for (const w of WARS) for (const me of [0, 1] as const) for (const k of [1, 2]) {
      const c = newConquest(w, me, 'even', k * 131), he = me === 0 ? 1 : 0, settle = (): void => { while (c.fight) settleFight(c); }, over = (): boolean => (c.phase as string) === 'over', owns = (): string => Object.values(c.towns).map((t) => t.owner).join(''), walls = (): number => held(c, me).reduce((n, x) => n + c.towns[x].garr, 0); foretell(c); let idle = 0, worst = 0, seen = 0;
      while (c.phase === 'mine') {
        answerWell(c); if (over()) break; spendWell(c, me, 'even'); settle(); if (c.turn <= 10) for (const a of [...armiesOf(c, me)]) if (c.phase === 'mine' && c.armies.includes(a)) { act(c, a, 'even'); settle(); } if (over()) break;
        const own = owns(), days = c.tally.won + c.tally.lost, garr = walls(); handOver(c); while ((c.phase as string) === 'his') { hisStep(c); settle(); }
        const came = own !== owns() || days !== c.tally.won + c.tally.lost || garr > walls() || armiesOf(c, he).some((a) => c.towns[a.at].owner !== he); if (c.turn > 11) { seen++; idle = came ? 0 : idle + 1; worst = Math.max(worst, idle); }
      }
      if (seen >= 5) { long++; if (worst >= 5) still++; }
    }
    expect(long).toBeGreaterThan(12); expect(still / long, `${still} of ${long}`).toBeLessThan(0.45); // it was seven in ten
  }, 120_000);
});
