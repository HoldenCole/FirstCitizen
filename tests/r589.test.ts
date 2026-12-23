// R589: pictures down the side of a window, a person's page in its right order, the answer in the action's own row, and small
// things of the pages: the births, the grip of the tax-farmers, initials without a drop capital, the map as a whole.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createNewGame, type GameState } from '../src/engine/game';
import { SCENARIOS } from '../src/data/scenarios';
import { opinionBreakdown, player } from '../src/engine/util';
import { BACKGROUNDS } from '../src/engine/newgame';
import { CASES } from '../src/engine/provinces';
import { taxFarmers } from '../src/engine/factionNames';
import { PLACES, type PlaceView } from '../src/ui/placeArt';
import { tallPlate } from '../src/ui/placeTall';
import { opensLarge } from '../src/ui/common';
import { lifeDays, memories, whoIs } from '../src/ui/personLines';
import { isGain, markup } from '../src/ui/marks';
import { deedMonth, DEFAULT_PREFS, store } from '../src/ui/store';
import { BIRTH_AT } from '../src/ui/title';

const css = (f: string): string => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8');
const src = css;
const game = (seed = 5891, scenario = 'gracchi', background = 'nobilis'): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed, scenario } as never);
const VIEW: PlaceView = { place: 'atrium', land: 'italy', season: 'spring', night: false, home: 1, border: true, year: -60 };

describe('the picture down the side of an event', () => {
  it('is a drawing of its own for every place, in every season, by day and by night', () => {
    const seen = new Set<string>();
    for (const place of PLACES) {
      for (const v of [VIEW, { ...VIEW, night: true, season: 'winter' as const, land: 'north' as const }, { ...VIEW, year: 340, turn: 1 as const }]) {
        const svg = tallPlate({ ...v, place });
        expect(svg, place).toContain('viewBox="0 0 400 900"');
        expect(svg, place).not.toMatch(/NaN|undefined|null/);
        expect((svg.match(/<g\b/g) ?? []).length, place).toBe((svg.match(/<\/g>/g) ?? []).length);
      }
      seen.add(tallPlate({ ...VIEW, place }));
    }
    expect(seen.size).toBe(PLACES.length);
  });
  it('shows nobody undressed', () => { expect(src('placeTall.ts')).not.toMatch(/tunic: 'skin'|cloth: 'skin'|fallen\('skin'/); });
});

describe('the page of a person', () => {
  it('tells what lies between you once, and the figures come to his opinion', () => {
    const s = game(), w = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.familyId !== s.playerFamilyId)!;
    w.opMods = [{ r: 'you spoke for him in court', v: 7 }, { r: 'you forgot his name', v: -3 }]; w.opinion = 12;
    const list = memories(s, w), said = list.map((m) => m.t.toLowerCase());
    expect(new Set(said).size).toBe(said.length);
    expect(list.reduce((n, m) => n + (m.v ?? 0), 0)).toBe(opinionBreakdown(w).reduce((n, m) => n + m.v, 0));
    expect(whoIs(s, w).length).toBeGreaterThan(10);
  });
  it('gives his days in order, none from before he was born and none twice', () => {
    const s = game(), days = lifeDays(s);
    for (let i = 1; i < days.length; i++) expect(days[i].y).toBeGreaterThanOrEqual(days[i - 1].y);
    for (const d of days) expect(d.y).toBeGreaterThanOrEqual(player(s).birthYear);
    expect(new Set(days.map((d) => d.t)).size).toBe(days.length);
  });
  it('puts the languages last', () => {
    const t = src('character.tsx'), own = t.slice(t.indexOf('function Himself'), t.indexOf('function Another'));
    expect(own.indexOf('who-days')).toBeGreaterThan(0);
    expect(own.indexOf('who-days')).toBeLessThan(own.indexOf('Your gifts'));
    const other = t.slice(t.indexOf('function Another'));
    expect(other.indexOf('<WhatYouCanDo')).toBeLessThan(other.indexOf('<Between'));
  });
  it('leaves the class of the magistrates\u2019 names alone', () => { expect(css('places.css')).not.toMatch(/\.who[\s{,]/); });
});

describe('the answer to an action', () => {
  const at = { id: 'speech_rostra', title: 'Speak from the Rostra', list: 'best', at: 2 };
  beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
    store.toasts = []; store.prefs = { ...DEFAULT_PREFS }; store.lastResult = undefined; store.waiting = []; store.deed = undefined; store.game = game(); store.game.pending = [];
  });
  it('stands in its own row and not in the corner', () => {
    store.answerIn({ ...at, text: 'The crowd applauds. Popularity +5' });
    expect(store.toasts).toHaveLength(0);
    expect(store.deed).toMatchObject({ id: 'speech_rostra', at: 2, mk: deedMonth(store.game!) });
    store.game!.month = (store.game!.month + 1) % 12;
    expect(store.deed!.mk).not.toBe(deedMonth(store.game!)); // the next month begins clean
  });
  it('goes to the matter it has brought to the door, when there is one', () => {
    store.game!.pending = [{ eventId: 'x', ctx: {} }] as never;
    store.answerIn({ ...at, text: 'The crowd applauds.' });
    expect(store.deed).toBeUndefined();
    expect(store.takeNotes()).toHaveLength(1);
  });
  it('keeps to what the player asked for: windows, or silence', () => {
    store.prefs = { ...DEFAULT_PREFS, results: 'window' }; store.answerIn({ ...at, text: 'The crowd applauds.' });
    expect([store.deed, store.lastResult?.title]).toEqual([undefined, at.title]);
    store.lastResult = undefined; store.prefs = { ...DEFAULT_PREFS, results: 'quiet' }; store.answerIn({ ...at, text: 'The crowd applauds.' });
    expect([store.deed, store.lastResult, store.toasts.length]).toEqual([undefined, undefined, 0]);
  });
});

