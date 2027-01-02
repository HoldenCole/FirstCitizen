// R477: your man abroad. A freedman set up with a stake in a trading city abroad (engine/institor.ts): the action and
// its bars, his accounts in peace and in war, letters that carry only what Rome knows, the dated disasters of his
// cities (data/emporia.ts CLADES) in their year and city only, the choices' effects as their hints state them, his
// king's war, his son taking over, his port helping a venture, and whole lives of his letters read for broken text.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ACTIONS, actionBlocked, performAction } from '../src/engine/actions';
import type { GameState, War } from '../src/engine/types';
import { player } from '../src/engine/util';
import { cladesDue, goodYear, institorMonthly, newsItems, queueLetter, yearOdds } from '../src/engine/institor';
import { INST, agentMarks, ik, manIn, pastMen, type Man } from '../src/engine/institorState';
import { CLADES, EMPORIA, EMPORIUM_BY_ID } from '../src/data/emporia';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { knownToRome } from '../src/data/firstContact';
import { routeNote, ventureOdds } from '../src/engine/commerce';
import { botMonth } from '../src/sim/bots';

const SCENARIO_BY_YEAR: [number, string][] = [[-218, 'hannibal'], [-140, 'gracchi'], [-91, 'social'], [-63, 'catiline'], [68, 'nero'], [98, 'trajan'], [250, 'decius']];
const scenarioFor = (year: number): string => { let sc = 'hannibal'; for (const [y, id] of SCENARIO_BY_YEAR) if (y <= year) sc = id; return sc; };

/** A grown head of house with money, in Rome, at the date given, at peace. */
function setup(year: number, month = 3, seed = 1): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: scenarioFor(year) } as never);
  s.pending = [];
  const pc = player(s);
  pc.birthYear = year - 35;
  pc.exiled = false;
  s.year = year; s.month = month;
  s.player.money = 200_000;
  s.player.actionsLeft = 3;
  s.player.command = undefined;
  s.world.wars = [];
  s.foreignWars = [];
  // a game that has run to this date has seen every earlier dated day fall due already (whoever was there)
  for (const d of CLADES) if (d.year * 12 + d.month < year * 12 + month) s.flags[`inst:cl:${d.id}`] = d.year;
  return s;
}
/** Set a man down at a city as the action would, without its bars (for the dated days of cities that are closed by then). */
function place(s: GameState, n: 1 | 2, city: string, monthsAgo = 24): Man {
  const id = (s.flags['inst:serial'] ?? 0) + 1;
  s.flags['inst:serial'] = id;
  const t = s.year * 12 + s.month;
  Object.assign(s.flags, { [ik(n, 'id')]: id, [ik(n, 'since')]: t - monthsAgo, [ik(n, 'house')]: s.year, [ik(n, 'stake')]: EMPORIUM_BY_ID[city].stake, [ik(n, 'born')]: s.year - 35, [ik(n, 'regard')]: 60, [ik(n, 'gen')]: 1, [ik(n, 'letter')]: t, [ik(n, 'earned')]: 0 });
  s.sflags[ik(n, 'city')] = city;
  s.sflags[ik(n, 'name')] = `Marcus Tullius ${n === 1 ? 'Eros' : 'Hermias'}`;
  s.sflags[ik(n, 'pat')] = s.playerId;
  return manIn(s, n)!;
}
const war = (name: string, province: string, extra: Partial<War> = {}): War => ({ id: `w_${name}`, name, province, enemyStrength: 50, startedYear: 0, progress: 0, severity: 2, ...extra });
const ids = (s: GameState): string[] => s.pending.map((p) => p.eventId);
const send = ACTIONS.find((a) => a.id === 'institor_send')!;
const choices = (s: GameState) => send.arg!.options(s);
/** The first sum in denarii a hint states, with its sign. */
const hinted = (t: string): number => { const m = /([−+])([\d,]+) denarii/.exec(t); return m ? (m[1] === '−' ? -1 : 1) * Number(m[2].replace(/,/g, '')) : NaN; };
/** Put a scene of this module first in the queue, for its option to be resolved. */
const first = (s: GameState, id: string) => { const i = s.pending.findIndex((p) => p.eventId === id); expect(i, `${id} queued`).toBeGreaterThanOrEqual(0); s.pending.unshift(...s.pending.splice(i, 1)); return s.pending[0].ctx; };

