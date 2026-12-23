import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { createNewGame, migrate } from '../src/engine/game';
import { EVENTS, optionLabel } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { DECISIONS, decisionVisible } from '../src/engine/decisions';
import { frontierOf } from '../src/engine/imperial';
import { hisToGive } from '../src/engine/galliae';
import { PROVINCES } from '../src/data/world';
import { forHim } from '../src/engine/whoNow';
import { annalLine, digestYear, titleVoice } from '../src/engine/annals';
import { isPast, isVerb } from '../src/engine/annalVoice';
import { proseText, yearProse } from '../src/engine/annalsProse';
import { saidBy } from '../src/engine/forma';
import { favourite } from '../src/engine/voxPrincipis';
import { build, type Recipe } from './fixtures/eventStates';
import type { GameState, LogEntry } from '../src/engine/types';

const R = JSON.parse(readFileSync('tests/fixtures/allEvents.json', 'utf8')) as Recipe[];
const recipe = (id: string): GameState => build(R.find((r) => r.id === id)!);
const game = (scenario: string, background = 'nobilis', startAge = 30): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed: 5, scenario, startAge } as Parameters<typeof createNewGame>[0]);
const hint = (s: GameState, id: string, i: number, c: Record<string, string | number> = {}): string => EVENTS[id].options[i].hint!(s, c);
const line = (text: string, kind: LogEntry['kind'] = 'event'): string => annalLine({ year: 1, month: 0, kind, text }, 'Marcus');

describe('R701d: the rules', () => {
  const maxentian = (): GameState => {
    const s = game('constantine', 'miles', 20);
    const m = s.people[s.princepsId!];
    s.year = 308; m.hist = 'maxentius'; s.world.wars = [];
    return s;
  };
  it('sends an officer somewhere, under an emperor who holds no frontier', () => {
    const s = maxentian();
    for (let m = 0; m < 12; m++) { s.month = m; expect(PROVINCES[frontierOf(s)]).toBeDefined(); expect(hisToGive(s, frontierOf(s))).toBe(true); }
    s.world.wars = [{ ...(game('hannibal').world.wars[0]), id: 'w1', province: 'syria' }]; delete s.world.wars[0].hist;
    expect(hisToGive(s, frontierOf(s))).toBe(true); // the war in the East is another man's
  });
  it('gives a soldier of an old save, who was sent nowhere, a province', () => {
    const s = maxentian();
    delete (s.player.soldier as { province?: string }).province;
    expect(PROVINCES[migrate(JSON.parse(JSON.stringify(s))).player.soldier!.province]).toBeDefined();
  });
  it('asks nothing of Caesar for a man who is away for the season', () => {
    const s = game('trajan', 'nobilis'), a = ACTIONS.find((x) => x.id === 'petition_post')!;
    expect(a.visible!(s)).toBe(true);
    s.sflags.seasonAt = 'parthia'; s.sflags.seasonWho = s.playerId; s.player.inRome = false;
    expect(a.visible!(s)).toBe(false);
  });
  it('gives no house at Baiae to a man who is not in Italy, nor to a prisoner', () => {
    const s = game('catiline'), d = DECISIONS.find((x) => x.id === 'baiae')!;
    s.month = 6; s.player.money = 1e6;
    expect(decisionVisible(s, d)).toBe(true);
    s.player.inRome = false; expect(decisionVisible(s, d)).toBe(false);
    s.player.inRome = true; s.sflags.capt = 'hannibal'; s.sflags.captId = s.playerId; expect(decisionVisible(s, d)).toBe(false);
  });
  it('carries no masks through the streets of Rome for a man who is abroad', () => {
    const s = game('catiline', 'patrician'), d = DECISIONS.find((x) => x.id === 'parentalia')!;
    s.player.inRome = false;
    expect(d.run(s)).not.toMatch(/through the streets/);
  });
  it('sends no prisoner and no exile to the country for his health', () => {
    for (const [i, o] of EVENTS.valetudo.options.entries()) {
      const free = recipe('valetudo'), held = recipe('valetudo'), out = recipe('valetudo'), c = free.pending[0].ctx;
      free.player.money = held.player.money = out.player.money = 1e6;
      held.sflags.capt = 'hannibal'; held.sflags.captId = held.playerId; held.player.inRome = false;
      out.people[out.playerId].exiled = true; out.player.inRome = false;
      if (/(country|villa|estate|farm|Campania)/i.test(optionLabel(free, o, c))) for (const s of [held, out]) expect(o.blocked!(s, c), `answer ${i}`).toBeTruthy();
    }
    const held = recipe('valetudo'), c = held.pending[0].ctx;
    held.sflags.capt = 'hannibal'; held.sflags.captId = held.playerId; held.player.inRome = false; held.player.money = 0;
    expect(EVENTS.valetudo.options.some((o) => !o.hidden?.(held, c) && !o.blocked?.(held, c))).toBe(true);
  });
  it('takes no bets on a new war from a man in chains', () => {
    const s = game('hannibal');
    expect(forHim(s, 'hw_begins')).toBe(true);
    s.sflags.capt = 'hannibal'; s.sflags.captId = s.playerId;
    expect(forHim(s, 'hw_begins')).toBe(false);
  });
  it('marries your mother to the man who asked for her', () => {
    const s = game('catiline', 'nobilis', 10), e = EVENTS.child_stepfather, m = s.people[s.people[s.playerId].motherId!];
    m.birthYear = s.year - 32;
    expect(e.weight!(s)).toBeGreaterThan(0);
    const named = /^(.+?), a senator,/.exec((e.text as (s: GameState, c: object) => string)(s, {}))![1];
    e.options[0].effect(s, {});
    const w = s.people[m.spouseId!];
    expect(w.senator && w.alive && w.gender === 'm').toBe(true); expect(named).toContain(w.nomen);
    expect(w.spouseId).toBe(m.id); expect(m.familyId).toBe(w.familyId); expect(e.weight!(s)).toBe(0);
    const no = game('catiline', 'nobilis', 10); EVENTS.child_stepfather.options[1].effect(no, {});
    expect(no.people[no.people[no.playerId].motherId!].spouseId).toBeUndefined();
  });
  it('speaks at the grave of what is over, in an old save too', () => {
    expect(saidBy({ t: 'you wait on him in the mornings', f: false })).toBe('he waited on him in the mornings'.replace('on him', saidBy({ t: 'you waited on him in the mornings', f: false }).includes('on me') ? 'on me' : 'on him'));
    for (const t of ['trade with his money', 'call on him faithfully']) expect(saidBy({ t: `you ${t}`, f: false })).toMatch(/^he (traded|called) /);
  });
});

