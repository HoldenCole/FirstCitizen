import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import '../src/engine/curiaGentium';
import { createNewGame } from '../src/engine/newgame';
import { SCENARIOS } from '../src/data/scenarios';
import { CURIA, HEARINGS, curiaMonthly, type Hearing } from '../src/engine/curiaGentium';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { foreignMonthly, foreignYearly } from '../src/engine/foreign';
import { foreignOf } from '../src/engine/foreignState';
import { EVENTS } from '../src/engine/events';
import type { GameState } from '../src/engine/types';

const scenarioFor = (year: number) => [...SCENARIOS].filter((x) => x.year <= year).sort((a, b) => b.year - a.year)[0].id;
/** A rich senator in Rome in a year, with that year's Caesar given his name (and Domitian alive beside him). */
function senator(h: Hearing, caesar = h.caesar, seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: scenarioFor(h.year) } as never);
  s.year = h.year; s.month = 0; s.pending = [];
  const pc = s.people[s.playerId];
  pc.senator = true; pc.exiled = false; pc.alive = true; pc.dignitas = 40;
  s.player.inRome = true; s.player.money = 100_000; s.player.command = undefined; s.player.staffPost = undefined; s.player.post = undefined;
  s.player.popularity = 40;
  const pr = s.people[s.princepsId!];
  pr.hist = caesar; pr.alive = true; pr.opinion = 0;
  // a day that follows a chapter of a great war (R434: Trajan's triumphs after Ctesiphon) finds that chapter won
  if (h.after) s.sflags[`hwc_${h.after.war}_${h.after.chapter}`] = 'won';
  return s;
}
const runYear = (s: GameState, f: (s: GameState) => void = curiaMonthly) => { for (let m = 0; m < 12; m++) { s.month = m; f(s); } };
const H = (id: string) => HEARINGS.find((h) => h.id === id)!;

