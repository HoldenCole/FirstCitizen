// R538e: the freedman (Libertus). What he is in law, what is shut to him and why, his year, his patron, his estate, his son.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/game';
import { ACTIONS } from '../src/engine/actions';
import { EVENTS, cleanPending, optionLabel, resolveEvent } from '../src/engine/events';
import { visibleDecisions } from '../src/engine/decisions';
import { BACKGROUNDS } from '../src/engine/newgame';
import { SCENARIOS } from '../src/data/scenarios';
import { eligibility } from '../src/engine/elections';
import { noEnlisting } from '../src/engine/soldierState';
import { grantCitizenship, isCitizen } from '../src/engine/citizenState';
import { adoptionCandidates, handBar, highestTitle, marriageCandidates, marryOwnClass, playerDies } from '../src/engine/family';
import { ownClassMatches } from '../src/engine/ownClass';
import { birthOf, humbleBorn } from '../src/engine/station';
import { tribus } from '../src/engine/tribus';
import { buyKin, CALLS, FIRST_YEAR, kinPrice, latinRoad, libertusMonthly, libertusRung, RETOLD, SHUT_ACTIONS, SHUT_DECISIONS, stillSlave } from '../src/engine/libertus';
import { FREEBORN_ONLY, isFreedman, isFreedSon, isLatin, NO_OFFICE, patronOf, patronShare } from '../src/engine/libertusState';
import { makePerson } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import { age, houseHasMasks, player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const STARTS = ['hannibal', 'gracchi', 'social', 'catiline', 'tiberius', 'nero', 'trajan'];
const make = (scenario = 'social', seed = 5, startAge?: number): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'libertus', seed, scenario, startAge });
const BAD = /undefined|NaN|\[object|\$\{|\bnull\b/;
const child = (s: GameState, years: number, fatherId = s.playerId) => { const k = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - years, nomen: player(s).nomen, praenomen: 'Marcus', fatherId }); s.people[fatherId].childrenIds.push(k.id); return k; };

describe('the birth', () => {
  it('is offered at the seven starts where the evidence is good, and at no other', () => {
    expect(SCENARIOS.filter((x) => x.backgrounds.includes('libertus')).map((x) => x.id)).toEqual(STARTS);
    expect(BACKGROUNDS.libertus.name).toBe('Freedman');
  });
  it('gives him his patron\'s two names, and a slave name of his own that his sons do not take', () => {
    for (const sc of STARTS) for (const seed of [1, 2, 3]) {
      const s = make(sc, seed), pc = player(s), p = patronOf(s)!;
      expect([p.nomen, p.praenomen]).toEqual([pc.nomen, pc.praenomen]);
      expect(p.cognomen).toBeTruthy(); expect(p.cognomen).not.toBe(pc.cognomen);
      expect(pc.cognomen).toBeTruthy();
      expect(s.families[s.playerFamilyId].cognomen).toBeUndefined();
      expect(pc.fatherId).toBeUndefined(); expect(pc.motherId).toBeUndefined();
      expect(Object.values(s.people).filter((x) => x.familyId === s.playerFamilyId)).toHaveLength(1);
      expect(s.pending.map((e) => e.eventId)).toEqual(['intro_libertus']);
      expect(age(s, pc)).toBe(sc === 'tiberius' || sc === 'nero' || sc === 'trajan' ? 30 : 22);
    }
  });
  it('makes a man freed before thirty under the emperors a Latin and no citizen; the Republic knew no such thing', () => {
    expect(isLatin(make('nero', 1, 22))).toBe(true); expect(isCitizen(make('nero', 1, 22))).toBe(false);
    expect(isCitizen(make('nero', 1, 30))).toBe(true); expect(isCitizen(make('social', 1, 22))).toBe(true);
  });
  it('enrols him in a tribe of the city', () => {
    for (const sc of STARTS) expect(['Suburana', 'Palatina', 'Esquilina', 'Collina']).toContain(tribus(make(sc)));
    expect(tribus(make('gracchi'))).toBe('Esquilina');
  });
});

