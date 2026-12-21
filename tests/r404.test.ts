// Round 404 (consultant review 30): one world, one clock. Each test would have caught one defect.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { botMonth } from '../src/sim/bots';
import type { GameState } from '../src/engine/types';
import { RIVALRIES } from '../src/data/rivalries';
import { FOREIGN_NEWS, reignsNow } from '../src/data/foreignNews';
import { HIST_BY_ID } from '../src/data/histwars';
import { PROVINCES } from '../src/data/world';
import { foreignWarsMonthly, poss, resting, restKey, REST_YEARS } from '../src/engine/foreignWars';
import { shortName, yearsBetween } from '../src/engine/util';
import { contemporariesMonthly } from '../src/engine/contemporaries';

const game = (scenario: string, seed = 7): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario });
const RIV = Object.fromEntries(RIVALRIES.map((r) => [r.id, r]));
/** run one January of the foreign wars (again, if the year has been run) */
const january = (s: GameState, year: number) => { s.year = year; s.month = 0; delete s.flags.fwYear; foreignWarsMonthly(s); };
const pairAtWar = (s: GameState, a: string, b: string) => (s.foreignWars ?? []).some((w) => (w.by === a && w.on === b) || (w.by === b && w.on === a));

function answer(s: GameState, i: number): string {
  const pe = s.pending[0];
  const ev = pe && EVENTS[pe.eventId];
  if (ev && ev.options[i]?.blocked?.(s, pe.ctx)) { const j = ev.options.findIndex((o) => !o.blocked?.(s, pe.ctx)); if (j >= 0) i = j; }
  return resolveEvent(s, i);
}

describe('E1: after a peace the same two powers rest five years', () => {
  // Round 452: the quarrel flares only in the years Josephus gives its wars (data/rivalries.ts windows), so the peace is
  // made in 89 BC, after Obodas' war with Jannaeus, and the quarrel may flare again in 84 BC, Aretas' war at Adida
  it('January 89 BC: a peace between the Nabataeans and the Jews is not followed by their war at once, or for five years', () => {
    let peaces = 0, after = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = game('social', seed);
      s.rules = { ...(s.rules ?? {}), frontiers: 'high' } as GameState['rules'];
      // a war whose window of years is over makes its peace this January, whatever the dice
      s.foreignWars = [{ id: 'nabataea_judaea', by: 'nabataeans', on: 'judaea', started: -93, score: 3 }];
      january(s, -89);
      expect(pairAtWar(s, 'nabataeans', 'judaea'), `seed ${seed}`).toBe(false);
      expect(s.flags[restKey('nabataea_judaea')]).toBe(-89);
      peaces++;
      // the years of rest: no flare of the pair, in either order, however often the January is rolled
      for (let y = -89; yearsBetween(-89, y) < REST_YEARS; y++) {
        s.year = y;
        expect(resting(s, RIV.nabataea_judaea), String(y)).toBe(true);
        for (let k = 0; k < 6; k++) {
          s.foreignWars = [];
          january(s, y);
          expect(pairAtWar(s, 'nabataeans', 'judaea'), `seed ${seed} ${y}`).toBe(false);
        }
      }
      // five years on, the quarrel may flare again
      s.year = -84;
      expect(resting(s, RIV.nabataea_judaea)).toBe(false);
      for (let k = 0; k < 30 && !pairAtWar(s, 'nabataeans', 'judaea'); k++) { s.foreignWars = []; january(s, -84); }
      if (pairAtWar(s, 'nabataeans', 'judaea')) after++;
    }
    expect(peaces).toBe(12);
    expect(after).toBeGreaterThan(0);
  });

  it('rests the pair in either order, and a dated steer of history reopens the quarrel in its year', () => {
    const s = game('social');
    s.year = -67;
    s.flags[restKey('nabataea_judaea')] = -67;
    expect(resting(s, { ...RIV.nabataea_judaea, a: 'judaea', b: 'nabataeans' })).toBe(true);
    s.year = -66;
    expect(resting(s, RIV.nabataea_judaea)).toBe(true);
    // Aretas III besieges Jerusalem in 65 BC (Josephus AJ 14.19–21): the steer reopens it
    s.year = -65;
    expect(RIV.nabataea_judaea.steer?.some((x) => x.from <= -65 && -65 <= x.to)).toBe(true);
    expect(resting(s, RIV.nabataea_judaea)).toBe(false);
    s.year = -64;
    expect(resting(s, RIV.nabataea_judaea)).toBe(true);
    s.year = -62;
    expect(resting(s, RIV.nabataea_judaea)).toBe(false);
  });

  it('a withdrawal Rome orders is a peace too: the invader does not march again next January', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = game('social', seed);
      s.year = -89; s.month = 10;
      s.pending = [];
      s.people[s.playerId].senator = false;
      s.foreign!.bithynia.attitude = 40;
      s.world.militaryStrength = 100;
      s.foreignWars = [{ id: 'pontus_bithynia', by: 'pontus', on: 'bithynia', started: -90, score: 2, plea: 'due' }];
      foreignWarsMonthly(s);
      if ((s.foreignWars ?? []).length) continue; // the Senate sent no one, or was refused
      expect(s.flags[restKey('pontus_bithynia')]).toBe(-89);
      expect(resting(s, RIV.pontus_bithynia)).toBe(true);
      return;
    }
    throw new Error('no seed saw the invader obey');
  });
});

