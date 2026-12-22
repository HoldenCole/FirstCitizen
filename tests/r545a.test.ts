// Round 545, the great moments: the vote and its count in one sitting, the first day of an office, people for gauges.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { RETOLD } from '../src/data/retold';
import { ELECTION_MONTH, OFFICES } from '../src/data/offices';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { electionEveMonthly, holdCount, withDay } from '../src/engine/electionEve';
import { canvassed, crowding, holdElections, polled, winChance } from '../src/engine/elections';
import { openMoments } from '../src/engine/moments';
import { oneStress, oneStressHint } from '../src/engine/nature';
import { createNewGame } from '../src/engine/newgame';
import { stageView } from '../src/engine/stage';
import { counted, tallyOf } from '../src/engine/tally';
import type { GameState } from '../src/engine/types';
import { stagePlate } from '../src/ui/stageArt';

const cache: Record<string, string> = {};
function game(sc = 'social', seed = 41): GameState {
  return JSON.parse(cache[sc + seed] ??= JSON.stringify(createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc } as Parameters<typeof createNewGame>[0]))) as GameState;
}
const AGE: Record<string, number> = { quaestor: 31, praetor: 40, consul: 43 };
/** A man who stands this year, on the morning of the vote. */
function standing(office: string, seed: number, effort = 6, sc = 'social'): GameState {
  const s = game(sc, seed), me = s.people[s.playerId];
  me.birthYear = s.year - AGE[office]; me.senator = office !== 'quaestor'; me.dignitas = 60;
  if (office !== 'quaestor') me.offices.push({ office: 'quaestor', year: s.year - 10 });
  if (office === 'consul') me.offices.push({ office: 'praetor', year: s.year - 3 });
  s.pending = []; s.player.inRome = true; s.player.clients = 60; s.player.money = 100_000; s.month = ELECTION_MONTH;
  s.player.candidacy = { office, year: s.year, effort, spent: 0, endorsements: [] };
  return s;
}
const result = (s: GameState) => s.pending.find((p) => p.eventId === 'election_won' || p.eventId === 'election_lost');

describe('election day is one sitting', () => {
  it('counts the votes when the last thing on the day is answered, once, with the same dice as the end of the month', () => {
    const a = standing('quaestor', 41);
    a.pending = [{ eventId: 'polling_day', ctx: {} }];
    expect(holdCount(a, 'polling_day')).toBe(false); // it still waits for an answer
    a.pending = [];
    const b = JSON.parse(JSON.stringify(a)) as GameState;
    expect(holdCount(a, 'festival')).toBe(false);
    expect(holdCount(a, 'polling_day')).toBe(true);
    holdElections(b);
    expect(a.rng).toBe(b.rng);
    expect(a.player.lastElection).toEqual(b.player.lastElection);
    expect(['election_won', 'election_lost']).toContain(a.pending[0].eventId);
    expect(a.player.candidacy).toBeUndefined(); // nothing is left to canvass for
    expect(polled(a)).toBe(true); // engine/turn.ts holds no second vote
    expect(holdCount(a, 'polling_day')).toBe(false);
  });
  it('puts what else is waiting after the result', () => {
    const s = standing('quaestor', 41);
    s.pending = [{ eventId: 'market_day', ctx: {} }];
    holdCount(s, 'polling_day');
    expect(s.pending[0]).toBe(result(s));
    expect(s.pending.some((p) => p.eventId === 'market_day')).toBe(true);
  });
  it('is held at the end of the month if no window asked for it', () => {
    const s = standing('quaestor', 41);
    expect(polled(s)).toBe(false);
  });
});

describe('the count tells the result that was thrown', () => {
  const seen = { won: 0, near: 0, rout: 0 };
  for (const [office, sc] of [['quaestor', 'social'], ['praetor', 'social'], ['consul', 'social'], ['praetor', 'trajan']] as const) {
    it(`${office}, ${sc}`, () => {
      for (let seed = 1; seed <= 5; seed++) for (const dignitas of [0, 60, 400]) {
        const s = standing(office, seed, 9, sc);
        s.people[s.playerId].dignitas = dignitas;
        holdCount(s, 'polling_day');
        const pe = result(s);
        if (!pe) continue;
        const rng = s.rng, t = tallyOf(s, pe.eventId, pe.ctx)!;
        expect(tallyOf(s, pe.eventId, pe.ctx)).toEqual(t);
        expect(s.rng).toBe(rng);
        seen[t.end]++;
        if (t.unit === 'names') continue;
        const last = counted(t, t.beats.length), before = counted(t, t.beats.length - 1), won = pe.eventId === 'election_won';
        expect(last.yours >= t.need).toBe(won);
        expect(t.end === 'won').toBe(won);
        // nothing is settled before the last group is cried
        expect(before.yours).toBeLessThan(t.need);
        expect(before.yours + before.left).toBeGreaterThanOrEqual(t.need);
        for (const b of t.beats) { expect(b.yours).toBeLessThanOrEqual(b.n); expect(b.yours).toBeGreaterThanOrEqual(0); expect(b.his).toBeLessThanOrEqual(b.n); }
        for (const b of t.beats.slice(0, -1)) expect(b.text).not.toMatch(/elected|won|lost|UNITS|undefined/);
      }
    });
  }
  it('has seen a win and both kinds of defeat', () => { expect(Math.min(seen.won, seen.near, seen.rout)).toBeGreaterThan(0); });
  it('tells a narrow loss from a rout, and does not speak of the great offices to a man who sought a small one', () => {
    const s = standing('quaestor', 41);
    for (const place of [2, 30]) for (let year = 0; year < 12; year++) {
      const t = EVENTS.election_lost.text({ ...s, stats: { ...s.stats, electionsLost: year } }, { office: 'quaestor', place, of: 34 });
      expect(t).not.toMatch(/consulship|consuls\b/);
    }
  });
});

