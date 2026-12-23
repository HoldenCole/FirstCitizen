// Round 710, the generation change: funerals that do not repeat, the family's own voices, a real last evening, the heir's
// first morning, and deeds that stay with the man who did them.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { playerDies } from '../src/engine/family';
import { FIRST, LAST, SECOND, WRONGED, kindOf } from '../src/data/exsequiae';
import { SUI, type KinRel } from '../src/data/exsequiaeSui';
import type { Grave } from '../src/data/vitae';
import { kinTold, wantWords } from '../src/engine/funus';
import { DEATHS, FALLS, REST, UNDONE, bookLine, type Last, type RestKey } from '../src/data/mortes';
import { ASK, DOOR, POST, WAKE, WAKE_BOY, WAKE_POOR, WANT, WANT_POOR, type Mane } from '../src/data/heresMane';
import { HEIR_MORE } from '../src/data/heres';
import { heresPost, maneScene } from '../src/engine/heresMane';
import { stemma } from '../src/ui/stemma';
import { GHOST, treeRole, withForefathers } from '../src/ui/treeWords';
import { mannerOf, suddenCause } from '../src/engine/mortesState';
import { slowDeath } from '../src/engine/valetudoState';
import { sharedWith } from '../src/engine/una';
import { stopped, type Beat } from '../src/engine/scenae';
import { player } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';

