// Your own plots, played (engine/machinae.ts), and dirt that is held and spent (engine/indicia.ts, indagatio.ts).
import { allOffers, begin, offers, ruinBar, ruinHim, strike as boardStrike, strokes } from '../src/engine/certamen';
import { certamenOf } from '../src/engine/certamenState';
import { blackenChance, strike as dayStrike, stroke as dayStroke, strokes as dayStrokes } from '../src/engine/comitia';
import { petitio } from '../src/engine/comitiaState';
import { sampleGame } from '../src/engine/samples';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { exportSave, importSave } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import * as M from '../src/engine/machinae';
import { WAYS, OWN, WATCH, MOVES } from '../src/data/machinae';
import { dirtW, hold, holdName, holdOn, indiciaMonthly } from '../src/engine/indicia';
import { canDig, dig, digBar, missed, sources, useHold, usesOf } from '../src/engine/indagatio';
import { evidenceAgainst } from '../src/engine/courts';
import { rivalWithdrawn } from '../src/engine/rivalCandState';
import { choicesOf, deedsFor, takeOwn } from '../src/engine/ring';
import { ACTIONS } from '../src/engine/actions';
import { bonded } from '../src/engine/bonds';
import { headHere } from '../src/engine/rivalState';
import { player } from '../src/engine/util';
import { DOORS, doorOf, doorsNow, goIn, ianuaeMonthly, type Door } from '../src/engine/ianuae';
import { saysText } from '../src/engine/natura';
import { creditorsMonthly, lenders, sizesOf } from '../src/engine/creditors';
import { EVENTS } from '../src/engine/events';
import type { GameState, Person } from '../src/engine/types';

function game(seed = 3, scenario = 'gracchi'): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario } as never);
  s.pending = []; s.player.money = 60000; s.player.inRome = true; s.player.influence = 30; s.player.actionsLeft = 3; player(s).birthYear = s.year - 32; return s;
}
const man = (s: GameState): Person => Object.values(s.people).find((p) => M.canPlot(s, p) && !M.plotBar(s, p) && p.senator && !p.hist)!;
const month = (s: GameState) => { s.month++; if (s.month > 11) { s.month = 0; s.year++; } s.stats.monthsPlayed++; s.player.actionsLeft = 3; M.machinaeMonthly(s); indiciaMonthly(s); };

