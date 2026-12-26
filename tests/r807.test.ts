import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { TRAITS, traitWord } from '../src/data/traits';
import { FORTUNA } from '../src/data/fortuna';
import { createNewGame } from '../src/engine/newgame';
import { addTrait } from '../src/engine/effects';

describe('small faults the fresh buyers named', () => {
  it('the keepers of the Books are ten before Sulla, and fifteen after him', () => {
    expect(traitWord('xvvir', -140)).toBe('Decemvir'); expect(traitWord('xvvir', -81)).toBe('Quindecimvir'); expect(traitWord('xvvir')).toBe('Quindecimvir'); expect(traitWord('brave', -140)).toBe(TRAITS.brave.name);
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 2, scenario: 'gracchi' } as never); expect(addTrait(s, 'xvvir')).toContain('Decemvir');
  });
  it('one answer does not raise and lower the same thing', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 2, scenario: 'gracchi' } as never), o = FORTUNA.find((x) => x.id === 'fo_dux_bread')!.opts[1];
    expect(s.player.command).toBeFalsy(); expect(o.good!(s, {} as never).match(/dignitas/gi) ?? []).toHaveLength(1);
  });
});
