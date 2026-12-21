// Round 441: consultant review 33's small defects. H7: the inherited friend's return gift comes from his own country
// (a stallion from Armenia, an emerald from Egypt, citrus wood from the Atlas), not one gold ring from every court.
import { it, expect } from 'vitest';
import '../src/engine/game';
import { returnOf } from '../src/engine/tieLetter';

it('an old friend or a trading partner sends back the goods of his own country, by the price of your gift', () => {
  expect(returnOf({ pid: 'armenia', kind: 'old', gift: 400 })).toContain('stallion');
  expect(returnOf({ pid: 'ptolemies', kind: 'old', gift: 400 })).toContain('emerald');
  expect(returnOf({ pid: 'mauri', kind: 'trade', gift: 400 })).toContain('citrus wood');
  expect(returnOf({ pid: 'judaea', kind: 'old', gift: 100 })).toContain('dates of Jericho');
  expect(returnOf({ pid: 'numidia', kind: 'old', gift: 200 })).toContain('ivory');
  // the eleven courts of the consultant's lives never send the same gift for the same price
  const courts = ['armenia', 'ptolemies', 'numidia', 'judaea', 'parthia', 'pontus', 'gauls', 'germans', 'dacians', 'nabataeans', 'macedon'];
  const gifts = courts.map((pid) => returnOf({ pid, kind: 'old', gift: 400 }));
  expect(new Set(gifts).size).toBe(courts.length);
  // a soldier's comrade and a mother's kin keep the gifts of their kind of friendship
  expect(returnOf({ pid: 'armenia', kind: 'soldier', gift: 400 })).toContain('harness');
  expect(returnOf({ pid: 'gauls', kind: 'kin', gift: 400 })).toContain('brooch');
  // a court with no goods of its own listed keeps the old gifts
  expect(returnOf({ pid: 'nowhere', kind: 'old', gift: 400 })).toContain('gold ring');
});

it('H10: a tribune\'s law is voted by the tribes, and the answer says so; a vote of the House still reads as one', async () => {
  const { DAYS } = await import('../src/engine/litteraeCuriae');
  await import('../src/engine/testamenta');
  expect(DAYS.tst_gabinia.plebs).toBe(true);
  expect(DAYS.tst_manilia.plebs).toBe(true);
  expect(DAYS.tst_cyprus.plebs).toBe(true);
  expect(DAYS.tst_bithynia.plebs).toBeUndefined();
});
