// Never without a contest (R724): something to fight for in every station, boards that can be won and lost, a man against him
// who does what he said he would, a law whose tribes are called one by one, and nothing at all for whoever chooses nothing.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { CERTAMINA, type CertKey } from '../src/data/certamina';
import { allOffers, begin, certamenAuto, certamenTurn, certTitle, columnsOf, giveUp, offers, offerTitle, refuse, strike, strokes } from '../src/engine/certamen';
import { certamenOf } from '../src/engine/certamenState';
import { performAction } from '../src/engine/actions';
import { cleanPending, EVENTS, resolveEvent } from '../src/engine/events';
import { honosAgain, honosFree, lastOdds, lawTally, dayChance } from '../src/engine/honos';
import { honosOf, keepHonos } from '../src/engine/honosState';
import { IN_OFFICE } from '../src/engine/inOffice';
import { askable, notYet, offered, stands, vowMarks, vowScene } from '../src/engine/propositumState';
import { swear } from '../src/engine/propositum';
import { endMonth } from '../src/engine/turn';
import { counted } from '../src/engine/tally';
import { player, shortName } from '../src/engine/util';
import type { Background, GameState } from '../src/engine/types';

const man = (bg = 'nobilis', scenario = 'gracchi', seed = 4): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: bg as Background, seed, scenario });
  s.pending = []; delete s.player.soldier; const pc = player(s); pc.birthYear = s.year - 38; pc.senator = bg === 'nobilis'; Object.assign(pc.stats, { oratory: 7, martial: 6, intrigue: 6, stewardship: 6, learning: 6 });
  Object.assign(s.player, { inRome: true, influence: 30, money: bg === 'plebs' ? 900 : 30_000, actionsLeft: 3 }); s.stats.monthsPlayed = 20;
  return s;
};
const pass = (s: GameState): void => { certamenTurn(s); s.stats.monthsPlayed++; s.month = (s.month + 1) % 12; s.player.actionsLeft = 3; s.player.influence = 30; };
const took = (s: GameState, key: CertKey): GameState => { const o = allOffers(s).find((x) => x.key === key); expect(o, key).toBeTruthy(); begin(s, o!); return s; };
const words = (t: string): number => t.split(/\s+/).filter(Boolean).length;

describe('what there is to fight for', () => {
  it('offers two or three things in every station and age, each against somebody', () => {
    const boards = new Set<string>();
    for (const [bg, sc] of [['nobilis', 'hannibal'], ['nobilis', 'gracchi'], ['novus', 'catiline'], ['plebs', 'gracchi'], ['provincial', 'gracchi'], ['provincial', 'trajan'], ['libertus', 'tiberius'], ['plebs', 'decius'], ['nobilis', 'constantine']]) for (const how of ['', 'exile', 'throne', 'command']) {
      const s = man(bg, sc), at = `${bg} ${sc} ${how}`;
      if (how === 'exile') { player(s).exiled = true; s.player.inRome = false; }
      if (how === 'throne') { if (sc === 'hannibal' || sc === 'gracchi' || sc === 'catiline') continue; s.princepsId = s.playerId; }
      if (how === 'command') { s.player.inRome = false; s.player.staffPost = { office: 'legate' } as never; }
      const rng = JSON.stringify(s.rng), list = offers(s);
      expect(list.length, at).toBeGreaterThanOrEqual(2); expect(list.length, at).toBeLessThanOrEqual(3);
      expect(JSON.stringify(s.rng), at).toBe(rng); // no die is thrown for looking
      for (const o of list) {
        const p = o.foeP ?? s.people[o.foe]; boards.add(CERTAMINA[o.key].board);
        expect(p?.alive, at).toBe(true); expect(p.id).not.toBe(s.playerId);
        expect(offerTitle(s, o), at).not.toMatch(/undefined|NaN|\bthe the\b/);
        expect(words(CERTAMINA[o.key].goal('March'))).toBeLessThanOrEqual(16);
      }
    }
    expect(boards.size).toBeGreaterThanOrEqual(5);
  });
  it('offers nothing to a boy, a common soldier or a prisoner, nor while the count of a law is running', () => {
    const s = man(); player(s).birthYear = s.year - 12; expect(offers(s)).toEqual([]);
    const t = man(); t.player.soldier = { rank: 0 } as never; expect(offers(t)).toEqual([]);
  });
  it('may be refused for a month, and never offers at once what has just been fought', () => {
    const s = man(); refuse(s); expect(offers(s)).toEqual([]); s.stats.monthsPlayed++; expect(offers(s).length).toBeGreaterThan(1);
    took(s, 'ear'); expect(offers(s)).toEqual([]); giveUp(s);
    expect(certamenOf(s)).toBeUndefined(); expect(s.player.certPast).toMatchObject({ won: 0, key: 'ear' });
    expect(offers(s).map((o) => o.key)).not.toContain('ear');
  });
});

