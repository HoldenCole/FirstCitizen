// A boy who begins nine years before Hannibal's war (R879): 227 BC, its people and its news, the eight days that history
// dates, and the war that finds him sixteen.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/game';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ANTE_BELLUM } from '../src/data/anteBellum';
import { begunIn, boyhoodOf, scenarioOf } from '../src/data/scenarios';
import { FASTI } from '../src/data/fasti';
import { figureOf } from '../src/data/contemporaries';
import { didAsBoy, isWard } from '../src/engine/childState';
import { age, player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

type Opts = Parameters<typeof createNewGame>[0];
const boy = (o: Partial<Opts> = {}): GameState => createNewGame({ praenomen: 'Lucius', nomen: 'Aurelius', cognomen: 'Cotta', background: 'nobilis', scenario: 'hannibal', seed: 3, startAge: 7, boyhood: true, ...o } as Opts);
interface Seen { id: string; year: number; month: number; age: number }
/** Plays a life; `choose` picks an answer for an event, otherwise the first that is open. */
function live(s: GameState, months: number, choose: (s: GameState, id: string) => number | undefined = () => undefined): Seen[] {
  const seen: Seen[] = [];
  for (let m = 0; m < months && !s.gameOver; m++) {
    for (let g = 0; s.pending.length && g < 30; g++) {
      const pe = s.pending[0], d = EVENTS[pe.eventId];
      if (!d || (d.valid && !d.valid(s, pe.ctx))) { s.pending.shift(); continue; }
      seen.push({ id: pe.eventId, year: s.year, month: s.month, age: age(s, player(s)) });
      const open = d.options.findIndex((o) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx));
      resolveEvent(s, choose(s, pe.eventId) ?? Math.max(0, open));
      if (s.pending[0] === pe) s.pending.shift();
    }
    endMonth(s);
  }
  return seen;
}

describe('the start in 227 BC', () => {
  it('is for a boy of the Hannibal start, and leaves everybody else in 218 BC', () => {
    expect(boy().year).toBe(-227);
    expect(begunIn(boy())).toBe(-227);
    expect(boyhoodOf(scenarioOf('hannibal')).year).toBe(-227);
    expect(boy({ boyhood: undefined }).year).toBe(-218);
    expect(boy({ startAge: 16 }).year).toBe(-218);
    expect(boy({ scenario: 'gracchi' }).year).toBe(boy({ scenario: 'gracchi', boyhood: undefined }).year);
  });
  it('has nobody in it who has held an office he has still to win, and no war', () => {
    for (const seed of [1, 2, 3]) {
      const s = boy({ seed });
      expect(s.world.wars.some((w) => /Hannibal/.test(w.name))).toBe(false);
      for (const p of Object.values(s.people)) for (const o of p.offices) if (figureOf(p)) expect(o.year, `${p.nomen} ${p.cognomen} ${o.office}`).toBeLessThanOrEqual(s.year);
    }
  });
  it('gives the 218 BC start no consuls from before it', () => {
    const s = boy({ boyhood: undefined });
    live(s, 3);
    expect(s.log.some((l) => l.year < -218 || /Saguntum has fallen/.test(l.text))).toBe(false);
    for (let y = -227; y <= -219; y++) expect(FASTI[y], String(y)).toHaveLength(2);
  });
});

describe('the nine years', () => {
  const kinds: [string, Partial<Opts>][] = [
    ['a noble house', {}], ['a tenement', { background: 'plebs', seed: 5 }],
    ['an orphan in the street', { background: 'plebs', seed: 8, origin: { alone: 'fever', took: 'street' } } as Partial<Opts>],
    ['an orphan in a great house', { background: 'patrician', seed: 9, origin: { alone: 'sea', took: 'house' } } as Partial<Opts>],
  ];
  for (const [name, o] of kinds) it(`show ${name} each dated day once, in its own months, and then the war at sixteen`, () => {
    const s = boy(o), seen = live(s, 111);
    for (const d of ANTE_BELLUM) {
      const at = seen.filter((x) => x.id === `pue_${d.id}`);
      expect(at.length, d.id).toBe(1);
      expect(at[0].year, d.id).toBe(d.on.year);
      expect(at[0].month >= d.on.from && at[0].month <= d.on.to + 1, d.id).toBe(true);
    }
    const war = seen.filter((x) => x.id === 'hw_begins');
    expect(war.map((x) => [x.year, x.age])).toEqual([[-218, 16]]);
    expect(isWard(s)).toBe(false);
    const said = s.log.map((l) => `${l.year} ${l.text}`).join('\n');
    expect(said).toMatch(/-226 .*river Ebro/); expect(said).toMatch(/-225 At Telamon/); expect(said).toMatch(/-222 At Clastidium/);
    expect(said.match(/has been murdered in his own house/g)).toHaveLength(1);
    expect(said.match(/Hannibal now leads/)).toBeNull(); // the news of the murder says it
    expect(said).toMatch(/-218 WAR: Hannibal has taken Saguntum/);
    expect(said).not.toMatch(/undefined|NaN|\{\w+\}/);
  }, 60_000);
  it('seat the men of the war by the time it comes', () => {
    const s = boy(); live(s, 108);
    const named = Object.values(s.people).filter((p) => p.alive).map((p) => `${p.praenomen} ${p.nomen} ${p.cognomen}`);
    expect(named).toContain('Publius Cornelius Scipio'); expect(named).toContain('Marcus Porcius Cato');
  }, 30_000);
  it('are remembered on the day it begins', () => {
    const pick = (label: string) => EVENTS.hw_begins.options.findIndex((o) => o.label === label);
    const clerk = pick('Go back to the clerk who told you to wait.'), man = pick('Find the old man from Saguntum, and ask him again.');
    const s = boy(); s.year = -218; s.sflags.pue_did = 'ab_gauls:name:20|ab_saguntum:asked:90'; delete s.sflags.ward;
    const c = { hw: 'hannibal' }, open = (i: number): boolean => !EVENTS.hw_begins.options[i].hidden?.(s, c) && !EVENTS.hw_begins.options[i].blocked?.(s, c);
    expect(didAsBoy(s, 'ab_gauls')).toBe('name'); expect(open(clerk)).toBe(true); expect(open(man)).toBe(true);
    const before = player(s).stats.martial;
    expect(String(EVENTS.hw_begins.options[man].effect(s, c))).toMatch(/Martial/i); expect(player(s).stats.martial).toBeGreaterThan(before);
    s.sflags.pue_did = 'ab_gauls:whistle:20|ab_saguntum:bread:90';
    expect(open(clerk)).toBe(false); expect(open(man)).toBe(false);
  });
});
