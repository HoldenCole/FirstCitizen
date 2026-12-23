import { describe, it, expect } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { MAGNAE, type Magna, type MagnaKind } from '../src/data/magnaeProvinciae';
import { ANNI_SERI } from '../src/data/anniSeri';
import { SERUS, type Late } from '../src/data/serus';
import { AFTER_MONTHS, magnaHolds, magnaMonthly, seatOf } from '../src/engine/magnaeProvinciae';
import { NOT_A_SCENE, thinYear } from '../src/engine/serus';
import { placeFor } from '../src/ui/places';
import { PLACES } from '../src/ui/placeArt';
import type { GameState } from '../src/engine/types';
import type { Beat, Pick } from '../src/engine/scenae';

const game = (scenario = 'trajan', years = 44): GameState => {
  const s = createNewGame({ seed: 5, scenario, background: 'nobilis', praenomen: 'Marcus', nomen: 'Vibius' } as never);
  s.pending = []; s.month = 0; s.people[s.playerId].birthYear = s.year - years; s.player.money = 50_000; s.player.inRome = true; return s;
};
const post = (s: GameState, id: string, months: number, province?: string) => { s.player.post = { id, since: s.year * 12 + s.month, until: s.year * 12 + s.month + months, merit: 50, province }; s.player.inRome = !province; };
/** One month: the calendar turns, and the hook runs. */
function tick(s: GameState, hook: (s: GameState) => void): void {
  s.stats.monthsPlayed++; s.month++; if (s.month > 11) { s.month = 0; s.year++; }
  s.people[s.playerId].health = 100; s.player.stress = 0;
  hook(s);
}
const answer = (s: GameState, i: number): string => { const e = s.pending[0]; const t = `${EVENTS[e.eventId].title(s, e.ctx)}\n${EVENTS[e.eventId].text(s, e.ctx)}`; expect(resolveEvent(s, i).length).toBeGreaterThan(30); s.pending = []; return t; };
function term(s: GameState, months: number, pick = 0): string[] {
  const out: string[] = [];
  for (let m = 0; m < months; m++) { tick(s, magnaMonthly); if (s.pending.length) out.push(answer(s, pick)); }
  return out;
}

