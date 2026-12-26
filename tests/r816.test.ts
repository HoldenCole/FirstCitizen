// Round 816: small faults that buyers named. A house gives its sons the names it always gave; the coin of 218 BC is not the denarius, by the month
// either; a day in the field is told whole, the enemy's part of it too.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { endMonth } from '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { sumOfDay } from '../src/engine/conquest/worth';
import { dated } from '../src/data/datedThings';
import { gensOf } from '../src/data/names';
import type { Teller } from '../src/engine/conquest/tale';

const RARE = ['Aulus', 'Decimus', 'Servius', 'Tiberius', 'Manius', 'Spurius', 'Sextus'];

describe('small faults the buyers named', () => {
  it('no house takes a rare name that was never its own, while a common one is free', () => {
    let men = 0, odd = 0;
    for (let seed = 1; seed < 5; seed++) {
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed, scenario: 'hannibal' });
      for (let m = 0; m < 12; m++) { s.pending = []; endMonth(s); }
      for (const p of Object.values(s.people)) { const own = p.gender === 'm' && !p.hist && gensOf(p.nomen, s.year)?.praenomina; if (!own) continue; men++; if (RARE.includes(p.praenomen) && !own.includes(p.praenomen)) odd++; }
    }
    expect(men).toBeGreaterThan(300); expect(odd / men).toBeLessThan(0.08);
  });
  it('a name that was given stays, and choosing one throws no die more', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: 3, scenario: 'hannibal' }), fam = Object.values(s.families).find((f) => f.nomen === 'Porcius') ?? Object.values(s.families)[0];
    const p = makePerson(s, { familyId: fam.id, gender: 'm', birthYear: -260, nomen: 'Porcius', cognomen: 'Solus', praenomen: 'Servius' }); expect(p.praenomen).toBe('Servius');
    const q = makePerson(s, { familyId: fam.id, gender: 'm', birthYear: -261, nomen: 'Porcius', cognomen: 'Solus' }); expect(gensOf('Porcius')!.praenomina).toContain(q.praenomen);
  });
  it('the coin of 218 BC by the month', () => { for (const [a, b] of [['3,000 den./mo', '3,000 quadr./mo'], ['(1,200 den.)', '(1,200 quadr.)'], ['golden.', 'golden.']]) expect(dated(a, -218)).toBe(b); expect(dated('3,000 den./mo', -100)).toBe('3,000 den./mo'); });
  it('the day adds up: his orders, luck, and the rest', () => {
    expect(sumOfDay({ told: [{ sum: [30, -4, -20] }, { sum: [25, 2, -61] }] } as unknown as Teller)).toEqual({ orders: 55, luck: -2, rest: -81 });
  });
});
