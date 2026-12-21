// Round 460: Caesar's road. When the reigning Caesar leaves Rome on a dated journey, a man in his favour is asked to go
// with him; he goes (away from Rome, Caesar's opinion up, the road's dangers), stays, or sends a grown son; on the road
// the stops come in order, each once, while he is with Caesar; the people met go into the house's record; he comes home
// at the leg's end; and caesarAway says where Caesar is.
import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ITINERA, caesarAway, caesarWhere, iterAt, ymIndex, type Iter, type YM } from '../src/data/itinera';
import { COMES, caesarAbroad, comesIn, comitatusMonthly, grownSon, invitable, onCaesarsRoad, stopHolds } from '../src/engine/comitatus';
import { exterus } from '../src/engine/exteri';
import { POWER_DEFS } from '../src/data/powers';
import { PROVINCES } from '../src/data/world';
import { placeAt } from '../src/engine/iterVitae';
import { player } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';

const game = (sc: string, seed = 3) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc } as never);
const leg = (id: string): Iter => ITINERA.find((x) => x.id === id)!;
/** The legs of Rounds 460–479, whose Caesar asks a senator from Rome. Round 490's (a general in Caesar's place, a young
 *  man's way in, wars and claimants of their own) are set up and tested in tests/r490.test.ts; the invariants below
 *  still hold for every leg. */
const LEGS = ITINERA.filter((l) => !l.lead && !l.young);
const before = (a: YM, b: YM) => ymIndex(...a) < ymIndex(...b);

/** A month of a leg: a senator of 40 free in Rome, the reigning Caesar given the leg's history key and the opinion
 *  asked for, no war on the books, the courts on the road standing with their dated rulers. */
function at(id: string, ym: YM, opt: { favour?: number; senator?: boolean; age?: number; hist?: string } = {}): GameState {
  const l = leg(id);
  const s = game('nero');
  s.year = ym[0]; s.month = ym[1]; s.era = 'principate';
  s.world.wars = [];
  const pr = s.people[s.princepsId!];
  pr.hist = opt.hist ?? l.caesar[0]; pr.alive = true; pr.opinion = opt.favour ?? 50;
  const pc = player(s);
  pc.birthYear = ym[0] - (opt.age ?? 40); pc.birthMonth = 0; pc.senator = opt.senator ?? true; pc.exiled = false; pc.alive = true;
  pc.currentOffice = undefined; pc.health = 90; pc.dignitas = 50;
  const p = s.player;
  p.command = undefined; p.post = undefined; p.staffPost = undefined; p.candidacy = undefined; p.trial = undefined; p.soldier = undefined;
  p.board = undefined; p.inRome = true; p.stress = 50; p.money = 50000;
  delete s.sflags.abroadMission;
  for (const k of [...l.powers, ...l.stops.map((x) => x.power ?? '')]) {
    const f = s.foreign?.[k];
    if (f) { delete f.ruler; delete f.gone; }
  }
  s.pending = [];
  s.log = [];
  return s;
}
/** One month on: the calendar, and the companions' monthly step. */
function step(s: GameState): void {
  s.month += 1;
  if (s.month > 11) { s.month = 0; s.year += 1; if (s.year === 0) s.year = 1; }
  s.stats.monthsPlayed += 1;
  comitatusMonthly(s);
}
const option = (id: string, i: number) => EVENTS[id].options[i];
/** The stop scenes need Commodus on the throne in 180 and Caracalla alive in 209. */
function ready(s: GameState, stopId: string): void {
  if (stopId === 'comes_commodus') s.people[s.princepsId!].hist = 'commodus';
  if (stopId === 'comes_gladius' && !Object.values(s.people).some((p) => p.alive && p.hist === 'caracalla')) {
    const npc = Object.values(s.people).find((p) => p.alive && !p.hist && p.id !== s.playerId && p.id !== s.princepsId)!;
    npc.hist = 'caracalla';
  }
}
/** A grown son of the house, at home. */
function son(s: GameState, ageY = 20): Person {
  const pc = player(s);
  const npc = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.id !== s.princepsId && !p.hist && p.gender === 'm')!;
  npc.familyId = s.playerFamilyId; npc.birthYear = s.year - ageY; npc.birthMonth = 0; npc.exiled = false; npc.currentOffice = undefined;
  if (!pc.childrenIds.includes(npc.id)) pc.childrenIds.push(npc.id);
  return npc;
}

