// R853: small words that a buyer stumbled over.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { choiceVoice } from '../src/engine/annalVoice';
import { FORS } from '../src/data/fortuna/index';

describe('the annals tell a choice so that it can be understood years later', () => {
  it('whose heirs, and what the toys were for', () => {
    const labels = Object.values(FORS).flatMap((f) => f.opts.map((o) => o.say));
    expect(labels).toContain('Seek out the dead man\'s heirs.');
    expect(labels).toContain('Give a drum and a puppy for it.');
    expect(choiceVoice('Seek out the dead man\'s heirs.', 'Vibius')).toBe('Vibius sought out the dead man\'s heirs.');
    expect(choiceVoice('Give a drum and a puppy for it.', 'Vibius')).toBe('Vibius gave a drum and a puppy for it.');
  });
});
