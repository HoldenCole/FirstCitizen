// Round 538b: the hinge days staged where the player stands. Each chain is played through real months, from start to end,
// by each kind of witness: every scene comes in its own year and month, in order, and once.
import { describe, expect, it } from 'vitest';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ARCS } from '../src/engine/arcs';
import { DAYS, headingOnly } from '../src/engine/hingeDays';
import { FILIUS, filiusMonthly, sonsOfAge } from '../src/engine/bellumFilii';
import { enlist } from '../src/engine/soldierState';
import { governorOf, npcGovernors } from '../src/engine/provstate';
import { absMonth } from '../src/engine/courts';
import { addYears } from '../src/engine/util';
import type { Background, GameState, Person } from '../src/engine/types';

type Seen = [id: string, year: number, month: number];
type Who = 'senator' | 'city' | { ranks: string } | { staff: string } | 'boy';
interface Run { sc: string; who: Who; until: number; seed?: number; pick?: Record<string, number>; bg?: Background; keep?: (s: GameState) => void; also?: string[] }

function setUp(s: GameState, who: Who): void {
  const pc = s.people[s.playerId];
  pc.birthYear = addYears(s.year, who === 'boy' ? -13 : who === 'senator' ? -42 : -25);
  pc.health = 100; pc.exiled = false; s.player.stress = 0;
  delete s.player.trial; delete s.player.candidacy; delete s.flags.exileUntil;
  pc.senator = who === 'senator';
  // an answer of last month may have sent him out with a great man, or to a king as an envoy, or into the enemy's hands: he is held to his post
  for (const k of ['cmIter', 'cmWho', 'capt', 'captId', 'abroadMission']) delete s.sflags[k];
  if (who === 'senator' || who === 'city' || who === 'boy') {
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
const lethal = (h: string) => /% you die/.test(h);
/** Play from the start to the end of `until`, answering with the first open option that cannot kill him (or `pick`). */
function run(r: Run, tries = 6): { s: GameState; seen: Seen[]; all: Seen[] } {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: r.bg ?? 'nobilis', seed: r.seed ?? 5, scenario: r.sc });
  const seen: Seen[] = [], all: Seen[] = [], me = s.playerId;
  for (let m = 0; m < 12 * 12 && s.year <= r.until && !s.gameOver && s.playerId === me; m++) {
    setUp(s, r.who); r.keep?.(s);
    for (let k = 0; k < 40 && s.pending.length && s.playerId === me; k++) {
      if (k && !all.at(-1)![0].startsWith('hg_')) { setUp(s, r.who); r.keep?.(s); }
      const pe = s.pending[0], ev = EVENTS[pe.eventId];
      if (ev.valid && !ev.valid(s, pe.ctx)) { s.pending.shift(); continue; }
      all.push([pe.eventId, s.year, s.month]);
      if (pe.eventId.startsWith('hg_') || r.also?.includes(pe.eventId)) seen.push([pe.eventId, s.year, s.month]);
      const open = ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.blocked?.(s, pe.ctx));
      const want = r.pick?.[pe.eventId];
      const i = want !== undefined && open.some((x) => x.i === want) ? want : (open.find(({ o }) => !lethal(o.hint?.(s, pe.ctx) ?? '')) ?? open[0]).i;
      const n = s.pending.length;
      resolveEvent(s, i);
      if (s.pending.length === n && s.pending[0] === pe) s.pending.shift();
      s.people[me].exiled = false;
    }
    if (s.playerId === me && !s.gameOver) { setUp(s, r.who); r.keep?.(s); }
    endMonth(s);
  }
  // chance took him before his days came (a fever, a sword in the street): the same life is lived again under other stars
  if (tries && s.year <= r.until && (s.gameOver || s.playerId !== me)) return run({ ...r, seed: (r.seed ?? 5) + 100 }, tries - 1);
  return { s, seen, all };
}
const once = (seen: Seen[]) => expect(new Set(seen.map((x) => x[0])).size).toBe(seen.length);
const cat = ['cat_oration', 'catiline_debate'];

