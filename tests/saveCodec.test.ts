import { beforeAll, describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { botMonth } from '../src/sim/bots';
import type { GameState } from '../src/engine/types';
import {
  SAVE_MARKER, compressToBase64, compressToUTF16, decodeExport, decodeSave, decompressFromBase64, decompressFromUTF16, encodeSave,
} from '../src/engine/saveCodec';

/** Every code unit of a packed save must be a plain BMP character from U+0020 to U+801F: no control characters and no
 *  surrogates (paired or lone), so localStorage keeps it exactly. Returns the first offending index, or -1. */
function firstUnstorable(packed: string): number {
  for (let i = 0; i < packed.length; i++) {
    const c = packed.charCodeAt(i);
    if (c < 0x20 || c > 0x801f || (c >= 0xd800 && c <= 0xdfff)) return i;
  }
  return -1;
}

const legacyExportCode = (json: string) => btoa(unescape(encodeURIComponent(json)));

/** A deep copy with every -0 made 0. JSON has no negative zero (it writes -0 as 0), and some opinions and stats in a
 *  live game are -0 (rounding a small negative), which the game reads exactly as 0; anything else must survive as is. */
function withoutNegativeZero<T>(v: T): T {
  if (typeof v === 'number') return (Object.is(v, -0) ? 0 : v) as T;
  if (Array.isArray(v)) return v.map(withoutNegativeZero) as T;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withoutNegativeZero(x)])) as T;
  return v;
}

function roundTrips(text: string): void {
  const packed = compressToUTF16(text);
  expect(firstUnstorable(packed)).toBe(-1);
  expect(decompressFromUTF16(packed)).toBe(text);
  const code = compressToBase64(text);
  expect(code).toMatch(/^[A-Za-z0-9+/]*$/);
  expect(decompressFromBase64(code)).toBe(text);
  expect(decodeSave(encodeSave(text))).toBe(text);
}

describe('save codec: exact round trips', () => {
  it('small strings, the empty string, repeats and literal-width edges', () => {
    const cases = [
      '', 'a', 'ab', 'aa', 'aaa', 'aaaa', 'abababababababab', 'TOBEORNOTTOBEORTOBEORNOT', '{}', '{"a":1,"b":[1,2,3],"c":"x"}',
      '\u0000', '\u0000\u0001\u001f', '\u00ff\u0100\u00ff\u0100', '\uffff', 'x'.repeat(100_000), 'ab'.repeat(30_000),
    ];
    for (const s of cases) roundTrips(s);
  });

  it('unicode: Greek, Latin long marks, the minus sign, emoji and lone surrogates', () => {
    const cases = [
      'Ἀλέξανδρος ὁ Μέγας, βασιλεὺς Μακεδόνων', 'Gāius Iūlius Caesar, Pompēius Māgnus, ē ā ī ō ū',
      'denarii −1,200 · stability −5', '🏛️⚔️👑🗡️🦅 SPQR 🏺', 'mixed: Μᾶρκος Tullius −3 🏛️ ē\n\t"quoted" \\ back',
      '\ud800', '\udc00x', 'a\ud83cb', '\udfff\ud800',
    ];
    for (const s of cases) roundTrips(s);
    roundTrips(cases.join('|').repeat(200));
  });

  it('random text over small and large alphabets (seeded)', () => {
    let seed = 20_261_218;
    const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32;
    for (let t = 0; t < 400; t++) {
      const alpha = [2, 3, 26, 95, 300, 65_536][t % 6];
      const base = alpha <= 95 ? 32 : 0;
      const len = Math.floor(rnd() * (t % 10 === 0 ? 5000 : 300));
      let s = '';
      for (let i = 0; i < len; i++) s += String.fromCharCode(base + Math.floor(rnd() * alpha));
      roundTrips(s);
    }
  });
});