describe('a plot of your own', () => {
  it('is offered on a man, by what he is to you, and one at a time', () => {
    const s = game(), p = man(s), d = deedsFor(s, p.id).find((x) => x.id === 'plot')!;
    expect(d.why).toBeNull(); const aims = choicesOf(s, d).map((c) => c.value); expect(aims).toEqual(expect.arrayContaining(['friend', 'client', 'ruin']));
    s.rivals = [{ famId: p.familyId, plan: 'consulship', progress: 40, since: 0, memory: [], tags: [] }]; s.families[p.familyId].headId = p.id;
    expect(M.aimsFor(s, p).map((a) => a.aim)).toContain('stand'); s.rivals[0].plan = 'marriage'; expect(M.aimsFor(s, p).map((a) => a.aim)).toContain('tie');
    takeOwn(s, d, 'client'); expect(M.plotNow(s)!.aim).toBe('client');
    expect(deedsFor(s, p.id)[0].id).toBe('plot_go');
    const q = Object.values(s.people).find((x) => x.id !== p.id && M.canPlot(s, x))!; expect(M.plotBar(s, q)).toMatch(/one plot/);
  });
  it('has one deed a month, three ways and more, and four months at most', () => {
    const s = game(), p = man(s); M.beginPlot(s, p, 'friend'); const m = M.plotNow(s)!;
    for (let i = 0; i < M.MONTHS && !m.found; i++) {
      const w = M.waysNow(s, m); expect(w.length).toBeGreaterThanOrEqual(2); const a = s.player.actionsLeft;
      expect(M.workOn(s, w[0].id)).toBe(true); expect(s.player.actionsLeft).toBe(a - 1); expect(M.workOn(s, w[1].id)).toBe(false); expect(m.says!.his).toBeTruthy(); month(s);
    }
    expect(m.step).toBe(4); expect(M.lieLow(s)).toBe(false); expect(M.strike(s)).toBe(true); expect(m.end).toBeTruthy(); M.putAway(s); expect(M.plotNow(s)).toBeUndefined(); expect(M.plotBar(s, p)).toMatch(/within the year/);
  });
  it('the side he watches goes worse and shows double; lying low makes him forget', () => {
    const s = game(), p = man(s); M.beginPlot(s, p, 'client'); const m = M.plotNow(s)!, w = M.waysNow(s, m)[1]; m.watch = w.side; const x = M.waysNow(s, m)[1];
    expect(x.watched).toBe(true); expect(x.odds).toBeLessThan(w.odds); expect(x.eye).toBe(2 * w.eye);
    m.eye = 60; m.move = 'advocate'; m.grip = 50; M.lieLow(s); expect(m.eye).toBe(30); expect(m.grip).toBe(45); expect(m.move).toBeUndefined();
  });
  it('his answer falls if he still suspects, and a found plot must be answered', () => {
    const s = game(), p = man(s); M.beginPlot(s, p, 'client'); const m = M.plotNow(s)!; m.eye = 90; m.move = 'advocate'; m.grip = 60; M.lieLow(s); expect(m.grip).toBe(37);
    m.found = 1; M.dropPlot(s); expect(M.plotNow(s)).toBeTruthy(); const i = s.player.influence; expect(M.answerHim(s, 'amends')).toBe(true); expect(s.player.influence).toBe(i - M.AMENDS); expect(m.end!.ok).toBe(false);
  });
  it('each end does what was promised', () => {
    for (const aim of ['client', 'tie', 'stand', 'friend'] as const) {
      const s = game(7), p = man(s); s.rivals = [{ famId: p.familyId, plan: aim === 'stand' ? 'consulship' : 'marriage', progress: 60, since: 0, memory: [], tags: [] }]; s.families[p.familyId].headId = p.id; p.dignitas = 200;
      expect(M.aimsFor(s, p).map((a) => a.aim)).toContain(aim);
      M.beginPlot(s, p, aim); const m = M.plotNow(s)!, c = s.player.clients; m.step = 1; m.grip = 93; let k = 0;
      while (!m.end?.ok && k++ < 40) { delete m.end; s.player.actionsLeft = 3; s.machinae!.now = m; M.strike(s); }
      expect(m.end!.ok, aim).toBe(true); expect(m.end!.text).not.toMatch(/undefined|NaN/);
      if (aim === 'client') expect(s.player.clients).toBeGreaterThan(c);
      if (aim === 'tie') expect(s.rivals![0].progress).toBe(0); if (aim === 'stand') expect(rivalWithdrawn(s, p.id)).toBe(true);
      if (aim === 'friend') { expect(bonded(s, p.id, 'amicitia')).toBe(true); expect(p.opinion).toBeGreaterThanOrEqual(20); }
    }
  });
  it('what only you have opens other ways', () => {
    const s = game(), p = man(s); M.beginPlot(s, p, 'client'); const m = M.plotNow(s)!, own = () => M.waysNow(s, m).filter((w) => w.own).map((w) => w.own);
    const t = player(s); t.traits = []; expect(own()).not.toContain('hold'); hold(s, p, 3); expect(own()).toContain('hold');
    expect(M.workOn(s, 'hold')).toBe(true); expect(dirtW(s, p)).toBe(0); month(s); t.traits = ['deceitful']; expect(own()).toContain('forge');
  });
  it('survives a save, and is dropped when its man is gone or it is left alone', () => {
    const s = game(), p = man(s); M.beginPlot(s, p, 'client'); hold(s, p, 2); const t = importSave(exportSave(s)); expect(M.plotNow(t)!.who).toBe(p.id); expect(dirtW(t, t.people[p.id])).toBe(2);
    for (let i = 0; i < 8; i++) month(s); expect(M.plotNow(s)).toBeUndefined();
    t.people[p.id].alive = false; month(t); expect(M.plotNow(t)).toBeUndefined(); expect(holdOn(t, p.id)).toBeUndefined();
  });
  it('few words', () => {
    const n = (t: string) => t.split(/\s+/).length;
    for (const w of [...WAYS, ...Object.values(OWN)]) { expect(n(w.yes), w.yes).toBeLessThanOrEqual(12); expect(n(w.no), w.no).toBeLessThanOrEqual(12); expect(n(w.name)).toBeLessThanOrEqual(6); expect(/[—–]/.test(w.yes + w.no)).toBe(false); }
    for (const t of [...Object.values(WATCH).flat(), ...Object.values(MOVES).flatMap((m) => [m.see, m.hit])]) expect(n(t)).toBeLessThanOrEqual(12);
    for (const a of ['client', 'tie', 'stand', 'friend'] as const) for (const l of ['quiet', 'plain', 'bold'] as const) expect(WAYS.filter((w) => w.aims.includes(a) && w.loud === l).length, `${a} ${l}`).toBeGreaterThanOrEqual(3);
  });
});

