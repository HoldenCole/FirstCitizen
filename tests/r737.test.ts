// How a war looks and sounds (R737): what stands on the map can be read, two lines that fight never pass through one another,
// bands can be counted, the story of the war is kept with it, and nothing moves for whoever wants it still.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WARS } from '../src/data/conquest';
import { BATTLES } from '../src/data/conquest/battles';
import { giveOrder, ordersFor, takeTurn, wiseOrders, type Body, type Land, type Order } from '../src/engine/acies';
import type { Pugna } from '../src/engine/pugna';
import { fieldTurn, newGreat, overOf, seaTurn } from '../src/engine/conquest/pugnae';
import { act, foretell, handOver, hisStep, spendWell } from '../src/engine/conquest/foe';
import { setField } from '../src/engine/conquest/proelium';
import { newConquest, settleFight } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';
import { dice, other, placeOf, sideOf, type Conquest, type Unit } from '../src/engine/conquest/state';
import { newNavalia, signalsFor, takeTurn as rowTurn, wiseSignals } from '../src/engine/navalia';
import type { FoeLook } from '../src/engine/stage';
import { planOf } from '../src/ui/fieldArt';
import { sheetOf } from '../src/ui/conquestArt';
import { lookFor } from '../src/ui/conquestBattles';
import { wordsOf } from '../src/ui/conquestBattlesArt';
import { givesWord } from '../src/ui/fieldGame';
import { FADE_IN, type Rig } from '../src/ui/sound';
import { endKind, endPlate } from '../src/ui/warEnd';
import { bodyOf, called, ranked, stood } from '../src/ui/warField';
import { dustBank, fieldLand } from '../src/ui/warLand';
import { surname } from '../src/ui/conquestKit';
import { signRoom } from '../src/ui/conquestSigns';
import { crowded, layMap, type Box, type MapTown } from '../src/ui/warMap';
import { block, shown } from '../src/ui/warMen';
import { before, meeting, moves, SHOW_MS, touch } from '../src/ui/warPlay';
import { chiefFace, muster, type Host } from '../src/ui/warScene';
import { seaBefore, seaLand, seaMeeting, seaPlan, squadron } from '../src/ui/warSea';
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
    for (const w of WARS) { const c = newConquest(w.id, 0, 'even', 7), t = townsOf(c, 1366, 620); expect(crowded(layMap(t, men(c)), t), w.id).toBeLessThan(40); }
  });
  /** what is read over something else: words on words, and words on another town. Any place where he stands may have a chance beside its name. */
  const muddled = (c: Conquest, phone: boolean): string[] => {
    const hit = (a: Box, b: Box) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)), out: string[] = [];
    const w = WARS.find((x) => x.id === c.war)!, s = sheetOf(w), k = phone ? 8.6 / s.u : Math.max(8.6 / s.u, Math.min(1366 / s.core[2], 572 / s.core[3])), size = Math.max(0.082 * s.u, Math.min(0.13 * s.u, 1.12 / k)), fig = size * 0.37 * k, say = (a: (typeof c.armies)[number]) => (surname(a.chief.name).length + 2) * 7.6;
    const t: MapTown[] = Object.entries(w.places).map(([q, p]) => ({ k: q, x: (s.at[q][0] - s.box[0]) * k, y: (s.at[q][1] - s.box[1]) * k, nw: p.name.length * (phone ? 7.5 : 8.4) + 4 + (c.armies.some((a) => a.at === q && a.side !== c.me) ? 34 : 0), half: size * k * 25, ...signRoom(p, (s.at[q][0] - s.box[0]) * k, (s.at[q][1] - s.box[1]) * k, size * k), ...(p.tag ? { tag: p.tag } : {}) }));
    const l = layMap(t, c.armies.map((a) => ({ id: a.id, at: a.at, w: Math.max(say(a), 210 * fig), thin: Math.max(say(a), 112 * fig), h: 112 * fig + 17 })), { x: s.core[0] * k, y: s.core[1] * k, w: s.core[2] * k, h: s.core[3] * k });
    const words = [...Object.entries(l.names).map(([q, b]) => ({ q, b })), ...c.armies.map((a) => { const b = l.armies[a.id], z = say(a); return { q: '', b: { x: b.x + (b.w - z) / 2, y: b.y + b.h - 16, w: z, h: 15 } }; })];
    words.forEach((A, i) => { for (const B of words.slice(i + 1)) if (hit(A.b, B.b) > 0) out.push(`${c.war} ${c.turn} ${phone}: ${A.q} and ${B.q}`); if (A.q) for (const z of t) if (z.k !== A.q && hit(A.b, { x: z.x - z.half * 0.7, y: z.y - z.half * 1.1, w: z.half * 1.4, h: z.half }) > 60) out.push(`${c.war} ${c.turn} ${phone}: ${A.q} on the town ${z.k}`); for (const z of t) if (z.sign && hit(A.b, z.sign) > 40) out.push(`${c.war} ${c.turn} ${phone}: ${A.q || 'a leader'} on the sign of ${z.k}`); });
    // on a page the whole war is in sight, and so must every word be
    if (!phone) for (const A of words) if (A.b.x < s.core[0] * k - 1 || A.b.y < s.core[1] * k - 1 || A.b.y + A.b.h > (s.core[1] + s.core[3]) * k + 1) out.push(`${c.war} ${c.turn}: ${A.q || 'a leader'} off the map`);
    return out;
  };
  it('no word lies on another word or on another town as a war begins, whichever, from either side, on a page or on a phone', () => { for (const w of WARS) for (const me of [0, 1] as const) for (const phone of [false, true]) expect(muddled(newConquest(w.id, me, 'even', 7), phone)).toEqual([]); });
  it('nor later, when armies stand about one town', () => {
    let maps = 0; const bad: string[] = [];
    for (const w of WARS) { const c = newConquest(w.id, 0, 'even', 21), fight = () => { while (c.fight) settleFight(c); }; foretell(c);
      for (let k = 0; k < 14 && c.phase !== 'over'; k++) { spendWell(c, c.me, 'even'); for (const a of [...c.armies]) if (a.side === c.me && c.phase === 'mine' && c.armies.includes(a)) { act(c, a, 'even'); fight(); } for (const phone of [false, true]) { bad.push(...muddled(c, phone)); maps++; } if (c.phase === 'mine') handOver(c); for (let q = 0; q < 60 && c.phase === 'his'; q++) { hisStep(c); fight(); } } }
    expect(maps).toBeGreaterThan(150); expect(bad).toEqual([]);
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
        m.met.forEach((yes, i) => { if (yes && !was.locked[i] && m.mine[i].turn === 0 && m.foe[i].turn === 0) expect(m.mine[i].y).toBeGreaterThan(m.foe[i].y); }); rowTurn(s, g, given);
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
  it('two men of one name keep their own ends', () => { const end = (war: Conquest['war']) => { const c = newConquest(war, 0, 'even', 2) as Conquest & { told?: unknown }; c.told = [{ kind: 'field', at: Object.keys(c.towns)[0], turn: 1, won: true, attack: true, me: 'X', him: 'Domitius Ahenobarbus' }]; return fates(c).find((x) => x.name === 'Domitius Ahenobarbus')?.truth; }; expect(end('pharsalus')).toContain('48 BC'); expect(end('actium')).toContain('31 BC'); });
  it('every general has an end, and a true one has its year', () => {
    for (const w of WARS) for (const me of [0, 1] as const) { const c = newConquest(w.id, me, 'even', 2), l = fates(c), names = [sideOf(c, me).general.name, sideOf(c, other(me)).general.name]; for (const n of names) expect(l.some((x) => x.name === n && x.general && x.here), n).toBe(true); for (const x of l) { expect(x.here.split(' ').length).toBeLessThanOrEqual(12); if (x.truth) expect(x.truth).toMatch(/(\d+ BC|AD \d+|203 BC)$/); }
      c.phase = 'over'; for (const won of [0, 1] as const) { c.won = won; clean(endPlate(c)); expect(['triumph', 'entry', 'flight']).toContain(endKind(c)); if (won !== me) expect(endKind(c)).toBe('flight'); } if (sideOf(c, other(me)).look === 'romans') { c.won = me; expect(endKind(c)).not.toBe('triumph'); } }
  });
});