describe('what is shut, and why', () => {
  it('no office, no legion, no great match, no adoption: each says that he was born a slave', () => {
    for (const sc of STARTS) {
      const s = make(sc); player(s).birthYear -= 20;
      for (const o of ['military_tribune', 'quaestor', 'aedile', 'tribune_plebs', 'praetor', 'consul']) expect(eligibility(s, player(s), o)).toEqual({ ok: false, reasons: [NO_OFFICE] });
      expect(noEnlisting(s)).toMatch(/born a slave/);
      expect(marriageCandidates(s, s.playerId)).toEqual([]);
      expect(adoptionCandidates(s)).toEqual([]);
      expect(ownClassMatches(s, s.playerId).length, sc).toBeGreaterThan(0);
      for (const id of Object.keys(SHUT_ACTIONS)) expect(ACTIONS.find((a) => a.id === id)!.blocked!(s), id).toBe(SHUT_ACTIONS[id]);
      const open = new Set(visibleDecisions(s).map((d) => d.id));
      for (const id of SHUT_DECISIONS) expect(open.has(id), id).toBe(false);
    }
  });
  // the scenes of his months are answered as a player would: one that is only thrown away comes again, and keeps out the others
  const answer = (s: GameState): void => { for (let k = 0; s.pending.length && k < 30; k++) { const pe = s.pending[0], ev = EVENTS[pe.eventId], i = ev?.options.findIndex((o) => !o.blocked?.(s, pe.ctx) && !o.hidden?.(s, pe.ctx) && !/you die|exile/.test(o.hint?.(s, pe.ctx) ?? '')) ?? -1; if (ev && i >= 0 && (!ev.valid || ev.valid(s, pe.ctx))) resolveEvent(s, i); if (s.pending[0] === pe) s.pending.shift(); } };
  it('no fortune makes him a knight: he is told so once', () => {
    const s = make(); s.pending = []; s.player.money = 500_000; for (const [id] of FIRST_YEAR) s.flags[id] = 0;
    for (let i = 0; i < 24 && s.flags.lib_census === undefined; i++) { endMonth(s); for (const e of s.pending) expect(e.eventId).not.toBe('equestrian_status'); if (s.flags.lib_census === undefined) answer(s); s.player.money = Math.max(s.player.money, 500_000); }
    expect(s.flags.equestrian).toBeFalsy();
    expect(s.flags.lib_census).toBeDefined();
  });
  it('drops the scenes that suppose a free childhood, for him and not for others', () => {
    const s = make(), t = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'plebs', seed: 5, scenario: 'social' });
    for (const id of FREEBORN_ONLY) expect(EVENTS[id], id).toBeTruthy();
    for (const g of [s, t]) { g.pending = [{ eventId: 'house_disappointed', ctx: {} }]; cleanPending(g); }
    expect(s.pending).toHaveLength(0); expect(t.pending).toHaveLength(1);
  });
  it('retells every line it means to retell', () => {
    const s = make(); s.sflags.libKin = 'mater';
    expect(EVENTS.last_accounts && RETOLD.last_accounts[0][1]).toMatch(/old master/);
    const t = EVENTS.mother_marriage.text(s, {});
    expect(t).not.toMatch(/Your father/); expect(t).toMatch(/nineteen/);
    const u = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'plebs', seed: 5, scenario: 'social' });
    expect(EVENTS.mother_marriage.text(u, {})).toMatch(/Your father/);
  });
  it('is spoken of as what he is', () => {
    const s = make(); expect(birthOf(s)).toBe('freedman'); expect(humbleBorn(s)).toBe(true); expect(highestTitle(s, player(s))).toBe('freedman');
    expect(highestTitle(make('nero', 1, 22), player(make('nero', 1, 22)))).toMatch(/Latin/);
  });
});

