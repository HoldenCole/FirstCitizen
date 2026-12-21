// Round 436: bonds that bind and bonds that only touch (data/alliances.ts `binds`, KING_HOLDS; engine/fidesRegum.ts;
// engine/foreignBonds.ts). A gift binds nothing (Callidromus, Pliny, Letters 10.74); Tigranes comes into his
// father-in-law's war only after Cabira and the refusal at Antioch (Plutarch, Lucullus 19–22); a king Rome's legions put
// on his throne does not go over (Ptolemy XII and the Gabiniani: Caesar, Civil War 3.110), nor a people before history's
// date (the Nabataeans, 40 BC: Dio 48.41.5); a fallen king chooses nothing; a bond's line comes before what it binds.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { Command, GameState, War } from '../src/engine/types';
import { EVENTS } from '../src/engine/events';
import { BONDS, KING_HOLDS, bindsAgainstRome } from '../src/data/alliances';
import { HIST_BY_ID } from '../src/data/histwars';
import { applyChapter } from '../src/engine/histwars';
import { POWER_DEFS, powerExists } from '../src/data/powers';
import { atWarWithRome, choiceKey, foreignOf, rulerNow } from '../src/engine/foreignState';
import { foreignWarsMonthly } from '../src/engine/foreignWars';
import {
  LETTER, OUTCOME, PROMISE, QUIET_MONTHS, SENATE, binding, canChoose, caught, faithOdds, holdOf, namedIn, overStrength,
} from '../src/engine/fidesRegum';
import { botMonth } from '../src/sim/bots';
import { player } from '../src/engine/util';

const BY_ID = Object.fromEntries(BONDS.map((b) => [b.id, b]));
const game = (scenario: string, seed = 7): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario });
  s.world.wars = [];
  s.foreignWars = [];
  s.pending = [];
  return s;
};
const reroll = (s: GameState, k: number) => { s.rng = (k * 2654435761) >>> 0 || 1; };
/** every accession told, as engine/foreign.ts successions does month by month in a real game */
const seen = (s: GameState) => { for (const [id, f] of Object.entries(s.foreign ?? {})) f.rulerSeen = rulerNow(s, id); };
/** one month beyond the frontier, in turn.ts order for these modules: the kings choose, then the bonds and the wars */
const month = (s: GameState, y: number, m: number) => { s.year = y; s.month = m; seen(s); foreignWarsMonthly(s); };
const keysOf = (s: GameState, pid: string) => Object.keys(s.sflags).filter((k) => k.startsWith('fides_') && (k.endsWith(`_${pid}`) || k.endsWith(`_${pid}_nb`)));
const texts = (s: GameState) => s.log.map((l) => l.text);

const dacia = (o: Partial<War> = {}): War => ({ id: 'wd', name: 'King Decebalus of Dacia', hist: 'dacia', province: 'moesia', enemyStrength: 72, startedYear: 101, progress: 0, severity: 3, chapter: 1, ...o });
const sarmatians = (o: Partial<War> = {}): War => ({ id: 'ws', name: POWER_DEFS.sarmatians.warName!, province: 'moesia', enemyStrength: 60, startedYear: 106, progress: 0, severity: 3, ...o });
const carrhae = (o: Partial<War> = {}): War => ({ id: 'wc', name: 'the Parthians', hist: 'carrhae', province: 'syria', enemyStrength: 75, startedYear: -55, progress: 0, severity: 3, chapter: 0, ...o });

