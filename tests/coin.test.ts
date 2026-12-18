import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { coinLegend, coinSpec, coinSvg, smokeOf, waxSvg } from '../src/ui/coinSvg';

it('a coin portrait follows the fashions of the year, the age and the rank of its man', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 9, scenario: 'catiline' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 30;
  let sp = coinSpec(s, pc);
  expect(sp.beard).toBe(false); // shaven in the Republic
  expect(sp.child).toBe(false);
  pc.offices.push({ office: 'consul', year: s.year });
  expect(coinSpec(s, pc).metal).toBe('gold');
  pc.birthYear = s.year - 70;
  sp = coinSpec(s, pc);
  expect(sp.wrinkles).toBe(3);
  expect(['receding', 'bald']).toContain(sp.hair);
  pc.birthYear = s.year - 9;
  sp = coinSpec(s, pc);
  expect(sp.child).toBe(true);
  expect(sp.amulet).toBe('bulla');
  // under Hadrian a grown man wears a beard
  s.year = 130;
  pc.birthYear = 95;
  expect(coinSpec(s, pc).beard).toBe(true);
  s.year = 330;
  expect(coinSpec(s, pc).beard).toBe(false);
});

it('the legend is cut in the letters of the coins', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 9, scenario: 'catiline' });
  const pc = s.people[s.playerId];
  pc.cognomen = 'Cicero';
  expect(coinLegend(pc, false)).toBe('M·TVLLIVS·CICERO');
  expect(coinLegend(pc, true)).toBe('IMP·M·TVLLIVS·CICERO');
});

it('a coin draws as SVG, with the legend only when there is room for it', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 9, scenario: 'catiline' });
  const sp = coinSpec(s, s.people[s.playerId]);
  const small = coinSvg(sp, 56), big = coinSvg(sp, 132);
  expect(small.startsWith('<svg')).toBe(true);
  expect(small).not.toContain('textPath');
  expect(big).toContain('textPath');
  expect(big).not.toMatch(/NaN|undefined/);
});

it('the dead keep the face and the fashion of the year they died', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 9, scenario: 'catiline' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 40;
  pc.alive = false;
  pc.deathYear = s.year;
  const atDeath = coinSpec(s, pc);
  s.year += 200; // two centuries later, under the bearded emperors
  if (s.year >= 117 && s.year < 312) expect(coinSpec(s, pc).beard).toBe(false);
  expect(coinSpec(s, pc).wrinkles).toBe(atDeath.wrinkles); // he does not go on ageing in his grave
});

it('a wax mask stands in its shrine: closed eyes for the dead, darker with the smoke of years', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 9, scenario: 'catiline' });
  const sp = coinSpec(s, s.people[s.playerId]);
  const living = waxSvg(sp, true, 0, '#8c1c13');
  const dead = waxSvg(sp, false, 2, '#8c1c13');
  expect(living.startsWith('<svg')).toBe(true);
  expect(living).not.toMatch(/NaN|undefined/);
  expect(dead).not.toBe(living);
  expect(smokeOf(undefined)).toBe(0);
  expect(smokeOf(10)).toBe(0);
  expect(smokeOf(60)).toBe(1);
  expect(smokeOf(150)).toBe(2);
});

it('a man wears the hair of his age: comma-locks under the Julio-Claudians, the crop and stubble of the soldier emperors, Constantine\'s cap', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 9, scenario: 'catiline' });
  const pc = s.people[s.playerId];
  const at = (year: number, ageNow: number) => { s.year = year; pc.birthYear = year - ageNow; return coinSpec(s, pc); };
  expect(at(-63, 30).hair).toBe('curls');
  expect(at(14, 30).hair).toBe('fringe');
  expect(at(60, 30).hair).toBe('steps');
  expect(at(105, 30).hair).toBe('fringe');
  const soldier = at(250, 40);
  expect(soldier.hair).toBe('crop');
  expect(soldier.beard && soldier.stubble).toBe(true);
  const hadrianic = at(140, 40);
  expect(hadrianic.beard).toBe(true);
  expect(hadrianic.stubble).toBe(false);
  expect(at(330, 30).hair).toBe('cap');
  expect(at(362, 30).beard).toBe(true); // Julian's philosopher's beard
  const big = coinSvg(at(250, 40), 132);
  expect(big).toContain('-relief'); // the light catches the edge of the relief
  expect(big).not.toMatch(/NaN|undefined/);
});