describe('his year', () => {
  it('plays ten scenes in order, and every option of every scene tells its effect in clean words', () => {
    for (const sc of STARTS) for (const [seed, a] of [[1, undefined], [2, 22], [3, 30]] as const) {
      const s = make(sc, seed, a), met: string[] = [];
      for (let m = 0; m < 16; m++) {
        s.stats.monthsPlayed = m; if (m) { s.month = (s.month + 1) % 12; if (!s.month) s.year++; }
        libertusMonthly(s);
        while (s.pending.length) {
          const pe = s.pending[0], ev = EVENTS[pe.eventId]; met.push(ev.id);
          expect(ev.title(s, pe.ctx) + ev.text(s, pe.ctx)).not.toMatch(BAD);
          ev.options.forEach((o, i) => {
            const c = structuredClone(s);
            expect(optionLabel(c, o, pe.ctx) + o.hint!(c, pe.ctx)).not.toMatch(BAD);
            if (!o.blocked?.(c, pe.ctx)) { resolveEvent(c, i); expect(c.log.at(-1)!.text, `${ev.id} ${i}`).not.toMatch(BAD); }
          });
          const open = ev.options.findIndex((o) => !o.blocked?.(s, pe.ctx));
          resolveEvent(s, open); s.pending = s.pending.filter((x) => x !== pe);
        }
      }
      expect(met.slice(0, 10)).toEqual(['intro_libertus', ...FIRST_YEAR.map(([id]) => id)]);
    }
  });
  it('the patron keeps his word to a man he likes, and breaks it to one he does not', () => {
    for (const [liked, state, share] of [[60, 2, 0.5], [0, 3, 1.5]] as const) {
      const s = make(); s.pending = []; s.sflags.libKin = 'uxor'; s.flags.libPromise = 1; const before = kinPrice(s);
      patronOf(s)!.opinion = liked; s.pending = [{ eventId: 'lib_annus', ctx: {} }]; resolveEvent(s, 1);
      expect(s.flags.libPromise).toBe(state); expect(kinPrice(s) / before).toBeCloseTo(share, 1);
    }
  });
  it('bought out, the woman he calls his wife is his wife, and a freedwoman no great house may marry', () => {
    const s = make(); s.pending = []; s.sflags.libKin = 'uxor'; s.player.money = 2_000;
    expect(stillSlave(s)).toBe(true); buyKin(s); expect(stillSlave(s)).toBe(false);
    const w = s.people[player(s).spouseId!]; expect(w.nomen).toBe('Vibia'); expect(age(s, w)).toBeGreaterThanOrEqual(18);
    expect(marriageCandidates(s, w.id)).toEqual([]);
  });
  it('his patron calls for him three times in each temper, and never twice for the same thing', () => {
    for (const xs of Object.values(CALLS)) expect(new Set(xs).size).toBe(3);
  });
});

describe('the Latin', () => {
  it('has the roads the law gave him: a wife and a child of one, the watch, a mill from Trajan on, a patron at thirty', () => {
    const s = make('trajan', 4, 22); s.pending = []; expect(latinRoad(s)).toBeUndefined();
    s.player.postsHeld = ['vigil']; expect(latinRoad(s)).toBe('watch'); s.player.postsHeld = [];
    marryOwnClass(s, s.playerId, ownClassMatches(s, s.playerId)[0]); const k = child(s, 0); k.birthMonth = s.month; expect(latinRoad(s)).toBeUndefined();
    k.birthYear -= 2; expect(latinRoad(s)).toBe('child');
    s.pending = [{ eventId: 'lib_ius', ctx: { how: 'child' } }]; resolveEvent(s, 0); expect(isCitizen(s)).toBe(true); expect(latinRoad(s)).toBeUndefined();
  });
  it('dies a slave: all he has goes to his patron; made a citizen, his son inherits', () => {
    for (const citizen of [false, true]) {
      const s = make('nero', 6, 22); s.pending = []; s.player.money = 10_000; child(s, 18);
      if (citizen) grantCitizenship(s, 'by service in the watch');
      playerDies(s, 'fever');
      expect(s.player.generation).toBe(2); expect(isCitizen(s)).toBe(true);
      if (citizen) expect(s.player.money).toBeGreaterThan(5_000); else expect(s.player.money).toBeLessThanOrEqual(0);
    }
  });
});