describe('an option that would change nothing', () => {
  it('is not sold, and says why', () => {
    const s = standing('consul', 41, 400);
    s.player.candidacy!.spent = 4_000_000; s.month = ELECTION_MONTH - 1;
    electionEveMonthly(s);
    const pe = s.pending[0], ev = EVENTS[pe.eventId], w = Math.round(winChance(s, 'consul') * 100);
    expect(pe.eventId).toBe('election_eve');
    expect(ev.options[1].blocked!(s, pe.ctx)).toMatch(new RegExp(`stay at ${w}%|as good as it can be`));
    expect(ev.options[2].blocked!(s, pe.ctx)).toMatch(new RegExp(`stay at ${w}%|as good as it can be`));
  });
  it('the first vote moves the chance even of a man who has canvassed all he can', () => {
    const s = standing('consul', 41, 400);
    const me = s.people[s.playerId];
    while (winChance(s, 'consul') < 0.35) me.dignitas += 10;
    expect(canvassed(403, crowding('consul'))).toBe(canvassed(400, crowding('consul')));
    s.flags.prerogFor = 1; const good = withDay(s, 0);
    s.flags.prerogFor = 0; const bad = withDay(s, 0), quiet = withDay(s, 0, true);
    expect(good).toBeGreaterThan(quiet); expect(quiet).toBeGreaterThan(bad);
    expect(s.player.candidacy!.omen).toBeUndefined(); // asking changes nothing
    // the chance shown on the day is the chance when the votes are thrown
    s.pending = [{ eventId: 'polling_day', ctx: {} }];
    resolveEvent(s, 0);
    expect(winChance(s, 'consul')).toBeCloseTo(bad, 6);
  });
});

it('the first century keeps its sentence whole when it is told again', () => {
  const plain = 'Dawn on the Campus Martius. The urn is shaken, and the lot falls on the century of the younger men of the tribe Fabia, the prerogative century, to vote first. They vote for you. The crowd murmurs that the gods have spoken, and the others usually follow the first.';
  const r = RETOLD.polling_day, m = r.of[0].exec(plain);
  expect(m?.[1]).toMatch(/Fabia, the prerogative century$/);
  for (const w of r.ways) expect(w[0].replace(/\$1/g, m![1])).not.toMatch(/,\s*[.,]/);
});

it('says stress once, with the sum', () => {
  const [out, more] = oneStress('You smile, +5 Stress, +3 Dignitas', '+6 Stress');
  expect(`${out} ${more}`.match(/Stress/g)).toHaveLength(1);
  expect(more).toContain('+11 Stress');
  expect(oneStressHint('Dignitas +2; stress +5', { trait: 'ambitious', stress: 6 }).match(/stress/gi)).toHaveLength(1);
});

describe('the first day of an office', () => {
  function inOffice(office: string, before: number[] = []): GameState {
    const s = game('hannibal', 7), me = s.people[s.playerId];
    me.birthYear = s.year - 44; me.senator = true; me.currentOffice = office; me.offices = [...before, s.year].map((year) => ({ office, year }));
    s.pending = []; s.stats.monthsPlayed = 200; s.player.inRome = true;
    return s;
  }
  it('comes once, and is no event of the engine itself', () => {
    const s = inOffice('praetor'), rng = s.rng;
    s.month = 2; // the magistrates of these years took office on the Ides of March
    openMoments(s); openMoments(s);
    expect(s.pending.filter((p) => p.eventId === 'office_day')).toHaveLength(1);
    expect(s.rng).toBe(rng);
    expect(stageView(s, s.pending[0])?.kind).toBe('honour');
    expect(EVENTS.office_day.text(s, s.pending[0].ctx)).not.toMatch(/undefined|NaN/);
  });
  it('the second consulship reads otherwise than the first', () => {
    const a = inOffice('consul'), b = inOffice('consul', [a.year - 11]);
    const first = EVENTS.consul_year.text(a, {}), second = EVENTS.consul_year.text(b, {});
    expect(first).toMatch(/lictors/i); expect(second).not.toBe(first);
    expect(EVENTS.consul_year.title(b, {})).not.toBe(EVENTS.consul_year.title(a, {}));
    expect(stageView(a, { eventId: 'consul_year', ctx: {} })?.look.set).toBe('capitol');
    expect(OFFICES.consul).toBeTruthy();
  });
});

it('a war won and a war lost are drawn, each its own', () => {
  const s = game('hannibal', 7);
  const plate = (won: number) => { const v = stageView(s, { eventId: 'clades_war_end', ctx: { won, name: 'the Insubres', provinceId: 'gallia_cisalpina', years: 3 } }); return v ? stagePlate(v) : ''; };
  expect(plate(1)).toContain('<path'); expect(plate(0)).toContain('<path'); expect(plate(1)).not.toBe(plate(0));
});

it('counts with people: no rows of squares, dots or bars', () => {
  const read = (f: string) => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8');
  for (const f of ['stage.tsx', 'scenes.tsx', 'senate.tsx']) expect(read(f), f).not.toMatch(/vote-bar|board-units|st-votes|hemicycle/);
  expect(read('curia.tsx').slice(0, read('curia.tsx').indexOf('CuruleChair({'))).not.toMatch(/<circle/);
});
