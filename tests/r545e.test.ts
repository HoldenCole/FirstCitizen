// R545e: the game knows who you are now. Bands for every random scene and every action, five lives that never leave them,
// the slow plot and the palace, a sentence for every choice, the martyr's day, a passed year told, and the report's defects.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cleanPending, EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame, endMonth } from '../src/engine/game';
import { ACTIONS, actionBlocked, actionShown, performAction } from '../src/engine/actions';
import { FOR_WARDS, NOT_CAESAR, NOT_PAUPER, RANDOM_BANDS, type Role } from '../src/data/ranks';
import { SENTENCES } from '../src/data/sentences';
import { actionBand, forHim, inBand, mayMeet, notYours, onThrone, RANKS_OF_MEN, whoNow } from '../src/engine/whoNow';
import { saidOf, wordless } from '../src/engine/saidOf';
import { claimPurple } from '../src/engine/court';
import { blowChance, callPlotters, coniuratioMonthly, hailable, lovedPrince, plotting, theirMan } from '../src/engine/coniuratio';
import { houseSees, passTime } from '../src/engine/passtime';
import { plainly } from '../src/engine/annus';
import { killPerson } from '../src/engine/family';
import { RITE_EVERY, riteLog } from '../src/engine/religionState';
import { rand } from '../src/engine/rng';
import { addYears, player } from '../src/engine/util';
import { wouldHold, TIES } from '../src/engine/tieAbroad';
import { build, type Recipe } from './fixtures/eventStates';
import type { Background, GameState, Person } from '../src/engine/types';

const game = (scenario = 'trajan', background: Background = 'nobilis', seed = 7, more: object = {}): GameState => createNewGame({ praenomen: 'Lucius', nomen: 'Salvius', background, seed, scenario, ...more });
const addMonths = (s: GameState, n: number): void => { for (let i = 0; i < n; i++) if (++s.month === 12) { s.month = 0; s.year = addYears(s.year, 1); } };
const dice = (s: GameState, ok: (x: number) => boolean): void => { for (let k = 1; ; k++) if (ok(rand({ rng: k } as GameState))) { s.rng = k; return; } };
const patterns = (t: string): string[] => t.trim().split(/\s+/);
const RECIPES = JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[];
const recipe = (id: string): GameState => build(RECIPES.find((r) => r.id === id)!);
const crown = (s: GameState): GameState => { const pc = player(s); pc.birthYear -= 20; pc.senator = true; pc.offices.push({ office: 'consul', year: s.year - 2 }); s.pending = []; claimPurple(s); return s; };

describe('who he is now', () => {
  it('every random scene has a band, and every band a scene', () => {
    const random = Object.values(EVENTS).filter((e) => e.weight).map((e) => e.id);
    expect(random.filter((id) => !RANDOM_BANDS[id])).toEqual([]);
    expect(Object.keys(RANDOM_BANDS).filter((id) => !EVENTS[id]?.weight)).toEqual([]);
  });
  it('every action has a band', () => expect(ACTIONS.filter((a) => !actionBand(a.id)).map((a) => a.id)).toEqual([]));
  it('every pattern of the lists names a scene of the game', () => {
    const ids = Object.keys(EVENTS), idle: string[] = [];
    for (const p of [NOT_CAESAR, NOT_PAUPER, FOR_WARDS].flatMap(patterns)) { const re = new RegExp(`^${p.replace(/\*/g, '.*')}$`); if (!ids.some((id) => re.test(id))) idle.push(p); }
    expect(idle).toEqual([]);
  });
  it('tells a slave-born man, a poor one, a soldier, a senator, a consular and Caesar apart', () => {
    const rank = (s: GameState) => whoNow(s).rank;
    expect(rank(game('trajan', 'libertus'))).toBe('slaveborn');
    expect(rank(game('trajan', 'miles'))).toBe('soldier');
    const poor = game('trajan', 'plebs'); poor.player.money = 20; expect(whoNow(poor).pauper).toBe(true); expect(whoNow(poor).role).toBe('pauper');
    const c = game(); player(c).senator = true; player(c).offices.push({ office: 'consul', year: c.year - 1 }); expect(rank(c)).toBe('consular');
    expect(rank(crown(game()))).toBe('caesar');
    expect(whoNow(game('trajan', 'nobilis', 3, { startAge: 5 })).ward).toBe(true);
    for (const r of ['slaveborn', 'poor', 'caesar'] as const) expect(RANKS_OF_MEN).toContain(r);
  });
  it('Caesar has no patron and no canvass, a ward gives no money to the city, a pauper is not asked to back a dancer', () => {
    const s = crown(game());
    for (const id of ['tiro_graduate', 'election_won', 'post_offer', 'salutatio', 'famous_case']) if (EVENTS[id]) expect(forHim(s, id), id).toBe(false);
    const w = game('trajan', 'nobilis', 3, { startAge: 10 });
    for (const id of ['alimenta', 'library_offer', 'tl_rising']) if (EVENTS[id]) expect(forHim(w, id) && mayMeet(w, id), id).toBe(false);
    const p = game('trajan', 'plebs'); p.player.money = -40;
    expect(forHim(p, 'scaena_star')).toBe(false);
  });
  it('Caesar\'s days are Caesar\'s, and a poor man\'s a poor man\'s', () => {
    const s = crown(game()), p = game('trajan', 'plebs'); p.player.money = -60;
    const caes = Object.keys(EVENTS).filter((x) => x.startsWith('caes_')), egen = Object.keys(EVENTS).filter((x) => x.startsWith('egen_'));
    expect(caes.length).toBeGreaterThanOrEqual(10); expect(egen.length).toBeGreaterThanOrEqual(8);
    for (const id of caes) { expect(mayMeet(s, id), id).toBe(true); expect(mayMeet(p, id), id).toBe(false); }
    for (const id of egen) { expect(mayMeet(s, id), id).toBe(false); expect(mayMeet(p, id), id).toBe(true); }
  });
  it('a governor who has a letter from Caesar jumps', () => {
    const s = recipe('inst_fellow'); s.princepsId = s.playerId;
    expect(EVENTS.inst_fellow.options[1].hint!(s, s.pending[0].ctx)).not.toMatch(/wasted credit|%/);
    dice(s, (x) => x > 0.95);
    const out = EVENTS.inst_fellow.options[1].effect(s, s.pending[0].ctx);
    expect(out).toMatch(/read standing up/); expect(out).not.toMatch(/filed/);
  });
});

