// R792: at the end of a war, the war as it was, with what was made of the same places here.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { WARS } from '../src/data/conquest';
import { REALLY } from '../src/data/conquest/really';
import { newConquest } from '../src/engine/conquest/rules';
import { beside, type Told, type WarDeed } from '../src/ui/warStory';
import type { WarId } from '../src/data/conquest/shape';

const deed = (x: Partial<WarDeed>): WarDeed => ({ turn: 5, at: 'capua', kind: 'field', won: true, attack: true, in: [6, 6], lost: [1, 2], ...x });
describe('the war as it was', () => {
  it('is known for every great war, in order, at places that are on its map, in few words', () => { for (const w of WARS) { const id = w.id, r = REALLY[id]!, on = w.places; expect(r, id).toBeDefined(); expect(r.days.length).toBeGreaterThanOrEqual(6); expect(r.days.length).toBeLessThanOrEqual(7); r.days.forEach((d, i) => { if (d.at) expect(on[d.at], `${id} ${d.at}`).toBeDefined(); expect(d.say.split(/\s+/).length, d.say).toBeLessThanOrEqual(13); if (i) expect(d.year).toBeGreaterThanOrEqual(r.days[i - 1].year); }); expect(new Set(r.days.filter((d) => d.at).map((d) => d.at)).size).toBe(r.days.filter((d) => d.at).length); } });
  it('tells beside each place what became of it here', () => {
    const c = newConquest('hannibal', 0, 'easy', 5) as Told, at = (k: string) => beside(c)!.days.find((d) => d.at === k)!;
    expect(at('capua').yours).toBe('Nobody attacked it.'); expect(at('capua').good).toBeUndefined(); expect(at('carthago').yours).toBe('You did not fight there.'); c.towns.capua.owner = 1; c.towns.carthago.owner = 0; expect(at('capua').yours).toBe('Lost, without a battle.'); expect(at('carthago').yours).toBe('Taken without a battle.'); expect(beside(c)!.days.every((d) => (d.at ? !!d.yours : !d.yours))).toBe(true);
    c.told = [deed({ won: false }), deed({ turn: 9, kind: 'siege', taken: true }), deed({ turn: 12, kind: 'siege', attack: false }), deed({ at: 'cannae', won: false }), deed({ at: 'carthago', kind: 'siege', won: false })];
    expect(at('capua').yours).toMatch(/^You stormed it, (spring|summer|autumn|winter) \d{3} BC\.$/); expect(at('capua').good).toBe(true); expect(at('cannae').yours).toMatch(/^You lost, /); expect(at('cannae').good).toBe(false); expect(at('carthago').yours).toMatch(/^You were thrown back, /);
  });
  it('stays away from a war that somebody made, and is put into no save', () => { const c = newConquest('gaul', 0, 'easy', 5), before = JSON.stringify(c); beside(c); expect(JSON.stringify(c)).toBe(before); expect(beside({ ...c, war: 'm-x' as WarId })).toBeUndefined(); });
});
