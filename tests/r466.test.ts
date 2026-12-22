// R466: the king beside you. Allied kings' counsel before the chapters of Rome's great wars.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import '../src/engine/game';
import type { GameState, War } from '../src/engine/types';
import { CONSILIA, CONSILIUM_BY_ID, consiliumDue, regesComitesMonthly, seatIn } from '../src/engine/regesComites';
import { counselKey, counselShift, histWarsMonthly, npcChapterOdds } from '../src/engine/histwars';
import { HIST_BY_ID } from '../src/data/histwars';
import { POWER_DEFS } from '../src/data/powers';
import { exterus, regardOf } from '../src/engine/exteri';
import { foreignOf } from '../src/engine/foreignState';

const SCEN: Record<string, string> = { numantia: 'gracchi', hannibal: 'hannibal', jugurtha: 'gracchi', gaul: 'catiline', carrhae: 'catiline', jewish: 'nero' };

/** A game in the counsel's year with its war burning at the chapter it comes before. */
function atWar(id: string, seed = 3): { s: GameState; war: War } {
  const con = CONSILIUM_BY_ID[id];
  const def = HIST_BY_ID[con.war];
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Valerius', background: 'nobilis', seed, scenario: SCEN[con.war], startAge: 30 } as never);
  s.year = Math.max(con.year, s.year);
  s.month = Math.max(3, con.firstMonth ?? 0); // Titus' siege: the prince goes up to the wall in May, not April
  s.pending = [];
  s.world.wars = s.world.wars.filter((w) => w.province !== def.province);
  const war = { id: `w_${con.war}`, name: def.name, province: def.province, enemyStrength: 50, startedYear: s.year - 1, progress: 40, severity: 3,
    hist: con.war, chapter: def.chapters.findIndex((c) => c.id === con.before[0]), chapterAt: -1e6 } as War;
  s.world.wars.push(war);
  s.sflags[`hw_${con.war}`] = String(s.year - 1);
  return { s, war };
}
/** On the staff of the army that fights it: Hannibal's war is counted in Italy, and Zama is in Africa. */
const asStaff = (s: GameState, war: War) => { s.player.staffPost = { governorId: s.playerId, province: war.hist === 'hannibal' ? 'africa' : war.province, role: 'legate', untilYear: s.year + 1 }; };
const asCmd = (s: GameState, war: War) => { s.player.command = { province: war.province, war: war.id, loyalty: 60 } as never; };

