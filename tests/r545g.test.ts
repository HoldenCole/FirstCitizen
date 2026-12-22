import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { resolveEvent } from '../src/engine/events';
import { marryOwnClass } from '../src/engine/family';
import { createNewGame } from '../src/engine/newgame';
import { ownClassMatches } from '../src/engine/ownClass';
import { player } from '../src/engine/util';
import { regardNow, withUnsaid } from '../src/engine/unsaid';
import { columnsOf, sortOptions } from '../src/ui/common';

describe('a wedding of the street', () => {
  it('is lived through like a match between great houses', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vettius', cognomen: '', background: 'libertus', scenario: 'trajan', startAge: 22, seed: 4 } as never);
    s.pending = []; const m = ownClassMatches(s, s.playerId)[0];
    marryOwnClass(s, s.playerId, m);
    expect(player(s).spouseId).toBe(m.person.id);
    expect(s.pending.map((p) => p.eventId)).toEqual(['sponsa_loquitur']);
    resolveEvent(s, 0);
    expect(s.pending.map((p) => p.eventId)).toEqual(['nuptiae_meae']);
  });
});

describe('the columns of a list of people', () => {
  const opts = [3, 12, 7, 5].map((n, i) => ({ value: `p${i}`, label: `Man ${i}`, detail: `Oratory ${n} · ${i % 2 ? 'nobles' : 'moderates'} · opinion -${n} · ${50 + n}% a month to learn oratory from him` }));
  it('are the figures every line states, and the words they share are said once', () => {
    const t = columnsOf(opts)!;
    expect(t.cols.map((c) => c.key)).toEqual(['oratory', 'opinion', 'chance']);
    expect(t.cols[2].note).toBe('a month to learn oratory from him');
    expect(t.cell(opts[1], 'opinion')).toBe(-12); expect(t.cell(opts[1], 'chance')).toBe(62);
    expect(t.rest(opts[1])).toBe('nobles');
    expect(sortOptions(opts, 'chance').map((o) => o.value)).toEqual(['p1', 'p2', 'p3', 'p0']);
  });
  it('are not made of sentences, nor for a short list', () => {
    expect(columnsOf(opts.slice(0, 3))).toBeUndefined();
    expect(columnsOf(opts.map((o) => ({ ...o, detail: 'A cargo of wheat from Syracuse for the Roman market.' })))).toBeUndefined();
  });
});

describe('a result says what it changed', () => {
  const game = () => createNewGame({ praenomen: 'Gaius', nomen: 'Vettius', cognomen: '', background: 'novus', scenario: 'gracchi', seed: 9 } as never);
  it('when the telling is only a sentence, and touches one man or one house', () => {
    const s = game(); const p = Object.values(s.people).find((x) => x.alive && x.gender === 'm' && !s.families[x.familyId].isPlayer)!;
    const was = regardNow(s); p.opinion -= 10; s.families[p.familyId].relation += 4;
    expect(withUnsaid(s, was, 'He leaves stiffly.')).toMatch(/^He leaves stiffly\. His opinion −10, relation with the \S+ \+4$/);
    expect(withUnsaid(s, was, 'He leaves stiffly, his opinion −10')).toBe('He leaves stiffly, his opinion −10');
    expect(withUnsaid(s, was, '')).toBe('');
    expect(withUnsaid(s, regardNow(s), 'He leaves.')).toBe('He leaves.');
  });
});
