// Round 543b: eight famous events lived in scenes (change 5 of the historian's review). Each is played through real
// months by the men who were there and by a man who was not: every scene comes in its own month, in order and once, the
// old line of news is not told to a man who saw the day, and nothing comes when history has left its rails.
import { describe, expect, it } from 'vitest';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { enlist } from '../src/engine/soldierState';
import { governorOf } from '../src/engine/provstate';
import { addYears } from '../src/engine/util';
import type { Background, GameState } from '../src/engine/types';

type Who = 'senator' | 'city' | 'boy' | { ranks: string } | { staff: string };
interface Run { sc: string; who: Who; until: [number, number]; pick?: Record<string, number>; seed?: number; bg?: Background; keep?: (s: GameState) => void; from?: [number, number] }

const person = (s: GameState, key: string) => Object.values(s.people).find((p) => p.hist === key);
function setUp(s: GameState, who: Who): void {
  const pc = s.people[s.playerId];
  pc.birthYear = addYears(s.year, who === 'boy' ? -13 : who === 'senator' ? -42 : -25);
  pc.health = 100; pc.exiled = false; s.player.stress = 0;
  delete s.player.trial; delete s.player.candidacy; delete s.flags.exileUntil;
  pc.senator = who === 'senator';
  for (const k of ['cmIter', 'cmWho', 'capt', 'captId']) delete s.sflags[k];
  if (typeof who === 'string') {
    s.player.inRome = true; delete s.player.soldier; delete s.player.staffPost; delete s.player.command; delete s.player.post;
    delete s.sflags.abroadMission; // nobody sends him anywhere
    s.player.money = Math.max(s.player.money, 60_000);
  } else if ('ranks' in who) {
    s.player.inRome = false; delete s.player.staffPost; delete s.player.command; delete s.player.post;
    if (s.player.soldier) s.player.soldier.province = who.ranks; else enlist(s, who.ranks);
    pc.currentOffice = undefined;
  } else {
    s.player.inRome = false; delete s.player.soldier; delete s.player.command; delete s.player.post;
    const g = Object.values(s.people).find((p) => p.alive && p.senator && p.id !== s.playerId && !p.hist)!;
    s.player.staffPost = { governorId: (governorOf(s, who.staff) ?? g).id, province: who.staff, role: 'tribune', untilYear: addYears(s.year, 2) } as never;
  }
}
const mine = /^hg_(bib|cic|tri|cap|bed|syr|arc|ant)_/;
/** Play to the end of the month `until`; answers `pick`, or the first open option that cannot kill him. Every hint is read. */
function play(r: Run): { s: GameState; seen: string[]; ids: string[] } {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: r.bg ?? 'nobilis', seed: r.seed ?? 5, scenario: r.sc });
  const seen: string[] = [], me = s.playerId, end = r.until[0] * 12 + r.until[1];
  for (let m = 0; m < 12 * 40 && s.year * 12 + s.month <= end && !s.gameOver && s.playerId === me; m++) {
    setUp(s, r.who); r.keep?.(s);
    for (let k = 0; k < 40 && s.pending.length && s.playerId === me; k++) {
      const pe = s.pending[0], ev = EVENTS[pe.eventId];
      if (ev.valid && !ev.valid(s, pe.ctx)) { s.pending.shift(); continue; }
      if (mine.test(pe.eventId)) seen.push(`${pe.eventId},${s.year},${s.month}`);
      const open = ev.options.map((o, i) => ({ o, i, h: o.hint?.(s, pe.ctx) ?? '' })).filter(({ o }) => !o.blocked?.(s, pe.ctx));
      const want = r.pick?.[pe.eventId];
      if (want !== undefined) expect(open.map((x) => x.i), `${pe.eventId} option ${want}`).toContain(want);
      // a man who is to be in Rome on the day goes on no embassy the month before it
      const stays = r.who === 'senator' || r.who === 'city', goes = (x: (typeof open)[number]): boolean => stays && /^(Accept, and go|Sail with the envoys)/.test(x.o.label);
      const i = want ?? (open.find((x) => !/% you die/.test(x.h) && !goes(x)) ?? open[0]).i;
      const n = s.pending.length;
      resolveEvent(s, i);
      if (s.pending.length === n && s.pending[0] === pe) s.pending.shift();
      s.people[me].exiled = false;
    }
    if (s.playerId === me && !s.gameOver) { setUp(s, r.who); r.keep?.(s); }
    endMonth(s);
  }
  // a fever on the road is no part of what is tested: the same life again, on other dice
  if (!s.people[me].alive && (r.seed ?? 5) < 400) return play({ ...r, seed: (r.seed ?? 5) + 100 });
  expect(new Set(seen).size).toBe(seen.length);
  return { s, seen, ids: seen.map((x) => x.split(',')[0]) };
}
const told = (s: GameState, re: RegExp): number => s.log.filter((l) => re.test(l.text)).length;

