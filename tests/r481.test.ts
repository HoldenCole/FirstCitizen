// Round 481: History holds unless he moves it. A day of a dated great war (data/histwars.ts) that the player has no
// hand in goes as history went it (`history` on every chapter); where he has a hand (his place in that army's line, a
// century of it, its general's staff, a king's counsel he weighed) Rome's odds are anchored on history, moved by his
// part, and told him before the day; a war history won is not lost before its date, whatever he loses in it; and what
// he changes, the world remembers (data/histwars.ts asHistory: the Zama lines of data/arbitria.ts, engine/balneae.ts
// and engine/abroad.ts). Review 36 (K1, K13): in fifteen 218 BC lives Rome lost the Metaurus in 11, lost Zama at the
// first try in 8 and the whole war in 6, and a lost Zama refought was told twice in a month.
import { describe, expect, it, vi } from 'vitest';
import type { GameState, LogEntry, War } from '../src/engine/types';

// The bot lives below keep the player out of every dated great war's armies and councils: before each month's wars are
// fought (engine/turn.ts endMonth) he is taken off the staff and out of the ranks of any army fighting one, and any
// king's counsel he weighed is forgotten. Nothing else of his life is touched.
const hands = vi.hoisted(() => ({
  on: false,
  /** months the strip ran (the mock below is in force) */
  months: 0,
  strip(s: GameState): void {
    hands.months++;
    for (const w of s.world.wars) {
      if (!w.hist) continue;
      if (s.player.staffPost?.province === w.province) s.player.staffPost = undefined;
      if (s.player.post?.province === w.province) s.player.post = undefined;
      if (s.player.soldier && (s.player.soldier.province === w.province || (w.hist === 'hannibal' && s.player.soldier.province === 'africa'))) s.player.soldier.province = 'sardinia';
    }
    for (const k of Object.keys(s.flags)) if (k.startsWith('rcs_')) delete s.flags[k];
    delete s.flags.cannaeArmy; // the young officers who rode out to Cannae (engine/arcCannae.ts)
    delete s.flags.cannAfrica; // the legions of Cannae that crossed to Africa (engine/cannenses.ts)
  },
}));
vi.mock('../src/engine/turn', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../src/engine/turn')>();
  return { ...mod, endMonth: (s: GameState, vote?: 'for' | 'against' | 'abstain') => { if (hands.on) hands.strip(s); return mod.endMonth(s, vote); } };
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { botMonth } from '../src/sim/bots';
import { EVENTS } from '../src/engine/events';
import { nextRandom } from '../src/engine/rng';
import { absMonth } from '../src/engine/courts';
import { HAND, handIn, histWarsMonthly, npcChapterOdds } from '../src/engine/histwars';
import { HIST_BY_ID, HIST_WARS, asHistory } from '../src/data/histwars';
import { WAR_ENDS } from '../src/data/peaces';
import { ENDURE_FLOOR, endCome, paxOf, peaceable, termsWar } from '../src/engine/paxSenatus';
import { precedents } from '../src/engine/abroad';
import { monthlyWars } from '../src/engine/military';

const readSource = (rel: string): string => readFileSync(join(__dirname, '..', rel), 'utf8');
const BGS = ['nobilis', 'plebs', 'novus', 'patrician', 'miles'] as const;
const start = (background: string, seed: number, scenario = 'hannibal'): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario } as never);
const hannibalWar = (s: GameState): War => s.world.wars.find((w) => w.hist === 'hannibal')!;
const chapterAt = (hw: string, id: string): number => HIST_BY_ID[hw].chapters.findIndex((c) => c.id === id);
const copy = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
const reroll = (s: GameState, k: number) => { s.rng = (k * 2654435761) >>> 0 || 1; };
/** The calendar turns, as engine/turn.ts turns it after the month's business. */
const tick = (s: GameState) => { s.month++; if (s.month > 11) { s.month = 0; s.year += 1; } };
/** The next roll fails, whatever its odds (a chapter's check is never above 95%). */
function failNext(s: GameState): void {
  for (let r = 1; r < 100_000; r++) if (nextRandom({ rng: r } as GameState) > 0.96) { s.rng = r; return; }
  throw new Error('no seed');
}
/** A bot life run to the given year, every line of its log kept (the log itself keeps only its last 600). */
function live(background: string, seed: number, scenario: string, until: number): { s: GameState; told: LogEntry[] } {
  const s = start(background, seed, scenario);
  const told: LogEntry[] = [...s.log];
  hands.on = true;
  hands.months = 0;
  try {
    for (let guard = 0; s.year < until && !s.gameOver && guard < 400; guard++) {
      const last = s.log[s.log.length - 1];
      botMonth(s, 'careerist');
      told.push(...s.log.slice(last ? s.log.lastIndexOf(last) + 1 : 0));
    }
  } finally { hands.on = false; }
  expect(hands.months).toBeGreaterThan(12); // the strip ran each month (engine/turn.ts endMonth, mocked above)
  return { s, told };
}
/** A line the player is given before a day he has a hand in (engine/histwars.ts handLine). */
const HAND_LINE = /^Before .+: .+\. Rome's odds: \d+%/;
/** The player commands Hannibal's war (his own chapters are his own scenes). */
function command(s: GameState, war: War): void {
  s.player.command = { province: war.province, legions: 4, loyalty: 60, untilYear: -195, war: war.id, extorted: 0 };
}

