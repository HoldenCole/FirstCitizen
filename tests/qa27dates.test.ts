// QA pass 27: a friend's letter names what it offers and comes at most eight times a life; motions, rebates, books,
// funerals, pacts and marches on Rome only in the years history allows them.
import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { lettersMonthly, LETTER_CAP, LETTER_GAP, actLabel } from '../src/engine/letters';
import { expulsionAt } from '../src/engine/senate';
import { rebateMonthly, rebateYears } from '../src/engine/rebate';
import { libraryMonthly, lotsFor } from '../src/engine/library';
import { rivalFuneralMonthly, deniedFuneral, ancestralMasks } from '../src/engine/rivalFuneral';
import { headOf } from '../src/engine/rivalState';
import { killPerson } from '../src/engine/family';
import { greatnessMonthly, marchOdds } from '../src/engine/greatness';
import { civilBattleOdds, civilWarOdds } from '../src/engine/era';
import { giveCommand, TACTICS } from '../src/engine/military';
import type { GameState } from '../src/engine/types';

it('a letter names the cargo or the work it offers, and one friend writes at most eight letters a life, years apart', () => {
  expect(actLabel({ kind: 'statues', v: 2, what: 'the silver cups' })).toContain('Send for the silver cups');
  expect(actLabel({ kind: 'tip', v: 2, what: 'Chian wine' })).toContain('Buy Chian wine on his advice');
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 271, scenario: 'social' });
  s.pending = []; s.player.money = 100_000;
  s.people[s.playerId].birthYear = s.year - 22;
  const at: number[] = [];
  for (let i = 0; i < 12 * 60; i++) {
    s.stats.monthsPlayed++;
    lettersMonthly(s);
    const e = s.pending.find((p) => p.eventId === 'letter');
    if (e) {
      at.push(s.stats.monthsPlayed);
      const c = e.ctx;
      const label = EVENTS.letter.options[0].labelFn!(s, c);
      const text = EVENTS.letter.text(s, c);
      if (c.kind === 'tip' || c.kind === 'statues') {
        expect(typeof c.what).toBe('string');
        expect(label).toContain(String(c.what));
        expect(text).toContain(String(c.what).replace(/^the /, '')); // the letter speaks of the same thing
      }
      if (c.kind === 'statues') expect(label).not.toMatch(/statues/);
      if (c.kind === 'tip' && !String(c.what).includes('grain')) expect(label).not.toMatch(/grain/);
    }
    s.pending = [];
  }
  expect(at.length).toBeGreaterThan(2);
  expect(at.length).toBeLessThanOrEqual(LETTER_CAP);
  for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(LETTER_GAP);
  expect(s.flags[`letterN_${s.playerId}`]).toBe(at.length);
});

it('the Senate moves to expel the rhetors only near 161 BC (the Greeks) and 92 BC (the Latin rhetors)', () => {
  for (const y of [-218, -190, -150, -105, -63, -40, 50]) expect(expulsionAt(y), String(y)).toBeUndefined();
  expect(expulsionAt(-161)).toBe('greek');
  expect(expulsionAt(-92)).toBe('latin');
});

it('the Asian tax rebate comes only while the companies farmed the taxes of Asia (122 to 48 BC)', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 25, scenario: 'gracchi' });
  const pc = s.people[s.playerId]; pc.senator = true; s.player.inRome = true;
  const seen = (year: number): boolean => {
    s.year = year; pc.birthYear = year - 40; delete s.flags.rebateSeen;
    for (let k = 0; k < 3000; k++) { s.pending = []; rebateMonthly(s); if (s.pending.some((p) => p.eventId === 'asian_rebate')) return true; }
    return false;
  };
  expect(seen(-125)).toBe(false);
  expect(seen(-45)).toBe(false);
  expect(seen(-61)).toBe(true);
  expect(rebateYears({ year: -122 } as GameState) && rebateYears({ year: -48 } as GameState)).toBe(true);
});

it('a bookseller offers only books already written: no Polybius in 186 BC', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 324, scenario: 'hannibal' });
  s.player.money = 50_000;
  const offers = (year: number): Set<string> => {
    s.year = year; s.people[s.playerId].birthYear = year - 35;
    const names = new Set<string>();
    for (let k = 0; k < 4000; k++) {
      s.pending = []; delete s.flags.libraryAt; libraryMonthly(s);
      const e = s.pending.find((p) => p.eventId === 'library_offer');
      if (e) names.add(String(e.ctx.name));
    }
    return names;
  };
  const early = [...offers(-186)];
  expect(early.length).toBeGreaterThan(0);
  expect(early.some((n) => /Polybius|Origins|Gracchi/.test(n))).toBe(false);
  expect(lotsFor({ year: -186 } as GameState).some((l) => /Polybius/.test(l.name))).toBe(false);
  expect([...offers(-100)].some((n) => /Polybius/.test(n))).toBe(true);
});

