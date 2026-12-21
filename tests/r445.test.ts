// Round 445: the edges of the world. The Kandake's envoys at Samos (21 BC), Agricola's fleet in sight of Thule (AD 84),
// Trajan on the shore of the Ocean (AD 116) and Diocletian at Philae (AD 298): each once, in its year, a scene for a man
// who is there and a line for anyone else (at Samos the world's news, which a man in the council is not told again, its
// effect on the court kept); the Ocean waits for Ctesiphon; the choices do what their hints say; the chronicle and the
// map's Your-house line name what the house did; and the echoes come to the doer or to everyone.
import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { EDGE_DAYS, EDGE, edgeSummary, extremaMonthly, holds, there } from '../src/engine/extremaOrbis';
import { foreignOf } from '../src/engine/foreignState';
import { houseLine } from '../src/ui/map';
import { enlist } from '../src/engine/soldierState';
import { player } from '../src/engine/util';
import { seatLaterFigures } from '../src/engine/newgame';
import { throneClaimant } from '../src/engine/era';
import type { GameState } from '../src/engine/types';

const day = (id: string) => EDGE_DAYS.find((d) => d.id === id)!;
const caesarOf = (s: GameState) => s.people[s.princepsId!];

/** The day's year and month: a senator of 40 in Rome, no wars, no posts, out of Caesar's favour; the reigning Caesar
 *  is given the day's history key. */
function at(id: string, opt: { age?: number; seed?: number } = {}): GameState {
  const d = day(id);
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: opt.seed ?? 5, scenario: 'nero' } as never);
  s.year = d.year; s.month = d.month;
  s.world.wars = [];
  s.era = 'principate';
  const pr = caesarOf(s);
  pr.hist = d.caesar?.[0] ?? 'octavian'; pr.alive = true; pr.opinion = 0;
  for (const k of ['kush', 'caledonians']) delete s.foreign?.[k]?.gone;
  const pc = player(s);
  pc.birthYear = d.year - (opt.age ?? 40); pc.birthMonth = 0; pc.senator = true; pc.exiled = false; pc.alive = true;
  pc.dignitas = 40; pc.health = 80;
  s.player.inRome = true; s.player.money = 10_000; s.player.stress = 30;
  s.player.command = undefined; s.player.post = undefined; s.player.staffPost = undefined; s.player.soldier = undefined;
  s.pending = []; s.log = [];
  return s;
}
/** The man who is there: in Caesar's favour at his side (Samos), in the ranks in Britain (AD 84), a legion's legate in
 *  Syria (AD 116), a soldier in Egypt (AD 298). */
function present(id: string, opt: { age?: number; seed?: number } = {}): GameState {
  const s = at(id, opt);
  if (id === 'edge_samos') caesarOf(s).opinion = 40;
  else if (id === 'edge_thule') enlist(s, 'britannia');
  else if (id === 'edge_oceanus') { s.player.inRome = false; s.player.post = { id: 'leg_legionis', since: s.year - 1, until: s.year + 2, merit: 0, province: 'syria' }; }
  else enlist(s, 'aegyptus');
  return s;
}
/** Run a scene's option and return its text. */
function choose(s: GameState, id: string, label: RegExp): string {
  const o = EVENTS[id].options.find((x) => label.test(typeof x.label === 'string' ? x.label : ''))!;
  expect(o, `${id} ${label}`).toBeTruthy();
  return o.effect!(s, {}) as string;
}
const hintOf = (s: GameState, id: string, label: RegExp): string => {
  const o = EVENTS[id].options.find((x) => label.test(typeof x.label === 'string' ? x.label : ''))!;
  return (o.hint as (s: GameState) => string)(s);
};

it('each day comes once, in its year, to a man who is there, and anyone else hears a line', () => {
  for (const d of EDGE_DAYS) {
    const s = present(d.id);
    expect(holds(s, d), d.id).toBe('yes');
    expect(there(s, d), d.id).toBe(true);
    extremaMonthly(s);
    expect(s.pending.map((p) => p.eventId), d.id).toEqual([d.id]);
    expect(EVENTS[d.id].valid!(s, {}), d.id).toBe(true);
    s.pending = [];
    s.month = 11; extremaMonthly(s);
    expect(s.pending.length, d.id).toBe(0);
    // a month early, nothing
    const early = present(d.id);
    early.month = d.month - 1;
    extremaMonthly(early);
    expect(early.pending.length + early.log.length, d.id).toBe(0);
    // the man in Rome out of Caesar's favour: no scene, the away line where there is one
    const away = at(d.id);
    expect(there(away, d), d.id).toBe(false);
    extremaMonthly(away);
    expect(away.pending.length, d.id).toBe(0);
    if (d.away) expect(away.log.map((l) => l.text), d.id).toContain(d.away);
    else expect(away.log.length, d.id).toBe(0);
  }
});

