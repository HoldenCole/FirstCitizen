// Fortuna (R726): the events that come by chance (engine/fortuna.ts, data/fortuna). The shape each must have, the sets a life
// draws, how often they come, and that none comes twice.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { FILES, FORS, FORTUNA } from '../src/data/fortuna/index';
import { EVENTS } from '../src/engine/events';
import { readFileSync } from 'node:fs';
import { build, type Recipe } from './fixtures/eventStates';
import { writeRecipes } from './fixtures/fortunaRecipes';
import { rand } from '../src/engine/rng';
import type { GameState } from '../src/engine/types';
import { hasVignette } from '../src/ui/vignettes';
import { inRome } from '../src/data/fortuna/types';

const RECIPES = new Map((JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[]).map((r) => [r.id, r]));
const n = (t: string): number => t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
if (process.env.FORS_WRITE) it('recipes', () => { console.log('NO STATE FOR', writeRecipes().join(' ')); }, 300_000);
void rand; void inRome;

describe('the shape of a chance event', () => {
  it('is short, has a price or a chance on its answers, a picture, and an end of fifteen words', () => {
    const out: string[] = [];
    for (const f of FORTUNA) {
      if (!f.id.startsWith('fo_')) out.push(`${f.id}: id`);
      if (f.opts.length < 2 || f.opts.length > 3) out.push(`${f.id}: ${f.opts.length} answers`);
      if (f.p !== 0 && (f.p < 0.3 || f.p > 2)) out.push(`${f.id}: ${f.p}%`);
      if (!hasVignette(f.image)) out.push(`${f.id}: no picture for ${f.image}`);
      for (const a of f.after ?? []) if (!FORS[a] || FORS[a].set !== f.set) out.push(`${f.id}: after ${a}`);
      const r = RECIPES.get(f.id); if (!r) { out.push(`${f.id}: no state`); continue; }
      const s = build(r), c = s.pending[0].ctx, text = f.text(s, c);
      if (n(text) > 32) out.push(`${f.id}: text ${n(text)}`);
      f.opts.forEach((o, i) => {
        const say = typeof o.say === 'function' ? o.say(s, c) : o.say; if (n(say) > 9) out.push(`${f.id} ${i}: says ${n(say)}`);
        for (const way of ['good', 'bad'] as const) {
          if (!o[way]) continue;
          const t = build(r) as GameState; const line = o[way]!(t, t.pending[0].ctx);
          if (n(line) > 15) out.push(`${f.id} ${i} ${way}: ${n(line)}: ${line}`);
        }
        const hint = EVENTS[f.id].options[i].hint!(s, c); if (!/\d/.test(hint)) out.push(`${f.id} ${i}: hint "${hint}"`);
      });
    }
    expect(out).toEqual([]);
  }, 120_000);
  it('there are enough of them, each once', () => {
    expect(new Set(FORTUNA.map((f) => f.id)).size).toBe(FORTUNA.length);
    expect(FILES.common.filter((f) => f.p > 0).length).toBeGreaterThanOrEqual(60);
  });
});