describe('R737: he can be read from the hill', () => {
  it('a fresh body, a tired one, a spent one and a shaken one are four different drawings, foot and horse, of every people', () => {
    const p = planOf(5, false), body = (tired: number, nerve: number, horse: boolean): Body => ({ str: 80, nerve, tired, pos: 0, up: true, q: 1, ...(horse ? { horse: true } : {}) });
    for (const foe of ['romans', 'punic', 'pikes', 'mailed', 'riders', 'dacians', 'hillmen', 'slaves', 'tribes'] as const) for (const horse of [false, true]) for (const his of [true, false]) {
      const look = { foe, us: foe, year: -60, ground: 'plain' } as Pugna['look'], four = [body(10, 85, horse), body(50, 85, horse), body(80, 85, horse), body(10, 20, horse)].map((b) => bodyOf(p, look, b, 1, his));
      four.forEach(clean); expect(new Set(four).size, `${foe} ${horse}`).toBe(4);
    }
  });
});

describe('R737: the great battles in the same pictures', () => {
  it('what each has of its own can be drawn on both sheets, all day long', () => {
    for (const x of BATTLES) for (const me of [0, 1] as const) { const g = newGreat(x.id, me, 'even', 5), look = lookFor(x, me); for (let k = 0; k < 4 && !overOf(g); k++) { const own = wordsOf(g, look); for (const tall of [false, true]) { const p = g.a ? planOf(5, tall) : g.b ? planOf(3, tall) : seaPlan(tall); clean((own.under?.(p) ?? '') + (own.over?.(p, []) ?? '') + (own.over?.(p, [{ act: 'own', lane: 2, at: 1 }]) ?? '')); } if (g.a) fieldTurn(g, wiseOrders(g.a)); else if (g.n) seaTurn(g, wiseSignals(g.n)); else break; } }
  });
  it('the colours of the two sides outrank the dark page, so that Carthage is never red', () => {
    const css = readFileSync(new URL('../src/ui/conquest.css', import.meta.url), 'utf8'), rule = css.match(/([^{}\n]+)\{ --fg-our: var\(--cq-mine\)/)![1], weight = (rule.match(/\.[\w-]+/g) ?? []).length; expect(weight).toBeGreaterThan(2);
    expect(readFileSync(new URL('../src/ui/conquestBattles.css', import.meta.url), 'utf8')).not.toContain('--fg-our: var(--cq-mine)');
  });
  it('Enter gives the word from the field and from the body that is chosen, and chooses any other', () => {
    const on = (lane?: string, key = 'Enter') => ({ key, target: { closest: () => (lane === undefined ? null : { dataset: { lane } }) } }) as unknown as KeyboardEvent;
    expect(givesWord(on(), 2)).toBe(true); expect(givesWord(on('2'), 2)).toBe(true); expect(givesWord(on('1'), 2)).toBe(false); expect(givesWord(on('2', 'a'), 2)).toBe(false);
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

describe('R737 on the grounds of R736', () => {
  const scene = { clime: 'south' as const, ground: 'plain' as const, year: -216 };
  const water = (s: string): [number, number][] => { const d = /<path d="([^"]*)" fill="var\(--fg-water\)"/.exec(s)?.[1] ?? ''; return [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]); };
  it('a river comes from somewhere: over the edge of the sheet, or down from the horizon, and a bridge has water under it', () => {
    for (const tall of [false, true]) { const p = planOf(5, tall), of = (l: Land[]) => water(clean(fieldLand(p, l, scene).back)), top = (w: [number, number][]) => Math.min(...w.map((q) => q[1])), far = p.fy - p.bh;
      const all = of(['ford', 'ford', 'bridge', 'ford', 'ford']); expect(Math.min(...all.map((q) => q[0]))).toBeLessThan(0); expect(Math.max(...all.map((q) => q[0]))).toBeGreaterThan(p.W); expect(top(all)).toBeGreaterThan(p.fy);
      const end = of(['open', 'open', 'open', 'open', 'ford']); expect(Math.max(...end.map((q) => q[0]))).toBeGreaterThan(p.W); expect(top(end)).toBeLessThan(far); expect(Math.min(...end.map((q) => q[0]))).toBeGreaterThan(p.cx(2));
      const mid = of(['open', 'open', 'ford', 'open', 'open']); expect(top(mid)).toBeLessThan(far); expect(mid.filter((q) => q[1] > p.fy + p.bh * 0.5 + 30).every((q) => q[0] > p.cx(1) && q[0] < p.cx(3))).toBe(true);
      expect(water(fieldLand(p, ['open', 'rise', 'open', 'crag', 'open'], scene).back)).toHaveLength(0); }
  });
  it('the dust that hides an army is the same whatever stands in it', () => { for (const tall of [false, true]) { const p = planOf(5, tall); expect(clean(dustBank(p))).toBe(dustBank(p)); expect(count(dustBank(p), 'their-flag')).toBe(7); } });
  it('the bands are drawn where they were put, the best of them named first, and those behind the line are not in it', () => {
    const u = (k: string, vet: number, name: string) => ({ k, vet, name }), s = stood([u('foot', 0, 'new'), u('foot', 2, 'old'), u('horse', 0, 'horse'), u('light', 0, 'slings'), u('foot', 0, 'last')], [2, 2, 4, 1, 5]);
    expect(s.lanes).toEqual([0, 0, 2, 0, 1]); expect(s.reserve).toBe(1); expect(s.light).toBe(1); expect(s.who[2].map((x) => x.name)).toEqual(['old', 'new']);
  });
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
