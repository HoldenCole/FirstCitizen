import { describe, it, expect } from 'vitest';
import { reportTone } from '../src/engine/turn';

describe('the month report colours each line by what it says', () => {
  it('a windfall is good news', () => {
    expect(reportTone('A grateful client remembers you in his will: +4,000 denarii.')).toBe('good');
    expect(reportTone('Calling: you rise to master of the guild.')).toBe('good');
    expect(reportTone('Your household: splendid. Your dinners are the talk of Rome. Dignitas +4, popularity +2.')).toBe('good');
  });
  it('a loss is bad news', () => {
    expect(reportTone('A borrower cannot repay your bank: −2,000 denarii.')).toBe('bad');
    expect(reportTone('You are in debt (5,000 denarii). Moneylenders charge 1% a month (50 this month), and men whisper about your credit.')).toBe('bad');
    expect(reportTone('Disaster strikes your farm: fire. Condition now 40%.')).toBe('bad');
  });
  it('the market is just news', () => {
    expect(reportTone('Market: there is corn enough and more. Grain will be cheap for a year.')).toBe('info');
  });
});
