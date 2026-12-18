import { it, expect } from 'vitest';
import '../src/engine/game';
import { endMonth, performAction, resolveEvent } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { ACTIONS, actionShown } from '../src/engine/actions';
import { BOARDS } from '../src/engine/boards';
import { EVENTS } from '../src/engine/events';
import { absMonth } from '../src/engine/courts';
import type { GameState } from '../src/engine/types';

function young(seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
  s.people[s.playerId].birthYear = s.year - 20;
  s.pending = [];
  s.player.influence = 20;
  s.player.inRome = true;
  return s;
}
const act = (id: string) => ACTIONS.find((a) => a.id === id)!;

it('a young man may seek a lesser office once a year; the odds are shown', () => {
  const s = young();
  expect(actionShown(s, act('seek_board'))).toBe(true);
  expect(act('seek_board').odds!(s)).toBeGreaterThan(0);
  performAction(s, 'seek_board', 'viis');
  expect(s.player.influence).toBe(17);
  expect(performAction(s, 'seek_board', 'viis')).toMatch(/once this year|already sit/);
});

it('a year on the board: its own action, a hard case, and a name at the end', () => {
  for (const b of BOARDS) {
    const s = young();
    s.player.board = { id: b.id, since: absMonth(s), until: absMonth(s) + 12 };
    expect(actionShown(s, act(b.action))).toBe(true);
    const others = BOARDS.filter((x) => x.id !== b.id);
    for (const o of others) expect(actionShown(s, act(o.action))).toBe(false);
    s.player.actionsLeft = 3;
    performAction(s, b.action);
    let sawCase = false;
    for (let m = 0; m < 13 && !s.gameOver; m++) {
      for (let k = 0; k < 20 && s.pending.length; k++) { if (s.pending[0].eventId === b.event) sawCase = true; const pe = s.pending[0]; const i = EVENTS[pe.eventId].options.findIndex((o) => !o.blocked?.(s, pe.ctx)); resolveEvent(s, Math.max(0, i)); }
      endMonth(s);
    }
    expect(sawCase).toBe(true);
    expect(s.player.board).toBeUndefined();
    expect(s.flags.boardHeld).toBe(1);
    expect(actionShown(s, act('seek_board'))).toBe(false);
    expect(s.player.houseHistory.some((h) => h.includes(b.latin))).toBe(true);
  }
});

it('every board event resolves on every option', () => {
  for (const b of BOARDS) for (let i = 0; i < EVENTS[b.event].options.length; i++) {
    const s = young(7);
    s.player.money = 50_000;
    s.player.board = { id: b.id, since: absMonth(s), until: absMonth(s) + 12 };
    s.pending = [{ eventId: b.event, ctx: {} }];
    resolveEvent(s, i);
    expect(s.pending.length).toBe(0);
  }
});

it('a rival who finds no crime sues instead: a civil suit costs damages, never exile', async () => {
  const { resolveTrial, scheduleTrial } = await import('../src/engine/courts');
  const s = young(4);
  s.player.money = 100_000;
  const opp = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.gender === 'm')!;
  scheduleTrial(s, { charge: 'civil', prosecutorId: opp.id, defendantId: s.playerId, playerRole: 'defendant', strength: 100 });
  s.people[s.playerId].stats.oratory = 0;
  const r = resolveTrial(s, 'self');
  if (!r.won) {
    expect(s.people[s.playerId].exiled).toBeFalsy();
    expect(s.player.money).toBe(80_000);
  }
});
