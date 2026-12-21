// R417 follow-ups: a boy is shown Trajan's Dacian triumph only once the war's beat has come, and Hadrian gives up
// Trajan's provinces beyond the Euphrates only once Trajan's war in the East is over (engine/childhood.ts unseenTriumph,
// engine/curiaGentium.ts cg_euphrates).
import { it, expect } from 'vitest';
import '../src/engine/game';
import type { GameState } from '../src/engine/types';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { unseenTriumph } from '../src/engine/childhood';
import { curiaMonthly } from '../src/engine/curiaGentium';
import { player } from '../src/engine/util';

function game(year: number, month: number): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 4, scenario: 'trajan' } as never);
  s.year = year; s.month = month; s.world.wars = []; s.log = []; s.pending = [];
  delete s.flags.childTriumphSeen;
  return s;
}
/** The reigning Caesar is the man with this `hist` key (made if the start has not brought him on). */
function caesar(s: GameState, key: string): void {
  let p = Object.values(s.people).find((x) => x.hist === key);
  if (!p) {
    const fam = Object.values(s.families).find((f) => !f.isPlayer)!;
    p = makePerson(s, { familyId: fam.id, gender: 'm', birthYear: s.year - 50, nomen: 'Aelius' });
    p.hist = key;
  }
  p.alive = true;
  s.princepsId = p.id;
}
const dacianWar = (s: GameState, chapter: number) =>
  s.world.wars.push({ id: 'w1', name: 'King Decebalus of Dacia', province: 'pannonia', enemyStrength: 72, startedYear: 101, progress: 0, severity: 3, hist: 'dacia', chapter });

it('Trajan\'s first Dacian triumph waits for the winter raid, and never comes after a lost war', () => {
  // the war never broke out in this game: the day keeps its date
  const a = game(102, 11); caesar(a, 'trajan_f');
  a.sflags.hw_dacia = 'missed';
  expect(unseenTriumph(a)?.over).toBe('the Dacians');
  // the war burns and the winter raid is not yet fought: no triumph on the day
  const b = game(102, 11); caesar(b, 'trajan_f');
  b.sflags.hw_dacia = '101'; b.sflags.hwc_dacia_tapae = 'won'; dacianWar(b, 1);
  expect(unseenTriumph(b)).toBeUndefined();
  // fought: the triumph is there
  b.sflags.hwc_dacia_winter_raid = 'won';
  expect(unseenTriumph(b)?.over).toBe('the Dacians');
  // the war ended without it (lost before the raid): no such day
  const c = game(102, 11); caesar(c, 'trajan_f');
  c.sflags.hw_dacia = '101'; c.sflags.hwc_dacia_tapae = 'lost';
  expect(unseenTriumph(c)).toBeUndefined();
  // the second triumph needs Sarmizegetusa won
  const d = game(107, 5); caesar(d, 'trajan_f');
  d.sflags.hw_dacia = '101'; dacianWar(d, 3);
  expect(unseenTriumph(d)).toBeUndefined();
  d.world.wars = []; d.sflags.hwc_dacia_sarmizegetusa = 'won';
  expect(unseenTriumph(d)?.over).toBe('Dacia');
});

it('Hadrian gives up the provinces beyond the Euphrates only once Trajan\'s war in the East is over', () => {
  const s = game(118, 6); caesar(s, 'hadrian');
  player(s).senator = false; // a line, for anyone not in the House
  s.world.wars.push({ id: 'w2', name: 'the Parthians', province: 'syria', enemyStrength: 75, startedYear: 114, progress: 0, severity: 3, hist: 'parthia2', chapter: 2 });
  curiaMonthly(s);
  expect(s.log.map((l) => l.text).join('\n')).not.toMatch(/beyond the Euphrates/);
  expect(s.flags.cgWait_cg_euphrates).toBe(118);
  // the war ends in a later year: the line comes then
  s.world.wars = []; s.year = 119; s.month = 2;
  curiaMonthly(s);
  expect(s.log.map((l) => l.text).join('\n')).toMatch(/beyond the Euphrates/);
  expect(s.flags.cg_euphrates).toBe(119);
  // with no war it keeps its day
  const n = game(118, 6); caesar(n, 'hadrian');
  player(n).senator = false;
  curiaMonthly(n);
  expect(n.log.map((l) => l.text).join('\n')).toMatch(/beyond the Euphrates/);
});
