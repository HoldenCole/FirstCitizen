import { describe, expect, it } from 'vitest';
import { createNewGame, endMonth, migrate } from '../src/engine/game';
import { ACTIONS, performAction } from '../src/engine/actions';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { annalsForView, praenomenOf } from '../src/engine/annals';
import { isPast, isVerb } from '../src/engine/annalVoice';
import { proseText, yearProse } from '../src/engine/annalsProse';
import type { GameState } from '../src/engine/types';

type Opts = Parameters<typeof createNewGame>[0];
const fresh = (scenario: string, background: string, seed: number): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background, scenario, seed } as Opts);
const dice = (seed: number) => { let x = seed; return (n: number) => { x = (x * 48271) % 2147483647; return Math.floor((x / 2147483647) * n); }; };
const ok = <T>(f: () => T, no: T): T => { try { return f(); } catch { return no; } };
const open = (s: GameState): number[] => { const p = s.pending[0], ev = EVENTS[p.eventId]; return ev ? ev.options.map((_o, i) => i).filter((i) => ok(() => !ev.options[i].hidden?.(s, p.ctx) && !ev.options[i].blocked?.(s, p.ctx), false)) : []; };
const doable = (s: GameState) => ACTIONS.filter((d) => ok(() => (!d.visible || d.visible(s)) && !d.blocked?.(s), false));

/** Everything the state holds, the keys in one order. */
const canon = (x: unknown): string => JSON.stringify(x, (_k, v: unknown) => (v && typeof v === 'object' && !Array.isArray(v)
  ? Object.fromEntries(Object.entries(v).filter(([, z]) => z !== undefined).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
const where = (a: unknown, b: unknown, p = ''): string[] => {
  if (canon(a) === canon(b)) return [];
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return [`${p}: ${JSON.stringify(a)} | ${JSON.stringify(b)}`];
  const x = a as Record<string, unknown>, y = b as Record<string, unknown>;
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].flatMap((k) => where(x[k], y[k], `${p}.${k}`)).slice(0, 8);
};

describe('R701d: a loaded game plays as the live one does', () => {
  // the lists that are remembered outside the state (the governors of the year, the famous men) were older in the live game
  for (const [scenario, background, seed, months] of [['gracchi', 'nobilis', 2, 60], ['gracchi', 'nobilis', 3, 60], ['catiline', 'miles', 5, 48], ['trajan', 'plebs', 7, 48], ['constantine', 'novus', 3, 48]] as const) {
    it(`${scenario}, ${background}, seed ${seed}: saved and loaded every month for ${months} months`, () => {
      const live = fresh(scenario, background, seed), d = dice(11 + seed);
      let loaded = migrate(JSON.parse(JSON.stringify(live)) as GameState);
      const both = (what: string, f: (s: GameState) => unknown): void => {
        f(live); f(loaded);
        const a = canon(live), b = canon(loaded);
        if (a !== b) throw new Error(`${live.year}.${live.month} ${what}\n${where(live, loaded).join('\n')}`);
      };
      for (let m = 0; m < months && !live.gameOver; m++) {
        for (let g = 0; live.pending.length && g < 40; g++) {
          const o = open(live), id = live.pending[0].eventId; open(loaded);
          if (!o.length) { live.pending.shift(); loaded.pending.shift(); continue; }
          const k = o[d(o.length)]; both(`${id}#${k}`, (s) => resolveEvent(s, k));
        }
        for (let a = 0; a < 3; a++) {
          const l = doable(live); doable(loaded);
          if (!l.length) break;
          const x = l[d(l.length)]; let arg: string | undefined;
          if (x.arg) { x.arg.options(loaded); const o = x.arg.options(live).filter((q) => !q.disabled); if (!o.length) continue; arg = o[d(o.length)].value; }
          both(`action ${x.id}`, (s) => performAction(s, x.id, arg));
        }
        both('the end of the month', (s) => endMonth(s));
        loaded = migrate(JSON.parse(JSON.stringify(loaded)) as GameState);
      }
      expect(where(live, loaded)).toEqual([]);
    });
  }
});

describe('R701d: the chronicle of many lives', () => {
  it('is written in one person and one tense', () => {
    const out = new Set<string>(); let years = 0;
    const B = ['patrician', 'plebs', 'novus', 'miles', 'provincial', 'nobilis', 'libertus'];
    ['hannibal', 'gracchi', 'social', 'catiline', 'tiberius', 'nero', 'trajan', 'decius', 'diocletian', 'constantine'].forEach((sc, k) => {
      const s = fresh(sc, B[k % B.length], 900 + k), d = dice(31 + k);
      for (let m = 0; m < 144 && !s.gameOver; m++) {
        for (let g = 0; s.pending.length && g < 40; g++) { const o = open(s); if (o.length) resolveEvent(s, o[d(o.length)]); else s.pending.shift(); }
        for (let a = 0; a < 2; a++) { const l = doable(s).filter((x) => !x.arg); if (l.length) performAction(s, l[d(l.length)].id); }
        endMonth(s);
      }
      for (const a of annalsForView(s)) {
        years++;
        for (const t of [...a.lines, proseText(yearProse(a.lines, a.who, praenomenOf(a.who)))]) {
          const b = t.replace(/"[^"]*"|“[^”]*”/g, '""'), say = (w: string, i = 0) => out.add(`${sc} ${a.year} ${w} :: ${b.slice(Math.max(0, i - 80), i + 80)}`);
          for (const m of b.matchAll(/\bHe (?:Vibius|Tullius|[A-Z][a-z]+ (?:was|had))\b/g)) say('He <Name>', m.index);
          for (const m of b.matchAll(/(?<!\bhe )\b(?:do|did|will|are|is|were) him\b|(?<!\b(?:let|had|made|saw|heard) )\bhim (?:do|does|did|are|were|will|had)\b/gi)) say('him do', m.index);
          for (const m of b.matchAll(/\byou(?:r|rs|rself)?\b/gi)) say('you', m.index);
          // "went down to the farm, and mend the wall": the plain verb after "and", with nothing before it that asks for one
          for (const m of b.matchAll(/(?:\band|,) ([a-z]+) (?:the|a|an|it|him|them|his|her)\b/g)) {
            const before = b.slice(0, m.index).split(/[.:;?!]/).pop()!;
            if (isVerb(m[1]) && !isPast(m[1]) && !/\b(?:to|let|could|would|might|must|should|not|made)\b/.test(before)) say(`plain "${m[1]}"`, m.index);
          }
        }
      }
    });
    expect(years).toBeGreaterThan(60); expect([...out]).toEqual([]);
  });
});
