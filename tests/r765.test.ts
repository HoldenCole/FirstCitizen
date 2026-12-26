// R765: the odds are those of a man who fights by hand, and what three buyers stumbled over.
import { answerNote } from '../src/engine/conquest/sworn';
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { WARS, warOf } from '../src/data/conquest';
import { BATTLES } from '../src/data/conquest/battles';
import { plainMoves, plainOrders, plainSignals } from '../src/engine/conquest/augur';
import type { GameState } from '../src/engine/types';
import { LANDS } from '../src/engine/conquest/factumMaps';
import { factumOf } from '../src/engine/conquest/factum';
import { newRun, set, settleRun, takeSpoil } from '../src/engine/conquest/iter';
import { newGreat, overOf, fieldTurn, hollow, chanceOf, seaTurn, wallTurn, NOON } from '../src/engine/conquest/pugnae';
import { ordersFor, type Order } from '../src/engine/acies';
import { soundMoves, soundSignals } from '../src/engine/consulta';
import { praises, type Laurel } from '../src/engine/conquest/save';
import { canLift, canStorm, laid, lift, newConquest, openFight, opens, playStrat, priceOf, storm, whyNot, march, canGo } from '../src/engine/conquest/rules';
import { MODULES } from '../src/engine/conquest/seam';
import { armiesOf, dice, near, other, placeOf, type Conquest } from '../src/engine/conquest/state';
import { lieSay, movedNow, playField, playSea, playWall, type Teller } from '../src/engine/conquest/tale';
import { takeTurn as takeRound, type Obsidio } from '../src/engine/obsidio';

/** an army of yours before walls of his, and what is there */
function walls(seed = 5, ok: (c: Conquest, at: string) => boolean = () => true): Conquest | undefined {
  for (const w of WARS) for (const me of [0, 1] as const) { const c = newConquest(w.id, me, 'even', seed); c.turn = 3; const a = armiesOf(c, me)[0];
    for (const k of Object.keys(c.towns)) if (c.towns[k].owner !== me && c.towns[k].garr > 0 && placeOf(c, k).rank !== 'open' && !c.armies.some((x) => x.at === k) && ok(c, k)) { a.at = k; delete a.camped; return c; } }
  return undefined;
}

describe('a bribed gate', () => {
  it('lets an army into a town on the day it comes, and not into a capital', () => {
    const town = walls(5, (c, k) => placeOf(c, k).rank === 'walls')!, seat = walls(5, (c, k) => placeOf(c, k).rank === 'seat')!;
    for (const c of [town, seat]) { const a = armiesOf(c, c.me)[0]; a.camped = true; c.strat[c.me] = 'gate'; expect(opens(c, a, a.at)).toBe(c === town); expect(canStorm(c, a)).toBe(c === town); }
  });
});

describe('an ambush', () => {
  const field = (seed: number): Conquest | undefined => { for (const w of WARS) for (const me of [0, 1] as const) { const c = newConquest(w.id, me, 'even', seed), a = armiesOf(c, me)[0], h = armiesOf(c, other(me))[0]; c.turn = 3; c.strat[me] = 'ambush'; for (const n of near(c, h.at)) { if (n.sea || c.armies.some((x) => x.at === n.to)) continue; a.at = n.to; c.towns[n.to].owner = me; if (!canGo(c, a).some((g) => g.to === h.at)) continue; march(c, a, h.at); if (c.fight?.kind === 'field' && !c.fight.lair) { playStrat(c); openFight(c); if (c.fight.used.includes('ambush')) return c; } break; } } return undefined; };
  it('finds some of them at rest, and never all of them every time', () => {
    let rest = 0, all = 0, whole = 0, days = 0; for (let s = 1; s < 60; s++) { const c = field(s); if (!c) continue; const p = c.fight!.a!.plan; days++; const n = p.filter((x) => x.act === 'rest').length; rest += n; all += p.length; if (n === p.length) whole++; }
    expect(days).toBeGreaterThan(20); expect(rest / all).toBeGreaterThan(0.4); expect(rest / all).toBeLessThan(0.8); expect(whole / days).toBeLessThan(0.35);
  });
  it('is dearer each time', () => { const c = newConquest('hannibal', 0, 'even', 3), b = { what: 'strat', strat: 'ambush' } as const, p = priceOf(c, b); (c.did ??= [{}, {}] as never)[0].laid = 2; expect(laid(c, 0)).toBe(2); expect(priceOf(c, b)).toBe(p + 2); c.did![0].laid = 9; expect(priceOf(c, b)).toBe(p + 3); expect(whyNot(c, 0, b) === undefined || c.silver[0] < p + 3).toBe(true); });
});

