import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { scenePlace, type Place, type PlaceKind } from '../src/engine/place';
import type { GameState } from '../src/engine/types';
import type { PlaceId } from '../src/ui/placeArt';
import { placeFor, wordsPlace } from '../src/ui/places';
import { build, type Recipe } from './fixtures/eventStates';

type Ctx = GameState['pending'][number]['ctx'];
const recipes = new Map<string, Recipe>();
beforeAll(() => { for (const r of JSON.parse(readFileSync('tests/fixtures/allEvents.json', 'utf8')) as Recipe[]) if (!recipes.has(r.id)) recipes.set(r.id, r); });
const told = (id: string, s: GameState, c: Ctx) => { const e = EVENTS[id]; return { id, image: e.image, title: e.title(s, c), text: e.text(s, c) }; };
const drawn = (id: string, patch: Ctx = {}, at?: Place): PlaceId => {
  const s = build(recipes.get(id)!), c = { ...s.pending[0].ctx, ...patch };
  return placeFor(s, told(id, s, c), at ?? scenePlace(s, id, c));
};
const away = (kind: PlaceKind, home = false): Place => ({ kind, home, where: 'there', text: 'x', pin: { lon: -1, lat: 41 } }) as unknown as Place;
const as = (id: string, title: string, text: string, at: Place): PlaceId => placeFor(build(recipes.get('dream')!), { id, title, text }, at);

/** what each of these was drawn as before is in the note: the words of its text had been taken for the ground it stands on */
const WAS_WRONG: Record<string, PlaceId> = {
  adulatio_flood: 'curia', // a sickbed
  chariot_races: 'circus', // a private atrium
  fest_megalesia: 'street', // a private atrium
  urbs_capta: 'siege', // a colonnaded city square
  consul_year: 'steps', earthquake: 'street', birth: 'nursery', gr_treasure: 'rostra', pirates_caught: 'prison', iter_tempestas: 'ship',
  bishop_election: 'church', silanian: 'comitium', maiden_speech: 'curia', lib_sepulcrum: 'highway', magna_mater: 'curia', deditio: 'curia',
  ripa_ice: 'river', clades_cannae_1: 'field', hwc_lucullus_cyzicus: 'siege', novicius_rounds: 'watchfires', rhodes: 'school', podagra: 'sickroom', fest_saturnalia: 'dinner',
};

describe('the place at the head of an event is where its scene happens', () => {
  it('for those that were plainly wrong', () => {
    const got = Object.fromEntries(Object.keys(WAS_WRONG).map((id) => [id, drawn(id)]));
    expect(got).toEqual(WAS_WRONG);
  });
  // a call on a man at home (sermo) goes by the room its words name, and falls back on his library
  it('is chosen by hand for every event there is, and not guessed from its words', () => {
    expect(Object.keys(EVENTS).filter((id) => id !== 'sermo' && wordsPlace({ id, title: '', text: '' }).score !== 99)).toEqual([]);
  });
  it('stays the same whichever opening is drawn', () => {
    for (const id of ['adulatio_flood', 'dream', 'earthquake', 'prosecuted', 'trial_day', 'grain_famine']) {
      const seen = new Set<PlaceId>();
      for (let v = 0; v < 8; v++) seen.add(drawn(id, { o: v, v }));
      expect([id, ...seen]).toHaveLength(2);
    }
  });
  it('and moves where the opening, or the title of the day, really moves the scene', () => {
    const rome = away('rome', true);
    expect(as('dream', 'A Dream', 'The dream-reader comes to your house.', rome)).toBe('atrium');
    expect(as('omen', 'An Omen', 'Two snakes are found coiled together in your bedchamber.', rome)).toBe('chamber');
    expect(as('omen', 'An Omen', 'An eagle drops a hare at your feet on the Capitol steps.', rome)).toBe('steps');
    expect(as('casus_contio', 'Four People', 'It has rained since dawn.', rome)).toBe('rostra');
    expect(as('casus_contio', 'What the People Shout', 'They call themselves, in the theatre.', rome)).toBe('theatre');
    expect(as('cotidie', 'The Rent in Arrears', 'You own the hill.', rome)).toBe('yard');
    expect(as('arcanum', 'Somebody Brings Flowers', 'There are flowers.', rome)).toBe('tomb');
    expect(as('soldier_fight', 'The Wall', 'Two ladders are still standing.', away('camp'))).toBe('siege');
    expect(as('soldier_fight', 'The Line', 'They come on at a walk.', away('camp'))).toBe('field');
  });
  it('and is still translated for a man who is away', () => {
    expect(drawn('dream', {}, away('camp'))).toBe('tent');
    expect(drawn('dream', {}, away('province'))).toBe('study');
    expect(drawn('letter', {}, away('rome', true))).toBe('study');
    expect(drawn('letter', {}, away('camp'))).toBe('mess'); // he is a man of the ranks in this state, and has no commander's tent to himself (R601c)
    expect(drawn('earthquake', {}, away('exile'))).toBe('town');
    expect(drawn('chariot_races', {}, away('province'))).toBe('arena');
    expect(drawn('iter_caupona', {}, away('road'))).toBe('tavern');
    expect(drawn('capt_home', {}, away('prisoner'))).toBe('street');
  });
  it('and a post of Caesar\'s held in Rome leaves him the Forum', () => {
    expect(as('post_city', 'The Astrologers', 'Astrologers in the Forum are selling horoscopes.', away('post', true))).toBe('forum');
    expect(as('post_city', 'The Astrologers', 'Astrologers in the Forum are selling horoscopes.', away('post'))).toBe('town');
  });
});
