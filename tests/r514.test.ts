// Round 514: R500's follow-ups: a day told once (Zenobia, Narseh), the Jerusalem echoes and the man who fights that war,
// and the province's tooltip under the emperors.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { COLLOQUIA, colloquiaMonthly } from '../src/engine/colloquia';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { hierosolymaMonthly } from '../src/engine/hierosolyma';
import { RECORD_BY_ID } from '../src/data/limesRecord';
import { player } from '../src/engine/util';

const game = (sc: string, seed = 3) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc } as never);
const col = (id: string) => COLLOQUIA.find((c) => c.id === id)!;
const news = (id: string) => FOREIGN_NEWS.find((n) => n.id === id)!;

/** A summit's month, its Caesar reigning, the player a senator of 40 at home (as tests/r442.test.ts sets it). */
function at(id: string): GameState {
  const c = col(id);
  const s = game(c.year > 250 ? 'diocletian' : 'nero');
  s.year = c.year; s.month = c.month; s.era = 'principate';
  s.world.wars = [];
  const pr = s.people[s.princepsId!];
  pr.hist = c.caesar[0]; pr.alive = true; pr.opinion = 50;
  const pc = player(s);
  pc.birthYear = c.year - 40; pc.birthMonth = 0; pc.senator = true; pc.exiled = false;
  s.player.command = undefined; s.player.post = undefined; s.player.staffPost = undefined;
  const f = s.foreign?.[c.power];
  if (f) { delete f.ruler; delete f.gone; }
  s.pending = [];
  s.log = [];
  return s;
}

describe('R514: Zenobia taken, told once', () => {
  it('Aurelian\'s court at Emesa tells the city\'s gates opened and the queen taken, and keeps the world\'s line as heard', () => {
    const c = col('colq_emesa');
    expect(c.tells).toBe('palmyra_falls');
    expect(c.away).toMatch(/^Palmyra has opened its gates to the legions\./);
    const s = at('colq_emesa');
    colloquiaMonthly(s);
    expect(s.flags.colq_emesa).toBe(272);
    expect(s.flags.fn_palmyra_falls).toBe(272);
  });

  it('the world\'s line comes in September, after the court in August (the news is told before the summits each month)', () => {
    expect(news('palmyra_falls').month).toBeGreaterThan(col('colq_emesa').month);
    const turn = readFileSync('src/engine/turn.ts', 'utf8');
    expect(turn.indexOf('foreignMonthly(s);')).toBeLessThan(turn.indexOf('colloquiaMonthly(s);'));
  });

  it('Galerius beats Narseh before the peace of Nisibis', () => {
    expect(news('narseh').month).toBeLessThan(col('colq_nisibis').month);
    expect(news('narseh').year).toBe(col('colq_nisibis').year);
  });
});

describe('R514: the Jerusalem echoes and the man who fights the war', () => {
  const rising = (command: boolean): GameState => {
    const s = game('trajan');
    s.year = 132; s.month = 6; s.era = 'principate';
    s.flags.hierAeliaFounded = 130;
    s.log = []; s.pending = [];
    if (command) s.player.command = { province: RECORD_BY_ID.barkokhba132.province, legions: 3, loyalty: 60, untilYear: 134, extorted: 0 };
    else s.player.command = undefined;
    return s;
  };
  it('everyone hears that Judaea has risen', () => {
    const s = rising(false);
    hierosolymaMonthly(s);
    expect(s.log.map((l) => l.text).join(' ')).toMatch(/Judaea has risen/);
  });
  it('the governor of Syria hears it as his own war, in the record\'s words, not again in the echo', () => {
    const s = rising(true);
    hierosolymaMonthly(s);
    expect(s.flags.hierEchoRising).toBe(132);
    expect(s.log.map((l) => l.text).join(' ')).not.toMatch(/Judaea has risen/);
  });
});

describe('R514: the province under the emperors', () => {
  it('the tooltip says where the wars come from, not a roll of 0%', () => {
    const src = readFileSync('src/ui/provinceMap.tsx', 'utf8');
    expect(src).toMatch(/underEmperors\(s\)\n\s+\? \[`Enemies of the province in this age/);
    expect(src).toMatch(/a war comes here only when history records one/);
  });
});
