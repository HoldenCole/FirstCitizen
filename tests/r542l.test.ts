// Cycle 2, the player's list, the lead's share: months pass without a routine and stop when an office opens; a refused match waits; one mentor a month.
import { expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import '../src/engine/game';
import { ACTIONS } from '../src/engine/actions';
import { proposeMarriage, marriageCandidates, refusedLately } from '../src/engine/family';
import { passBlocked, passTime } from '../src/engine/passtime';
import { isTold } from '../src/ui/store';

const game = (seed = 5) => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', difficulty: 'normal', traits: [], scenario: 'gracchi', startAge: 16, seed } as never); s.pending = []; return s; };

it('passes time with no routine chosen, and stops when a first office opens', () => {
  const s = game(); delete s.player.focus;
  expect(passBlocked(s)).toBeNull();
  let opened: string | undefined;
  for (let i = 0; i < 200 && !opened && !s.gameOver; i++) { opened = passTime(s, 12).opened; s.pending = []; }
  expect(opened).toBeTruthy();
});

it('a house that said no is not asked again for half a year', () => {
  for (let seed = 1; seed < 40; seed++) {
    const s = game(seed), m = marriageCandidates(s, s.playerId).sort((a, b) => a.acceptChance - b.acceptChance)[0];
    if (!m || proposeMarriage(s, s.playerId, m.person.id).ok) continue;
    const rng = s.rng;
    expect(proposeMarriage(s, s.playerId, m.person.id).ok).toBe(false);
    expect(s.rng).toEqual(rng);
    s.month += 6; if (s.month > 11) { s.month -= 12; s.year += 1; }
    expect(refusedLately(s, m.person.id)).toBeNull();
    return;
  }
  throw new Error('no refusal in forty games');
});

it('follows one great man a month', () => {
  const s = game(), a = ACTIONS.find((x) => x.id === 'tirocinium')!;
  const who = (a.arg!.options(s) as { value: string; detail?: string }[]);
  for (const o of who) for (const n of (o.detail ?? '').matchAll(/(\d+)%/g)) expect(Number(n[1])).toBeLessThanOrEqual(95);
  a.run(s, who[0].value);
  expect(a.blocked!(s)).toContain('this month');
});

it('tells words from figures', () => {
  expect(isTold('+5 standing with the Nobles, +2 Dignitas')).toBe(false);
  expect(isTold('"I had one of those," says the tax man, and shuts the box, and goes away down the hill, +2 Popularity')).toBe(true);
});