describe('ruin, and what you hold as a stroke', () => {
  const foe = (s: GameState): Person => Object.values(s.people).find((p) => M.canPlot(s, p) && p.senator && !ruinBar(s, p))!;
  it('to ruin him opens the contest of the season against that very man, and one thing at a time', () => {
    const s = game(), p = foe(s), d = deedsFor(s, p.id).find((x) => x.id === 'plot')!;
    expect(takeOwn(s, d, 'ruin')).toMatch(/^Ruin /); expect(certamenOf(s)).toMatchObject({ key: 'ruin', foe: p.id }); expect(M.plotNow(s)).toBeUndefined();
    expect(M.plotBar(s, p)).toMatch(/one thing at a time/); expect(ruinBar(s, p)).toBeTruthy();
    const t = game(), q = foe(t); M.beginPlot(t, q, 'client'); expect(ruinBar(t, q)).toMatch(/one plot/); expect(offers(t)).toEqual([]);
  });
  it('brings a column down on his board, is certain, and is spent once', () => {
    const s = game(), p = foe(s); ruinHim(s, p); expect(strokes(s, 0).some((x) => x.id === 'held')).toBe(false);
    hold(s, p, 3); const x = strokes(s, 0)[0]; expect(x).toMatchObject({ id: 'held', p: 1 }); expect(x.name).toContain(holdName(s, p));
    const dice = JSON.stringify(s.rng); expect(boardStrike(s, 'held', 0)).toBe(true); expect(JSON.stringify(s.rng)).toBe(dice);
    expect((certamenOf(s)!.b as { hp: number[] }).hp[0]).toBe(0); expect(dirtW(s, p)).toBe(0); expect(s.player.actionsLeft).toBe(2); expect(strokes(s, 1).some((y) => y.id === 'held')).toBe(false);
  });
  it('helps on the stair, the scales and in the streets as well', () => {
    for (const key of ['ear', 'street', 'match'] as const) for (let seed = 1; seed < 20; seed++) {
      const s = game(seed), o = allOffers(s).find((y) => y.key === key && y.foe && s.people[y.foe]); if (!o) continue;
      begin(s, o); const c = certamenOf(s)!, p = s.people[c.foe]; if (c.foeP) continue; hold(s, p, 2); const was = JSON.stringify(c.b); expect(boardStrike(s, 'held'), key).toBe(true); expect(JSON.stringify(c.b)).not.toBe(was); expect(c.last).not.toMatch(/undefined|NaN/); break;
    }
  });
  it('is a sixth move on the day of the vote, and is believed in the canvass', () => {
    const s = sampleGame('poll', 3)!, g = petitio(s)!, d = g.day!, i = d.ids.findIndex((id, n) => n > 0 && !!s.people[id] && !d.in.includes(id)), p = s.people[d.ids[i]];
    expect(dayStrokes(g, s)).not.toContain('dirt'); hold(s, p, 3); expect(dayStrokes(g, s)).toContain('dirt'); expect(dayStroke(s, 'dirt', i)).toMatchObject({ gain: 9, aim: 'man' }); expect(dayStroke(s, 'dirt', i).p).toBeCloseTo(0.9);
    const was = d.d[i], mine = d.d[0]; expect(dayStrike(s, 'dirt', i)).toBe(true); expect(d.said!.ok ? d.d[i] : d.d[0]).toBe(d.said!.ok ? was - 9 : mine - 2); expect(dirtW(s, p)).toBe(0); expect(dayStrokes(g, s)).not.toContain('dirt');
    expect(blackenChance(s, p.id)).toBeLessThan(1); hold(s, p, 1); expect(blackenChance(s, p.id)).toBe(1);
  });
});

