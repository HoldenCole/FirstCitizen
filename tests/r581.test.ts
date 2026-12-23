import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { resolveEvent } from '../src/engine/game';
import { SCENARIOS } from '../src/data/scenarios';
import { TALK } from '../src/engine/togaDay';

describe('the first page of a life (R581)', () => {
  it('is a short scene in every start and birth, with something at stake, and an answer to each vow', () => {
    let foes = 0, chairs = 0;
    for (const sc of SCENARIOS) {
      expect(TALK[sc.id], sc.id).toBeTruthy();
      for (const background of sc.backgrounds) for (const seed of [1, 2, 3]) {
        const make = () => createNewGame({ seed, scenario: sc.id, background, praenomen: 'Marcus', nomen: 'Titinius' } as never);
        const s = make();
        if (s.pending[0].eventId !== 'intro') continue;
        const text = EVENTS.intro.text(s, {});
        expect(text).not.toMatch(/undefined|NaN|\.\./);
        expect(text.split(/\s+/).length, `${sc.id} ${background}`).toBeLessThan(195);
        expect(text).toContain(TALK[sc.id]);
        if (/they have sent a present/.test(text)) foes++; else if (/chair/.test(text)) chairs++;
        for (const i of [0, 1, 2]) { const g = make(); expect(String(resolveEvent(g, i))).toMatch(/[a-z]{3}.*\+/s); }
      }
    }
    expect(foes).toBeGreaterThan(3); expect(chairs).toBeGreaterThan(3);
  });
  it('the levy and the freed man begin with a scene too', () => {
    const seen = new Set<string>();
    for (const sc of SCENARIOS) for (const background of sc.backgrounds) {
      const s = createNewGame({ seed: 4, scenario: sc.id, background, praenomen: 'Marcus', nomen: 'Titinius' } as never), id = s.pending[0].eventId;
      if (id !== 'intro_miles' && id !== 'intro_libertus') continue;
      seen.add(`${id} ${s.player.soldier?.unit ?? ''}`);
      const text = EVENTS[id].text(s, {});
      expect(text).not.toMatch(/undefined|NaN/);
      expect(text.split(/\s+/).length, `${sc.id} ${background}`).toBeLessThan(230);
      expect(text).toContain(id === 'intro_miles' ? 'What did you come for?' : TALK[sc.id]);
    }
    expect(seen.size).toBeGreaterThanOrEqual(4);
  });
});
