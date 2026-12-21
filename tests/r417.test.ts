import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { applyChapter, beatDue, chapterFought, histWarsMonthly, warOpen } from '../src/engine/histwars';
import { endWar } from '../src/engine/military';
import { foreignMonthly, goneLine } from '../src/engine/foreign';
import { VISITS, visitorsMonthly } from '../src/engine/romeVisitors';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { HIST_BY_ID } from '../src/data/histwars';
import { POWER_DEFS, rulerIn } from '../src/data/powers';
import type { GameState, War } from '../src/engine/types';

// Round 417, one clock for the great wars (consultant review 31, F6): a dated visit, a line of the world's news or a
// power's end that history dates by a great war waits for that war's beat in a game where the war runs late.

const visit = (id: string) => VISITS.find((v) => v.id === id)!;
const news = (id: string) => FOREIGN_NEWS.find((n) => n.id === id)!;
const PEACE = visit('vis_dacians').away;
const INDIANS = visit('vis_indians').away;
const DACIA_GONE = goneLine(POWER_DEFS.dacians);
const FALL = 'Sarmizegetusa: Sarmizegetusa, the mountain capital, falls.';
const mo = (year: number, month: number) => year * 12 + month;

/** A senator of a start date away from Rome, so that every visit is told in a dated line of the log. */
function senator(scenario: string, seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario } as never);
  const pc = s.people[s.playerId];
  pc.senator = true; pc.exiled = false; pc.alive = true;
  s.player.inRome = false; s.player.command = undefined; s.player.staffPost = undefined; s.player.post = undefined; s.player.soldier = undefined;
  s.pending = []; s.log = []; s.world.wars = [];
  return s;
}
/** The world's month in the turn's order (engine/turn.ts): the great wars (unless the test fights them itself), then the
 *  powers and their news, then the visits to Rome. */
function month(s: GameState, wars = true): void {
  if (wars) histWarsMonthly(s);
  foreignMonthly(s);
  visitorsMonthly(s);
  s.pending = [];
}
/** The months in which a line was written. */
const told = (s: GameState, text: string): number[] => s.log.filter((l) => l.text === text).map((l) => mo(l.year, l.month));
const first = (s: GameState, pred: (t: string) => boolean): number => s.log.findIndex((l) => pred(l.text));
/** A great war already burning at a chapter of our choosing, broken out in `year`. */
function burning(s: GameState, id: string, chapter: string, year: number): War {
  const def = HIST_BY_ID[id];
  const war: War = { id: `w_${id}`, name: def.name, province: def.province, enemyStrength: def.strength, startedYear: year, progress: 0, severity: def.severity, hist: id, chapter: def.chapters.findIndex((c) => c.id === chapter), chapterAt: -1e6 };
  s.world.wars.push(war);
  s.sflags[`hw_${id}`] = String(year);
  return war;
}
const chapterOf = (id: string, ch: string) => HIST_BY_ID[id].chapters.find((c) => c.id === ch)!;

