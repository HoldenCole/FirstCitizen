import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { cleanPending } from '../src/engine/events';
import { playerDies } from '../src/engine/family';
import { airOf } from '../src/engine/sceneAir';
import { digest, stageEnd, stageView, type StageView } from '../src/engine/stage';
import type { GameState } from '../src/engine/types';
import { endView } from '../src/ui/houseEnd';
import { placePlate } from '../src/ui/placeArt';
import { sceneOf } from '../src/ui/places';
import { stagePlate } from '../src/ui/stageArt';
import { withMe } from '../src/ui/stageMe';
import { build, type Recipe } from './fixtures/eventStates';

const all = JSON.parse(readFileSync('tests/fixtures/allEvents.json', 'utf8')) as Recipe[];
const recipe = (id: string): Recipe => all.find((r) => r.id === id)!;
const staged: { id: string; s: GameState; v: StageView }[] = [];
beforeAll(() => {
  for (const r of all) {
    if (!EVENTS[r.id]) continue;
    const s = build(r); let v: StageView | undefined;
    try { v = stageView(s, s.pending[0]); } catch { continue; } // a few recipes hold less than the scene needs
    if (v && !v.race) staged.push({ id: r.id, s, v: withMe(s, v) });
  }
}, 120_000);
const boxOf = (svg: string): number[] | undefined => /data-box="([\d ]+)"/.exec(svg)?.[1].split(' ').map(Number);
const scene = (id: string) => staged.find((x) => x.id === id)!;

describe('the picture obeys the words (R588)', () => {
  it('reads the weather and the room from the telling, and not from what somebody says or remembers', () => {
    expect(airOf('x', 'Rain drives the hearing indoors, into the Basilica Aemilia, where three other suits are heard.')).toEqual({ weather: 'rain', room: 'basilica' });
    expect(airOf('x', '“Is it still raining?” he says. It has not rained for a week.')).toEqual({});
    expect(airOf('x', 'The morning is thick with mist.')).toEqual({ weather: 'fog' });
    expect(airOf('x', 'He goes bareheaded in the rain.')).toEqual({});
  });
  it('draws a court driven indoors in the basilica, and keeps it there for the speeches', () => {
    const s = build(recipe('trial_day'));
    let v: StageView | undefined;
    for (let k = 0; k < 60 && !v?.look.room; k++) { s.player.trial!.id = `t${k}`; v = stageView(s, s.pending[0]); }
    expect(v!.look).toMatchObject({ air: 'rain', room: 'basilica' });
    const dry = stagePlate({ ...v!, look: { ...v!.look, air: undefined, room: undefined } }), wet = stagePlate(v!);
    expect(wet).not.toBe(dry);
    expect(wet).not.toContain('--ts-sun)"/>'); // no sun indoors
    expect(dry).toContain('var(--ts-sun)');
  });
  it('has no sun in the rain, and lets it fall', () => {
    const wet = stagePlate(scene('throne_envoys').v);
    expect(wet).toContain('st-sky-rain'); expect(wet).toContain('st-fall');
    expect(wet).not.toMatch(/<circle[^>]*fill="var\(--ts-sun\)"/);
  });
  it('does the same over the ordinary windows, and not under a roof', () => {
    const v = { place: (['road', 'ship', 'camp', 'field', 'garden', 'temple'] as const).find((place) => /--ts-sun/.test(placePlate({ place, land: 'italy', season: 'summer', night: false, home: 'domus' as never, border: false, year: -60 })))!, land: 'italy' as const, season: 'winter' as const, night: false, home: 'domus' as never, border: false, year: -60 };
    const wet = placePlate({ ...v, season: 'summer', air: 'rain' }), dry = placePlate({ ...v, season: 'summer' }), cold = placePlate(v);
    expect(dry).toMatch(/<circle[^>]*fill="var\(--ts-sun\)"/); expect(wet).not.toMatch(/<circle[^>]*fill="var\(--ts-sun\)"/); expect(wet).toContain('st-sky-rain');
    expect(cold).not.toMatch(/<circle[^>]*fill="var\(--ts-sun\)"/); // no red sun over a winter street (R616)
    const s = build(recipe('hg_cap_dagger')), e = EVENTS.hg_cap_dagger, c = s.pending[0].ctx;
    expect(sceneOf(s, { id: 'hg_cap_dagger', title: e.title(s, c), text: e.text(s, c) }).air).toBe('rain');
  });
  it('shows the woman at her own trial, and the accused beside the man who defends him', () => {
    for (const id of ['day_court', 'day_court_claim', 'day_court_urn']) expect(stagePlate(scene(id).v)).toContain('data-who="she"');
    expect(stagePlate(scene('ftrial_speech').v)).toContain('data-who="accused"');
  });
  it('sets the night before a vote and the first night in the palace after dark', () => {
    expect(scene('senate_eve').v.look.set).toBe('night');
    for (const id of ['senate_eve', 'palat_night', 'puer_night']) expect(stagePlate(scene(id).v)).toContain('st-dark');
    expect(stagePlate(scene('senate_eve').v)).not.toContain('ORO VOS'); // that is asked of the people, not of senators
  });
});

