// R875: a life that begins with nobody and nothing, at sixteen or as a boy of seven (engine/solus.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { ACTIONS, performAction } from '../src/engine/actions';
import { AMBITIONS } from '../src/engine/ambitions';
import { feeOf } from '../src/engine/education';
import { COURSES } from '../src/data/schools';
import { SCENARIOS } from '../src/data/scenarios';
import { orphansHouse, TOOKS, WHYS, type Took, type Why } from '../src/data/solus';
import { cleanPending, EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { hasAtrium, houseWords } from '../src/engine/house';
import { CHILD_START_OK, createNewGame } from '../src/engine/newgame';
import { orphan, schoolPaid } from '../src/engine/solusState';
import { endMonth } from '../src/engine/turn';
import type { Background, GameState } from '../src/engine/types';

const born = (alone: Why | undefined, took: Took, startAge = 16, background: Background = 'plebs', scenario = 'gracchi', seed = 5): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Duillius', background, scenario, seed, startAge, origin: { alone, took } });
const kin = (s: GameState) => Object.values(s.people).filter((p) => p.alive && p.familyId === s.playerFamilyId && p.id !== s.playerId);
const months = (s: GameState, n: number, each?: () => void): string[] => {
  const seen: string[] = [];
  for (let i = 0; i < n && !s.gameOver; i++) {
    each?.();
    endMonth(s);
    for (let k = 0; k < 40 && s.pending.length; k++) { cleanPending(s); const pe = s.pending[0]; if (!pe) break; seen.push(pe.eventId); const o = EVENTS[pe.eventId].options.findIndex((x) => !x.hidden?.(s, pe.ctx) && !x.blocked?.(s, pe.ctx)); resolveEvent(s, Math.max(0, o)); if (s.pending[0] === pe) s.pending.shift(); }
  }
  return seen;
};

describe('a life with nobody in it (R875)', () => {
  it('takes away his people, his money, his house and his callers, whatever he was born', () => {
    for (const sc of SCENARIOS) for (const bg of sc.backgrounds) {
      if (bg === 'heir' || bg === 'libertus') continue;
      for (const a of CHILD_START_OK(bg) ? [7, 16] : [16]) {
        const s = born('man', 'street', a, bg, sc.id);
        expect(kin(s), `${sc.id} ${bg} ${a}`).toEqual([]);
        expect([s.player.money, s.player.clients, s.player.properties.length], `${sc.id} ${bg} ${a}`).toEqual([0, 0, 0]);
        expect(hasAtrium(s)).toBe(false);
        expect(s.pending.length).toBeGreaterThan(0);
      }
    }
  });
  it('is not for an heir or a freedman, and changes no other start', () => {
    expect(orphan(born('sea', 'shop', 16, 'heir', 'catiline'))).toBe(false);
    expect(orphan(born('sea', 'shop', 16, 'libertus', 'catiline'))).toBe(false);
    const s = born(undefined, 'shop');
    expect(orphan(s)).toBe(false);
    expect(s.player.money).toBeGreaterThan(0);
    expect(ACTIONS.filter((a) => a.id.startsWith('solus_')).some((a) => a.visible!(s))).toBe(false);
  });
  it('says something finished for every cause, every home and both ages', () => {
    for (const w of WHYS) for (const t of TOOKS) for (const a of [7, 16]) {
      const s = born(w, t, a), pe = s.pending[0], text = houseWords(s, EVENTS[pe.eventId].text(s, pe.ctx));
      expect(pe.eventId).toBe(a === 7 ? 'intro_orbus' : 'intro_solus');
      expect(text).not.toMatch(/undefined|\{|NaN|null/);
      for (const o of EVENTS[pe.eventId].options) if (!o.hidden?.(s, pe.ctx)) expect(optionLabel(s, o, pe.ctx)).toMatch(/\S/);
    }
    expect(orphansHouse(-140)).toMatch(/Milk Column/);
    expect(orphansHouse(320)).toMatch(/bishop/);
  });
  it('gives the boy lessons as whoever took him in would, and charges nothing for them', () => {
    const paid = (t: Took) => [schoolPaid(born('fever', t, 7), 'letters'), schoolPaid(born('fever', t, 7), 'grammar')];
    expect([paid('friend'), paid('house'), paid('shop'), paid('street')]).toEqual([[true, true], [true, false], [true, false], [false, false]]);
    expect(feeOf(born('fever', 'house', 7), COURSES.letters)).toBe(0);
    expect(feeOf(born('fever', 'street', 7), COURSES.letters)).toBeGreaterThan(0);
  });
  it('lets the boy be noticed until a senator asks who he is, and then pays for school', () => {
    const s = born('fever', 'house', 7);
    resolveEvent(s, 0);
    const seen = months(s, 100, () => { if (!s.flags.solAsked) performAction(s, 'solus_shine', ['school', 'steps', 'field', 'sums', 'errands'][s.stats.monthsPlayed % 5]); });
    expect(seen).toContain('sol_quis');
    expect(seen.filter((x) => x === 'sol_domi').length).toBe(2);
    expect(seen.filter((x) => x === 'sol_quis').length).toBe(1);
    expect(s.people[s.sflags.solPays]).toBeDefined();
    if (s.people[s.sflags.solPays].alive) for (const c of ['letters', 'grammar', 'rhetoric']) expect(schoolPaid(s, c)).toBe(true);
  }, 60_000);
  it('makes a man of him at his own scene, with nobody\'s estate to hand back', () => {
    const s = born('fire', 'house', 7);
    resolveEvent(s, 0);
    const seen = months(s, 130);
    expect(seen).toContain('sol_toga');
    expect(seen).not.toContain('child_toga');
    expect(s.sflags.ward).toBeUndefined();
    expect(s.flags.solMan).toBeDefined();
  }, 60_000);
  it('brings back the friend, the cause and the old place once each, and a sister from the sea', () => {
    const s = born('sea', 'house');
    s.player.money = 5_000;
    resolveEvent(s, 0);
    const seen = months(s, 150, () => { s.player.money = Math.max(s.player.money, 5_000); fit(s); });
    for (const id of ['sol_par', 'sol_causa', 'sol_olim']) if (!s.gameOver) expect(seen.filter((x) => x === id).length, id).toBe(1);
    const back = born('sea', 'house'); back.pending = [{ eventId: 'sol_causa', ctx: {} }];
    const i = EVENTS.sol_causa.options.findIndex((o, n) => { const t = JSON.parse(JSON.stringify(back)) as GameState; t.player.money = 5_000; resolveEvent(t, n); return kin(t).length === 1 && !!o; });
    expect(i).toBeGreaterThanOrEqual(0);
  }, 60_000);
  it('knows what it is to come from nothing', () => {
    const a = AMBITIONS.find((x) => x.id === 'ex_nihilo')!;
    expect(born('fever', 'shop').player.ambition?.id).toBe('ex_nihilo');
    expect(a.measure(born('fever', 'shop'), born('fever', 'shop').player.ambition!)).toBe(0);
    expect(a.closed!(born(undefined, 'shop'))).toMatch(/\S/);
  });
});
function fit(s: GameState): void { const p = s.people[s.playerId]; p.health = Math.max(p.health, 80); s.player.stress = Math.min(s.player.stress, 40); }
