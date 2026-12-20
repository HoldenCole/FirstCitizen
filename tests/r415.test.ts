import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { CAUSAE, WILLS, holds, testamentaMonthly, type Causa } from '../src/engine/testamenta';
import { HIST_BY_ID, HIST_GENERALS } from '../src/data/histwars';
import { HIST_WAR_POWER, foreignOf } from '../src/engine/foreignState';
import { histWarsMonthly } from '../src/engine/histwars';
import { foreignMonthly } from '../src/engine/foreign';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { EVENTS } from '../src/engine/events';
import type { GameState, Person } from '../src/engine/types';

const W = WILLS;
const C = (id: string): Causa => CAUSAE.find((c) => c.id === id)!;
/** The start date a cause is played from: its men are seated there ('catiline' for Clodius and Cato). */
const scenarioFor = (year: number) => (year <= -92 ? 'gracchi' : year <= -64 ? 'social' : 'catiline');
const man = (s: GameState, keys: string[]): Person | undefined => Object.values(s.people).find((p) => p.alive && !!p.hist && keys.includes(p.hist) && !s.families[p.familyId]?.isPlayer);

/** A senator in Rome in the cause's year, before its month. */
function senator(c: Causa, seed = 5): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: scenarioFor(c.year) } as never);
  s.year = c.year; s.month = 0; s.pending = []; s.log = [];
  const pc = s.people[s.playerId];
  pc.senator = true; pc.exiled = false; pc.alive = true; pc.dignitas = 40;
  s.player.inRome = true; s.player.money = 100_000; s.player.command = undefined; s.player.staffPost = undefined; s.player.post = undefined;
  if (c.war && !s.world.wars.some((w) => w.hist === c.war)) s.world.wars.push({ id: 'w_t', name: 'Mithridates and Tigranes', province: 'asia', enemyStrength: 80, startedYear: c.year - 7, progress: 20, severity: 3, hist: c.war, chapter: 5 });
  return s;
}
const runYear = (s: GameState) => { for (let m = 0; m < 12; m++) { s.month = m; testamentaMonthly(s); } };
const pick = (s: GameState, id: string, i: number) => EVENTS[id].options[i].effect(s, {});

