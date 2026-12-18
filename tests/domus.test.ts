import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { domusMonthly, PRICE, REBUILD } from '../src/engine/domus';

it('a great house bought on credit, burned in exile, and pleaded back', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 21, scenario: 'social' });
  const pc = s.people[s.playerId];
  pc.senator = true; pc.dignitas = 200; pc.birthYear = s.year - 45; s.player.inRome = true;
  s.player.properties = s.player.properties.filter((p) => p.type !== 'domus');
  let got = false;
  for (let k = 0; k < 2000 && !got; k++) { s.pending = []; domusMonthly(s); got = s.pending.some((p) => p.eventId === 'domus_auction'); if (!got) delete s.flags.domusOfferAt; }
  expect(got).toBe(true);
  const e = s.pending.find((p) => p.eventId === 'domus_auction')!;
  s.player.money = 1000;
  expect(EVENTS.domus_auction.options[0].blocked?.(s, e.ctx)).toBeTruthy();
  const dig = pc.dignitas;
  EVENTS.domus_auction.options[1].effect(s, e.ctx);
  expect(s.player.properties.some((p) => p.type === 'domus')).toBe(true);
  expect(s.player.debts?.some((d) => d.amount > PRICE)).toBe(true);
  expect(pc.dignitas).toBeGreaterThan(dig);
  // exile: the house burns
  pc.exiled = true; s.pending = [];
  for (let k = 0; k < 100 && !s.flags.domusBurned; k++) domusMonthly(s);
  expect(s.player.properties.some((p) => p.type === 'domus')).toBe(false);
  // home again: the pontiffs
  pc.exiled = false; s.pending = []; domusMonthly(s);
  const p = s.pending.find((x) => x.eventId === 'domus_pontiffs')!;
  expect(p).toBeTruthy();
  const before = s.player.money;
  const out = EVENTS.domus_pontiffs.options[0].effect(s, p.ctx);
  if (s.player.properties.some((q) => q.type === 'domus')) expect(s.player.money).toBe(before + REBUILD);
  else expect(out).toContain('shrine');
  expect(s.flags.domusBurned).toBeUndefined();
});