describe('nothing that matters is cut off', () => {
  // at 1366 by 768 a picture that has 45% of the height shows 405 of its 620 units; a phone shows 840 of its 1600
  it('every plate names the part that must be seen, and it fits', () => {
    const bad: string[] = [];
    for (const { id, v } of staged) {
      if (v.kind === 'battle' && v.look.set !== 'eve') continue;
      const b = boxOf(stagePlate(v)); if (!b) { bad.push(`${id}: none`); continue; }
      if (b[3] - b[1] > 405 || b[2] - b[0] > 840 || b[2] <= b[0] || b[3] <= b[1]) bad.push(`${id}: ${b}`);
    }
    expect(staged.length).toBeGreaterThan(100); expect(bad).toEqual([]);
  });
  it('keeps the bier, the masks and the orator of a noble funeral', () => {
    const b = boxOf(stagePlate(scene('rival_funeral').v))!;
    expect(b[0]).toBeLessThanOrEqual(640); expect(b[2]).toBeGreaterThanOrEqual(1210); expect(b[1]).toBeLessThanOrEqual(210);
  });
});

describe('the end of a head of the house', () => {
  const die = (id: string, cause: string): GameState => { const s = build(recipe(id)); s.pending = []; playerDies(s, cause); return s; };
  it('is a scene on the stage: the dead man in his bed, those named at his side, his heir opposite', () => {
    const s = die('polling_day', 'after a long illness'), dead = s.pending[0].ctx.deadId as string;
    expect(s.pending[0].eventId).toBe('mors_lectus');
    const v = stageView(s, s.pending[0])!;
    expect(v).toMatchObject({ kind: 'death', look: { set: 'bed', at: ['boy'] } });
    expect(v.us[0].id).toBe(dead); expect(v.them[0].id).toBe(s.playerId);
    expect(withMe(s, v).me).toBeTruthy(); expect(stagePlate(withMe(s, v))).toContain('data-who="heir"');
    expect(stageEnd(s, v, s.pending[0], digest(s)).view.says).toBe(''); // no crowd is counted at a deathbed
    // the boy who inherits is a ward: the scene stays in the queue all the same
    cleanPending(s); expect(s.pending[0].eventId).toBe('mors_lectus');
  });
  it('a sudden death comes to the house as news', () => { expect(scene('mors_subita').v.look.set).toBe('news'); });
  it('a house with no one left has its own plate, with a face for each head it had', () => {
    const s = build(recipe('polling_day')); const faces = (n: number) => { s.player.generation = n; return stagePlate(endView(s)).length; };
    expect(faces(3)).toBeGreaterThan(faces(1)); expect(boxOf(stagePlate(endView(s)))).toBeTruthy();
  });
});

describe('the player in the picture', () => {
  it('stands in every scene with his mark, his own hair and his own skin', () => {
    const none = staged.filter(({ v }) => v.kind !== 'death' && !/class="st-mark-me"/.test(stagePlate(v))).map((x) => x.id);
    expect(none).toEqual([]);
    const { v } = scene('trial_day'), svg = stagePlate(v), other = stagePlate({ ...v, me: { ...v.me!, hair: 'bald', beard: 'long' } });
    expect(svg).toMatch(/class="st-me" style="--ts-skin:color-mix/); expect(other).not.toBe(svg);
  });
  it('there is one of him', () => {
    const many = staged.filter(({ v }) => v.kind !== 'battle' && (stagePlate(v).match(/st-mark-me/g) ?? []).length > 1).map((x) => x.id);
    expect(many).toEqual([]);
  });
});