it('the journeys keep their dates, their Caesars and their stops in order', () => {
  expect(ITINERA.length).toBeGreaterThanOrEqual(11);
  for (const l of ITINERA) {
    expect(before(l.from, l.to), l.id).toBe(true);
    expect(!before(l.join, l.from) && before(l.join, l.home) && !before(l.to, l.home), l.id).toBe(true);
    expect(l.route[0][0] === l.from[0] && l.route[0][1] === l.from[1], l.id).toBe(true);
    for (const [, , at, prov] of l.route) expect(PROVINCES[prov], `${l.id} ${at}`).toBeDefined();
    for (const st of l.stops) if (st.map) expect(placeAt(st.map, st.year), st.id).toBeDefined();
    let last = -Infinity;
    for (const st of l.stops) {
      const t = ymIndex(st.year, st.month);
      expect(t >= last, `${l.id} ${st.id} in order`).toBe(true);
      last = t;
      expect(EVENTS[st.id], st.id).toBeDefined();
      if (st.power) expect(POWER_DEFS[st.power], st.id).toBeDefined();
      if (st.met) continue;
      expect(st.id.startsWith('comes_'), st.id).toBe(true);
      expect(l.provinces, st.id).toContain(st.province);
      expect(t >= ymIndex(...l.join) && t < ymIndex(...l.home), `${st.id} inside the companion's months`).toBe(true);
    }
  }
  // the dates and the Caesars of the brief
  const on = (y: number, m: number, h: string) => iterAt(y, m, h)?.id;
  expect(on(-20, 4, 'octavian')).toBe('it_augustus');
  expect(on(66, 11, 'nero_f')).toBe('it_nero');
  expect(on(114, 0, 'trajan_f')).toBe('it_traianus');
  expect(on(116, 6, 'trajan_f')).toBe('it_traianus2');
  expect(on(117, 6, 'trajan_f')).toBe('it_traianus2');
  expect(on(122, 0, 'hadrian')).toBe('it_hadrianus');
  expect(on(130, 9, 'hadrian')).toBe('it_hadrianus2');
  expect(on(172, 0, 'marcus')).toBe('it_marcus');
  expect(on(179, 0, 'marcus')).toBe('it_marcus2');
  expect(on(180, 4, 'commodus')).toBe('it_marcus2');
  expect(on(198, 0, 'severus')).toBe('it_severus');
  expect(on(209, 0, 'severus')).toBe('it_severus2');
  expect(on(211, 3, 'caracalla')).toBe('it_severus2');
  expect(on(272, 3, 'aurelian')).toBe('it_aurelianus');
  // not on the road: between journeys, another Caesar, no Caesar
  expect(on(119, 0, 'hadrian')).toBeUndefined();
  expect(on(114, 0, 'hadrian')).toBeUndefined();
  expect(on(150, 0, 'antoninus')).toBeUndefined();
  expect(iterAt(-20, 4, undefined)).toBeUndefined();
  // the same Caesar is never on two legs at once
  for (const l of ITINERA) for (const k of ITINERA) {
    if (l === k || !l.caesar.some((h) => k.caesar.includes(h))) continue;
    expect(before(l.from, k.to) && before(k.from, l.to), `${l.id} / ${k.id}`).toBe(false);
  }
});

it('caesarAway reads where Caesar is, and the game\'s wrapper reads the reigning Caesar', () => {
  expect(caesarAway(114, 0, 'trajan_f')).toBe('at Antioch');
  expect(caesarAway(171, 4, 'marcus')).toBe('on the Danube at Carnuntum');
  expect(caesarAway(-21, 10, 'octavian')).toBe('on Samos');
  expect(caesarAway(-20, 7, 'octavian')).toBe('in Syria');
  expect(caesarAway(116, 5, 'trajan_f')).toBe('at Ctesiphon');
  expect(caesarAway(130, 9, 'hadrian')).toBe('on the Nile');
  expect(caesarAway(209, 8, 'severus')).toBe('beyond the wall, in Caledonia');
  expect(caesarAway(272, 6, 'aurelian')).toBe('before Palmyra');
  expect(caesarWhere(114, 0, 'trajan_f')).toEqual({ at: 'at Antioch', province: 'syria' });
  expect(caesarWhere(122, 5, 'hadrian')).toEqual({ at: 'in Britain', province: 'britannia' });
  expect(caesarAway(100, 0, 'trajan_f')).toBeUndefined();
  expect(caesarAway(114, 0, 'hadrian')).toBeUndefined();
  const s = at('it_traianus', [114, 0]);
  expect(caesarAbroad(s)).toBe('at Antioch');
  s.princepsId = s.playerId;
  expect(caesarAbroad(s)).toBeUndefined();
  const r = at('it_traianus', [114, 0]);
  r.era = 'republic';
  expect(caesarAbroad(r)).toBeUndefined();
});

