// Round 464: Rome as judge between kings (data/arbitria.ts, engine/arbitri.ts). Each quarrel comes in its year and
// only to a man who can be there; the gifts at the door cost what their hints say; the commission's odds are stated
// and true; each ruling does to both sides and to him what its hint says; each hearing comes once; the envoys and
// kings go into the record of people known abroad; the war of 151 BC and the peace of 154 BC remember the ruling; and
// nothing comes from a power Rome is at war with or has not met.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import type { GameState, War } from '../src/engine/types';
import { ARBITRIA, RULINGS, hearingOf, type Hearing } from '../src/data/arbitria';
import { ARBITRI as A, ARB_STAGE, arbitriMonthly, deltasOf, digOf, holds, namedOdds, ruleKey, there } from '../src/engine/arbitri';
import { POWER_DEFS, powerExists, rulerIn } from '../src/data/powers';
import { FIRST_CONTACT } from '../src/data/firstContact';
import { RIVALRIES } from '../src/data/rivalries';
import { foreignOf } from '../src/engine/foreignState';
import { exterus, knowExterus, regardOf } from '../src/engine/exteri';
import { foreignWarsMonthly } from '../src/engine/foreignWars';
import { reigningPrinceps } from '../src/engine/court';
import { player } from '../src/engine/util';

const H = (id: string): Hearing => hearingOf(id)!;
const copy = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
const reroll = (s: GameState, k: number) => { s.rng = (k * 2654435761) >>> 0 || 1; };
const texts = (s: GameState): string[] => s.log.map((l) => l.text);
const pct = (p: number) => `${Math.round(p * 100)}%`;
const sg = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const you = (s: GameState, power: string): number => Math.round(foreignOf(s, power).you ?? 0);
const att = (s: GameState, power: string): number => Math.round(foreignOf(s, power).attitude);

/** A senator of forty in Rome, free of posts, in the year and month of a hearing; for Caesar's hearing, under
 *  Augustus and in his favour. Nothing at war with Rome; Prusias' war on Attalus fought for the hearing it needs. */
const ready = (h: Hearing, seed = 7): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: h.venue === 'caesar' ? 'nero' : 'hannibal' } as never);
  s.year = h.year; s.month = h.month;
  s.world.wars = [];
  s.foreignWars = h.needsWar ? [{ id: h.needsWar, by: 'bithynia', on: 'pergamon', started: h.year, score: 0 }] : [];
  s.pending = [];
  const pc = player(s);
  pc.alive = true; pc.exiled = false; pc.senator = true; pc.birthYear = h.year - 40; pc.dignitas = 30;
  pc.currentOffice = undefined;
  s.player.inRome = true; s.player.command = undefined; s.player.post = undefined; s.player.staffPost = undefined;
  s.player.candidacy = undefined; s.player.trial = undefined; s.player.repetundaeRisk = 0;
  if (h.venue === 'caesar') {
    const pr = reigningPrinceps(s)!;
    pr.hist = 'octavian';
    pr.opinion = 30;
  }
  return s;
};
/** The calendar turns, as engine/turn.ts turns it after the month's business. */
const tick = (s: GameState) => {
  s.month++; s.stats.monthsPlayed++;
  if (s.month > 11) { s.month = 0; s.year += 1; if (s.year === 0) s.year = 1; }
};
const pend = (s: GameState): string[] => s.pending.map((p) => p.eventId);
/** The hearing opens (its envoys at the door) and the month turns: the door is in front of him. */
const atDoor = (h: Hearing, seed = 7): GameState => {
  const s = ready(h, seed);
  arbitriMonthly(s);
  expect(pend(s), h.id).toEqual(['arb_door']);
  tick(s);
  return s;
};
/** The ruling scene in front of him: in the Curia or before Caesar, or on the ground he has ridden out to. */
const atRuling = (h: Hearing, gift: '' | 'a' | 'b' | 'both' = '', base?: GameState): GameState => {
  const s = base ? copy(base) : ready(h);
  s.flags[`arb_${h.id}`] = h.year;
  s.sflags.arbOn = h.id; s.sflags.arbWho = s.playerId; s.sflags.arbGift = gift;
  s.flags.arbStage = ARB_STAGE.rule; s.flags.arbAt = s.stats.monthsPlayed;
  if (h.venue === 'ground') { s.player.inRome = false; s.flags.arbFrom = s.stats.monthsPlayed; s.flags.arbBack = s.stats.monthsPlayed + 3; }
  s.pending = [{ eventId: 'arb_rule', ctx: { h: h.id } }];
  return s;
};
/** One side's regard for him: its court's, or the man's own when the side is a man (his record made as the scenes
 *  make it, so that it has a starting value). */
const regardOfSide = (s: GameState, h: Hearing, x: 'a' | 'b'): number => {
  const side = h[x];
  if (!side.person) return you(s, side.power);
  return regardOf(s, knowExterus(s, side.recordPower ?? side.power, side.envoy, side.role ?? 'envoy', { she: side.she }));
};

