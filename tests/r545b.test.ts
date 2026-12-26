import { readFileSync } from 'node:fs';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/engine/game';
import { ACTIONS, courtsCost } from '../src/engine/actions';
import { hintLine } from '../src/engine/effects';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { scenePlace, type Place } from '../src/engine/place';
import type { GameState } from '../src/engine/types';
import { player } from '../src/engine/util';
import { counsel, isNew, markSeen, NEW_FOR } from '../src/ui/counsel';
import { opensLarge } from '../src/ui/common';
import { readChoice, readResult, type Fact, type Mode } from '../src/ui/facts';
import { INTROS, introShown } from '../src/ui/intros';
import { markup } from '../src/ui/marks';
import { bandAway } from '../src/ui/pageBand';
import { INDOORS, placePlate, PLACES, type PlaceId } from '../src/ui/placeArt';
import { placeFor, sceneOf } from '../src/ui/places';
import { asChosen, DEFAULT_PREFS, store } from '../src/ui/store';
import { STEPS } from '../src/ui/tutorial';
import { build, type Recipe } from './fixtures/eventStates';

interface Case { id: string; s: GameState; told: { id: string; image?: string; title: string; text: string }; hints: string[] }
const cases: Case[] = [];
beforeAll(() => {
  for (const r of JSON.parse(readFileSync('tests/fixtures/allEvents.json', 'utf8')) as Recipe[]) {
    const e = EVENTS[r.id]; if (!e) continue;
    const s = build(r), c = s.pending[0].ctx;
    cases.push({ id: r.id, s, told: { id: r.id, image: e.image, title: e.title(s, c), text: e.text(s, c) }, hints: e.options.map((o) => (o.hidden?.(s, c) ? '' : hintLine(o.hint?.(s, c) ?? ''))).filter(Boolean) });
  }
}, 120000);
const game = (over: Record<string, unknown> = {}) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 5, ...over } as Parameters<typeof createNewGame>[0]);

/** what stands only in Rome (and the great houses of show, which a camp or a road has not) */
const ROMAN: PlaceId[] = ['forum', 'curia', 'campus'];
describe('every event opens on a place', () => {
  it('that is drawn, and that its year has', () => {
    expect(cases.length).toBeGreaterThan(1400);
    const wrong: string[] = [];
    for (const { id, s, told } of cases) {
      const v = sceneOf(s, told);
      if (!PLACES.includes(v.place) || (v.place === 'church' && s.year < 313) || (v.place === 'temple' && s.year >= 392) || (v.place === 'arena' && s.year > 438) || (v.place === 'campus' && s.year >= 14) || v.year !== s.year) wrong.push(`${id} ${v.place} ${s.year}`);
      if (scenePlace(s, id, s.pending[0].ctx).home && v.land !== 'italy' && !/^hg_/.test(id)) wrong.push(`${id} ${v.land}`);
    }
    expect(wrong).toEqual([]);
  });
  it('and never in the Forum, the Senate house or the Campus while he is in Spain, in camp or in exile', () => {
    const wrong: string[] = [];
    for (const kind of ['province', 'camp', 'staff', 'post', 'embassy', 'season', 'school', 'court', 'road', 'wedding', 'prisoner', 'exile'] as const) {
      const at = { kind, home: false, where: 'in Hispania Citerior', text: 'x', pin: { lon: -1, lat: 41 } } as unknown as Place;
      for (const { id, s, told } of cases) { const p = placeFor(s, told, at); if (ROMAN.includes(p)) wrong.push(`${kind} ${id} ${p}`); }
    }
    expect(wrong).toEqual([]);
  });
  it('an event nobody has written yet still has one', () => {
    const s = game();
    expect(PLACES).toContain(sceneOf(s, { id: 'not_written_yet', title: 'A Matter', text: 'Something has happened.' }).place);
  });
  it('and each place is drawn in the four seasons, by day and by night', () => {
    for (const place of PLACES) for (const season of ['winter', 'summer'] as const) for (const night of [false, true]) {
      const svg = placePlate({ place, land: 'italy', season, night, home: 1, border: true, year: -100 });
      expect(svg).toMatch(/^<svg[^>]+viewBox="0 0 1600 240"/); expect(svg).not.toMatch(/NaN|undefined/);
    }
    expect(INDOORS.has('forum')).toBe(false);
  });
});

