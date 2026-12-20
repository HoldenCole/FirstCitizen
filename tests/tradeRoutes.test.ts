import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { routeOdds, routeNote, ventureOdds } from '../src/engine/commerce';
import { POWER_DEFS } from '../src/data/powers';
import { VENTURES } from '../src/data/trades';
import { foreignOf } from '../src/engine/foreignState';

const game = (seed: number, scenario: string) => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario });

it('every venture route is a real power', () => {
  for (const v of Object.values(VENTURES)) if (v.route) expect(POWER_DEFS[v.route], v.id).toBeTruthy();
});

it('a venture through foreign lands follows the people on its road: their temper, a war with Rome, your friends there', () => {
  const s = game(4, 'trajan');
  s.year = 170;
  const g = foreignOf(s, 'germans');
  g.attitude = 0; delete g.friend; g.you = 0;
  expect(routeOdds(s, 'germans')).toBe(0);
  expect(routeNote(s, 'amber')).toBe('');
  const calm = ventureOdds(s, 'amber');
  // the Marcomannic war closes the amber road
  s.world.wars.push({ id: 'wx', name: POWER_DEFS.germans.warName!, province: 'pannonia', enemyStrength: 60, startedYear: 170, progress: 0, severity: 2 });
  expect(routeOdds(s, 'germans')).toBe(-0.2);
  expect(ventureOdds(s, 'amber')).toBeCloseTo(Math.max(0.1, calm - 0.2), 5);
  expect(routeNote(s, 'amber')).toMatch(/at war with Rome: −20%/);
  s.world.wars = [];
  // a guest-friend among them, and a court that likes you
  g.friend = 'Vannius'; g.you = 60;
  expect(routeOdds(s, 'germans')).toBe(0.07);
  expect(routeNote(s, 'amber')).toMatch(/guest-friend Vannius: \+7%/);
});

it('a people that no longer stands no longer moves the odds', () => {
  const s = game(4, 'catiline');
  s.year = 100;
  expect(routeOdds(s, 'gauls')).toBe(0);
});
