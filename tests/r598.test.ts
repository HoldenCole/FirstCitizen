import { describe, it, expect } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { stageAsk, stageView } from '../src/engine/stage';
import { stagePlate } from '../src/ui/stageArt';

describe('R598: the first morning fills the window', () => {
  it('has a picture for the hall, with the gift or the empty chair, and one for the room up the stairs', () => {
    for (const [bg, set] of [['patrician', 'toga'], ['nobilis', 'toga'], ['novus', 'toga'], ['plebs', 'garret']] as const) {
      const s = createNewGame({ seed: 5, scenario: 'gracchi', background: bg, praenomen: 'Marcus', nomen: 'Vibius' } as never), pe = s.pending.find((p) => p.eventId === 'intro')!;
      expect(stageAsk(s, pe)).toMatchObject({ kind: 'honour', set });
      const v = stageView(s, pe)!, art = stagePlate(v);
      expect(art).not.toMatch(/undefined|NaN/);
      expect(art).toContain('data-who="mum"');
      if (set === 'garret') expect(art).toContain('data-who="baker"');
      else expect(art.includes('data-who="gift"')).toBe(!!s.sflags.inheritedFoe);
    }
  });
});
