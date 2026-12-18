import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { religionPoliticsMonthly } from '../src/engine/religionPolitics';
import { headOf } from '../src/engine/rivalState';

it('an augur who watches the skies too often is called to account, and may face a sacrilege trial', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Calpurnius', background: 'nobilis', seed: 21, scenario: 'social' });
  s.pending = [];
  s.flags.falseOmens = 6;
  s.religion!.pietas = 0;
  for (let i = 0; i < 800 && !s.pending.length; i++) religionPoliticsMonthly(s);
  expect(s.pending[0]?.eventId).toBe('omens_questioned');
  let tried = false;
  for (let k = 0; k < 20 && !tried; k++) {
    s.flags.falseOmens = 6; s.player.trial = undefined; s.pending = [{ eventId: 'omens_questioned', ctx: {} }];
    resolveEvent(s, 0);
    tried = (s.player.trial as { charge: string } | undefined)?.charge === 'sacrilege';
  }
  expect(tried).toBe(true);
});

it('at a prodigy a senator can blame a rival house', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Calpurnius', background: 'nobilis', seed: 21, scenario: 'social' });
  const blameAt = EVENTS.prodigy.options.findIndex((o) => o.label.startsWith('Blame'));
  expect(blameAt).toBe(3);
  s.people[s.playerId].senator = true;
  const f = Object.values(s.families).find((x) => !x.isPlayer && headOf(s, x))!;
  f.relation = -30;
  s.rivals = [{ famId: f.id, plan: 'coalition', progress: 10, since: 0, memory: [], tags: [] }];
  const head = headOf(s, f)!;
  const dig = head.dignitas;
  s.pending = [{ eventId: 'prodigy', ctx: { text: 'a calf with two heads' } }];
  resolveEvent(s, blameAt);
  expect(head.dignitas).toBe(Math.max(0, dig - 15));
  expect(f.relation).toBeLessThan(-30);
});
