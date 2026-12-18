import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/hiberna';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { giveCommand } from '../src/engine/military';
import { winterSeason } from '../src/engine/campaign';
import { npcGovernors } from '../src/engine/provstate';
import { bribeCost, hibernaMonthly, holdOdds, OATH_KEPT, ruseOdds } from '../src/engine/hiberna';
import type { GameState } from '../src/engine/types';

/** A proconsul at war in Gaul, his legions in winter quarters, one legate on his staff. */
function general(seed: number): { s: GameState; lid: string } {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed, scenario: 'social' });
  s.pending = [];
  s.world.wars = s.world.wars.filter((w) => w.province !== 'gallia_transalpina');
  s.world.wars.push({ id: 'w_test', name: 'the Arverni', province: 'gallia_transalpina', enemyStrength: 50, startedYear: s.year, progress: 0, severity: 3 });
  giveCommand(s, 'consul', 'gallia_transalpina', { legions: 4, years: 3 });
  s.pending = [];
  const cmd = s.player.command!;
  const l = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && s.year - p.birthYear > 25)!;
  cmd.staff = [l.id];
  s.month = 10;
  cmd.campaign!.winterYear = winterSeason(s);
  return { s, lid: l.id };
}

function drive(s: GameState, id: string) {
  for (let k = 0; k < 3000 && !s.pending.length; k++) { s.stats.monthsPlayed++; hibernaMonthly(s); }
  expect(s.pending[0]?.eventId).toBe(id);
}

it('a legate\'s winter camp is besieged only in winter quarters; gold lifts the siege at a price', () => {
  const { s, lid } = general(54);
  // not in summer, and not when the army has not gone into winter quarters
  s.month = 5;
  for (let k = 0; k < 500; k++) { s.stats.monthsPlayed++; hibernaMonthly(s); }
  expect(s.pending.length).toBe(0);
  s.month = 10; s.player.command!.campaign!.winterYear = undefined;
  for (let k = 0; k < 500; k++) { s.stats.monthsPlayed++; hibernaMonthly(s); }
  expect(s.pending.length).toBe(0);
  s.player.command!.campaign!.winterYear = winterSeason(s);
  drive(s, 'hiberna_siege');
  expect(s.pending[0].ctx.lid).toBe(lid);
  expect(EVENTS.hiberna_siege.text(s, s.pending[0].ctx)).toContain('javelin');
  // Sabinus and Cicero are the winter of 54 BC: named only after it
  expect(EVENTS.hiberna_siege.text(s, s.pending[0].ctx)).not.toMatch(/Sabinus|Cicero/);
  const year = s.year; s.year = -40;
  expect(EVENTS.hiberna_siege.text(s, s.pending[0].ctx)).toMatch(/Sabinus|Cicero/);
  s.year = year;
  // the cooldown holds the next one back
  const at = s.flags.hibernaAt;
  expect(at).toBeDefined();
  // buy them off: certain, and every number as the hint says
  s.player.money = 1_000_000;
  const cost = bribeCost(s);
  const cmd = s.player.command!;
  const [money, dig, loy] = [s.player.money, s.people[s.playerId].dignitas, cmd.loyalty];
  const war = s.world.wars.find((w) => w.id === 'w_test')!;
  const prog = war.progress, op = s.people[lid].opinion;
  resolveEvent(s, 2);
  expect(s.player.money).toBe(money - cost);
  expect(s.people[s.playerId].dignitas).toBe(Math.max(0, dig - 8));
  expect(cmd.loyalty).toBe(Math.max(0, loy - 5));
  expect(war.progress).toBe(prog - 5);
  expect(s.people[lid].opinion).toBe(Math.min(100, op + 5));
  s.pending = [];
  for (let k = 0; k < 30; k++) { s.stats.monthsPlayed++; hibernaMonthly(s); }
  expect(s.pending.length).toBe(0);
});

