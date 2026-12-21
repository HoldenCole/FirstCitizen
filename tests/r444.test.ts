// Round 444: Rome and the Temple at Jerusalem. Pompey before the curtain (63 BC), Gaius' statue at Tiberias (AD 40) and
// the furrow of Aelia Capitolina (AD 130): each once, in its year, a scene for a man who is there and a line for anyone
// else (in 63 BC the world's news, which a man at the curtain is not told again); the choices do what their hints say;
// and the echoes come when history's men die or the war comes.
import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { TEMPLE_DAYS, HIER, hierosolymaMonthly, holds, there } from '../src/engine/hierosolyma';
import { exterus } from '../src/engine/exteri';
import { enlist } from '../src/engine/soldierState';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const day = (id: string) => TEMPLE_DAYS.find((d) => d.id === id)!;
const pompey = (s: GameState) => Object.values(s.people).find((p) => p.hist === 'pompey' || p.hist === 'pompey_m')!;

/** The day's year and month: a senator of 40 in Rome, no wars, no posts. Under the Principate the reigning Caesar is
 *  given the day's history key; in 63 BC Pompey lives and Lucullus' war is behind him. */
function at(id: string, opt: { age?: number; seed?: number } = {}): GameState {
  const d = day(id);
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: opt.seed ?? 5, scenario: d.year < 0 ? 'catiline' : 'nero' } as never);
  s.year = d.year; s.month = d.month;
  s.world.wars = [];
  if (d.year > 0) {
    s.era = 'principate';
    const pr = s.people[s.princepsId!];
    pr.hist = d.caesar!; pr.alive = true; pr.opinion = 0;
  } else {
    const p = pompey(s);
    p.alive = true; p.opinion = 0;
    delete s.foreign?.judaea?.gone;
  }
  const pc = player(s);
  pc.birthYear = d.year - (opt.age ?? 40); pc.birthMonth = 0; pc.senator = true; pc.exiled = false; pc.alive = true;
  pc.dignitas = 40; pc.health = 80;
  s.player.inRome = true; s.player.money = 10_000; s.player.stress = 30;
  s.player.command = undefined; s.player.post = undefined; s.player.staffPost = undefined; s.player.soldier = undefined;
  s.pending = []; s.log = [];
  return s;
}
/** The same man serving in a province: in the ranks, or as a legion's legate. */
function serving(id: string, how: 'ranks' | 'post', prov = 'syria'): GameState {
  const s = at(id);
  if (how === 'ranks') enlist(s, prov);
  else { s.player.inRome = false; s.player.post = { id: 'leg_legionis', since: s.year - 1, until: s.year + 2, merit: 0, province: prov }; }
  return s;
}

it('each day comes once, in its year, to a man who is there, and a man in Rome hears a line', () => {
  const cases: [string, GameState][] = [
    ['hier_pompeius', serving('hier_pompeius', 'ranks', 'asia')],
    ['hier_petronius', serving('hier_petronius', 'post')],
    ['hier_aelia', serving('hier_aelia', 'ranks')],
  ];
  for (const [id, s] of cases) {
    const d = day(id);
    expect(holds(s, d), id).toBe(true);
    expect(there(s, d), id).toBe(true);
    hierosolymaMonthly(s);
    expect(s.pending.map((p) => p.eventId), id).toEqual([id]);
    expect(EVENTS[id].valid!(s, {}), id).toBe(true);
    s.pending = [];
    s.month = 11; hierosolymaMonthly(s);
    expect(s.pending.length, id).toBe(0);
    // a month early, nothing
    const early = at(id);
    early.month = d.month - 1;
    hierosolymaMonthly(early);
    expect(early.pending.length + early.log.length, id).toBe(0);
  }
  // the man in Rome: no scene; under the Principate a line, in 63 BC the world's news later (not marked as told)
  for (const d of TEMPLE_DAYS) {
    const s = at(d.id);
    expect(there(s, d), d.id).toBe(false);
    hierosolymaMonthly(s);
    expect(s.pending.length, d.id).toBe(0);
    if (d.away) expect(s.log.some((l) => l.text === d.away), d.id).toBe(true);
    else expect(s.flags.fn_pompey_temple, d.id).toBeUndefined();
  }
});

