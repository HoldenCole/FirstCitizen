import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/game';
import { exportSave, importSave, migrate } from '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { DEFAULT_RULES, RULE_KEYS, RULE_SCALE, rulesOf, ruleScale } from '../src/engine/rules';
import { mortality } from '../src/engine/family';
import { yearlyWars } from '../src/engine/military';
import { rivalsMonthly } from '../src/engine/rivals';
import { headOf } from '../src/engine/rivalState';
import { absMonth } from '../src/engine/courts';
import { BASE_SCENE_CHANCE, AFTER_SCENE_SHARE, RULE_TEXT, rulesLine } from '../src/ui/rulesText';
import type { RuleLevel } from '../src/engine/types';

const BASE = { praenomen: 'Marcus', nomen: 'Fabius', background: 'nobilis' as const, seed: 7 };

it('the dials chosen on the new-game screen are stored in the save; any left out are ordinary', () => {
  const s = createNewGame({ ...BASE, rules: { pace: 'high', mortality: 'low', frontiers: 'high', rivals: 'low' } });
  expect(s.rules).toEqual({ pace: 'high', mortality: 'low', frontiers: 'high', rivals: 'low' });
  expect(ruleScale(s, 'pace')).toBeCloseTo(4 / 3, 9);
  expect(ruleScale(s, 'mortality')).toBe(0.6);
  expect(ruleScale(s, 'frontiers')).toBe(1.5);
  expect(ruleScale(s, 'rivals')).toBe(0.6);
  // a save keeps its rules (save = JSON, through the export code and migrate)
  expect(importSave(exportSave(s)).rules).toEqual(s.rules);
  const t = createNewGame({ ...BASE, rules: { mortality: 'high' } });
  expect(t.rules).toEqual({ ...DEFAULT_RULES, mortality: 'high' });
  expect(ruleScale(t, 'mortality')).toBe(1.5);
  const u = createNewGame(BASE);
  expect(u.rules).toEqual(DEFAULT_RULES);
  for (const k of RULE_KEYS) expect(ruleScale(u, k)).toBe(1);
});

it('an old save without rules plays by the ordinary ones', () => {
  const s = createNewGame(BASE);
  delete s.rules;
  expect(rulesOf(s)).toEqual(DEFAULT_RULES);
  for (const k of RULE_KEYS) expect(ruleScale(s, k)).toBe(1);
  expect(rulesLine(s)).toBe('Pace of life ordinary · Mortality Roman · Frontiers ordinary · Rivals ordinary');
  const old = JSON.parse(JSON.stringify(s));
  old.version = 12;
  expect(migrate(old).rules).toEqual(DEFAULT_RULES);
});

it('the Mortality dial scales each death chance: an ordinary man of sixty dies 1.5× as often when harsh, 0.6× when gentle', () => {
  const s = createNewGame(BASE);
  const fam = Object.values(s.families).find((f) => !f.isPlayer)!;
  const p = makePerson(s, { familyId: fam.id, gender: 'm', birthYear: s.year - 60, nomen: fam.nomen, health: 60, traits: [] });
  const at = (lv: RuleLevel) => { s.rules = { ...DEFAULT_RULES, mortality: lv }; return mortality(s, p); };
  const normal = at('normal');
  expect(normal).toBeGreaterThan(0.01);
  expect(at('high') / normal).toBeCloseTo(1.5, 9);
  expect(at('low') / normal).toBeCloseTo(0.6, 9);
});

it('the Frontiers dial reaches the yearly risk of war on each frontier', () => {
  const s = createNewGame(BASE);
  s.flags.fasti_drift = 1; // off history's rails, where a year is not played three hundred times over (R541)
  const rng0 = s.rng;
  const wars = (lv: RuleLevel) => {
    s.rules = { ...DEFAULT_RULES, frontiers: lv };
    s.rng = rng0; // the same dice for each setting
    let n = 0;
    for (let i = 0; i < 300; i++) {
      s.world.wars = []; s.world.slaveUnrest = 0; s.world.militaryStrength = 50;
      yearlyWars(s);
      n += s.world.wars.length;
    }
    return n;
  };
  const low = wars('low'), normal = wars('normal'), high = wars('high');
  expect(normal).toBeGreaterThan(30);
  expect(low).toBeLessThan(normal);
  expect(normal).toBeLessThan(high);
  expect(high / low).toBeGreaterThan(1.8); // 1.5 / 0.6 = 2.5, less a little where four wars at once is the cap
});

it('the Rivals dial scales how fast a rival house ripens its plan', () => {
  const s = createNewGame(BASE);
  const fam = Object.values(s.families).find((f) => !f.isPlayer && headOf(s, f))!;
  fam.relation = -30;
  s.month = 1; // not a month when a new rival house is sought (rivalsMonthly looks every third month)
  const gain = (lv: RuleLevel) => {
    s.rules = { ...DEFAULT_RULES, rivals: lv };
    s.rivals = [{ famId: fam.id, plan: 'coalition', progress: 0, since: absMonth(s), memory: [], tags: [] }];
    rivalsMonthly(s);
    return s.rivals.find((r) => r.famId === fam.id)!.progress;
  };
  const normal = gain('normal');
  expect(normal).toBeGreaterThan(0);
  expect(gain('high') / normal).toBeCloseTo(1.5, 9);
  expect(gain('low') / normal).toBeCloseTo(0.6, 9);
});

it('the words on the new-game screen state the numbers the dials move', () => {
  expect(RULE_TEXT.pace.desc('low')).toContain('a chance scene comes 20% of the time');
  expect(RULE_TEXT.pace.desc('normal')).toContain('a chance scene comes 30% of the time');
  expect(RULE_TEXT.pace.desc('high')).toContain('a chance scene comes 40% of the time');
  expect(RULE_TEXT.mortality.desc('low')).toContain('40% less often');
  expect(RULE_TEXT.mortality.desc('high')).toContain('50% more often');
  expect(RULE_TEXT.frontiers.desc('low')).toContain('40% less often');
  expect(RULE_TEXT.frontiers.desc('high')).toContain('50% more often');
  expect(RULE_TEXT.rivals.desc('low')).toContain('40% more slowly');
  expect(RULE_TEXT.rivals.desc('high')).toContain('50% faster');
  for (const k of RULE_KEYS) expect(RULE_SCALE[k].normal).toBe(1); // the middle button is the ordinary world
  // the chance the words promise is the one the month rolls
  const turnSrc = readFileSync(join(__dirname, '../src/engine/turn.ts'), 'utf8');
  expect(turnSrc).toContain(`export const RANDOM_EVENT_CHANCE = ${BASE_SCENE_CHANCE};`);
  expect(turnSrc).toContain(`export const AFTER_SCENE = ${AFTER_SCENE_SHARE};`);
  expect(turnSrc).toContain("const evChance = RANDOM_EVENT_CHANCE * (afterScene ? AFTER_SCENE : 1) * ruleScale(s, 'pace')");
  const s = createNewGame({ ...BASE, rules: { pace: 'high', frontiers: 'low', rivals: 'high' } });
  expect(rulesLine(s)).toBe('Pace of life busy · Mortality Roman · Frontiers quiet · Rivals relentless');
});
