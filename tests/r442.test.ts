// Round 442: summits for the starts that had none (consultant review 33: "none for the AD 68, 250 or 312 starts").
// Vespasian at Alexandria (AD 70), Domitian and the seer of the Semnones (92), Aurelian and the envoys of the Juthungi
// (270), Zenobia before Aurelian at Emesa (272), and Shapur's envoys at Constantine's court (325). A knight serving in
// the province now comes from his post; a meeting at the end of a fight may come while the war burns; and the echoes
// find the man who was there.
import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { COLLOQUIA, COLQ, canGo, colloquiaMonthly, holds } from '../src/engine/colloquia';
import { exterus } from '../src/engine/exteri';
import { atWarWithRome, foreignOf } from '../src/engine/foreignState';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const game = (sc: string, seed = 3) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc } as never);
const NEW = ['colq_alexandria', 'colq_ganna', 'colq_juthungi', 'colq_emesa', 'colq_persae'];
const col = (id: string) => COLLOQUIA.find((c) => c.id === id)!;

/** The summit's year and month: a senator of 40 free of posts, the reigning Caesar given the summit's history key and
 *  the opinion asked for, and no war with anyone. */
function at(id: string, opt: { favour?: number; senator?: boolean } = {}): GameState {
  const c = col(id);
  const s = game(c.year > 250 ? 'diocletian' : 'nero');
  s.year = c.year; s.month = c.month; s.era = 'principate';
  s.world.wars = [];
  const pr = s.people[s.princepsId!];
  pr.hist = c.caesar[0]; pr.alive = true; pr.opinion = opt.favour ?? 50;
  const pc = player(s);
  pc.birthYear = c.year - 40; pc.birthMonth = 0; pc.senator = opt.senator ?? true; pc.exiled = false;
  s.player.command = undefined; s.player.post = undefined; s.player.staffPost = undefined;
  const f = s.foreign?.[c.power];
  if (f) { delete f.ruler; delete f.gone; }
  s.player.money = 50_000;
  s.pending = [];
  s.log = [];
  return s;
}
const caesar = (s: GameState) => s.people[s.princepsId!];
/** "+N" / "−N" after a phrase in a hint */
function num(hint: string, phrase: RegExp): number | undefined {
  const m = hint.match(new RegExp(`${phrase.source} ([+−])(\\d+)`));
  return m ? (m[1] === '−' ? -Number(m[2]) : Number(m[2])) : undefined;
}

it('each new summit holds in its year with its king and Caesar, comes once to a companion, and is a line to anyone else', () => {
  for (const id of NEW) {
    const s = at(id);
    expect(holds(s, col(id)), id).toBe(true);
    expect(canGo(s, col(id)), id).toBe(true);
    colloquiaMonthly(s);
    expect(s.pending.map((p) => p.eventId), id).toContain(id);
    s.pending = [];
    colloquiaMonthly(s);
    expect(s.pending.length, id).toBe(0);
    // a man Caesar does not favour hears the line
    const t = at(id, { favour: 0 });
    colloquiaMonthly(t);
    expect(t.pending.length, id).toBe(0);
    expect(t.log.some((e) => e.text === col(id).away), id).toBe(true);
  }
  // the right Caesar and the right king, or nothing at all
  const v = at('colq_alexandria');
  caesar(v).hist = 'titus';
  colloquiaMonthly(v);
  expect(v.pending.length + v.log.length).toBe(0);
  const z = at('colq_emesa');
  foreignOf(z, 'palmyra').ruler = 'Antiochus'; foreignOf(z, 'palmyra').rulerUntil = 273;
  colloquiaMonthly(z);
  expect(z.pending.length + z.log.length).toBe(0);
});

