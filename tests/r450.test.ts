// Round 450: the governor's neighbours (consultant defects I8 and I10). A governor and an exile can write to their
// friends abroad (Cicero to Deiotarus and Ariobarzanes from Cilicia, Letters to Friends 15.2 and 15.4; Ovid to Cotys
// from Tomis, Ex Ponto 2.9), a governor more cheaply and quickly to the courts on his province's border; the world map
// marks everyone the house knows abroad and the courts that took it in exile; the province map names each people's
// ruler, Rome's footing, their regard and the house's friend there; and four scenes come to a governor from the friendly
// courts on his border (engine/finitimi.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ACTIONS, actionBlocked, performAction } from '../src/engine/actions';
import { amiciExteriMonthly, answerMonths, barOf, costOf, courierCost, roadOf, seatOfCommand } from '../src/engine/amiciExteri';
import { exterKey, knowExterus } from '../src/engine/exteri';
import { foreignOf, rulerNow } from '../src/engine/foreignState';
import { provState } from '../src/engine/provstate';
import { FIN, FIN_KINDS, LEND, LEVY, MARCH, PLOT, finCourts, finitimiMonthly, queueFin, type FinKind } from '../src/engine/finitimi';
import { POWER_DEFS } from '../src/data/powers';
import { player } from '../src/engine/util';
import { knownAbroad, knownLine, mapLayout, overlaps, refugeLine, type Box, type MapFrame } from '../src/ui/map';
import { borderCourts, courtOfLabel, peopleTip, type TipBody } from '../src/ui/provinceMap';
import type { GameState } from '../src/engine/types';

const FRAMES: MapFrame[] = ['known', 'east', 'mediterranean'];

/** A man of fifty in the year given, in Rome, with no friends abroad yet and plain oratory (50% against PLOT.warnDc). */
function fresh(year = -51, seed = 450): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'catiline' } as never);
  s.year = year; s.month = 0; s.pending = [];
  s.world.wars = [];
  s.exteri = {};
  for (const f of Object.values(s.foreign ?? {})) { delete f.friend; f.you = 0; f.attitude = 20; delete f.lastAt; }
  const pc = player(s);
  pc.birthYear = year - 50; pc.exiled = false; pc.dignitas = 40;
  pc.traits = []; pc.health = 80; pc.stats.oratory = PLOT.warnDc;
  s.player.inRome = true;
  s.player.command = undefined;
  s.player.money = 100_000;
  s.player.influence = 0;
  s.player.actionsLeft = 20;
  return s;
}
/** The same man governing a province (as tests/r431.test.ts sets one up). */
function governor(year: number, prov: string, seed = 450): GameState {
  const s = fresh(year, seed);
  s.player.inRome = false;
  s.player.command = { province: prov, legions: 2, loyalty: 60, untilYear: year + 2, extorted: 0 } as never;
  return s;
}
const act = (id: string) => ACTIONS.find((a) => a.id === id)!;
const opt = (s: GameState, id: string, key: string) => act(id).arg!.options(s).find((o) => o.value === key);
/** A month of the calendar, with no year 0. */
function tick(s: GameState): void {
  s.stats.monthsPlayed++;
  s.month++;
  if (s.month > 11) { s.month = 0; s.year = s.year === -1 ? 1 : s.year + 1; }
}
/** Run the letters' answers for n months. */
function months(s: GameState, n: number): void {
  for (let i = 0; i < n; i++) { tick(s); amiciExteriMonthly(s); s.pending = []; }
}
const otherSocial = () => ACTIONS.find((a) => a.category === 'social' && !a.id.startsWith('ext_'))!;

