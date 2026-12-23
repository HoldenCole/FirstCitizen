// Round 610: one clock for a battle (its scenes first, in its month, and the chronicle's line of the result once, after the
// last of them), the officer's side of Zama, Alesia and Pharsalus, the years from 212 to 203 BC, and the consuls of 53 and
// 52 BC in the months they took office.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { sceneDate } from '../src/engine/sceneDate';
import { endMonth } from '../src/engine/turn';
import { enlist } from '../src/engine/soldierState';
import { absMonth } from '../src/engine/courts';
import { hingeDaysMonthly } from '../src/engine/hingeDays';
import { historyDaysMonthly } from '../src/engine/historyDays';
import { consulsAwaited, consulsHeldBack } from '../src/engine/consulesSeri';
import { consulship } from '../src/engine/fasti';
import { consulsLine } from '../src/engine/annals';
import { LIVED, NOT_FOUGHT } from '../src/engine/lived';
import { makePerson } from '../src/engine/newgame';
import { HIST_BY_ID, HIST_WARS, type HistChapter, type HistWarDef } from '../src/data/histwars';
import { SCENARIOS } from '../src/data/scenarios';
import type { GameState, PendingEvent, War } from '../src/engine/types';

const ord = (y: number, m: number) => y * 12 + m;
function game(year: number, seed: number, background = 'novus'): GameState {
  const sc = [...SCENARIOS].filter((x) => x.year <= year).sort((a, b) => b.year - a.year)[0];
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario: sc.id } as never);
  s.year = year; s.pending = []; s.log = [];
  const pc = s.people[s.playerId];
  pc.birthYear = year - 27; pc.health = 100;
  s.flags.cl_seen = 1;
  return s;
}
type Seat = 'ranks' | 'staff';
/** A man in the army that is to fight this chapter, the month before it. */
function before(def: HistWarDef, ch: HistChapter, seat: Seat, seed: number, went: 'won' | 'lost' = ch.history): GameState {
  const s = game(ch.year!, seed, seat === 'ranks' ? 'miles' : 'novus');
  s.month = Math.max(0, (ch.month ?? 9) - 1);
  s.flags.hwYear = s.year;
  const i = def.chapters.indexOf(ch);
  s.world.wars = s.world.wars.filter((w) => w.hist !== def.id && w.province !== def.province);
  const war: War = { id: 'w610', name: def.name, province: def.province, enemyStrength: 60, startedYear: ch.year! - 1, progress: 30, severity: 3, hist: def.id, chapter: i, chapterAt: absMonth(s) - 12 };
  s.world.wars.push(war);
  s.sflags[`hw_${def.id}`] = 'w610';
  def.chapters.slice(0, i).forEach((c) => { s.sflags[`hwc_${def.id}_${c.id}`] = c.history; });
  delete s.sflags[`hwc_${def.id}_${ch.id}`];
  s.player.soldier = undefined; s.player.staffPost = undefined; s.player.command = undefined;
  s.player.inRome = false;
  if (seat === 'ranks') { enlist(s, def.province); }
  else {
    const g = makePerson(s, { familyId: Object.keys(s.families).find((f) => f !== s.playerFamilyId)!, nomen: 'Fulvius', cognomen: 'Nobilior', gender: 'm', birthYear: s.year - 45 } as never); g.senator = true;
    s.player.staffPost = { governorId: g.id, province: def.province, role: 'tribune', untilYear: s.year + 2 };
  }
  void went;
  return s;
}
const CHAIN: Record<string, RegExp> = {
  'hannibal.cannae': /^(han_field|hg_cann_|clades_cannae)/, 'hannibal.zama': /^hg_zam_/, 'gaul.alesia': /^hg_ale_/, 'social.consul_dead': /^hg_mar_tolenus/,
  'jewish.jerusalem': /^hg_tem_/, 'goths.beroe': /^hg_dec_beroe/, 'goths.abritus': /^hg_dec_marsh|^clades_abritus/, 'carrhae.carrhae': /^clades_carrhae/,
  'hannibal.trebia': /^clades_trebia/, 'hannibal.trasimene': /^clades_trasimen/, 'cimbri.arausio': /^clades_arausio/,
};
/** Is this scene the battle of that chapter? */
const ofBattle = (e: PendingEvent, key: string): boolean =>
  (['soldier_fight', 'soldier_battle', 'staff_battle'].includes(e.eventId) && `${e.ctx.hw}.${e.ctx.ch}` === key) || !!CHAIN[key]?.test(e.eventId);
