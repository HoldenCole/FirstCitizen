import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import '../src/engine/game';
import { HINGE_STAGED } from '../src/engine/hingeStage';
import * as stage from '../src/engine/stage';

describe('the hinge days on the stage', () => {
  it('every one named is a scene of the game, and says where it stands', () => {
    for (const id of HINGE_STAGED) { expect(EVENTS[id], id).toBeDefined(); expect(EVENTS[id].stage, id).toBeDefined(); }
  });
  it('is drawn from the state without changing it', () => {
    const f = Object.entries(stage).find(([k]) => /^stageOf$|^stageView$|^stageFor$/.test(k))?.[1] as ((s: unknown, e: unknown) => unknown) | undefined;
    expect(f, Object.keys(stage).join(' ')).toBeDefined();
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 9 }), was = JSON.stringify(s);
    for (const id of HINGE_STAGED) expect(f!(s, { eventId: id, ctx: {} }), id).toBeTruthy();
    expect(JSON.stringify(s)).toBe(was);
  });
});
