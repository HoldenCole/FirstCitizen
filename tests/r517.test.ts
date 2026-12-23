// Round 517: his name abroad. The last screen tells what the world outside Rome made of the life: where it took him,
// the courts that honoured and hated him at his death, the people his house knew abroad, the men under his roof, and the
// funerals the world mourned (R516). And two slips found on the way: a Spanish chief's son of 63 BC is not called
// Indibilis, who died in 205 BC, and a friend who lives in "the northern mountains" is in them, not at them.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { EVENTS } from '../src/engine/events';
import { abroadSuccession } from '../src/engine/abroadState';
import { LUCTUS, LUCTUS_MEMO, luctusGentiumMonthly } from '../src/engine/luctusGentium';
import { foreignOf } from '../src/engine/foreignState';
import { FAMA, abroadLegacy } from '../src/engine/famaExterna';
import { poolNow } from '../src/engine/hostage';
import { NAME_POOLS, NAME_SPAN, NAME_YEARS } from '../src/data/hostages';
const NAME_POOLS_IBERIAN = (): readonly string[] => NAME_POOLS.iberian;
import { atSeat } from '../src/data/powers';
import { shortName } from '../src/engine/util';
import { civisKey, civisName, describeExterus, knowExterus, noteExterus } from '../src/engine/exteri';
import { mergeSpans, spanYears, type LifeSpan } from '../src/engine/iterVitae';

const game = (sc: string, seed = 5) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc } as never);
/** A house with no ties abroad at all, so each line can be set up by itself. */
function bare(sc = 'catiline'): GameState {
  const s = game(sc);
  s.world.wars = [];
  for (const f of Object.values(s.foreign ?? {})) { f.you = 0; delete f.friend; }
  s.exteri = {};
  s.player.journeys = [];
  return s;
}

describe('R517: his name abroad', () => {
  it('names the courts that honoured him and those that hated him, the warmest and coldest first', () => {
    const s = bare();
    foreignOf(s, 'parthia').you = 62; foreignOf(s, 'armenia').you = 48; foreignOf(s, 'pontus').you = 39;
    foreignOf(s, 'numidia').you = -55;
    const lines = abroadLegacy(s);
    expect(lines).toContain('Held in honour at his death by the Parthians (regard 62) and the Armenians (regard 48).');
    expect(lines.some((l) => /Pontic|Pontus/.test(l) && /honour/.test(l))).toBe(false);
    expect(lines).toContain('Hated by the Numidians (regard −55).');
  });
  it('a court that is gone or no longer stands is not named', () => {
    const s = bare();
    const f = foreignOf(s, 'parthia'); f.you = 80; f.gone = true;
    expect(abroadLegacy(s).join(' ')).not.toMatch(/Parthians/);
  });
  it('remembers the funerals the world mourned, the newest last, and no more than it keeps', () => {
    const s = bare();
    s.foreign!.parthia.you = 70;
    const deadId = s.playerId;
    abroadSuccession(s, { id: deadId, rank: 4 });
    s.pending = [];
    for (let i = 0; i < LUCTUS.from; i++) { s.stats.monthsPlayed++; luctusGentiumMonthly(s); }
    const pe = s.pending.find((p) => p.eventId === 'luctus_gentium')!;
    EVENTS.luctus_gentium.options[1].effect(s, pe.ctx);
    expect(s.sflags.luctusMemo).toBe(`${deadId}~${s.year}~parthia`);
    expect(abroadLegacy(s)).toContain(`The world mourned his house: the Parthians mourned ${shortName(s.people[deadId])} (63 BC).`);
    s.sflags.luctusMemo = [1, 2, 3, 4, 5].map(() => `${deadId}~-60~parthia`).join('|');
    expect(abroadLegacy(s).find((l) => l.startsWith('The world mourned'))!.split(';')).toHaveLength(FAMA.mourned);
    expect(LUCTUS_MEMO).toBeGreaterThanOrEqual(FAMA.mourned);
  });
  it('two courts mourning one man are joined with "and", in the house history too', () => {
    const s = bare();
    s.foreign!.parthia.you = 70; s.foreign!.armenia.you = 60;
    abroadSuccession(s, { id: s.playerId, rank: 4 });
    s.pending = [];
    for (let i = 0; i < LUCTUS.from; i++) { s.stats.monthsPlayed++; luctusGentiumMonthly(s); }
    const pe = s.pending.find((p) => p.eventId === 'luctus_gentium')!;
    EVENTS.luctus_gentium.options[0].effect(s, pe.ctx);
    expect(s.player.houseHistory.at(-1)).toMatch(/: the Parthians and the Armenians mourned /);
  });
  it('the last screen shows it under "His name abroad"', () => {
    const src = readFileSync('src/ui/houseEnd.tsx', 'utf8'); // the last page has its own file since R588
    expect(src).toContain("import { abroadLegacy } from '../engine/famaExterna';");
    expect(src).toMatch(/<h3>His name abroad<\/h3>/);
  });
  it('a house that never met the world has no lines', () => {
    const s = bare();
    expect(abroadLegacy(s).filter((l) => !l.startsWith('His life took him'))).toEqual([]);
  });
});