/** Answer what waits: the first open choice that cannot kill him. */
function answer(s: GameState): void {
  const pe = s.pending[0], ev = EVENTS[pe.eventId], ops = ev.options;
  if (ev.valid && !ev.valid(s, pe.ctx)) { s.pending.shift(); if (pe.then) s.log.push(...pe.then); return; }
  const open = ops.map((o, i) => ({ o, i })).filter(({ o }) => !o.blocked?.(s, pe.ctx) && !o.hidden?.(s, pe.ctx));
  const safe = open.find(({ o }) => !/you die|killed/.test(o.hint?.(s, pe.ctx) ?? '')) ?? open[0];
  if (!safe) { s.pending.shift(); return; }
  const n = s.pending.length;
  resolveEvent(s, safe.i);
  if (s.pending.length === n && s.pending[0] === pe) s.pending.shift();
}
interface Run { scenes: { id: string; at: [number, number] }[]; early: string[]; lines: { year: number; month: number; text: string }[]; dead: boolean }
function live(s: GameState, def: HistWarDef, ch: HistChapter, months = 4): Run {
  const key = `${def.id}.${ch.id}`, told = (t: string) => t.startsWith(`${ch.title}: `) && !t.includes('. — '), who = s.playerId;
  const run: Run = { scenes: [], early: [], lines: [], dead: false };
  for (let m = 0; m < months; m++) {
    for (let k = 0; k < 60 && s.pending.length; k++) {
      const pe = s.pending[0];
      const mine = ofBattle(pe, key) && (!EVENTS[pe.eventId].valid || EVENTS[pe.eventId].valid!(s, pe.ctx));
      if (mine) { if (s.log.some((l) => told(l.text))) run.early.push(pe.eventId); run.scenes.push({ id: pe.eventId, at: sceneDate(s, pe) }); }
      answer(s);
      if (s.gameOver || s.playerId !== who) { run.dead = true; return run; }
    }
    s.people[s.playerId].health = 100;
    endMonth(s);
    if (s.gameOver || s.playerId !== who) { run.dead = true; return run; }
  }
  run.lines = s.log.filter((l) => told(l.text)).map((l) => ({ year: l.year, month: l.month, text: l.text }));
  return run;
}

describe('R610: one clock per battle', () => {
  const dated = HIST_WARS.flatMap((d) => d.chapters.filter((c) => c.year !== undefined && !NOT_FOUGHT.has(`${d.id}.${c.id}`)).map((c) => [`${d.id}.${c.id}`, d, c] as const));
  for (const seat of ['ranks', 'staff'] as const) {
    it.each(dated)(`${seat}: %s: no scene of it after its own result, and the result once`, (key, def, ch) => {
      let lived = 0;
      const shown: string[] = [];
      for (const seed of [11, 12]) {
        const run = live(before(def, ch, seat, seed), def, ch);
        if (run.dead) continue;
        expect(run.early, `${key} ${seed}`).toEqual([]);
        expect(run.lines.length, `${key} ${seed} ${JSON.stringify(run.lines)}`).toBe(1);
        const [l] = run.lines;
        for (const sc of run.scenes) expect(ord(...sc.at), `${key} ${sc.id}`).toBeLessThanOrEqual(ord(l.year, l.month));
        if (run.scenes.length) lived++;
        if (process.env.R610_SHOW) shown.push(`${seat} ${key} ${lived} ${run.scenes.map((x) => x.id).join(',')}`);
      }
      if (process.env.R610_SHOW) console.log(shown.join('\n'));
    }, 60_000);
  }
  it('every chapter named as no battle, or as told by scenes of its own, is a chapter', () => {
    for (const k of [...NOT_FOUGHT, ...Object.keys(LIVED)]) { const [w, c] = k.split('.'); expect(HIST_BY_ID[w]?.chapters.some((x) => x.id === c), k).toBe(true); }
  });
});

