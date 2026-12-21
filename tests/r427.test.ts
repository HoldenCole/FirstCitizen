// Round 427: kings caught between Rome and its enemy (data/histwars.ts `allies`, engine/foreignState.ts,
// engine/kings.ts, engine/foreignWars.ts, engine/foreignBonds.ts, engine/fidesRegum.ts).
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { ForeignWar, GameState, War } from '../src/engine/types';
import { EVENTS } from '../src/engine/events';
import { HIST_BY_ID, HIST_WARS } from '../src/data/histwars';
import { POWER_DEFS, powerExists } from '../src/data/powers';
import { atWarWithRome, choiceKey, foreignOf, sitsStill, warAllies, warEnemies, warPower, withholds } from '../src/engine/foreignState';
import { kingsMonthly, TRIBUTE } from '../src/engine/kings';
import { foreignWarsMonthly } from '../src/engine/foreignWars';
import { allyIn, foreignBondsMonthly, joinWar } from '../src/engine/foreignBonds';
import { FAITH, LETTER, OUTCOME, PROMISE, SENATE, applyChoice, caught, faithOdds, fidesRegumMonthly, overStrength } from '../src/engine/fidesRegum';
import { player } from '../src/engine/util';

const game = (seed = 7): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'social' });
  s.world.wars = [];
  s.foreignWars = [];
  s.pending = [];
  return s;
};
const reroll = (s: GameState, k: number) => { s.rng = (k * 2654435761) >>> 0 || 1; };
const lucullus = (o: Partial<War> = {}): War => ({ id: 'wl', name: 'Mithridates and Tigranes', hist: 'lucullus', province: 'asia', enemyStrength: 80, startedYear: -74, progress: 0, severity: 3, chapter: 0, ...o });
const jugurtha = (o: Partial<War> = {}): War => ({ id: 'wj', name: 'Jugurtha of Numidia', hist: 'jugurtha', province: 'africa', enemyStrength: 55, startedYear: -111, progress: 0, severity: 2, chapter: 0, ...o });
/** Tigranes as the player's client king (engine/kings.ts) */
const tigranesClient = (s: GameState) => { s.sflags.kingClient = 'Tigranes II'; s.sflags.kingKey = 'Tigranes'; s.sflags.kingPid = 'armenia'; s.flags.kingSince = -80; s.flags.kingNeedAt = s.stats.monthsPlayed; };
const januaryKings = (s: GameState) => { s.month = 0; delete s.flags.kingPaidYear; const n = s.log.length; const m = s.player.money; kingsMonthly(s); return { lines: s.log.slice(n).map((l) => l.text), paid: s.player.money - m }; };

