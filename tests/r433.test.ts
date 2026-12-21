// Round 433: Caesar meets a king. A senator in Caesar's favour goes to the summit as one of his companions; anyone else
// hears a line; the summit needs its king, its Caesar and (for Osroes' daughter) Trajan's Ctesiphon; the men met go into
// the house's record; and the echoes find the man who was there.
import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { COLLOQUIA, COLQ, canGo, colloquiaMonthly, holds } from '../src/engine/colloquia';
import { exterus } from '../src/engine/exteri';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const game = (sc: string, seed = 3) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc } as never);

/** The summit's year and month: a senator of 40 free of posts, the reigning Caesar given the summit's history key and
 *  the opinion asked for, no war with anyone, and (for Osroes' daughter) Trajan's Ctesiphon taken. */
function at(id: string, opt: { favour?: number; senator?: boolean; sc?: string } = {}): GameState {
  const c = COLLOQUIA.find((x) => x.id === id)!;
  const s = game(opt.sc ?? 'nero');
  s.year = c.year; s.month = c.month; s.era = 'principate';
  s.world.wars = [];
  const pr = s.people[s.princepsId!];
  pr.hist = c.caesar[0]; pr.alive = true; pr.opinion = opt.favour ?? 50;
  const pc = player(s);
  pc.birthYear = c.year - 40; pc.birthMonth = 0; pc.senator = opt.senator ?? true; pc.exiled = false;
  s.player.command = undefined; s.player.post = undefined; s.player.staffPost = undefined;
  const f = s.foreign?.[c.power];
  if (f) { delete f.ruler; delete f.gone; }
  s.pending = [];
  s.log = [];
  if (c.needs) s.sflags.hwc_parthia2_ctesiphon = 'won';
  return s;
}

it('every summit holds in its year with its king and Caesar, and comes to a companion as a scene', () => {
  for (const c of COLLOQUIA) {
    const s = at(c.id);
    expect(holds(s, c), c.id).toBe(true);
    expect(canGo(s, c), c.id).toBe(true);
    colloquiaMonthly(s);
    expect(s.pending.map((p) => p.eventId), c.id).toContain(c.id);
    expect(s.flags[c.id]).toBe(c.year);
    // once in a game
    s.pending = [];
    colloquiaMonthly(s);
    expect(s.pending.length, c.id).toBe(0);
  }
});

it('a man Caesar does not favour, or no senator, hears the line instead', () => {
  const s = at('colq_island', { favour: 0 });
  colloquiaMonthly(s);
  expect(s.pending.length).toBe(0);
  expect(s.log.some((e) => /island in the Euphrates/.test(e.text))).toBe(true);
  const t = at('colq_zanticus', { senator: false });
  colloquiaMonthly(t);
  expect(t.pending.length).toBe(0);
  expect(t.log.some((e) => /Zanticus/.test(e.text))).toBe(true);
});

it('a governor elsewhere cannot come, but one beside the river can', () => {
  const s = at('colq_bridge');
  s.player.command = { province: 'britannia', legions: 2, loyalty: 50, untilYear: 39, extorted: 0 };
  expect(canGo(s, COLLOQUIA.find((c) => c.id === 'colq_bridge')!)).toBe(false);
  s.player.command = { province: 'syria', legions: 4, loyalty: 50, untilYear: 39, extorted: 0 };
  expect(canGo(s, COLLOQUIA.find((c) => c.id === 'colq_bridge')!)).toBe(true);
});

it('no summit without its king, its Caesar, or Trajan\'s Ctesiphon, and none for a player who is Caesar', () => {
  const s = at('colq_island');
  s.foreign!.parthia.ruler = 'Vonones'; s.foreign!.parthia.rulerUntil = 10;
  colloquiaMonthly(s);
  expect(s.pending.length + s.log.length).toBe(0);
  const t = at('colq_osroes');
  delete t.sflags.hwc_parthia2_ctesiphon;
  colloquiaMonthly(t);
  expect(t.pending.length + t.log.length).toBe(0);
  const u = at('colq_zanticus');
  u.people[u.princepsId!].hist = 'commodus';
  colloquiaMonthly(u);
  expect(u.pending.length + u.log.length).toBe(0);
  const v = at('colq_nisibis', { sc: 'diocletian' });
  v.princepsId = v.playerId;
  colloquiaMonthly(v);
  expect(v.pending.length + v.log.length).toBe(0);
});

it('the king\'s chest pays, moves the court, and writes the king into the house\'s record', () => {
  const s = at('colq_island');
  const money = s.player.money;
  const you = s.foreign!.parthia.you ?? 0;
  const out = EVENTS.colq_island.options[1].effect(s, {});
  expect(s.player.money).toBe(money + COLQ.isGift);
  expect(s.foreign!.parthia.you).toBe(Math.min(100, Math.round(you) + COLQ.isGiftRegard));
  expect(out).toMatch(/20,000 denarii/);
  expect(exterus(s, 'parthia', 'Phraataces')?.role).toBe('king');
});

