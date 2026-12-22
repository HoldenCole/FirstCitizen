// R453: consultant review 34's small slips and its first hour. A queen's envoys get "her" on every button; a client
// king's rival brother comes to Rome only where history sent one; the guest-friends of Caesar's war wait for it; a
// late parting names its man once; Hyrcanus II is ethnarch only from Caesar's decree; Armenia has its kings of the
// 330s and Exedares; the inherited friend's young kinsman comes to the door within months of the son's letter,
// whatever the friend's answer asks; and a course at Rhodes or Athens brings pirates or a foreign noble on the bench.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { POWER_DEFS, rulerIn } from '../src/data/powers';
import { hostNames } from '../src/engine/hospites';
import { needKinds } from '../src/engine/kings';
import { foreignOf, foreignView } from '../src/engine/foreignState';
import { exterus } from '../src/engine/exteri';
import { player } from '../src/engine/util';
import { TIE_DOOR, TIE_TABLE, tieLetterMonthly } from '../src/engine/tieLetter';
import { PEREG_BENCH, PEREG_PIRATES, peregrinatioMonthly, ransomOf } from '../src/engine/peregrinatio';

type Ctx = Record<string, string | number>;
const game = (sc: string, bg = 'nobilis', seed = 11): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: bg, seed, scenario: sc } as never);
  s.pending = [];
  return s;
};

describe('R453: small slips', () => {
  it('a queen\'s envoys: every button and the governor\'s line say "her" and "she"', () => {
    const s = game('catiline');
    s.year = -47;
    delete s.foreign!.ptolemies?.ruler;
    const c: Ctx = { pid: 'ptolemies', foe: 'parthia', kind: 'governor' };
    const labels = EVENTS.fides_regum.options.map((o) => (o.labelFn ? o.labelFn(s, c) : o.label));
    expect(labels).toContain('Write to her in your own name.');
    expect(labels).toContain('Promise her a reward in Rome.');
    expect(labels).toContain('Leave her to choose.');
    expect(labels.join(' ')).not.toMatch(/\bhim\b/);
    // a king keeps "him"
    s.year = -60;
    const k: Ctx = { pid: 'ptolemies', foe: 'parthia', kind: 'governor' };
    expect(EVENTS.fides_regum.options[0].labelFn!(s, k)).toBe('Write to him in your own name.');
  });

  it('a rival brother comes to Rome only in the years history sent one, and only to that king', () => {
    const s = game('hannibal');
    s.sflags.kingClient = 'Ptolemy'; s.sflags.kingKey = 'Ptolemy'; s.sflags.kingPid = 'ptolemies';
    s.year = -188;
    // R482: a debt to Roman bankers only from 70 BC; a border case from 193 BC
    expect(needKinds(s)).toEqual(['border']);
    s.year = -160;
    expect(needKinds(s)).toContain('brother');
    expect(EVENTS.king_needs.text(s, { kind: 'brother' })).toContain('the younger Ptolemy');
    // a king of your own making has no dated brother
    s.sflags.kingRealm = 'Egypt';
    expect(needKinds(s)).not.toContain('brother');
    delete s.sflags.kingRealm;
    // Nicomedes IV and Socrates, 90 BC
    s.sflags.kingClient = 'Nicomedes'; s.sflags.kingKey = 'Nicomedes'; s.sflags.kingPid = 'bithynia';
    s.year = -90;
    expect(EVENTS.king_needs.text(s, { kind: 'brother' })).toContain('Socrates');
    s.year = -100;
    expect(needKinds(s)).not.toContain('brother');
  });

  it('the guest-friends of Caesar\'s war and the kings of the Alps are not offered in the 190s BC', () => {
    const s = game('hannibal');
    for (const y of [-218, -195, -150, -100]) {
      s.year = y;
      const names = [...hostNames(s, 'gauls'), ...hostNames(s, 'celts')];
      for (const n of ['Eporedorix', 'Cotus', 'Moritasgus', 'Voccio', 'Critasirus']) expect(names).not.toContain(n);
    }
    s.year = -170;
    expect(hostNames(s, 'celts')).toEqual(['Cincibilus']);
    s.year = -55;
    expect(hostNames(s, 'gauls')).toEqual(expect.arrayContaining(['Eporedorix', 'Moritasgus']));
  });

  it('a late parting names its man once; one who will not come is not said to have come', () => {
    const s = game('catiline');
    s.year = -70; s.month = 0;
    const name = hostNames(s, 'gauls')[0];
    const c: Ctx = { power: 'gauls', name, prov: 'gallia_transalpina', late: 1, ago: 14, hostage: 0, o: 0 };
    const f = foreignOf(s, 'gauls');
    f.friend = undefined;
    for (const you of [5, 30, 60]) {
      f.you = you;
      for (let o = 0; o < 6; o++) {
        const t = EVENTS.vicinus_farewell.text(s, { ...c, o });
        expect(t.split(`${name} of `).length - 1).toBe(1);
      }
    }
    f.you = -30;
    const t = EVENTS.vicinus_farewell.text(s, c);
    expect(t).toContain('does not come himself');
    expect(t).not.toMatch(/has waited for one, and it has come|has come a long road/);
  });

  it('Hyrcanus II is high priest from 63 BC and ethnarch only from 47; Armenia has Exedares, Khosrov III and Tiran', () => {
    const j = POWER_DEFS.judaea;
    expect(rulerIn(j, -60)).toMatchObject({ name: 'Hyrcanus II', title: 'high priest' });
    expect(rulerIn(j, -45)).toMatchObject({ name: 'Hyrcanus II', title: 'high priest and ethnarch' });
    const a = POWER_DEFS.armenia;
    expect(rulerIn(a, 111)?.name).toBe('Exedares');
    expect(rulerIn(a, 331)?.name).toBe('Khosrov III');
    expect(rulerIn(a, 345)?.name).toBe('Tiran');
    expect(rulerIn(a, 355)?.name).toBe('Arsaces');
  });
});