const game = (over: Record<string, unknown> = {}): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 11, scenario: 'gracchi', ...over } as Parameters<typeof createNewGame>[0]); s.pending = []; return s; };
/** Whole sentences, quotes in pairs, no dash for ornament, no loose ends of a template. */
function clean(t: string): void {
  expect(t, t).not.toMatch(/[—–]| - |\$\{|undefined|NaN|\[object|\b(the|a|an|of|to|and|his|her|in|is|was|for|with|on|at|by)\s+\1\b/i);
  expect(t.trim(), t).toMatch(/[.!?"]$/);
  expect((t.match(/"/g) ?? []).length % 2, t).toBe(0);
}
function whole(b: Beat): void {
  clean(b.text);
  expect(b.opts.length).toBeGreaterThanOrEqual(2);
  for (const o of b.opts) { clean(o.say); clean(stopped(o.then)); if (o.p !== undefined) expect(o.bad, o.say).toBeTruthy(); if (o.bad) clean(stopped(o.bad)); }
  // a choice does something, and no two do the same
  const sum = b.opts.map((o) => JSON.stringify([o.g, o.p, o.bg, o.also, o.k]));
  expect(new Set(sum).size, b.text.slice(0, 80)).toBe(sum.length);
}
/** A grown son of the head, who will follow him. */
function son(s: GameState, id: string, name: string, years = 24): Person {
  const pc = player(s), p = { ...structuredClone(pc), id, praenomen: name, birthYear: s.year - years, fatherId: pc.id, motherId: pc.spouseId, adoptedBy: undefined, childrenIds: [], offices: [], spouseId: undefined, opMods: [], deeds: [], alive: true } as Person;
  s.people[id] = p; pc.childrenIds.push(id); s.player.heirId = id;
  return p;
}
function playOut(s: GameState, ids: RegExp, n = 0, max = 14): { id: string; title: string; text: string }[] {
  const seen: { id: string; title: string; text: string }[] = [];
  while (max-- > 0 && s.pending[0] && ids.test(s.pending[0].eventId)) {
    const pe = s.pending[0], ev = EVENTS[pe.eventId], open = ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx));
    seen.push({ id: pe.eventId, title: typeof ev.title === 'function' ? ev.title(s, pe.ctx) : String(ev.title), text: ev.text(s, pe.ctx) });
    resolveEvent(s, open[Math.min(n, open.length - 1)].i);
  }
  return seen;
}
const ORDINARY = ['He forgave me my debt', 'He spoke for me in court', 'He held the line beside me in the war', 'He taught me how to read a contract', 'He spared my son', 'He made me quaestor', 'He was kind to me'];

describe('what is said at a grave', () => {
  it('every speech is whole, for a man or a woman, by day or by lantern, with a child to answer or a man', () => {
    for (const f of [true, false]) for (const quiet of [true, false]) for (const young of [true, false]) for (const pyre of [true, false]) for (const wants of ['', 'to see his table full']) for (const score of [undefined, 0, 1, 2] as const) {
      const v = { name: f ? 'Livia' : 'A. Rupilius', f, said: 'he forgave me my debt', kin: f };
      const g: Grave = { dead: 'M. Tullius', heir: 'P. Tullius', son: true, young, quiet, pyre, steward: 'Pallas', wants, a: v, b: v, w: v, did: '', first: f, at: young ? 1 : 2, ...(score === undefined ? {} : { vow: { want: 'a place of his own on the wall', score, line: 'He got as far as the door', way: 'He used to look at it' } }) };
      for (const l of [...FIRST, ...SECOND, ...WRONGED]) whole(l.beat(g));
      for (const l of LAST) whole(l(g));
    }
  });
  it('and so is every word of his own people', () => {
    for (const rel of Object.keys(SUI) as KinRel[]) for (const l of SUI[rel]) for (const young of [true, false]) for (const pyre of [true, false]) {
      whole(l.beat(kinTold({ pid: 'x', rel, v: 0, name: 'Livia', f: rel !== 'brother' && rel !== 'freed', met: 'he freed my old nurse', lost: 'he never spoke of the year he never gave me', feud: 'my brother', deed: 'he took my mother in' }, { dead: 'M. Tullius', heir: 'P. Tullius', son: true, young, pyre, quiet: !pyre, steward: 'Pallas' })));
    }
    expect(Object.keys(wantWords).length).toBeGreaterThan(5);
  });
  it('a debt is spoken of by one who had a debt', () => {
    expect(ORDINARY.map(kindOf)).toEqual(['money', 'court', 'war', 'taught', 'spared', 'office', '']);
  });
});

const LAST_MAN: Last = { name: 'M. Tullius', age: 57, year: -100, heir: 'Publius', heirRel: 'son', writer: 'P. Tullius', child: false, wife: 'Livia', friend: 'A. Rupilius', foe: 'C. Verres', slave: 'Eros', steward: 'Pallas', line: 'Marcus Tullius died suddenly, aged 57.', book: 0 };
describe('a man who dies at once', () => {
  it('has a last day that is whole, whoever is in his house', () => {
    for (const t of [LAST_MAN, { ...LAST_MAN, child: true, wife: '', friend: '', foe: '', slave: '', book: 3 }]) {
      for (const d of DEATHS) { whole(d.open(t)); whole(d.end(t)); }
      for (const l of Object.values(FALLS).flat()) { whole(l.open(t)); whole(l.end(t)); }
      for (const k of Object.keys(UNDONE) as RestKey[]) {
        const b = UNDONE[k](t); whole(b);
        for (const o of b.opts) whole(REST[k]({ k: o.k!, old: 'your father', Old: 'Your father', name: 'C. Verres', steward: 'Pallas', wife: t.wife, son: true, young: t.child }));
      }
      for (let i = 0; i < 5; i++) clean(bookLine({ ...t, book: i }));
    }
    for (const d of DEATHS) expect(slowDeath(d.cause), d.cause).toBe(false);
    expect(new Set(DEATHS.map((d) => d.cause)).size).toBe(DEATHS.length);
  });
  it('dies of what his life was, and no head of his house has died so', () => {
    const s = game(); s.people[s.playerId].birthYear = s.year - 56; s.people[s.playerId].senator = true;
    const seen = Array.from({ length: 8 }, () => { const c = suddenCause(s); s.player.generation++; return c; });
    expect(new Set(seen).size).toBe(8);
    const camp = game(); camp.player.command = { province: 'asia', legions: 2 } as GameState['player']['command']; camp.player.inRome = false;
    expect(suddenCause(camp)).toMatch(/chair of judgement|in his tent/);
    expect(mannerOf('killed at Cannae, beside the consul Paullus')).toBe('battle');
    expect(mannerOf('by his own hand, in the old Roman way')).toBeUndefined();
  });
  it('is told in three steps, and what he left undone is kept for the heir', () => {
    const s = game(); s.player.money = 20_000; s.people[s.playerId].birthYear = s.year - 56; son(s, 'kid', 'Publius');
    playerDies(s, 'suddenly, in the hot room of the baths');
    const seen = playOut(s, /mors_subita/);
    expect(seen.length).toBe(3);
    expect(seen[0].text).toContain('in the hot room of the baths'); expect(seen[0].text).toContain('aged 56'); expect(seen[0].text).toContain('P. Tullius');
    expect(seen.map((x) => x.text).join()).not.toContain('in his house in Rome');
    expect(s.sflags.heresRest).toMatch(/^[a-z]+\|[a-z]+\|/);
    expect(s.pending[0].eventId).toBe('succession');
  });
});

describe('four heads of one house', () => {
  it('are buried in other words each time, and the family speaks', () => {
    const s = game({ seed: 5 }), seen: string[] = [], causes: string[] = [];
    for (let g = 0; g < 4; g++) {
      const pc = player(s); pc.birthYear = s.year - 60;
      const outside = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== s.princepsId).slice(0, 3);
      outside.forEach((p, i) => { p.deeds = [{ r: ['You forgave him his debt', 'You spoke for him in court', 'You ruined him'][i], v: [25, 20, -60][i], y: s.year - 3, to: pc.id }]; });
      son(s, `kid${g}`, ['Publius', 'Gaius', 'Lucius', 'Titus'][g]);
      const cause = suddenCause(s); causes.push(cause);
      playerDies(s, cause);
      s.pending = s.pending.filter((p) => /mors_|succession/.test(p.eventId));
      const got = playOut(s, /mors_|succession|exsequiae/, g % 3, 20);
      const grave = got.filter((x) => x.id === 'exsequiae');
      expect(grave.length, got.map((x) => x.title).join(' / ')).toBeGreaterThanOrEqual(3);
      // the first twelve words of each speech, without the names
      for (const x of got.filter((y) => y.id !== 'succession')) seen.push(x.text.split('\n\n').slice(-1)[0].slice(0, 90));
      s.year += 5; s.stats.monthsPlayed += 60; s.pending = [];
    }
    expect(new Set(causes).size).toBe(4);
    expect(seen.length).toBeGreaterThan(20);
    expect(seen.filter((x, i) => seen.indexOf(x) !== i)).toEqual([]);
  });
});

describe('a deed stays with the man who did it', () => {
  it('what a friend remembers of the father is not the best thing that the son has done', () => {
    const s = game(), f = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
    f.opMods = [{ r: 'You kept his estate for him', v: 30 }]; f.deeds = [];
    expect(sharedWith(s, f).map((x) => x.t)).toContain('you kept his estate for him');
    son(s, 'kid', 'Publius');
    playerDies(s, 'after a long illness');
    expect(sharedWith(s, f)).toEqual([]);
    expect(f.opMods[0]).toEqual({ r: 'Your father kept his estate for him', v: 30 });
  });
});


describe('the first morning of an heir', () => {
  /** An heir at Rome, a month after the funeral of a father who had wanted something. */
  const follow = (seed = 7, his = 'land') => {
    const s = game({ seed }), dead = player(s); s.player.money = 60_000; dead.birthYear = s.year - 60;
    s.sflags.vow = his; s.flags.vowAt = 0;
    son(s, 'kid', 'Publius');
    playerDies(s, 'after a long illness');
    playOut(s, /mors_|succession|exsequiae/); s.pending = []; s.stats.monthsPlayed++;
    return { s, dead };
  };
  it('is told in full for a boy, a poor man and the master of a hall, and each choice is its own', () => {
    const base: Mane = { me: 'Publius', full: 'Publius Vettius Varro', age: 24, year: -100, old: 'your father', Old: 'Your father', son: true, steward: 'Pallas', callers: 'nineteen', rel: 'mater', name: 'Livia', f: true, his: '' };
    for (const t of [base, { ...base, old: 'M. Vettius', Old: 'M. Vettius', son: false, his: 'a house where he was at home', f: false }]) {
      for (const f of [...WAKE, ...WAKE_POOR, ...WAKE_BOY, ...DOOR, ...Object.values(ASK).flat()]) whole(f(t));
      for (const f of [...WANT, ...WANT_POOR]) clean(f(t));
      for (const rel of ['mater', 'noverca', 'sib', 'steward'] as const) for (const k of ['stay', 'own', 'brother']) whole(POST[rel]({ ...t, k }));
      for (const [k, list] of Object.entries(HEIR_MORE)) for (const f of list!) for (const way of ['keep', 'change', undefined]) whole(f({ old: t.old, steward: 'Pallas', who: 'Gaius', f: t.f, tie: k === 'sib' ? (t.f ? 'sister' : 'brother') : 'son', answered: '', v: 0, way, thought: way === 'keep' ? 'loved' : 'feared' }));
    }
  });
  it('gives him a want of his own, and never his father\'s', () => {
    const { s } = follow();
    const pe = maneScene(s)!; expect(pe.eventId).toBe('heres_mane');
    expect(maneScene(s)).toBeUndefined();
    s.pending = [pe];
    const seen = playOut(s, /heres_mane/);
    expect(seen.map((x) => x.title)).toEqual(['The First Morning', 'The People at the Door', 'Somebody Asks You', 'Something of Your Own']);
    expect(seen[0].text).toContain('Publius');
    expect(s.sflags.vowHis).toBeTruthy();
    expect(s.sflags.vow).toBeTruthy(); expect(s.sflags.vow).not.toBe(s.sflags.vowHis);
    expect(s.sflags.heresHome).toMatch(/^(mater|noverca|sib|steward)\|(stay|own|brother)\|/);
  });
  it('and what he said, and what was left undone, come back to him months later, once', () => {
    const { s } = follow(); s.pending = [maneScene(s)!]; playOut(s, /heres_mane/);
    s.sflags.heresRest = 'tree|sack||';
    const got: string[] = [];
    for (let m = 0; m < 30; m++) { s.stats.monthsPlayed++; const pe = heresPost(s); if (!pe) continue; got.push(String(pe.ctx.k)); s.pending = [pe]; expect(playOut(s, /heres_post/).length).toBe(1); }
    expect(got).toEqual(['rest', 'home']);
    expect(s.sflags.heresRest ?? s.sflags.heresHome).toBeUndefined();
  });
  it('is not the same morning for the next heir', () => {
    const { s } = follow(), first = maneScene(s)!.ctx;
    son(s, 'kid2', 'Gaius'); s.people[s.playerId].birthYear = s.year - 60;
    playerDies(s, 'after a long illness'); s.pending = []; s.stats.monthsPlayed++;
    const next = maneScene(s)!.ctx;
    expect(next.v).not.toBe(first.v); expect(next.dv).not.toBe(first.dv); expect(next.wv).not.toBe(first.wv);
  });
});

describe('the tree of the house', () => {
  it('has the first head\'s father and grandfather, and the game itself is not touched', () => {
    const s = game(), before = JSON.stringify(s), full = withForefathers(s), t = stemma(full);
    expect(JSON.stringify(s)).toBe(before);
    const ghosts = t.nodes.filter((n) => n.p.id.startsWith(GHOST));
    expect(ghosts.map((n) => treeRole(full, n.p, n.mate)).sort()).toEqual(['father', 'grandfather']);
    expect(t.nodes.find((n) => n.p.id === s.playerId)!.row).toBe(2);
    s.sflags.background = 'libertus'; expect(withForefathers(s)).toBe(s);
  });
  it('calls the widow of the last head his widow, and a mother a mother', () => {
    const s = game({ seed: 9 }), dead = player(s), boy = son(s, 'kid', 'Publius');
    const wife = Object.values(s.people).find((p) => p.alive && p.gender === 'f' && p.id !== dead.motherId && !p.spouseId)!;
    dead.spouseId = wife.id; wife.spouseId = dead.id;
    playerDies(s, 'after a long illness');
    expect(s.playerId).toBe(boy.id);
    const n = stemma(s).nodes.find((x) => x.p.id === wife.id)!;
    expect(treeRole(s, wife, n.mate)).toBe('father\'s widow');
    boy.motherId = wife.id; wife.childrenIds.push(boy.id);
    expect(treeRole(s, wife, n.mate)).toBe('mother');
  });
});
