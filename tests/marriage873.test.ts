import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { marriageCandidates, marry, proposeMarriage } from '../src/engine/family';
import { ownClassMatches, ownMatches } from '../src/engine/ownClass';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { betrothal, nuptiaeMonthly } from '../src/engine/nuptiae';
import { COLD, hadTimeFor, wifeArcMonthly } from '../src/engine/wifeArc';
import { npcYearly } from '../src/engine/npc';
import { ACTIONS } from '../src/engine/actions';
import { addYears, player } from '../src/engine/util';
import type { Background, GameState, Person } from '../src/engine/types';

function man(scenario: string, background: Background, years: number, seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario });
  s.pending = []; s.month = 6; s.player.inRome = true; delete s.player.soldier; player(s).birthYear = addYears(s.year, -years); player(s).birthMonth = 0; return s;
}

describe('brides of his own station under the Republic (R873)', () => {
  it('are there for a humble man at every Republican start, and likely', () => {
    for (const sc of ['hannibal', 'gracchi', 'social', 'catiline']) for (const bg of ['plebs', 'provincial', 'socius'] as const) {
      let s: GameState; try { s = man(sc, bg, 22); } catch { continue; }
      const own = ownMatches(s, s.playerId), at = `${sc} ${bg}`, rng = s.rng;
      expect(own.length, at).toBeGreaterThanOrEqual(3); expect(new Set(own.map((m) => m.station)).size, at).toBe(own.length); expect(own.some((m) => m.person.nomen === 'Vibia'), at).toBe(false);
      for (const m of own) { expect(m.acceptChance, at).toBeGreaterThanOrEqual(0.4); expect(m.dowry, at).toBeLessThan(3000); expect(s.people[m.person.id]).toBeUndefined(); }
      expect(ownMatches(s, s.playerId), at).toEqual(own); expect(s.rng).toBe(rng);
    }
  });
  it('are not for the well born, a senator or a knight, and the emperors’ street is as it was', () => {
    for (const bg of ['nobilis', 'patrician', 'novus'] as const) expect(ownMatches(man('gracchi', bg, 22), 'x')).toEqual([]);
    for (const bg of ['nobilis', 'patrician', 'novus'] as const) { const s = man('gracchi', bg, 22); expect(ownMatches(s, s.playerId), bg).toEqual([]); }
    const k = man('gracchi', 'plebs', 22); k.flags.equestrian = 1; expect(ownMatches(k, k.playerId)).toEqual([]);
    const t = man('trajan', 'plebs', 22); expect(ownMatches(t, t.playerId)).toEqual(ownClassMatches(t, t.playerId));
  });
  it('can be married, and no house is allied by it', () => {
    const s = man('gracchi', 'plebs', 22), before = Object.values(s.families).map((f) => [f.id, f.relation, f.alliance]); let ok = false;
    for (let k = 0; k < 30 && !ok; k++) { ok = proposeMarriage(s, s.playerId, ownMatches(s, s.playerId)[0].person.id).ok; delete s.sflags.matchNo; }
    expect(ok).toBe(true); expect(s.people[player(s).spouseId!].familyId).toBe(s.playerFamilyId); expect(Object.values(s.families).map((f) => [f.id, f.relation, f.alliance])).toEqual(before);
    expect(s.pending[0].eventId).toBe('sponsa_loquitur'); expect(EVENTS.sponsa_loquitur.text(s, s.pending[0].ctx)).not.toMatch(/undefined|NaN/);
  });
});