describe('R464: the quarrels, as the sources date them (data/arbitria.ts)', () => {
  it('each hearing has its year, its kings, its four rulings and history\'s own, and stays clear of Rome\'s legates', () => {
    const ids = new Set<string>();
    for (const h of ARBITRIA) {
      expect(ids.has(h.id), h.id).toBe(false);
      ids.add(h.id);
      expect(h.month >= 0 && h.month <= 11, h.id).toBe(true);
      expect(RULINGS).toContain(h.history);
      expect(h.holder === 'a' || h.holder === 'b', h.id).toBe(true);
      for (const x of [h.a, h.b]) {
        expect(powerExists(POWER_DEFS[x.power], h.year), `${h.id} ${x.power}`).toBe(true);
        if (x.king) expect(rulerIn(POWER_DEFS[x.power], h.year)?.name, `${h.id} ${x.power}`).toBe(x.king);
        expect(x.worth > 0 && x.gift.length > 5, h.id).toBe(true);
        // Rome had met them before the hearing (data/firstContact.ts)
        expect(FIRST_CONTACT[x.power]?.year ?? -9999, `${h.id} ${x.power}`).toBeLessThan(h.year);
      }
      for (const r of RULINGS) for (const t of [h.labels[r], h.results[r], h.deeds[r]]) expect(t.length, `${h.id} ${r}`).toBeGreaterThan(10);
      if (h.venue === 'ground') {
        expect(h.reach! > 0 && h.away! > h.reach! && !!h.groundTo && !!h.at && !!h.seat && !!h.titles.seat, h.id).toBe(true);
      } else expect(h.reach === undefined && h.away === undefined && h.seat === undefined, h.id).toBe(true);
      // not a day engine/legatiRegum.ts tells (Libyssa 183 BC, Pharnaces and Eumenes 182 BC, Petra AD 37)
      expect([-183, 37], h.id).not.toContain(h.year);
    }
    // the quarrels, in their years
    expect(ARBITRIA.map((h) => `${h.id}:${h.year}`)).toEqual(['emporia_193:-193', 'gala_182:-182', 'seventy_172:-172', 'cyprus_162:-162', 'emporia_161:-161',
      'prusias_156:-156', 'cyprus_154:-154', 'cato_153:-153', 'ariarathes_96:-96', 'syllaeus_8:-8']);
    // the Prusias hearing falls in the dated war of data/rivalries.ts; Masinissa's last hearing comes before Carthage's war of 151 BC
    const pb = RIVALRIES.find((r) => r.id === 'pergamon_bithynia')!.windows.find((w) => w.dated && w.from === -156)!;
    expect(H('prusias_156').year >= pb.from && H('prusias_156').year < pb.to).toBe(true);
    const nc = RIVALRIES.find((r) => r.id === 'numidia_carthage')!.windows.find((w) => w.dated)!;
    expect(nc.from).toBe(-151);
    expect(ARBITRIA.filter((h) => h.a.power === 'numidia').every((h) => h.year < nc.from)).toBe(true);
  });
});

