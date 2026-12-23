import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { botMonth, type Persona } from '../src/sim/bots';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';

/**
 * The same scene, word for word, should not come back again and again in one life. Bot lives across the ages count
 * how often each scene's opening (title and the first 160 characters of its text) is shown; anything past the limit
 * fails with the scene, the life and the count. Scenes of the calendar that come round every year may repeat more,
 * but their words should still change.
 */
const LIMIT = 6;
/** scenes allowed a little more, with the reason */
const ALLOW: Record<string, number> = {};

interface Over { id: string; life: string; n: number; text: string }

function countRepeats(lives: [string, Persona, number][], years: number): Over[] {
  let cur = new Map<string, { id: string; n: number; text: string }>();
  const restore: (() => void)[] = [];
  for (const [id, e] of Object.entries(EVENTS)) {
    if (!Array.isArray(e.options)) continue;
    e.options.forEach((o) => {
      const orig = o.effect;
      o.effect = (s: GameState, c: Record<string, string | number>) => {
        let t = '';
        try { t = `${e.title(s, c)} | ${e.text(s, c).slice(0, 160)}`; } catch { t = '?'; }
        const k = `${id}|${t}`;
        const h = cur.get(k);
        if (h) h.n++;
        else cur.set(k, { id, n: 1, text: t });
        return orig(s, c);
      };
      restore.push(() => { o.effect = orig; });
    });
  }
  const over: Over[] = [];
  try {
    for (const [sc, p, seed] of lives) {
      cur = new Map();
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: sc });
      for (let i = 0; i < 12 * years && !s.gameOver; i++) botMonth(s, p);
      for (const h of cur.values()) if (h.n > (ALLOW[h.id] ?? LIMIT)) over.push({ id: h.id, life: `${sc} ${p}`, n: h.n, text: h.text.slice(0, 140) });
    }
  } finally {
    for (const r of restore) r();
  }
  return over.sort((a, b) => b.n - a.n);
}

describe('scenes do not repeat word for word', () => {
  it(`no scene opens with the same words more than ${LIMIT} times in a life`, () => {
    const over = countRepeats([['hannibal', 'careerist', 901], ['catiline', 'warlord', 902], ['nero', 'demagogue', 903], ['trajan', 'careerist', 904], ['decius', 'warlord', 905], ['constantine', 'careerist', 906]], 45);
    expect(over.map((o) => `${o.id} ×${o.n} (${o.life}): ${o.text}`)).toEqual([]);
  }, 1_500_000);
});
