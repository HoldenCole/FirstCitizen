// A life that begins at thirty, in office (R716): lawful offices, a grown man's words, a year that is played, a verdict.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { cleanPending, EVENTS, resolveEvent } from '../src/engine/events';
import { endMonth } from '../src/engine/turn';
import { SCENARIOS } from '../src/data/scenarios';
import { IN_OFFICE, officeStart } from '../src/engine/inOffice';
import { honosOf } from '../src/engine/honosState';
import { dayChance, errandsAtFoe, errandsFor, honosAuto, partsOf, runErrand, tally } from '../src/engine/honos';
import { leastAge } from '../src/engine/elections';
import { age, player, yearsBetween } from '../src/engine/util';
import { simulate } from '../src/sim/bots';
import type { Background, GameState } from '../src/engine/types';

const LIVES = SCENARIOS.flatMap((sc) => sc.backgrounds.map((bg) => ({ sc, bg: bg as Background }))).filter((x) => officeStart(x.sc.year, x.bg));
const born = (scenario: string, background: Background, seed: number, startAge?: number): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed, scenario, startAge });
const words = (t: string): number => t.split(/\s+/).filter(Boolean).length;
const OURS = /^(honos_|intro_honos$|intro_centurio$)/;
/** Lives it, answering in turn; every window he reads goes to `read`. */
function live(s: GameState, months: number, read: (id: string, text: string, all: string) => void): void {
  for (let m = 0; m < months && !s.gameOver; m++) {
    cleanPending(s);
    for (let g = 0; s.pending.length && g < 25; g++, cleanPending(s)) {
      const pe = s.pending[0], ev = EVENTS[pe.eventId], open = ev.options.map((_x, i) => i).filter((i) => !ev.options[i].hidden?.(s, pe.ctx) && !ev.options[i].blocked?.(s, pe.ctx));
      const text = ev.text(s, pe.ctx);
      const labels = open.map((i) => ev.options[i].labelFn?.(s, pe.ctx) ?? ev.options[i].label);
      const out = resolveEvent(s, open[(m + g) % Math.max(1, open.length)] ?? 0);
      read(pe.eventId, text, [text, ...labels, out].join('\n'));
    }
    endMonth(s, 'for');
  }
}

describe('a life that begins in office', () => {
  it('gives every birth that may have one a lawful office for his age, in every era', () => {
    expect(new Set(LIVES.map((x) => x.sc.id)).size).toBe(SCENARIOS.length);
    for (const { sc, bg } of LIVES) for (const seed of [1, 2, 3]) {
      const s = born(sc.id, bg, seed, IN_OFFICE), pc = player(s), st = officeStart(sc.year, bg)!, at = `${sc.id} ${bg} ${seed}`;
      expect(age(s, pc), at).toBe(st.age);
      if (st.office === 'centurion') { expect(s.player.soldier?.rank, at).toBe(3); continue; }
      expect(pc.currentOffice, at).toBe(st.office);
      expect(s.magistrates[st.office], at).toContain(s.playerId);
      expect(s.magistrates[st.office]!.length, at).toBeLessThanOrEqual(born(sc.id, bg, seed).magistrates[st.office]!.length); // he takes a seat, he adds none
      expect(st.age, at).toBeGreaterThanOrEqual(leastAge(s, pc, st.office));
      if (st.office === 'tribune_plebs') expect(s.families[s.playerFamilyId].patrician, at).toBe(false);
    }
  });
  it('has a wife who was a grown woman on the day of the wedding', () => {
    let wives = 0;
    for (const { sc, bg } of LIVES) for (const seed of [1, 2, 3, 4]) {
      const s = born(sc.id, bg, seed, IN_OFFICE), w = s.people[player(s).spouseId ?? ''];
      if (!w) continue;
      wives++;
      const line = /^(?:(\d+) BC|AD (\d+)): .* married /.exec(s.player.houseHistory.find((x) => / married /.test(x)) ?? '')!, wed = line[1] ? -Number(line[1]) : Number(line[2]);
      expect(age(s, w) - yearsBetween(wed, s.year), `${sc.id} ${bg} ${seed}`).toBeGreaterThanOrEqual(18);
      for (const c of player(s).childrenIds) expect(age(s, w) - age(s, s.people[c])).toBeGreaterThanOrEqual(18);
    }
    expect(wives).toBeGreaterThan(20);
  });
  it('never takes him for a boy in the first two years, keeps its windows short, and repeats none of them', () => {
    const boyish = /\byou are (?:sixteen|still a boy|a boy|too young)\b|\bfirst (?:beard|shave)\b|(?<!Who is )\byour (?:tutor|guardian|schoolmaster)\b|\bput on the toga of a man\b|\bas you always were\b|\bthe boy is a man now\b/i;
    const wrong: string[] = []; // "Who is your guardian?" is asked of the boy before the praetor's chair, not of him
    for (const { sc, bg } of LIVES) {
      const seen = new Set<string>();
      live(born(sc.id, bg, 5, IN_OFFICE), 24, (id, text, all) => {
        const hit = boyish.exec(all); if (hit) wrong.push(`${sc.id} ${bg} ${id}: ${all.slice(Math.max(0, hit.index - 80), hit.index + 80)}`);
        if (!OURS.test(id)) return;
        expect(words(text), `${id}: ${text}`).toBeLessThanOrEqual(45);
        expect(seen.has(id), `${id} twice`).toBe(false); seen.add(id);
      });
      expect([...seen].some((id) => id.startsWith('intro_')), `${sc.id} ${bg}`).toBe(true);
    }
    expect(wrong).toEqual([]);
  });
  it('comes to a verdict, or is ended by his death or his enemy\'s, within two years and a half', () => {
    const ends: Record<string, number> = {};
    for (const { sc, bg } of LIVES) {
      if (officeStart(sc.year, bg)!.office === 'centurion') continue;
      const s = born(sc.id, bg, 7, IN_OFFICE);
      live(s, 30, () => {});
      if (s.gameOver || s.player.generation > 1) continue;
      const h = honosOf(s)!;
      ends[h.phase === 'over' ? h.end : 'open'] = (ends[h.phase === 'over' ? h.end : 'open'] ?? 0) + 1;
      expect(h.won, `${sc.id} ${bg}`).toBeDefined();
    }
    const all = Object.values(ends).reduce((a, b) => a + b, 0);
    expect(ends.vici ?? 0).toBeGreaterThan(0);
    expect((ends.open ?? 0) / all, JSON.stringify(ends)).toBeLessThan(0.1);
  });
});

