// R749: Practice. The lessons are drawn from the true rules, a right reading pays, every lesson can be finished, and nothing is asked twice.
import { describe, expect, it, beforeEach } from 'vitest';
import { advice, answer, answers, bestFor, bestNow, doing, isGood, NOT, meansOf, nextProblem, fairFight, readings, ROW, rowOf, SAID, SIGNS, specimen, SUBJECTS, tenths, truthOf, wordsIn, type Dice, type Problem, type Signed } from '../src/engine/conquest/drill';
import { GOOD } from '../src/engine/signa';
import { called, goodDeed, MOMENTS, momentsOf, newRank, rankRow, readingOf, stand, wiser } from '../src/engine/conquest/drillRank';
import { FIRST, IN_FIGHT, WORDS } from '../src/engine/conquest/drillWords';
import { deeds, doDeed, wiseDeed } from '../src/engine/ordo';
import { playField, playSea, playWall, type Teller } from '../src/engine/conquest/tale';
import { finished, offerOnce, practised } from '../src/ui/practiceKeep';
import type { GameState } from '../src/engine/types';
import type { Acies, Order } from '../src/engine/acies';
import type { Move, Obsidio } from '../src/engine/obsidio';
import type { Navalia, Signal } from '../src/engine/navalia';

const KINDS: Signed[] = ['field', 'out', 'in', 'sea'];
const middle = (k: Signed): number => (k === 'sea' ? 2 : 1), alone = (k: Signed, sign: string) => specimen(k, Array.from({ length: k === 'sea' ? 5 : 3 }, (_, i) => (i === middle(k) ? sign : 'quiet')));
const lines = (t: string): string[] => t.split(/(?<=[.!?]) /);

describe('the signs', () => {
  it('each has shares that come to one, drawn as ten, and an order that is good against it', () => {
    for (const k of KINDS) for (const sign of SIGNS[k]) {
      const l = meansOf(k, alone(k, sign), middle(k)); expect(l.length, `${k} ${sign}`).toBeGreaterThan(1);
      expect(l.reduce((n, [, v]) => n + v, 0)).toBeCloseTo(1, 6); expect(l.map(([, v]) => v)).toEqual(l.map(([, v]) => v).sort((a, b) => b - a));
      const ten = tenths(l); expect(ten.reduce((n, [, v]) => n + v, 0)).toBe(10); expect(Math.min(...ten.map(([, v]) => v))).toBeGreaterThan(0);
      expect(bestFor(k, sign).act).toBeTruthy();
    }
  });
  it('holds to what the buttons say: whoever does what they commend against a thing has not misread it for that', () => {
    for (const k of KINDS) for (const o of Object.keys(SAID[k])) expect(GOOD[k === 'field' || k === 'sea' ? k : 'siege'][o], `${k} ${o}`).toBeTruthy();
    expect(bestFor('field', 'stir').act).toBe('hold'); expect(bestFor('field', 'close').act).toBe('give'); expect(bestFor('out', 'gate').act).toBe('guard'); expect(bestFor('in', 'ladders').act).toBe('man'); expect(bestFor('sea', 'swing').act).toBe('ram');
  });
  it('whoever gives the order that "All signs" names has never misread', () => {
    let asked = 0; for (const k of KINDS) { const s: Dice = { rng: 4242 }; for (let r = 0; r < 3; r++) for (const sign of rowOf(s, k)) { const p = nextProblem(s, k, sign, [], 1), best = bestFor(k, sign).act, o = answers(p).find((q) => q.act === best); if (!o) continue; asked++; const q = answer(s, p, [o]); expect(q.good || q.fair, `${k} ${sign}: ${best} against ${q.act}`).toBe(true); } }
    expect(asked).toBeGreaterThan(40);
  });
  it('nor is he praised for what the button warns of: fire and sallies are for days when nobody shoots, or guards', () => {
    const s: Dice = { rng: 91 }; let met = 0; for (let r = 0; r < 5; r++) for (const sign of rowOf(s, 'in')) { const p = nextProblem(s, 'in', sign, [], 2), act = doing('in', p.x, p.at); for (const [o, no] of Object.entries(NOT.in!)) { const x = answers(p).find((y) => y.act === o); if (!x || act !== no || !isGood(p, [x])) continue; met++; expect(bestNow(p).act, `${o} against ${act}`).toBe(o); } }
    expect(met).toBeLessThan(6);
  }, 240_000);
  it('a row shows every sign of its kind, none twice running, and is not the same row twice', () => {
    for (const k of KINDS) { const s: Dice = { rng: 4 }, seen = new Set<string>(); for (let i = 0; i < 12; i++) { const r = rowOf(s, k); expect(r).toHaveLength(ROW[k]); expect(new Set(r).size).toBe(SIGNS[k].length); for (let j = 1; j < r.length; j++) expect(r[j]).not.toBe(r[j - 1]); seen.add(r.join()); } expect(seen.size).toBeGreaterThan(6); }
  });
  it('whoever answers as a man of sense would does better than by guessing, and one order is not always right', () => {
    for (const k of KINDS) {
      const s: Dice = { rng: 2749 }, by: Record<string, number> = {}; let n = 0, wise = 0, guess = 0;
      for (let r = 0; r < 4; r++) { const past: string[] = []; for (const sign of rowOf(s, k)) { const p = nextProblem(s, k, sign, past, 3), a = advice(p), all = answers(p); past.push(a.act); expect(p.x.mind!.sign[p.at]).toBe(sign); expect(all.length).toBeGreaterThan(2); n++; if (isGood(p, [a])) wise++; const good = all.filter((o) => isGood(p, [o])); expect(good.length).toBeGreaterThan(0); guess += good.length / all.length; for (const o of good) by[o.act] = (by[o.act] ?? 0) + 1; } }
      expect((wise - guess) / n, k).toBeGreaterThanOrEqual(0.15); expect(Math.max(...Object.values(by)) / n, k).toBeLessThan(0.85);
    }
  }, 240_000);
  it('an answer is played by the rules, and is told in short lines; the same dice tell the same', () => {
    for (const k of KINDS) for (const sign of SIGNS[k]) {
      const run = (seed: number) => { const s: Dice = { rng: seed }, p: Problem = nextProblem(s, k, sign, [], 1), l = answers(p), o = l[seed % l.length], good = isGood(p, [o]), r = answer(s, p, [o]); return { r, good, over: p.x.over, at: p.x.mind?.sign[p.at], p }; };
      const a = run(31), b = run(31); expect(a.r).toEqual(b.r); expect(a.r.good).toBe(a.good); expect(a.over).toBe(a.good ? 'won' : 'lost'); expect(a.at).toBe(sign); expect(!!a.r.better).toBe(!a.good);
      for (const t of [a.r.truth, a.r.came]) for (const q of lines(t)) expect(wordsIn(q), q).toBeLessThanOrEqual(12); expect(truthOf(a.p, 'nothing of the kind', true)).toMatch(/^It was a show/);
    }
  }, 240_000);
});

