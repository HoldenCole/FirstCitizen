// Round 510: the living map's leftovers. The Your-life view draws each man the house knew abroad as he was in the
// year its slider shows (engine/iterVitae.ts friendAt, from engine/exteri.ts fateYears): living at his town, greyed
// once dead with the year he died, in one mark beside Rome while he lives under your roof, and not at all once he is
// gone for good; no letter's way goes to the dead or to the men in your house; and a war's hover says whether history
// records it or this game raised it (engine/warRecord.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { GONE_WORDS, deathWords, describeExterus, exterKey, fateWords, fateYears, knowExterus, livesAbroad } from '../src/engine/exteri';
import { friendAt, goneLine, lifeOf, lifeSummary, roofLine } from '../src/engine/iterVitae';
import { WAR_RECORDED, WAR_ROLLED, foreignWarRecorded, romeWarRecorded, warRecordWords } from '../src/engine/warRecord';
import { RIVALRIES } from '../src/data/rivalries';
import { LIMES_RECORD } from '../src/data/limesRecord';
import { deadLine, mapLayout, overlaps, type Box } from '../src/ui/map';
import type { Exterus, GameState, War } from '../src/engine/types';

/** A head of the house born in 80 BC, in 30 BC, at home in Rome, with no one known abroad yet. */
function fresh(year = -30): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 510, scenario: 'catiline' } as never);
  s.year = year; s.month = 5; s.pending = [];
  s.exteri = {};
  for (const f of Object.values(s.foreign ?? {})) delete f.friend;
  s.player.command = undefined; s.player.staffPost = undefined; s.player.inRome = true;
  s.player.journeys = [];
  s.people[s.playerId].birthYear = -80;
  return s;
}
/** Write a line to a man's record in a year of the past, as the scenes do in theirs. */
function inYear(s: GameState, y: number, f: () => Exterus): Exterus {
  const now = s.year;
  s.year = y;
  const x = f();
  s.year = now;
  return x;
}
/** The house's people abroad in 30 BC: Ariarathes, its guest-friend at the Cappadocian court, dead in 35 BC with his
 *  heir's letter not yet come; Gauda, a go-between there, dead in 45 BC; Masgaba, an Armenian, driven from his people
 *  in 40 BC; Tiridates, a Parthian met at court in 55 BC who came to Rome in 50 BC, and Phraates, a Parthian prince
 *  under your roof since 40 BC; Sosus, a Moor whose death came with no line to date it. */
function peopled(): GameState {
  const s = fresh();
  s.foreign!.cappadocia = { ...(s.foreign!.cappadocia ?? {}), friend: 'Ariarathes' } as never;
  inYear(s, -60, () => knowExterus(s, 'cappadocia', 'Ariarathes', 'friend', { note: 'swore guest-friendship with your father' }));
  inYear(s, -35, () => knowExterus(s, 'cappadocia', 'Ariarathes', 'friend', { at: 'dead', note: 'died, 72 years old' }));
  inYear(s, -60, () => knowExterus(s, 'cappadocia', 'Gauda', 'go', { note: 'carried your letters to the king' }));
  inYear(s, -45, () => knowExterus(s, 'cappadocia', 'Gauda', 'go', { at: 'dead', note: 'died in his old age, 70 years old' }));
  inYear(s, -60, () => knowExterus(s, 'armenia', 'Masgaba', 'met', { note: 'met at court' }));
  inYear(s, -40, () => knowExterus(s, 'armenia', 'Masgaba', 'met', { at: 'gone', note: 'was driven from his people when the king fell' }));
  inYear(s, -55, () => knowExterus(s, 'parthia', 'Tiridates', 'met', { note: 'met at court' }));
  inYear(s, -50, () => knowExterus(s, 'parthia', 'Tiridates', 'met', { at: 'house', note: 'came to Rome when his brother took the throne' }));
  inYear(s, -40, () => knowExterus(s, 'parthia', 'Phraates', 'prince', { at: 'house', note: 'came to live in your house' }));
  inYear(s, -60, () => knowExterus(s, 'mauri', 'Sosus', 'go', { note: 'carried your letters' }));
  const sosus = inYear(s, -50, () => knowExterus(s, 'mauri', 'Sosus', 'go', { note: 'wrote of the harvest' }));
  sosus.at = 'dead'; // as a scene might, with no line that tells the year
  return s;
}
const rec = (s: GameState, power: string, name: string): Exterus => s.exteri![exterKey(power, name)];
/** Boxes of the names already written: the courts' names and the provinces' name blocks (as tests/r450.test.ts). */
const names = (L: ReturnType<typeof mapLayout>): Box[] => [...L.capNames.flatMap((n) => (n ? [n.b] : [])), ...L.provLabels.flatMap((l) => (l ? [l.block] : []))];