function wedded(): [GameState, Person] {
  const s = man('gracchi', 'nobilis', 26), m = marriageCandidates(s, s.playerId).find((x) => s.year - x.person.birthYear < 30)!;
  marry(s, player(s), m.person, m.dowry); s.pending = []; s.flags[`wed_${m.person.id}`] = (s.year - 3) * 12; delete m.person.inner; s.month = 0; s.stats.monthsPlayed = 60; s.flags.wifeLeaveAt = 59; return [s, m.person];
}
describe('a wife’s affection has to be kept up (R873)', () => {
  it('a year without a word costs it, and says so once', () => {
    const [s, w] = wedded(); w.opinion = 40; expect(hadTimeFor(s, w)).toBe(false); wifeArcMonthly(s);
    expect(w.opinion).toBe(40 + COLD.year); expect(w.opMods?.some((x) => /no time for her/.test(x.r))).toBe(true);
    const told = () => s.log.filter((l) => /not had one evening/.test(l.text)).length; expect(told()).toBe(1);
    s.stats.monthsPlayed += 12; s.year = addYears(s.year, 1); wifeArcMonthly(s); expect(w.opinion).toBe(40 + 2 * COLD.year); expect(told()).toBe(1);
  });
  it('an evening with her is enough', () => {
    const [s, w] = wedded(); w.opinion = 40; ACTIONS.find((a) => a.id === 'near_talk')!.run(s, w.id); const at = w.opinion; expect(hadTimeFor(s, w)).toBe(true); wifeArcMonthly(s); expect(w.opinion).toBe(at);
  });
  it('a great love cools a little by itself, and the first year is hers', () => {
    const [s, w] = wedded(); w.opinion = 100; ACTIONS.find((a) => a.id === 'near_talk')!.run(s, w.id); wifeArcMonthly(s); expect(w.opinion).toBe(94);
    s.flags[`wed_${w.id}`] = s.year * 12 - 6; w.opinion = 100; wifeArcMonthly(s); expect(w.opinion).toBe(100);
  });
  it('she warns you before she can leave, and only January counts', () => {
    const [s, w] = wedded(); w.opinion = -6; s.month = 1; wifeArcMonthly(s); expect(w.opinion).toBe(-6);
    s.month = 0; wifeArcMonthly(s); expect(w.opinion).toBe(-12); expect(s.log.some((l) => /has had enough/.test(l.text))).toBe(true);
  });
});

describe('a father who finds his daughter a husband himself (R873)', () => {
  function father(): [GameState, Person, string] {
    const s = man('gracchi', 'nobilis', 45); const d = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: addYears(s.year, -20), birthMonth: 0, nomen: 'Vibia', fatherId: s.playerId });
    player(s).childrenIds.push(d.id); s.player.money = 50_000;
    for (let k = 0; k < 40; k++) { const m = marriageCandidates(s, d.id).sort((a, b) => b.acceptChance - a.acceptChance)[0], r = proposeMarriage(s, d.id, m.person.id); if (r.ok) { expect(r.open).toBe(true); return [s, d, m.person.id]; } delete s.sflags.matchNo; }
    throw new Error('nobody would have her');
  }
  it('may ask her, sets a day, and the wedding comes', () => {
    const [s, d, g] = father(); expect(d.spouseId).toBeUndefined(); expect(s.player.money).toBe(50_000);
    const pe = s.pending[0], ev = EVENTS[pe.eventId]; expect(pe.eventId).toBe('nuptiae_petitio'); expect(ev.valid!(s, pe.ctx)).toBe(true);
    expect((ev.title as (s: GameState, c: unknown) => string)(s, pe.ctx)).toMatch(/^A Husband for/); expect(ev.text(s, pe.ctx)).toMatch(/came away with a yes/); expect(ev.text(s, pe.ctx)).not.toMatch(/undefined|morning callers/);
    resolveEvent(s, 0); expect(betrothal(s)?.map((p) => p?.id)).toEqual([d.id, g]); expect(d.spouseId).toBeUndefined();
  });
  it('the day holds, whatever else the month brings, and it is not told twice', () => {
    const [s, d] = father(); resolveEvent(s, 0); s.stats.monthsPlayed = s.flags.nuptDay!; s.month = 5; s.pending = [{ eventId: 'nundinae', ctx: {} }];
    nuptiaeMonthly(s); expect(s.pending.map((e) => e.eventId)).toEqual(['nundinae', 'nuptiae_dies']); nuptiaeMonthly(s); expect(s.pending).toHaveLength(2);
    s.pending.shift(); expect(d.spouseId).toBeUndefined(); resolveEvent(s, 0); expect(d.spouseId).toBeDefined(); expect(s.pending[0]?.eventId).toBe('nuptiae_deductio');
  });
  it('a promised man is not married to another in January', () => {
    let kept = 0;
    for (let i = 0; i < 12; i++) { const [s, , g] = father(); resolveEvent(s, 0); s.rng += i * 7919; s.people[g].birthYear = addYears(s.year, -30); npcYearly(s); if (!s.people[g].spouseId) kept++; }
    expect(kept).toBe(12);
  });
  it('can still think better of it', () => {
    const [s, d] = father(); resolveEvent(s, 2); expect(betrothal(s)).toBeUndefined(); expect(d.betrothedTo).toBeUndefined();
  });
  it('from abroad it is settled by letter, as before', () => {
    const [s, d, g] = father(); s.pending = []; s.player.inRome = false; let ok = false;
    for (let k = 0; k < 40 && !ok; k++) { const r = proposeMarriage(s, d.id, g); ok = r.ok; expect(r.open).toBeUndefined(); delete s.sflags.matchNo; }
    expect(ok).toBe(true); expect(d.spouseId).toBe(g);
  });
});
