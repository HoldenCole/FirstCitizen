import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/persecutorum';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { forgiveOdds, persecutorMonthly, SEIZE_ODDS } from '../src/engine/persecutorum';
import { rel } from '../src/engine/religionState';
import { setStatus } from '../src/engine/faithState';
import type { GameState } from '../src/engine/types';

function game(year: number, status: 0 | 1 | 2 | 3, seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'constantine', faith: 'pagan' });
  s.pending = []; s.year = year; s.month = 5;
  setStatus(s, status);
  s.people[s.playerId].exiled = false;
  s.people[s.playerId].birthYear = year - 45;
  s.player.money = 50_000;
  s.flags.persecutor = 1;
  return s;
}

/** drive the monthly hook (the gap lifted each time) until a scene comes up */
function next(s: GameState): string | undefined {
  for (let k = 0; k < 5000; k++) {
    s.pending = []; delete s.flags.persecAt;
    persecutorMonthly(s);
    if (s.pending[0]) { const id = s.pending[0].eventId; s.pending = []; return id; }
  }
  return undefined;
}
const pick = (s: GameState, id: string, label: string) => EVENTS[id].options.find((o) => o.label.startsWith(label))!.effect(s, {});

it('before the peace of the Church, the martyrs\' acts name the magistrate, once', () => {
  const s = game(250, 0);
  expect(next(s)).toBe('persec_acts');
  const stress = s.player.stress;
  pick(s, 'persec_acts', 'Read it yourself');
  expect(s.flags.sawMartyrs).toBe(1);
  expect(s.player.stress).toBe(stress + 3);
  expect(next(s)).toBeUndefined(); // nothing more while the Church is still hunted
  expect(EVENTS.persec_acts.options[0].hint!(s, {})).toContain(`${Math.round(SEIZE_ODDS * 100)}%`);
});

it('after the peace, the martyr\'s son comes first, then the book; forgiveness ends it', () => {
  const s = game(316, 2);
  expect(next(s)).toBe('persec_son');
  expect(next(s)).toBe('persec_book');
  const before = rel(s).favour ?? 0;
  pick(s, 'persec_book', 'Endow a shrine');
  expect(s.player.money).toBe(45_000);
  expect((rel(s).favour ?? 0) - before).toBe(20);
  expect(s.flags.persecutor).toBeUndefined();
  expect(next(s)).toBeUndefined();
});

it('the son\'s forgiveness is a roll stated in the hint; restitution is certain', () => {
  const s = game(320, 2);
  expect(EVENTS.persec_son.options[0].hint!(s, {})).toContain(`${Math.round(forgiveOdds(s) * 100)}%`);
  pick(s, 'persec_son', 'Pay his family back');
  expect(s.player.money).toBe(47_000);
  expect(s.flags.persecutor).toBeUndefined();
});

it('the court remembers only once the Church is favoured, and only a man of weight', () => {
  const s = game(330, 3);
  s.flags.persecSon = 1; s.flags.persecBook = 1;
  s.people[s.playerId].senator = true;
  expect(next(s)).toBe('persec_court');
  const inf = s.player.influence;
  pick(s, 'persec_court', 'Withdraw your name');
  expect(s.player.influence).toBe(Math.max(0, inf - 3));
  const t = game(330, 2);
  t.flags.persecSon = 1; t.flags.persecBook = 1;
  t.people[t.playerId].senator = true;
  expect(next(t)).toBeUndefined();
});

it('nothing comes to a man with no tribunal behind him, an exile, or the dead', () => {
  const s = game(316, 2);
  delete s.flags.persecutor;
  expect(next(s)).toBeUndefined();
  const e = game(316, 2);
  e.people[e.playerId].exiled = true;
  expect(next(e)).toBeUndefined();
  const d = game(316, 2);
  d.gameOver = { reason: 'test', score: 0 };
  expect(next(d)).toBeUndefined();
});
