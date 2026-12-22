// Round 544: the faults a tester of long quiet lives found: dates, who holds what, and what a choice says it gives.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/turn';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ACTIONS, mastered } from '../src/engine/actions';
import { DECISIONS } from '../src/engine/decisions';
import { birthTick, killPerson, playerDies, yearlyHealth } from '../src/engine/family';
import { heirMonthly } from '../src/engine/heir';
import { heirsElder } from '../src/engine/childState';
import { imperialMonthly } from '../src/engine/imperial';
import { contemporariesMonthly } from '../src/engine/contemporaries';
import { versuraeMonthly } from '../src/engine/versurae';
import { flavianBeats } from '../src/engine/imperialBeats';
import { houseSees } from '../src/engine/passtime';
import { addBond } from '../src/engine/bonds';
import { makePerson } from '../src/engine/newgame';
import { absMonth } from '../src/engine/courts';
import { allyHolds } from '../src/engine/foreignState';
import { CONTEMPORARIES } from '../src/data/contemporaries';
import { INTERLUDE_FIGURES } from '../src/data/interludes';
import { HIST_WARS } from '../src/data/histwars';
import { NO_NAMES } from '../src/data/historyLock';
import { player } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';

const game = (scenario: string, background: 'novus' | 'heir' = 'novus', seed = 5): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario } as Parameters<typeof createNewGame>[0]);
/** Months in which nobody answers and the player stays well, until the date. */
const until = (s: GameState, year: number, month: number): GameState => {
  while (!s.gameOver && s.year * 12 + s.month < year * 12 + month) { s.pending = []; player(s).health = 95; s.player.stress = 0; endMonth(s); }
  return s;
};
const son = (s: GameState, birthYear: number): Person => {
  const pc = player(s);
  const k = makePerson(s, { familyId: pc.familyId, gender: 'm', birthYear, birthMonth: 1, nomen: pc.nomen, cognomen: pc.cognomen, praenomen: 'Lucius', fatherId: pc.id, opinion: 60, faction: pc.faction } as Parameters<typeof makePerson>[1]);
  pc.childrenIds.push(k.id);
  return k;
};
const hist = (s: GameState, k: string) => Object.values(s.people).find((p) => p.hist === k);
const act = (id: string) => ACTIONS.find((a) => a.id === id)!;
const option = (id: string, i: number) => EVENTS[id].options[i];