describe('the patron\'s share of a dead citizen', () => {
  it('is half without a child before AD 9, and a child\'s part of a great estate after it', () => {
    const r = make(); expect(patronShare(r, 50_000, 0).share).toBe(0.5); expect(patronShare(r, 50_000, 1).share).toBe(0);
    const e = make('nero'); expect(patronShare(e, 24_000, 1).share).toBe(0); expect([0, 1, 2, 3].map((n) => patronShare(e, 50_000, n).share)).toEqual([0.5, 0.5, 1 / 3, 0]);
  });
});

describe('the son', () => {
  const heir = () => { const s = make('social', 9); s.pending = []; const k = child(s, 24); s.player.money = 60_000; playerDies(s, 'fever'); s.pending = []; expect(s.playerId).toBe(k.id); return s; };
  it('is freeborn: he may stand and serve and be a knight, and pays at the polls for his father', () => {
    const s = heir(); expect(isFreedman(s)).toBe(false); expect(isFreedSon(s)).toBe(true); expect(birthOf(s)).toBe('freedson');
    expect(eligibility(s, player(s), 'military_tribune').reasons).not.toContain(NO_OFFICE);
    expect(noEnlisting(s) ?? '').not.toMatch(/slave/);
    s.stats.monthsPlayed += 3; // nobody talks of a wedding while the house is in black for his father (R715)
    expect(marriageCandidates(s, s.playerId).length).toBeGreaterThan(0);
    expect(houseHasMasks(s)).toBe(false);
    expect(libertusRung(s)).toBeUndefined();
  });
  it('cuts the stone, hears his father named at the Rostra, and sits in the Senate', () => {
    const s = heir(); const met: string[] = [];
    s.flags.libAt = -1e6; libertusMonthly(s); met.push(...s.pending.map((e) => e.eventId)); s.pending = [];
    s.player.candidacy = { office: 'military_tribune' } as GameState['player']['candidacy']; libertusMonthly(s); met.push(...s.pending.map((e) => e.eventId)); s.pending = [];
    delete s.player.candidacy; player(s).offices.push({ office: 'quaestor', year: s.year }); player(s).senator = true; libertusMonthly(s); met.push(...s.pending.map((e) => e.eventId));
    expect(met).toEqual(['lib_titulus', 'lib_petitor', 'lib_curia']);
  });
});

describe('the freedman and the handing over of the house', () => {
  it('cannot give it away in his lifetime past his patron, and the patron still has his share at the death', () => {
    const s = make('social', 5), pc = player(s); pc.birthYear = s.year - 62; const son = child(s, 25); s.player.heirId = son.id; s.player.money = 10000; s.player.properties = [];
    expect(handBar(s)).toMatch(/patron/);
    playerDies(s, 'a fever');
    expect(s.playerId).toBe(son.id);
    expect(s.flags.libGrudge ?? s.flags.libWaited).toBeUndefined();
    expect(s.player.money).toBe(9000); // with a child of his own, only the funeral comes off under the Republic
  });
  it('leaves the patron his half first, and pays the funeral from the rest, under the Papian law', () => {
    const s = make('nero', 5), pc = player(s); delete s.flags.latinus; pc.birthYear = s.year - 62; const son = child(s, 25); s.player.heirId = son.id; s.player.money = 100000; s.player.properties = [];
    playerDies(s, 'a fever');
    expect(s.playerId).toBe(son.id);
    expect(s.player.houseHistory.some((l) => /as patron, took 50,000/.test(l))).toBe(true);
    expect(s.player.money).toBe(45000);
  });
});