describe('sending a freedman abroad', () => {
  it('offers the cities of the age, at their stakes, and bars what it should', () => {
    const s = setup(-120);
    const open = choices(s).map((c) => c.value);
    expect(open).toEqual(expect.arrayContaining(['delos', 'rhodes', 'ephesus', 'alexandria', 'cirta', 'gades', 'massilia', 'aquileia']));
    for (const no of ['antioch', 'londinium', 'lugdunum', 'corinth', 'narbo', 'petra', 'berenice', 'palmyra', 'cenabum', 'trapezus']) expect(open).not.toContain(no);
    for (const e of EMPORIA) { expect(e.stake).toBeGreaterThanOrEqual(15_000); expect(e.stake).toBeLessThanOrEqual(40_000); }
    // too poor for the smallest stake
    s.player.money = 10_000;
    expect(actionBlocked(s, send)).toBe('You cannot raise even the smallest stake (15,000 denarii).');
    expect(choices(s).find((c) => c.value === 'delos')!.disabled).toBe('Costs 30,000 denarii.');
    s.player.money = 200_000;
    expect(actionBlocked(s, send)).toBeNull();
    expect(send.odds!(s, 'delos')).toBeGreaterThan(0.5);
    const out = performAction(s, 'institor_send', 'delos');
    expect(out).toMatch(/−30,000 denarii\. Marcus Tullius \w+, a freedman of your house/);
    expect(s.player.money).toBe(170_000);
    const m = manIn(s, 1)!;
    expect(m.city.id).toBe('delos');
    // one man abroad, unless the house is very rich
    expect(actionBlocked(s, send)).toBe(`You already have a man abroad: ${m.name} at Delos. A house worth 1.00M denarii may keep two.`);
    s.player.money = 1_200_000;
    expect(actionBlocked(s, send)).toBeNull();
    expect(choices(s).find((c) => c.value === 'delos')!.disabled).toBe(`${m.short} is there already.`);
    performAction(s, 'institor_send', 'ephesus');
    expect(manIn(s, 2)!.city.id).toBe('ephesus');
    expect(manIn(s, 2)!.short).not.toBe(m.short);
    expect(actionBlocked(s, send)).toBe('You already have two men abroad.');
  });

  it('closes a city whose king is at war with Rome, and the whole trade to an exile', () => {
    const s = setup(-111);
    s.world.wars.push(war('Jugurtha of Numidia', 'africa', { hist: 'jugurtha', chapter: 0 }));
    expect(choices(s).find((c) => c.value === 'cirta')).toBeUndefined(); // Jugurtha's Cirta is closed to Italians
    const t = setup(-125);
    t.world.wars.push(war('Numidian raiders', 'africa'));
    expect(choices(t).find((c) => c.value === 'cirta')!.disabled).toBe('The Numidians are at war with Rome.');
    player(t).exiled = true;
    expect(actionBlocked(t, send)).toBe('You are in exile.');
  });

  it('opens Cenabum only while Caesar\'s war in Gaul burns, and Londinium only after the conquest', () => {
    const s = setup(-55);
    expect(choices(s).find((c) => c.value === 'cenabum')).toBeUndefined();
    s.world.wars.push(war('the Gallic tribes', 'gallia_transalpina', { hist: 'gaul', chapter: 2 }));
    expect(choices(s).find((c) => c.value === 'cenabum')).toBeDefined();
    expect(choices(setup(45)).find((c) => c.value === 'londinium')).toBeUndefined();
    expect(choices(setup(50)).find((c) => c.value === 'londinium')).toBeDefined();
  });
});

