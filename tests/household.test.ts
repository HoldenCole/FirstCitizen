import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { botMonth } from '../src/sim/bots';
import { performAction } from '../src/engine/game';
import { household, isVestal } from '../src/engine/householdState';
import { playerFamilyMembers } from '../src/engine/util';
import { economy } from '../src/engine/turn';

describe('the household', () => {
  it('a bailiff raises estate income; freeing makes a freedman', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'patrician', seed: 11 });
    s.pending = [];
    s.player.money = 100_000;
    const before = JSON.parse(JSON.stringify(s));
    const r = performAction(s, 'buy_servant', 'vilicus');
    expect(household(s).length).toBe(1);
    expect(r).toContain('Bailiff'.toLowerCase());
    // compare one month's estate income with and without him, from the same RNG state
    const rng0 = JSON.stringify(before.rng); // copy the RNG state: economy() advances it in place
    const a = economy(before).income;
    const b = (() => { const t = JSON.parse(JSON.stringify(s)); t.rng = JSON.parse(rng0); return economy(t).income; })();
    expect(b).toBeGreaterThanOrEqual(a);
    s.player.actionsLeft = 3;
    performAction(s, 'free_servant', household(s)[0].id);
    expect(household(s)[0].freed).toBe(true);
    expect(household(s)[0].name).toContain('Vibius');
  });

  it('bot houses fill out over decades: servants, Vestals, sons who come of age', () => {
    let servants = 0, vestals = 0, togas = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: seed % 2 ? 'patrician' : 'nobilis', seed: 60 + seed });
      for (let m = 0; m < 12 * 40 && !s.gameOver; m++) botMonth(s, 'careerist');
      servants += household(s).length;
      vestals += Object.values(s.people).filter((p) => p.vestal !== undefined).length;
      togas += Object.keys(s.flags).filter((k) => k.startsWith('toga_')).length;
      for (const p of playerFamilyMembers(s)) if (isVestal(s, p)) expect(p.spouseId).toBeUndefined();
    }
    console.log(`servants ${servants}, vestals ${vestals}, sons come of age ${togas}`);
    expect(servants).toBeGreaterThan(0);
    expect(togas).toBeGreaterThan(0);
  }, 400_000);
});
