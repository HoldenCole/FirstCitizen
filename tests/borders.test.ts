// The frontier as Rome knew it (R418's leftovers): a people borders a Roman province only from the year history first
// brings them together, and never across the sea.
import { it, expect } from 'vitest';
import { POWER_DEFS, bordersIn } from '../src/data/powers';

it('dates the Dacians, the Sarmatians and the Moors at the provinces they reached (Moesia from AD 6), and keeps Egypt and Persia off Cilicia', () => {
  expect(bordersIn(POWER_DEFS.dacians, -100)).not.toContain('macedonia'); // before Burebista (Strabo 7.3.11)
  expect(bordersIn(POWER_DEFS.dacians, -50)).toContain('macedonia');
  expect(bordersIn(POWER_DEFS.sarmatians, 1)).not.toContain('macedonia'); // they first cross in AD 6 (Dio 55.30.4)
  // from AD 6 they face the Danube command of Moesia, never Macedonia (R429: Dio 55.29.3)
  expect(bordersIn(POWER_DEFS.sarmatians, 10)).toContain('moesia');
  expect(bordersIn(POWER_DEFS.sarmatians, 10)).not.toContain('macedonia');
  expect(bordersIn(POWER_DEFS.dacians, 10)).not.toContain('macedonia'); // and the Dacians face Moesia after AD 5
  expect(bordersIn(POWER_DEFS.mauri, -100)).not.toContain('hispania_ulterior'); // Bogud's crossing, 38 BC (Dio 48.45.1)
  expect(bordersIn(POWER_DEFS.mauri, -30)).toContain('hispania_ulterior');
  for (const id of ['ptolemies', 'persia', 'parthia']) expect(POWER_DEFS[id].borders).not.toContain('cilicia');
  expect(POWER_DEFS.ptolemies.borders).toContain('syria');
});
