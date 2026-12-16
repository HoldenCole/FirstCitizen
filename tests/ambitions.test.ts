import { it, expect } from 'vitest';
import '../src/engine/game';
import { endMonth, performAction, resolveEvent } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { ACTIONS } from '../src/engine/actions';
import { AMBITIONS, ambitionProgress, ambitionsMonthly, chooseAmbition } from '../src/engine/ambitions';
import type { GameState } from '../src/engine/types';

function adult(seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
  s.people[s.playerId].birthYear = s.year - 25;
  s.pending = [];
  return s;
}

it('the ambition picker offers every ambition, and choosing costs no action', () => {
  const s = adult();
  const a = ACTIONS.find((x) => x.id === 'choose_ambition')!;
  const opts = a.arg!.options(s);
  for (const def of AMBITIONS) expect(opts.some((o) => o.value.split(':')[0] === def.id)).toBe(true);
  const left = s.player.actionsLeft;
  performAction(s, 'choose_ambition', 'patron');
  expect(s.player.ambition?.id).toBe('patron');
  expect(s.player.actionsLeft).toBe(left);
});

it('progress counts from the day you choose; thirds bring a reward, the end an event and the reward', () => {
  const s = adult();
  chooseAmbition(s, 'patron');
  expect(ambitionProgress(s, s.player.ambition!)).toBe(0);
  s.player.clients += 40;
  const dig = s.people[s.playerId].dignitas;
  ambitionsMonthly(s);
  expect(s.player.ambition!.marks).toBe(1);
  expect(s.people[s.playerId].dignitas).toBe(dig + 2);
  s.player.clients += 70;
  ambitionsMonthly(s);
  ambitionsMonthly(s);
  expect(s.pending.filter((p) => p.eventId === 'ambition_done').length).toBe(1);
  resolveEvent(s, 0);
  expect(s.player.ambition).toBeUndefined();
  expect(s.player.ambitionsDone).toContain('patron');
  expect(s.player.houseHistory.some((h) => h.includes('A Great Patron'))).toBe(true);
});

it('consul in your year fails past 42', () => {
  const s = adult();
  chooseAmbition(s, 'suo_anno');
  s.people[s.playerId].birthYear = s.year - 43;
  ambitionsMonthly(s);
  expect(s.player.ambition).toBeUndefined();
});

it('winning over a house aims at one house, and makes it an ally', () => {
  const s = adult();
  const opt = ACTIONS.find((x) => x.id === 'choose_ambition')!.arg!.options(s).find((o) => o.value.startsWith('friend:') && !o.disabled);
  expect(opt).toBeTruthy();
  performAction(s, 'choose_ambition', opt!.value);
  const fid = s.player.ambition!.target!;
  s.families[fid].relation = 65;
  ambitionsMonthly(s);
  resolveEvent(s, 0);
  expect(s.flags[`alliance_${fid}`]).toBe(1);
});

it('a won case counts toward the Prince of the Bar', () => {
  const s = adult();
  chooseAmbition(s, 'advocate');
  for (let m = 0; m < 6; m++) { s.player.actionsLeft = 3; for (let k = 0; k < 3; k++) performAction(s, 'plead_case'); s.pending = []; endMonth(s); s.pending = []; }
  expect(ambitionProgress(s, s.player.ambition ?? { id: 'advocate', base: 0, since: 0, marks: 0 })).toBeGreaterThan(0);
});