describe('what you hold', () => {
  it('builds up by digging, and is never sought in vain twice running', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = game(seed), p = man(s); expect(canDig(s, p)).toBe(true); let vain = 0, k = 0;
      while (dirtW(s, p) < 3) {
        const was = dirtW(s, p); if (missed(s, p)) expect(sources(s, p)[1].odds).toBe(1);
        const t = dig(s, p, 'slaves'); expect(digBar(s, p)).toBeTruthy(); expect(t).not.toMatch(/undefined|\$/);
        if (dirtW(s, p) === was) vain++; else { expect(dirtW(s, p)).toBe(was + 1); expect(t).toContain(holdName(s, p)); vain = 0; }
        expect(vain).toBeLessThan(2); month(s); expect(++k).toBeLessThan(8);
      }
      expect(digBar(s, p)).toMatch(/all there is/);
    }
  });
  it('weighs in court by what it is, and the old action digs the same way', () => {
    const s = game(), p = man(s), e = evidenceAgainst(s, p); hold(s, p, 1); expect(evidenceAgainst(s, p)).toBe(Math.min(95, e + 10)); hold(s, p, 3); expect(evidenceAgainst(s, p)).toBe(Math.min(95, e + 30));
    const f = Object.values(s.families).find((x) => !x.isPlayer && x.id !== p.familyId && headHere(s, x.id))!; s.sflags.nemesis = f.id; const a = ACTIONS.find((x) => x.id === 'feud_dirt')!;
    let k = 0; while (!a.blocked!(s)?.startsWith('You already') && k++ < 12) { a.run(s); month(s); } expect(dirtW(s, headHere(s, f.id))).toBe(3);
  });
  it('is spent on the man himself, for one thing', () => {
    for (const k of ['peace', 'favour', 'silver', 'back'] as const) {
      const s = game(5), p = man(s); hold(s, p, 3); s.families[p.familyId].wealth = 80000; s.rivals = [{ famId: p.familyId, plan: 'coalition', progress: 70, since: 0, memory: [], tags: [] }]; s.families[p.familyId].headId = p.id;
      expect(usesOf(s, p).map((u) => u.k)).toContain(k); const cash = s.player.money, op = p.opinion; let t = '', n = 0;
      while (n++ < 20) { hold(s, p, 3); s.player.actionsLeft = 1; t = useHold(s, p, k); if (!dirtW(s, p)) break; }
      expect(dirtW(s, p)).toBe(0); expect(t).not.toMatch(/undefined|NaN/);
      if (k === 'peace') expect(s.rivals[0].progress).toBe(0); if (k === 'favour') expect(s.player.favours.some((f) => f.personId === p.id && f.dir === 'due')).toBe(true); if (k === 'silver') expect(s.player.money).toBeGreaterThan(cash); if (k === 'back') expect(p.opinion).toBeGreaterThan(op);
    }
  });
});

