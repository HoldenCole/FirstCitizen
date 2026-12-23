// R448: the House's peace, and the embassies that sue for it (engine/paxSenatus.ts, engine/legatiPacis.ts).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import '../src/engine/game';
import type { GameState, Motion, War } from '../src/engine/types';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { POWER_DEFS, footingIn } from '../src/data/powers';
import { atWarWithRome, foreignOf } from '../src/engine/foreignState';
import { foreignMonthly } from '../src/engine/foreign';
import { nextRandom } from '../src/engine/rng';
import { checkChance } from '../src/engine/effects';
import { currentOfficeHolders, player } from '../src/engine/util';
import { PAX, endCome, footingNow, paxLine, paxOf, peaceable, termsParams, termsWar } from '../src/engine/paxSenatus';
import { LEGATI, PAX_DAYS, legatiMonthly } from '../src/engine/legatiPacis';
import { makeDecreeMotion, resolveMotion, scheduleMotion } from '../src/engine/senate';
import { endWar } from '../src/engine/military';

/** A senator of 45 in his seat in Rome, in a game begun in the scenario's year, moved to the given year and month. */
function senator(scenario: string, year: number, month = 0, seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario } as never);
  s.year = year; s.month = month; s.pending = []; s.log = [];
  const pc = player(s);
  pc.birthYear = year - 45; pc.senator = true; pc.exiled = false; pc.dignitas = 20;
  s.player.inRome = true; s.player.command = undefined; s.player.post = undefined; s.player.staffPost = undefined;
  // a quiet House: no money for legions, grain enough, no riots (so routine business comes up: engine/senate.ts)
  s.world.treasury = 1_000_000; s.world.grain = 60; s.world.plebUnrest = 20; s.world.stability = 50;
  return s;
}
/** Hannibal's war, as the 218 BC start lights it, in the given state. */
function hannibal(s: GameState, progress: number): War {
  s.world.wars = s.world.wars.filter((w) => w.hist === 'hannibal');
  const war = s.world.wars[0];
  expect(war).toBeDefined();
  war.progress = progress;
  return war;
}
/** A war of the frontier under a name of data/world.ts. */
function frontier(s: GameState, name: string, province: string, startedYear: number, progress = -60): War {
  const war: War = { id: `w_${name.replace(/\W/g, '')}`, name, province, enemyStrength: 60, startedYear, progress, severity: 2 };
  s.world.wars.push(war);
  return war;
}
/** The motions the House takes up in `n` months of routine (engine/senate.ts scheduleMotion), by title. */
function motions(s: GameState, n = 400): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    s.senate.motion = undefined;
    scheduleMotion(s);
    const m = s.senate.motion as Motion | undefined; // set by scheduleMotion (TypeScript keeps the narrowing above)
    if (m?.decreeId === 'peace') out.push(m.title);
  }
  s.senate.motion = undefined;
  return out;
}
/** Pass a peace motion as the House would (support in every bloc). */
function passPeace(s: GameState, war: War): void {
  const consul = currentOfficeHolders(s, 'consul').find((p) => p.id !== s.playerId)!;
  const m = makeDecreeMotion(s, 'peace', consul, termsParams(s, war), `Accept Terms from ${war.name}`);
  m.support = { optimates: 1, moderates: 1, populares: 1 };
  s.senate.motion = m;
  resolveMotion(s, 'for');
}
/** Set the RNG so that the next roll against p succeeds or fails. */
function forceRoll(s: GameState, succeed: boolean, p: number): void {
  for (let r = 1; r < 100_000; r++) {
    const t = { rng: r } as GameState;
    if ((nextRandom(t) < p) === succeed) { s.rng = r; return; }
  }
  throw new Error('no seed');
}
const lines = (s: GameState) => s.log.map((l) => l.text).join('\n');
const pick = (s: GameState, id: string, i: number): string => {
  expect(s.pending.map((p) => p.eventId)).toContain(id);
  return EVENTS[id].options[i].effect(s, {});
};
/** The World tab's War line for a power, as ui/world.tsx PowerCard builds it from these readers. */
function cardWar(s: GameState, id: string): string {
  const def = POWER_DEFS[id];
  if (atWarWithRome(s, id)) return 'At war with Rome';
  return footingNow(s, def) === 'war' ? 'At war with Rome, beyond any province' : paxLine(s, id) || 'At peace with Rome';
}