/** A life, answered by lot. Whatever comes to him must be for him. */
function life(kind: 'emperor' | 'pauper' | 'ward' | 'legion' | 'freed', scenario: string, seed: number, years: number): string[] {
  const BG: Record<typeof kind, Background> = { emperor: 'patrician', pauper: 'plebs', ward: 'nobilis', legion: 'miles', freed: 'libertus' };
  const s = game(scenario, BG[kind], seed, kind === 'ward' ? { startAge: 4 } : {});
  if (kind === 'emperor') { crown(s); s.player.money = 400_000; }
  let h = seed * 977 + 13; const lot = (): number => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return ((h >>> 8) % 100000) / 100000; };
  const out: string[] = [];
  const still = (): boolean => !s.gameOver && (kind === 'emperor' ? onThrone(s) : kind === 'legion' ? !!s.player.soldier : kind === 'ward' ? whoNow(s).ward : true);
  const drain = (): void => {
    for (let g = 0; g < 60 && s.pending.length && !s.gameOver; g++) {
      cleanPending(s);
      const pe = s.pending[0]; if (!pe) return;
      const ev = EVENTS[pe.eventId], w = whoNow(s);
      if (!forHim(s, pe.eventId, w)) out.push(`${kind} ${scenario} ${seed}: ${pe.eventId} is not for him`);
      if (ev.weight && !inBand(w, RANDOM_BANDS[pe.eventId]) && w.role !== 'pauper') out.push(`${kind} ${scenario} ${seed}: ${pe.eventId} outside its band (${w.role})`);
      if (/^(caes|palat)_/.test(pe.eventId) && !onThrone(s)) out.push(`${pe.eventId} for a private man`);
      const open = ev.options.map((_o, i) => i).filter((i) => !ev.options[i].hidden?.(s, pe.ctx) && !ev.options[i].blocked?.(s, pe.ctx));
      if (!open.length) { out.push(`${pe.eventId}: no answer open`); s.pending.shift(); continue; }
      resolveEvent(s, open[Math.floor(lot() * open.length)]);
      if (s.pending[0] === pe) s.pending.shift();
    }
  };
  for (let m = 0; m < years * 12 && still(); m++) {
    if (kind === 'pauper' && s.player.money > 400) s.player.money = -60;
    drain();
    for (let k = 0; k < 2 && still() && s.player.actionsLeft > 0; k++) {
      const acts = ACTIONS.filter((a) => !a.arg && actionShown(s, a) && !actionBlocked(s, a) && !/abdicat|suicide/.test(a.id));
      for (const a of acts) if (notYours(s, a.id)) out.push(`${a.id} offered to ${kind}`);
      if (!acts.length) break;
      performAction(s, acts[Math.floor(lot() * acts.length)].id);
      drain();
    }
    if (still()) endMonth(s, 'abstain');
  }
  return out;
}
describe('five lives, and nothing in them that is not theirs', () => {
  const RUNS: [Parameters<typeof life>[0], string[], number][] = [['emperor', ['trajan', 'nero', 'decius'], 15], ['pauper', ['gracchi', 'trajan', 'constantine'], 15], ['ward', ['hannibal', 'trajan', 'nero'], 13], ['legion', ['hannibal', 'gracchi', 'trajan'], 16], ['freed', ['catiline', 'nero', 'trajan'], 15]];
  for (const [kind, starts, years] of RUNS) it(kind, () => expect(starts.flatMap((sc, i) => life(kind, sc, 11 + i, years))).toEqual([]), 60_000);
});

