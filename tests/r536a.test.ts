// R536: a QA round over the empire. Men history makes emperor are seated in time; no scene without a way out; the man in
// the purple is no private senator; Caesar's heirs, Philippi, Actium and Alexandria; no Caesar while the Republic stands;
// Caesar's war gates what hangs on it; the annals' consuls; churchmen found no houses.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame, seatFigure, seatLaterFigures } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import type { GameState, Person } from '../src/engine/types';
import { ACTIONS } from '../src/engine/actions';
import { checkEra } from '../src/engine/era';
import { ARCS } from '../src/engine/arcs';
import { caesarsWar, figure, offScriptRuler, timelineMonthly, toldDeathHolds } from '../src/engine/timeline';
import { contemporariesMonthly } from '../src/engine/contemporaries';
import { findAdvocate, prosecutionTargets, scheduleTrial } from '../src/engine/courts';
import { lenders } from '../src/engine/creditors';
import { wearsPurple } from '../src/engine/util';
import { foreignMonthly, heardWithout } from '../src/engine/foreign';
import { foreignOf } from '../src/engine/foreignState';
import { consulship } from '../src/engine/fasti';
import { INTERLUDES } from '../src/data/interludes';
import { SCENARIOS } from '../src/data/scenarios';
import { LATER_LISTS, clericHouse, figuresFor } from '../src/data/contemporaries';
import { FASTI } from '../src/data/fasti';
import { POWER_DEFS } from '../src/data/powers';
import { REGII } from '../src/engine/regii';
import { LIMES_RECORD } from '../src/data/limesRecord';
import { startRecordWars, endRecordWar } from '../src/engine/military';
import { marriageCandidates } from '../src/engine/family';
import { vicinusMonthly } from '../src/engine/vicinus';
import { knowExterus } from '../src/engine/exteri';
import { JOIN_OK } from '../src/engine/comitatus';
import { npcYearly } from '../src/engine/npc';

const start = (scenario: string, seed = 7, background = 'nobilis'): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario } as never);
const last = (s: GameState): string => s.log.map((l) => l.text).join('\n');
const said = (s: GameState, re: RegExp): boolean => s.log.some((l) => re.test(l.text));
const crown = (s: GameState, p: Person): void => { s.era = 'principate'; s.princepsId = p.id; p.alive = true; p.exiled = false; p.currentOffice = 'princeps'; p.offices.push({ office: 'princeps', year: s.year }); };
const crownMe = (s: GameState): void => crown(s, s.people[s.playerId]);

describe('men history makes emperor are seated in time (1)', () => {
  it('every figure with a reign is seated from the earliest start', () => {
    const s = start('hannibal', 3);
    const lists = LATER_LISTS(SCENARIOS.map((x) => ({ id: x.id, year: x.year })));
    const want = new Set<string>();
    for (const l of lists) {
      if (l.year <= s.year) continue;
      s.year = l.year - 1;
      seatLaterFigures(s);
      for (const f of figuresFor(l.id)) if (f.reign !== undefined && !f.ruler) want.add(f.key);
    }
    expect(want.size).toBeGreaterThan(8);
    expect([...want].filter((k) => !figure(s, k))).toEqual([]);
  });
});

describe('the Edict of Milan has a way out (2)', () => {
  it('a poor Christian can answer it', () => {
    const s = start('constantine', 5);
    s.player.money = 100;
    const cults = (s.religion as unknown as { cults: string[] } | undefined)?.cults ?? ((s as unknown as { player: { religion: { cults: string[] } } }).player.religion.cults);
    cults.push('christ');
    const open = EVENTS.edict_milan.options.filter((o) => !o.blocked?.(s, {}) && !o.hidden?.(s, {}));
    expect(open.length).toBeGreaterThan(0);
  });
});

describe('the man in the purple is no private senator (3)', () => {
  it('is not hired, prosecuted or counted a great man', () => {
    const s = start('trajan', 5);
    const pr = s.people[s.princepsId!];
    pr.stats.oratory = 30; pr.opinion = 100;
    expect(wearsPurple(s, pr)).toBe(true);
    expect(findAdvocate(s)?.id).not.toBe(pr.id);
    expect(prosecutionTargets(s).map((p) => p.id)).not.toContain(pr.id);
  });
});

