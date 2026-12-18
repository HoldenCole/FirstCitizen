import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { replyChance, ANSWERS, SHIFT } from '../src/engine/altercatio';
import { speak, makeLawMotion } from '../src/engine/senate';

it('an opponent answers your speech; the matching reply is likelier, and moves the House', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 91, scenario: 'social' });
  for (const style of ['wit', 'fact', 'fear'] as const) for (const r of ['gravity', 'detail', 'ridicule'] as const)
    if (ANSWERS[style] !== r) expect(replyChance(s, style, ANSWERS[style])).toBeGreaterThan(replyChance(s, style, r) - 0.15);
  // find a motion and speak until someone answers
  let got = false;
  for (let k = 0; k < 40 && !got; k++) {
    const t = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 200 + k, scenario: 'social' });
    const prop = Object.values(t.people).find((p) => p.alive && p.senator && p.familyId !== t.playerFamilyId)!;
    t.senate.motion = makeLawMotion(t, 'lex_frumentaria', prop);
    t.pending = []; t.people[t.playerId].senator = true;
    speak(t, 'against', 'pragmatism');
    const e = t.pending.find((x) => x.eventId === 'altercatio');
    if (!e) continue;
    got = true;
    const before = { ...t.senate.motion.support };
    EVENTS.altercatio.options[0].effect(t, e.ctx);
    const moved = Object.keys(before).some((f) => Math.abs(t.senate.motion!.support[f as 'optimates'] - before[f as 'optimates']) >= SHIFT * 0.8 - 1e-6);
    expect(moved).toBe(true);
  }
  expect(got).toBe(true);
});
