// R815: the pages and the pictures of 218 BC obey the year, and the annals tell a law once.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import '../src/engine/conquest/modules';
import { LATE_REPUBLIC, MIDDLE_REPUBLIC } from '../src/data/curiaMatters';
import { PROPERTY_TYPES, propertyWords } from '../src/data/world';
import { digestYear } from '../src/engine/annals';
import { decisionDesc, decisionName, DECISIONS } from '../src/engine/decisions';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { foldSummary } from '../src/ui/logFold';

const life = (scenario = 'hannibal'): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 3, scenario });
describe('R815', () => {
  it('218 BC has no latifundium, no school of gladiators and no villa; Trajan\'s Rome has them all', () => {
    const at = (y: number) => Object.keys(PROPERTY_TYPES).map((t) => propertyWords(t, y)).map((x) => `${x.name} ${x.desc}`).join(' ');
    expect(at(-218)).not.toMatch(/Latifundium|School|Villa|Spanish|Bay of Naples|bathes every day/); expect(at(98)).toMatch(/Latifundium[\s\S]*Spanish/);
    const d = DECISIONS.find((x) => x.id === 'baiae')!; expect(decisionName(life(), d)).toMatch(/Cumae/); expect(decisionDesc(life(), d)).not.toMatch(/scandalous|villas/); expect(decisionName(life('trajan'), d)).toMatch(/Baiae/);
  });
  it('the temples are opened for a victory, and not after a defeat', () => {
    const s = life(), w = (progress: number) => ({ id: 'w', name: 'War', province: 'italia', enemyStrength: 50, startedYear: -218, progress, severity: 2 });
    for (const key of ['a_thanks', 'b_thanks']) {
      const m = [...MIDDLE_REPUBLIC, ...LATE_REPUBLIC].find((x) => x.key === key)!;
      s.world.wars = [w(20)]; expect(m.when!(s)).toBe(true); s.world.wars = [w(0)]; expect(m.when!(s)).toBe(false); s.world.wars = [w(20), w(-30)]; expect(m.when!(s)).toBe(false);
    }
  });
  it('a law is told once in its year, by its end', () => {
    const s = life(); s.log = [];
    const say = (text: string) => s.log.push({ year: s.year, month: 2, kind: 'politics', text } as never);
    say('You propose the Lex Agraria in the Senate.'); say('Your Lex Agraria is argued over for three days.'); say('Your Lex Agraria is lost, 17 to 18.');
    const t = digestYear(s, s.year).join(' '); expect(t.match(/Lex Agraria/g)).toHaveLength(1); expect(t).toMatch(/17 to 18/);
  });
  it('small tellings', () => {
    const v = (n: number, k: number) => foldSummary('vote', Array.from({ length: n }, (_, i) => ({ text: i < k ? 'PASSED: x' : 'REJECTED: x', year: 1, month: 1 })) as never);
    expect(v(2, 2)).toMatch(/both passed/); expect(v(3, 0)).toMatch(/all rejected/); expect(v(3, 2)).toMatch(/two passed, one rejected/);
  });
});