/** Caesar master of Rome in January 44 BC, with his heirs about him. */
function ides(seed = 7): { s: GameState; caesar: Person } {
  const s = start('catiline', seed);
  timelineMonthly(s);
  s.year = -48; seatLaterFigures(s);
  s.year = -44; s.month = 1; s.pending = [];
  const caesar = figure(s, 'caesar')!;
  crown(s, caesar);
  for (const k of ['antony', 'octavian', 'brutus', 'agrippa']) { const p = figure(s, k); expect(p, k).toBeTruthy(); p!.alive = true; p!.exiled = false; }
  timelineMonthly(s);
  s.player.inRome = true;
  s.arcs = { ides: { stage: 1, tally: 0, stances: [] } };
  return { s, caesar };
}
function toAlexandria(s: GameState): void {
  for (let i = 0; i < 12 * 16 && s.year < -29; i++) {
    checkEra(s); contemporariesMonthly(s);
    s.pending = s.pending.filter((e) => e.eventId === 'imperial_succession');
    if (s.princepsId) return;
    if (++s.month > 11) { s.month = 0; s.year++; }
  }
}

describe('after the Ides (6, 7)', () => {
  it('Caesar falls and no one is crowned; the war of his heirs is told on its dates, and ends with one master', () => {
    const { s, caesar } = ides();
    s.pending = [{ eventId: 'id_ides', ctx: {} }];
    resolveEvent(s, 2);
    expect(caesar.alive).toBe(false);
    expect(s.princepsId).toBeUndefined();
    expect(s.era).toBe('crisis');
    s.world.stability = 80; // no concord, and no other man's war, while the triumvirs rule
    toAlexandria(s);
    const at = (re: RegExp) => { const l = s.log.find((x) => re.test(x.text)); return l && `${l.year}:${l.month}`; };
    expect(at(/twice at Philippi/)).toBe('-42:10');
    expect(at(/put his wife Octavia/)).toBe('-32:5');
    expect(at(/declared war, on Cleopatra alone/)).toBe('-32:9');
    expect(at(/off the cape of Actium/)).toBe('-31:8');
    expect(at(/Caesar took Alexandria/)).toBe('-30:7');
    expect(figure(s, 'brutus')!.deathYear).toBe(-42);
    expect(figure(s, 'antony')!.deathYear).toBe(-30);
    expect(s.people[s.princepsId!].hist).toBe('octavian');
    expect(offScriptRuler(s)).toBeUndefined(); // history's man in history's year
    const ev = s.pending.find((e) => e.eventId === 'imperial_succession')!;
    expect(EVENTS.imperial_succession.text(s, ev.ctx)).toContain('the war is over');
    // Egypt's end is told once
    s.year = -29; s.month = 0;
    foreignMonthly(s);
    expect(said(s, /Egypt is a kingdom no longer/)).toBe(false);
  });

  it('none of it while another man holds Rome, or without Antony', () => {
    const { s } = ides(8);
    s.pending = [{ eventId: 'id_ides', ctx: {} }];
    resolveEvent(s, 2);
    figure(s, 'antony')!.alive = false;
    expect(ARCS.ides.stages[3].absent(s)).toBe('');
    const from = s.log.length; // (a guest-friend of Alexandria may stand in the first lines of the book)
    toAlexandria(s);
    expect(s.log.slice(from).some((l) => /Philippi|Actium|Alexandria/.test(l.text))).toBe(false);
    const t = ides(9).s;
    figure(t, 'caesar')!.alive = false;
    crownMe(t);
    expect(ARCS.ides.stages[2].absent(t)).toBe('');
    expect(EVENTS.id_heirs.valid!(t, {})).toBe(false);
  });
});

describe('no Caesar while the Republic stands (9)', () => {
  const republic = (): GameState => { const s = start('catiline', 11); s.year = 20; s.month = 11; s.era = 'republic'; s.princepsId = undefined; s.pending = []; return s; };
  it('the Senate hears the envoys and sends the princes home', () => {
    const s = republic();
    const n = s.log.length;
    heardWithout(s, POWER_DEFS.parthia, false);
    expect(s.log.slice(n).map((l) => l.text).join()).toMatch(/Senate|guest-house/);
    s.sflags.fenvHeard = 'the Dacians'; s.flags.fenvHeardYear = 20;
    foreignMonthly(s);
    expect(last(s)).toMatch(/This year the Senate gave audience to envoys of the Dacians/);
    expect(s.log.slice(n).some((l) => /Caesar/.test(l.text))).toBe(false);
  });
  it('the man who is Caesar is told of himself in the second person', () => {
    const s = republic();
    crownMe(s);
    s.sflags.fenvHeard = 'the Dacians'; s.flags.fenvHeardYear = 20;
    const n = s.log.length;
    foreignMonthly(s);
    const line = s.log.slice(n).find((l) => /Dacians/.test(l.text))!.text;
    expect(line).toMatch(/[Yy]ou/);
    expect(line).not.toMatch(/Caesar/);
  });
  it('every prince Caesar sends home has the words for you and for the Senate', () => {
    for (const d of REGII.filter((x) => x.by === 'caesar' && /Caesar/.test(x.leaves))) {
      expect(d.leavesYou, d.id).toBeTruthy(); expect(d.leavesHouse, d.id).toBeTruthy();
      expect(`${d.leavesYou} ${d.leavesHouse}`).not.toMatch(/Caesar/);
    }
  });
});