describe('E1: the possessive', () => {
  it('a name ending in s takes the apostrophe alone', () => {
    expect(poss('the Nabataeans')).toBe('the Nabataeans\'');
    expect(poss('Persia')).toBe('Persia\'s');
    expect(poss('Iberia and Albania')).toBe('Iberia and Albania\'s');
  });

  it('the Nabataeans win the war over the lands east of the Jordan in "the Nabataeans\' favour"', () => {
    const s = game('social', 3);
    s.flags.fc_nabataeans = -80; // Rome knows the Nabataeans here: an unmet court's wars are told as a rumour (Round 461)
    s.foreignWars = [{ id: 'nabataea_judaea', by: 'nabataeans', on: 'judaea', started: -83, score: 3 }];
    january(s, -79);
    const line = s.log.find((l) => l.text.includes('the lands east of the Jordan ends'))!;
    expect(line.text).toContain('ends in the Nabataeans\' favour');
    expect(s.log.some((l) => l.text.includes('s\'s favour'))).toBe(false);
  });
});

describe('E2: wars between foreign powers are world news', () => {
  it('every line of such a war is logged as kind world, never war', () => {
    let world = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const s = game('social', seed);
      s.rules = { ...(s.rules ?? {}), frontiers: 'high' } as GameState['rules'];
      s.foreignWars = [{ id: 'nabataea_judaea', by: 'nabataeans', on: 'judaea', started: -83, score: 3 }];
      for (let y = -79; y <= -50; y++) {
        const before = s.log.length;
        s.year = y; s.month = 0;
        foreignWarsMonthly(s);
        const fresh = s.log.slice(before);
        expect(fresh.filter((l) => l.kind === 'war').map((l) => l.text)).toEqual([]);
        world += fresh.filter((l) => l.kind === 'world').length;
      }
    }
    expect(world).toBeGreaterThan(4);
  });
});

describe('E7: Valerian taken by Shapur, and Antioch sacked', () => {
  it('the dated news holds both, with no clash of dates', () => {
    const val = FOREIGN_NEWS.find((n) => n.id === 'valerian_taken')!;
    expect(val).toBeTruthy();
    expect(val.year).toBe(260);
    expect(val.power).toBe('persia');
    expect(val.needs).toBe('valerian');
    expect(val.reigns).toBe('valerian');
    expect(val.text).toMatch(/Valerian/);
    expect(val.text).toMatch(/Edessa/);
    const ant = FOREIGN_NEWS.find((n) => n.id === 'antioch_sacked')!;
    expect([253, 256]).toContain(ant.year);
    expect(ant.text).toMatch(/Antioch/);
    for (const n of [val, ant]) expect(FOREIGN_NEWS.filter((x) => x.year === n.year && x.power === n.power).length, n.id).toBe(1);
  });

  it('is heard only while Valerian himself holds the throne', () => {
    const val = FOREIGN_NEWS.find((n) => n.id === 'valerian_taken')!;
    const s = game('decius');
    const v = Object.values(s.people).find((p) => p.hist === 'valerian')!;
    expect(reignsNow(s, val)).toBe(false);
    s.princepsId = v.id;
    expect(reignsNow(s, val)).toBe(true);
    v.alive = false;
    expect(reignsNow(s, val)).toBe(false);
  });

  it('once the capture has been told, he dies a captive even if the throne had passed him by', () => {
    const s = game('decius', 5);
    const v = Object.values(s.people).find((p) => p.hist === 'valerian')!;
    s.year = 260; s.month = 11;
    s.flags.fn_valerian_taken = 260;
    contemporariesMonthly(s);
    expect(v.alive).toBe(false);
    const line = s.log.find((l) => l.text.startsWith(`${shortName(v)} has died`))!;
    expect(line.text).toMatch(/has died, a captive of the Persians/);
    // without the news, a man the throne passed by dies an ordinary death in his year
    const t = game('decius', 5);
    const w = Object.values(t.people).find((p) => p.hist === 'valerian')!;
    t.year = 260; t.month = 11;
    contemporariesMonthly(t);
    if (!w.alive) expect(t.log.some((l) => l.text.includes('captive of the Persians'))).toBe(false);
  });

  it('in a life where he reigns, the capture comes in June 260 and his death after it, as a captive; never a plain "has died"', () => {
    let reigned = 0;
    for (let seed = 1; seed <= 8 && reigned < 2; seed++) {
      const s = game('decius', seed);
      for (let i = 0; i < 12 * 12 && !s.gameOver && s.year <= 260; i++) botMonth(s, 'careerist');
      const v = Object.values(s.people).find((p) => p.hist === 'valerian')!;
      if (!v.offices.some((o) => o.office === 'princeps') || v.deathYear !== 260) continue;
      reigned++;
      const taken = s.log.find((l) => l.text.includes('the emperor Valerian has been taken prisoner'));
      expect(taken, `seed ${seed}`).toBeTruthy();
      expect([taken!.year, taken!.month]).toEqual([260, 5]);
      const said = `${shortName(v)} has died`;
      const died = s.log.filter((l) => l.text.startsWith(said));
      expect(died.length, `seed ${seed}`).toBe(1);
      expect(died[0].text).toMatch(/has died, a captive of the Persians/);
      // the month after: a captive does not go on holding the throne in Rome
      expect([died[0].year, died[0].month]).toEqual([260, 6]);
      expect(s.log.some((l) => l.text === `${said}.`)).toBe(false);
    }
    expect(reigned).toBeGreaterThan(0);
  }, 120_000);
});