it('no funeral in the Forum for a rival proscribed or dead in exile, and no ancestral masks for a new man', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 6, scenario: 'social' });
  s.pending = []; s.player.inRome = true;
  const f = Object.values(s.families).find((x) => !x.isPlayer && headOf(s, x) && Object.values(s.people).filter((p) => p.alive && p.familyId === x.id && p.gender === 'm').length >= 4)!;
  s.rivals = [{ famId: f.id, plan: 'coalition', progress: 10, since: s.year, memory: [], tags: [] }];
  rivalFuneralMonthly(s);
  // proscribed: his death is told in the annals, and the house buries him quietly
  const old = headOf(s, f)!; old.dignitas = 200;
  killPerson(s, old, ', proscribed', true);
  s.pending = [];
  rivalFuneralMonthly(s);
  expect(deniedFuneral(s, old)).toBe(true);
  expect(s.pending.some((e) => e.eventId === 'rival_funeral')).toBe(false);
  // dead in exile
  const exile = headOf(s, f)!; exile.exiled = true;
  killPerson(s, exile, '', true);
  expect(deniedFuneral(s, exile)).toBe(true);
  const heir = headOf(s, f)!;
  expect(EVENTS.rival_funeral.valid!(s, { fam: f.id, dead: exile.id, heir: heir.id })).toBe(false);
  // an ordinary death has its funeral; a new man's house carries no masks of ancestors
  rivalFuneralMonthly(s); s.pending = [];
  const plain = headOf(s, f)!;
  f.patrician = false; f.prestige = 0; plain.offices = []; plain.fatherId = undefined; plain.dignitas = 200;
  killPerson(s, plain, ' of a fever', true);
  rivalFuneralMonthly(s);
  const e = s.pending.find((x) => x.eventId === 'rival_funeral');
  expect(e).toBeTruthy();
  expect(deniedFuneral(s, plain)).toBe(false);
  expect(ancestralMasks(s, plain)).toBe(false);
  expect(EVENTS.rival_funeral.text(s, e!.ctx)).not.toMatch(/mask/);
  f.prestige = 60;
  expect(EVENTS.rival_funeral.text(s, e!.ctx)).toMatch(/masks of his ancestors/);
});

it('no pact of three great men and no march on Rome in 190 BC; the march shows the real odds of the war', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Iulius', background: 'patrician', seed: 11, scenario: 'hannibal' });
  const pc = s.people[s.playerId];
  const set = (year: number, era: GameState['era']) => { s.year = year; s.era = era; pc.birthYear = year - 45; for (const p of men) p.birthYear = year - 45; };
  pc.dignitas = 600; pc.senator = true;
  const men = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId).slice(0, 2);
  for (const p of men) { p.senator = true; p.dignitas = 300; p.opinion = 50; p.exiled = false; }
  const offered = (): boolean => {
    delete s.flags.pactOffered;
    for (let i = 0; i < 1500; i++) { s.pending = []; greatnessMonthly(s); if (s.pending.some((e) => e.eventId === 'pact_offer')) return true; }
    return false;
  };
  set(-190, 'republic');
  expect(offered()).toBe(false);
  set(-60, 'crisis');
  expect(offered()).toBe(true);
  const march = EVENTS.pact_broken.options.find((o) => /March on Rome/.test(o.label))!;
  set(-190, 'republic');
  expect(march.hidden!(s, {})).toBe(true);
  set(-49, 'republic');
  giveCommand(s, 'consul', 'macedonia', { legions: 4, years: 3 });
  expect(march.hidden!(s, {})).toBe(false);
  expect(march.blocked!(s, {})).toMatch(/not in crisis/);
  s.era = 'crisis';
  expect(march.blocked!(s, {})).toBeNull();
  expect(marchOdds(s)).toBeCloseTo(civilWarOdds(civilBattleOdds(s, TACTICS.steady.bonus, TACTICS.steady.spread)), 6);
  // in the crisis, with an army, the broken pact can still end in civil war
  s.pending = [{ eventId: 'pact_broken', ctx: { pid: men[0].id, why: 'strain' } }];
  resolveEvent(s, 2);
  expect(s.era).toBe('civil_war');
  expect(s.sflags.cwRebel).toBe(s.playerId);
});
