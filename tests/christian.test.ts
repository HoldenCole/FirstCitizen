import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { endMonth, performAction } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { botMonth } from '../src/sim/bots';
import { isChristian } from '../src/engine/religionState';
import { christianMonthly, churchRank } from '../src/engine/christianEmpire';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** a Christian player: keeps the faith, serves the Church, takes orders */
const CHOICE: Record<string, number> = { intro_faith: 1, decian_libellus: 2, great_sacrifice: 2, traditor: 1, ordination: 0, bishop_election: 0, nicaea: 0, edict_milan: 2, christian_denounced: 1 };

function pickFor(s: ReturnType<typeof createNewGame>, id: string): number {
  if (id === 'decian_libellus' || id === 'great_sacrifice') return s.player.money >= 6000 ? 2 : 3;
  if (id === 'christian_denounced') return s.player.money >= 5000 ? 1 : 2;
  if (id === 'bishop_election') return s.player.money >= 15_000 ? 1 : 0;
  if (id === 'edict_milan') return s.player.money >= 5000 ? 2 : 1;
  if (id === 'imperial_vows') return 2;
  return CHOICE[id] ?? 0;
}

function christianMonth(s: ReturnType<typeof createNewGame>): void {
  if (isChristian(s)) performAction(s, 'serve_church');
  endMonth(s);
  // answer this month's events as a Christian would; elsewhere the first option that is allowed
  for (let i = 0; i < 20 && s.pending[0] && !s.gameOver; i++) {
    const before = s.pending.length, first = s.pending[0];
    const want = pickFor(s, first.eventId);
    for (const o of [want, 0, 1, 2, 3, 4]) { resolveEvent(s, o); if (s.pending[0] !== first || s.pending.length !== before) break; }
    if (s.pending[0] === first) s.pending.shift();
  }
}

describe('the Christian centuries', () => {
  it('the edict of Milan waits for the spring of 313, and a death in prison reads cleanly', () => {
    const c = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 3, scenario: 'constantine' });
    c.pending = [];
    c.flags.hb_abdication = 1; c.flags.hb_maxentius = 1; c.flags.hb_constantineMarch = 1;
    c.era = 'principate'; c.princepsId = c.sflags.pretender; // Constantine has won Rome at the Milvian Bridge
    c.year = 312; c.month = 11;
    christianMonthly(c);
    expect(c.flags.edictMilan).toBeUndefined();
    c.year = 313; c.month = 1;
    christianMonthly(c);
    expect(c.flags.edictMilan).toBe(1);
    // a player's death is told as "dies <cause>" and "is dead at 50, <cause>": no cause starts with a space
    const dir = join(__dirname, '../src/engine');
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts'))) expect(readFileSync(join(dir, f), 'utf8'), f).not.toMatch(/playerDies\(s, ['`"] /);
  });
  it('the late-Empire openings start in their history', () => {
    const d = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 3, scenario: 'decius' });
    expect(d.flags.persecution).toBe(1);
    expect(d.world.wars.some((w) => w.hist === 'goths')).toBe(true);
    expect(d.people[d.princepsId!].hist).toBe('decius');
    const c = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 3, scenario: 'constantine' });
    expect(c.flags.toleration).toBe(1);
    expect(c.people[c.sflags.pretender].hist).toBe('constantine');
    // rulers are not seated twice by the list of famous men
    expect(Object.values(c.people).filter((p) => p.alive && p.cognomen === 'Constantinus').length).toBe(1);
  });

  it('persecution comes and goes, and Constantine can win under the sign', () => {
    let decianEnded = 0, decianGone = 0, decianEndedWithHim = 0, constantineWon = 0, milan = 0, milvian = 0, libelli = 0, toleration = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const d = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'decius' });
      for (let m = 0; m < 36 && !d.gameOver; m++) { if (d.pending.some((e) => e.eventId === 'decian_libellus')) libelli++; botMonth(d, 'careerist'); }
      if (!d.flags.persecution) decianEnded++;
      // the edict dies with Decius (Abritus, June 251), and he falls there unless Rome wins that day
      const deciusReigns = !!d.princepsId && d.people[d.princepsId]?.hist === 'decius';
      if (!deciusReigns) { decianGone++; if (!d.flags.persecution) decianEndedWithHim++; }
      const g = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'diocletian' });
      for (let m = 0; m < 12 * 10 && !g.gameOver; m++) botMonth(g, 'careerist');
      if (g.flags.toleration && !g.flags.persecution) toleration++;
      const c = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'constantine' });
      for (let m = 0; m < 12 * 4 && !c.gameOver; m++) botMonth(c, 'careerist');
      if (c.flags.milvian) milvian++;
      if (c.princepsId && c.people[c.princepsId].hist === 'constantine') constantineWon++;
      if (c.flags.edictMilan) milan++;
    }
    console.log({ libelli, decianEnded, decianGone, toleration, milvian, constantineWon, milan });
    expect(libelli).toBeGreaterThan(0);
    expect(decianGone).toBeGreaterThan(1);
    expect(decianEndedWithHim).toBe(decianGone);
    expect(toleration).toBeGreaterThan(3);
    expect(milvian).toBeGreaterThan(3);
    expect(constantineWon).toBeGreaterThan(1);
    expect(milan).toBe(constantineWon);
  }, 300_000);

  it('a Christian can rise in the Church', () => {
    const ranks: number[] = [];
    let confessors = 0, martyrs = 0, nicaea = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'novus', seed: 10 + seed, scenario: seed % 2 ? 'constantine' : 'diocletian', faith: 'christian' });
      for (let m = 0; m < 12 * 25 && !s.gameOver; m++) {
        christianMonth(s);
      }
      if (s.flags.confessor) confessors++;
      if (s.player.houseHistory.some((h) => h.includes('Nicaea'))) nicaea++;
      if (s.player.houseHistory.some((h) => h.includes('martyr') || h.includes('confessor'))) martyrs++;
      ranks.push(isChristian(s) ? churchRank(s) : -1);
    }
    console.log({ ranks, confessors, martyrs, nicaea });
    expect(ranks.filter((r) => r >= 2).length).toBeGreaterThan(1);
  }, 300_000);
});
