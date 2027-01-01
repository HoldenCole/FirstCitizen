import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { exportSave, importSave } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { edge, grown, knowsTraps, noteFight, schooling } from '../src/engine/manus';
import { GROWTHS, USUS, clearOf, growthTip, nextStep, pointsOf, stepAt, type Growth } from '../src/engine/usus';
import { comradeOdds, forwardOdds, leadOdds } from '../src/engine/soldier';
import { rulesLine, rulesTip } from '../src/ui/rulesText';
import { player } from '../src/engine/util';
import { newOrdo } from '../src/engine/ordo';
import { newAcies } from '../src/engine/acies';
import { openWar } from '../src/engine/conquest/begin';
import { atPace, clearer, skilled } from '../src/engine/conquest/usus';
import { chanceFor } from '../src/engine/conquest/proelium';
import { seaChance } from '../src/engine/conquest/rules';
import { armiesOf, other } from '../src/engine/conquest/state';
import { pack, unpack } from '../src/engine/conquest/save';
import type { GameState } from '../src/engine/types';

const man = (usus?: Growth): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Fabius', background: 'miles', seed: 7, ...(usus === undefined ? {} : { rules: { usus } }) }); player(s).stats.martial = 8; return s; };
const fights = (s: GameState, won: number, lost = 0): string => { let t = ''; for (let i = 0; i < won; i++) t = noteFight(s, true) || t; for (let i = 0; i < lost; i++) t = noteFight(s, false) || t; return t; };

describe('a life', () => {
  it('a victory teaches twice what a fight does, and the multiplier multiplies it', () => {
    expect(pointsOf(4, 2, 1)).toBe(6); expect(pointsOf(4, 2, 3)).toBe(18); expect(stepAt(2)).toBe(0); expect(stepAt(3)).toBe(1); expect(stepAt(400)).toBe(USUS.length);
    const at = GROWTHS.map((g) => { const s = man(g); fights(s, 8); return grown(s); });
    expect(at[0]).toBe(0); for (let i = 1; i < at.length; i++) expect(at[i]).toBeGreaterThanOrEqual(at[i - 1]); expect(at[4]).toBe(5); expect(at[2]).toBe(3);
    const a = man(), b = man(); fights(a, 4); fights(b, 0, 4); expect(grown(a)).toBeGreaterThan(grown(b));
  });
  it('each step gives skill once, better odds, and fewer false signs, and says so', () => {
    const s = man(); s.player.soldier ??= undefined; const m = player(s).stats.martial, said = fights(s, 2);
    expect(grown(s)).toBe(1); expect(player(s).stats.martial).toBe(m + 1); expect(said).toMatch(/War has made you blooded: .*\+1.*\+2%.*15% rarer/);
    expect(noteFight(s, false)).toBe(''); expect(player(s).stats.martial).toBe(m + 1);
    fights(s, 20); expect(grown(s)).toBe(5); expect(player(s).stats.martial).toBe(m + 5); expect(edge(s)).toBeCloseTo(0.1); expect(knowsTraps(s)).toBe(true); expect(clearOf(5)).toBeCloseTo(0.25);
    expect(schooling(s)!.next).toBe(''); expect(JSON.stringify(schooling(s))).not.toMatch(/undefined|NaN/);
  });
  it('the soldier sees it in his odds', () => {
    const s = man(); if (!s.player.soldier) return expect(s.player.soldier).toBeTruthy(); const was = [forwardOdds(s), comradeOdds(s), leadOdds(s)], m = player(s).stats.martial;
    fights(s, 4); player(s).stats.martial = m; [forwardOdds(s), comradeOdds(s), leadOdds(s)].forEach((p, i) => expect(p - was[i]).toBeCloseTo(0.04));
  });
  it('a changed pace pays no step twice', () => {
    const s = man(1), m = player(s).stats.martial; fights(s, 4); s.rules!.usus = 0; expect(grown(s)).toBe(0); noteFight(s, true); s.rules!.usus = 1; fights(s, 1); expect(player(s).stats.martial).toBe(m + grown(s));
  });
  it('an older save learns at the usual pace, and its menu line is as it was', () => {
    const s = man(); expect(s.rules!.usus).toBeUndefined(); expect(rulesLine(s)).not.toMatch(/experience/); fights(s, 2); expect(grown(s)).toBe(1); expect(rulesTip(s)).toMatch(/Battle experience/);
    const t = man(2); expect(rulesLine(t)).toMatch(/Battle experience ×2$/); expect(importSave(exportSave(t)).rules!.usus).toBe(2);
  });
  it('the dial says what it does', () => { expect(growthTip(0)).toMatch(/nothing/); expect(growthTip(1)).toMatch(/blooded after 2 victories, and a master of war after 20/); expect(growthTip(3)).toMatch(/after 1 victory,/); expect(nextStep(1, 1, 1)).toEqual({ wins: 1, name: 'blooded' }); expect(nextStep(0, 0, 0)).toBeUndefined(); });
  it('false signs are rarer, and the next move is still nobody\'s to see', () => {
    const lie = (clear: number): number => newAcies({ rng: 3 } as GameState, { p: 0.5, style: 'host', ground: 'plain', mind: { t: 'cunning', clear } }).mind!.lie; expect(lie(0.25)).toBeCloseTo(lie(1) * 0.25);
    const truth = (clear: number): number => { let sly = 0, fooled = 0; const s = { rng: 11 } as GameState; for (let i = 0; i < 4000; i++) { const o = newOrdo(s, { sword: 0.5, pull: 0.5, health: 90, tide: 0, names: [], clear }); for (const f of o.foes) if (f.look === 'raise' && f.kind === 'feint' && f.eye?.length === 2) { sly++; if (!f.eye.includes(f.at!)) fooled++; } } return fooled / sly; };
    const a = truth(1), b = truth(0.25); expect(a).toBeGreaterThan(0.1); expect(b).toBeLessThan(a * 0.5); expect(b).toBeGreaterThan(0);
  });
});
describe('a war of Conquest', () => {
  const war = (by?: Growth) => atPace(openWar('hannibal', 0, 'even', 5), by);
  it('without a pace nothing changes', () => { const c = openWar('hannibal', 0, 'even', 5); c.tally.won = 9; expect(skilled(c)).toBe(0); expect(clearer(c)).toBe(1); expect(atPace(c, 0).usus).toBeUndefined(); });
  it('victories make the odds better on both ends, on land and at sea', () => {
    const c = war(1), a = armiesOf(c, 0)[0], h = armiesOf(c, other(0))[0], on = () => [chanceFor(c, a, h, 0, h.at, 'field'), 1 - chanceFor(c, h, a, 0, a.at, 'field'), seaChance(c, 0), 1 - seaChance(c, 1)], was = on();
    c.tally.won = 4; expect(skilled(c)).toBe(2); on().forEach((p, i) => expect(p).toBeGreaterThan(was[i])); expect(clearer(c)).toBeCloseTo(0.7);
  });
  it('a faster pace is faster, and two at one table have none', () => { const a = war(1), b = war(3); a.tally.won = b.tally.won = 3; expect(skilled(b)).toBeGreaterThan(skilled(a)); b.two = {} as never; expect(skilled(b)).toBe(0); });
  it('what the man fought before counts, and the war is kept with it', () => { const c = war(1); c.dux = { battles: [6, 2] } as never; expect(skilled(c)).toBe(2); delete c.dux; expect(unpack(pack(c))!.usus).toBe(1); const bad = JSON.parse(JSON.stringify(c)); bad.usus = 9; expect(unpack(pack(bad))).toBeUndefined(); });
});
