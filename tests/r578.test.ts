// The last page of a house tells the death and the life in sentences, and never prints a hole.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { playerDies } from '../src/engine/family';
import { playerFamilyMembers } from '../src/engine/util';
import { deathTold, lifeTold } from '../src/engine/lastPage';

const CAUSES = ["killed at the Milvian Bridge, in Constantine's line", 'after a long illness', 'suddenly, in his sleep', 'drowned in the Rhône at Arausio', 'by his own hand, in the old Roman way', 'executed for conspiracy', 'in a street fight'];
const end = (seed: number, cause: string, background = 'novus') => {
  const s = createNewGame({ seed, scenario: 'constantine', background, praenomen: 'Marcus', nomen: 'Sestius' } as never);
  for (const p of playerFamilyMembers(s)) if (p.id !== s.playerId && p.gender === 'm') { p.alive = false; p.deathYear = s.year; }
  playerDies(s, cause); return s;
};

describe('the last page', () => {
  it('tells every kind of death, and the life, whoever is left', () => {
    for (const [i, cause] of CAUSES.entries()) for (const bg of ['novus', 'libertus']) {
      const s = end(i + 3, cause, bg);
      expect(s.gameOver?.cause).toBe(cause);
      for (const alone of [false, true]) {
        if (alone) { for (const p of Object.values(s.people)) if (p.id !== s.playerId) p.alive = false; s.player.household = []; s.player.bonds = []; }
        const all = [deathTold(s, cause), ...lifeTold(s)].join('\n');
        expect(all).toContain(cause.split(',')[0]);
        expect(all).not.toMatch(/undefined|NaN|\bnull\b|\$\{| {2}|\.\.|, \./);
        expect(all).not.toMatch(/was was|died killed/);
      }
    }
  });
  it('changes nothing', () => { const s = end(4, CAUSES[0]), a = JSON.stringify(s); deathTold(s, CAUSES[0]); lifeTold(s); expect(JSON.stringify(s)).toBe(a); });
  it('says at the Milvian Bridge that he was in the line, and how old', () => {
    const s = end(4, CAUSES[0]); expect(deathTold(s, CAUSES[0])).toMatch(/was killed at the Milvian Bridge, in Constantine's line, in \w+ AD 312\. He was [a-z-]+\.\n\nHe had been in the line/);
  });
});
