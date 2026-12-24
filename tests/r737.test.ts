// How a war looks and sounds (R737): what stands on the map can be read, two lines that fight never pass through one another,
// bands can be counted, the story of the war is kept with it, and nothing moves for whoever wants it still.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WARS } from '../src/data/conquest';
import { giveOrder, ordersFor, takeTurn, type Order } from '../src/engine/acies';
import { setField } from '../src/engine/conquest/proelium';
import { newConquest, settleFight } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';
import { dice, other, placeOf, sideOf, type Conquest, type Unit } from '../src/engine/conquest/state';
import { newNavalia, signalsFor, takeTurn as seaTurn } from '../src/engine/navalia';
import type { FoeLook } from '../src/engine/stage';
import { planOf } from '../src/ui/fieldArt';
import { sheetOf } from '../src/ui/conquestArt';
import { FADE_IN, type Rig } from '../src/ui/sound';
import { endKind, endPlate } from '../src/ui/warEnd';
import { called, ranked } from '../src/ui/warField';
import { crowded, layMap, type MapTown } from '../src/ui/warMap';
import { block, shown } from '../src/ui/warMen';
import { before, meeting, moves, SHOW_MS, touch } from '../src/ui/warPlay';
import { chiefFace, muster, type Host } from '../src/ui/warScene';
import { seaBefore, seaLand, seaMeeting, squadron } from '../src/ui/warSea';
import { CUE_LIMIT, sing, themeOf, WAR_CUES } from '../src/ui/warSound';
import { deedsOf, fates, lineOf, remember } from '../src/ui/warStory';
import { farTown, wallKind } from '../src/ui/warWalls';

const clean = (s: string) => { expect(s).not.toMatch(/NaN|undefined|Infinity/); return s; };
const count = (s: string, x: string) => s.split(x).length - 1;

describe('R737: the map can be read', () => {
  const townsOf = (c: Conquest, wide: number, high: number): MapTown[] => {
    const w = WARS.find((x) => x.id === c.war)!, s = sheetOf(w), k = Math.min(wide / s.core[2], high / s.core[3]);
    return Object.keys(c.towns).map((t) => ({ k: t, x: s.at[t][0] * k, y: s.at[t][1] * k, nw: placeOf(c, t).name.length * 8.4, half: 20 }));
  };
  const men = (c: Conquest) => c.armies.map((a) => ({ id: a.id, at: a.at, w: 118, h: 58, thin: Math.max(46, a.chief.name.split(' ').pop()!.length * 7.6) }));
  it('no name and no army covers another as a war begins, whichever war it is', () => {
    for (const w of WARS) { const c = newConquest(w.id, 0, 'even', 7), t = townsOf(c, 1366, 620); expect(crowded(layMap(t, men(c)), t), w.id).toBe(0); }
  });
  it('the worst turn anybody has met: four armies about Alesia, Bibracte, Gergovia and Vienna', () => {
    const c = newConquest('gaul', 0, 'even', 11), U = (n: number): Unit[] => Array.from({ length: n }, () => ({ k: 'foot' as const, men: 90, vet: 0 })), A = (id: number, side: 0 | 1, at: string, n: number, name: string) => ({ ...c.armies[0], id, side, at, units: U(n), chief: { ...c.armies[0].chief, name } });
    c.armies = [A(50, 0, 'gergovia', 3, 'Labienus'), A(51, 1, 'alesia', 7, 'Boduognatus'), A(52, 1, 'bibracte', 7, 'Commius'), A(53, 1, 'vienna', 8, 'Divico')];
    const t = townsOf(c, 1366, 620), l = layMap(t, men(c)); expect(crowded(l, t)).toBe(0); expect(Object.keys(l.armies)).toHaveLength(4); expect(Object.keys(l.names)).toHaveLength(t.length);
    // each stands nearer to its own town than to any other
    for (const a of c.armies) { const b = l.armies[a.id], d = (q: MapTown) => Math.hypot(b.x + b.w / 2 - q.x, b.y + b.h / 2 - q.y + 12), own = t.find((q) => q.k === a.at)!; expect(t.filter((q) => q !== own && d(q) < d(own) - 14), a.chief.name).toHaveLength(0); }
  });
});

