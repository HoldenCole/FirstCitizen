// Round 545, part F: voices that belong to one man, a house with secrets of its own, and a life that has a shape.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ASKS, TOPICS } from '../src/data/talk';
import { RES_AEMULI, RES_AMICI } from '../src/data/resAmici';
import { RES_PATRONI } from '../src/data/resPatroni';
import { NATURE_WAYS } from '../src/data/natureWords';
import { voiceScenes } from '../src/data/voices';
import { createNewGame } from '../src/engine/newgame';
import { NOTE_EVERY } from '../src/engine/nature';
import { ownOf, RES_ALL, resMeets, resOf, wasOf } from '../src/engine/res';
import { openTalk } from '../src/engine/sermo';
import type { GameState, Person } from '../src/engine/types';
import { build, type Recipe } from './fixtures/eventStates';

const RECIPES = JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[];
const recipe = (id: string): GameState => build(RECIPES.find((r) => r.id === id)!);
const game = (over: Record<string, unknown> = {}): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 11, scenario: 'catiline', ...over } as Parameters<typeof createNewGame>[0]); s.pending = []; return s; };
const men = (s: GameState): Person[] => Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && s.year - p.birthYear > 50 && !voiceScenes(p).length && p.id !== s.princepsId);
const quiet = (s: GameState): void => { s.pending = []; for (const p of men(s)) s.families[p.familyId].relation = 0; };

