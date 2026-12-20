import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { foreignWarsMonthly, warsOf, foreignWarLine, orderOdds, MAX_YEARS } from '../src/engine/foreignWars';
import { RIVALRIES } from '../src/data/rivalries';
import { POWER_DEFS, footingIn } from '../src/data/powers';
import { player } from '../src/engine/util';
import type { GameState, GameRules } from '../src/engine/types';

const game = (seed: number, scenario: string, rules?: Partial<GameRules>): GameState =>
  createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario, rules });

/** run the Januaries of a span of years */
function years(s: GameState, from: number, to: number, each?: (s: GameState) => void): void {
  for (let y = from; y <= to; y++) {
    if (y === 0) continue;
    s.year = y; s.month = 0;
    foreignWarsMonthly(s);
    each?.(s);
  }
}

describe('the old quarrels between the powers', () => {
  it('name real powers, in years when both stand, with a source', () => {
    for (const r of RIVALRIES) {
      const a = POWER_DEFS[r.a], b = POWER_DEFS[r.b];
      expect(a, `${r.id}: ${r.a}`).toBeTruthy();
      expect(b, `${r.id}: ${r.b}`).toBeTruthy();
      expect(r.from <= r.to, r.id).toBe(true);
      // the quarrel's years overlap both powers' lives
      expect(Math.max(r.from, a.from, b.from) <= Math.min(r.to, a.to ?? 9999, b.to ?? 9999), r.id).toBe(true);
      expect(r.chance > 0 && r.chance <= 0.5, r.id).toBe(true);
      expect(r.over.length > 5 && r.source.length > 5, r.id).toBe(true);
    }
    expect(new Set(RIVALRIES.map((r) => r.id)).size).toBe(RIVALRIES.length);
  });

  it('flare into wars that are fought year by year and end in a peace within their years', () => {
    let seen = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const s = game(seed, 'social', { frontiers: 'high' });
      s.foreignWars = [];
      const age = new Map<string, number>();
      years(s, -110, -70, (st) => {
        for (const w of st.foreignWars ?? []) {
          age.set(`${w.id}${w.started}`, (age.get(`${w.id}${w.started}`) ?? 0) + 1);
          expect(warsOf(st, w.by)).toContain(w);
          expect(foreignWarLine(st, w, w.on)).toMatch(/^At war with /);
        }
        expect((st.foreignWars ?? []).length).toBeLessThanOrEqual(3);
      });
      seen += age.size;
      for (const n of age.values()) expect(n).toBeLessThanOrEqual(MAX_YEARS + 1);
      expect(s.log.some((l) => /War beyond the frontier|crossed into|Traders bring word/.test(l.text)) || age.size === 0).toBe(true);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('flare more often on the Restless frontier than on the Quiet one', () => {
    const count = (frontiers: 'low' | 'high') => {
      let n = 0;
      for (let seed = 1; seed <= 8; seed++) {
        const s = game(seed, 'social', { frontiers });
        s.foreignWars = [];
        const ids = new Set<string>();
        years(s, -120, -70, (st) => { for (const w of st.foreignWars ?? []) ids.add(`${w.id}${w.started}`); });
        n += ids.size;
      }
      return n;
    };
    expect(count('high')).toBeGreaterThan(count('low'));
  });
});

describe('a friend of Rome who is losing begs the Senate', () => {
  const plead = (seed: number) => {
    const s = game(seed, 'social');
    s.year = -89; s.month = 10;
    const pc = player(s);
    pc.senator = true; s.player.inRome = true;
    s.pending = [];
    s.foreignWars = [{ id: 'pontus_bithynia', by: 'pontus', on: 'bithynia', started: -90, score: 2, plea: 'due' }];
    return s;
  };

  it('a senator in Rome hears the envoys, and every choice resolves as its hint says', () => {
    expect(['ally', 'client', 'friend']).toContain(footingIn(POWER_DEFS.bithynia, -89));
    for (let opt = 0; opt < 3; opt++) {
      const s = plead(opt + 3);
      s.foreign!.bithynia.attitude = 40;
      foreignWarsMonthly(s);
      expect(s.pending.map((p) => p.eventId)).toContain('fw_plea');
      expect(s.foreignWars![0].plea).toBe('heard');
      s.pending = s.pending.filter((p) => p.eventId === 'fw_plea');
      const before = s.foreign!.bithynia.attitude;
      const p = orderOdds(s, 'pontus');
      expect(p).toBeGreaterThanOrEqual(0.1);
      expect(p).toBeLessThanOrEqual(0.85);
      const text = resolveEvent(s, opt);
      expect(text.length).toBeGreaterThan(20);
      if (opt === 1) {
        expect(s.foreign!.bithynia.attitude).toBe(before - 10);
        expect(s.foreignWars!.length).toBe(1);
      }
      if (opt === 0) expect(text).toMatch(/Dignitas/);
    }
  });

  it('without a senator in the House, the Senate answers in the log', () => {
    const s = plead(9);
    s.foreign!.bithynia.attitude = 40;
    player(s).senator = false;
    foreignWarsMonthly(s);
    expect(s.pending.some((p) => p.eventId === 'fw_plea')).toBe(false);
    expect(s.log.some((l) => /beg the Senate's help/.test(l.text))).toBe(true);
  });
});

describe('Rome at war with a power', () => {
  it('counts the great wars, which carry their own names, against the power they are fought with', async () => {
    const { atWarWithRome, HIST_WAR_POWER } = await import('../src/engine/foreignState');
    const { HIST_BY_ID } = await import('../src/data/histwars');
    for (const [war, power] of Object.entries(HIST_WAR_POWER)) {
      expect(HIST_BY_ID[war], war).toBeTruthy();
      expect(POWER_DEFS[power], power).toBeTruthy();
    }
    const s = game(1, 'hannibal');
    s.world.wars = [];
    expect(atWarWithRome(s, 'carthage')).toBe(false);
    s.world.wars.push({ id: 'w1', name: 'Hannibal of Carthage', hist: 'hannibal', province: 'italia', enemyStrength: 85, startedYear: -218, progress: 0, severity: 3 });
    expect(atWarWithRome(s, 'carthage')).toBe(true);
    expect(atWarWithRome(s, 'numidia')).toBe(false);
  });
});
