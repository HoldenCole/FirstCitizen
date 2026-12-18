import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { aedilitasMonthly, BRIGADE } from '../src/engine/aedilitas';

it('an aedile meets the graziers, the false measures, the trophies and the fires', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 65, scenario: 'social' });
  s.pending = []; s.year = -70;
  const pc = s.people[s.playerId];
  pc.currentOffice = 'aedile'; pc.senator = true; s.player.inRome = true; s.player.money = 50_000;
  const seen = new Set<string>();
  for (let m = 0; m < 600 && seen.size < 4; m++) {
    s.stats.monthsPlayed++;
    if (m % 12 === 0) s.year = -70 - Math.floor(m / 120); // keep inside the trophies window; each new year resets the list
    aedilitasMonthly(s);
    const p = s.pending.shift();
    if (!p) continue;
    seen.add(p.eventId);
    const ev = EVENTS[p.eventId];
    expect(ev.valid ? ev.valid(s, p.ctx) : true).toBe(true);
    const o = ev.options.find((x) => !x.blocked || !x.blocked(s, p.ctx))!;
    expect(o.effect(s, p.ctx)).toBeTruthy();
  }
  expect([...seen].sort()).toEqual(['aedile_brigade', 'aedile_graziers', 'aedile_trophies', 'aedile_weights']);
});

it('a fire brigade costs what it says, and the trophies go up once', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 66, scenario: 'social' });
  s.player.money = 10_000;
  EVENTS.aedile_brigade.options[0].effect(s, {});
  expect(s.player.money).toBe(10_000 - BRIGADE);
  EVENTS.aedile_trophies.options[0].effect(s, {});
  expect(s.flags.mariusTrophies).toBe(1);
});
