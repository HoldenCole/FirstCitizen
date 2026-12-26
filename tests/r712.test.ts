// R712: every great scene ends on a picture of its own with words that agree; the pictures of events show what the text is
// about; a large face only of somebody present; the player's own man looks like himself.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { presentIn } from '../src/engine/present';
import { closeWord, digest, overSays, stageEnd, stageView, type StageClose, type StageView } from '../src/engine/stage';
import type { Person } from '../src/engine/types';
import { placePlate, INDOORS } from '../src/ui/placeArt';
import { tallPlate } from '../src/ui/placeTall';
import { PIECES, subjectPlate, type Piece, type Shape } from '../src/ui/setPieces';
import { castWords } from '../src/ui/castWords';
import { sceneOf } from '../src/ui/places';
import { standingHorse } from '../src/ui/stageFigures';
import { plateKey, stagePlate } from '../src/ui/stageArt';
import { STILLS, type Still } from '../src/ui/stillLife';
import { SUBJECT_IDS, subjectOf } from '../src/ui/subjects';
import { build, type Recipe } from './fixtures/eventStates';

const all = JSON.parse(readFileSync('tests/fixtures/allEvents.json', 'utf8')) as Recipe[];
const recipe = (id: string): Recipe => all.find((r) => r.id === id)!;
const me = { hair: 'short', beard: 'full', skin: [120, 84, 60], hairRgb: [30, 24, 20], beardRgb: [30, 24, 20], rank: 'stripe' } as never;
const place = { place: 'study', land: 'italy', season: 'winter', night: false, home: 'house', border: false, year: -100, air: 'clear' } as never;
const sound = (svg: string) => { expect(svg).not.toMatch(/NaN|undefined|Infinity/); expect(svg).toContain('<svg'); };
const view = (kind: StageView['kind'], end: StageClose | undefined, look: object = {}, more: object = {}): StageView => ({
  kind, step: 3, of: 3, title: '', place: '', us: [{ id: 'x', role: 'the accused' }], them: [], against: '', tide: 0.5, unit: kind === 'trial' ? 'votes' : 'line', groups: [{ name: 'the jurors', n: 50, yours: 25 }], says: '', me,
  ...(kind === 'battle' ? { moment: end === 'won' || end === 'lost' ? end : 'press' } : {}), ...(end ? { end } : {}),
  look: { ground: 'plain', foe: 'tribes', age: 'cohort', year: -101, set: 'forum', rite: 'plain', winter: false, elephants: false, horse: false, woman: false, burns: true, sky: 'clear', ...look }, ...more } as never);

describe('the last picture of a great scene', () => {
  for (const ground of ['plain', 'hills', 'river', 'walls', 'forest', 'pass', 'lake', 'marsh', 'desert', 'sea', 'rampart']) it(`a battle won, lost and broken off: ${ground}`, () => {
    const all4 = ([undefined, 'won', 'lost', 'over'] as const).map((e) => view('battle', e, { ground }));
    const kept = ground === 'sea' || ground === 'rampart'; // the sheets of the fight itself, moved by the moment
    all4.forEach((v) => sound(stagePlate(v, 'k')));
    expect(new Set(all4.map((v) => stagePlate(v, 'k'))).size).toBe(kept ? 1 : 4);
    expect(new Set(all4.map(plateKey)).size).toBe(4);
    expect(new Set(all4.slice(1).map(overSays)).size).toBe(3);
  });
  it('a trial won and lost, before a jury, one judge, the emperor, and a suit for freedom', () => {
    for (const [look, more] of [[{}, {}], [{}, { unit: 'mind' }], [{ set: 'hall', year: 300, age: 'late' }, { unit: 'mind' }], [{ woman: true }, { unit: 'mind' }]]) {
      const three = ([undefined, 'won', 'lost'] as const).map((e) => view('trial', e, look, more));
      three.forEach((v) => sound(stagePlate(v, 'k')));
      expect(new Set(three.map((v) => stagePlate(v, 'k'))).size).toBe(3);
      expect(overSays(three[1])).not.toBe(overSays(three[2]));
    }
  });
  it('the three steps of a triumph and its end are four pictures', () => {
    const four = [1, 2, 3, 0].map((step) => view('triumph', step ? undefined : 'done', {}, { step: step || 3, unit: 'crowd' }));
    four.forEach((v) => sound(stagePlate(v, 'k')));
    expect(new Set(four.map((v) => stagePlate(v, 'k'))).size).toBe(4);
  });
  it('the large word tells whose verdict it was', () => {
    expect(closeWord(view('trial', 'won'))).toBe('Acquitted');
    expect(closeWord(view('trial', 'lost', {}, { us: [{ id: 'x', role: 'the accuser' }] }))).toBe('He Is Acquitted');
    expect(closeWord(view('battle', 'won', { ground: 'walls' }))).toBe('The Town Is Taken');
    expect(closeWord(view('battle', 'over'))).toBe('');
  });
  it('an election ends on the man himself, though nobody kept the figures', () => {
    for (const [id, phase] of [['election_won', 'won'], ['election_lost', 'near']] as const) {
      const s = build(recipe(id)), pe = s.pending[0], v = stageView(s, pe)!; resolveEvent(s, 0);
      const end = stageEnd(s, v, pe, digest(s)).view;
      expect(end.poll?.phase).toBe(phase); expect(end.says).toContain('on its shoulders'); sound(stagePlate(end, 'k')); expect(stagePlate(end, 'k')).not.toBe(stagePlate(v, 'k'));
    }
  });
  it('a man who is hurt in a fight that nobody won is told that he is wounded', () => {
    const v = view('battle', 'over', { did: 'hurt' });
    expect(overSays(v)).toContain('you are among the wounded'); expect(stagePlate(v, 'k')).toContain('me-borne');
  });
  it('the battle that ends a war is won, though the command is gone with it', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 60 && seen.size < 2; seed++) {
      const s = build(recipe('hwc_cimbri_vercellae')); s.rng = seed * 7919;
      const pe = s.pending[0], v = stageView(s, pe)!, was = digest(s); resolveEvent(s, 0);
      const how = s.sflags.hwc_cimbri_vercellae; if (how !== 'won' && how !== 'lost') continue;
      const end = stageEnd(s, v, pe, was); seen.add(how);
      expect(end.won).toBe(how); expect(end.view.end).toBe(how); expect(end.view.says).toBe(overSays(end.view)); expect(end.view.moment).toBe(how);
      expect(end.view.after?.some((a) => a.label === 'Seen by')).toBe(true);
    }
    expect(seen.has('won')).toBe(true);
  });
});