describe('a storm that goes ill', () => {
  it('can be broken off from the second round, and is a battle lost at what it has cost so far', () => {
    let n = 0; for (let s = 1; s < 12; s++) { const c = walls(s); if (!c) continue; const a = armiesOf(c, c.me)[0]; if (!storm(c, a) || c.fight?.kind !== 'siege') continue; openFight(c); expect(canLift(c)).toBe(false); const o = c.fight.x as Obsidio, X = MODULES.siege!; takeRound(dice(c), o, soundMoves(o)); if (X.over(o)) continue; expect(canLift(c)).toBe(true);
      const at = a.at, men = a.units.reduce((k, u) => k + u.men, 0), r = lift(c)!; expect(r.won).toBe(false); expect(c.fight).toBeUndefined(); expect(c.towns[at].owner).not.toBe(c.me); expect(c.armies.filter((x) => x.id === a.id).flatMap((x) => x.units).reduce((k, u) => k + u.men, 0)).toBeLessThan(men); n++; }
    expect(n).toBeGreaterThan(5);
  });
});

describe('what is said', () => {
  it('he lied: on the turn after it, and not until the evening', () => { const f: Teller = { told: [{ t: 2, a: 50, b: 40, lied: true }] } as Teller; expect(lieSay(f, { turn: 3 })).toMatch(/last turn/); expect(lieSay(f, { turn: 4 })).toBeUndefined(); expect(lieSay({} as Teller, { turn: 1 }, true)).toBeTruthy(); expect(lieSay({} as Teller, { turn: 2 }, true)).toBeUndefined(); });
  it('how far the chance went, when it went far', () => { const f = (a: number, b: number) => ({ told: [{ t: 2, a, b }] }) as Teller; expect(movedNow(f(62, 51), { turn: 3 })).toBe('Your chance was 62%, and is 51%.'); expect(movedNow(f(62, 60), { turn: 3 })).toBeUndefined(); expect(movedNow(f(62, 51), { turn: 4 })).toBeUndefined(); });
  /** every great battle from both sides, three times: one time to a test, for the three together were too long for a slow machine */
  const told = { down: 0, up: 0, why: 0, well: 0, times: 0 };
  it.each([0, 1, 2])('why it went so far: nearly every time, in the great battles (%i)', (k) => {
    let { down, up, why, well } = told; for (const b of BATTLES) for (const me of [0, 1] as const) { const g = newGreat(b.id, me, 'even', 7 + k * 131), d = g as unknown as GameState, now = () => chanceOf(g);
      while (!overOf(g)) { if (g.a) { const o = plainOrders(g.a); playField(g, d, g.a, o, now, () => fieldTurn(g, o)); } else if (g.b) { const o = plainMoves(g.b); playWall(g, d, g.b, o, now, () => wallTurn(g, o)); } else { const o = plainSignals(g.n!); playSea(g, d, g.n!, o, now, () => seaTurn(g, o)); }
        const x = g.told!.at(-1)!; if (overOf(g) || Math.abs(x.a - x.b) < 5) continue; if (x.b < x.a) { down++; if (x.said) why++; } else { up++; if (x.said) well++; } } }
    Object.assign(told, { down, up, why, well, times: told.times + 1 });
    if (k === 2) { expect(told.times).toBe(3); expect(down).toBeGreaterThan(100); expect(why / down).toBeGreaterThan(0.95); expect(up).toBeGreaterThan(50); expect(well / up).toBeGreaterThan(0.75); }
  }, 120_000);
  it('nobody is careful of his men who loses battle after battle', () => { const l = { v: 1, turns: 20, bands: 0, level: 'even', lost: 3 } as unknown as Laurel; expect(praises(l)).not.toContain('sparing'); expect(praises({ ...l, lost: 1 })).toContain('sparing'); });
});