describe('R510: the dead friend greyed, with the year he died', () => {
  it('his records give the year he died, and he is read living before it', () => {
    const s = peopled();
    const g = rec(s, 'cappadocia', 'Gauda');
    expect(fateYears(s, g).dead).toEqual({ year: -45, from: -45 });
    const f = lifeOf(s).friends.find((x) => x.name === 'Gauda')!;
    expect(f.dead).toEqual({ year: -45, from: -45 });
    expect(friendAt(f, -61)).toBeUndefined(); // before your house knew him
    expect(friendAt(f, -46)).toBe('abroad');
    expect(friendAt(f, -45)).toBe('dead');
    expect(friendAt(f, -30)).toBe('dead');
    // his old age's year, once it is past, where the house kept it; the earlier where both are kept
    g.senex = { dies: -47 };
    expect(fateYears(s, g).dead?.year).toBe(-47);
    g.senex = { dies: -10 }; // a year still to come is no death
    expect(fateYears(s, g).dead?.year).toBe(-45);
  });
  it('a death no line dates is "dead, the year not known", and he is read dead from the year after his last line', () => {
    const s = peopled();
    const f = lifeOf(s).friends.find((x) => x.name === 'Sosus')!;
    expect(f.dead).toEqual({ from: -49 });
    expect(friendAt(f, -50)).toBe('abroad');
    expect(friendAt(f, -49)).toBe('dead');
    expect(deathWords(undefined)).toBe('dead, the year not known');
    expect(deathWords(-6)).toBe('died in 6 BC');
    expect(deathWords(14)).toBe('died in AD 14');
  });
  it('the map greys his mark from the year he died, writes it in the hover, and shows him living when the slider goes back', () => {
    const s = peopled();
    const now = mapLayout(s, 'known', 'life');
    const dead = now.acquaintances.find((a) => a.names.includes('Gauda'))!;
    expect(dead.dead).toBe(true);
    expect(dead.ghost).toBe(false);
    expect(dead.died).toEqual(['died in 45 BC']);
    expect(deadLine(s, dead.who[0], dead.died![0]!)).toMatch(/^Gauda, a go-between, (at|in) .+ among the Cappadocians; died in 45 BC$/);
    const sosus = now.acquaintances.find((a) => a.names.includes('Sosus'))!;
    expect(sosus.died).toEqual(['dead, the year not known']);
    // the guest-friend's gold house, greyed, his heir's letter not yet come
    const host = now.friends.find((x) => x.id === 'cappadocia')!;
    expect(host.dead).toBe('died in 35 BC');
    // 50 BC: all three were living, their marks not greyed
    const then = mapLayout(s, 'known', 'life', undefined, -50);
    const alive = then.acquaintances.find((a) => a.names.includes('Gauda'))!;
    expect(alive.dead).toBe(false);
    expect(alive.died).toBeUndefined();
    expect(then.friends.find((x) => x.id === 'cappadocia')!.dead).toBeUndefined();
    expect(then.acquaintances.some((a) => a.died)).toBe(false);
  });
  it('a town where some of the men your house knew have died keeps one mark: the living first, a grey bust behind', () => {
    const s = peopled();
    inYear(s, -40, () => knowExterus(s, 'cappadocia', 'Metras', 'go', { note: 'came to your door with the king\'s letter' }));
    const L = mapLayout(s, 'known', 'life');
    const marks = L.acquaintances.filter((a) => a.id === 'cappadocia');
    expect(marks).toHaveLength(1);
    const m = marks[0];
    expect(m.names).toEqual(['Metras', 'Gauda']);
    expect(m.died).toEqual([undefined, 'died in 45 BC']);
    expect(m.living).toBe(1);
    expect(m.dead).toBe(false);
    expect(m.ghost).toBe(true);
    // the letter goes to the living one
    const way = mapLayout(s, 'known', 'life', undefined, undefined, '*' + m.key).letter;
    expect(way).toBeDefined();
  });
  it('the World tab writes his death in the same words, and the court card after its guest-friend', () => {
    const s = peopled();
    expect(describeExterus(s, rec(s, 'cappadocia', 'Gauda'))).toContain('; died in 45 BC');
    expect(describeExterus(s, rec(s, 'mauri', 'Sosus'))).toContain('; dead, the year not known');
    expect(describeExterus(s, rec(s, 'armenia', 'Masgaba'))).toContain(`; ${GONE_WORDS}`);
    expect(fateWords(s, 'cappadocia', 'Ariarathes')).toBe('died in 35 BC');
    expect(fateWords(s, 'parthia', 'Tiridates')).toBe('');
  });
  it('a man dead before this head of the house was born is not among the people of his life', () => {
    const s = peopled();
    inYear(s, -95, () => knowExterus(s, 'pontus', 'Dorylaus', 'friend', { note: 'met your grandfather' }));
    inYear(s, -85, () => knowExterus(s, 'pontus', 'Dorylaus', 'friend', { at: 'dead', note: 'died, 60 years old' }));
    expect(lifeOf(s).friends.map((f) => f.name)).not.toContain('Dorylaus');
  });
});

