// Far less to read, and nothing twice (R717): the meter of windows and words (sim/meter.ts) held to its limits, the keeper of
// the pace (engine/quies.ts), the short tellings (engine/brevis.ts, data/brevis.ts), and time that passes when it is asked to.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { again, LIVES, measure, readLife, words } from '../src/sim/meter';
import { heartOf, knownShare, paragraphs, resultLine, sentenceKeys, sentences, wordCount } from '../src/engine/brevis';
import { askPost, byHand, keepPace, mayAskPost, noteRead, setQuiet, settle, shortText, usualAnswer, wordsKnown } from '../src/engine/quies';
import { passTime } from '../src/engine/passtime';
import { BREVIS } from '../src/data/brevis';
import { BREVIS_MORE } from '../src/data/brevisMore';
import type { GameState } from '../src/engine/types';

const game = (o: Partial<Parameters<typeof createNewGame>[0]> = {}): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Valerius', background: 'nobilis', seed: 4242, scenario: 'gracchi', ...o }); s.pending = []; setQuiet(s, true); return s; };

describe('what a player reads', () => {
  const quiet: number[] = [];
  for (const l of [LIVES[0], LIVES[1], LIVES[4], LIVES[5]]) it(`${l.name}: few windows, short, and none twice`, () => {
    const r = readLife(l, 10, (s, pe, full) => shortText(s, pe, full), (s) => setQuiet(s, true)), m = measure(r);
    // the player's word (R895): a month in which nothing comes is a dull one. About one window a month, and still short; fewer than that only where nothing is waiting
    expect(m.windows).toBeLessThanOrEqual(13);
    expect(m.words).toBeLessThanOrEqual(900); console.log('METER', l.name, m.windows, m.words, m.median, m.quiet);
    expect(m.median).toBeLessThanOrEqual(50);
    expect(again(r)).toEqual([]);
    quiet.push(m.quiet); expect(m.quiet).toBeLessThanOrEqual(45);
    if (quiet.length === 4) expect(quiet.reduce((x, y) => x + y) / 4).toBeLessThanOrEqual(35);
    expect(r.seen.filter((x) => words(x.text) > 62).length).toBeLessThanOrEqual(r.seen.length * 0.05);
    // no half of a quotation, nothing empty, no gap left by a name
    for (const x of r.seen) { expect(x.text, x.id).not.toMatch(/undefined|\$\d/); expect((x.text.match(/"/g) ?? []).length % 2, `${x.id}: ${x.text}`).toBe(0); expect(words(x.text), x.id).toBeGreaterThan(4); }
  }, 60_000);
});

describe('the short telling', () => {
  const long = 'Marcus Atilius stands at your door. He has walked from Capua. "I lent your father forty denarii," he says. "I should like to see them again." It has begun to rain. The steward looks at the sky, and then at the man\'s shoes. There is a cart in the street with a wheel off. Three boys are sitting on it, and one of them sings. A woman calls them in, and they do not go. Will you pay him?';
  it('keeps whole sentences, whole speeches, and what is asked', () => {
    const out = heartOf(long, ['Pay him the forty denarii.', 'Send him away.']);
    expect(wordCount(out)).toBeLessThan(wordCount(long));
    expect(wordCount(out)).toBeLessThanOrEqual(58);
    expect(out).toContain('Marcus Atilius');
    expect(out).toContain('Will you pay him?');
    for (const x of paragraphs(out).flatMap(sentences)) expect(long).toContain(x);
  });
  it('leaves a short one as it is, and never cuts a speech or a praenomen', () => {
    expect(heartOf('It rains. Nobody comes.')).toBe('It rains. Nobody comes.');
    expect(sentences('M. Tullius says "Go. Now." He goes.')).toEqual(['M. Tullius says "Go. Now."', 'He goes.']);
  });
  it('says one sentence of what was read before, and knows the same words about another man', () => {
    const known = new Set(sentenceKeys(long));
    expect(knownShare(long.replace('Marcus Atilius', 'Gaius Cluvius'), known)).toBeGreaterThan(0.9);
    expect(wordCount(heartOf(long, [], known))).toBeLessThan(25);
  });
  it('tells what came of it in a line', () => {
    // how it begins and how it ends: the end says whether it went well (R831)
    const all = sentences(long.replace(/\n+/g, ' ')), line = resultLine(long);
    expect(wordCount(line)).toBeLessThanOrEqual(Math.max(26, wordCount(all[0]) + wordCount(all[all.length - 1])));
    expect(line.startsWith(all[0]) && line.endsWith(all[all.length - 1])).toBe(true);
    expect(line).toContain('…');
    expect(resultLine('He bows.')).toBe('He bows.');
  });
  it('has its handwritten ones for scenes that exist, short, with whole quotations and every name it captures', () => {
    for (const all of [BREVIS, BREVIS_MORE]) for (const [id, ways] of Object.entries(all)) {
      expect(EVENTS[id], id).toBeTruthy();
      for (const [re, say] of ways) {
        const groups = new RegExp(`${re.source}|`).exec('')!.length - 1, used = [...say.matchAll(/\$(\d)/g)].map((m) => Number(m[1]));
        for (const n of used) expect(n, id).toBeLessThanOrEqual(groups);
        expect((say.match(/"/g) ?? []).length % 2, id).toBe(0);
        expect(wordCount(say), id).toBeLessThanOrEqual(64);
        expect(say, id).not.toMatch(/[—–]/);
      }
    }
  });
  it('does not say that she lost when she is free', () => {
    const won = 'The praetor talks with the men on either side of him, behind his hand.\n\nShe is free. She was free this morning, the law says; it had only not been noticed. She asks Sp. Javolenus what she has to do now, and he says nothing.';
    expect(byHand('day_court_urn', won)).toMatch(/She is free/);
    expect(byHand('day_court_urn', won)).not.toMatch(/She is his/);
  });
});

describe('the pace of the windows', () => {
  const small = () => ({ eventId: 'nundinae', ctx: {} });
  it('lets one small thing in, and sees to the next as one short line', () => {
    const s = game();
    s.pending = [small()]; keepPace(s); expect(s.pending).toHaveLength(1);
    noteRead(s, s.pending[0]); s.pending = [];
    s.month = (s.month + 1) % 12;
    const lines = s.log.length;
    s.pending = [small()]; keepPace(s);
    expect(s.pending).toHaveLength(0);
    expect(s.log.length - lines).toBeLessThanOrEqual(1);
    for (const l of s.log.slice(lines)) expect(words(l.text)).toBeLessThanOrEqual(24);
  });
  it('never keeps a great thing from him, nor puts a small one beside it', () => {
    const s = game(); s.quies!.at = [1, 2, 3];
    s.pending = [small(), { eventId: 'lis_nomen_1', ctx: {} }];
    const valid = EVENTS.lis_nomen_1.valid; EVENTS.lis_nomen_1.valid = undefined;
    try { keepPace(s); } finally { EVENTS.lis_nomen_1.valid = valid; }
    expect(s.pending.map((p) => p.eventId)).toEqual(['lis_nomen_1']);
  });
  it('takes no risk and pays no money for him', () => {
    const s = game(), ev = EVENTS.nundinae, was = ev.options;
    ev.options = [{ label: 'a', hint: () => '−100 denarii', effect: () => '' }, { label: 'b', hint: () => '40%: dignitas +5', effect: () => '' }, { label: 'c', hint: () => 'Stress +1', effect: () => '' }];
    try { expect(usualAnswer(s, small())).toBe(2); ev.options = ev.options.slice(0, 2); expect(usualAnswer(s, small())).toBeUndefined(); const money = s.player.money; const pe = small(); s.pending = [pe]; settle(s, pe); expect(s.pending).toEqual([]); expect(s.player.money).toBe(money); } finally { ev.options = was; }
  });
  it('gives a soldier his old post at the second muster, and another when he asks', () => {
    const s = game();
    s.player.soldier = { rank: 0, province: 'hispania_ulterior', role: 'line', renown: 0, regard: 50, bond: 50 } as unknown as NonNullable<GameState['player']['soldier']>;
    const pe = { eventId: 'season_muster', ctx: {} };
    s.pending = [pe]; keepPace(s); expect(s.pending).toHaveLength(1);
    noteRead(s, pe); expect(wordsKnown(s, pe)).toBe(true);
    s.year++; s.pending = [{ ...pe }]; keepPace(s);
    expect(s.pending).toEqual([]); expect(s.player.soldier.role).toBe('line'); expect(mayAskPost(s)).toBe(true);
    askPost(s); expect(s.pending[0]?.eventId).toBe('season_muster'); expect(mayAskPost(s)).toBe(false);
    keepPace(s); expect(s.pending).toHaveLength(1);
  });
  it('keeps nothing at all where the scenes are asked for as they come', () => {
    const s = game(); setQuiet(s, false); s.pending = [small(), small()]; keepPace(s);
    expect(s.pending).toHaveLength(2); expect(s.quies).toBeUndefined();
  });
  it('is plain JSON, and small', () => {
    const l = LIVES[0]; let kept: GameState | undefined;
    readLife(l, 6, (s, _pe, t) => { kept = s; return t; }, (s) => setQuiet(s, true));
    expect(JSON.parse(JSON.stringify(kept!.quies))).toEqual(kept!.quies);
    expect(JSON.stringify(kept!.quies).length).toBeLessThan(40_000);
  });
});

describe('time passes when it is asked to', () => {
  it('runs the most of every half-year', () => {
    let asked = 0, ran = 0;
    for (const l of LIVES.slice(0, 4)) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Valerius', background: l.background, scenario: l.scenario, seed: l.seed }); setQuiet(s, true);
      for (let k = 0; k < 8 && !s.gameOver; k++) {
        for (let g = 0; s.pending.length && g < 40; g++) { const pe = s.pending[0], open = EVENTS[pe.eventId].options.map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx)); resolveEvent(s, open.length ? open[open.length - 1].i : 0); }
        const r = passTime(s, 6); if (!r.months) break;
        asked += 6; ran += r.months;
        expect(r.waited ?? 0).toBeLessThanOrEqual(3);
      }
    }
    expect(ran / asked).toBeGreaterThan(0.75);
  }, 60_000);
});

describe('the pages', () => {
  const src = (f: string) => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8');
  it('show the short telling with the rest behind "More", and the long one on request', () => {
    expect(src('eventWindow.tsx')).toMatch(/<Telling /); expect(src('stage.tsx')).toMatch(/<Telling /);
    expect(src('store.ts')).toMatch(/longTellings: false, fewWindows: true/);
    expect(src('settings.tsx')).toMatch(/Long tellings/);
  });
});