it('a senator in Caesar\'s favour is asked once a leg, with Caesar\'s departure told to everyone', () => {
  for (const l of LEGS) {
    const s = at(l.id, l.join);
    expect(invitable(s, l), l.id).toBe(true);
    comitatusMonthly(s);
    expect(s.pending.map((e) => e.eventId), l.id).toContain('comes_invitatio');
    expect(s.pending.find((e) => e.eventId === 'comes_invitatio')!.ctx.it).toBe(l.id);
    const ev = EVENTS.comes_invitatio;
    const c = { it: l.id };
    expect(ev.valid!(s, c), l.id).toBe(true);
    const text = ev.text(s, c);
    expect(text, l.id).not.toMatch(/undefined|NaN|asks you to go with him\./);
    expect(text, l.id).toMatch(/pays them nothing/);
    if (l.id !== 'it_traianus2') expect(s.log.some((e) => /has left Rome/.test(e.text)), l.id).toBe(true);
    s.pending = [];
    comitatusMonthly(s);
    expect(s.pending.length, l.id).toBe(0);
  }
  // the year is read: the king who reigns, the queen who holds the East
  expect(EVENTS.comes_invitatio.text(at('it_traianus', [113, 9]), { it: 'it_traianus' })).toMatch(/Osroes/);
  expect(EVENTS.comes_invitatio.text(at('it_augustus', [-21, 8]), { it: 'it_augustus' })).toMatch(/Phraates/);
  expect(EVENTS.comes_invitatio.text(at('it_aurelianus', [271, 11]), { it: 'it_aurelianus' })).toMatch(/Zenobia/);
  expect(EVENTS.comes_invitatio.text(at('it_severus', [197, 7]), { it: 'it_severus' })).toMatch(/Vologaeses/);
});

it('no invitation under the Republic, for Caesar himself, an exile, a man out of favour, a young man, or one busy elsewhere', () => {
  const l = leg('it_traianus');
  const none = (s: GameState, why: string) => {
    comitatusMonthly(s);
    expect(s.pending.some((e) => e.eventId === 'comes_invitatio'), why).toBe(false);
  };
  const rep = at(l.id, l.join); rep.era = 'republic'; none(rep, 'republic');
  const self = at(l.id, l.join); self.princepsId = self.playerId; none(self, 'player is Caesar');
  const ex = at(l.id, l.join); player(ex).exiled = true; none(ex, 'exile');
  none(at(l.id, l.join, { favour: 0 }), 'out of favour');
  none(at(l.id, l.join, { age: 22 }), 'too young');
  none(at(l.id, l.join, { senator: false }), 'no senator');
  const cand = at(l.id, l.join); cand.player.candidacy = { office: 'praetor' } as never; none(cand, 'a candidate');
  const off = at(l.id, l.join); player(off).currentOffice = 'praetor'; none(off, 'holds office in Rome');
  const env = at(l.id, l.join); env.sflags.abroadMission = 'x'; none(env, 'on an embassy');
  const early = at(l.id, [113, 8]); none(early, 'before Caesar leaves');
  // a governor off the road is not asked; one in a province the road passes through is, and stays on his post
  const brit = at(l.id, l.join);
  brit.player.command = { province: 'britannia', legions: 2, loyalty: 50, untilYear: 116, extorted: 0 } as never;
  none(brit, 'a post off the road');
  const syr = at(l.id, l.join);
  syr.player.command = { province: 'syria', legions: 4, loyalty: 50, untilYear: 116, extorted: 0 } as never;
  syr.player.inRome = false;
  // asked only when Caesar's road comes near his province: Satala (April 114) is two months off in February
  comitatusMonthly(syr);
  expect(syr.pending.some((e) => e.eventId === 'comes_invitatio')).toBe(false);
  syr.year = 114; syr.month = 1;
  comitatusMonthly(syr);
  expect(syr.pending.some((e) => e.eventId === 'comes_invitatio')).toBe(true);
  expect(EVENTS.comes_invitatio.text(syr, { it: l.id })).toMatch(/runs through Syria/);
  const r = option('comes_invitatio', 0).effect(syr, { it: l.id });
  expect(r).not.toMatch(/denarii/);
  expect(syr.player.command).toBeDefined();
  expect(syr.flags.cmPost).toBe(1);
  syr.pending = [];
  // the stop at Athens (Achaea) is not his; Satala and Edessa (Syria) are
  const got: string[] = [];
  while (ymIndex(syr.year, syr.month) < ymIndex(...l.home)) {
    step(syr);
    got.push(...syr.pending.map((e) => e.eventId).filter((x) => x.startsWith('comes_')));
    syr.pending = [];
  }
  expect(got).toEqual(['comes_satala', 'comes_edessa']);
  // once Caesar has passed through Syria he goes back to his duties, still on his post
  expect(syr.sflags.cmIter).toBeUndefined();
  expect(syr.player.command).toBeDefined();
  expect(syr.player.inRome).toBe(false);
  expect(syr.log.some((e) => /has gone on his way; you go back to your duties/.test(e.text))).toBe(true);
});