describe('what hangs on Caesar\'s war (10)', () => {
  it('Massilia, the pardons and Pompey\'s beach need the war', () => {
    const s = start('catiline', 12);
    timelineMonthly(s);
    s.year = -49; s.month = 9;
    const c = figure(s, 'caesar')!; c.alive = true; c.exiled = false;
    const pom = figure(s, 'pompey_m')!;
    expect(caesarsWar(s)).toBe(false);
    expect(toldDeathHolds(s, pom)).toBe(false);
    foreignMonthly(s);
    expect(said(s, /Massilia has surrendered to Caesar/)).toBe(false);
    const t = start('catiline', 12);
    timelineMonthly(t);
    t.year = -49; t.month = 9; t.era = 'civil_war';
    const d = figure(t, 'caesar')!; d.alive = true; d.exiled = false;
    t.sflags.cwRebel = d.id;
    expect(toldDeathHolds(t, figure(t, 'pompey_m')!)).toBe(true);
    foreignMonthly(t);
    expect(said(t, /Massilia has surrendered to Caesar/)).toBe(true);
  });
});

describe('the annals (12)', () => {
  it('name the consuls of the closed year', () => {
    const s = start('nero', 5);
    s.year = 71; s.month = 0;
    // whatever the game's history says, the two years are asked for apart
    expect(FASTI[70]).toBeTruthy();
    const a = consulship(s, true, 70), b = consulship(s, true, 71);
    if (a && b) expect(a).not.toBe(b);
    expect(consulship(s, true)).toBe(b);
  });
});

describe('you are Princeps (13)', () => {
  it('no one sues you, lends to you or teaches you a trade', () => {
    const s = start('trajan', 6);
    const foe = Object.values(s.people).find((p) => p.alive && p.senator && p.id !== s.playerId && p.id !== s.princepsId)!;
    crownMe(s);
    scheduleTrial(s, { charge: 'civil', prosecutorId: foe.id, defendantId: s.playerId, playerRole: 'defendant', strength: 30 } as never);
    expect(s.player.trial).toBeUndefined();
    expect(lenders(s)).toEqual([]);
    expect(ACTIONS.find((a) => a.id === 'take_calling')!.blocked!(s)).toMatch(/Princeps/);
  });
});

describe('an emperor\'s own march (14)', () => {
  it('Julian\'s Persian war is his, and does not come under another man', () => {
    const s = start('constantine', 7);
    s.year = 363; s.month = 2; s.world.wars = [];
    crownMe(s);
    const r = LIMES_RECORD.find((x) => x.id === 'persia363')!;
    expect(r.invades).toBe(true);
    startRecordWars(s);
    expect(s.sflags.lr_persia363).toBeUndefined();
    expect(said(s, /Julian/)).toBe(false);
  });
  it('a war told plainly ends plainly, whoever reigns by then', () => {
    const s = start('hannibal', 7);
    s.year = -26; s.month = 4; s.world.wars = [];
    const r = LIMES_RECORD.find((x) => x.id === 'cantabri26')!;
    crownMe(s);
    startRecordWars(s);
    const war = s.world.wars.find((w) => w.id === s.sflags.lr_cantabri26)!;
    expect(war).toBeTruthy();
    expect(said(s, /Augustus marches/)).toBe(false);
    const o = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId && !p.hist)!;
    o.hist = 'octavian'; crown(s, o);
    endRecordWar(s, war, r);
    expect(s.log.some((l) => l.text.includes(r.end))).toBe(false);
    expect(said(s, /The war against the Cantabri in .* ends in Roman victory/)).toBe(true);
  });
});

