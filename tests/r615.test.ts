// R615: the picture beside an event is made from the scene's own words, and the plain numbers of a choice.
import { describe, expect, it } from 'vitest';
import { castWords } from '../src/ui/castWords';
import { person, object, type Stagehand } from '../src/ui/troupe';
import { tallPlate } from '../src/ui/placeTall';
import { PLACES, type PlaceView } from '../src/ui/placeArt';
import { isGain } from '../src/ui/marks';
import { readChoice } from '../src/ui/facts';

const V: PlaceView = { place: 'atrium', land: 'italy', season: 'spring', night: false, home: 1, border: true, year: -60 };
describe('who the words put in the picture', () => {
  it('finds the people and the thing of a scene', () => {
    expect(castWords('Thugs in the Street', 'Five men with cudgels step out of a doorway.')).toEqual({ who: ['gang'] });
    expect(castWords('Ferox Is Dying', 'Ferox is 14 years old, grey in the muzzle. He thumps his tail when he hears your step.')).toEqual({ who: [], thing: 'dog' });
    expect(castWords('The Woman by the Tombs', 'An old woman who sells charms sends word through your cook.').who).toEqual(['crone', 'hand']);
    expect(castWords('The Masks', 'Phaedrus has them down on the long table, and he goes over each one with a feather.').who).toEqual(['man']);
  });
  it('leaves out who is only spoken of', () => {
    expect(castWords('A Letter', '"My wife is ill," says the baker.').who).toEqual(['hand']);
    expect(castWords('A Visit', "Your wife's brother is at the door.").who).toEqual(['man']);
  });
});
describe('the drawing', () => {
  const h: Stagehand = { set: (d) => d, at: () => 2, look: () => '', bearded: false, soldiers: [{ helm: 'monte', shield: 'scutum' }], christian: false };
  it('has every kind of person and thing', () => {
    for (const k of ['woman', 'girl', 'crone', 'old', 'man', 'senator', 'greek', 'boy', 'hand', 'soldier', 'officer', 'priest', 'gang', 'foreigner', 'beggar'] as const) expect(person(h, k, [200, 880, true]).length, k).toBeGreaterThan(200);
    for (const k of ['dog', 'horse', 'mule', 'ox', 'letter', 'basket', 'jar', 'chest', 'cart', 'bier', 'baby', 'sack', 'bird', 'sword', 'fire', 'scroll'] as const) expect(object(h, k, [200, 880, false]).length, k).toBeGreaterThan(100);
  });
  it('fits every place, with company, with nobody, and cut low for a phone', () => {
    for (const place of PLACES) for (const c of [{ troupe: { who: ['woman', 'soldier'] as never, thing: 'dog' as const } }, { empty: true }, { troupe: { who: ['gang'] as never }, low: true, self: 'boy' as const }]) {
      const svg = tallPlate({ ...V, place }, c); expect(svg, place).not.toMatch(/NaN|undefined|null|\u0000/); expect((svg.match(/<g\b/g) ?? []).length, place).toBe((svg.match(/<\/g>/g) ?? []).length);
    }
    expect(tallPlate(V)).not.toBe(tallPlate(V, { empty: true })); expect(tallPlate(V)).not.toContain('\u0000');
  });
});
it('reads her chance as yours, and a battle as two ways', () => {
  expect(isGain('her chance +18%', true)).toBe(true);
  const p = readChoice('95% victory, before the crisis of the day; dignitas +20, the war +16–32; otherwise defeat; dignitas −8, the war −15–35', 'words'); expect(p.some((x) => 'fork' in x)).toBe(true);
});
