import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HONOURS, honourApi } from '../src/engine/conquest/praemia';
import { deviceOf, nummus } from '../src/ui/conquestNummi';

describe('R762: the honours are struck as coins', () => {
  it('each has a device of its own, and a picture for Steam won and not won', () => {
    expect(new Set(HONOURS.map((h) => deviceOf(h.id))).size).toBe(HONOURS.length);
    for (const h of HONOURS) { expect(deviceOf(h.id), h.id).toBeTruthy(); for (const x of ['', '_locked']) expect(existsSync(`docs/steam/honours/${honourApi(h.id)}${x}.jpg`), h.id + x).toBe(true); }
  });
  it('the ids inside a coin are its own, and no class is left without a colour', () => {
    const ids = HONOURS.flatMap((h) => [true, false].flatMap((on) => [true, false].flatMap((lit) => [...nummus(h.id, on, lit).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))));
    expect(new Set(ids).size).toBe(ids.length); for (const h of HONOURS) { const x = nummus(h.id, true, true); expect(x).not.toMatch(/class=|NaN|undefined/); for (const m of x.matchAll(/url\(#([^)]+)\)/g)) expect(x).toContain(`id="${m[1]}"`); }
    expect(nummus('nothing')).toBe('');
  });
});
