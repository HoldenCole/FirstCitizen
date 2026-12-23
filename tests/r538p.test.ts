import { EVENTS, resolveEvent } from '../src/engine/events';
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import '../src/engine/game';
import { houseSees, passTime } from '../src/engine/passtime';
import { FOCI } from '../src/engine/focus';

describe('passing the time', () => {
  it('leaves the small things to the household, and only those', () => {
    for (const id of ['nundinae', 'salutatio', 'casus_causa', 'balneae_fur', 'robigalia', 'october_horse', 'tribules', 'honorarium_gift', 'acq_back_client']) { expect(EVENTS[id], id).toBeDefined(); expect(houseSees(id), id).toBeTruthy(); }
    for (const id of ['tiro_t_law' /* the patron's own scene is never swallowed (R545e) */, 'letter', 'tie_letter', 'tiro_pick', 'favour_asked', 'hw_begins', 'balneae_hadrian', 'post_offer', 'youth_love', 'civil_war', 'staff_battle']) expect(houseSees(id), id).toBeUndefined();
  });
  it('goes on past a caller, says so, and stops for what matters', () => {
    let seen = 0, stopped = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed });
      s.pending = []; s.player.focus = FOCI[0].id;
      for (let i = 0; i < 6 && !s.gameOver; i++) {
        // what stopped him is answered, as a player would: a matter left on the table comes back every month
        for (let g = 0; s.pending.length && g < 20; g++) { const pe = s.pending[0], open = EVENTS[pe.eventId].options.findIndex((o) => !o.blocked?.(s, pe.ctx) && !o.hidden?.(s, pe.ctx)); if (open >= 0) resolveEvent(s, open); if (s.pending[0] === pe) s.pending.shift(); }
        s.pending = []; if (s.gameOver) break;
        const r = passTime(s, 12);
        seen += Object.values(r.seen).reduce((a, b) => a + b, 0);
        if (r.stoppedBy) { stopped++; expect(houseSees(r.stoppedBy)).toBeUndefined(); expect(s.pending[0].eventId).toBe(r.stoppedBy); }
        expect(s.pending.some((p) => houseSees(p.eventId))).toBe(false);
      }
    }
    expect(seen).toBeGreaterThan(0); expect(stopped).toBeGreaterThan(0);
  }, 60000);
});
