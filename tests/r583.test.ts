import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { divisionSeen, divisionTally } from '../src/engine/discessio';
import { EVENTS } from '../src/engine/events';
import { resolveMotion } from '../src/engine/senate';
import { player } from '../src/engine/util';
import { stageView } from '../src/engine/stage';
import type { GameState, Motion } from '../src/engine/types';

const game = (): GameState => createNewGame({ seed: 4, scenario: 'gracchi', background: 'nobilis', praenomen: 'Marcus', nomen: 'Titinius' });
const motion = (s: GameState, over: Partial<Motion> = {}): Motion => ({ id: 'm1', kind: 'decree', title: 'A Road to the North', proposerId: s.playerId, support: { optimates: 0.6, moderates: 0.6, populares: 0.6 }, route: 'senate', debateRound: 1, playerSpoke: true, playerLobbied: 0, ...over });

describe('R583: the House divides', () => {
  it('tells the vote as it was, bench after bench', () => {
    for (const [mine, his] of [[160, 120], [120, 160], [141, 140], [20, 260], [299, 1], [60, 59]]) for (const w of [0, 1, 2]) {
      const t = divisionTally('discessio', { mine, his, w, end: mine > his ? 'won' : 'lost' })!;
      expect(t.beats.reduce((a, b) => a + b.yours, 0)).toBe(mine);
      expect(t.beats.reduce((a, b) => a + b.his, 0)).toBe(his);
      for (const b of t.beats) { expect(b.yours).toBeGreaterThanOrEqual(0); expect(b.his).toBeGreaterThanOrEqual(0); expect(b.n).toBe(b.yours + b.his); }
    }
    expect(divisionTally('election_won', {})).toBeUndefined();
  });
  it('is seen for his own motion, once in a while for another man’s, and never for one he sat out', () => {
    const s = game(), other = Object.values(s.people).find((p) => p.alive && p.senator && p.id !== s.playerId)!;
    const seen = (m: Motion, vote: 'for' | 'against' | 'abstain', yes = 150, no = 100) => { s.pending = []; divisionSeen(s, m, vote, yes, no, yes > no); return s.pending.map((e) => e.eventId); };
    s.stats.monthsPlayed = 50;
    expect(seen(motion(s), 'abstain')).toEqual([]);
    expect(seen(motion(s, { route: 'tribal' }), 'for')).toEqual([]);
    expect(seen(motion(s), 'for')).toEqual(['discessio']);
    s.stats.monthsPlayed += 3;
    expect(seen(motion(s, { proposerId: other.id }), 'against')).toEqual([]);
    s.stats.monthsPlayed += 14;
    expect(seen(motion(s, { proposerId: other.id, playerSpoke: false }), 'against')).toEqual([]);
    expect(seen(motion(s, { proposerId: other.id }), 'against')).toEqual(['discessio']);
    expect(s.pending[0].ctx).toMatchObject({ mine: 100, his: 150, end: 'lost', oid: other.id });
    const v = stageView(s, s.pending[0])!;
    expect(v.look.set).toBe('curia'); expect(v.them.map((x) => x.id)).toEqual([other.id]);
    for (const o of EVENTS.discessio.options) if (!o.hidden?.(s, s.pending[0].ctx)) expect(o.effect(s, s.pending[0].ctx)).toMatch(/[+−]\d/);
  });
  it('agrees with the day-book', () => {
    const s = game(); player(s).senator = true; s.pending = []; 
    s.senate.motion = motion(s, { decreeId: 'colony' });
    const ok = resolveMotion(s, 'for'), c = s.pending.find((e) => e.eventId === 'discessio')!.ctx, [yes, no] = s.senate.history[0].votes;
    expect([c.mine, c.his]).toEqual([yes, no]); expect(String(c.end).startsWith('won')).toBe(ok);
  });
});
