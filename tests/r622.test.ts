import { describe, expect, it } from 'vitest';
import { proseText, weightOfResult, yearProse } from '../src/engine/annalsProse';

const Y = ['War: Alpine tribes rose in Gallia Cisalpina.', 'The Tax-Farmers’ Offer: Marcus accepted the share.', 'Marcus finished his studies: The Masters of Rhodes.', 'Victory! The centuries had spoken: Marcus was elected Praetor (placed 2 of 12).', 'Marcus’ prosecution of L. Calpurnius failed.'];
describe('R622: a year as it would be told', () => {
  it('begins with what the year is remembered for, and names him once', () => {
    const y = yearProse(Y, 'M. Tullius', 'Marcus');
    expect(y.lead).toMatch(/elected Praetor/); expect(y.rest).toHaveLength(4);
    expect(y.rest[1]).toEqual({ title: 'The Tax-Farmers’ Offer', text: 'he accepted the share.' });
    expect(y.rest[2].text).toBe('He finished his studies: The Masters of Rhodes.'); expect(y.rest[3].text).toBe('His prosecution of L. Calpurnius failed.');
    expect(proseText(y)).toMatch(/^Marcus was elected.* The Tax-Farmers’ Offer: he accepted the share\. He finished/);
  });
  it('keeps the name where he has not been named yet, and stands an empty year', () => {
    expect(yearProse(['War: The War with Jugurtha began in Africa.', 'Opimia died.', 'A Dog: Marcus fed it.'], 'M. Tullius', 'Marcus')).toEqual({ lead: 'Opimia died.', rest: [{ text: 'The War with Jugurtha began in Africa.' }, { title: 'A Dog', text: 'Marcus fed it.' }] });
    expect(yearProse(['The War: Marcus waited for the news, like everyone else.', 'Defeat. Marcus placed 5 of 7 in the race for the consulship.'], 'M. Tullius', 'Marcus')).toEqual({ lead: 'Marcus stood for the consulship and lost, placed 5 of 7.', rest: [] });
    expect(yearProse([], '', 'He')).toEqual({ lead: '', rest: [] });
  });
  it('weighs a choice by what it moved', () => {
    const e = (text: string) => ({ year: 1, month: 0, kind: 'event' as const, text });
    expect(weightOfResult(e('A: B. — It goes well, −10,000 denarii, +12 Dignitas'))).toBeGreaterThan(weightOfResult(e('A: B. — It goes well, −4 Stress'))); expect(weightOfResult(e('A: B.'))).toBe(0);
  });
});