describe('the consulship of Julius and Caesar', () => {
  it('a senator hears Cato, sees the basket, swears, and Bibulus remembers him eight years on', () => {
    const { s, seen } = play({ sc: 'catiline', who: 'senator', until: [-51, 6], pick: { hg_bib_basket: 0, hg_bib_syria: 1 } });
    expect(seen.filter((x) => x.startsWith('hg_bib'))).toEqual(['hg_bib_cato,-59,2', 'hg_bib_basket,-59,2', 'hg_bib_oath,-59,2', 'hg_bib_walls,-59,6', 'hg_bib_last,-59,11', 'hg_bib_syria,-51,5']);
    expect(told(s, /rods broken|basket of dung/)).toBe(0); // the line of news is not told to the man who saw it
  });
  it('a man outside the House has the queue for the Campanian land', () => {
    const { ids } = play({ sc: 'catiline', who: 'city', until: [-58, 0], pick: { hg_bib_basket: 1, hg_bib_land: 2 } });
    expect(ids.filter((x) => x.startsWith('hg_bib'))).toEqual(['hg_bib_basket', 'hg_bib_land', 'hg_bib_walls', 'hg_bib_last']);
  });
  it('a soldier far away hears it once', () => {
    const { s, ids } = play({ sc: 'catiline', who: { ranks: 'syria' }, until: [-58, 0], bg: 'miles' });
    expect(ids.filter((x) => x.startsWith('hg_bib'))).toEqual([]);
    expect(told(s, /basket of dung/)).toBe(1);
  });
  it('not without Bibulus, nor under a usurper', () => {
    const dead = play({ sc: 'catiline', who: 'senator', until: [-58, 0], keep: (s) => { const b = person(s, 'bibulus'); if (b) b.alive = false; } });
    expect(dead.ids.filter((x) => x.startsWith('hg_bib'))).toEqual([]);
    const crowned = play({ sc: 'catiline', who: 'senator', until: [-58, 0], keep: (s) => { if (s.year >= -60 && s.year < -57) s.princepsId = person(s, 'crassus')!.id; } });
    expect(crowned.ids.filter((x) => /^hg_(bib|cic)/.test(x))).toEqual([]);
  });
});

describe('Cicero driven out and brought home', () => {
  it('the clothes, the house, the gate, the stones; the books he kept come home', () => {
    const { s, seen } = play({ sc: 'catiline', who: 'city', until: [-56, 0], pick: { hg_cic_house: 0, hg_cic_capena: 0 } });
    expect(seen.filter((x) => x.startsWith('hg_cic'))).toEqual(['hg_cic_dress,-58,2', 'hg_cic_house,-58,2', 'hg_cic_capena,-57,8', 'hg_cic_stones,-57,10']);
    expect(told(s, /burned his house on the Palatine|on its shoulders/)).toBe(0);
    expect(person(s, 'cicero')!.exiled).toBeFalsy();
  });
  it('the senator who voted on the Nones has Clodius at the door between the two', () => {
    const order: string[] = [];
    const { s } = play({ sc: 'catiline', who: 'senator', seed: 7, until: [-57, 11], pick: { cat_election: 1, cat_laeca: 2, cat_oration: 0, catiline_debate: 0, cat_clodius_enemy: 1 }, keep: (g) => { for (const e of g.pending) if (g.year === -58 && g.month === 2 && !order.includes(e.eventId)) order.push(e.eventId); } });
    expect(order.filter((x) => /^(hg_cic|cat_clod)/.test(x))).toEqual(['hg_cic_dress', 'cat_clodius_enemy', 'hg_cic_house']);
    expect(s.flags.hn_cicero_exile).toBeDefined(); // he is gone from Rome in this game too, and comes back
    expect(person(s, 'cicero')!.exiled).toBeFalsy();
  });
  it('on the staff in Macedonia he is the guest at the quaestor\'s house; in Spain he is a line of news', () => {
    const a = play({ sc: 'catiline', who: { staff: 'macedonia' }, until: [-57, 11] });
    expect(a.ids.filter((x) => x.startsWith('hg_cic'))).toEqual(['hg_cic_plancius']);
    const b = play({ sc: 'catiline', who: { staff: 'hispania_citerior' }, until: [-57, 11] });
    expect(b.ids.filter((x) => x.startsWith('hg_cic'))).toEqual([]);
    expect(told(b.s, /burned his house on the Palatine/)).toBe(1); expect(told(b.s, /on its shoulders/)).toBe(1);
  });
});

