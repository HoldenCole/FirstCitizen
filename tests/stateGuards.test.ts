import { it, expect } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';

// A scene waits in the queue while the world moves on: a candidacy lapses, a command ends, a trial is settled.
// An event whose options or text insist on such a thing (`candidacy!`) must say so in `valid`, or it crashes.
it('events that insist on a candidacy, command, trial or campaign check for it in valid', () => {
  const bad: string[] = [];
  for (const ev of Object.values(EVENTS)) {
    const src = ev.options.map((o) => String(o.effect) + String(o.hint ?? '')).join('\n') + String(ev.text);
    for (const k of ['candidacy!', 'command!', 'trial!', 'campaign!']) if (src.includes(k) && !ev.valid) bad.push(`${ev.id}: ${k}`);
  }
  expect(bad).toEqual([]);
});