describe('war after war', () => {
  it('a man who was no Roman fights where he could have been', () => {
    const at: Record<string, RegExp> = { Mithridates: /Thrace|Cilicia/, Spartacus: /Thrace|Rhone/, Decebalus: /Danube|Moesia|Thrace/, Zabdas: /Syria|Cilicia|Nile/ }; let seen = 0;
    for (let i = 0; i < 300; i++) for (const o of newRun(i * 77 + 1).offers!) { const w = warOf(o.war), land = LANDS[factumOf(o.war)!.land].name; for (const s of w.sides) { expect(s.general.name).not.toBe('Vercingetorix'); const ok = at[s.general.name]; if (ok) { seen++; expect(land, s.general.name).toMatch(ok); } } }
    expect(seen).toBeGreaterThan(60);
  });
  it('takes any answer to any letter, and goes on', () => {
    const seen = new Set<string>(); for (let k = 1; k < 60; k++) { const r = newRun(k * 31); for (let n = 0; n < 8 && !r.over; n++) { while (r.spoils) takeSpoil(r, r.spoils[0]); r.house.pick = undefined; if (r.note) { seen.add(r.note.id); expect(answerNote(r, (k + n) % 2)).toBe(true); expect(r.note).toBeUndefined(); } const c = set(r, 0)!; c.phase = 'over'; c.won = c.me; c.how = 'map'; settleRun(r); } } expect(seen.size).toBeGreaterThan(8);
  });
  it('is not stuck when the man has nothing left to learn', () => { const r = newRun(4); for (let n = 0; n < 14; n++) { while (r.spoils) takeSpoil(r, r.spoils[0]); if (r.house.pick) { expect(r.house.pick.length).toBeGreaterThan(0); r.house.pick = undefined; } if (r.note) { /* since R776 a letter waits for an answer: one of them can always be given */ for (let i = 0; i < 3 && r.note; i++) answerNote(r, i); expect(r.note).toBeUndefined(); } const c = set(r, 0); expect(c, `war ${n}`).toBeDefined(); c!.phase = 'over'; c!.won = c!.me; c!.how = 'map'; settleRun(r); } expect(r.wars).toBe(14); });
});

describe('the great battles', () => {
  it('Cannae: who draws them in and closes on them, as Hannibal did, has the better of it, and sees it', () => {
    let won = 0, up = 0; const n = 60; for (let i = 0; i < n; i++) { const g = newGreat('cannae', 1, 'even', 71 + i * 131), a = g.a!, p = chanceOf(g); let low = 1;
      while (!overOf(g)) { const f = (lane: number, act: string, to?: number) => ordersFor(a, lane).find((o) => o.act === act && (to === undefined || o.to === to)), want = hollow(a) < 2 && a.turn <= 4 ? [f(2, 'give'), f(0, 'press')] : [f(1, 'wheel', 2), f(3, 'wheel', 2)]; fieldTurn(g, want.filter((o): o is Order => !!o)); if (!overOf(g) && a.turn <= 4) low = Math.min(low, chanceOf(g)); } if (overOf(g) === 'won') won++; if (low > p - 0.2) up++; }
    expect(won / n).toBeGreaterThan(0.45); expect(up / n).toBeGreaterThan(0.6);
  }, 120_000);
  it('Alesia: the wall does not fall under the horse that has come down behind them', () => {
    let sent = 0, fell = 0; for (let i = 0; i < 80; i++) { const g = newGreat('alesia', 0, 'even', 9 + i * 131); while (!overOf(g)) { const l = soundMoves(g.b!), own = l.find((m) => m.act === 'own'), climbed = own && g.b!.plan.some((m) => m.at === own.at && m.act === 'storm'); const was = own && g.b!.posts[own.at].men; wallTurn(g, l); if (climbed) { sent++; if (overOf(g) === 'lost' && was! > 40) fell++; } } }
    expect(sent).toBeGreaterThan(15); expect(fell / sent).toBeLessThan(0.1);
  }, 120_000);
  it('Actium: the sails are seen before the wind turns', () => { let seen = 0, n = 0; for (let i = 0; i < 12; i++) { const g = newGreat('actium', 0, 'even', 3 + i * 131); while (!overOf(g)) { const t = g.n!.turn; seaTurn(g, soundSignals(g.n!)); if (t === NOON - 3 || t === NOON - 2) { if (g.n!.last?.says.some((x) => /sails aboard/.test(x))) seen++; } if (t === NOON - 2) n++; } } expect(n).toBeGreaterThan(6); expect(seen).toBeGreaterThanOrEqual(n - 1); }, 60_000);
});