describe('the whole fight', () => {
  it('a right answer that seldom is right counts as luck, and says what is better as a rule', () => {
    let luck = 0, good = 0; for (const k of ['field', 'in'] as Signed[]) for (const sign of SIGNS[k] as readonly string[]) for (let i = 0; i < 8; i++) {
      const s: Dice = { rng: i * 7717 + 5 }, p = nextProblem(s, k, sign, [], 1), wise = advice(p).act, l = answers(p), o = l[i % l.length], r = answer(s, p, [o]); if (r.good) good++;
      if (r.luck) { luck++; expect(r.good).toBe(true); expect(r.luck.act).toBe(wise); expect(o.act).not.toBe(wise); }
    }
    expect(luck).toBeGreaterThan(2); expect(luck).toBeLessThan(good * 0.4);
  });
  it('always comes to an end, and says what there was to read', () => {
    for (const k of KINDS) for (const seed of [5, 6]) {
      const s: Dice = { rng: seed }, x = fairFight(s, k), t: Teller = {}; let n = 0, read = 0;
      while (!x.over && n++ < 20) { const p = { k, x, at: middle(k) } as Problem, l = answers(p).slice(0, 1), r = readings(k, x, l); for (const q of r) { expect(q.sign).toBeTruthy(); expect(!!q.better).toBe(!q.good); } read += r.length;
        if (k === 'field') playField(t, s as GameState, x as Acies, l as Order[], () => 0.5); else if (k === 'sea') playSea(t, s as GameState, x as Navalia, l as Signal[], () => 0.5); else playWall(t, s as GameState, x as Obsidio, l as Move[], () => 0.5); }
      expect(x.over, `${k} ${seed}`).toBeTruthy(); expect(read, k).toBeGreaterThan(0);
    }
  }, 240_000);
});

describe('the front rank', () => {
  it('each moment is there to be read, and what the lesson calls for is a good deed far more often than a guess', () => {
    const s: Dice = { rng: 8 }; let n = 0, wise = 0, guess = 0; expect(new Set(rankRow(s))).toEqual(new Set(MOMENTS));
    for (let r = 0; r < 2; r++) for (const m of MOMENTS) { const q = stand(s, m), all = deeds(q.o).filter((d) => d !== 'back'); expect(momentsOf(q.o)).toContain(m); for (const t of lines(readingOf(m, q.o))) expect(wordsIn(t), t).toBeLessThanOrEqual(12); for (const d of called(m, q.o)) expect(all).toContain(d); n++; if (goodDeed(q.worth, wiser(m, q.o, q.worth))) wise++; guess += all.filter((d) => goodDeed(q.worth, d)).length / all.length; }
    expect((wise - guess) / n).toBeGreaterThanOrEqual(0.15);
    const o = newRank(s); let t = 0; while (!o.over && t++ < 30) doDeed(s as GameState, o, wiseDeed(o)); expect(o.over).toBeTruthy();
  }, 240_000);
});

describe('what is said, and what is kept', () => {
  it('no word is longer than twelve words, and every subject has some', () => {
    for (const k of SUBJECTS) { expect(WORDS[k].length).toBeGreaterThan(3); for (const w of [...WORDS[k], ...(k === 'rank' ? [] : IN_FIGHT[k])]) expect(wordsIn(w.line), w.line).toBeLessThanOrEqual(12); if (k !== 'rank') for (const t of FIRST[k]) expect(wordsIn(t), t).toBeLessThanOrEqual(12); }
  });
  const box = new Map<string, string>();
  beforeEach(() => { box.clear(); Object.assign(globalThis, { localStorage: { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) } }); });
  it('he is asked once whether he would like to practise, and not at all when he has', () => {
    expect(offerOnce('out', false)).toBe(true); expect(offerOnce('out', false)).toBe(false); finished('sea', 4, 6); expect(offerOnce('sea', false)).toBe(false); expect(practised().done.sea).toEqual([4, 6]);
    expect(offerOnce('field', true)).toBe(false); expect(offerOnce('field', false)).toBe(false); expect([...box.keys()].every((k) => k.startsWith('first-citizen-'))).toBe(true);
    box.set('first-citizen-practice', '{broken'); expect(practised()).toEqual({ done: {}, met: [] });
  });
});
