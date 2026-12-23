import { describe, expect, it } from 'vitest';
import { endMonth } from '../src/engine/game';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { lostCase, wonCase } from '../src/engine/casusState';
import * as fx from '../src/engine/effects';
import { inimTally } from '../src/engine/inimicitiae';
import { motherNow } from '../src/engine/intima';
import { influenceCap } from '../src/engine/util';
import { STEPS } from '../src/ui/tutorial';

const game = (seed: number, scenario = 'gracchi', background = 'nobilis') => createNewGame({ seed, scenario, background, praenomen: 'Marcus', nomen: 'Tullius' } as never);
const untilNext = (s: ReturnType<typeof game>) => { while (s.pending.length) resolveEvent(s, 0); endMonth(s); };

describe('R617: the second scene of a life, and lines that do not come back', () => {
  it('tells him in the month after the toga who his father\'s enemies are, and what he says of it is kept', () => {
    let met = 0;
    for (const scenario of ['hannibal', 'gracchi', 'catiline', 'nero', 'trajan', 'constantine']) for (let seed = 1; seed < 5; seed++) {
      const s = game(seed, scenario); if (!s.sflags.inheritedFoe) continue;
      untilNext(s);
      const pe = s.pending[0]; expect(pe?.eventId, `${scenario} ${seed}`).toBe('inim_mater'); met++;
      const text = EVENTS.inim_mater.text(s, pe.ctx); expect(text).toMatch(/The head of the/); expect(text).not.toMatch(/undefined|NaN|\$\{/);
      const m = motherNow(s), was = m?.opinion ?? 0, tally = inimTally(s);
      resolveEvent(s, seed % 2 ? 1 : 0);
      if (m) expect(m.opinion).toBeGreaterThan(was);
      if (seed % 2) expect(inimTally(s)).toBe(tally + 1);
      untilNext(s); expect(s.pending.some((p) => p.eventId === 'inim_mater')).toBe(false);
    }
    expect(met).toBeGreaterThan(12);
  }, 120_000);
  it('hears two hundred cases without a pair of suitor and matter coming back', () => {
    const s = game(3), all = Array.from({ length: 200 }, (_, i) => (i % 2 ? wonCase(s) : lostCase(s)).replace(/^You win the case for |^You speak for | You lose the case\.$/g, ''));
    expect(new Set(all).size).toBe(200);
  });
  it('gives the reason of the influence limit once a year', () => {
    const s = game(4); s.player.influence = influenceCap(s) + 5;
    expect(fx.influence(s, 3)).toMatch(/at its limit for your rank/);
    expect(fx.influence(s, 3)).toBe('Influence +0 (at its limit)');
    s.year += 1; expect(fx.influence(s, 3)).toMatch(/at its limit for your rank/);
  });
  it('speaks in the tour of the enemy and the clients, and of no goal', () => {
    const s = game(5), words = STEPS.filter((x) => x.title !== 'Take an action').map((x) => x.text(s)).join(' ');
    expect(words).not.toMatch(/your goal/i);
    if (s.sflags.inheritedFoe) expect(words).toMatch(/would like to see that end/);
    expect(words).toMatch(/clients in your hall/);
  });
});
