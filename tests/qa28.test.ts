import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { provinceNameIn } from '../src/data/world';
import { cwTowns } from '../src/engine/civilwar';
import { governJustly, giveCommand } from '../src/engine/military';
import type { GameState } from '../src/engine/types';

const game = (seed: number, scenario: string): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario });

it('the war news names a province as its own year would (consultant review 28)', () => {
  expect(provinceNameIn('gallia_cisalpina', -100)).toBe('Gallia Cisalpina');
  expect(provinceNameIn('gallia_cisalpina', 256)).toBe('northern Italy');
  expect(provinceNameIn('hispania_ulterior', -60)).toBe('Hispania Ulterior');
  expect(provinceNameIn('hispania_ulterior', 251)).toBe('Baetica');
  expect(provinceNameIn('gallia_transalpina', -58)).toBe('Gallia Transalpina');
  expect(provinceNameIn('gallia_transalpina', 260)).toBe('Gaul');
  expect(provinceNameIn('sicilia', 100)).toBe('Sicilia');
});

it('a town that shuts its gates belongs to its own civil war, and needs an army of yours on the march', () => {
  expect(cwTowns(-82)).toContain('Praeneste');
  expect(cwTowns(-49)).toContain('Corfinium');
  expect(cwTowns(69)).toContain('Cremona');
  expect(cwTowns(69)).not.toContain('Praeneste');
  const s = game(5, 'nero');
  s.era = 'civil_war';
  delete s.player.command;
  expect(EVENTS.cw_town.valid!(s, { town: 'Cremona' })).toBe(false);
});

it('an election under the emperors is the Senate\'s vote, and a Christian gives thanks to his own God', () => {
  const s = game(7, 'decius');
  const text = EVENTS.election_won.text(s, { office: 'praetor', place: 1, of: 4 });
  expect(text).toMatch(/Senate/);
  expect(text).not.toMatch(/centuries|tribes/);
  const r = game(7, 'gracchi');
  expect(EVENTS.election_won.text(r, { office: 'consul', place: 1, of: 4 })).toMatch(/tally of the centuries/);
  expect(EVENTS.election_won.options[0].labelFn!(r, {})).toMatch(/Jupiter/);
});

it('a month of just government does not open with one sentence every month', () => {
  const s = game(11, 'gracchi');
  giveCommand(s, 'praetor', 'sicilia', { years: 3 });
  const openings = new Set<string>();
  for (let i = 0; i < 40; i++) openings.add(governJustly(s).split('.')[0]);
  expect(openings.size).toBeGreaterThanOrEqual(4);
});