it('every option of every summit runs, says what changed, and its hint states numbers where it moves them', () => {
  for (const c of COLLOQUIA) {
    const ev = EVENTS[c.id];
    expect(ev, c.id).toBeDefined();
    for (let i = 0; i < ev.options.length; i++) {
      const s = at(c.id, { sc: c.year > 250 ? 'diocletian' : 'nero' });
      expect(ev.valid?.(s, {}), c.id).toBe(true);
      const hint = ev.options[i].hint?.(s, {}) ?? '';
      expect(hint.length, `${c.id}/${i}`).toBeGreaterThan(5);
      const out = ev.options[i].effect(s, {});
      expect(out.length, `${c.id}/${i}`).toBeGreaterThan(20);
      expect(out).not.toMatch(/undefined|NaN/);
      expect(hint).not.toMatch(/undefined|NaN/);
    }
  }
});

it('Darius rides behind Caligula at Baiae for the man who brought him, and the Alans come for the cloaks', () => {
  const s = at('colq_bridge');
  EVENTS.colq_bridge.options[2].effect(s, {});
  expect(exterus(s, 'parthia', 'Darius')?.role).toBe('hostage');
  s.year = 39; s.month = 6; s.log = [];
  s.people[s.princepsId!].hist = 'caligula';
  colloquiaMonthly(s);
  expect(s.log.some((e) => /Baiae/.test(e.text) && /You brought the boy/.test(e.text))).toBe(true);
  const t = at('colq_kings');
  EVENTS.colq_kings.options[1].effect(t, {});
  t.year = 135; t.month = 5; t.log = [];
  colloquiaMonthly(t);
  expect(t.log.some((e) => /Alans/.test(e.text) && /gold cloaks/.test(e.text))).toBe(true);
});

it('a refuge in exile is the house\'s deed on the map and a note in the friend\'s record', async () => {
  const { houseDeeds } = await import('../src/ui/map');
  const { foreignOf } = await import('../src/engine/foreignState');
  const s = game('catiline');
  const f = foreignOf(s, 'parthia');
  f.friend = 'Orodes';
  player(s).exiled = true;
  s.pending = [];
  EVENTS.abroad_refuge.options[0].effect(s, { pid: 'parthia' });
  expect(houseDeeds(s, 'parthia').some((d) => /took refuge at their court in exile in 63 BC/.test(d))).toBe(true);
  expect(exterus(s, 'parthia', 'Orodes')?.notes.some((n) => /exiled/.test(n.t))).toBe(true);
});

it('consultant 33, H5 and H6: the kings meet only in peace with Parthia, the daughter goes to whoever reigns there, and the words read right', async () => {
  const { foreignOf } = await import('../src/engine/foreignState');
  const kings = COLLOQUIA.find((c) => c.id === 'colq_kings')!;
  // Osroes reigns: he gets his daughter back, with a promise of the throne
  const s = at('colq_kings');
  const f = foreignOf(s, 'parthia');
  f.ruler = 'Osroes'; delete f.rulerUntil;
  expect(EVENTS.colq_kings.text(s, {})).toContain('King Osroes of Parthia is sent back the daughter Trajan took');
  // another king reigns: she goes home all the same, and the throne stays in Rome
  const t = at('colq_kings');
  const g = foreignOf(t, 'parthia');
  g.ruler = 'Vologaeses III'; delete g.rulerUntil;
  const text = EVENTS.colq_kings.text(t, {});
  expect(text).toContain('where Vologaeses III reigns now; the golden throne stays in Rome');
  expect(text).not.toContain('King Osroes of Parthia is sent back');
  expect(kings.away).not.toContain('sent King Osroes');
  // at war with Parthia, Hadrian calls no meeting of the kings
  const w = at('colq_kings');
  w.world.wars = [{ id: 'w1', name: 'the Parthians', province: 'syria', enemyStrength: 50, startedYear: 128, progress: 0, severity: 2 } as never];
  const { atWarWithRome } = await import('../src/engine/foreignState');
  if (atWarWithRome(w, 'parthia')) expect(holds(w, kings)).toBe(false);
  // "the Iazyges' regard", never "the Iazyges's", and a minus sign in the values
  const z = at('colq_zanticus');
  foreignOf(z, 'sarmatians').you = -2;
  const hints = EVENTS.colq_zanticus.options.map((o) => o.hint!(z, {})).join(' ');
  expect(hints).not.toContain("Iazyges's");
  expect(hints).toContain("Iazyges' regard");
  expect(hints).not.toMatch(/\(-\d|→ -\d/);
  expect(hints).toMatch(/\(−2 → /);
  // the Baiae echo names him as the hint did, and the boy has grown two years, not ten
  const b = at('colq_bridge');
  b.sflags.colqDarius = `boy|${b.playerId}`;
  b.year = 39; b.month = 6; b.flags.colq_bridge = 37;
  b.people[b.princepsId!].hist = 'caligula';
  colloquiaMonthly(b);
  const line = b.log.find((l) => /Baiae/.test(l.text))?.text ?? '';
  expect(line).toContain('Gaius Caesar has ridden across the bay of Baiae');
  expect(line).toContain('He is taller now');
  expect(line).not.toContain('Caligula');
});
