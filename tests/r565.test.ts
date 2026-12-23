import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { giveCommand } from '../src/engine/military';
import { beginBattle } from '../src/engine/battle';
import { ACTIONS } from '../src/engine/actions';

function camp(wins: number, martial: number, strength: number) {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 3, scenario: 'gracchi' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 40; pc.stats.martial = martial; pc.offices.push({ office: 'praetor', year: s.year - 3 });
  s.world.wars = [{ id: 'wx', name: 'the Cimbri', province: 'gallia_transalpina', enemyStrength: strength, startedYear: s.year, progress: 0, severity: 1 }];
  giveCommand(s, 'consul', 'gallia_transalpina', { years: 3 });
  s.pending = []; const cmd = s.player.command!;
  cmd.legions = 8; cmd.loyalty = 90; cmd.campaign!.advance = 60; cmd.campaign!.wins = wins;
  beginBattle(s); return s;
}
describe('R565: ground that cannot change the odds is not asked about over and over', () => {
  it('asks in the first battles, whatever the odds', () => expect(camp(0, 20, 5).pending[0].eventId).toBe('battle'));
  it('goes straight to the deployment after two victories, and names the ground', () => {
    const s = camp(2, 20, 5), pe = s.pending[0];
    expect(pe.eventId).toBe('battle_deploy'); expect(s.player.command!.battle!.ground).toBeTruthy();
    expect(EVENTS.battle_deploy.valid!(s, pe.ctx)).toBe(true); expect(EVENTS.battle_deploy.text(s, pe.ctx)).not.toMatch(/undefined/);
  });
  it('asks an old hand one thing on a day that is his already, and leaves nothing out that he is owed (R619)', () => {
    const s = camp(3, 20, 5), pe = s.pending[0];
    expect(s.pending.length).toBe(1); expect(['battle_price', 'battle_crisis']).toContain(pe.eventId);
    expect(EVENTS[pe.eventId].valid!(s, pe.ctx)).toBe(true); expect(EVENTS[pe.eventId].text(s, pe.ctx)).not.toMatch(/undefined|\.\./);
    expect(camp(3, 6, 70).pending[0].eventId).toBe('battle');
  });
  it('still asks where the ground matters', () => expect(camp(2, 6, 70).pending[0].eventId).toBe('battle'));
});
describe('R565: the law of 391', () => {
  it('ends the victims and the reading of entrails', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 3, scenario: 'gracchi' });
    s.player.money = 90_000; s.pending = [];
    for (const id of ['sacrifice', 'consult_haruspex']) {
      const a = ACTIONS.find((x) => x.id === id)!;
      s.year = 390; expect(a.blocked!(s) ?? '', id).not.toMatch(/391/);
      s.year = 392; expect(a.blocked!(s), id).toMatch(/391/);
    }
  });
});
