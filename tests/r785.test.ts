import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { warOf, WARS } from '../src/data/conquest';
import { openWar } from '../src/engine/conquest/begin';
import { morning } from '../src/engine/conquest/ask';
import { meets } from '../src/engine/conquest/read';
import { canGo, march, MOST_ARMIES, newConquest, settleFight } from '../src/engine/conquest/rules';
import { armiesOf, held, near, other, type Conquest } from '../src/engine/conquest/state';
import { TWISTS } from '../src/engine/conquest/twists';
import { MANNERS } from '../src/data/conquest/manners';

// What the history buyer of the sixth round named (R785).
const plainWar = WARS.find((w) => !TWISTS[w.id]?.goal && !w.finale && Object.keys(w.places).length >= 12)!;
const open = (seed = 7): Conquest => { const c = openWar(plainWar.id, 0, 'even', seed); c.asks = []; return c; };
describe('a war that is decided', () => {
  const hold = (c: Conquest, share: number): void => { const l = Object.keys(c.towns), n = Math.ceil(l.length * share); l.forEach((k, i) => { c.towns[k].owner = i < n ? c.me : other(c.me); }); };
  it('ends when three places in four have been held for four turns, and it is said two turns before', () => {
    const c = open(); hold(c, 0.8); delete c.fresh; c.heard = []; c.silver = [30, 0]; for (const a of armiesOf(c, other(c.me)).slice(1)) c.armies.splice(c.armies.indexOf(a), 1);
    c.turn = Math.max(7, Math.round(c.of * 0.375)); const at: number[] = []; let warned = 0;
    for (let i = 0; i < 6 && !c.asks!.some((x) => x.id === 'peace'); i++) { c.news = []; c.asks = c.asks!.filter((x) => x.id === 'peace'); morning(c); if (c.news.some((n) => /^Two turns more/.test(n.text))) warned = i + 1; at.push(c.grip ?? 0); c.turn++; }
    expect(c.asks!.some((x) => x.id === 'peace')).toBe(true); expect(at.length).toBe(4); expect(warned).toBe(2);
  });
  it('and not when the places are lost again', () => {
    const c = open(); hold(c, 0.8); c.turn = 12; morning(c); morning(c); expect(c.grip).toBeGreaterThan(0); hold(c, 0.5); c.turn++; c.heard = []; morning(c); expect(c.grip).toBe(0);
  });
});
describe('the offer of a march', () => {
  it('names whoever could stand against him there, and never an army that is there already or cannot come', () => {
    let named = 0;
    for (const w of WARS) for (const seed of [3, 11]) for (const me of [0, 1] as const) { const c = openWar(w.id, me, 'even', seed); for (const a of armiesOf(c, me)) for (const g of canGo(c, a)) { const before = JSON.stringify(c), m = meets(c, a, g.to); expect(JSON.stringify(c)).toBe(before); if (!m) continue; named++; expect(m.who.side).toBe(other(me)); expect(m.who.at).not.toBe(g.to); expect(m.p).toBeGreaterThanOrEqual(0); expect(m.p).toBeLessThanOrEqual(1); expect(canGo(c, { ...m.who, steps: 1 }).some((x) => x.to === g.to)).toBe(true); } }
    expect(named).toBeGreaterThan(5);
  });
});
describe('a landing that is beaten', () => {
  // Rome on the coast of Africa, every road and every near port Carthaginian, and Hannibal comes out against it
  const lost = (ships: [number, number]): Conquest => {
    const c = newConquest('sicily', 0, 'even', 4); c.turn = 12; c.ships = ships; const by = near(c, 'aspis').map((n) => n.to); for (const k of Object.keys(c.towns)) c.towns[k].owner = k === 'aspis' || k === 'carthago' || by.includes(k) ? 1 : 0;
    const [r] = armiesOf(c, 0), [h] = armiesOf(c, 1), band = () => ({ k: 'foot' as const, men: 100, vet: 1 }); c.armies = [r, h]; r.units = Array.from({ length: 8 }, band); h.units = Array.from({ length: 8 }, band); r.at = 'aspis'; h.at = 'carthago'; h.steps = 1; c.phase = 'his'; c.queue = [h.id];
    march(c, h, 'aspis'); expect(c.fight?.at).toBe('aspis'); settleFight(c, 0); return c;
  };
  it('is taken off by its ships with half its bands, if they hold the sea', () => { const c = lost([6, 1]), r = armiesOf(c, 0)[0]; expect(r).toBeDefined(); expect(r.units.length).toBeGreaterThan(0); expect(r.units.length).toBeLessThanOrEqual(4); expect(c.towns[r.at].owner).toBe(0); expect(c.news.some((n) => /^The ships take .* with half his men$/.test(n.text))).toBe(true); });
  it('and is lost, if they do not', () => { const c = lost([1, 6]); expect(armiesOf(c, 0)).toHaveLength(0); });
});
it('what is said of a man who likes hunger does not say that he never fights', () => { for (const [, l] of Object.values(MANNERS)) if (l) expect(l).not.toMatch(/will not give battle/); expect(MOST_ARMIES).toBeGreaterThan(0); expect(held(open(), 0).length).toBeGreaterThan(0); expect(warOf(plainWar.id)).toBe(plainWar); });