describe('R448: when the House may accept terms', () => {
  it('never offers terms from Hannibal in 215 BC, however badly the war goes, nor does a consul', () => {
    const s = senator('hannibal', -215, 4);
    const war = hannibal(s, -70);
    expect(war.startedYear).toBe(-218);
    expect(endCome(s, war)).toBe(false);
    expect(peaceable(s, war)).toBe(false);
    expect(termsWar(s)).toBeUndefined();
    expect(termsWar(s, true)).toBeUndefined(); // the consul's agenda (engine/offices.ts) asks the same
    expect(motions(s)).toEqual([]);
    // nor in Zama's year, nor after a Zama lost, nor in a war that runs late: a war history won takes no terms while it
    // burns, and ends at Zama won or by its date (R481; tests/r481.test.ts)
    s.year = -202;
    expect(termsWar(s)).toBeUndefined();
    s.sflags.hwc_hannibal_zama = 'lost';
    expect(termsWar(s)).toBeUndefined();
    expect(termsWar(s, true)).toBeUndefined();
    delete s.sflags.hwc_hannibal_zama;
    s.year = -201;
    expect(termsWar(s)).toBeUndefined();
    expect(termsWar(s, true)).toBeUndefined();
  });

  it('offers terms in a losing war against a foreign people of the frontier', () => {
    const s = senator('gracchi', -140, 4);
    s.world.wars = []; delete s.sflags.hw_numantia; // no Numantine war in this game: only the Lusitanians
    const war = frontier(s, 'the Lusitanians', 'hispania_ulterior', -144);
    expect(peaceable(s, war)).toBe(true);
    expect(termsWar(s)).toBe(war);
    const offered = motions(s);
    expect(offered.length).toBeGreaterThan(0);
    expect(new Set(offered)).toEqual(new Set(['Accept Terms from the Lusitanians']));
    // the motion states every number it will apply
    const eff = String(termsParams(s, war).effects);
    // the Republic paid no enemy (R458): it named them friends and left them the land they held (Appian, Iberica 69)
    expect(eff).toContain('they are named friends of the Roman people, and keep the land they hold in Hispania Ulterior');
    expect(eff).not.toMatch(/denarii|Treasury/);
    expect(eff).toContain(`Rome pays nothing; stability −${PAX.stability}, military strength −${PAX.military}`);
    expect(eff).toContain(`attitude to Rome +${PAX.attitude}, their might +${PAX.might}`);
    // a war going well, or too young, is not the House's own business (a consul may still put it while it goes badly)
    war.progress = -20;
    expect(termsWar(s)).toBeUndefined();
    expect(termsWar(s, true)).toBe(war);
    war.progress = -60; war.startedYear = -141;
    expect(termsWar(s)).toBeUndefined();
  });

  it('never offers terms from Sertorius, rebel slaves, pirates or a province\'s rebels', () => {
    const s = senator('social', -76, 4);
    s.world.wars = [];
    const sert: War = { id: 'w_sert', name: 'Sertorius and the Spanish rebels', province: 'hispania_citerior', enemyStrength: 70, startedYear: -80, progress: -70, severity: 3, hist: 'sertorius', chapter: 1 };
    s.world.wars.push(sert);
    s.sflags.hw_sertorius = '-80';
    for (const [name, prov] of [['Rebel slaves', 'sicilia'], ['Cilician pirates', 'asia'], ['Rebels of Sardinia et Corsica', 'sardinia'], ['Sardinian hill tribes', 'sardinia']]) frontier(s, name, prov, -82, -80);
    for (const w of s.world.wars) {
      expect(peaceable(s, w), w.name).toBe(false);
      expect(peaceable(s, w, true), w.name).toBe(false);
    }
    expect(termsWar(s)).toBeUndefined();
    expect(motions(s)).toEqual([]);
    // even a motion put before these rules (an old save) swears no treaty with a Roman outlaw
    passPeace(s, sert);
    expect(s.world.wars).toContain(sert);
    expect(paxOf(s, sert.name)).toBeUndefined();
    expect(lines(s)).toMatch(/no people to swear a treaty with: the war goes on/);
  });
});

