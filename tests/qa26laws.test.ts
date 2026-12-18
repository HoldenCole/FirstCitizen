import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { LAWS, lawOfAge } from '../src/data/laws';
import { makeLawMotion } from '../src/engine/senate';
import { consulsLine } from '../src/engine/annals';
import { log } from '../src/engine/util';

it('every law carries its dates: an age, an era, or the year history first heard it', () => {
  for (const l of Object.values(LAWS)) expect(!!l.years || !!l.eras || l.from !== undefined, l.id).toBe(true);
});

it('no one restores the juries to senators before they lost them, nor cancels debts before the crisis', () => {
  const at = (id: string, year: number) => lawOfAge(LAWS[id], year, 'republic');
  expect(at('lex_judiciaria_senatus', -214)).toBe(false);
  expect(at('lex_judiciaria_senatus', -100)).toBe(true);
  expect(at('novae_tabulae', -150)).toBe(false);
  expect(at('novae_tabulae', -63)).toBe(true);
  expect(at('lex_frumentaria', -200)).toBe(false);
  expect(at('lex_frumentaria', -123)).toBe(true);
  // the ancient business of the Republic is open from the start
  expect(at('lex_agraria', -218)).toBe(true);
  expect(at('lex_viae', -218)).toBe(true);
});

it('a senator never drafts a five-year term into his bill, so laws do not lapse and pass again', () => {
  const s = createNewGame({ praenomen: 'Lucius', nomen: 'Aemilius', background: 'nobilis', seed: 262, scenario: 'gracchi' });
  const npcs = Object.values(s.people).filter((p) => p.alive && p.senator && p.id !== s.playerId);
  expect(npcs.length).toBeGreaterThan(5);
  let drafted = 0;
  for (let i = 0; i < 400; i++) {
    const m = makeLawMotion(s, 'lex_judiciaria_senatus', npcs[i % npcs.length]);
    if (m.clauses?.length) drafted++;
    expect(m.clauses ?? []).not.toContain('sunset');
  }
  expect(drafted).toBeGreaterThan(0);
});

it('the year is named for the consuls who took office in January, though one fell at Cannae', () => {
  const s = createNewGame({ praenomen: 'Lucius', nomen: 'Aemilius', background: 'nobilis', seed: 263, scenario: 'hannibal' });
  s.year = -216;
  log(s, 'A new year begins: 216 BC, the consulship of L. Aemilius Paullus and C. Terentius Varro.', 'politics');
  // by December Paullus is dead and another man sits beside Varro
  const others = Object.values(s.people).filter((p) => p.alive && p.id !== s.playerId).slice(0, 2);
  s.magistrates.consul = others.map((p) => p.id);
  expect(consulsLine(s, s.year)).toBe('In the consulship of L. Aemilius Paullus and C. Terentius Varro.');
  // a year with no January line (the game began after it) still falls back on the magistrates
  s.year = -215;
  expect(consulsLine(s, s.year)).toContain('In the consulship of');
});

it('the informers are busier under Domitian after 89 than under Trajan', async () => {
  const { informerAge, delatorChance } = await import('../src/engine/amicusCaesaris');
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 264, scenario: 'trajan' });
  const caesar = s.people[s.princepsId!];
  expect(caesar).toBeTruthy();
  caesar.opinion = 0;
  const save = caesar.hist;
  caesar.hist = 'trajan_f';
  const under = delatorChance(s);
  expect(informerAge(s)).toBe(0.3);
  caesar.hist = 'domitian'; s.year = 93;
  expect(informerAge(s)).toBe(1.8);
  expect(delatorChance(s)).toBeGreaterThan(under * 5);
  caesar.hist = 'domitian'; s.year = 85;
  expect(informerAge(s)).toBe(1.1);
  caesar.hist = save;
});