describe('R510: the man who is gone for good', () => {
  it('is drawn at his town until the year he was driven out, then not at all, and his people\'s land says so', () => {
    const s = peopled();
    const f = lifeOf(s).friends.find((x) => x.name === 'Masgaba')!;
    expect(f.gone).toEqual({ from: -40 });
    expect(friendAt(f, -41)).toBe('abroad');
    expect(friendAt(f, -40)).toBeUndefined();
    const now = mapLayout(s, 'known', 'life');
    expect(now.acquaintances.flatMap((a) => a.names)).not.toContain('Masgaba');
    expect(goneLine(now.fates, 'armenia', s.year)).toBe('Masgaba, whom your house knew, is gone, and no one knows where');
    expect(goneLine(now.fates, 'armenia', -41)).toBe('');
    const then = mapLayout(s, 'known', 'life', undefined, -41);
    expect(then.acquaintances.flatMap((a) => a.names)).toContain('Masgaba');
    // two of them: one line
    inYear(s, -60, () => knowExterus(s, 'armenia', 'Artanes', 'go', { note: 'carried your letters' }));
    inYear(s, -38, () => knowExterus(s, 'armenia', 'Artanes', 'go', { at: 'gone', note: 'left the court when the king fell' }));
    expect(goneLine(lifeOf(s).friends, 'armenia', s.year)).toBe('Masgaba and Artanes, whom your house knew, are gone, and no one knows where');
  });
});

