// R701a: faults found by playing the Republic (218 to 27 BC): scenes that told a man what was not so of him.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, type EventDef } from '../src/engine/events';
import { matchBar, marriageCandidates } from '../src/engine/family';
import { WED_AGE, age, player } from '../src/engine/util';
import { MIN_AGE as BRIDE_MIN } from '../src/engine/nuptiae';
import { MATCH_MIN } from '../src/engine/soror';
import { fightScene } from '../src/engine/soldier';
import { dayOf } from '../src/data/dayChoices';
import { stageTriumph, triumphPending } from '../src/engine/triumphState';
import { triumphMonthly } from '../src/engine/triumph';
import { failingWar } from '../src/engine/prodigy';
import { giveCommand } from '../src/engine/military';
import { POWER_DEFS, rulerIn } from '../src/data/powers';
import { BONDS } from '../src/data/alliances';
import { SERUS as FIRST } from '../src/data/serus';
import { ANNI_SERI } from '../src/data/anniSeri';
import { DEATHS } from '../src/data/historyLock';
import { WANTS } from '../src/engine/coniunx';
import { owed } from '../src/engine/pueritia';
import { vicinusMonthly } from '../src/engine/vicinus';
import { epitaphMonthly } from '../src/engine/epitaph';
import { bondsWith, friendly, addBond } from '../src/engine/bonds';
import { motherWidowed } from '../src/engine/intima';
import { yours } from '../src/engine/quoted';
import { crossingsMonthly, lastCrossing } from '../src/engine/praedones';
import { endorsement } from '../src/engine/rivalCands';
import { stageOf } from '../src/engine/res';
import type { GameState, Person } from '../src/engine/types';

type Ctx = Record<string, string | number>;
const base: Record<string, GameState> = {};
const game = (scenario = 'gracchi', background = 'nobilis', seed = 701): GameState => {
  const k = `${scenario}|${background}|${seed}`;
  base[k] ??= createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario } as never);
  const s: GameState = JSON.parse(JSON.stringify(base[k]));
  s.pending = []; s.log = [];
  return s;
};
const text = (id: string, s: GameState, c: Ctx = {}): string => { const t = (EVENTS[id] as EventDef).text as unknown; return typeof t === 'function' ? (t as (a: GameState, b: Ctx) => string)(s, c) : String(t); };
const act = (id: string, i: number, s: GameState, c: Ctx = {}): string => String(EVENTS[id].options[i].effect(s, c));
const others = (s: GameState, f: (p: Person) => boolean = () => true): Person[] => Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.hist && f(p));
const aged = (s: GameState, p: Person, a: number): void => { p.birthYear = s.year - a - 1; };

describe('R701a: nobody under eighteen is bride or groom', () => {
  it('the shortlist, the bar, and the other doors', () => {
    expect(WED_AGE).toBe(18);
    expect(BRIDE_MIN).toBeGreaterThanOrEqual(18);
    expect(MATCH_MIN).toBeGreaterThanOrEqual(18);
    for (const sc of ['hannibal', 'gracchi', 'social']) {
      const s = game(sc);
      player(s).spouseId = undefined;
      for (const p of Object.values(s.people)) if (p.gender === 'f' && !p.spouseId && p.familyId !== s.playerFamilyId) aged(s, p, 15);
      for (const m of marriageCandidates(s, s.playerId)) expect(age(s, m.person)).toBeGreaterThanOrEqual(18);
      aged(s, player(s), 16);
      expect(matchBar(s, s.playerId)).toMatch(/too young/);
    }
  });
  it('a wife at the start of a life is eighteen or more', () => {
    for (let seed = 1; seed <= 8; seed++) { const s = game('gracchi', 'miles', seed); const w = s.people[player(s).spouseId ?? '']; if (w) expect(age(s, w)).toBeGreaterThanOrEqual(18); }
  });
});

