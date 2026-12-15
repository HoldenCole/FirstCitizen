import { it, expect } from 'vitest';
import { tidy } from '../src/engine/effects';
it('tidy cleans the seams left by empty parts of a result', () => {
  const cases: [string, string][] = [
    ['Fresh air and simple food. , Health can rise no higher.', 'Fresh air and simple food. Health can rise no higher.'],
    ['Dormice in honey. +4 Influence, .The Claudii', 'Dormice in honey. +4 Influence.The Claudii'],
    ['You run with the boys until dark. .', 'You run with the boys until dark.'],
    ['Hail "Imperator!" .', 'Hail "Imperator!".'],
    ['A , B', 'A, B'],
    ['Wait… what', 'Wait… what'],
    ['Line one.\n\nLine two', 'Line one.\n\nLine two'],
    ['−300 denarii, +4 Clients', '−300 denarii, +4 Clients'],
    ['Done!.', 'Done!'],
  ];
  for (const [a, b] of cases) expect(tidy(a)).toBe(b);
});
