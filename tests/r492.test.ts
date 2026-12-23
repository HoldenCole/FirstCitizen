// R492: courts as places with people. A court the house stays at has the named people of data/aulici.ts in their
// years; the guest-friend names them once; the house can back one of them, carry a letter, speak for a match between
// two courts (engine/aula.ts); the man it backed is the friend who writes when the king is dying, and history still
// holds (engine/regisMors.ts); each one's end is told in its year; and an old save loads without the new state.
import { idesFell } from './idesFell';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { migrate } from '../src/engine/game';
import type { GameState } from '../src/engine/types';
import { AULAE, AULICI, MATCHES, endYear, recOf } from '../src/data/aulici';
import { POWER_DEFS, rulerIn } from '../src/data/powers';
import { BONDS } from '../src/data/alliances';
import { WEDDINGS, weddingGift } from '../src/engine/nuptiaeRegum';
import { AULA, aulaMonthly, matchCost } from '../src/engine/aula';
import { aulaOf, backedWriter, courtNow } from '../src/engine/aulaState';
import { courtHere } from '../src/engine/abroad';
import { foreignOf, rulerNow } from '../src/engine/foreignState';
import { exterus, knowExterus, regardOf } from '../src/engine/exteri';
import { successions } from '../src/engine/foreign';
import { DEATHBEDS, letterMonth, regisMorsMonthly } from '../src/engine/regisMors';

type Ctx = Record<string, string | number>;
const BROKEN = /undefined|NaN|null|Infinity|\[object/;
const game = (sc: string, seed = 7): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc, startAge: 25 } as never);
  s.pending = [];
  idesFell(s); // history's years after 44 BC
  s.world.wars = [];
  s.player.money = 50_000;
  return s;
};
const setAt = (s: GameState, at: number) => { s.year = Math.floor(at / 12); s.month = at - s.year * 12; };
/** A season as a guest at the court of `pid`, begun `since` months ago. */
function stay(s: GameState, pid: string, since = 1, friend?: string): void {
  s.sflags.seasonAt = `court:${pid}`;
  s.sflags.seasonWho = s.playerId;
  s.flags.seasonFrom = s.stats.monthsPlayed - since;
  s.flags.seasonMonths = 8;
  const f = foreignOf(s, pid);
  f.you = 30;
  f.rulerSeen = rulerNow(s, pid);
  if (friend) { f.friend = friend; knowExterus(s, pid, friend, 'friend', { token: true }); } else delete f.friend;
}
/** Move the clock a month on (the stay's month count follows). */
const tick = (s: GameState) => { s.stats.monthsPlayed++; setAt(s, s.year * 12 + s.month + 1); };
const pendingOf = (s: GameState, id: string) => s.pending.find((p) => p.eventId === id)?.ctx as Ctx | undefined;
/** Every text a scene shows, for the broken-value check. */
function shown(s: GameState, id: string, c: Ctx): string {
  const ev = EVENTS[id];
  const parts = [typeof ev.title === 'function' ? ev.title(s, c) : ev.title, typeof ev.text === 'function' ? ev.text(s, c) : ev.text];
  for (const o of ev.options) if (!o.hidden?.(s, c)) parts.push(o.labelFn?.(s, c) ?? o.label, o.hint?.(s, c) ?? '');
  return parts.join(' | ');
}
/** A court met: its intro resolved. */
function meetCourt(s: GameState): Ctx {
  aulaMonthly(s);
  const c = pendingOf(s, 'aula_intro')!;
  expect(c).toBeTruthy();
  EVENTS.aula_intro.options[0].effect(s, c);
  s.pending = [];
  return c;
}

