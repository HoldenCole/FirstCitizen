import { describe, it, expect } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { resolveEvent } from '../src/engine/game';
import { captivitasMonthly, takeCaptive } from '../src/engine/captivitas';
import { LIFE, LIFE_SCENES } from '../src/data/captivi';
import type { GameState } from '../src/engine/types';

const game = (): GameState => { const s = createNewGame({ seed: 5, scenario: 'hannibal', background: 'nobilis', praenomen: 'Marcus', nomen: 'Vibius' } as never); s.pending = []; return s; };
const step = (s: GameState) => { s.month++; if (s.month > 11) { s.month = 0; s.year++; } s.stats.monthsPlayed++; };
describe('R593: the man at the other end of the chain', () => {
  it('two years in the camp are a story in order, and he comes to the door', () => {
    const s = game(); s.world.wars.push({ id: 'w', hist: 'hannibal', name: 'x' } as never);
    takeCaptive(s, 'hannibal', 'ranks', 'trebia');
    const seen: string[] = [];
    for (let m = 0; m < 24 && s.sflags.capt; m++) {
      step(s); s.people[s.playerId].health = 100; captivitasMonthly(s);
      for (const e of [...s.pending]) if (e.eventId === 'capt_life') {
        const k = String(e.ctx.k); seen.push(k); expect(EVENTS.capt_life.text(s, e.ctx)).not.toMatch(/undefined/);
        s.pending = [e]; resolveEvent(s, k === 'wall' ? 1 : k === 'gate' ? 1 : 0);
      }
      s.pending = [];
    }
    expect(seen).toEqual([...LIFE]);
    expect(s.sflags.captDid).toMatch(/chain:step colt:word .*wall:him/);
    s.pending = [{ eventId: 'capt_home', ctx: { how: 'peace' } }]; resolveEvent(s, 0);
    expect(s.sflags.capt).toBeUndefined(); s.player.inRome = true; s.pending = [];
    s.stats.monthsPlayed += 8; captivitasMonthly(s);
    expect(s.pending[0]?.eventId).toBe('capt_door');
    expect(EVENTS.capt_door.text(s, {})).toMatch(/This is Senator/);
    resolveEvent(s, 0); expect(s.sflags.captDid).toBeUndefined();
  });
  it('the boy at the gate remembers what he was taught', () => {
    const h = { name: 'M', who: 'the Goths', staff: false, pansa: 'step', wall: 'stay', sick: 'gave', wife: '', steward: 'Eros', escape: 0.4 };
    expect(LIFE_SCENES.gate({ ...h, colt: 'word' }).opts[0].p).toBe(0.75);
    expect(LIFE_SCENES.gate({ ...h, colt: 'wrong' }).text).toMatch(/kept it perfectly/);
    expect(LIFE_SCENES.gate({ ...h, colt: 'none' }).opts).toHaveLength(2);
  });
  it('through the gate he is home', () => {
    for (let i = 0; i < 30; i++) {
      const s = game(); s.rng = i * 991 + 3; takeCaptive(s, 'hannibal', 'ranks', 'trebia'); s.sflags.captDid = 'chain:step colt:word';
      s.pending = [{ eventId: 'capt_life', ctx: { k: 'gate' } }]; const out = resolveEvent(s, 0);
      if (!s.sflags.capt) { expect(out).toMatch(/law of return/); expect(s.player.inRome).toBe(true); return; }
    }
    throw new Error('never through');
  });
});