describe('Pompey\'s third triumph', () => {
  it('the boards, the birthday, the hole in the wall; the prince who was given water remembers', () => {
    const { s, seen } = play({ sc: 'catiline', who: 'senator', until: [-60, 6], pick: { hg_tri_birthday: 0, hg_tri_wall: 0 } });
    expect(seen).toEqual(['hg_tri_boards,-61,8', 'hg_tri_birthday,-61,8', 'hg_tri_wall,-60,5']);
    expect(told(s, /Pompey triumphs for two days/)).toBe(0);
    expect(EVENTS.vis_tigranes.text(s, {})).toMatch(/You gave the prince water once/);
  });
  it('a man who served in the East may march; one who did not is not asked', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'miles', seed: 5, scenario: 'catiline' });
    const march = EVENTS.hg_tri_boards.options[0];
    s.player.journeys = [];
    expect(march.hidden!(s, {})).toBe(true);
    s.player.journeys = [{ y: -65, m: 3, place: 'syria', what: 'ranks', by: s.playerId }];
    expect(march.hidden!(s, {})).toBe(false);
  });
  it('in Gaul it is one line of news', () => {
    const { s, seen } = play({ sc: 'catiline', who: { staff: 'gallia_cisalpina' }, until: [-60, 6] });
    expect(seen).toEqual([]);
    expect(told(s, /Pompey triumphs for two days/)).toBe(1);
  });
});

describe('the Capitol burning', () => {
  it('up in the rain, out in linen, and Domitian remembers who was behind him', () => {
    let full = 0;
    for (const seed of [3, 5, 8]) {
      const { s, seen } = play({ sc: 'nero', who: 'city', seed, until: [82, 6], pick: { hg_cap_dagger: 2, hg_cap_hill: 1 } });
      const cap = seen.filter((x) => x.startsWith('hg_cap'));
      if (cap.length < 2) continue; // history left its course before that winter
      expect(cap.slice(0, 2)).toEqual(['hg_cap_dagger,69,11', 'hg_cap_hill,69,11']);
      if (cap.length < 5) continue; // he died on the hill, or later
      full++;
      expect(cap.slice(2, 4)).toEqual(['hg_cap_streets,69,11', 'hg_cap_stone,70,5']);
      expect(cap[4]).toMatch(/^hg_cap_custos,8[23],/);
      expect(told(s, /fight their way into Rome/)).toBe(0);
    }
    expect(full).toBeGreaterThan(0);
  });
  it('the man who slept at home sees the hill from the street, and may still go up', () => {
    const { ids, s } = play({ sc: 'nero', who: 'city', seed: 2, until: [70, 1], pick: { hg_cap_dagger: 0, fe_capitol: 0 } });
    expect(ids.filter((x) => x.startsWith('hg_cap')).slice(0, 2)).toEqual(['hg_cap_dagger', 'hg_cap_hill']);
    expect(told(s, /Vitellius is found hiding/)).toBe(0);
  });
  it('from the Danube it is news', () => {
    const { ids, s } = play({ sc: 'nero', who: { ranks: 'pannonia' }, seed: 3, until: [70, 1], bg: 'miles' });
    expect(ids.filter((x) => x.startsWith('hg_cap'))).toEqual([]);
    expect(told(s, /Vitellius is found hiding/)).toBe(1);
  });
});

