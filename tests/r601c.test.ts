import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { autosaveText, createNewGame, loadFromStorage, saveToStorage } from '../src/engine/game';
import { annalsForView, digestYear } from '../src/engine/annals';
import { trialIs, trialWhen } from '../src/engine/courts';
import { EVENTS } from '../src/engine/events';
import { lastPageText, lifeTold } from '../src/engine/lastPage';
import { makePerson } from '../src/engine/newgame';
import { scenePlace } from '../src/engine/place';
import { vowLine } from '../src/engine/propositumState';
import { festivalOf } from '../src/engine/religionState';
import type { StageView } from '../src/engine/stage';
import type { GameState } from '../src/engine/types';
import { inHand, player, shortName, yearLabel } from '../src/engine/util';
import { INDOORS, placePlate, PLACES } from '../src/ui/placeArt';
import { sceneOf } from '../src/ui/places';
import { plateKey, stagePlate } from '../src/ui/stageArt';
import { store } from '../src/ui/store';
import { build, type Recipe } from './fixtures/eventStates';

const game = (over: Record<string, unknown> = {}): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 77, scenario: 'gracchi', ...over } as Parameters<typeof createNewGame>[0]);
const css = (f: string) => readFileSync(`src/ui/${f}.css`, 'utf8');
const RECIPES = JSON.parse(readFileSync('tests/fixtures/allEvents.json', 'utf8')) as Recipe[];
const told = (id: string) => { const r = RECIPES.find((x) => x.id === id)!, s = build(r), c = s.pending[0].ctx, e = EVENTS[id]; return { s, c, told: { id, image: e.image, title: e.title(s, c), text: e.text(s, c) } }; };

describe('R601c: two tabs with one game', () => {
  let kept: Map<string, string>;
  beforeEach(() => {
    kept = new Map();
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, String(v)); }, removeItem: (k: string) => { kept.delete(k); } };
  });
  afterEach(() => { store.game = undefined; store.question = undefined; delete (globalThis as { localStorage?: unknown }).localStorage; });
  it('an old tab never writes over the game that went on, and says so once', () => {
    store.setGame(game());
    store.saveNow();
    expect(store.overtaken()).toBe(false);
    const other = loadFromStorage()!; // the other tab plays on
    other.month += 3; other.player.money += 500;
    saveToStorage(other);
    const text = autosaveText();
    expect(store.overtaken()).toBe(true);
    store.game!.player.money -= 9;
    store.saveNow();
    expect(autosaveText()).toBe(text);
    expect(store.question?.title).toBe('The game went on in another tab');
    store.answer();
    store.saveNow();
    expect(store.question).toBeUndefined();
    expect(autosaveText()).toBe(text);
    // and again when the other has gone further
    other.month += 1; saveToStorage(other);
    store.saveNow();
    expect(store.question).toBeDefined();
    store.question!.run();
    expect(store.game!.month).toBe(other.month);
    expect(store.question).toBeUndefined();
    store.game!.player.money += 1;
    store.saveNow();
    expect(loadFromStorage()!.player.money).toBe(store.game!.player.money);
  });
  it('one tab alone keeps its game as before', () => {
    store.setGame(game());
    for (const m of [10, 20, 30]) { store.game!.player.money = m; store.saveNow(); expect(loadFromStorage()!.player.money).toBe(m); }
    expect(store.question).toBeUndefined();
  });
});

describe('R601c: what the windows show', () => {
  it('the faces of a life shrink to their column and are not cut; the scene gives no room to notes; names are underlined as text', () => {
    const s = css('styles');
    expect(s).toContain('.life-strip { container-type: inline-size;');
    expect(s).toContain('.life-strip .portrait { max-width: 100%; }');
    expect(s).toContain('.overlay:has(.modal[style]):not(:has(.modal-stage)) { padding-bottom');
    expect(css('moments')).toContain('.st-mine .st-name u { text-decoration: underline');
    expect(readFileSync('src/ui/stage.tsx', 'utf8')).toContain('<div class="st-name"><u>');
  });
  it('the ladder of offices has its steps by the size of the text', () => {
    expect(readFileSync('src/ui/character.tsx', 'utf8')).toMatch(/textSize \/ 100, gap = Math\.round\(40 \* big\)/);
  });
  it('ayes go to the left and noes to the right on the button as in the drawing', () => {
    const b = readFileSync('src/ui/senate.tsx', 'utf8'), c = readFileSync('src/ui/curia.tsx', 'utf8');
    expect(b).toContain('Aye — walk to the left'); expect(b).toContain('Nay — walk to the right');
    expect(c).toContain('Aye, to the left'); expect(c).toContain('No, to the right');
  });
  it('the benches are full when the House is told to divide, and empty as it moves', () => {
    const { s } = told('discessio');
    const v = (left: number): StageView => ({ kind: 'election', step: 1, of: 1, title: '', place: '', us: [], them: [], against: '', tide: 0.5, unit: 'none', groups: [], says: '', me: undefined, look: { ground: 'plain', foe: 'tribes', age: 'empire', set: 'curia', winter: false, elephants: false, horse: false, woman: false, burns: false, year: s.year }, poll: { phase: 'count', mine: 0, his: 0, was: [0, 0], left } } as unknown as StageView);
    const men = (x: number) => (stagePlate(v(x)).match(/<use/g) ?? []).length;
    expect(men(1) - men(0)).toBe(60);
    expect(men(0.5) - men(0)).toBe(30);
    expect(plateKey(v(1))).not.toBe(plateKey(v(0.5)));
  });
});

