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
      const i = want ?? (open.find((x) => !/% you die/.test(x.h)) ?? open[0]).i;
      const n = s.pending.length;
      resolveEvent(s, i);
      if (s.pending.length === n && s.pending[0] === pe) s.pending.shift();
      s.people[me].exiled = false;
    }
    if (s.playerId === me && !s.gameOver) { setUp(s, r.who); r.keep?.(s); }
    endMonth(s);
  }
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
    const { ids, s } = play({ sc: 'nero', who: 'city', seed: 3, until: [70, 1], pick: { hg_cap_dagger: 0, fe_capitol: 0 } });
    expect(ids.filter((x) => x.startsWith('hg_cap')).slice(0, 2)).toEqual(['hg_cap_dagger', 'hg_cap_hill']);
    expect(told(s, /Vitellius is found hiding/)).toBe(0);
  });
  it('from the Danube it is news', () => {
    const { ids, s } = play({ sc: 'nero', who: { ranks: 'pannonia' }, seed: 3, until: [70, 1], bg: 'miles' });
    expect(ids.filter((x) => x.startsWith('hg_cap'))).toEqual([]);
    expect(told(s, /Vitellius is found hiding/)).toBe(1);
  });
});
