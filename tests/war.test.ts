import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ACTIONS, actionBlocked, actionShown, performAction } from '../src/engine/actions';
import { battleOdds, giveCommand, monthlyWars } from '../src/engine/military';
import { beginBattle, offerGrounds } from '../src/engine/battle';
import { enemyGround, enemyKind } from '../src/data/warfare';
import type { GameState } from '../src/engine/types';

function atWar(name = 'Numidian raiders', prov = 'africa', seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 40;
  pc.offices.push({ office: 'praetor', year: s.year - 3 });
  s.world.wars = [{ id: 'wx', name, province: prov, enemyStrength: 60, startedYear: s.year, progress: 0, severity: 2 }];
  s.pending = [];
  giveCommand(s, 'praetor', prov, { years: 3 });
  s.pending = [];
  return s;
}

it('a battle is three scenes: the ground, the deployment, the crisis of the day', () => {
  const s = atWar();
  s.player.command!.campaign!.advance = 40;
  beginBattle(s);
  expect(s.pending[0].eventId).toBe('battle');
  resolveEvent(s, 0);
  expect(s.pending[0].eventId).toBe('battle_deploy');
  expect(s.player.command!.battle?.ground).toBeTruthy();
  resolveEvent(s, 1);
  expect(s.pending[0].eventId).toBe('battle_crisis');
  resolveEvent(s, 0);
  expect(s.pending.some((e) => e.eventId.startsWith('battle'))).toBe(false);
  expect(s.player.command?.battle).toBeUndefined();
});

it('the enemy chooses the ground until you advance into his country', () => {
  const s = atWar();
  s.player.command!.campaign!.advance = 0;
  expect(offerGrounds(s)).toEqual([enemyGround(enemyKind('Numidian raiders'))]);
  s.player.command!.campaign!.advance = 60;
  expect(offerGrounds(s).length).toBe(3);
});

it('ground and tactic matter: horsemen are deadly on the open plain, a war-host breaks on a camp', () => {
  const s = atWar();
  expect(enemyKind('Numidian raiders')).toBe('horse');
  expect(battleOdds(s, 'steady', 'plain')).toBeLessThan(battleOdds(s, 'steady', 'hills'));
  const g = atWar('the Cimbri', 'gallia_transalpina');
  g.people[g.playerId].stats.martial = 12;
  g.world.wars[0].enemyStrength = 45;
  expect(enemyKind('the Cimbri')).toBe('host');
  expect(battleOdds(g, 'cautious', 'hills')).toBeGreaterThan(battleOdds(g, 'aggressive', 'hills'));
});

it('your war is not won on battles alone: it waits for a stronghold or a treaty', () => {
  const s = atWar();
  const war = s.world.wars[0];
  war.progress = 99;
  s.player.command!.campaign!.wins = 0;
  monthlyWars(s);
  expect(s.world.wars.includes(war)).toBe(true);
  expect(war.progress).toBeLessThanOrEqual(80);
  war.stronghold = true;
  war.progress = 120;
  monthlyWars(s);
  expect(s.world.wars.includes(war)).toBe(false);
});

it('a former praetor in Rome can ask the Senate for a war, and a governor can lay his command down', () => {
  const s = atWar();
  performAction(s, 'lay_down_command');
  expect(s.player.command).toBeUndefined();
  expect(s.player.inRome).toBe(true);
  s.player.influence = 100;
  const a = ACTIONS.find((x) => x.id === 'seek_command_senate')!;
  expect(actionShown(s, a)).toBe(true);
  expect(actionBlocked(s, a)).toBeNull();
  let got = false;
  for (let i = 0; i < 40 && !got; i++) {
    delete s.flags.warAskedYear;
    s.player.influence = 100;
    s.player.actionsLeft = 3;
    performAction(s, 'seek_command_senate', 'wx');
    got = !!s.player.command;
  }
  expect(got).toBe(true);
  expect(s.player.command!.war).toBe('wx');
});

it('a military tribune in peacetime is given duties to decide, not the same card', () => {
  const s = atWar();
  s.player.command = undefined;
  s.world.wars = [];
  s.people[s.playerId].currentOffice = 'military_tribune';
  s.player.inRome = false; // the watch, the road and the quarrel are the camp's
  const seen = new Set<string>();
  for (let i = 0; i < 80; i++) {
    s.pending = [];
    s.flags.tribDutyAt = -1e6;
    s.player.actionsLeft = 3;
    performAction(s, 'serve_legions');
    for (const e of s.pending) seen.add(e.eventId);
  }
  expect([...seen].filter((id) => id.startsWith('trib_')).length).toBeGreaterThanOrEqual(3);
  expect(seen.has('tribune_skirmish')).toBe(false); // no ambush with no war
});

it('wounded in the front rank, you owe the officer who stood over you (corona civica)', () => {
  let saved = false;
  for (let seed = 1; seed < 60 && !saved; seed++) {
    const s = atWar('Numidian raiders', 'africa', seed);
    const cmd = s.player.command!;
    const officer = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
    cmd.staff = [officer.id];
    cmd.campaign!.advance = 40;
    beginBattle(s); resolveEvent(s, 0); resolveEvent(s, 1);
    const lead = EVENTS.battle_crisis.options.findIndex((o) => o.label.startsWith('Take the standard'));
    const txt = resolveEvent(s, lead);
    // the front-rank wound ('in the press'), not a wound taken in the rout after a lost day
    if (/wounded in the press/.test(txt) && s.people[s.playerId].alive) {
      saved = true;
      expect((s.player.bonds ?? []).some((b) => b.kind === 'gratia' && b.why.includes('oak crown'))).toBe(true);
    }
  }
  expect(saved).toBe(true);
});

it('going into winter quarters asks where the legions winter', () => {
  const s = atWar();
  s.month = 11;
  const act = ACTIONS.find((a) => a.id === 'winter_quarters')!;
  performAction(s, act.id);
  expect(s.pending.some((e) => e.eventId === 'winter_where')).toBe(true);
  const i = s.pending.findIndex((e) => e.eventId === 'winter_where');
  s.pending = [s.pending[i]];
  const ex = s.player.command!.extorted;
  resolveEvent(s, 0);
  expect(s.player.command!.extorted).toBe(ex + 4_000);
});

it('before a mutiny the camp murmurs; flogging the ringleaders buys a quiet year', async () => {
  const { campaignMonthly } = await import('../src/engine/campaign');
  const s = atWar();
  const cmd = s.player.command!;
  cmd.months = 24; cmd.loyalty = 35;
  for (let i = 0; i < 400 && !s.pending.some((e) => e.eventId === 'army_murmurs'); i++) { s.pending = []; delete s.flags.murmurAt; cmd.loyalty = 35; s.month = 5; campaignMonthly(s, cmd); }
  expect(s.pending.some((e) => e.eventId === 'army_murmurs')).toBe(true);
  s.pending = [{ eventId: 'army_murmurs', ctx: {} }];
  resolveEvent(s, 2);
  expect(s.flags.mutinyQuiet).toBeGreaterThan(s.stats.monthsPlayed);
  expect(EVENTS.mutiny.options.some((o) => o.label.includes('march with one legion'))).toBe(true);
});