it('who is there: the eastern armies in 63 BC, posts in Syria in AD 40, Syria or Caesar\'s company in AD 130', () => {
  // 63 BC: a legion's legate in Syria, a soldier in Cilicia; not a governor with his own command, not a man in Gaul
  expect(there(serving('hier_pompeius', 'post'), day('hier_pompeius'))).toBe(true);
  expect(there(serving('hier_pompeius', 'ranks', 'cilicia'), day('hier_pompeius'))).toBe(true);
  expect(there(serving('hier_pompeius', 'ranks', 'gallia_transalpina'), day('hier_pompeius'))).toBe(false);
  const gov = at('hier_pompeius');
  gov.player.command = { province: 'syria' } as never;
  expect(there(gov, day('hier_pompeius'))).toBe(false);
  // Pompey dead, or Lucullus' war still burning without its last battle: no Temple day
  const dead = serving('hier_pompeius', 'post');
  pompey(dead).alive = false;
  expect(holds(dead, day('hier_pompeius'))).toBe(false);
  const burning = serving('hier_pompeius', 'post');
  burning.sflags.hw_lucullus = String(-74);
  burning.world.wars = [{ id: 'w1', name: 'Mithridates and Tigranes', province: 'asia', enemyStrength: 80, startedYear: -74, progress: 0, severity: 3, hist: 'lucullus' } as never];
  expect(holds(burning, day('hier_pompeius'))).toBe(false);
  // AD 40: the ranks do not sit in the legate's council; another Caesar, no statue
  expect(there(serving('hier_petronius', 'ranks'), day('hier_petronius'))).toBe(false);
  const other = serving('hier_petronius', 'post');
  other.people[other.princepsId!].hist = 'claudius_e';
  expect(holds(other, day('hier_petronius'))).toBe(false);
  // AD 130: a senator in Hadrian's favour goes with him from Rome; one out of favour does not
  const fav = at('hier_aelia');
  fav.people[fav.princepsId!].opinion = 30;
  expect(there(fav, day('hier_aelia'))).toBe(true);
  expect(there(at('hier_aelia'), day('hier_aelia'))).toBe(false);
  // too young
  const boy = serving('hier_aelia', 'ranks');
  player(boy).birthYear = 130 - 15;
  expect(there(boy, day('hier_aelia'))).toBe(false);
});

it('the man at the curtain is not told the world\'s line again', () => {
  const s = serving('hier_pompeius', 'ranks', 'syria');
  hierosolymaMonthly(s);
  expect(s.flags.fn_pompey_temple).toBe(-63);
});

/** Pick option i and return the result text. */
function choose(s: GameState, id: string, i: number): string {
  return EVENTS[id].options[i].effect(s, {}) as string;
}

