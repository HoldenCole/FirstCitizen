// One voice, one memory, nothing hidden (R728).
// 1. The short telling of a window holds what its answers speak of: read here over every scene of the game.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, optionLabel } from '../src/engine/events';
import { rulerWords } from '../src/engine/rulerWords';
import { byHand, setQuiet, shortText } from '../src/engine/quies';
import { heartOf, lacks, wordCount } from '../src/engine/brevis';
import { VOICES } from '../src/data/voices';
import { VOICES_NAMED } from '../src/data/voicesMore';
import { MATTERS as MATTERS_KEPT, TOPICS, type Facts } from '../src/data/talk';
import { COMITIA, type PostT } from '../src/data/lisPost';
import { build, type Recipe } from './fixtures/eventStates';

const RECIPES = JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[];

describe('the short telling and its answers', () => {
  it('names in every scene whom and what the answers speak of, and the question they reply to', () => {
    // three houses ask for his sister at once: the answers themselves say who they are
    const SAYS_SO = new Set(['soror_sponsalia']);
    const bad: string[] = []; let cut = 0, long = 0;
    for (const r of RECIPES) {
      const ev = EVENTS[r.id]; if (!ev) continue;
      const s = build(r); setQuiet(s, true);
      const pe = s.pending[0], full = rulerWords(s, ev.text(s, pe.ctx)), short = shortText(s, pe, full);
      const say = ev.options.filter((o) => !o.hidden?.(s, pe.ctx)).map((o) => optionLabel(s, o, pe.ctx));
      if (short !== full.trim()) { cut++; if (wordCount(short) > 66 && !/What passes to you/.test(short)) long++; }
      const l = lacks(full, short, say);
      if (l.length && !SAYS_SO.has(r.id)) bad.push(`${r.id} [${l.join(', ')}]${byHand(r.id, full) ? ' (by hand)' : ''}: ${short}`);
    }
    expect(bad).toEqual([]);
    expect(cut).toBeGreaterThan(1000);
    expect(long).toBeLessThanOrEqual(30);
  }, 90_000);
  it('and in every talk with a great man, at both of its turns', () => {
    const bad: string[] = [], look = (id: string, full: string, say: string[]) => { const t = heartOf(full, say), l = lacks(full, t, say); if (l.length) bad.push(`${id} [${l.join(', ')}]: ${t}`); };
    for (const v of [...VOICES, ...VOICES_NAMED]) {
      look(v.who?.[0] ?? 'named', v.open, v.one.map((x) => x[0]));
      for (const a of v.one) if (v.ask) look(`${v.who?.[0] ?? 'named'} 2`, `${a[0]}\n\n${a[1]}\n\n${v.ask}`, v.two.map((x) => x[0]));
    }
    const f: Facts = { he: 'Marcus Cicero', his: 'Tullii', mine: 'Vettii', office: 'praetor', war: 'the war with Mithridates', law: 'Law on Land', lawPassed: true, count: '200 to 120', deed: 'You spoke for my son.', deedYear: 'last year', next: 'consul', son: 'Gaius', daughter: 'Tullia', wife: 'Terentia', dead: 'His son Gaius', to: 'Gaius', myOffice: 'quaestor', money: '1,000', age: 50 };
    for (const t of TOPICS) for (const o of Object.values(t.open(f))) look(t.id, o as string, t.ans(f).map((x) => x[1]));
    for (const [k, m] of Object.entries(MATTERS_KEPT)) look(k, m.open(f), m.ans(f).map((x) => x[0]));
    expect(bad.length, bad.join('\n')).toBeLessThanOrEqual(3);
  });
  it('the head of Pompey, the man on the corner, and what they say in the Forum', () => {
    const head = byHand('hg_tri_boards', EVENTS.hg_tri_boards.text(build(RECIPES.find((r) => r.id === 'hg_tri_boards')!), {}));
    expect(head).toMatch(/the head of Pompey/);
    const t = { f: 'P. Servilius Ahala', he: 'he', He: 'He', his: 'his', him: 'him', end: 'vici', mark: 'clemens', was: 'the barn that burned', G: 'Servilii', odds: 0.5, fee: (n: number) => n } as unknown as PostT;
    const b = COMITIA.beat(t), short = heartOf(b.text, b.opts.map((o) => o.say));
    expect(short).toContain('Ahala'); expect(short).toContain('telling them');
    const c = VOICES.find((v) => /What do they say in the Forum\?/.test(v.open))!;
    expect(heartOf(c.open, c.one.map((x) => x[0]))).toContain('What do they say in the Forum?');
  });
});
