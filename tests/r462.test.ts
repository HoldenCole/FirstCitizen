// R462: the king is dying. In the last year of a dying ruler's dated reign the house's guest-friend at his court writes
// that he is failing and whom the court looks to (engine/regisMors.ts); what the house does with the letter, a living
// friend at court, a king it helped in his exile (the Piper's loan) all change what the new reign does to the court's
// regard; a court Rome has not met tells it no successions at all; and the neighbour's raid and the returning token read
// as the court and the token are (engine/vicinus.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import type { Background, GameState } from '../src/engine/types';
import { POWER_DEFS, footingIn, rulerIn } from '../src/data/powers';
import { FIRST_CONTACT } from '../src/data/firstContact';
import { foreignOf, rulerNow } from '../src/engine/foreignState';
import { exterKey, exterus, knowExterus } from '../src/engine/exteri';
import { successions } from '../src/engine/foreign';
import { courtNews } from '../src/engine/tieLetter';
import { AHEAD, DEATHBEDS, REGIS, failingHeir, giftFor, letterMonth, planOf, regisMorsMonthly } from '../src/engine/regisMors';
import { tokenBackDue, tokenYear } from '../src/engine/vicinus';
import { player } from '../src/engine/util';

type Ctx = Record<string, string | number>;
const game = (sc: string, bg: Background = 'nobilis', seed = 11): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: bg, seed, scenario: sc, startAge: 20 } as never);
  s.pending = [];
  return s;
};
const bed = (power: string, king: string) => DEATHBEDS.find((e) => e.power === power && e.king === king)!;
/** Set the clock to an absolute month (year × 12 + month). */
const setAt = (s: GameState, at: number) => { s.year = Math.floor(at / 12); s.month = at - s.year * 12; };
/** The house's guest-friend at the court, its regard for the house, and the reign Rome has seen. */
function befriend(s: GameState, power: string, friend: string, you = 40): void {
  const f = foreignOf(s, power);
  f.you = you;
  f.friend = friend;
  f.rulerSeen = rulerNow(s, power);
  knowExterus(s, power, friend, 'friend', { token: true });
}
/** A game at the month of the dying ruler's letter, with a friend at his court; the letter's ctx if it came. */
function letterGame(sc: string, power: string, king: string, friend: string, you = 40): { s: GameState; c?: Ctx } {
  const s = game(sc);
  setAt(s, letterMonth(bed(power, king))!);
  s.world.wars = []; // the start's wars are not this year's
  befriend(s, power, friend, you);
  regisMorsMonthly(s);
  return { s, c: s.pending.find((q) => q.eventId === 'regis_mors')?.ctx as Ctx | undefined };
}
const opt = (i: number) => EVENTS.regis_mors.options[i];
/** Every other court has seen its ruler already: only the court under test can tell a new reign. */
function onlyThis(s: GameState, power: string): void {
  for (const [id, f] of Object.entries(s.foreign ?? {})) if (id !== power) f.rulerSeen = rulerNow(s, id);
}

