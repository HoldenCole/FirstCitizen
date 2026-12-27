// One voice, one memory, nothing hidden (R728).
// 1. The short telling of a window holds what its answers speak of: read here over every scene of the game.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, optionLabel } from '../src/engine/events';
import { rulerWords } from '../src/engine/rulerWords';
import { byHand, hisToAnswer, keepPace, setQuiet, shortText, TRIFLE } from '../src/engine/quies';
import { heartOf, lacks, wordCount } from '../src/engine/brevis';
import { VOICES } from '../src/data/voices';
import { VOICES_NAMED } from '../src/data/voicesMore';
import { MATTERS as MATTERS_KEPT, TOPICS, type Facts } from '../src/data/talk';
import { COMITIA, type PostT } from '../src/data/lisPost';
import { MATTERS_MORE } from '../src/data/talkMatters';
import { openTalk } from '../src/engine/sermo';
import { greet, natureOf, saysText } from '../src/engine/natura';
import { marks, noteStood, stillWronged } from '../src/engine/forma';
import { comers } from '../src/engine/primaComitia';
import { createNewGame } from '../src/engine/newgame';
import { bringBrides } from '../src/engine/sponsae';
import { marriageCandidates } from '../src/engine/family';
import { candidateScore } from '../src/engine/elections';
import { officiaMonthly } from '../src/engine/officia';
import { upcoming, whenComing } from '../src/engine/calendar';
import { yearBehind } from '../src/ui/accounts';
import { ACTIONS } from '../src/engine/actions';
import { DECISIONS } from '../src/engine/decisions';
import { age } from '../src/engine/util';
import type { GameState } from '../src/engine/types';
import { build, type Recipe } from './fixtures/eventStates';

const RECIPES = JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[];

describe('the short telling and its answers', () => {
  it('names in every scene whom and what the answers speak of, and the question they reply to', () => {
    // three houses ask for his sister at once: the answers themselves say who they are
    const SAYS_SO = new Set(['soror_sponsalia']);
    const bad: string[] = []; let cut = 0, long = 0;
    for (const r of RECIPES) {
      const ev = EVENTS[r.id]; if (!ev) continue;
      const s = build(r); setQuiet(s, true);
      const pe = s.pending[0], full = rulerWords(s, ev.text(s, pe.ctx)), short = shortText(s, pe, full);
      const say = ev.options.filter((o) => !o.hidden?.(s, pe.ctx)).map((o) => optionLabel(s, o, pe.ctx));
      if (short !== full.trim()) { cut++; if (wordCount(short) > 66 && !/What passes to you/.test(short)) long++; }
      const l = lacks(full, short, say);
      if (l.length && !SAYS_SO.has(r.id)) bad.push(`${r.id} [${l.join(', ')}]${byHand(r.id, full) ? ' (by hand)' : ''}: ${short}`);
    }
    expect(bad).toEqual([]);
    expect(cut).toBeGreaterThan(1000);
    expect(long).toBeLessThanOrEqual(30);
  }, 90_000);
  it('and in every talk with a great man, at both of its turns', () => {
    const bad: string[] = [], look = (id: string, full: string, say: string[]) => { const t = heartOf(full, say), l = lacks(full, t, say); if (l.length) bad.push(`${id} [${l.join(', ')}]: ${t}`); };
    for (const v of [...VOICES, ...VOICES_NAMED]) {
      look(v.who?.[0] ?? 'named', v.open, v.one.map((x) => x[0]));
      for (const a of v.one) if (v.ask) look(`${v.who?.[0] ?? 'named'} 2`, `${a[0]}\n\n${a[1]}\n\n${v.ask}`, v.two.map((x) => x[0]));
    }
    const f: Facts = { he: 'Marcus Cicero', his: 'Tullii', mine: 'Vettii', office: 'praetor', war: 'the war with Mithridates', law: 'Law on Land', lawPassed: true, count: '200 to 120', deed: 'You spoke for my son.', deedYear: 'last year', next: 'consul', son: 'Gaius', daughter: 'Tullia', wife: 'Terentia', dead: 'His son Gaius', to: 'Gaius', myOffice: 'quaestor', money: '1,000', age: 50 };
    for (const t of TOPICS) for (const o of Object.values(t.open(f))) look(t.id, o as string, t.ans(f).map((x) => x[1]));
    for (const [k, m] of [...Object.entries(MATTERS_KEPT), ...Object.entries(MATTERS_MORE).flatMap(([k, l]) => l.map((m) => [k, m] as const))]) look(k, m.open(f), m.ans(f).map((x) => x[0]));
    expect(bad.length, bad.join('\n')).toBeLessThanOrEqual(3);
  });
  it('the head of Pompey, the man on the corner, and what they say in the Forum', () => {
    const head = byHand('hg_tri_boards', EVENTS.hg_tri_boards.text(build(RECIPES.find((r) => r.id === 'hg_tri_boards')!), {}));
    expect(head).toMatch(/the head of Pompey/);
    const t = { f: 'P. Servilius Ahala', he: 'he', He: 'He', his: 'his', him: 'him', end: 'vici', mark: 'clemens', was: 'the barn that burned', G: 'Servilii', odds: 0.5, fee: (n: number) => n } as unknown as PostT;
    const b = COMITIA.beat(t), short = heartOf(b.text, b.opts.map((o) => o.say));
    expect(short).toContain('Ahala'); expect(short).toContain('telling them');
    const c = VOICES.find((v) => /What do they say in the Forum\?/.test(v.open))!;
    expect(heartOf(c.open, c.one.map((x) => x[0]))).toContain('What do they say in the Forum?');
  });
});