describe('small things of the pages', () => {
  it('gives the grip of the tax-farmers one name and the right colour', () => {
    for (const [sc, y] of [['hannibal', -218], ['gracchi', -133], ['catiline', -63]] as const) {
      const s = game(5892, sc), c = CASES.find((x) => x.id === 'publicani')!;
      expect(s.year).toBeLessThanOrEqual(y + 1);
      const hints = JSON.stringify(c.answers.map((a) => a.hint(s, c.variants[0], {} as never)));
      expect(hints).toContain(`${taxFarmers(s)}' grip`); expect(hints).not.toContain('publicani');
    }
    for (const n of ["tax-farmers' grip", "tax-collectors' grip", 'customs-farmers\u2019 grip']) { expect(isGain(n, true)).toBe(false); expect(isGain(n, false)).toBe(true); }
    expect(markup("regard \u22128, tax-farmers' grip +8").filter((p) => p.cls).map((p) => p.cls)).toEqual(['down', 'down']);
  });
  it('sets no large letter on a name cut short', () => {
    const rest = ' has come to the door with the accounts of the estate under his arm, and he does not sit down until you have asked him twice to do it.';
    for (const n of ['M. Porcius', 'M\u2019. Aquillius', 'Cn. Papirius', 'Sex. Julius']) expect(opensLarge(n + rest), n).toBe(false);
    expect(opensLarge(`The steward${rest}`)).toBe(true);
  });
  it('has a picture of its own for every birth of every age', () => {
    const all = new Set(SCENARIOS.flatMap((x) => x.backgrounds)); expect(all.size).toBe(Object.keys(BACKGROUNDS).length);
    expect(new Set([...all].map((b) => BIRTH_AT[b].place)).size).toBe(all.size);
    for (const b of all) expect(PLACES).toContain(BIRTH_AT[b].place);
  });
  it('asks to read what a choice may bring only where the choices say it', () => {
    const t = src('eventWindow.tsx'); expect(t).toMatch(/saysMore \? 'The tour waits while you answer\. Read what each choice may bring/);
  });
});