it('each answer at the curtain does what its hint says', () => {
  // in: Pompey +4, Learning +1, the Jews' regard −8
  let s = serving('hier_pompeius', 'post');
  const learn = player(s).stats.learning;
  let txt = choose(s, 'hier_pompeius', 0);
  expect(EVENTS.hier_pompeius.options[0].hint!(s, {})).toMatch(/Pompey's opinion of you \+4; Learning \+1; the Jews' regard for you −8/);
  expect(pompey(s).opinion).toBe(HIER.inPompey);
  expect(player(s).stats.learning).toBe(Math.min(25, learn + 1));
  expect(s.foreign!.judaea!.you).toBe(HIER.inRegard);
  expect(txt).toMatch(/no statue, no altar, no god/);
  expect(s.sflags.hierPompey).toBe(`in|${s.playerId}`);
  // out: regard +8, dignitas +1, Hyrcanus in the record
  s = serving('hier_pompeius', 'post');
  const dig = player(s).dignitas;
  txt = choose(s, 'hier_pompeius', 1);
  expect(s.foreign!.judaea!.you).toBe(HIER.outRegard);
  expect(player(s).dignitas).toBe(dig + HIER.outDig);
  expect(exterus(s, 'judaea', 'Hyrcanus II')?.role).toBe('met');
  expect(txt).toMatch(/The Jews' regard for you \+8 \(0 → 8\)/);
  // coin: an intrigue check either way moves Pompey by the hint's numbers
  for (let seed = 1; seed <= 6; seed++) {
    s = serving('hier_pompeius', 'post');
    s.rng = seed * 7919;
    choose(s, 'hier_pompeius', 2);
    expect([HIER.coinPompey, HIER.coinFail]).toContain(pompey(s).opinion);
    expect(s.sflags.hierPompey).toBe(`coin|${s.playerId}`);
  }
});

it('each answer at Tiberias and at Aelia does what its hint says', () => {
  // write: dignitas +2, Caesar −4 or −12
  for (let seed = 1; seed <= 6; seed++) {
    const s = serving('hier_petronius', 'post');
    s.rng = seed * 104729;
    const dig = player(s).dignitas;
    choose(s, 'hier_petronius', 0);
    expect(player(s).dignitas).toBe(dig + HIER.writeDig);
    expect([HIER.writeCaesar, HIER.writeCaesar + HIER.writeMore]).toContain(s.people[s.princepsId!].opinion);
  }
  // obey: Caesar +5, stress +3
  let s = serving('hier_petronius', 'post');
  choose(s, 'hier_petronius', 1);
  expect(s.people[s.princepsId!].opinion).toBe(HIER.obeyCaesar);
  expect(s.player.stress).toBe(30 + HIER.obeyStress);
  // slow: dignitas +1 and stress −2, or Caesar −6
  for (let seed = 1; seed <= 6; seed++) {
    s = serving('hier_petronius', 'post');
    s.rng = seed * 15485863;
    choose(s, 'hier_petronius', 2);
    const ok = s.sflags.hierStatue.startsWith('slow');
    if (ok) expect(s.player.stress).toBe(30 + HIER.slowStress);
    else expect(s.people[s.princepsId!].opinion).toBe(HIER.slowFail);
  }
  // Aelia: praise +5; warn dignitas +2 and Hadrian −5 or −12; arms +3 and dignitas +2, or nothing
  s = serving('hier_aelia', 'ranks');
  expect(EVENTS.hier_aelia.options[0].hint!(s, {})).toBe(`Hadrian's opinion of you +${HIER.praiseCaesar}`);
  choose(s, 'hier_aelia', 0);
  expect(s.people[s.princepsId!].opinion).toBe(HIER.praiseCaesar);
  s = serving('hier_aelia', 'ranks');
  choose(s, 'hier_aelia', 1);
  expect([HIER.warnCaesar, HIER.warnCaesar + HIER.warnMore]).toContain(s.people[s.princepsId!].opinion);
  for (let seed = 1; seed <= 6; seed++) {
    s = serving('hier_aelia', 'ranks');
    s.rng = seed * 2147483;
    const dig = player(s).dignitas;
    const txt = choose(s, 'hier_aelia', 2);
    if (s.sflags.hierAelia.startsWith('arms')) {
      expect(player(s).dignitas).toBe(dig + HIER.armsDig);
      expect(s.people[s.princepsId!].opinion).toBe(HIER.armsCaesar);
    } else {
      expect(player(s).dignitas).toBe(dig);
      expect(txt).toMatch(/send them back to the smiths/);
    }
  }
});

it('the echoes: Pompey\'s death and the psalm, the letter that came too late, the rising and its end', () => {
  // the psalm, to the man who went in behind him
  let s = serving('hier_pompeius', 'post');
  choose(s, 'hier_pompeius', 0);
  s.year = -48; s.month = 9; s.log = [];
  const p = pompey(s);
  p.alive = false; p.deathYear = -48;
  hierosolymaMonthly(s);
  expect(s.log.some((l) => /trampled it in their sandals/.test(l.text) && /You went into the sanctuary behind him/.test(l.text))).toBe(true);
  // not to a man who never stood there
  s = at('hier_pompeius');
  s.year = -48; s.month = 9;
  pompey(s).alive = false; pompey(s).deathYear = -48;
  hierosolymaMonthly(s);
  expect(s.log.some((l) => /psalm/.test(l.text))).toBe(false);
  // Gaius: the letter came twenty-seven days after the news
  s = serving('hier_petronius', 'post');
  choose(s, 'hier_petronius', 1);
  s.year = 41; s.month = 4; s.log = [];
  const g = s.people[s.princepsId!];
  g.alive = false; g.deathYear = 41;
  hierosolymaMonthly(s);
  expect(s.log.some((l) => /twenty-seven days/.test(l.text) && /counselled the legate to obey/.test(l.text))).toBe(true);
  // the rising, to everyone once the colony was founded, with the doer's part only for him
  s = serving('hier_aelia', 'ranks');
  hierosolymaMonthly(s);
  choose(s, 'hier_aelia', 1);
  s.year = 132; s.month = 6; s.log = [];
  hierosolymaMonthly(s);
  expect(s.log.some((l) => /Son of the Star/.test(l.text) && /temple on the hill meant war/.test(l.text))).toBe(true);
  s.year = 135; s.month = 10; s.log = [];
  hierosolymaMonthly(s);
  expect(s.log.some((l) => /I and the legions are in health/.test(l.text))).toBe(true);
  const away = at('hier_aelia');
  hierosolymaMonthly(away);
  away.year = 132; away.month = 7; away.log = [];
  hierosolymaMonthly(away);
  const line = away.log.find((l) => /Son of the Star/.test(l.text));
  expect(line?.text).not.toMatch(/You |of your house/);
  // no founding (another Caesar in 130), no rising
  const alt = at('hier_aelia');
  alt.people[alt.princepsId!].hist = 'trajan';
  hierosolymaMonthly(alt);
  alt.year = 132; alt.month = 7;
  hierosolymaMonthly(alt);
  expect(alt.log.some((l) => /Son of the Star/.test(l.text))).toBe(false);
});