describe('R466: the king beside you', () => {
  it('every counsel names a real war, its chapters, a power and a year inside the war', () => {
    expect(CONSILIA.length).toBe(7);
    for (const c of CONSILIA) {
      const def = HIST_BY_ID[c.war];
      expect(def, c.id).toBeTruthy();
      for (const ch of c.before) expect(def.chapters.some((x) => x.id === ch), `${c.id} ${ch}`).toBe(true);
      for (const k of c.shifts) { const [hw, ch] = k.split('.'); expect(HIST_BY_ID[hw]?.chapters.some((x) => x.id === ch), `${c.id} ${k}`).toBe(true); }
      expect(POWER_DEFS[c.power], c.id).toBeTruthy();
      const last = def.chapters.find((x) => x.id === c.before[c.before.length - 1])!;
      if (last.year !== undefined) expect(c.year <= last.year, c.id).toBe(true);
      expect(EVENTS[`regcons_${c.id}`], c.id).toBeTruthy();
    }
  });

  it('comes only to a man who is with the army: not to a man at home, nor to a soldier below its rank', () => {
    const { s, war } = atWar('masinissa_zama');
    expect(consiliumDue(s)).toBeUndefined();
    s.player.soldier = { province: war.province, rank: 1 } as never;
    expect(seatIn(s, war, 3)).toBeUndefined();
    expect(consiliumDue(s)).toBeUndefined();
    (s.player.soldier as { rank: number }).rank = 3;
    expect(seatIn(s, war, 3)).toBe('ranks');
    delete s.player.soldier;
    asStaff(s, war);
    expect(consiliumDue(s)?.c.id).toBe('masinissa_zama');
    asCmd(s, war);
    expect(consiliumDue(s)?.seat).toBe('cmd');
  });

  it('waits for its year, its season and its chapter, and comes once in a game', () => {
    const { s, war } = atWar('masinissa_zama');
    asStaff(s, war);
    s.month = 0;
    expect(consiliumDue(s)).toBeUndefined();
    s.month = 3;
    s.year = -203;
    expect(consiliumDue(s)).toBeUndefined();
    s.year = -202;
    war.chapter = 4; // the Metaurus is still to be fought
    expect(consiliumDue(s)).toBeUndefined();
    war.chapter = 5;
    regesComitesMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toEqual(['regcons_masinissa_zama']);
    s.pending = [];
    regesComitesMonthly(s);
    expect(s.pending).toEqual([]);
  });

  it('the counsel before Jerusalem comes by July of AD 70, not after', () => {
    const { s, war } = atWar('antiochus_jerusalem');
    asStaff(s, war);
    s.month = 7;
    expect(consiliumDue(s)).toBeUndefined();
    s.month = 6;
    expect(consiliumDue(s)?.c.id).toBe('antiochus_jerusalem');
  });

  it('the war waits on the counsel: no chapter is fought while it is pending', () => {
    const { s, war } = atWar('masinissa_zama');
    asStaff(s, war);
    regesComitesMonthly(s);
    const before = war.chapter;
    for (let i = 0; i < 30; i++) histWarsMonthly(s);
    expect(war.chapter).toBe(before);
    expect(s.sflags.hwc_hannibal_zama).toBeUndefined();
  });

  it('a commander decides without a roll; his choice moves the odds, the king\'s regard and his court\'s', () => {
    const { s, war } = atWar('masinissa_zama');
    asCmd(s, war);
    regesComitesMonthly(s);
    const court0 = foreignOf(s, 'numidia').you ?? 0;
    const out = resolveEvent(s, 0);
    const shift = s.flags[counselKey('hannibal', 'zama')];
    expect([0.1, -0.05]).toContain(shift);
    expect(counselShift(s, 'hannibal', 'zama')).toBe(shift);
    const x = exterus(s, 'numidia', 'Masinissa')!;
    expect(x).toBeTruthy();
    expect(regardOf(s, x)).toBe(8);
    expect(x.notes.some((n) => /right wing at Zama/.test(n.t))).toBe(true);
    expect(foreignOf(s, 'numidia').you).toBe(court0 + 5);
    expect(String(out ?? '')).not.toMatch(/undefined|NaN/);
  });

  it('a counsel taken moves the chapter\'s odds for the general who fights it, and the commander\'s hint says so', () => {
    const { s, war } = atWar('artavasdes_carrhae');
    const ch = HIST_BY_ID.carrhae.chapters[0];
    const base = npcChapterOdds(s, war, ch);
    s.flags[counselKey('carrhae', 'desert')] = 0.12;
    expect(npcChapterOdds(s, war, ch)).toBeCloseTo(Math.min(0.9, base + 0.12), 5);
    asCmd(s, war);
    const hint = EVENTS.hwc_carrhae_desert.options[0].hint!(s, { war: war.id });
    expect(hint).toMatch(/\+12% from a king's counsel/);
  });

  it('a man of the council may not be heeded: then the odds do not move, but the king remembers who spoke', () => {
    let unheeded = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const { s, war } = atWar('artavasdes_carrhae', seed);
      asStaff(s, war);
      s.rng = seed * 7919;
      regesComitesMonthly(s);
      resolveEvent(s, 0); // the Armenian road: taken 20%
      const x = exterus(s, 'armenia', 'Artavasdes II')!;
      expect(regardOf(s, x)).toBe(10);
      if (s.flags[counselKey('carrhae', 'desert')] === undefined) unheeded++;
      else expect(s.flags[counselKey('carrhae', 'carrhae')]).toBe(0.12);
    }
    expect(unheeded).toBeGreaterThan(15);
  });

  it('the counsel at Numantia bears on the bought peace of 111 BC', () => {
    const { s, war } = atWar('jugurtha_numantia');
    asStaff(s, war);
    regesComitesMonthly(s);
    expect(s.pending[0]?.eventId).toBe('regcons_jugurtha_numantia');
    const hint = EVENTS.regcons_jugurtha_numantia.options[1].hint!(s, s.pending[0].ctx);
    expect(hint).toMatch(/A Bought Peace −5%, in The War with Jugurtha/);
    resolveEvent(s, 1);
    expect(s.flags[counselKey('jugurtha', 'gold')]).toBe(-0.05);
    expect(exterus(s, 'numidia', 'Jugurtha')?.born).toBe(-160);
  });

  it('every scene reads cleanly for a commander, a man of the council and a centurion, and every hint has its numbers', () => {
    for (const c of CONSILIA) {
      for (const seat of ['cmd', 'staff', 'ranks'] as const) {
        const { s, war } = atWar(c.id);
        if (seat === 'cmd') asCmd(s, war);
        else if (seat === 'staff') asStaff(s, war);
        else s.player.soldier = { province: c.province ?? war.province, rank: 3 } as never;
        const ev = EVENTS[`regcons_${c.id}`];
        const ctx = { war: war.id, seat };
        expect(ev.valid!(s, ctx), `${c.id} ${seat}`).toBe(true);
        const text = ev.text(s, ctx);
        expect(text, `${c.id} ${seat}`).not.toMatch(/undefined|NaN|\byou has\b|\bYou smiles\b|\byou says\b/);
        for (const o of ev.options) {
          const hint = o.hint!(s, ctx);
          expect(hint, `${c.id} ${seat}`).toMatch(/\d/);
          expect(hint).not.toMatch(/undefined|NaN/);
          if (seat === 'cmd') expect(hint, `${c.id}: a commander is never refused`).not.toMatch(/council takes it/);
          const label = o.labelFn ? o.labelFn(s, ctx) : o.label;
          expect(label.length).toBeGreaterThan(5);
        }
      }
    }
  });

  it('a soldier in the ranks or a man of the council can be wounded riding with the king; a commander cannot', () => {
    let wounded = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const { s, war } = atWar('antiochus_jerusalem', seed);
      s.player.soldier = { province: war.province, rank: 3 } as never;
      s.rng = seed * 104729;
      regesComitesMonthly(s);
      const out = String(resolveEvent(s, 0) ?? '');
      if (/You are wounded/.test(out)) wounded++;
    }
    expect(wounded).toBeGreaterThan(3);
    expect(wounded).toBeLessThan(20);
    const { s, war } = atWar('antiochus_jerusalem');
    asCmd(s, war);
    expect(EVENTS.regcons_antiochus_jerusalem.options[0].hint!(s, { war: war.id, seat: 'cmd' })).not.toMatch(/wounded/);
  });
});
