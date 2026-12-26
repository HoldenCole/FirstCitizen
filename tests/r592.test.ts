import { describe, it, expect } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { resolveEvent } from '../src/engine/game';
import { BACK, KEPT, LEAVES, RAISE, type RaiseKey } from '../src/data/educatio';
import { backScene, broughtBack, raisedLines, raisingScene } from '../src/engine/educatio';
import type { GameState, Person } from '../src/engine/types';

const game = (): GameState => { const s = createNewGame({ seed: 7, scenario: 'gracchi', background: 'nobilis', praenomen: 'Marcus', nomen: 'Vibius' } as never); s.pending = []; return s; };
function child(s: GameState, gender: 'm' | 'f', born: number): Person {
  const me = s.people[s.playerId], c: Person = { ...JSON.parse(JSON.stringify(me)), id: `kid${gender}${born}`, praenomen: 'Gaius', gender, birthYear: born, childrenIds: [], offices: [], fatherId: me.id, senator: false, traits: [], modifiers: [], opinion: 0 };
  s.people[c.id] = c; me.childrenIds.push(c.id); return c;
}
const KEYS = Object.keys(RAISE) as RaiseKey[];
describe('R592: raising the heir', () => {
  it('every choice leaves a gift, a line and a memory', () => {
    const w = { n: 'Gaius', he: 'he', him: 'him', his: 'his' };
    for (const f of [false, true]) for (const k of KEYS) {
      const b = RAISE[k].beat({ n: f ? 'Vibia' : 'Gaius', age: RAISE[k].from, f, he: f ? 'she' : 'he', him: f ? 'her' : 'him', his: f ? 'her' : 'his', tie: f ? 'daughter' : 'son', mother: '', steward: 'Philo', poor: false });
      expect(b.opts).toHaveLength(3);
      if (f) expect(b.text + b.opts.map((o) => o.then).join(' ')).not.toMatch(/\bhimself\b/);
      for (const o of b.opts) { expect(LEAVES[o.k!], o.k).toBeTruthy(); expect(KEPT[o.k!](w), o.k).toBeTruthy(); expect(BACK[o.k!], o.k).toBeTruthy(); }
    }
  });
  it('comes about every two years while the child grows, each once, and is written on the child', () => {
    const s = game(), born = s.year - 4, c = child(s, 'm', born);
    const seen: string[] = [];
    for (let m = 0; m < 160; m++) { s.stats.monthsPlayed = m; s.year = born + 4 + Math.floor(m / 12); const e = raisingScene(s); if (!e) continue; seen.push(String(e.ctx.k)); s.pending.push(e); const before = { ...c.stats }; const out = resolveEvent(s, 0); expect(out).toMatch(/(?:'s|s') \w+ \+\d/); expect(c.stats).not.toEqual(before); }
    expect(seen).toEqual(KEYS);
    expect(raisedLines(s, c)).toHaveLength(6);
    expect(raisedLines(s, c)[0]).toMatch(/^At four: /);
  });
  it('and two of them come back when the child has the house', () => {
    const s = game(), c = child(s, 'm', s.year - 20);
    s.sflags[`raised_${c.id}`] = 'bed:5|never:11|joke:14';
    s.playerId = c.id; s.flags.heresAt = 0; s.stats.monthsPlayed = 5;
    expect(broughtBack(s)).toHaveLength(2);
    const e = backScene(s)!;
    expect(EVENTS.educatio_back.text(s, e.ctx)).toMatch(/It is your house now/);
    expect(backScene(s)).toBeUndefined();
  });
});
