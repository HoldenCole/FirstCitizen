// R443: the guest at your table (consultant review 33, "first hour"). Two months into the season a young man from
// beyond the frontier spends under the house's roof, he asks at dinner the question he has been saving, and the house
// chooses what kind of host it is; what it chose goes on his record (engine/tieLetter.ts).
import { it, expect } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { foreignView } from '../src/engine/foreignState';
import { exterus } from '../src/engine/exteri';
import { influenceCap, player } from '../src/engine/util';
import { TIE_TABLE, tieLetterMonthly } from '../src/engine/tieLetter';

type Ctx = Record<string, string | number>;
const START = (sc: string, bg: string, seed = 11) => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: bg, seed, scenario: sc } as never);
  s.player.money = 3_000; player(s).dignitas = 20; s.player.stress = 30;
  s.player.influence = Math.max(0, influenceCap(s) - 12);
  return s;
};
/** The letter, a warm answer, and the friend's replies until one commends a young man; then take him in. */
function lodge(s: GameState, take = 0): Ctx {
  s.pending = []; s.stats.monthsPlayed = 1; delete s.flags.tieLetterDone; delete s.flags.tieLetterFrom;
  tieLetterMonthly(s);
  const ev = s.pending.find((e) => e.eventId === 'tie_letter');
  if (!ev) return {};
  EVENTS.tie_letter.options[1].effect(s, ev.ctx);
  for (let i = 0; i < 60; i++) {
    s.stats.monthsPlayed++; s.flags.tieReplyAt = s.stats.monthsPlayed; s.flags.tieAns = 2; s.pending = [];
    tieLetterMonthly(s);
    const c = s.pending.find((e) => e.eventId === 'tie_reply')!.ctx;
    s.pending = [];
    if (c.set === 'guest') { EVENTS.tie_reply.options[take].effect(s, c); return c; }
  }
  throw new Error('no young man');
}
/** Step months until the table scene is queued (or give up after a season). */
function table(s: GameState): Ctx | undefined {
  for (let i = 0; i < 6; i++) {
    s.stats.monthsPlayed++; tieLetterMonthly(s);
    const ev = s.pending.find((e) => e.eventId === 'tie_table');
    if (ev) return ev.ctx;
  }
  return undefined;
}

it('two months into his season under your roof the young man comes to your table, once', () => {
  const s = START('gracchi', 'patrician');
  const r = lodge(s);
  const from = s.stats.monthsPlayed;
  const c = table(s)!;
  expect(c).toBeTruthy();
  expect(s.stats.monthsPlayed - from).toBe(TIE_TABLE.after);
  expect(c.young).toBe(r.young);
  expect(c.place).toBe('rome');
  const text = EVENTS.tie_table.text(s, c);
  expect(text).toContain(String(c.young));
  expect(text).toMatch(/Their regard for your house stands at/);
  // once a life
  s.pending = [];
  expect(table(s)).toBeUndefined();
});

it('a young man only commended to a client never sits at your table', () => {
  const s = START('gracchi', 'patrician', 12);
  lodge(s, 1);
  expect(table(s)).toBeUndefined();
});

it('each answer does what its hint says, and goes on the young man\'s record', () => {
  for (let i = 0; i < 4; i++) {
    const s = START('gracchi', 'patrician');
    lodge(s);
    const c = table(s)!;
    const pid = String(c.pid);
    const o = EVENTS.tie_table.options[i];
    const hint = o.hint!(s, c);
    expect(hint).toMatch(/\d/);
    const you0 = foreignView(s, pid)?.you ?? 0;
    const stress0 = s.player.stress; const inf0 = s.player.influence; const dig0 = player(s).dignitas;
    const notes0 = exterus(s, pid, String(c.young))!.notes.length;
    const out = o.effect(s, c);
    expect(out).not.toMatch(/undefined|NaN/);
    const dYou = (foreignView(s, pid)?.you ?? 0) - you0;
    const d = [TIE_TABLE.teachRegard, TIE_TABLE.askRegard, TIE_TABLE.presentRegard, TIE_TABLE.leaveRegard][i];
    expect(dYou).toBe(d);
    expect(hint.toLowerCase()).toContain(`their regard for you ${d < 0 ? '−' : '+'}${Math.abs(d)}`);
    if (i === 0) expect(s.player.stress - stress0).toBe(TIE_TABLE.teachStress);
    if (i === 2) { expect(s.player.influence).toBe(inf0 - TIE_TABLE.presentInf); expect(player(s).dignitas).toBe(dig0 + TIE_TABLE.presentDig); }
    if (i === 1) expect(out).toMatch(/By his account the (court|chiefs) (is|are)/);
    expect(exterus(s, pid, String(c.young))!.notes.length).toBeGreaterThan(notes0);
  }
  // presenting him needs a favour to ask
  const s = START('gracchi', 'patrician');
  lodge(s);
  const c = table(s)!;
  s.player.influence = 0;
  expect(EVENTS.tie_table.options[2].blocked!(s, c)).toMatch(/Influence/);
});

it('a soldier\'s or provincial\'s guest asks at his camp fire or in his town, never of Rome', () => {
  let seen = 0;
  for (const [sc, bg] of [['gracchi', 'miles'], ['gracchi', 'provincial'], ['trajan', 'provincial'], ['social', 'socius'], ['hannibal', 'miles']] as const) {
    const s = START(sc, bg);
    if (!lodge(s).young) continue;
    const c = table(s);
    if (!c) continue;
    seen++;
    expect(['camp', 'town'], `${sc}/${bg}`).toContain(String(c.place));
    const text = EVENTS.tie_table.text(s, c);
    expect(text, `${sc}/${bg}`).toMatch(c.place === 'camp' ? /camp|legion|cohort/ : /town/);
  }
  expect(seen).toBeGreaterThan(0);
});
