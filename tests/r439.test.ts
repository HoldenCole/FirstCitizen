// Round 439: the prince met in Rome comes back a king. Each day comes once in its year to a player who can be there,
// as a friend's letter to a senator away and as a line to anyone else; it needs its court, its king and its Caesar;
// a prince raised in the house is told by engine/regii.ts instead; every choice's hint states what its effect does;
// the man goes into the house's record, and the echoes find him there (and greet an heir, and remember a slight);
// and every imperial start reaches at least one of these days inside a first life.
import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/regesRedeuntes';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { exterus, knowExterus } from '../src/engine/exteri';
import { player } from '../src/engine/util';
import { SCENARIO_BY_ID } from '../src/data/scenarios';
import { REDITUS, REDITUS_ECHOES, RR, holds, present, regesMonthly, reditusInLife } from '../src/engine/regesRedeuntes';
import type { GameState } from '../src/engine/types';

const game = (sc: string, seed = 3) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc } as never);
const CAESAR: Record<string, string> = { rr_tiridates: 'diocletian', rr_aoric: 'constantine' };
const POWERS = ['seleucids', 'ptolemies', 'mauri', 'parthia', 'caucasus', 'armenia', 'persia', 'goths', 'judaea'];

/** The day's year and month: a senator of 40 in Rome, free of posts; in the Principate the reigning Caesar given the
 *  day's history key and the opinion asked for; every court standing under its data's king; Trajan's Ctesiphon taken. */
function at(id: string, opt: { favour?: number; senator?: boolean; inRome?: boolean; hist?: string } = {}): GameState {
  const r = REDITUS.find((x) => x.id === id)!;
  const republic = r.year < -27;
  const s = game(republic ? 'social' : 'nero');
  s.year = r.year; s.month = r.month;
  s.world.wars = [];
  if (republic) { s.era = 'republic'; s.princepsId = undefined; } else {
    s.era = 'principate';
    const pr = s.people[s.princepsId!];
    pr.hist = opt.hist ?? r.caesar?.[0] ?? CAESAR[id]; pr.alive = true; pr.opinion = opt.favour ?? 50;
  }
  const pc = player(s);
  pc.birthYear = r.year - 40; pc.birthMonth = 0; pc.senator = opt.senator ?? true; pc.exiled = false; pc.alive = true;
  s.player.command = undefined; s.player.post = undefined; s.player.staffPost = undefined;
  s.player.inRome = opt.inRome ?? true;
  for (const p of POWERS) { const f = s.foreign?.[p]; if (f) { delete f.ruler; delete f.gone; } }
  s.pending = [];
  s.log = [];
  if (r.needs) s.sflags.hwc_parthia2_ctesiphon = 'won';
  return s;
}
const ev = (id: string) => EVENTS[id];
const opt = (id: string, label: RegExp) => ev(id).options.find((o) => label.test(o.label))!;
const lines = (s: GameState) => s.log.map((e) => e.text).join('\n');

it('every day holds in its year and comes once, as a scene, to a player who can be there', () => {
  for (const r of REDITUS) {
    const s = at(r.id);
    expect(holds(s, r), r.id).toBe(true);
    expect(present(s, r), r.id).toBe(true);
    regesMonthly(s);
    expect(s.pending.map((p) => p.eventId), r.id).toContain(r.id);
    expect(s.flags[r.id]).toBe(r.year);
    expect(ev(r.id).valid!(s, {}), r.id).toBe(true);
    const text = ev(r.id).text(s, {});
    expect(text, r.id).not.toMatch(/undefined|NaN|\bnull\b/);
    expect(text, r.id).not.toMatch(/[.!?]\s+[a-z]/);
    // once in a game
    s.pending = [];
    regesMonthly(s);
    expect(s.pending.length, r.id).toBe(0);
    // not before its month
    const t = at(r.id);
    t.month = r.month - 1;
    regesMonthly(t);
    expect(t.pending.length, r.id).toBe(0);
  }
});