describe('R427: a great war names all its enemies, dated', () => {
  it('every dated ally is a real power that stands in its years, after a real chapter, with a source', () => {
    const all = HIST_WARS.flatMap((w) => (w.allies ?? []).map((a) => ({ w, a })));
    expect(all.length).toBeGreaterThanOrEqual(4);
    for (const { w, a } of all) {
      const d = POWER_DEFS[a.power];
      expect(d, `${w.id}: ${a.power}`).toBeTruthy();
      expect(powerExists(d, a.from), `${w.id}: ${a.power} in ${a.from}`).toBe(true);
      if (a.after) expect(w.chapters.some((c) => c.id === a.after), `${w.id}: ${a.after}`).toBe(true);
      expect(a.source.length).toBeGreaterThan(5);
    }
    expect(HIST_BY_ID.lucullus.allies?.some((a) => a.power === 'armenia')).toBe(true);
    expect(HIST_BY_ID.jugurtha.allies?.some((a) => a.power === 'mauri')).toBe(true);
  });

  it('Armenia is at war with Rome in 69 BC during Lucullus\' war, and not in 75 BC', () => {
    const s = game();
    s.year = -75;
    expect(atWarWithRome(s, 'armenia')).toBe(false);
    // 73 BC: the war burns, but Mithridates has not fled to Tigranes yet
    s.year = -73; s.world.wars = [lucullus({ chapter: 1 })];
    expect(atWarWithRome(s, 'pontus')).toBe(true);
    expect(atWarWithRome(s, 'armenia')).toBe(false);
    // 69 BC, Cabira fought: Tigranes has refused to give him up, and Tigranocerta is to come
    s.year = -69; s.world.wars = [lucullus({ chapter: 3 })]; s.sflags.hwc_lucullus_cabira = 'won';
    expect(atWarWithRome(s, 'armenia')).toBe(true);
    expect(warEnemies(s, s.world.wars[0])).toEqual(['pontus', 'armenia']);
    expect(warAllies(s, s.world.wars[0])).toEqual(['armenia']);
    expect(warPower(s, s.world.wars[0])).toBe('pontus');
    // a war that runs late: in 70 BC with Cabira not yet fought, Armenia waits
    s.year = -70; s.world.wars = [lucullus({ chapter: 2 })]; delete s.sflags.hwc_lucullus_cabira;
    expect(atWarWithRome(s, 'armenia')).toBe(false);
    // the war over: Armenia is at peace again
    s.year = -65; s.world.wars = [];
    expect(atWarWithRome(s, 'armenia')).toBe(false);
  });

  it('the Moors are at war with Rome in Jugurtha\'s war only after Thala (108 BC on)', () => {
    const s = game();
    s.year = -109; s.world.wars = [jugurtha({ chapter: 2 })];
    expect(atWarWithRome(s, 'mauri')).toBe(false);
    s.year = -107; s.world.wars = [jugurtha({ chapter: 4 })]; s.sflags.hwc_jugurtha_thala = 'won';
    expect(atWarWithRome(s, 'mauri')).toBe(true);
    expect(atWarWithRome(s, 'numidia')).toBe(true);
  });

  it('the ally\'s entry is told once, as world news', () => {
    const s = game();
    s.year = -70; s.month = 2; s.world.wars = [lucullus({ chapter: 3 })]; s.sflags.hwc_lucullus_cabira = 'won';
    for (let m = 2; m < 12; m++) { s.month = m; fidesRegumMonthly(s); }
    expect(s.log.filter((l) => /^Tigranes of Armenia will not give up his father-in-law Mithridates/.test(l.text)).length).toBe(1);
    expect(s.sflags[choiceKey('wl', 'armenia')]).toBe('ally');
  });
});

describe('R427: no tribute from a king whose people fight Rome (G3)', () => {
  it('no gifts line in a January when Armenia fights Rome; gifts again in a year of peace', () => {
    const s = game();
    tigranesClient(s);
    s.year = -69; s.world.wars = [lucullus({ chapter: 3 })]; s.sflags.hwc_lucullus_cabira = 'won';
    const war = januaryKings(s);
    expect(war.lines.some((t) => /Gifts arrive/.test(t))).toBe(false);
    expect(war.paid).toBe(0);
    expect(war.lines.some((t) => t === 'No gifts come from King Tigranes II of Armenia this January: his people are at war with Rome.')).toBe(true);
    const t = game();
    tigranesClient(t);
    t.year = -75;
    const peace = januaryKings(t);
    expect(peace.lines.some((x) => x.startsWith('Gifts arrive from King Tigranes II of Armenia'))).toBe(true);
    expect(peace.paid).toBe(TRIBUTE);
  });

  it('a king of your own making whose people rise (the Lusitanians, 103 BC) pays nothing, and the Senate is not asked to confirm him', () => {
    const s = game();
    s.year = -103;
    s.sflags.kingClient = 'Mandonius'; s.sflags.kingRealm = 'the Lusitanian lands'; s.sflags.kingPid = 'iberians'; s.flags.kingSince = -110;
    s.world.wars = [{ id: 'wlus', name: POWER_DEFS.iberians.warName!, province: 'hispania_ulterior', enemyStrength: 50, startedYear: -103, progress: 0, severity: 2 }];
    const r = januaryKings(s);
    expect(r.paid).toBe(0);
    expect(r.lines.some((x) => /Gifts arrive/.test(x))).toBe(false);
    expect(EVENTS.king_needs.valid!(s, { kind: 'debt' })).toBe(false);
    s.world.wars = [];
    expect(EVENTS.king_needs.valid!(s, { kind: 'debt' })).toBe(true);
  });
});

