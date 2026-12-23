import { describe, it, expect } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { resolveEvent } from '../src/engine/game';
import { VOWS, BY_BIRTH, asked, type VowKey } from '../src/data/proposita';
import { offered, stands, vowScene, vowAtDeath, vowEnd, passWish, vowLine } from '../src/engine/propositumState';
import type { Background, GameState } from '../src/engine/types';
import { botMonth } from '../src/sim/bots';

const game = (background: Background = 'nobilis', scenario = 'gracchi', seed = 7): GameState => { const s = createNewGame({ seed, scenario, background, praenomen: 'Marcus', nomen: 'Vibius' } as never); s.pending = []; return s; };
const KEYS = Object.keys(VOWS) as VowKey[];

describe('R591: the question of a life', () => {
  it('has a want, three trials and three answers for every wish, and no scene speaks of nobody', () => {
    for (const bg of Object.keys(BY_BIRTH) as Background[]) for (const k of KEYS) {
      const s = game(bg);
      s.sflags.vow = k;
      expect(VOWS[k].tests).toHaveLength(3);
      expect(VOWS[k].grave).toHaveLength(3);
      for (const c of [...[0, 1, 2].map((n) => ({ id: 'propos_try', ctx: { k, n } })), { id: 'propos_met', ctx: { k } }]) {
        const e = EVENTS[c.id], t = e.text(s, c.ctx);
        expect(t, `${bg} ${k}`).not.toMatch(/undefined|null|NaN| {2}|\bput\(/);
        expect(t.length).toBeGreaterThan(180);
        for (const o of e.options) if (!o.hidden?.(s, c.ctx)) { expect(o.labelFn?.(s, c.ctx) ?? o.label).not.toBe(''); expect(o.hint?.(s, c.ctx)).toBeTruthy(); }
      }
    }
  });
  it('each trial has one choice that keeps the wish and one that lets it go', () => {
    for (const k of KEYS) for (const t of VOWS[k].tests) {
      const o = t({ name: 'M', age: 30, year: -100, wife: '', child: '', childF: false, mother: '', friend: '', steward: 'Philo', masks: true, later: false, rich: true }).opts.map((x) => x.k);
      expect(o.filter((x) => x === 'kept')).toHaveLength(1);
      expect(o.filter((x) => x === 'let')).toHaveLength(1);
    }
  });
  it('is asked in the first year, in every birth, and what is said is kept', () => {
    for (const bg of Object.keys(BY_BIRTH) as Background[]) {
      const s = game(bg, bg === 'libertus' ? 'tiberius' : 'gracchi');
      s.stats.monthsPlayed = 6;
      const e = vowScene(s)!;
      expect(e?.eventId, bg).toBe('propos_ask');
      s.pending.push(e);
      expect(EVENTS.propos_ask.text(s, e.ctx)).not.toMatch(/undefined/);
      const first = offered(s)[0];
      resolveEvent(s, 0);
      expect(s.sflags.vow).toBe(first);
      expect(vowLine(s)!.head).toBeTruthy();
      expect(vowScene(s)).toBeUndefined();
    }
  });
  it('comes back three times and no more, and is answered at the end', () => {
    const s = game();
    s.sflags.vow = 'mask'; s.flags.vowAt = 0; s.player.money = 50_000;
    let n = 0;
    for (let m = 1; m < 500; m++) { s.stats.monthsPlayed = m; const e = vowScene(s); if (!e) continue; expect(e).toEqual({ eventId: 'propos_try', ctx: { k: 'mask', n } }); n++; s.pending.push(e); resolveEvent(s, 0); }
    expect(n).toBe(3);
    expect(s.flags.vowKept).toBe(3);
    expect(vowEnd(vowAtDeath(s))).toMatchObject({ score: 0 });
    passWish(s); expect(s.sflags.vowHis).toBe('mask');
    s.people[s.playerId].offices.push({ office: 'consul', year: -120 });
    expect(stands(s, 'mask')).toBe(2);
    expect(vowScene(s)!.eventId).toBe('propos_met');
    passWish(s); expect(s.sflags.vowHis).toBeUndefined();
  });
  it('the next head of the house may take up what the last one never had', () => {
    const s = game();
    s.player.generation = 2; s.sflags.vowHis = 'own';
    expect(offered(s)[0]).toBe('own');
    expect(EVENTS.propos_ask.text(s, {})).toMatch(/He said to be remembered for one thing/);
    expect(asked({ name: '', age: 20, year: -100, wife: '', child: '', childF: false, mother: '', friend: '', steward: 'Philo', masks: true, later: true, rich: true }, 'nobilis', false, '')).toMatch(/masks/);
  });
  it('comes to a man in play within two years', () => {
    let met = 0;
    for (let i = 0; i < 4; i++) { const s = createNewGame({ seed: 90 + i, scenario: 'gracchi', background: 'novus', praenomen: 'Marcus', nomen: 'Vibius' } as never); for (let m = 0; m < 24 && !s.gameOver; m++) botMonth(s, 'careerist'); if (s.sflags.vow || s.flags.vowAsked) met++; }
    expect(met).toBeGreaterThanOrEqual(3);
  }, 120000);
});
