// R776: in War after war one man of the other side comes again and again, and between two wars a letter waits for an answer.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { duxArmy } from '../src/engine/conquest/duxWar';
import { factumOf } from '../src/engine/conquest/factum';
import { goodRun, newRun, set, settleRun, takeSpoil, takeWay, type Run } from '../src/engine/conquest/iter';
import { unpack } from '../src/engine/conquest/save';
import { answerNote, between2, lastWord, noteOf, NOTES, type LetterId } from '../src/engine/conquest/sworn';
import { armiesOf, other, type Conquest } from '../src/engine/conquest/state';

const copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T, words = (t: string): number => t.trim().split(/\s+/).length;
const ready = (r: Run): Run => { if (r.house.pick) takeWay(r, r.house.pick[0]); while (r.spoils) takeSpoil(r, r.spoils[0]); return r; };
/** a war that is over, and how it went between the two */
function war(r: Run, how: 'fled' | 'beat' | 'kept' | 'none', way = 0, won = true): Conquest {
  ready(r); if (r.note) answerNote(r, way); const c = set(r, 0)!, v = c.dux!.rival!; expect(c, 'a war').toBeTruthy(); if (how !== 'none') c.dux!.met = [{ name: v.name, gift: v.gift, how: how === 'kept' ? 'fled' : how, at: 'Tarentum' }];
  if (how === 'kept') c.held = [{ name: v.name, of: other(c.me) }]; c.phase = 'over'; c.won = won ? c.me : other(c.me); c.how = 'map'; const was = copy(c); settleRun(r); return was;
}
const bands = (c: Conquest, w: 0 | 1): number => armiesOf(c, w).reduce((n, a) => n + a.units.length, 0);

