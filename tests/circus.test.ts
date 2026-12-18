import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { reigningPrinceps } from '../src/engine/court';
import { rel } from '../src/engine/religionState';
import type { GameState } from '../src/engine/types';
import {
  BOW_DIG, CIRCUS_IDS, COLOUR_POP, MASTERS_COST, MASTERS_POP, STAR_COST, STAR_POP, TOMB_COST, TOMB_POP, WEAR_OP,
  circusMonthly, colourOf, star,
} from '../src/engine/circus';

/** A man of thirty in Rome, free for the Circus, with money and middling popularity. */
function man(o: { scenario?: string; year?: number; seed?: number } = {}): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: o.seed ?? 348, scenario: o.scenario ?? 'social' });
  if (o.year !== undefined) s.year = o.year;
  s.pending = [];
  s.month = 3;
  s.player.inRome = true;
  delete s.player.soldier;
  delete s.player.command;
  delete s.player.staffPost;
  s.player.money = 100_000;
  s.player.popularity = 40;
  s.player.stress = 40;
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 30;
  pc.exiled = false;
  delete pc.currentOffice;
  s.flags.raceMonth = 0;
  return s;
}
/** Months pass until a scene of the colours comes (the gap and the monthly chance are the dice, not the test). */
function scene(s: GameState, n = 1200): string | undefined {
  for (let k = 0; k < n && !s.pending.length; k++) {
    s.stats.monthsPlayed++;
    circusMonthly(s);
  }
  return s.pending[0]?.eventId;
}
const choose = (s: GameState, i: number): string => {
  const ev = s.pending.shift()!;
  const def = EVENTS[ev.eventId];
  return def.options[i].effect(s, ev.ctx ?? {});
};
const hint = (s: GameState, i: number): string => {
  const ev = s.pending[0];
  return String(EVENTS[ev.eventId].options[i].hint!(s, ev.ctx ?? {}));
};

it('registers its scenes', () => {
  for (const id of CIRCUS_IDS) expect(EVENTS[id]?.id).toBe(id);
});

it('nothing before the colours are the city\'s passion (90 BC), and nothing for a boy', () => {
  const s = man({ scenario: 'gracchi', year: -120 });
  expect(scene(s, 600)).toBeUndefined();
  const t = man({ year: -60 });
  t.people[t.playerId].birthYear = t.year - 12;
  expect(scene(t, 600)).toBeUndefined();
});

it('a grown man in Rome is asked his colour once; the Greens are the crowd\'s colour under the emperors', () => {
  const s = man({ year: 50 });
  expect(scene(s)).toBe('circus_colour');
  const before = s.player.popularity;
  expect(hint(s, 0)).toContain(`Popularity +${COLOUR_POP}`);
  const out = choose(s, 0);
  expect(out).toContain(`+${COLOUR_POP} Popularity`);
  expect(s.player.popularity).toBe(before + COLOUR_POP);
  expect(colourOf(s)).toBe('green');
  // a man who chooses none hears no more of it
  const t = man({ year: -60 });
  expect(scene(t)).toBe('circus_colour');
  choose(t, 4);
  expect(colourOf(t)).toBe('none');
  expect(scene(t, 600)).toBeUndefined();
});

it('a driver of your colour asks for horses; a curse that works brings him down, and you bury him', () => {
  const s = man({ year: -60 });
  expect(scene(s)).toBe('circus_colour');
  choose(s, 1); // the Blues
  expect(scene(s)).toBe('circus_star');
  const name = String(s.pending[0].ctx!.name);
  expect(hint(s, 0)).toContain(`−${STAR_COST.toLocaleString('en-US')} denarii`);
  const money = s.player.money;
  const out = choose(s, 0);
  expect(out).toContain(`+${STAR_POP} Popularity`);
  expect(s.player.money).toBe(money - STAR_COST);
  expect(star(s)).toBe(name);
  // the fall comes in its month, once he is free in Rome
  s.flags.circusFallAt = s.stats.monthsPlayed + 1;
  s.flags.circusAt = s.stats.monthsPlayed;
  expect(scene(s, 3)).toBe('circus_crash');
  expect(EVENTS.circus_crash.title(s, s.pending[0].ctx!)).toContain(name);
  const m2 = s.player.money;
  const p2 = s.player.popularity;
  const end = choose(s, 0);
  expect(end).toContain(`+${TOMB_POP} Popularity`);
  expect(s.player.money).toBe(m2 - TOMB_COST);
  expect(s.player.popularity).toBe(p2 + TOMB_POP);
  expect(star(s)).toBeUndefined();
});