describe('R462: the dying king\'s letter', () => {
  it('every succession the letters know is in the dated lists, and its letter falls three to nine months before the heir\'s January', () => {
    for (const e of DEATHBEDS) {
      const p = planOf(e);
      expect(p, `${e.power} ${e.king}>${e.heir}`).toBeTruthy();
      const m = letterMonth(e)! - p!.L * 12;
      expect(m).toBeGreaterThanOrEqual(12 - AHEAD[0]);
      expect(m).toBeLessThanOrEqual(12 - AHEAD[1]);
    }
    expect(planOf(bed('pergamon', 'Attalus II'))).toEqual({ L: -139, T: -138 });
    // the Parthian throne stands empty a year between Orodes III and Vonones
    expect(planOf(bed('parthia', 'Orodes III'))).toEqual({ L: 6, T: 8 });
  });

  it('comes once, in its month of the king\'s last year, and never before or after', () => {
    const s = game('gracchi');
    const e = bed('pergamon', 'Attalus II');
    s.year = -140; s.month = 0;
    befriend(s, 'pergamon', 'Menodorus');
    const seen: number[] = [];
    for (let at = -140 * 12; at < -137 * 12; at++) {
      setAt(s, at);
      regisMorsMonthly(s);
      if (s.pending.some((q) => q.eventId === 'regis_mors')) { seen.push(at); s.pending = []; }
    }
    expect(seen).toEqual([letterMonth(e)]);
    expect(s.flags.rmDone_pergamon).toBe(-138);
  });

  it('waits up to two months for a quiet month, then comes whatever else waits', () => {
    // Eumenes II's letter falls early in 160 BC, with months of its window left
    const s = game('hannibal');
    const e = bed('pergamon', 'Eumenes II');
    const from = letterMonth(e)!;
    expect(from + REGIS.wait).toBeLessThanOrEqual((planOf(e)!.L + 1) * 12 - AHEAD[1]);
    setAt(s, from);
    s.world.wars = [];
    befriend(s, 'pergamon', 'Menodorus');
    const other = { eventId: 'some_other_scene', ctx: {} } as never;
    for (let k = 0; k < REGIS.wait; k++) {
      setAt(s, from + k);
      s.pending = [other];
      regisMorsMonthly(s);
      expect(s.pending.some((q) => q.eventId === 'regis_mors'), `month ${k}`).toBe(false);
    }
    setAt(s, from + REGIS.wait);
    s.pending = [other];
    regisMorsMonthly(s);
    expect(s.pending.some((q) => q.eventId === 'regis_mors')).toBe(true);
  });

  it('comes only from a living guest-friend at a court that stands, has met Rome and is at peace with it', () => {
    const comes = (setup: (s: GameState) => void, sc = 'gracchi', power = 'pergamon', king = 'Attalus II'): boolean => {
      const s = game(sc);
      setAt(s, letterMonth(bed(power, king))!);
      s.world.wars = []; // the start's wars are not this year's
      befriend(s, power, 'Menodorus');
      setup(s);
      regisMorsMonthly(s);
      return s.pending.some((q) => q.eventId === 'regis_mors');
    };
    expect(comes(() => {})).toBe(true);
    expect(comes((s) => { delete foreignOf(s, 'pergamon').friend; })).toBe(false);
    expect(comes((s) => { knowExterus(s, 'pergamon', 'Menodorus', 'friend', { at: 'dead' }); })).toBe(false);
    expect(comes((s) => { knowExterus(s, 'pergamon', 'Menodorus', 'friend', { at: 'gone' }); })).toBe(false);
    expect(comes((s) => { foreignOf(s, 'pergamon').friend = 'King Attalus II'; })).toBe(false);
    expect(comes((s) => { foreignOf(s, 'pergamon').gone = true; })).toBe(false);
    // the old king's death already told: no letter of his failing
    expect(comes((s) => { foreignOf(s, 'pergamon').rulerSeen = 'Attalus III'; })).toBe(false);
    // the friend is the heir himself
    expect(comes((s) => { foreignOf(s, 'pergamon').friend = 'Attalus III'; })).toBe(false);
    // a court Rome has not met
    const fc = FIRST_CONTACT.pergamon, y0 = fc.year;
    try {
      fc.year = -100;
      expect(comes((s) => { delete s.flags.amicitia_pergamon; delete s.sflags.fw_pergamon; delete s.sflags.peace_pergamon; })).toBe(false);
    } finally { fc.year = y0; }
    // at war with Rome: Mithridates IV of Pontus dies in 151 BC
    expect(comes(() => {}, 'hannibal', 'pontus', 'Mithridates IV')).toBe(true);
    expect(comes((s) => { s.world.wars.push({ name: POWER_DEFS.pontus.warName } as never); }, 'hannibal', 'pontus', 'Mithridates IV')).toBe(false);
  });

  it('names the king, the heir and the friend, and states every cost, chance and change', () => {
    const { s, c } = letterGame('gracchi', 'pergamon', 'Attalus II', 'Menodorus', 40);
    expect(c).toBeTruthy();
    const ev = EVENTS.regis_mors;
    expect(ev.valid!(s, c!)).toBe(true);
    expect(ev.title(s, c!)).toBe('The King Is Failing');
    const text = ev.text(s, c!);
    expect(text).toContain('Menodorus');
    expect(text).toContain('King Attalus II is past eighty');
    expect(text).toContain('Their regard for your house stands at 40.');
    expect(text).not.toMatch(/undefined|NaN|\$\{/);
    const g = Number(c!.gift);
    expect(g).toBe(giftFor(s));
    expect(opt(0).labelFn!(s, c!)).toBe('Send a gift to Attalus III by Menodorus\' hand.');
    const gh = opt(0).hint!(s, c!);
    expect(gh).toContain(`Costs ${g.toLocaleString('en-US')} denarii`);
    expect(gh).toContain('their regard for you holds at 40 instead of falling by a quarter (to 30), and he will know your house\'s name');
    // no regent or rival at Pergamon: the second choice is hidden, and blocked for the bots
    expect(opt(1).hidden!(s, c!)).toBe(true);
    expect(opt(1).blocked!(s, c!)).toBeTruthy();
    // the Republic: the news goes to the Senate, and only a senator can carry it there
    expect(opt(2).labelFn!(s, c!)).toBe('Carry the news to the Senate before anyone else has it.');
    const sh = opt(2).hint!(s, c!);
    expect(sh).toContain(`Dignitas +${REGIS.senateDig}`);
    expect(sh).toMatch(/Menodorus' own regard for your house −15 \(−?\d+ → −?\d+\)/);
    expect(sh).toContain('falls by a quarter (40 → 30), not by half (→ 20)');
    player(s).senator = false;
    expect(opt(2).blocked!(s, c!)).toBe('Only a senator can lay it before the House.');
    expect(opt(3).hint!(s, c!)).toBe('Free. When Attalus II dies, Menodorus speaks for your house at the new court: their regard for you falls by a quarter (40 → 30), not by half (→ 20)');
    // the scene lapses when the new reign has been told, or the friend is dead
    const t = JSON.parse(JSON.stringify(s)) as GameState;
    foreignOf(t, 'pergamon').rulerSeen = 'Attalus III';
    expect(ev.valid!(t, c!)).toBe(false);
    const d = JSON.parse(JSON.stringify(s)) as GameState;
    knowExterus(d, 'pergamon', 'Menodorus', 'friend', { at: 'dead' });
    expect(ev.valid!(d, c!)).toBe(false);
  });

  it('a regent\'s or a rival\'s court: the friend asks your house to stand with him, at stated odds', () => {
    // Ptolemy IV, 205 BC: the boy king, and Sosibius, who means to rule for him with Agathocles
    const { s, c } = letterGame('hannibal', 'ptolemies', 'Ptolemy IV', 'Sosibius', 60);
    expect(c).toBeTruthy();
    const text = EVENTS.regis_mors.text(s, c!);
    expect(text).toContain('Sosibius asks whether your house will stand with him: he and Agathocles mean to rule for the boy themselves.');
    expect(opt(0).labelFn!(s, c!)).toBe('Send a gift to the boy Ptolemy V by Sosibius\' hand.');
    expect(opt(1).hidden!(s, c!)).toBe(false);
    expect(opt(1).labelFn!(s, c!)).toBe('Stand with Agathocles: send gold for his friends at court.');
    const h = opt(1).hint!(s, c!);
    // R484: the gold cannot change who rules; the odds are the new court's forgiveness of your house
    expect(h).toContain('Your gold will not decide who rules');
    expect(h).toContain('35%: it forgives your house');
    expect(h).toContain(`rises +${REGIS.backWin} (60 → 70)`);
    expect(h).toContain('Otherwise it holds the gold against you: their regard halves (to 30), and Sosibius loses his place at court');
    // a gift to the boy: the men who rule for him remember it
    s.player.money = 50_000;
    expect(opt(0).effect(s, c!)).toContain('the people who keep the boy Ptolemy V');
    s.pending = [];
    s.year = -204; s.month = 11;
    onlyThis(s, 'ptolemies');
    const n = s.log.length;
    successions(s);
    expect(foreignOf(s, 'ptolemies').you).toBe(60);
    expect(s.log.slice(n).map((l) => l.text).join(' ')).toContain('The men who rule for the boy Ptolemy V remember the gift your house sent before Ptolemy IV died: their regard for you holds at 60.');
    // Philip V, 180 BC: the friend is not the rival, and the odds he falls with him are stated
    const m = letterGame('hannibal', 'macedon', 'Philip V', 'Leonnatus', 60);
    expect(m.c).toBeTruthy();
    expect(EVENTS.regis_mors.text(m.s, m.c!)).toContain('Leonnatus asks whether your house will stand with Antigonus, son of Echecrates');
    const mh = opt(1).hint!(m.s, m.c!);
    expect(mh).toContain('20%: it forgives your house');
    expect(mh).toContain('50% that Leonnatus loses his place at court');
  });

  it('the friend\'s news of a failing court names the heir it looks to', () => {
    const s = game('gracchi');
    s.year = -139;
    expect(failingHeir(s, 'pergamon')).toBe('Attalus III');
    expect(courtNews(s, 'pergamon')).toContain('and most look to Attalus III');
    s.year = -146;
    expect(failingHeir(s, 'pergamon')).toBeUndefined();
    const h = game('hannibal');
    h.year = -206;
    expect(failingHeir(h, 'ptolemies')).toBe('the boy Ptolemy V');
  });
});

describe('R462: what a new reign does to the court\'s regard', () => {
  /** Gracchan Pergamon in December 138 BC, Attalus III's first year, with the regard and friend given. */
  function attalusIII(you: number, friend?: string): GameState {
    const s = game('gracchi');
    s.year = -138; s.month = 11;
    onlyThis(s, 'pergamon');
    const f = foreignOf(s, 'pergamon');
    f.you = you;
    f.rulerSeen = 'Attalus II';
    if (friend) { f.friend = friend; knowExterus(s, 'pergamon', friend, 'friend', { token: true }); } else delete f.friend;
    return s;
  }
  const told = (s: GameState, n: number, name: string) => s.log.slice(n).filter((l) => l.text.includes(name)).map((l) => l.text);

  it('with a living guest-friend at court it loses only a quarter, and the line names him', () => {
    const s = attalusIII(80, 'Menodorus');
    const n = s.log.length;
    successions(s);
    expect(foreignOf(s, 'pergamon').you).toBe(60);
    expect(told(s, n, 'Attalus III')).toEqual(['In Pergamon, Attalus III now reigns as king. Menodorus speaks for your house at the new court: their regard for you falls only by a quarter, from 80 to 60.']);
  });

  it('with no friend there it halves, as before', () => {
    const s = attalusIII(80);
    const n = s.log.length;
    successions(s);
    expect(foreignOf(s, 'pergamon').you).toBe(40);
    expect(told(s, n, 'Attalus III')[0]).toContain('Attalus III owes you nothing for the friendship of the last reign: their regard for you falls from 80 to 40.');
  });

  it('an heir won over with a gift before the old king died: it holds, and the line says why', () => {
    const { s, c } = letterGame('gracchi', 'pergamon', 'Attalus II', 'Menodorus', 40);
    s.player.money = 50_000;
    const out = opt(0).effect(s, c!);
    expect(s.player.money).toBe(50_000 - Number(c!.gift));
    expect(out).toContain(`−${Number(c!.gift).toLocaleString('en-US')} denarii`);
    expect(s.sflags.rmWon_pergamon).toBe('Attalus III');
    expect(exterus(s, 'pergamon', 'Attalus III')?.notes.at(-1)?.t).toContain('took a gift from your house before he came to his throne');
    s.pending = [];
    s.year = -138; s.month = 11;
    onlyThis(s, 'pergamon');
    const n = s.log.length;
    successions(s);
    expect(foreignOf(s, 'pergamon').you).toBe(40);
    expect(told(s, n, 'Attalus III')[0]).toContain('Attalus III remembers the gift your house sent him before Attalus II died: their regard for you holds at 40.');
    expect(s.sflags.rmWon_pergamon).toBeUndefined();
  });

  it('a king the house knows himself keeps his own friendship, and a slight regard does not fall', () => {
    const s = attalusIII(80);
    knowExterus(s, 'pergamon', 'Attalus III', 'met');
    successions(s);
    expect(foreignOf(s, 'pergamon').you).toBe(80);
    const t = attalusIII(18);
    successions(t);
    expect(foreignOf(t, 'pergamon').you).toBe(18);
  });

  it('carrying the news to the Senate costs the friend\'s own regard, and earns dignitas', () => {
    const { s, c } = letterGame('gracchi', 'pergamon', 'Attalus II', 'Menodorus', 40);
    player(s).senator = true;
    const x = exterus(s, 'pergamon', 'Menodorus')!;
    x.regard = 50;
    const dig = player(s).dignitas;
    const out = opt(2).effect(s, c!);
    expect(x.regard).toBe(35);
    expect(player(s).dignitas).toBe(dig + REGIS.senateDig);
    expect(out).toContain('Menodorus\' own regard for your house −15 (now 35)');
  });

  it('standing with a rival: history goes as it went; if the new court forgives your house the regard rises, if not it halves, and the friend may lose his place', () => {
    const { s, c } = letterGame('hannibal', 'macedon', 'Philip V', 'Leonnatus', 60);
    s.player.money = 50_000;
    opt(1).effect(s, c!);
    expect(s.sflags.rmSide_macedon).toBe('Philip V>Perseus');
    expect(s.player.money).toBe(50_000 - Number(c!.gift));
    s.pending = [];
    s.year = -179; s.month = 11;
    onlyThis(s, 'macedon');
    const outcomes = new Set<string>();
    for (let r = 1; r <= 60; r++) {
      const t = JSON.parse(JSON.stringify(s)) as GameState;
      t.rng = r * 7919;
      const n = t.log.length;
      successions(t);
      const f = foreignOf(t, 'macedon');
      const line = t.log.slice(n).find((l) => l.text.includes('Perseus'))!.text;
      expect(t.sflags.rmSide_macedon).toBeUndefined();
      if (f.you === 70) {
        expect(line).toContain('Perseus is crowned');
        expect(line).toContain('writes to your house as though it had always stood with him: their regard for you rises from 60 to 70.');
        expect(f.friend).toBe('Leonnatus');
        outcomes.add('won');
      } else {
        expect(f.you).toBe(30);
        expect(line).toContain('Perseus is crowned');
        expect(line).toContain('Perseus remembers whose gold went to Antigonus\' friends: their regard for you falls from 60 to 30');
        if (f.friend) outcomes.add('lost');
        else {
          expect(line).toContain('Leonnatus is driven from the court with the rest of Antigonus\' friends: your house has no friend at that court now');
          expect(exterus(t, 'macedon', 'Leonnatus')?.at).toBe('gone');
          outcomes.add('fell');
        }
      }
    }
    expect([...outcomes].sort()).toEqual(['fell', 'lost', 'won']);
  });

  it('Ptolemy XII, restored in 55 BC, remembers the loan of 57 BC: the regard holds, and the line says why', () => {
    const s = game('catiline');
    s.year = -57; s.month = 1;
    s.player.money = 100_000;
    onlyThis(s, 'ptolemies');
    const f = foreignOf(s, 'ptolemies');
    f.rulerSeen = 'Berenice IV';
    delete f.friend;
    expect(EVENTS.vis_auletes.options[0].hint!(s, {})).toContain('does not fall with the change of reign');
    EVENTS.vis_auletes.options[0].effect(s, {});
    expect(s.sflags.rmOwed_ptolemies).toBe('Ptolemy XII|the loan your house made him in Rome');
    f.you = 60;
    s.year = -55; s.month = 11;
    const n = s.log.length;
    successions(s);
    expect(f.you).toBe(60);
    expect(told(s, n, 'Ptolemy XII')).toEqual(['In Egypt, Ptolemy XII is restored, and reigns again as king. Ptolemy XII remembers the loan your house made him in Rome: their regard for you holds at 60.']);
    expect(s.sflags.rmOwed_ptolemies).toBeUndefined();
  });

  it('a court Rome has not met tells no successions: no Parthian king is told in Rome before 96 BC', () => {
    const s = game('hannibal');
    const def = POWER_DEFS.parthia;
    const f = foreignOf(s, 'parthia');
    let changes = 0;
    for (let y = -217; y <= -97; y++) {
      const prev = rulerIn(def, y - 1)?.name, now = rulerIn(def, y)?.name;
      if (!prev || !now || prev === now) continue;
      changes++;
      s.year = y; s.month = 11;
      onlyThis(s, 'parthia');
      f.rulerSeen = prev;
      f.you = 50;
      const n = s.log.length;
      successions(s);
      expect(s.log.slice(n).filter((l) => l.text.includes(now) || /Parthia/.test(l.text)), `${y}: ${now}`).toEqual([]);
      expect(f.you).toBe(50);
      expect(f.rulerSeen).toBe(now);
    }
    expect(changes).toBeGreaterThanOrEqual(3);
    // after Sulla met the Parthian envoy on the Euphrates, Parthia's new kings are told in Rome
    s.year = -70; s.month = 11;
    onlyThis(s, 'parthia');
    f.rulerSeen = 'Sinatruces';
    f.you = 50;
    delete f.friend;
    const n = s.log.length;
    successions(s);
    expect(told(s, n, 'Phraates III')[0]).toContain('In Parthia, Phraates III now reigns');
  });
});

describe('R462: the neighbour\'s raid reads as his court is, and the token knows its own age', () => {
  const raidTexts = (s: GameState, power: string, prov: string): string[] => {
    const out = new Set<string>();
    for (let o = 0; o < 16; o++) out.add(EVENTS.vicinus_raid.text(s, { power, name: 'Dromichaetes', prov, o }));
    return [...out];
  };

  it('the men of Pontus raid as a border lord\'s riders, not as young men schooled by raiding', () => {
    const s = game('gracchi', 'novus', 102);
    s.year = -121; s.month = 3;
    const texts = raidTexts(s, 'pontus', 'asia');
    expect(texts.length).toBeGreaterThanOrEqual(3);
    for (const t of texts) {
      expect(t).not.toMatch(/no disgrace|young men of the men of|the elders/);
      expect(t).toMatch(/border lord|outlaws/);
    }
    expect(EVENTS.vicinus_raid.title(s, { power: 'pontus' })).toBe('A Border Lord\'s Riders');
    const c: Ctx = { power: 'pontus', name: 'Dromichaetes', prov: 'asia', o: 0 };
    expect(EVENTS.vicinus_raid.options[3].effect(s, c)).toContain('The king thinks you a reasonable man');
  });

  it('a people of tribes keeps its young men\'s raid, and a city its outlaws', () => {
    const s = game('hannibal');
    s.year = -200;
    const g = raidTexts(s, 'germans', 'gallia_cisalpina');
    expect(g.some((t) => t.includes('no disgrace'))).toBe(true);
    expect(EVENTS.vicinus_raid.title(s, { power: 'germans' })).toBe('The Young Men');
    expect(EVENTS.vicinus_raid.options[3].effect(s, { power: 'germans', name: 'Dromichaetes', prov: 'gallia_cisalpina', o: 0 })).toContain('The elders think you a reasonable man');
    for (const t of raidTexts(s, 'carthage', 'sicilia')) {
      expect(t).not.toMatch(/no disgrace|young men of|the elders|border lord/);
      expect(t).toMatch(/council/);
    }
    expect(EVENTS.vicinus_raid.title(s, { power: 'carthage' })).toBe('Outlaws Across the Border');
    // a city with no one ruler this year speaks through its council, not its "chiefs"
    s.year = -183;
    const market = [0, 1].map((o) => EVENTS.vicinus_market.text(s, { power: 'carthage', name: 'Himilco', prov: 'sicilia', o }));
    expect(market.join(' ')).toContain('The council of Carthage stands behind the request');
    expect(market.join(' ')).toContain('who speaks for the council of Carthage');
    expect(market.join(' ')).not.toContain('chiefs');
  });

  it('a people one king rules disowns its young men through the king, not the elders', () => {
    const s = game('social');
    s.year = -62;
    expect(rulerNow(s, 'galatians')).toBe('Deiotarus');
    const texts = raidTexts(s, 'galatians', 'cilicia');
    expect(texts.length).toBe(3);
    for (const t of texts) expect(t).not.toContain('elders');
    expect(texts.join(' ')).toMatch(/The king did not send them.*/);
    expect(EVENTS.vicinus_raid.options[3].effect(s, { power: 'galatians', name: 'Brogitarus', prov: 'cilicia', o: 0 })).toContain('The king thinks you a reasonable man');
  });

  it('a token taken up from a dead friend counts its years from then, and its holder never "broke it with you"', () => {
    const s = game('hannibal', 'nobilis', 101);
    s.year = -200; s.month = 8;
    // the house has known Aristomenes since 218 BC; he took up his kinsman's half of the token last year
    const x = knowExterus(s, 'ptolemies', 'Aristomenes', 'friend', { token: true });
    x.since = -218;
    x.notes.push({ y: -201, t: 'took up Tlepolemus\'s half of the guest-token' });
    expect(tokenYear(x)).toBe(-201);
    expect(tokenBackDue(s, x)).toBe(false);
    s.year = -195;
    expect(tokenBackDue(s, x)).toBe(true);
    const key = exterKey('ptolemies', 'Aristomenes');
    for (const place of ['rome', 'prov']) for (let o = 0; o < 8; o++) {
      const t = EVENTS.vicinus_token.text(s, { key, power: 'ptolemies', name: 'Aristomenes', ask: 'hearing', place, prov: 'sicilia', o });
      expect(t).toMatch(/took up Tlepolemus' half/);
      expect(t).not.toMatch(/greyer|broke it with/);
    }
    // a man who broke the token with you himself is greyer only ten years on
    const y = knowExterus(s, 'ptolemies', 'Polycrates', 'friend', { token: true });
    const key2 = exterKey('ptolemies', 'Polycrates');
    const texts = () => [0, 1, 2, 3, 4, 5, 6].map((o) => EVENTS.vicinus_token.text(s, { key: key2, power: 'ptolemies', name: 'Polycrates', ask: 'hearing', place: 'rome', o }));
    y.since = s.year - 6;
    expect(texts().some((t) => t.includes('greyer'))).toBe(false);
    y.since = s.year - 12;
    expect(texts().some((t) => t.includes('greyer than when he broke it with you'))).toBe(true);
  });

  it('a brother who would ride with Rome asks for a commander\'s company where his court sends Rome no horse', () => {
    const s = game('hannibal');
    s.year = -195;
    knowExterus(s, 'ptolemies', 'Aristomenes', 'friend', { token: true });
    expect(['ally', 'client']).not.toContain(footingIn(POWER_DEFS.ptolemies, s.year));
    const t = EVENTS.vicinus_token.text(s, { key: exterKey('ptolemies', 'Aristomenes'), power: 'ptolemies', name: 'Aristomenes', ask: 'brother', place: 'rome', o: 0 });
    expect(t).toContain('learn war in a Roman camp');
    expect(t).not.toContain('horsemen of his people who ride beside Rome\'s armies');
    knowExterus(s, 'numidia', 'Naravas', 'friend', { token: true });
    expect(['ally', 'client']).toContain(footingIn(POWER_DEFS.numidia, s.year));
    const n = EVENTS.vicinus_token.text(s, { key: exterKey('numidia', 'Naravas'), power: 'numidia', name: 'Naravas', ask: 'brother', place: 'rome', o: 0 });
    expect(n).toContain('sends to serve beside Rome\'s armies');
  });
});