describe('Catiline', () => {
  it('a senator lives November and December day by day', () => {
    const { seen, s } = run({ sc: 'catiline', who: 'senator', until: -62, pick: { cat_election: 1, cat_oration: 0, catiline_debate: 2, hg_cat_pit: 0 }, also: cat });
    expect(seen.slice(0, 7)).toEqual([
      ['hg_cat_dawn', -63, 10], ['cat_oration', -63, 10], ['hg_cat_reply', -63, 10],
      ['hg_cat_letters', -63, 11], ['hg_cat_freedman', -63, 11], ['catiline_debate', -63, 11], ['hg_cat_pit', -63, 11]]);
    once(seen);
    expect(s.log.filter((l) => /Tullianum/.test(l.text))).toHaveLength(1);
  });
  it('a man outside the House sees them from the Forum, and may ride to Pistoria', () => {
    const { seen, s } = run({ sc: 'catiline', who: 'city', until: -62, pick: { hg_cat_lamps: 2, hg_pist_line: 0, hg_pist_field: 2 }, also: cat });
    expect(seen.map((x) => x.join())).toEqual(['hg_cat_forum,-63,10', 'hg_cat_statue,-63,11', 'hg_cat_clivus,-63,11', 'hg_cat_lamps,-63,11', 'hg_pist_line,-62,1', 'hg_pist_field,-62,1', 'hg_pist_after,-62,1']);
    // and no line in the log tells him what he saw
    expect(s.log.filter((l) => /Tullianum/.test(l.text))).toHaveLength(1);
    expect(s.log.some((l) => /News from Etruria|denounces Catiline/.test(l.text))).toBe(false);
    expect(s.flags.hgx_pistoria).toBeUndefined();
    expect(s.people[Object.keys(s.people).find((k) => s.people[k].hist === 'catiline')!].alive).toBe(false);
  });
  it('a soldier of Pompey lives the siege of the Temple, and the rest reaches him as news', () => {
    const { seen, s } = run({ sc: 'catiline', who: { ranks: 'syria' }, until: -62, bg: 'miles', also: [...cat, 'hier_pompeius'] });
    expect(seen.map((x) => x[0])).toEqual(['hg_hier_dam', 'hg_hier_tower', 'hier_pompeius']);
    expect(seen[0].slice(1)).toEqual([-63, 6]); expect(seen[1].slice(1)).toEqual([-63, 8]);
    expect(s.log.some((l) => /Tullianum/.test(l.text))).toBe(true);
  });
  it('the scene behind the curtain does not tell the siege twice', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'miles', seed: 5, scenario: 'catiline' });
    const before = EVENTS.hier_pompeius.text(s, {});
    expect(before).toMatch(/Faustus Sulla/); expect(before).toMatch(/Pompey stands before the curtain/);
    s.flags.hgx_siege = 1;
    expect(EVENTS.hier_pompeius.text(s, {})).not.toMatch(/Faustus/); expect(EVENTS.hier_pompeius.text(s, {})).toMatch(/Pompey stands before the curtain/);
  });
});

