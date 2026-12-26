// The last fixes of cycle 3: who takes over a dead governor's army, how a death is worded, and two figures on one line.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { diesHow, HEAD_DIES } from '../src/engine/util';
import { botMonth } from '../src/sim/bots';
import { readResult } from '../src/ui/facts';
import { sceneOf } from '../src/ui/places';
import type { GameState } from '../src/engine/types';

const game = (background: string, seed: number, scenario: string): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario } as never);

describe('cycle 3, the last fixes', () => {
  it('the consul Perperna, and not Scipio Aemilianus, has Asia after Crassus Mucianus', () => {
    const s = game('nobilis', 1, 'gracchi');
    while (!s.gameOver && s.year < -129) botMonth(s, 'careerist' as never);
    const over = s.log.filter((l) => l.year === -130 && / takes over Asia/.test(l.text)).map((l) => l.text);
    for (const t of over) expect(t).toMatch(/M\. Perperna takes over Asia/);
    expect(s.log.some((l) => /Scipio Aemilianus takes over/.test(l.text))).toBe(false);
  }, 120_000);
  it('a man is killed; he does not die killed; and the annals can read both', () => {
    expect(diesHow('killed at Cannae')).toBe('is killed at Cannae');
    expect(diesHow('executed for conspiracy', true)).toBe('was executed for conspiracy');
    expect(diesHow('in his bed')).toBe('dies in his bed');
    expect('Gaius Vibius is killed at Cannae, beside the consul Paullus, aged 30.'.match(HEAD_DIES)?.slice(1)).toEqual(['Gaius Vibius', 'killed at Cannae, beside the consul Paullus', '30']);
    expect('Gaius Vibius is elected consul, aged 42.').not.toMatch(HEAD_DIES);
  });
  it('one thing changed twice is one line with the sum of it', () => {
    const f = readResult('You talk for an hour, his opinion +5. He laughs, his opinion +3').facts.filter((x) => /opinion/i.test(x.label));
    expect(f.length).toBe(1);
    expect(f[0].value).toBe('+8');
    const m = readResult('You pay the clerk, −800 denarii. You pay the guard, −600 denarii. He gives back some of it, +100 denarii').facts.map((x) => `${x.label} ${x.value}`);
    expect(m).toEqual(['Money −1,400 denarii', 'Money +100 denarii']);
  });
  it('each beat of a fall has its own ground', () => {
    const s = game('nobilis', 1, 'catiline');
    const at = (title: string) => JSON.stringify(sceneOf(s, { id: 'ruina', image: '', title, text: '' } as never));
    expect(at('The Last Dinner')).not.toBe(at('The Gate'));
  });
});