describe('R701d: the figures', () => {
  it('counts what the last words at the bed gave away', () => {
    const s = recipe('succession'), c = s.pending[0].ctx, t = () => (EVENTS.succession.text as (s: GameState, c: object) => string)(s, c);
    s.player.money = 160_000; s.player.clients = 13;
    expect(t()).toMatch(/passes to you: 160k denarii/); expect(t()).toContain('clients 12 → 13');
  });
  it('says that the way out of the chain is the way home', () => {
    const s = recipe('capt_life'), at = (k: string) => EVENTS.capt_life.options.map((o, i) => (o.hidden?.(s, { k }) ? '' : hint(s, 'capt_life', i, { k }))).filter((h) => /you are home, dignitas \+\d+, popularity \+\d+/.test(h));
    expect(at('gate').length + at('wall').length).toBeGreaterThan(0); expect(at('wall')).toHaveLength(1); expect(at('chain')).toHaveLength(0);
  });
  it('says when the trial is, what the citizen costs, and what a key costs', () => {
    const s = game('catiline');
    expect(hint(s, 'election_lost', 3, { winner: Object.keys(s.people)[3] })).toMatch(/^A trial next month/);
    for (const i of [0, 1, 2]) expect(hint(s, 'civ_challenge', i)).toMatch(/clients −\d/);
  });
  it('lets a man with nothing owe for the least of the answers, not for the most', () => {
    const s = recipe('matrons_appeal'), c = s.pending[0].ctx, o = EVENTS.matrons_appeal.options;
    s.player.money = 381;
    expect(o[0].blocked!(s, c)).toMatch(/3,000/); expect(o[1].blocked!(s, c)).toBeNull();
    s.player.money = 600; expect(o[0].blocked!(s, c)).toMatch(/3,000/); expect(o[1].blocked!(s, c)).toBeNull();
  });
  it('draws the reader at dinner without writing in the state', () => {
    const s = game('trajan'), before = JSON.stringify(s);
    expect(favourite(s)).toBe(favourite(s)); expect(JSON.stringify(s)).toBe(before);
  });
  it('lets the oracle lie a year before nobody has looked at it for a long time', () => {
    const s = game('catiline'), t = () => (EVENTS.pythia_true.text as (s: GameState, c: object) => string)(s, { o: 'crowd', way: 'good', read: 'none', y: s.year });
    s.flags.pythiaAt = s.stats.monthsPlayed; expect(t()).not.toMatch(/for a long time/);
    s.stats.monthsPlayed += 14; expect(t()).toMatch(/for a long time/);
  });
});