it('a knight serving in the province comes from his post; from Rome only a senator; from a post elsewhere nobody', () => {
  const c = col('colq_alexandria');
  const s = at('colq_alexandria', { senator: false });
  s.flags.equestrian = 1 as never;
  expect(canGo(s, c)).toBe(false); // a knight at home in Rome
  s.player.post = { id: 'praef_aegypti', since: 0, until: 9999, merit: 50, province: 'aegyptus' };
  expect(canGo(s, c)).toBe(true); // the prefect of Egypt stood beside Vespasian
  s.player.post = { id: 'procurator', since: 0, until: 9999, merit: 50, province: 'britannia' };
  expect(canGo(s, c)).toBe(false);
  // a governor's legate in Syria may come too
  s.player.post = undefined;
  s.player.staffPost = { governorId: 'x', province: 'syria', role: 'legate', untilYear: 72 };
  expect(canGo(s, c)).toBe(true);
  // the seer comes to Rome: only a senator free of posts is there
  const g = col('colq_ganna');
  const t = at('colq_ganna');
  expect(canGo(t, g)).toBe(true);
  t.player.post = { id: 'procurator', since: 0, until: 9999, merit: 50, province: 'pannonia' };
  expect(canGo(t, g)).toBe(false);
});

it('envoys of a beaten people and a captive queen come in wartime; a king\'s friendly embassy does not', () => {
  const war = (s: GameState, name: string) => { s.world.wars = [{ id: 'w1', name, province: 'syria', enemyStrength: 50, startedYear: s.year - 1, progress: 0, severity: 2 } as never]; };
  for (const [id, name] of [['colq_juthungi', 'the Germans'], ['colq_emesa', 'the Palmyrenes'], ['colq_persae', 'the Persians'], ['colq_alexandria', 'the Parthians']] as const) {
    const s = at(id);
    const def = col(id);
    war(s, name);
    if (!atWarWithRome(s, def.power)) continue; // the war's name is not this people's: nothing to test
    expect(holds(s, def), id).toBe(!!def.duringWar);
  }
  expect(col('colq_juthungi').duringWar).toBe(true);
  expect(col('colq_emesa').duringWar).toBe(true);
  expect(col('colq_persae').duringWar).toBeFalsy();
});