describe('churchmen found no houses (15)', () => {
  it('a bishop\'s name has no cousins, brides or candidates', () => {
    const s = start('constantine', 9);
    s.year = 330;
    const ids = ['hosius', 'eusebius', 'arius'].map((k) => {
      const p = figure(s, k) ?? seatFigure(s, Object.keys(INTERLUDES).concat(SCENARIOS.map((x) => x.id)).flatMap((id) => figuresFor(id)).find((f) => f.key === k)!, true);
      p.alive = true;
      return p.familyId;
    });
    for (const id of ids) expect(clericHouse(s.families[id])).toBe(true);
    for (let i = 0; i < 6; i++) { npcYearly(s); s.year++; }
    for (const id of ids) expect(Object.values(s.people).filter((p) => p.familyId === id).length).toBe(1);
    expect(marriageCandidates(s, s.playerId).some((m) => ids.includes(m.person.familyId))).toBe(false);
  });
});

describe('a Christian\'s limits (16, 17)', () => {
  const faithful = (): GameState => {
    const s = start('decius', 9);
    const r = (s as unknown as { religion?: { cults: string[] } }).religion ?? (s.player as unknown as { religion: { cults: string[] } }).religion;
    if (!r.cults.includes('christ')) r.cults.push('christ');
    return s;
  };
  it('he keeps no rites of Mithras', () => {
    expect(ACTIONS.find((a) => a.id === 'mithraeum')!.blocked!(faithful())).toMatch(/faith forbids/);
  });
  it('no magistrate summons him at a foreign king\'s court', () => {
    const s = faithful();
    expect(EVENTS.christian_denounced.valid!(s, {})).toBe(true);
    s.people[s.playerId].exiled = true; s.player.inRome = false;
    s.sflags.refugeCourt = 'bosporus';
    foreignOf(s, 'bosporus');
    expect(EVENTS.christian_denounced.valid!(s, {})).toBe(false);
  });
});

describe('small things (4, 5, 8, 11)', () => {
  it('a go-between who has died sends his son or a kinsman, and no tablet quotes his death', () => {
    let met = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const s = start('social', seed);
      s.pending = []; s.year = -70; s.month = 0; s.world.wars = []; s.exteri = {}; s.player.inRome = false;
      s.player.command = { province: 'gallia_transalpina', legions: 2, loyalty: 60, untilYear: -66, extorted: 0 } as never;
      vicinusMonthly(s);
      const id = String(s.sflags.vicPower), name = String(s.sflags.vicName);
      knowExterus(s, id, name, 'go', { at: 'dead', note: 'died in his old age, 63 years old' });
      expect(EVENTS.vicinus_market.valid!(s, { power: id, name, prov: 'gallia_transalpina' })).toBe(false);
      for (let m = 0; m < 30; m++) {
        s.stats.monthsPlayed++; vicinusMonthly(s);
        for (const e of s.pending.filter((x) => x.eventId.startsWith('vicinus_'))) {
          met++;
          expect(e.ctx.name).not.toBe(name);
          expect(EVENTS[e.eventId].text(s, e.ctx)).not.toMatch(/died in his old age/);
        }
        s.pending = [];
        if (++s.month > 11) { s.month = 0; s.year++; }
      }
    }
    expect(met).toBeGreaterThan(3);
  });
  it('no one is asked to ride on Rome once Constantine has it', () => {
    const s = start('constantine', 4);
    const c = Object.values(s.people).find((p) => p.hist === 'constantine')!;
    s.era = 'civil_war'; s.sflags.cwRebel = c.id;
    expect(JOIN_OK.it_constantinus(s)).toBe(true);
    crown(s, c);
    expect(JOIN_OK.it_constantinus(s)).toBe(false);
  });
  it('no code shows in the guest\'s letter', async () => {
    const fs = await import('node:fs');
    const src = fs.readFileSync('src/engine/tieLetter.ts', 'utf8');
    expect(src).not.toMatch(/'[^'`\n]*\$\{TIE_GUEST[^'`\n]*'/);
  });
  it('the Latin Festival is for a consul at home', () => {
    const s = start('trajan', 4);
    const me = s.people[s.playerId]; me.currentOffice = 'consul'; me.senator = true; s.player.inRome = false;
    expect(EVENTS.feriae.valid!(s, {})).toBe(false);
    s.player.inRome = true;
    expect(EVENTS.feriae.valid!(s, {})).toBe(true);
  });
});
