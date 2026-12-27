// R841: the thirteenth round of repairs: what the next three buyers named.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { annalLine } from '../src/engine/annals';
import { logWithVote, log } from '../src/engine/util';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { vowLine } from '../src/engine/propositumState';
import { readFileSync } from 'node:fs';
import { build, type Recipe } from './fixtures/eventStates';
import { warPlace } from '../src/ui/mapTemper';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';

const life = (seed: number, scenario: string, background = 'nobilis'): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background, seed, scenario } as never);

describe('R841', () => {
  it('Hannibal is not in Italy before he has crossed the Alps', () => {
    const s = life(3, 'hannibal'), w = { name: 'Hannibal of Carthage', province: 'italia' };
    s.year = -218; s.month = 5; expect(warPlace(s, w)).toMatch(/on his way/);
    s.month = 10; expect(warPlace(s, w)).toBe(', in Italia'); s.year = -217; s.month = 0; expect(warPlace(s, w)).toBe(', in Italia');
  });
  it('a sentence of the Annals does not end on a figure that was taken away', () => {
    const t = annalLine({ year: -217, month: 3, kind: 'politics', text: 'To make L. Domitius Calvinus your friend: L. Domitius Calvinus said that he would think of it, his opinion +4.' }, 'Marcus');
    expect(t).toMatch(/would think of it\.$/);
  });
  it('a law is told once, with all that it brought', () => {
    const s = life(3, 'gracchi'), n = s.log.length;
    log(s, 'PASSED: Lex Agraria — Agrarian Law (90 senators for, 51 against).', 'good');
    logWithVote(s, 'Lex Agraria', 'It has your name on it (dignitas +15).', 'good'); logWithVote(s, 'Lex Agraria', 'You have won.', 'good');
    expect(s.log.length).toBe(n + 1); expect(s.log[n].text).toMatch(/51 against\)\. It has your name on it \(dignitas \+15\)\. You have won\.$/);
    logWithVote(s, 'Lex Aqua', 'You have won.', 'good', 'You have won: the Lex Aqua.'); expect(s.log[n + 1].text).toBe('You have won: the Lex Aqua.');
  });
  it('a verdict stands once in the day-book', () => {
    const s = build((JSON.parse(readFileSync('tests/fixtures/allEvents.json', 'utf8')) as Recipe[]).find((r) => r.id === 'trial_verdict')!), n = s.log.length;
    expect(EVENTS.trial_verdict).toBeTruthy(); const out = resolveEvent(s, 0); expect(out.length).toBeGreaterThan(40);
    expect(s.log.slice(n).filter((l) => l.text.includes(out.slice(0, 40))).length).toBe(1);
  });
  it('a wish that has been brought nearer says so', () => {
    const s = life(3, 'gracchi'); s.sflags.vow = 'mask'; expect(vowLine(s)!.state).toBe('You have none of it yet.');
    s.flags.vowSteps = 1; expect(vowLine(s)!.state).not.toMatch(/none of it/);
    expect(ACTIONS.some((a) => a.id === 'feud_dirt')).toBe(true);
  });
  it('what a press order did to men who waited never reads as though the order were wrong', () => {
    const t = readFileSync('src/engine/conquest/tale.ts', 'utf8'); expect(t).not.toMatch(/men who waited, and paid dear/);
  });
});