describe('Cannae', () => {
  it('the man who rides lives five scenes and the oath', () => {
    let full = 0;
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const { s, seen, all } = run({ sc: 'hannibal', who: 'city', until: -216, seed, pick: { han_election: 2, han_field: 0, hg_cann_horse: 1 }, also: ['han_field', 'han_field_won', 'cann_oath'] });
      const quarrel = seen[0][0] === 'hg_cann_quarrel'; // unless one of the two consuls has died before it
      if (quarrel) expect(seen.shift()).toEqual(['hg_cann_quarrel', -216, 6]);
      expect(seen[0]).toEqual(['hg_cann_water', -216, 7]);
      once(seen);
      expect(s.flags.cannaeArmy).toBeUndefined();
      if (s.sflags.hwc_hannibal_cannae !== 'lost') continue;
      expect(seen[1][0]).toBe('hg_cann_horse');
      if (seen.some((x) => x[0] === 'han_field')) {
        expect(seen[2][0]).toBe('han_field');
        if (all.some((x) => x[0] === 'hg_cann_busa')) { if (quarrel) full++; expect(seen.map((x) => x[0]).slice(1)).toEqual(['hg_cann_horse', 'han_field', 'hg_cann_busa', 'cann_oath']); }
      }
    }
    expect(full).toBeGreaterThan(0);
  });
  it('a man who stays in Rome sees none of it', () => {
    expect(run({ sc: 'hannibal', who: 'city', until: -216, pick: { han_election: 1 } }).seen).toEqual([]);
  });
});

describe('the allies rise', () => {
  it('in Rome: Drusus, the cloaks, the court, the consul on his bier', () => {
    for (const who of ['senator', 'city'] as Who[]) {
      const { seen } = run({ sc: 'social', who, until: -89, seed: 1 });
      expect(seen.map((x) => x[0])).toEqual(['hg_soc_drusus', 'hg_soc_sagum', 'hg_soc_varius', 'hg_soc_bier']);
      expect(seen[0][1]).toBe(-91); expect(seen[0][2]).toBeGreaterThanOrEqual(8);
      expect(seen.slice(1).map((x) => x.slice(1))).toEqual([[-90, 0], [-90, 3], [-90, 6]]);
    }
  });
  it('in the army in Italy: the river, the Marsi, Asculum', () => {
    for (const who of [{ ranks: 'italia' }, { staff: 'italia' }]) {
      // a life in which the dice of the day go as history's did: he may also win
      const { seen, all } = [5, 1, 2, 3].map((seed) => () => run({ sc: 'social', who, until: -89, seed })).reduce((r, f) => (r.s.sflags.hwc_social_consul_dead === 'lost' ? r : f()), run({ sc: 'social', who, until: -89, seed: 5 }));
      const here = seen.map((x) => x.join());
      expect(here[0]).toBe('hg_mar_tolenus,-90,6');
      expect(here).toContain('hg_mar_asculum,-89,10');
      expect(all.some((x) => x[0] === 'soldier_battle' && x[1] === -90 && x[2] === 6)).toBe(false); // the scene is the fight
      expect(here).toContain('hg_mar_kin,-90,8');
      once(seen);
    }
  });
});

describe('Titus at Jerusalem', () => {
  for (const [name, who] of [['a soldier', { ranks: 'syria' }], ['an officer', { staff: 'syria' }]] as [string, Who][]) {
    it(`${name} lives the summer of 70`, () => {
      const { seen, s, all } = run({ sc: 'nero', who, until: 70, also: ['soldier_battle'] });
      const hg = seen.filter((x) => x[0].startsWith('hg_tem'));
      expect(hg.slice(0, 4)).toEqual([['hg_tem_wall', 70, 4], ['hg_tem_ring', 70, 6], ['hg_tem_council', 70, 7], ['hg_tem_fire', 70, 7]]);
      if (s.sflags.hwc_jewish_jerusalem === 'won') {
        expect(hg[4][0]).toBe('hg_tem_upper'); expect(hg[4][1]).toBe(70);
        expect(all.some((x) => x[0] === 'soldier_battle' && x[1] === 70 && x[2] === hg[4][2])).toBe(false);
      }
      once(hg);
    });
  }
  it('Rome sees the triumph of June 71', () => {
    const { seen, s } = run({ sc: 'nero', who: 'city', until: 71, seed: 3 });
    if (s.flags.fourEmperors === 1) expect(seen).toContainEqual(['hg_tem_triumph', 71, 5]);
  });
  it('and a soldier in Spain walks Galba to Rome', () => {
    const { seen } = run({ sc: 'nero', who: { ranks: 'hispania_citerior' }, until: 68 });
    expect(seen).toEqual([['hg_gal_icelus', 68, 5], ['hg_gal_narbo', 68, 7], ['hg_gal_marines', 68, 9]]);
  });
});