describe('who is who', () => {
  it('the heir\'s son inherits from his grandfather, who is never called his father', () => {
    const s = game('catiline', 'heir');
    const old = s.people[s.sflags.heirFather];
    player(s).birthYear = s.year - 40; old.birthYear = s.year - 62;
    const boy = son(s, s.year - 20);
    s.player.heirId = boy.id;
    playerDies(s, 'of a fever');
    expect(s.playerId).toBe(boy.id);
    expect(s.sflags.heirFather).toBeUndefined();
    expect(heirsElder(s)?.id).toBe(old.id);
    killPerson(s, old, '', true);
    s.pending = [];
    heirMonthly(s);
    const pe = s.pending.find((e) => e.eventId === 'heir_inherits')!;
    option('heir_inherits', 0).effect(s, pe.ctx);
    expect(s.player.houseHistory.at(-1)).toMatch(/on the death of his grandfather/);
  });
  it('a consul who outlives his only son is not a house fallen silent', () => {
    const s = game('catiline', 'heir');
    for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId && p.id !== s.playerId && p.id !== s.sflags.heirFather) p.alive = false;
    delete s.player.heirId;
    playerDies(s, 'of a fever');
    expect(s.gameOver?.reason).toMatch(/in the lifetime of/);
  });
  it('every way out of the Aventine tells how Gaius Gracchus died', () => {
    const n = EVENTS.gg_aventine.options.length;
    let told = 0;
    for (let i = 0; i < n; i++) for (let seed = 1; seed < 7; seed++) {
      const s = game('gracchi', 'novus', seed); s.year = -121; s.month = 0;
      const out = option('gg_aventine', i).effect(s, {});
      if (!player(s).alive || s.gameOver || !out) continue;
      expect(out, String(i)).toMatch(/Gaius Gracchus gets over the bridge/); told++;
    }
    expect(told).toBeGreaterThan(n);
  });
  it('the dead hold no office, in old saves too', () => {
    const s = game('catiline');
    const c = s.people[s.magistrates.consul[0]];
    expect(c.currentOffice).toBe('consul');
    killPerson(s, c, '', true);
    expect(c.currentOffice).toBeUndefined();
    c.currentOffice = 'consul';
    yearlyHealth(s);
    expect(c.currentOffice).toBeUndefined();
    const pc = player(s), k = son(s, s.year - 20);
    pc.currentOffice = 'praetor'; s.magistrates.praetor = [...(s.magistrates.praetor ?? []), pc.id]; s.player.heirId = k.id;
    playerDies(s, 'of a fever');
    expect(pc.currentOffice).toBeUndefined();
    expect(s.magistrates.praetor).not.toContain(pc.id);
  });
  it('no man is in Rome and on a governor\'s staff at once', () => {
    const s = until(game('augustus'), game('augustus').year, 3);
    s.player.inRome = true;
    s.player.post = { id: 'praef_vigilum', since: absMonth(s), until: absMonth(s) + 12, merit: 50 } as GameState['player']['post'];
    expect(act('seek_staff_post').blocked!(s)).toMatch(/post under the emperor/);
    s.player.staffPost = { governorId: s.magistrates.consul[0], province: 'asia', role: 'legate', untilYear: s.year + 1 } as GameState['player']['staffPost'];
    s.player.inRome = false; s.era = 'republic'; s.princepsId = undefined;
    imperialMonthly(s); // no emperor: the post lapses
    expect(s.player.post).toBeUndefined();
    expect(s.player.inRome).toBe(false);
  });
  it('a woman whose child was exposed bears no other within the year', () => {
    const s = game('catiline');
    const pc = player(s), w = makePerson(s, { familyId: pc.familyId, gender: 'f', birthYear: s.year - 24, birthMonth: 1, nomen: 'Fulvia', cognomen: '', opinion: 60, faction: pc.faction } as Parameters<typeof makePerson>[1]);
    pc.spouseId = w.id; w.spouseId = pc.id;
    const k = son(s, s.year); k.motherId = w.id; k.birthMonth = s.month; w.childrenIds.push(k.id);
    const ev = Object.values(EVENTS).find((e) => e.options.some((o) => /exposed at the milk column/.test(o.label)))!;
    const i = ev.options.findIndex((o) => /exposed at the milk column/.test(o.label));
    ev.options[i].effect(s, { id: k.id, pid: k.id, childId: k.id, kid: k.id });
    expect(s.people[k.id]).toBeUndefined();
    const born = () => { const n = Object.keys(s.people).length; for (let j = 0; j < 300; j++) birthTick(s); return Object.keys(s.people).length - n; };
    expect(born()).toBe(0);
    s.year++; s.month = 11;
    expect(born()).toBeGreaterThan(0);
  });
});