describe('R427: no war between powers for a power at war with Rome (G4)', () => {
  it('flare never opens a war for Pontus while Rome fights it, though it does in peace', () => {
    let warFlares = 0, peaceFlares = 0;
    for (let k = 1; k <= 300; k++) {
      for (const atWar of [true, false]) {
        const s = game();
        reroll(s, k);
        // 90 BC, a year history gives Pontus' quarrels with Cappadocia and Bithynia (Round 452: data/rivalries.ts windows)
        s.year = -90; s.month = 0; delete s.flags.fwYear;
        s.world.wars = atWar ? [lucullus({ chapter: 2 })] : [];
        foreignWarsMonthly(s);
        const n = (s.foreignWars ?? []).filter((w) => w.by === 'pontus' || w.on === 'pontus').length;
        if (atWar) warFlares += n; else peaceFlares += n;
      }
    }
    expect(warFlares).toBe(0);
    expect(peaceFlares).toBeGreaterThan(5);
  });

  it('joinWar never brings in a partner at war with Rome, though it does in peace', () => {
    let warJoins = 0, peaceJoins = 0;
    for (let k = 1; k <= 300; k++) {
      for (const atWar of [true, false]) {
        const s = game();
        reroll(s, k);
        s.year = -72;
        s.world.wars = atWar ? [lucullus({ chapter: 2 })] : [];
        const w: ForeignWar = { id: 'armenia_parthia', by: 'armenia', on: 'parthia', started: -73, score: -1 };
        s.foreignWars = [w];
        joinWar(s, w);
        if (allyIn(s, w, 'armenia') === 'pontus') { if (atWar) warJoins++; else peaceJoins++; }
      }
    }
    expect(warJoins).toBe(0);
    expect(peaceJoins).toBeGreaterThan(60);
  });

  it('January 66 BC: Armenia neither sends men nor is joined by Pontus; its war with Parthia is given up for Rome\'s', () => {
    const s = game();
    s.year = -66; s.month = 0; delete s.flags.fwYear; delete s.flags.fbYear;
    s.world.wars = [lucullus({ chapter: 5 })]; s.sflags.hwc_lucullus_cabira = 'won';
    foreignOf(s, 'armenia').attitude = 0;
    s.foreignWars = [{ id: 'armenia_parthia', by: 'armenia', on: 'parthia', started: -68, score: -1 }];
    const n = s.log.length;
    foreignWarsMonthly(s);
    const lines = s.log.slice(n).map((l) => l.text);
    expect(lines.some((t) => /to fight beside Mithridates VI of Pontus against Rome|sent men to Mithridates VI of Pontus/.test(t))).toBe(false);
    expect(lines.some((t) => /come into the war over the throne of Armenia/.test(t))).toBe(false);
    expect(lines.some((t) => /^Tigranes II of Armenia, at war with Rome, makes peace with the Parthians to face the legions/.test(t))).toBe(true);
    expect((s.foreignWars ?? []).some((w) => w.by === 'armenia' || w.on === 'armenia')).toBe(false);
  });
});

