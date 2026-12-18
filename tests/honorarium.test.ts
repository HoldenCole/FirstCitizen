import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/honorarium';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import type { GameState } from '../src/engine/types';
import { player } from '../src/engine/util';
import { honorariumMonthly, giftRisk, defenceOdds, settleCost, returnCost, lossCost, FEE_CAP, REFUSE_DIG } from '../src/engine/honorarium';

const game = (year: number, seed = 373) => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.year = year;
  const p = player(s); p.birthYear = year - 30; p.stats.oratory = 12; p.exiled = false;
  return s;
};
/** Win a case every month until the grateful client calls. */
const winUntilOffer = (s: GameState) => {
  for (let k = 0; k < 3000 && !s.pending.length; k++) { s.flags.casesWon = (s.flags.casesWon ?? 0) + 1; s.stats.monthsPlayed++; honorariumMonthly(s); }
};

it('a grateful client offers a gift after a won case; refusing it gains dignitas', () => {
  const s = game(-80);
  winUntilOffer(s);
  expect(s.pending[0]?.eventId).toBe('honorarium_gift');
  const c = s.pending[0].ctx as Record<string, string | number>;
  expect(Number(c.amt)).toBeGreaterThan(0);
  const ev = EVENTS.honorarium_gift;
  expect(ev.text(s, c)).toContain('lex Cincia');
  // before Claudius there is no lawful fee
  expect(ev.options[2].blocked?.(s, c)).toBeTruthy();
  const before = player(s).dignitas;
  ev.options[0].effect(s, c);
  expect(player(s).dignitas).toBe(before + REFUSE_DIG);
  expect(s.flags.honorGifts ?? 0).toBe(0);
});

it('taking gifts raises the risk, and an accuser can come years later; settling closes it', () => {
  const s = game(-60, 11);
  const ev = EVENTS.honorarium_gift;
  expect(giftRisk(s)).toBeCloseTo(0.15);
  const m0 = s.player.money;
  ev.options[1].effect(s, { form: 'loan', amt: 3000, open: 0 });
  expect(s.player.money).toBe(m0 + 3000);
  expect(s.flags.honorGifts).toBe(1);
  expect(giftRisk(s)).toBeCloseTo(0.25);
  // force the accuser due now
  s.flags.honorAccuseAt = s.stats.monthsPlayed;
  s.pending = [];
  honorariumMonthly(s);
  expect(s.pending[0]?.eventId).toBe('honorarium_accuser');
  const acc = EVENTS.honorarium_accuser;
  expect(acc.valid?.(s, {})).toBe(true);
  expect(acc.options[1].hint?.(s, {})).toContain(`${Math.round(defenceOdds(s) * 100)}%`);
  expect(settleCost(s)).toBe(1500);
  expect(returnCost(s)).toBe(3000);
  expect(lossCost(s)).toBe(4500);
  s.player.money = 10000;
  acc.options[0].effect(s, {});
  expect(s.player.money).toBe(10000 - 1500);
  expect(s.flags.honorTaken).toBe(0);
  expect(acc.valid?.(s, {})).toBe(false);
});

it('from AD 47 the fee Claudius allowed is open, capped at 2,500 denarii, with no risk', () => {
  const s = game(60, 5);
  const ev = EVENTS.honorarium_gift;
  const c = { form: 'silver', amt: 6000, open: 1 };
  expect(ev.options[2].blocked?.(s, c)).toBeNull();
  expect(ev.options[2].hidden?.(s, c)).toBe(false);
  const m0 = s.player.money;
  ev.options[2].effect(s, c);
  expect(s.player.money).toBe(m0 + FEE_CAP);
  expect(s.flags.honorAccuseAt).toBeUndefined();
  expect(s.flags.honorGifts ?? 0).toBe(0);
  s.year = 105;
  expect(ev.options[0].labelFn?.(s, c)).toContain('Pliny');
});

it('no offers before the lex Cincia or from AD 284, nor for a poor speaker', () => {
  for (const y of [-250, 290]) {
    const s = game(y);
    winUntilOffer(s);
    expect(s.pending.length).toBe(0);
  }
  const s = game(-80); player(s).stats.oratory = 2;
  winUntilOffer(s);
  expect(s.pending.length).toBe(0);
});

it('openings never repeat twice running', () => {
  const s = game(-80, 9);
  let last = -1;
  for (let n = 0; n < 6; n++) {
    winUntilOffer(s);
    const o = Number(s.pending[0].ctx.open);
    expect(o).not.toBe(last);
    last = o; s.pending = [];
  }
});
