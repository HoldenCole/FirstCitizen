// R701c: the faults of the screens: a picture of the wrong place, words and pictures of a race that disagree, a road shown to a man who cannot take it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { player } from '../src/engine/util';
import { finish, raceLook, standing } from '../src/engine/raceState';
import { fourTeams } from '../src/engine/events';
import { statusDesc } from '../src/engine/faithState';
import { staffWord } from '../src/engine/station';
import { LOST_HOW, RACE_LOST } from '../src/data/toldTexts';
import { markTerms } from '../src/data/lexicon';
import { ANNI_SERI } from '../src/data/anniSeri';
import { castWords } from '../src/ui/castWords';
import { placeFor, sceneOf, type Told } from '../src/ui/places';
import type { Place } from '../src/engine/place';
import { object, type Stagehand } from '../src/ui/troupe';
import { tallPlate } from '../src/ui/placeTall';
import { PLACES, placePlate, type PlaceView } from '../src/ui/placeArt';
import { wayIn } from '../src/ui/senate';
import type { GameState } from '../src/engine/types';

const css = ['styles', 'everyday', 'moments'].map((f) => readFileSync(new URL(`../src/ui/${f}.css`, import.meta.url), 'utf8')).join('\n');
const newGame = (o: { seed: number }): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'plebs', ...o });
const at = (year: number): GameState => { const s = newGame({ seed: 7 }); s.year = year; return s; };
const place = (s: GameState, id: string, title: string, text = ''): string => sceneOf(s, { id, title, text }).place;

describe('where an event is shown', () => {
  it('the river, the roofs and the field have pictures of their own', () => {
    for (const p of ['bank', 'roofs', 'mars'] as const) {
      expect(PLACES).toContain(p);
      const v: PlaceView = { place: p, land: 'italy', season: 'summer', night: false, home: 1, border: true, year: -60 };
      expect(placePlate(v)).not.toMatch(/NaN|undefined/); expect(tallPlate(v)).not.toMatch(/NaN|undefined/);
    }
    const s = at(-60);
    expect(place(s, 'pue_foe3', 'He Has Stopped Shouting')).toBe('bank');
    expect(place(s, 'pue_foe3s', 'From One Roof to the Other')).toBe('roofs');
    expect(place(s, 'pue_horse', 'The Horse')).toBe('mars');
  });
  it('the Field stays the Field when the people vote there no more', () => {
    expect(place(at(60), 'pue_horse', 'The Horse')).toBe('mars');
    expect(place(at(60), 'pue_race', 'The Race')).toBe('mars');
  });
  it('a famous scene stands where it happened, wherever he is now', () => {
    const s = at(-48); s.player.inRome = true;
    expect(place(s, 'hg_fin_oath', 'Labienus Swears', "The evening before, in Pompey's tent. There are forty senators in it, and it is very hot.")).toBe('tent');
    const town = { kind: 'home', home: true, where: 'at home', text: '' } as unknown as Place, told = (id: string, title: string): Told => ({ id, title, text: '' });
    expect(placeFor(s, told('hg_fin_oath', 'Labienus Swears'), town)).toBe('tent');
    expect(placeFor(s, told('hg_cat_statue', 'Jupiter Faces the Sunrise'), town)).toBe('rostra');
    expect(placeFor(s, told('hg_cat_statue', 'Jupiter Faces the Sunrise'), { ...town, kind: 'province', home: false } as Place)).toBe('town');
  });
});

describe('what is drawn beside it', () => {
  const h: Stagehand = { set: (d) => d, at: () => 2, look: () => '', bearded: false, soldiers: [], christian: false };
  it('a cart is a cart, and a goat is not a goose', () => {
    const got = (['fire', 'cart', 'goat', 'goose', 'hen', 'bird', 'knife', 'sword', 'dog'] as const).map((k) => object(h, k, [200, 880, false]));
    expect(new Set(got).size).toBe(got.length);
  });
  it('reads the thing that is there', () => {
    expect(castWords('The Goat', 'A goat is standing on the table.').thing).toBe('goat');
    expect(castWords('The Handcart', 'Two public slaves are at your door with a handcart.').thing).toBe('cart');
    expect(castWords('A Gift', 'He has brought you a lamp in the shape of a goose.').thing).not.toBe('goose');
  });
  it('a child is lifted into the low picture of a phone', () => {
    const v: PlaceView = { place: 'street', land: 'italy', season: 'summer', night: false, home: 1, border: true, year: -60 };
    expect(tallPlate(v, { troupe: { who: ['boy'] }, self: 'boy', low: true }).match(/translate\(0 -52\)/g)).toHaveLength(2);
    expect(tallPlate(v, { troupe: { who: ['man'] }, self: 'man', low: true })).not.toContain('translate(0 -52)');
  });
});