describe('Trajan', () => {
  it('Rome sees him come in on foot, and go to the war', () => {
    for (const who of ['senator', 'city'] as Who[]) {
      const { seen } = run({ sc: 'trajan', who, until: 101 });
      expect(seen).toEqual([['hg_tra_entry', 99, 9], ['hg_tra_plotina', 99, 9], ['hg_tra_departure', 101, 2]]);
    }
  });
  it('a man away is told', () => {
    const { seen, s } = run({ sc: 'trajan', who: { ranks: 'pannonia' }, until: 101 });
    expect(seen).toEqual([['hg_st_oath', 98, 2]]); // he swears to Trajan where he stands (R586); the days in Rome he is told
    expect(s.log.some((l) => /came in on foot/.test(l.text) && l.year === 99 && l.month === 9)).toBe(true);
  });
});

describe('Decius', () => {
  it('Rome: the bishop, the prison, the fallen, the news of the marsh', () => {
    const { seen, s } = run({ sc: 'decius', who: 'city', until: 251 });
    expect(seen.slice(0, 3)).toEqual([['hg_dec_fabian', 250, 1], ['hg_dec_prison', 250, 3], ['hg_dec_fallen', 251, 2]]);
    if (s.sflags.hwc_goths_abritus === 'lost') { expect(seen[3][0]).toBe('hg_dec_news'); expect(seen[3][1]).toBe(251); }
    once(seen);
  });
  it('the staff in Moesia: Beroe, the burning town, the council, the ferry', () => {
    let whole = 0;
    for (const seed of [5, 6, 7, 8]) {
      const { seen, s } = run({ sc: 'decius', who: { staff: 'moesia' }, until: 251, seed });
      once(seen);
      if (s.sflags.hwc_goths_beroe !== 'lost') continue;
      expect(seen.slice(0, 2)).toEqual([['hg_dec_beroe', 250, 7], ['hg_dec_philippopolis', 250, 10]]);
      if (seen.map((x) => x[0]).join() === 'hg_dec_beroe,hg_dec_philippopolis,hg_dec_marsh,hg_dec_terms') { whole++; expect(seen[2].slice(1)).toEqual([251, 5]); }
    }
    expect(whole).toBeGreaterThan(0);
  });
});

describe('the four emperors and the edicts', () => {
  it('Rome: the books, the twenty years, the pork market', () => {
    for (const who of ['senator', 'city'] as Who[]) {
      const { seen, s } = run({ sc: 'diocletian', who, until: 306, seed: 3 });
      expect(seen).toEqual([['hg_tet_books', 303, 4], ['hg_tet_vicennalia', 303, 10], ['hg_tet_maxentius', 306, 10]]);
      expect(s.log.some((l) => /games are thought mean/.test(l.text))).toBe(false); // he saw it
      expect(s.log.some((l) => /could not bear the free tongues/.test(l.text))).toBe(true);
    }
  });
  it('the Danube: the altar, the new Caesars, Carnuntum', () => {
    const { seen, s } = run({ sc: 'diocletian', who: { ranks: 'pannonia' }, until: 308 });
    expect(seen).toEqual([['hg_dan_altar', 303, 4], ['hg_dan_caesars', 305, 5], ['hg_dan_carnuntum', 308, 10]]);
    expect(s.log.some((l) => /games are thought mean/.test(l.text))).toBe(true);
  });
});

