import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import '../src/engine/game';
import { build } from './fixtures/eventStates';
import { deedOf, digest, stageEnd, stageView } from '../src/engine/stage';
import { fearedWord } from '../src/engine/tally';
import { createNewGame } from '../src/engine/newgame';
import { stagePlate } from '../src/ui/stageArt';
import { withMe } from '../src/ui/stageMe';

const recipes = JSON.parse(readFileSync('tests/fixtures/allEvents.json', 'utf8')) as { id: string }[];
const at = (id: string) => { const s = build(recipes.find((r) => r.id === id) as never); return { s, pe: s.pending.find((p) => p.eventId === id)! }; };

describe('R616: the picture answers the choice', () => {
  it('reads the deed and the bearing from the words of the answer', () => {
    expect(deedOf('funeral', 'Mount the Rostra and praise the man you fought.')).toEqual({ did: 'rostra', pose: 'up' });
    expect(deedOf('funeral', 'Stay away.').did).toBe('away');
    expect(deedOf('triumph', 'Spare him: send him to live at Alba.').did).toBe('spared');
    expect(deedOf('honour', 'Say nothing, and bow.').pose).toBe('fold');
    expect(deedOf('honour', 'Bury him, before you do anything else.')).toEqual({});
  });
  it('puts him on the Rostra when he goes up, and out of the picture when he stays away', () => {
    const { s, pe } = at('rival_funeral'), v = withMe(s, stageView(s, pe)!);
    const up = stageEnd(s, v, pe, digest(s), 'Mount the Rostra and praise the man you fought.').view, off = stageEnd(s, v, pe, digest(s), 'Stay away.').view;
    expect(up.us[0].role).toBe('on the Rostra');
    if (v.look.set === 'forum') expect(stagePlate(up)).toContain('me-orator');
    expect(stagePlate(v)).toContain('me-guest'); expect(stagePlate(off)).not.toContain('me-guest');
  });
  it('shows the breach at the Great Tower', () => {
    const { s, pe } = at('hg_hier_tower'), v = stageView(s, pe)!;
    expect(v.look.did).toBe('breach');
    expect(stagePlate(v)).not.toBe(stagePlate({ ...v, look: { ...v.look, did: undefined } }));
  });
  it('says where the rival came whom you feared, when another man is nearest you', () => {
    const s = createNewGame({ seed: 5, scenario: 'gracchi', background: 'nobilis', praenomen: 'Marcus', nomen: 'Tullius' } as never);
    const [a, b] = Object.values(s.people).filter((p) => p.alive && p.id !== s.playerId).slice(0, 2);
    s.player.lastElection = { office: 'praetor', year: s.year, month: 6, seats: 1, feared: b.id, rows: [a.id, s.playerId, b.id].map((id, i) => ({ id, score: 30 - i })) };
    const t = { unit: 'centuries', need: 97, beats: [], end: 'near', rival: a.id } as never;
    expect(fearedWord(s, t)).toMatch(/is further back\.$/);
    s.player.lastElection.feared = a.id; expect(fearedWord(s, t)).toBeUndefined();
  });
});