describe('R481: history\'s day for every chapter', () => {
  it('every chapter of every dated great war has the outcome history gave it, and the last agrees with the war\'s end', () => {
    for (const def of HIST_WARS) {
      for (const ch of def.chapters) expect(['won', 'lost'], `${def.id}.${ch.id}`).toContain(ch.history);
      const end = WAR_ENDS[def.id];
      const fin = def.chapters.find((c) => c.final) ?? def.chapters[def.chapters.length - 1];
      if (end) expect(fin.history === 'won', `${def.id}.${fin.id}`).toBe(end.won);
    }
    const day = (hw: string, ch: string) => HIST_BY_ID[hw].chapters.find((c) => c.id === ch)!.history;
    expect(['trebia', 'trasimene', 'cannae', 'delay', 'metaurus', 'zama'].map((c) => day('hannibal', c))).toEqual(['lost', 'lost', 'lost', 'won', 'won', 'won']);
    expect(['treaty', 'discipline', 'wall', 'fall'].map((c) => day('numantia', c))).toEqual(['lost', 'won', 'won', 'won']);
    expect(day('carrhae', 'carrhae')).toBe('lost');
    expect(day('goths', 'abritus')).toBe('lost');
    // each war's chapters carry the sources of history's day in a comment
    const src = readSource('src/data/histwars.ts');
    expect(src.match(/\/\/ History's day/g)?.length).toBe(src.match(/^ {4}chapters: \[/gm)?.length);
  });

  it('a chapter stands as history tells it until he fights it, or it goes the other way', () => {
    const s = start('nobilis', 4100);
    expect(asHistory(s, 'hannibal', 'zama')).toBe(true); // not yet fought
    s.sflags.hwc_hannibal_zama = 'won';
    expect(asHistory(s, 'hannibal', 'zama')).toBe(true); // won, by the man history gave it
    s.sflags.hwy_hannibal_zama = '1';
    expect(asHistory(s, 'hannibal', 'zama')).toBe(false); // won, by you in his place
    delete s.sflags.hwy_hannibal_zama;
    s.sflags.hwc_hannibal_zama = 'lost';
    expect(asHistory(s, 'hannibal', 'zama')).toBe(false); // lost
    expect(asHistory(s, 'hannibal', 'nowhere')).toBe(false);
  });
});

describe('R481: no hand, no change', () => {
  it('fifteen 218 BC lives with no hand in the war: the Metaurus and Zama won in their years, the war won, no terms', () => {
    for (let i = 0; i < 15; i++) {
      const seed = 4100 + i, bg = BGS[i % 5];
      const { s, told } = live(bg, seed, 'hannibal', -199);
      const who = `${bg} ${seed}`;
      const lines = told.map((l) => l.text);
      // he had no hand: no command in it, no place in its armies, no counsel
      expect(Object.keys(s.sflags).filter((k) => k.startsWith('hwy_hannibal_')), who).toEqual([]);
      expect(lines.filter((t) => HAND_LINE.test(t)), who).toEqual([]);
      // every day went as history went it
      for (const ch of HIST_BY_ID.hannibal.chapters) expect(s.sflags[`hwc_hannibal_${ch.id}`], `${who} ${ch.id}`).toBe(ch.history);
      expect(told.filter((l) => l.text.startsWith('The Metaurus:')).map((l) => l.year), who).toEqual([-207]);
      expect(told.filter((l) => l.text.startsWith('Zama:')).map((l) => l.year), who).toEqual([-202]);
      // and the war ends won
      expect(s.world.wars.some((w) => w.hist === 'hannibal'), who).toBe(false);
      expect(lines.some((t) => /^The war against Hannibal of Carthage in Italia ends in Roman victory\.|^PEACE: Carthage has taken the terms/.test(t)), who).toBe(true);
      expect(lines.some((t) => /DISASTER: Roman arms are defeated by Hannibal/.test(t)), who).toBe(false);
      // the House never takes Hannibal's terms
      expect(lines.some((t) => /PASSED: Accept Terms from Hannibal/.test(t)), who).toBe(false);
      expect(paxOf(s, 'carthage')?.kind, who).not.toBe('accepted');
    }
  }, 400_000);

  it('Numantia falls in 133 BC in a 140 BC life with no hand in the war', () => {
    const { s, told } = live('novus', 3621, 'gracchi', -132);
    expect(s.sflags.hw_numantia).toBeDefined(); // the war burned in this life
    expect(Object.keys(s.sflags).filter((k) => k.startsWith('hwy_numantia_'))).toEqual([]);
    for (const ch of HIST_BY_ID.numantia.chapters) expect(s.sflags[`hwc_numantia_${ch.id}`], ch.id).toBe(ch.history);
    const fall = told.filter((l) => l.text.startsWith('The Fall of Numantia:'));
    expect(fall.map((l) => l.year)).toEqual([-133]);
    expect(s.world.wars.some((w) => w.hist === 'numantia')).toBe(false);
    expect(told.some((l) => /holds out another winter/.test(l.text) && l.year > -133)).toBe(false);
  }, 200_000);
});

describe('R481: his hand moves the odds, and he is told them', () => {
  /** A miles of 207 BC in the line before the Metaurus, in October, when the war must fight it (dueByDate). */
  const metaurus = (rank = 0): { s: GameState; war: War } => {
    const s = start('miles', 4104);
    s.year = -207; s.month = 9; s.flags.hwYear = s.year; s.pending = []; s.log = [];
    s.world.militaryStrength = 55;
    const war = hannibalWar(s);
    war.chapter = chapterAt('hannibal', 'metaurus'); war.chapterAt = absMonth(s) - 6; war.progress = 30;
    s.player.soldier!.province = 'italia'; s.player.soldier!.rank = rank;
    s.player.staffPost = undefined; s.player.command = undefined;
    return { s, war };
  };
  const ch = (id: string) => HIST_BY_ID.hannibal.chapters.find((c) => c.id === id)!;

  it('a soldier in the ranks is told Rome\'s odds before the day and in his own scene, and they come true', () => {
    const { s, war } = metaurus();
    expect(handIn(s, war, ch('metaurus'))).toEqual({ seat: 'ranks', counsel: 0 });
    expect(npcChapterOdds(s, war, ch('metaurus'))).toBeCloseTo(HAND.history + HAND.ranks, 6);
    const base = copy(s);
    histWarsMonthly(s);
    const before = s.log.map((l) => l.text).find((t) => t.startsWith('The Metaurus. '));
    expect(before).toMatch(/^The Metaurus\. You stand in the line under .+\. Rome's odds: 88% \(your place in the line \+3%\)\.$/);
    const fight = s.pending.find((p) => p.eventId === 'soldier_fight')!;
    expect(fight.ctx.odds).toBe(88);
    expect(EVENTS.soldier_fight.text(s, fight.ctx)).toContain('Rome\'s odds today: 88% (your place in the line +3%).');
    for (const o of EVENTS.soldier_fight.options) if (!o.blocked?.(s, fight.ctx)) expect(o.hint!(s, fight.ctx)).toMatch(/\d/);
    // the odds are the odds the day is rolled at
    let won = 0;
    const n = 300;
    for (let k = 1; k <= n; k++) {
      const t = copy(base); reroll(t, k);
      histWarsMonthly(t);
      if (t.sflags.hwc_hannibal_metaurus === 'won') won++;
    }
    expect(won / n).toBeGreaterThan(0.88 - 0.06);
    expect(won / n).toBeLessThan(0.88 + 0.06);
  });

  it('his place moves them: the line least, a century more, the general\'s staff more again; a counsel by its own shift', () => {
    const odds = (s: GameState, war: War) => Math.round(npcChapterOdds(s, war, ch('metaurus')) * 100);
    const r = metaurus();
    const c = metaurus(3);
    const st = metaurus();
    st.s.player.soldier = undefined;
    st.s.player.staffPost = { governorId: 'x', province: 'italia', role: 'tribune', untilYear: -206 };
    expect([odds(r.s, r.war), odds(c.s, c.war), odds(st.s, st.war)]).toEqual([88, 90, 93]);
    histWarsMonthly(c.s);
    expect(c.s.log.map((l) => l.text)).toContainEqual(expect.stringMatching(/^The Metaurus\. You lead a century in the army of .+\. Rome's odds: 90% \(your century in the line \+5%\)\.$/));
    expect(EVENTS.soldier_fight.text(c.s, c.s.pending.find((p) => p.eventId === 'soldier_fight')!.ctx)).toContain('Rome\'s odds today: 90% (your century in the line +5%).');
    histWarsMonthly(st.s);
    expect(st.s.log.map((l) => l.text)).toContainEqual(expect.stringMatching(/^The Metaurus\. You are on the staff of .+\. Rome's odds: 93% \(your place on the general's staff \+8%\)\.$/));
    // a king's counsel he weighed, with no place in the army: its own shift
    const k = metaurus();
    k.s.player.soldier = undefined;
    k.s.flags.rcs_hannibal_metaurus = -0.2;
    expect(handIn(k.s, k.war, ch('metaurus'))).toEqual({ seat: undefined, counsel: -0.2 });
    expect(odds(k.s, k.war)).toBe(65);
    histWarsMonthly(k.s);
    expect(k.s.log.map((l) => l.text)).toContainEqual('The Metaurus. The army fights it on the counsel you weighed. Rome\'s odds: 65% (a king\'s counsel −20%).');
    // Rome's weakness moves them a little, never to a coin flip
    const weak = metaurus();
    weak.s.world.militaryStrength = 0;
    expect(odds(weak.s, weak.war)).toBe(83);
    // a day history lost: Cannae at 18% for a man in the line
    const can = metaurus();
    can.s.year = -216; can.s.month = 7;
    expect(Math.round(npcChapterOdds(can.s, can.war, ch('cannae')) * 100)).toBe(18);
    // no hand: no roll, no line, the day as history had it
    const none = metaurus();
    none.s.player.soldier = undefined;
    expect(handIn(none.s, none.war, ch('metaurus'))).toBeUndefined();
    for (let i = 1; i <= 40; i++) {
      const t = copy(none.s); reroll(t, i);
      histWarsMonthly(t);
      expect(t.sflags.hwc_hannibal_metaurus).toBe('won');
      expect(t.log.some((l) => HAND_LINE.test(l.text))).toBe(false);
    }
  });
});

describe('R481: the floor holds until the date, and the world remembers', () => {
  /** He commands Hannibal's war in 202 BC, and loses Zama. */
  const zamaLost = (): { s: GameState; war: War } => {
    const s = start('nobilis', 4200);
    s.year = -202; s.month = 5; s.flags.hwYear = s.year; s.pending = []; s.log = [];
    const war = hannibalWar(s);
    war.chapter = chapterAt('hannibal', 'zama'); war.progress = 40; war.chapterAt = absMonth(s) - 6;
    command(s, war);
    failNext(s);
    EVENTS.hwc_hannibal_zama.options[0].effect(s, { war: war.id });
    return { s, war };
  };

  it('a Zama he commands can be lost: the war holds at its worst, takes no terms, and ends won by its date', () => {
    const { s, war } = zamaLost();
    expect(s.sflags.hwc_hannibal_zama).toBe('lost');
    expect(s.sflags.hwy_hannibal_zama).toBe('1');
    expect(s.world.wars).toContain(war);
    expect(war.progress).toBeGreaterThanOrEqual(ENDURE_FLOOR);
    expect(endCome(s, war)).toBe(false);
    expect(peaceable(s, war, true)).toBe(false);
    expect(termsWar(s)).toBeUndefined();
    expect(termsWar(s, true)).toBeUndefined();
    // the hint said what a lost Zama costs: not the war
    expect(EVENTS.hwc_hannibal_zama.options[0].hint!(s, { war: war.id })).not.toMatch(/the war is lost/);
    // at its worst through 201 BC
    s.year = -201; s.month = 3;
    for (let i = 0; i < 12; i++) { war.progress = -99.9; monthlyWars(s); histWarsMonthly(s); s.pending = []; tick(s); }
    expect(s.world.wars).toContain(war);
    expect(war.progress).toBeGreaterThanOrEqual(ENDURE_FLOOR);
    // October 200 BC: the war ends as history ended it, under his command
    s.year = -200; s.month = 9; s.pending = []; s.log = [];
    histWarsMonthly(s);
    expect(s.world.wars).not.toContain(war);
    expect(s.sflags.hwc_hannibal_zama).toBe('won');
    expect(s.sflags.hwy_hannibal_zama).toBe('1');
    expect(s.log.map((l) => l.text)).toContainEqual(expect.stringMatching(/^VICTORY: the war against Hannibal of Carthage in Italia is won under your command!/));
    expect(s.log.some((l) => /DISASTER/.test(l.text))).toBe(false);
  });

  it('the lines that need Zama won by Scipio take their other form where he won it in Scipio\'s place', () => {
    const { s, war } = zamaLost();
    s.year = -200; s.month = 9; s.pending = [];
    histWarsMonthly(s); // ends won by its date, under his command
    expect(s.world.wars).not.toContain(war);
    // history's game for the contrast: Zama fought by the man history gave it
    const h = start('nobilis', 4200);
    h.world.wars = h.world.wars.filter((w) => w.hist !== 'hannibal');
    h.sflags.hwc_hannibal_zama = 'won';
    expect(asHistory(s, 'hannibal', 'zama')).toBe(false);
    expect(asHistory(h, 'hannibal', 'zama')).toBe(true);
    // the commission to the Emporia, 193 BC (data/arbitria.ts)
    for (const g of [s, h]) { g.year = -193; g.month = 3; }
    const seat = (g: GameState) => EVENTS.arb_seat.text(g, { h: 'emporia_193' });
    expect(seat(h)).toContain('the boundaries Scipio set after the war');
    expect(seat(h)).toContain('Scipio Africanus, who beat Hannibal at Zama');
    expect(seat(s)).toContain('the boundaries you set after the war');
    expect(seat(s)).not.toMatch(/Africanus|Scipio/);
    const label = (g: GameState) => EVENTS.arb_rule.options.map((o) => o.labelFn?.(g, { h: 'emporia_193' }) ?? o.label).join(' | ');
    expect(label(h)).toContain('Rule for Carthage: Scipio\'s boundaries stand.');
    expect(label(s)).toContain('Rule for Carthage: your boundaries stand.');
    // a bath of his own, as plain as the one Scipio washed in at Liternum (engine/balneae.ts)
    for (const g of [s, h]) { g.year = -150; g.sflags.balneum = ''; g.player.properties.push({ id: 'r481farm', type: 'farm' } as never); }
    const bath = (g: GameState) => EVENTS.balneae_strepitus.text(g, { prop: 'r481farm' });
    expect(bath(h)).toContain('like the one Scipio Africanus washed in at Liternum');
    expect(bath(s)).toContain('like the one your grandfather washed in');
    expect(bath(s)).not.toContain('Africanus');
    // the precedents an exile who withdrew hears of (engine/abroad.ts)
    expect(precedents(-150, true, asHistory(h, 'hannibal', 'zama'))).toContain('Scipio Africanus left Rome for his farm at Liternum');
    expect(precedents(-150, true, asHistory(s, 'hannibal', 'zama'))).toContain('Publius Scipio left Rome for his farm at Liternum');
  });

  it('a Zama he lost and an NPC general fought again is that general\'s day, as history had it', () => {
    const { s, war } = zamaLost();
    s.player.command = undefined; // his command ends; the war goes on without him, and he has no place in it
    s.player.staffPost = undefined; s.player.soldier = undefined;
    s.year = -201; s.month = 2; s.pending = []; s.log = [];
    for (let i = 0; i < 24 && s.world.wars.includes(war); i++) { histWarsMonthly(s); tick(s); }
    expect(s.world.wars).not.toContain(war);
    expect(s.sflags.hwc_hannibal_zama).toBe('won');
    expect(s.sflags.hwy_hannibal_zama).toBeUndefined();
    expect(asHistory(s, 'hannibal', 'zama')).toBe(true);
    // the day is told once, in the month it is fought, under the name of the second field (Round 524)
    expect(s.log.filter((l) => l.text.startsWith('The Bagradas:')).length).toBe(1);
    expect(s.log.some((l) => l.text.startsWith('Zama:'))).toBe(false);
  });

  it('a lost Zama refought in the month the war runs out is told once that month, and the war ends the next', () => {
    const { s, war } = zamaLost();
    s.year = -200; s.month = 9; s.pending = []; s.log = [];
    // October 200 BC: he fights it again, and loses again
    failNext(s);
    EVENTS.hwc_hannibal_zama.options[1].effect(s, { war: war.id });
    histWarsMonthly(s); // the war's date has come, but it has told its day this month
    // a lost Zama fought again is the Bagradas, by the camp at Utica (Round 524)
    const zama = (y: number, m: number) => s.log.filter((l) => l.text.startsWith('The Bagradas:') && l.year === y && l.month === m);
    expect(zama(-200, 9).length).toBe(1);
    expect(s.world.wars).toContain(war);
    tick(s);
    histWarsMonthly(s);
    expect(zama(-200, 10).length).toBe(1);
    expect(s.world.wars).not.toContain(war);
    expect(s.sflags.hwc_hannibal_zama).toBe('won');
  });
});