describe('dates', () => {
  it('Postumius, killed in the Litana forest, is not announced as next year\'s consul', () => {
    expect(NO_NAMES[-215]).toMatch(/^L\. Postumius Albinus is dead/); // the news is of his death, never of his election
    const s = until(game('hannibal'), -215, 4);
    expect(s.log.filter((l) => l.year === -215 && /Postumius/.test(l.text) && /elected for/.test(l.text))).toEqual([]);
  }, 60_000);
  it('men whose deaths a dated scene depends on die in their month', () => {
    const all = [...Object.values(CONTEMPORARIES).flat(), ...Object.values(INTERLUDE_FIGURES).flat()] as unknown as { key: string; deathMonth?: number }[];
    const month = (k: string) => all.find((f) => f.key === k)?.deathMonth;
    const want = { marcellus: 9, strabo: 9, saturninus: 11, glaucia: 11, corbulo: 1, tigellinus: 1, otho: 3, vitellius: 11, vespasian: 5, titus: 8, pliny_e: 7, claudius_g: 7, constantine_y: 4 };
    for (const [k, m] of Object.entries(want)) expect(month(k), k).toBe(m);
  });
  it('Sertorius lives until the war tells his murder, and dies of it', () => {
    const s = game('catiline'); s.year = -74; s.month = 5;
    const f = Object.values(CONTEMPORARIES).flat().find((x) => x.key === 'sertorius')!;
    const p = makePerson(s, { familyId: Object.keys(s.families).find((k) => k !== s.playerFamilyId)!, gender: 'm', birthYear: f.born, nomen: 'Sertorius', cognomen: '', praenomen: 'Quintus', opinion: 0, faction: 'populares' } as Parameters<typeof makePerson>[1]);
    p.hist = 'sertorius';
    s.world.wars.push({ id: 'wx', hist: 'sertorius', name: 'Sertorius', province: 'hispania' } as GameState['world']['wars'][number]);
    s.year = -72; s.month = 11;
    contemporariesMonthly(s); expect(p.alive).toBe(true);
    s.sflags.hwc_sertorius_perperna = 'won';
    contemporariesMonthly(s); expect(p.alive).toBe(false);
  });
  it('the raid over the frozen Danube is in winter, and Caesar sails in August, when the Britons take the field', () => {
    const chapters = Object.values(HIST_WARS).flatMap((w) => w.chapters);
    expect(chapters.find((c) => c.id === 'winter_raid')).toMatchObject({ year: 102, month: 1 });
    expect(chapters.find((c) => c.id === 'britannia')).toMatchObject({ year: -55, month: 7 });
    const ally = Object.values(HIST_WARS).flatMap((w) => w.allies ?? []).find((a) => a.power === 'britons')!;
    const s = game('catiline'); s.sflags.hwc_gaul_sambre = 'won'; s.year = -55;
    const holds = (m: number) => { s.month = m; return allyHolds(s, { hist: 'gaul' } as GameState['world']['wars'][number], ally); };
    expect(holds(6)).toBe(false); expect(holds(7)).toBe(true);
  });
  it('Vesuvius bursts once, and the elder Pliny dies of it', () => {
    const s = until(game('nero'), 69, 0);
    s.year = 79; s.month = 7; s.flags.fourEmperors = 1; s.flags.feStep = 6;
    const pliny = hist(s, 'pliny_e')!; expect(pliny.alive).toBe(true);
    s.log = [];
    versuraeMonthly(s); flavianBeats(s);
    expect(s.log.filter((l) => /Vesuvius erupts/.test(l.text))).toHaveLength(1);
    expect(s.log.filter((l) => /sailed into the cloud/.test(l.text))).toHaveLength(1);
    expect(pliny.alive).toBe(false);
  });
  it('news dated ahead goes under its month: the log runs in order', () => {
    const s = game('catiline', 'novus', 3); s.player.inRome = true;
    for (let m = 0; m < 30; m++) {
      s.pending = []; player(s).health = 95; s.player.stress = 0;
      if (m === 3) s.log.push({ year: s.year, month: s.month + 1, text: 'Tomorrow', kind: 'politics' });
      endMonth(s);
      const at = s.log.map((l) => l.year * 12 + l.month);
      expect(at).toEqual([...at].sort((a, b) => a - b));
    }
  }, 60_000);
});