describe('R417: the dated items that tell a war, and the Dacian war against Dio', () => {
  it('every `after` names a war and one of its chapters, and is dated in or after that chapter\'s year', () => {
    const items = [...VISITS.filter((v) => v.after).map((v) => ({ id: v.id, year: v.year, after: v.after! })), ...FOREIGN_NEWS.filter((n) => n.after).map((n) => ({ id: n.id, year: n.year, after: n.after! }))];
    // the boy-king's mockery of Cannae waits for Cannae (Round 495)
    // the Albanians beaten by the Abas wait for the Lycus too (Round 508)
    expect(items.map((i) => i.id).sort()).toEqual(['albania_abas', 'hannibal_flees', 'hieronymus_turns', 'mithridates_dies', 'pompey_temple', 'seleucids_end', 'vis_dacians', 'vis_indians', 'vis_parthamasiris']);
    for (const i of items) {
      const ch = HIST_BY_ID[i.after.war]?.chapters.find((c) => c.id === i.after.chapter);
      expect(ch, i.id).toBeDefined();
      expect(i.year, i.id).toBeGreaterThanOrEqual(ch!.year!);
    }
  });

  it('the Dacian war runs in Dio\'s order and years, and Decebalus\' kingdom ends in the year his capital falls', () => {
    const d = HIST_BY_ID.dacia;
    // Tapae (Dio 68.8), the winter raid before the peace of 102 (68.9–10), the bridge in the second war (68.10.3–4,
    // 68.13), Sarmizegetusa and Decebalus' death (68.14)
    expect(d.chapters.map((c) => c.id)).toEqual(['tapae', 'winter_raid', 'bridge', 'sarmizegetusa']);
    expect(d.chapters.map((c) => c.year)).toEqual([101, 102, 105, 106]);
    expect(d.chapters.at(-1)!.final).toBe(true);
    // the peace waits for the first war's last chapter: the last before the second war's year
    expect(visit('vis_dacians').after).toEqual({ war: 'dacia', chapter: 'winter_raid' });
    expect(d.chapters.filter((c) => c.year! <= visit('vis_dacians').year).at(-1)!.id).toBe('winter_raid');
    expect(POWER_DEFS.dacians.to).toBe(106);
    expect(rulerIn(POWER_DEFS.dacians, 106)?.name).toBe('Decebalus');
    // the peace is not broken before 105, and a failed storm of the capital does not say it is
    expect(chapterOf('dacia', 'bridge').news.every((t) => t.startsWith('Decebalus has broken the peace'))).toBe(true);
    expect(chapterOf('dacia', 'sarmizegetusa').news[1]).not.toMatch(/peace/);
  });

  it('on time, Tapae is fought in 101 and the winter raid in 102, the envoys keep December 102, and the war can end in 106 with Dacia\'s end told after it', () => {
    const N = 16;
    let tapae = 0, raid = 0, peace = 0, end106 = 0;
    for (let seed = 1; seed <= N; seed++) {
      const s = senator('trajan', seed);
      for (let y = 101; y <= 111; y++) for (let m = 0; m < 12; m++) { s.year = y; s.month = m; month(s); }
      const yearOf = (start: string) => s.log.find((l) => l.text.startsWith(start))?.year;
      if (yearOf('Tapae: ') === 101) tapae++;
      if (yearOf('The Winter Raid: ') === 102) raid++;
      if (told(s, PEACE)[0] === mo(102, 11)) peace++;
      const fall = first(s, (t) => t.startsWith(FALL));
      const gone = first(s, (t) => t === DACIA_GONE);
      // told once, when the war is over (a capital that still holds out keeps the kingdom standing)
      expect(told(s, DACIA_GONE).length, `seed ${seed}`).toBe(s.world.wars.some((w) => w.hist === 'dacia') ? 0 : 1);
      if (fall >= 0) {
        if (s.log[fall].year === 106) end106++;
        expect(gone, `seed ${seed}: the end after the fall`).toBeGreaterThan(fall);
        expect(first(s, (t) => t === INDIANS), `seed ${seed}: the Indians after the fall`).toBeGreaterThan(fall);
      }
      expect(first(s, (t) => t === PEACE), `seed ${seed}: the envoys after the winter raid`).toBeGreaterThan(first(s, (t) => t.startsWith('The Winter Raid: ')));
    }
    expect(tapae, 'Tapae in 101').toBeGreaterThanOrEqual(N * 0.75);
    expect(raid, 'the winter raid in 102').toBeGreaterThanOrEqual(N * 0.6);
    expect(peace, 'the envoys on their own date').toBeGreaterThanOrEqual(N * 0.6);
    expect(end106, 'the war won in 106').toBeGreaterThanOrEqual(3);
  });
});