/** Months of a life with everything answered; the scenes met, with the date each is headed with, and the log kept whole. */
function months(s: GameState, n: number): { met: string[]; log: string[] } {
  const met: string[] = [], who = s.playerId;
  const log = new Set<string>();
  const keep = () => s.log.forEach((l) => log.add(`${l.year}.${l.month} ${l.text}`));
  for (let i = 0; i < n && !s.gameOver && s.playerId === who; i++) {
    for (let k = 0; k < 60 && s.pending.length && s.playerId === who && !s.gameOver; k++) { met.push(s.pending[0].eventId); answer(s); }
    keep();
    if (s.gameOver || s.playerId !== who) break;
    s.people[s.playerId].health = 100;
    endMonth(s);
    keep();
  }
  return { met, log: [...log] };
}
/** A 218 BC life brought to a year with Hannibal's days gone as history had them. */
function longWar(year: number, month: number, seed = 21): GameState {
  const s = game(-218, seed);
  s.year = year; s.month = month; s.player.inRome = true; s.flags.hwYear = year;
  const def = HIST_BY_ID.hannibal, war = s.world.wars.find((w) => w.hist === 'hannibal')!;
  def.chapters.forEach((c, i) => { if (ord(c.year ?? -215, c.month ?? 0) < ord(year, month)) { s.sflags[`hwc_hannibal_${c.id}`] = c.history; war.chapter = i + 1; } });
  war.chapterAt = absMonth(s) - 12;
  s.people[s.playerId].birthYear = year - 30;
  return s;
}

describe('R610: the officer\'s side', () => {
  it('an officer on a staff in Italy lives Cannae in its own scenes, and reads of it after the last', () => {
    let seen = 0;
    for (const seed of [31, 32, 33]) {
      const s = longWar(-216, 6, seed);
      s.arcs = { cannae: { stage: 3, tally: 0, stances: [] } };
      s.player.inRome = false;
      const g = Object.values(s.people).find((p) => p.senator && p.alive && p.id !== s.playerId && !p.hist)!;
      s.player.staffPost = { governorId: g.id, province: 'italia', role: 'tribune', untilYear: -214 };
      const at: string[] = [];
      hingeDaysMonthly(s);
      expect(s.flags.cannaeArmy).toBe(1);
      const { met, log } = months(s, 3);
      at.push(...met.filter((x) => /^(hg_cann|han_field)/.test(x)));
      if (!met.includes('han_field')) continue; // the dice may give the day to Rome
      seen++;
      expect(at.slice(0, 4)).toEqual(['hg_cann_quarrel', 'hg_cann_water', 'hg_cann_horse', 'han_field']);
      expect(met).not.toContain('staff_battle');
      expect(met).not.toContain('soldier_fight');
      expect(log.filter((l) => /^-216\.\d+ Cannae: /.test(l) && !l.includes('. — ')).length).toBe(1);
    }
    expect(seen).toBeGreaterThan(0);
  });
  it('Zama and Alesia are theirs whose general is there, and nobody else\'s', () => {
    const s = longWar(-202, 9);
    expect(EVENTS.hg_zam_spies.valid!(s, {})).toBe(false);
    s.player.inRome = false;
    s.player.staffPost = { governorId: 'x', province: 'italia', role: 'tribune', untilYear: -201 };
    expect(EVENTS.hg_zam_spies.valid!(s, {})).toBe(true);
    expect(EVENTS.hg_zam_lanes.valid!(s, { man: 'another' })).toBe(false);
    expect(EVENTS.hg_zam_lanes.text(s, { odds: '74%' })).toContain('Rome\'s odds today: 74%.');
    expect(EVENTS.hg_ale_women.valid!(s, {})).toBe(false);
  });
  it('the woman whom he fed at Alesia knows him again, and only she', () => {
    const s = game(-52, 5);
    const has = (x: string) => EVENTS.hg_ale_arms.text(s, {}).includes(x);
    expect(has('Vercingetorix')).toBe(true);
    expect(has('Two pulls')).toBe(false);
    expect(EVENTS.hg_ale_arms.options[0].hidden!(s, {})).toBe(true);
    s.flags.hgx_nysa = 1;
    expect(has('Two pulls')).toBe(true);
    expect(EVENTS.hg_ale_arms.options[0].hidden!(s, {})).toBe(false);
  });
  it('each camp at Pharsalus has a scene before the end of the day', () => {
    for (const [camp, ids] of [['Pompey', ['hg_fin_oath', 'hg_fin_field']], ['Caesar', ['hg_fin_fourth', 'hg_fin_dinner']]] as const) {
      const s = game(-48, 6);
      s.sflags.exsAt = `town:the camp of ${camp}`;
      s.people[s.playerId].exiled = true;
      for (const id of ids) expect(EVENTS[id].valid!(s, {}), id).toBe(true);
      expect(EVENTS[ids[0]].date).toEqual([-48, 7]);
      expect(EVENTS[ids[0]].arc!.stage).toBeLessThan(EVENTS[ids[1]].arc!.stage);
    }
  });
});

