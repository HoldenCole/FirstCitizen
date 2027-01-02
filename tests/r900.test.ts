// R900: what three buyers found on 2 January. The girl whom a freedman says is his own was on no page, and could not be bought
// until a scene that came after a year, or never.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ACTIONS, actionBlocked, actionShown } from '../src/engine/actions';
import { enslaved, libertusRung, stillSlave } from '../src/engine/libertus';
import { honosMonthly } from '../src/engine/honos';
import { honosOf, keepHonos } from '../src/engine/honosState';
import { CERTAMINA } from '../src/data/certamina';
import ring from '../src/engine/ring.ts?raw';
import { isGain } from '../src/ui/marks';
import type { GameState } from '../src/engine/types';

const buy = ACTIONS.find((a) => a.id === 'lib_redime')!;
function freed(seed: number): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Lucilius', background: 'libertus', scenario: 'nero', seed, startAge: 30 } as never);
  const o = EVENTS[s.pending[0].eventId].options.findIndex((x) => x.label === 'Your little girl.');
  expect(o).toBeGreaterThan(-1); resolveEvent(s, o); s.pending = [];
  return s;
}
function answer(s: GameState): void {
  for (let n = 0; s.pending.length && n < 30; n++) {
    const e = s.pending[0], i = EVENTS[e.eventId].options.findIndex((o) => !o.hidden?.(s, e.ctx) && !o.blocked?.(s, e.ctx)); resolveEvent(s, Math.max(0, i));
  }
}
describe('the one he said was his own', () => {
  it('is named, priced and for sale in the first month, and is free when he pays', () => {
    const s = freed(3), k = enslaved(s)!;
    expect(k.price).toBeGreaterThan(0); expect(libertusRung(s)).toContain(k.name);
    expect(actionShown(s, buy)).toBe(true); s.player.money = k.price - 1; expect(actionBlocked(s, buy)).toBeTruthy();
    s.player.money = k.price + 10; expect(actionBlocked(s, buy)).toBeFalsy(); buy.run!(s, undefined as never);
    expect(stillSlave(s)).toBe(false); expect(enslaved(s)).toBeUndefined(); expect(s.player.money).toBe(10);
  });
  it('and his patron names her price within the first year', () => {
    let came = 0;
    for (let seed = 1; seed <= 6; seed++) { const s = freed(seed); for (let m = 0; m < 10 && !s.gameOver; m++) { endMonth(s); answer(s); } if (s.flags.lib_pretium !== undefined) came++; }
    expect(came).toBe(6);
  });
});
describe('a suit at Rome', () => {
  it('drops when the man sued is in exile', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', scenario: 'catiline', seed: 5 } as never); s.pending = [];
    const foe = Object.values(s.people).find((p) => p.alive && p.senator && p.id !== s.playerId && p.familyId !== s.playerFamilyId)!;
    keepHonos(s, { kind: 'tribunus', who: s.playerId, bill: '', want: [], friend: '', cases: 0, end: '', mark: '', foe: foe.id, phase: 'court', side: [], held: [], marks: [], tried: [], left: 1, last: '', step: 3, due: 0, day: 0, con: 0, pro: 0, power: 10 } as never);
    s.player.trial = { id: 'honos', charge: 'civil', prosecutorId: foe.id, defendantId: s.playerId, month: s.month, year: s.year, playerRole: 'defendant', strength: 50, prepared: 0 } as never;
    s.people[s.playerId].exiled = true; s.player.inRome = false; honosMonthly(s);
    expect(s.player.trial).toBeUndefined(); expect(honosOf(s)?.phase).toBe('over');
  });
});
describe('numbers that were said wrong', () => {
  it('a contest to ruin a man is as long as it is said to be', () => { expect(CERTAMINA.ruin.months).toBe(7); expect(ring).toContain('A contest of seven months'); });
  it('less stress is good news, and a friend who likes you more is too', () => { expect(isGain('stress', false)).toBe(true); expect(isGain('Sorex', true)).toBe(true); });
});