describe('R728: the household answers only for trifles', () => {
  const all = RECIPES.filter((r) => EVENTS[r.id]);
  const mine = (s: GameState) => { const p = s.player; return { money: p.money, clients: p.clients, homes: JSON.stringify(p.properties), owe: JSON.stringify([p.debts, p.loans, p.trial, p.bonds]), kin: Object.values(s.people).filter((x) => x.familyId === s.playerFamilyId).map((x) => `${x.id}${x.alive}${x.spouseId}`).join() }; };
  /** a full house of waiting things, a window last month: the hardest month to be asked in */
  const pressed = (r: Recipe, passing: boolean): GameState => {
    const s = build(r); setQuiet(s, true); const now = s.year * 12 + s.month;
    s.quies!.at = [now - 1]; if (passing) s.quies!.passing = 1;
    s.held = Array.from({ length: 6 }, (_x, i) => ({ eventId: `filler_${i}`, ctx: {}, quiet: 1 as const, until: s.stats.monthsPlayed + 9, men: [] }));
    return s;
  };
  it('never sells, pays, promises or gives a person of his for him, in any event', () => {
    const bad: string[] = []; let settled = 0;
    for (const r of all) for (const passing of [false, true]) {
      const s = pressed(r, passing), pe = s.pending[0], title = rulerWords(s, EVENTS[r.id].title(s, pe.ctx)), lines = s.log.length;
      if (EVENTS[r.id].arc || EVENTS[r.id].options.filter((o) => !o.hidden?.(s, pe.ctx)).length < 2) continue; // the days of others, and news
      const his = hisToAnswer(s, pe), was = mine(s);
      keepPace(s);
      const is = mine(s), told = s.log.slice(lines).some((l) => l.text.startsWith(`${title}: `));
      if (told) settled++;
      if (Math.abs(is.money - was.money) > TRIFLE || Math.abs(is.clients - was.clients) > 5 || is.homes !== was.homes || is.owe !== was.owe || is.kin !== was.kin || (his && told)) bad.push(r.id);
      if (told && !/took its usual course\. \S|your household answered "\S/.test(s.log.slice(lines).find((l) => l.text.startsWith(`${title}: `))!.text)) bad.push(`${r.id}: choice not told`);
    }
    expect(bad).toEqual([]);
    expect(settled).toBeGreaterThan(20);
  }, 90_000);
});

describe('R728: one voice, one memory', () => {
  const start = (): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Valerius', background: 'nobilis', scenario: 'catiline', seed: 7 });
  const men = (s: GameState) => Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && p.familyId !== s.playerFamilyId && p.id !== s.princepsId);
  it('never lets two men bring up a thing in the same words, nor one man twice', () => {
    const s = start(); s.pending = []; s.player.inRome = true;
    for (const key of Object.keys(MATTERS_KEPT)) {
      expect(MATTERS_MORE[key].length, key).toBeGreaterThanOrEqual(3);
      const heard = new Set<string>(); let said = 0;
      for (const p of men(s).slice(0, 7)) {
        s.stats.monthsPlayed += 9; s.sflags[`talk_${p.id}`] = `${key}|0|1000`; s.pending = [];
        if (!openTalk(s, p.id, 'call')) continue;
        const pe = s.pending[0]; if (pe.ctx.src !== 'm') continue;
        const t = EVENTS.sermo.text(s, pe.ctx); expect(heard.has(t), `${key}: ${t}`).toBe(false); heard.add(t); said++;
        expect(EVENTS.sermo.options.every((o) => optionLabel(s, o, pe.ctx).length > 1)).toBe(true);
        delete s.sflags[`talk_${p.id}`];
      }
      expect(said, key).toBe(4);
    }
  });
  it('greets you with six lines or more each, none twice in two years, none of them another man\'s', () => {
    const s = start(), some = men(s).sort((a, b) => b.dignitas - a.dignitas).slice(0, 12), by = new Map<string, string>(), at = new Map<string, number>();
    for (const p of some) { p.opinion = 40; }
    for (let m = 0; m < 48; m += 6) for (const p of some) {
      const l = saysText(s, p); expect(l, p.nomen).toBeTruthy(); expect(greet(s, p)).toBe(l);
      const same = some.filter((q) => natureOf(q) === natureOf(p)).length;
      if (same === 1) { const was = at.get(l!); if (was !== undefined) expect(s.stats.monthsPlayed - was, l).toBeGreaterThanOrEqual(24); at.set(l!, s.stats.monthsPlayed); }
      if (m === 0) { expect(by.has(l!), l).toBe(false); by.set(l!, p.id); }
      if (p === some[some.length - 1]) { s.stats.monthsPlayed += 6; if (m % 12) s.year++; }
    }
  });
  it('looks first at the last thing between you: who stood for him does not stand against him', () => {
    const s = start(), pc = s.people[s.playerId], foe = men(s).find((p) => !s.people[s.playerId].spouseId || p.id !== pc.spouseId)!;
    s.player.candidacy = { office: 'quaestor', year: s.year, spent: 0, canvass: 0, endorsements: [], bribes: 0 } as unknown as GameState['player']['candidacy'];
    foe.opinion = -30; foe.deeds = [{ y: s.year, r: 'You ruined him over the barn that burned', v: -60, to: s.playerId }]; foe.opMods = [{ r: 'you ruined him over the barn that burned', v: -60 }];
    const m = marks(s).worst.find((x) => x.pid === foe.id);
    expect(m, 'a grudge to hold').toBeTruthy(); expect(stillWronged(s, m!)).toBe(true);
    noteStood(s, foe.id, 1);
    expect(stillWronged(s, m!)).toBe(false);
    const c = comers(s); expect(c?.con.id).not.toBe(foe.id);
  });
});

