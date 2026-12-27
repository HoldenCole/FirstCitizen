// R840: the twelfth round of repairs: a short telling keeps the line that says what the matter is, a war ends with the picture of
// what happened in it, and a dozen small things that three buyers named.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { readFileSync } from 'node:fs';
import { EVENTS } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { heartOf } from '../src/engine/brevis';
import { byHand, shortText } from '../src/engine/quies';
import { fellAt } from '../src/engine/mortesState';
import { createNewGame } from '../src/engine/newgame';
import { newConquest } from '../src/engine/conquest/rules';
import { armiesOf, other, sideOf } from '../src/engine/conquest/state';
import { mapOpinion } from '../src/engine/conquest/staff';
import { FORS } from '../src/data/fortuna/index';
import { lately } from '../src/data/fortuna/types';
import type { GameState } from '../src/engine/types';
import { readChoice } from '../src/ui/facts';
import { placeFor } from '../src/ui/places';
import { picked } from '../src/ui/ring';
import { endKind, endPlate } from '../src/ui/warEnd';
import { build, type Recipe } from './fixtures/eventStates';

const life = (seed: number, scenario: string, background = 'nobilis'): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background, seed, scenario } as never);
const RECIPES = JSON.parse(readFileSync('tests/fixtures/allEvents.json', 'utf8')) as Recipe[];
const shortOf = (id: string): string => { const s = build(RECIPES.find((r) => r.id === id)!), pe = s.pending[0]; return shortText(s, pe, EVENTS[id].text(s, pe.ctx)); };

describe('R840', () => {
  it('a short telling says what the matter is', () => {
    expect(shortOf('conviva_crystal')).toMatch(/crystal cups fall, and it breaks/);
    expect(shortOf('comes_pluvia')).toMatch(/rain comes down/);
    expect(shortOf('theatre_verdict')).toMatch(/applaud when you walk in/);
    expect(shortOf('hg_st_valerian')).toMatch(/The emperor has been taken/);
    expect(shortOf('patron_petition')).toMatch(/^An embassy from/);
    // nothing of the pattern is left standing in what is read
    for (const id of ['senex_bride', 'hiberna_march', 'circus_masters', 'echo_clerk', 'ripa_trader', 'silanian']) expect(shortOf(id), id).not.toMatch(/\$\d|undefined/);
  });
  it('the opening goes back where there is room for it', () => {
    const open = 'The envoys of the Armenians are led down the long hall.', rest = 'Pacorus of Parthia has marched on their country over the throne, and the year has gone against them. A letter from your friend at their court reached you a week ago. He begs you to speak for them.';
    const filler = 'The lamps are lit early. The marble is cold underfoot. A door stands open at the end of the hall. The clerks sharpen their pens, one after another. Somebody has a cough.';
    const got = heartOf(`${open} ${filler}\n\n${rest}`, ['Speak for the Armenians.', 'Say nothing.']);
    expect(got).toContain('Armenians'); expect(got.split(/\s+/).length).toBeLessThanOrEqual(80);
  });
  it('the talk about his wife says what is said, and by whom', () => {
    const t = byHand('idom_woman_charged', 'Cn. Scipio says it openly in the Forum: your wife Furia has a lover, a young man of the equestrian order who rides past your door too often. Rome has no court.')!;
    expect(t).toMatch(/^Cn\. Scipio says it openly in the Forum: your wife Furia has a lover/);
  });
  it('the mud of the river is not in the yard seven months later, and an old save still reads', () => {
    const s = life(3, 'catiline'); Object.assign(s, { fortuna: { man: s.playerId, from: 0, sets: [], had: { fo_ur_up: '0+@10' } } });
    s.stats.monthsPlayed = 11; expect(lately(s, 'fo_ur_up', 2)).toBe(true); s.stats.monthsPlayed = 17; expect(lately(s, 'fo_ur_up', 2)).toBe(false);
    s.fortuna!.had.fo_ur_up = '0+'; expect(lately(s, 'fo_ur_up', 2)).toBe(true); expect(FORS.fo_ur_after).toBeTruthy();
  });
  it('a risk is named by what may go wrong', () => {
    const c = JSON.stringify(readChoice('30%: a javelin finds you, health −14; otherwise dignitas +5', 'words'));
    expect(c).toContain('A javelin finds you'); expect(c).not.toContain('It fails');
  });
  it('soldiers sup where the man himself does', () => {
    const e = { id: 'fo_ferrea_billet', title: 'Eight Soldiers for Supper', text: '', image: '🪖' } as never;
    expect(placeFor(life(3, 'decius', 'plebs'), e)).toBe('kitchen'); expect(placeFor(life(3, 'decius', 'patrician'), e)).toBe('dinner');
  });
  it('a speech keeps its last mark when the figures after it are taken off', () => {
    expect(picked('"The Octavii are arranging a marriage with a great house."; his opinion +2')).toBe('"The Octavii are arranging a marriage with a great house."');
  });
  it('nobody has a triumph for a war without a battle, and no town burns that was not lost', () => {
    const c = newConquest('hannibal', 0, 'even', 4); c.phase = 'over'; c.won = c.me;
    expect(sideOf(c, c.me).look).toBe('romans'); expect(endKind(c)).toBe('entry'); expect(endPlate(c)).toContain('<svg');
    c.won = other(c.me); expect(endKind(c)).toBe('flight'); expect(endPlate(c)).not.toMatch(/NaN|undefined/);
  });
  it('the staff say where they would march', () => {
    const c = newConquest('hannibal', 0, 'even', 4), a = armiesOf(c, c.me)[0];
    const t = mapOpinion(c, a); expect(t.split(' ').length).toBeLessThanOrEqual(14); expect(t).not.toContain('undefined');
  });
  it('the harangue states its figures before it is held, and a death on the field has a place', () => {
    const s = life(3, 'gracchi'), a = ACTIONS.find((x) => x.id === 'rouse_plebs')!; expect(a.gain!(s)).toMatch(/Popularity \+7/);
    const o = ACTIONS.find((x) => x.id === 'aedile_games')!.arg!.options!(life(2, 'hannibal')); expect(o.map((x) => x.label).join()).not.toMatch(/beast|panther|gladiator/);
    expect(fellAt('killed at Cannae, in the river')).toMatch(/Cannae/);
  });
});
