// R552: the pictures at the head of events. No two events running open on the same one; what happens at the baths, at the
// door, in a man's library or in the camp by night is drawn there; and the Forum stands once on the Republic page.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { openStages } from '../src/engine/stageBeats';
import { stageView } from '../src/engine/stage';
import { scenePlace } from '../src/engine/place';
import type { GameState } from '../src/engine/types';
import { bandAway, pageView } from '../src/ui/pageBand';
import { PLACES, placePlate, type PlaceId, type PlaceView } from '../src/ui/placeArt';
import { canStand, sceneOf, type Told } from '../src/ui/places';
import { pictureOf, showNext, turned, type Seen } from '../src/ui/placeTurn';
import { ForumBuilding, ForumPlate, type Stuff } from '../src/ui/forumArt';
import { forumIn } from '../src/ui/scenes';
import { stagePlate } from '../src/ui/stageArt';
import { build, type Recipe } from './fixtures/eventStates';

const RECIPES = JSON.parse(readFileSync('tests/fixtures/allEvents.json', 'utf8')) as Recipe[];
const recipe = (id: string): Recipe => RECIPES.find((r) => r.id === id)!;
const told = (s: GameState, id: string): Told => { const e = EVENTS[id], c = s.pending[0].ctx; return { id, image: e.image, title: e.title(s, c), text: e.text(s, c) }; };
const placeAt = (id: string): PlaceId => { const s = build(recipe(id)); return sceneOf(s, told(s, id)).place; };
const NEW: PlaceId[] = ['morning', 'loom', 'library', 'desk', 'kitchen', 'chamber', 'summer', 'doorstep', 'tavern', 'wedding', 'rostra', 'basilica', 'steps', 'comitium', 'portico', 'cloakroom', 'runners', 'docks', 'yard', 'highway', 'watchfires', 'field', 'siege', 'river'];
const base: PlaceView = { place: 'atrium', land: 'italy', season: 'summer', night: false, home: 1, border: true, year: -60 };

describe('no picture twice running', () => {
  it('every event of the game, one after another, opens on another picture than the one before', () => {
    let last = '', n = 0;
    for (const r of RECIPES) {
      if (!EVENTS[r.id]) continue;
      const s = build(r), t = told(s, r.id), got = pictureOf(showNext(`${r.id} ${n++}`, sceneOf(s, t), (p, v) => canStand(s, t, p, v)));
      expect(got, r.id).not.toBe(last); last = got;
    }
    expect(n).toBeGreaterThan(1400);
  }, 120000);
  it('holds for every place met again and again, even with no second drawing allowed there', () => {
    for (const place of PLACES) for (const can of [true, false]) {
      let seen: Seen[] = [];
      for (let i = 0; i < 12; i++) { const view = turned(`e${i}`, { ...base, place }, seen, () => can); if (seen[0]) expect(pictureOf(view), place).not.toBe(pictureOf(seen[0].view)); seen = [{ id: `e${i}`, base: place, view }, ...seen].slice(0, 3); }
    }
  });
  it('is settled by what was shown and nothing else, and a scene that goes on keeps its picture', () => {
    const before: Seen[] = [{ id: 'a', base: 'study', view: { ...base, place: 'study' } }];
    expect(turned('b', { ...base, place: 'study' }, before, () => true)).toEqual(turned('b', { ...base, place: 'study' }, before, () => true));
    expect(turned('b', { ...base, place: 'study' }, before, () => true).place).toBe('library');
    expect(turned('a', { ...base, place: 'study' }, before, () => true).place).toBe('study');
    expect(turned('b', { ...base, place: 'street' }, before, () => true)).toEqual({ ...base, place: 'street' });
  });
  it('a second drawing never brings Rome to a man who is not there', () => {
    let abroad = 0;
    for (const r of RECIPES) {
      if (!EVENTS[r.id] || /^hg_/.test(r.id)) continue;
      const s = build(r); if (scenePlace(s, r.id, s.pending[0].ctx).home) continue; abroad++;
      const t = told(s, r.id), v = sceneOf(s, t);
      for (const p of ['rostra', 'comitium', 'runners'] as PlaceId[]) { expect(canStand(s, t, p, v), `${r.id} ${p}`).toBe(false); expect(v.place, r.id).not.toBe(p); }
    }
    expect(abroad).toBeGreaterThan(100);
  }, 120000);
});