describe('the throne', () => {
  const plotter = (standing: boolean): GameState => {
    const s = game('trajan', 'nobilis', 5); s.pending = []; s.player.money = 200_000; s.year = 100; // he is in Rome this year
    const pc = player(s); pc.birthYear -= standing ? 20 : 4; pc.senator = standing;
    if (standing) pc.offices.push({ office: 'praetor', year: s.year - 3 });
    return s;
  };
  const answer = (s: GameState, i: number): string => { const o = EVENTS[s.pending[0].eventId].options[i]; expect(o.blocked?.(s, s.pending[0].ctx) ?? null).toBeNull(); return resolveEvent(s, i); };
  const month = (s: GameState): void => { addMonths(s, 1); s.player.inRome = true; coniuratioMonthly(s); };
  /** Join, and go on with it until the day, the dice kind. */
  const toTheDay = (s: GameState): number => {
    s.pending = [{ eventId: 'court_plot', ctx: {} }];
    answer(s, 0);
    expect(plotting(s)).toBe(true); expect(s.pending).toEqual([]);
    let n = 0;
    while (n < 60) { month(s); n++; if (s.pending[0]?.eventId === 'coni_day') return n; if (s.pending.length) { dice(s, (x) => x > 0.9); answer(s, 0); } }
    return n;
  };
  it('a man who has held no great office is not hailed: he helps to make another man emperor', () => {
    const s = plotter(false), old = s.princepsId!;
    expect(hailable(s)).toBe(false);
    expect(EVENTS.court_plot.text(s, {})).toMatch(/not been praetor/);
    expect(EVENTS.court_plot.options[0].hint!(s, {})).not.toMatch(/acclaimed/);
    expect(toTheDay(s)).toBeGreaterThanOrEqual(6);
    const m = theirMan(s)!;
    dice(s, (x) => x < 0.02);
    const dig = player(s).dignitas, out = answer(s, 0);
    expect(s.people[old].alive).toBe(false);
    expect(s.princepsId).toBe(m.id); expect(s.princepsId).not.toBe(s.playerId);
    expect(player(s).dignitas).toBe(dig + 20); expect(out).toMatch(/opinion \+45/);
    expect(s.player.houseHistory.join(' ')).toMatch(/among the men who killed/);
    s.pending = []; month(s);
    expect(s.pending.map((e) => e.eventId)).toContain('coni_thanks');
  });
  it('a man of praetorian rank can be hailed; then the night, the guard, the widow, the Senate and his own people', () => {
    const s = plotter(true), old = s.princepsId!;
    expect(hailable(s)).toBe(true);
    expect(toTheDay(s)).toBeGreaterThanOrEqual(6);
    s.player.candidacy = { office: 'consul' } as never;
    // the first throw is the blow, the second the cheer
    for (let k = 1; ; k++) { const t = { rng: k } as GameState; if (rand(t) < 0.05 && rand(t) < 0.05) { s.rng = k; break; } }
    answer(s, 0);
    expect(s.princepsId).toBe(s.playerId); expect(s.people[old].alive).toBe(false);
    expect(s.pending.map((e) => e.eventId)).toEqual(['palat_night', 'palat_guard', 'palat_widow', 'palat_senate', 'palat_family']);
    expect(s.player.candidacy).toBeUndefined();
    expect(s.player.houseHistory.join(' ')).toMatch(/was one of the men who killed/); expect(s.player.houseHistory.join(' ')).not.toMatch(/succeeded as First Citizen/);
    cleanPending(s); expect(s.pending).toHaveLength(5);
    for (const _ of [0, 1, 2, 3, 4]) expect(wordless(answer(s, 0))).toBe(false);
  });
  it('every step can be betrayed and says so, and a prince who is loved is harder to kill', () => {
    for (const id of ['coni_oath', 'coni_guard', 'coni_nerve', 'coni_day']) { const s = recipe(id); for (const o of EVENTS[id].options.slice(0, 1)) expect(o.hint!(s, s.pending[0].ctx)).toMatch(/\d+%.*(betrayed|executed)/); }
    const s = recipe('coni_nerve'), t = recipe('coni_nerve'), pr = s.people[s.princepsId!], qr = t.people[t.princepsId!];
    pr.hist = 'trajan'; qr.hist = 'domitian';
    expect(lovedPrince(pr)).toBe(true); expect(lovedPrince(qr)).toBe(false);
    expect(blowChance(s)).toBeLessThan(blowChance(t));
    dice(s, (x) => x < 0.01);
    resolveEvent(s, 2);
    expect(plotting(s)).toBe(false); expect(s.princepsId).toBe(pr.id); expect(pr.alive).toBe(true);
  });
  it('they come two months after he lets them know, and not on the next screen', () => {
    const s = plotter(true); callPlotters(s);
    month(s); expect(s.pending).toEqual([]);
    month(s); expect(s.pending.map((e) => e.eventId)).toEqual(['court_plot']);
  });
});

