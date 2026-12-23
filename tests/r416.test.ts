import { fortAge } from '../src/engine/castellumState';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import '../src/engine/limes';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { foreignOf } from '../src/engine/foreignState';
import { PROVINCES } from '../src/data/world';
import { sgn } from '../src/engine/util';
import {
  DESERTER, KIN, LIMES_GAP, LIMES_SCENES, MARKET, NOBLE, NOBLE_TURN, TABLETS, acrossFrom, deserterOf, kinPower, limesMonthly,
  limesProv, limesScenes, marketOf, nobleFollowUp, noblePowers, raidOf, tabletsOf, type LimesScene,
} from '../src/engine/limes';
import type { GameState } from '../src/engine/types';

type Ctx = Record<string, string | number>;
const scenarioFor = (year: number, bg: string) => (bg === 'provincial' ? 'trajan' : year < -100 ? 'gracchi' : year < -30 ? 'catiline' : 'trajan');

/** A man in the ranks (or the auxilia) posted to a province in a year, with nothing waiting and no war anywhere. */
function soldier(prov: string, year: number, bg: 'miles' | 'provincial' = 'miles', seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: bg, seed, scenario: scenarioFor(year, bg) } as never);
  s.year = year; s.month = 3;
  s.era = year < -30 ? 'republic' : 'principate';
  s.pending = []; s.log = []; s.world.wars = [];
  s.player.soldier!.province = prov;
  delete s.flags.limesDone; delete s.flags.limesAt;
  s.player.money = 1000; s.player.stress = 30; s.player.clients = 10;
  const pc = s.people[s.playerId];
  pc.health = 80; pc.alive = true; pc.stats.learning = 6; pc.stats.oratory = 6; pc.stats.martial = 6;
  const sol = s.player.soldier!;
  sol.regard = 50; sol.bond = 50; sol.renown = 20;
  return s;
}
/** The Dacian war of AD 101 in Pannonia, as data/histwars.ts starts it. */
const dacianWar = (s: GameState) => s.world.wars.push({ id: 'w_dac', name: 'King Decebalus of Dacia', province: 'pannonia', enemyStrength: 72, startedYear: 101, progress: 10, severity: 3, hist: 'dacia', chapter: 0 });
/** The provincial of AD 98 home in Pannonia after his discharge, still without the citizenship. */
function veteran(year: number, seed = 7): GameState {
  const s = soldier('pannonia', year, 'provincial', seed);
  delete s.player.soldier;
  s.flags.veteran = 1;
  return s;
}
const ctxOf = (s: GameState, k: LimesScene): Ctx | undefined => {
  const prov = limesProv(s);
  const hit = prov ? limesScenes(s, prov).find(([x]) => x === k) : undefined;
  return hit ? { ...hit[1], name: 'Segimer' } : undefined;
};
const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
const nextMonth = (s: GameState) => { s.stats.monthsPlayed++; s.month = (s.month + 1) % 12; if (s.month === 0) s.year++; };