describe('R436: every bond says what it binds (data/alliances.ts)', () => {
  it('each bond has a weight; a gift binds nothing; the Roxolani came one way; Tigranes and Artavasdes on their dates', () => {
    for (const b of BONDS) {
      expect(['fight', 'men', 'pact', 'none'], b.id).toContain(b.binds);
      if (b.binds === 'men') expect([b.a, b.b], b.id).toContain(b.comes);
      if (b.bindsFrom !== undefined) { expect(b.bindsFrom, b.id).toBeGreaterThanOrEqual(b.from); expect(b.bindsFrom, b.id).toBeLessThanOrEqual(b.to); }
    }
    expect(BY_ID.callidromus.binds).toBe('none');
    expect(BY_ID.roxolani_decebalus.binds).toBe('men');
    expect(BY_ID.roxolani_decebalus.comes).toBe('sarmatians');
    expect(BY_ID.pacorus_wedding.binds).toBe('fight');
    expect(BY_ID.pacorus_wedding.from).toBe(-53);
    // Tigranes is bound from the year Lucullus' war takes Armenia in, on its dated day
    expect(BY_ID.tigranes_cleopatra.bindsFrom).toBe(-70);
    expect(BY_ID.tigranes_cleopatra.bindsFrom).toBe(HIST_BY_ID.lucullus.allies!.find((a) => a.power === 'armenia')!.from);
    expect(bindsAgainstRome(BY_ID.tigranes_cleopatra, 'armenia', -71)).toBe(false);
    expect(bindsAgainstRome(BY_ID.tigranes_cleopatra, 'armenia', -70)).toBe(true);
    expect(bindsAgainstRome(BY_ID.roxolani_decebalus, 'sarmatians', 103)).toBe(true);
    expect(bindsAgainstRome(BY_ID.roxolani_decebalus, 'dacians', 103)).toBe(false);
    expect(bindsAgainstRome(BY_ID.callidromus, 'parthia', 103)).toBe(false);
    expect(bindsAgainstRome(BY_ID.callidromus, 'dacians', 103)).toBe(false);
  });

  it('every king\'s hold is a real power standing in its years, with a reason and a source', () => {
    expect(KING_HOLDS.length).toBeGreaterThanOrEqual(10);
    for (const h of KING_HOLDS) {
      const d = POWER_DEFS[h.power];
      expect(d, h.power).toBeTruthy();
      expect(powerExists(d, h.from) && powerExists(d, h.to), `${h.power} ${h.from}–${h.to}`).toBe(true);
      expect(h.to).toBeGreaterThanOrEqual(h.from);
      expect(h.why).toMatch(/^[a-zA-Z]/);
      expect(h.why).not.toMatch(/\.$/);
      expect(h.source).toMatch(/\d/);
    }
    const s = game('catiline');
    for (const y of [-55, -54, -53, -52, -51]) { s.year = y; expect(holdOf(s, 'ptolemies')?.kind, String(y)).toBe('held'); expect(holdOf(s, 'nabataeans')?.kind, String(y)).toBe('waits'); }
    s.year = -40; expect(holdOf(s, 'nabataeans')).toBeUndefined();
    s.year = -53; expect(holdOf(s, 'armenia')).toBeUndefined();
  });

  it('a war names its own: Lucullus\' war names Tigranes (Armenia, and Syria while he holds it); Mithridates\' war does not name Parthia', () => {
    const s = game('social');
    const luc: War = { id: 'wl', name: 'Mithridates and Tigranes', hist: 'lucullus', province: 'asia', enemyStrength: 80, startedYear: -74, progress: 0, severity: 3, chapter: 0 };
    s.year = -73; s.world.wars = [luc];
    expect(namedIn(s, luc, 'armenia')).toBe(true);
    expect(namedIn(s, luc, 'seleucids')).toBe(true);
    expect(namedIn(s, luc, 'cappadocia')).toBe(false);
    const mith: War = { id: 'wm', name: 'Mithridates of Pontus', hist: 'mithridates', province: 'asia', enemyStrength: 78, startedYear: -89, progress: 0, severity: 3 };
    s.year = -90; s.world.wars = [mith];
    expect(rulerNow(s, 'parthia')).toBe('Mithridates II');
    expect(namedIn(s, mith, 'parthia')).toBe(false);
  });
});

