// Round 710, the generation change: funerals that do not repeat, the family's own voices, a real last evening, the heir's
// first morning, and deeds that stay with the man who did them.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { playerDies } from '../src/engine/family';
import { FIRST, LAST, SECOND, WRONGED, kindOf } from '../src/data/exsequiae';
import { SUI, type KinRel } from '../src/data/exsequiaeSui';
import type { Grave } from '../src/data/vitae';
import { kinTold, wantWords } from '../src/engine/funus';
import { sharedWith } from '../src/engine/una';
import { stopped, type Beat } from '../src/engine/scenae';
import { player } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';

const game = (over: Record<string, unknown> = {}): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 11, scenario: 'gracchi', ...over } as Parameters<typeof createNewGame>[0]); s.pending = []; return s; };
/** Whole sentences, quotes in pairs, no dash for ornament, no loose ends of a template. */
function clean(t: string): void {
  expect(t, t).not.toMatch(/[—–]| - |\$\{|undefined|NaN|\[object|\b(the|a|an|of|to|and|his|her|in|is|was|for|with|on|at|by)\s+\1\b/i);
  expect(t.trim(), t).toMatch(/[.!?"]$/);
  expect((t.match(/"/g) ?? []).length % 2, t).toBe(0);
}
function whole(b: Beat): void {
  clean(b.text);
  expect(b.opts.length).toBeGreaterThanOrEqual(2);
  for (const o of b.opts) { clean(o.say); clean(stopped(o.then)); if (o.p !== undefined) expect(o.bad, o.say).toBeTruthy(); if (o.bad) clean(stopped(o.bad)); }
  // a choice does something, and no two do the same
  const sum = b.opts.map((o) => JSON.stringify([o.g, o.p, o.bg, o.also, o.k]));
  expect(new Set(sum).size, b.text.slice(0, 80)).toBe(sum.length);
}
/** A grown son of the head, who will follow him. */
function son(s: GameState, id: string, name: string, years = 24): Person {
  const pc = player(s), p = { ...structuredClone(pc), id, praenomen: name, birthYear: s.year - years, fatherId: pc.id, motherId: pc.spouseId, adoptedBy: undefined, childrenIds: [], offices: [], spouseId: undefined, opMods: [], deeds: [], alive: true } as Person;
  s.people[id] = p; pc.childrenIds.push(id); s.player.heirId = id;
  return p;
}
function playOut(s: GameState, ids: RegExp, n = 0, max = 14): { id: string; title: string; text: string }[] {
  const seen: { id: string; title: string; text: string }[] = [];
  while (max-- > 0 && s.pending[0] && ids.test(s.pending[0].eventId)) {
    const pe = s.pending[0], ev = EVENTS[pe.eventId], open = ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx));
    seen.push({ id: pe.eventId, title: typeof ev.title === 'function' ? ev.title(s, pe.ctx) : String(ev.title), text: ev.text(s, pe.ctx) });
    resolveEvent(s, open[Math.min(n, open.length - 1)].i);
  }
  return seen;
}
const ORDINARY = ['He forgave me my debt', 'He spoke for me in court', 'He held the line beside me in the war', 'He taught me how to read a contract', 'He spared my son', 'He made me quaestor', 'He was kind to me'];

describe('what is said at a grave', () => {
  it('every speech is whole, for a man or a woman, by day or by lantern, with a child to answer or a man', () => {
    for (const f of [true, false]) for (const quiet of [true, false]) for (const young of [true, false]) for (const pyre of [true, false]) for (const wants of ['', 'to see his table full']) for (const score of [undefined, 0, 1, 2] as const) {
      const v = { name: f ? 'Livia' : 'A. Rupilius', f, said: 'he forgave me my debt', kin: f };
      const g: Grave = { dead: 'M. Tullius', heir: 'P. Tullius', son: true, young, quiet, pyre, steward: 'Pallas', wants, a: v, b: v, w: v, did: '', first: f, at: young ? 1 : 2, ...(score === undefined ? {} : { vow: { want: 'a place of his own on the wall', score, line: 'He got as far as the door', way: 'He used to look at it' } }) };
      for (const l of [...FIRST, ...SECOND, ...WRONGED]) whole(l.beat(g));
      for (const l of LAST) whole(l(g));
    }
  });
  it('and so is every word of his own people', () => {
    for (const rel of Object.keys(SUI) as KinRel[]) for (const l of SUI[rel]) for (const young of [true, false]) for (const pyre of [true, false]) {
      whole(l.beat(kinTold({ pid: 'x', rel, v: 0, name: 'Livia', f: rel !== 'brother' && rel !== 'freed', met: 'he freed my old nurse', lost: 'he never spoke of the year he never gave me', feud: 'my brother', deed: 'he took my mother in' }, { dead: 'M. Tullius', heir: 'P. Tullius', son: true, young, pyre, quiet: !pyre, steward: 'Pallas' })));
    }
    expect(Object.keys(wantWords).length).toBeGreaterThan(5);
  });
  it('a debt is spoken of by one who had a debt', () => {
    expect(ORDINARY.map(kindOf)).toEqual(['money', 'court', 'war', 'taught', 'spared', 'office', '']);
  });
});
