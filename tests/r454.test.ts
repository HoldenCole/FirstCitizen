// R454: the friend across the frontier grows old, and more than one tie at each start. Every person the house knows
// abroad has years read from his name; a year before the house's guest-friend dies he writes of his old age, and when
// he dies his heir (the young man who lodged under your roof, if there was one) asks whether the token holds; across a
// war, or from a fallen court, the friendship ends with him; the others the house knows die quietly and word comes
// home. And the starts that offered one tie to an old house or a soldier's now offer several.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import type { Background, Exterus, GameState } from '../src/engine/types';
import { TIES } from '../src/engine/tieAbroad';
import { atWarWithRome, foreignOf, foreignView } from '../src/engine/foreignState';
import { POWER_DEFS } from '../src/data/powers';
import { exterKey, exterus, knowExterus } from '../src/engine/exteri';
import { DEATH_AGE, SENECTUS, bornOf, diesOf, senectusMonthly, tombGift } from '../src/engine/senectus';

type Ctx = Record<string, string | number>;
const game = (sc: string, bg: Background = 'nobilis', seed = 11): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: bg, seed, scenario: sc, startAge: 20 } as never);
  s.pending = [];
  return s;
};
const tieOf = (s: GameState) => TIES.find((t) => t.id === s.sflags.tieAbroad)!;
const friendRec = (s: GameState): Exterus => { const t = tieOf(s); return exterus(s, t.power, foreignView(s, t.power)!.friend!)!; };
/** Run the months from now to the month given (absolute: year × 12 + month), stopping at the first scene. */
function runTo(s: GameState, abs: number, stopAt?: string): void {
  while (s.year * 12 + s.month < abs) {
    s.month++;
    if (s.month > 11) { s.month = 0; s.year++; }
    senectusMonthly(s);
    if (stopAt && s.pending.some((p) => p.eventId === stopAt)) return;
  }
}
const pend = (s: GameState, id: string) => s.pending.find((p) => p.eventId === id);