it('anyone who cannot be there hears a line, and a senator away from Rome a friend\'s letter', () => {
  const s = at('rr_juba', { inRome: false, senator: false });
  regesMonthly(s);
  expect(s.pending.length).toBe(0);
  expect(lines(s)).toMatch(/Juba/);
  expect(lines(s)).not.toMatch(/writes to you/);

  const m = at('rr_meherdates', { senator: false });
  regesMonthly(m);
  expect(m.pending.length).toBe(0);
  expect(lines(m)).toMatch(/Meherdates/);

  const v = at('rr_vonones', { inRome: false });
  const f = Object.values(v.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== v.playerFamilyId && p.id !== v.princepsId && p.id !== v.playerId)!;
  f.senator = true; f.exiled = false; f.opinion = 95;
  regesMonthly(v);
  expect(v.pending.length).toBe(0);
  expect(lines(v)).toMatch(/writes to you from Rome: The Parthian nobles have asked Augustus for Vonones/);

  // Caesar's company: a man he does not favour hears the line; a post in the province on the road brings the scene
  const t = at('rr_tiridates', { favour: 0 });
  regesMonthly(t);
  expect(t.pending.length).toBe(0);
  expect(lines(t)).toMatch(/Tiridates/);
  const g = at('rr_tiridates', { favour: 0 });
  g.player.command = { province: 'syria', legions: 4, loyalty: 50, untilYear: 290, extorted: 0 } as never;
  regesMonthly(g);
  expect(g.pending.map((p) => p.eventId)).toContain('rr_tiridates');
  expect(ev('rr_tiridates').text(g, {})).toMatch(/comes through your province/);
  const b = at('rr_tiridates');
  b.player.command = { province: 'britannia', legions: 2, loyalty: 50, untilYear: 290, extorted: 0 } as never;
  regesMonthly(b);
  expect(b.pending.length).toBe(0);

  // a senator living in the New Rome is at Caesar's court for the Gothic king's son, whatever Caesar thinks of him
  const n = at('rr_aoric', { favour: 0 });
  n.sflags.novaRoma = 'went';
  regesMonthly(n);
  expect(n.pending.map((p) => p.eventId)).toContain('rr_aoric');
  expect(ev('rr_aoric').text(n, {})).toMatch(/court in the New Rome/);
});

it('no day without its Caesar, its king, its court or Trajan\'s Ctesiphon, and none for a player who is Caesar', () => {
  const s = at('rr_juba', { hist: 'tiberius_c' });
  regesMonthly(s);
  expect(s.pending.length + s.log.length).toBe(0);
  expect(s.flags.rr_juba).toBe(-25);

  const p = at('rr_parthamaspates');
  delete p.sflags.hwc_parthia2_ctesiphon;
  regesMonthly(p);
  expect(p.pending.length + p.log.length).toBe(0);

  const c = at('rr_agrippa');
  c.princepsId = c.playerId;
  regesMonthly(c);
  expect(c.pending.length + c.log.length).toBe(0);

  const g = at('rr_pharasmanes');
  g.foreign!.caucasus = { ...(g.foreign!.caucasus ?? {}), gone: true } as never;
  regesMonthly(g);
  expect(g.pending.length + g.log.length).toBe(0);

  const k = at('rr_vonones');
  k.foreign!.parthia = { ...(k.foreign!.parthia ?? {}), ruler: 'Artabanus II', rulerUntil: 20 } as never;
  regesMonthly(k);
  expect(k.pending.length + k.log.length).toBe(0);
});

it('a prince raised in the house is passed by (engine/regii.ts tells his going), and the echo still finds him', () => {
  const s = at('rr_vonones');
  knowExterus(s, 'parthia', 'Vonones I', 'prince', { at: 'home', note: 'left your house for home' });
  regesMonthly(s);
  expect(s.pending.length).toBe(0);
  expect(lines(s)).not.toMatch(/Vonones/);
  s.year = 12; s.month = 5;
  regesMonthly(s);
  expect(lines(s)).toMatch(/Artabanus[^\n]*He grew up in your house/);
});

/** The parts of a hint that happen for certain (not a check's branches or a chance, not what comes later), and the
 *  parts the dice decide. */