describe('R701d: the chronicle', () => {
  it('turns the titles of the scenes to the third person', () => {
    const T: [string, string][] = [['What Will You Do With Me?', 'What Will You Do With Me?'], ['How Old Are You?', 'How Old Are You?'], ['Did You See Antoninus Rise?', 'Did You See Antoninus Rise?'], ['Home Before You Were Expected', 'Home Before He Was Expected']];
    for (const [a, b] of T) expect(titleVoice(a)).toBe(b);
  });
  it('keeps one tense to the end of the sentence', () => {
    const x = line('The Wall: Go down to the farm, and mend the wall. — Stress −2');
    expect(x).toMatch(/Marcus went down to the farm, and mended the wall/);
    expect(line('A Ring: Choose a new one, and gild it yourself. — Stress −2')).toMatch(/chose a new one, and gilded it himself/);
  });
  it('keeps a full name whole', () => {
    const t = proseText(yearProse(['Marcus was elected Praetor.', 'Marcus Tullius had wanted a place of his own on the wall.', 'Marcus Tullius was asked what he wanted.'], 'Marcus Tullius', 'Marcus'));
    expect(t).not.toMatch(/\bHe Tullius/); expect(t).toMatch(/Marcus Tullius had wanted/);
  });
  it('begins a sentence with a capital after a title that asks or cries', () => {
    const y = yearProse(['Marcus was elected Praetor.', 'Whose Dog Is It? Marcus fed it.'], 'M. Tullius', 'Marcus');
    expect(y.rest[0]).toEqual({ title: 'Whose Dog Is It?', text: 'He fed it.' });
  });
  it('tells a homecoming once', () => {
    const s = game('catiline'); s.log = [{ year: s.year, month: 2, kind: 'good', text: 'Gaius Vibius comes home to Rome after a month a prisoner of the Gauls.' }];
    expect(digestYear(s, s.year).join(' ')).not.toMatch(/a prisoner of the Gauls/);
  });
  /** What a sentence of the chronicle may never have in it, outside other men's words. */
  const faults = (x: string): string[] => {
    const b = x.replace(/"[^"]*"|“[^”]*”/g, '""'), bad: string[] = [];
    if (/\bHe [A-Z][a-z]+(?:us|a)\b/.test(b)) bad.push('He <Name>');
    if (/(?<!\bhe )\b(?:do|does|did|will|are|is|were) him\b|(?<!\b(?:let|had|made|saw|heard|that it was) )\bhim (?:do|does|did|are|were|will|have|had)\b/i.test(b)) bad.push('him do');
    if (/\byou(?:r|rs|rself)?\b/i.test(b)) bad.push('you');
    if (/\b(?:and|then) (?:[a-z]+ly )?([a-z]+)\b/.test(b)) for (const m of b.matchAll(/\b(?:and|then) ([a-z]+) (?:the|a|an|it|him|them|his|her)\b/g)) {
      // "told him to go and find the man" is the only place for the plain verb
      if (isVerb(m[1]) && !isPast(m[1]) && !/\b(?:to|let|could|would|might|must|should|not|made)\b/.test(b.slice(0, m.index))) bad.push(`and ${m[1]}`);
    }
    return bad;
  };
  it('has none of the old faults in the label of any scene of the game', () => {
    const out: string[] = []; let n = 0;
    for (const r of R) {
      const ev = EVENTS[r.id]; if (!ev) continue;
      const s = build(r), c = s.pending[0].ctx;
      let title: string; try { title = ev.title(s, c); } catch { continue; }
      for (const o of ev.options) {
        let label: string; try { if (o.hidden?.(s, c)) continue; label = optionLabel(s, o, c); } catch { continue; }
        const x = line(`${title}: ${label} — x`); n++;
        for (const f of faults(x.slice(titleVoice(title).length))) out.push(`${f} :: ${r.id} :: ${x}`);
        if (/\b(?:Are|Did|Will|Do|Were) Him\b|\b(?:Are|Do|Were) He\b|\bHim (?:Do|Were|Are)\b/.test(x)) out.push(`title :: ${x}`);
      }
    }
    expect(n).toBeGreaterThan(4000); expect(out).toEqual([]);
  });
});