describe('Bedriacum, from its different sides', () => {
  const nero = { sc: 'nero', seed: 3, until: [70, 0] as [number, number] };
  const bed = (ids: string[]) => ids.filter((x) => x.startsWith('hg_bed'));
  it('with Otho: the field, then his last night, and the news is not told again', () => {
    const { ids, s } = play({ ...nero, who: 'city', pick: { fe_bedriacum: 0, hg_bed_field: 1 } });
    expect(bed(ids)).toEqual(['hg_bed_field', 'hg_bed_brixellum', 'hg_bed_agrestis']);
    expect(told(s, /beat Otho's army at Bedriacum/)).toBe(0);
  });
  it('with the Senate at Mutina, or at the games in Rome', () => {
    expect(bed(play({ ...nero, who: 'senator', pick: { fe_bedriacum: 1 } }).ids)).toEqual(['hg_bed_mutina', 'hg_bed_agrestis']);
    expect(bed(play({ ...nero, who: 'city', pick: { fe_bedriacum: 2 } }).ids)).toEqual(['hg_bed_ceres', 'hg_bed_agrestis']);
  });
  it('a soldier of the Rhine has the first battle, and one of the Danube the second', () => {
    const { seen, s } = play({ ...nero, who: { ranks: 'gallia_transalpina' }, bg: 'miles' });
    expect(seen).toEqual(['hg_bed_rhine,69,3', 'hg_bed_tents,69,3']);
    expect(told(s, /beat Otho's army at Bedriacum/)).toBe(0);
    const d = play({ ...nero, until: [73, 0], who: { ranks: 'moesia' }, bg: 'miles', pick: { hg_bed_night: 1 }, keep: (g) => { if (g.year === 72 && g.month === 7) g.flags.hgx_bed = 1; } });
    expect(d.seen).toEqual(['hg_bed_night,69,9', 'hg_bed_baths,69,9', 'hg_bed_echo,72,8']);
    expect(told(d.s, /beat Otho's army at Bedriacum/)).toBe(1);
  });
});

describe('Syracuse', () => {
  it('in the lines, on the wall, and in the old man\'s street', () => {
    const { seen, s } = play({ sc: 'hannibal', who: { ranks: 'sicilia' }, bg: 'miles', until: [-211, 0], keep: (g) => { delete g.flags.cannensis; }, pick: { hg_syr_sand: 0 } });
    expect(seen).toEqual(['hg_syr_engines,-213,4', 'hg_syr_tower,-212,4', 'hg_syr_dawn,-212,4', 'hg_syr_sand,-212,9']);
    expect(told(s, /Syracuse has fallen/)).toBe(0);
    expect(s.flags.hgx_syr).toBe(1);
  });
  it('in Rome the statues, the Syracusans, and the news once', () => {
    const { seen, s } = play({ sc: 'hannibal', who: 'senator', seed: 2, until: [-204, 0], keep: (g) => { if (g.year === -206) g.flags.hgx_syr = 2; } });
    expect(seen).toEqual(['hg_syr_statues,-211,10', 'hg_syr_kneel,-210,3', 'hg_syr_sphere,-205,4']);
    expect(told(s, /Syracuse has fallen/)).toBe(1);
  });
});

describe('Constantine\'s ten years, and Antioch', () => {
  it('the arch and the oxen in 315, the statue in 326', () => {
    const { seen } = play({ sc: 'constantine', who: 'senator', until: [326, 7], pick: { hg_arc_words: 0 }, seed: 1 });
    expect(seen).toEqual(['hg_arc_words,315,6', 'hg_arc_feast,315,6', 'hg_arc_face,326,6']);
  });
  it('away from Rome each is one line', () => {
    const { seen, s } = play({ sc: 'constantine', who: { staff: 'asia' }, until: [326, 7] });
    expect(seen).toEqual([]);
    expect(told(s, /does not say which/)).toBe(1);
    expect(told(s, /would not go up to the Capitol/)).toBe(1);
  });
  it('a soldier of Syria is in the theatre, and hears from Better Than Antioch', () => {
    const { seen, s } = play({ sc: 'decius', who: { ranks: 'syria' }, bg: 'miles', until: [262, 3], pick: { hg_ant_theatre: 2 }, keep: (g) => { if (g.year === 254) g.flags.hgx_ant = 2; } });
    expect(seen.slice(0, 3)).toEqual(['hg_ant_mariades,253,3', 'hg_ant_theatre,253,4', 'hg_ant_river,253,4']);
    expect(seen[3]).toMatch(/^hg_ant_letter,2(59|6)/);
    expect(told(s, /has taken Antioch/)).toBe(0);
  });
  it('a man in Rome has the news of Antioch once', () => {
    const { seen, s } = play({ sc: 'decius', who: 'city', until: [253, 6] });
    expect(seen).toEqual([]);
    expect(told(s, /has taken Antioch/)).toBe(1);
  });
});
