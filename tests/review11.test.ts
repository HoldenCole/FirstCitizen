import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { cueFor } from '../src/ui/sound';
import { lineFor } from '../src/engine/altercatio';

const game = (seed = 7) => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed, scenario: 'social' });

it('a dead tribune cannot cost you the triumph', () => {
  const s = game();
  const ev = EVENTS.triumph_veto;
  const ctx = { tid: 'nobody' };
  expect(ev.valid?.(s, ctx) ?? true).toBe(true);
  const ride = ev.options[0];
  expect(ride.blocked?.(s, ctx)).toBeNull();
  for (const o of ev.options.slice(1)) expect(o.blocked?.(s, ctx)).toBeTruthy();
  s.pending = []; ride.effect(s, ctx);
  expect(s.pending.some((p) => p.eventId === 'triumph')).toBe(true);
});

it('the recovered ransom goes back to whoever paid it', () => {
  const s = game();
  const before = s.player.money;
  s.player.money = before + 100_000;
  const base = s.player.money;
  // the cities of Asia paid: you get nothing back but clients
  let paidOff = false;
  for (let k = 0; k < 60 && !paidOff; k++) {
    s.player.money = base; s.pending = [];
    const out = EVENTS.pirates_freed.options[0].effect(s, { sum: 50_000, payer: 'asia', proud: 0 });
    if (s.pending.some((p) => p.eventId === 'pirates_caught')) {
      paidOff = true;
      expect(s.player.money).toBe(base - 3_000);
      expect(out).toContain('Miletus');
      expect(EVENTS.pirates_caught.title(s, { proud: 0 })).toBe('Pirates in Chains');
    }
  }
  expect(paidOff).toBe(true);
});

it('sound: failure is never a fanfare', () => {
  expect(cueFor('You were not elected.')).toBe('fail');
  expect(cueFor('Your legions are routed.')).toBe('fail');
  expect(cueFor('You are elected consul.')).toBe('horn');
  expect(cueFor('+2,000 denarii')).toBe('coin');
});

it('the jibe at your ancestors only lands on a new man; lines turn round when you opposed the motion', () => {
  const s = game();
  s.families[s.playerFamilyId].prestige = 10;
  expect(lineFor(s, 'wit', 'for', 0)).toContain('none of his own');
  s.families[s.playerFamilyId].prestige = 60;
  expect(lineFor(s, 'wit', 'for', 0)).not.toContain('none of his own');
  expect(lineFor(s, 'fear', 'against', 1)).not.toContain('Pass this');
});