describe('the bridge of boats', () => {
  const pons = ['milvian_vision'];
  it('from the walls', () => {
    for (const who of ['senator', 'city'] as Who[]) {
      const { seen, s } = run({ sc: 'constantine', who, until: 312, pick: { civil_war: 2, cw_pressure: 2 }, also: pons });
      expect(seen.filter((x) => x[0] === 'milvian_vision')).toEqual([['milvian_vision', 312, 9]]);
      expect(seen.filter((x) => x[0] !== 'milvian_vision')).toEqual([['hg_pons_corn', 312, 9], ['hg_pons_circus', 312, 10], ['hg_pons_wall', 312, 10], ['hg_pons_entry', 312, 10]]);
      const day = s.log.find((l) => /At the Milvian Bridge, north of Rome/.test(l.text))!;
      expect([day.year, day.month]).toEqual([312, 9]); // the battle was fought on 28 October
    }
  });
  it('with Constantine', () => {
    const { seen } = run({ sc: 'constantine', who: 'city', until: 312, pick: { civil_war: 1 } });
    expect(seen).toEqual([['hg_pons_camp', 312, 9], ['hg_pons_charge', 312, 10], ['hg_pons_gate', 312, 10]]);
  });
  it('on the Danube, the prayer at Tzirallum', () => {
    const { seen } = run({ sc: 'constantine', who: { ranks: 'pannonia' }, until: 313 });
    expect(seen).toEqual([['hg_tzi_milan', 313, 1], ['hg_tzi_prayer', 313, 3], ['hg_tzi_field', 313, 3]]);
  });
});

describe('the rules of the days', () => {
  it('a boy sees none of the grown men\'s scenes', () => {
    expect(run({ sc: 'catiline', who: 'boy', until: -63 }).seen).toEqual([]);
  });
  it('every day has scenes that exist, and every scene its heading', () => {
    expect(new Set(DAYS.map((d) => d.id)).size).toBe(DAYS.length);
    for (const [id, ev] of Object.entries(EVENTS)) if (id.startsWith('hg_')) {
      expect(headingOnly(ev.arc!.id), id).toBe(true);
      expect(ARCS[ev.arc!.id].title.length).toBeGreaterThan(3);
      expect(ev.options.length, id).toBeGreaterThanOrEqual(3);
    }
  });
  it('a day that has passed when the game opens is not told', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: 5, scenario: 'catiline' });
    s.year = -62; s.month = 5; setUp(s, 'city');
    endMonth(s);
    expect(s.pending.some((e) => e.eventId.startsWith('hg_'))).toBe(false);
  });
  it('a hint is the effect: what an option says it gives, it gives', () => {
    let read = 0;
    for (const id of Object.keys(EVENTS).filter((x) => x.startsWith('hg_'))) EVENTS[id].options.forEach((_o, i) => {
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: 5, scenario: 'trajan' });
      setUp(s, 'city'); s.player.money = 50_000; s.player.stress = 50; s.people[s.playerId].dignitas = 50; s.people[s.playerId].health = 70;
      s.pending = [{ eventId: id, ctx: {} }];
      const o = EVENTS[id].options[i];
      if (o.blocked?.(s, {})) return;
      const h = o.hint!(s, {});
      if (/%/.test(h)) return;
      const d = /Dignitas ([+−]\d+)/.exec(h), m = /([+−])([\d,]+) denarii/.exec(h), st = /Stress ([+−]\d+)/.exec(h);
      const b = { d: s.people[s.playerId].dignitas, m: s.player.money, st: s.player.stress };
      EVENTS[id].options[i].effect(s, {});
      const n = (x: string) => Number(x.replace('−', '-').replace(/,/g, ''));
      expect(Math.round(s.people[s.playerId].dignitas - b.d), `${id} ${i}`).toBe(d ? n(d[1]) : 0);
      expect(Math.round(s.player.money - b.m), `${id} ${i}`).toBe(m ? n(m[1] + m[2]) : 0);
      expect(Math.round(s.player.stress - b.st), `${id} ${i}`).toBe(st ? n(st[1]) : 0);
      read++;
    });
    expect(read).toBeGreaterThan(60);
  });
});