it('going: away from Rome, Caesar\'s opinion up, the cost of the train; staying costs a little favour', () => {
  const l = leg('it_traianus');
  const s = at(l.id, l.join);
  const pr = s.people[s.princepsId!];
  const money = s.player.money;
  const r = option('comes_invitatio', 0).effect(s, { it: l.id });
  expect(s.player.inRome).toBe(false);
  expect(s.player.money).toBe(money - COMES.train);
  expect(pr.opinion).toBe(50 + COMES.goOp);
  expect(r).toMatch(/−1,000 denarii/);
  expect(r).toMatch(/opinion of you \+6/);
  expect(onCaesarsRoad(s)).toBe(true);
  expect(comesIn(s, 'syria')).toBe(true);
  expect(comesIn(s, 'britannia')).toBe(false);
  const hint = option('comes_invitatio', 0).hint!(s, { it: l.id });
  expect(hint).toMatch(/20 months/);
  expect(hint).toMatch(/10% a storm/);
  const t = at(l.id, l.join);
  const r2 = option('comes_invitatio', 1).effect(t, { it: l.id });
  expect(t.people[t.princepsId!].opinion).toBe(50 + COMES.stayOp);
  expect(r2).toMatch(/−3/);
  expect(t.player.inRome).toBe(true);
  expect(onCaesarsRoad(t)).toBe(false);
});

