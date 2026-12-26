// R827, R828: a life does not begin and end like the last one. The first screen names its age and the present that was sent,
// a feud ends according to what it was about, and a side taken in a great matter is told once in the annals.
import { expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { PAX, type PostT } from '../src/data/lisPost';
import { SCENARIOS } from '../src/data/scenarios';
import { digestYear } from '../src/engine/annals';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { shortText } from '../src/engine/quies';
import type { GameState } from '../src/engine/types';

const life = (scenario: string, background: string, seed = 77): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Valerius', background, seed, scenario } as never);
const words = (t: string): number => t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
it('the short first screen says what the age talks of, and which present came', () => {
  for (const background of ['nobilis', 'novus', 'plebs']) {
    const all = SCENARIOS.map((x) => { const s = life(x.id, background), pe = s.pending.find((p) => p.eventId === 'intro')!, full = EVENTS.intro.text(s, pe.ctx), short = shortText(s, pe, full), said = /talking (about [^.]+)\./.exec(full)![1], gift = /sent a present\. It is ([^.]+)\./.exec(full)?.[1];
      expect(short, `${background} ${x.id}`).toContain(said); if (gift) expect(short, x.id).toContain(gift); expect(short).toContain('Marcus Valerius'); expect(words(short), short).toBeLessThanOrEqual(90); return short; });
    expect(new Set(all).size, background).toBe(SCENARIOS.length);
  }
});
it('every feud has a peace of its own, with the same at stake', () => {
  const t = new Proxy({ fee: (n: number) => n, f: 'L. Aemilius', he: 'he', He: 'He', his: 'his', His: 'His', him: 'him', G: 'Aemilii', noble: true } as unknown as PostT, { get: (o, k) => (o as unknown as Record<string, unknown>)[k as string] ?? 'x' });
  const l = Object.values(PAX), beats = l.map((x) => x.beat(t)); expect(new Set(l.map((x) => x.title)).size).toBe(5); expect(new Set(beats.map((b) => b.text)).size).toBe(5);
  for (const b of beats) { expect(b.opts.map((o) => o.k)).toEqual(['friend', 'promise', 'cool']); expect(b.opts.map((o) => ({ ...o.g, said: undefined }))).toEqual(beats[0].opts.map((o) => ({ ...o.g, said: undefined }))); expect(b.opts.map((o) => o.rel)).toEqual(beats[0].opts.map((o) => o.rel)); expect(`${b.text} ${b.opts.map((o) => o.say + o.then).join(' ')}`).not.toMatch(/undefined|\bx\b/); }
});
it('the side he took before Cannae is one line in the annals', () => {
  for (const i of [0, 1, 2]) { const s = life('hannibal', 'nobilis', 3); s.year = -216; s.month = 1; s.pending = [{ eventId: 'han_election', ctx: {} }]; resolveEvent(s, i); expect(digestYear(s, -216).filter((x) => /Varro|Paullus|eight legions/i.test(x)), String(i)).toHaveLength(1); }
});