describe('the man who comes again', () => {
  it('is the same man in every war, with the same face, a year older each time', () => {
    for (let s = 0; s < 25; s++) { const r = newRun(s * 97 + 4), first = war(r, 'fled').dux!.rival!.name, face = r.foe!.face, born = r.foe!.born; expect(r.foe!.name).toBe(first); expect(r.house.men.map((m) => m.face[0])).not.toContain(face[0]);
      for (let n = 0; n < 4; n++) { ready(r); if (r.note?.id === 'owed' || r.note?.id === 'kept') break; answerNote(r, 1); const c = set(r, n % 2)!; expect(c.dux!.rival!.name).toBe(first); expect(c.dux!.rival!.face).toEqual(face); expect(unpack(JSON.stringify(c))).toBeTruthy(); const a = armiesOf(c, other(c.me)); expect(a.some((x) => x.chief.name === first || x.aide?.name === first)).toBe(true); c.phase = 'over'; c.won = c.me; c.how = 'map'; settleRun(r); }
      expect(r.foe!.born).toBeLessThan(born); }
  });
  it('counts what has passed between them, and writes last', () => {
    const r = newRun(31); war(r, 'fled', 1); expect(between2(r.foe!)).toBe('You beat him once'); war(r, 'beat', 1); war(r, 'beat', 1, false); expect([r.foe!.us >= 1, r.foe!.him >= 2]).toEqual([true, true]); expect(r.over).toBe(true); expect(r.note).toBeUndefined(); expect(words(lastWord(r.foe!))).toBeLessThanOrEqual(12); expect(goodRun(copy(r))).toBe(true);
  });
  it('gives one thing more to whoever dared him and beat him', () => {
    const r = newRun(55); war(r, 'fled'); expect(r.note!.id).toBe('vow'); ready(r); answerNote(r, 0); const a = copy(r); war(r, 'fled'); expect(r.dared).toBe(true); expect(r.picks).toBe(2); war(a, 'none'); expect(a.dared).toBeUndefined(); expect(a.picks).toBe(1);
  });
});
describe('the letters', () => {
  it('waits for an answer, gives it once, and is the same after a reload', () => {
    const r = newRun(12); war(r, 'fled'); ready(r); expect(r.note).toBeTruthy(); expect(set(r, 0)).toBeUndefined(); const b = copy(r); expect(goodRun(b)).toBe(true); expect(answerNote(r, 0)).toBe(true); expect(answerNote(r, 0)).toBe(false); answerNote(b, 0); expect(JSON.stringify(b)).toBe(JSON.stringify(r)); expect(JSON.stringify(set(b, 0))).toBe(JSON.stringify(set(r, 0)));
  });
  it('never comes twice on a road before all have come', () => { for (let s = 0; s < 12; s++) { const r = newRun(s * 13 + 2), seen: LetterId[] = []; for (let n = 0; n < 9; n++) { war(r, n % 3 ? 'fled' : 'beat', n % 2); if (r.note) { expect(seen, `${seen}`).not.toContain(r.note.id); seen.push(r.note.id); } } expect(seen.length).toBeGreaterThan(6); } });
  it('is short, gives a price or odds with every answer, and does in the war what it says', () => {
    const met = new Set<string>(); for (const id of Object.keys(NOTES) as LetterId[]) for (let s = 0; s < 14; s++) {
      const r = newRun(s * 41 + 9); war(r, id === 'kept' ? 'kept' : s % 2 ? 'fled' : 'beat', 1); ready(r); r.with = []; if (id === 'owed') r.foe!.how = 'freed'; r.foe!.us++; r.note = { id, face: [1, 1] }; if (r.units.length < 8) r.units.push(...Array.from({ length: 8 - r.units.length }, () => ({ k: 'foot' as const, men: 100, vet: 0 }))); r.units[0].vet = 2; delete r.units[0].title;
      const q = noteOf(r)!; expect(q.lines.length).toBe(2); for (const t of q.lines) expect(words(t), t).toBeLessThanOrEqual(12); expect(q.ways.length).toBeGreaterThan(1); for (const w of q.ways) { expect(words(w.say), w.say).toBeLessThanOrEqual(13); expect(words(w.name)).toBeLessThanOrEqual(6); }
      q.ways.forEach((_w, i) => { const a = copy(r), z = copy(r); delete z.note; const plain = set(z, 0)!; expect(answerNote(a, i)).toBe(true); expect(words(a.said!.text), a.said!.text).toBeLessThanOrEqual(12); expect(a.said!.text).not.toMatch(/undefined|NaN/); const x = copy(a.next ?? {}), c = set(a, 0)!, early = factumOf(c.war)!.first !== c.me; /* where he goes first he has bought and marched already */ expect(unpack(JSON.stringify(c))).toBeTruthy(); expect(a.next).toBeUndefined();
        if (x.mine) expect(c.silver[c.me]).toBe(Math.max(0, plain.silver[c.me] + x.mine)); if (x.foe && !x.away && !early) expect(bands(c, other(c.me)) - bands(plain, other(c.me)), `${id}${i} ${s} ${JSON.stringify(x)} ${armiesOf(c, other(c.me)).map((y) => y.units.length)} was ${armiesOf(plain, other(c.me)).map((y) => y.units.length)}`).toBe(x.foe); if (x.lair && !early) expect(c.strat[other(c.me)]).toBe(x.lair); if (x.health) expect(duxArmy(c)!.chief.health).toBe(55); if (x.away) expect(c.armies.some((y) => y.chief.name === a.foe!.name)).toBe(false); if (x.foot && x.foot > 0 && bands(plain, c.me) < 14) expect(bands(c, c.me)).toBeGreaterThan(bands(plain, c.me)); if (x.foot && x.foot < 0) expect(bands(c, c.me)).toBe(bands(plain, c.me) + x.foot); if (x.thin && !early) { const g = (y: Conquest): number[] => Object.values(y.towns).filter((t) => t.owner === other(c.me)).map((t) => t.garr); expect(g(c), `${s} ${g(c)} was ${g(plain)}`).toEqual(g(plain).map((n) => (n > 1 ? n - 1 : n)) /* a place without a garrison is not given one */); } if (x.due) { c.phase = 'over'; c.won = c.me; c.how = 'map'; settleRun(a); expect(a.next!.mine).toBe(10); } met.add(id + i); });
    } expect(met.size).toBeGreaterThanOrEqual(33);
  });
});