describe('what the picture of an event shows', () => {
  it('every event with a subject exists, and its subject is drawn', () => {
    for (const id of SUBJECT_IDS) { expect(EVENTS[id], id).toBeTruthy(); const q = subjectOf({ id, title: '' }, 'study'); if (q) expect('piece' in q ? q.piece in PIECES : q.still in STILLS, id).toBe(true); }
  });
  it('every still and every set piece is whole in all three shapes', () => {
    for (const shape of ['tall', 'low', 'wide'] as Shape[]) {
      for (const still of Object.keys(STILLS) as Still[]) for (const indoors of [true, false]) sound(subjectPlate(place, { still }, shape, indoors));
      for (const piece of Object.keys(PIECES) as Piece[]) sound(subjectPlate(place, { piece }, shape, false));
    }
  });
  it('the Christians of 308 do not keep Easter at a burning altar, and a horse stands on its feet behind the people', () => {
    expect(sceneOf(build(recipe('christian_easter')), { id: 'christian_easter', title: 'Easter', text: '' } as never).place).toBe('atrium');
    const yard = tallPlate({ ...(place as object), place: 'yard' } as never, { troupe: { who: ['man'], thing: 'horse' } as never, self: 'man' });
    expect(yard).toContain(/ d="([^"]+)"/.exec(standingHorse('roof'))![1]);
    expect(castWords('Sparrow, at Your Door', 'It is Sparrow.').thing).toBeUndefined();
  });
  it('his own skin, hair and beard are in the pictures he stands in', () => {
    expect(INDOORS.has('study' as never)).toBe(true);
    const plain = tallPlate(place, { self: 'man' }), own = tallPlate(place, { self: 'man', me });
    expect(own).not.toBe(plain); expect(own).toContain('st-me');
    expect(placePlate(place, me)).not.toBe(placePlate(place));
  });
});

describe('the large face in an event window', () => {
  const p = (id: string) => ({ id, name: id } as unknown as Person), a = p('a'), b = p('b');
  it('is nobody who is only written or talked of', () => {
    expect(presentIn('lis_test_2', 'The steward lays out the tablets.', [a, b], () => true)).toEqual([]);
    expect(presentIn('some_event', 'A letter from Cicero.', [a], () => true)).toEqual([]);
    expect(presentIn('some_event', 'Cicero writes to you.', [a], () => true, true)).toEqual([]);
  });
  it('is the one who is named, before the head of his house', () => expect(presentIn('some_event', 'Rufus is at the door.', [a, b], (x) => x === b)).toEqual([b]));
  it('is settled by hand only for events that exist', () => {
    const src = readFileSync('src/engine/present.ts', 'utf8');
    const ids = [...src.slice(src.indexOf('const NOBODY'), src.indexOf('const ONE')).matchAll(/'([^']+)'/g)].flatMap((m) => m[1].split(' ')).filter((x) => /^[a-z]\w+$/.test(x));
    expect(ids.length).toBeGreaterThan(100);
    expect(ids.filter((id) => !EVENTS[id])).toEqual([]);
  });
});