describe('Round 416: the frontier for the soldier and the provincial', () => {
  it('the kinsman calls only to a provincial whose kin stand across his own frontier, as Rome\'s enemies', () => {
    const s = soldier('pannonia', 101, 'provincial');
    expect(s.sflags.tieAbroad).toBe('across_danube');
    expect(s.sflags.origin).toBe('provincial');
    expect(kinPower(s, 'pannonia')).toBeUndefined(); // the Dacians are Rome's clients in AD 101 until the war comes
    dacianWar(s);
    expect(kinPower(s, 'pannonia')).toBe('dacians');
    const kc = ctxOf(s, 'kin')!;
    expect(EVENTS.limes_kin.valid!(s, kc)).toBe(true);
    // the Weser story is told only after AD 16
    const text = EVENTS.limes_kin.text(s, kc);
    expect(text).toContain('Flavus');
    expect(text).toContain('King Decebalus');
    // not for a legionary born in Italy, nor on another frontier, nor once the Dacians are gone
    const m = soldier('pannonia', 101); dacianWar(m);
    expect(kinPower(m, 'pannonia')).toBeUndefined();
    s.player.soldier!.province = 'gallia_transalpina';
    expect(kinPower(s, 'gallia_transalpina')).toBeUndefined();
    expect(EVENTS.limes_kin.valid!(s, kc)).toBe(false); // moved to another frontier while the scene waited
    const late = soldier('pannonia', 107, 'provincial');
    expect(acrossFrom(late, 'pannonia')).not.toContain('dacians');
    expect(kinPower(late, 'pannonia')).toBeUndefined();
    const early = soldier('pannonia', 101, 'provincial'); dacianWar(early); early.year = 15;
    expect(EVENTS.limes_kin.text(early, { power: 'dacians', prov: 'pannonia', name: 'Diegis' })).not.toContain('Flavus');
  });

  it('market day: the Hermunduri only in Raetia (AD 20–165), the Danube terms only from Marcus, never with a people at war', () => {
    const s = soldier('gallia_cisalpina', 100);
    expect(marketOf(s, 'gallia_cisalpina')).toEqual({ power: 'germans', v: 'raetia' });
    expect(EVENTS.limes_market.text(s, ctxOf(s, 'market')!)).toContain('Hermunduri');
    expect(marketOf(s, 'pannonia')).toBeUndefined(); // the Danube's fixed market days come with Marcus' peace
    s.year = 180;
    expect(marketOf(s, 'pannonia')).toEqual({ power: 'germans', v: 'danube' });
    expect(EVENTS.limes_market.text(s, { power: 'germans', prov: 'pannonia', v: 'danube' })).toContain('once a month, in one place, before a Roman centurion');
    s.year = 170; // the Marcomannic war
    expect(marketOf(s, 'gallia_cisalpina')).toBeUndefined();
    s.year = 10;
    expect(marketOf(s, 'gallia_cisalpina')).toBeUndefined();
    // swept over every province and age: the Hermunduri come to no other frontier and in no other years
    const w = soldier('gallia_cisalpina', 100);
    for (const prov of Object.keys(PROVINCES)) {
      for (let y = -200; y <= 400; y += 3) {
        w.year = y; w.era = y < -30 ? 'republic' : 'principate';
        const m = marketOf(w, prov);
        if (m?.v === 'raetia') { expect(prov).toBe('gallia_cisalpina'); expect(y).toBeGreaterThanOrEqual(20); expect(y).toBeLessThanOrEqual(165); }
        if (m && m.v !== 'raetia') expect(EVENTS.limes_market.text(w, { power: m.power, prov, v: m.v })).not.toContain('Hermunduri');
      }
    }
    // a war with that people ends the market while the scene waits
    const c = ctxOf(s, 'market') ?? { power: 'germans', prov: 'gallia_cisalpina', v: 'raetia' };
    s.year = 100;
    expect(EVENTS.limes_market.valid!(s, c)).toBe(true);
    s.world.wars.push({ id: 'w_g', name: 'the Germans across the Rhine', province: 'gallia_transalpina', enemyStrength: 50, startedYear: 100, progress: 0, severity: 2 });
    expect(EVENTS.limes_market.valid!(s, c)).toBe(false);
  });

  it('the deserter comes only in a war against a people across the soldier\'s own frontier', () => {
    const s = soldier('pannonia', 101);
    expect(deserterOf(s, 'pannonia')).toBeUndefined();
    dacianWar(s);
    expect(deserterOf(s, 'pannonia')).toEqual({ power: 'dacians', war: 'w_dac' });
    const c = ctxOf(s, 'deserter')!;
    expect(c.v).toBe('dacia');
    expect(EVENTS.limes_deserter.text(s, c)).toContain('Decebalus');
    expect(EVENTS.limes_deserter.text(s, c)).not.toContain('against the treaty'); // the treaty is of AD 102
    expect(EVENTS.limes_deserter.valid!(s, c)).toBe(true);
    s.world.wars = [];
    expect(EVENTS.limes_deserter.valid!(s, c)).toBe(false);
    // a war in another province is not his; a veteran has no outposts
    const far = soldier('gallia_transalpina', 101); dacianWar(far);
    expect(deserterOf(far, 'gallia_transalpina')).toBeUndefined();
    const v = veteran(101); dacianWar(v);
    expect(deserterOf(v, 'pannonia')).toBeUndefined();
    // a Republican soldier in the Numantine war gets the plain deserter
    const r = soldier('hispania_citerior', -140);
    r.world.wars.push({ id: 'w_n', name: 'the Numantines', province: 'hispania_citerior', enemyStrength: 62, startedYear: -140, progress: 0, severity: 2, hist: 'numantia', chapter: 0 });
    expect(ctxOf(r, 'deserter')?.v).toBe('perfuga');
  });

  it('Vindolanda: Britain from AD 85 to 130 only, and its letters only in their own years', () => {
    const s = soldier('britannia', 84);
    expect(tabletsOf(s, 'britannia')).toBeUndefined();
    for (let y = 85; y <= 130; y++) { s.year = y; expect(tabletsOf(s, 'britannia'), String(y)).toBe('caledonians'); }
    s.year = 131;
    expect(tabletsOf(s, 'britannia')).toBeUndefined();
    s.year = 100;
    expect(tabletsOf(s, 'pannonia')).toBeUndefined();
    s.player.soldier!.province = 'britannia';
    const text = (y: number) => { s.year = y; return EVENTS.limes_tablets.text(s, { power: 'caledonians', prov: 'britannia' }); };
    expect(text(88)).not.toMatch(/Claudia Severa|Octavius|wretched little Britons/);
    expect(text(94)).toContain('Octavius');
    expect(text(94)).not.toContain('Claudia Severa');
    expect(text(100)).toContain('Claudia Severa');
    expect(text(120)).not.toMatch(/Claudia Severa|Octavius/);
    expect(text(88)).toContain('socks');
  });

  it('a chief\'s son serves only beside an imperial soldier, from a people at peace whose nobles held Roman rank', () => {
    const s = soldier('gallia_transalpina', 100);
    expect(noblePowers(s, 'gallia_transalpina')).toEqual(['germans']);
    expect(EVENTS.limes_noble.text(s, ctxOf(s, 'noble')!)).toContain('Arminius');
    s.year = 5;
    expect(EVENTS.limes_noble.text(s, { power: 'germans', prov: 'gallia_transalpina', name: 'Segimer' })).not.toContain('Arminius');
    // no Republican soldier meets one, anywhere
    const r = soldier('gallia_transalpina', -60);
    for (const prov of Object.keys(PROVINCES)) for (let y = -218; y <= -31; y += 2) { r.year = y; expect(noblePowers(r, prov)).toEqual([]); }
    // not from a people at war, nor from the Caledonians or the Parthians
    const w = soldier('pannonia', 170);
    expect(noblePowers(w, 'pannonia')).toEqual([]);
    expect(noblePowers(soldier('britannia', 100), 'britannia')).toEqual([]);
    expect(noblePowers(soldier('syria', 100), 'syria')).toEqual([]);
  });

  it('raiders come from a people at peace but no friend of Rome, and never while the province is at war', () => {
    const r = soldier('hispania_citerior', -120);
    foreignOf(r, 'gauls').attitude = 20; // the Gauls border Hither Spain too (data/powersWest.ts): friends here
    foreignOf(r, 'iberians').attitude = -20;
    expect(raidOf(r, 'hispania_citerior')).toEqual({ power: 'iberians', v: 'iberia' });
    expect(EVENTS.limes_raid.text(r, ctxOf(r, 'raid')!)).toContain('fiery');
    foreignOf(r, 'iberians').attitude = 20;
    expect(raidOf(r, 'hispania_citerior')).toBeUndefined();
    foreignOf(r, 'iberians').attitude = -20;
    r.world.wars.push({ id: 'w_l', name: 'the Lusitanians', province: 'hispania_citerior', enemyStrength: 40, startedYear: -120, progress: 0, severity: 1 });
    expect(raidOf(r, 'hispania_citerior')).toBeUndefined();
    const g = soldier('gallia_transalpina', 100);
    foreignOf(g, 'germans').attitude = -30;
    expect(raidOf(g, 'gallia_transalpina')).toEqual({ power: 'germans', v: 'rhine' });
    expect(EVENTS.limes_raid.text(g, ctxOf(g, 'raid')!)).toContain('Chatti');
  });

  it('the provincial veteran meets his frontier at home only without the citizenship; others not at all', () => {
    const v = veteran(180);
    expect(limesProv(v)).toBe('pannonia');
    expect(marketOf(v, 'pannonia')?.v).toBe('danube');
    const kinds = limesScenes(v, 'pannonia').map(([k]) => k);
    expect(kinds).not.toContain('deserter');
    expect(kinds).not.toContain('noble');
    expect(kinds).not.toContain('tablets');
    delete v.flags.peregrinus; // a citizen goes to Rome
    expect(limesProv(v)).toBeUndefined();
    const m = soldier('pannonia', 180);
    delete m.player.soldier; m.flags.veteran = 1;
    expect(limesProv(m)).toBeUndefined();
    // his market has no spy-hunting for a man no longer under arms
    const w = veteran(180);
    expect(EVENTS.limes_market.options[1].hidden!(w, {})).toBe(true);
    expect(EVENTS.limes_market.options[1].blocked!(w, {})).toBeTruthy();
  });

  it('scenes queue one at a time, never beside another scene, each at most once a life, LIMES_GAP months apart', () => {
    for (const seed of [3, 11, 19]) {
      const s = soldier('gallia_transalpina', 100, 'miles', seed);
      foreignOf(s, 'germans').attitude = -30;
      // another scene waiting: nothing comes
      s.pending.push({ eventId: 'season_muster', ctx: {} });
      for (let m = 0; m < 24; m++) { limesMonthly(s); nextMonth(s); }
      expect(s.pending.length).toBe(1);
      s.pending = [];
      // left unanswered, a scene blocks the next
      for (let m = 0; m < 60; m++) { limesMonthly(s); nextMonth(s); }
      expect(s.pending.filter((p) => p.eventId.startsWith('limes_')).length).toBeLessThanOrEqual(1);
      s.pending = []; delete s.flags.limesDone; delete s.flags.limesAt;
      const seen: Record<string, number> = {};
      const at: number[] = [];
      for (let m = 0; m < 12 * 30; m++) {
        limesMonthly(s);
        const p = s.pending.find((x) => x.eventId.startsWith('limes_'));
        if (p) { seen[p.eventId] = (seen[p.eventId] ?? 0) + 1; at.push(s.stats.monthsPlayed); s.pending = []; }
        nextMonth(s);
      }
      for (const n of Object.values(seen)) expect(n).toBe(1);
      expect(Object.keys(seen).sort(), String(seed)).toEqual(['limes_market', 'limes_noble', 'limes_raid']);
      for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(LIMES_GAP);
    }
  });

  it('every option says what it does: each change the effect makes is in its hint, odds where dice are thrown', () => {
    const snap = (s: GameState, id: string) => ({
      money: s.player.money, stress: s.player.stress, health: s.people[s.playerId].health, clients: s.player.clients,
      renown: s.player.soldier?.renown ?? 0, regard: s.player.soldier?.regard ?? 0, bond: s.player.soldier?.bond ?? 0,
      you: s.foreign?.[id]?.you ?? 0, att: s.foreign?.[id]?.attitude ?? 0,
    });
    let mates = 'tentmates'; // messmates under the emperors, who keep their men in forts (R586)
    const said: Record<string, (d: number) => string> = {
      money: (d) => `${sgn(d)} denarii`, stress: (d) => `stress ${sgn(d)}`, health: (d) => `health ${sgn(d)}`, clients: (d) => `clients ${sgn(d)}`,
      renown: (d) => `renown ${sgn(d)}`, regard: (d) => `officers' regard ${sgn(d)}`, bond: (d) => `bond with your ${mates} ${sgn(d)}`,
      you: (d) => `their regard for you ${sgn(d)}`, att: (d) => `their attitude to Rome ${sgn(d)}`,
    };
    const setups: [LimesScene, () => GameState][] = [
      ['kin', () => { const s = soldier('pannonia', 101, 'provincial'); dacianWar(s); return s; }],
      ['kin', () => { const s = veteran(101); dacianWar(s); return s; }],
      ['market', () => soldier('gallia_cisalpina', 100)],
      ['market', () => veteran(180)],
      ['deserter', () => { const s = soldier('pannonia', 101); dacianWar(s); return s; }],
      ['tablets', () => soldier('britannia', 100)],
      ['noble', () => soldier('gallia_transalpina', 100)],
      ['raid', () => { const s = soldier('hispania_citerior', -120); foreignOf(s, 'iberians').attitude = -20; return s; }],
      ['raid', () => { const s = veteran(180); foreignOf(s, 'germans').attitude = -30; return s; }],
    ];
    const outcomes = new Set<string>();
    for (const [k, make] of setups) {
      const base = make();
      mates = fortAge(base) ? 'messmates' : 'tentmates';
      foreignOf(base, String(ctxOf(base, k)?.power ?? 'germans')).you = 0;
      const c = ctxOf(base, k);
      expect(c, k).toBeTruthy();
      const ev = EVENTS[`limes_${k}`];
      expect(ev.valid!(base, c!), k).toBe(true);
      ev.options.forEach((o, i) => {
        if (o.hidden?.(base, c!) || o.blocked?.(base, c!)) return;
        const hint = o.hint!(base, c!);
        if (/roll\(/.test(String(o.effect))) expect(hint, `${k} ${i}`).toMatch(/\d+%/);
        for (let seed = 0; seed < 16; seed++) {
          const s = clone(base);
          s.rng = (seed * 2654435761) >>> 0;
          const before = snap(s, String(c!.power));
          const out = o.effect(s, c!);
          expect(out, `${k} ${i}`).toMatch(/^[A-Z]/);
          const after = snap(s, String(c!.power));
          const moved: string[] = [];
          for (const key of Object.keys(said) as (keyof typeof said)[]) {
            const d = Math.round((after as Record<string, number>)[key] - (before as Record<string, number>)[key]);
            if (!d) continue;
            moved.push(`${key}${sgn(d)}`);
            expect(hint, `${k} option ${i}: ${key} ${d} (${out})`).toContain(said[key](d));
          }
          outcomes.add(`${k}/${i}/${moved.join(',')}`);
        }
      });
    }
    // both sides of the dice were seen for the venture and the deserter's path
    expect([...outcomes].filter((x) => x.startsWith('market/0/')).length).toBeGreaterThanOrEqual(2);
    expect([...outcomes].filter((x) => x.startsWith('deserter/0/')).length).toBeGreaterThanOrEqual(2);
    expect(MARKET.stake).toBeLessThan(120); // a recruit can afford it
    expect(KIN.talkOk + DESERTER.ok + TABLETS.homeOk).toBeGreaterThan(0);
  });

  it('the chief\'s son\'s world line comes five years on, by how he was treated, and not before', () => {
    const run = (path: 0 | 1 | 2, seed: number) => {
      const s = soldier('gallia_transalpina', 100, 'miles', seed);
      const c: Ctx = { power: 'germans', prov: 'gallia_transalpina', name: 'Segimer' };
      EVENTS.limes_noble.options[path].effect(s, c);
      expect(s.flags.limesNobleDue).toBe(100 + NOBLE.years);
      s.log = [];
      const a0 = foreignOf(s, 'germans').attitude;
      for (let y = 100; y < 100 + NOBLE.years; y++) { s.year = y; for (let m = 0; m < 12; m++) { s.month = m; nobleFollowUp(s); } }
      expect(s.log.some((l) => l.text.includes('Segimer'))).toBe(false);
      s.year = 100 + NOBLE.years; s.month = 0;
      nobleFollowUp(s);
      const line = s.log.find((l) => l.text.includes('Segimer') && l.kind === 'world');
      expect(line).toBeTruthy();
      expect(s.flags.limesNobleDue).toBeUndefined();
      nobleFollowUp(s);
      expect(s.log.filter((l) => l.text.includes('Segimer')).length).toBe(1);
      return { turned: line!.text.includes('against Rome'), dAtt: foreignOf(s, 'germans').attitude - a0, text: line!.text };
    };
    for (let seed = 1; seed <= 12; seed++) {
      const f = run(0, seed);
      expect(f.turned).toBe(false);
      expect(f.text).toContain('peace with Rome');
      expect(f.dAtt).toBe(0);
    }
    const scorned = Array.from({ length: 40 }, (_, i) => run(2, 100 + i));
    const turned = scorned.filter((x) => x.turned);
    expect(turned.length).toBeGreaterThan(40 * NOBLE_TURN.scorn - 12);
    expect(turned.length).toBeLessThan(40 * NOBLE_TURN.scorn + 12);
    for (const t of turned) expect(t.dAtt).toBe(NOBLE.turnAtt);
    for (const t of scorned.filter((x) => !x.turned)) expect(t.dAtt).toBe(0);
    // an heir hears of the man his father served beside; a people gone tells nothing
    const h = soldier('gallia_transalpina', 100, 'miles', 5);
    EVENTS.limes_noble.options[0].effect(h, { power: 'germans', prov: 'gallia_transalpina', name: 'Segimer' });
    h.sflags.limesNobleWho = 'someone_else';
    h.year += NOBLE.years; nobleFollowUp(h);
    expect(h.log.some((l) => l.text.includes('beside your father'))).toBe(true);
    const g = soldier('gallia_transalpina', 100, 'miles', 6);
    EVENTS.limes_noble.options[2].effect(g, { power: 'germans', prov: 'gallia_transalpina', name: 'Segimer' });
    foreignOf(g, 'germans').gone = true;
    g.log = []; g.year += NOBLE.years; nobleFollowUp(g);
    expect(g.log.length).toBe(0);
    expect(g.sflags.limesNoble).toBeUndefined();
  });

  it('every scene is registered, and none comes to a man who is not under arms or at home on his frontier', () => {
    for (const k of LIMES_SCENES) expect(EVENTS[`limes_${k}`], k).toBeTruthy();
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 4, scenario: 'trajan' } as never);
    s.pending = [];
    expect(limesProv(s)).toBeUndefined();
    for (let m = 0; m < 48; m++) { limesMonthly(s); nextMonth(s); }
    expect(s.pending.some((p) => p.eventId.startsWith('limes_'))).toBe(false);
  });
});
