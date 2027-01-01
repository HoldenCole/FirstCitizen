// R720: he acts by clicking people and places. One table says what can be done with whom and where, and leaves nothing out.
import { describe, expect, it } from 'vitest';
import { createNewGame, endMonth, type GameState } from '../src/engine/game';
import { SCENARIOS } from '../src/data/scenarios';
import { ACTIONS, performAction } from '../src/engine/actions';
import { EVENTS } from '../src/engine/events';
import { canGreet, cityNews, gladHand, occasionNow, OCCASIONS, takeOccasion, whoIsWhere } from '../src/engine/occasio';
import { choicesOf, citySpots, deedsAt, deedsFor, everyDeed, houseOf, isFar, liveSpots, takeOwn, type FarSpot, type HomeSpot } from '../src/engine/ring';
import { houseKind } from '../src/engine/house';
import { player } from '../src/engine/util';
import { brief } from '../src/ui/brief';
import { cityPlate, farPlate } from '../src/ui/cityArt';
import { forumIn } from '../src/ui/scenes';
import { spotName } from '../src/ui/spotNames';

const game = (scenario = 'gracchi', background = 'nobilis', seed = 7201): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed, scenario } as never);
const house = (s: GameState) => houseOf(s, houseKind(s));
const HOME = (s: GameState): HomeSpot[] => { const h = house(s); return ['self', 'desk', 'chest', 'door', ...(h.books ? ['books' as const] : []), ...(h.masks ? ['masks' as const] : []), ...(h.shrine ? ['altar' as const] : []), ...(h.hall ? ['couch' as const] : [])]; };
const FAR: FarSpot[] = ['self', 'men', 'ground', 'staff', 'altar', 'desk', 'gate'];
/** plays on without choosing much: the first thing on every list */
function pass(s: GameState, months: number): void {
  for (let i = 0; i < months && !s.gameOver; i++) { s.pending = []; endMonth(s); s.pending = []; }
}
const words = (t: string): number => t.split(/\s+/).filter(Boolean).length;

describe('everything on the list can be reached by the pictures', () => {
  for (const sc of SCENARIOS) it(`in ${sc.id}, young and later, at home and away`, () => {
    const s = game(sc.id);
    const all = (): void => {
      const far = isFar(s), spots = far ? FAR : [...HOME(s), ...citySpots(s)], h = house(s);
      const got = new Set(spots.flatMap((x) => deedsAt(s, x, h)).filter((d) => d.kind !== 'own').map((d) => `${d.kind}:${d.id}`));
      const want = everyDeed(s).map((x) => `${x.kind}:${x.a.id}`);
      expect(want.filter((x) => !got.has(x)), `${s.year}`).toEqual([]);
      for (const x of liveSpots(s, h)) expect(spots, x).toContain(x);
    };
    all(); pass(s, 30); if (s.gameOver) return; all();
    s.player.inRome = false; s.player.command = { province: 'asia', untilYear: s.year + 1, legions: 2, loyalty: 50 } as never; s.pending = [];
    all();
  });
});

describe('what is asked of a man is about him', () => {
  it('and is done with one click where there is nothing to choose', () => {
    const s = game(), h = house(s); s.pending = [];
    const who = Object.values(s.people).find((p) => p.alive && p.senator && p.familyId !== s.playerFamilyId && deedsFor(s, p.id, h).some((d) => d.id === 'befriend' && !d.why))!;
    const d = deedsFor(s, who.id, h).find((x) => x.id === 'befriend')!;
    expect(d.pick).toBeFalsy(); expect(d.arg).toBe(who.id);
    const before = who.opinion, left = s.player.actionsLeft;
    performAction(s, d.id, d.arg);
    expect(s.player.actionsLeft).toBe(left - d.ap); expect(who.opinion).not.toBe(before);
  });
  it('gives only his part of a longer list', () => {
    const s = game(), h = house(s);
    for (const p of Object.values(s.people).filter((x) => x.alive).slice(0, 60)) for (const d of deedsFor(s, p.id, h)) if (d.pick && d.kind !== 'own' && !d.why && d.of) for (const c of choicesOf(s, d)) expect(`${c.value}`.includes(p.id) || c.value === p.familyId || !ACTIONS.find((a) => a.id === d.id)?.arg?.options(s).some((o) => o.value.includes(p.id))).toBe(true);
  });
  it('has nothing for the dead, and throws no dice to look', () => {
    const s = game(), h = house(s), rng = s.rng, dead = Object.values(s.people).find((p) => !p.alive);
    if (dead) expect(deedsFor(s, dead.id, h)).toEqual([]);
    for (const p of Object.values(s.people)) deedsFor(s, p.id, h);
    whoIsWhere(s); cityNews(s); expect(s.rng).toBe(rng);
  });
});