describe('R517: names from their own century, and "in" the hills', () => {
  it('a Spanish hostage of 63 BC is not named for a chief of 205 BC; one of 210 BC may be', () => {
    const late = { ...game('catiline'), year: -63 } as GameState;
    expect(poolNow(late, 'iberian')).not.toContain('Indibilis');
    expect(poolNow(late, 'iberian')).not.toContain('Mandonius');
    expect(poolNow(late, 'iberian')).toContain('Sosimilus');
    const early = { ...game('hannibal'), year: -210 } as GameState;
    expect(poolNow(early, 'iberian')).toContain('Indibilis');
    expect(poolNow(early, 'iberian')).not.toContain('Corocotta');
    expect(NAME_YEARS.Indibilis[1] + NAME_SPAN).toBeLessThan(-63);
  });
  it('a pool with no dated names is drawn whole', () => {
    const s = game('catiline');
    expect(poolNow(s, 'celtic').length).toBeGreaterThan(5);
  });
  it('a friend in the northern mountains is in them', () => {
    expect(atSeat('the northern mountains')).toBe('in the northern mountains');
    expect(atSeat('Mazaca')).toBe('at Mazaca');
    // a friend's town comes from hostTown, which gives a tribal people's seat ("the northern mountains", "the land of the
    // Getae") where it has no town: every letter from a friend puts it through atSeat
    for (const f of ['src/engine/senectus.ts', 'src/engine/deusHospitis.ts', 'src/engine/abroad.ts', 'src/engine/famaExterna.ts', 'src/ui/map.tsx', 'src/engine/nuptiaeRegum.ts', 'src/engine/regisMors.ts']) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/ at \$\{(town|townOf\(s, c\)|town\(s, c\)|f\.town)\}/);
    }
  });
});

describe('R517 review: a hostage boy never takes the name of a man the house knows', () => {
  it('a name the house knows among that people is left out of the draw while another will do', () => {
    const s = game('catiline');
    s.year = -75;
    const all = poolNow(s, 'iberian');
    knowExterus(s, 'iberians', all[0], 'friend', { note: 'swore guest-friendship with you at his court' });
    expect(poolNow(s, 'iberian', 'iberians')).not.toContain(all[0]);
    expect(poolNow(s, 'iberian', 'iberians').length).toBe(all.length - 1);
    // every name known: the draw falls back on the whole pool rather than on none
    for (const nm of NAME_POOLS_IBERIAN()) knowExterus(s, 'iberians', nm, 'met', { note: 'met at a market' });
    expect(poolNow(s, 'iberian', 'iberians').length).toBeGreaterThan(0);
  });
});

describe('R517: a friend made a Roman keeps his Roman name in his record', () => {
  it('describeExterus names him as a citizen once the note that told it has gone by', () => {
    const s = game('gracchi');
    s.exteri = {};
    const x = knowExterus(s, 'numidia', 'Gauda', 'friend', { note: 'a friend of your house' });
    expect(describeExterus(s, x)).not.toMatch(/Roman citizen/);
    s.sflags[civisKey(x)] = 'Marcus Vibius Gauda';
    noteExterus(s, x, 'became a Roman citizen at your house\'s request: Marcus Vibius Gauda', { regard: false });
    const d1 = describeExterus(s, x);
    expect(d1.match(/Roman citizen/g)).toHaveLength(1);
    noteExterus(s, x, 'sent a gift of Numidian marble', { regard: false });
    expect(describeExterus(s, x)).toMatch(/^Gauda, [^;]*, a Roman citizen as Marcus Vibius Gauda, known to your house since/);
    s.sflags[civisKey(x)] = 'lost';
    expect(civisName(s, x)).toBeUndefined();
    expect(describeExterus(s, x)).not.toMatch(/a Roman citizen as/);
  });
});

describe('R517: the life summary merges years that touch', () => {
  const sp = (from: number, to?: number, now?: true): LifeSpan => ({ kind: 'served', from, ...(to !== undefined ? { to } : {}), ...(now ? { now } : {}), text: '' });
  it('"211–208 BC", not "211–210 BC, 209 BC, 208 BC"; a gap stays a gap', () => {
    expect(mergeSpans([sp(-214, -213), sp(-211, -210), sp(-209), sp(-208)]).map(spanYears)).toEqual(['214–213 BC', '211–208 BC']);
  });
  it('1 BC and AD 1 touch (there is no year 0); a span still running stands alone', () => {
    expect(mergeSpans([sp(-2, -1), sp(1, 3)]).map(spanYears)).toEqual(['2 BC–AD 3']);
    expect(mergeSpans([sp(10, 12), sp(13, 13, true)]).map(spanYears)).toEqual(['AD 10–12', 'AD 13']);
  });
});