describe('R610: from Tarentum to the recall', () => {
  it('a man in Rome lives them in their months, and the news is told once', () => {
    const s = longWar(-212, 1);
    const met: string[] = [], log: string[] = [];
    for (let i = 0; i < 120 && s.year < -202 && !s.gameOver; i++) {
      s.player.inRome = true; s.player.staffPost = undefined; s.player.soldier = undefined;
      s.people[s.playerId].exiled = false;
      const r = months(s, 1); met.push(...r.met); log.push(...r.log);
    }
    for (const id of ['hg_pun_tarentum', 'hg_pun_gates', 'hg_pun_field', 'hg_pun_spain', 'hg_pun_slaves', 'hg_pun_ring', 'hg_pun_gone']) expect(met.filter((x) => x === id), id).toHaveLength(1);
    const told = [...new Set(log)];
    for (const [when, re] of [['-212.3', /Tarentum has gone over/], ['-211.5', /marched on Rome itself/], ['-211.6', /Capua has opened its gates/], ['-211.8', /Gnaeus Scipio has been killed/], ['-209.4', /taken New Carthage/], ['-209.6', /Tarentum is taken back/], ['-206.5', /at Ilipa/]] as const) {
      const l = told.filter((x) => re.test(x));
      expect(l, String(re)).toHaveLength(1);
      expect(l[0].startsWith(`${when} `), l[0]).toBe(true);
    }
  }, 60_000);
  it('none of it is told where the war is over, or Cannae was won', () => {
    for (const change of [(s: GameState) => { s.world.wars = []; }, (s: GameState) => { s.sflags.hwc_hannibal_cannae = 'won'; }]) {
      const s = longWar(-211, 4); change(s); s.log = [];
      hingeDaysMonthly(s);
      expect(s.pending.filter((e) => e.eventId.startsWith('hg_pun'))).toEqual([]);
      expect(s.log).toEqual([]);
    }
  });
  it('the field is sold again by the man who bought it, and Lyco comes to the man who hid him', () => {
    const s = longWar(-203, 9);
    const shown = (id: string) => EVENTS[id].options.filter((o) => !o.hidden?.(s, {})).map((o) => o.label);
    expect(shown('hg_pun_gone').some((l) => /field/.test(l))).toBe(false);
    s.flags.hgx_anio = 1;
    expect(shown('hg_pun_gone')).toContain('Sell him the field.');
    s.flags.hgx_lyco = 1;
    expect(EVENTS.hg_pun_slaves.text(s, {})).toContain('Lyco comes for you');
    s.flags.hgx_lyco = 2;
    expect(EVENTS.hg_pun_slaves.text(s, {})).toContain('This time he does not cross over');
  });
});