describe('R492: the people of a court', () => {
  it('every courtier is dated inside his life, his rivals and letters are of his own court, and every court\'s rulers reign in its years', () => {
    const keys = new Set<string>();
    for (const a of AULAE) {
      const def = POWER_DEFS[a.power];
      expect(def, a.id).toBeTruthy();
      for (let y = a.from; y <= a.to; y++) {
        const there = a.men.filter((m) => y >= m.from && y <= m.to);
        if (there.length >= 3) expect(a.kings, `${a.id} ${y}`).toContain(rulerIn(def, y)?.name);
      }
      for (const m of a.men) {
        expect(keys.has(m.key), m.key).toBe(false);
        keys.add(m.key);
        expect(m.power).toBe(a.power);
        expect(m.born).toBeLessThan(m.from);
        expect(m.till, m.key).toBeGreaterThanOrEqual(m.to);
        expect(m.from).toBeLessThanOrEqual(m.to);
        if (m.end) expect(endYear(m), m.key).toBeGreaterThan(m.to);
        for (const r of m.rival ?? []) expect(a.men.map((x) => x.key), `${m.key} rival ${r}`).toContain(r);
        if (m.letter && m.letter.to !== 'rome') expect(a.men.map((x) => x.key), `${m.key} letter`).toContain(m.letter.to);
        expect(m.stance).toBeGreaterThanOrEqual(-100);
        expect(m.stance).toBeLessThanOrEqual(100);
        expect(m.sway).toBeGreaterThan(0);
        expect(m.sway).toBeLessThan(1);
      }
      // a court has three to five people in every year it counts
      const counts = Array.from({ length: a.to - a.from + 1 }, (_, i) => a.men.filter((m) => a.from + i >= m.from && a.from + i <= m.to).length).filter((n) => n >= 3);
      expect(counts.length, a.id).toBeGreaterThan(0);
      for (const n of counts) expect(n).toBeLessThanOrEqual(5);
    }
    // two people of one power never share a record across the ages
    const recs = Object.values(AULICI).map((m) => `${m.power}|${recOf(m)}`);
    expect(new Set(recs).size).toBe(recs.length);
    for (const m of MATCHES) {
      expect(AULAE.some((a) => a.id === m.court), m.id).toBe(true);
      expect(POWER_DEFS[m.other], m.id).toBeTruthy();
      if (m.bond) { expect(BONDS.some((b) => b.id === m.bond), m.id).toBe(true); expect(WEDDINGS[m.bond], m.id).toBeTruthy(); }
    }
  });

  it('a courtier is at court only in his years and under his king', () => {
    const s = game('catiline');
    const at = (y: number) => { s.year = y; return courtNow(s, 'judaea')?.men.map((m) => m.key); };
    expect(at(-20)).toBeUndefined();
    expect(at(-18)).toEqual(['salome', 'pheroras', 'alexander']);
    expect(at(-10)).toEqual(['salome', 'pheroras', 'alexander', 'antipater', 'nicolaus']);
    expect(at(-7)).toEqual(['salome', 'pheroras', 'antipater', 'nicolaus']);
    expect(at(-5)).toEqual(['salome', 'nicolaus', 'antipas']);
    expect(at(-4)).toBeUndefined(); // Archelaus reigns: Herod's court is no more
    // a ruler of the game's making keeps no one of history's court
    s.year = -10;
    const f = foreignOf(s, 'judaea');
    f.ruler = 'Antigonus'; f.rulerUntil = -9;
    expect(courtNow(s, 'judaea')).toBeUndefined();
    delete f.ruler; delete f.rulerUntil;
    const h = game('hannibal');
    const alex = (y: number) => { h.year = y; return courtNow(h, 'ptolemies')?.men.map((m) => m.key); };
    expect(alex(-206)).toEqual(['sosibius', 'agathocles', 'agathoclea', 'arsinoe3']);
    expect(alex(-203)).toEqual(['agathocles', 'agathoclea', 'tlepolemus', 'sosibius2', 'aristomenes']);
    expect(alex(-199)).toBeUndefined(); // only two named people that year
    expect(alex(-196)).toEqual(['aristomenes', 'polycrates', 'scopas']);
    const p = game('nero');
    const par = (y: number) => { p.year = y; return courtNow(p, 'parthia')?.men.map((m) => m.key); };
    expect(par(33)).toBeUndefined();
    expect(par(35)).toEqual(['sinnaces', 'abdus', 'orodes', 'abdagaeses']);
    expect(par(37)).toBeUndefined();
    // the court of another power has none of them
    s.year = -10;
    expect(courtNow(s, 'nabataeans')).toBeUndefined();
  });

  it('the guest-friend names the court\'s people once; a later stay meets only the new faces', () => {
    const s = game('catiline');
    setAt(s, -10 * 12 + 4);
    stay(s, 'judaea', 1, 'Eleazar');
    expect(courtHere(s)).toEqual({ pid: 'judaea', how: 'season', since: s.stats.monthsPlayed - 1 });
    aulaMonthly(s);
    const c = pendingOf(s, 'aula_intro')!;
    expect(c).toBeTruthy();
    const text = shown(s, 'aula_intro', c);
    expect(text).not.toMatch(BROKEN);
    expect(text).toContain('Your guest-friend Eleazar takes you through the court at Jerusalem');
    expect(text).toContain('Salome, the king\'s sister');
    expect(text).toContain('Nicolaus, of Damascus');
    const out = EVENTS.aula_intro.options[0].effect(s, c);
    expect(out).toContain(`each with a regard of ${AULA.first} for your house`);
    expect(aulaOf(s).met.herod).toBe(-10);
    for (const k of ['salome', 'pheroras', 'alexander', 'antipater', 'nicolaus']) {
      const x = exterus(s, 'judaea', recOf(AULICI[k]))!;
      expect(x, k).toBeTruthy();
      expect(x.role).toBe('met');
      expect(regardOf(s, x)).toBe(AULA.first);
    }
    expect(exterus(s, 'judaea', 'Salome')!.she).toBe(true);
    // the rest of the stay: no second introduction
    s.pending = [];
    for (let i = 0; i < 4; i++) { tick(s); aulaMonthly(s); expect(pendingOf(s, 'aula_intro')).toBeUndefined(); s.pending = []; }
    // a stay years later: Antipas is new, and is met in a line, not a scene
    setAt(s, -5 * 12 + 2);
    stay(s, 'judaea', 1, 'Eleazar');
    const logs = s.log.length;
    aulaMonthly(s);
    expect(pendingOf(s, 'aula_intro')).toBeUndefined();
    const line = s.log.slice(logs).map((l) => l.text).join(' ');
    expect(line).toContain('new faces at court');
    expect(line).toContain('Antipas, the king\'s young son by Malthace');
    expect(exterus(s, 'judaea', 'Antipas')).toBeTruthy();
  });

  it('a guest-friend who is one of the court\'s people names the others; without one the chamberlain does', () => {
    const s = game('nero');
    setAt(s, 35 * 12 + 3);
    stay(s, 'parthia', 1, 'Sinnaces');
    aulaMonthly(s);
    const c = pendingOf(s, 'aula_intro')!;
    const text = shown(s, 'aula_intro', c);
    expect(text).toContain('Your guest-friend Sinnaces is one of the court\'s own people, and names the others to you');
    expect(text).not.toContain('Sinnaces, a noble of great family');
    expect(text).toContain('Abdus, a eunuch');
    EVENTS.aula_intro.options[0].effect(s, c);
    expect(exterus(s, 'parthia', 'Sinnaces')!.role).toBe('friend');
    const h = game('hannibal');
    setAt(h, -206 * 12 + 3);
    stay(h, 'ptolemies', 1);
    aulaMonthly(h);
    expect(shown(h, 'aula_intro', pendingOf(h, 'aula_intro')!)).toContain('The king\'s chamberlain takes you through the court at Alexandria');
  });

  it('backing one of them: its cost, his regard and his rival\'s, the king\'s view at stated odds, the court\'s regard and Rome', () => {
    const s = game('catiline', 3);
    setAt(s, -13 * 12 + 4); // no match at that court this year: the parties come first
    stay(s, 'judaea', 1, 'Eleazar');
    meetCourt(s);
    tick(s);
    aulaMonthly(s);
    const c = pendingOf(s, 'aula_partes')!;
    expect(c).toBeTruthy();
    expect(String(c.ks).split(',')).toEqual(['salome', 'pheroras', 'alexander', 'antipater', 'nicolaus']);
    const text = shown(s, 'aula_partes', c);
    expect(text).not.toMatch(BROKEN);
    const ev = EVENTS.aula_partes;
    expect(ev.options).toHaveLength(6);
    for (const [i, o] of ev.options.entries()) expect(o.hint!(s, c), `option ${i}`).toMatch(/\d/);
    // Salome: 70% the king takes it well, her rival Alexander takes it ill, the court warms (she has the ear), Rome notes it
    const hint = ev.options[0].hint!(s, c);
    expect(hint).toContain(`Costs 500 denarii in gifts to her friends. Salome's own regard for your house +${AULA.back} (10 → 25)`);
    expect(hint).toContain('Alexander\'s −10 (10 → 0)');
    expect(hint).toContain('70%: the king takes it well (King Herod\'s own regard +6');
    expect(hint).toContain('the court\'s regard +4 (30 → 34): she has the king\'s ear');
    expect(hint).toContain('Influence +2 at Rome');
    // she is at court when Herod is dying, and history keeps her there: the letter will be hers
    expect(hint).toContain('When Herod is dying, she is the friend who writes to your house, while her own regard is 20 or more');
    expect(ev.options[1].hint!(s, c)).not.toContain('is dying'); // Pheroras leaves the court before it
    const money = s.player.money;
    const out = ev.options[0].effect(s, c);
    expect(out).not.toMatch(BROKEN);
    expect(s.player.money).toBe(money - AULA.gift);
    expect(regardOf(s, exterus(s, 'judaea', 'Salome')!)).toBe(25);
    expect(regardOf(s, exterus(s, 'judaea', 'Alexander, son of Herod')!)).toBe(0);
    expect(foreignOf(s, 'judaea').you).toBe(34);
    expect(Math.abs(regardOf(s, exterus(s, 'judaea', 'Herod')!))).toBe(AULA.king);
    expect(aulaOf(s).backs.judaea).toBe('salome');
    expect(out).toMatch(/Salome's own regard for your house \+15 \(now 25\)/);
    // Salome is backed already: her slot is blocked; Pheroras, without the king's ear, cools the court
    expect(ev.options[0].blocked!(s, c)).toBe('Your house stands with them already.');
    const ph = ev.options[1].hint!(s, c);
    expect(ph).toContain('the court\'s regard −2 (34 → 32): he has not the king\'s ear');
    expect(ph).toContain('Salome\'s, whom your house backed until now, −10 (25 → 15)');
    // the empty sixth slot is hidden and blocked; staying out costs nothing
    const four = { ...c, ks: 'salome,pheroras' };
    expect(ev.options[3].hidden!(s, four)).toBe(true);
    expect(ev.options[3].blocked!(s, four)).toBeTruthy();
    expect(ev.options[5].hint!(s, c)).toContain('Free (0 denarii)');
  });

  it('a letter: carried sealed, read first at stated odds, handed to the king, or refused', () => {
    const base = () => {
      const s = game('catiline', 5);
      setAt(s, -13 * 12 + 4);
      stay(s, 'judaea', 1, 'Eleazar');
      meetCourt(s);
      tick(s); aulaMonthly(s); s.pending = []; // the parties scene: passed by
      tick(s); aulaMonthly(s);
      return s;
    };
    const s = base();
    const c = pendingOf(s, 'aula_litterae')!;
    expect(c).toBeTruthy();
    expect(c.w).toBe('salome');
    expect(c.to).toBe('rome');
    const text = shown(s, 'aula_litterae', c);
    expect(text).not.toMatch(BROKEN);
    expect(text).toContain('Salome asks you to carry a letter to Livia, Caesar\'s wife');
    const ev = EVENTS.aula_litterae;
    for (const o of ev.options) expect(o.hint!(s, c)).toMatch(/\d/);
    expect(ev.options[1].hint!(s, c)).toMatch(/^\d+% \(your intrigue\)/);
    const inf = s.player.influence;
    const sealed = ev.options[0].effect(s, c);
    expect(sealed).toContain('Salome\'s own regard for your house +10 (now 20)');
    expect(s.player.influence).toBeGreaterThan(inf);
    const k = base();
    const kc = pendingOf(k, 'aula_litterae')!;
    const kingOut = ev.options[2].effect(k, kc);
    expect(kingOut).toContain('King Herod\'s own regard for your house +10');
    expect(kingOut).toContain('the court\'s regard for you +5 (now 35)');
    expect(regardOf(k, exterus(k, 'judaea', 'Salome')!)).toBe(AULA.first + AULA.betrayWriter);
    const r = base();
    expect(ev.options[3].effect(r, pendingOf(r, 'aula_litterae')!)).toContain('Salome\'s own regard for your house −5 (now 5)');
    // reading first goes one way or the other, and says which
    for (let seed = 1; seed <= 6; seed++) {
      const g = base();
      g.rng = seed * 7919;
      const o = ev.options[1].effect(g, pendingOf(g, 'aula_litterae')!);
      expect(o).not.toMatch(BROKEN);
      expect(o).toMatch(/no one is the wiser|The seal comes back crooked/);
    }
  });

  it('a letter between two of the court\'s people goes only while both are there', () => {
    const s = game('catiline', 9);
    setAt(s, -10 * 12 + 4);
    stay(s, 'judaea', 1, 'Eleazar');
    meetCourt(s);
    const ev = EVENTS.aula_litterae;
    const c: Ctx = { pid: 'judaea', court: 'herod', w: 'pheroras', to: 'antipater', o: 0 };
    expect(ev.valid!(s, c)).toBe(true);
    expect(shown(s, 'aula_litterae', c)).toContain('to his nephew Antipater');
    expect(ev.options[0].hint!(s, c)).toContain('Antipater\'s +5 (10 → 15)');
    const out = ev.options[0].effect(s, c);
    expect(out).toContain('put it into Antipater\'s own hands');
    expect(regardOf(s, exterus(s, 'judaea', 'Antipater, son of Herod')!)).toBe(15);
    s.year = -5; // Antipater is in chains and Pheroras dead: the letter is no longer asked
    expect(ev.valid!(s, c)).toBe(false);
  });

  it('a match between two courts: history makes or breaks it, the dice decide the house\'s part', () => {
    const s = game('catiline', 4);
    setAt(s, -11 * 12 + 3);
    stay(s, 'judaea', 1, 'Eleazar');
    meetCourt(s);
    tick(s);
    aulaMonthly(s);
    const c = pendingOf(s, 'aula_nuptiae')!;
    expect(c).toBeTruthy();
    expect(c.m).toBe('syllaeus');
    const ev = EVENTS.aula_nuptiae;
    const text = shown(s, 'aula_nuptiae', c);
    expect(text).not.toMatch(BROKEN);
    expect(text).toContain('Syllaeus, who runs the Nabataean kingdom for King Obodas');
    for (const o of ev.options) expect(o.hint!(s, c)).toMatch(/\d/);
    const hint = ev.options[0].hint!(s, c);
    expect(hint).toContain('Costs 1,000 denarii a court (2,000 denarii). History will break the match as it did');
    expect(hint).toContain('70%: both courts credit your house'); // a guest-friend at the court: +20 points
    const money = s.player.money;
    const out = ev.options[0].effect(s, c);
    expect(out).not.toMatch(BROKEN);
    expect(out).toContain('the match is off');
    expect(s.player.money).toBe(money - 2000);
    expect(aulaOf(s).heard['m:syllaeus']).toBe(-11);
    expect(exterus(s, 'nabataeans', 'Syllaeus')).toBeTruthy();
    expect(ev.valid!(s, c)).toBe(false); // spoken: not asked again
    // speaking against a match history breaks pleases the king, and Salome remembers
    const g = game('catiline', 4);
    setAt(g, -11 * 12 + 3);
    stay(g, 'judaea', 1, 'Eleazar');
    meetCourt(g);
    const against = ev.options[1].effect(g, { pid: 'judaea', court: 'herod', m: 'syllaeus' });
    expect(against).toContain('King Herod\'s own regard for your house +6');
    expect(against).toContain('Salome\'s own regard for your house −10');
    // a match that begins a kin bond is priced as the wedding engine/nuptiaeRegum.ts prices it
    const w = game('catiline', 4);
    setAt(w, -18 * 12 + 3);
    stay(w, 'judaea', 1, 'Eleazar');
    const gl = MATCHES.find((m) => m.id === 'glaphyra')!;
    expect(matchCost(w, gl)).toBe(weddingGift(w, { b: 'glaphyra' }));
    meetCourt(w);
    tick(w);
    aulaMonthly(w);
    const wc = pendingOf(w, 'aula_nuptiae')!;
    expect(wc.m).toBe('glaphyra');
    expect(ev.options[0].hint!(w, wc)).toContain(`Costs ${weddingGift(w, { b: 'glaphyra' }).toLocaleString('en-US')} denarii a court`);
    const won = ev.options[0].effect(w, wc);
    expect(won).toContain('Alexander is to marry Glaphyra');
    expect(won).not.toMatch(BROKEN);
  });

  it('the dying king: the courtier the house backed writes, and history holds at the new reign', () => {
    const e = DEATHBEDS.find((d) => d.power === 'judaea' && d.king === 'Herod')!;
    const setup = (seed: number) => {
      const s = game('catiline', seed);
      setAt(s, letterMonth(e)!);
      const f = foreignOf(s, 'judaea');
      f.you = 40;
      f.rulerSeen = 'Herod';
      delete f.friend; // no guest-friend at that court: the courtier alone can write
      for (const [id, o] of Object.entries(s.foreign ?? {})) if (id !== 'judaea') o.rulerSeen = rulerNow(s, id);
      aulaOf(s).met.herod = -10;
      const x = knowExterus(s, 'judaea', 'Salome', 'met', { she: true });
      x.regard = 30;
      aulaOf(s).backs.judaea = 'salome';
      return s;
    };
    const s = setup(2);
    expect(backedWriter(s, 'judaea', 'Herod', 'Archelaus', -4)).toEqual({ name: 'Salome', at: 'Jerusalem' });
    regisMorsMonthly(s);
    const c = pendingOf(s, 'regis_mors')!;
    expect(c).toBeTruthy();
    expect(c.friend).toBe('Salome');
    expect(c.aul).toBe(1);
    expect(s.sflags.rmBy_judaea).toBe('Salome');
    const text = String(EVENTS.regis_mors.text(s, c));
    expect(text).toMatch(/Salome (at|writes from) Jerusalem|Salome of Jerusalem/);
    expect(text).toContain('Salome writes that some at court look to Antipas');
    expect(text).not.toMatch(BROKEN);
    expect(EVENTS.regis_mors.options[1].hint!(s, c)).toContain('Salome keeps her place at court either way');
    expect(EVENTS.regis_mors.valid!(s, c)).toBe(true);
    // a cold courtier, or one history ends before the new reign, does not write
    const cold = setup(2);
    exterus(cold, 'judaea', 'Salome')!.regard = 5;
    expect(backedWriter(cold, 'judaea', 'Herod', 'Archelaus', -4)).toBeUndefined();
    const h = game('hannibal');
    const pe = DEATHBEDS.find((d) => d.power === 'ptolemies' && d.king === 'Ptolemy IV')!;
    setAt(h, letterMonth(pe)!);
    aulaOf(h).backs.ptolemies = 'arsinoe3';
    knowExterus(h, 'ptolemies', recOf(AULICI.arsinoe3), 'met', { she: true }).regard = 40;
    expect(backedWriter(h, 'ptolemies', 'Ptolemy IV', 'Ptolemy V', -204)).toBeUndefined(); // put to death at the king's death
    aulaOf(h).backs.ptolemies = 'agathoclea';
    knowExterus(h, 'ptolemies', 'Agathoclea', 'met', { she: true }).regard = 40;
    expect(backedWriter(h, 'ptolemies', 'Ptolemy IV', 'Ptolemy V', -204)?.name).toBe('Agathoclea');
    // the house stands with Antipas: whatever the dice, Archelaus reigns as history has it, and Salome keeps her place
    for (let seed = 1; seed <= 8; seed++) {
      const g = setup(seed);
      regisMorsMonthly(g);
      const gc = pendingOf(g, 'regis_mors')!;
      EVENTS.regis_mors.options[1].effect(g, gc);
      g.pending = [];
      setAt(g, -4 * 12);
      const logs = g.log.length;
      successions(g);
      expect(rulerNow(g, 'judaea')).toBe('Archelaus');
      const x = exterus(g, 'judaea', 'Salome')!;
      expect(x.at, `seed ${seed}`).toBeUndefined();
      const line = g.log.slice(logs).map((l) => l.text).join(' ');
      expect(line).toContain('Caesar hears both sons out and divides the kingdom');
      expect(line).not.toMatch(BROKEN);
      expect(g.sflags.rmBy_judaea).toBeUndefined();
    }
    // with no stake in the succession, the courtier speaks for the house: the court's regard falls by a quarter
    const q = setup(3);
    regisMorsMonthly(q);
    EVENTS.regis_mors.options[3].effect(q, pendingOf(q, 'regis_mors')!);
    q.pending = [];
    setAt(q, -4 * 12);
    const logs = q.log.length;
    successions(q);
    expect(q.log.slice(logs).map((l) => l.text).join(' ')).toContain('Salome speaks for your house at the new court');
    expect(foreignOf(q, 'judaea').you).toBe(30);
  });

  it('the side\'s own man as the courtier who writes goes the way history took him; the guest-friend stays', () => {
    const e = DEATHBEDS.find((d) => d.power === 'ptolemies' && d.king === 'Ptolemy IV')!;
    const s = game('hannibal', 12);
    setAt(s, letterMonth(e)!);
    for (const [id, o] of Object.entries(s.foreign ?? {})) if (id !== 'ptolemies') o.rulerSeen = rulerNow(s, id);
    stay(s, 'ptolemies', 1, 'Polycrates');
    delete s.sflags.seasonAt; // home again: the letter comes to Rome
    aulaOf(s).met.alexandria = -206;
    knowExterus(s, 'ptolemies', 'Agathocles', 'met').regard = 30;
    aulaOf(s).backs.ptolemies = 'agathocles';
    regisMorsMonthly(s);
    const c = pendingOf(s, 'regis_mors')!;
    expect(c.friend).toBe('Agathocles');
    expect(String(EVENTS.regis_mors.text(s, c))).toContain('Agathocles asks whether your house will stand with him');
    EVENTS.regis_mors.options[1].effect(s, c);
    s.pending = [];
    setAt(s, -204 * 12);
    const logs = s.log.length;
    successions(s);
    const line = s.log.slice(logs).map((l) => l.text).join(' ');
    expect(rulerNow(s, 'ptolemies')).toBe('Ptolemy V');
    expect(line).toContain('Agathocles, whom your house backed at that court, is dead');
    expect(foreignOf(s, 'ptolemies').friend).toBe('Polycrates');
    expect(exterus(s, 'ptolemies', 'Agathocles')!.at).toBe('dead');
    // his end, as history tells it, is not told twice
    setAt(s, -202 * 12);
    const before = s.log.length;
    aulaMonthly(s);
    expect(s.log.slice(before).map((l) => l.text).join(' ')).not.toContain('torn Agathocles apart');
  });

  it('each one\'s end is told in its year to a house that met him, once, and the house\'s backing goes with him', () => {
    const s = game('catiline', 6);
    setAt(s, -10 * 12 + 4);
    stay(s, 'judaea', 1, 'Eleazar');
    meetCourt(s);
    aulaOf(s).backs.judaea = 'antipater';
    delete s.sflags.seasonAt;
    setAt(s, -7 * 12);
    let logs = s.log.length;
    aulaMonthly(s);
    let told = s.log.slice(logs).map((l) => l.text).join(' ');
    expect(told).toContain('News from Jerusalem: The king\'s sons by Mariamne, Alexander and Aristobulus, have been condemned');
    expect(exterus(s, 'judaea', 'Alexander, son of Herod')!.at).toBe('dead');
    expect(told).not.toContain('Antipater');
    setAt(s, -5 * 12);
    logs = s.log.length;
    aulaMonthly(s);
    told = s.log.slice(logs).map((l) => l.text).join(' ');
    expect(told).toContain('Pheroras, the king\'s brother, has died in his tetrarchy');
    expect(told).toContain('condemned before Varus');
    expect(told).toContain('Your house has lost the man it backed there.');
    expect(exterus(s, 'judaea', 'Pheroras')!.at).toBe('dead');
    expect(exterus(s, 'judaea', 'Antipater, son of Herod')!.at).toBe('gone');
    expect(aulaOf(s).backs.judaea).toBeUndefined();
    expect(told).not.toMatch(BROKEN);
    logs = s.log.length;
    s.month = 5;
    aulaMonthly(s);
    expect(s.log.length).toBe(logs);
    // a man the house never met is not told of
    expect(exterus(s, 'judaea', 'Antipas')).toBeUndefined();
    // the king's death: Salome keeps her place, rich, and is told of once
    setAt(s, -4 * 12);
    logs = s.log.length;
    aulaMonthly(s);
    told = s.log.slice(logs).map((l) => l.text).join(' ');
    expect(told).toContain('Salome comes out of her brother\'s death rich');
    expect(exterus(s, 'judaea', 'Salome')!.at).toBeUndefined();
  });

  it('a guest-friend who is one of them goes with his end, and the house hears it', () => {
    const s = game('hannibal', 8);
    setAt(s, -203 * 12 + 2);
    stay(s, 'ptolemies', 1, 'Agathocles');
    meetCourt(s);
    delete s.sflags.seasonAt;
    setAt(s, -202 * 12);
    const logs = s.log.length;
    aulaMonthly(s);
    const told = s.log.slice(logs).map((l) => l.text).join(' ');
    expect(told).toContain('torn Agathocles apart in the stadium');
    expect(told).toContain('Your house has lost its guest-friend at that court.');
    expect(foreignOf(s, 'ptolemies').friend).toBeUndefined();
    expect(exterus(s, 'ptolemies', 'Agathocles')!.at).toBe('dead');
  });

  it('an embassy waiting on the king and an exile\'s refuge are stays at court too', () => {
    const s = game('catiline');
    setAt(s, -13 * 12 + 4);
    s.sflags.abroadMission = 'judaea';
    s.flags.abroadFrom = s.stats.monthsPlayed - 1;
    expect(courtHere(s)).toEqual({ pid: 'judaea', how: 'embassy', since: s.stats.monthsPlayed - 1 });
    aulaMonthly(s);
    expect(pendingOf(s, 'aula_intro')?.court).toBe('herod');
    delete s.sflags.abroadMission;
    s.pending = [];
    aulaMonthly(s);
    expect(s.aula?.stay).toBeUndefined(); // home: the stay is over
  });

  it('an old save loads without the courts, and the courts are made when first needed', () => {
    const s = game('catiline');
    const old = JSON.parse(JSON.stringify(s));
    delete old.aula;
    old.version = 17;
    const m = migrate(old);
    expect(m.version).toBe(18);
    expect(m.aula).toBeUndefined();
    setAt(m, -10 * 12 + 4);
    m.world.wars = [];
    stay(m, 'judaea', 1);
    aulaMonthly(m);
    expect(pendingOf(m, 'aula_intro')).toBeTruthy();
    expect(m.aula?.stay?.c).toBe('herod');
    expect(JSON.parse(JSON.stringify(m)).aula.stay.c).toBe('herod');
  });
});