describe('an event stands where its own words say', () => {
  it.each([['balneae_fur', 'cloakroom'], ['id_lupercalia', 'runners'], ['fest_lupercalia', 'runners'], ['salutatio', 'morning'], ['trib_watch', 'watchfires'], ['nuptiae_deductio', 'wedding'], ['sumptuary_lictor', 'kitchen'], ['wife_counsel', 'chamber'], ['hospitium_shelter', 'doorstep'], ['contio_called', 'rostra'], ['gr_flaccus_125', 'curia']] as [string, PlaceId][])('%s: %s', (id, place) => { expect(placeAt(id)).toBe(place); });
  it('a call on a man is in his house, whatever is talked of', () => {
    const s = build(recipe('sermo')), t = (text: string): Told => ({ id: 'sermo', image: '🗣', title: 'In the House of C. Laelius', text });
    for (const text of ['He asks what they say of him in the Forum, and what the tribunes mean to do with the assembly on the Rostra.', 'He shows you a chair.', 'The army, he says, and the camp, and the legions.']) expect(['study', 'library', 'garden', 'dinner', 'desk']).toContain(sceneOf(s, t(text)).place);
    expect(sceneOf({ ...s, year: -200 }, t('He shows you a chair.')).place).toBe('study');
  });
  it('the old general strips head far fewer events', () => {
    const n: Partial<Record<PlaceId, number>> = {}; for (const r of RECIPES) if (EVENTS[r.id]) { const p = placeAt(r.id); n[p] = (n[p] ?? 0) + 1; }
    expect((n.atrium ?? 0) + (n.porch ?? 0) + (n.forum ?? 0)).toBeLessThan(100);
  }, 120000);
});

describe('the drawings', () => {
  it('every new place draws clean on both its sides, and the two differ', () => {
    for (const place of NEW) for (const year of [-218, -60, 120, 390]) for (const night of [false, true]) {
      const a = placePlate({ ...base, place, year, night }), b = placePlate({ ...base, place, year, night, turn: 1 });
      for (const x of [a, b]) { expect(x, place).toMatch(/^<svg[^>]+viewBox="0 0 1600 240"/); expect(x, place).not.toMatch(/NaN|undefined|Infinity/); expect(x.endsWith('</svg>')).toBe(true); }
      expect(a).not.toBe(b);
    }
    for (const place of PLACES) expect(placePlate({ ...base, place, turn: 1 }), place).toContain('scale(-1 1)');
  });
  it('nobody is undressed: no body anywhere is painted in the colour of skin', () => {
    const src = ['placeArt', 'placeMore', 'placeKit'].map((f) => readFileSync(`src/ui/${f}.ts`, 'utf8')).join('\n');
    expect(src).not.toMatch(/tunic: 'skin'|cloth: 'skin'|fallen\('skin'/);
  });
  it('a bride goes home and the watch-fires burn after dark', () => {
    for (const id of ['nuptiae_deductio', 'trib_watch']) { const s = build(recipe(id)); expect(sceneOf(s, told(s, id)).night, id).toBe(true); }
  });
  it('the night before a battle is a camp with no enemy in it', () => {
    const s = build(recipe('staff_battle')); openStages(s);
    expect(s.pending[0].eventId).toBe('stage_wing');
    const eve = stagePlate(stageView(s, s.pending[0])!);
    expect(eve).toContain('data-set="eve"'); expect(eve).not.toMatch(/st-theirs|NaN|undefined/);
    s.pending.shift(); expect(stagePlate(stageView(s, s.pending[0])!)).toContain('st-theirs');
  });
});

describe('the Republic page', () => {
  it('has the Forum once, with no strip over it', () => {
    const s = build(recipe('salutatio'));
    expect(pageView(s, 'republic')).toBeUndefined(); expect(bandAway(s, 'republic')).toBeUndefined();
    expect(pageView(s, 'senate')?.scene).toBe('senate');
  });
  it('keeps every building of its year, each a piece of its own, drawn clean in the three stones', () => {
    expect(forumIn(-71).map((l) => l.name)).toEqual(['Temple of Saturn', 'Temple of Concord', 'Rostra', 'Curia Hostilia', 'Basilica Aemilia', 'Basilica Sempronia', 'Temple of Castor', 'Temple of Vesta', 'Regia']);
    expect(forumIn(320)).toHaveLength(15);
    const art = (n: unknown): string => (n as { props: { dangerouslySetInnerHTML: { __html: string } } }).props.dangerouslySetInnerHTML.__html;
    for (const year of [-650, -300, -71, 130, 320]) for (const l of forumIn(year)) for (const m of ['stone', 'tufa', 'mine'] as Stuff[]) { const d = art(ForumBuilding({ kind: l.kind, x: l.x * 2, w: l.w * 2, base: 346, m })); expect(d.length, l.name).toBeGreaterThan(400); expect(d, l.name).not.toMatch(/NaN|undefined|Infinity/); }
    expect(art(ForumBuilding({ kind: 'portico', x: 0, w: 116, base: 214, m: 'mine' }))).toContain('--ts-gold');
    expect(JSON.stringify(ForumPlate({ year: -71, children: null }))).not.toMatch(/fa-frame|linearGradient/);
  });
});
