// R608: three midsummer scenes to each post of a soldier's season, and none he has seen while another is left
import { expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { midsummerOf } from '../src/engine/medioAestate';
import { ROLES, seasonMonthly } from '../src/engine/season';

it('each post has three', () => { for (const r of Object.keys(ROLES)) expect(midsummerOf(r).length, r).toBe(3); });

it('three summers with the scouts are three different scenes', () => {
  const s = createNewGame({ seed: 5, scenario: 'gracchi', background: 'miles', praenomen: 'Gaius', nomen: 'Vibius' });
  s.player.soldier = { rank: 0, renown: 0, regard: 50, bond: 50, province: 'hispania_citerior', campaigns: 1, wounds: 0, enlistedYear: s.year - 1, comrades: ['Titus', 'Quintus', 'Gaius'], lastFight: 0, role: 'scouts' };
  s.world.wars.push({ id: 'w9', name: 'the Celtiberians', province: 'hispania_citerior', enemyStrength: 50, startedYear: s.year, progress: 10, severity: 1 });
  const seen: string[] = [];
  for (let k = 0; k < 40 && seen.length < 3; k++) {
    s.month = 5; s.pending = []; seasonMonthly(s);
    const got = s.pending.find((e) => e.eventId.startsWith('moment_'));
    if (got) { seen.push(got.eventId); s.year += 1; }
  }
  expect(new Set(seen).size).toBe(3);
});
