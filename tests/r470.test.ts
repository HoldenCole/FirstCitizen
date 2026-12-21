// R470: one record of where Caesar is (the dinner table, the embassies and the World tab agree), Caesar's council on
// the road, companions on the life map, the border neighbour across the sea, the failing king's heir in a friend's letter.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import type { GameState, Person } from '../src/engine/types';
import { CAESAR_YEARS, ITINERA, awayInYear, caesarAwayAt } from '../src/data/itinera';
import { caesarInRome } from '../src/engine/convivaCaesar';
import { caesarAbroad, foreignMonthly } from '../src/engine/foreign';
import { lifeOf, lifeSummary } from '../src/engine/iterVitae';
import { player } from '../src/engine/util';

const game = (scenario: string, seed = 7): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario } as never);
  s.foreignWars = [];
  s.pending = [];
  s.world.wars = [];
  return s;
};
const setHist = (s: GameState, hist: string): Person => {
  s.era = 'principate';
  const pr = s.people[s.princepsId!];
  pr.hist = hist; pr.alive = true;
  return pr;
};

describe('R470: where Caesar is, read from one record', () => {
  it('a dated journey decides the months of any year it touches; the year list the rest', () => {
    // Trajan in Rome until October 113, at Athens after (data/itinera.ts it_traianus)
    expect(caesarAwayAt(113, 3, 'trajan_f')).toBeUndefined();
    expect(caesarAwayAt(113, 10, 'trajan_f')).toBe('at Athens');
    // the Dacian wars are dated journeys too (R479: data/itinera.ts it_dacicus2, from 4 June 105)
    expect(caesarAwayAt(105, 6, 'trajan_f')).toBe('on the road to the Danube');
    expect(caesarAwayAt(105, 3, 'trajan_f')).toBeUndefined();
    expect(caesarAwayAt(108, 6, 'trajan_f')).toBeUndefined();
    // Domitian's wars (Suetonius, Domitian 6): the Chatti, the Dacians twice, the Sarmatians
    for (const y of [83, 85, 86, 89, 92]) expect(caesarAwayAt(y, 5, 'domitian'), String(y)).toMatch(/camp/);
    for (const y of [84, 87, 90, 93]) expect(caesarAwayAt(y, 5, 'domitian'), String(y)).toBeUndefined();
    // Caracalla died on the road to Carrhae in April 217
    expect(awayInYear(217, 'caracalla')).toBe('at Edessa');
    expect(awayInYear(212, 'caracalla')).toBeUndefined();
    // every row is a span forward in time, and no Caesar is listed twice for one year
    for (const [h, rows] of Object.entries(CAESAR_YEARS)) {
      for (const [a, b] of rows) expect(a <= b, h).toBe(true);
      for (let i = 1; i < rows.length; i++) expect(rows[i][0] > rows[i - 1][1], h).toBe(true);
    }
    expect(caesarAwayAt(130, 5, undefined)).toBeUndefined();
  });

  it('Caesar does not dine in Rome while the record has him abroad', () => {
    const s = game('trajan', 3);
    const pr = setHist(s, 'hadrian');
    s.month = 5;
    s.year = 124; expect(caesarInRome(s, pr)).toBe(false); // the first journey, at Athens
    s.year = 127; expect(caesarInRome(s, pr)).toBe(true);
    s.year = 130; expect(caesarInRome(s, pr)).toBe(false); // in Egypt
    setHist(s, 'domitian');
    s.year = 86; expect(caesarInRome(s, pr)).toBe(false);
    s.year = 88; expect(caesarInRome(s, pr)).toBe(true);
    setHist(s, 'trajan_f');
    s.year = 105; expect(caesarInRome(s, pr)).toBe(false);
    s.year = 110; expect(caesarInRome(s, pr)).toBe(true);
    // the December line of the year's embassies reads the same list
    setHist(s, 'domitian');
    expect(caesarAbroad(s, 86)).toBe('in his camp in Moesia');
    expect(caesarAbroad(s, 88)).toBeUndefined();
  });
});