const men2 = (s: GameState) => Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.senator && p.familyId !== s.playerFamilyId && !p.exiled)[0];
describe('R728: brides for a young man', () => {
  it('offers him women of eighteen to twenty-four, the youngest houses first, in every age', () => {
    for (const scenario of ['hannibal', 'gracchi', 'catiline', 'tiberius', 'trajan', 'constantine']) for (const seed of [3, 11]) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Valerius', background: 'nobilis', scenario, seed }), rng = s.rng, me = s.people[s.playerId];
      s.month = 5; me.birthYear -= 20 - age(s, me); expect(age(s, me)).toBeGreaterThanOrEqual(18); delete me.spouseId; delete me.betrothedTo;
      bringBrides(s); expect(s.rng).toBe(rng);
      const l = marriageCandidates(s, s.playerId), young = l.filter((m) => age(s, m.person) <= 24);
      expect(young.length, `${scenario} ${seed}`).toBeGreaterThanOrEqual(3);
      expect(l.slice(0, young.length).every((m) => age(s, m.person) >= 18 && age(s, m.person) <= 24)).toBe(true);
      const n = Object.keys(s.people).length; bringBrides(s); expect(Object.keys(s.people).length).toBe(n); // no crowd of them
    }
  });
  it('shows what he did where he did it, and the evening of a wish granted', () => {
    const src = (f: string) => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8');
    expect(src('panels.tsx')).toMatch(/dataset\.list \?\? a\.category/); expect(src('panels.tsx')).toMatch(/found\.length \|\| foundTold/);
    expect(src('decisions.tsx')).toMatch(/store\.answerIn/); expect(src('answer.tsx')).toMatch(/<Face p=\{who\}/);
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Valerius', background: 'nobilis', scenario: 'catiline', seed: 7 });
    const give = ACTIONS.find((x) => x.id === 'near_grant')!, friend = men2(s); s.pending = []; s.player.money = 9000; s.player.influence = 50; s.player.inRome = true;
    s.player.bonds = [{ kind: 'amicitia', pid: friend.id, since: s.year, why: 'he stood by you' } as unknown as NonNullable<GameState['player']['bonds']>[number]];
    friend.inner = { to: s.playerId, want: 'cup', told: 1, since: 0 } as typeof friend.inner;
    const out = give.run(s, friend.id); expect(out).toMatch(/opinion \+\d/);
    const pe = s.pending.at(-1)!; expect(pe.eventId).toBe('near_given'); expect(EVENTS.near_given.text(s, pe.ctx)).toContain('silver cup');
    const d = DECISIONS.find((x) => x.id === 'apprentice_advocate')!;
    const named = d.run(s); expect(named).toMatch(/[A-Z][a-z]*\. [A-Z][a-z]+/); expect(named).toMatch(/his opinion \+\d/);
  });
});

