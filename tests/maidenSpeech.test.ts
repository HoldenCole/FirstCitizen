import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { maidenSpeechMonthly } from '../src/engine/maidenSpeech';

it('a new senator is called on once; Cato\'s line only in his years', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Porcius', background: 'nobilis', seed: 240, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.people[s.playerId].senator = true;
  for (let k = 0; k < 500 && !s.pending.length; k++) maidenSpeechMonthly(s);
  expect(s.pending[0]?.eventId).toBe('maiden_speech');
  s.pending = []; maidenSpeechMonthly(s); expect(s.pending.length).toBe(0);
  expect(EVENTS.maiden_speech.options[2].blocked!(s, {})).toBeTruthy();
  s.year = -152; expect(EVENTS.maiden_speech.options[2].blocked!(s, {})).toBeNull();
});
