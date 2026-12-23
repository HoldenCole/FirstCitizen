// Round 702: the evenings at home that came back in every life. The mothers by the class of the house and the age of the
// world, no scene read twice while another is left, and what they bring up again years later.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, resolveEvent, rollOpening, type Opening } from '../src/engine/events';
import { performAction } from '../src/engine/actions';
import { createNewGame } from '../src/engine/newgame';
import { MATRES, REMEMBERED, type MaterHome } from '../src/data/matres';
import { SESSION_FIT, SESSION_TITLES, SESSIONS, type SatWith, type SessionKind } from '../src/data/sessions';
import { herDeath, herElection, herWedding, matresFor, RECALL_AFTER, weddingLine, WRY } from '../src/engine/matresState';
import { killPerson } from '../src/engine/family';
import { stopped } from '../src/engine/scenae';
import { outOfYear, dated } from '../src/data/datedThings';
import type { GameState, Person } from '../src/engine/types';

/** Whole sentences, quotes in pairs, no dash for ornament, no loose ends of a template (as tests/r545f.test.ts has it). */
function clean(t: string): void {
  expect(t, t).not.toMatch(/[—–]| - |\$\{|undefined|NaN|\[object|\b(the|a|an|of|to|and|his|her|in|is|was|for|with|on|at|by)\s+\1\b/i);
  expect(t.trim(), t).toMatch(/[.!?"]$/);
  expect((t.match(/"/g) ?? []).length % 2, t).toBe(0);
}
const game = (over: Record<string, unknown> = {}): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 11, scenario: 'catiline', ...over } as Parameters<typeof createNewGame>[0]); s.pending = []; return s; };
const sat = (o: Partial<SatWith> = {}): SatWith => ({ n: 'Tullia', f: true, he: 'she', He: 'She', his: 'her', him: 'her', age: 38, father: true, year: -60, me: 'Marcus', first: true, home: 'hall', hall: true, slaves: true, widow: true, ...o });
const mum = (s: GameState): Person => s.people[s.people[s.playerId].motherId!];
/** One evening with her: the scene opened, and its place in the list. */
const evening = (s: GameState, answer = 0): number => {
  s.pending = []; s.player.actionsLeft = 3; s.stats.monthsPlayed += 12;
  performAction(s, 'near_talk', mum(s).id);
  const pe = s.pending[0];
  expect(pe?.eventId).toBe('sessio');
  const i = Number(pe.ctx.i), text = EVENTS.sessio.text(s, pe.ctx);
  expect(text).not.toMatch(/undefined|NaN|\[object/);
  resolveEvent(s, answer);
  return i;
};
/** The words that need servants, a hall or guests. */
const RICH = /\b(maid|cook|nurse|steward|slaves?|study|atrium|litter|clients?|callers|guests|dining|schoolmaster|secretary|doorkeeper|garden)\b/i;
const HOMES: MaterHome[] = ['stair', 'farm', 'freed', 'province', 'hall'];

describe('the pools', () => {
  it('are large, with a title for every scene', () => {
    expect(SESSIONS.mater.length).toBeGreaterThanOrEqual(18);
    for (const k of ['uxor', 'parvus', 'grandis'] as const) expect(SESSIONS[k].length, k).toBeGreaterThanOrEqual(12);
    for (const k of Object.keys(SESSIONS) as SessionKind[]) {
      expect(SESSION_TITLES[k].length, k).toBe(SESSIONS[k].length);
      expect(new Set(SESSION_TITLES[k]).size, k).toBe(SESSIONS[k].length);
    }
  });
  it('every line is whole, in every house and age', () => {
    for (const k of Object.keys(SESSIONS) as SessionKind[]) for (const home of HOMES) for (const year of [-140, 100, 303, 350]) for (const f of [true, false]) for (const x of SESSIONS[k]) {
      const g = f ? {} : { n: 'Gaius', f, he: 'he', He: 'He', his: 'his', him: 'him' };
      const b = x(sat({ home, year, xian: year > 200, freed: home === 'freed', ...g }));
      clean(b.text);
      const all = [b.text, ...b.opts.flatMap((o) => [o.say, o.then, o.bad ?? ''])].join('\n');
      expect(all).not.toMatch(/[.!?] +[a-z]/);
      // a Christian's evenings are for the years that have them (data/matres.ts `ok`)
      if (year > 200 || !MATRES[MATRES.length - 1].eve.includes(x)) expect(outOfYear(dated(all, year), year).map((d) => d.id)).toEqual([]);
      expect(b.opts.length).toBe(3);
      expect(new Set(b.opts.map((o) => o.k)).size, b.text).toBe(3);
      for (const o of b.opts) { clean(o.say); clean(stopped(o.then)); if (o.bad) clean(stopped(o.bad)); if (o.p !== undefined) expect(o.bad && o.bg, o.say).toBeTruthy(); for (const g2 of [o.g, o.bg]) if (g2?.said) expect(g2.said).not.toMatch(/\b(me|I|my)\b/); }
    }
    for (const m of MATRES) m.later.forEach(clean);
    for (const r of Object.values(REMEMBERED)) { clean(r.text); expect(r.text).not.toMatch(/[.!?] +[a-z]/); }
  });
  it('each class of house has at least five women in any age, and the age and the house choose them', () => {
    for (const home of HOMES) for (const [year, xian] of [[-140, false], [100, false], [303, false], [303, true]] as const) {
      const l = matresFor(sat({ home, year, xian, widow: home !== 'freed', hall: home === 'hall', slaves: home === 'hall' }));
      expect(l.length, `${home} ${year} ${xian}`).toBeGreaterThanOrEqual(5);
      expect(l.includes(0)).toBe(home === 'hall');
      const ids = l.filter((i) => i > 0).map((i) => MATRES[i - 1].id);
      expect(ids.includes('christiana')).toBe(xian);
      expect(ids.includes('pia') && xian).toBe(false);
      expect(ids.includes('serva')).toBe(home === 'freed');
    }
  });
  it('no maid, cook, hall or guest in a poor house', () => {
    const poor = sat({ home: 'stair', hall: false, slaves: false });
    for (const home of HOMES.filter((h) => h !== 'hall')) for (const i of matresFor({ ...poor, home })) for (const x of MATRES[i - 1].eve) for (const year of [-140, 303]) {
      const b = x({ ...poor, home, year });
      expect([b.text, ...b.opts.flatMap((o) => [o.say, o.then, o.bad ?? ''])].join(' ')).not.toMatch(RICH);
    }
    for (const k of ['uxor', 'parvus', 'grandis'] as const) {
      const fits = SESSIONS[k].map((_x, j) => j).filter((j) => SESSION_FIT[k][j]?.(poor) ?? true);
      expect(fits.length, k).toBeGreaterThanOrEqual(6);
      for (const j of fits) expect(SESSIONS[k][j](poor).text, `${k} ${j}`).not.toMatch(RICH);
    }
    expect(SESSIONS.uxor.filter((_x, j) => SESSION_FIT.uxor[j]?.({ ...poor, freed: true, father: false }) ?? true).length).toBeGreaterThanOrEqual(3);
  });
});

describe('across lives', () => {
  for (const [background, scenario] of [['plebs', 'gracchi'], ['nobilis', 'catiline'], ['plebs', 'diocletian']] as const) it(`five lives one after another repeat nothing (${background}, ${scenario})`, () => {
    let heard: Record<string, number> = {};
    const seen: number[] = [];
    for (let life = 0; life < 5; life++) {
      const s = game({ background, scenario, seed: 100 + life, heard, faith: 'pagan' });
      const mine = [evening(s), evening(s), evening(s)];
      // one woman in one life
      expect(new Set(mine.map((i) => (i < WRY ? -1 : Math.floor((i - WRY) / 3)))).size).toBe(1);
      if (background === 'plebs') expect(Math.min(...mine)).toBeGreaterThanOrEqual(WRY);
      seen.push(...mine);
      heard = JSON.parse(JSON.stringify(s.heard)); // what the page keeps
    }
    expect(new Set(seen).size).toBe(15);
  });
  it('a player who knew the wool, the beans and the goat gets somebody else', () => {
    for (let seed = 0; seed < 12; seed++) expect(evening(game({ seed, heard: { sat_mater: 7 } }))).toBeGreaterThanOrEqual(WRY);
  });
  it('a game begun before goes on with the woman it had', () => {
    const s = game();
    s.flags[`sat_${mum(s).id}`] = 1; s.flags.told_sat_mater = 1;
    expect([evening(s), evening(s)].sort()).toEqual([1, 2]);
  });
  it('an opening read in another life waits, and costs the same dice', () => {
    const list: Opening[] = ['a', 'b', 'c', 'd'].map((x) => ({ text: () => x }));
    let heard: Record<string, number> = {};
    const got: number[] = [];
    for (let life = 0; life < 4; life++) { const s = game({ seed: life, heard }); got.push(rollOpening(s, 'zz', list, {})); heard = { ...s.heard }; }
    expect(new Set(got).size).toBe(4);
    const a = game(), b = game({ heard: { open_zz: 3 } });
    rollOpening(a, 'zz', list, {}); rollOpening(b, 'zz', list, {});
    expect(b.rng).toEqual(a.rng);
  });
});

describe('what she remembers', () => {
  const place = (key: string): [number, number, number] => { const [id, n, k] = key.split('.'); const w = MATRES.findIndex((m) => m.id === id); return [w, Number(n), MATRES[w].eve[Number(n)](sat({ year: id === 'christiana' && k === 'basket' ? 350 : 250 })).opts.findIndex((o) => o.k === k)]; };
  const having = (key: string): GameState => {
    const [w] = place(key), s = game();
    s.sflags.matres = `${mum(s).id}|${w + 1}|${key}@${s.stats.monthsPlayed}`;
    s.flags[`sat_${mum(s).id}`] = 3;
    s.stats.monthsPlayed += RECALL_AFTER;
    return s;
  };
  it('every line belongs to an answer that exists, on all four occasions, from every woman', () => {
    for (const k of Object.keys(REMEMBERED)) for (const n of place(k)) expect(n, k).toBeGreaterThanOrEqual(0);
    expect(new Set(Object.values(REMEMBERED).map((r) => r.when)).size).toBe(4);
    for (const m of MATRES) expect(Object.keys(REMEMBERED).some((k) => k.startsWith(`${m.id}.`)), m.id).toBe(true);
  });
  it('an answer given is kept, and said once in a talk', () => {
    const [w, n, a] = place('timida.1.drill'), s = game();
    s.sflags.matres = `${mum(s).id}|${w + 1}|`; s.flags[`sat_${mum(s).id}`] = n;
    expect(evening(s, a)).toBe(WRY + w * 3 + n);
    expect(s.sflags.matres).toContain('timida.1.drill@');
    s.flags[`sat_${mum(s).id}`] = 3; s.pending = [];
    const talk = (): string => { s.player.actionsLeft = 3; s.stats.monthsPlayed += 12; return performAction(s, 'near_talk', mum(s).id); };
    expect(talk()).toContain('Thirty-six');
    expect(talk()).not.toContain('Thirty-six');
  });
  it('at the election, at the wedding and at her death', () => {
    const e = having('illitterata.0.taught');
    e.pending = [{ eventId: 'election_won', ctx: { office: 'quaestor', place: 1, of: 9 } }];
    expect(resolveEvent(e, 0)).toContain('spelled right');
    expect(herElection(e, 'quaestor')).toBe('');
    const w = having('serva.0.stood'), c = herWedding(w);
    expect(weddingLine(c)).toContain('holds out her cup');
    expect(herWedding(w)).toEqual({});
    const d = having('illitterata.2.count'), m = mum(d);
    d.pending = []; killPerson(d, m);
    const pe = d.pending.find((p) => p.eventId === 'contub_kin' || p.eventId === 'death_in_family')!;
    expect(EVENTS[pe.eventId].text(d, pe.ctx)).toContain('SHE COULD COUNT');
    expect(herDeath(d, 'nobody')).toBe('');
  });
});