describe('R464: the hearing comes in its year, and only to a man who can be there', () => {
  it('every hearing holds in its own year and month, not before, and brings its envoys to a man who is there', () => {
    for (const h of ARBITRIA) {
      const s = ready(h);
      expect(holds(s, h), h.id).toBe(true);
      expect(there(s, h), h.id).toBe(true);
      const early = copy(s);
      early.month = h.month - 1;
      arbitriMonthly(early);
      expect(early.pending.length, h.id).toBe(0);
      expect(early.flags[`arb_${h.id}`], h.id).toBeUndefined();
      const lastYear = copy(s);
      lastYear.year = h.year - 1; lastYear.month = 11;
      arbitriMonthly(lastYear); // (another hearing of that year may open: not this one)
      expect(lastYear.pending.filter((x) => x.ctx?.h === h.id).length, h.id).toBe(0);
      expect(lastYear.flags[`arb_${h.id}`], h.id).toBeUndefined();
      arbitriMonthly(s);
      expect(pend(s), h.id).toEqual(['arb_door']);
      expect(s.flags[`arb_${h.id}`]).toBe(h.year);
      const ev = EVENTS.arb_door;
      const c = s.pending[0].ctx;
      expect(ev.valid!(s, c), h.id).toBe(true);
      for (const t of [ev.title(s, c), ev.text(s, c), ...ev.options.map((o) => `${o.labelFn ? o.labelFn(s, c) : o.label} ${o.hint!(s, c)}`)]) {
        expect(t, h.id).not.toMatch(/undefined|NaN|\{Caesar/);
      }
    }
  });

  it('once a game: the same month again, or later in the year, brings nothing more', () => {
    const h = H('emporia_161');
    const s = ready(h);
    arbitriMonthly(s);
    expect(pend(s)).toEqual(['arb_door']);
    s.pending = [];
    arbitriMonthly(s);
    expect(s.pending.length).toBe(0);
    const t = copy(s);
    delete t.sflags.arbOn;
    t.month = 9;
    arbitriMonthly(t);
    expect(t.pending.length).toBe(0);
  });

  it('a man who is not there (no senator, out of Rome, too young, not in Caesar\'s favour) hears the outcome in a line, in its time', () => {
    // the Emporia, 193 BC: the envoys come back from Africa when the commission would have
    const h = H('emporia_193');
    const s = ready(h);
    player(s).senator = false;
    expect(there(s, h)).toBe(false);
    arbitriMonthly(s);
    expect(s.pending.length).toBe(0);
    for (let i = 0; i < 1 + h.away!; i++) {
      expect(texts(s).some((t) => t.includes('have come back from Africa')), `month ${i}`).toBe(false);
      tick(s);
      arbitriMonthly(s);
      expect(s.pending.length).toBe(0);
    }
    const told = s.log.filter((l) => l.text.includes('have come back from Africa'));
    expect(told.length).toBe(1);
    expect(told[0].kind).toBe('world');
    expect(told[0].text).toContain('Publius Scipio Africanus, Gaius Cornelius Cethegus and Marcus Minucius Rufus');
    expect(s.sflags.arbOn).toBeUndefined();
    // away from Rome, or too young
    const away = ready(h); away.player.inRome = false; expect(there(away, h)).toBe(false);
    const young = ready(h); player(young).birthYear = h.year - 20; expect(there(young, h)).toBe(false);
    // Augustus' hearing: a senator he does not think well of is not among his friends that day, and is told the next month
    const cz = H('syllaeus_8');
    const c = ready(cz);
    expect(there(c, cz)).toBe(true);
    reigningPrinceps(c)!.opinion = 0;
    expect(there(c, cz)).toBe(false);
    arbitriMonthly(c);
    expect(c.pending.length).toBe(0);
    tick(c); arbitriMonthly(c);
    expect(texts(c).some((t) => t.startsWith('Augustus has heard Herod\'s friend Nicolaus of Damascus against Syllaeus'))).toBe(true);
  });

  it('nothing comes from a power Rome is at war with, or one Rome has not met, or with a king history does not name', () => {
    const h = H('emporia_193');
    // at war with Carthage (Hannibal's war still being fought, in this game)
    const w = ready(h);
    w.world.wars = [{ id: 'w1', name: 'Hannibal of Carthage', hist: 'hannibal', province: 'italia', enemyStrength: 50, startedYear: -218, progress: 0, severity: 3 } as War];
    expect(holds(w, h)).toBe(false);
    arbitriMonthly(w);
    expect(w.pending.length).toBe(0);
    expect(w.sflags.arbOn).toBeUndefined();
    expect(w.flags.arb_emporia_193).toBe(-193); // once: it does not come later when the war ends
    w.world.wars = [];
    for (let i = 0; i < 9; i++) { tick(w); arbitriMonthly(w); }
    expect(w.pending.length).toBe(0);
    expect(texts(w).some((t) => t.includes('Emporia'))).toBe(false);
    // a power Rome has not met
    const fc = FIRST_CONTACT.numidia;
    const y0 = fc.year;
    try {
      fc.year = -150;
      const u = ready(h);
      expect(holds(u, h)).toBe(false);
      arbitriMonthly(u);
      expect(u.pending.length).toBe(0);
      for (let i = 0; i < 9; i++) { tick(u); arbitriMonthly(u); }
      expect(texts(u).some((t) => t.includes('Emporia'))).toBe(false);
    } finally {
      fc.year = y0;
    }
    // a king of the game's making on the throne
    const k = ready(h);
    foreignOf(k, 'numidia').ruler = 'Jugurtha';
    expect(holds(k, h)).toBe(false);
    // Prusias' hearing needs his war on Attalus
    const p = ready(H('prusias_156'));
    p.foreignWars = [];
    expect(holds(p, H('prusias_156'))).toBe(false);
    arbitriMonthly(p);
    expect(p.pending.length).toBe(0);
    // Herod's hearing needs a Caesar
    const z = ready(H('syllaeus_8'));
    z.era = 'republic' as never;
    expect(holds(z, H('syllaeus_8'))).toBe(false);
  });
});

describe('R464: the gifts at the door', () => {
  it('each gift\'s price and exposure are stated, and applied; refusing both is safe; keeping both is the most dangerous', () => {
    const h = H('emporia_193');
    const base = atDoor(h);
    const ev = EVENTS.arb_door;
    const c = base.pending[0].ctx;
    expect(ev.options[0].hint!(base, c)).toBe(`Dignitas +${A.refuseDig}; no exposure, and neither side's regard moves`);
    expect(ev.options[1].labelFn!(base, c)).toBe('Keep King Masinissa\'s gift.');
    expect(ev.options[2].labelFn!(base, c)).toBe('Keep the Carthaginians\' gift.');
    const ha = ev.options[1].hint!(base, c);
    expect(ha).toContain('+4,000 denarii');
    expect(ha).toContain(`extortion risk +${A.giftRisk}`);
    expect(ha).toContain(`the Numidians' regard for you +${A.giftRegard}`);
    expect(ha).toContain(`${pct(A.heardOdds)} that word of it reaches the Carthaginians: the Carthaginians' regard for you ${sg(A.heardRegard)} and Dignitas ${sg(A.heardDig)}`);
    const hb = ev.options[3].hint!(base, c);
    expect(hb).toContain('+8,000 denarii');
    expect(hb).toContain(`extortion risk +${A.bothRisk}`);
    expect(hb).toContain(`${pct(A.bothOdds)} that it comes out: Dignitas ${sg(A.bothFoundDig)}`);
    expect(hb).toContain('most dangerous');
    const n0 = you(base, 'numidia'), c0 = you(base, 'carthage');
    // send both back: Dignitas, nothing else
    let s = copy(base);
    let d0 = player(s).dignitas, m0 = s.player.money;
    resolveEvent(s, 0);
    expect(player(s).dignitas - d0).toBe(A.refuseDig);
    expect(s.player.money).toBe(m0);
    expect(s.player.repetundaeRisk).toBe(0);
    expect(you(s, 'numidia')).toBe(n0);
    expect(you(s, 'carthage')).toBe(c0);
    expect(s.sflags.arbGift).toBe('');
    expect(s.flags.arbStage).toBe(ARB_STAGE.heard);
    // keep the king's: the money and the exposure always; the Carthaginians hear of it about a fifth of the time
    let heard = 0;
    for (let k = 1; k <= 200; k++) {
      s = copy(base); reroll(s, k);
      m0 = s.player.money; d0 = player(s).dignitas;
      resolveEvent(s, 1);
      expect(s.player.money - m0).toBe(4000);
      expect(s.player.repetundaeRisk).toBe(A.giftRisk);
      expect(you(s, 'numidia') - n0).toBe(A.giftRegard);
      if (you(s, 'carthage') - c0 === A.heardRegard) { heard++; expect(player(s).dignitas - d0).toBe(A.heardDig); }
      else { expect(you(s, 'carthage')).toBe(c0); expect(player(s).dignitas).toBe(d0); }
      expect(s.sflags.arbGift).toBe('a');
    }
    expect(heard / 200).toBeGreaterThan(A.heardOdds - 0.1);
    expect(heard / 200).toBeLessThan(A.heardOdds + 0.1);
    // keep both: both purses, the most exposure, and found out about two times in five
    let found = 0;
    for (let k = 1; k <= 200; k++) {
      s = copy(base); reroll(s, k);
      m0 = s.player.money; d0 = player(s).dignitas;
      resolveEvent(s, 3);
      expect(s.player.money - m0).toBe(8000);
      expect(s.player.repetundaeRisk).toBe(A.bothRisk);
      expect(s.sflags.arbGift).toBe('both');
      if (player(s).dignitas - d0 === A.bothFoundDig) {
        found++;
        expect(you(s, 'numidia') - n0).toBe(A.bothRegard + A.bothFoundRegard);
        expect(you(s, 'carthage') - c0).toBe(A.bothRegard + A.bothFoundRegard);
      } else {
        expect(player(s).dignitas).toBe(d0);
        expect(you(s, 'numidia') - n0).toBe(A.bothRegard);
        expect(you(s, 'carthage') - c0).toBe(A.bothRegard);
      }
    }
    expect(found / 200).toBeGreaterThan(A.bothOdds - 0.1);
    expect(found / 200).toBeLessThan(A.bothOdds + 0.1);
  });

  it('the envoys go into the record of people known abroad, once each, with what passed', () => {
    const s = atDoor(H('cyprus_162'));
    resolveEvent(s, 1); // keep the younger Ptolemy's gift
    const young = exterus(s, 'ptolemies', 'Ptolemy VIII')!;
    const men = exterus(s, 'ptolemies', 'Menyllus')!;
    expect(young.role).toBe('king');
    expect(men.role).toBe('envoy');
    expect(young.notes.map((n) => n.t)).toEqual(['brought you a gold cup and a jar of silphium from Cyrene before the hearing on Cyprus, and you kept the gift']);
    expect(men.notes.map((n) => n.t)).toEqual(['brought you Alexandrian glass and a bolt of fine linen before the hearing on Cyprus, and you sent the gift back']);
    // the younger Ptolemy is a side, not a court: his own regard moved
    expect(young.regard).toBe(A.giftRegard);
    // Queen Laodice, and Gordius kept with the Cappadocians
    const q = atDoor(H('ariarathes_96'));
    resolveEvent(q, 0);
    expect(exterus(q, 'bithynia', 'Laodice')?.she).toBe(true);
    expect(exterus(q, 'cappadocia', 'Gordius')?.role).toBe('envoy');
    expect(exterus(q, 'pontus', 'Gordius')).toBeUndefined();
    // Gulussa, his father's envoy three times, is one record with a line for each embassy
    let g = atDoor(H('seventy_172'));
    resolveEvent(g, 0);
    for (const id of ['emporia_161', 'cato_153']) {
      const next = atDoor(H(id));
      next.exteri = g.exteri;
      resolveEvent(next, 0);
      g = next;
    }
    expect(exterus(g, 'numidia', 'Gulussa')!.notes.length).toBe(3);
    expect(Object.keys(g.exteri!).filter((k) => k.endsWith('|Gulussa')).length).toBe(1);
  });
});

describe('R464: the commission and the road', () => {
  it('the odds of a place are stated, rise with rank, and come true', () => {
    const h = H('emporia_193');
    const base = atDoor(h);
    resolveEvent(base, 0);
    arbitriMonthly(base);
    expect(pend(base)).toEqual(['arb_seat']);
    tick(base);
    const ev = EVENTS.arb_seat;
    const c = base.pending[0].ctx;
    expect(ev.options[0].hint!(base, c)).toContain(`in about ${h.away} months`);
    expect(ev.text(base, c)).toContain('Scipio Africanus');
    expect(ev.text(base, c)).toContain(`about ${h.away} months`);
    const hint = ev.options[1].hint!(base, c);
    expect(hint).toContain(`${pct(namedOdds(base))} that the Senate names you (a senator ${pct(A.oddsSenator)}`);
    expect(hint).toContain(`away from Rome about ${h.away} months`);
    // rank: a senator, a former praetor, a consular
    const sen = namedOdds(base);
    const pr = copy(base); player(pr).offices.push({ office: 'praetor', year: -200 });
    const co = copy(pr); player(co).offices.push({ office: 'consul', year: -197 });
    expect(namedOdds(pr)).toBeGreaterThan(sen);
    expect(namedOdds(co)).toBeGreaterThan(namedOdds(pr));
    expect(ev.options[1].hint!(co, c)).toContain(`a consular ${pct(A.oddsConsul)}`);
    // a magistrate may not ask
    const mag = copy(base); player(mag).currentOffice = 'praetor';
    expect(ev.options[1].blocked!(mag, c)).toMatch(/magistrate/);
    expect(ev.options[1].blocked!(base, c)).toBeNull();
    // the dice: named about as often as stated
    let named = 0;
    const p = namedOdds(base);
    for (let k = 1; k <= 200; k++) {
      const s = copy(base); reroll(s, k);
      resolveEvent(s, 1);
      if (s.flags.arbStage === ARB_STAGE.away) { named++; expect(s.player.inRome).toBe(false); }
      else { expect(s.flags.arbStage).toBe(ARB_STAGE.others); expect(s.player.inRome).toBe(true); }
    }
    expect(named / 200).toBeGreaterThan(p - 0.1);
    expect(named / 200).toBeLessThan(p + 0.1);
  });

  it('named: the road, the ruling on the ground at its month, kept away through a reload\'s repair, and home with a line', () => {
    const h = H('emporia_193');
    const base = atDoor(h);
    resolveEvent(base, 0);
    arbitriMonthly(base);
    tick(base);
    let s = base;
    for (let k = 1; k <= 50; k++) { s = copy(base); reroll(s, k); resolveEvent(s, 1); if (s.flags.arbStage === ARB_STAGE.away) break; }
    expect(s.flags.arbStage).toBe(ARB_STAGE.away);
    expect(s.player.inRome).toBe(false);
    for (let i = 0; i <= h.reach!; i++) {
      s.player.inRome = true; // game.ts migrate's repair, on a reload
      arbitriMonthly(s);
      expect(s.player.inRome).toBe(false);
      if (i < h.reach!) { expect(s.pending.length).toBe(0); tick(s); }
    }
    expect(pend(s)).toEqual(['arb_rule']);
    tick(s);
    const ev = EVENTS.arb_rule;
    expect(ev.text(s, s.pending[0].ctx)).toContain('Scipio, who could settle it with a nod');
    const d0 = player(s).dignitas;
    resolveEvent(s, 3); // leave it undecided, as history did
    expect(player(s).dignitas - d0).toBe(A.judgeDig + A.histDig);
    expect(s.sflags[ruleKey(h.id)]).toBe(`none|${s.playerId}|-193`);
    expect(s.flags.arbStage).toBe(ARB_STAGE.ruled);
    // Masinissa, met on the ground
    const king = exterus(s, 'numidia', 'Masinissa')!;
    expect(king.role).toBe('king');
    expect(king.notes.map((n) => n.t)).toEqual(['met you as one of the Senate\'s envoys sent about the Emporia, and you left the quarrel undecided']);
    let months = 0;
    while (s.sflags.arbOn && months < 12) {
      arbitriMonthly(s);
      if (s.sflags.arbOn) { expect(s.player.inRome).toBe(false); tick(s); }
      months++;
    }
    expect(s.sflags.arbOn).toBeUndefined();
    expect(s.player.inRome).toBe(true);
    expect(texts(s)).toContain(`You are home from Africa after ${h.away} months, and the Senate has your report.`);
    expect(texts(s).some((t) => t.includes('have come back from Africa'))).toBe(false); // he was there: no line for others
    expect(exterus(s, 'numidia', 'Masinissa')!.notes.length).toBe(1);
  });

  it('the kings met on the ground keep how you ruled, for or against each', () => {
    const h = H('prusias_156');
    const s = atRuling(h);
    resolveEvent(s, 0); // Prusias should be made to pay
    expect(exterus(s, 'pergamon', 'Attalus II')!.notes.map((n) => n.t)).toEqual(['met you as one of the Senate\'s envoys sent about King Prusias\' war on Pergamon, and you found for him']);
    expect(exterus(s, 'bithynia', 'Prusias II')!.notes.map((n) => n.t)).toEqual(['met you as one of the Senate\'s envoys sent about King Prusias\' war on Pergamon, and you found against him']);
    expect(exterus(s, 'pergamon', 'Attalus II')!.role).toBe('king');
    // Cyprus: the elder king is met as a king; the younger came to the door and is not recorded twice
    const c = atRuling(H('cyprus_154'));
    resolveEvent(c, 2);
    expect(exterus(c, 'ptolemies', 'Ptolemy VI')!.notes.map((n) => n.t)).toEqual(['met you as one of the Senate\'s envoys sent about Cyprus, and you divided the quarrel']);
    expect(exterus(c, 'ptolemies', 'Ptolemy VIII')!.notes.length).toBe(0);
    // a hearing in the Curia meets no king
    const r = atRuling(H('emporia_161'));
    resolveEvent(r, 0);
    expect(exterus(r, 'numidia', 'Masinissa')).toBeUndefined();
  });

  it('a man named who dies on the road leaves the commission to the others: his heir is not kept away', () => {
    const h = H('cato_153');
    const s = ready(h);
    s.flags[`arb_${h.id}`] = h.year;
    s.sflags.arbOn = h.id; s.sflags.arbWho = 'his-late-father'; s.sflags.arbGift = '';
    s.flags.arbStage = ARB_STAGE.away; s.flags.arbReach = s.stats.monthsPlayed + 1; s.flags.arbBack = s.stats.monthsPlayed + 2;
    arbitriMonthly(s);
    expect(s.player.inRome).toBe(true);
    expect(s.flags.arbStage).toBe(ARB_STAGE.others);
    expect(s.pending.length).toBe(0);
    tick(s); arbitriMonthly(s);
    expect(texts(s).some((t) => t.startsWith('Marcus Porcius Cato and the Senate\'s other envoys have come back from Africa'))).toBe(false);
    tick(s); arbitriMonthly(s);
    expect(s.sflags.arbOn).toBeUndefined();
    expect(texts(s).some((t) => t.startsWith('Marcus Porcius Cato and the Senate\'s other envoys have come back from Africa without a ruling'))).toBe(true);
    expect(s.player.inRome).toBe(true);
  });
});

describe('R464: the rulings', () => {
  it('each ruling, in every hearing, does to both sides and to him what its hint says, and goes into the chronicle', () => {
    for (const h of ARBITRIA) {
      const base = ready(h);
      for (const [i, r] of RULINGS.entries()) {
        const s = atRuling(h, '', base);
        const ev = EVENTS.arb_rule;
        const c = s.pending[0].ctx;
        expect(ev.valid!(s, c), `${h.id} ${r}`).toBe(true);
        const hint = ev.options[i].hint!(s, c);
        const d = deltasOf(h, r);
        expect(hint, `${h.id} ${r}`).toContain(`regard for you ${sg(d.ra)}`);
        expect(hint, `${h.id} ${r}`).toContain(`regard for you ${sg(d.rb)}`);
        if (!h.a.person) expect(hint, `${h.id} ${r}`).toContain(`attitude to Rome ${sg(d.aa)}`);
        if (!h.b.person) expect(hint, `${h.id} ${r}`).toContain(`attitude to Rome ${sg(d.ab)}`);
        const dig = digOf(h, r);
        expect(hint, `${h.id} ${r}`).toContain(dig ? `Dignitas ${sg(dig)}` : 'Dignitas unchanged');
        expect(hint, `${h.id} ${r}`).toContain('. Then: ');
        expect(hint, `${h.id} ${r}`).not.toMatch(/undefined|NaN|\{Caesar|extortion/);
        const ra0 = regardOfSide(s, h, 'a'), rb0 = regardOfSide(s, h, 'b');
        const aa0 = att(s, h.a.power), ab0 = att(s, h.b.power);
        const d0 = player(s).dignitas, risk0 = s.player.repetundaeRisk;
        const pr = reigningPrinceps(s), op0 = pr?.opinion ?? 0;
        const also0 = h.also ? you(s, h.also.power) : 0;
        const out = resolveEvent(s, i);
        expect(out, `${h.id} ${r}`).not.toMatch(/undefined|NaN|\{Caesar/);
        expect(regardOfSide(s, h, 'a') - ra0, `${h.id} ${r} a`).toBe(d.ra);
        expect(regardOfSide(s, h, 'b') - rb0, `${h.id} ${r} b`).toBe(d.rb);
        // a man who is a side has no people to move; two sides of one court (the Ptolemies) move it once, by the court's side
        if (!h.a.person && h.a.power !== h.b.power) expect(att(s, h.a.power) - aa0, `${h.id} ${r}`).toBe(d.aa);
        if (!h.b.person) expect(att(s, h.b.power) - ab0, `${h.id} ${r}`).toBe(d.ab);
        expect(player(s).dignitas - d0, `${h.id} ${r}`).toBe(dig);
        expect(s.player.repetundaeRisk, `${h.id} ${r}`).toBe(risk0);
        if (h.caesar) {
          expect(pr!.opinion - op0, `${h.id} ${r}`).toBe(h.caesar[r]);
          if (h.caesar[r]) expect(hint).toContain(`Augustus' opinion of you ${sg(h.caesar[r])}`);
        }
        if (h.also) {
          expect(you(s, h.also.power) - also0, `${h.id} ${r}`).toBe(h.also.d[r]);
          if (h.also.d[r]) expect(hint).toContain(`the Nabataeans' regard for you ${sg(h.also.d[r])}`);
        }
        expect(s.sflags[ruleKey(h.id)], `${h.id} ${r}`).toBe(`${r}|${s.playerId}|${h.year}`);
        expect(s.player.houseHistory[s.player.houseHistory.length - 1], `${h.id} ${r}`).toContain(h.deeds[r].replace(/\{Caesar\}/g, 'Augustus'));
        // heard in Rome, the hearing is over; judged on the ground, he still has the road home
        expect(s.sflags.arbOn, `${h.id} ${r}`).toBe(h.venue === 'ground' ? h.id : undefined);
        expect(s.flags.arbStage, `${h.id} ${r}`).toBe(h.venue === 'ground' ? ARB_STAGE.ruled : undefined);
      }
    }
  });

  it('history\'s ruling earns Dignitas when Rome does as he says; a judge on the ground earns a little whatever he rules', () => {
    for (const h of ARBITRIA) for (const r of RULINGS) {
      expect(digOf(h, r), `${h.id} ${r}`).toBe((h.venue === 'ground' ? A.judgeDig : 0) + (r === h.history ? A.histDig : 0));
    }
    // a quarrel left undecided leaves the side in possession what it holds, and the other the worse for it
    const e = H('emporia_193');
    expect(deltasOf(e, 'none')).toEqual({ ra: A.noneHolder, rb: A.noneOther, aa: A.noneHolderAtt, ab: A.noneOtherAtt });
    const c = H('cyprus_162');
    expect(deltasOf(c, 'none')).toEqual({ ra: A.noneOther, rb: A.noneHolder, aa: A.noneOtherAtt, ab: A.noneHolderAtt });
  });

  it('a kept gift weighs on the ruling: for its giver it looks bought, against him he paid for nothing', () => {
    const h = H('emporia_161');
    const base = ready(h);
    const n0 = you(base, 'numidia'), c0 = you(base, 'carthage');
    // kept the king's gift, and found for him
    let s = atRuling(h, 'a', base);
    let hint = EVENTS.arb_rule.options[0].hint!(s, s.pending[0].ctx);
    expect(hint).toContain(`extortion risk +${A.boughtRisk}`);
    resolveEvent(s, 0);
    expect(s.player.repetundaeRisk).toBe(A.boughtRisk);
    expect(you(s, 'numidia') - n0).toBe(A.forRegard);
    // kept the king's gift, and found for Carthage
    s = atRuling(h, 'a', base);
    hint = EVENTS.arb_rule.options[1].hint!(s, s.pending[0].ctx);
    expect(hint).toContain(`the Numidians' regard for you ${sg(A.againstRegard + A.cheatedRegard)} (${sg(A.cheatedRegard)} of it for the gift you kept)`);
    expect(hint).not.toContain('extortion');
    resolveEvent(s, 1);
    expect(you(s, 'numidia') - n0).toBe(A.againstRegard + A.cheatedRegard);
    expect(s.player.repetundaeRisk).toBe(0);
    // kept both: whichever side he finds for, it looks bought, and the other paid for nothing
    s = atRuling(h, 'both', base);
    resolveEvent(s, 1);
    expect(s.player.repetundaeRisk).toBe(A.boughtRisk);
    expect(you(s, 'numidia') - n0).toBe(A.againstRegard + A.cheatedRegard);
    expect(you(s, 'carthage') - c0).toBe(A.forRegard);
    // a division is bought by nobody
    s = atRuling(h, 'both', base);
    resolveEvent(s, 2);
    expect(s.player.repetundaeRisk).toBe(0);
    // the ruling scene reminds him of the gift he kept
    expect(EVENTS.arb_rule.text(atRuling(h, 'b', base), { h: h.id })).toContain('You kept the Carthaginians\' gift at your door in Rome.');
  });

  it('Herod and Syllaeus: before Augustus, the friends\' opinions move Augustus himself, and King Aretas\' court', () => {
    const h = H('syllaeus_8');
    const s = atRuling(h);
    const ev = EVENTS.arb_rule;
    const c = s.pending[0].ctx;
    expect(ev.title(s, c)).toBe('Syllaeus Before Augustus');
    expect(ev.options[1].labelFn!(s, c)).toBe('Herod made war without Augustus\' leave, whatever his excuse.');
    expect(ev.options[0].hint!(s, c)).toContain(`Augustus' opinion of you +${h.caesar!.a}`);
    expect(ev.options[0].hint!(s, c)).toContain(`the Nabataeans' regard for you +${h.also!.d.a}`);
    expect(ev.options[0].hint!(s, c)).toContain('Dignitas +2 (Augustus decides as you advise)');
    expect(ev.text(s, c)).toContain('Twenty-five men fell there, not two thousand five hundred');
  });
});

describe('R464: what is remembered', () => {
  it('when Carthage marches on Masinissa in 151 BC, the next line remembers the house\'s last ruling in the quarrel', () => {
    const s = ready(H('cato_153'));
    s.year = -151; s.month = 0;
    s.sflags[ruleKey('cato_153')] = `none|${s.playerId}|-153`;
    s.sflags[ruleKey('emporia_161')] = `a|${s.playerId}|-161`;
    foreignWarsMonthly(s);
    arbitriMonthly(s);
    const t = texts(s);
    const begin = t.findIndex((x) => x.startsWith('War beyond the frontier: Carthage has sent an army under Hasdrubal against King Masinissa'));
    expect(begin).toBeGreaterThanOrEqual(0);
    const line = 'Men in Rome remember 153 BC, when you went out to judge the Great Plains for the Senate and came home without a ruling, and leaving the quarrel undecided only put off this war.';
    expect(t.indexOf(line)).toBeGreaterThan(begin);
    expect(s.log[t.indexOf(line)].month).toBe(0);
    expect(s.log[t.indexOf(line)].year).toBe(-151);
    // once
    tick(s); arbitriMonthly(s);
    expect(texts(s).filter((x) => x === line).length).toBe(1);
    // the house's older ruling, when it gave no later one
    const o = ready(H('cato_153'));
    o.year = -151; o.month = 0;
    o.sflags[ruleKey('emporia_161')] = `b|${o.playerId}|-161`;
    foreignWarsMonthly(o);
    arbitriMonthly(o);
    expect(texts(o)).toContain('Men in Rome remember 161 BC, when you spoke in the Senate for leaving the Emporia to Carthage, and in Carthage they say that one Roman, at least, once found for them.');
    // a war that could only begin a year late is remembered when it does
    const late = ready(H('cato_153'));
    late.year = -150; late.month = 0;
    late.foreignWars = [{ id: 'numidia_carthage', by: 'carthage', on: 'numidia', started: -151, score: 0 }];
    late.sflags[ruleKey('cato_153')] = `a|${late.playerId}|-153`;
    arbitriMonthly(late);
    expect(texts(late)).toContain('Men in Rome remember 153 BC, when you judged the Great Plains for the Senate and found them King Masinissa\'s, and in Carthage they say Rome\'s judges taught the king that he could take whatever he liked.');
    // with no ruling of the house's, no line
    const n = ready(H('cato_153'));
    n.year = -151; n.month = 0;
    foreignWarsMonthly(n);
    arbitriMonthly(n);
    expect(texts(n).some((x) => x.startsWith('War beyond the frontier: Carthage has sent an army'))).toBe(true);
    expect(texts(n).some((x) => x.startsWith('Men in Rome remember'))).toBe(false);
  });

  it('when Prusias makes his peace in 154 BC, a line remembers the report from Pergamon', () => {
    const s = ready(H('prusias_156'));
    s.year = -154; s.month = 0;
    s.foreignWars = [{ id: 'pergamon_bithynia', by: 'bithynia', on: 'pergamon', started: -156, score: 0 }];
    s.flags['fwDated_pergamon_bithynia_-156'] = -156;
    s.sflags[ruleKey('prusias_156')] = `a|${s.playerId}|-156`;
    foreignWarsMonthly(s);
    arbitriMonthly(s);
    const t = texts(s);
    const peace = t.findIndex((x) => x.startsWith('King Prusias of Bithynia, with Rome\'s envoys at his court and King Attalus\' allies in his country, has made peace'));
    expect(peace).toBeGreaterThanOrEqual(0);
    const line = t.indexOf('Men in Rome remember 156 BC, when you came back from the siege of Pergamon and reported that King Prusias should be made to pay, and the peace makes Prusias pay, as that report asked.');
    expect(line).toBeGreaterThan(peace);
    tick(s); arbitriMonthly(s);
    expect(texts(s).filter((x) => x.startsWith('Men in Rome remember 156 BC')).length).toBe(1);
  });
});

describe('R464: a whole hearing in the Curia, month by month', () => {
  it('the false Ariarathes, 96 BC: the door, the hearing the next month, the ruling, and nothing after', () => {
    const h = H('ariarathes_96');
    const s = atDoor(h);
    resolveEvent(s, 0);
    expect(s.pending.length).toBe(0);
    arbitriMonthly(s);
    expect(pend(s)).toEqual(['arb_rule']);
    tick(s);
    const ev = EVENTS.arb_rule;
    expect(ev.text(s, s.pending[0].ctx)).toContain('the queen swears to her three sons');
    resolveEvent(s, 2); // both boys false, as the Senate found
    expect(s.sflags.arbOn).toBeUndefined();
    expect(s.sflags[ruleKey(h.id)]?.split('|')[0]).toBe('split');
    for (let i = 0; i < 6; i++) { arbitriMonthly(s); tick(s); }
    expect(s.pending.length).toBe(0);
    expect(texts(s).some((t) => t.startsWith('The Senate has seen through two false heirs'))).toBe(false); // he was there
  });

  it('a man at the door who has left Rome by the hearing hears it in a line; one who lets the ruling lapse hears it too', () => {
    const h = H('seventy_172');
    const s = atDoor(h);
    resolveEvent(s, 0);
    s.player.inRome = false;
    arbitriMonthly(s);
    expect(s.pending.length).toBe(0);
    expect(texts(s).some((t) => t.startsWith('The Carthaginian envoys have lain weeping on the floor of the Curia'))).toBe(true);
    expect(s.sflags.arbOn).toBeUndefined();
    // the ruling scene left unanswered: the House decides without him
    const l = atDoor(h);
    resolveEvent(l, 0);
    arbitriMonthly(l);
    expect(pend(l)).toEqual(['arb_rule']);
    l.pending = [];
    tick(l); arbitriMonthly(l);
    expect(texts(l).some((t) => t.startsWith('The Carthaginian envoys have lain weeping on the floor of the Curia'))).toBe(true);
    expect(l.sflags.arbOn).toBeUndefined();
  });
});

describe('R464: every ruling text reads cleanly for every hearing and gift', () => {
  it('no hint, label or result says undefined or leaves a token', () => {
    for (const h of ARBITRIA) {
      const base = ready(h);
      for (const g of ['', 'a', 'b', 'both'] as const) {
        const s = atRuling(h, g, base);
        const ev = EVENTS.arb_rule;
        const c = s.pending[0].ctx;
        const all = [ev.title(s, c), ev.text(s, c), ...ev.options.map((o) => `${o.labelFn!(s, c)} ${o.hint!(s, c)}`)];
        for (const t of all) expect(t, `${h.id} ${g}`).not.toMatch(/undefined|NaN|\{Caesar|\bnull\b/);
        for (const [i] of RULINGS.entries()) {
          const t = copy(s);
          expect(resolveEvent(t, i), `${h.id} ${g} ${i}`).not.toMatch(/undefined|NaN|\{Caesar|\bnull\b/);
        }
      }
    }
  });
});