describe('R728: the small faults', () => {
  const game = () => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Valerius', background: 'nobilis', scenario: 'catiline', seed: 7 }); s.pending = []; s.player.inRome = true; s.player.money = 50_000; return s; };
  it('lets him repay a friend and a great man, and has the money asked for within two years', () => {
    const s = game(), p = men2(s), a = ACTIONS.find((x) => x.id === 'repay_debt')!; expect(a.visible!(s)).toBe(false);
    s.player.bonds = [{ kind: 'gratia', pid: p.id, since: s.stats.monthsPlayed, why: 'he lent you 20,000 denarii without interest', sum: 20_000 }]; expect(a.visible!(s)).toBe(true);
    const later = JSON.parse(JSON.stringify(s)) as GameState; later.stats.monthsPlayed += 20; officiaMonthly(later); expect(later.pending.map((e) => e.eventId)).toContain('officium_loan');
    expect(a.run(s, `${p.id}|bond`)).toMatch(/−20,000/); expect(s.player.money).toBe(30_000); expect(s.player.bonds).toEqual([]);
    s.player.debts = [{ personId: p.id, amount: 68_000, due: 0 }]; expect(a.blocked!(s)).toMatch(/68,000/);
    s.player.money = 70_000; a.run(s, `${p.id}|debt`); expect(s.player.debts).toEqual([]); expect(s.player.money).toBe(2_000);
  });
  it('has no boni combine against a boy nobody has heard of, and no trial next month for a year', () => {
    const s = game(); s.player.candidacy = { office: 'military_tribune', year: s.year, spent: 0, canvass: 0, endorsements: [], bribes: 0 } as unknown as GameState['player']['candidacy'];
    expect(JSON.stringify(candidateScore(s, s.people[s.playerId], 'military_tribune'))).not.toContain('boni combine'); s.flags.boniUntil = s.year + 1; expect(JSON.stringify(candidateScore(s, s.people[s.playerId], 'military_tribune'))).toContain('boni combine');
    s.player.trial = { playerRole: 'defendant', year: s.year, month: s.month + 1, prosecutorId: men2(s).id, charge: 'civil' } as unknown as GameState['player']['trial'];
    const mine = () => upcoming(s).find((c) => c.text === 'your trial')!; expect(whenComing(mine())).toBe('next month');
    s.people[s.playerId].currentOffice = 'quaestor'; expect(whenComing(mine())).toBe('when you lay down your office');
  });
  it('tells the year by what he did in it, not by his lessons', () => {
    const s = game(), y = s.year - 1; s.log.push({ year: y, month: 3, text: 'You finish your studies: The Art of War (Res militaris).', kind: 'good' });
    s.player.houseHistory.push(`${-y} BC: M. Valerius won his case against P. Servilius Ahala over the farm.`);
    expect(yearBehind(s, [])[0]).toMatch(/won his case/);
  });
});
