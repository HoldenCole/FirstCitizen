import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { repeatCost, dealerCost } from '../src/engine/games';
import { bonds } from '../src/engine/bonds';

type Ctx = Parameters<typeof EVENTS[string]['options'][0]['effect']>[1];
type S = Parameters<typeof EVENTS[string]['options'][0]['effect']>[0];
const open = (ev: string, c: Ctx, s: S) => EVENTS[ev].options.map((o, i) => ({ o, i })).filter(({ o }) => !o.blocked?.(s, c));

it('each hitch offers its own three answers, and none of the others', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 3, scenario: 'social' });
  s.player.money = 500_000;
  for (const hitch of ['flaw', 'panthers', 'crowd']) {
    const c = { hitch, kind: 'ludi', cost: 120_000 };
    const n = open('games_hitch', c, s).length;
    expect(n).toBeGreaterThanOrEqual(2);
    expect(n).toBeLessThanOrEqual(3);
  }
  const flaw = { hitch: 'flaw', kind: 'ludi', cost: 120_000 };
  EVENTS.games_hitch.options[0].effect(s, flaw);
  expect(s.player.money).toBe(500_000 - repeatCost(flaw));
  const pan = { hitch: 'panthers', kind: 'munus', cost: 50_000 };
  const i = open('games_hitch', pan, s)[0].i;
  EVENTS.games_hitch.options[i].effect(s, pan);
  expect(s.player.money).toBe(500_000 - repeatCost(flaw) - dealerCost(pan));
});

it('a friend abroad sends panthers, and you owe him', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 4, scenario: 'social' });
  const f = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  for (const p of Object.values(s.people)) if (p.opinion >= 15) p.opinion = 0;
  f.opinion = 40;
  const c = { hitch: 'panthers', kind: 'munus', cost: 50_000 };
  const idx = EVENTS.games_hitch.options.findIndex((o) => o.label.startsWith('Write to a friend'));
  expect(EVENTS.games_hitch.options[idx].blocked!(s, c)).toBeNull();
  EVENTS.games_hitch.options[idx].effect(s, c);
  expect(bonds(s).some((b) => b.pid === f.id && b.kind === 'gratia')).toBe(true);
});

it('a munus sometimes goes wrong on the day', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 5, scenario: 'social' });
  s.player.inRome = true;
  const a = ACTIONS.find((x) => x.id === 'private_games')!;
  let hitches = 0;
  for (let i = 0; i < 30; i++) { s.pending = []; s.player.money = 100_000; s.stats.monthsPlayed += 48; a.run(s, '0'); if (s.pending.some((e) => e.eventId === 'games_hitch')) hitches++; }
  expect(hitches).toBeGreaterThan(3);
  expect(hitches).toBeLessThan(27);
  // the same mishap does not come back within four years, however many games he gives (R832)
  s.stats.monthsPlayed += 48; const seen: unknown[] = [];
  for (let i = 0; i < 60; i++) { s.pending = []; s.player.money = 100_000; a.run(s, '0'); for (const e of s.pending) if (e.eventId === 'games_hitch') seen.push(e.ctx.hitch); }
  expect(seen.length).toBeGreaterThan(0); expect(new Set(seen).size).toBe(seen.length);
});