describe('R510: the refugee in Rome', () => {
  it('a man under your roof is in Rome from the year he came, at his own town before it', () => {
    const s = peopled();
    const t = lifeOf(s).friends.find((x) => x.name === 'Tiridates')!;
    expect(t.roof).toEqual({ from: -50 });
    expect(friendAt(t, -52)).toBe('abroad');
    expect(friendAt(t, -50)).toBe('roof');
    expect(roofLine(t, s.year)).toBe('Tiridates, of the Parthians: under your roof in Rome since 50 BC');
    const p = lifeOf(s).friends.find((x) => x.name === 'Phraates')!;
    expect(roofLine(p, s.year)).toBe('Phraates, of the Parthians: under your roof in Rome since 40 BC');
    expect(lifeSummary(s)).toContain('; 2 men of peoples abroad live under your roof in Rome.');
  });
  it('the map draws them as one mark beside Rome, named in its hover, in Your life and Your house, clear of every name and mark', () => {
    const s = peopled();
    for (const view of ['life', 'regard'] as const) {
      const L = mapLayout(s, 'known', view);
      const r = L.roof!;
      expect(r, view).toBeDefined();
      expect(r.men.map((m) => m.line)).toEqual(['Tiridates, of the Parthians: under your roof in Rome since 50 BC', 'Phraates, of the Parthians: under your roof in Rome since 40 BC']);
      expect(r.dead).toBe(false);
      expect(Math.hypot(r.x - L.rx, r.y - L.ry), view).toBeLessThan(40);
      // not drawn abroad as well
      expect(L.acquaintances.flatMap((a) => a.names)).not.toContain('Tiridates');
      expect(L.acquaintances.flatMap((a) => a.names)).not.toContain('Phraates');
      for (const n of names(L)) expect(overlaps(r.mark, n), `${view} name`).toBe(false);
      for (const m of L.lifeMarks) expect(overlaps(r.mark, [m.x - 4.5 * m.k, m.y - 4 * m.k, m.x + 4.5 * m.k, m.y + 4 * m.k]), `${view} ${m.key}`).toBe(false);
      for (const f of L.friends) expect(overlaps(r.mark, f.house), view).toBe(false);
      for (const a of L.acquaintances) expect(overlaps(r.mark, a.mark), view).toBe(false);
      // the pin stands on Rome while you are at home, and is drawn over every mark
      expect(overlaps(r.mark, [L.px - 7, L.py - 22, L.px + 7, L.py]), `${view} pin`).toBe(false);
    }
    // the other views leave Rome's corner of the map to its own names
    expect(mapLayout(s, 'known', 'wars').roof).toBeUndefined();
    // 52 BC: Tiridates still at his court, a bust there; Phraates not yet known; no mark in Rome
    const then = mapLayout(s, 'known', 'life', undefined, -52);
    expect(then.roof).toBeUndefined();
    expect(then.acquaintances.flatMap((a) => a.names)).toContain('Tiridates');
  });
  it('one who died under your roof stays in its mark, greyed, with the year he died', () => {
    const s = peopled();
    inYear(s, -36, () => knowExterus(s, 'parthia', 'Phraates', 'prince', { at: 'dead', note: 'died of the Roman fever in your house' }));
    const p = lifeOf(s).friends.find((x) => x.name === 'Phraates')!;
    expect(p.dead).toEqual({ year: -36, from: -36 });
    expect(friendAt(p, -37)).toBe('roof');
    expect(friendAt(p, -36)).toBe('roofDead');
    expect(roofLine(p, s.year)).toBe('Phraates, of the Parthians: lived under your roof in Rome from 40 BC; died in 36 BC');
    const L = mapLayout(s, 'known', 'life');
    expect(L.roof!.men.map((m) => m.dead)).toEqual([false, true]);
    expect(L.roof!.dead).toBe(false);
    // the Your-house view shows only the living under your roof
    expect(mapLayout(s, 'known', 'regard').roof!.men.map((m) => m.name)).toEqual(['Tiridates']);
  });
  it('a guest-friend who lives under your roof has no gold house abroad while he is in Rome', () => {
    const s = peopled();
    s.foreign!.parthia = { ...(s.foreign!.parthia ?? {}), friend: 'Tiridates' } as never;
    expect(mapLayout(s, 'known', 'life').friends.find((f) => f.id === 'parthia')).toBeUndefined();
    expect(mapLayout(s, 'known', 'wars').friends.find((f) => f.id === 'parthia')).toBeUndefined();
    // before he came to Rome, his house stood at his court
    expect(mapLayout(s, 'known', 'life', undefined, -52).friends.find((f) => f.id === 'parthia')).toBeDefined();
  });
});

