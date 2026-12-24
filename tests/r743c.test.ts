// R743: in the front rank too nobody is told what comes. An arm is up, and he looks between two men; whom he strikes is found out
// when he strikes. What is shown as the chance is made of what can be seen, and comes true as often as it says.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { deeds, doDeed, fightOn, hurtOf, meant, newOrdo, rashDeed, talkOf, wiseDeed, type At, type Deed, type Ordo } from '../src/engine/ordo';
import { rand } from '../src/engine/rng';
import type { GameState } from '../src/engine/types';

const S = (k: number): GameState => ({ rng: k * 7919 + 1 }) as GameState;
const set = { sword: 0.5, pull: 0.5, health: 80, names: ['A', 'B', 'C', 'D', 'E', 'F', 'G'] };
const start = (k: number, more = {}): Ordo => newOrdo(S(k), { ...set, tide: k % 2 ? 0.5 : -0.5, ...more });
type How = (s: GameState, o: Ordo) => Deed;
const wise: How = (_s, o) => wiseDeed(o);

describe('whom he will strike', () => {
  it('is guessed at, and is hardly ever certain', () => {
    let arms = 0, sure = 0, top = 0, right = 0, told = 0;
    for (let k = 0; k < 500; k++) { const s = S(k), o = start(k); while (!o.over) { for (const f of o.foes) if (f.look === 'raise') { const l = (['me', 'left', 'right'] as At[]).sort((x, y) => meant(f, y) - meant(f, x)); arms++; top += meant(f, l[0]); if (meant(f, l[0]) > 0.95) sure++; if (f.at === l[0]) right++; if (f.eye!.length === 2) told++; } doDeed(s, o, wiseDeed(o)); } }
    if (process.env.SHOW) console.log('arms', arms, 'top', top / arms, 'right', right / arms, 'sure', sure / arms);
    expect(sure / arms).toBeLessThan(0.02); expect(Math.abs(right - top) / arms).toBeLessThan(0.03); expect(right / arms).toBeLessThan(0.75); expect(right / arms).toBeGreaterThan(0.5); expect(told / arms).toBeGreaterThan(0.99);
  });
  it('the chance that is shown comes true as often as it says, and does not give him away', () => {
    for (const d of ['shield', 'foe1', 'left', 'shove'] as Deed[]) {
      let said = 0, hit = 0, n = 0; const apart: number[] = [0, 0], many: number[] = [0, 0];
      for (let k = 0; k < 2500; k++) { const s = S(k), o = start(k); for (let q = k % 3; q > 0 && !o.over; q--) doDeed(s, o, rashDeed(s, o)); if (o.over || !deeds(o).includes(d)) continue; const p = hurtOf(o, d), at = o.foes.some((f) => f.look === 'raise' && f.at === 'me') ? 1 : 0; apart[at] += p; many[at]++; said += p; n++; rand(s); const w = o.wounds; doDeed(s, o, d); if (o.wounds > w || o.dead) hit++; }
      if (process.env.SHOW) console.log(d, said / n, hit / n, apart[0] / many[0], apart[1] / many[1]);
      expect(Math.abs(said - hit) / n, d).toBeLessThan(0.035); expect(apart[1] / many[1] - apart[0] / many[0], `${d} tells`).toBeLessThan(0.16);
    }
  });
  it('they have eyes too: who always does the same is struck at where he is open', () => {
    const at = (how: How): number => { let me = 0, all = 0; for (let k = 0; k < 500; k++) { const s = S(k), o = start(k, { of: 9 }); while (!o.over) { if (o.turn > 4) for (const f of o.foes) if (f.look === 'raise') { all++; if (f.at === 'me') me++; } doDeed(s, o, how(s, o)); } } return me / all; };
    const behind = at(() => 'shield'), sword = at((_s, o) => (deeds(o).includes('foe1') ? 'foe1' : 'foe0')); if (process.env.SHOW) console.log('struck at: shield', behind, 'sword', sword);
    expect(behind).toBeLessThan(sword - 0.12);
  });
  it('to look is still worth it, and two such hours are not alike', () => {
    const mean = (how: How) => { let t = 0; for (let k = 0; k < 600; k++) { const s = S(k); t += talkOf(fightOn(s, start(k), how)); } return t / 600; };
    const good = mean(wise), rash = mean(rashDeed); if (process.env.SHOW) console.log('wise', good, 'rash', rash); expect(good).toBeGreaterThan(rash + 12);
    const seen = new Set(Array.from({ length: 40 }, (_, k) => { const s = S(k + 900), o = start(5); const l: string[] = []; while (!o.over) { const d = wiseDeed(o); l.push(`${d}${o.foes.map((f) => f.at ?? '-').join('')}`); doDeed(s, o, d); } return l.join(' '); })); expect(seen.size).toBeGreaterThan(36);
  });
  it('a fight that was begun before there were such looks still goes on', () => {
    const o = start(3); for (const f of o.foes) { delete f.eye; delete f.b; } delete o.ways; const s = S(9); expect(hurtOf(o, 'shield')).toBeGreaterThanOrEqual(0); while (!o.over) doDeed(s, o, wiseDeed(o)); expect(o.over).toBeTruthy();
  });
});
