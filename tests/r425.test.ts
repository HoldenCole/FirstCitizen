// R425: the Republican House and the peoples beyond Italy, 200–149 BC (engine/patresGentes.ts).
import { it, expect } from 'vitest';
import '../src/engine/game';
import type { GameState, Person } from '../src/engine/types';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { foreignOf } from '../src/engine/foreignState';
import { living } from '../src/engine/arcs';
import { PATRES, SENTENTIAE, patresMonthly } from '../src/engine/patresGentes';
import { player } from '../src/engine/util';

/** A senator of 45 in his seat in Rome, in a game begun in 218 BC, in the given year and month. */
function senator(year: number, month = 0, seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'hannibal' } as never);
  s.year = year; s.month = month; s.pending = []; s.world.wars = []; s.log = [];
  const pc = player(s);
  pc.birthYear = year - 45; pc.senator = true; pc.exiled = false; pc.dignitas = 20;
  s.player.inRome = true; s.player.command = undefined; s.player.post = undefined; s.player.staffPost = undefined;
  return s;
}
/** A famous man brought on for the test (an interlude man the 218 BC start has not met yet). */
function bring(s: GameState, key: string, nomen: string, born: number): Person {
  const fam = Object.values(s.families).find((f) => !f.isPlayer)!;
  const p = makePerson(s, { familyId: fam.id, gender: 'm', birthYear: born, nomen });
  p.hist = key;
  return p;
}
const lines = (s: GameState) => s.log.map((l) => l.text).join('\n');
const pick = (s: GameState, id: string, i: number) => {
  const ev = s.pending.find((p) => p.eventId === id)!;
  return EVENTS[id].options[i].effect(s, ev.ctx);
};

it('the figs come to a senator in his seat in 151 BC, and the house keeps what he said', () => {
  const s = senator(-151, 1);
  const cato = living(s, 'cato_e')!;
  expect(cato).toBeDefined();
  patresMonthly(s);
  expect(s.pending.map((p) => p.eventId)).toContain('pg_carthage');
  expect(EVENTS.pg_carthage.valid!(s, {})).toBe(true);
  expect(EVENTS.pg_carthage.options[0].hint!(s, {})).toMatch(/Cato's opinion of you \+8.*Carthage's regard for you −10/);
  const op = cato.opinion;
  const before = foreignOf(s, 'carthage').you ?? 0;
  pick(s, 'pg_carthage', 0);
  expect(cato.opinion - op).toBe(PATRES.caDelCato);
  expect((foreignOf(s, 'carthage').you ?? 0) - before).toBe(PATRES.caDelRegard);
  expect(s.sflags.pgCarthage).toBe(`d|${s.playerId}`);
  // once only
  s.pending = [];
  patresMonthly(s);
  expect(s.pending).toHaveLength(0);
});

it('a man outside the House hears a line instead; a dead Cato stops the scene and the line', () => {
  const s = senator(-151, 1);
  player(s).senator = false;
  patresMonthly(s);
  expect(s.pending).toHaveLength(0);
  expect(lines(s)).toMatch(/Carthage must be destroyed/);
  const d = senator(-151, 1);
  living(d, 'cato_e')!.alive = false;
  patresMonthly(d);
  expect(d.pending).toHaveLength(0);
  expect(lines(d)).not.toMatch(/Carthage/);
});

it('Galba\'s sons need Galba; the vote echoes when Viriathus rises', () => {
  const s = senator(-149, 4);
  patresMonthly(s);
  expect(s.pending.some((p) => p.eventId === 'pg_galba')).toBe(false); // Galba was never brought on
  const g = senator(-149, 4);
  const galba = bring(g, 'galba_s', 'Sulpicius', -194);
  patresMonthly(g);
  expect(g.pending.map((p) => p.eventId)).toContain('pg_galba');
  const op = galba.opinion;
  pick(g, 'pg_galba', 0);
  expect(galba.opinion - op).toBe(PATRES.gaCondGalba);
  g.year = -147; g.month = 4; g.log = [];
  patresMonthly(g);
  expect(lines(g)).toMatch(/Viriathus.*You spoke for the dead at Galba's trial/s);
});

it('Carthage burns in the speaker\'s words, for him or by name for his heir; Nasica\'s fear only for his side and only once Tiberius is dead', () => {
  const s = senator(-146, 4);
  s.sflags.pgCarthage = `d|${s.playerId}`;
  patresMonthly(s);
  expect(lines(s)).toMatch(/Carthage has fallen.*You stood up after Cato/s);
  // the heir hears the dead man's name
  const h = senator(-146, 4);
  const pc = player(h);
  const father = makePerson(h, { familyId: pc.familyId, gender: 'm', birthYear: -200, nomen: pc.nomen, praenomen: 'Quintus' });
  father.alive = false;
  h.sflags.pgCarthage = `s|${father.id}`;
  patresMonthly(h);
  expect(lines(h)).toMatch(/Q\. Vibius of your house stood with Nasica/);
  // a man of another house said it: nothing
  const o = senator(-146, 4);
  const other = Object.values(o.people).find((p) => p.familyId !== player(o).familyId)!;
  o.sflags.pgCarthage = `d|${other.id}`;
  patresMonthly(o);
  expect(lines(o)).not.toMatch(/Carthage has fallen/);
  // 133 BC: the Nasica side, once Tiberius is dead
  const n = senator(-133, 9);
  n.sflags.pgCarthage = `s|${n.playerId}`;
  const tib = bring(n, 'tiberius', 'Sempronius', -163);
  patresMonthly(n);
  expect(lines(n)).not.toMatch(/Tiberius Gracchus/);
  delete n.flags.pgEchoNasica;
  tib.alive = false;
  patresMonthly(n);
  expect(lines(n)).toMatch(/Nasica's own son/);
  const dd = senator(-133, 9);
  dd.sflags.pgCarthage = `d|${dd.playerId}`;
  bring(dd, 'tiberius', 'Sempronius', -163).alive = false;
  patresMonthly(dd);
  expect(lines(dd)).not.toMatch(/Nasica's own son/);
});

it('every scene comes in its year to a senator while its people and men stand, and every hint with an effect names a number', () => {
  for (const c of SENTENTIAE) {
    const s = senator(c.year, c.month);
    if (c.id === 'pg_galba') bring(s, 'galba_s', 'Sulpicius', -194);
    patresMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toContain(c.id);
    for (const o of EVENTS[c.id].options) {
      const h = o.hint!(s, {});
      expect(h === 'Nothing changes' || /\d/.test(h)).toBe(true);
    }
  }
  // the Empire never hears them
  const e = senator(-200, 2);
  e.era = 'civil_war';
  patresMonthly(e);
  expect(e.pending).toHaveLength(0);
});
