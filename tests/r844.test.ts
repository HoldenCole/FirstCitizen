// R844: a great work, built month by month (engine/opus.ts): what is wet cracks when it is loaded, the other man wants the same
// stone, men and money, the builder can see to all of it, and a life that raises nothing is the same life as before.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { endMonth } from '../src/engine/game';
import { KINDS, SIGNS, SITES, type OpusKind, type OpusSite } from '../src/data/opera';
import { ACTIONS } from '../src/engine/actions';
import { createNewGame } from '../src/engine/newgame';
import { canOpen, canWork, chooseSite, crackOdds, idle, kindBar, kindsNow, laid, mendCrack, monthCost, needOf, newOpus, openOpus, openRisk, opusStrike, opusStrokes, opusTurn, partDone, setCrew, setGang, worthOf } from '../src/engine/opus';
import { sampleGame } from '../src/engine/samples';
import type { GameState } from '../src/engine/types';
import { player } from '../src/engine/util';
import { opusPlate } from '../src/ui/opusArt';

const rome = (seed = 7, scenario = 'tiberius'): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed, scenario } as never); s.pending = []; s.era = 'republic'; player(s).senator = true; player(s).offices = [{ office: 'quaestor', year: s.year - 8 }, { office: 'praetor', year: s.year - 2 }]; s.player.money = 9_000_000; s.player.inRome = true; s.player.actionsLeft = 3; return s; };
const site = (s: GameState, k: OpusKind, w: OpusSite = 'aventine') => { s.player.opus = newOpus(s, k); chooseSite(s, w); return s.player.opus!; };
const month = (s: GameState): void => { opusTurn(s); s.month = (s.month + 1) % 12; if (!s.month) s.year++; s.stats.monthsPlayed++; s.player.actionsLeft = 3; };

