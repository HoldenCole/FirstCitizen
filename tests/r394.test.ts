import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { foreignMonthly, goneLine, newsMonth } from '../src/engine/foreign';
import { foreignOf } from '../src/engine/foreignState';
import { POWER_DEFS } from '../src/data/powers';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { EVENTS } from '../src/engine/events';
import { endWar } from '../src/engine/military';
import { RULE_TEXT } from '../src/ui/rulesText';
import { foldSummary, sideItems } from '../src/ui/logFold';
import type { GameState } from '../src/engine/types';

const base = (scenario?: string): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 7, ...(scenario ? { scenario } : {}) } as never);
/** A senator in Rome, nothing pending, the year's foreign turn already done. */
function senator(s: GameState, year: number): GameState {
  s.year = year;
  s.flags.foreignYear = year;
  const pc = s.people[s.playerId];
  pc.senator = true;
  pc.exiled = false;
  s.player.inRome = true;
  s.player.command = undefined;
  s.pending = [];
  return s;
}
const texts = (s: GameState): string[] => s.log.map((l) => l.text);

describe('Round 394: the consultant\'s world defects', () => {
  it('a new king is told after the dated news of the year, never before his father dies', () => {
    const cases: { id: string; prev: string; next: string; year: number; news: string }[] = [];
    for (const def of Object.values(POWER_DEFS)) {
      for (let i = 1; i < def.rulers.length; i++) {
        const r = def.rulers[i];
        const n = FOREIGN_NEWS.find((x) => x.power === def.id && x.year === r.from && newsMonth(x) >= 2 && !x.needs && !x.notPrinceps);
        // news that names the new man itself (Hannibal, 221 BC) is not followed by a second line (R879)
        if (n && n.text.includes(r.name) && /It has chosen/.test(n.text)) continue;
        if (n && def.rulers[i - 1].name !== r.name && def.from < r.from) cases.push({ id: def.id, prev: def.rulers[i - 1].name, next: r.name, year: r.from, news: n.text });
      }
    }
    expect(cases.length).toBeGreaterThan(2);
    for (const c of cases.slice(0, 6)) {
      const s = senator(base(), c.year);
      s.month = 0;
      const f = foreignOf(s, c.id);
      f.rulerSeen = c.prev;
      foreignMonthly(s);
      expect(texts(s).some((t) => t.includes(`${c.next} now`)), `${c.id} ${c.year}: told in January`).toBe(false);
      s.month = 11;
      foreignMonthly(s);
      const all = texts(s);
      const at = all.findIndex((t) => t.includes(c.next) && /now (reigns|rules|leads)|is restored|again/.test(t));
      expect(at, `${c.id} ${c.year}: never told`).toBeGreaterThanOrEqual(0);
      expect(all.indexOf(c.news), `${c.id}: the dated news comes first`).toBeGreaterThanOrEqual(0);
      expect(all.indexOf(c.news)).toBeLessThan(at);
    }
  });

  it('a king who comes back is restored, and a namesake a lifetime later is a new man', () => {
    const s = senator(base(), -55);
    s.month = 11;
    foreignOf(s, 'ptolemies').rulerSeen = 'Berenice IV';
    foreignMonthly(s);
    expect(texts(s).some((t) => /Ptolemy XII.* is restored, and reigns again as/.test(t))).toBe(true);
  });

  it('a fallen kingdom is told in a sentence that begins with a capital and agrees with its subject', () => {
    const nab = goneLine(POWER_DEFS.nabataeans);
    expect(nab).toMatch(/^The Nabataeans have no king of their own any longer/);
    for (const def of Object.values(POWER_DEFS)) expect(goneLine(def)[0], def.id).toMatch(/[A-Z]/);
  });

  it('envoys who come in a crowded month wait at the guest-house, and are heard when the month is clear', () => {
    const s = senator(base(), -130);
    s.sflags.fenvWait = 'numidia|0';
    s.flags.fenvWaitAt = s.year * 12;
    s.pending = [{ eventId: 'x1', ctx: {} }, { eventId: 'x2', ctx: {} }] as never;
    foreignMonthly(s);
    expect(s.sflags.fenvWait).toBe('numidia|0');
    s.pending = [];
    foreignMonthly(s);
    expect(s.sflags.fenvWait).toBeUndefined();
    expect(s.pending.map((p) => p.eventId)).toContain('foreign_envoys');
  });

  it('envoys who wait three months for a busy senator are heard without him', () => {
    const s = senator(base(), -130);
    s.sflags.fenvWait = 'numidia|0';
    s.flags.fenvWaitAt = -1e5;
    s.pending = [{ eventId: 'x1', ctx: {} }, { eventId: 'x2', ctx: {} }] as never;
    foreignMonthly(s);
    expect(s.sflags.fenvWait).toBeUndefined();
    expect(texts(s).some((t) => t.includes('Numidia') || t.includes('Numidian'))).toBe(true);
  });

  it('under Tiberius an embassy can be sent on to the Senate, and a senator in the House hears it', () => {
    const s = senator(base('trajan'), 20);
    const pr = s.people[s.princepsId!];
    pr.hist = 'tiberius_c';
    pr.opinion = -10;
    s.sflags.fenvWait = 'parthia|1';
    s.flags.fenvWaitAt = s.year * 12;
    foreignMonthly(s);
    const p = s.pending.find((x) => x.eventId === 'foreign_envoys');
    expect(p?.ctx.ref).toBe(1);
    expect(EVENTS.foreign_envoys.text(s, p!.ctx)).toMatch(/^Caesar has sent these envoys on to the Senate/);
  });

  it('no complaint of a governor across the border from a people with no Roman neighbour', () => {
    // Egypt in 130 BC: no Roman province touches it yet
    for (let i = 0; i < 12; i++) {
      const s = senator(base(), -130);
      s.foreign!.ptolemies = { ...foreignOf(s, 'ptolemies'), attitude: 0 };
      s.sflags.fenvWait = 'ptolemies|0';
      s.flags.fenvWaitAt = s.year * 12;
      s.flags.open_fenv_complaint = i % 3;
      foreignMonthly(s);
      const p = s.pending.find((x) => x.eventId === 'foreign_envoys');
      if (!p || p.ctx.kind !== 'complaint') continue;
      expect(EVENTS.foreign_envoys.text(s, p.ctx)).not.toContain('governor across their border');
    }
  });

  it('a war under a power\'s name is told once, with its peace, under both its names', () => {
    const s = senator(base(), -130);
    s.world.wars = [{ id: 'wtest', name: POWER_DEFS.numidia.warName!, province: 'africa', enemyStrength: 40, startedYear: -131, progress: 50, severity: 1 }] as never;
    foreignMonthly(s);
    expect(s.sflags.fw_numidia?.startsWith('wtest|')).toBe(true);
    const before = s.log.length;
    endWar(s, s.world.wars[0], true);
    foreignMonthly(s);
    const told = texts(s).slice(before).filter((t) => t.includes(POWER_DEFS.numidia.warName!));
    expect(told.length).toBe(1);
    expect(told[0]).toMatch(/^PEACE: /);
  });

  it('news from beyond the frontier has its own kind, and a month of it folds into one line', () => {
    const s = senator(base(), -55);
    s.month = 11;
    foreignOf(s, 'ptolemies').rulerSeen = 'Berenice IV';
    foreignMonthly(s);
    const line = s.log.find((l) => /Ptolemy XII.* is restored/.test(l.text));
    expect(line?.kind).toBe('world');
    const lines = [1, 2, 3].map((i) => ({ year: -55, month: 3, text: `Report ${i}.`, kind: 'world' as const }));
    const items = sideItems(lines);
    expect(items.length).toBe(1);
    expect(items[0].fold?.items.length).toBe(3);
    expect(foldSummary('world', lines)).toBe('Report 1. And two more reports from beyond the frontier.');
  });

  it('the Pace dial says what the roll does: a chance scene in a month that brings no other', () => {
    expect(RULE_TEXT.pace.desc('normal')).toMatch(/^In a month that brings no other scene, a chance scene comes 30% of the time/);
  });
});
