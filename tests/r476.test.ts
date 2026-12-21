// Round 476: small fixes between batches. Only a great house raises legions or is given a command before its year (a
// ranker who has just left the legion as first spear was handed proconsular imperium in Spain at 26); Armenia's kings
// of the second century.
import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { prodigyMonthly, NOBLE_HOUSE } from '../src/engine/prodigy';
import { POWER_DEFS, rulerIn } from '../src/data/powers';
import type { Background, GameState } from '../src/engine/types';

function atWar(background: Background, ageY: number, seed = 4): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed, scenario: 'gracchi' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - ageY;
  pc.stats = { martial: 17, oratory: 15, intrigue: 10, stewardship: 10, learning: 10 };
  pc.dignitas = 60;
  s.player.soldier = undefined; // out of the ranks, home in Rome
  s.player.command = undefined;
  s.player.staffPost = undefined;
  s.player.inRome = true;
  s.player.money = 200_000;
  s.player.clients = 80;
  s.pending = [];
  s.flags[`pd_prodigy_noticed_${s.playerId}`] = 1;
  s.world.wars = [{ id: 'wz', name: 'the Lusitanians', province: 'hispania_ulterior', enemyStrength: 60, startedYear: s.year - 3, progress: 5, severity: 2 }];
  return s;
}
/** Every prodigy door that opens in `n` months, each kept from crowding out the next. */
function doors(s: GameState, n = 900): Set<string> {
  const seen = new Set<string>();
  for (let i = 0; i < n; i++) {
    prodigyMonthly(s);
    for (const e of s.pending) seen.add(e.eventId);
    s.pending = [];
  }
  return seen;
}

it('a ranker home from the legions, with money and clients, is offered neither legions of his own nor the people\'s command', () => {
  for (const bg of ['miles', 'plebs', 'novus'] as Background[]) {
    const s = atWar(bg, 26);
    expect(s.families[s.playerFamilyId].prestige, bg).toBeLessThan(NOBLE_HOUSE);
    const seen = doors(s);
    expect(seen.has('private_legion'), bg).toBe(false);
    expect(seen.has('young_imperium'), bg).toBe(false);
  }
});

it('a young man of a noble house may still be offered both', () => {
  const s = atWar('nobilis', 26);
  expect(s.families[s.playerFamilyId].prestige).toBeGreaterThanOrEqual(NOBLE_HOUSE);
  const seen = doors(s);
  expect(seen.has('private_legion')).toBe(true);
  expect(seen.has('young_imperium')).toBe(true);
});

it('a new man who sits in the Senate may be given the people\'s command, but raises no legions', () => {
  const s = atWar('novus', 32);
  s.people[s.playerId].offices = [{ office: 'quaestor', year: s.year - 1 }];
  const seen = doors(s);
  expect(seen.has('young_imperium')).toBe(true);
  expect(seen.has('private_legion')).toBe(false);
});

it('Armenia has its second-century kings, with the years no source dates left empty', () => {
  const arm = POWER_DEFS.armenia;
  expect(rulerIn(arm, 120)?.name).toBe('Vologaeses');
  expect(rulerIn(arm, 150)?.name).toBe('Sohaemus');
  expect(rulerIn(arm, 162)?.name).toBe('Pacorus');
  expect(rulerIn(arm, 170)?.name).toBe('Sohaemus');
  expect(rulerIn(arm, 180)).toBeUndefined();
  expect(rulerIn(arm, 210)?.name).toBe('Khosrov');
  expect(rulerIn(arm, 220)?.name).toBe('Tiridates II');
  // no king while Trajan held it as a province
  expect(rulerIn(arm, 116)).toBeUndefined();
});