describe('the day a war begins', () => {
  const begin = (over: (s: GameState) => void, sc = 'trajan', hw = 'dacia') => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: 5, scenario: sc });
    s.year = 101; setUp(s, 'city'); over(s);
    s.pending = [{ eventId: 'hw_begins', ctx: { hw } }];
    const ev = EVENTS.hw_begins;
    return { s, open: ev.options.map((o, i) => ({ i, o, label: o.labelFn?.(s, { hw }) ?? o.label })).filter(({ o }) => !o.hidden?.(s, { hw }) && !o.blocked?.(s, { hw })) };
  };
  const child = (s: GameState): Person => {
    const me = s.people[s.playerId];
    me.birthYear = 55;
    const p = { ...JSON.parse(JSON.stringify(me)), id: 'filius', praenomen: 'Quintus', birthYear: 81, fatherId: me.id, spouseId: undefined, childrenIds: [], offices: [], opinion: 20, senator: false } as Person;
    s.people.filius = p; me.childrenIds.push('filius'); 
    return p;
  };
  it('asks each man what is his to answer', () => {
    const labels = (f: (s: GameState) => void) => begin(f).open.map((x) => x.label).join('|');
    expect(labels((s) => { setUp(s, 'senator'); })).toMatch(/Speak in the Senate/);
    expect(labels((s) => { s.flags.equestrian = 1; })).toMatch(/Bid for the army's boots/);
    expect(labels((s) => { child(s); })).toMatch(/Let Quintus go.*Keep Quintus at home/);
    expect(labels((s) => { setUp(s, { ranks: 'moesia' }); })).toMatch(/front rank/);
    expect(labels((s) => { setUp(s, { staff: 'moesia' }); })).toMatch(/engineers/);
    // a general is found in the province once the year's governors have gone out
    // (last year's consuls: what is only written into the remembered list does not outlive the move, R701d)
    const young = begin((s) => { for (const p of Object.values(s.people).filter((q) => q.alive && q.senator && q.id !== s.playerId && q.id !== s.princepsId).slice(0, 16)) p.offices.push({ office: 'consul', year: 100 }); expect(npcGovernors(s).moesia).toBeDefined(); });
    const ask = young.open.find((x) => /tribune's place/.test(x.label))!;
    young.s.people[young.s.playerId].stats.oratory = 25;
    let went = 0;
    for (let rng = 1; rng < 20; rng++) { const t = JSON.parse(JSON.stringify(young.s)) as GameState; t.rng = rng * 7919; resolveEvent(t, ask.i); if (t.player.staffPost?.province === 'moesia') went++; }
    expect(went).toBeGreaterThan(10);
    for (const w of ['senator', 'city', { ranks: 'moesia' }, { staff: 'moesia' }, { ranks: 'syria' }] as Who[]) expect(begin((s) => setUp(s, w)).open.length, JSON.stringify(w)).toBeGreaterThan(1);
  });
  it('a son let go comes home after his year, or falls there', () => {
    let home = 0, fell = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const { s, open } = begin((x) => { child(x); });
      expect(sonsOfAge(s).map((p) => p.id)).toContain('filius');
      resolveEvent(s, open.find((x) => x.label.startsWith('Let '))!.i);
      expect(s.sflags.filiusAt).toBeDefined();
      filiusMonthly(s); expect(s.pending).toHaveLength(0);
      const at = absMonth(s) + FILIUS.months;
      while (absMonth(s) < at) { s.month++; if (s.month > 11) { s.month = 0; s.year++; } }
      s.rng = seed * 7919; s.pending = [];
      filiusMonthly(s);
      expect(s.sflags.filiusAt).toBeUndefined();
      if (s.people.filius.alive) { home++; expect(s.pending.map((e) => e.eventId)).toEqual(['hg_son_home']); expect(EVENTS.hg_son_home.text(s, s.pending[0].ctx)).toMatch(/Quintus/); resolveEvent(s, 0); }
      else fell++;
    }
    expect(home).toBeGreaterThan(25); expect(fell).toBeGreaterThan(0);
  });
});