describe('R610: consuls when they took office', () => {
  const year = (y: number, names: string[]) => {
    const s = game(-63, 8);
    s.year = y; s.month = 0;
    const men = names.map((n) => Object.values(s.people).find((p) => p.hist === n) ?? makePerson(s, { familyId: Object.keys(s.families).find((f) => f !== s.playerFamilyId)!, praenomen: 'Quintus', nomen: 'Vatinius', cognomen: n, gender: 'm', birthYear: y - 45 } as never));
    for (const p of Object.values(s.people)) if (p.currentOffice === 'consul') p.currentOffice = undefined;
    for (const p of men) { p.alive = true; p.exiled = false; p.currentOffice = 'consul'; p.offices.push({ office: 'consul', year: y }); }
    s.magistrates.consul = men.map((p) => p.id);
    s.log = [];
    consulsHeldBack(s);
    return { s, men };
  };
  const sitting = (s: GameState, m: number) => { s.month = m; historyDaysMonthly(s); return s.magistrates.consul!.length; };
  it('53 BC has interreges until July, and then its pair', () => {
    const { s, men } = year(-53, ['Alpha', 'Beta']);
    expect(s.magistrates.consul).toEqual([]);
    expect(men.some((p) => p.currentOffice === 'consul' || p.offices.some((o) => o.year === -53))).toBe(false);
    expect(s.log.map((l) => l.text).join()).toMatch(/interrex/);
    expect(consulship(s)).toBe('');
    for (let m = 0; m < 6; m++) { expect(sitting(s, m)).toBe(0); expect(consulsAwaited(s)).toBe(true); }
    expect(sitting(s, 6)).toBe(2);
    expect(consulsAwaited(s)).toBe(false);
    s.log.unshift({ year: -53, month: 0, kind: 'politics', text: 'A new year begins: 53 BC, with no consuls.' });
    expect(consulsLine(s, -53)).toMatch(/^In the consulship of .+ and .+\.$/);
  });
  it('52 BC has Pompey alone from the month after February, and a colleague from August', () => {
    const { s, men } = year(-52, ['pompey_m', 'Gamma']);
    expect(sitting(s, 0)).toBe(0);
    expect(sitting(s, 1)).toBe(1);
    expect(s.magistrates.consul).toEqual([men[0].id]);
    expect(consulship(s)).not.toMatch(/ and /);
    expect(sitting(s, 6)).toBe(1);
    expect(sitting(s, 7)).toBe(2);
    expect(men[1].currentOffice).toBe('consul');
  });
  it('a year the player has won, or off history\'s rails, is left as it was', () => {
    const { s } = year(-53, ['Alpha', 'Beta']);
    const t = JSON.parse(JSON.stringify(s)) as GameState;
    t.sflags = Object.fromEntries(Object.entries(t.sflags).filter(([k]) => k !== 'cosSeri'));
    t.magistrates.consul = [t.playerId];
    consulsHeldBack(t);
    expect(t.magistrates.consul).toEqual([t.playerId]);
  });
  it('a life through 54 to 51 BC holds no election of the game\'s own in between', () => {
    const s = game(-63, 9);
    s.year = -54; s.month = 4; s.flags.hwYear = -54;
    const { met, log } = months(s, 34);
    expect(s.year).toBeGreaterThanOrEqual(-52);
    expect(met).not.toContain('interregnum');
    expect(log.some((l) => l.startsWith('-53.0 ') && /interrex/.test(l))).toBe(true);
    expect(log.some((l) => l.startsWith('-53.6 ') && /are consuls for the months that are left/.test(l))).toBe(true);
    expect(log.some((l) => l.startsWith('-52.1 ') && /consul without a colleague/.test(l))).toBe(true);
    expect(log.some((l) => l.startsWith('-52.7 ') && /beside Pompey/.test(l))).toBe(true);
  }, 60_000);
});