describe('no answer in numbers only', () => {
  it('a result without a sentence is given one, and its numbers stay', () => {
    expect(wordless('+4 Popularity, −2 Stress')).toBe(true); expect(wordless('You ran with the rest of them. +4 Popularity')).toBe(false);
    for (const [k, t] of Object.entries(SENTENCES)) { const [id, i] = k.split('#'); expect(EVENTS[id]?.options[Number(i)], k).toBeTruthy(); expect(t, k).not.toMatch(/[+−]\d|—/); expect(saidOf(id, Number(i), '+4 Popularity')).toMatch(/\+4 Popularity/); }
  });
  it('the new scenes all speak', () => {
    const mute: string[] = [];
    for (const r of RECIPES.filter((x) => /^(caes|egen|coni|palat)_/.test(x.id))) EVENTS[r.id].options.forEach((o, i) => {
      const s = build(r); if (o.hidden?.(s, s.pending[0].ctx) || o.blocked?.(s, s.pending[0].ctx)) return;
      expect(o.hint?.(s, s.pending[0].ctx), `${r.id} ${i}`).toBeTruthy();
      dice(s, (x) => x > 0.5 && x < 0.6); if (wordless(resolveEvent(s, i)) && !s.gameOver) mute.push(`${r.id}#${i}`);
    });
    expect(mute).toEqual([]);
  });
});

describe('the martyr', () => {
  const die = (heir: boolean): GameState => {
    const s = recipe('christian_denounced');
    for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId && p.id !== s.playerId) p.alive = false;
    if (heir) { const son = { ...structuredClone(player(s)), id: 'son', birthYear: s.year - 20, fatherId: s.playerId, childrenIds: [], offices: [] } as Person; s.people.son = son; player(s).childrenIds = ['son']; }
    const i = EVENTS.christian_denounced.options.findIndex((o) => /Christianus sum/.test(o.label));
    const out = resolveEvent(s, i);
    expect(out).toMatch(/tablet|walls/);
    return s;
  };
  it('has an ending of his own: the tomb, the day, and those who come', () => {
    const s = die(false);
    expect(s.gameOver?.title).toBe('The Birthday of a Martyr');
    expect(s.gameOver!.reason).toMatch(/birthday/); expect(s.gameOver!.reason).toMatch(/tomb/); expect(s.gameOver!.reason).not.toMatch(/masks|falls silent/);
  });
  it('is kept by his house if one is left', () => {
    const s = die(true);
    expect(s.gameOver).toBeUndefined();
    expect(s.player.houseHistory.join(' ')).toMatch(/keeps it each year at his tomb/);
  });
});