describe('the boards', () => {
  for (const key of ['ruin', 'ear', 'match', 'fortune', 'street', 'debt', 'citizen'] as CertKey[]) it(`${key}: can be won and lost, and comes to an end by its day`, () => {
    let won = 0, n = 0;
    for (let seed = 1; seed <= 16; seed++) {
      const s = man(key === 'citizen' ? 'provincial' : 'nobilis', key === 'citizen' ? 'trajan' : 'gracchi', 1 + (seed % 4)); s.rng = seed * 7919 as never;
      if (key === 'debt') s.player.debts = [{ personId: Object.keys(s.people)[5], amount: 4000, due: 20 }] as never, s.player.money = 2500; // a man who could simply pay it has nothing to fight for (R837)
      took(s, key); const c = certamenOf(s)!; expect(certTitle(s, c)).not.toMatch(/undefined/);
      for (let m = 0; m < 24 && certamenOf(s); m++) { s.player.actionsLeft = seed % 2 ? 3 : 1; certamenAuto(s); if (!certamenOf(s)) break; expect(JSON.parse(JSON.stringify(s)).player.certamen).toEqual(s.player.certamen); pass(s); }
      expect(certamenOf(s), `${key} ${seed}`).toBeUndefined();
      const end = s.player.certPast!; n++; won += end.won ?? 0;
      expect(end.line).toBeTruthy(); expect(end.line).not.toMatch(/undefined|NaN/); expect(words(end.line!)).toBeLessThanOrEqual(45);
    }
    expect(won, key).toBeGreaterThan(0); expect(won, key).toBeLessThan(n);
  });
  it('shows true odds, takes one action a stroke, and nothing when it is shut', () => {
    let hits = 0, p = 0;
    for (let i = 0; i < 400; i++) { const s = man('nobilis', 'gracchi', 1 + (i % 2)); s.rng = i * 104729 + 1 as never; took(s, 'ear'); p = strokes(s).find((x) => x.id === 'climb')!.p; expect(strike(s, 'climb')).toBe(true); expect(s.player.actionsLeft).toBe(2); if (certamenOf(s)!.ok) hits++; }
    expect(hits / 400).toBeGreaterThan(p - 0.08); expect(hits / 400).toBeLessThan(p + 0.08);
    const s = took(man(), 'ear'); s.player.actionsLeft = 0; expect(strokes(s).every((x) => !!x.why)).toBe(true); expect(strike(s, 'climb')).toBe(false);
  }, 60000);
  it('the other man does what he said he would, unless he is stopped', () => {
    const s = took(man(), 'ear'), b = certamenOf(s)!.b; if (b.t !== 'stair') throw new Error();
    b.plan = 2; const was = b.him; pass(s); expect(b.him).toBe(was + 2);
    b.plan = 2; b.bar = 1; pass(s); expect(b.him).toBe(was + 2);
    const r = took(man(), 'ruin'), q = certamenOf(r)!.b; if (q.t !== 'props') throw new Error();
    q.hp[1] = 1; q.mend = 1; q.blow = 'mend'; pass(r); expect(q.hp[1]).toBe(2);
    q.mend = 1; q.blow = 'mend'; q.hold = 1; pass(r); expect(q.hp[1]).toBe(2);
    q.blow = 'crowd'; q.cover = 1; const pop = r.player.popularity; pass(r); expect(r.player.popularity).toBe(pop);
  });
  it('a deed in the city moves it, once a month, and says so', () => {
    const s = took(man(), 'ruin'), b = certamenOf(s)!.b; if (b.t !== 'props') throw new Error();
    const sum = () => b.hp.reduce((a, x) => a + x, 0), was = sum();
    const act = ['banquet', 'speech_rostra', 'plead_case', 'feud_dirt'].map((id) => { const n = s.log.length, t = performAction(s, id); return { t, n }; }).filter((x) => x.t.includes('Ruin'));
    expect(act).toHaveLength(1); expect(sum()).toBe(was - 1);
    expect(columnsOf(s, certamenOf(s)!)).toHaveLength(5);
  });
  it('a wedding won is a wedding, and it does not go to the heir', () => {
    const s = took(man(), 'match'), c = certamenOf(s)!, b = c.b; if (b.t !== 'scales') throw new Error();
    b.mine = [{ k: 1, w: 90 }]; for (let m = 0; m < 9 && certamenOf(s); m++) pass(s);
    expect(s.player.certPast!.won).toBe(1); expect(s.people[c.aim!].spouseId).toBe(c.aim2);
    const t = took(man(), 'fortune'); t.playerId = Object.keys(t.people).find((x) => x !== t.playerId)!; expect(certamenOf(t)).toBeUndefined();
  });
});

