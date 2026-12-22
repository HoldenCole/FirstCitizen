// Round 490: Caesar's road from every start. Every start meets the road within a lifetime: under the Republic a general
// goes in Caesar's place (Scipio, Scipio Aemilianus, Pompey) and Caesar himself in 48–47 BC; under the emperors
// Vespasian, Titus, Domitian, Decius, Valerian, Diocletian and Constantine. A senator in the man's favour is asked as
// before; a young man not yet in the Senate goes in a kinsman's train at stated odds (comes_contubernium). A leg lasts
// only while its man is alive and in power, and its stops wait on the game's chapters of the great wars.
import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ITINERA, ymIndex, type Iter, type YM } from '../src/data/itinera';
import { SCENARIO_BY_ID } from '../src/data/scenarios';
import { CALL, OUT, comesIn, comitatusMonthly, invitable, leaderOf, youngInvitable, youngOdds } from '../src/engine/comitatus';
import { COLLOQUIA, canGo } from '../src/engine/colloquia';
import { TEMPLE_DAYS, there } from '../src/engine/hierosolyma';
import { lifeSummary, noteJourney } from '../src/engine/iterVitae';
import { player } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';

/** Each new leg and the start whose lifetime meets it. */
const START: Record<string, string> = {
  it_scipio: 'hannibal', it_scipio2: 'hannibal', it_scipio3: 'hannibal', it_aemilianus: 'gracchi', it_pompeius: 'social',
  it_pompeius2: 'social', it_caesar: 'catiline', it_vespasianus: 'nero', it_titus: 'nero', it_domitianus: 'nero',
  it_domitianus2: 'nero', it_domitianus3: 'nero', it_decius: 'decius', it_valerianus: 'decius', it_diocletianus: 'diocletian',
  it_constantinus: 'constantine', it_constantinus2: 'constantine', it_constantinus3: 'constantine',
};
const NEW = Object.keys(START);
const REPUBLIC = NEW.filter((id) => leg(id).join[0] < -30);
function leg(id: string): Iter { return ITINERA.find((x) => x.id === id)!; }
const game = (sc: string, seed = 7) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc } as never);
const BROKEN = /undefined|NaN|null|Infinity|\[object/;

/** A man of the game for a history key: the one the start seated, or (for a man seated later in play) a stranger given it. */
function man(s: GameState, hist: string): Person {
  const p = Object.values(s.people).find((x) => x.hist === hist)
    ?? Object.values(s.people).find((x) => x.alive && !x.hist && x.gender === 'm' && x.id !== s.playerId && x.familyId !== s.playerFamilyId && x.id !== s.princepsId)!;
  p.hist = hist; p.alive = true; p.exiled = false;
  if (p.familyId === s.playerFamilyId) p.familyId = Object.values(s.families).find((f) => !f.isPlayer)!.id;
  return p;
}
const war = (s: GameState, hist: string): void => { s.sflags[`hw_${hist}`] = String(s.year - 1); s.world.wars = [{ id: `w_${hist}`, hist, name: hist } as never]; };
const won = (s: GameState, hist: string, ch: string, r = 'won'): void => { s.sflags[`hw_${hist}`] = String(s.year - 1); s.sflags[`hwc_${hist}_${ch}`] = r; };

/** A month of a leg in a game of its start: its man in power as history has him (the general alive and free, or Caesar on
 *  the throne), no war on the books but the one the leg needs, the head of the house free in Rome. */
function atLeg(id: string, ym: YM, opt: { age?: number; senator?: boolean; dignitas?: number; favour?: number } = {}): { s: GameState; ld: Person } {
  const l = leg(id);
  const s = game(START[id]);
  s.year = ym[0]; s.month = ym[1];
  s.world.wars = [];
  let ld: Person;
  if (l.lead) {
    ld = man(s, l.lead.hist[0]);
    if (id === 'it_caesar') { for (const p of Object.values(s.people)) if (p.hist === 'pompey' || p.hist === 'pompey_m') p.alive = false; s.sflags.dictator = ld.id; ld.offices.push({ office: 'princeps', year: -49 }); } // R536: his war made him master of Rome
    if (id === 'it_constantinus') { s.era = 'civil_war'; s.sflags.cwRebel = ld.id; s.sflags.cwSide = 'rebel'; }
    if (id === 'it_scipio' || id === 'it_scipio2' || id === 'it_scipio3') war(s, 'hannibal');
    if (id === 'it_aemilianus') war(s, 'numantia');
    if (id === 'it_titus') { s.era = 'principate'; s.princepsId = man(s, 'vespasian').id; won(s, 'jewish', 'jerusalem'); }
  } else {
    s.era = 'principate';
    ld = man(s, l.caesar[0]);
    s.princepsId = ld.id;
    if (id === 'it_decius') { war(s, 'goths'); s.sflags.hwc_goths_beroe = 'lost'; }
  }
  ld.opinion = opt.favour ?? 0;
  const pc = player(s);
  pc.birthYear = ym[0] - (opt.age ?? 20); pc.birthMonth = 0; pc.senator = opt.senator ?? false; pc.exiled = false; pc.alive = true;
  pc.currentOffice = undefined; pc.health = 90; pc.dignitas = opt.dignitas ?? 10; pc.offices = [];
  const p = s.player;
  p.command = undefined; p.post = undefined; p.staffPost = undefined; p.candidacy = undefined; p.trial = undefined; p.soldier = undefined;
  p.board = undefined; p.inRome = true; p.stress = 50; p.money = 50000;
  delete s.sflags.abroadMission;
  for (const k of [...l.powers, ...l.stops.map((x) => x.power ?? '')]) { const f = s.foreign?.[k]; if (f) { delete f.ruler; delete f.gone; } }
  s.pending = []; s.log = [];
  return { s, ld };
}
/** On the road of the leg, as setOut leaves him (engine/comitatus.ts), at a stop's month, with the world it needs. */
function onLeg(id: string, stopId: string): GameState {
  const l = leg(id);
  const st = l.stops.find((x) => x.id === stopId)!;
  const { s, ld } = atLeg(id, [st.year, st.month]);
  arrange(s, stopId, ld);
  s.sflags.cmIter = id; s.sflags.cmWho = s.playerId; s.sflags.cmCaesar = l.lead?.name ?? 'Caesar'; s.sflags.cmCaesarId = ld.id;
  s.flags.cmFrom = s.stats.monthsPlayed; s.flags.cmYoung = 1; s.player.inRome = false;
  return s;
}
/** The chapters each stop waits on, as the game would have fought them by then. */
function arrange(s: GameState, stopId: string, ld: Person): void {
  switch (stopId) {
    case 'comes_carthago': s.world.wars = []; won(s, 'hannibal', 'zama'); break;
    case 'comes_numantia': s.world.wars = []; won(s, 'numantia', 'fall'); break;
    case 'comes_pons': case 'comes_castra': s.era = 'principate'; s.princepsId = ld.id; break;
  }
}
const options = (s: GameState, id: string) => EVENTS[id].options.filter((o) => !o.hidden?.(s, {}));
const label = (s: GameState, id: string, i: number) => { const o = EVENTS[id].options[i]; return o.labelFn?.(s, {}) ?? o.label; };

it('every new leg comes within forty years of its start, in order, inside its general\'s or Caesar\'s years', () => {
  expect(NEW.every((id) => !!leg(id))).toBe(true);
  for (const id of NEW) {
    const l = leg(id);
    const from = SCENARIO_BY_ID[START[id]].year;
    expect(l.join[0] - from, id).toBeGreaterThanOrEqual(0);
    expect(l.join[0] - from, id).toBeLessThanOrEqual(40);
    expect(l.young, id).toBe(true);
    for (const st of l.stops) expect(EVENTS[st.id], st.id).toBeDefined();
    expect(CALL[id], id).toBeDefined();
  }
  // the dates the brief asks for
  const stop = (id: string) => ITINERA.flatMap((l) => l.stops).find((x) => x.id === id)!;
  const when = (id: string) => [stop(id).year, stop(id).month];
  expect(when('comes_stagnum')).toEqual([-209, 3]);
  expect(when('comes_syphax')).toEqual([-206, 6]);
  expect(when('comes_carthago')).toEqual([-202, 10]);
  expect(when('comes_numantia')).toEqual([-133, 9]); // the game takes Numantia by October at the latest
  expect(when('comes_tiara')).toEqual([-66, 9]);
  expect(when('comes_stragulum')).toEqual([-48, 10]);
  expect(when('comes_zela')).toEqual([-47, 7]);
  expect(when('comes_serapis')).toEqual([70, 3]);
  expect(when('comes_apis')).toEqual([71, 3]);
  expect(when('comes_census')).toEqual([83, 3]);
  expect(when('comes_fuscus')).toEqual([86, 5]);
  expect(when('comes_lorica')).toEqual([92, 7]);
  expect(when('comes_priscus')).toEqual([250, 11]);
  expect(when('comes_sapor')).toEqual([260, 5]);
  expect(when('comes_ravenna')).toEqual([304, 0]);
  expect(when('comes_circus')).toEqual([304, 10]);
  expect(when('comes_pons')).toEqual([312, 10]);
  expect(when('comes_cibalae')).toEqual([316, 9]);
  expect(when('comes_hadrianopolis')).toEqual([324, 6]);
});

it('at each leg\'s start a young man of the house is offered a place in the train, at stated odds; a senator in favour is asked as a friend', () => {
  for (const id of NEW) {
    const l = leg(id);
    const { s } = atLeg(id, l.join);
    expect(leaderOf(s, l), id).toBeDefined();
    expect(youngInvitable(s, l), id).toBe(true);
    expect(invitable(s, l), id).toBe(false); // not yet in the Senate
    let got: string | undefined;
    for (let i = 0; i < 4 && !got; i++) {
      comitatusMonthly(s);
      const e = s.pending.find((x) => x.eventId === 'comes_contubernium');
      if (e?.ctx.it === id) got = id;
      else if (e) { s.pending = []; } // an earlier leg of the same man asked first: it is asked once
    }
    expect(got, id).toBe(id);
    const ev = EVENTS.comes_contubernium;
    const c = { it: id };
    expect(ev.valid!(s, c), id).toBe(true);
    const text = ev.text(s, c);
    expect(text, id).not.toMatch(BROKEN);
    expect(text, id).toMatch(/kinsman/);
    for (const o of ev.options) expect(o.hint!(s, c), `${id} ${o.label}`).toMatch(/\d/);
    expect(ev.options[0].hint!(s, c)).toMatch(/\d+% he takes you/);
    // a senator of 40 whom the man regards is asked as one of his friends
    const sen = atLeg(id, l.join, { age: 40, senator: true, favour: 50, dignitas: 50 }).s;
    expect(invitable(sen, l), `${id} senior`).toBe(true);
    expect(youngInvitable(sen, l), `${id} senior`).toBe(false);
  }
});

it('the odds the general takes a young man rise with his house\'s standing, the general\'s regard and his own horses', () => {
  const l = leg('it_scipio');
  const base = atLeg('it_scipio', l.join).s;
  expect(youngOdds(base, l)).toBeCloseTo(0.45);
  expect(youngOdds(base, l, true)).toBeCloseTo(0.65);
  expect(youngOdds(atLeg('it_scipio', l.join, { dignitas: 40 }).s, l)).toBeCloseTo(0.6);
  expect(youngOdds(atLeg('it_scipio', l.join, { dignitas: 40, favour: 30 }).s, l, true)).toBeCloseTo(0.95);
  // too young, too old, or already in the Senate: no letter
  expect(youngInvitable(atLeg('it_scipio', l.join, { age: 14 }).s, l)).toBe(false);
  expect(youngInvitable(atLeg('it_scipio', l.join, { age: 34 }).s, l)).toBe(false);
  expect(youngInvitable(atLeg('it_scipio', l.join, { senator: true }).s, l)).toBe(false);
});

it('every stop of the new legs resolves: three choices, numbers in every hint and result, nothing broken', () => {
  for (const id of NEW) {
    for (const st of leg(id).stops) {
      if (st.met) continue;
      const s0 = onLeg(id, st.id);
      const ev = EVENTS[st.id];
      expect(ev.valid!(s0, {}), st.id).toBe(true);
      const title = ev.title(s0, {});
      const text = ev.text(s0, {});
      expect(`${title} ${text}`, st.id).not.toMatch(BROKEN);
      expect(text.length, st.id).toBeGreaterThan(200);
      expect(options(s0, st.id).length, st.id).toBe(3);
      for (let i = 0; i < ev.options.length; i++) {
        const o = ev.options[i];
        expect(label(s0, st.id, i), st.id).not.toMatch(BROKEN);
        const hint = o.hint!(s0, {});
        expect(hint, `${st.id} ${o.label}`).toMatch(/\d/);
        expect(hint, `${st.id} ${o.label}`).not.toMatch(BROKEN);
        expect(o.blocked?.(s0, {}) ?? null, `${st.id} ${o.label}`).toBeNull();
        for (let seed = 1; seed <= 6; seed++) {
          const s = JSON.parse(JSON.stringify(s0)) as GameState;
          s.rng = seed * 7919;
          const r = o.effect(s, {});
          expect(r, `${st.id} ${o.label}`).toMatch(/\d/);
          expect(r, `${st.id} ${o.label}`).not.toMatch(BROKEN);
        }
      }
    }
  }
});

it('the legs of the Republic speak the Republic\'s words: no emperor, no Augustus, no guard, no Caesar before his day', () => {
  const imperial = /\bemperors?\b|\bempress\b|\bAugust(us|a)\b|\bPraetorian|\bprinceps\b|\bimperial\b/i;
  for (const id of REPUBLIC) {
    const l = leg(id);
    const said: string[] = [];
    const ask = atLeg(id, l.join).s;
    said.push(CALL[id](ask), OUT[id] ?? '', EVENTS.comes_contubernium.title(ask, { it: id }), EVENTS.comes_contubernium.text(ask, { it: id }));
    const sen = atLeg(id, l.join, { age: 40, senator: true, favour: 50, dignitas: 50 }).s;
    said.push(EVENTS.comes_invitatio.title(sen, { it: id }), EVENTS.comes_invitatio.text(sen, { it: id }));
    for (let i = 0; i < EVENTS.comes_invitatio.options.length; i++) {
      const o = EVENTS.comes_invitatio.options[i];
      said.push(o.labelFn?.(sen, { it: id }) ?? o.label, o.hint!(sen, { it: id }));
    }
    for (const st of l.stops) {
      if (st.met) continue;
      const s0 = onLeg(id, st.id);
      const ev = EVENTS[st.id];
      said.push(ev.title(s0, {}), ev.text(s0, {}));
      for (let i = 0; i < ev.options.length; i++) {
        const o = ev.options[i];
        said.push(label(s0, st.id, i), o.hint!(s0, {}));
        for (let seed = 1; seed <= 3; seed++) { const s = JSON.parse(JSON.stringify(s0)) as GameState; s.rng = seed * 104729; said.push(o.effect(s, {})); }
      }
    }
    for (const t of said) {
      expect(t, id).not.toMatch(imperial);
      if (l.join[0] < -49) expect(t, id).not.toMatch(/\bCaesar\b/);
      expect(t, id).not.toMatch(/\bJuly\b|\bAugust\b/);
    }
  }
  // dates the year knew: the companions of 63 BC come home in Quintilis, not July
  const p2 = atLeg('it_pompeius2', [-63, 0], { age: 40, senator: true, favour: 50, dignitas: 50 }).s;
  expect(EVENTS.comes_invitatio.text(p2, { it: 'it_pompeius2' })).toMatch(/Quintilis 62 BC/);
});

it('no road for a dead or fallen general, and none for a general whose war the player fought in his place', () => {
  // Scipio dead
  const a = atLeg('it_scipio', leg('it_scipio').join);
  a.ld.alive = false;
  expect(leaderOf(a.s, leg('it_scipio'))).toBeUndefined();
  comitatusMonthly(a.s);
  expect(a.s.pending.some((e) => e.eventId === 'comes_contubernium' || e.eventId === 'comes_invitatio')).toBe(false);
  // the war with Hannibal lost: no command for Scipio; Zama fought by the player: Africa is not Scipio's
  const lost = atLeg('it_scipio3', leg('it_scipio3').join).s;
  lost.world.wars = []; won(lost, 'hannibal', 'zama', 'lost');
  expect(leaderOf(lost, leg('it_scipio3'))).toBeUndefined();
  const mine = atLeg('it_scipio3', leg('it_scipio3').join).s;
  mine.sflags.hwy_hannibal_zama = '1';
  expect(leaderOf(mine, leg('it_scipio3'))).toBeUndefined();
  // Numantia not taken, the Lycus lost: Scipio Aemilianus and Pompey have no road
  const nu = atLeg('it_aemilianus', leg('it_aemilianus').join).s;
  nu.world.wars = []; won(nu, 'numantia', 'fall', 'lost');
  expect(leaderOf(nu, leg('it_aemilianus'))).toBeUndefined();
  const ly = atLeg('it_pompeius', leg('it_pompeius').join).s;
  ly.world.wars = []; won(ly, 'lucullus', 'lycus', 'lost');
  expect(leaderOf(ly, leg('it_pompeius'))).toBeUndefined();
  // Caesar while Pompey lives, or not in power
  const cz = atLeg('it_caesar', leg('it_caesar').join).s;
  man(cz, 'pompey_m').alive = true;
  expect(leaderOf(cz, leg('it_caesar'))).toBeUndefined();
  const cz2 = atLeg('it_caesar', leg('it_caesar').join).s;
  delete cz2.sflags.dictator;
  expect(leaderOf(cz2, leg('it_caesar'))).toBeUndefined();
  // Titus while his father does not reign, or Jerusalem untaken
  const ti = atLeg('it_titus', leg('it_titus').join).s;
  expect(leaderOf(ti, leg('it_titus'))).toBeDefined();
  ti.sflags.hwc_jewish_jerusalem = 'lost';
  expect(leaderOf(ti, leg('it_titus'))).toBeUndefined();
  const ti2 = atLeg('it_titus', leg('it_titus').join).s;
  s0Kill(ti2, 'vespasian');
  expect(leaderOf(ti2, leg('it_titus'))).toBeUndefined();
  // Constantine with a man who took Maxentius' side
  const co = atLeg('it_constantinus', leg('it_constantinus').join).s;
  co.sflags.cwSide = 'loyalist';
  expect(leaderOf(co, leg('it_constantinus'))).toBeUndefined();
  // another man on the throne: no imperial leg
  const de = atLeg('it_decius', leg('it_decius').join).s;
  de.people[de.princepsId!].hist = 'gallus';
  expect(leaderOf(de, leg('it_decius'))).toBeUndefined();
  // a man on the road when his general dies comes home with the news
  const r = onLeg('it_aemilianus', 'comes_disciplina');
  r.flags.comes_disciplina = r.year;
  s0Kill(r, 'aemilianus');
  comitatusMonthly(r);
  expect(r.sflags.cmIter).toBeUndefined();
  expect(r.log.some((e) => /Scipio/.test(e.text))).toBe(true);
  // Valerian taken: the stop that tells it is the last
  const v = onLeg('it_valerianus', 'comes_sapor');
  expect(EVENTS.comes_sapor.valid!(v, {})).toBe(true);
  s0Kill(v, 'valerian');
  expect(leaderOf(v, leg('it_valerianus'))).toBeUndefined();
  // Licinius dead: no war with him
  const li = onLeg('it_constantinus2', 'comes_cibalae');
  s0Kill(li, 'licinius');
  expect(EVENTS.comes_cibalae.valid!(li, {})).toBe(false);
});
function s0Kill(s: GameState, hist: string): void { for (const p of Object.values(s.people)) if (p.hist === hist) p.alive = false; }

it('the stops wait on history: no Sophonisba after Zama, no Numantia\'s end before its fall, no Oescus unless Beroe was lost', () => {
  const so = onLeg('it_scipio3', 'comes_sophonisba');
  expect(EVENTS.comes_sophonisba.valid!(so, {})).toBe(true);
  so.world.wars = []; won(so, 'hannibal', 'zama');
  expect(EVENTS.comes_sophonisba.valid!(so, {})).toBe(false);
  const nu = onLeg('it_aemilianus', 'comes_numantia');
  expect(EVENTS.comes_numantia.valid!(nu, {})).toBe(true);
  delete nu.sflags.hwc_numantia_fall; war(nu, 'numantia');
  expect(EVENTS.comes_numantia.valid!(nu, {})).toBe(false);
  nu.sflags.hwc_numantia_fall = 'won'; nu.world.wars = []; nu.sflags.hwy_numantia_fall = '1';
  expect(EVENTS.comes_numantia.valid!(nu, {})).toBe(false); // the player took it, not Scipio
  const oe = onLeg('it_decius', 'comes_oescus');
  expect(EVENTS.comes_oescus.valid!(oe, {})).toBe(true);
  oe.sflags.hwc_goths_beroe = 'won';
  expect(EVENTS.comes_oescus.valid!(oe, {})).toBe(false);
  // Tiberius Gracchus' death reaches Numantia only if the game has killed him that year
  const tg = onLeg('it_aemilianus', 'comes_numantia');
  expect(EVENTS.comes_numantia.text(tg, {})).not.toMatch(/Gracchus/);
  const t = man(tg, 'tiberius'); t.alive = false; t.deathYear = -133;
  expect(EVENTS.comes_numantia.text(tg, {})).toMatch(/So perish whoever else/);
});

it('a young man on a leg is at the days other modules tell on it: the envoys at Alexandria, the curtain at Jerusalem, Jugurtha\'s fire', () => {
  const al = onLeg('it_vespasianus', 'comes_serapis');
  al.year = 70; al.month = 1;
  const colq = COLLOQUIA.find((c) => c.id === 'colq_alexandria')!;
  expect(canGo(al, colq)).toBe(true);
  delete al.sflags.cmIter;
  expect(canGo(al, colq)).toBe(false);
  const je = onLeg('it_pompeius2', 'comes_petra');
  expect(there(je, TEMPLE_DAYS.find((d) => d.id === 'hier_pompeius')!)).toBe(true);
  const nu = onLeg('it_aemilianus', 'comes_marius');
  expect(comesIn(nu, 'hispania_citerior')).toBe(true);
  // the life line: a general's company under the Republic, Caesar's under the emperors
  const life = onLeg('it_scipio', 'comes_stagnum');
  life.player.journeys = [];
  noteJourney(life, 'hispania_citerior', 'comes', 'rode out to join Scipio, in a kinsman\'s train');
  expect(lifeSummary(life)).toMatch(/in a general's company in/);
  expect(lifeSummary(life)).not.toMatch(/with Caesar in/);
  const later = onLeg('it_decius', 'comes_oescus');
  later.player.journeys = [];
  noteJourney(later, 'moesia', 'comes', 'rode out to join Caesar, in a kinsman\'s train');
  expect(lifeSummary(later)).toMatch(/with Caesar in/);
});

it('a stop scene that names a court is met only while that people stands, and each scene\'s money choice is barred without the money', () => {
  const rex = onLeg('it_scipio', 'comes_rex');
  rex.player.money = 10;
  const boy = EVENTS.comes_rex.options.find((o) => o.blocked)!;
  expect(boy.blocked!(rex, {})).toMatch(/\d/);
  const ze = onLeg('it_titus', 'comes_zeugma');
  expect(EVENTS.comes_zeugma.valid!(ze, {})).toBe(true);
  ze.foreign!.parthia = { ...(ze.foreign!.parthia ?? {}), gone: true } as never;
  expect(EVENTS.comes_zeugma.valid!(ze, {})).toBe(false);
  // the starts' legs come in time order with their stops inside the companion's months (tests/r460.test.ts checks all legs)
  for (const id of NEW) {
    const l = leg(id);
    for (const st of l.stops) expect(ymIndex(st.year, st.month) < ymIndex(...l.home), st.id).toBe(true);
  }
});