describe('R450 I8: the governor and the exile can write to a king', () => {
  it('a governor writes to a court on his border at less than Rome\'s price, and is answered sooner; elsewhere at Rome\'s', () => {
    const s = governor(-51, 'cilicia');
    const near = knowExterus(s, 'cappadocia', 'Sosipater', 'friend', { note: 'met at the court of Ariobarzanes' });
    knowExterus(s, 'numidia', 'Gauda', 'friend', { note: 'swore guest-friendship with your father' });
    // the letters are no longer refused for a man governing abroad; anything else social still is
    expect(actionBlocked(s, act('ext_letter'))).toBeNull();
    expect(actionBlocked(s, otherSocial())).toBe('You are governing abroad.');
    // Cappadocia borders Cilicia: half the price and half the time, from Tarsus
    const road = roadOf(s, 'cappadocia');
    expect(road).toMatchObject({ from: 'province', town: 'Tarsus' });
    expect(seatOfCommand(s)).toBe('Tarsus');
    expect(road.cost).toBeLessThan(courierCost('cappadocia'));
    expect(road.months).toBeLessThan(answerMonths('cappadocia'));
    expect(costOf(s, near, 'letter')).toBe(road.cost);
    // Numidia does not: Rome's price, Rome's time
    expect(roadOf(s, 'numidia')).toMatchObject({ from: 'rome', town: 'Rome', cost: courierCost('numidia'), months: answerMonths('numidia') });
    // the picker shows where it sets out and how soon he answers; the details compare it with Rome
    const o = opt(s, 'ext_letter', exterKey('cappadocia', 'Sosipater'))!;
    expect(o.disabled).toBeUndefined();
    expect(o.label).toContain(`${road.cost.toLocaleString('en-US')} denarii from Tarsus, answer in ${road.months} month`);
    expect(o.detail).toContain('A messenger\'s journey from Tarsus to ');
    expect(o.detail).toContain(`(from Rome ${courierCost('cappadocia').toLocaleString('en-US')} denarii, and ${answerMonths('cappadocia')} months)`);
    const far = opt(s, 'ext_letter', exterKey('numidia', 'Gauda'))!;
    expect(far.label).not.toContain('from Tarsus');
    expect(far.detail).not.toContain('from Rome');
    expect(act('ext_letter').gain!(s)).toContain('Governing, you write from Tarsus');
    // he sends it: the lower price is paid, and the answer is due in the shorter time
    const m0 = s.player.money;
    const t = performAction(s, 'ext_letter', exterKey('cappadocia', 'Sosipater'));
    expect(t).toContain('from Tarsus');
    expect(t).toContain(`−${road.cost.toLocaleString('en-US')} denarii`);
    expect(s.player.money).toBe(m0 - road.cost);
    expect(near.wait!.at).toBe(s.stats.monthsPlayed + road.months);
    months(s, road.months - 1);
    expect(near.wait).toBeDefined();
    months(s, 1);
    expect(near.wait).toBeUndefined();
    expect(near.answered).toBeDefined();
  });

  it('an exile writes to anyone but a people at war with Rome, openly or in secret', () => {
    const s = fresh(-88);
    player(s).exiled = true;
    const friend = knowExterus(s, 'numidia', 'Gauda', 'friend', { note: 'swore guest-friendship with you' });
    const enemy = knowExterus(s, 'pontus', 'Dorylaus', 'friend', { note: 'lodged in your house' });
    // Rome and Pontus at war (data/powersEast.ts warName)
    s.world.wars = [{ id: 'wx', name: POWER_DEFS.pontus.warName!, province: 'asia', enemyStrength: 50, startedYear: s.year, progress: 0, severity: 1 } as never];
    expect(actionBlocked(s, act('ext_letter'))).toBeNull();
    expect(actionBlocked(s, otherSocial())).toBe('You are in exile.');
    expect(barOf(s, friend, 'letter')).toBeUndefined();
    expect(barOf(s, enemy, 'letter')).toMatch(/^You are in exile, and .+ are at war with Rome/);
    expect(barOf(s, enemy, 'secret')).toMatch(/^You are in exile, and .+ are at war with Rome/);
    // the only man a secret letter could go to is across the lines: the action is closed, and costs nothing
    expect(actionBlocked(s, act('ext_secret'))).toMatch(/^You are in exile, and /);
    const m0 = s.player.money;
    expect(performAction(s, 'ext_secret', exterKey('pontus', 'Dorylaus'))).toMatch(/^You are in exile/);
    expect(performAction(s, 'ext_letter', exterKey('pontus', 'Dorylaus'))).toMatch(/^You are in exile/);
    expect(s.player.money).toBe(m0);
    expect(enemy.wait).toBeUndefined();
    // the letter to a friend at peace goes, at Rome's price
    const t = performAction(s, 'ext_letter', exterKey('numidia', 'Gauda'));
    expect(t).toContain('from your exile');
    expect(s.player.money).toBe(m0 - courierCost('numidia'));
    expect(friend.wait).toBeDefined();
    expect(act('ext_letter').gain!(s)).toContain('In exile you may write to anyone but a people at war with Rome');
  });

  it('an exile at a court abroad writes to a man of that court for 50 denarii, answered within the month', () => {
    const s = fresh(-60);
    player(s).exiled = true;
    s.sflags.refugeCourt = 'numidia';
    const x = knowExterus(s, 'numidia', 'Gauda', 'friend', { note: 'swore guest-friendship with you' });
    expect(roadOf(s, 'numidia')).toMatchObject({ from: 'court', cost: 50, months: 1 });
    expect(costOf(s, x, 'letter')).toBe(50);
    expect(roadOf(s, 'cappadocia').from).toBe('rome');
    const m0 = s.player.money;
    performAction(s, 'ext_letter', exterKey('numidia', 'Gauda'));
    expect(s.player.money).toBe(m0 - 50);
    expect(x.wait!.at).toBe(s.stats.monthsPlayed + 1);
  });
});