describe('R601c: the words', () => {
  it('a charge is heard when it can be heard', () => {
    const s = game();
    s.player.inRome = true; s.player.command = undefined; s.player.staffPost = undefined; s.player.soldier = undefined; player(s).currentOffice = undefined;
    expect(trialWhen(s)).toBe('next month');
    player(s).currentOffice = 'praetor';
    expect(trialWhen(s)).toBe('when you lay down your office');
    expect(trialIs(s)).toBe('waits until you lay down your office');
    player(s).currentOffice = undefined; s.player.inRome = false;
    expect(trialWhen(s)).toBe('when you are back in Rome');
  });
  it('nobody lent money to a child, and there is still more than one thing to do for it', () => {
    const s = game(), pc = player(s);
    const open = (years: number, rel: 'sister' | 'brother') => {
      const p = makePerson(s, { familyId: s.playerFamilyId, gender: rel === 'sister' ? 'f' : 'm', birthYear: s.year - years, nomen: pc.nomen, fatherId: pc.fatherId });
      p.alive = false; p.deathYear = s.year; s.people[p.id] = p; s.player.money = 50_000;
      const c = { rel, pid: p.id, id: p.id, who: p.id, age: years };
      return EVENTS.contub_kin.options.filter((o) => !o.hidden?.(s, c)).map((o) => (o.labelFn ? o.labelFn(s, c) : o.label));
    };
    for (const rel of ['sister', 'brother'] as const) {
      expect(open(9, rel).join()).not.toContain('debts');
      expect(open(9, rel).length).toBeGreaterThan(1);
      expect(open(30, rel).join()).toContain('Pay the debts');
    }
  });
  it('the last page tells the posts he held, and the copy is the page', () => {
    const s = game({ scenario: 'gracchi' }), pc = player(s);
    s.year = 105; pc.birthYear = 68; pc.offices = [];
    s.player.houseHistory = ['AD 98: ' + shortName(pc) + ' was made Watchman of the Vigiles.', 'AD 100: ' + shortName(pc) + ' was made Prefect of a Cohort in Hispania Citerior.', ...Array.from({ length: 11 }, (_, i) => `AD ${101 + Math.floor(i / 3)}: A thing was done, number ${i}.`)];
    pc.alive = false; pc.deathYear = 105; pc.diedMonth = 1;
    const t = lifeTold(s)[0];
    expect(t).toContain('He was watchman of the Vigiles in AD 98 and prefect of a cohort in AD 100.');
    expect(t).not.toContain('never held an office');
    const copy = lastPageText(s);
    for (let i = 0; i < 11; i++) expect(copy).toContain(`number ${i}.`);
    expect(copy).toContain('Hispania Tarraconensis');
  });
  it('a debt is told as a debt, a wish that is had wants nothing, and October has its feast', () => {
    const s = game();
    s.player.money = -3511;
    expect(inHand(s, 'has')).toBe('is 3,511 denarii in debt');
    s.sflags.vow = 'mask';
    expect(vowLine(s)!.settle).toContain('What would settle it');
    s.flags.vowDone = 1;
    expect(vowLine(s)!.settle).toBe('');
    expect(festivalOf(100, 9)).toBe('October Horse');
    expect(festivalOf(400, 9)).toBeUndefined();
  });
  it('a freedman is freed before he does anything else in his annals', () => {
    const s = game({ background: 'libertus', scenario: 'tiberius' });
    s.player.houseHistory.push(`${yearLabel(s.year)}: ${shortName(player(s))} was made Watchman of the Vigiles.`);
    expect(digestYear(s, s.year)[0]).toMatch(/ was freed\.$/);
    expect(annalsForView(s).length).toBeGreaterThan(0);
  });
});

describe('R601c: the pictures and headings go with the words', () => {
  const place = (id: string) => { const x = told(id); return sceneOf(x.s, x.told).place; };
  it('soldiers in quarters have a tent of their own, or a room in the fort', () => {
    expect(PLACES).toEqual(expect.arrayContaining(['mess', 'barrack']));
    for (const p of ['mess', 'barrack'] as const) { expect(INDOORS.has(p)).toBe(true); expect(placePlate({ ...sceneOf(told('novicius_tent').s, told('novicius_tent').told), place: p }).length).toBeGreaterThan(2000); }
    const { s, told: e } = told('novicius_tent');
    for (const [year, want] of [[-100, 'mess'], [200, 'barrack']] as const) { s.year = year; s.world.wars = []; expect(s.player.soldier).toBeTruthy(); expect(sceneOf(s, e).place).toBe(want); }
  });
  it('and nobody is at the baths, in the arena or in the farmyard who is said to be elsewhere', () => {
    const t = told('trial_terms');
    expect(sceneOf(t.s, { ...t.told, text: 'A friend of the accused calls at your house with a sealed purse.' }).place).toBe('desk');
    expect(sceneOf(t.s, { ...t.told, text: 'His freedman finds you at the baths.' }).place).toBe('baths');
    const want: Record<string, string> = { aemulus_glory: 'forum', aevi_numeria_2: 'loom', colq_alexandria: 'palace', insula_cracks: 'desk', acq_meet_centurion: 'tavern' };
    for (const [id, p] of Object.entries(want)) expect(place(id), id).toBe(p);
  });
  it('a scene told elsewhere is headed by where it is', () => {
    const { s, c } = told('colq_alexandria');
    expect(scenePlace(s, 'colq_alexandria', c).where).toBe('at Alexandria');
  });
});