describe('R427: the kings choose (engine/fidesRegum.ts)', () => {
  /** 68 BC: Rome is at war with the Pontic armies; Tigranes, kin to Mithridates and bound to him since 70 BC (Round 436:
   *  data/alliances.ts bindsFrom; he is named in Lucullus' own war, so it is not used here), is the player's client and
   *  must choose */
  const pontic = (o: Partial<War> = {}): War => ({ id: 'wp', name: 'Pontic armies', province: 'asia', enemyStrength: 80, startedYear: -68, progress: 0, severity: 3, ...o });
  const caughtTigranes = () => {
    const s = game();
    tigranesClient(s);
    s.year = -68; s.month = 3; s.world.wars = [pontic()];
    player(s).senator = true; player(s).dignitas = 20;
    s.player.influence = 30; s.player.money = 50_000;
    foreignOf(s, 'armenia').attitude = 0;
    foreignOf(s, 'armenia').you = 20;
    return s;
  };
  const scenes = (s: GameState) => s.pending.filter((p) => p.eventId === 'fides_regum' && p.ctx.pid === 'armenia');

  it('Armenia is caught as kin of Pontus, and the patron hears it first, once per war', () => {
    const s = caughtTigranes();
    expect(caught(s, s.world.wars[0]).some((c) => c.pid === 'armenia' && c.foe === 'pontus' && c.kin)).toBe(true);
    let queued = 0;
    for (let m = 0; m < 30; m++) {
      s.month = m % 12;
      const before = scenes(s).length;
      fidesRegumMonthly(s);
      queued += Math.max(0, scenes(s).length - before);
      // answer every waiting letter with "leave him to choose"
      for (const p of [...s.pending]) {
        if (p.eventId !== 'fides_regum') continue;
        s.pending = s.pending.filter((x) => x !== p);
        if (EVENTS.fides_regum.valid!(s, p.ctx)) EVENTS.fides_regum.options[3].effect(s, p.ctx);
      }
    }
    expect(queued).toBe(1);
    expect(['keep', 'still', 'over']).toContain(s.sflags[choiceKey('wp', 'armenia')]);
    // a new war is a new choice (Round 436: once the months a king who went over spent at war with Rome are forgotten)
    s.world.wars = [pontic({ id: 'wp2' })];
    delete s.sflags.frOver_armenia; delete s.sflags.frStill_armenia; delete s.flags.frWar_armenia;
    s.month = 0; fidesRegumMonthly(s);
    expect(scenes(s).length).toBe(1);
  });

  it('each option does what its hint says: the odds of the three choices and their costs', () => {
    const s = caughtTigranes();
    fidesRegumMonthly(s);
    const p = scenes(s)[0];
    expect(p).toBeTruthy();
    const ev = EVENTS.fides_regum;
    const parse = (h: string, after = 0) => {
      const m = h.slice(after).match(/he keeps faith (\d+)%, sits still (\d+)%, goes over (\d+)%/i)!;
      return { keep: Number(m[1]) / 100, still: Number(m[2]) / 100, over: Number(m[3]) / 100 };
    };
    const N = 500;
    for (let i = 0; i < 4; i++) {
      const o = ev.options[i];
      const hint = String(o.hint!(s, p.ctx));
      expect(o.blocked?.(s, p.ctx) ?? null).toBeNull();
      let want: { keep: number; still: number; over: number };
      if (i === 1) {
        const ps = Number(hint.match(/Oratory check (\d+)%/)![1]) / 100;
        const yes = parse(hint), no = parse(hint, hint.indexOf('if it refuses'));
        want = { keep: ps * yes.keep + (1 - ps) * no.keep, still: ps * yes.still + (1 - ps) * no.still, over: ps * yes.over + (1 - ps) * no.over };
      } else want = parse(hint);
      const got = { keep: 0, still: 0, over: 0 };
      for (let k = 1; k <= N; k++) {
        const t: GameState = JSON.parse(JSON.stringify(s));
        reroll(t, k);
        const inf = t.player.influence, money = t.player.money, dig = player(t).dignitas, you = t.foreign!.armenia.you!, att = t.foreign!.armenia.attitude;
        const es = t.world.wars[0].enemyStrength;
        const text = o.effect(t, p.ctx);
        const ch = t.sflags[choiceKey('wp', 'armenia')] as 'keep' | 'still' | 'over';
        got[ch]++;
        // the court's numbers move as the hints say, and the text states them
        expect(t.foreign!.armenia.you! - you).toBe(OUTCOME[ch].regard);
        expect(t.foreign!.armenia.attitude - att).toBe(OUTCOME[ch].attitude);
        expect(text).toContain(`Armenia's regard for you ${OUTCOME[ch].regard > 0 ? '+' : '−'}${Math.abs(OUTCOME[ch].regard)}`);
        if (ch === 'over') expect(t.world.wars[0].enemyStrength - es).toBe(overStrength(s, 'armenia'));
        else expect(t.world.wars[0].enemyStrength).toBe(es);
        if (i === 0) expect(t.player.influence).toBe(inf - LETTER.influence);
        if (i === 1) expect(player(t).dignitas - dig).toBe(/votes nothing/.test(text) ? SENATE.failDignitas : 0);
        if (i === 2) {
          expect(t.player.money - money).toBe(ch === 'keep' ? -PROMISE.money : 0);
          expect(player(t).dignitas - dig).toBe(ch === 'over' ? PROMISE.overDignitas : 0);
        }
        if (i === 3) { expect(t.player.money).toBe(money); expect(t.player.influence).toBe(inf); }
      }
      for (const k of ['keep', 'still', 'over'] as const) expect(Math.abs(got[k] / N - want[k]), `option ${i} ${k}: ${got[k] / N} vs ${want[k]}`).toBeLessThan(0.07);
    }
    // the hints are the rule's odds: kin, attitude, the war and Pontus' might
    const base = faithOdds(s, s.world.wars[0], 'armenia', 'pontus', true);
    const might = foreignOf(s, 'pontus').might;
    expect(base.keep).toBeCloseTo(Math.max(FAITH.min, FAITH.base - FAITH.kin - Math.max(0, might - 50) * FAITH.fear), 5);
    expect(faithOdds(s, s.world.wars[0], 'armenia', 'pontus', true, LETTER.add).keep).toBeCloseTo(Math.min(FAITH.max, base.keep + LETTER.add), 5);
  });

  it('a king who goes over is at war with Rome until the war ends, his tribute stops, and the enemy grows', () => {
    const s = caughtTigranes();
    const war = s.world.wars[0];
    const es = war.enemyStrength;
    const text = applyChoice(s, war, { pid: 'armenia', foe: 'pontus', kin: true }, 'over', true);
    expect(atWarWithRome(s, 'armenia')).toBe(true);
    expect(war.enemyStrength).toBe(es + overStrength(s, 'armenia'));
    expect(text).toContain(`the enemy's strength +${overStrength(s, 'armenia')} (now ${war.enemyStrength})`);
    expect(warEnemies(s, war)).toEqual(['pontus', 'armenia']);
    s.year = -67;
    const r = januaryKings(s);
    expect(r.paid).toBe(0);
    expect(r.lines.some((t) => /Gifts arrive/.test(t))).toBe(false);
    // the war ends: Armenia is at peace with Rome, its keys are swept, and the gifts come again
    s.world.wars = [];
    expect(atWarWithRome(s, 'armenia')).toBe(false);
    s.year = -65; s.month = 0;
    fidesRegumMonthly(s);
    expect(s.sflags.frOver_armenia).toBeUndefined();
    expect(januaryKings(s).paid).toBe(TRIBUTE);
  });

  it('a king who sits still sends nothing while the war lasts, and is not at war with Rome', () => {
    const s = caughtTigranes();
    applyChoice(s, s.world.wars[0], { pid: 'armenia', foe: 'pontus', kin: true }, 'still', true);
    expect(sitsStill(s, 'armenia')).toBe(true);
    expect(withholds(s, 'armenia')).toBe(true);
    expect(atWarWithRome(s, 'armenia')).toBe(false);
    s.year = -67;
    const r = januaryKings(s);
    expect(r.paid).toBe(0);
    expect(r.lines).toContain('No gifts come from King Tigranes II of Armenia this January: he sits still in Rome\'s war, and sends nothing to a Roman until it ends.');
  });

  it('a court with no Roman patron chooses off-screen once, with a world line that names its choice and the war', () => {
    const s = game();
    s.year = -68; s.month = 3; s.world.wars = [pontic()];
    delete s.foreign!.armenia?.friend;
    for (let m = 3; m < 12; m++) { s.month = m; fidesRegumMonthly(s); }
    const lines = s.log.filter((l) => l.kind === 'world' && /^Tigranes II of Armenia (keeps faith with Rome|sits still in Rome's war|goes over to Mithridates VI of Pontus against Rome)/.test(l.text));
    expect(lines.length).toBe(1);
    expect(lines[0].text).toMatch(/Pontic armies/);
    expect(lines[0].text).toMatch(/Armenia's attitude to Rome [+−]\d+ \(now −?\d+\)/);
    expect(s.pending.some((p) => p.eventId === 'fides_regum')).toBe(false);
  });

  it('a partner that kept faith with Rome sends no men to Rome\'s enemy', () => {
    const s = game();
    s.year = -88; s.month = 0; delete s.flags.fbYear;
    const w: War = { id: 'wm', name: 'Mithridates of Pontus', hist: 'mithridates', province: 'asia', enemyStrength: 78, startedYear: -89, progress: 0, severity: 3 };
    s.world.wars = [w];
    s.sflags[choiceKey('wm', 'armenia')] = 'keep';
    for (let k = 1; k <= 50; k++) {
      reroll(s, k); delete s.flags.fbYear;
      const n = s.log.length;
      foreignBondsMonthly(s);
      expect(s.log.slice(n).some((l) => /Armenia/.test(l.text))).toBe(false);
    }
  });
});