describe('doors into history', () => {
  const at = (door: Door, seed = 4): GameState => {
    const sc = START.filter(([, y]) => y <= door.from[0]).pop()!;
    const s = game(seed, sc[0]); s.year = door.from[0]; s.month = door.from[1]; player(s).birthYear = s.year - 32; if (s.year === 0) throw new Error('no such year'); return s;
  };
  const START: [string, number][] = [['hannibal', -218], ['gracchi', -140], ['social', -91], ['catiline', -63], ['tiberius', 19], ['nero', 68], ['trajan', 98], ['decius', 250], ['diocletian', 303], ['constantine', 312]];
  it('every start has two or more, and each opens to a man who is known', () => {
    for (const [i, [id, y]] of START.entries()) expect(DOORS.filter((d) => d.from[0] >= y && d.from[0] < (START[i + 1]?.[1] ?? 999)).length, id).toBeGreaterThanOrEqual(2);
    const shut: string[] = [];
    for (const d of DOORS) {
      const s = at(d); s.player.command = undefined; delete s.player.soldier; delete s.player.post; delete s.player.staffPost; player(s).senator = true; player(s).gender = 'm';
      if (d.key.includes('otho') || d.key.includes('verginius') || d.key.includes('maxentius_y') || d.key.includes('etruscus')) for (const p of Object.values(s.people)) if (p.hist && d.key.includes(p.hist)) p.alive = true;
      const o = doorsNow(s).find((x) => x.door.id === d.id); if (!o) { shut.push(d.id); continue; }
      o.man.opinion = 40; const deed = deedsFor(s, o.man.id)[0]; expect(deed.id, d.id).toBe('door');
      const ap = s.player.actionsLeft; takeOwn(s, doorOf(s, o.man.id)[0].door.id === d.id ? deed : { ...deed, arg: d.id }); expect(s.player.actionsLeft).toBe(ap - 1); expect(s.pending[0].eventId).toBe(`door_${d.id}`); expect(doorsNow(s).some((x) => x.door.id === d.id)).toBe(false);
      const ev = EVENTS[`door_${d.id}`];
      d.choices.forEach((_c, i) => {
        const t = JSON.parse(JSON.stringify(s)) as GameState; const opt = ev.options[i]; if (opt.blocked?.(t, {})) return;
        const h = typeof opt.hint === 'function' ? opt.hint(t, {}) : opt.hint; expect(h, `${d.id} ${i}`).toBeTruthy(); const b = JSON.stringify([t.player, t.people]); const out = opt.effect(t, {}); expect(out).not.toMatch(/undefined|NaN/); expect(JSON.stringify([t.player, t.people])).not.toBe(b);
      });
    }
    expect(shut).toEqual([]);
  });
  it('are shut to a man he does not know, and say so', () => {
    const d = DOORS.find((x) => x.id === 'caesar')!, s = at(d), o = doorsNow(s).find((x) => x.door.id === 'caesar')!; o.man.opinion = 0; const f = s.families[o.man.familyId]; f.relation = 0;
    expect(doorsNow(s).find((x) => x.door.id === 'caesar')!.why).toMatch(/opinion 0 of 10/); expect(goIn(s, 'caesar')).toMatch(/better of you/); expect(s.pending.length).toBe(0);
  });
  it('to Spain with Caesar, and the surety paid back', () => {
    const d = DOORS.find((x) => x.id === 'caesar')!, s = at(d), o = doorsNow(s).find((x) => x.door.id === 'caesar')!, t = JSON.parse(JSON.stringify(s)) as GameState;
    EVENTS.door_caesar.options[0].effect(s, {}); expect(s.player.staffPost).toMatchObject({ governorId: o.man.id, province: 'hispania_ulterior' });
    const cash = t.player.money; EVENTS.door_caesar.options[1].effect(t, {}); expect(t.player.money).toBe(cash - 10_000); t.year = -60; t.month = 5; ianuaeMonthly(t); expect(t.player.money).toBe(cash - 10_000); t.month = 6; ianuaeMonthly(t); ianuaeMonthly(t); expect(t.player.money).toBe(cash + 4000); expect(t.player.favours.some((f) => f.personId === o.man.id && f.dir === 'due')).toBe(true);
  });
  it('rolls nothing where no door is taken, and says it in few words', () => {
    const s = at(DOORS[0]), r = s.rng; doorsNow(s); ianuaeMonthly(s); expect(s.rng).toEqual(r);
    const n = (t: string) => t.split(/\s+/).length;
    for (const d of DOORS) { expect(n(d.text), d.id).toBeLessThanOrEqual(45); expect(n(d.name), d.name).toBeLessThanOrEqual(8); expect(n(d.news), d.news).toBeLessThanOrEqual(12); for (const c of d.choices) expect(n(c.label), c.label).toBeLessThanOrEqual(12); }
  });
});