describe('R612: a great post is one story', () => {
  it('Egypt has five scenes with one woman in them, and a letter from her afterwards that knows what he did', () => {
    const s = game(); post(s, 'praef_aegypti', 36, 'aegyptus');
    const seen = term(s, 35);
    expect(seen.length).toBe(5);
    for (const t of seen) expect(t).toContain('Thaesis');
    s.player.post = undefined; s.player.inRome = true;
    expect(term(s, 1)).toEqual([]);
    const after = term(s, AFTER_MONTHS + 2);
    expect(after.length).toBe(1); expect(after[0]).toContain('pays the tax'); // he had let the boy go
    expect(term(s, 24)).toEqual([]);
  });
  it('every kind of great post has its own, of four to six scenes with the after', () => {
    const seats: [string, string, MagnaKind, string?][] = [['trajan', 'leg_legionis', 'leg', 'syria'], ['trajan', 'praef_classis', 'cla'], ['trajan', 'praef_annonae', 'ann'], ['trajan', 'praef_praetorio', 'gua'], ['trajan', 'praef_urbi', 'urb'], ['trajan', 'optio_vigilum', 'vig'], ['constantine', 'vicarius_urbis', 'vic']];
    for (const [sc, id, kind, prov] of seats) {
      const s = game(sc); s.year = Math.max(s.year, sc === 'constantine' ? 320 : s.year); post(s, id, 24, prov);
      expect(seatOf(s)?.kind, id).toBe(kind);
      expect(term(s, 23).length, id).toBe(4);
      s.player.post = undefined; s.player.inRome = true;
      expect(term(s, AFTER_MONTHS + 2).length, id).toBe(1);
    }
    for (const x of MAGNAE) { expect(x.scenes.length + 1).toBeGreaterThanOrEqual(5); expect(x.scenes.length + 1).toBeLessThanOrEqual(6); }
  });
  it('a governor\'s kind goes by his age and his army, and the prefect of a Constantine has no Guard', () => {
    const s = game('gracchi'); s.player.inRome = false;
    s.player.command = { province: 'asia', legions: 1, loyalty: 50, untilYear: s.year + 1, extorted: 0 } as never;
    expect(seatOf(s)?.kind).toBe('gov'); expect(magnaHolds(s)).toBe(true);
    expect(term(s, 22).length).toBe(4); expect(magnaHolds(s)).toBe(false);
    const t = game(); t.player.command = { province: 'syria', legions: 3, loyalty: 50, untilYear: t.year + 1, extorted: 0 };
    expect(seatOf(t)?.kind).toBe('leg'); t.player.command!.legions = 0; expect(seatOf(t)?.kind).toBe('pro');
    t.player.command!.war = 'w'; expect(seatOf(t)).toBeUndefined();
    const u = game('constantine'); u.year = 314; post(u, 'praef_praetorio', 30); expect(seatOf(u)?.kind).toBe('vic');
  });
  it('is not begun with a few months left, is dropped with the post, and is not lived twice', () => {
    const s = game(); post(s, 'praef_classis', 5); expect(term(s, 4)).toEqual([]);
    const t = game(); post(t, 'praef_classis', 36); expect(term(t, 3).length).toBe(1);
    t.player.post = undefined; expect(term(t, 30)).toEqual([]); expect(t.sflags.magna).toBeUndefined(); // one scene is no acquaintance
    post(t, 'praef_classis', 36); expect(term(t, 30)).toEqual([]);
  });
  it('one matter at most stands beside it', () => {
    const s = game(); post(s, 'praef_urbi', 36);
    s.pending = [{ eventId: 'nundinae', ctx: {} }, { eventId: 'letter', ctx: {} }];
    for (let i = 0; i < 6; i++) tick(s, magnaMonthly);
    expect(s.pending.length).toBe(2);
    s.pending.pop(); tick(s, magnaMonthly); expect(s.pending[1].eventId).toBe('magna_post');
  });
});

