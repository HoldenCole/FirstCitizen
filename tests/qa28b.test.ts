import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { histWarsMonthly } from '../src/engine/histwars';
import { contemporariesMonthly } from '../src/engine/contemporaries';
import { HIST_WARS } from '../src/data/histwars';
import type { GameState } from '../src/engine/types';

// consultant review 28's leftovers: battles out of their years, and Abritus telling two stories at once
const game = (seed: number, scenario: string): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario });

it('each battle keeps to its year: chapters with a year are in order inside their war', () => {
  for (const w of HIST_WARS) {
    const ys = w.chapters.map((c) => c.year).filter((y): y is number => y !== undefined);
    expect(ys, w.id).toEqual([...ys].sort((a, b) => a - b));
  }
});

it('the conquest of Gaul does not break out before the Helvetii march in 58 BC, nor the Sambre come before 57', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const s = game(seed, 'catiline');
    s.world.wars = [];
    for (const y of [-60, -59]) { s.year = y; s.month = 0; delete s.flags.hwYear; histWarsMonthly(s); }
    expect(s.world.wars.some((w) => w.hist === 'gaul'), `seed ${seed}`).toBe(false);
    // the last year of the window is certain
    s.year = -56; delete s.flags.hwYear; histWarsMonthly(s);
    const war = s.world.wars.find((w) => w.hist === 'gaul')!;
    expect(war).toBeTruthy();
    // a war that began late runs late, never early: the Sambre (57 BC) is free now, Britain (55) too, the revolt (52) is not
    war.chapter = 4; war.chapterAt = -1e6; war.progress = 60;
    for (let m = 0; m < 12; m++) { s.month = m; histWarsMonthly(s); }
    expect(war.chapter, `seed ${seed}`).toBe(4);
  }
});

it('Decius and his son die at Abritus only if the battle is lost there; won, they live on', () => {
  for (const outcome of ['won', 'lost'] as const) {
    const s = game(3, 'decius');
    const decius = Object.values(s.people).find((p) => p.hist === 'decius')!;
    const son = Object.values(s.people).find((p) => p.hist === 'etruscus')!;
    expect(decius && son).toBeTruthy();
    s.year = 251; s.month = 5;
    s.sflags.hwc_goths_abritus = outcome;
    for (let m = 5; m < 12; m++) { s.month = m; contemporariesMonthly(s); }
    expect(decius.alive, outcome).toBe(outcome === 'won');
    expect(son.alive, outcome).toBe(outcome === 'won');
  }
});

it('Crassus dies after Carrhae only if he led the lost battle himself', () => {
  for (const [outcome, you, lives] of [['lost', false, false], ['lost', true, true], ['won', false, true]] as const) {
    const s = game(2, 'catiline');
    const crassus = Object.values(s.people).find((p) => p.hist === 'crassus')!;
    expect(crassus).toBeTruthy();
    s.year = -53; s.month = 5;
    s.sflags.hwc_carrhae_carrhae = outcome;
    if (you) s.sflags.hwy_carrhae_carrhae = '1';
    for (let m = 5; m < 12; m++) { s.month = m; contemporariesMonthly(s); }
    expect(crassus.alive, `${outcome}${you ? ', you led it' : ''}`).toBe(lives);
  }
});