describe('great men speak of their own month', () => {
  it('of a divorce, an office won, an office laid down, and not to an enemy', () => {
    const s = game(4, 'catiline'); s.year = -61; s.month = 1; const c = Object.values(s.people).find((p) => p.hist === 'caesar')!; c.opinion = 10; expect(saysText(s, c)).toMatch(/divorced Pompeia/); c.opinion = -40; expect(saysText(s, c)).not.toMatch(/Pompeia/);
    const p = man(s); p.opinion = 10; p.currentOffice = 'praetor'; s.month = 0; expect(saysText(s, p)).toMatch(/court from the first hour/); delete p.currentOffice; p.offices.push({ office: 'praetor', year: s.year - 1 }); expect(saysText(s, p)).toMatch(/laid down/); s.month = 5; expect(saysText(s, p)).not.toMatch(/laid down/);
  });
});

describe('favours chosen, and lenders', () => {
  it('a man lends what he has, and calls it in at a bad time if you fell out', () => {
    const s = game(6), l = lenders(s); expect(l.length).toBeGreaterThan(0); const p = l[0], f = s.families[p.familyId];
    f.wealth = 40_000; expect(sizesOf(s, p)).toEqual([12_000]); f.wealth = 500_000; expect(sizesOf(s, p)).toEqual([50_000, 150_000]);
    s.player.debts = []; ACTIONS.find((a) => a.id === 'borrow')!.run(s, `${p.id}:50000`); const d = s.player.debts![0]; expect(d.amount).toBe(68_000);
    s.year++; s.pending = []; p.opinion = -20; creditorsMonthly(s); expect(s.pending.length).toBe(0); // no bad time yet
    s.player.candidacy = { office: 'aedile', year: s.year, endorsements: [], canvass: {}, bribes: 0 } as never; creditorsMonthly(s);
    expect(s.pending[0].eventId).toBe('debt_due'); expect(d.early).toBe('canvass'); expect(d.amount).toBe(56_000); expect(EVENTS.debt_due.text(s, s.pending[0].ctx)).toMatch(/middle of your canvass/);
    const t = game(6), q = lenders(t)[0]; t.player.debts = []; ACTIONS.find((a) => a.id === 'borrow')!.run(t, `${q.id}:50000`); t.year++; t.pending = []; q.opinion = 20; t.player.candidacy = s.player.candidacy; creditorsMonthly(t); expect(t.pending.length).toBe(0);
  });
  it('a favour is named with its price, and paid', () => {
    const s = game(6), p = man(s); p.opinion = 90; const f = Object.values(s.families).find((x) => !x.isPlayer && x.id !== p.familyId && headHere(s, x.id))!; s.sflags.nemesis = f.id;
    const a = ACTIONS.find((x) => x.id === 'ask_favour')!, o = (a.arg as { options: (s: GameState) => { value: string; detail?: string }[] }).options(s).find((x) => x.value === `${p.id}|know`)!;
    expect(o.detail).toMatch(/price: influence −4/); const i = s.player.influence; let k = 0; while (!dirtW(s, headHere(s, f.id)) && k++ < 30) { delete s.flags.askedAt; a.run(s, o.value); }
    expect(dirtW(s, headHere(s, f.id))).toBe(1); expect(s.player.influence).toBe(i - 4); expect(bonded(s, p.id, 'gratia')).toBe(true);
  });
});