describe('R737: a turn as it is shown', () => {
  it('lasts two to four seconds, and not at all where nothing may move', () => { expect(SHOW_MS).toBeGreaterThanOrEqual(2000); expect(SHOW_MS).toBeLessThanOrEqual(4000); expect(moves()).toBe(false); });
  it('lines that meet stop at each other, on the wide sheet and on the narrow one', () => {
    for (const w of WARS) for (const tall of [false, true]) {
      const c = newConquest(w.id, 0, 'even', 3), mine = c.armies.find((a) => a.side === 0)!, his = c.armies.find((a) => a.side === 1)!; his.at = mine.at; c.fight = { kind: 'field', at: mine.at, from: mine.at, attack: true, garr: 0, mine: mine.id, foe: his.id, p: 0.5, used: [], hisUsed: [] } as never;
      const a = setField(c, c.fight!), p = planOf(a.mine.length, tall); let met = 0;
      for (let k = 0; k < 8 && !a.over; k++) {
        let given: Order[] = []; for (let i = 0; i < a.mine.length; i++) { const l = ordersFor(a, i); if (l.length) given = giveOrder(a, given, l[(k + i) % l.length]); }
        const was = before(a, given), m = meeting(p, was); m.met.forEach((yes, i) => { if (!yes || was.orders.some((o) => o.act === 'wheel' && o.lane === i) || was.plan.some((q) => q.to === i || (q.to !== undefined && was.plan[i] === q))) return; met++; expect(m.mine[i].y - m.foe[i].y).toBeGreaterThanOrEqual(touch(p) - 1); });
        for (const l of [...m.mine, ...m.foe]) expect(Number.isFinite(l.x + l.y)).toBe(true); takeTurn(dice(c), a, given);
      }
      expect(met, w.id).toBeGreaterThan(0);
    }
  });
  it('ships too: a ram stops at the bow it meets', () => {
    for (const tall of [false, true]) for (let seed = 1; seed < 6; seed++) {
      const s = { rng: seed * 7919 }, g = newNavalia(s, { p: 0.5, way: 'rowers', shallows: seed % 2 === 0 }), p = planOf(5, tall);
      for (let k = 0; k < 6 && !g.over; k++) {
        const given = [signalsFor(g, k % 5), signalsFor(g, (k + 2) % 5)].flatMap((l, i) => (l.length ? [l[(k + i) % l.length]] : [])), was = seaBefore(g, given), m = seaMeeting(p, was);
        m.met.forEach((yes, i) => { if (yes && !was.locked[i] && m.mine[i].turn === 0 && m.foe[i].turn === 0) expect(m.mine[i].y).toBeGreaterThan(m.foe[i].y); }); seaTurn(s, g, given);
        g.mine.forEach((b, i) => clean(squadron(p, b, i, false, false))); g.foe.forEach((b, i) => clean(squadron(p, b, i, true, true)));
      }
      clean(seaLand(p, g.shallows, seed, { name: 'Carthago', walls: 'punic' }));
    }
  });
});

describe('R737: eight bands look like eight', () => {
  const units = [['foot', 2], ['foot', 0], ['foot', 1], ['guard', 0], ['foot', 0], ['horse', 0], ['horse', 2], ['light', 0]].map(([k, vet]) => ({ k: k as string, vet: vet as number, name: k === 'horse' ? 'Roman horse' : 'Legionaries' }));
  it('every band stands somewhere in the line, once', () => { for (const reserve of [true, false]) for (const lanes of [3, 5]) { const r = ranked(units, lanes, reserve); expect(r.lanes.reduce((a, b) => a + b, 0) + r.reserve + r.light).toBe(8); expect(r.who.map((l) => l.length)).toEqual(r.lanes); } });
  it('each has its own standard, and the body thins out as it loses men', () => {
    const b = { kit: { look: 'romans' as const, year: -200, side: 'our' as const }, w: 216, h: 74, str: 100, back: true, seed: 5, signs: true }; for (const n of [1, 2, 3]) expect(count(clean(block({ ...b, bands: n })), 'wm-flag')).toBe(n);
    const left = [100, 70, 40, 15].map((str) => shown({ ...b, str })[0]); left.reduce((a, x) => { expect(x).toBeLessThan(a); return x; }, 1e6);
  });
  it('veterans are called by name', () => { expect(called([{ name: 'Legionaries', vet: 2 }, { name: 'Triarii', vet: 0 }])).toEqual([['veteran legionaries', true], ['Triarii', false]]); expect(called([{ name: 'The Tenth', vet: 2 }])).toEqual([['the Tenth, veterans', true]]); expect(called([{ name: 'Velites', vet: 0 }, { name: 'Velites', vet: 1 }])).toEqual([['2 Velites', false]]); });
});