describe('the site', () => {
  it('goes up from the ground, and cracks only where wet work is loaded', () => {
    const s = rome(), o = site(s, 'portico');
    expect(canWork(o, 0)).toBe(true); expect(canWork(o, 1)).toBe(false); expect(crackOdds(o, 0)).toBe(0);
    o.parts[0] = { done: needOf(o, 0), green: 0 }; o.at = [0, 3, 0, 0]; expect(crackOdds(o, 0)).toBe(0);
    o.parts[0].green = 3; const wet = crackOdds(o, 0); expect(wet).toBeGreaterThan(0.1);
    o.at = [0, 1, 0, 0]; expect(crackOdds(o, 0)).toBeLessThan(wet);
    o.at = [0, 3, 0, 0]; opusStrike(s, 'shore', 0); expect(crackOdds(o, 0)).toBeLessThan(wet * 0.5);
  });
  it('gives no gang that has not been hired, and pays for none that is not there', () => {
    const s = rome(), o = site(s, 'portico'); for (let i = 0; i < 9; i++) setGang(s, 0, 1); expect(idle(o)).toBe(0);
    const three = monthCost(s, o); setCrew(s, -1); expect(o.crew).toBe(2); expect(monthCost(s, o)).toBeLessThan(three); expect(o.at[0]).toBe(2);
    for (let i = 0; i < 9; i++) setCrew(s, 1); expect(o.crew).toBe(6);
  });
  it('a deed costs an action, and none is done twice in a month', () => {
    const s = rome(), o = site(s, 'portico'); opusStrike(s, 'walk', 0); expect(s.player.actionsLeft).toBe(2); expect(opusStrike(s, 'walk', 0)).toBe(false); expect(s.player.actionsLeft).toBe(2);
    month(s); expect(opusStrokes(s, 0).find((x) => x.id === 'walk')!.why).toBeUndefined(); expect(o.stone).toBeGreaterThanOrEqual(0);
  });
  it('waits for a word when it has cracked, and money cannot be got by asking for it', () => {
    const s = rome(), o = site(s, 'portico'); o.parts[0] = { done: 5, green: 2 }; o.parts[1] = { done: 4, green: 2 }; o.crack = 0; const was = laid(o); month(s); expect(laid(o)).toBe(was);
    mendCrack(s, 'iron'); expect(o.crack).toBeUndefined(); expect(o.parts[0].flaw).toBe(1); expect(openRisk(o)).toBeGreaterThan(0.1);
    const t = rome(3), q = site(t, 'portico'); let asked = 0; for (let i = 0; i < 40 && q.crack === undefined; i++) { t.player.actionsLeft = 3; q.did = { m: -1, l: [] }; if (opusStrokes(t, 0).find((x) => x.id === 'ask')!.why) break; opusStrike(t, 'ask', 0); asked++; }
    expect(q.mine).toBeLessThanOrEqual(1); expect(asked).toBeGreaterThan(0);
  });
  it('is built by the builder alone, to the end, for a man who never looks at it', () => {
    for (const k of ['shrine', 'portico', 'baths'] as const) { const s = rome(5), o = site(s, k); o.auto = 1; let n = 0; while (s.player.opus && n++ < 60) month(s); expect(s.player.opus, k).toBeUndefined(); expect(s.player.works!.some((w) => w.kind === k && w.site === 'aventine')).toBe(true); }
  });
  it('pays more to the first, less for a bare one, and falls no further than it says', () => {
    const s = rome(), o = site(s, 'portico', 'forum'); o.parts = KINDS.portico.parts.map((p) => ({ done: p[1], green: 0 })); expect(canOpen(o) && partDone(o, 3)).toBe(true); expect(openRisk(o)).toBe(0);
    const best = worthOf(o, 'own'); o.his!.open = 1; expect(worthOf(o, 'own').dig).toBeLessThan(best.dig); delete o.his!.open; o.parts[3].done = 0; expect(worthOf(o, 'own').dig).toBeLessThan(best.dig);
    o.parts[3].done = 4; const d = player(s).dignitas, r = openOpus(s, 'own')!; expect(r.fell).toBe(false); expect(player(s).dignitas - d).toBe(best.dig); expect(s.player.opus).toBeUndefined();
    expect(kindBar(s, 'portico')).toMatch(/still stands/);
  });
  it('a sign may mean the one thing or the other, and every plan of his has a sign', () => { for (const p of ['haste', 'buy', 'lure', 'ask', 'talk']) for (const i of [0, 1]) expect(SIGNS.some((x) => x.plans[i] === p), `${p} ${i}`).toBe(true); });
  it('offers nothing before its time', () => { const s = rome(7, 'hannibal'); expect(kindsNow(s)).not.toContain('theatre'); expect(kindsNow(s)).not.toContain('baths'); expect(kindsNow(s)).toContain('shrine'); });
});
describe('in a life', () => {
  it('goes on from month to month in a real year, and is not lost with a save', () => {
    let s = rome(11); const a = ACTIONS.find((x) => x.id === 'great_work')!; expect(a.blocked!(s)).toBeNull(); a.run(s, 'portico'); chooseSite(s, 'campus'); s.player.opus!.auto = 1;
    for (let i = 0; i < 6; i++) { s.pending = []; endMonth(s, 'abstain'); s = JSON.parse(JSON.stringify(s)); } expect(laid(s.player.opus!)).toBeGreaterThan(3);
  });
  it('changes nothing for a man who raises nothing', () => { const run = (): string => { const s = rome(13); for (let i = 0; i < 4; i++) { s.pending = []; endMonth(s, 'abstain'); } return JSON.stringify([s.rng, s.player.money, s.player.popularity]); }; expect(run()).toBe(run()); const s = rome(13), r = s.rng; opusTurn(s); expect(s.rng).toBe(r); });
  it('can be tried by itself from the title', () => { const s = sampleGame('opus', 4)!; expect(s.player.opus?.kind).toBe('portico'); expect(chooseSite(s, 'forum')).toMatch(/ground is yours/); });
  it('is drawn in every state', () => { for (const k of Object.keys(KINDS) as OpusKind[]) for (const w of Object.keys(SITES) as OpusSite[]) for (const f of [0, 0.5, 1]) { const d = opusPlate({ kind: k, site: w, done: [f, f, f, f], green: [f / 2, 0, 0, 0], gangs: [1, 0, 1, 0], idle: 1, stone: 4, his: { done: f, crew: 2, open: f === 1 } }); expect(d, `${k} ${w} ${f}`).not.toMatch(/NaN|undefined/); } });
});