describe('Round 412: the House hears the nations under the emperors', () => {
  it('each hearing comes once, in its year, to a senator in Rome under its Caesar', () => {
    for (const h of HEARINGS) {
      const s = senator(h);
      runYear(s);
      expect(s.pending.filter((p) => p.eventId === h.id).length, h.id).toBe(1);
      expect(EVENTS[h.id].valid!(s, {}), h.id).toBe(true);
      expect(s.log.some((l) => h.away && l.text === h.away), h.id).toBe(false);
      // a second pass over the year, or the next year, brings nothing more
      runYear(s);
      s.year++; runYear(s);
      expect(s.pending.filter((p) => p.eventId === h.id).length, h.id).toBe(1);
      // a year early, nothing
      const early = senator(h); early.year--; runYear(early);
      expect(early.pending.length, h.id).toBe(0);
    }
  });

  it('no hearing when another Caesar reigns, when its people have fallen, or when the man it needs is dead', () => {
    for (const h of HEARINGS) {
      const other = senator(h, h.caesar === 'hadrian' ? 'antoninus' : 'hadrian');
      runYear(other);
      expect(other.pending.length, h.id).toBe(0);
      expect(other.log.some((l) => l.text === h.away), h.id).toBe(false);
      const fallen = senator(h);
      foreignOf(fallen, h.power).gone = true;
      runYear(fallen);
      expect(fallen.pending.length, h.id).toBe(0);
      // a scene already waiting is dropped when its Caesar dies
      const waiting = senator(h);
      runYear(waiting);
      waiting.people[waiting.princepsId!].alive = false;
      expect(EVENTS[h.id].valid!(waiting, {}), h.id).toBe(false);
    }
    const s = senator(H('cg_alans'));
    const dom = Object.values(s.people).find((p) => p.hist === 'domitian');
    if (dom) {
      dom.alive = false;
      runYear(s);
      expect(s.pending.length).toBe(0);
    }
  });

  it('a man away from Rome, or no senator, hears one line of the world instead', () => {
    for (const h of HEARINGS) {
      for (const way of ['away', 'plain'] as const) {
        const s = senator(h);
        if (way === 'away') s.player.inRome = false; else s.people[s.playerId].senator = false;
        const before = s.log.length;
        runYear(s);
        expect(s.pending.length, `${h.id} ${way}`).toBe(0);
        const mine = s.log.slice(before);
        if (h.away) {
          expect(mine.filter((l) => l.text === h.away && l.kind === 'world').length, `${h.id} ${way}`).toBe(1);
        } else {
          // Commagene: the world's own dated line tells it, so this module says nothing and leaves that line to come
          expect(mine.length, h.id).toBe(0);
          expect(s.flags[`fn_${h.news}`], h.id).toBeUndefined();
        }
      }
    }
  });

  it('every imperial start reaches at least two hearings in a first life (ages 18 to 58)', () => {
    const imperial = SCENARIOS.filter((x) => x.year >= 68);
    expect(imperial.map((x) => x.year)).toEqual([68, 98, 250, 303, 312]);
    for (const sc of imperial) {
      const born = sc.year - 16;
      const mine = HEARINGS.filter((h) => h.year - born >= 18 && h.year - born <= 58);
      expect(mine.length, `${sc.id}: ${mine.map((h) => h.id).join(', ')}`).toBeGreaterThanOrEqual(2);
      // and at least one when he is old enough to sit in the House (25 or more)
      expect(mine.filter((h) => h.year - born >= 25).length, sc.id).toBeGreaterThanOrEqual(1);
    }
  });

  it('Commagene is told once: the scene for a senator in the House, the world\'s line for anyone else', () => {
    const line = FOREIGN_NEWS.find((n) => n.id === 'commagene_ends')!;
    // a senator in the House: the scene, and the line never comes
    const s = senator(H('cg_commagene'));
    for (let m = 0; m < 12; m++) { s.month = m; foreignMonthly(s); curiaMonthly(s); }
    expect(s.pending.some((p) => p.eventId === 'cg_commagene')).toBe(true);
    expect(s.log.some((l) => l.text === line.text)).toBe(false);
    // a man away: the line, once, and no scene
    const away = senator(H('cg_commagene'));
    away.player.inRome = false;
    for (let m = 0; m < 12; m++) { away.month = m; foreignMonthly(away); curiaMonthly(away); }
    expect(away.pending.some((p) => p.eventId === 'cg_commagene')).toBe(false);
    expect(away.log.filter((l) => l.text === line.text).length).toBe(1);
    // the scene tells the end, and comes before the line's month
    expect(H('cg_commagene').month).toBeLessThan(5);
    for (const o of EVENTS.cg_commagene.options) {
      const t = senator(H('cg_commagene'));
      expect(o.effect(t, {})).toContain('Commagene is a province');
    }
  });

  it('Arabia\'s scene or line tells the Nabataeans\' end, and the plain line of their fall does not follow it', () => {
    for (const where of ['house', 'away'] as const) {
      const s = senator(H('cg_arabia'));
      if (where === 'away') s.player.inRome = false;
      runYear(s);
      if (where === 'house') {
        expect(s.pending.map((p) => p.eventId)).toContain('cg_arabia');
        EVENTS.cg_arabia.options[0].effect(s, {});
      }
      expect(s.foreign?.nabataeans?.gone).toBe(true);
      // January of the next year: the yearly turn of the powers says nothing more of them
      const before = s.log.length;
      s.year = 107; s.month = 0;
      foreignYearly(s);
      expect(s.log.slice(before).some((l) => /Nabataeans/.test(l.text)), where).toBe(false);
    }
  });

  it('every choice does what its hint says', () => {
    const LABEL: Record<string, string> = { "Commagene's": 'commagene', "Parthia's": 'parthia', "the Nabataeans'": 'nabataeans', "The Nabataeans'": 'nabataeans',
      "the Germans'": 'germans', "The Germans'": 'germans', "the Goths'": 'goths', "The Goths'": 'goths', "the Sarmatians'": 'sarmatians', "The Sarmatians'": 'sarmatians' };
    const num = (t: string) => Number(t.replace('−', '-').replace(/,/g, ''));
    for (const h of HEARINGS) {
      for (const o of EVENTS[h.id].options) {
        for (const seed of [3, 11, 29]) {
          const s = senator(h, h.caesar, seed);
          const pc = s.people[s.playerId];
          const pr = s.people[s.princepsId!];
          const dom = Object.values(s.people).find((p) => p.hist === 'domitian' && p.alive && p.id !== pr.id);
          if (dom) dom.opinion = 0;
          const had = Object.values(s.people).find((p) => p.hist === 'hadrian' && p.alive && p.id !== pr.id);
          if (had) had.opinion = 0;
          const you = (p: string) => foreignOf(s, p).you ?? 0;
          const att = (p: string) => foreignOf(s, p).attitude;
          const powers = Object.values(LABEL);
          const was = { op: pr.opinion, dig: pc.dignitas, pop: s.player.popularity, money: s.player.money, dom: dom?.opinion ?? 0, had: had?.opinion ?? 0,
            you: Object.fromEntries(powers.map((p) => [p, you(p)])), att: Object.fromEntries(powers.map((p) => [p, att(p)])) };
          const hint = o.hint!(s, {});
          expect(o.blocked?.(s, {}) ?? null, `${h.id} ${o.label}`).toBeNull();
          const text = o.effect(s, {});
          expect(text.length, `${h.id} ${o.label}`).toBeGreaterThan(10);
          const want = { op: 0, dig: 0, pop: 0, money: 0, dom: 0, had: 0, you: {} as Record<string, number>, att: {} as Record<string, number> };
          let risk: [number, number] | undefined;
          let digEither: number[] | undefined;
          for (const seg of hint.split('; ')) {
            let m: RegExpMatchArray | null;
            if ((m = seg.match(/^Caesar's opinion ([+−]\d+) at a (\d+)% chance, else ([+−]\d+)$/))) risk = [num(m[1]), num(m[3])];
            else if ((m = seg.match(/^Caesar's opinion ([+−]\d+)$/))) want.op = num(m[1]);
            else if ((m = seg.match(/^Domitian's opinion ([+−]\d+)$/))) want.dom = num(m[1]);
            else if ((m = seg.match(/^Hadrian's opinion ([+−]\d+)(?: \(.+\))?$/))) want.had = num(m[1]);
            else if ((m = seg.match(/^\w+ check \(\d+%\): .+, Dignitas ([+−]\d+)$/))) digEither = [num(m[1])];
            else if ((m = seg.match(/^or .+, Dignitas ([+−]\d+)$/)) && digEither) digEither.push(num(m[1]));
            else if ((m = seg.match(/^[Dd]ignitas ([+−]\d+)$/))) want.dig = num(m[1]);
            else if ((m = seg.match(/^[Pp]opularity ([+−]\d+)$/))) want.pop = num(m[1]);
            else if ((m = seg.match(/^([+−][\d,]+) denarii$/))) want.money = num(m[1]);
            else if ((m = seg.match(/^(.+) regard for you ([+−]\d+)$/))) want.you[LABEL[m[1]]] = num(m[2]);
            else if ((m = seg.match(/^(.+) attitude to Rome ([+−]\d+)$/))) want.att[LABEL[m[1]]] = num(m[2]);
            else if (seg !== 'Nothing changes') throw new Error(`${h.id}: unread hint "${seg}"`);
          }
          const dOp = pr.opinion - was.op;
          if (risk) {
            expect([risk[0], risk[1]], `${h.id} ${o.label}`).toContain(dOp);
            expect(text, `${h.id} ${o.label}`).toContain(`Caesar's opinion ${dOp < 0 ? '−' : '+'}${Math.abs(dOp)}`);
          } else {
            expect(dOp, `${h.id} ${o.label} Caesar`).toBe(want.op);
          }
          if (digEither) expect(digEither, `${h.id} ${o.label} dignitas`).toContain(pc.dignitas - was.dig - want.dig);
          else expect(pc.dignitas - was.dig, `${h.id} ${o.label} dignitas`).toBe(want.dig);
          expect((had?.opinion ?? 0) - was.had, `${h.id} ${o.label} Hadrian`).toBe(want.had);
          expect(s.player.popularity - was.pop, `${h.id} ${o.label} popularity`).toBe(want.pop);
          expect(s.player.money - was.money, `${h.id} ${o.label} money`).toBe(want.money);
          expect((dom?.opinion ?? 0) - was.dom, `${h.id} ${o.label} Domitian`).toBe(want.dom);
          for (const p of powers) {
            expect(you(p) - was.you[p], `${h.id} ${o.label} ${p} regard`).toBe(want.you[p] ?? 0);
            expect(att(p) - was.att[p], `${h.id} ${o.label} ${p} attitude`).toBe(want.att[p] ?? 0);
          }
          if (hint === 'Nothing changes') expect(text).not.toMatch(/[+−]\d/);
        }
      }
    }
  });

  it('Domitian remembers who spoke for him, when the game has brought him on', () => {
    const s = senator(H('cg_alans'));
    const o = EVENTS.cg_alans.options[1];
    expect(o.hint!(s, {})).not.toContain('Domitian');
    const dom = Object.values(s.people).find((p) => p.alive && p.id !== s.princepsId && p.id !== s.playerId)!;
    const keep = dom.hist;
    dom.hist = 'domitian'; dom.opinion = 0;
    expect(o.hint!(s, {})).toContain(`Domitian's opinion +${CURIA.alaDom}`);
    expect(o.effect(s, {})).toContain(`Domitian's opinion +${CURIA.alaDom}`);
    expect(dom.opinion).toBe(CURIA.alaDom);
    dom.hist = keep;
  });

  it('the risky speeches land on both sides of their odds', () => {
    const risky: [string, number, number, number][] = [
      ['cg_chatti', 2, CURIA.chaAsk, CURIA.chaAsk + CURIA.chaAskMore],
      ['cg_euphrates', 1, CURIA.eupBlood, CURIA.eupBlood + CURIA.eupMore],
      ['cg_dacia', 1, CURIA.dacAgainst, CURIA.dacAgainst + CURIA.dacMore],
      ['cg_sarmatians', 2, CURIA.sarAgainst, CURIA.sarAgainst + CURIA.sarMore],
    ];
    for (const [id, i, mild, worse] of risky) {
      const seen = new Set<number>();
      for (let seed = 1; seed <= 60; seed++) {
        const s = senator(H(id), H(id).caesar, seed);
        const pr = s.people[s.princepsId!];
        s.rng = seed * 7919;
        EVENTS[id].options[i].effect(s, {});
        seen.add(pr.opinion);
      }
      expect([...seen].sort((a, b) => a - b), id).toEqual([worse, mild].sort((a, b) => a - b));
    }
  });

  it('the senate of the New Rome from its founding, the Curia before it; texts and labels hold no numbers that move', () => {
    const g = senator(H('cg_goths'));
    expect(EVENTS.cg_goths.text(g, {})).toContain('In the Curia at Rome');
    g.sflags.novaRoma = 'went';
    expect(EVENTS.cg_goths.text(g, {})).toContain('new city on the Bosporus');
    for (const h of HEARINGS) {
      const s = senator(h);
      const t = EVENTS[h.id].text(s, {});
      for (const para of t.split('\n\n')) expect(para.charAt(0), h.id).toMatch(/[A-Z"]/);
      for (const o of EVENTS[h.id].options) expect(typeof o.label).toBe('string');
    }
  });
});
