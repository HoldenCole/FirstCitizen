// A trial is heard in Rome: a man abroad (governing, commanding, on a staff, on the road) answers a charge, or pleads
// the case he brings, when he is home again; it is put off, not heard in the Forum while he is in his province.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';

function withCase(role: 'prosecutor' | 'defendant'): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 41, scenario: 'catiline' });
  s.pending = [];
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 40;
  const other = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId && p.familyId !== s.playerFamilyId && s.year - p.birthYear > 30)!;
  s.player.trial = { id: 't1', charge: 'ambitus', prosecutorId: role === 'prosecutor' ? s.playerId : other.id, defendantId: role === 'prosecutor' ? other.id : s.playerId, playerRole: role, strength: 50, prepared: 0, month: s.month, year: s.year };
  return s;
}
const trialDay = (s: GameState) => s.pending.some((e) => e.eventId === 'trial_day');

describe('trials wait for a man abroad', () => {
  for (const role of ['prosecutor', 'defendant'] as const) {
    // a governor who is accused is immune while he holds imperium (its own message); so the accused here is on the road
    it(`a ${role} abroad is not tried in the Forum; the case waits for his return`, () => {
      const s = withCase(role);
      s.player.inRome = false;
      if (role === 'prosecutor') s.player.command = { province: 'asia', legions: 0, loyalty: 60, untilYear: s.year + 2 } as NonNullable<GameState['player']['command']>;
      endMonth(s);
      expect(trialDay(s)).toBe(false);
      expect(s.player.trial?.waiting).toBe(1);
      expect(s.log.some((l) => /must wait until you are back in Rome/.test(l.text))).toBe(true);
      // home again: the case comes on
      s.player.command = undefined;
      s.player.inRome = true;
      for (let i = 0; i < 4 && !trialDay(s); i++) { s.pending = s.pending.filter((e) => e.eventId === 'trial_day'); endMonth(s); }
      expect(trialDay(s)).toBe(true);
    }, 600_000);
  }
});
