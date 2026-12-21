import { it, expect } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent, EVENTS } from '../src/engine/events';
import { eligibility } from '../src/engine/elections';
// AD 251: Decius asks the Senate for a censor (an event for a senator, news for everyone else), and censors are not elected under the emperors.
it('decius censor', () => {
  for (const senator of [true, false]) {
    let checked = false;
    // a seed where Decius lives into 251 (he can die of chance before it, and the random stream shifts as content grows)
    for (let seed = 3; seed < 15; seed++) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'patrician', seed, scenario: 'decius' });
    let got = '';
    for (let m = 0; m < 24 && !got; m++) {
      s.people[s.playerId].senator = senator;
      for (let k = 0; k < 15 && s.pending.length; k++) { const id = s.pending[0].eventId; if (id === 'decius_censor') { got = EVENTS[id].text(s, s.pending[0].ctx).slice(0, 60) + ' => ' + resolveEvent(s, 0); break; } const pe = s.pending[0]; const open = EVENTS[id].options.findIndex((o) => !o.blocked?.(s, pe.ctx)); resolveEvent(s, Math.max(0, open)); if (s.pending[0] === pe) s.pending.shift(); }
      endMonth(s);
    }
    const logged = s.log.find((l) => l.text.includes('choose a censor'))?.text ?? '';
    if (!s.flags.deciusCensor || s.gameOver) continue;
    expect(senator ? got : logged).toBeTruthy();
    expect(eligibility(s, s.people[s.playerId], 'censor').reasons.join(' ')).toContain('emperors now take the censorship');
    checked = true;
    break;
    }
    expect(checked).toBe(true);
  }
});
