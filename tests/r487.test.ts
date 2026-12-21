// R487: the free Greek cities in a Roman's exile. An exile at Massilia or Rhodes lives among the Massiliots or the
// Rhodians while their city stands free (engine/abroad.ts hostPower): he speaks to their magistrates in person, and his
// letters reach the kings on both the city's frontier and his province's. Once the city has fallen to Rome (Massilia in
// 49 BC) he is a plain exile in a Roman town again.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { ACTIONS } from '../src/engine/actions';
import { foreignOf } from '../src/engine/foreignState';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const game = (scenario: string, seed = 7): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario } as never);
  s.pending = []; s.log = [];
  return s;
};
const letter = ACTIONS.find((a) => a.id === 'abroad_letter')!;

function exileAt(s: GameState, seat: string): GameState {
  const pc = player(s); pc.senator = true; pc.exiled = true; pc.birthYear = s.year - 45;
  s.player.money = 100_000; s.player.actionsLeft = 3; s.player.command = undefined;
  s.sflags.exsAt = seat; delete s.sflags.refugeCourt;
  return s;
}

describe('R487: an exile among the free Greek cities', () => {
  it('at Massilia in 91 BC he lives among the Massiliots and speaks to their magistrates in person', () => {
    const e = exileAt(game('social'), 'massilia');
    foreignOf(e, 'massilia').you = 30;
    const opts = letter.arg!.options(e);
    expect(opts.find((o) => o.value === 'massilia')?.disabled).toBe('You live among the Massiliots: you speak to their magistrates in their own council house, not by letter.');
    // only his hosts are "lived among"; a council is never spoken of as one man at his own table
    for (const o of opts) if (o.value !== 'massilia') expect(o.disabled ?? '', o.value).not.toMatch(/^You live among/);
    expect(opts.find((o) => o.value === 'massilia')?.disabled).not.toMatch(/his own table/);
  });

  it('at Rhodes in 91 BC the Rhodians are his hosts, and the kings beyond Asia are still in reach', () => {
    const e = exileAt(game('social'), 'rhodes');
    foreignOf(e, 'rhodes').you = 30;
    const opts = letter.arg!.options(e);
    expect(opts.find((o) => o.value === 'rhodes')?.disabled).toMatch(/^You live among the Rhodians: you speak to their magistrates/);
    for (const id of ['pontus', 'bithynia']) expect(opts.find((o) => o.value === id)?.disabled ?? '', id).not.toMatch(/In exile/);
  });

  it('after Caesar took Massilia (49 BC) an exile there has no host court', () => {
    const e = exileAt(game('catiline'), 'massilia');
    e.year = -45;
    const opts = letter.arg!.options(e);
    expect(opts.some((o) => o.value === 'massilia')).toBe(false);
    for (const o of opts) expect(o.disabled ?? '', o.value).not.toMatch(/You live among the Massiliots/);
  });
});
