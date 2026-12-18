import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { migrate } from '../src/engine/game';
import { botMonth, type Persona } from '../src/sim/bots';
import { player } from '../src/engine/util';
import { performAction } from '../src/engine/actions';
import { makeLawMotion } from '../src/engine/senate';
import { christianShare, collegeOf, rel } from '../src/engine/religionState';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { religionMonthly } from '../src/engine/religion';
import { isWard } from '../src/engine/childState';

describe('the gods of Rome', () => {
  it('a boy heir makes no vows for the emperor; a grown man of means does', () => {
    for (const [startAge, vows] of [[8, false], [30, true]] as const) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 5, scenario: 'trajan', startAge });
      s.pending = []; s.player.money = 500_000; s.month = 11;
      while ((s.year + 1) % 3 !== 0) s.year++;
      expect(isWard(s)).toBe(!vows);
      religionMonthly(s);
      expect(s.pending.some((e) => e.eventId === 'imperial_vows')).toBe(vows);
      expect(EVENTS.imperial_vows.valid!(s, {})).toBe(vows);
    }
  });

  it('runs through decades with prodigies, priesthoods and festivals', () => {
    let prodigies = 0, priests = 0, minPax = 100, maxPax = 0;
    const seen = new Set<string>();
    const personas: Persona[] = ['careerist', 'warlord', 'demagogue', 'random'];
    for (let seed = 1; seed <= 8; seed++) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 600 + seed, scenario: seed % 2 ? 'gracchi' : 'trajan' });
      for (let m = 0; m < 12 * 35 && !s.gameOver; m++) {
        for (const p of s.pending) seen.add(p.eventId);
        botMonth(s, personas[seed % 4]);
        const r = rel(s);
        minPax = Math.min(minPax, r.pax); maxPax = Math.max(maxPax, r.pax);
        expect(r.pietas).toBeGreaterThanOrEqual(0);
        expect(r.pietas).toBeLessThanOrEqual(100);
      }
      if (collegeOf(s)) priests++;
      prodigies += s.log.filter((l) => l.text.startsWith('PRODIGIES') || l.text.includes('Prodigies')).length;
    }
    const rel_events = [...seen].filter((e) => /prodigy|fest_|imperial_vows|chickens|vow_due|pestilence|christian|deification/.test(e));
    console.log({ prodigies, priests, minPax: Math.round(minPax), maxPax: Math.round(maxPax), events: rel_events });
    expect(rel_events.length).toBeGreaterThanOrEqual(4);
    expect(minPax).toBeGreaterThanOrEqual(0);
  }, 300_000);

  it('an augur can stop a law by watching the skies', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 1 });
    while (s.pending.length) resolveEvent(s, 0);
    const pc = player(s);
    pc.traits.push('augur');
    pc.senator = true;
    const npc = Object.values(s.people).find((p) => p.alive && p.senator && p.id !== pc.id)!;
    s.senate.motion = makeLawMotion(s, 'lex_agraria', npc);
    s.player.actionsLeft = 3;
    performAction(s, 'watch_skies');
    expect(s.senate.motion?.vetoed).toBe(true);
  });

  it('Christians grow from a handful to a tenth of the Empire by 300', () => {
    expect(christianShare(-50)).toBe(0);
    expect(christianShare(100)).toBeLessThan(0.05);
    expect(christianShare(300)).toBeGreaterThan(8);
    expect(christianShare(300)).toBeLessThan(13);
  });

  it('old saves gain religion on load', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 2 });
    const raw = JSON.parse(JSON.stringify(s));
    delete raw.religion;
    raw.version = 4;
    const m = migrate(raw);
    expect(m.religion?.pax).toBeGreaterThan(0);
  });
});