const late = (f: Partial<Late> = {}): Late => ({ name: 'Marcus', age: 58, wife: 'Fabia', child: 'Lucius', childF: false, childAge: 33, friend: 'Gaius Varius', steward: 'Eros', rival: 'Titus Cotta', senator: false, soldier: true, rich: false, pagan: true, emperor: false, year: -120, did: () => 0, ...f });
/** every gain a choice may bring */
const real = (x: Pick): boolean => [x.g, x.bg].some((g) => g && Object.entries(g).some(([k, v]) => k !== 'stress' && k !== 'said' && !!v));
function whole(b: Beat, where: string): void {
  expect(b.opts.length, where).toBe(3);
  expect(new Set(b.opts.map((o) => o.say)).size, where).toBe(3);
  for (const w of [b.text, ...b.opts.flatMap((o) => [o.say, o.then, o.bad ?? ''])]) { expect(w, where).not.toMatch(/undefined|null|\$\{|—|–|  /); }
  expect(b.opts.filter((o) => !real(o)).map((o) => o.say), where).toEqual([]); // stress alone is no consequence
}
describe('R612: the words', () => {
  it('of the great posts are whole whatever he did before, and what he did is asked about later', () => {
    for (const x of MAGNAE) {
      const read = new Set<number>();
      const m = (d: string[]): Magna => ({ who: 'Quidam', prov: 'Asia', name: 'Marcus', year: 100, did: (n) => { read.add(n); return d[n] ?? ''; } });
      const keys = x.scenes.map((y) => y.beat(m([])).opts.map((o) => o.k!));
      const all = [...x.scenes, x.after];
      for (const y of all) {
        expect(PLACES, y.title).toContain(y.place);
        whole(y.beat(m([])), y.title);
        for (const [n, ks] of keys.entries()) for (const k of [...ks, `${ks[0]}No`]) { const d: string[] = []; d[n] = k; whole(y.beat(m(d)), `${y.title} after ${k}`); }
      }
      expect(read.size, x.id).toBeGreaterThan(0);
      expect(all.map((y) => y.beat(m([])).text).join(' '), x.id).toContain('Quidam');
    }
  });
  it('of the later years are whole, for a man and for a daughter, rich and poor', () => {
    expect(new Set([...SERUS, ...ANNI_SERI].map((x) => x.id)).size).toBe(SERUS.length + ANNI_SERI.length);
    expect(new Set([...SERUS, ...ANNI_SERI].map((x) => x.title)).size).toBe(SERUS.length + ANNI_SERI.length);
    for (const x of ANNI_SERI) {
      expect(PLACES, x.id).toContain(x.place);
      if (x.after) expect([...SERUS, ...ANNI_SERI].some((y) => y.id === x.after![0]), x.id).toBe(true);
      for (const l of [late(), late({ wife: '', childF: true, rich: true, senator: true, pagan: false, year: 330 }), late({ did: () => 1 }), late({ did: () => 2 })]) if (x.ok?.(l) ?? true) whole(x.beat(l), x.title);
    }
  });
  it('stand on a ground of their own', () => {
    const s = game();
    for (const x of ANNI_SERI) expect(placeFor(s, { id: 'serus', title: x.title, text: '' }), x.title).toBeTruthy();
    s.player.inRome = false;
    for (const x of MAGNAE) for (const y of x.scenes) expect(placeFor(s, { id: 'magna_post', title: y.title, text: '' }), y.title).toBeTruthy();
  });
});

describe('R612: no thin year from forty-five on', () => {
  it('a year that brings nothing else brings four, and none of them twice', () => {
    const s = game('gracchi', 45); const all: string[] = [];
    for (let y = 0; y < 9; y++) {
      let n = 0;
      for (let m = 0; m < 12; m++) { tick(s, thinYear); if (s.pending.length) { n++; all.push(String(s.pending[0].ctx.k)); answer(s, (y + m) % 3); } }
      expect(n, `year ${y}`).toBe(4);
    }
    expect(new Set(all).size).toBe(all.length);
  });
  it('a full year is left alone, and markets and omens do not fill one', () => {
    const s = game('gracchi', 50); let n = 0;
    for (let m = 0; m < 11; m++) { s.pending = [{ eventId: 'letter', ctx: {} }]; tick(s, thinYear); n += s.pending.length - 1; }
    expect(n).toBe(0);
    const t = game('gracchi', 50); n = 0;
    for (let m = 0; m < 11; m++) { t.pending = [{ eventId: 'nundinae', ctx: {} }]; tick(t, thinYear); n += t.pending.length - 1; }
    expect(n).toBe(4);
    for (const id of ['nundinae', 'prodigy', 'omen', 'fest_saturnalia', 'election_lost']) expect(NOT_A_SCENE.test(id), id).toBe(true);
    for (const id of ['serus', 'magna_post', 'letter', 'arcanum']) expect(NOT_A_SCENE.test(id), id).toBe(false);
  });
  it('is for a man at home: not in the ranks, abroad, or young', () => {
    for (const f of [(s: GameState) => { s.player.inRome = false; }, (s: GameState) => { s.people[s.playerId].birthYear = s.year - 30; }]) {
      const s = game('gracchi', 50); f(s); for (let m = 0; m < 9; m++) { tick(s, thinYear); expect(s.pending.length).toBe(0); }
    }
  });
  it('some of them come back to him, and know what he did', () => {
    const s = game('gracchi', 52); s.stats.monthsPlayed = 400; s.sflags.lateDid = 'sorry:0:380'; s.sflags.lateSeen = 'sorry';
    s.month = 1; tick(s, thinYear);
    expect(s.pending[0].ctx.k).toBe('sorry2'); expect(answer(s, 0)).toContain('You had the blue cloak');
    expect(s.sflags.lateDid).toContain('sorry2:0:');
  });
});
