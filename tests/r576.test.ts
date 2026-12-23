// Round 576: great men who are not each other. Each is one of eight sorts for as long as he lives, with a story, a joke and
// a way of talking of his own; he remembers what you did for him, and says so when you need him.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { MAGNI, SERVED, type Magnus } from '../src/data/magni';
import { ASKS, ASKS_AGE, TOPICS } from '../src/data/talk';
import { voiceScenes } from '../src/data/voices';
import { createNewGame } from '../src/engine/newgame';
import { performAction } from '../src/engine/actions';
import { openTalk } from '../src/engine/sermo';
import { dealMagnus, foreseen, isGreat, isReal, magnusComes, magnusMeets, STORY_GAP } from '../src/engine/magnus';
import { fill, magniOf, magnusOf, seenOf, memText, memToken, recOf, remember, speech } from '../src/engine/magnusState';
import { wasOf } from '../src/engine/res';
import { TASKS } from '../src/engine/tiroPatronus';
import { playerDies } from '../src/engine/family';
import { shortName } from '../src/engine/util';
import { build, type Recipe } from './fixtures/eventStates';
import type { GameState, Person } from '../src/engine/types';

const RECIPES = JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[];
const game = (seed = 11, scenario = 'hannibal'): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario } as Parameters<typeof createNewGame>[0]); s.pending = []; s.player.inRome = true; return s; };
const great = (s: GameState): Person[] => Object.values(s.people).filter((p) => p.alive && isGreat(p) && p.familyId !== s.playerFamilyId && p.id !== s.princepsId && !p.exiled);
/** Men the game made up, praetorian and old enough for any sort. */
function made(s: GameState, n: number): Person[] {
  const l = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !isReal(s, p) && p.id !== s.princepsId && !voiceScenes(p).length).slice(0, n);
  for (const p of l) { p.senator = true; p.exiled = false; p.birthYear = s.year - 62; p.opinion = 20; if (!isGreat(p)) p.offices.push({ office: 'praetor', year: s.year - 12 } as Person['offices'][number]); s.families[p.familyId].relation = 0; }
  return l;
}
const step = (s: GameState, i: number): string => resolveEvent(s, i);
const him = { praenomen: 'Gaius', nomen: 'Vibius', cognomen: 'Rufus', gender: 'm' } as Person;
const clean = (t: string): void => {
  expect(t, t).not.toMatch(/[—–]| - |\$\{|undefined|NaN|\[object|\[\[|\]\]|\bHE\b|\bYOU\b|\bX\b|\b(the|a|an|of|to|and|his|her|in|is|was|for|with|on|at|by)\s+\1\b/);
  expect(t.trim(), t).toMatch(/[.!?"]$/);
  expect((t.match(/"/g) ?? []).length % 2, t).toBe(0);
};
const DIDS = ['', '000', '111', '222', '012', 'aaa', 'b1c'];
const told = (did: string) => ({ w: wasOf(him, did), age: 61 });
/** Every line of his, with the names not yet put in. */
const linesOf = (m: Magnus): string[] => [m.seen, ...m.open, ...m.good, ...m.bad, ...m.back, ...m.side, ...m.says, m.take, m.commend, m.own, m.leave, m.trial, m.lost, m.cold, m.taught, m.grave,
  ...[...m.ways, m.recall].flatMap((w) => [w.open, ...w.ans.flatMap((a) => [a[0], a[1]])]), ...new Set(m.story.flatMap((b) => DIDS.flatMap((d) => [b.open(told(d)), ...b.ans(told(d)).flatMap((a) => [a[0], a[1]])])))];

describe('eight sorts of great man', () => {
  it('each has a story of four parts or more, a joke, ways and lines, and every one of them is a whole sentence', () => {
    expect(MAGNI.length).toBe(8);
    const s = game();
    for (const m of MAGNI) {
      expect(m.story.length, m.id).toBeGreaterThanOrEqual(4);
      expect(m.ways.length, m.id).toBeGreaterThanOrEqual(2);
      for (const l of [m.open, m.good, m.bad, m.side]) expect(l.length, m.id).toBeGreaterThanOrEqual(3);
      for (const b of m.story) for (const d of DIDS) { expect(b.ans(told(d)).length).toBe(3); clean(fill(s, him, b.open(told(d)))); }
      for (const t of linesOf(m)) if (t !== m.seen && t !== m.take && t !== m.own) for (const x of ['', 'you rode through the night with my letter']) if (x || !/\bX\b/.test(t.replace(/\[\[[\s\S]*?\]\]/g, ''))) clean(fill(s, him, t, x));
      for (const a of [...m.story.flatMap((b) => b.ans(told(''))), ...m.ways.flatMap((w) => w.ans), ...m.recall.ans]) if (a[3]) expect(a[3], a[3]).toMatch(/^you .*[^.!?]$/);
      for (const w of [...m.ways, m.recall]) expect(w.ans.length).toBe(3);
    }
  });
  it('what he remembers in a set speech begins with a capital when it begins the sentence', () => {
    const s = game();
    for (const m of MAGNI) for (const t of [m.commend, m.leave, m.trial, m.lost, m.recall.open, ...m.back]) {
      const out = fill(s, him, t, 'you broke my seal');
      expect(out).not.toMatch(/(^|[.!?] |[.!?]" )"?you broke/);
      expect(out).not.toMatch(/[a-z,] You broke/);
    }
  });
  it('a line of one is never a line of another, and the mule belongs to one sort only', () => {
    const seen = new Map<string, string>();
    for (const m of MAGNI) for (const t of linesOf(m)) if (t.length > 22) { expect(seen.get(t) ?? m.id, t).toBe(m.id); seen.set(t, m.id); }
    const owned = MAGNI.flatMap((m) => m.owns);
    expect(new Set(owned).size).toBe(owned.length);
    for (const o of owned) expect([...TOPICS, ...ASKS, ...ASKS_AGE].some((t) => t.id === o), o).toBe(true);
    expect(MAGNI.filter((m) => m.owns.includes('f_name')).map((m) => m.id)).toEqual(['populus']);
  });
  it('every errand that he can give has something for him to remember', () => {
    for (const t of TASKS) { const l = SERVED[t.id.slice(7)]; expect(l, t.id).toBeTruthy(); expect(l.length, t.id).toBe(EVENTS[t.id].options.length); for (const a of l) for (const x of a) if (x) expect(x).toMatch(/^(you|a stone) .*[^.!?]$/); }
  });
});

describe('the dealing', () => {
  it('gives eight men eight sorts, the ninth none, and each keeps his', () => {
    const s = game(), l = made(s, 9), rng = s.rng;
    expect(l.length).toBe(9);
    s.year = -140;
    for (const p of l) p.birthYear = s.year - 62;
    const got = l.map((p) => dealMagnus(s, p)?.id);
    expect(new Set(got.slice(0, 8)).size).toBe(8);
    expect(got[8]).toBeUndefined();
    s.year += 9;
    expect(l.map((p) => dealMagnus(s, p)?.id)).toEqual(got);
    expect(s.rng).toEqual(rng);
  });
  it('goes by what is known of him', () => {
    const s = game(), [a, b, c, d] = made(s, 4);
    s.heard = undefined;
    for (const p of [a, b, c, d]) { p.traits = []; p.stats = { ...p.stats, martial: 8, learning: 8, stewardship: 8, oratory: 8 }; p.faction = 'moderates'; }
    a.traits = ['veteran', 'brave']; a.stats.martial = 17; b.traits = ['greedy']; b.stats.stewardship = 15; c.traits = ['craven']; d.faction = 'populares'; d.traits = ['charismatic']; d.stats.oratory = 14;
    expect([a, b, c, d].map((p) => dealMagnus(s, p)!.id)).toEqual(['castra', 'nummi', 'timidus', 'populus']);
  });
  it('is the same when you choose him as when he was described to you', () => {
    const s = game(), l = made(s, 3), f = foreseen(s, l);
    s.pending = [{ eventId: 'tiro_pick', ctx: { o: 1, fol: 0, folN: 0, m0: l[0].id, m1: l[1].id, m2: l[2].id } }];
    const text = EVENTS.tiro_pick.text(s, s.pending[0].ctx);
    f.forEach((m, i) => expect(text).toContain(seenOf(l[i], m!)));
    const out = step(s, 2);
    expect(magnusOf(s, l[2].id)!.id).toBe(f[2]!.id);
    expect(out).toContain(fill(s, l[2], f[2]!.take).slice(0, 20));
    expect(magniOf(s).length).toBe(1);
  });
  it('passes to your heir as the man he was, without the story over again', () => {
    const s = game(), [p] = made(s, 1), id = dealMagnus(s, p)!.id;
    remember(s, p.id, memToken('letter', 0, true, true));
    s.people.kid = { ...structuredClone(s.people[s.playerId]), id: 'kid', praenomen: 'Publius', birthYear: s.year - 20, fatherId: s.playerId, childrenIds: [], offices: [], spouseId: undefined } as Person;
    s.people[s.playerId].childrenIds.push('kid'); s.player.heirId = 'kid';
    playerDies(s, 'of a fever');
    expect(Object.keys(s.sflags).filter((k) => k.startsWith('magnus_'))).toEqual([]);
    expect(magnusOf(s, p.id)!.id).toBe(id);
    dealMagnus(s, p);
    expect(recOf(s, p.id)!.stage).toBe(4);
    expect(recOf(s, p.id)!.mems).toEqual([]);
  });
});

/** Follow him for so many months, always giving the same answer; what was said. */
function follow(s: GameState, p: Person, months: number, pick: (n: number) => number): { key: string; text: string }[] {
  const out: { key: string; text: string }[] = [];
  for (let n = 0; n < months; n++) {
    s.stats.monthsPlayed++; s.month = (s.month + 1) % 12; if (!s.month) s.year++;
    s.pending = [];
    if (!openTalk(s, p.id, 'follow')) continue;
    for (let k = 0; k < 2 && s.pending[0]?.eventId === 'sermo'; k++) { const e = s.pending[0]; out.push({ key: `${e.ctx.src}${e.ctx.key ?? e.ctx.i}${e.ctx.turn}`, text: EVENTS.sermo.text(s, e.ctx) }); step(s, pick(n)); }
  }
  return out;
}

describe('the years at his side', () => {
  it('he tells his story in order, to its end, months apart, and nothing twice; no dice', () => {
    for (const [seed, pick] of [[11, 0], [12, 1], [13, 2]] as const) {
      const s = game(seed), [p] = made(s, 1);
      const said = follow(s, p, 48, () => pick), beats = said.filter((x) => /^gs/.test(x.key)).map((x) => x.key);
      expect(beats).toEqual(['gs01', 'gs11', 'gs21', 'gs31']);
      expect(said.filter((x, i) => x.key[0] !== 'm' && said.findIndex((y) => y.text === x.text) !== i)).toEqual([]);
      expect(recOf(s, p.id)!.stage).toBe(4);
      expect(STORY_GAP).toBeGreaterThanOrEqual(6);
    }
    const s = game(), [p] = made(s, 1), rng = JSON.stringify(s.rng);
    openTalk(s, p.id, 'follow'); step(s, 0);
    expect(JSON.stringify(s.rng)).toBe(rng);
  });
  it('two men whom you follow do not say one line in common', () => {
    const s = game(), [a, b] = made(s, 2);
    const x = follow(s, a, 40, () => 0).map((t) => t.text.replaceAll(shortName(a), 'HIM')), y = follow(s, b, 40, () => 0).map((t) => t.text.replaceAll(shortName(b), 'HIM'));
    expect(magnusOf(s, a.id)!.id).not.toBe(magnusOf(s, b.id)!.id);
    expect(x.filter((t) => y.includes(t))).toEqual([]);
  });
  it('only the friend of the people asks after the mule', () => {
    const mule = TOPICS.findIndex((t) => t.id === 'f_name');
    for (let seed = 20; seed < 26; seed++) {
      const s = game(seed), [p] = made(s, 1);
      const m = dealMagnus(s, p)!, said = follow(s, p, 60, () => 0);
      if (m.id !== 'populus') expect(said.some((x) => x.key === `t${mule}1`), m.id).toBe(false);
    }
  });
  it('an errand is remembered, he comes back to it by name, and says more of it when you stand and when you go', () => {
    const s = game(), [p] = made(s, 1);
    s.sflags.tiroPatron = p.id; s.sflags.tiroOf = s.playerId; dealMagnus(s, p);
    const m = magnusOf(s, p.id)!, ctx = { pid: p.id, o: 0, b: 0 };
    s.pending = [{ eventId: 'tiro_t_letter', ctx }];
    expect(EVENTS.tiro_t_letter.text(s, ctx).startsWith(fill(s, p, m.open[0]))).toBe(true);
    step(s, 0);
    expect(recOf(s, p.id)!.mems).toEqual(['letter.0w+']);
    const said = follow(s, p, 30, () => 0);
    const back = said.find((x) => x.key === 'gr1')!;
    expect(back.text).toContain('rode through the night with my letter');
    expect(back.text).toContain('Marcus');
    expect(speech(s, p, 'commend')).toContain('rode through the night with my letter');
    expect(speech(s, p, 'leave')).toContain('rode through the night with my letter');
  });
  it('a botched errand is remembered as one', () => {
    const s = game(), [p] = made(s, 1);
    dealMagnus(s, p);
    const m = magnusOf(s, p.id)!;
    expect(memText(m, 'letter.1l-')).toBe('you broke my seal');
    expect(memText(m, 'letter.1w+')).toBe('');
    remember(s, p.id, 'letter.1l-');
    expect(speech(s, p, 'commend')).not.toContain('seal');
  });
  it('the month at his side is described in his own way', () => {
    const s = game(), [p] = made(s, 1);
    const out = performAction(s, 'tirocinium', p.id);
    const m = magnusOf(s, p.id);
    expect(m, String(out)).toBeTruthy();
    expect(m!.side.some((t) => String(out).includes(fill(s, p, t)))).toBe(true);
  });
});

describe('men of history', () => {
  it('have manners and memory, and no story', () => {
    let n = 0;
    for (const sc of ['hannibal', 'gracchi', 'social', 'catiline', 'nero', 'trajan']) {
      const s = game(5, sc);
      for (const p of great(s).filter((x) => isReal(s, x) && !voiceScenes(x).length).slice(0, 3)) {
        const m = dealMagnus(s, p);
        if (!m) continue;
        n++;
        expect(m.id).not.toBe('graeca');
        if (!p.traits.includes('craven')) expect(m.id).not.toBe('timidus');
        const said = follow(s, p, 26, () => 0);
        expect(said.filter((x) => /^(gs|o)/.test(x.key)).map((x) => x.key), shortName(p)).toEqual([]);
        expect(said.some((x) => /^gw/.test(x.key))).toBe(true);
      }
    }
    expect(n).toBeGreaterThan(5);
  });
});

describe('he comes', () => {
  const ready = (): [GameState, Person] => { const s = game(), [p] = made(s, 1); dealMagnus(s, p); remember(s, p.id, 'letter.0w+'); s.stats.monthsPlayed = 30; return [s, p]; };
  const accuse = (s: GameState, p: Person): void => { s.player.trial = { id: 't', charge: 'civil', prosecutorId: p.id, defendantId: s.playerId, playerRole: 'defendant', strength: 50, month: 6, year: s.year, prepared: 0 } as unknown as GameState['player']['trial']; };
  it('to your first trial, once, with what you did for him', () => {
    const [s, p] = ready();
    expect(magnusComes(s)).toBeUndefined();
    accuse(s, p);
    const e = magnusComes(s)!;
    expect(e.eventId).toBe('magnus_iudicium');
    const t = EVENTS.magnus_iudicium.text(s, e.ctx);
    clean(t);
    expect(t).toContain('rode through the night with my letter');
    EVENTS.magnus_iudicium.options[0].effect(s, e.ctx);
    expect(s.player.trial!.prepared).toBe(1);
    expect(magnusComes(s)).toBeUndefined();
  });
  it('and not if you have wronged him: then you may go and ask', () => {
    const [s, p] = ready();
    remember(s, p.id, 'letter.1l-'); p.opinion = -20; accuse(s, p);
    const e = magnusComes(s)!, ev = EVENTS.magnus_iudicium;
    expect(ev.options.slice(0, 4).map((o) => !!o.hidden?.(s, e.ctx))).toEqual([true, true, false, false]);
    expect(ev.options[2].effect(s, e.ctx)).toContain('you broke my seal'.replace('my', 'his'));
  });
  it('after your first defeat, and never in the first year and a half', () => {
    const [s, p] = ready();
    s.player.lastElection = { office: 'quaestor', year: s.year, seats: 1, rows: [{ id: p.id }, { id: s.playerId }] } as unknown as GameState['player']['lastElection'];
    s.stats.monthsPlayed = 17;
    expect(magnusComes(s)).toBeUndefined();
    s.stats.monthsPlayed = 18;
    const e = magnusComes(s)!;
    expect(e.eventId).toBe('magnus_repulsa');
    clean(EVENTS.magnus_repulsa.text(s, e.ctx));
  });
  it('and when you have left him he sends for you to hear the rest of it', () => {
    const s = game(), [p] = made(s, 1);
    follow(s, p, 1, () => 0);
    s.stats.monthsPlayed = 22 + STORY_GAP; s.pending = [];
    const e = magnusMeets(s) ?? (s.stats.monthsPlayed += 11, magnusMeets(s));
    expect(e?.ctx.key).toBe('s1');
    clean(EVENTS.sermo.text(s, e!.ctx));
  });
  it('the samples of the two scenes build', () => {
    for (const id of ['magnus_iudicium', 'magnus_repulsa']) { const r = RECIPES.find((x) => x.id === id)!, s = build(r); expect(EVENTS[id].text(s, { ...r.c, pid: 'x1' } as never).length).toBeGreaterThan(80); }
  });
});