describe('the city changes with the month', () => {
  it('has other people in other places, all alive and nobody twice', () => {
    const s = game(), seen = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const w = whoIsWhere(s), men = Object.values(w); expect(new Set(men.map((p) => p!.id)).size).toBe(men.length);
      for (const p of men) expect(p!.alive && p!.familyId !== s.playerFamilyId).toBe(true);
      seen.add(JSON.stringify(Object.entries(w).map(([k, p]) => [k, p!.id]))); pass(s, 1);
    }
    expect(seen.size).toBeGreaterThan(9);
  });
  it('lets him greet one man a month, for nothing', () => {
    const s = game(); s.pending = [];
    const men = Object.values(whoIsWhere(s)).filter((p) => canGreet(s, p!)); expect(men.length).toBeGreaterThan(1);
    const left = s.player.actionsLeft; gladHand(s, men[0]!);
    expect(s.player.actionsLeft).toBe(left); expect(canGreet(s, men[1]!)).toBe(false);
    pass(s, 1); expect(Object.values(whoIsWhere(s)).some((p) => canGreet(s, p!))).toBe(true);
  });
  it('has a chance every few months, never the same twice in a life, with its cost and its odds', () => {
    const s = game(); const got: string[] = []; player(s).health = 100;
    for (let i = 0; i < 36 && !s.gameOver; i++) {
      const o = occasionNow(s);
      if (o) {
        expect(got).not.toContain(o.id);
        got.push(o.id); expect(words(o.line(s))).toBeLessThanOrEqual(12); expect(words(o.name(s))).toBeLessThanOrEqual(6);
        s.player.money = 50_000; s.player.actionsLeft = 3; s.pending = [];
        const d = deedsAt(s, o.spot, house(s))[0]; expect(d.id).toBe('occasion'); expect(d.odds).toBeGreaterThan(0); expect(d.odds).toBeLessThan(1);
        const text = takeOwn(s, d); expect(text).toMatch(/[+−-]\d/); expect(s.player.actionsLeft).toBe(2); expect(occasionNow(s)).toBeUndefined();
      }
      pass(s, 1);
    }
    expect(got.length).toBeGreaterThan(5);
  });
  it('speaks of real actions only', () => { for (const o of OCCASIONS) expect(ACTIONS.some((a) => a.id === o.like), o.id).toBe(true); expect(Object.keys(EVENTS).length).toBeGreaterThan(10); expect(takeOccasion).toBeTypeOf('function'); });
});

describe('the answer is a line, not a page', () => {
  it('of a dozen words at most, with the figures beside it', () => {
    const b = brief('Marcus Tullius Diodotus. He sails with the first wind after the winter storms, and writes to you from every harbour on the way. Money −25,000 denarii.');
    expect(b.line).toBe('He sails with the first wind after the winter storms.'); expect(b.facts.length).toBe(1);
    expect(brief('You vow an offering for M. Tullius Nepos. Health +10.').line).toBe('You vow an offering for M. Tullius Nepos.'); // the dot of a first name ends nothing
    const long = brief('You speak for an hour to people who had come for something else entirely, and at the end of it they are still there, which nobody had expected. Popularity +5.');
    expect(words(long.line)).toBeLessThanOrEqual(12); expect(long.more).toBe(true);
  });
});
describe('the pictures', () => {
  it('are whole in every start: a door for each place, and no number gone wrong', () => {
    for (const sc of SCENARIOS) {
      const s = game(sc.id), spots = citySpots(s), svg = cityPlate({ year: s.year, marble: s.year >= -20, land: forumIn(s.year), marks: spots.map((spot) => ({ spot, name: spotName(s, spot), news: 'x', sign: 'crowd' })) });
      expect(svg, sc.id).not.toMatch(/NaN|undefined/);
      for (const x of spots) { expect(svg, `${sc.id} ${x}`).toContain(`data-spot="${x}"`); expect(spotName(s, x)).not.toBe(''); }
    }
    const far = farPlate('<svg></svg>', FAR.map((spot) => ({ spot, name: spot })), [], -100);
    expect(far).not.toMatch(/NaN|undefined/); for (const x of FAR.filter((x) => x !== 'self')) expect(far).toContain(`data-spot="${x}"`);
  });
});
