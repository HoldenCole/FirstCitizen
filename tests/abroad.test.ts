import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { ACTIONS, actionBlocked } from '../src/engine/actions';

it('what can only be done in Rome is blocked while you are away', () => {
  for (const sc of ['gracchi', 'trajan']) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 3, scenario: sc });
    s.people[s.playerId].birthYear = s.year - 35;
    s.people[s.playerId].senator = true;
    s.player.money = 100_000;
    s.pending = [];
    s.player.actionsLeft = 3;
    s.player.inRome = false;
    for (const id of ['sacrifice', 'feud_reconcile', 'feud_terms', 'court_salutatio', 'banquet', 'spouse_salon']) {
      const a = ACTIONS.find((x) => x.id === id);
      if (!a) continue;
      expect(actionBlocked(s, a), id).toBe('You are away from Rome.');
    }
    s.player.inRome = true;
    const sac = ACTIONS.find((x) => x.id === 'sacrifice')!;
    expect(actionBlocked(s, sac)).not.toBe('You are away from Rome.');
  }
});