describe('R450 I10: the world map marks the house\'s people abroad and its refuges', () => {
  /** Boxes of the names already written: the courts' names and the provinces' name blocks. */
  const names = (L: ReturnType<typeof mapLayout>): Box[] => [...L.capNames.flatMap((n) => (n ? [n.b] : [])), ...L.provLabels.flatMap((l) => (l ? [l.block] : []))];
  it('marks everyone the house knows abroad beside the guest-friend, clear of every name, with role, regard and last answer', () => {
    const s = fresh(-51);
    foreignOf(s, 'numidia').friend = 'Hiempsal';
    knowExterus(s, 'numidia', 'Hiempsal', 'friend', { note: 'swore guest-friendship with your father' });
    const gauda = knowExterus(s, 'numidia', 'Gauda', 'go', { note: 'came to your tribunal' });
    const sos = knowExterus(s, 'cappadocia', 'Sosipater', 'friend', { note: 'met at court' });
    knowExterus(s, 'armenia', 'Mithrobarzanes', 'envoy', { note: 'came to your door' });
    gauda.answered = (s.year - 1) * 12 + 3; gauda.answer = 'warmly'; gauda.regard = 45;
    const known = knownAbroad(s).map((x) => x.name);
    expect(known).toEqual(expect.arrayContaining(['Gauda', 'Sosipater', 'Mithrobarzanes']));
    expect(known).not.toContain('Hiempsal'); // the guest-friend has his gold house
    let marks = 0;
    for (const frame of FRAMES) for (const view of ['wars', 'regard', 'trade'] as const) {
      const L = mapLayout(s, frame, view);
      const shown = L.acquaintances.flatMap((a) => a.names);
      expect(shown).not.toContain('Hiempsal');
      for (const a of L.acquaintances) {
        marks++;
        for (const n of names(L)) expect(overlaps(a.mark, n), `${frame} ${view}: ${a.label}`).toBe(false);
        for (const f of L.friends) expect(overlaps(a.mark, f.house), `${frame} ${view}: ${a.label}`).toBe(false);
        for (const b of L.acquaintances) if (b !== a) expect(overlaps(a.mark, b.mark), `${frame} ${view}: ${a.label}`).toBe(false);
        // the names are written only in the Your-house view
        if (view !== 'regard') expect(a.at).toBeUndefined();
      }
      if (frame === 'known') expect(shown).toEqual(expect.arrayContaining(['Gauda', 'Sosipater', 'Mithrobarzanes']));
    }
    expect(marks).toBeGreaterThan(8);
    // the hover: who he is to your house, where, his regard and his last answer
    const line = knownLine(s, gauda);
    expect(line).toMatch(/^Gauda, a go-between, (at|in) /);
    expect(line).toContain('among the Numidians');
    expect(line).toContain('His regard: a friend (+45)');
    expect(line).toContain('last answered');
    expect(line).toContain('warmly');
    expect(knownLine(s, sos)).toContain('not yet written to');
    // one under your roof is not marked abroad
    sos.at = 'house';
    expect(knownAbroad(s).map((x) => x.name)).not.toContain('Sosipater');
  });

  it('marks the court that took the house in exile, with its years, and its hover names the court and the ruler', () => {
    const s = fresh(-51);
    s.sflags.refugeAt = 'numidia:-63:-60:Hiempsal:home';
    let seen = 0;
    for (const frame of FRAMES) for (const view of ['wars', 'regard'] as const) {
      const L = mapLayout(s, frame, view);
      const r = L.refuges.find((x) => x.id === 'numidia');
      if (frame !== 'east') expect(r, `${frame} ${view}`).toBeDefined();
      if (!r) continue;
      seen++;
      expect(r.years).toBe('63–60 BC');
      expect(r.stands).toBe(true);
      for (const n of names(L)) expect(overlaps(r.mark, n), `${frame} ${view}`).toBe(false);
      for (const a of L.acquaintances) expect(overlaps(r.mark, a.mark)).toBe(false);
      for (const f of L.friends) expect(overlaps(r.mark, f.house)).toBe(false);
      expect(refugeLine(s, r.key)).toMatch(/^Your refuge at the court of King Hiempsal of Numidia .+, 63–60 BC$/);
    }
    expect(seen).toBeGreaterThanOrEqual(4);
    // while he is there again, "since"; one mark for both stays at the same seat
    s.sflags.refugeAt = 'numidia:-63:-60:Hiempsal:home,numidia:-50';
    s.sflags.refugeCourt = 'numidia';
    player(s).exiled = true;
    s.year = -50;
    const L = mapLayout(s, 'known', 'regard');
    expect(L.refuges.filter((x) => x.id === 'numidia')).toHaveLength(1);
    expect(L.refuges.find((x) => x.id === 'numidia')!.years).toBe('63–60 BC, since 50 BC');
    // a people since gone keeps its mark, which no longer opens a card
    s.year = -30;
    delete s.sflags.refugeCourt;
    player(s).exiled = false;
    const gone = mapLayout(s, 'known', 'regard').refuges.find((x) => x.id === 'numidia');
    expect(gone).toBeDefined();
    expect(gone!.stands).toBe(false);
  });
});

