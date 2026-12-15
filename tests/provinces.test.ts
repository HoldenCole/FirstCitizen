import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { botMonth } from '../src/sim/bots';
import { player } from '../src/engine/util';
import '../src/engine/game';

describe('provinces and campaigns', () => {
  it('bots serve abroad, govern, campaign and come home without breaking', () => {
    const seen: Record<string, number> = {};
    const bump = (k: string) => (seen[k] = (seen[k] ?? 0) + 1);
    for (const [persona, seed] of [['warlord', 1], ['careerist', 2], ['warlord', 3], ['merchant', 4], ['careerist', 5], ['warlord', 6]] as const) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed });
      let wasStaff = false;
      for (let i = 0; i < 12 * 40 && !s.gameOver; i++) {
        for (const e of s.pending) bump(e.eventId);
        botMonth(s, persona);
        if (s.player.staffPost && !wasStaff) bump('STAFF_POST');
        wasStaff = !!s.player.staffPost;
        const c = s.player.command;
        if (c) {
          expect(c.legions).toBe(c.roster?.length ?? c.legions);
          if (c.campaign) {
            expect(c.campaign.supply).toBeGreaterThanOrEqual(0);
            expect(c.campaign.supply).toBeLessThanOrEqual(100);
          }
        }
      }
      for (const ps of Object.values(s.provinces)) {
        expect(ps.prosperity).toBeGreaterThanOrEqual(0);
        expect(ps.unrest).toBeLessThanOrEqual(100);
        if (ps.patron) bump('PATRON');
        bump('WORKS:' + ps.works.length);
        for (const b of ps.battles ?? []) {
          bump('BATTLES');
          expect(b.at).toBeGreaterThanOrEqual(0.1);
          expect(b.at).toBeLessThanOrEqual(0.9);
        }
        expect((ps.battles ?? []).length).toBeLessThanOrEqual(12);
      }
      for (const h of s.player.houseHistory) if (/ took /.test(h)) bump('SIEGE_WON'); else if (/extraordinary command/.test(h)) bump('EXTRAORDINARY'); else if (/ built /.test(h)) bump('BUILT');
      void player;
    }
    console.log(JSON.stringify(seen));
    expect((seen.province_lots ?? 0) + (seen.STAFF_POST ?? 0)).toBeGreaterThan(0);
    // the battles you fight are remembered where they were fought, for the province map
    expect(seen.BATTLES ?? 0).toBeGreaterThan(0);
  }, 300_000);
});

import { giveCommand } from '../src/engine/military';
import { performAction } from '../src/engine/actions';
import { resolveEvent } from '../src/engine/events';

describe('a campaign from march to siege', () => {
  it('marches, besieges, takes the town and fights', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'patrician', seed: 11 });
    player(s).stats.martial = 8;
    s.player.money = 1_000_000;
    s.world.wars.push({ id: 'wtest', name: 'the Testi', province: 'macedonia', enemyStrength: 50, startedYear: s.year, progress: 0, severity: 2 });
    giveCommand(s, 'consul', 'macedonia');
    while (s.pending.length) resolveEvent(s, 0);
    const cmd = s.player.command!;
    expect(cmd.roster?.length).toBe(4);
    let guard = 0;
    while ((cmd.campaign?.advance ?? 0) < 50 && guard++ < 10) { s.player.actionsLeft = 3; performAction(s, 'campaign_march'); s.pending = []; }
    expect(cmd.campaign!.advance).toBeGreaterThanOrEqual(50);
    s.player.actionsLeft = 3; performAction(s, 'campaign_forage', 'buy');
    guard = 0;
    while (!s.pending.some((e) => e.eventId === 'town_falls') && guard++ < 12) { s.player.actionsLeft = 3; cmd.campaign!.supply = 80; performAction(s, 'campaign_siege'); }
    const before = s.world.wars.find((w) => w.id === 'wtest')?.progress ?? 100;
    s.pending = s.pending.filter((e) => e.eventId === 'town_falls');
    resolveEvent(s, 1);
    const after = s.world.wars.find((w) => w.id === 'wtest')?.progress ?? 100;
    expect(after).toBeGreaterThan(before);
    s.player.actionsLeft = 3; delete s.flags.foughtThisMonth;
    performAction(s, 'give_battle');
    const b = s.pending.findIndex((e) => e.eventId === 'battle');
    if (b >= 0) { s.pending = [s.pending[b]]; resolveEvent(s, 1); }
    expect(cmd.roster!.every((l) => l.veterans > 0)).toBe(true);
  });
});