describe('R417: a late Dacian war (trajan start)', () => {
  it('the envoys never come before the first war\'s last battle, nor the Indians and Dacia\'s end before Sarmizegetusa falls', () => {
    const s = senator('trajan');
    s.year = 101; s.month = 0;
    histWarsMonthly(s); // the war breaks out in its year (101 is certain)
    const war = s.world.wars.find((w) => w.hist === 'dacia')!;
    expect(war).toBeDefined();
    // the consultant's game: Tapae in October 103, the winter raid in May 104, the bridge in June 105; the capital
    // stormed in vain in August 106 and April 107, and taken in September 107
    const script: Record<number, [string, boolean]> = {
      [mo(103, 9)]: ['tapae', true], [mo(104, 4)]: ['winter_raid', false], [mo(105, 5)]: ['bridge', true],
      [mo(106, 7)]: ['sarmizegetusa', false], [mo(107, 3)]: ['sarmizegetusa', false], [mo(107, 8)]: ['sarmizegetusa', true],
    };
    for (let y = 101; y <= 108; y++) for (let m = 0; m < 12; m++) {
      s.year = y; s.month = m;
      const now = mo(y, m);
      const go = script[now];
      if (go) applyChapter(s, war, chapterOf('dacia', go[0]), go[1], 'Trajan', true);
      month(s, false);
      // the envoys wait from their month (December 102) until the winter raid is fought, won or lost
      if (now >= mo(102, 11) && now < mo(104, 4)) {
        expect(s.flags.visWait_vis_dacians, `${y}/${m}`).toBe(102);
        expect(s.flags.vis_dacians).toBeUndefined();
        expect(beatDue(s, visit('vis_dacians').after)).toBe('wait');
      }
      // Dacia stands, in the war's eyes, until its capital falls
      if (now < mo(107, 8)) {
        expect(warOpen(s, 'dacians'), `${y}/${m}`).toBe(true);
        expect(s.foreign?.dacians?.gone, `${y}/${m}`).toBeFalsy();
      }
      // the Indians, due in July 107, wait through the second failed storm
      if (now >= mo(107, 6) && now < mo(107, 8)) expect(s.flags.visWait_vis_indians, `${y}/${m}`).toBe(107);
    }
    expect(chapterFought(s, 'dacia', 'winter_raid')).toBe(true);
    expect(told(s, PEACE)).toEqual([mo(104, 4)]);
    expect(first(s, (t) => t === PEACE)).toBeGreaterThan(first(s, (t) => t.startsWith('The Winter Raid: ')));
    expect(told(s, INDIANS)).toEqual([mo(107, 8)]);
    expect(first(s, (t) => t === INDIANS)).toBeGreaterThan(first(s, (t) => t.startsWith(FALL)));
    // "Dacia is a kingdom no longer" the January after the fall, not in January 107
    expect(told(s, DACIA_GONE)).toEqual([mo(108, 0)]);
    expect(s.foreign!.dacians.gone).toBe(true);
    expect(s.flags.visWait_vis_dacians).toBeUndefined();
    expect(s.flags.visWait_vis_indians).toBeUndefined();
  });

  // R479: the first war ends with the peace of September 102 and the second with the capital by October 106, so chapters
  // held back past those dates are fought on them, as history fought them (engine/histwars.ts truceMonthly, endByDate)
  it('with the dice: chapters held back past the peace of 102 and the capital past 106, nothing is told before its battle', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = senator('trajan', seed);
      for (let y = 101; y <= 111; y++) for (let m = 0; m < 12; m++) {
        s.year = y; s.month = m;
        const war = s.world.wars.find((w) => w.hist === 'dacia');
        if (war) {
          const id = HIST_BY_ID.dacia.chapters[war.chapter ?? 0].id;
          const until = id === 'tapae' ? mo(103, 6) : id === 'sarmizegetusa' ? mo(107, 1) : -1e6;
          war.chapterAt = Math.max(war.chapterAt ?? -1e6, until - 8); // a war without you waits eight months between chapters
        }
        month(s);
        if (s.world.wars.some((w) => w.hist === 'dacia')) expect(s.foreign?.dacians?.gone, `seed ${seed} ${y}/${m}`).toBeFalsy();
      }
      const raid = first(s, (t) => t.startsWith('The Winter Raid: '));
      const tapae = s.log[first(s, (t) => t.startsWith('Tapae: '))];
      expect(tapae.year * 12 + tapae.month, `seed ${seed}`).toBe(mo(102, 8)); // fought at the peace
      expect(raid, `seed ${seed}`).toBeGreaterThan(first(s, (t) => t.startsWith('Tapae: ')));
      expect(first(s, (t) => t === PEACE), `seed ${seed}`).toBeGreaterThan(raid);
      expect(told(s, PEACE).length).toBe(1);
      const fall = first(s, (t) => t.startsWith(FALL));
      expect(told(s, DACIA_GONE).length, `seed ${seed}`).toBe(s.world.wars.some((w) => w.hist === 'dacia') ? 0 : 1);
      if (fall >= 0) {
        expect(s.log[fall].year * 12 + s.log[fall].month, `seed ${seed}`).toBe(mo(106, 9)); // by the war's last October
        expect(first(s, (t) => t === DACIA_GONE), `seed ${seed}`).toBeGreaterThan(fall);
        expect(first(s, (t) => t === INDIANS), `seed ${seed}`).toBeGreaterThan(fall);
      } else {
        // lost: no triumph's games for the Indians to watch
        expect(told(s, INDIANS), `seed ${seed}`).toEqual([]);
      }
    }
  });

  it('with no war the envoys, the Indians and the end keep their dates; a war lost before its beat takes the day with it', () => {
    const none = senator('trajan');
    none.sflags.hw_dacia = 'missed'; // the war missed its window in this game
    for (let y = 101; y <= 107; y++) for (let m = 0; m < 12; m++) { none.year = y; none.month = m; month(none); }
    expect(none.world.wars.some((w) => w.hist === 'dacia')).toBe(false);
    expect(told(none, PEACE)).toEqual([mo(102, 11)]);
    expect(told(none, INDIANS)).toEqual([mo(107, 6)]);
    expect(told(none, DACIA_GONE)).toEqual([mo(107, 0)]);

    const lost = senator('trajan');
    lost.year = 101; lost.month = 0;
    histWarsMonthly(lost);
    const war = lost.world.wars.find((w) => w.hist === 'dacia')!;
    for (let y = 101; y <= 107; y++) for (let m = 0; m < 12; m++) {
      lost.year = y; lost.month = m;
      if (y === 101 && m === 5) applyChapter(lost, war, chapterOf('dacia', 'tapae'), false, 'Trajan', true);
      if (y === 102 && m === 6) endWar(lost, war, false); // beaten before the winter raid
      month(lost, false);
    }
    expect(beatDue(lost, visit('vis_dacians').after)).toBe('never');
    expect(told(lost, PEACE)).toEqual([]);
    expect(lost.flags.vis_dacians).toBe(102);
    expect(lost.flags.visWait_vis_dacians).toBeUndefined();
    expect(told(lost, INDIANS)).toEqual([]);
    expect(told(lost, DACIA_GONE)).toEqual([mo(107, 0)]);
  });

  it('Parthamasiris at Elegeia waits for Trajan\'s Armenian chapter', () => {
    const s = senator('trajan');
    const war = burning(s, 'parthia2', 'armenia', 114);
    const line = visit('vis_parthamasiris').away;
    for (let m = 0; m < 12; m++) {
      s.year = 114; s.month = m;
      if (m === 8) applyChapter(s, war, chapterOf('parthia2', 'armenia'), true, 'Trajan', true);
      month(s, false);
      if (m >= 5 && m < 8) expect(s.flags.visWait_vis_parthamasiris).toBe(114);
    }
    expect(told(s, line)).toEqual([mo(114, 8)]);
  });
});