describe('R737: the eve, the end, and what is told of it', () => {
  const host = (look: FoeLook, n: number): Host => ({ look, bands: Array.from({ length: n }, (_, i) => ({ k: (['foot', 'horse', 'guard', 'light', 'beasts'] as const)[i % 5], men: 90 })), man: () => '<path d="M0 0v-90"/>', chief: () => '<path d="M0 0v-140"/>' });
  it('is drawn for every people, on every ground, before and after, on land and at sea and under a wall', () => {
    for (const look of ['romans', 'punic', 'tribes', 'pikes', 'mailed', 'riders', 'dacians'] as FoeLook[]) for (const ground of ['plain', 'hills', 'forest', 'river', 'desert', 'marsh']) for (const end of [undefined, 'won', 'lost'] as const) {
      const v = { look: { ground, foe: look, age: 'cohort', year: -58, winter: ground === 'forest' } as never, us: host('romans', 8), them: host(look, 6), town: 'Alesia', ...(end ? { end } : {}) }; clean(muster(v)); if (ground === 'plain') { clean(muster({ ...v, wall: 'them' })); clean(muster({ ...v, wall: 'us' })); clean(muster({ ...v, sea: { ships: [3, 2], lost: end ? [1, 2] : [0, 0] } })); }
    }
  });
  it('walls are known by their town and its people', () => { expect(['Gergovia', 'Syracusae', 'Roma', 'Carthago', 'Palmyra'].map((name) => wallKind({ name, look: 'romans' }))).toEqual(['gallic', 'greek', 'roman', 'punic', 'east']); expect(wallKind({ look: 'dacians' })).toBe('dacian'); expect(farTown('roman', 'Roma', 1, -218)).not.toBe(farTown('roman', 'Roma', 1, -58)); });
  it('a face stays the same for the same man, and the shaven are shaven', () => { const a = chiefFace('Julius Caesar', 'romans', -58, [160, 40, 30]); expect(chiefFace('Julius Caesar', 'romans', -58, [160, 40, 30])).toEqual(a); expect(a.beard).toBeUndefined(); expect(a.face).toMatch(/^m_\d+_[012]_[a-e]$/); });
  it('battles are kept with the war, and a war without any still opens', () => {
    const c = newConquest('hannibal', 0, 'even', 4), old = unpack(pack(c))!; expect(deedsOf(old)).toEqual([]);
    const mine = c.armies.find((a) => a.side === 0)!, his = c.armies.find((a) => a.side === 1)!; his.at = mine.at; c.fight = { kind: 'field', at: mine.at, from: mine.at, attack: true, garr: 0, mine: mine.id, foe: his.id, p: 0.5, used: [], hisUsed: [] } as never;
    const f = c.fight!, r = settleFight(c)!; remember(c, f, r, c.turn, mine.chief.name, his.chief.name, [mine.units.length, his.units.length]); const back = unpack(pack(c))!; expect(deedsOf(back)).toHaveLength(1); expect(deedsOf(back)[0].at).toBe(r.at);
    for (const kind of ['field', 'siege', 'sea'] as const) for (const won of [true, false]) for (const attack of [true, false]) expect(lineOf(c, { ...deedsOf(c)[0], kind, won, attack }).split(' ').length).toBeLessThanOrEqual(12);
  });
  it('every general has an end, and a true one has its year', () => {
    for (const w of WARS) for (const me of [0, 1] as const) { const c = newConquest(w.id, me, 'even', 2), l = fates(c), names = [sideOf(c, me).general.name, sideOf(c, other(me)).general.name]; for (const n of names) expect(l.some((x) => x.name === n && x.general && x.here), n).toBe(true); for (const x of l) { expect(x.here.split(' ').length).toBeLessThanOrEqual(12); if (x.truth) expect(x.truth).toMatch(/(\d+ BC|AD \d+|203 BC)$/); }
      c.phase = 'over'; for (const won of [0, 1] as const) { c.won = won; clean(endPlate(c)); expect(['triumph', 'entry', 'flight']).toContain(endKind(c)); if (won !== me) expect(endKind(c)).toBe('flight'); } if (sideOf(c, other(me)).look === 'romans') { c.won = me; expect(endKind(c)).not.toBe('triumph'); } }
  });
});