describe('R510: no letter\'s way to the dead, or to the men in your house', () => {
  it('the map draws none from a greyed mark, and one from the same man\'s mark in a year he lived', () => {
    const s = peopled();
    expect(mapLayout(s, 'known', 'life', undefined, undefined, '&cappadocia').letter).toBeUndefined();
    const dead = mapLayout(s, 'known', 'life').acquaintances.find((a) => a.names.includes('Gauda'))!;
    expect(mapLayout(s, 'known', 'life', undefined, undefined, '*' + dead.key).letter).toBeUndefined();
    expect(mapLayout(s, 'known', 'life', undefined, undefined, '<roof').letter).toBeUndefined();
    expect(mapLayout(s, 'known', 'life', undefined, -50, '&cappadocia').letter).toBeDefined();
    const alive = mapLayout(s, 'known', 'life', undefined, -50).acquaintances.find((a) => a.names.includes('Gauda'))!;
    expect(mapLayout(s, 'known', 'life', undefined, -50, '*' + alive.key).letter).toBeDefined();
  });
  it('the World tab offers no letter time to the dead, the gone, or a man under your roof', () => {
    const s = peopled();
    expect(livesAbroad(s, 'cappadocia', 'Ariarathes')).toBe(false);
    expect(livesAbroad(s, 'cappadocia', 'Gauda')).toBe(false);
    expect(livesAbroad(s, 'armenia', 'Masgaba')).toBe(false);
    expect(livesAbroad(s, 'parthia', 'Tiridates')).toBe(false);
    inYear(s, -40, () => knowExterus(s, 'armenia', 'Orodes', 'go', { note: 'carried your letters' }));
    expect(livesAbroad(s, 'armenia', 'Orodes')).toBe(true);
    expect(livesAbroad(s, 'armenia', 'Nobody')).toBe(true);
  });
});

describe('R510: a war history records, or one of this game', () => {
  it('a war beyond the frontier is history\'s when the window of its quarrel that holds its first year is dated', () => {
    let dated = 0, rolled = 0;
    for (const r of RIVALRIES) for (const w of r.windows) {
      const war = { id: r.id, by: r.a, on: r.b, started: w.from, score: 0 };
      expect(foreignWarRecorded(war), `${r.id} ${w.from}`).toBe(!!w.dated);
      if (w.dated) dated++; else rolled++;
    }
    expect(dated).toBeGreaterThan(10);
    expect(rolled).toBeGreaterThan(10);
    expect(foreignWarRecorded({ id: 'nobody', by: 'parthia', on: 'armenia', started: -50, score: 0 })).toBe(false);
  });
  it('Rome\'s war is history\'s when it is a great war of history, or one of the record of attested wars', () => {
    const s = fresh(-63);
    const base: War = { id: 'w_test', name: 'A war in Asia', province: 'asia', enemyStrength: 50, startedYear: -65, progress: 0, severity: 2 };
    expect(romeWarRecorded(s, base)).toBe(false);
    expect(romeWarRecorded(s, { ...base, hist: 'mithridates' })).toBe(true);
    s.sflags[`lrw_${base.id}`] = LIMES_RECORD[0].id;
    expect(romeWarRecorded(s, base)).toBe(true);
  });
  it('the same words everywhere, and the map\'s swords carry which it is', () => {
    expect(warRecordWords(true)).toBe(WAR_RECORDED);
    expect(warRecordWords(false)).toBe(WAR_ROLLED);
    expect(WAR_RECORDED).toBe('a war history records');
    expect(WAR_ROLLED).toBe('a war of this game, not in the annals');
    const s = fresh(-63);
    // the Nabataeans' war on Judaea of 65 BC is dated (Josephus); Armenia's on Parthia in the same years is the dice's
    s.foreignWars = [{ id: 'nabataea_judaea', by: 'nabataeans', on: 'judaea', started: -65, score: 0 }, { id: 'armenia_parthia', by: 'armenia', on: 'parthia', started: -65, score: 0 }];
    const L = mapLayout(s, 'known', 'wars');
    const arc = (k: string) => L.warArcs.find((a) => a.key === k);
    expect(arc('f:nabataea_judaea')?.recorded).toBe(true);
    expect(arc('f:armenia_parthia')?.recorded).toBe(false);
  });
});