describe('R454: more than one tie where a start offered one', () => {
  const ids = (sc: string, bg: Background) => { const out = new Set<string>(); for (let seed = 1; seed <= 24; seed++) out.add(game(sc, bg, seed).sflags.tieAbroad); return out; };
  it('an old house of 218 BC, AD 68, 98, 250, 303 and 312, and only the soldier of 91 BC, can inherit more than one tie', () => {
    expect(ids('hannibal', 'nobilis').size).toBeGreaterThan(1);
    for (const sc of ['nero', 'trajan', 'decius', 'diocletian', 'constantine']) expect(ids(sc, 'nobilis').size, sc).toBeGreaterThan(1);
    expect(ids('social', 'miles')).toContain('celtiberian_token');
    // a man from the ranks has no friend at a king's court (R545e)
    expect([...ids('nero', 'miles')]).toEqual([undefined]);
    expect([...ids('diocletian', 'miles')]).toEqual([undefined]);
  });
  it('each new tie names its friend in the chronicle, with no gaps, at every start that offers it', () => {
    const fresh = ['ilium_letter', 'phraates_sons', 'commagene_restored', 'cotys_aquila', 'malichus_archers', 'pharasmanes_rome', 'narseh_queens', 'celtiberian_token'];
    const seen = new Set<string>();
    for (const sc of ['hannibal', 'social', 'nero', 'trajan', 'decius', 'diocletian', 'constantine']) for (const bg of ['nobilis', 'miles'] as Background[]) for (let seed = 1; seed <= 24; seed++) {
      const s = game(sc, bg, seed);
      if (!fresh.includes(s.sflags.tieAbroad)) continue;
      seen.add(s.sflags.tieAbroad);
      const f = foreignView(s, tieOf(s).power)!.friend!;
      const line = s.log.find((l) => l.kind === 'world' && l.text.includes('(their regard for you +'))!;
      expect(line.text).toContain(f);
      expect(line.text).not.toMatch(/undefined|NaN|\$\{/);
    }
    expect([...seen].sort()).toEqual([...fresh].sort());
  });
  it('the envoy who fetched Narseh\'s queens is Apharban in AD 303, a man of the court by AD 312', () => {
    const s = game('diocletian', 'nobilis', 1);
    for (let seed = 1; seed <= 24; seed++) {
      const g = game('diocletian', 'nobilis', seed);
      if (g.sflags.tieAbroad === 'narseh_queens') { expect(foreignView(g, 'persia')!.friend).toBe('Apharban'); return; }
    }
    expect(s).toBeFalsy();
  });
});

describe('R454: the friend grows old', () => {
  it('the inherited friend is of the father\'s generation, and dies between 62 and 75', () => {
    for (const sc of ['gracchi', 'catiline', 'trajan']) for (let seed = 1; seed <= 6; seed++) {
      const s = game(sc, 'nobilis', seed);
      const x = friendRec(s);
      const a = s.year - bornOf(x);
      expect(a, `${sc} ${seed}`).toBeGreaterThanOrEqual(42);
      expect(a).toBeLessThanOrEqual(51);
      const d = diesOf(x) - bornOf(x);
      expect(d).toBeGreaterThanOrEqual(DEATH_AGE[0]);
      expect(d).toBeLessThanOrEqual(DEATH_AGE[1]);
      // and his years are the same in every reading: no dice
      const rng = s.rng;
      expect(diesOf(x)).toBe(diesOf(x));
      expect(s.rng).toBe(rng);
    }
  });

  it('a year before he dies he writes of his old age; when he dies his heir asks whether the token holds', () => {
    const s = game('gracchi', 'nobilis', 3);
    const t = tieOf(s);
    const x = friendRec(s);
    const dies = diesOf(x);
    // nothing in the first years
    runTo(s, (dies - 2) * 12);
    expect(s.pending).toEqual([]);
    runTo(s, (dies + 1) * 12, 'amicus_senex');
    const old = pend(s, 'amicus_senex')!;
    expect(old).toBeTruthy();
    expect(s.year).toBe(dies - 1);
    const c = old.ctx as Ctx;
    expect(EVENTS.amicus_senex.text(s, c)).toContain(x.name);
    expect(EVENTS.amicus_senex.text(s, c)).toContain(`${Number(c.age)}`);
    // the promise
    const y0 = foreignView(s, t.power)!.you ?? 0;
    EVENTS.amicus_senex.options[1].effect(s, c);
    expect(foreignView(s, t.power)!.you).toBe(Math.min(100, y0 + SENECTUS.pledgeRegard));
    expect(x.senex?.pledged).toBe(1);
    s.pending = [];
    runTo(s, (dies + 2) * 12, 'amicus_obit');
    const ob = pend(s, 'amicus_obit')!;
    expect(ob).toBeTruthy();
    expect(s.year).toBe(dies);
    expect(exterus(s, t.power, x.name)!.at).toBe('dead');
    const oc = ob.ctx as Ctx;
    const text = EVENTS.amicus_obit.text(s, oc);
    expect(text).toContain(x.name);
    expect(text).toContain(String(oc.heir));
    // take up the token in a letter: the heir is the friend, with a half of the token, and the promise counts
    const y1 = foreignView(s, t.power)!.you ?? 0;
    const hint = EVENTS.amicus_obit.options[1].hint!(s, oc);
    expect(hint).toContain(`+${SENECTUS.writeRegard + SENECTUS.pledgedBonus}`);
    EVENTS.amicus_obit.options[1].effect(s, oc);
    expect(foreignView(s, t.power)!.friend).toBe(String(oc.heir));
    const h = exterus(s, t.power, String(oc.heir))!;
    expect(h.token).toBe(true);
    expect(h.of).toBe(exterKey(t.power, x.name));
    expect(foreignView(s, t.power)!.you).toBe(Math.min(100, y1 + SENECTUS.writeRegard + SENECTUS.pledgedBonus));
    // the heir is a young man: he has his own years to live
    expect(diesOf(h)).toBeGreaterThan(s.year + 20);
  });

  it('the young man who lodged under your roof is the heir who writes', () => {
    const s = game('gracchi', 'nobilis', 3);
    const t = tieOf(s);
    const x = friendRec(s);
    knowExterus(s, t.power, 'Dazas', 'guest', { of: exterKey(t.power, x.name), note: 'lodged in your house' });
    x.senex = { dies: s.year + 1, wrote: 1 };
    runTo(s, (s.year + 3) * 12, 'amicus_obit');
    const oc = pend(s, 'amicus_obit')!.ctx as Ctx;
    expect(oc.heir).toBe('Dazas');
    expect(oc.known).toBe(1);
    expect(EVENTS.amicus_obit.text(s, oc)).toContain('Dazas');
    // a gift for the tomb
    s.player.money = 40_000;
    const g = Number(oc.gift);
    expect(g).toBeGreaterThanOrEqual(SENECTUS.giftMin);
    expect(g).toBeLessThanOrEqual(SENECTUS.giftMax);
    const m0 = s.player.money;
    EVENTS.amicus_obit.options[0].effect(s, oc);
    expect(s.player.money).toBe(m0 - g);
    expect(foreignView(s, t.power)!.friend).toBe('Dazas');
    expect(tombGift(s)).toBeLessThanOrEqual(SENECTUS.giftMax);
  });

  it('letting it end after a promise costs more, and the house has no friend there', () => {
    const s = game('catiline', 'nobilis', 2);
    const t = tieOf(s);
    const x = friendRec(s);
    x.senex = { dies: s.year + 1, wrote: 1, pledged: 1 };
    runTo(s, (s.year + 3) * 12, 'amicus_obit');
    const oc = pend(s, 'amicus_obit')!.ctx as Ctx;
    const y0 = foreignView(s, t.power)!.you ?? 0;
    const st0 = s.player.stress;
    expect(EVENTS.amicus_obit.options[2].hint!(s, oc)).toContain(`${SENECTUS.brokenRegard}`.replace('-', '−'));
    EVENTS.amicus_obit.options[2].effect(s, oc);
    expect(foreignView(s, t.power)!.friend).toBeUndefined();
    expect(foreignView(s, t.power)!.you).toBe(Math.max(-100, y0 + SENECTUS.brokenRegard));
    expect(s.player.stress).toBeGreaterThan(st0);
  });

  it('a physician sent in time: half the time he rallies for two to four years', () => {
    let rallied = 0, tries = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const s = game('gracchi', 'nobilis', seed);
      const x = friendRec(s);
      x.senex = { dies: s.year + 1 };
      runTo(s, (s.year + 2) * 12, 'amicus_senex');
      const p = pend(s, 'amicus_senex');
      if (!p) continue;
      tries++;
      s.player.money = 10_000;
      const before = diesOf(x);
      EVENTS.amicus_senex.options[0].effect(s, p.ctx as Ctx);
      expect(s.player.money).toBe(10_000 - SENECTUS.physician);
      const more = diesOf(x) - before;
      if (more) { rallied++; expect(more).toBeGreaterThanOrEqual(SENECTUS.rallyMin); expect(more).toBeLessThanOrEqual(SENECTUS.rallyMax); }
    }
    expect(tries).toBeGreaterThan(20);
    expect(rallied).toBeGreaterThan(tries * 0.2);
    expect(rallied).toBeLessThan(tries * 0.8);
  });

  it('across a war no letter comes: the friendship ends with him, and the chronicle says so', () => {
    const s = game('gracchi', 'nobilis', 3);
    // a Celtiberian guest-friend while Numantia holds out
    const f = foreignOf(s, 'iberians');
    f.friend = 'Corbis';
    const x = knowExterus(s, 'iberians', 'Corbis', 'friend', { born: s.year - 70 });
    x.senex = { dies: s.year + 1, wrote: 1 };
    if (!atWarWithRome(s, 'iberians')) s.world.wars.push({ id: 'wtest', name: POWER_DEFS.iberians.warName!, province: 'hispania_citerior', enemyStrength: 50, startedYear: s.year, progress: 0, severity: 2 } as never);
    expect(atWarWithRome(s, 'iberians')).toBe(true);
    runTo(s, (s.year + 3) * 12);
    expect(pend(s, 'amicus_obit')).toBeUndefined();
    expect(foreignView(s, 'iberians')!.friend).toBeUndefined();
    expect(x.at).toBe('dead');
    expect(s.log.some((l) => l.kind === 'world' && l.text.includes('Corbis') && l.text.includes('the friendship ends'))).toBe(true);
  });

  it('the others the house knows die quietly in their old age; a king whose reign runs on and men under its roof do not', () => {
    const s = game('gracchi', 'nobilis', 3);
    const met = knowExterus(s, 'bithynia', 'Boteiras', 'met', { born: s.year - 74, note: 'met at a summit' });
    const host = knowExterus(s, 'pontus', 'Dorylaus', 'guest', { born: s.year - 80, at: 'house' });
    // R518: a king dies when his dated reign says; Micipsa reigns over the Numidians until 118 BC, however old
    const king = knowExterus(s, 'numidia', 'Micipsa', 'king', { born: s.year - 90 });
    s.month = 11;
    runTo(s, (s.year + 2) * 12 + 1);
    expect(met.at).toBe('dead');
    expect(s.log.some((l) => l.kind === 'world' && l.text.includes('Boteiras') && l.text.includes('old age'))).toBe(true);
    expect(host.at).toBe('house');
    expect(king.at).toBeUndefined();
  });

  it('a boy head of house gets no old man\'s letter, but the heir\'s letter still comes', () => {
    const s = game('gracchi', 'nobilis', 3);
    const x = friendRec(s);
    const pc = s.people[s.playerId];
    x.senex = undefined;
    const dies = diesOf(x);
    // a boy of twelve when the old man would write
    pc.birthYear = dies - 1 - 12;
    runTo(s, (dies - 1) * 12 + 11);
    expect(pend(s, 'amicus_senex')).toBeUndefined();
    runTo(s, (dies + 1) * 12, 'amicus_obit');
    expect(pend(s, 'amicus_obit')).toBeTruthy();
  });
});