describe('R737: what a war sounds like', () => {
  /** a stand-in for the browser's sound that takes no nonsense, and remembers when the last voice stops */
  const fake = () => {
    let last = 0; const num = (...x: unknown[]) => { for (const v of x) if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) throw new Error(`bad number ${String(v)}`); };
    const param = () => ({ value: 0, setValueAtTime: (_v: number, t: number) => num(t), linearRampToValueAtTime: (_v: number, t: number) => num(t), exponentialRampToValueAtTime: (v: number, t: number) => { num(v, t); if (!v) throw new Error('to nothing'); }, setTargetAtTime: (_v: number, t: number, k: number) => num(t, k), cancelScheduledValues: num });
    const node = (): object => ({ gain: param(), frequency: param(), Q: param(), detune: param(), pan: param(), playbackRate: param(), connect: () => undefined, disconnect: () => undefined, start: num, stop: (t: number) => { num(t); last = Math.max(last, t); } });
    const buffer = (_c: number, n: number, sr: number) => ({ duration: n / sr, length: n, getChannelData: () => new Float32Array(n) });
    const ctx = { sampleRate: 8000, currentTime: 0, createGain: node, createBiquadFilter: node, createOscillator: node, createBufferSource: node, createStereoPanner: node, createBuffer: buffer };
    return { rig: { ctx, sfx: { dry: node(), send: node() }, noise: buffer(1, 16000, 8000), plucks: new Map() } as unknown as Rig, last: () => last };
  };
  it('each sound ends in its time, for every people', () => { expect(FADE_IN).toBeGreaterThan(0); for (const look of ['romans', 'punic', 'tribes', 'pikes', 'mailed'] as FoeLook[]) for (const k of WAR_CUES) { const f = fake(); sing(f.rig, k, 0, look); expect(f.last(), `${k} ${look}`).toBeGreaterThan(0.2); expect(f.last(), `${k} ${look}`).toBeLessThanOrEqual(CUE_LIMIT[k] + 0.12); } });
  it('no two peoples share a theme', () => { expect(new Set((['romans', 'punic', 'tribes', 'pikes', 'mailed'] as FoeLook[]).map(themeOf)).size).toBe(5); });
});

describe('R737: still for whoever wants it still', () => {
  const css = readFileSync(new URL('../src/ui/war.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes [\w-]+ \{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  it('whatever moves by itself has its rule to stop', () => {
    const stops = [...css.matchAll(/html\[data-still\]([^{]*)\{/g)].map((m) => m[1]).join(' '), low = [...css.matchAll(/prefers-reduced-motion: reduce\) \{([^}]*)\}/g)].map((m) => m[1]).join(' ');
    const moving = new Set([...css.matchAll(/([^{}]+)\{[^{}]*\banimation:(?! none)[^{}]*\}/g)].flatMap((m) => [...m[1].matchAll(/\.((?:wm|wl|ww|ws|wv|cq)-[\w-]+)/g)].slice(-1).map((x) => x[1])));
    expect(moving.size).toBeGreaterThan(8); const parent: Record<string, string> = { 'cq-old-hold': 'cq-shift', 'cq-stroke': 'cq-shift' };
    for (const k of moving) { const name = parent[k] ?? k; expect(stops, k).toContain(`.${name}`); expect(low, k).toContain(`.${name}`); }
  });
});
