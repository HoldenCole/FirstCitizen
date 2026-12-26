// R814: a long contest ends in a scene, with him in it and something still to be done.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import '../src/engine/conquest/modules';
import { CERTAMINA, type CertKey } from '../src/data/certamina';
import { FINES } from '../src/data/certFines';
import { wordCount } from '../src/engine/brevis';
import { finish } from '../src/engine/certamen';
import { there } from '../src/engine/certFinis';
import { presentIn } from '../src/engine/present';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { shortName } from '../src/engine/util';
import { placeFor } from '../src/ui/places';

const ALL = (Object.entries(FINES) as [CertKey, NonNullable<(typeof FINES)[CertKey]>][]).flatMap(([k, x]) => [...(x.won ? [{ k, won: 1, f: x.won }] : []), ...(x.lost ? [{ k, won: 0, f: x.lost }] : [])]);
const life = (seed = 3, scenario = 'gracchi'): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed, scenario }); s.pending = []; s.player.money = 50_000; s.player.inRome = true; return s; };
const man = (s: GameState) => Object.values(s.people).find((p) => p.alive && !p.exiled && p.id !== s.playerId && p.gender === 'm' && s.families[p.familyId] && p.familyId !== s.people[s.playerId].familyId && s.year - p.birthYear > 30)!;
const E = EVENTS.cert_finis;

describe('R814: the last scene of a contest', () => {
  it('there is one for every contest won and lost, but for those that have a scene of their own', () => {
    const own = ['law', 'command 1', 'citizen 1', 'match 1'];
    for (const k of Object.keys(CERTAMINA) as CertKey[]) for (const w of [1, 0]) expect(ALL.some((x) => x.k === k && x.won === w) || own.includes(k) || own.includes(`${k} ${w}`), `${k} ${w}`).toBe(true);
    expect(new Set(ALL.map((x) => x.f.title)).size).toBe(ALL.length);
  });
  it('is short enough to be read whole, and its answers differ', () => {
    for (const { k, won, f } of ALL) {
      const t = f.text('L. Cornelius Lentulus', 'P. Mucius Scaevola'), opts = f.opts('L. Cornelius Lentulus', 'P. Mucius Scaevola'), at = `${k} ${won}`;
      expect(wordCount(t), at).toBeLessThanOrEqual(54); expect(opts.length, at).toBe(3); expect(opts.some((o) => !o.dues.pay), at).toBe(true);
      expect(new Set(opts.map((o) => JSON.stringify(o.dues))).size, at).toBe(3);
      for (const o of opts) { expect(o.then, at).not.toMatch(/[.!]$/); expect(Object.keys(o.dues).length, at).toBeGreaterThan(0); }
    }
  });
  it('the hint tells what the answer does, for a man of the lists and for a man of the street', () => {
    for (const listed of [true, false]) for (const { k, won } of ALL) for (const i of [0, 1, 2]) {
      const s = life(), p = man(s), c = { k, won, f: shortName(p), x: shortName(p), ...(listed ? { foe: p.id } : {}) }, at = `${k} ${won} ${i} ${listed}`;
      s.player.popularity = 50; s.player.stress = 50; s.people[s.playerId].dignitas = 50; s.player.influence = 5; p.opinion = 0;
      expect(E.options[i].blocked!(s, c), at).toBeNull();
      const hint = E.options[i].hint!(s, c), was = { m: s.player.money, o: p.opinion, st: s.player.stress }; if (!listed) expect(hint, at).not.toMatch(/opinion/);
      const told = E.options[i].effect(s, c); expect(told, at).not.toMatch(/undefined|NaN/);
      const m = /([+−])([\d,]+) denarii/.exec(hint); expect(s.player.money - was.m, at).toBe(m ? (m[1] === '−' ? -1 : 1) * Number(m[2].replace(/,/g, '')) : 0);
      const o = /opinion ([+−])(\d+)/.exec(hint); expect(p.opinion - was.o, at).toBe(o ? (o[1] === '−' ? -1 : 1) * Number(o[2]) : 0);
      const st = /tress ([+−])(\d+)/.exec(hint); expect(s.player.stress - was.st, at).toBe(st ? (st[1] === '−' ? -1 : 1) * Number(st[2]) : 0);
    }
  });
  it('comes when the contest is over, once, and has gone when he is somewhere else', () => {
    const s = life(), p = man(s);
    s.player.certamen = { key: 'fortune', foe: p.id, at: 0, until: 99, last: '', b: { t: 'market', price: [5, 5, 5, 5], mine: [0, 0, 0, 0], his: [0, 0, 0, 0], gain: 9, hisGain: 0, plan: { sell: true, i: 0 }, tide: [0, 0, 0, 0], know: [], unit: 1 } } as never;
    finish(s, s.player.certamen!, true); expect(s.pending.filter((x) => x.eventId === 'cert_finis')).toHaveLength(1);
    const pe = s.pending.find((x) => x.eventId === 'cert_finis')!; expect(E.valid!(s, pe.ctx)).toBe(true); expect(E.title(s, pe.ctx)).toBe('The Names of the Mules');
    s.player.inRome = false; expect(E.valid!(s, pe.ctx)).toBe(false); s.player.inRome = true;
    s.pending = [pe]; expect(resolveEvent(s, 2)).toMatch(/hammer/); expect(s.pending).toHaveLength(0);
    expect(there(s, FINES.army!.won!)).toBe(false); expect(there(s, FINES.recall!.won!)).toBe(false);
  });
  it('a man who is only spoken of is not in the picture', () => {
    const s = life(), p = man(s), n = shortName(p);
    for (const { k, won, f } of ALL) expect(presentIn('cert_finis', f.text(n, n), [p], () => true).length, `${k} ${won}`).toBe(f.gone ? 0 : 1);
  });
  it('each stands on its own ground', () => {
    const s = life(), p = man(s);
    for (const { k, won, f } of ALL) if (f.at === 'rome') { const c = { k, won, f: shortName(p), x: shortName(p) }; expect(placeFor(s, { id: 'cert_finis', title: E.title(s, c), text: E.text(s, c) } as never), `${k} ${won}`).toBe(f.place); }
  });
});