it('a man at Samos is not told the world\'s line again, and the court still warms to Rome', () => {
  const s = present('edge_samos');
  const before = foreignOf(s, 'kush').attitude;
  extremaMonthly(s);
  expect(s.flags.fn_kandake_samos).toBe(-21);
  expect(foreignOf(s, 'kush').attitude).toBe(Math.min(100, before + 20));
  // the man in Rome hears it in December from the world's news (engine/foreign.ts), not from this round
  const away = at('edge_samos');
  extremaMonthly(away);
  expect(away.flags.fn_kandake_samos).toBeUndefined();
});

it('who is there: Caesar\'s company, the province\'s officers and soldiers, never Caesar himself or an exile', () => {
  // Samos: a senator in Caesar's favour, or a man posted in Asia; not a man posted elsewhere
  const posted = at('edge_samos');
  caesarOf(posted).opinion = 40;
  posted.player.inRome = false;
  posted.player.post = { id: 'leg_legionis', since: -22, until: -19, merit: 0, province: 'syria' };
  expect(there(posted, day('edge_samos'))).toBe(false);
  posted.player.post.province = 'asia';
  expect(there(posted, day('edge_samos'))).toBe(true);
  // Britain: Agricola's officers and men, not a governor of Britain in his place
  const gov = at('edge_thule');
  gov.player.command = { province: 'britannia' } as never;
  expect(there(gov, day('edge_thule'))).toBe(false);
  // the Ocean: Trajan's commanders too
  const cmd = at('edge_oceanus');
  cmd.player.command = { province: 'syria' } as never;
  expect(there(cmd, day('edge_oceanus'))).toBe(true);
  // nobody under age, in exile, or on the throne
  for (const d of EDGE_DAYS) {
    const young = present(d.id, { age: 16 });
    expect(there(young, d), d.id).toBe(false);
    const ex = present(d.id);
    player(ex).exiled = true;
    expect(there(ex, d), d.id).toBe(false);
    const purple = present(d.id);
    purple.princepsId = purple.playerId;
    expect(there(purple, d), d.id).toBe(false);
  }
  // another Caesar on the throne: a day that names its Caesar does not hold; at Samos the envoys come to whoever reigns,
  // and the scene names him
  for (const d of EDGE_DAYS) {
    const s = present(d.id);
    caesarOf(s).hist = 'nobody';
    expect(holds(s, d), d.id).toBe(d.caesar ? 'no' : 'yes');
    if (!d.caesar) expect((EVENTS[d.id].text as (s: GameState) => string)(s), d.id).not.toMatch(/^Augustus /);
    s.princepsId = undefined;
    expect(holds(s, d), d.id).toBe('no');
  }
  // the kingdom of Meroë gone, or the Caledonians: no day
  const noKush = present('edge_samos');
  foreignOf(noKush, 'kush').gone = true;
  expect(holds(noKush, day('edge_samos'))).toBe('no');
  const noCal = present('edge_thule');
  foreignOf(noCal, 'caledonians').gone = true;
  expect(holds(noCal, day('edge_thule'))).toBe('no');
});

it('the Ocean waits for Ctesiphon while Trajan\'s war burns, and is lost if the war ends without it', () => {
  const d = day('edge_oceanus');
  const s = present('edge_oceanus');
  s.sflags.hw_parthia2 = '114';
  s.world.wars = [{ id: 'w1', name: 'the Parthian King of Kings', province: 'syria', enemyStrength: 75, startedYear: 114, progress: 0, severity: 3, hist: 'parthia2' } as never];
  expect(holds(s, d)).toBe('wait');
  extremaMonthly(s);
  expect(s.pending.length).toBe(0);
  expect(s.flags.edge_oceanus).toBeUndefined();
  // Ctesiphon falls in August: the day comes
  s.month = 7; s.sflags.hwc_parthia2_ctesiphon = 'won';
  extremaMonthly(s);
  expect(s.pending.map((p) => p.eventId)).toEqual(['edge_oceanus']);
  // past its last month, still waiting: lost
  const late = present('edge_oceanus');
  late.sflags.hw_parthia2 = '114';
  late.world.wars = [{ id: 'w1', name: 'x', province: 'syria', enemyStrength: 75, startedYear: 114, progress: 0, severity: 3, hist: 'parthia2' } as never];
  late.month = d.until!;
  extremaMonthly(late);
  expect(late.pending.length).toBe(0);
  expect(late.flags.edge_oceanus).toBe(116);
  // the war over without Ctesiphon: never
  const lost = present('edge_oceanus');
  lost.sflags.hw_parthia2 = '114';
  expect(holds(lost, d)).toBe('no');
});