describe('save codec: real saves', () => {
  interface Sample { name: string; json: string; state: GameState }
  const samples: Sample[] = [];
  const fiftyYear = () => samples.filter((x) => x.name.endsWith('50 years'));

  beforeAll(() => {
    for (const scenario of ['hannibal', 'nero']) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 4242, scenario });
      for (let m = 1; m <= 600; m++) {
        botMonth(s, 'careerist');
        if (m === 120) samples.push({ name: `${scenario}, 10 years`, json: JSON.stringify(s), state: structuredClone(s) });
      }
      samples.push({ name: `${scenario}, 50 years`, json: JSON.stringify(s), state: s });
    }
  }, 600_000);

  it('decode exactly to the same JSON and the same state, in storage and as an export code', () => {
    expect(samples.length).toBe(4);
    for (const { json, state } of samples) {
      const stored = encodeSave(json);
      expect(stored.startsWith(SAVE_MARKER)).toBe(true);
      const back = decodeSave(stored);
      expect(back).toBe(json);
      expect(JSON.parse(back)).toEqual(withoutNegativeZero(state));
      const code = compressToBase64(json);
      expect(code).toMatch(/^[A-Za-z0-9+/]+$/);
      expect(decodeExport(code)).toBe(json);
      // a code broken over lines by a mail client still reads
      expect(decodeExport(code.replace(/.{76}/g, '$&\n'))).toBe(json);
    }
  });

  it('pack into storable characters at least 4x shorter than the JSON', () => {
    const lines: string[] = [];
    for (const { name, json } of samples) {
      const packed = encodeSave(json).slice(SAVE_MARKER.length);
      expect(firstUnstorable(packed)).toBe(-1);
      const ratio = json.length / packed.length;
      const codeRatio = json.length / compressToBase64(json).length;
      lines.push(`${name}: ${json.length} -> ${packed.length} chars (${ratio.toFixed(1)}x); export code ${codeRatio.toFixed(1)}x shorter than the JSON`);
      if (name.endsWith('50 years')) expect(ratio).toBeGreaterThanOrEqual(4);
    }
    console.log(`save compression\n  ${lines.join('\n  ')}`);
  });

  it('encode and decode a ~1 MB save in under 400 ms (a larger one in proportion)', () => {
    const lines: string[] = [];
    const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1];
    for (const { name, json } of fiftyYear()) {
      const budget = 400 * Math.max(1, json.length / 1e6);
      const enc: number[] = [];
      const dec: number[] = [];
      for (let r = 0; r < 3; r++) {
        let t = performance.now();
        const stored = encodeSave(json);
        enc.push(performance.now() - t);
        t = performance.now();
        decodeSave(stored);
        dec.push(performance.now() - t);
      }
      lines.push(`${name} (${(json.length / 1e6).toFixed(2)}M chars, budget ${budget.toFixed(0)} ms): encode ${enc.map((x) => x.toFixed(0)).join('/')} ms, decode ${dec.map((x) => x.toFixed(0)).join('/')} ms`);
      expect(median(enc)).toBeLessThan(budget);
      expect(median(dec)).toBeLessThan(budget);
    }
    console.log(`save codec speed (3 runs each)\n  ${lines.join('\n  ')}`);
  });

  it('still reads saves and export codes from before compression', () => {
    for (const { json } of samples) {
      expect(decodeSave(json)).toBe(json);
      const legacy = legacyExportCode(json);
      expect(decompressFromBase64(legacy)).toBeNull(); // so an old code can never pass for a new one
      expect(decodeExport(legacy)).toBe(json);
      expect(decodeExport(`  ${legacy.replace(/.{64}/g, '$&\r\n')}\n`)).toBe(json);
    }
    expect(decodeSave('{"people":{}}')).toBe('{"people":{}}');
    const greek = '{"name":"Μᾶρκος Τύλλιος","debt":"−5 ē"}';
    expect(decodeExport(legacyExportCode(greek))).toBe(greek);
  });
});

describe('save codec: refusing garbage', () => {
  const json = JSON.stringify({ people: { p1: { name: 'Gāius', money: -1200 } }, log: Array.from({ length: 200 }, (_, i) => `month ${i}: −${i} denarii`) });

  it('decodeSave throws a clear error on anything that is not a save', () => {
    expect(() => decodeSave('')).toThrow(/Not a First Citizen save/);
    expect(() => decodeSave('hello there')).toThrow(/Not a First Citizen save/);
    expect(() => decodeSave('[1,2,3]')).toThrow(/Not a First Citizen save/);
    expect(() => decodeSave(`${SAVE_MARKER}garbage`)).toThrow(/damaged/);
    expect(() => decodeSave(SAVE_MARKER)).toThrow(/damaged/);
    expect(() => decodeSave('\u0001FC9xyz')).toThrow(/newer version/);
    const stored = encodeSave(json);
    expect(() => decodeSave(stored.slice(0, -3))).toThrow(/damaged/); // cut short
    expect(() => decodeSave(`${stored}x`)).toThrow(/damaged/); // trailing junk
  });

  it('a damaged stream decodes to null, never to wrong text', () => {
    const packed = compressToUTF16(json);
    expect(decompressFromUTF16('')).toBeNull();
    expect(decompressFromUTF16(`${packed.slice(0, 10)}\u0007${packed.slice(11)}`)).toBeNull(); // a control character
    expect(decompressFromUTF16(`${packed.slice(0, 10)}\ud800${packed.slice(11)}`)).toBeNull(); // a surrogate
    for (let i = 0; i < packed.length; i += 7) {
      const c = packed.charCodeAt(i);
      const flipped = packed.slice(0, i) + String.fromCharCode(c === 0x801f ? c - 1 : c + 1) + packed.slice(i + 1);
      expect(decompressFromUTF16(flipped)).toBeNull();
    }
    const code = compressToBase64(json);
    expect(decompressFromBase64('')).toBeNull();
    expect(decompressFromBase64('***')).toBeNull();
    expect(decompressFromBase64(code.slice(0, -2))).toBeNull();
    expect(decompressFromBase64(code.replace(/\+/g, '-').replace(/\//g, '_'))).toBe(json); // the URL-safe alphabet reads too
  });

  it('decodeExport throws on a code that is neither form', () => {
    expect(() => decodeExport('')).toThrow(/Not a First Citizen save code/);
    expect(() => decodeExport('this is not a save code')).toThrow(/Not a First Citizen save code/);
    expect(() => decodeExport(btoa('not json at all'))).toThrow(/Not a First Citizen save code/);
    expect(() => decodeExport(compressToBase64(json).slice(0, -5))).toThrow(/Not a First Citizen save code/);
  });
});