/** Whole sentences, quotes in pairs, no dash for ornament, no loose ends of a template. */
export function clean(t: string): void {
  expect(t, t).not.toMatch(/[—–]| - |\$\{|undefined|NaN|\[object|\b(the|a|an|of|to|and|his|her|in|is|was|for|with|on|at|by)\s+\1\b/i);
  expect(t.trim(), t).toMatch(/[.!?"]$/);
  expect((t.match(/"/g) ?? []).length % 2, t).toBe(0);
}

describe('each man has one matter', () => {
  it('there are enough of them, each with a beginning, a middle and an end', () => {
    expect(RES_PATRONI.length).toBeGreaterThanOrEqual(12);
    expect(RES_AEMULI.length).toBeGreaterThanOrEqual(6);
    expect(RES_AMICI.length).toBeGreaterThanOrEqual(6);
    expect(new Set(RES_ALL.map((r) => r.id)).size).toBe(RES_ALL.length);
    for (const r of RES_ALL) {
      expect(r.stages.length, r.id).toBeGreaterThanOrEqual(3);
      for (const st of r.stages) {
        if (st.topic) { expect(TOPICS.some((t) => t.id === st.topic), st.topic).toBe(true); continue; }
        if (st.ask) expect(ASKS.some((a) => a.id === st.ask), st.ask).toBe(true);
        for (const did of ['', '000', '111', '222', 'aaa', 'b1c', '0a2']) {
          const w = wasOf({ praenomen: 'Gaius', nomen: 'Vibius', cognomen: 'Rufus', gender: 'm' } as Person, did);
          clean(st.open!(w));
          const l = st.ans!(w);
          expect(l.length).toBe(3);
          for (const [you, he] of l) { clean(you); clean(he); }
        }
      }
      r.aside.forEach(clean);
    }
  });
  it('is dealt at the first talk, kept, and told to its end over years', () => {
    const s = game({ scenario: 'gracchi' }); quiet(s);
    const p = men(s).find((x) => !x.hist)!;
    p.opinion = 20;
    const seen: string[] = [];
    for (let k = 0; k < 24 && (ownOf(s, p.id)?.stage ?? 0) < 3; k++) {
      s.pending = []; s.stats.monthsPlayed += 5;
      if (!openTalk(s, p.id, 'call')) continue;
      const c = s.pending[0].ctx;
      if (c.src === 'o') seen.push(`${c.key}${c.i}@${s.stats.monthsPlayed}`);
      else expect(TOPICS[Number(c.i)]?.id ?? '', 'no other man\'s matter').not.toMatch(/^a_/);
      expect(EVENTS.sermo.text(s, c).length).toBeGreaterThan(60);
      resolveEvent(s, k % 3); if (s.pending.length) resolveEvent(s, k % 3);
    }
    const own = ownOf(s, p.id)!;
    expect(own.stage).toBe(own.res.stages.length);
    expect(seen.map((x) => x.split('@')[0])).toEqual([0, 1, 2].map((n) => `${own.res.id}${n}`));
    const at = seen.map((x) => Number(x.split('@')[1]));
    expect(at[1] - at[0]).toBeGreaterThanOrEqual(9);
  });
  it('no two men have the same, nor does the next man of the next game', () => {
    const s = game({ scenario: 'gracchi', heard: {} });
    const l = men(s).slice(0, 9).map((p) => resOf(s, p)!.res.id);
    expect(new Set(l).size).toBe(l.length);
    const t = game({ scenario: 'gracchi', seed: 77, heard: s.heard });
    const next = resOf(t, men(t)[0])!.res.id;
    expect(l).not.toContain(next);
    const u = game({ scenario: 'gracchi' });
    expect(resOf(u, men(u)[0])!.res.id).toBe(resOf(game({ scenario: 'gracchi' }), men(u)[0])!.res.id); // no dice
  });
  it('a friend comes with his, and is not kept to the hearth of a great man', () => {
    const s = game(); quiet(s);
    const p = men(s)[0];
    s.player.friends = [p.id]; p.opinion = 60; s.stats.monthsPlayed = 41;
    const x = resMeets(s)!;
    expect(x.ctx).toMatchObject({ pid: p.id, src: 'o', kind: 'meet', i: 0 });
    expect(RES_AMICI.some((r) => r.id === x.ctx.key)).toBe(true);
    s.pending = [x]; resolveEvent(s, 0);
    s.stats.monthsPlayed += 5;
    expect(resMeets(s)).toBeUndefined();
    s.stats.monthsPlayed += 12;
    const y = resMeets(s);
    expect(y?.ctx.pid === p.id && y.ctx.i === 1).toBe(true);
  });
});

describe('the workings of talk', () => {
  it('his opinion is not shown before you have spoken, and stands in the details', () => {
    const s = game(); quiet(s);
    const p = men(s)[0];
    openTalk(s, p.id, 'call');
    const c = s.pending[0].ctx, o = EVENTS.sermo.options;
    for (const i of [0, 1, 2]) { expect(o[i].hint!(s, c)).not.toMatch(/opinion/i); expect(o[i].details!(s, c)).toMatch(/^His opinion/); }
    s.flags.talkShown = 1;
    expect(o[0].hint!(s, c)).toMatch(/^His opinion/);
    delete s.flags.talkShown;
    let out = resolveEvent(s, 0); if (s.pending.length) out = resolveEvent(s, 0);
    expect(out).toMatch(/opinion/);
  });
});

describe('what he says of himself', () => {
  it('comes once a year at the most, in other words each time, and never beside the dead', () => {
    const s = recipe('friend_loan');
    const said = (): boolean => { const t = recipe('friend_loan'); Object.assign(t.flags, s.flags); t.stats.monthsPlayed = s.stats.monthsPlayed; t.people[t.playerId].traits = ['generous']; t.player.money = 1e6; const out = EVENTS.friend_loan.options[1].effect(t, t.pending[0].ctx); s.flags = t.flags; heard.push(out); return [NATURE_WAYS.stingy!.against, 'You cross the street'].flat().some((w) => out.includes(w)); };
    const heard: string[] = [];
    s.stats.monthsPlayed = 100;
    expect(said()).toBe(true);
    s.stats.monthsPlayed += 3; expect(said()).toBe(false); expect(heard[1]).toMatch(/Stress|stress/);
    s.stats.monthsPlayed += NOTE_EVERY; expect(said()).toBe(true);
    expect(heard[2]).not.toBe(heard[0]);
    s.stats.monthsPlayed += NOTE_EVERY; s.flags.natureGrief = s.stats.monthsPlayed + 2; expect(said()).toBe(false);
  });
  it('a scene in the dress of its age has choices of its own, and no act of the older one', () => {
    const s = recipe('salutatio');
    s.people[s.playerId].traits = ['generous'];
    const c = { ...s.pending[0].ctx, day: 'x' };
    expect(EVENTS.salutatio.options[1].hint!(s, c)).not.toContain('nature');
  });
});

describe('the bride', () => {
  it('of thirty-five does not speak like the bride of fourteen', () => {
    const texts = [14, 35].map((n) => { const s = recipe('sponsa_loquitur'), c = s.pending[0].ctx, w = s.people[String(c.pid)]; w.birthYear = s.year - n; if (w.birthYear === 0) w.birthYear = -1; return [EVENTS.sponsa_loquitur.text(s, c), ...[0, 1, 2].map((i) => EVENTS.sponsa_loquitur.options[i].effect(s, c))]; });
    texts[0].forEach((t, i) => expect(t.replace(/Her opinion.*|\d+/g, '')).not.toBe(texts[1][i].replace(/Her opinion.*|\d+/g, '')));
    expect(texts[1].join(' ')).not.toMatch(/I will be short|My brother does that|My father wishes it/);
  });
});