it('every choice does what its hint says', () => {
  for (const id of NEW) {
    const ev = EVENTS[id];
    for (let i = 0; i < ev.options.length; i++) {
      const s = at(id);
      const pr = caesar(s);
      const c = col(id);
      const hint = ev.options[i].hint!(s, {});
      expect(hint, `${id}/${i}`).not.toMatch(/undefined|NaN|\(-\d|→ -\d/);
      const op0 = pr.opinion; const dig0 = player(s).dignitas; const money0 = s.player.money;
      const you0 = Math.round(s.foreign?.[c.power]?.you ?? 0);
      const out = ev.options[i].effect(s, {});
      expect(out, `${id}/${i}`).not.toMatch(/undefined|NaN/);
      const dOp = pr.opinion - op0; const dDig = player(s).dignitas - dig0; const dMoney = s.player.money - money0;
      const dYou = Math.round(s.foreign?.[c.power]?.you ?? 0) - you0;
      // every number the effect moves is one the hint names
      const name = /opinion of you/;
      const ops = [...hint.matchAll(/opinion of you ([+−])(\d+)/g)].map((m) => (m[1] === '−' ? -Number(m[2]) : Number(m[2])));
      if (dOp !== 0) expect(ops, `${id}/${i} opinion ${dOp} in "${hint}"`).toContain(dOp);
      const digs = [...hint.matchAll(/Dignitas ([+−])(\d+)/g)].map((m) => (m[1] === '−' ? -Number(m[2]) : Number(m[2])));
      if (dDig !== 0) expect(digs, `${id}/${i} dignitas ${dDig} in "${hint}"`).toContain(dDig);
      if (dYou !== 0) expect(num(hint, /regard for you/), `${id}/${i} regard in "${hint}"`).toBe(dYou);
      if (dMoney !== 0) expect(hint, `${id}/${i} money`).toContain(`−${Math.abs(dMoney).toLocaleString('en-US')} denarii`);
      expect(name.test(hint) || /Dignitas|regard|denarii/.test(hint), `${id}/${i}`).toBe(true);
    }
  }
});

it('the men met go into the house\'s record: Vologaeses, Ganna, Masyus, Zenobia, Shapur', () => {
  const a = at('colq_alexandria'); EVENTS.colq_alexandria.options[1].effect(a, {});
  expect(exterus(a, 'parthia', 'Vologaeses I')?.role).toBe('king');
  const g = at('colq_ganna'); EVENTS.colq_ganna.options[0].effect(g, {});
  expect(exterus(g, 'germans', 'Ganna')?.role).toBe('met');
  const m = at('colq_ganna'); EVENTS.colq_ganna.options[1].effect(m, {});
  expect(exterus(m, 'germans', 'Masyus')?.role).toBe('king');
  expect(m.player.money).toBe(50_000 - COLQ.gaGift);
  const z = at('colq_emesa'); EVENTS.colq_emesa.options[1].effect(z, {});
  expect(exterus(z, 'palmyra', 'Zenobia')?.role).toBe('met');
  const p = at('colq_persae'); EVENTS.colq_persae.options[0].effect(p, {});
  expect(exterus(p, 'persia', 'Shapur II')?.role).toBe('king');
  // the gift needs the money
  const poor = at('colq_ganna'); poor.player.money = 100;
  expect(EVENTS.colq_ganna.options[1].blocked!(poor, {})).toMatch(/Needs 3,000 denarii/);
});

it('the echoes find the man who was there: the seer\'s knife, the Juthungi in Italy, Palmyra\'s rising, Shapur\'s Christians', () => {
  // Ganna saw an end: when Domitian is dead, the man who asked is told
  const g = at('colq_ganna');
  g.sflags.colqGanna = `end|${g.playerId}`;
  g.flags.colq_ganna = 92;
  g.year = 96; g.month = 9;
  const dom = caesar(g); dom.alive = false;
  colloquiaMonthly(g);
  expect(g.log.some((e) => /Domitian is dead/.test(e.text) && /small knife/.test(e.text))).toBe(true);
  // ... and not while he lives
  const h = at('colq_ganna');
  h.sflags.colqGanna = `end|${h.playerId}`; h.flags.colq_ganna = 92; h.year = 96; h.month = 9;
  colloquiaMonthly(h);
  expect(h.log.some((e) => /Domitian is dead/.test(e.text))).toBe(false);
  // the Juthungi's gold
  const j = at('colq_juthungi');
  EVENTS.colq_juthungi.options[1].effect(j, {});
  j.year = 271; j.month = 1; j.log = [];
  colloquiaMonthly(j);
  expect(j.log.some((e) => /Placentia/.test(e.text) && /You told Caesar/.test(e.text))).toBe(true);
  // Palmyra rises again, for the man who asked her
  const z = at('colq_emesa');
  z.sflags.colqPalmyra = `ask|${z.playerId}`; z.flags.colq_emesa = 272;
  z.year = 273; z.month = 3;
  colloquiaMonthly(z);
  expect(z.log.some((e) => /six hundred archers/.test(e.text))).toBe(true);
  // Shapur's Christians
  const p = at('colq_persae');
  EVENTS.colq_persae.options[1].effect(p, {});
  p.year = 344; p.month = 3; p.flags.colq_persae = 325; p.log = [];
  colloquiaMonthly(p);
  expect(p.log.some((e) => /Simeon/.test(e.text) && /You warned Constantine/.test(e.text))).toBe(true);
});

it('every start from AD 68 on now has a summit its Caesar can hold', () => {
  const starts: Record<string, string[]> = { nero: ['vespasian', 'domitian'], decius: ['aurelian'], constantine: ['constantine'] };
  for (const [sc, caesars] of Object.entries(starts)) {
    const year = game(sc).year;
    const reach = COLLOQUIA.filter((c) => c.year > year && c.year <= year + 45 && c.caesar.some((k) => caesars.includes(k)));
    expect(reach.length, sc).toBeGreaterThan(0);
  }
});
