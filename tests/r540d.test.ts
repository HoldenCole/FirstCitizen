// Second reading: a divorce goes to the right house, an ambition cannot be chosen twice for its reward, a year's style is
// a year, the man on the throne has nobody over him, and hints in words keep their sums and levels.
import { beforeEach, describe, expect, it } from 'vitest';
import { autosaveDamaged, createNewGame, resolveEvent, saveToStorage } from '../src/engine/game';
import { ambitionProgress, chooseAmbition, AMBITIONS } from '../src/engine/ambitions';
import { cleanPending, EVENTS, UNDER_CAESAR } from '../src/engine/events';
import { divorce, marry } from '../src/engine/family';
import { STYLE_YEAR, fortuneYearly, styleMonthly } from '../src/engine/fortune';
import { houseOfBirth } from '../src/engine/gensName';
import { hintLine } from '../src/engine/effects';
import { hintWords } from '../src/ui/hintWords';
import { player } from '../src/engine/util';
import { femaleName } from '../src/data/names';
import type { GameState, Person } from '../src/engine/types';

const start = (seed = 11): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Valerius', background: 'nobilis', seed, startAge: 30 } as Parameters<typeof createNewGame>[0]);
const words = (t: string) => hintWords(hintLine(t));

describe('two branches of one name', () => {
  const two = (s: GameState) => {
    const fams = Object.values(s.families).filter((f) => !f.isPlayer);
    const first = fams[0], second = fams[1];
    second.nomen = first.nomen;
    const bride = { ...structuredClone(Object.values(s.people).find((p) => p.gender === 'f')!), id: 'brideX', alive: true, nomen: femaleName(first.nomen), familyId: second.id, spouseId: undefined, fatherId: undefined, childrenIds: [] } as Person;
    s.people[bride.id] = bride;
    const me = player(s); if (me.spouseId) { s.people[me.spouseId].spouseId = undefined; me.spouseId = undefined; }
    marry(s, me, bride, 1000);
    return { first, second, bride };
  };
  it('the divorce offends the house she came from', () => {
    const s = start(); const { first, second, bride } = two(s);
    const a = first.relation, b = second.relation;
    expect(houseOfBirth(s, bride)?.id).toBe(second.id);
    divorce(s, s.playerId);
    expect(bride.familyId).toBe(second.id);
    expect(first.relation).toBe(a);
    expect(second.relation).toBeLessThan(b);
  });
  it('and when she leaves him, no faith is broken with her kin', () => {
    const s = start(); const { bride } = two(s);
    const piety = s.religion!.pietas;
    s.pending = [{ eventId: 'wife_leaves', ctx: { wid: bride.id, dowry: 1000 } }];
    resolveEvent(s, 0);
    expect(player(s).spouseId).toBeUndefined();
    expect(s.religion!.pietas).toBe(piety);
  });
});

it('ground already covered pays nothing when an ambition is chosen again', () => {
  const s = start();
  let seen = 0;
  for (const d of AMBITIONS) {
    if (d.counted || d.closed?.(s)) continue;
    chooseAmbition(s, d.id);
    const a = s.player.ambition;
    if (!a) continue;
    seen++;
    expect(a.marks).toBe(Math.max(0, Math.min(2, Math.floor((ambitionProgress(s, a) / d.goal) * 3))));
  }
  expect(seen).toBeGreaterThan(0);
});

it('a splendid January is not a splendid year', () => {
  const s = start(); player(s).offices.push({ office: 'quaestor', year: s.year - 1 } as Person['offices'][number]);
  s.player.style = 'splendid'; s.flags.styleMonths = 0;
  const lines: string[] = []; styleMonthly(s);
  const d = player(s).dignitas;
  fortuneYearly(s, lines);
  expect(player(s).dignitas).toBe(d);
  for (let i = 0; i < STYLE_YEAR; i++) styleMonthly(s);
  fortuneYearly(s, lines);
  expect(player(s).dignitas).toBeGreaterThan(d);
});

it('nobody fines, measures or taunts the man on the throne', () => {
  for (const id of UNDER_CAESAR) expect(EVENTS[id], id).toBeTruthy();
  const s = start(); s.era = 'principate'; s.princepsId = s.playerId;
  s.pending = [{ eventId: 'pignoris_capio', ctx: {} }, { eventId: 'water_theft', ctx: {} }];
  cleanPending(s);
  expect(s.pending).toHaveLength(0);
});

describe('hints in words', () => {
  it('keep levels, sums and votes as figures', () => {
    expect(words('his opinion becomes −20')).toBe('His opinion becomes −20');
    expect(words('war at −79/100')).toBe('War at −79/100');
    expect(words('he gains +12 at consular elections')).toBe('He gains +12 at consular elections');
    expect(words('the worst legion −10 strength')).toBe('The worst legion −10 strength');
    expect(words('her dowry goes back (−200)')).toBe('Her dowry goes back (−200)');
  });
  it('and never mix a word with a figure for one thing', () => expect(words('dignitas +2, or −8')).toBe('Dignitas a little up, or dignitas down'));
  it('a bare sum is money', () => expect(hintLine('−2000; popularity +6')).toBe('−2,000 denarii; popularity +6'));
  it('and its unit never lands inside the number', () => { for (const x of ['−10,000 now; 60%: +22,000', '−13,874 quadrigati', '+5,400 denarii; popularity +2']) expect(hintLine(x)).not.toMatch(/denarii,\d/); });
});

describe('a damaged autosave', () => {
  const mem = new Map<string, string>();
  beforeEach(() => {
    mem.clear();
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); } };
  });
  it('is told apart from no game at all', () => {
    expect(autosaveDamaged()).toBe(false);
    saveToStorage(start());
    expect(autosaveDamaged()).toBe(false);
    for (const k of mem.keys()) mem.set(k, mem.get(k)!.slice(0, 200));
    expect(autosaveDamaged()).toBe(true);
  });
});