describe('what a choice says', () => {
  it('games you give are a scene, not something the household sees to', () => expect(houseSees('munera')).toBeUndefined());
  it('a debtor with nothing is not told that he pays a negative sum', () => {
    const s = game('catiline'); s.player.money = -500;
    const pid = s.magistrates.consul[0];
    s.player.debts = [{ personId: pid, amount: 9000, due: absMonth(s) }];
    const o = EVENTS.debt_gate.options[1];
    expect(o.hint!(s, { pid })).not.toMatch(/−-|−0/);
    expect(o.effect(s, { pid })).toMatch(/debt stands/);
    expect(s.player.money).toBe(-500);
  });
  it('the purple states its dignitas', () => {
    const s = game('nero');
    const c = { rival: s.magistrates.consul[0] };
    s.people[s.playerId].offices.push({ office: 'consul', year: s.year - 2 }); // only a man of standing is hailed (R545e)
    expect(option('court_plot', 0).hint!(s, {})).toMatch(/dignitas \+250 instead/);
    expect(option('purple_contested', 0).hint!(s, c)).toMatch(/dignitas \+150/);
    expect(option('purple_contested', 1).hint!(s, c)).toMatch(/dignitas \+150/);
  });
  it('speaking against, asked first, states the same gains as speaking for', () => {
    const s = game('catiline');
    s.senate.motion ??= { id: 'm', title: 'x', kind: 'law', support: { optimates: 0.5, populares: 0.5, moderates: 0.5 }, debate: [] } as unknown as GameState['senate']['motion'];
    for (const i of [0, 1]) expect(option('sententia_first', i).hint!(s, {})).toMatch(/dignitas \+3 and influence \+2 \(twice/);
  });
  it('a son of skill 10 or more is not said to learn, and never forgets', () => {
    const s = game('catiline'), k = son(s, s.year - 17), d = DECISIONS.find((x) => x.id === 'tirocinium_fori')!;
    k.stats.oratory = 12; k.opinion = 97;
    const out = d.run(s, k.id);
    expect(k.stats.oratory).toBe(12);
    expect(out).not.toMatch(/oratory \+1/); expect(out).toMatch(/opinion of you \+3/);
    k.stats.oratory = 4;
    expect(d.run(s, k.id)).toMatch(/oratory \+1/);
  });
  it('a quiet choice says what happened even when there is no stress to lose', () => {
    const s = game('catiline'); s.player.stress = 0;
    expect(option('birth', 1).effect(s, { male: 1 })).not.toBe('');
    expect(option('child_friend_dinner', 1).effect(s, {})).not.toBe('');
    for (let i = 0; i < 30; i++) expect(option('child_omen', 1).effect(s, {})).not.toBe('');
    s.flags.withdrawn = 1;
    expect(option('exile_ends', 0).effect(s, {})).not.toBe('');
  });
  it('an oath already broken is not broken twice', () => {
    const s = game('catiline'), fid = s.magistrates.consul[0];
    for (const [id, i] of [['oath_ruin', 2], ['oath_truth', 2]] as const) {
      s.player.bonds = [];
      expect(option(id, i).hint!(s, { fid })).not.toMatch(/oath is broken|dignitas/);
      addBond(s, 'amicitia', fid, 'the oath');
      expect(option(id, i).hint!(s, { fid })).toMatch(/oath is broken/);
    }
  });
  it('a master is shown no odds of learning', () => {
    const s = game('catiline');
    for (const k of ['oratory', 'martial', 'learning', 'stewardship', 'intrigue'] as const) player(s).stats[k] = 19;
    expect(mastered(s, 'learning')).toBe(true);
    for (const id of ['study_philosophy', 'manage_estates', 'cultivate_informants']) {
      expect(act(id).odds!(s), id).toBeUndefined();
      expect(act(id).gain!(s), id).toMatch(/You are a master/);
    }
    for (const k of ['learning', 'stewardship', 'intrigue'] as const) player(s).stats[k] = 3;
    for (const id of ['study_philosophy', 'manage_estates', 'cultivate_informants']) expect(act(id).odds!(s), id).toBeGreaterThan(0.05);
  });
  it('banquets, games and gifts to a rival state what they cost', () => {
    const s = game('catiline'); s.player.money = 900_000; s.player.inRome = true;
    const f = Object.values(s.families).find((x) => !x.isPlayer)!;
    expect(act('banquet').run(s, f.id)).toMatch(/Money −|−[\d,]+ den/i);
    expect(act('private_games').run(s, '0')).toMatch(/Money −|−[\d,]+ den/i);
    s.sflags.nemesis = f.id; f.relation = -60;
    expect(act('feud_reconcile').run(s)).toMatch(/Money −|−[\d,]+ den/i);
  });
  it('Fabius keeps the Latins, not every ally; Crassus does not meet his desert in 54 BC', () => {
    const c = HIST_WARS.find((w) => w.id === 'hannibal')!.chapters.find((x) => x.id === 'delay')!;
    expect(c.news.join(' ')).not.toMatch(/the allies stay loyal|Capua opens/);
    expect(HIST_WARS.find((w) => w.id === 'carrhae')!.chapters.find((x) => x.id === 'desert')!.npcNews!.join(' ')).not.toMatch(/desert|guide/);
  });
});
