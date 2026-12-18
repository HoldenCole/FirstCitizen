import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { performAction } from '../src/engine/actions';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { meet } from '../src/engine/acquaintances';
import { favoursMonthly } from '../src/engine/favours';
import { playerDies } from '../src/engine/family';
import { isWard } from '../src/engine/childState';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const game = () => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 11, scenario: 'social' }); s.pending = []; s.player.inRome = true; return s; };
/** The head of the house dies, and his son of `sonAge` takes it over (under sixteen, as a ward). */
function sonInherits(s: GameState, sonAge: number): void {
  const pc = player(s);
  pc.birthYear = s.year - 60;
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - sonAge, nomen: pc.nomen, fatherId: pc.id });
  pc.childrenIds.push(son.id);
  playerDies(s, 'of a fever');
  s.pending = []; s.player.inRome = true;
}

it('a boy heir is asked no favours; a grown heir knows his father\'s friends as his father\'s', () => {
  const boy = game();
  meet(boy, 'client', 'the fuller whose case you won', 3);
  sonInherits(boy, 9);
  expect(isWard(boy)).toBe(true);
  for (let i = 0; i < 2000; i++) { boy.stats.monthsPlayed += 1; favoursMonthly(boy); }
  expect(boy.pending.some((e) => e.eventId === 'favour_asked')).toBe(false);
  const man = game();
  meet(man, 'client', 'the fuller whose case you won', 3);
  sonInherits(man, 30);
  for (let i = 0; i < 2000 && !man.pending.length; i++) { man.stats.monthsPlayed += 1; favoursMonthly(man); }
  expect(man.pending[0]?.eventId).toBe('favour_asked');
  expect(EVENTS.favour_asked.text(man, man.pending[0].ctx)).toContain('the fuller whose case your father won, waits in your atrium');
});

it('a poet who owes you pays in verses, or refuses and owes nothing', () => {
  const s = game();
  const a = meet(s, 'poet', 'whom you paid for an epigram', 4);
  const pop = s.player.popularity;
  performAction(s, 'call_favour', a.id);
  if (a.owed === 2) expect(s.player.popularity).toBeGreaterThan(pop); else expect(a.owed).toBe(0);
});

it('a friend asks something back, and refusing too often turns him', () => {
  const s = game();
  const a = meet(s, 'client', 'whose case you won', 1);
  for (let i = 0; i < 2000 && !s.pending.length; i++) { s.stats.monthsPlayed += 1; favoursMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('favour_asked');
  resolveEvent(s, 1);
  expect(a.after).toMatch(/^turned/);
});