describe('his accounts', () => {
  it('bring more in peace than when a war touches his trade, each October', () => {
    const s = setup(-120, 9);
    const m = place(s, 1, 'ephesus', 24);
    const peace = goodYear(s, m), calm = yearOdds(s, m);
    expect(peace).toBe(Math.round(30_000 * 0.16));
    s.world.wars.push(war('Aristonicus’ rebels', 'asia'));
    expect(goodYear(s, m)).toBe(Math.round(30_000 * 0.16 * INST.warCut));
    expect(yearOdds(s, m)).toBeCloseTo(calm - 0.2, 5);
    // raiders at sea cut it too, and the picker says why
    const t = setup(-120, 9);
    const n = place(t, 1, 'delos', 24);
    const before = goodYear(t, n);
    t.world.wars.push(war('Cilician pirates', 'cilicia'));
    expect(goodYear(t, n)).toBe(Math.round(before * INST.pirateCut));
    expect(choices(t).find((c) => c.value === 'rhodes')!.detail).toMatch(/less now: the Cilician pirates out at sea/);
    // the October accounts are paid, and his total kept
    const u = setup(-120, 9);
    place(u, 1, 'ephesus', 24);
    u.flags[ik(1, 'shown')] = 1; // not his first: those are a scene (R893)
    const money = u.player.money;
    institorMonthly(u);
    expect(u.player.money).toBeGreaterThan(money);
    expect(u.flags[ik(1, 'earned')]).toBe(u.player.money - money);
    expect(u.log.some((l) => /sends the year's accounts from Ephesus|A bad year at Ephesus/.test(l.text))).toBe(true);
    // nothing in another month, and nothing before his first six months
    const v = setup(-120, 5);
    place(v, 1, 'ephesus', 24);
    const m2 = v.player.money;
    institorMonthly(v);
    expect(v.player.money).toBe(m2);
    const w = setup(-120, 9);
    place(w, 1, 'ephesus', 3);
    const m3 = w.player.money;
    institorMonthly(w);
    expect(w.player.money).toBe(m3);
  });
});

describe('his letters', () => {
  it('carry a dated line only once Rome has heard it and knows its people', () => {
    const line = FOREIGN_NEWS.find((n) => n.power === 'persia' && n.year < 300)!;
    // AD 225: the Persians stand, but Rome has not dealt with them yet
    const s = setup(225);
    const m = place(s, 1, 'antioch');
    s.flags[`fn_${line.id}`] = 225;
    expect(knownToRome(s, 'persia')).toBe(false);
    expect(newsItems(s, m).some((x) => x.k === 'line' && x.v === line.id)).toBe(false);
    // AD 232: Rome knows them, and the line heard this year is news
    const t = setup(232);
    const n = place(t, 1, 'antioch');
    t.flags[`fn_${line.id}`] = 231;
    expect(knownToRome(t, 'persia')).toBe(true);
    expect(newsItems(t, n).some((x) => x.k === 'line' && x.v === line.id)).toBe(true);
    // but not a line Rome has not heard, nor one heard long ago
    delete t.flags[`fn_${line.id}`];
    expect(newsItems(t, n).some((x) => x.k === 'line' && x.v === line.id)).toBe(false);
    t.flags[`fn_${line.id}`] = 225;
    expect(newsItems(t, n).some((x) => x.k === 'line' && x.v === line.id)).toBe(false);
  });

  it('tell of a new king only in a land Rome knows, and every queued letter keeps to that', () => {
    const s = setup(-50);
    const m = place(s, 1, 'petra');
    s.sflags[ik(1, 'king')] = 'Someone Older';
    const king = newsItems(s, m).find((x) => x.k === 'king');
    expect(king?.v).toMatch(/\w/);
    // queue many letters: every line they carry was heard and its people known; the king is told once
    let kings = 0;
    for (let i = 0; i < 60; i++) {
      s.pending = [];
      queueLetter(s, manIn(s, 1)!, 'news');
      const c = s.pending[0].ctx;
      if (c.k === 'king') kings++;
      if (c.k === 'line') { const n = FOREIGN_NEWS.find((x) => x.id === c.v)!; expect(s.flags[`fn_${n.id}`]).toBeDefined(); expect(knownToRome(s, n.power)).toBe(true); }
      const text = EVENTS.inst_letter.text(s, c);
      expect(text).not.toMatch(/undefined|NaN|null|\[object/);
    }
    expect(kings).toBe(1);
  });

  it('come about once a year (R531: twice was too often), never more than two a year', () => {
    const s = setup(-120, 0, 7);
    place(s, 1, 'rhodes', 12);
    let n = 0;
    for (let i = 0; i < 120; i++) {
      s.month = i % 12; s.year = -120 + Math.floor(i / 12);
      institorMonthly(s);
      n += s.pending.filter((p) => p.eventId.startsWith('inst_') && p.eventId !== 'inst_clades').length;
      s.pending = [];
    }
    expect(n).toBeGreaterThanOrEqual(5);
    expect(n).toBeLessThanOrEqual(20);
  });
});

describe('the dated disasters', () => {
  /** The state a disaster needs: its war's chapter fought, or Rome's own news of the day heard. */
  const ready = (s: GameState, id: string) => {
    const d = CLADES.find((x) => x.id === id)!;
    if (d.after) { s.sflags[`hw_${d.after.war}`] = String(d.year); s.sflags[`hwc_${d.after.war}_${d.after.chapter}`] = 'lost'; s.world.wars.push(war(d.after.war, 'asia', { hist: d.after.war, chapter: 1 })); }
    if (d.heard) s.flags[`fn_${d.heard}`] = d.year;
  };
  for (const d of CLADES) {
    it(`${d.id}: ${d.title}, at ${EMPORIUM_BY_ID[d.city].name} in ${d.year < 0 ? `${-d.year} BC` : `AD ${d.year}`} and nowhere else`, () => {
      const before = setup(d.year, Math.max(0, d.month - 1));
      if (d.month > 0) {
        place(before, 1, d.city);
        institorMonthly(before);
        expect(ids(before)).not.toContain('inst_clades');
      }
      const s = setup(d.year, d.month);
      ready(s, d.id);
      place(s, 1, d.city);
      const other = EMPORIA.find((e) => e.id !== d.city && !CLADES.some((c) => c.city === e.id))!;
      place(s, 2, other.id);
      institorMonthly(s);
      if (d.lag) { // the sack of Delos comes a season after the day in Asia
        expect(ids(s)).not.toContain('inst_clades');
        for (let i = 0; i < d.lag; i++) { s.month++; institorMonthly(s); }
      }
      const hits = s.pending.filter((p) => p.eventId === 'inst_clades');
      expect(hits.map((p) => [p.ctx.d, p.ctx.n])).toEqual([[d.id, 1]]);
      expect(s.flags[`inst:cl:${d.id}`]).toBeDefined();
      const text = EVENTS.inst_clades.text(s, hits[0].ctx);
      expect(text).toContain('Marcus Tullius Eros');
      // it falls due once: a man sent there afterwards is not caught by it
      s.pending = [];
      institorMonthly(s);
      expect(ids(s)).not.toContain('inst_clades');
    });
  }

  it('waits for its war\'s chapter, and never comes if the war passes without it', () => {
    const vespers = CLADES.find((d) => d.id === 'ephesus')!;
    const s = setup(-88, 2);
    s.sflags.hw_mithridates = '-88';
    s.world.wars.push(war('Mithridates of Pontus', 'asia', { hist: 'mithridates', chapter: 0 }));
    expect(cladesDue(s, vespers)).toBe('wait');
    s.world.wars = [];
    expect(cladesDue(s, vespers)).toBe('never');
    const t = setup(-88, 2);
    t.sflags.hw_mithridates = 'missed';
    expect(cladesDue(t, vespers)).toBe('never');
    // a governor who warned the Italians in time leaves more of them alive
    const u = setup(-88, 5);
    u.sflags.hw_mithridates = '-88';
    u.sflags.hwc_mithridates_vespers = 'won';
    expect(vespers.base(u)).toBeGreaterThan(0.5);
    u.sflags.hwc_mithridates_vespers = 'lost';
    expect(vespers.base(u)).toBeLessThan(0.2);
  });
});

describe('the choices do what their hints say', () => {
  const letter = (s: GameState, kind: Parameters<typeof queueLetter>[2]) => { s.pending = []; queueLetter(s, manIn(s, 1)!, kind); return s.pending[0].ctx; };

  it('a great chance: the stake sent comes back doubled or is lost', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = setup(-120, 4, seed);
      place(s, 1, 'alexandria');
      const c = letter(s, 'chance');
      const hint = EVENTS.inst_chance.options[0].hint!(s, c);
      const x = -hinted(hint);
      expect(hint).toMatch(new RegExp(`${Math.round(Number(c.p) * 100)}%: he sends back ${(2 * x).toLocaleString('en-US')} denarii`));
      const money = s.player.money;
      resolveEvent(s, 0);
      expect([money - x, money + x]).toContain(s.player.money);
      expect(['won', 'lost']).toContain(s.sflags[ik(1, 'chance')]);
      expect(s.flags[ik(1, 'regard')]).toBe(63);
    }
  });

  it('a wife of the place: the gift, his regard and the son to come; or his regard lost', () => {
    const s = setup(-120);
    place(s, 1, 'cirta');
    const c = letter(s, 'wife');
    expect(EVENTS.inst_wife.text(s, c)).toMatch(/He wants to marry (Arishat|Batbaal)/);
    expect(hinted(EVENTS.inst_wife.options[0].hint!(s, c))).toBe(-1000);
    const money = s.player.money;
    resolveEvent(s, 0);
    expect(s.player.money).toBe(money - 1000);
    expect(s.flags[ik(1, 'regard')]).toBe(70);
    expect(s.sflags[ik(1, 'wife')]).toBe(c.w);
    expect(s.sflags[ik(1, 'son')]).toMatch(/^Marcus Tullius \w+$/);
    const t = setup(-120);
    place(t, 1, 'cirta');
    letter(t, 'wife');
    resolveEvent(t, 1);
    expect(t.flags[ik(1, 'regard')]).toBe(50);
    expect(t.sflags[ik(1, 'nowife')]).toBeDefined();
  });

  it('his freedom in full: his regard, your freedmen, and a smaller share', () => {
    const s = setup(-120);
    const m = place(s, 1, 'gades');
    s.player.household = [{ id: 'sv1', name: 'Tiro', role: 'secretary', skill: 5, loyalty: 50, freed: true, since: -130 } as never];
    const full = goodYear(s, m);
    letter(s, 'free');
    resolveEvent(s, 0);
    expect(s.flags[ik(1, 'regard')]).toBe(75);
    expect(s.player.household![0].loyalty).toBe(53);
    expect(goodYear(s, manIn(s, 1)!)).toBe(Math.round(full * INST.freeShare));
  });

  it('an Italian in prison: paid out, written for, or left', () => {
    const s = setup(-120);
    place(s, 1, 'rhodes');
    const c = letter(s, 'fellow');
    const cost = -hinted(EVENTS.inst_fellow.options[0].hint!(s, c));
    const money = s.player.money, clients = s.player.clients;
    resolveEvent(s, 0);
    expect(s.player.money).toBe(money - cost);
    expect(s.player.clients).toBe(clients + 1);
    expect(s.sflags[ik(1, 'fellow')]).toBe('paid');
    expect(s.sflags[ik(1, 'who')]).toBe(c.who);
    const t = setup(-120);
    place(t, 1, 'rhodes');
    letter(t, 'fellow');
    resolveEvent(t, 2);
    expect(t.flags[ik(1, 'regard')]).toBe(57);
    // his later letters remember it
    t.pending = [];
    const later = letter(t, 'news');
    const opening = EVENTS.inst_letter.text(t, { ...later, o: 8 });
    expect(opening).toMatch(/would not help/);
  });

  it('a disaster: the ransom costs what it says, writing him off costs clients and your freedmen\'s trust', () => {
    for (const seed of [1, 2, 3]) {
      const s = setup(60, 5, seed);
      place(s, 1, 'londinium');
      institorMonthly(s);
      const c = first(s, 'inst_clades');
      const cost = -hinted(EVENTS.inst_clades.options[0].hint!(s, c));
      const money = s.player.money;
      resolveEvent(s, 0);
      expect(s.player.money).toBe(money - cost);
      expect(manIn(s, 1)).toBeUndefined();
      expect(ids(s).some((id) => id === 'inst_home' || id === 'inst_mors')).toBe(true);
      expect(pastMen(s)[0]).toMatchObject({ city: 'londinium', name: 'Marcus Tullius Eros' });
      expect(['home', 'killed']).toContain(pastMen(s)[0].fate);
    }
    const t = setup(60, 5);
    place(t, 1, 'londinium');
    t.player.household = [{ id: 'sv1', name: 'Tiro', role: 'secretary', skill: 5, loyalty: 50, freed: true, since: 40 } as never];
    t.player.clients = 10;
    institorMonthly(t);
    first(t, 'inst_clades');
    resolveEvent(t, 2);
    expect(t.player.clients).toBe(8);
    expect(t.player.household![0].loyalty).toBe(45);
  });

  it('a petition is heard by the Senate in the Republic and by Caesar under the emperors', () => {
    const s = setup(-69, 5);
    place(s, 1, 'delos');
    institorMonthly(s);
    const c = first(s, 'inst_clades');
    expect(EVENTS.inst_clades.options[1].labelFn!(s, c)).toBe('Ask the Senate for redress.');
    expect(EVENTS.inst_clades.options[1].hint!(s, c)).toMatch(/^\d+%: \+15,000 denarii \(half his stake\) made good; else −3 Influence\. He lives: 45%\.$/);
    const t = setup(115, 11);
    place(t, 1, 'antioch');
    institorMonthly(t);
    const d = first(t, 'inst_clades');
    expect(EVENTS.inst_clades.options[1].labelFn!(t, d)).toMatch(/Caesar/);
  });

  it('a Numidian king at war with Rome holds the Italians of Cirta, and the run for it costs the stake', () => {
    const s = setup(-125);
    place(s, 1, 'cirta');
    s.world.wars.push(war('Numidian raiders', 'africa'));
    institorMonthly(s);
    const c = first(s, 'inst_bellum');
    expect(EVENTS.inst_bellum.text(s, c)).toMatch(/Micipsa has ordered every Italian in the city held/);
    resolveEvent(s, 1);
    expect(manIn(s, 1)!.held).toBe(true);
    s.month = INST.accounts;
    const money = s.player.money;
    institorMonthly(s);
    expect(s.player.money).toBe(money); // no accounts while he is held
    s.world.wars = [];
    institorMonthly(s);
    expect(manIn(s, 1)!.held).toBe(false);
    expect(s.log.some((l) => /is let go at Cirta/.test(l.text))).toBe(true);
  });
});

describe('old age and his son', () => {
  it('at his death his son may carry on the business, with the same stake', () => {
    const s = setup(-100, INST.accounts, 3);
    place(s, 1, 'massilia');
    s.flags[ik(1, 'born')] = -190;
    s.sflags[ik(1, 'wife')] = 'Melissa';
    s.sflags[ik(1, 'son')] = 'Marcus Tullius Felix';
    s.flags[ik(1, 'sonBorn')] = -125;
    s.flags[ik(1, 'stake')] = 20_000;
    let found = false;
    for (let i = 0; i < 30 && !found; i++) {
      s.year = -100 + i; s.month = INST.accounts;
      s.pending = [];
      institorMonthly(s);
      found = ids(s).includes('inst_heir');
    }
    expect(found).toBe(true);
    first(s, 'inst_heir');
    expect(EVENTS.inst_heir.options[0].labelFn!(s, s.pending[0].ctx)).toBe('Let Felix carry on.');
    resolveEvent(s, 0);
    const son = manIn(s, 1)!;
    expect(son.name).toBe('Marcus Tullius Felix');
    expect(son.gen).toBe(2);
    expect(son.stake).toBe(20_000);
    expect(son.city.id).toBe('massilia');
    expect(pastMen(s).at(-1)).toMatchObject({ name: 'Marcus Tullius Eros', fate: 'son', city: 'massilia' });
    // the map can mark both: the father gone, the son there now
    const marks = agentMarks(s);
    expect(marks.map((x) => [x.name, x.now])).toEqual([['Marcus Tullius Eros', false], ['Marcus Tullius Felix', true]]);
    expect(marks[1]).toMatchObject({ place: 'Massilia', lon: 5.37, lat: 43.3 });
  });

  it('without a son of age the business is wound up and the stake comes home', () => {
    const s = setup(-100, INST.accounts, 4);
    place(s, 1, 'narbo');
    s.flags[ik(1, 'born')] = -190;
    let done = false;
    for (let i = 0; i < 30 && !done; i++) {
      s.year = -100 + i; s.month = INST.accounts;
      s.pending = [];
      institorMonthly(s);
      done = !manIn(s, 1);
    }
    expect(done).toBe(true);
    expect(ids(s)).toContain('inst_mors');
    expect(s.log.some((l) => /send the stake home: \+12,000 denarii/.test(l.text))).toBe(true);
    expect(pastMen(s)[0].fate).toBe('died');
  });
});

describe('his port and your ventures', () => {
  it('a man long enough at Alexandria raises the odds of Egyptian grain, and the venture says so', () => {
    const s = setup(10);
    const base = ventureOdds(s, 'grain_egypt');
    place(s, 1, 'alexandria', 3);
    expect(ventureOdds(s, 'grain_egypt')).toBeCloseTo(base, 5);
    s.flags[ik(1, 'since')] -= 12;
    expect(ventureOdds(s, 'grain_egypt')).toBeCloseTo(base + INST.edge, 5);
    expect(routeNote(s, 'grain_egypt')).toContain('your freedman Eros at Alexandria: +4%');
    expect(ventureOdds(s, 'oil_spain')).toBeCloseTo(ventureOdds(setup(10), 'oil_spain'), 5);
  });
});

describe('the place and its ruler in his words', () => {
  it('names a reigning queen as a queen, and the prison as hers', () => {
    const s = setup(-40);
    queueLetter(s, place(s, 1, 'alexandria'), 'fellow');
    const c = first(s, 'inst_fellow');
    expect(EVENTS.inst_fellow.text(s, c)).toContain('the queen\'s prison');
    expect(EVENTS.inst_fellow.options[1].labelFn!(s, c)).toBe('Write to Queen Cleopatra VII on his behalf.');
    const k = setup(-60);
    queueLetter(k, place(k, 1, 'alexandria'), 'fellow');
    const d = first(k, 'inst_fellow');
    expect(EVENTS.inst_fellow.text(k, d)).toContain('the king\'s prison');
    expect(EVENTS.inst_fellow.options[1].labelFn!(k, d)).toBe('Write to King Ptolemy XII on his behalf.');
  });

  it('writes of caravans and markets from a town with no harbour', () => {
    const s = setup(100);
    const m = place(s, 1, 'palmyra', 30);
    const kinds = ['news', 'chance', 'wife', 'free', 'fellow', 'gift', 'old'] as const;
    for (let i = 0; i < 42; i++) {
      s.pending = [];
      s.month = i % 12;
      queueLetter(s, m, kinds[i % kinds.length]);
      const p = s.pending[0];
      const ev = EVENTS[p.eventId];
      const all = [ev.title(s, p.ctx), ev.text(s, p.ctx), ...ev.options.map((o) => (o.labelFn ? o.labelFn(s, p.ctx) : o.label))].join(' ');
      expect(all, p.eventId).not.toMatch(/\b(quay|harbour|ships?)\b/i);
    }
  });
});

describe('whole lives of letters', () => {
  /** Bot lives with a man abroad from the start: every scene of this module, its options and results, read for broken
   *  text, the guards of the anachronism test, and repetition. */
  it('read clean, and do not repeat themselves', () => {
    const BROKEN = /\bundefined\b|\bNaN\b|\bnull\b|\bInfinity\b|\[object Object\]/;
    const LOWER = /[.!?]\s+(?!e\.g\.|i\.e\.)[a-z][a-z]+\b/;
    const DOUBLED = /\b(the|a|an|of|to|and|his|her|in|is|was|for|with|on|at|by)\s+\1\b/i;
    const bad: string[] = [];
    const seen = new Map<string, number>();
    const check = (where: string, t: string, year: number) => {
      if (BROKEN.test(t) || LOWER.test(t) || DOUBLED.test(t)) bad.push(`${where}: ${t.slice(0, 160)}`);
      if ((year < -31 && /\bemperors?\b/i.test(t)) || (year < -27 && /\bAugustus\b/.test(t)) || (year < -44 && /\bJuly\b/.test(t)) || (year < 33 && /\bChristians?\b/.test(t))) bad.push(`anachronism ${where}: ${t.slice(0, 120)}`);
    };
    const restore: (() => void)[] = [];
    for (const [id, e] of Object.entries(EVENTS)) {
      if (!id.startsWith('inst_')) continue;
      e.options.forEach((o, i) => {
        const orig = o.effect;
        o.effect = (s, c) => {
          const head = `${e.title(s, c)} | ${e.text(s, c)}`;
          check(`${id} text`, head, s.year);
          seen.set(`${id}|${head.slice(0, 200)}`, (seen.get(`${id}|${head.slice(0, 200)}`) ?? 0) + 1);
          e.options.forEach((x, j) => { if (x.hint) check(`${id} hint ${j}`, x.hint(s, c), s.year); check(`${id} label ${j}`, x.labelFn ? x.labelFn(s, c) : x.label, s.year); });
          const r = orig(s, c);
          check(`${id} result ${i}`, r, s.year);
          return r;
        };
        restore.push(() => { o.effect = orig; });
      });
    }
    let scenes = 0, maxRepeat = 0;
    try {
      const lives: [string, string, number][] = [['gracchi', 'delos', 11], ['social', 'ephesus', 12], ['catiline', 'alexandria', 13], ['nero', 'londinium', 14], ['trajan', 'antioch', 15], ['decius', 'trapezus', 16]];
      for (const [sc, city, seed] of lives) {
        seen.clear();
        const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed, scenario: sc } as never);
        s.pending = [];
        player(s).birthYear = s.year - 30;
        place(s, 1, city, 0);
        const logFrom = s.log.length;
        for (let i = 0; i < 12 * 30 && !s.gameOver; i++) botMonth(s, 'merchant');
        for (const l of s.log.slice(logFrom)) if (/freedman|accounts from|A bad year at/.test(l.text)) check('log', l.text, l.year);
        for (const [k, n] of seen) { scenes += n; maxRepeat = Math.max(maxRepeat, n); if (n > 6) bad.push(`repeated ×${n}: ${k.slice(0, 120)}`); }
      }
    } finally {
      for (const r of restore) r();
    }
    expect(bad).toEqual([]);
    expect(scenes).toBeGreaterThan(20);
  }, 240_000);
});

describe('R477: his cities on the map of a life', () => {
  it('every trading city can be marked, and a court seat keeps its court', async () => {
    const { placeAt } = await import('../src/engine/iterVitae');
    for (const e of EMPORIA) {
      const at = placeAt(e.name, e.open[0][0]);
      expect(at, e.name).toBeDefined();
      expect(at!.key).toBe(`town:${e.name}`);
      expect(Math.abs(at!.lon - e.lon) + Math.abs(at!.lat - e.lat), e.name).toBeLessThan(1.5);
    }
    expect(placeAt('Petra', 0)?.power).toBe('nabataeans');
    expect(placeAt('Delos', -120)?.power).toBeUndefined();
  });
});
