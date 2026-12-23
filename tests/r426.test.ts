// R426: tolls on the road, a venture's moment when it crosses a foreign people's lands (engine/portoria.ts,
// engine/fortune.ts venture_moment kind 'tolls', engine/commerce.ts momentKind).
import { it, expect } from 'vitest';
import '../src/engine/game';
import type { GameState } from '../src/engine/types';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { momentKind } from '../src/engine/commerce';
import { atWarWithRome, foreignOf } from '../src/engine/foreignState';
import { TOLLS, writeOdds } from '../src/engine/portoria';
import { player } from '../src/engine/util';
import { VENTURES } from '../src/data/trades';

function trader(sc: string, year: number, kind: string, seed = 2): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'novus', seed, scenario: sc } as never);
  s.year = year; s.pending = []; s.world.wars = [];
  s.player.money = 100_000;
  s.player.ventures = [{ kind, stake: VENTURES[kind].stake, due: 1_000_000, odds: 0.6, partner: 'Aulus Caecina of Ostia', ship: 'Fortuna' }];
  return s;
}
const opt = (_s: GameState, label: string) => EVENTS.venture_moment.options.find((o) => o.label === label)!;
const ctx = { i: 0, kind: 'tolls' };

it('only a venture through a standing people at peace with Rome meets their toll-men', () => {
  const kinds = (s: GameState, kind: string) => new Set(Array.from({ length: 200 }, () => momentKind(s, { kind })));
  expect(kinds(trader('gracchi', -100, 'wine_gaul'), 'wine_gaul').has('tolls')).toBe(true);
  expect(kinds(trader('gracchi', -100, 'grain_sicily'), 'grain_sicily').has('tolls')).toBe(false); // no foreign road
  const war = trader('gracchi', -100, 'wine_gaul');
  war.world.wars.push({ id: 'w1', name: 'the Arverni', province: 'gallia_transalpina', enemyStrength: 50, startedYear: -100, progress: 0, severity: 2 });
  // at war with Rome the road is shut outright (commerce.ts routeOdds), and no toll is asked
  expect(atWarWithRome(war, 'gauls')).toBe(true);
  expect(kinds(war, 'wine_gaul').has('tolls')).toBe(false);
  expect(kinds(trader('trajan', 120, 'wine_gaul'), 'wine_gaul').has('tolls')).toBe(false); // Gaul is Roman: no people on the road
});

it('the toll-men speak for their road and age, and each answer does what its hint says', () => {
  const s = trader('gracchi', -100, 'wine_gaul');
  expect(EVENTS.venture_moment.text(s, ctx)).toMatch(/Cabillonum on the Arar/);
  const b = trader('gracchi', -100, 'tin_britain');
  expect(EVENTS.venture_moment.text(b, ctx)).toMatch(/Veneti/);
  b.year = -50;
  expect(EVENTS.venture_moment.text(b, ctx)).toMatch(/British shore/);
  // pay: a tenth of the stake, +10% to come home
  const pay = opt(s, 'Pay what they ask.');
  expect(pay.hidden!(s, ctx)).toBe(false);
  expect(pay.hint!(s, ctx)).toBe(`−2,000 denarii; +10% to come home`);
  const m = s.player.money;
  pay.effect(s, ctx);
  expect(m - s.player.money).toBe(VENTURES.wine_gaul.stake * TOLLS.pay);
  expect(s.player.ventures![0].odds).toBeCloseTo(0.7);
  // write: a guest-friend at their court counts
  const w = trader('gracchi', -100, 'wine_gaul');
  delete foreignOf(w, 'gauls').friend; // the start's inherited tie may already sit at their court (R454)
  const base = writeOdds(w, 'gauls');
  foreignOf(w, 'gauls').friend = 'Diviciacus';
  expect(writeOdds(w, 'gauls')).toBeCloseTo(Math.min(0.85, base + TOLLS.writeFriend));
  expect(opt(w, 'Write to their court.').hint!(w, ctx)).toMatch(/the Gauls' regard for you \+2/);
  // the Senate's letter is a senator's to send
  const r = opt(w, 'Have Rome remind them who it is.');
  player(w).senator = false;
  expect(r.blocked!(w, ctx)).toMatch(/senator/);
  player(w).senator = true;
  expect(r.blocked!(w, ctx)).toBeNull();
  const att = foreignOf(w, 'gauls').attitude;
  r.effect(w, ctx);
  expect(foreignOf(w, 'gauls').attitude - att).toBe(TOLLS.senAtt);
  // the toll answers are hidden for any other moment
  expect(pay.hidden!(s, { i: 0, kind: 'storm' })).toBe(true);
});