const each = (hint: string, mode: Mode): Fact[] => readChoice(hint, mode).flatMap((p) => ('fork' in p ? [...p.fork.a, ...p.fork.b] : p.facts));
const line = (f: Fact): string => [f.odds, f.label, f.value, f.note].filter(Boolean).join(' ');
const figures = (t: string): string[] => (t.match(/\d[\d,.]*\d|\d/g) ?? []).sort();
describe('what a choice may bring', () => {
  it('keeps every figure the event gives', () => {
    const lost: string[] = [];
    for (const { id, hints } of cases) for (const h of hints) {
      const ps = readChoice(h, 'figures'), all = ps.flatMap((p) => ('fork' in p ? [p.fork.odds, p.fork.aside ?? '', h.includes(`(${p.fork.other})`) ? p.fork.other : ''] : [])).concat(each(h, 'figures').map(line)).join(' ');
      const have = figures(all); for (const n of figures(h)) { const i = have.indexOf(n); if (i < 0) lost.push(`${id}: ${n} of "${h}"`); else have.splice(i, 1); }
    }
    expect(lost).toEqual([]);
  });
  it('never says a change half in words and half in figures on one line', () => {
    const mixed: string[] = [];
    for (const { id, hints } of cases) for (const h of hints) {
      const said = (h.match(/\b(?:up|down)\b/g) ?? []).length;
      for (const f of each(h, 'words')) if (!said && /[+−]\d/.test(line(f)) && /\b(?:a little |far )?(?:up|down)\b/.test(line(f))) mixed.push(`${id}: ${line(f)}`);
      for (const f of each(h, 'figures')) if (/^(?:a little |far )?(?:up|down)$/.test(f.value ?? '')) mixed.push(`${id}: ${line(f)}`);
    }
    expect(mixed).toEqual([]);
  });
  it('puts the two ways of a cast apart, each with its odds and its colour', () => {
    const [p] = readChoice('Martial check 59%: raid odds −6 points a season, Dignitas +2; failing: raid odds +3 points a season, Health −8', 'words');
    if (!('fork' in p)) throw new Error('no fork');
    expect(p.fork).toMatchObject({ odds: '59%', other: '41%', by: 'Martial', good: 'a' });
    expect(p.fork.a).toEqual([{ label: 'Raid odds', value: '−6 points', note: 'a season', cls: 'up' }, { label: 'Dignitas', value: 'a little up', cls: 'up' }]);
    expect(p.fork.b.map((f) => f.cls)).toEqual(['down', 'down']);
  });
});
describe('what came of it', () => {
  it('keeps every figure, the telling first and the numbers on lines of their own', () => {
    const lost: string[] = []; let told = 0;
    for (const { id, s: from } of cases.filter((_, i) => i % 3 === 0)) for (let i = 0; i < EVENTS[id].options.length; i++) {
      const s = structuredClone(from), o = EVENTS[id].options[i], c = s.pending[0].ctx;
      let t = ''; try { if (o.hidden?.(s, c) || o.blocked?.(s, c)) continue; t = resolveEvent(s, i); } catch { continue; }
      if (!t) continue; told++;
      const r = readResult(t), up = (f: Fact): string => (/^\([+−][\d,]+, [+−][\d,]+\)$/.test(f.note ?? '') ? `${f.label} ${f.note}` : line(f)) /* what went up and down again is one line, with both figures behind it (R819) */, have = figures(`${r.prose} ${r.facts.map(up).join(' ')}`);
      const gone: string[] = []; for (const n of figures(t)) { const k = have.indexOf(n); if (k < 0) gone.push(n); else have.splice(k, 1); }
      // the same thing changed twice is told as one sum (R813): the figures that are gone must be in it, to the last one
      const sum = (l: string[]): number => l.reduce((a, n) => a + Number(n.replace(/[^\d.]/g, '')), 0); if (gone.length === 1 || sum(gone) !== sum(have.slice(0, gone.length ? undefined : 0))) lost.push(`${id}: ${gone.join(', ')} of "${t}"`);
    }
    expect(told).toBeGreaterThan(500); expect(lost).toEqual([]);
  }, 120000);
  it('says a loss is a loss', () => {
    expect(readResult('the Blues win. The man takes it off, +1,000 denarii, −4 Health, +5 Stress.')).toEqual({ prose: 'The Blues win. The man takes it off.', facts: [{ label: 'Money', value: '+1,000 denarii', cls: 'up' }, { label: 'Health', value: '−4', cls: 'down' }, { label: 'Stress', value: '+5', cls: 'down' }] });
    expect(markup('Dowry −145k denarii, his kin +15').filter((x) => x.cls)).toEqual([{ t: '−145k', cls: 'down' }, { t: '+15', cls: 'up' }]);
  });
});