describe('Round 415: the kings\' wills and Pompey\'s commands', () => {
  it('each cause comes once, in its year, to a senator in Rome, and no line is logged for him', () => {
    for (const c of CAUSAE) {
      const s = senator(c);
      expect(holds(s, c), c.id).toBe(true);
      runYear(s);
      expect(s.pending.filter((p) => p.eventId === c.id).length, c.id).toBe(1);
      expect(EVENTS[c.id].valid!(s, {}), c.id).toBe(true);
      expect(s.log.some((l) => c.away && l.text === c.away), c.id).toBe(false);
      runYear(s); s.year++; runYear(s);
      expect(s.pending.filter((p) => p.eventId === c.id).length, c.id).toBe(1);
      const early = senator(c); early.year--; runYear(early);
      expect(early.pending.filter((p) => p.eventId === c.id).length, c.id).toBe(0);
    }
  });

  it('a man not in the House hears the line instead, once; a senator away with an army hears it too', () => {
    for (const c of CAUSAE.filter((x) => x.away)) {
      const s = senator(c);
      s.people[s.playerId].senator = false;
      runYear(s); runYear(s);
      expect(s.pending.length, c.id).toBe(0);
      expect(s.log.filter((l) => l.text === c.away && l.kind === 'world').length, c.id).toBe(1);
      const away = senator(c);
      away.player.inRome = false;
      runYear(away);
      expect(away.pending.length, c.id).toBe(0);
      expect(away.log.filter((l) => l.text === c.away).length, c.id).toBe(1);
    }
  });

  it('the Bithynian will is the House\'s scene or the world\'s line, never both', () => {
    const c = C('tst_bithynia');
    const s = senator(c);
    for (let m = 0; m < 12; m++) { s.month = m; testamentaMonthly(s); foreignMonthly(s); }
    expect(s.pending.filter((p) => p.eventId === 'tst_bithynia').length).toBe(1);
    const news = FOREIGN_NEWS.find((n) => n.id === 'nicomedes_will')!;
    expect(s.log.some((l) => l.text === news.text)).toBe(false);
    // a man outside the House reads the world's line, and gets no scene
    const out = senator(c, 9);
    out.people[out.playerId].senator = false;
    for (let m = 0; m < 12; m++) { out.month = m; testamentaMonthly(out); foreignMonthly(out); }
    expect(out.pending.some((p) => p.eventId === 'tst_bithynia')).toBe(false);
    expect(out.log.filter((l) => l.text === news.text).length).toBe(1);
  });

  it('no cause without its people, its men, its war, or in a civil war', () => {
    const cyp = senator(C('tst_cyprus'));
    man(cyp, ['clodius'])!.alive = false;
    runYear(cyp);
    expect(cyp.pending.length).toBe(0);
    expect(cyp.log.some((l) => l.text === C('tst_cyprus').away)).toBe(false);
    const gab = senator(C('tst_gabinia'));
    for (const p of Object.values(gab.people)) if (p.hist === 'pompey' || p.hist === 'pompey_m') p.alive = false;
    runYear(gab);
    expect(gab.pending.length).toBe(0);
    const man66 = senator(C('tst_manilia'));
    man66.world.wars = man66.world.wars.filter((w) => w.hist !== 'lucullus');
    runYear(man66);
    expect(man66.pending.length).toBe(0);
    const bit = senator(C('tst_bithynia'));
    foreignOf(bit, 'bithynia').gone = true;
    runYear(bit);
    expect(bit.pending.length).toBe(0);
    const cw = senator(C('tst_cyrene'));
    cw.era = 'civil_war';
    runYear(cw);
    expect(cw.pending.length).toBe(0);
  });

  it('every choice does what its hint says', () => {
    // Cyrene
    let s = senator(C('tst_cyrene'));
    let d0 = s.people[s.playerId].dignitas; let a0 = foreignOf(s, 'ptolemies').attitude;
    pick(s, 'tst_cyrene', 0);
    expect(s.people[s.playerId].dignitas - d0).toBe(W.cyrFreeDig);
    expect(foreignOf(s, 'ptolemies').attitude - a0).toBe(W.cyrFreeAtt);
    expect(EVENTS.tst_cyrene.options[0].hint!(s, {})).toBe(`Dignitas +${W.cyrFreeDig}; Egypt's attitude to Rome +${W.cyrFreeAtt}`);
    s = senator(C('tst_cyrene'));
    const t0 = s.world.treasury;
    pick(s, 'tst_cyrene', 2);
    expect(s.world.treasury - t0).toBe(W.cyrLands);
    // Bithynia
    s = senator(C('tst_bithynia'));
    a0 = foreignOf(s, 'pontus').attitude;
    const r = String(pick(s, 'tst_bithynia', 0));
    expect(foreignOf(s, 'pontus').attitude - a0).toBe(W.bitTakeAtt);
    expect(r).toContain(`Pontus's attitude to Rome ${W.bitTakeAtt < 0 ? '−' : '+'}${Math.abs(W.bitTakeAtt)}`);
    s = senator(C('tst_bithynia'));
    const y0 = foreignOf(s, 'pontus').you ?? 0; d0 = s.people[s.playerId].dignitas;
    pick(s, 'tst_bithynia', 1);
    expect((foreignOf(s, 'pontus').you ?? 0) - y0).toBe(W.bitBoyRegard);
    expect(s.people[s.playerId].dignitas - d0).toBe(W.bitBoyDig);
    // the Gabinian law: Pompey's opinion and the grain
    s = senator(C('tst_gabinia'));
    const pom = man(s, ['pompey', 'pompey_m'])!;
    pom.opinion = 0; const g0 = s.world.grain;
    const hint = String(EVENTS.tst_gabinia.options[0].hint!(s, {}));
    pick(s, 'tst_gabinia', 0);
    expect(pom.opinion).toBe(W.gabFor);
    expect(s.world.grain - g0).toBe(W.gabForGrain);
    expect(hint).toContain(`Pompey's opinion of you +${W.gabFor}`);
    expect(hint).toContain(`grain +${W.gabForGrain}`);
    s = senator(C('tst_gabinia'));
    const pom2 = man(s, ['pompey', 'pompey_m'])!; pom2.opinion = 0;
    pick(s, 'tst_gabinia', 1);
    expect(pom2.opinion).toBe(W.gabAgainst);
    // the Manilian law
    s = senator(C('tst_manilia'));
    const pom3 = man(s, ['pompey', 'pompey_m'])!; pom3.opinion = 0; d0 = s.people[s.playerId].dignitas;
    pick(s, 'tst_manilia', 1);
    expect(pom3.opinion).toBe(W.manLucPompey);
    expect(s.people[s.playerId].dignitas - d0).toBe(W.manLucDig);
    // Cyprus: Clodius and Cato
    s = senator(C('tst_cyprus'));
    const clo = man(s, ['clodius'])!; const cato = man(s, ['cato'])!; clo.opinion = 0; cato.opinion = 0;
    pick(s, 'tst_cyprus', 1);
    expect(clo.opinion).toBe(W.cypCatoClodius);
    expect(cato.opinion).toBe(W.cypCato);
    s = senator(C('tst_cyprus'));
    const clo2 = man(s, ['clodius'])!; clo2.opinion = 0;
    pick(s, 'tst_cyprus', 0);
    expect(clo2.opinion).toBe(W.cypAgainstClodius);
  });

  it('Lucullus\' war: dated chapters, the right generals, fought against Pontus, and it breaks out in 74 or 73 BC', () => {
    const def = HIST_BY_ID.lucullus;
    expect(def).toBeDefined();
    const years = def.chapters.map((ch) => ch.year!);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    expect(years[0]).toBe(-74);
    expect(def.chapters.at(-1)!.final).toBe(true);
    expect(HIST_GENERALS['lucullus.lycus']).toEqual(['pompey', 'pompey_m']);
    expect(HIST_WAR_POWER.lucullus).toBe('pontus');
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'social' } as never);
      s.world.wars = [];
      for (const y of [-74, -73]) {
        s.year = y;
        for (let m = 0; m < 12; m++) { s.month = m; histWarsMonthly(s); }
      }
      expect(['-74', '-73'], String(seed)).toContain(s.sflags.hw_lucullus);
      expect(s.world.wars.some((w) => w.hist === 'lucullus' && w.province === 'asia'), String(seed)).toBe(true);
    }
  });

  it('the world hears of Syria, Mithridates\' death, the Temple and Cato\'s return in their years', () => {
    const want: Record<string, number> = { seleucids_end: -64, mithridates_dies: -63, pompey_temple: -63, cato_cyprus: -56 };
    for (const [id, year] of Object.entries(want)) {
      const n = FOREIGN_NEWS.find((x) => x.id === id)!;
      expect(n.year, id).toBe(year);
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 3, scenario: year < -63 ? 'social' : 'catiline' } as never);
      s.year = year; s.log = [];
      for (let m = 0; m < 12; m++) { s.month = m; foreignMonthly(s); }
      expect(s.log.filter((l) => l.text === n.text).length, id).toBe(1);
    }
  });
});