/** A game in which the house has a friend abroad: a man from the ranks has one only if the friend is a private man (R545e). */
const tied = (sc: string, bg: string, seed: number): GameState => { for (let n = seed; n < seed + 12; n++) { const s = game(sc, bg, n); if (s.sflags.tieAbroad) return s; } throw new Error(`no tie: ${sc} ${bg}`); };
/** The letter, answered warmly; returns the months played after the answer. */
function answered(s: GameState): number {
  s.stats.monthsPlayed = 1; delete s.flags.tieLetterDone; delete s.flags.tieLetterFrom;
  s.player.money = 3_000;
  tieLetterMonthly(s);
  const ev = s.pending.find((e) => e.eventId === 'tie_letter')!;
  expect(ev).toBeTruthy();
  EVENTS.tie_letter.options[1].effect(s, ev.ctx);
  s.pending = [];
  return s.stats.monthsPlayed;
}
/** Step months, answering nothing, until the scene is queued; the ctx, or undefined. */
function until(s: GameState, id: string, n = 8): Ctx | undefined {
  for (let i = 0; i < n; i++) {
    s.stats.monthsPlayed++;
    tieLetterMonthly(s);
    const ev = s.pending.find((e) => e.eventId === id);
    s.pending = s.pending.filter((e) => e.eventId !== id);
    if (ev) return ev.ctx;
    s.pending = [];
  }
  return undefined;
}

describe('R453: the young kinsman at the door, in the first year', () => {
  it('comes two months after the son\'s letter, whatever the answer will ask; lodged, he is at the table two months later', () => {
    for (const [sc, bg] of [['gracchi', 'patrician'], ['gracchi', 'plebs'], ['catiline', 'miles'], ['nero', 'provincial']] as const) {
      const s = tied(sc, bg, 11);
      const from = answered(s);
      const c = until(s, 'tie_door')!;
      expect(c).toBeTruthy();
      expect(s.stats.monthsPlayed - from).toBe(TIE_DOOR.after);
      expect(String(c.young)).not.toBe(String(c.name));
      const text = EVENTS.tie_door.text(s, c);
      expect(text).toContain(String(c.young));
      expect(text.split(String(c.young)).length - 1).toBe(1);
      // take him in: the money, the regard and the record
      const m = s.player.money, y0 = foreignView(s, String(c.pid))?.you ?? 0;
      const hint = EVENTS.tie_door.options[0].hint!(s, c);
      expect(hint).toContain(`${TIE_DOOR.lodge} denarii`);
      EVENTS.tie_door.options[0].effect(s, c);
      expect(s.player.money - m).toBe(-TIE_DOOR.lodge);
      expect((foreignView(s, String(c.pid))?.you ?? 0) - y0).toBe(TIE_DOOR.lodgeRegard);
      expect(exterus(s, String(c.pid), String(c.young))?.at).toBe('house');
      const at = s.stats.monthsPlayed;
      const table = until(s, 'tie_table')!;
      expect(table).toBeTruthy();
      expect(s.stats.monthsPlayed - at).toBe(TIE_TABLE.after);
      expect(s.stats.monthsPlayed).toBeLessThanOrEqual(12);
      // and the friend's answer asks something else than another young man
      for (let i = 0; i < 12; i++) {
        s.stats.monthsPlayed++; s.flags.tieReplyAt = s.stats.monthsPlayed; s.flags.tieAns = 2; s.pending = [];
        tieLetterMonthly(s);
        const r = s.pending.find((e) => e.eventId === 'tie_reply');
        if (r) expect(r.ctx.set).not.toBe('guest');
      }
    }
  });

  it('sent to an inn, he goes; the door comes once a game; a letter left to lie brings no one', () => {
    const s = game('gracchi', 'patrician');
    answered(s);
    const c = until(s, 'tie_door')!;
    const y0 = foreignView(s, String(c.pid))?.you ?? 0;
    EVENTS.tie_door.options[2].effect(s, c);
    expect((foreignView(s, String(c.pid))?.you ?? 0) - y0).toBe(TIE_DOOR.innRegard);
    expect(until(s, 'tie_door', 24)).toBeUndefined();
    const lie = game('gracchi', 'patrician');
    lie.stats.monthsPlayed = 1; delete lie.flags.tieLetterDone; delete lie.flags.tieLetterFrom;
    tieLetterMonthly(lie);
    const ev = lie.pending.find((e) => e.eventId === 'tie_letter')!;
    EVENTS.tie_letter.options[3].effect(lie, ev.ctx);
    lie.pending = [];
    expect(until(lie, 'tie_door', 24)).toBeUndefined();
  });
});

