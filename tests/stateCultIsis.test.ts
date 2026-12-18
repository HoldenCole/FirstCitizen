// The high god of Rome before the Sun: from AD 40 a Princeps can honour Isis first, as Gaius, Domitian and Commodus
// leaned to her; Sol Invictus waits for 218.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { performAction } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { rel } from '../src/engine/religionState';
import { ISIS_OPT, ISIS_PIETAS, ISIS_POP } from '../src/engine/faith';
import type { GameState } from '../src/engine/types';

function princeps(): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 7, scenario: 'trajan' });
  for (let i = 0; i < 10 && s.pending.length; i++) { const n = s.pending.length; resolveEvent(s, 0); if (s.pending.length === n) s.pending.shift(); }
  s.pending = [];
  s.princepsId = s.playerId;
  s.player.popularity = 40;
  rel(s).pietas = 50;
  return s;
}
const cult = ACTIONS.find((a) => a.id === 'state_cult')!;
const options = (s: GameState) => (cult.arg as { options: (s: GameState) => { value: string; label: string; detail?: string; disabled?: string }[] }).options(s);

describe('the high god of Rome', () => {
  it('offers Isis before the Sun has come to Rome', () => {
    const s = princeps();
    expect(s.year).toBeLessThan(218);
    const o = options(s);
    expect(o.find((x) => x.value === 'isis')?.disabled).toBeUndefined();
    expect(o.find((x) => x.value === 'sol')?.disabled).toMatch(/not yet come/);
    expect(o.find((x) => x.value === 'isis')?.detail).toContain(`Popularity +${ISIS_POP}`);
  });

  it('honouring her does what the choice says', () => {
    const s = princeps();
    const pop = s.player.popularity;
    const opt = s.player.standing.optimates;
    const text = performAction(s, 'state_cult', 'isis');
    expect(rel(s).stateCult).toBe('isis');
    expect(s.player.popularity).toBe(pop + ISIS_POP);
    expect(s.player.standing.optimates).toBe(opt - ISIS_OPT);
    expect(rel(s).pietas).toBe(50 - ISIS_PIETAS);
    expect(text).toContain(`+${ISIS_POP} Popularity`);
    expect(options(s).find((x) => x.value === 'isis')?.disabled).toBe('Already.');
    // and the old gods can be restored after two years
    expect(cult.blocked!(s)).toMatch(/two years/);
  });
});
