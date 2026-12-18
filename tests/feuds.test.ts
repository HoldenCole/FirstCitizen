import { it, expect } from 'vitest';
import '../src/engine/game';
import { performAction } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { feudMonthly, termsChance } from '../src/engine/houses';
import { addRelation, FEUD_CAP } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

function feuding(seed = 3): { s: GameState; fid: string } {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
  s.people[s.playerId].birthYear = s.year - 30;
  s.pending = [];
  const f = Object.values(s.families).filter((x) => !x.isPlayer).sort((a, b) => b.prestige - a.prestige)[0];
  f.relation = -50;
  s.sflags.nemesis = f.id;
  return { s, fid: f.id };
}

it('dinners and gifts soften a feud, but cannot end it', () => {
  const { s, fid } = feuding();
  for (let i = 0; i < 10; i++) addRelation(s, fid, 15);
  expect(s.families[fid].relation).toBe(FEUD_CAP);
  feudMonthly(s);
  expect(s.sflags.nemesis).toBe(fid);
});

it('terms the other house accepts end the feud; refused terms cost you all the same', () => {
  let ended = 0, refused = 0;
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const { s, fid } = feuding(seed);
    s.player.money = 500_000;
    s.player.actionsLeft = 3;
    const inf = s.player.influence = 40;
    expect(termsChance(s, 'price')).toBeGreaterThan(termsChance(s, 'apology'));
    performAction(s, 'feud_terms', 'favour');
    expect(s.player.influence).toBe(inf - 15);
    if (s.families[fid].relation > -15) { feudMonthly(s); expect(s.sflags.nemesis).toBeUndefined(); ended++; }
    else { refused++; expect(performAction(s, 'feud_terms', 'price')).toMatch(/six months/); }
  }
  expect(ended + refused).toBe(8);
  expect(ended).toBeGreaterThan(0);
});

it('the price of matching a rival house\'s gifts is written with a thousands separator', () => {
  const { s, fid } = feuding();
  s.player.clients = 345; s.player.money = 100_000;
  const o = EVENTS.feud_clients.options[0];
  expect(o.hint!(s, { fam: fid })).toBe('Costs 2,760 denarii');
  expect(o.effect(s, { fam: fid })).toBe('−2,760 denarii');
});