describe('R701a: wars, triumphs and commands', () => {
  it('1: a day that goes the other way is not told as history told it, and asks nothing of its own', () => {
    const won = fightScene({ hw: 'numantia', ch: 'fall', good: 1 }), lost = fightScene({ hw: 'numantia', ch: 'fall', good: 0 });
    expect(lost).not.toBe(won);
    expect(dayOf({ hw: 'numantia', ch: 'fall', good: 0 })).toBeUndefined();
    expect(dayOf({ hw: 'numantia', ch: 'fall', good: 1 })).toBeDefined();
  });
  it('2: a triumph voted while he is away waits for him', () => {
    const s = game();
    s.player.inRome = false;
    stageTriumph(s);
    expect(s.pending).toHaveLength(0);
    expect(triumphPending(s)).toBe(true);
    s.player.inRome = true;
    triumphMonthly(s);
    expect(s.pending.some((e) => /^triumph/.test(e.eventId))).toBe(true);
  });
  it('3: no wedding of his own from a province or a camp', () => {
    const s = game();
    player(s).spouseId = undefined; aged(s, player(s), 25);
    s.player.inRome = false;
    expect(matchBar(s, s.playerId)).toMatch(/away from Rome/);
  });
  it('4: the pirates of 67 BC are not left to a young man of promise', () => {
    const s = game('social');
    s.world.wars = [{ id: 'w', name: 'Cilician pirates', province: 'cilicia', progress: 0, startedYear: -75, strength: 50 } as never];
    s.year = -70; expect(failingWar(s)).toBeDefined();
    s.year = -67; expect(failingWar(s)).toBeUndefined();
  });
  it('5: no consular of another house on his staff', () => {
    const s = game();
    for (const p of others(s, (x) => x.senator)) p.offices.push({ office: 'consul', year: s.year - 5 } as never);
    giveCommand(s, 'praetor', 'asia');
    for (const id of s.player.command?.staff ?? []) { const p = s.people[id]; expect(p.familyId === s.playerFamilyId || !p.offices.some((o) => o.office === 'consul')).toBe(true); }
  });
  it('6: a man who dies on service in the histories has his province named, and another place if he governs another', () => {
    for (const d of DEATHS) if (d.dies < -27 && /in his province of|at Pergamum|in Sardinia|at Nicomedia/.test(d.how)) expect(d.at, d.name).toBeTruthy();
  });
  it('7: Jugurtha is king from the month his city fell', () => {
    const d = POWER_DEFS.numidia, j = d.rulers.find((r) => /Jugurtha/.test(r.name))!;
    expect(rulerIn(d, j.from, 2)?.name).not.toBe(j.name);
    expect(rulerIn(d, j.from, 11)?.name).toBe(j.name);
  });
  it('8: a royal wedding still to come is told as one to come', () => {
    for (const id of ['cleopatra_syra', 'antiochis', 'laodice_perseus', 'cleopatra_thea']) expect(BONDS.find((b) => b.id === id)?.plan).toBeTruthy();
  });
});