describe('results', () => {
  beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined }); store.toasts = []; store.prefs = { ...DEFAULT_PREFS }; store.lastResult = undefined; store.waiting = []; store.game = undefined; });
  it('of events are told in the window, short and long alike; who chose notes keeps them', () => {
    store.report('A Fever', 'You recover.', 'event');
    expect(store.lastResult?.title).toBe('A Fever'); store.readResult(); expect(store.lastResult).toBeUndefined();
    store.prefs = { ...DEFAULT_PREFS, events: 'note' };
    store.report('A Fever', 'You recover.', 'event');
    expect(store.lastResult).toBeUndefined(); expect(store.toasts).toHaveLength(1);
  });
  it('are never lost when another comes, and never told twice', () => {
    store.report('One', 'a', 'event'); store.report('One', 'a', 'event'); store.report('Two', 'b', 'event');
    const read: string[] = []; while (store.lastResult) { read.push(store.lastResult.title); store.readResult(); }
    expect(read).toEqual(['One', 'Two']);
  });
  it('notes that wait behind a window are all kept', () => {
    store.game = { pending: [{}] } as unknown as GameState; store.prefs = { ...DEFAULT_PREFS, events: 'note' };
    for (let i = 0; i < 6; i++) store.report(`N${i}`, 'x', 'event');
    expect(store.toasts).toHaveLength(6); store.game = undefined;
  });
  it('settings kept from before: notes stay a choice where any note setting was changed', () => {
    expect(asChosen({ events: 'note', results: 'note' }).events).toBe('window');
    expect(asChosen({ events: 'note', noteSecs: 10 }).events).toBe('note');
    expect(asChosen({ events: 'note', told: 1 }).events).toBe('note');
    expect(asChosen({ results: 'window', events: 'note' }).events).toBe('note');
  });
});

describe('the page of actions', () => {
  it('names six to ten things for a grown man in Rome, each with its reason and none twice', () => {
    const s = game(); player(s).birthYear = s.year - 25; s.pending = [];
    const open = ACTIONS.filter((a) => (a.visible?.(s) ?? true) && !a.blocked?.(s)), got = counsel(s, open);
    expect(got.length).toBeGreaterThanOrEqual(6); expect(got.length).toBeLessThanOrEqual(10);
    expect(new Set(got.map((g) => g.a.id)).size).toBe(got.length);
    for (const g of got) { expect(g.why.length).toBeGreaterThan(8); expect(g.why.length).toBeLessThan(75); }
  });
  it('sends nobody to the courts whom the card itself warns off, and says no fee that is then paid', () => {
    const s = game(), plead = ACTIONS.find((a) => a.id === 'plead_case')!; player(s).birthYear = s.year - 25;
    for (const oratory of [1, 4, 7, 8, 10, 14, 20]) {
      player(s).stats.oratory = oratory;
      expect(counsel(s, [plead]).length, String(oratory)).toBe(courtsCost(s) ? 0 : 1);
      expect(/courts take more/.test(plead.gain!(s))).toBe(courtsCost(s));
    }
    for (const y of [-215, -100, 100]) { s.year = y; expect(`${plead.descNow?.(s) ?? plead.desc}`).not.toMatch(/no fee|forbids/); }
    s.year = -100; expect(plead.gain!(s)).toContain('small presents of about'); s.year = 100; expect(plead.gain!(s)).toContain('a fee of about');
  });
  it('marks new only what is new, and only for a while', () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
    let seen = markSeen({}, ['a', 'b'], 0); expect(isNew(seen, 'a', 0)).toBe(false);
    seen = markSeen(seen, ['a', 'b', 'c'], 5);
    expect(isNew(seen, 'c', 5)).toBe(true); expect(isNew(seen, 'c', 5 + NEW_FOR - 1)).toBe(true); expect(isNew(seen, 'c', 5 + NEW_FOR)).toBe(false); expect(isNew(seen, 'a', 5)).toBe(false);
  });
  it('explains itself for the first months only', () => {
    const s = game(); expect(introShown(s)).toBe(true); s.stats.monthsPlayed = 30; expect(introShown(s)).toBe(false); expect(INTROS.actions?.text).toBeTruthy();
  });
});

describe('the head of the page, the tour and the large capital', () => {
  it('shows where he is', () => {
    const s = game(); player(s).birthYear = s.year - 40; expect(bandAway(s, 'actions')).toBeUndefined();
    player(s).exiled = true; s.player.inRome = false;
    expect(bandAway(s, 'actions')).toBeDefined(); expect(bandAway(s, 'overview')?.place).not.toBe('forum'); expect(bandAway(s, 'senate')).toBeUndefined();
  });
  it('the Decisions and Career steps wait for Next', () => {
    for (const t of ['Decisions', 'Your career']) { const x = STEPS.find((q) => q.title === t)!; expect(x.done).toBeUndefined(); }
    const act = STEPS.find((q) => q.title === 'Take an action')!, s = game(); s.stats.monthsPlayed = 40;
    const base = act.base!(s); expect(act.done!(s, base)).toBe(false); s.player.actionsLeft--; expect(act.done!(s, base)).toBe(true);
  });
  it('stands before every long opening, whatever its first word', () => {
    const more = ' man you have not seen for ten years stands in your doorway with a boy at his side, and neither of them says anything at all.';
    for (const w of ['A', '“Consul,” the', '313 men and one', 'The']) expect(opensLarge(w + more)).toBe(true);
    expect(opensLarge('M. Tullius, a' + more)).toBe(false); // since R589: no capital stands over a first name cut short
  });
});