describe("R470: Caesar's council sits where Caesar is", () => {
  /** A senator riding with Hadrian on his second journey, in Judaea in May AD 130, with a Bosporan embassy due. */
  const onTheRoad = (seed: number): GameState => {
    const s = game('trajan', seed);
    setHist(s, 'hadrian');
    const pc = player(s);
    pc.senator = true; pc.exiled = false; pc.birthYear = 85;
    s.player.inRome = false; s.player.command = undefined; s.player.soldier = undefined; s.player.post = undefined; s.player.staffPost = undefined;
    s.year = 130; s.month = 4;
    s.sflags.cmIter = 'it_hadrianus2'; s.sflags.cmWho = s.playerId;
    s.flags.foreignYear = 130;
    delete s.flags.fenvYear; delete s.flags.consiliumYear; delete s.sflags.fenvHeard; delete s.flags.fenvHeardYear;
    s.sflags.fenvWait = 'bosporus|0'; s.flags.fenvWaitAt = 130 * 12 + 4;
    return s;
  };

  it('calls a companion on the road to hear envoys, and the scene says where', () => {
    const s = onTheRoad(5);
    foreignMonthly(s);
    const pe = s.pending.find((p) => p.eventId === 'foreign_consilium');
    expect(pe, 'council on the road').toBeTruthy();
    expect(pe!.ctx.where).toBe('at Jerusalem');
    const ev = EVENTS.foreign_consilium;
    expect(ev.valid!(s, pe!.ctx)).toBe(true);
    const text = ev.text(s, pe!.ctx);
    expect(text).toMatch(/at Jerusalem|At Jerusalem/);
    expect(text).not.toMatch(/palace|long hall/);
    // home again before the scene: it lapses rather than set a road scene in Rome
    delete s.sflags.cmIter;
    expect(ev.valid!(s, pe!.ctx)).toBe(false);
  });

  it('without the road the embassy is told in December, as before', () => {
    const s = onTheRoad(5);
    delete s.sflags.cmIter; delete s.sflags.cmWho;
    foreignMonthly(s);
    expect(s.pending.some((p) => p.eventId === 'foreign_consilium')).toBe(false);
  });
});

describe('R470: a companion of Caesar on the life map', () => {
  it('reads as riding with Caesar, not as an envoy', () => {
    const s = game('trajan', 4);
    const pc = player(s);
    const leg = ITINERA.find((l) => l.id === 'it_traianus')!;
    s.year = 114;
    s.player.journeys = [
      { y: 113, m: 9, place: 'macedonia', what: 'comes', note: 'rode out with Trajan, one of his companions' },
      { y: 114, m: 3, place: 'syria', what: 'comes', note: 'met the Parthian court in Caesar\'s company' },
    ];
    pc.birthYear = 70;
    const life = lifeOf(s);
    const spans = life.places.flatMap((p) => p.spans).filter((x) => x.kind === 'comes');
    expect(spans.map((x) => x.text)).toEqual(['rode out with Trajan, one of his companions', 'met the Parthian court in Caesar\'s company']);
    expect(lifeSummary(s, life)).toMatch(/with Caesar in /);
    expect(lifeSummary(s, life)).not.toMatch(/envoy to/);
    expect(leg.provinces.length).toBeGreaterThan(0);
  });
});