describe('the count', () => {
  const begun = (seed = 3): GameState => { const s = born('gracchi', 'nobilis', seed, IN_OFFICE); cleanPending(s); expect(s.pending[0].eventId).toBe('intro_honos'); resolveEvent(s, 0); return s; };
  it('is thirty-five votes, and three errands a month', () => {
    const s = begun(); let h = honosOf(s)!;
    expect(partsOf(h).reduce((n, x) => n + x[1], 0)).toBe(35);
    expect(tally(h, 1) + tally(h, 0) + tally(h, -1)).toBe(35);
    for (let n = 0; n < 3; n++) { h = honosOf(s)!; expect(runErrand(s, 'word', h.side.findIndex((x, i) => x === 0 && !h.tried.includes(i)))).toBe(true); }
    expect(honosOf(s)!.left).toBe(0);
    expect(runErrand(s, 'expose')).toBe(false);
  });
  it('shows the enemy\'s plans, and standing by a part of yours keeps it', () => {
    let kept = 0;
    for (let seed = 1; seed < 40 && kept < 6; seed++) {
      const s = begun(seed), h = honosOf(s)!, i = h.marks.find((x) => h.side[x] === 1);
      if (i === undefined) continue;
      const was = dayChance(h, true);
      expect(errandsFor(s, h, i)[0]).toMatchObject({ way: 'guard', p: 1 });
      runErrand(s, 'guard', i);
      expect(dayChance(honosOf(s)!, true)).toBeGreaterThanOrEqual(was);
      endMonth(s, 'for');
      expect(honosOf(s)!.side[i]).toBe(1); kept++;
    }
    expect(kept).toBe(6);
  });
  it('prices each paid part above the last, and answers to the odds it shows', () => {
    const s = begun(); let h = honosOf(s)!;
    const at = h.side.map((x, i) => ({ x, i })).filter((x) => x.x === 0).map((x) => x.i), price = (i: number) => Number(/^[\d,]+/.exec(errandsFor(s, honosOf(s)!, i)[1].cost)![0].replace(',', '')) / partsOf(h)[i][1];
    const first = price(at[0]); runErrand(s, 'purse', at[0]); expect(price(at[1])).toBeGreaterThan(first);
    let won = 0, sum = 0;
    for (let seed = 1; seed <= 150; seed++) { const t = begun(seed); h = honosOf(t)!; sum += errandsAtFoe(t, h)[0].p; runErrand(t, 'expose'); if (honosOf(t)!.power < 60) won++; }
    expect(Math.abs(won - sum) / 150).toBeLessThan(0.13);
  });
  it('can be left to his friends, and an old life has no count', () => {
    const s = begun(); honosAuto(s); expect(honosOf(s)!.left).toBe(0);
    const old = born('gracchi', 'nobilis', 3);
    expect(honosOf(old)).toBeUndefined(); live(old, 6, (id) => expect(id).not.toMatch(OURS));
  });
});

describe('sixty years of it by the bot', () => {
  it.each([['gracchi', 'nobilis'], ['constantine', 'heir'], ['social', 'miles']] as [string, Background][])('%s %s', (scenario, bg) => {
    const r = simulate('careerist', bg, 11, 720, scenario, IN_OFFICE);
    expect(r).toBeDefined();
  }, 240_000);
});