it('the curse comes once for a driver, and its odds are on the option', () => {
  const s = man({ year: -60 });
  s.sflags.circusColour = 'red';
  s.sflags.circusOf = s.playerId;
  s.sflags.circusStar = 'Hierax';
  s.flags.circusStarSince = s.year;
  s.flags.circusStarAge = 20;
  expect(scene(s)).toBe('circus_curse');
  expect(hint(s, 2)).toContain('30%');
  choose(s, 2);
  expect(s.flags.circusCursed).toBe(1);
  // the next scene for this driver is never a second curse
  for (let k = 0; k < 20; k++) {
    s.pending = [];
    delete s.flags.circusFallAt;
    const id = scene(s, 400);
    expect(id === undefined || id !== 'circus_curse').toBe(true);
  }
});

it('as praetor you face the masters of the colours, and the hint is what the choice does', () => {
  const s = man({ year: -60 });
  s.sflags.circusColour = 'none';
  s.sflags.circusOf = s.playerId;
  s.people[s.playerId].currentOffice = 'praetor';
  expect(scene(s)).toBe('circus_masters');
  expect(hint(s, 0)).toBe(`−${MASTERS_COST.toLocaleString('en-US')} denarii; popularity +${MASTERS_POP}`);
  const money = s.player.money;
  const out = choose(s, 0);
  expect(out).toContain(`−${MASTERS_COST.toLocaleString('en-US')} denarii`);
  expect(out).toContain(`+${MASTERS_POP} Popularity`);
  expect(s.player.money).toBe(money - MASTERS_COST);
  // once a year
  expect(scene(s, 11)).toBeUndefined();
});

it('Nero asks a Blue why he does not cheer the Greens, and asks a Green to dinner in the stables', () => {
  const s = man({ scenario: 'nero' });
  const nero = reigningPrinceps(s);
  expect(nero?.praenomen).toBe('Nero');
  s.sflags.circusColour = 'blue';
  s.sflags.circusOf = s.playerId;
  s.flags.circusNoStar = s.year; // no driver comes asking in this test
  expect(scene(s)).toBe('circus_caesar_ask');
  expect(EVENTS.circus_caesar_ask.text(s, s.pending[0].ctx!)).toContain('Greens');
  const op = nero!.opinion;
  expect(hint(s, 0)).toContain(`+${WEAR_OP}`);
  choose(s, 0);
  expect(nero!.opinion - op).toBe(WEAR_OP);
  const t = man({ scenario: 'nero', seed: 349 });
  t.sflags.circusColour = 'green';
  t.sflags.circusOf = t.playerId;
  t.flags.circusNoStar = t.year;
  expect(scene(t)).toBe('circus_caesar_dine');
});

it('the crowd cheers a popular man, and in the Republic a bow goes to the consuls', () => {
  const s = man({ year: -60 });
  s.sflags.circusColour = 'none';
  s.sflags.circusOf = s.playerId;
  s.player.popularity = 80;
  expect(scene(s)).toBe('circus_cheer');
  expect(hint(s, 1)).toBe(`Dignitas +${BOW_DIG}`);
  const dig = s.people[s.playerId].dignitas;
  choose(s, 1);
  expect(s.people[s.playerId].dignitas).toBe(dig + BOW_DIG);
});

it('a Christian with a colour hears the bishop; giving up the races ends the colours', () => {
  const s = man({ scenario: 'constantine' });
  s.player.inRome = true;
  rel(s).cults.push('christ');
  s.sflags.circusColour = 'green';
  s.sflags.circusOf = s.playerId;
  s.flags.circusNoStar = s.year;
  expect(scene(s)).toBe('circus_bishop');
  choose(s, 0);
  expect(colourOf(s)).toBe('none');
  expect(scene(s, 600)).toBeUndefined();
});

it('an heir chooses his own colour', () => {
  const s = man({ year: -60 });
  s.sflags.circusColour = 'white';
  s.sflags.circusOf = 'someone-else';
  expect(colourOf(s)).toBeUndefined();
});

it('a player who reigns is not asked about his colour by Caesar, bowed to as Caesar, or chanted at as a subject', () => {
  const seen = new Set<string>();
  for (const seed of [348, 349, 350, 351]) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario: 'trajan' });
    s.princepsId = s.playerId;
    s.player.popularity = 95;
    s.sflags.circusColour = 'green'; s.sflags.circusOf = s.playerId;
    for (let i = 0; i < 600; i++) {
      s.pending = [];
      circusMonthly(s);
      for (const pe of s.pending) seen.add(pe.eventId);
      s.month = (s.month + 1) % 12; if (s.month === 0) s.year++;
    }
  }
  expect(seen.size).toBeGreaterThan(0); // the Circus still comes to him (a driver of his colour)
  for (const id of ['circus_cheer', 'circus_hiss', 'circus_caesar_dine', 'circus_caesar_ask']) expect(seen.has(id), id).toBe(false);
});