describe('R470: the neighbour across the sea, and a kingdom\'s or a city\'s feud', () => {
  const texts = (s: GameState, ev: string, power: string, prov: string, extra: Record<string, string | number> = {}): string[] => {
    const out = new Set<string>();
    for (let o = 0; o < 16; o++) out.add(EVENTS[ev].text(s, { power, name: 'Himilco', prov, o, ...extra }));
    return [...out];
  };

  it('Carthage comes to Sardinia across the sea: salt, not mud, a harbour market, raiders caught on the shore', () => {
    const s = game('hannibal');
    s.year = -200;
    const raid = texts(s, 'vicinus_raid', 'carthage', 'sardinia');
    expect(raid.join(' ')).not.toContain('mud to the knees');
    expect(raid.join(' ')).toMatch(/salt-stained from the crossing|across the sea from Africa/);
    expect(EVENTS.vicinus_raid.title(s, { power: 'carthage', prov: 'sardinia' })).toBe('Outlaws from Across the Sea');
    const c = { power: 'carthage', name: 'Himilco', prov: 'sardinia', o: 0 };
    const strike = EVENTS.vicinus_raid.options[2];
    expect(strike.labelFn!(s, c)).toBe('Catch the raiders on the shore before they sail.');
    expect(strike.hint!(s, c)).toContain('they get away to their ships');
    expect(strike.hint!(s, c)).not.toContain('Caesar');
    expect(EVENTS.vicinus_market.title(s, { power: 'carthage', prov: 'sardinia' })).toBe('A Market at the Harbour');
    expect(texts(s, 'vicinus_market', 'carthage', 'sardinia').join(' ')).toMatch(/in a harbour|A ship comes across the sea from Africa/);
    // a land border keeps its mud and its ford
    expect(texts(s, 'vicinus_raid', 'germans', 'gallia_cisalpina').join(' ')).toContain('mud to the knees');
    expect(strike.labelFn!(s, { power: 'germans', prov: 'gallia_cisalpina' })).toBe('Cross the border after the raiders.');
  });

  it('the strike on the shore moves what its hint says, and crosses no frontier', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = game('hannibal', seed);
      s.year = -200;
      const c = { power: 'carthage', name: 'Himilco', prov: 'sardinia', o: 0 };
      const out = EVENTS.vicinus_raid.options[2].effect(s, c);
      expect(out).toMatch(/on the beach|standing out to sea/);
      expect(out).not.toMatch(/cross at first light|Caesar/);
    }
  });

  it('a noble of Pontus, not of "the men of Pontus"; a leading man of Carthage', () => {
    const s = game('gracchi');
    s.year = -121;
    const m = texts(s, 'vicinus_market', 'pontus', 'asia');
    expect(m.join(' ')).not.toContain('a noble of the men of Pontus');
    expect(m.some((t) => t.includes('a noble of Pontus'))).toBe(true);
    const k = texts(s, 'vicinus_market', 'carthage', 'sicilia');
    expect(k.some((t) => t.includes('a leading man of Carthage'))).toBe(true);
  });

  it('the feud and the word to the boy\'s father read as the court is', () => {
    const s = game('gracchi');
    s.year = -121;
    const ask = (power: string, prov: string) => texts(s, 'vicinus_ask', power, prov, { ask: 'quarrel' }).join(' ');
    expect(ask('pontus', 'asia')).toMatch(/A lord in the hills has defied/);
    expect(ask('germans', 'gallia_cisalpina')).toMatch(/His lord's house is at feud/);
    expect(ask('carthage', 'sicilia')).toMatch(/A neighbouring town is at odds with Carthage/);
    const home = EVENTS.vicinus_boy_home.options[1];
    expect(home.labelFn!(s, { power: 'pontus', prov: 'asia' })).toBe('Ask his father to keep the border lords of his country on their own side of the border.');
    expect(home.labelFn!(s, { power: 'germans', prov: 'gallia_cisalpina' })).toBe('Ask his father to keep his young men on their own side of the border.');
    expect(home.labelFn!(s, { power: 'goths', prov: 'asia' })).toBe('Ask his father to keep his young men from crossing the sea to raid.');
    expect(home.labelFn!(s, { power: 'carthage', prov: 'sicilia' })).toBe('Ask his father to keep his city\'s outlaws and hired men at home.');
  });
});

describe('R470: a season abroad on the map of a life', () => {
  it('marks the place he went to see, and the court of a guest-friend at its king\'s seat', async () => {
    const { performAction } = await import('../src/engine/actions');
    const s = game('social', 7);
    s.month = 4;
    const pc = player(s);
    pc.birthYear = s.year - 30; pc.exiled = false; pc.alive = true; pc.currentOffice = undefined;
    s.player.inRome = true; s.player.money = 50_000; s.player.actionsLeft = 5;
    s.player.command = undefined; s.player.candidacy = undefined; s.player.trial = undefined;
    s.player.post = undefined; s.player.staffPost = undefined; s.player.soldier = undefined;
    s.electedNext = {};
    performAction(s, 'abroad_season', 'athens');
    const j = (s.player.journeys ?? []).find((x) => x.what === 'season');
    expect(j?.place).toBe('Athens');
    const spans = lifeOf(s).places.flatMap((p) => p.spans).filter((x) => x.kind === 'visited');
    expect(spans.map((x) => x.text)).toEqual(['spent a season at Athens and Eleusis']);
    expect(lifeSummary(s)).toMatch(/a season at Athens/);
    // the save repair leaves a man away on his season
    expect(s.player.inRome).toBe(false);
  });
});