it('the choices do what their hints say, and the chronicle and the map name them', () => {
  // Samos: grant
  let s = present('edge_samos');
  let pr = caesarOf(s);
  let op = pr.opinion;
  expect(hintOf(s, 'edge_samos', /grant/)).toBe(`Augustus' opinion of you +${EDGE.saGrantCaesar}; the Aethiopians' regard for you +${EDGE.saGrantRegard}`);
  expect((EVENTS.edge_samos.text as (s: GameState) => string)(s)).toMatch(/^Augustus is wintering on Samos.*did not know who Augustus was/s);
  let text = choose(s, 'edge_samos', /grant/);
  expect(pr.opinion).toBe(op + EDGE.saGrantCaesar);
  expect(foreignOf(s, 'kush').you).toBe(EDGE.saGrantRegard);
  expect(text).toContain(`the Aethiopians' regard for you +${EDGE.saGrantRegard} (0 → ${EDGE.saGrantRegard})`);
  expect(s.player.houseHistory.at(-1)).toMatch(/^21 BC: Gaius Vibius sat in Augustus' council at Samos/);
  expect(edgeSummary(s)).toEqual(['your house stood at the edges of the world: at Samos when the Kandake\'s envoys came to Caesar, 21 BC']);
  expect(houseLine(s)).toContain('; your house stood at the edges of the world: at Samos when the Kandake\'s envoys came to Caesar, 21 BC.');
  // Samos: hold
  s = present('edge_samos');
  pr = caesarOf(s); op = pr.opinion;
  const dig = player(s).dignitas;
  text = choose(s, 'edge_samos', /hold them/);
  expect(pr.opinion).toBe(op + EDGE.saHoldCaesar);
  expect(player(s).dignitas).toBe(dig + EDGE.saHoldDig);
  expect(text).toContain(`(0 → −${-EDGE.saHoldRegard})`);
  // Thule: sail
  s = present('edge_thule');
  const learn = player(s).stats.learning;
  text = choose(s, 'edge_thule', /Sail/);
  expect(player(s).stats.learning).toBe(Math.min(25, learn + EDGE.thSailLearn));
  expect(text).toContain('Thule');
  expect(edgeSummary(s)[0]).toContain('round the north of Britain in sight of Thule, AD 84');
  // Thule: the hostages
  s = present('edge_thule');
  text = choose(s, 'edge_thule', /hostages/);
  expect(foreignOf(s, 'caledonians').you).toBe(EDGE.thHostRegard);
  expect(edgeSummary(s)[0]).toContain('in Caledonia with Agricola, AD 84');
  // the Ocean: Alexander, and the warning at its two outcomes
  s = present('edge_oceanus');
  pr = caesarOf(s); op = pr.opinion;
  expect(hintOf(s, 'edge_oceanus', /Alexander/)).toBe(`Trajan's opinion of you +${EDGE.ocAlexCaesar}`);
  text = choose(s, 'edge_oceanus', /Alexander/);
  expect(pr.opinion).toBe(op + EDGE.ocAlexCaesar);
  expect(text).toContain(`Trajan's opinion of you +${EDGE.ocAlexCaesar}`);
  const seen = new Set<number>();
  for (let seed = 1; seed <= 60 && seen.size < 2; seed++) {
    const w = present('edge_oceanus', { seed });
    w.rng = seed * 7919;
    const p = caesarOf(w); const o = p.opinion;
    choose(w, 'edge_oceanus', /cities behind/);
    seen.add(p.opinion - o);
  }
  expect([...seen].sort()).toEqual([EDGE.ocWarnCaesar, EDGE.ocWarnCaesar + EDGE.ocWarnMore].sort());
  // Philae: share
  s = present('edge_philae');
  pr = caesarOf(s); op = pr.opinion;
  expect(hintOf(s, 'edge_philae', /worship/)).toBe(`Diocletian's opinion of you +${EDGE.phShareCaesar}; Learning +${EDGE.phShareLearn}`);
  text = choose(s, 'edge_philae', /worship/);
  expect(pr.opinion).toBe(op + EDGE.phShareCaesar);
  expect(text).toContain('temples and altars for the Romans and the barbarians in common');
  expect(edgeSummary(s)[0]).toContain('with Diocletian at Philae, AD 298');
  // every hint carries a number for every effect it names
  for (const d of EDGE_DAYS) {
    const x = present(d.id);
    for (const o of EVENTS[d.id].options) expect((o.hint as (s: GameState) => string)(x), d.id).toMatch(/\d/);
  }
});

it('the echoes: the Usipi for everyone after the fleet sailed, Agricola\'s homecoming and the Euphrates for the doer', () => {
  // the fleet's day held, with the player in the ranks choosing to sail
  const s = present('edge_thule');
  extremaMonthly(s);
  choose(s, 'edge_thule', /Sail/);
  s.year = 85; s.month = 3; s.log = [];
  extremaMonthly(s);
  const usipi = s.log.find((l) => l.text.includes('Usipi'));
  expect(usipi?.text).toContain('You sailed the same sea with Agricola\'s fleet a summer after them.');
  s.month = 8; s.log = [];
  caesarOf(s).hist = 'domitian';
  extremaMonthly(s);
  expect(s.log.some((l) => l.text.startsWith('Agricola is home from Britain') && l.text.endsWith('You served under him in Caledonia.'))).toBe(true);
  // a man who was not there hears the Usipi, without his own part, and not Agricola's homecoming
  const other = at('edge_thule');
  extremaMonthly(other);
  other.year = 85; other.month = 8; other.log = [];
  extremaMonthly(other);
  expect(other.log.filter((l) => l.text.includes('Usipi')).length).toBe(1);
  expect(other.log.some((l) => l.text.includes('Usipi') && /You (sailed|served)/.test(l.text))).toBe(false);
  expect(other.log.some((l) => l.text.startsWith('Agricola is home'))).toBe(false);
  // the Euphrates: Trajan dead in 117, Hadrian reigning
  const t = present('edge_oceanus');
  extremaMonthly(t);
  choose(t, 'edge_oceanus', /Alexander/);
  t.year = 117; t.month = 9; t.log = [];
  const trajan = caesarOf(t);
  const hadrian = Object.values(t.people).find((p) => p.id !== trajan.id && p.id !== t.playerId && p.alive)!;
  trajan.alive = false; trajan.deathYear = 117; trajan.hist = 'trajan_f';
  t.princepsId = hadrian.id; hadrian.hist = 'hadrian';
  extremaMonthly(t);
  expect(t.log.some((l) => l.text.startsWith('Trajan is dead, at Selinus') && l.text.includes('You told him on the shore of the Ocean that he had gone farther than Alexander.'))).toBe(true);
  // nothing said twice
  t.year = 118; t.log = [];
  extremaMonthly(t);
  expect(t.log.length).toBe(0);
});

it('the throne after Probus goes to Carus, then Carinus, then Diocletian, and Diocletian\'s days come to him (R446)', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 7, scenario: 'decius' } as never);
  s.year = 281; s.month = 0;
  seatLaterFigures(s);
  const by = (k: string) => Object.values(s.people).find((p) => p.hist === k)!;
  for (const k of ['probus', 'carus', 'carinus', 'diocletian_r']) expect(by(k), k).toBeTruthy();
  for (const p of Object.values(s.people)) if (p.hist === 'probus' || p.offices.some((o) => o.office === 'princeps')) { p.alive = false; p.deathYear = 281; }
  s.princepsId = undefined;
  s.year = 282;
  expect(throneClaimant(s)?.hist).toBe('carus');
  by('carus').alive = false;
  s.year = 283;
  expect(throneClaimant(s)?.hist).toBe('carinus');
  by('carinus').alive = false;
  s.year = 285;
  expect(throneClaimant(s)?.hist).toBe('diocletian_r');
  // crowned, he is Diocletian to the scenes: the island of Isis in 298 and the summit at Nisibis
  const dio = by('diocletian_r');
  s.princepsId = dio.id; dio.offices.push({ office: 'princeps', year: 285 }); s.era = 'principate';
  s.year = 298; s.month = 5;
  expect(holds(s, day('edge_philae'))).toBe('yes');
  expect(hintOf(s, 'edge_philae', /give up/)).toBe(`Diocletian's opinion of you +${EDGE.phPayCaesar}`);
});
