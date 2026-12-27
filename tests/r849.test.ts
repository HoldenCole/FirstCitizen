// What the buyers of 27 December named (R849): the key line of a story folded away, a widowed mother with a living husband, a rival who goes
// back to the same witnesses, influence promised that cannot rise, a bride asked for twice.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { shortText } from '../src/engine/quies';
import { resultLine, wordCount } from '../src/engine/brevis';
import { SESSIONS } from '../src/data/sessions';
import { CAESARUM } from '../src/data/aeviCaesarum';
import { FINES } from '../src/data/certFines';
import { CERTAMINA } from '../src/data/certamina';
import { contestedBy } from '../src/engine/certamen';
import { atLimit, readChoice, readResult } from '../src/ui/facts';
import { windWord } from '../src/engine/quadrigae';
import type { GameState, PendingEvent } from '../src/engine/types';

const game = (): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Volumnius', seed: 5, scenario: 'gracchi', background: 'nobilis' });
const pend = (eventId: string): PendingEvent => ({ eventId, ctx: {} }) as PendingEvent;

describe('the line a story turns on is not folded away', () => {
  it('an evening at home is told whole', () => {
    const list = SESSIONS.uxor.map((f) => f({ n: 'Aemilia', did: [] } as never)).find((x) => /two and twenty|twenty-two/.test(x.text))!;
    expect(wordCount(list.text)).toBeLessThanOrEqual(85);
    expect(shortText(game(), pend('sessio'), list.text)).toBe(list.text);
    const fish = list.opts.find((o) => o.k === 'fish')!;
    expect(resultLine(`${fish.then}.\n\nYou talk until the oil is out, about the farm, and her brother, and what the steward said to the man with the mules. You find that you want to know how it ends.`)).toContain('Ask if he likes the fish');
  });
  it('Jason\'s lamp is lit, and the list is at the fountain', () => {
    const x = CAESARUM.find((a) => a.id === 'sabbata')!, long = x.first.beat({ did: '', odds: () => 0.5 } as never)!.text, t = shortText(game(), pend('aevi_sabbata'), long);
    expect(t).toMatch(/his lamp is lit/); expect(t).toMatch(/with a list/); expect(wordCount(t)).toBeLessThanOrEqual(62);
  });
});

describe('what cannot be so is not said', () => {
  it('a man in one room has no warehouse', () => {
    expect(CERTAMINA.fortune.lost('Oppius', '')).not.toMatch(/warehouse/);
    expect(FINES.fortune!.lost!.text('Oppius', '')).not.toMatch(/warehouse/);
  });
  it('influence at its limit is said before the choice', () => {
    const p = readChoice('Influence +3; stress −2', 'words'), f = (full: boolean) => JSON.stringify(atLimit(p, full));
    expect(f(false)).not.toContain('at its limit'); expect(f(true)).toContain('at its limit');
    expect(JSON.stringify(atLimit(readChoice('Influence −3', 'words'), true))).not.toContain('at its limit');
  });
  it('a promise kept stands among the figures', () => {
    const r = readResult('Her mother arrives with nine chests, −300 denarii. You kept your word (her opinion +14)');
    expect(r.facts).toContainEqual(expect.objectContaining({ label: 'Her opinion', value: '+14', cls: 'up' }));
  });
  it('a bride who is contended for is won in the contest', () => {
    const s = game(), id = Object.keys(s.people)[3];
    expect(contestedBy(s, id)).toBeNull();
    s.player.certamen = { key: 'match', man: s.playerId, foe: Object.keys(s.people)[5], aim: s.playerId, aim2: id, since: 0, until: 9e9, b: {}, last: '' } as never;
    expect(contestedBy(s, id)).toMatch(/is asking too/); expect(contestedBy(s, Object.keys(s.people)[4])).toBeNull();
  });
  it('horses are neither fresh nor tired', () => { expect(windWord(100, 0)).toBe('neither fresh nor tired'); });
});