describe('R448: the peace the House accepts', () => {
  it('ends the war, applies the stated terms, writes one record, and the card no longer says war', () => {
    const s = senator('gracchi', -140, 4);
    s.world.wars = []; delete s.sflags.hw_numantia; // no Numantine war in this game: only the Lusitanians
    const war = frontier(s, 'the Lusitanians', 'hispania_ulterior', -144);
    // engine/foreign.ts follows a war under a power's name; this peace must be its only telling
    s.sflags.fw_iberians = `${war.id}|hispania_ulterior|2`;
    s.flags.fw_iberians = -60;
    const def = POWER_DEFS.iberians;
    expect(footingIn(def, s.year)).toBe('war'); // history dates a war with the peoples of Spain from 155 BC
    expect(cardWar(s, 'iberians')).toBe('At war with Rome');
    const f = foreignOf(s, 'iberians');
    f.attitude = -50; f.might = 50;
    const w0 = { ...s.world };
    passPeace(s, war);
    expect(s.world.wars).not.toContain(war);
    expect(s.world.treasury).toBe(w0.treasury); // Rome pays nothing (R458)
    expect(s.world.stability).toBe(w0.stability - PAX.stability);
    expect(s.world.militaryStrength).toBe(w0.militaryStrength - PAX.military);
    expect(f.attitude).toBe(-50 + PAX.attitude);
    expect(f.might).toBe(50 + PAX.might);
    // the record
    const p = paxOf(s, 'iberians')!;
    expect(p).toMatchObject({ year: -140, month: 4, kind: 'accepted', war: 'the Lusitanians' });
    expect(p.terms).toBe('they are named friends of the Roman people, and keep the land they hold in Hispania Ulterior');
    // the world's line, with its numbers
    expect(lines(s)).toMatch(/PEACE: the Senate has accepted the terms of the Iberians, and the war against the Lusitanians is over\. They are named friends of the Roman people, and keep the land they hold in Hispania Ulterior \(stability −3, military strength −4; their attitude to Rome \+15, their might \+5\)/);
    expect(lines(s)).not.toMatch(/treasury|denarii/);
    // the card: Rome's footing is wary, and the War line names the peace
    expect(footingNow(s, def)).toBe('wary');
    expect(cardWar(s, 'iberians')).toMatch(/^At peace with Rome since 140 BC, when the Senate accepted their terms: they are named friends of the Roman people/);
    // engine/foreign.ts does not tell the war's end a second time
    expect(s.sflags.fw_iberians).toBeUndefined();
    s.log = [];
    foreignMonthly(s);
    expect(lines(s)).not.toMatch(/Lusitanians.*(DISASTER|as victors|dictate the peace)|(DISASTER|as victors|dictate the peace).*Lusitanians/);
    // a new war under their name breaks the peace: the record is struck off and the card says war again
    frontier(s, 'the Lusitanians', 'hispania_citerior', -140, 0);
    legatiMonthly(s);
    expect(paxOf(s, 'iberians')).toBeUndefined();
    expect(cardWar(s, 'iberians')).toBe('At war with Rome');
    s.world.wars = [];
    expect(cardWar(s, 'iberians')).toBe('At war with Rome, beyond any province');
  });

  it('no peace with Hannibal after a Zama lost: the war goes on to its date, and the card says war (R481)', () => {
    const s = senator('hannibal', -201, 2);
    const war = hannibal(s, -70);
    s.sflags.hwc_hannibal_zama = 'lost'; // Zama lost in this game: the war history won goes on, at its worst
    s.year = -202; s.month = 11;
    expect(cardWar(s, 'carthage')).toBe('At war with Rome');
    expect(termsWar(s, true)).toBeUndefined();
    // a motion put before these rules (an old save) swears nothing: the war has not reached its end
    passPeace(s, war);
    expect(s.world.wars).toContain(war);
    expect(paxOf(s, 'carthage')).toBeUndefined();
    expect(lines(s)).toMatch(/the war has not reached its end, and no envoy waits for an answer: the war goes on/);
    expect(cardWar(s, 'carthage')).toBe('At war with Rome');
    // the House's day of 201 BC, which needs Zama won, never comes
    s.year = -201; s.month = 3; s.log = [];
    legatiMonthly(s);
    expect(s.pending.map((p) => p.eventId)).not.toContain('pax_fetiales');
    expect(lines(s)).not.toMatch(/Every tribe|10,000 talents/);
    // and the war history dates in 149 BC is on the card in its year
    s.world.wars = [];
    s.year = -149;
    expect(cardWar(s, 'carthage')).toBe('At war with Rome, beyond any province');
  });

  it('a war won at its last battle ends the dated footing of war too', () => {
    const s = senator('hannibal', -202, 10);
    s.world.wars = [];
    s.sflags.hwc_hannibal_zama = 'won';
    expect(footingIn(POWER_DEFS.carthage, -202)).toBe('war');
    expect(footingNow(s, POWER_DEFS.carthage)).toBe('wary');
    expect(cardWar(s, 'carthage')).toBe('At peace with Rome');
  });

  it('a war lost in the field ends the dated footing of war too, but Carrhae keeps history\'s', () => {
    const s = senator('hannibal', -214, 6);
    const war = hannibal(s, -100);
    expect(cardWar(s, 'carthage')).toBe('At war with Rome');
    endWar(s, war, false); // military.ts: Rome beaten in the field
    expect(s.world.wars.some((w) => w.hist === 'hannibal')).toBe(false);
    expect(footingIn(POWER_DEFS.carthage, -214)).toBe('war');
    expect(footingNow(s, POWER_DEFS.carthage)).toBe('hostile');
    expect(cardWar(s, 'carthage')).toBe('At peace with Rome');
    // until a later war that history dates
    s.year = -149;
    expect(cardWar(s, 'carthage')).toBe('At war with Rome, beyond any province');
    // Carrhae lost as history lost it: no peace came of it, and the footing of war stands to its date
    const c = senator('catiline', -53, 6);
    c.world.wars = [];
    c.sflags.hw_carrhae = '-55';
    c.sflags.hwc_carrhae_carrhae = 'lost';
    expect(footingNow(c, POWER_DEFS.parthia)).toBe('war');
    expect(cardWar(c, 'parthia')).toBe('At war with Rome, beyond any province');
    c.sflags.hwc_carrhae_carrhae = 'won';
    expect(footingNow(c, POWER_DEFS.parthia)).toBe('wary');
  });

  it('the World card reads the peace record, not the dated footing alone', () => {
    const src = readFileSync(join(__dirname, '../src/ui/world.tsx'), 'utf8');
    expect(src).toContain('footingNow(s, def)');
    expect(src).toContain('paxLine(s, def.id)');
    expect(src).not.toContain('footingIn(def, s.year)');
  });
});