describe('R436: a gift binds nothing (H1: Callidromus, Pliny, Letters 10.74)', () => {
  it('AD 102–106, Decebalus at war with Rome: Parthia never goes to war for him nor turns from Rome; the gift is told once', () => {
    for (let k = 1; k <= 12; k++) {
      const s = game('trajan');
      reroll(s, k);
      s.world.wars = [dacia()];
      for (let y = 102; y <= 106; y++) {
        for (let m = 0; m < 12; m++) {
          if (y === 106 && m === 6) s.world.wars = []; // Sarmizegetusa falls (data/histwars.ts, AD 106)
          month(s, y, m);
          expect(atWarWithRome(s, 'parthia'), `${k}: ${y}/${m}`).toBe(false);
          expect(keysOf(s, 'parthia')).toEqual([]);
          expect(s.sflags.frOver_parthia).toBeUndefined();
          if (s.world.wars.length) expect(binding(s, 'parthia', 'dacians')).toBeUndefined();
        }
      }
      const lines = texts(s);
      expect(lines.filter((t) => t === BY_ID.callidromus.how).length).toBe(1);
      expect(lines.filter((t) => /Parthia/.test(t) && /Decebalus/.test(t) && t !== BY_ID.callidromus.how)).toEqual([]);
      expect(s.flags.fbCool_callidromus_parthia).toBeUndefined(); // no Roman trader turned away over a gift
    }
  });

  it('bot lives from AD 98 to 106: the Dacian war burns, and Parthia never comes into it', () => {
    for (const seed of [4361, 4362, 4363]) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Ulpius', background: 'nobilis', seed, scenario: 'trajan' });
      let dacianWar = 0;
      while (!s.gameOver && s.year <= 106) {
        botMonth(s, 'careerist');
        if (s.year < 102 || s.year > 106) continue;
        const dw = s.world.wars.find((w) => w.hist === 'dacia');
        if (dw) {
          dacianWar++;
          expect(s.sflags[choiceKey(dw.id, 'parthia')], `${seed}: ${s.year}/${s.month}`).toBeUndefined();
          expect(s.sflags.frOver_parthia === dw.id).toBe(false);
        }
        const ownWar = s.world.wars.some((w) => w.name === POWER_DEFS.parthia.warName || w.hist === 'parthia2' || w.hist === 'carrhae');
        if (!ownWar) expect(atWarWithRome(s, 'parthia'), `${seed}: ${s.year}/${s.month}`).toBe(false);
      }
      expect(dacianWar, `seed ${seed}: the Dacian war burned in 102`).toBeGreaterThan(0);
      expect(texts(s).filter((t) => /Parthia/.test(t) && /Decebalus/.test(t) && t !== BY_ID.callidromus.how)).toEqual([]);
    }
  }, 100_000);
});