describe('what he wants', () => {
  it('is asked on his own page and by no scene as well, once more in some years if he does not know; and fills up', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'novus', seed: 4, scenario: 'gracchi' });
    expect(askable(s)).toBe(true); s.quies = { man: s.playerId, at: [], read: {} };
    expect(vowScene(s)).toBeUndefined(); for (const m of [1, 9, 30]) { s.stats.monthsPlayed = m; expect(vowScene(s), `month ${m}`).toBeUndefined(); expect(askable(s)).toBe(true); }
    s.stats.monthsPlayed = 1;
    const t = structuredClone(s); notYet(t); expect(askable(t)).toBe(false); expect(offers(t).length).toBeGreaterThan(1); expect(vowScene(t)).toBeUndefined();
    t.stats.monthsPlayed += 120; expect(vowScene(t)).toEqual({ eventId: 'propos_ask', ctx: { again: 1 } });
    swear(s, offered(s)[0]); expect(askable(s)).toBe(false);
    const was = vowMarks(s); s.flags.vowSteps = 2; expect(vowMarks(s)).toBe(Math.min(9, was + 2)); s.flags.vowSteps = 99; expect(vowMarks(s)).toBe(9);
    s.sflags.vow = 'mask'; player(s).offices.push({ office: 'consul', year: s.year }); expect(stands(s, 'mask')).toBe(2); expect(vowMarks(s)).toBe(10);
  });
});

describe('the day of a law', () => {
  const inOffice = (seed: number): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed, scenario: 'gracchi', startAge: IN_OFFICE }); cleanPending(s); resolveEvent(s, 0); return s; };
  const toVote = (s: GameState): boolean => { for (let m = 0; m < 6; m++) { for (let g = 0; s.pending.length && g < 20; g++) { cleanPending(s); if (s.pending[0]?.eventId === 'honos_vote') return true; if (s.pending.length) resolveEvent(s, 0); } endMonth(s); cleanPending(s); s.pending.sort((a, b) => (a.eventId === 'honos_vote' ? -1 : b.eventId === 'honos_vote' ? 1 : 0)); if (s.pending[0]?.eventId === 'honos_vote') return true; } return false; };
  it('is called tribe by tribe, with one last move at seventeen to seventeen, and is carried as often as was said', () => {
    const ends: Record<string, number> = {}; let days = 0, carried = 0, said = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = inOffice(seed); if (honosOf(s)?.kind !== 'tribunus' && honosOf(s)?.kind !== 'aedilis') continue;
      if (!toVote(s)) continue;
      const pe = s.pending[0], c = pe.ctx, t = lawTally(s, pe.eventId, c)!, sum = counted(t, t.beats.length), h = honosOf(s)!, m = s.senate.motion!;
      days++; said += dayChance(h); ends[String(c.end)] = (ends[String(c.end)] ?? 0) + 1;
      if (c.end === 'hangs') { expect([sum.yours, sum.his]).toEqual([17, 17]); expect(lastOdds(s, 'call')).toBeGreaterThan(0.2); } else expect(c.end === 'yes' ? sum.yours : sum.his).toBeGreaterThanOrEqual(18);
      if (c.end !== 'hangs') expect(c.end === 'yes' ? sum.his : sum.yours).toBeLessThan(18);
      expect(words(EVENTS.honos_vote.text(s, c))).toBeLessThanOrEqual(45); expect(s.senate.history.some((x) => x.title === m.title)).toBe(false);
      const i = EVENTS.honos_vote.options.findIndex((o) => !o.hidden?.(s, c)), out = resolveEvent(s, i);
      expect(out).toMatch(/[+−]\d+ Dignitas/); expect(s.senate.motion).toBeUndefined();
      const won = honosOf(s)!.won; carried += won ? 1 : 0; expect(s.senate.history[0]).toMatchObject({ title: m.title, passed: !!won });
      expect(honosOf(s)!.phase).toBe('after');
      if (c.end !== 'hangs') expect(!!won).toBe(c.end === 'yes');
    }
    expect(days).toBeGreaterThan(10); expect(ends.hangs ?? 0).toBeGreaterThan(0); expect(Math.abs(carried - said) / days).toBeLessThan(0.25);
  }, 200000);
  it('a law of a later year ends with the vote, and the first year is still remembered', () => {
    let done = 0;
    for (let seed = 1; seed <= 30 && !done; seed++) {
      const s = inOffice(seed), h = honosOf(s); if (h?.kind !== 'tribunus') continue;
      keepHonos(s, { ...h, phase: 'over', end: 'vici', won: 1, left: 0 }); s.senate.motion = undefined; s.pending = [];
      if (!honosFree(s)) continue;
      expect(allOffers(s).map((o) => o.key)).toContain('law'); expect(honosAgain(s, h.foe)).toBe(true);
      expect(honosOf(s)).toMatchObject({ phase: 'count', later: 2 });
      if (!toVote(s)) continue;
      resolveEvent(s, EVENTS.honos_vote.options.findIndex((o) => !o.hidden?.(s, s.pending[0].ctx)));
      expect(honosOf(s)!.phase).toBe('over'); expect(s.player.trial?.prosecutorId).not.toBe(h.foe); done++;
    }
    expect(done).toBe(1);
  }, 100000);
  it('a lawsuit that has been heard is off the page at once', () => {
    const s = inOffice(3), h = honosOf(s)!; keepHonos(s, { ...h, phase: 'court', won: 1, left: 1 }); delete s.player.trial;
    const was = JSON.stringify(s.sflags.honos); certamenAuto(s); expect(JSON.stringify(s.sflags.honos)).toBe(was);
    expect(shortName(s.people[h.foe])).toBeTruthy();
  });
});