it('marching at once leads to the battle on the road; the ruse wins the grass crown or costs men', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const { s, lid } = general(100 + seed);
    s.people[s.playerId].stats.martial = 12;
    s.pending = [{ eventId: 'hiberna_siege', ctx: { lid, leg: s.player.command!.roster![0].id, war: 'w_test' } }];
    resolveEvent(s, 0);
    expect(s.pending[0]?.eventId).toBe('hiberna_march');
    expect(ruseOdds(s)).toBeGreaterThan(0.6);
    const before = s.player.command!.roster!.map((l) => l.strength);
    const health = s.people[s.playerId].health;
    resolveEvent(s, 0);
    const crowned = (s.player.decorations ?? []).includes('graminea');
    if (crowned) expect(s.player.bonds?.some((b) => b.pid === lid && b.kind === 'beneficium')).toBe(true);
    else {
      expect(s.player.command!.roster!.every((l, i) => l.strength === Math.max(0, before[i] - 10))).toBe(true);
      expect(s.people[s.playerId].health).toBe(Math.max(0, health - 10));
    }
  }
});

it('told to hold, the legate is relieved or his camp falls and he dies', () => {
  let held = 0, fell = 0;
  for (let seed = 1; seed <= 16; seed++) {
    const { s, lid } = general(200 + seed);
    const leg = s.player.command!.roster![0];
    const ctx = { lid, leg: leg.id, war: 'w_test' };
    const p = holdOdds(s, ctx);
    expect(p).toBeGreaterThanOrEqual(0.25);
    expect(p).toBeLessThanOrEqual(0.85);
    const str = leg.strength, vet = leg.veterans;
    s.pending = [{ eventId: 'hiberna_siege', ctx }];
    resolveEvent(s, 1);
    if (s.people[lid].alive) {
      held++;
      expect(leg.veterans).toBe(Math.min(100, vet + 10));
    } else {
      fell++;
      expect(leg.strength).toBe(Math.max(5, str - 50));
      expect(s.player.command!.staff).not.toContain(lid);
    }
  }
  expect(held).toBeGreaterThan(0);
  expect(fell).toBeGreaterThan(0);
});

it('a legate on a governor\'s staff holds his own winter camp, or trusts the enemy\'s oath', () => {
  const s = createNewGame({ praenomen: 'Quintus', nomen: 'Tullius', background: 'nobilis', seed: 9, scenario: 'social' });
  s.pending = [];
  s.people[s.playerId].birthYear = s.year - 35;
  const [prov, g] = Object.entries(npcGovernors(s))[0];
  s.world.wars = s.world.wars.filter((w) => w.province !== prov);
  s.world.wars.push({ id: 'w_staff', name: 'the Nervii', province: prov, enemyStrength: 50, startedYear: s.year, progress: 0, severity: 3 });
  s.player.staffPost = { governorId: g.id, province: prov, role: 'legate', untilYear: s.year + 1 };
  s.player.inRome = false;
  s.month = 11;
  drive(s, 'hiberna_held');
  const pc = s.people[s.playerId];
  const [dig, health] = [pc.dignitas, pc.health];
  resolveEvent(s, 0);
  // either way the camp holds, and it costs the man who held it
  expect(pc.health).toBeLessThan(health);
  expect(pc.dignitas).toBeGreaterThan(dig);
  // the oath: kept one time in five
  expect(OATH_KEPT).toBe(0.2);
  const op = g.opinion;
  s.pending = [{ eventId: 'hiberna_held', ctx: { war: 'w_staff' } }];
  resolveEvent(s, 2);
  expect(g.opinion).toBeLessThan(op);
  // a military tribune does not command a camp
  s.pending = []; delete s.flags.hibernaAt;
  s.player.staffPost.role = 'tribune';
  for (let k = 0; k < 500; k++) { s.stats.monthsPlayed++; hibernaMonthly(s); }
  expect(s.pending.length).toBe(0);
});
