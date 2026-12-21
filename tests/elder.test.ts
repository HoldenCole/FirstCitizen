import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { elderMonthly } from '../src/engine/elder';
import { candidateScore } from '../src/engine/elections';

it('an old consular takes pupils who later help him, and arbitrates between houses', () => {
  const s = createNewGame({ praenomen: 'Quintus', nomen: 'Mucius', background: 'nobilis', seed: 61, scenario: 'social' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 60;
  pc.offices.push({ office: 'praetor', year: s.year - 20 }, { office: 'consul', year: s.year - 15 });
  pc.senator = true; s.player.inRome = true;
  const seen = new Set<string>();
  for (let i = 0; i < 600 && seen.size < 2; i++) {
    s.pending = [];
    s.month = (s.month + 1) % 12;
    elderMonthly(s);
    const ev = s.pending[0];
    if (!ev) continue;
    seen.add(ev.eventId);
    if (ev.eventId === 'elder_pupil') {
      const p = s.people[String(ev.ctx.pid)];
      const before = p.opinion;
      resolveEvent(s, 0);
      expect(p.opinion).toBe(Math.min(100, before + 40)); // the hint's "opinion +40", whatever he thought of you before
      p.senator = true;
      expect(candidateScore(s, pc, 'censor').parts.some(([k]) => k === 'Your pupils in the Senate')).toBe(true);
    } else resolveEvent(s, 2);
  }
  expect(seen.has('elder_pupil') && seen.has('elder_arbiter')).toBe(true);
});