describe('E8: the Jewish War, AD 66–73', () => {
  it('is a war of history in Judaea\'s province, dated within the war\'s years', () => {
    const w = HIST_BY_ID.jewish;
    expect(w).toBeTruthy();
    expect(w.province).toBe(PROVINCES.judaea ? 'judaea' : 'syria');
    expect(w.from).toBeGreaterThanOrEqual(66);
    expect(w.to).toBeGreaterThanOrEqual(68);
    expect(w.chance).toBe(1);
    for (const ch of w.chapters) expect(ch.year! >= 66 && ch.year! <= 73, ch.id).toBe(true);
    expect(w.chapters[w.chapters.length - 1].final).toBe(true);
    expect(w.chapters[w.chapters.length - 1].year).toBe(73);
    // Jerusalem falls in 70 whichever way the chapter goes, as the Flavian beats have always told it
    const jer = w.chapters.find((c) => c.id === 'jerusalem')!;
    expect(jer.year).toBe(70);
    for (const t of [...jer.news, ...(jer.npcNews ?? [])]) expect(t).toMatch(/Jerusalem falls/);
  });

  it('burns at the AD 68 start, so the World tab never reads "at peace" in April 68', () => {
    for (const seed of [1, 2, 3]) {
      const s = game('nero', seed);
      expect(s.world.wars.some((w) => w.hist === 'jewish' && w.province === 'syria'), `seed ${seed}`).toBe(true);
      expect(s.sflags.hw_jewish).toBe('68');
    }
  });

  it('Jerusalem falls once in the Flavian years: told by the war, not twice', () => {
    let lives = 0;
    for (const seed of [2, 3, 4]) {
      const s = game('nero', seed);
      for (let m = 0; m < 12 * 5 && !s.gameOver && s.year <= 72; m++) {
        for (let k = 0; k < 30 && s.pending.length; k++) answer(s, 0);
        endMonth(s);
      }
      if (s.gameOver) continue;
      lives++;
      expect(s.year).toBeGreaterThanOrEqual(72);
      const falls = s.log.filter((l) => l.text.includes('Jerusalem falls'));
      expect(falls.length, `seed ${seed}`).toBe(1);
      expect(falls[0].text).toMatch(/^The Siege of Jerusalem: /);
      expect(falls[0].year).toBeGreaterThanOrEqual(70);
    }
    expect(lives).toBeGreaterThan(0);
  }, 120_000);
});

describe('E9: Jugurtha\'s farewell is told once', () => {
  it('the war\'s intro neither repeats "A city for sale" nor has the Senate hesitate after it ordered him out', () => {
    const intro = HIST_BY_ID.jugurtha.intro;
    expect(intro).not.toMatch(/city for sale/i);
    expect(intro).not.toMatch(/hesitat|heavy purses/);
    expect(intro).toMatch(/declared war/);
  });
});