describe('R417: a Republic war, Mithridates and Tigranes (social start)', () => {
  const MITH = news('mithridates_dies'), SYRIA = news('seleucids_end'), TEMPLE = news('pompey_temple');

  it('Mithridates\' death, Pompey in Syria and the Temple wait for the Lycus, and Pontus ends only after it', () => {
    const s = senator('social');
    const war = burning(s, 'lucullus', 'lycus', -74);
    // the Lycus lost four summers running, then won in May 62 BC
    const script: Record<number, boolean> = { [mo(-66, 6)]: false, [mo(-65, 5)]: false, [mo(-64, 5)]: false, [mo(-63, 5)]: false, [mo(-62, 4)]: true };
    for (let y = -66; y <= -61; y++) for (let m = 0; m < 12; m++) {
      s.year = y; s.month = m;
      const now = mo(y, m);
      if (script[now] !== undefined) applyChapter(s, war, chapterOf('lucullus', 'lycus'), script[now], 'Pompey', true);
      month(s, false);
      if (now >= mo(-64, 7) && now < mo(-62, 4)) {
        expect(s.flags.fnWait_seleucids_end, `${y}/${m}`).toBe(-64);
        expect(s.foreign?.seleucids?.gone, `${y}/${m}: Syria's end waits for its line`).toBeFalsy();
      }
      if (now >= mo(-63, 4) && now < mo(-62, 4)) expect(s.flags.fnWait_mithridates_dies, `${y}/${m}`).toBe(-63);
      if (now < mo(-62, 4)) expect(s.foreign?.pontus?.gone, `${y}/${m}`).toBeFalsy();
    }
    // a Lycus lost and fought again is the Road to Colchis, and the day it is won is told by that name (Round 524)
    const lycus = first(s, (t) => t.startsWith('The Road to Colchis: In the passes on the road to Colchis Pompey falls on the king\'s rearguard'));
    expect(lycus).toBeGreaterThanOrEqual(0);
    for (const n of [MITH, SYRIA, TEMPLE]) {
      expect(told(s, n.text), n.id).toEqual([mo(-62, 4)]);
      expect(first(s, (t) => t === n.text), n.id).toBeGreaterThan(lycus);
      expect(s.flags[`fnWait_${n.id}`], n.id).toBeUndefined();
    }
    // the January after: both kingdoms gone, their ends told by their own lines, not the plain one
    expect(s.foreign!.pontus.gone).toBe(true);
    expect(s.foreign!.seleucids.gone).toBe(true);
    expect(told(s, goneLine(POWER_DEFS.pontus))).toEqual([]);
    expect(told(s, goneLine(POWER_DEFS.seleucids))).toEqual([]);
  });

  it('with no war Mithridates dies in his month; a war lost before the Lycus takes the line, and Pontus gets the plain end', () => {
    const none = senator('social');
    none.sflags.hw_lucullus = 'missed';
    for (let y = -64; y <= -62; y++) for (let m = 0; m < 12; m++) { none.year = y; none.month = m; month(none, false); }
    expect(told(none, MITH.text)).toEqual([mo(-63, 4)]);
    expect(told(none, SYRIA.text)).toEqual([mo(-64, 7)]);
    expect(none.foreign!.pontus.gone).toBe(true);
    expect(told(none, goneLine(POWER_DEFS.pontus))).toEqual([]);

    const lost = senator('social');
    const war = burning(lost, 'lucullus', 'lycus', -74);
    for (let y = -64; y <= -62; y++) for (let m = 0; m < 12; m++) {
      lost.year = y; lost.month = m;
      if (y === -63 && m === 7) endWar(lost, war, false);
      month(lost, false);
    }
    expect(told(lost, MITH.text)).toEqual([]);
    expect(told(lost, TEMPLE.text)).toEqual([]);
    expect(lost.foreign!.pontus.gone).toBe(true);
    expect(told(lost, goneLine(POWER_DEFS.pontus))).toEqual([mo(-62, 0)]);
  });

  it('the Gauls are not "a free people no longer" while Alesia is still to fall', () => {
    const s = senator('catiline');
    const war = burning(s, 'gaul', 'alesia', -58);
    const line = goneLine(POWER_DEFS.gauls);
    for (let y = -51; y <= -49; y++) for (let m = 0; m < 12; m++) {
      s.year = y; s.month = m;
      if (y === -51 && m === 6) applyChapter(s, war, chapterOf('gaul', 'alesia'), false, 'Caesar', true);
      if (y === -50 && m === 3) applyChapter(s, war, chapterOf('gaul', 'alesia'), true, 'Caesar', true);
      month(s, false);
      if (mo(y, m) < mo(-50, 3)) expect(s.foreign?.gauls?.gone, `${y}/${m}`).toBeFalsy();
    }
    expect(told(s, line)).toEqual([mo(-49, 0)]);
  });

  it('Hannibal does not flee Carthage before Zama', () => {
    const s = senator('hannibal');
    const war = burning(s, 'hannibal', 'zama', -218);
    const n = news('hannibal_flees');
    for (let y = -195; y <= -194; y++) for (let m = 0; m < 12; m++) {
      s.year = y; s.month = m;
      if (y === -195 && m === 5) applyChapter(s, war, chapterOf('hannibal', 'zama'), false, 'Scipio', true);
      if (y === -194 && m === 2) applyChapter(s, war, chapterOf('hannibal', 'zama'), true, 'Scipio', true);
      month(s, false);
    }
    expect(told(s, n.text)).toEqual([mo(-194, 2)]);
  });
});