describe('R453: a season of study abroad', () => {
  const student = (year: number, course = 'rhodes', seed = 5): GameState => {
    const s = game('gracchi', 'nobilis', seed);
    s.year = year; s.month = 3;
    s.player.money = 20_000;
    s.player.schooling = { course, months: 1 };
    return s;
  };
  it('pirates only in their years, once a life, with the ransom stated', () => {
    let met = 0, told = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = student(-70, 'rhodes', seed); // the pirates own the sea: 35% (R509)
      peregrinatioMonthly(s);
      if (s.pending.some((e) => e.eventId === 'pirates_taken')) { met++; continue; } // the other telling (engine/pirates.ts)
      const p = s.pending.find((e) => e.eventId === 'pereg_pirates');
      if (!p) continue;
      met++; told++;
      expect(Number(p.ctx.ransom)).toBe(ransomOf(s));
      const text = EVENTS.pereg_pirates.text(s, p.ctx);
      expect(text).toContain(`${Number(p.ctx.ransom).toLocaleString('en-US')} denarii`);
      // once a life
      s.pending = [];
      peregrinatioMonthly(s);
      expect(s.pending.some((e) => e.eventId === 'pereg_pirates')).toBe(false);
      // paying from Rome: the ransom and the stress, as the hint says
      const m = s.player.money, st = s.player.stress;
      expect(EVENTS.pereg_pirates.options[0].hint!(s, p.ctx)).toContain(`${Number(p.ctx.ransom).toLocaleString('en-US')} denarii`);
      EVENTS.pereg_pirates.options[0].effect(s, p.ctx);
      expect(s.player.money - m).toBe(-Number(p.ctx.ransom));
      expect(s.player.stress - st).toBe(PEREG_PIRATES.stress);
    }
    expect(met).toBeGreaterThan(5);
    expect(met).toBeLessThan(30);
    expect(told).toBeGreaterThan(0);
    for (const y of [-200, -60, 120]) {
      for (let seed = 1; seed <= 20; seed++) {
        const s = student(y, 'rhodes', seed);
        peregrinatioMonthly(s);
        expect(s.pending.some((e) => e.eventId === 'pereg_pirates')).toBe(false);
      }
    }
  });

  it('halfway through a course abroad, a young noble of a standing court sits beside you, and can join the list', () => {
    let seen = 0;
    for (const y of [-160, -100, -40, 60]) {
      for (let seed = 1; seed <= 6; seed++) {
        const s = student(y, 'philosophy_academy', seed);
        s.sflags.peregDone = `x${s.playerId}`;
        s.player.schooling = { course: 'philosophy_academy', months: 5 };
        peregrinatioMonthly(s);
        const b = s.pending.find((e) => e.eventId === 'pereg_bench');
        if (!b) continue;
        seen++;
        const pid = String(b.ctx.pid);
        expect(POWER_DEFS[pid]).toBeTruthy();
        expect(String(b.ctx.name)).not.toBe(foreignView(s, pid)?.friend ?? '#');
        const text = EVENTS.pereg_bench.text(s, b.ctx);
        expect(text).toContain('the Academy');
        const m = s.player.money, y0 = foreignView(s, pid)?.you ?? 0;
        expect(EVENTS.pereg_bench.options[0].hint!(s, b.ctx)).toContain(`${PEREG_BENCH.friendCost} denarii`);
        EVENTS.pereg_bench.options[0].effect(s, b.ctx);
        expect(s.player.money - m).toBe(-PEREG_BENCH.friendCost);
        expect((foreignView(s, pid)?.you ?? 0) - y0).toBe(PEREG_BENCH.friendRegard);
        expect(exterus(s, pid, String(b.ctx.name))?.role).toBe('met');
        // once a course
        s.pending = [];
        peregrinatioMonthly(s);
        expect(s.pending.some((e) => e.eventId === 'pereg_bench')).toBe(false);
      }
    }
    expect(seen).toBeGreaterThan(12);
    // not before halfway, and never for a course at home
    const early = student(-100, 'philosophy_academy');
    early.sflags.peregDone = `x${early.playerId}`;
    early.player.schooling = { course: 'philosophy_academy', months: 2 };
    peregrinatioMonthly(early);
    expect(early.pending.length).toBe(0);
    const home = student(-100, 'rhetoric');
    home.player.schooling = { course: 'rhetoric', months: 9 };
    peregrinatioMonthly(home);
    expect(home.pending.length).toBe(0);
    expect(player(home).alive).toBe(true);
  });
});