const isChancy = (p: string) => /%|^or /i.test(p);
const isLater = (p: string) => /^in two years|^when |^He goes by/i.test(p);
const certain = (hint: string): string[] => hint.split('; ').map((p) => p.replace(/^either way /i, '')).filter((p) => !isChancy(p) && !isLater(p));
const chancyOf = (hint: string): string => hint.split('; ').filter(isChancy).join('; ');
const COURTS: Record<string, string> = {
  'the syrian court': 'seleucids', 'the egyptian court': 'ptolemies', 'the moorish court': 'mauri', 'the parthian court': 'parthia',
  'the iberian court': 'caucasus', 'the armenian court': 'armenia', 'the persian court': 'persia', 'the goths': 'goths',
};
const signed = (t: string) => Number(t.replace('−', '-'));

it('every choice\'s hint states what its effect does, and writes the man into the house\'s record', () => {
  for (const r of REDITUS) {
    ev(r.id).options.forEach((o, i) => {
      const s = at(r.id);
      const where = `${r.id} option ${i}`;
      expect(o.blocked?.(s, {}) ?? null, where).toBeNull();
      const hint = o.hint!(s, {});
      expect(hint, where).toMatch(/\S/);
      expect(hint, where).not.toMatch(/undefined|NaN|\bnull\b/);
      const pc = player(s);
      const pr = s.princepsId ? s.people[s.princepsId] : undefined;
      const titus = Object.values(s.people).find((p) => p.hist === 'titus' && p.alive);
      const before = { money: s.player.money, dig: pc.dignitas, pop: s.player.popularity, caesar: pr?.opinion ?? 0, titus: titus?.opinion ?? 0 };
      const reg0 = Object.fromEntries(POWERS.map((p) => [p, s.foreign?.[p]?.you ?? 0]));
      const out = o.effect(s, {});
      expect(out, where).not.toMatch(/undefined|NaN|\bnull\b/);
      expect(exterus(s, r.power, r.name), where).toBeTruthy();
      // what the hint promises for certain happens, and nothing it does not name moves
      const want = { money: 0, dig: 0, pop: 0, caesar: 0, titus: 0 } as Record<string, number>;
      const regWant: Record<string, number> = {};
      const chancy = chancyOf(hint);
      for (const p of certain(hint)) {
        let m: RegExpMatchArray | null;
        if ((m = p.match(/^−([\d,]+) denarii$/))) want.money = -Number(m[1].replace(/,/g, ''));
        else if ((m = p.match(/^Dignitas ([+−]\d+)$/i))) want.dig = signed(m[1]);
        else if ((m = p.match(/^Popularity ([+−]\d+)$/i))) want.pop = signed(m[1]);
        else if ((m = p.match(/^Titus' opinion of you ([+−]\d+)$/i))) want.titus = signed(m[1]);
        else if ((m = p.match(/opinion of you ([+−]\d+)$/))) want.caesar = signed(m[1]);
        else if ((m = p.match(/^(the .+?)(?:'s|') regard for you ([+−]\d+) \(/i))) regWant[COURTS[m[1].toLowerCase()]] = signed(m[2]);
      }
      const got = { money: s.player.money - before.money, dig: pc.dignitas - before.dig, pop: s.player.popularity - before.pop, caesar: (pr?.opinion ?? 0) - before.caesar, titus: (titus?.opinion ?? 0) - before.titus };
      for (const k of Object.keys(want)) {
        // a stat named only in a check's branches or a chance moves as the dice say
        if (want[k] === 0 && new RegExp({ money: 'denarii', dig: 'Dignitas', pop: 'Popularity', caesar: 'opinion', titus: 'Titus' }[k]!, 'i').test(chancy)) continue;
        expect(got[k as keyof typeof got], `${where}: ${k} (${hint})`).toBe(want[k]);
      }
      for (const p of POWERS) {
        const d = (s.foreign?.[p]?.you ?? 0) - reg0[p];
        if (regWant[p] === undefined && /regard/.test(chancy) && d !== 0) continue;
        expect(d, `${where}: ${p} regard (${hint})`).toBe(regWant[p] ?? 0);
      }
    });
  }
});

it('a check or a chance shows its odds, and a loan its sum, its odds and its terms', () => {
  for (const [id, label, sum, back, p] of [
    ['rr_vonones', /Lend him/, RR.voLoan, RR.voBack, RR.voPay],
    ['rr_parthamaspates', /Lend the new king/, RR.paLoan, RR.paBack, RR.paPay], ['rr_tiridates', /Lend him/, RR.tiLoan, RR.tiBack, RR.tiPay],
  ] as const) {
    const s = at(id);
    const hint = opt(id, label).hint!(s, {});
    expect(hint).toContain(`−${sum.toLocaleString('en-US')} denarii`);
    expect(hint).toContain(`${back.toLocaleString('en-US')} denarii`);
    expect(hint).toContain(`${Math.round(p * 100)}%`);
    opt(id, label).effect(s, {});
    expect(s.flags[`rrLoan_${id.slice(3)}`]).toBe(sum);
  }
  expect(opt('rr_agrippa', /Cheer the Cynic/).hint!(at('rr_agrippa'), {})).toMatch(/30% chance Titus hears your name/);
});

it('the echoes find the man in the house\'s record, settle the loan at its odds, greet an heir, and remember a slight', () => {
  // the loan to Vonones, settled when he flees to Armenia
  let paid = 0, lost = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const s = at('rr_vonones');
    s.rng = seed * 7919;
    opt('rr_vonones', /Lend him/).effect(s, {});
    const m0 = s.player.money;
    s.year = 12; s.month = 5;
    regesMonthly(s);
    expect(s.flags.rrLoan_vonones).toBeUndefined();
    const text = lines(s);
    expect(text).toMatch(/Artabanus/);
    if (s.player.money - m0 === RR.voBack) { paid++; expect(text).toMatch(/\+7,500 denarii/); } else { lost++; expect(s.player.money).toBe(m0); expect(text).toMatch(/are gone/); }
    expect(exterus(s, 'parthia', 'Vonones I')!.notes.some((n) => /repaid what your house lent him|would not own the debt/.test(n.t))).toBe(true);
  }
  expect(paid + lost).toBe(12);

  // the heir hears what his father did
  const h = at('rr_meherdates');
  opt('rr_meherdates', /Rise after Caesar/).effect(h, {});
  const pc = player(h);
  const father = Object.values(h.people).find((p) => p.id !== pc.id && p.gender === 'm')!;
  pc.fatherId = father.id;
  h.sflags.rrDid_meherdates = `for|${father.id}`;
  h.year = 50; h.month = 4;
  regesMonthly(h);
  expect(lines(h)).toMatch(/ears[^\n]*Your father praised him in the House as a son of the city/);

  // Verres' trial remembers the warning given at the Syrian princes' leaving (engine/romeVisitors.ts vis_syrians), with
  // the dignitas that scene's hint promised; and the loan given there is settled when Antiochus reigns
  const v = at('rr_vonones');
  v.era = 'republic'; v.princepsId = undefined; v.year = -73; v.month = 4;
  const warn = EVENTS.vis_syrians.options.find((o) => /Warn them/.test(o.label))!;
  expect(warn.hint!(v, {})).toContain(`Dignitas +${RR.anWarnDig}`);
  warn.effect(v, {});
  expect(exterus(v, 'seleucids', 'Antiochus XIII')).toBeTruthy();
  const d0 = player(v).dignitas;
  v.year = -70; v.month = 7;
  regesMonthly(v);
  expect(lines(v)).toMatch(/Verres[^\n]*You warned him in Rome/);
  expect(player(v).dignitas - d0).toBe(RR.anWarnDig);
  // the loan to the princes, settled when Lucullus crowns Antiochus (or lost)
  for (let seed = 1; seed <= 6; seed++) {
    const l = at('rr_vonones');
    l.era = 'republic'; l.princepsId = undefined; l.year = -73; l.month = 4; l.rng = seed * 104729;
    const lendOpt = EVENTS.vis_syrians.options.find((o) => /Lend them/.test(o.label))!;
    expect(lendOpt.hint!(l, {})).toContain(`${RR.anBack.toLocaleString('en-US')} denarii: a ${Math.round(RR.anPay * 100)}% chance`);
    lendOpt.effect(l, {});
    expect(l.flags.rrLoan_antiochus).toBeGreaterThan(0);
    const m0 = l.player.money;
    l.year = -69; l.month = 6; l.log = [];
    regesMonthly(l);
    expect(l.flags.rrLoan_antiochus).toBeUndefined();
    expect([0, RR.anBack]).toContain(l.player.money - m0);
  }

  // the Gothic king's son goes home from your house a friend
  const g = at('rr_aoric');
  opt('rr_aoric', /Take his household/).effect(g, {});
  expect(exterus(g, 'goths', 'Aoric')!.at).toBe('house');
  const r0 = g.foreign!.goths!.you ?? 0;
  g.year = 337; g.month = 9;
  regesMonthly(g);
  expect(exterus(g, 'goths', 'Aoric')!.at).toBeUndefined();
  expect(g.foreign!.goths!.you).toBe(r0 + RR.aoHomeRegard);
  expect(lines(g)).toMatch(/call him king/);

  // no record, no echo
  const n = at('rr_vonones');
  n.year = 19; n.month = 6;
  regesMonthly(n);
  expect(lines(n)).not.toMatch(/Pyramus/);

  // a slighted king remembers: Pharasmanes and the gold cloaks halve what kindness earns
  const p = at('rr_pharasmanes');
  knowExterus(p, 'caucasus', 'Pharasmanes II', 'king', { note: 'would not come to Hadrian in Cappadocia; his gold cloaks went into the arena on your word' });
  expect(ev('rr_pharasmanes').text(p, {})).toMatch(/has not forgotten[^\n]*eyes find you/);
  const lodge = opt('rr_pharasmanes', /Lodge his Iberian lords/);
  expect(lodge.hint!(p, {})).toMatch(/\+5 \(0 → 5\) \(halved/);
  lodge.effect(p, {});
  expect(p.foreign!.caucasus!.you).toBe(Math.round(RR.phLodgeRegard / 2));

  // the son of the prince your house raised is greeted as a friend of his family
  const a = at('rr_agrippa');
  knowExterus(a, 'judaea', 'Agrippa I', 'prince', { at: 'home', note: 'left your house for home' });
  expect(ev('rr_agrippa').text(a, {})).toMatch(/elder Agrippa, grew up in your house/);
});

it('every echo follows a day and looks for that day\'s man', () => {
  // the Syrian princes' day is engine/romeVisitors.ts vis_syrians (73 BC), which writes Antiochus into the record
  const syrians = { power: 'seleucids', name: 'Antiochus XIII', year: -73 };
  for (const e of REDITUS_ECHOES) {
    const r = e.of === 'rr_antiochus' ? syrians : REDITUS.find((x) => x.id === e.of);
    expect(r, e.id).toBeTruthy();
    expect([r!.power, r!.name], e.id).toEqual([e.power, e.name]);
    expect(e.year, e.id).toBeGreaterThan(r!.year);
  }
});

it('every imperial start reaches at least one of these days inside a first life, and so does the late Republic and Augustus', () => {
  const counts: Record<string, number> = {};
  // (the 91 BC start meets the Syrian princes in engine/romeVisitors.ts, whose Antiochus these echoes follow)
  for (const id of ['nero', 'trajan', 'decius', 'diocletian', 'constantine', 'catiline']) {
    const y = SCENARIO_BY_ID[id].year;
    counts[id] = reditusInLife(y).length;
    expect(counts[id], `${id} (${y})`).toBeGreaterThan(0);
  }
  expect(REDITUS.some((r) => r.caesar?.includes('octavian'))).toBe(true);
  // the days a first life can reach, start by start: AD 68 one, AD 98 two, AD 250 one, AD 303 one, AD 312 one
  expect(counts).toMatchObject({ nero: 1, trajan: 2, decius: 1, diocletian: 1, constantine: 1 });
});
