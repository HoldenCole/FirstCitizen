import { describe, expect, it } from 'vitest';
import { curl } from '../src/ui/quotes';

describe('a printer\'s quotation marks', () => {
  it('open before a word and close after one', () => {
    expect(curl('"Well?" he says. "Don\'t."')).toBe('“Well?” he says. “Don’t.”');
    expect(curl('the soldiers\' pay ("late again")')).toBe('the soldiers’ pay (“late again”)');
    expect(curl('He said: "They cry \'Io!\' in the street."')).toBe('He said: “They cry ‘Io!’ in the street.”');
  });
  it('knows a quotation cut in two by a word with a gloss', () => {
    expect([curl('"I had the '), curl(' in," he says')]).toEqual(['“I had the ', ' in,” he says']);
    expect(curl('" he says')).toBe('” he says');
  });
  it('leaves other text alone', () => { const t = 'Dignitas +3, 12% of 4,000'; expect(curl(t)).toBe(t); });
});