describe('R450 I10: the province map names each people\'s ruler, footing, regard and friend', () => {
  const row = (lines: TipBody['lines'], label: string): string | undefined => {
    const r = lines.find((l) => Array.isArray(l) && l[0] === label);
    return Array.isArray(r) ? r[1] : undefined;
  };
  it('the Galatians beyond Asia in 51 BC: Deiotarus, a client king, their regard for you and your guest-friend there', () => {
    const s = fresh(-51);
    foreignOf(s, 'galatians').you = 25;
    foreignOf(s, 'galatians').friend = 'Brogitarus';
    knowExterus(s, 'galatians', 'Adiatorix', 'go', { note: 'came to your tribunal' });
    expect(courtOfLabel(s, 'GALATAE')).toBe('galatians');
    const tip = peopleTip(s, 'asia', 'GALATAE', false);
    expect(tip.kind).toBe('beyond the border · Galatia');
    expect(row(tip.lines, 'Ruled by')).toContain(rulerNow(s, 'galatians')!);
    expect(row(tip.lines, 'Ruled by')).toContain('Deiotarus');
    expect(row(tip.lines, 'With Rome')).toBe('a client kingdom');
    expect(row(tip.lines, 'Their regard for you')).toBe('warm (+25)');
    expect(row(tip.lines, 'Your guest-friend there')).toMatch(/^Brogitarus, (at|in) /);
    expect(row(tip.lines, 'Known to your house')).toContain('Adiatorix');
    expect(row(tip.lines, 'Their mood towards Rome')).toMatch(/\((\+\d+|0|−\d+)\)$/);
    expect(tip.foot).toContain('Click');
  });
  it('the Parthians beyond Syria, then the Persians; a people that stands for no court, Italy and the sea as before', () => {
    const s = fresh(-51);
    foreignOf(s, 'parthia').you = -25;
    const parthi = peopleTip(s, 'syria', 'PARTHI', false);
    expect(row(parthi.lines, 'Ruled by')).toContain('Orodes II');
    expect(row(parthi.lines, 'With Rome')).toBe('hostile');
    expect(row(parthi.lines, 'Their regard for you')).toBe('hostile (−25)');
    const p = fresh(250);
    expect(courtOfLabel(p, 'PERSAE')).toBe('persia');
    const persia = row(peopleTip(p, 'syria', 'PERSAE', false).lines, 'Ruled by');
    expect(persia).toBeDefined();
    if (rulerNow(p, 'persia')) expect(persia).toContain(rulerNow(p, 'persia')!);
    // the Dardani stand for no court of the game: one plain line, as before
    const dardani = peopleTip(s, 'macedonia', 'DARDANI', false);
    expect(dardani.lines).toHaveLength(1);
    expect(typeof dardani.lines[0]).toBe('string');
    expect(peopleTip(s, 'sicilia', 'ITALIA', false).lines[0]).toContain('Rome\'s own land');
    expect(peopleTip(s, 'sicilia', 'MARE AFRICUM', true).lines).toEqual(['Open water: ships, grain and pirates.']);
    // Galatia a Roman province: the name stands for no court
    expect(courtOfLabel(fresh(-20), 'GALATAE')).toBeUndefined();
    // the courts on Cilicia's border in 51 BC, for the side panel
    expect(borderCourts(s, 'cilicia').map((d) => d.id)).toEqual(expect.arrayContaining(['cappadocia', 'galatians', 'commagene']));
  });
});