describe('R436: Tigranes comes into his father-in-law\'s war only in 70 BC (H2: Plutarch, Lucullus 19–22)', () => {
  it('91–71 BC, Rome at war with Pontus three times: Armenia never chooses, never fights Rome, sends no men; in 70 BC it enters on its dated line', () => {
    for (let k = 1; k <= 10; k++) {
      const s = game('social');
      reroll(s, k);
      foreignOf(s, 'armenia').attitude = 0;
      // Rome's wars with Pontus as history has them: Sulla's (89–85 BC), Murena's (83–81 BC), Lucullus' from 74 BC
      const mith: War = { id: 'wm', name: 'Mithridates of Pontus', hist: 'mithridates', province: 'asia', enemyStrength: 78, startedYear: -89, progress: 0, severity: 3, chapter: 0 };
      const murena: War = { id: 'wmu', name: POWER_DEFS.pontus.warName!, province: 'asia', enemyStrength: 60, startedYear: -83, progress: 0, severity: 3 };
      const luc: War = { id: 'wl', name: 'Mithridates and Tigranes', hist: 'lucullus', province: 'asia', enemyStrength: 80, startedYear: -74, progress: 0, severity: 3, chapter: 0 };
      for (let y = -91; y <= -70; y++) {
        s.world.wars = y >= -89 && y <= -85 ? [mith] : y >= -83 && y <= -81 ? [murena] : y >= -74 ? [luc] : [];
        if (y === -73) luc.chapter = 1;
        if (y === -72) { luc.chapter = 3; s.sflags.hwc_lucullus_cabira = 'won'; } // Cabira, 72 BC
        for (let m = 0; m < 12; m++) {
          month(s, y, m);
          if (s.world.wars.length) expect(atWarWithRome(s, 'pontus')).toBe(true);
          if (y < -70) {
            expect(atWarWithRome(s, 'armenia'), `${k}: ${y}/${m}`).toBe(false);
            expect(keysOf(s, 'armenia'), `${k}: ${y}/${m}`).toEqual([]);
            expect(s.sflags.frOver_armenia ?? s.sflags.frStill_armenia).toBeUndefined();
          }
        }
        if (y === -71) {
          const lines = texts(s);
          expect(lines.some((t) => /^Tigranes II of Armenia (keeps faith with Rome|sits still in Rome's war|goes over to)/.test(t))).toBe(false);
          expect(lines.some((t) => /Tigranes II of Armenia (sends|has sent) men|that Tigranes II of Armenia has sent men/.test(t))).toBe(false);
        }
      }
      // 70 BC: Cabira fought, Tigranes refuses Appius Claudius at Antioch; Armenia is at war with Rome, told once
      expect(atWarWithRome(s, 'armenia')).toBe(true);
      expect(s.sflags[choiceKey('wl', 'armenia')]).toBe('ally');
      expect(texts(s).filter((t) => /^Tigranes of Armenia will not give up his father-in-law Mithridates/.test(t)).length).toBe(1);
      expect(texts(s).some((t) => /^Tigranes II of Armenia (keeps faith with Rome|sits still in Rome's war)/.test(t))).toBe(false);
    }
  });

  it('68 BC, a war under Pontus\' own name: now Tigranes is bound as kin, and chooses once', () => {
    const s = game('social');
    seen(s);
    s.year = -68; s.month = 2;
    const w: War = { id: 'wp', name: POWER_DEFS.pontus.warName!, province: 'asia', enemyStrength: 70, startedYear: -68, progress: 0, severity: 3 };
    s.world.wars = [w];
    expect(caught(s, w).find((c) => c.pid === 'armenia')).toEqual({ pid: 'armenia', foe: 'pontus', kin: true });
    s.year = -71;
    expect(caught(s, w).some((c) => c.pid === 'armenia')).toBe(false);
  });
});

describe('R436: a king Rome\'s legions put on his throne does not go over (H3: Caesar, Civil War 3.110; Dio 48.41.5)', () => {
  it('55–51 BC, Rome at war with the Parthians in Syria: Ptolemy XII, Hyrcanus and Malichus never go over', () => {
    let choices = 0;
    for (let k = 1; k <= 40; k++) {
      const s = game('catiline');
      reroll(s, k);
      const war = carrhae();
      const raid: War = { id: 'wr', name: POWER_DEFS.parthia.warName!, province: 'syria', enemyStrength: 60, startedYear: -51, progress: 0, severity: 3 };
      for (let y = -55; y <= -51; y++) {
        for (let m = 0; m < 12; m++) {
          if (y === -54) war.chapter = 1;
          s.world.wars = y < -53 || (y === -53 && m < 6) ? [war] : y === -51 ? [raid] : []; // Carrhae, June 53 BC; Pacorus in Syria, 51 BC
          month(s, y, m);
          for (const pid of ['ptolemies', 'judaea', 'nabataeans']) {
            expect(atWarWithRome(s, pid), `${k}: ${pid} ${y}/${m}`).toBe(false);
            expect(s.sflags[`frOver_${pid}`]).toBeUndefined();
            for (const c of caught(s, war)) if (c.pid === pid) expect(faithOdds(s, war, pid, c.foe, c.kin).over).toBe(0);
          }
        }
      }
      choices += Object.keys(s.sflags).filter((x) => /^fides_w[cr]_(ptolemies|judaea|nabataeans)$/.test(x)).length;
      expect(texts(s).some((t) => /^(Ptolemy XII of Egypt|Cleopatra VII of Egypt|Hyrcanus II of Judaea|Malichus I of the Nabataeans) goes over/.test(t))).toBe(false);
    }
    // the courts were caught and chose (keep faith or sit still), or the rule would prove nothing
    expect(choices).toBeGreaterThan(40);
  });

  it('a king held by his history says why when he keeps faith', () => {
    const s = game('catiline');
    seen(s);
    s.year = -54; s.month = 1; seen(s);
    s.world.wars = [carrhae({ chapter: 1 })];
    foreignOf(s, 'ptolemies').attitude = 60;
    delete foreignOf(s, 'ptolemies').friend; // no guest-friend of yours at the court: it chooses off-screen
    let line = '';
    for (let k = 1; k <= 40 && !line; k++) {
      const t: GameState = JSON.parse(JSON.stringify(s));
      reroll(t, k);
      foreignWarsMonthly(t);
      line = texts(t).find((x) => /^Ptolemy XII of Egypt keeps faith with Rome/.test(x)) ?? '';
    }
    expect(line).toContain('Gabinius\' legions put the king back on his throne, and their men stay in Alexandria');
  });
});

describe('R436: a fallen king chooses nothing (H4)', () => {
  it('AD 106: Sarmizegetusa falls in June; Decebalus neither keeps faith nor chooses in Rome\'s war with the Sarmatians', () => {
    for (let k = 1; k <= 20; k++) {
      const s = game('trajan');
      reroll(s, k);
      const sw = sarmatians();
      s.world.wars = [dacia({ chapter: 3 }), sw];
      for (let m = 0; m < 12; m++) {
        if (m === 5) s.world.wars = [sw]; // the Dacian war ends with the king's death
        month(s, 106, m);
        expect(caught(s, sw).some((c) => c.pid === 'dacians')).toBe(false);
      }
      expect(s.sflags[choiceKey('ws', 'dacians')]).toBeUndefined();
      expect(texts(s).some((t) => /^Decebalus of Dacia (keeps faith|sits still|goes over)/.test(t))).toBe(false);
    }
  });

  it('the rule: a kingdom gone or in its last year, a king whose heir is not yet heard of, a king just at war with Rome', () => {
    const s = game('trajan');
    s.year = 103; s.month = 3; seen(s);
    expect(canChoose(s, 'dacians')).toBe(true);
    s.year = 106;
    expect(canChoose(s, 'dacians')).toBe(false); // Dacia becomes a province this year
    s.year = 103;
    foreignOf(s, 'dacians').gone = true;
    expect(canChoose(s, 'dacians')).toBe(false);
    delete foreignOf(s, 'dacians').gone;
    foreignOf(s, 'dacians').rulerSeen = 'Duras';
    expect(canChoose(s, 'dacians')).toBe(false); // the old king's end is told, the new one's not yet
    foreignOf(s, 'dacians').rulerSeen = 'Decebalus';
    const now = s.year * 12 + s.month;
    s.flags.frWar_dacians = now - QUIET_MONTHS;
    expect(canChoose(s, 'dacians')).toBe(false);
    s.flags.frWar_dacians = now - QUIET_MONTHS - 1;
    expect(canChoose(s, 'dacians')).toBe(true);
    s.world.wars = [dacia()];
    expect(canChoose(s, 'dacians')).toBe(false);
    // the Roxolani bind themselves to Decebalus' war, never Decebalus to theirs
    s.world.wars = [sarmatians({ startedYear: 103 })];
    expect(binding(s, 'sarmatians', 'dacians')?.id).toBe('roxolani_decebalus');
    expect(binding(s, 'dacians', 'sarmatians')).toBeUndefined();
  });
});

describe('R436: the bond\'s line comes before what it binds (53 BC: Plutarch, Crassus 19, 22, 33)', () => {
  // Round 451: the wedding comes after Carrhae (June 53 BC: data/alliances.ts `after`), not with the year. While the war
  // burns and the battle waits there is no wedding and Armenia's choice as a neighbour stands; the battle is told, then
  // the wedding; and in Rome's next war with Parthia (Pacorus in Syria, 51 BC: Dio 40.28–29) Artavasdes chooses as kin.
  it('Artavasdes, a neighbour who could not go over in 54 BC, chooses as Parthia\'s kin only after Carrhae and the wedding', () => {
    let overs = 0;
    for (let k = 1; k <= 30; k++) {
      const s = game('catiline');
      reroll(s, k);
      const war = carrhae({ chapter: 1 });
      s.world.wars = [war];
      delete foreignOf(s, 'armenia').friend;
      for (let m = 0; m < 12; m++) {
        month(s, -54, m);
        expect(s.sflags.frOver_armenia).toBeUndefined(); // he keeps the peace Tigranes made with Pompey
      }
      const as54 = s.sflags[choiceKey('wc', 'armenia')];
      expect(['keep', 'still']).toContain(as54);
      expect(s.sflags[`${choiceKey('wc', 'armenia')}_nb`]).toBe('1');
      // January to May 53 BC: Carrhae waits, and the wedding with it; he stays a neighbour who has chosen
      for (let m = 0; m < 5; m++) {
        month(s, -53, m);
        expect(texts(s), `${k}: 53 BC/${m}`).not.toContain(BY_ID.pacorus_wedding.how);
        expect(binding(s, 'armenia', 'parthia')).toBeUndefined();
        expect(s.sflags[choiceKey('wc', 'armenia')]).toBe(as54);
        expect(s.sflags[`${choiceKey('wc', 'armenia')}_nb`]).toBe('1');
      }
      // June 53 BC: Carrhae is lost, and the wedding is told after it, the same month
      const n = s.log.length;
      s.year = -53; s.month = 5;
      applyChapter(s, war, HIST_BY_ID.carrhae.chapters[1], false, 'Crassus', true);
      month(s, -53, 5);
      const june = texts(s).slice(n);
      const fell = june.findIndex((t) => t.startsWith('Carrhae: '));
      expect(fell).toBeGreaterThanOrEqual(0);
      expect(june.indexOf(BY_ID.pacorus_wedding.how), june.join('\n')).toBeGreaterThan(fell);
      expect(binding(s, 'armenia', 'parthia')?.id).toBe('pacorus_wedding');
      for (let m = 6; m < 12; m++) month(s, -53, m);
      for (let m = 0; m < 12; m++) month(s, -52, m);
      // 51 BC: Parthian raiders in Syria; Artavasdes is caught as kin, and chooses once, after the wedding's line
      foreignOf(s, 'armenia').attitude = 20;
      const r = s.log.length;
      s.world.wars = [{ id: 'wr', name: POWER_DEFS.parthia.warName!, province: 'syria', enemyStrength: 60, startedYear: -51, progress: 0, severity: 3 }];
      for (let m = 0; m < 12; m++) month(s, -51, m);
      const lines = texts(s).slice(r);
      const now = s.sflags[choiceKey('wr', 'armenia')];
      expect(['keep', 'still', 'over']).toContain(now);
      expect(s.sflags[`${choiceKey('wr', 'armenia')}_nb`]).toBeUndefined(); // he chose as kin
      const said = lines.find((t) => /^Artavasdes II of Armenia (keeps faith with Rome|sits still in Rome's war|goes over to Orodes II of Parthia)/.test(t));
      expect(said, lines.join('\n')).toBeTruthy();
      if (now !== 'keep') expect(said).toContain('he is kin to Orodes II of Parthia');
      if (now === 'over') { overs++; expect(atWarWithRome(s, 'armenia')).toBe(true); }
      expect(texts(s).filter((t) => t === BY_ID.pacorus_wedding.how).length).toBe(1);
    }
    expect(overs).toBeGreaterThan(3);
  });
});

describe('R436: the patron\'s letter (fides_regum): short hints, the odds they state are the odds that happen (H8)', () => {
  const setUp = (pid: 'ptolemies' | 'armenia') => {
    const s = game('catiline');
    s.year = pid === 'armenia' ? -53 : -54; s.month = 3; seen(s);
    s.world.wars = [carrhae({ chapter: 1 })];
    if (pid === 'armenia') s.flags.fbOn_pacorus_wedding = -53;
    const cmd: Command = { province: 'syria', legions: 2, loyalty: 60, untilYear: -52, extorted: 0 };
    s.player.command = cmd;
    player(s).senator = true; player(s).dignitas = 20;
    s.player.influence = 30; s.player.money = 50_000;
    foreignOf(s, pid).attitude = 10;
    foreignOf(s, pid).you = 20;
    const ctx = { war: 'wc', pid, foe: 'parthia', kin: pid === 'armenia' ? 1 : 0, kind: 'governor', o: 0 };
    s.sflags[choiceKey('wc', pid)] = 'asked';
    s.pending = [{ eventId: 'fides_regum', ctx }];
    return { s, ctx };
  };
  const parse = (h: string, after = 0) => {
    const m = h.slice(after).match(/he keeps faith (\d+)%, sits still (\d+)%, goes over (\d+)%/i)!;
    return { keep: Number(m[1]) / 100, still: Number(m[2]) / 100, over: Number(m[3]) / 100 };
  };

  for (const pid of ['ptolemies', 'armenia'] as const) {
    it(`${pid}: every option's hint is its odds and its own cost, and the effects keep to them`, () => {
      const { s, ctx } = setUp(pid);
      const ev = EVENTS.fides_regum;
      expect(ev.valid!(s, ctx)).toBe(true);
      const body = ev.text(s, ctx);
      // what each choice brings is told once, in the letter itself
      expect(body.split('If he keeps faith').length - 1).toBe(1);
      if (pid === 'ptolemies') expect(body).toContain('He will not go over: Gabinius\' legions put the king back on his throne');
      else expect(body).toContain(`If he goes over, his people are at war with Rome until the war ends and the enemy's strength +${overStrength(s, pid)}`);
      const N = 400;
      for (let i = 0; i < 4; i++) {
        const o = ev.options[i];
        const hint = String(o.hint!(s, ctx));
        expect(o.blocked?.(s, ctx) ?? null).toBeNull();
        expect(hint.length, hint).toBeLessThan(230);
        expect(hint).not.toMatch(/regard|attitude|If he sits still|gifts/);
        let want: { keep: number; still: number; over: number };
        if (i === 1) {
          const ps = Number(hint.match(/Oratory check (\d+)%/)![1]) / 100;
          const yes = parse(hint), no = parse(hint, hint.indexOf('if it refuses'));
          want = { keep: ps * yes.keep + (1 - ps) * no.keep, still: ps * yes.still + (1 - ps) * no.still, over: ps * yes.over + (1 - ps) * no.over };
        } else want = parse(hint);
        if (pid === 'ptolemies') expect(want.over).toBe(0);
        else expect(want.over).toBeGreaterThan(0);
        if (i === 2) expect(hint.includes('Dignitas')).toBe(pid === 'armenia');
        const got = { keep: 0, still: 0, over: 0 };
        for (let k = 1; k <= N; k++) {
          const t: GameState = JSON.parse(JSON.stringify(s));
          reroll(t, k);
          const inf = t.player.influence, money = t.player.money, dig = player(t).dignitas, you = t.foreign![pid].you!, att = t.foreign![pid].attitude;
          const es = t.world.wars[0].enemyStrength;
          const text = o.effect(t, ctx);
          const ch = t.sflags[choiceKey('wc', pid)] as 'keep' | 'still' | 'over';
          got[ch]++;
          expect(t.foreign![pid].you! - you).toBe(OUTCOME[ch].regard);
          expect(t.foreign![pid].attitude - att).toBe(OUTCOME[ch].attitude);
          if (ch === 'over') expect(t.world.wars[0].enemyStrength - es).toBe(overStrength(s, pid));
          else expect(t.world.wars[0].enemyStrength).toBe(es);
          if (i === 0) expect(t.player.influence).toBe(inf - LETTER.influence);
          if (i === 1) expect(player(t).dignitas - dig).toBe(/votes nothing/.test(text) ? SENATE.failDignitas : 0);
          if (i === 2) {
            expect(t.player.money - money).toBe(ch === 'keep' ? -PROMISE.money : 0);
            expect(player(t).dignitas - dig).toBe(ch === 'over' ? PROMISE.overDignitas : 0);
          }
          if (i === 3) { expect(t.player.money).toBe(money); expect(t.player.influence).toBe(inf); }
        }
        if (pid === 'ptolemies') expect(got.over).toBe(0);
        for (const c of ['keep', 'still', 'over'] as const) expect(Math.abs(got[c] / N - want[c]), `option ${i} ${c}: ${got[c] / N} vs ${want[c]}`).toBeLessThan(0.07);
      }
    });
  }

  it('the letter lapses when the court can no longer choose: its kingdom gone, or its king at war with Rome', () => {
    const { s, ctx } = setUp('ptolemies');
    expect(EVENTS.fides_regum.valid!(s, ctx)).toBe(true);
    s.world.wars.push({ id: 'wx', name: POWER_DEFS.ptolemies.warName!, province: 'syria', enemyStrength: 40, startedYear: -54, progress: 0, severity: 2 });
    expect(EVENTS.fides_regum.valid!(s, ctx)).toBe(false);
    s.world.wars = s.world.wars.filter((w) => w.id !== 'wx');
    foreignOf(s, 'ptolemies').gone = true;
    expect(EVENTS.fides_regum.valid!(s, ctx)).toBe(false);
  });
});
