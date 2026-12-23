// R607: where Caesar lost his war, nobody made Herod king of Judaea or Amyntas king of Galatia
import { expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { rulerNow } from '../src/engine/foreignState';
import { idesFell } from './idesFell';

it('the kings Antony and Augustus made reign only where Caesar won and fell on the Ides', () => {
  const s = createNewGame({ seed: 3, scenario: 'catiline', background: 'nobilis', praenomen: 'Marcus', nomen: 'Vibius' });
  s.year = -35; idesFell(s);
  expect(rulerNow(s, 'judaea')).toBe('Herod');
  expect(rulerNow(s, 'galatians')).toBe('Amyntas');
  s.flags.hg_salva = 1;
  for (const id of ['judaea', 'galatians', 'cappadocia']) expect(rulerNow(s, id), id).toBeUndefined();
  expect(rulerNow(s, 'parthia')).toBeTruthy();
});