describe('R701a: the later years and the house', () => {
  const late = (id: string) => [...FIRST, ...ANNI_SERI].find((d) => d.id === id)!;
  const L = { name: 'M', age: 60, wife: 'Fabia', senator: false, rich: true, childAge: 30, year: -120, pagan: true } as never as Parameters<NonNullable<ReturnType<typeof late>['ok']>>[0];
  it('11: a late scene asks what his life was', () => {
    const no = (id: string, x: object) => expect(late(id).ok!({ ...L, ...x }), id).toBe(false);
    const yes = (id: string, x: object) => expect(late(id).ok!({ ...L, ...x }), id).toBe(true);
    no('nosons', { kids: true, child: undefined }); no('sameold', { wedYears: 3 }); yes('sameold', { wedYears: 25 });
    no('smallhouse', { moved: false }); yes('smallhouse', { moved: true }); no('letters2', { greek: true });
    no('goodjar', { orphan: true }); no('oldslave', { freed: true }); no('firewood', { tenement: false });
  });
  it('35: the words are chosen once', () => {
    expect(late('hiswords').ok!({ ...L, carved: true })).toBe(false);
    const s = game();
    aged(s, player(s), 70); s.sflags.lateDid = 'hiswords:0:12'; s.player.money = 50_000;
    for (let i = 0; i < 400; i++) { epitaphMonthly(s); expect(s.pending).toHaveLength(0); }
  });
  it('9 and 10: the bier he was not there to carry, and the years since she died', () => {
    const s = game(), m = Object.values(s.people).find((p) => p.gender === 'f' && p.familyId !== s.playerFamilyId)!;
    player(s).motherId = m.id; m.alive = false; m.deathYear = s.year - 1;
    m.diedMonth = s.month; s.flags.materFar = 1;
    s.player.arcs = { mater: { w: m.id, st: 'mater_end', at: 0, did: ['basket'] } };
    expect(text('mater_end', s)).toMatch(/not free on the ninth day/);
    s.sflags.pue_did = 'mat2:found:0'; s.sflags.pue_who = s.playerId;
    expect(owed(s, 'pue_r_mat')).toBe(false);
  });
  it('16: the parting a month late is a late one, wherever he is', () => {
    const s = game('social');
    s.sflags.vicPower = 'parthia'; s.sflags.vicName = 'Ateporix'; s.sflags.vicProv = 'cilicia'; s.sflags.vicWho = s.playerId; s.flags.vicBeats = 1;
    s.player.inRome = false; s.flags.vicEndAt = s.stats.monthsPlayed - 2;
    vicinusMonthly(s);
    const e = s.pending.find((x) => x.eventId === 'vicinus_farewell');
    expect(e?.ctx.late).toBe(1);
    expect(text('vicinus_farewell', s, e!.ctx as Ctx)).not.toMatch(/baggage is packed|has his lictors|road home is open/);
  });
  it('12: a friend of twenty-eight is not grey, nor bald', () => {
    const s = game(), f = others(s)[0];
    aged(s, player(s), 28); aged(s, f, 28);
    expect(text('oath_ruin', s, { fid: f.id, memory: 'the owl' })).not.toMatch(/grey|in years/);
    aged(s, player(s), 55); aged(s, f, 55);
    expect(text('oath_ruin', s, { fid: f.id, memory: 'the owl' })).toMatch(/grey/);
    const farm = [0, 1, 2, 3].map((n) => stageOf('farm', n)?.open).filter(Boolean).pop()!;
    const w = (a: number) => ({ d: () => 0, ok: () => true, he: 'Piso', age: a });
    expect(farm(w(30))).not.toMatch(/bald/);
    expect(farm(w(60))).toMatch(/bald/);
  });
  it('13: a son who has been a military tribune does not envy them', () => {
    const s = game(), son = others(s)[0];
    aged(s, player(s), 50); aged(s, son, 24); son.ambition = 0.9; son.senator = false; son.offices = []; son.currentOffice = undefined;
    son.familyId = s.playerFamilyId; son.fatherId = s.playerId; player(s).childrenIds = [son.id];
    expect(EVENTS.kin_son_command.weight!(s)).toBeGreaterThan(0);
    son.offices.push({ office: 'military_tribune', year: s.year - 1 } as never);
    expect(EVENTS.kin_son_command.weight!(s)).toBe(0);
  });
  it('14: no sworn friend accuses him', () => {
    const s = game();
    const opt = others(s, (p) => p.senator && p.faction === 'optimates');
    for (const p of opt.slice(0, -1)) addBond(s, 'amicitia', p.id, 'an oath');
    s.player.trial = undefined;
    act('backlash_charge', 0, s);
    const t = (s.player as { trial?: { prosecutorId: string } }).trial!;
    expect(bondsWith(s, t.prosecutorId)).toHaveLength(0);
    expect(friendly(s, t.prosecutorId)).toBe(false);
  });
  it('15: taken when he has been home a month, he is on a second crossing', () => {
    let seen = false;
    for (let seed = 1; seed < 400 && !seen; seed++) {
      const s = game('social'); s.year = -70; s.month = 4; s.rng = seed;
      s.player.command = { province: 'asia', legions: 0, loyalty: 50, untilYear: -69, extorted: 0 } as never; s.player.inRome = false;
      crossingsMonthly(s);
      delete s.player.command; s.player.inRome = true; s.pending = [{ eventId: 'iter_votum', ctx: {} }];
      s.stats.monthsPlayed++; crossingsMonthly(s);
      if (lastCrossing(s)?.state !== 'held') continue;
      s.pending = []; s.stats.monthsPlayed++; crossingsMonthly(s);
      const e = s.pending[0]; if (!e) continue;
      seen = true;
      expect(text(e.eventId, s, e.ctx as Ctx)).toMatch(/^You have had to go back over the sea/);
    }
    expect(seen).toBe(true);
  });
  it('17: a man who dies at home is not brought home, and a child does not fetch him', () => {
    const s = game(), h = others(s)[0]; aged(s, h, 7);
    const c: Ctx = { deceased: 'Gaius Vibius', short: 'C. Vibius', age: 50, cause: 'of a fever', where: 'in his house in Rome', heirName: 'M. Vibius', heirRel: 'son', heirId: h.id, o: 0 };
    expect(text('mors_subita', s, c)).not.toMatch(/news comes|messenger/);
    expect(act('mors_subita', 0, s, c)).not.toMatch(/bring/);
    expect(act('mors_subita', 0, s, { ...c, where: 'in Asia' })).toMatch(/men of the house go .* waits for them/);
  });
  it('18: no daughter thanks him for coming to a wedding he may have missed', () => {
const s = game(), f = others(s)[0];
    expect(WANTS.visit.asks(s, f)).not.toMatch(/You came for the wedding/);
    // and a friend who has asked before says so
    f.birthYear = s.year - 30; addBond(s, 'amicitia', f.id, 'an oath'); const w = Object.entries(WANTS).find(([, x]) => x.tie === 'friend')![0];
    const said = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const g = others(s)[i]; addBond(s, 'amicitia', g.id, 'an oath'); g.inner = { to: s.playerId, want: w }; return text('near_asks', s, { pid: g.id, last: s.stats.monthsPlayed - 30 }); });
    expect(said.join('\n')).not.toMatch(/asked nothing of you/);
    expect(said.some((x) => /asked you for something 2 years ago/.test(x))).toBe(true);
  });
  it('33: a mother who married again is no widow', () => {
    const s = game();
    const m = Object.values(s.people).find((p) => p.alive && p.gender === 'f' && p.familyId !== s.playerFamilyId)!;
    m.spouseId = undefined; player(s).motherId = m.id; player(s).fatherId = undefined;
    expect(motherWidowed(s)).toBe(true);
    const out = act('child_stepfather', 0, s);
    expect(out).not.toMatch(/spring/);
    expect(motherWidowed(s)).toBe(false);
  });
  it('34: the trial was the other man\'s', () => {
    expect(yours({ deed: 'spoke against Opimius at his trial' })).toBe('spoke against Opimius at his trial');
    expect(yours({ deed: 'kept his seat beside Catiline' })).toBe('kept your seat beside Catiline');
  });
  it('36: no son and no children for a man who has none', () => {
    const s = game();
    player(s).childrenIds = []; s.flags.libraryVols = 1000;
    expect(text('library_bequest', s)).not.toMatch(/your son/);
    expect(act('library_bequest', 1, s)).not.toMatch(/son/);
    expect(text('testamentum', s)).not.toMatch(/raised your children/);
  });
  it('27: a house speaks once in a canvass', () => {
    const s = game(), p = others(s, (x) => x.senator)[0];
    s.player.candidacy = { office: 'quaestor', year: s.year } as never;
    const a = endorsement(s, p, 'quaestor'), b = endorsement(s, p, 'quaestor');
    expect(a.fam).not.toBe('');
    expect(b.fam).not.toBe(a.fam);
  });
});
