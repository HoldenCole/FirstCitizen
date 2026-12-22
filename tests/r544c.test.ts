// Cycle 3: a man home from a journey is in Rome though he holds a post there; the forecast counts the new men who fill a vote.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/game';
import { projectRace, runElection, winChance } from '../src/engine/elections';
import { envoyReady } from '../src/engine/abroad';
import { postedAway } from '../src/engine/exsiliumState';
import type { GameState } from '../src/engine/types';

const game = (scenario: string, seed = 1): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario } as never);
const months = (s: GameState, n: number) => { for (let m = 0; m < n && !s.gameOver; m++) { s.pending = []; s.people[s.playerId].health = 95; endMonth(s); } };

describe('home from a journey', () => {
  it('a curator of the waters who was abroad on an embassy is back in Rome when it ends', () => {
    const s = game('trajan');
    const now = s.stats.monthsPlayed;
    s.sflags.abroadMission = 'parthia'; s.flags.abroadFrom = now - 4; s.flags.abroadAudienceAt = now - 3; s.flags.abroadReturnAt = now + 1; s.flags.abroadDone = 1;
    s.player.inRome = false;
    s.player.post = { id: 'curator_aquarum', since: 0, until: 999999, merit: 50 };
    expect(postedAway(s)).toBe(false);
    months(s, 3);
    expect(s.sflags.abroadMission).toBeUndefined();
    expect(s.player.inRome).toBe(true);
  });
  it('a post in a province still keeps him there, and a consul-elect is not sent abroad', () => {
    const s = game('trajan');
    s.player.post = { id: 'procurator', since: 0, until: 999999, merit: 50, province: 'asia' };
    expect(postedAway(s)).toBe(true);
    delete s.player.post;
    const pc = s.people[s.playerId];
    pc.senator = true; pc.birthYear = s.year - 45; pc.currentOffice = undefined; s.player.inRome = true; delete s.player.candidacy;
    s.electedNext = {};
    expect(envoyReady(s)).toBe(true);
    s.electedNext = { consul: [s.playerId] };
    expect(envoyReady(s)).toBe(false);
  });
});

describe('the forecast', () => {
  it('counts as many rivals as the vote will have, and calls nothing certain that is lost', () => {
    for (const [sc, seed] of [['trajan', 1], ['constantine', 2], ['decius', 3], ['nero', 1]] as const) {
      const s = game(sc, seed);
      months(s, 60);
      if (s.gameOver) continue;
      for (const office of ['quaestor', 'military_tribune']) {
        const g = structuredClone(s);
        const real = runElection(g, office, g.year, true).ranking.length;
        expect(Math.abs(projectRace(s, office).length - real), `${sc} ${office}`).toBeLessThanOrEqual(1);
        const base = winChance(s, office);
        let won = 0; const n = 40;
        for (let k = 0; k < n; k++) { const q = structuredClone(s); q.rng = (q.rng + k * 7919) >>> 0; if (runElection(q, office, q.year, true).winners.includes(q.playerId)) won++; }
        expect(Math.abs(base - won / n), `${sc} ${office}: said ${base}, won ${won} of ${n}`).toBeLessThan(0.35);
        if (base === 1) expect(won).toBe(n);
      }
    }
  }, 300_000);
});