describe('R450: the governor\'s neighbours (engine/finitimi.ts)', () => {
  it('come to a governor of a province on a friendly court\'s border, in his province, not before their month, once each', () => {
    const s = governor(-51, 'cilicia', 7);
    for (const k of FIN_KINDS) expect(finCourts(s, 'cilicia', k).length, k).toBeGreaterThan(0);
    expect(finCourts(s, 'cilicia', 'levy')).toEqual(expect.arrayContaining(['cappadocia', 'galatians']));
    expect(finCourts(s, 'syria', 'levy')).not.toContain('parthia'); // a King of Kings lends no governor his army
    const seen: { id: string; power: string; at: number; courts: string[] }[] = [];
    for (let i = 0; i < 240 && seen.length < 4; i++) {
      finitimiMonthly(s);
      for (const p of s.pending) {
        const k = String(p.eventId).slice(4) as FinKind;
        seen.push({ id: p.eventId, power: String(p.ctx.power), at: s.stats.monthsPlayed - (s.flags.finStart ?? 0), courts: finCourts(s, 'cilicia', k) });
        expect(EVENTS[p.eventId].valid!(s, p.ctx)).toBe(true);
      }
      s.pending = [];
      tick(s);
    }
    expect(seen.length).toBe(4);
    expect(new Set(seen.map((x) => x.id)).size).toBe(4); // each scene once in a command
    for (const x of seen) {
      expect(x.at).toBeGreaterThanOrEqual(FIN.first);
      expect(x.courts).toContain(x.power);
    }
    for (let i = 1; i < seen.length; i++) expect(seen[i].at - seen[i - 1].at).toBeGreaterThanOrEqual(FIN.gap);
    // a new command starts the count again
    s.player.command = { province: 'syria', legions: 2, loyalty: 60, untilYear: s.year + 2, extorted: 0 } as never;
    finitimiMonthly(s);
    expect(s.sflags.finProv).toBe('syria');
    expect(s.flags.finDone).toBe(0);
  });
  it('do not come to a governor in Rome, to one whose province borders no friendly court, or once the command ends', () => {
    const r = governor(-51, 'cilicia');
    r.player.inRome = true;
    const sic = governor(-51, 'sicilia');
    for (const k of FIN_KINDS) expect(finCourts(sic, 'sicilia', k)).toEqual([]);
    for (let i = 0; i < 80; i++) {
      for (const s of [r, sic]) { finitimiMonthly(s); expect(s.pending).toEqual([]); tick(s); }
    }
    const s = governor(-51, 'cilicia');
    queueFin(s, 'plot', 'cappadocia', 'cilicia');
    const p = s.pending[0];
    expect(EVENTS[p.eventId].valid!(s, p.ctx)).toBe(true);
    s.player.command = undefined;
    expect(EVENTS[p.eventId].valid!(s, p.ctx)).toBe(false);
    s.pending = [];
    finitimiMonthly(s);
    expect(s.sflags.finProv).toBeUndefined();
    expect(s.flags.finDone).toBeUndefined();
  });

  it('name the year\'s ruler, or the chiefs where none rules', () => {
    const s = governor(-51, 'cilicia');
    for (let i = 0; i < 6; i++) {
      queueFin(s, 'plot', 'cappadocia', 'cilicia');
      queueFin(s, 'levy', 'galatians', 'cilicia');
      queueFin(s, 'march', 'galatians', 'cilicia');
    }
    for (const p of s.pending) {
      const text = EVENTS[p.eventId].text(s, p.ctx);
      expect(text).toContain(p.ctx.power === 'cappadocia' ? 'Ariobarzanes III' : 'Deiotarus');
      expect(text).not.toMatch(/undefined|NaN|null|Chiefs of/);
    }
    expect(EVENTS.fin_levy.title(s, { power: 'galatians', prov: 'cilicia' })).toBe('A King\'s Levy');
    expect(EVENTS.fin_march.title(s, { power: 'galatians', prov: 'cilicia' })).toBe('A King Marches Without Leave');
    expect(EVENTS.fin_plot.options[2].labelFn!(s, { power: 'cappadocia', prov: 'cilicia' })).toBe('A king\'s quarrels with his own court are his own.');
    // a people of tribes with no one ruler this year: its chiefs, and their horsemen
    const t = governor(-51, 'cilicia');
    const tribes = Object.values(POWER_DEFS).find((d) => d.kind === 'tribes' && d.from <= -51 && (d.to ?? 999) >= -51 && !rulerNow(t, d.id))!;
    expect(tribes).toBeDefined();
    const g = { power: tribes.id, prov: 'cilicia' };
    expect(EVENTS.fin_levy.text(t, g)).toContain(`Chiefs of ${tribes.people} ride in to Tarsus`);
    expect(EVENTS.fin_levy.title(t, g)).toBe('A Levy from Beyond the Border');
    // a kingdom with no king in the year's list (Thrace in 40 BC): its envoys, in words that name no ruler
    const th = governor(-40, 'macedonia');
    const k = { power: 'thracians', prov: 'macedonia' };
    expect(rulerNow(th, 'thracians')).toBeUndefined();
    expect(finCourts(th, 'macedonia', 'levy')).toContain('thracians');
    expect(finCourts(th, 'macedonia', 'plot')).not.toContain('thracians'); // a plot needs a king to plot against
    expect(EVENTS.fin_levy.text(th, k)).toMatch(/^Envoys of the Thracians come to your tribunal at \S/);
    expect(EVENTS.fin_levy.title(th, k)).toBe('A Levy from Beyond the Border');
  });

  it('each answer does what its hint says, to money, Dignitas, Influence, their regard and attitude, the legions and the province', () => {
    for (const k of FIN_KINDS) for (const atWar of [false, true]) {
      const s = governor(-51, 'cilicia', 11);
      if (atWar) s.world.wars = [{ id: 'wy', name: 'the Isaurian brigands', province: 'cilicia', enemyStrength: 40, startedYear: s.year, progress: 0, severity: 1 } as never];
      const id = k === 'levy' ? 'galatians' : 'cappadocia';
      queueFin(s, k, id, 'cilicia');
      const { eventId, ctx } = s.pending[0];
      s.pending = [];
      const ev = EVENTS[eventId];
      expect(ev.text(s, ctx)).not.toMatch(/undefined|NaN|null/);
      ev.options.forEach((o, i) => {
        const hint = o.hint!(s, ctx);
        expect(hint, `${eventId} ${i}`).toMatch(/^[A-Z−0-9]/);
        expect(hint, `${eventId} ${i}`).toMatch(/\d/);
        expect(o.blocked?.(s, ctx) ?? null).toBeNull();
        const low = hint.toLowerCase();
        const outcomes = new Set<string>();
        for (let seed = 1; seed <= 40; seed++) {
          const t = JSON.parse(JSON.stringify(s)) as GameState;
          t.rng = seed * 7919;
          const f0 = foreignOf(t, id);
          const ps0 = provState(t, 'cilicia');
          const b = { money: t.player.money, dig: player(t).dignitas, inf: t.player.influence, you: f0.you ?? 0, att: f0.attitude, loy: t.player.command!.loyalty, unrest: ps0.unrest, rep: ps0.rep, war: t.world.wars[0]?.progress ?? 0 };
          const out = o.effect(t, ctx);
          const f = foreignOf(t, id);
          const ps = provState(t, 'cilicia');
          const d: [string, number][] = [
            ['denarii', t.player.money - b.money], ['Dignitas', player(t).dignitas - b.dig], ['Influence', t.player.influence - b.inf],
            ['their regard for you', (f.you ?? 0) - b.you], ['their attitude to Rome', Math.round(f.attitude - b.att)],
            ['the legions\' loyalty', t.player.command!.loyalty - b.loy], ['the province\'s unrest', ps.unrest - b.unrest],
            ['the province\'s regard for you', ps.rep - b.rep], ['the war in your province', (t.world.wars[0]?.progress ?? 0) - b.war],
          ];
          const where = `${eventId} option ${i} (seed ${seed}): ${hint} => ${out}`;
          expect(out, where).not.toMatch(/undefined|NaN|null|\+0\b/);
          // every change the answer made is stated, with its number, in the hint and in the result
          for (const [what, v] of d) {
            if (!v) continue;
            const n = `${v < 0 ? '−' : '+'}${Math.abs(v).toLocaleString('en-US')}`;
            if (what === 'denarii') { expect(hint, where).toContain(`${n} denarii`); expect(out, where).toContain(`${n} denarii`); continue; }
            expect(low, where).toContain(`${what.toLowerCase()} ${n}`);
            expect(out, where).toContain(n);
          }
          outcomes.add(d.filter(([, v]) => v).map(([w, v]) => `${w}:${v}`).join(' '));
        }
        // a choice with odds shows both its outcomes over the forty tries; one without, a single outcome
        if (/\d+%/.test(hint)) expect(outcomes.size, `${eventId} ${i}: ${hint}`).toBe(2);
        else expect(outcomes.size, `${eventId} ${i}: ${hint}`).toBe(1);
      });
    }
    // the risky choices are risky, and the dearer levy costs more than the horse alone
    expect(LEVY.grain).toBeGreaterThan(LEVY.horse);
    expect(PLOT.marchOdds).toBeGreaterThan(0.5);
    expect(LEND.blood).toBeLessThan(0.5);
    expect(MARCH.complaint).toBeLessThan(0.5);
  });
});