describe('a passed year', () => {
  it('comes back as sentences, and never swallows a patron, a guest-friend or one of his own', () => {
    for (const id of ['tiro_t_law', 'tiro_t_dinner', 'tie_table', 'near_asks', 'near_quarrel', 'kin_fever', 'contub_kin', 'cotidie_magister']) expect(houseSees(id), id).toBeUndefined();
    const s = game('gracchi', 'novus', 4); s.player.focus = 'study';
    let told = 0;
    for (let k = 0; k < 12; k++) {
      while (s.pending.length) { const ev = EVENTS[s.pending[0].eventId], c = s.pending[0].ctx; resolveEvent(s, ev.options.findIndex((o) => !o.hidden?.(s, c) && !o.blocked?.(s, c))); }
      const r = passTime(s, 12); if (!r.months) continue;
      told++;
      expect(r.told).toMatch(/^(A month|The year|[A-Z][a-z]+ months?) went by/); expect(r.told).not.toMatch(/undefined|[+−]\d|\(no imp/);
    }
    expect(told).toBeGreaterThan(5);
  });
  it('takes the sums out of a line and leaves the words', () => {
    expect(plainly('You begin well. The bench listens. +2 Influence, +300 denarii')).toBe('You begin well. The bench listens.');
    expect(plainly('Aulus finishes Grammar (Grammaticus): Learning +1.')).toBe('Aulus finishes Grammar (Grammaticus).');
  });
});

describe('the day-book and the house', () => {
  it('a feast is a line once in three years', () => {
    const s = game(); const n = () => s.log.filter((l) => l.text === 'The Megalesia.').length;
    for (let y = 0; y < 7; y++) { riteLog(s, 'megalesia', 'The Megalesia.'); addMonths(s, 12); }
    expect(RITE_EVERY).toBe(36); expect(n()).toBe(3);
  });
  it('a sister who dies in her husband\'s house is a scene, and it is not he who buries her', () => {
    const s = game(), other = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.spouseId)!;
    s.pending = [];
    s.people.soror = { ...structuredClone(other), id: 'soror', gender: 'f', praenomen: '', nomen: 'Salvia', cognomen: '', birthYear: s.year - 30, familyId: other.familyId, fatherId: player(s).fatherId, motherId: player(s).motherId, spouseId: other.id, childrenIds: [], offices: [], hist: undefined } as Person;
    other.spouseId = 'soror';
    killPerson(s, s.people.soror);
    expect(s.pending).toHaveLength(1);
    expect(s.log.some((l) => /your sister, has died/.test(l.text))).toBe(true);
    if (s.pending[0].eventId === 'contub_kin') expect(EVENTS.contub_kin.text(s, s.pending[0].ctx)).toMatch(/house, and a boy came running/);
  });
  it('a man from the ranks has no friend at a king\'s court', () => {
    const court = TIES.find((t) => t.friend && !t.plain)!, plain = TIES.find((t) => t.plain)!;
    expect(wouldHold('nobilis', court)).toBe(true); expect(wouldHold('miles', court)).toBe(false); expect(wouldHold('miles', plain)).toBe(true);
  });
  it('a man in debt gives no fifteen hundred to old soldiers, but some answer is always open', () => {
    const s = recipe('veterans'); s.player.money = -47;
    expect(EVENTS.veterans.options[1].blocked!(s, s.pending[0].ctx)).toMatch(/1,500/);
    for (const r of RECIPES) {
      const t = build(r), ev = EVENTS[r.id], c = t.pending[0].ctx;
      if (ev.valid && !ev.valid(t, c)) continue;
      const open = () => ev.options.some((o) => !o.hidden?.(t, c) && !o.blocked?.(t, c));
      if (!open()) continue;
      t.player.money = -47;
      if (/veterans|poet|kin_loan|epitaph|omen|matrons_appeal|mig_refugium|parentalia_friends|slave_unrest/.test(r.id)) expect(open(), r.id).toBe(true);
    }
  });
  it('an infant does not know its nurse or ask for bread, and a mother says only what was so', () => {
    const s = recipe('kin_fever'), c = s.pending[0].ctx, k = s.people[String(c.cid)];
    k.birthYear = s.year;
    expect(EVENTS.kin_fever.text(s, c)).not.toMatch(/aged 0|knows the nurse/);
    dice(s, (x) => x < 0.05);
    s.player.money = 10_000;
    expect(EVENTS.kin_fever.options[0].effect(s, c)).not.toMatch(/bread/);
    const m = game('trajan', 'nobilis', 9); const pc = player(m);
    for (const p of Object.values(m.people)) if (p.fatherId && p.fatherId === pc.fatherId && p.id !== pc.id) p.gender = 'f';
    pc.birthYear -= 10;
    expect(EVENTS.mother_marriage.text(m, {})).not.toMatch(/two sons|Family page/);
  });
  it('a quaestor in Italy does not sail there', () => {
    const src = readFileSync(new URL('../src/engine/provinces.ts', import.meta.url), 'utf8');
    expect(src).toMatch(/You set out down the Appian Way for/);
  });
});

/** The roles the bands may name. */
it('bands use known words only', () => {
  const known: (Role | string)[] = ['citizen', 'pauper', 'soldier', 'exile', 'ward', 'caesar'];
  for (const [id, b] of Object.entries(RANDOM_BANDS)) for (const w of b.split(/\s+/)) expect(known.includes(w) || /^from:(knight|senator|consular)$/.test(w), `${id}: ${w}`).toBe(true);
});
