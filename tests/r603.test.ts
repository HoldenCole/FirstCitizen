// R603: a guest-friend who asks you to come is a journey, not a sentence.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { endMonth, resolveEvent } from '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { foreignOf } from '../src/engine/foreignState';
import type { GameState } from '../src/engine/types';
import '../src/engine/turn';

const opt = (l: string) => EVENTS.tie_reply.options.find((o) => o.label === l)!;
const ctx = { ans: 1, gift: 0, pid: 'numidia', name: 'Hiempsal', kind: 'old', set: 'invite', ask: 'old_invite', o: 0 };
function young(): GameState {
  const s = createNewGame({ seed: 603, scenario: 'gracchi', background: 'nobilis', praenomen: 'Marcus', nomen: 'Vibius' });
  s.month = 4; s.pending = []; s.player.money = 3000; s.player.inRome = true;
  foreignOf(s, 'numidia').friend = 'Hiempsal';
  return s;
}

describe('R603: go to him for a season', () => {
  it('takes you out of Rome for months, with an evening at his table, and brings you home', () => {
    const s = young(), money = s.player.money;
    expect(opt('Go to him for a season.').blocked!(s, ctx)).toBeNull();
    expect(String(typeof opt('Go to him for a season.').hint === 'function' ? (opt('Go to him for a season.').hint as (s: GameState, c: object) => string)(s, ctx) : '')).toMatch(/away \d+ months/);
    const said = opt('Go to him for a season.').effect(s, ctx);
    expect(said).toMatch(/You set out to stay with your guest-friend Hiempsal/);
    expect(s.player.inRome).toBe(false);
    expect(s.player.money).toBe(money - 400);
    const seen: string[] = [];
    for (let i = 0; i < 14 && !s.player.inRome; i++) {
      for (let k = 0; k < 20 && s.pending.length; k++) { seen.push(s.pending[0].eventId); resolveEvent(s, 0); }
      endMonth(s);
    }
    expect(s.player.inRome).toBe(true);
    expect(seen.filter((x) => /^(foreign|abroad|visit|court)/.test(x)).length, seen.join(' ')).toBeGreaterThanOrEqual(2);
  });
  it('lets a promise stand: later the journey costs only the fare, and he is glad', () => {
    const s = young();
    opt('Promise to come when your duties allow.').effect(s, ctx);
    const a = ACTIONS.find((x) => x.id === 'abroad_season')!;
    const to = a.arg!.options(s).find((o) => o.value === 'court:numidia')!;
    expect(to.label).toMatch(/400 denarii/);
    const was = foreignOf(s, 'numidia').you ?? 0;
    expect(a.run(s, 'court:numidia')).toMatch(/kept your promise/);
    expect(foreignOf(s, 'numidia').you).toBe(was + 4);
    expect(s.sflags.cometo).toBeUndefined();
  });
});