describe('R448: the embassies that sue for peace', () => {
  it('each day is dated in the years history gives it', () => {
    expect(PAX_DAYS.map((d) => [d.id, d.year])).toEqual([['pax_bellona', -203], ['pax_fetiales', -201], ['pax_isthmia', -196]]);
    for (const d of PAX_DAYS) {
      expect(EVENTS[d.id], d.id).toBeDefined();
      expect(d.month <= d.until, d.id).toBe(true);
    }
  });

  it('203 BC: the envoys in the temple of Bellona come only while Hannibal\'s war burns, the Metaurus won and Zama unfought', () => {
    const ready = (year: number, month: number, set: (s: GameState) => void): GameState => {
      const s = senator('hannibal', year, month);
      hannibal(s, 20);
      s.sflags.hwc_hannibal_metaurus = 'won';
      set(s);
      legatiMonthly(s);
      return s;
    };
    const ok = ready(-203, 8, () => {});
    expect(ok.pending.map((p) => p.eventId)).toEqual(['pax_bellona']);
    expect(EVENTS.pax_bellona.valid!(ok, {})).toBe(true);
    // not before its month, not in another year
    expect(ready(-203, 7, () => {}).pending).toEqual([]);
    expect(ready(-204, 8, () => {}).pending).toEqual([]);
    expect(ready(-202, 8, () => {}).pending).toEqual([]);
    // Rome need not be winning, but not losing badly (the House's own mark for a losing war)
    expect(ready(-203, 8, (s) => { hannibal(s, PAX.losing + 10); }).pending.map((p) => p.eventId)).toEqual(['pax_bellona']);
    expect(ready(-203, 8, (s) => { hannibal(s, PAX.losing - 20); }).pending).toEqual([]);
    // not once Zama is fought, nor after a lost Metaurus, nor when the war is over
    expect(ready(-203, 8, (s) => { s.sflags.hwc_hannibal_zama = 'won'; }).pending).toEqual([]);
    expect(ready(-203, 8, (s) => { s.sflags.hwc_hannibal_metaurus = 'lost'; }).pending).toEqual([]);
    expect(ready(-203, 8, (s) => { s.world.wars = []; }).pending).toEqual([]);
    // the Metaurus not yet fought: the day waits, and lapses at the end of its window without a word
    const late = ready(-203, 8, (s) => { delete s.sflags.hwc_hannibal_metaurus; });
    expect(late.pending).toEqual([]);
    late.month = 11;
    legatiMonthly(late);
    expect(late.pending).toEqual([]);
    expect(late.flags.pax_bellona).toBe(-203);
    late.sflags.hwc_hannibal_metaurus = 'won';
    late.month = 11;
    legatiMonthly(late);
    expect(late.pending).toEqual([]);
    // a man outside the House hears a line instead, once
    const out = ready(-203, 8, (s) => { player(s).senator = false; });
    expect(out.pending).toEqual([]);
    expect(lines(out)).toMatch(/temple of Bellona.*too young to remember.*Laevinus called them spies/);
    out.log = [];
    legatiMonthly(out);
    expect(lines(out)).toBe('');
  });

  it('203 BC: each choice does what its hint says', () => {
    const fresh = (): GameState => { const s = senator('hannibal', -203, 8); hannibal(s, 20); s.sflags.hwc_hannibal_metaurus = 'won'; legatiMonthly(s); return s; };
    // with Laevinus
    let s = fresh();
    expect(EVENTS.pax_bellona.options[0].hint!(s, {})).toBe(`Dignitas +${LEGATI.laeDig}; standing with the Nobles +${LEGATI.laeOpt}; Carthage's regard for you −${-LEGATI.laeRegard}`);
    let dig = player(s).dignitas, opt = s.player.standing.optimates, reg = foreignOf(s, 'carthage').you ?? 0;
    let out = pick(s, 'pax_bellona', 0);
    expect(player(s).dignitas - dig).toBe(LEGATI.laeDig);
    expect(s.player.standing.optimates - opt).toBe(LEGATI.laeOpt);
    expect((foreignOf(s, 'carthage').you ?? 0) - reg).toBe(LEGATI.laeRegard);
    expect(out).toMatch(/\+1 Dignitas.*\+2 standing with the Nobles.*Carthage's regard for you −10/);
    // with Metellus: Scipio hears of it
    s = fresh();
    const sc = Object.values(s.people).find((p) => p.alive && p.hist === 'africanus')!;
    expect(sc).toBeDefined();
    expect(EVENTS.pax_bellona.options[1].hint!(s, {})).toMatch(new RegExp(`Influence \\+${LEGATI.metInf}; standing with the Silent Benches \\+${LEGATI.metMod}; .*Scipio's opinion of you \\+${LEGATI.metScipio}`));
    const op = sc.opinion, mod = s.player.standing.moderates;
    pick(s, 'pax_bellona', 1);
    expect(sc.opinion - op).toBe(LEGATI.metScipio);
    expect(s.player.standing.moderates - mod).toBe(LEGATI.metMod);
    // the treaty of Lutatius: a learning check, both ways
    for (const win of [true, false]) {
      s = fresh();
      const p = checkChance(s, 'learning', LEGATI.lutDiff);
      expect(EVENTS.pax_bellona.options[2].hint!(s, {})).toBe(`Learning check ${Math.round(p * 100)}%: Dignitas +${LEGATI.lutDig}, standing with the Nobles +${LEGATI.lutOpt}; otherwise Dignitas −${-LEGATI.lutFailDig}, Stress +${LEGATI.lutFailStress}`);
      s.player.stress = 10;
      dig = player(s).dignitas; opt = s.player.standing.optimates;
      forceRoll(s, win, p);
      out = pick(s, 'pax_bellona', 2);
      if (win) {
        expect(player(s).dignitas - dig).toBe(LEGATI.lutDig);
        expect(s.player.standing.optimates - opt).toBe(LEGATI.lutOpt);
        expect(out).toMatch(/three thousand two hundred talents in ten years/);
      } else {
        expect(player(s).dignitas - dig).toBe(LEGATI.lutFailDig);
        expect(s.player.stress).toBeGreaterThan(10);
        expect(out).toMatch(/too young to remember, smile/);
      }
    }
  });

  it('201 BC: Zama won, the peace with Carthage is recorded for everyone and argued in the House', () => {
    const s = senator('hannibal', -201, 3);
    s.world.wars = [];
    s.sflags.hwc_hannibal_zama = 'won';
    legatiMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toEqual(['pax_fetiales']);
    const p = paxOf(s, 'carthage')!;
    expect(p).toMatchObject({ year: -201, kind: 'granted', war: 'the war with Hannibal' });
    expect(lines(s)).toMatch(/PEACE: Carthage has taken the terms P\. Cornelius Scipio set after Zama: 10,000 talents of silver over 50 years, 100 hostages between 14 and 30 years old, every warship but 10 triremes and every elephant/);
    expect(cardWar(s, 'carthage')).toMatch(/^At peace with Rome since 201 BC, on Rome's terms: 10,000 talents over 50 years, 100 hostages/);
    expect(EVENTS.pax_fetiales.text(s, {})).toMatch(/Scipio has beaten Hannibal at Zama.*Hasdrubal, whom the Carthaginians call the Kid.*Lentulus/s);
    // by what gods: an oratory check, both ways
    for (const win of [true, false]) {
      const t = senator('hannibal', -201, 3);
      t.world.wars = []; t.sflags.hwc_hannibal_zama = 'won';
      legatiMonthly(t);
      const pr = checkChance(t, 'oratory', LEGATI.godDiff);
      expect(EVENTS.pax_fetiales.options[0].hint!(t, {})).toBe(`Oratory check ${Math.round(pr * 100)}%: Dignitas +${LEGATI.godDig}; otherwise Dignitas −${-LEGATI.godFailDig}, Stress +${LEGATI.godFailStress}`);
      t.player.stress = 10;
      const d0 = player(t).dignitas;
      forceRoll(t, win, pr);
      const out = pick(t, 'pax_fetiales', 0);
      expect(out).toMatch(/By the same gods/);
      expect(player(t).dignitas - d0).toBe(win ? LEGATI.godDig : LEGATI.godFailDig);
      if (!win) expect(t.player.stress).toBeGreaterThan(10);
    }
    // with Lentulus, and with the tribes
    let t = senator('hannibal', -201, 3);
    t.world.wars = []; t.sflags.hwc_hannibal_zama = 'won';
    legatiMonthly(t);
    expect(EVENTS.pax_fetiales.options[1].hint!(t, {})).toBe(`Influence +${LEGATI.lenInf}; Popularity −${-LEGATI.lenPop}`);
    t.player.popularity = 50;
    pick(t, 'pax_fetiales', 1);
    expect(t.player.popularity).toBe(50 + LEGATI.lenPop);
    t = senator('hannibal', -201, 3);
    t.world.wars = []; t.sflags.hwc_hannibal_zama = 'won';
    legatiMonthly(t);
    const sc = Object.values(t.people).find((q) => q.alive && q.hist === 'africanus')!;
    expect(EVENTS.pax_fetiales.options[2].hint!(t, {})).toBe(`Popularity +${LEGATI.triPop}; P. Cornelius Scipio's opinion of you +${LEGATI.triScipio}`);
    t.player.popularity = 50;
    const op = sc.opinion;
    const out = pick(t, 'pax_fetiales', 2);
    expect(t.player.popularity).toBe(50 + LEGATI.triPop);
    expect(sc.opinion - op).toBe(LEGATI.triScipio);
    expect(out).toMatch(/every tribe votes that the Senate make the peace, and that P\. Cornelius Scipio grant it/);
  });

  it('201 BC: not before Zama is won, never after a lost war; a Zama won late still makes the peace', () => {
    // in 202 BC the day is not due; a man outside the House hears the vote in a line
    const early = senator('hannibal', -202, 11);
    early.world.wars = []; early.sflags.hwc_hannibal_zama = 'won';
    legatiMonthly(early);
    expect(early.pending).toEqual([]);
    expect(paxOf(early, 'carthage')).toBeUndefined();
    const out = senator('hannibal', -201, 3);
    out.world.wars = []; out.sflags.hwc_hannibal_zama = 'won'; player(out).senator = false;
    legatiMonthly(out);
    expect(out.pending).toEqual([]);
    expect(lines(out)).toMatch(/Every tribe has voted that the Senate make peace with Carthage.*fetial priests/s);
    expect(paxOf(out, 'carthage')?.kind).toBe('granted');
    // the war lost in this game: no day, no peace on Rome's terms
    const lost = senator('hannibal', -201, 3);
    lost.world.wars = []; lost.sflags.hwc_hannibal_zama = 'lost';
    legatiMonthly(lost);
    expect(lost.pending).toEqual([]);
    expect(paxOf(lost, 'carthage')).toBeUndefined();
    // the war still burning in 201 BC: the day waits, lapses, and the peace comes when Zama is won in 200 BC
    const run = senator('hannibal', -201, 3);
    hannibal(run, 30);
    legatiMonthly(run);
    expect(run.pending).toEqual([]);
    run.month = 9;
    legatiMonthly(run);
    expect(run.flags.pax_fetiales).toBe(-201);
    run.year = -200; run.month = 9; run.world.wars = []; run.sflags.hwc_hannibal_zama = 'won';
    run.log = [];
    legatiMonthly(run);
    expect(run.pending).toEqual([]);
    expect(paxOf(run, 'carthage')).toMatchObject({ year: -200, kind: 'granted' });
    expect(lines(run)).toMatch(/PEACE: Carthage has taken the terms/);
    // the man who won Zama himself hears it as his own peace
    const mine = senator('hannibal', -201, 3);
    mine.world.wars = []; mine.sflags.hwc_hannibal_zama = 'won'; mine.sflags.hwy_hannibal_zama = '1';
    legatiMonthly(mine);
    expect(lines(mine)).toMatch(/the terms you set after Zama/);
    expect(EVENTS.pax_fetiales.text(mine, {})).toMatch(/^You beat Hannibal at Zama/);
  });

  it('196 BC: the decree for Philip, with its numbers, in its year only', () => {
    const before = senator('hannibal', -197, 1);
    before.world.wars = [];
    legatiMonthly(before);
    expect(before.pending).toEqual([]);
    const s = senator('hannibal', -196, 1);
    s.world.wars = [];
    legatiMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toEqual(['pax_isthmia']);
    // the peace is made when the House has spoken, not before it debates it (R544)
    expect(paxOf(s, 'macedon')).toBeUndefined();
    // the choices
    expect(EVENTS.pax_isthmia.options[0].hint!(s, {})).toBe(`Dignitas +${LEGATI.freeDig}; Popularity +${LEGATI.freePop}; Macedon's regard for you +${LEGATI.freeRegard}`);
    s.player.popularity = 50;
    const d0 = player(s).dignitas, r0 = foreignOf(s, 'macedon').you ?? 0;
    pick(s, 'pax_isthmia', 0);
    expect(paxOf(s, 'macedon')).toMatchObject({ year: -196, kind: 'granted', war: 'the war with Philip' });
    expect(lines(s)).toMatch(/PEACE: the Senate has decreed the peace with King Philip of Macedon.*every decked ship but 5 and his great ship of 16 banks, and pays 1,000 talents, half now and half over 10 years/);
    expect(cardWar(s, 'macedon')).toMatch(/^At peace with Rome since 196 BC, on Rome's terms: the Greeks free/);
    expect(player(s).dignitas - d0).toBe(LEGATI.freeDig);
    expect(s.player.popularity).toBe(50 + LEGATI.freePop);
    expect((foreignOf(s, 'macedon').you ?? 0) - r0).toBe(LEGATI.freeRegard);
    for (const win of [true, false]) {
      const t = senator('hannibal', -196, 1);
      t.world.wars = [];
      legatiMonthly(t);
      const pr = checkChance(t, 'oratory', LEGATI.fetDiff);
      expect(EVENTS.pax_isthmia.options[2].hint!(t, {})).toBe(`Oratory check ${Math.round(pr * 100)}%: Dignitas +${LEGATI.fetDig}, standing with the Silent Benches +${LEGATI.fetMod}; otherwise Stress +${LEGATI.fetFailStress}`);
      t.player.stress = 10;
      const dg = player(t).dignitas, md = t.player.standing.moderates;
      forceRoll(t, win, pr);
      pick(t, 'pax_isthmia', 2);
      expect(player(t).dignitas - dg).toBe(win ? LEGATI.fetDig : 0);
      expect(t.player.standing.moderates - md).toBe(win ? LEGATI.fetMod : 0);
      if (!win) expect(t.player.stress).toBeGreaterThan(10);
    }
    const m = senator('hannibal', -196, 1);
    m.world.wars = [];
    legatiMonthly(m);
    expect(EVENTS.pax_isthmia.options[1].hint!(m, {})).toBe(`standing with the Nobles +${LEGATI.marOpt}; Macedon's regard for you −${-LEGATI.marRegard}`);
    const o0 = m.player.standing.optimates;
    pick(m, 'pax_isthmia', 1);
    expect(m.player.standing.optimates - o0).toBe(LEGATI.marOpt);
    // once a game
    m.pending = []; m.log = [];
    legatiMonthly(m);
    expect(m.pending).toEqual([]);
    expect(lines(m)).toBe('');
  });

  it('188 BC: the treaty sworn at Apamea is told to everyone, once, and written into the record', () => {
    const at = (year: number, month: number, set: (t: GameState) => void = () => {}): GameState => {
      const t = senator('hannibal', year, month);
      t.world.wars = [];
      set(t);
      legatiMonthly(t);
      return t;
    };
    // not before the early summer of 188 BC, nor in another year
    for (const [y, m] of [[-188, 4], [-189, 6], [-187, 6]]) {
      const t = at(y, m);
      expect(paxOf(t, 'seleucids'), `${y}/${m}`).toBeUndefined();
      expect(lines(t)).not.toMatch(/Apamea/);
    }
    // a line for everyone, wherever he is, with the treaty's numbers; no scene (the Senate's day of 189 BC is vis_eumenes)
    const s = at(-188, 5, (t) => { player(t).senator = false; t.player.inRome = false; });
    expect(s.pending).toEqual([]);
    expect(paxOf(s, 'seleucids')).toMatchObject({ year: -188, month: 5, kind: 'granted', war: 'the war with Antiochus' });
    expect(lines(s)).toMatch(/PEACE: the proconsul Gnaeus Manlius has sworn the treaty with King Antiochus at Apamea.*friendship with the Roman people for all time.*no more than 10 decked ships.*12,000 talents of the best Attic silver over 12 years; and 20 hostages between 18 and 45 years old, changed every 3 years\./);
    expect(cardWar(s, 'seleucids')).toBe("At peace with Rome since 188 BC, on Rome's terms: 12,000 talents over 12 years, the land this side of the Taurus given up, every elephant and every warship but 10 handed over, and 20 hostages");
    // once
    s.log = []; s.month = 8;
    legatiMonthly(s);
    expect(lines(s)).toBe('');
    // no treaty told while a war of Rome's with the king burns in this game, nor later; none with his kingdom gone
    const war = at(-188, 5, (t) => { const w = frontier(t, 'King Antiochus\' army', 'asia', -190, 0); t.sflags.frOver_seleucids = w.id; });
    expect(atWarWithRome(war, 'seleucids')).toBe(true);
    expect(paxOf(war, 'seleucids')).toBeUndefined();
    expect(lines(war)).not.toMatch(/Apamea/);
    war.world.wars = []; delete war.sflags.frOver_seleucids; war.month = 7;
    legatiMonthly(war);
    expect(paxOf(war, 'seleucids')).toBeUndefined();
    const gone = at(-188, 5, (t) => { foreignOf(t, 'seleucids').gone = true; });
    expect(paxOf(gone, 'seleucids')).toBeUndefined();
    expect(lines(gone)).not.toMatch(/Apamea/);
  });
});