describe('a race', () => {
  it('ends in the words as in the picture', () => {
    expect(LOST_HOW).toHaveLength(RACE_LOST.length);
    const seen = new Set<string>();
    for (let i = 0; i < 120; i++) {
      const s = newGame({ seed: 100 + i }); s.pending = [];
      finish(s, { p: i % 3 ? 0 : 1000, mine: 1, who: 'the Blues', order: i % 2 ? '1023' : '0213', out: i % 4 === 2 ? 3 : -1, names: 'Greens|Blues|Reds|Whites' });
      const c = s.pending[0].ctx!, l = raceLook(c, 'race_end'), line = String(c.line);
      expect([...l.order].sort()).toEqual([0, 1, 2, 3]);
      if (c.won) { expect(l.order[0]).toBe(1); continue; }
      expect(l.order[0]).not.toBe(1);
      if (/crash/.test(line)) { expect(l.out).toBe(1); expect(standing(c, true)).toBe('Yours did not finish'); seen.add('out'); }
      if (/in second/.test(line)) { expect(l.order[1]).toBe(1); seen.add('second'); }
      if (/a long way behind/.test(line)) { expect(standing(c, true)).toContain('last'); seen.add('last'); }
    }
    expect(seen.size).toBe(3);
  });
});

it('no two of the four teams have one name, and yours is the one you backed', () => {
  for (const [y, who] of [[-150, 'the favourite'], [-60, 'the Reds'], [60, 'the Greens'], [60, 'the Blues']] as const) {
    const t = fourTeams(at(y), who); expect(new Set(t.names).size).toBe(4); expect(t.names[t.mine]).toBe(who);
  }
});

describe('what the pages say of him', () => {
  it('does not send a freedman, or a man of the late empire, to win the quaestorship', () => {
    const s = at(-60); expect(wayIn(s)).toBeUndefined();
    s.flags.peregrinus = 1; expect(wayIn(s)).toMatch(/not a Roman citizen/);
    const late = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'plebs', seed: 7, scenario: 'constantine' }); late.year = 340; expect(wayIn(late)).toBeTruthy(); expect(wayIn(late)).not.toMatch(/quaestorship/);
  });
  it('calls a post in a province by one name, and does not speak of Trajan before Trajan', () => {
    const s = at(-60); player(s).senator = false; expect(staffWord(s, 'legate')).toBe('companion');
    for (const f of ['panels', 'province']) expect(readFileSync(new URL(`../src/ui/${f}.tsx`, import.meta.url), 'utf8')).toMatch(/staffWord\(s, 'legate'\)/);
    expect(statusDesc(1, 80)).not.toMatch(/Trajan|Pliny/); expect(statusDesc(1, 120)).toMatch(/Trajan|Pliny/);
  });
  it('explains the new man of politics and not the new man on the stair', () => {
    const marked = (t: string): boolean => markTerms(t, -60).some((x) => typeof x !== 'string' && /new m[ae]n/i.test(JSON.stringify(x)) && 'key' in x);
    expect(marked('He is a new man, the first of his house.')).toBe(true);
    expect(marked('The new man has not learned the doors yet.')).toBe(false);
  });
  it('nobody swims in the river in January', () => {
    const river = [...ANNI_SERI].filter((x) => (x as { place?: string }).place === 'bank' && /swim/i.test(JSON.stringify(x)));
    expect(river.length).toBeGreaterThan(0); for (const x of river) expect(x.months).toEqual([5, 6, 7, 8]);
  });
});

describe('the layout', () => {
  it('what is only read aloud does not stretch the window', () => expect(css).toMatch(/\.main, \.side[^{}]*\{ position: relative; \}/));
  it('three faces share the column', () => expect(css).toMatch(/\.st-us \.st-person \+ \.st-person\) \.st-band \{ grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\)/));
  it('a decision is laid out by its own room, not the window', () => { expect(css).toMatch(/\.drows \{ container-type: inline-size/); expect(css).toMatch(/@container \(max-width: 40rem\) \{ \.drow/); });
  it('the buttons of the tour never scroll out of its card', () => expect(css).toMatch(/\.tut-text \{[^}]*overflow-y: auto/));
});
