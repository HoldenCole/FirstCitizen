import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { absMonth } from '../src/engine/courts';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { SILENCES, ubiMonthly } from '../src/engine/ubiEras';
import { sceneOf } from '../src/ui/places';

const WHERE: Record<string, string> = { veto: 'gracchi', capitol: 'gracchi', laeca: 'catiline', galba: 'nero', table: 'nero', sulpicius: 'social', cheer: 'catiline' };
const WHEN: Record<string, [number, number]> = { veto: [-133, 9], capitol: [-133, 10], laeca: [-63, 11], galba: [69, 2], table: [70, 9], sulpicius: [-88, 6], cheer: [-44, 5] };

describe('R620: somebody asks the man who kept his head down', () => {
  for (const [k, x] of Object.entries(SILENCES)) it(`${x.ev}: ${x.title}`, () => {
    const s = createNewGame({ seed: 5, scenario: WHERE[k], background: 'nobilis', praenomen: 'Marcus', nomen: 'Tullius' } as never);
    s.pending = []; [s.year, s.month] = WHEN[k]; s.people[s.playerId].birthYear = s.year - 35; s.player.inRome = true; delete s.player.soldier; s.player.money = 50_000;
    const o = EVENTS[x.ev].options[x.at]; expect(o.hint!(s, {})).not.toMatch(/^No change(?! today)/); o.effect(s, {});
    ubiMonthly(s); expect(s.pending.length).toBe(0); // not on the same day
    s.flags.ubiAt = absMonth(s); ubiMonthly(s); expect(s.pending[0]?.eventId).toBe(`ubi_${k}`);
    const e = EVENTS[`ubi_${k}`], text = e.text(s, {}); expect(e.valid!(s, {})).toBe(true); expect(text).not.toMatch(/undefined|NaN/); expect(sceneOf(s, { id: e.id, title: x.title, text } as never)).toBeTruthy();
    expect(e.options.filter((q) => !q.hidden?.(s, {})).length).toBe(3);
    resolveEvent(s, 0); ubiMonthly(s); expect(s.pending.length).toBe(0); expect(s.sflags.ubiKey).toBeUndefined();
  });
  it('is let go when he cannot be found for a year', () => {
    const s = createNewGame({ seed: 5, scenario: 'gracchi', background: 'nobilis', praenomen: 'Marcus', nomen: 'Tullius' } as never);
    s.sflags.ubiKey = 'veto'; s.flags.ubiAt = absMonth(s) - 13; ubiMonthly(s); expect(s.sflags.ubiKey).toBeUndefined();
  });
});
