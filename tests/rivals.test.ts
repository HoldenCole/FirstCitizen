import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { botMonth } from '../src/sim/bots';
import { rivals } from '../src/engine/rivals';

describe('rival houses', () => {
  it('rivals form, plan, and act over a career', () => {
    let formed = 0, fired = 0, withMemory = 0;
    const plans: Record<string, number> = {};
    for (let seed = 1; seed <= 8; seed++) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: seed % 2 ? 'nobilis' : 'novus', seed: 40 + seed });
      const seen = new Set<string>();
      for (let m = 0; m < 12 * 30 && !s.gameOver; m++) {
        if (s.pending.some((e) => e.eventId === 'rival_plan_done')) { const e = s.pending.find((x) => x.eventId === 'rival_plan_done')!; plans[String(e.ctx.plan)] = (plans[String(e.ctx.plan)] ?? 0) + 1; fired++; }
        botMonth(s, 'careerist');
        for (const r of rivals(s)) { if (!seen.has(r.famId)) { seen.add(r.famId); formed++; } if (r.memory.length) withMemory++; }
      }
    }
    console.log(`rivals formed ${formed}, plans fired ${fired}`, plans, `rival-months with memory ${withMemory}`);
    expect(formed).toBeGreaterThan(4);
    expect(fired).toBeGreaterThan(0);
  }, 400_000);
});