it('a grown son can go in his father\'s place, and comes home with a name', () => {
  const l = leg('it_marcus');
  const s = at(l.id, l.join);
  const o = option('comes_invitatio', 2);
  expect(o.hidden!(s, { it: l.id })).toBe(true);
  expect(o.blocked!(s, { it: l.id })).toBeTruthy();
  const young = son(s, 15);
  expect(grownSon(s)).toBeUndefined();
  young.birthYear = s.year - 20;
  const boy = grownSon(s)!;
  expect(boy.id).toBe(young.id);
  expect(o.hidden!(s, { it: l.id })).toBe(false);
  expect(o.blocked!(s, { it: l.id })).toBeNull();
  expect(o.labelFn!(s, { it: l.id })).toMatch(/Send your son/);
  const pr = s.people[s.princepsId!];
  const r = o.effect(s, { it: l.id });
  expect(pr.opinion).toBe(50 + COMES.sonOp);
  expect(r).toMatch(/\+3/);
  expect(s.player.inRome).toBe(true);
  expect(s.sflags.cmSon).toBe(boy.id);
  const dig = boy.dignitas;
  while (ymIndex(s.year, s.month) < ymIndex(...l.home)) step(s);
  expect(s.sflags.cmSon).toBeUndefined();
  expect(boy.dignitas).toBe(dig + COMES.sonDig);
  expect(s.log.some((e) => /is home from Marcus' war on the Danube/.test(e.text) && /dignitas \+5/.test(e.text))).toBe(true);
  expect(s.player.houseHistory.some((h) => /went with Caesar/.test(h))).toBe(true);
  // the father was never away
  expect(s.player.inRome).toBe(true);
});

it('on the road the stops come in order, each in its month and once, and he comes home at the end', () => {
  for (const l of LEGS) {
    const s = at(l.id, l.join);
    option('comes_invitatio', 0).effect(s, { it: l.id });
    expect(s.player.inRome, l.id).toBe(false);
    const want = l.stops.filter((x) => !x.met);
    for (const x of want) ready(s, x.id);
    const got: string[] = [];
    const dig = player(s).dignitas;
    let guard = 0;
    while (s.sflags.cmIter && guard++ < 60) {
      step(s);
      for (const e of s.pending) {
        if (!e.eventId.startsWith('comes_')) continue;
        const st = want.find((x) => x.id === e.eventId)!;
        expect(st.year === s.year && st.month === s.month, `${e.eventId} in its month`).toBe(true);
        expect(stopHolds(s, st), e.eventId).toBe(true);
        expect(EVENTS[e.eventId].valid!(s, {}), e.eventId).toBe(true);
        got.push(e.eventId);
      }
      s.pending = [];
      // once: the same month again queues nothing
      comitatusMonthly(s);
      expect(s.pending.filter((e) => e.eventId.startsWith('comes_')).length, l.id).toBe(0);
      s.pending = [];
      if (s.sflags.cmIter) expect(s.player.inRome, `${l.id} away`).toBe(false);
    }
    expect(got, l.id).toEqual(want.map((x) => x.id));
    expect(ymIndex(s.year, s.month), l.id).toBe(ymIndex(...l.home));
    expect(s.player.inRome, l.id).toBe(true);
    expect(player(s).dignitas, l.id).toBe(dig + COMES.homeDig);
    expect(s.log.some((e) => e.text.includes(`You are home from ${l.title}`)), l.id).toBe(true);
    expect(s.player.houseHistory.some((h) => h.includes(`companions on ${l.title}`)), l.id).toBe(true);
    expect(onCaesarsRoad(s), l.id).toBe(false);
    // the life map: where he joined Caesar, and the courts and frontiers on the road
    const js = s.player.journeys ?? [];
    expect(js.some((j) => j.what === 'comes' && j.place === caesarWhere(...l.join, l.caesar[0])!.province && /one of his companions/.test(j.note ?? '')), l.id).toBe(true);
    for (const st of want) if (st.power) expect(js.some((j) => j.what === 'comes' && j.place === (st.map ?? st.province)), `${st.id} on the map`).toBe(true); // one mark a place a year (noteJourney)
  }
});

it('a reload\'s repair does not bring him home early; Caesar\'s death or a new post ends the road', () => {
  const l = leg('it_hadrianus');
  const s = at(l.id, l.join);
  option('comes_invitatio', 0).effect(s, { it: l.id });
  s.player.inRome = true; // game.ts migrate repairs inRome for men it does not know are away
  step(s);
  expect(s.player.inRome).toBe(false);
  s.people[s.princepsId!].alive = false;
  step(s);
  expect(s.player.inRome).toBe(true);
  expect(s.sflags.cmIter).toBeUndefined();
  expect(s.log.some((e) => /is dead, and his companions scatter/.test(e.text))).toBe(true);
  const t = at(l.id, l.join);
  option('comes_invitatio', 0).effect(t, { it: l.id });
  t.player.command = { province: 'hispania_citerior', legions: 2, loyalty: 50, untilYear: 124, extorted: 0 } as never;
  step(t);
  expect(t.sflags.cmIter).toBeUndefined();
  expect(t.log.some((e) => /take up your new post/.test(e.text))).toBe(true);
});

it('the people met on the road go into the house\'s record', () => {
  const run = (legId: string, stopId: string, i: number) => {
    const l = leg(legId);
    const st = l.stops.find((x) => x.id === stopId)!;
    const s = at(legId, [st.year, st.month]);
    ready(s, stopId);
    s.sflags.cmIter = legId; s.sflags.cmWho = s.playerId;
    expect(EVENTS[stopId].valid!(s, {}), stopId).toBe(true);
    option(stopId, i).effect(s, {});
    return s;
  };
  expect(exterus(run('it_traianus', 'comes_satala', 0), 'caucasus', 'Anchialus')).toBeDefined();
  const ed = exterus(run('it_traianus', 'comes_edessa', 0), 'parthia', 'Abgar')!;
  expect(ed.notes.some((n) => /spoke for/.test(n.t))).toBe(true);
  expect(exterus(run('it_marcus', 'comes_battarius', 0), 'germans', 'Battarius')?.born).toBe(159);
  expect(exterus(run('it_severus2', 'comes_argentocoxus', 0), 'caledonians', 'Argentocoxus')).toBeDefined();
  expect(exterus(run('it_augustus', 'comes_indi', 0), 'india', 'Zarmarus')?.role).toBe('envoy');
  expect(exterus(run('it_augustus', 'comes_signa', 1), 'parthia', 'Phraates IV')?.role).toBe('king');
  expect(exterus(run('it_augustus', 'comes_herodes', 1), 'judaea', 'Herod')).toBeDefined();
  expect(exterus(run('it_aurelianus', 'comes_palmyra', 1), 'palmyra', 'Zenobia')).toBeDefined();
  expect(exterus(run('it_severus', 'comes_hatra', 2), 'parthia', 'Barsemius')).toBeDefined();
  // the court's regard moves with what he did
  const s = run('it_marcus', 'comes_battarius', 1);
  expect(s.foreign!.germans.you).toBe(COMES.caMarketRegard);
});

it('every scene reads its year and every choice states its numbers', () => {
  for (const l of LEGS) for (const st of l.stops) {
    if (st.met) continue;
    const ev = EVENTS[st.id];
    expect(ev.options.length, st.id).toBe(3);
    for (let i = 0; i < 3; i++) {
      for (const seed of [1, 2]) {
        const s = at(l.id, [st.year, st.month]);
        s.rng = seed * 7919;
        ready(s, st.id);
        s.sflags.cmIter = l.id; s.sflags.cmWho = s.playerId;
        expect(ev.valid!(s, {}), st.id).toBe(true);
        const text = ev.text(s, {}), title = ev.title(s, {});
        expect(`${title} ${text}`, st.id).not.toMatch(/undefined|NaN|null|\[object/);
        const o = ev.options[i];
        const hint = o.hint!(s, {});
        expect(hint, `${st.id} ${i} hint`).toMatch(/\d/);
        expect(hint, `${st.id} ${i} hint`).not.toMatch(/undefined|NaN/);
        const r = o.effect(s, {});
        expect(r, `${st.id} ${i}`).toMatch(/\d/);
        expect(r, `${st.id} ${i}`).not.toMatch(/undefined|NaN|null|\[object/);
      }
    }
    // off the road (or on another leg) the scene no longer stands
    const off = at(l.id, [st.year, st.month]);
    ready(off, st.id);
    expect(ev.valid!(off, {}), `${st.id} off the road`).toBe(false);
  }
});

it('the Indian envoys are a scene for the man at Daphne, not news; the echoes find the man who was there', () => {
  const l = leg('it_augustus');
  const s = at(l.id, l.join);
  option('comes_invitatio', 0).effect(s, { it: l.id });
  while (!(s.year === -20 && s.month === 7)) { step(s); s.pending = s.pending.filter((e) => e.eventId === 'comes_indi'); }
  expect(s.pending.map((e) => e.eventId)).toContain('comes_indi');
  expect(s.flags.fn_india_samos).toBe(-20);
  // Vespasian remembers the elbow in Nero's theatre
  const v = at('it_nero', [70, 3], { hist: 'vespasian' });
  v.sflags.cmd_theatrum = `woke|${v.playerId}`;
  comitatusMonthly(v);
  expect(v.people[v.princepsId!].opinion).toBe(50 + COMES.thVespasian);
  expect(v.log.some((e) => /Vespasian has not forgotten/.test(e.text))).toBe(true);
  // Antoninus remembers who told his father about the sword
  const c = at('it_severus2', [211, 3], { hist: 'caracalla' });
  c.sflags.cmd_gladius = `told|${c.playerId}`;
  comitatusMonthly(c);
  expect(c.people[c.princepsId!].opinion).toBe(50 + COMES.glToldLater);
  // once
  comitatusMonthly(c);
  expect(c.people[c.princepsId!].opinion).toBe(50 + COMES.glToldLater);
});
