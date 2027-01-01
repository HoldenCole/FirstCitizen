// Round 465: kings' sons in Rome, a season abroad, and loose ends. Three exiled or hunted princes come to Rome in their
// years (Ptolemy VI in a painter's garret, 164 BC; Masinissa's grandson Massiva, 111 BC; young Tigranes on the Appian
// Way, 58 BC) and the house's choice comes back to it; a man with no office, command or candidacy spends a season
// abroad at a guest-friend's court, Alexandria, Athens and Eleusis, Rhodes, Delphi or Ilium, crossing by iter.ts's scenes
// and living the visit's (the table, the sights, the talk through the night), and comes home; and the loose ends:
// Parthian raiders only in their years, Herod after the news of Jerusalem, the governor of Syria at the Euphrates bridge,
// history's own wars left to their end by an embassy, and a governor's and an exile's letters to kings.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, cleanPending, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { ACTIONS, actionBlocked, actionShown, declareCandidacy, performAction } from '../src/engine/actions';
import { COURT_EVENT, PLACES, SEASON, VISIT_EVENT, abroadMonthly, courtCost, courtMonths, rhodesOdds, seasonOn } from '../src/engine/abroad';
import { VISIT, VISITS, visitorsMonthly } from '../src/engine/romeVisitors';
import { COLLOQUIA, colloquiaMonthly } from '../src/engine/colloquia';
import { commandTitle } from '../src/engine/military';
import { EMBASSY, circleOdds, embassyTargets } from '../src/engine/embassy';
import { datedKey, isDated, restKey } from '../src/engine/foreignWars';
import { RIVALRIES } from '../src/data/rivalries';
import { PROVINCES, enemiesFor } from '../src/data/world';
import { POWER_DEFS, bordersIn } from '../src/data/powers';
import { atWarWithRome, foreignOf, powersNow, rulerNow } from '../src/engine/foreignState';
import { exterus } from '../src/engine/exteri';
import { SCENE_CHANCE, seaSeason, stormOdds } from '../src/engine/iter';
import { rand } from '../src/engine/rng';
import { senectusMonthly } from '../src/engine/senectus';
import { livingFriend } from '../src/engine/regisMors';
import { addYears, player } from '../src/engine/util';
import type { ForeignWar, GameState } from '../src/engine/types';

type Ctx = Record<string, string | number>;
const game = (scenario: string, seed = 7): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario } as never);
  s.pending = []; s.log = [];
  return s;
};
/** A clone of the state whose next roll falls under p (win) or not. */
function rolled(s: GameState, p: number, win: boolean): GameState {
  for (let k = 1; k < 100_000; k++) if ((rand({ rng: k } as GameState) < p) === win) { const t = structuredClone(s); t.rng = k; return t; }
  throw new Error('no roll');
}
const texts = (s: GameState) => s.log.map((l) => l.text);
/** Answer whatever waits with its first option that is shown and open; the events met. */
function answer(s: GameState): string[] {
  const met: string[] = [];
  for (let n = 0; n < 10; n++) {
    cleanPending(s);
    const pe = s.pending[0];
    if (!pe) break;
    met.push(pe.eventId);
    const ev = EVENTS[pe.eventId];
    const i = ev.options.findIndex((o) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx));
    resolveEvent(s, Math.max(0, i));
  }
  return met;
}

// —— Kings' sons in Rome ——
/** A man of 30 of the equestrian order, in Rome, in the visit's year and month, with its power's dated ruler. */
function visitDay(scenario: string, id: string): GameState {
  const v = VISITS.find((x) => x.id === id)!;
  const s = game(scenario);
  s.year = v.year; s.month = v.month as number;
  const pc = player(s);
  pc.birthYear = v.year - 30; pc.exiled = false; pc.senator = false;
  s.flags.equestrian = 1;
  s.player.inRome = true; s.player.money = 20_000;
  s.player.command = undefined; s.player.post = undefined; s.player.staffPost = undefined; s.player.soldier = undefined;
  const f = foreignOf(s, v.power);
  delete f.ruler; delete f.gone;
  return s;
}

describe('R465: kings\' sons in Rome', () => {
  it('Ptolemy VI in a painter\'s garret (164 BC): the house that took him in is repaid when he sits again in Alexandria', () => {
    const s = visitDay('hannibal', 'vis_ptolemy6');
    visitorsMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toContain('vis_ptolemy6');
    expect(s.flags.vis_ptolemy6).toBe(-164);
    s.pending = [{ eventId: 'vis_ptolemy6', ctx: {} }];
    const ev = EVENTS.vis_ptolemy6;
    expect(ev.text(s, {})).toMatch(/painter/);
    expect(ev.options[0].hint!(s, {})).toMatch(/−2,000 denarii.*\+12.*6,000 denarii/);
    const y0 = foreignOf(s, 'ptolemies').you ?? 0, m0 = s.player.money;
    resolveEvent(s, 0);
    expect(s.player.money).toBe(m0 - VISIT.p6House);
    expect(foreignOf(s, 'ptolemies').you).toBe(Math.min(100, y0 + VISIT.p6Regard));
    const x = exterus(s, 'ptolemies', 'Ptolemy VI')!;
    expect(x.role).toBe('guest');
    expect(x.notes.map((n) => n.t).join(' ')).toMatch(/lodged in your house/);
    // once in a game
    visitorsMonthly(s);
    expect(s.pending.length).toBe(0);
    // the echo waits for the summer of 163 BC, when the Senate's envoys have put him back
    s.year = -163; s.month = VISIT.p6EchoMonth - 1;
    visitorsMonthly(s);
    expect(s.sflags.visDid_ptolemy6).toBeDefined();
    s.month = VISIT.p6EchoMonth;
    const m1 = s.player.money;
    visitorsMonthly(s);
    expect(s.player.money).toBe(m1 + VISIT.p6Gift);
    expect(texts(s).some((t) => /painter's garret/.test(t) && /6,000 denarii/.test(t))).toBe(true);
    expect(exterus(s, 'ptolemies', 'Ptolemy VI')!.notes.some((n) => /remembers your house warmly/.test(n.t))).toBe(true);
    expect(s.sflags.visDid_ptolemy6).toBeUndefined();
  });

  it('a senator who speaks for Ptolemy in the House is thanked in the king\'s letter', () => {
    const s = visitDay('hannibal', 'vis_ptolemy6');
    player(s).senator = true;
    visitorsMonthly(s);
    s.pending = [{ eventId: 'vis_ptolemy6', ctx: {} }];
    const d0 = player(s).dignitas;
    resolveEvent(s, 1);
    expect(player(s).dignitas).toBe(d0 + VISIT.p6SenateDig);
    expect(exterus(s, 'ptolemies', 'Ptolemy VI')!.role).toBe('king');
    s.year = -163; s.month = VISIT.p6EchoMonth;
    const y1 = foreignOf(s, 'ptolemies').you ?? 0;
    visitorsMonthly(s);
    expect(foreignOf(s, 'ptolemies').you).toBe(Math.min(100, y1 + VISIT.p6Echo));
    expect(texts(s).some((t) => /spoke for him/.test(t))).toBe(true);
  });

  it('a boy, a man of no rank, or a man away from Rome only hears of the king in the garret', () => {
    const v = VISITS.find((x) => x.id === 'vis_ptolemy6')!;
    const setups: ((s: GameState) => void)[] = [
      (s) => { player(s).birthYear = s.year - 16; },
      (s) => { delete s.flags.equestrian; s.player.money = 0; s.player.properties = []; },
      (s) => { s.player.inRome = false; },
    ];
    for (const set of setups) {
      const s = visitDay('hannibal', 'vis_ptolemy6');
      set(s);
      visitorsMonthly(s);
      expect(s.pending.map((p) => p.eventId)).not.toContain('vis_ptolemy6');
      expect(texts(s)).toContain(v.away);
    }
  });

  it('Massiva (111 BC): the man who promised him the courts presses the charge in January 110 BC, and his record is closed', () => {
    const s = visitDay('gracchi', 'vis_massiva');
    expect(rulerNow(s, 'numidia')).toBe('Jugurtha');
    visitorsMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toContain('vis_massiva');
    s.pending = [{ eventId: 'vis_massiva', ctx: {} }];
    const st0 = s.player.standing.populares;
    resolveEvent(s, 2);
    expect(s.player.standing.populares).toBe(Math.min(100, st0 + VISIT.masPress));
    expect(exterus(s, 'numidia', 'Massiva')!.role).toBe('envoy');
    s.year = -110; s.month = 0;
    const pc = player(s);
    const d0 = pc.dignitas, p0 = s.player.popularity, y0 = foreignOf(s, 'numidia').you ?? 0;
    visitorsMonthly(s);
    expect(pc.dignitas).toBe(d0 + VISIT.masPressDig);
    expect(s.player.popularity).toBe(Math.min(100, p0 + VISIT.masPressPop));
    expect(foreignOf(s, 'numidia').you).toBe(Math.max(-100, y0 + VISIT.masPressRegard));
    expect(texts(s).some((t) => /Bomilcar/.test(t) && /heard it from you/.test(t))).toBe(true);
    const x = exterus(s, 'numidia', 'Massiva')!;
    expect(x.at).toBe('dead');
    expect(x.notes.some((n) => /stabbed in Rome/.test(n.t))).toBe(true);
  });

  it('a warning costs the king\'s regard; a man away in January hears only that Bomilcar was smuggled home', () => {
    const s = visitDay('gracchi', 'vis_massiva');
    visitorsMonthly(s);
    s.pending = [{ eventId: 'vis_massiva', ctx: {} }];
    const d0 = player(s).dignitas, y0 = foreignOf(s, 'numidia').you ?? 0;
    resolveEvent(s, 0);
    expect(player(s).dignitas).toBe(d0 + VISIT.masWarnDig);
    expect(foreignOf(s, 'numidia').you).toBe(Math.max(-100, y0 + VISIT.masWarnRegard));
    s.year = -110; s.month = 0;
    const d1 = player(s).dignitas;
    visitorsMonthly(s);
    expect(player(s).dignitas).toBe(d1);
    expect(texts(s).some((t) => /smuggled home to Numidia before his trial/.test(t))).toBe(true);
    expect(exterus(s, 'numidia', 'Massiva')!.at).toBe('dead');
  });

  it('young Tigranes (58 BC): Flavius\' men or the prince\'s gold, each with its stated cost, and the prince in the record', () => {
    const s = visitDay('catiline', 'vis_tigranes');
    visitorsMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toContain('vis_tigranes');
    const ev = EVENTS.vis_tigranes;
    expect(ev.options[0].hint!(s, {})).toMatch(/30%.*health −6/);
    expect(ev.options[2].hint!(s, {})).toMatch(/\+4,000 denarii.*40% Pompey hears/);
    const hold = structuredClone(s);
    hold.pending = [{ eventId: 'vis_tigranes', ctx: {} }];
    const d0 = player(hold).dignitas, y0 = foreignOf(hold, 'armenia').you ?? 0;
    resolveEvent(hold, 0);
    expect(player(hold).dignitas).toBeGreaterThanOrEqual(d0 + VISIT.tigHoldDig);
    expect(foreignOf(hold, 'armenia').you).toBe(Math.min(100, y0 + VISIT.tigHoldRegard));
    expect(exterus(hold, 'armenia', 'Tigranes the Younger')!.notes.some((n) => /your men rode out/.test(n.t))).toBe(true);
    const gold = structuredClone(s);
    gold.pending = [{ eventId: 'vis_tigranes', ctx: {} }];
    const m0 = gold.player.money;
    resolveEvent(gold, 2);
    expect(gold.player.money).toBe(m0 + VISIT.tigGold);
    expect(exterus(gold, 'armenia', 'Tigranes the Younger')!.notes.some((n) => /you took his gold for a ship/.test(n.t))).toBe(true);
  });

  it('one of Trajan\'s companions on the road to the East stands in the camp at Elegeia (AD 114)', () => {
    const s = game('trajan');
    s.year = 114; s.month = 0;
    const pr = s.people[s.princepsId!];
    pr.hist = 'trajan_f'; pr.alive = true;
    const pc = player(s);
    pc.senator = true; pc.exiled = false; pc.birthYear = 74;
    s.player.inRome = false; s.player.command = undefined; s.player.post = undefined; s.player.staffPost = undefined;
    s.sflags.cmIter = 'it_traianus'; s.sflags.cmWho = s.playerId;
    for (let m = 0; m < 12; m++) { s.month = m; visitorsMonthly(s); }
    expect(s.pending.map((p) => p.eventId)).toContain('vis_parthamasiris');
    const ev = EVENTS.vis_parthamasiris;
    expect(ev.text(s, {})).toContain('In the camp at Elegeia');
    expect(ev.options[0].blocked!(s, {})).toBeNull();
    expect(ev.options[2].blocked!(s, {})).toBeTruthy();
  });

  it('Pheroras, the guest-friend Herod\'s loan makes, dies in 6 BC, before Herod\'s last illness is written of', () => {
    const s = visitDay('catiline', 'vis_herod');
    for (const f of Object.values(s.foreign ?? {})) delete f.friend;
    EVENTS.vis_herod.options[2].effect(s, {});
    expect(foreignOf(s, 'judaea').friend).toBe('Pheroras'); // his own name (Round 511)
    const x = exterus(s, 'judaea', 'Pheroras')!;
    expect(x.role).toBe('friend');
    expect(x.born).toBe(-68);
    expect(x.senex?.dies).toBe(-6);
    s.year = -6; s.month = 11; s.pending = [];
    senectusMonthly(s);
    expect(x.at).toBe('dead');
    expect(livingFriend(s, 'judaea', 'Herod', 'Archelaus')).toBeUndefined();
  });

  it('Herod comes to Rome (40 BC) only once the news that the Parthians hold Jerusalem has been told', () => {
    const s = visitDay('catiline', 'vis_herod');
    visitorsMonthly(s);
    expect(s.flags.vis_herod).toBeUndefined();
    expect(s.pending.map((p) => p.eventId)).not.toContain('vis_herod');
    s.flags.fn_antigonus_jerusalem = -40;
    visitorsMonthly(s);
    expect(s.flags.vis_herod).toBe(-40);
  });
});

// —— Loose ends ——
describe('R465: loose ends', () => {
  it('Parthian raiders cross into Syria only in the years history gives them', () => {
    const syria = PROVINCES.syria;
    for (const y of [-51, -45, -40, 115, 162, 197, 217]) expect(enemiesFor(syria, y), String(y)).toContain('Parthian raiders');
    for (const y of [-60, -20, 20, 150, 170, 210, 240]) expect(enemiesFor(syria, y), String(y)).not.toContain('Parthian raiders');
    expect(enemiesFor(syria, 300)).toContain('the Persians');
  });

  it('the governor of Syria makes the peace at the Euphrates bridge himself, and the scene names his own office', () => {
    const c = COLLOQUIA.find((x) => x.id === 'colq_bridge')!;
    const s = game('nero', 3);
    s.year = c.year; s.month = c.month; s.era = 'principate';
    s.world.wars = [];
    const pr = s.people[s.princepsId!];
    pr.hist = c.caesar[0]; pr.alive = true; pr.opinion = 0; // Caesar thinks nothing of him: he is there as governor
    const pc = player(s);
    pc.birthYear = c.year - 45; pc.senator = true; pc.exiled = false;
    s.player.post = undefined; s.player.staffPost = undefined;
    s.player.command = { province: 'syria', legions: 4, loyalty: 50, untilYear: c.year + 2, extorted: 0, imperial: true } as never;
    delete foreignOf(s, c.power).ruler;
    colloquiaMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toContain('colq_bridge');
    const ev = EVENTS.colq_bridge;
    const title = commandTitle(s, 'consul', 'syria', { imperial: true, extraordinary: false });
    expect(ev.valid!(s, {})).toBe(true);
    expect(ev.text(s, {})).toContain(`As ${title} in Syria`);
    expect(ev.text(s, {})).not.toMatch(/Vitellius/);
    expect(ev.options[0].labelFn!(s, {})).toMatch(/dispatch/);
    // a companion of Caesar who governs nothing hears the legate's peace as Vitellius made it
    const t = game('nero', 3);
    t.year = c.year; t.month = c.month; t.era = 'principate'; t.world.wars = [];
    const pr2 = t.people[t.princepsId!]; pr2.hist = c.caesar[0]; pr2.alive = true; pr2.opinion = 60;
    const pc2 = player(t); pc2.birthYear = c.year - 45; pc2.senator = true; pc2.exiled = false;
    t.player.command = undefined; t.player.post = undefined; t.player.staffPost = undefined;
    expect(EVENTS.colq_bridge.text(t, {})).toMatch(/Lucius Vitellius, legate of Syria/);
  });

  it('an embassy that makes a king yield ends his war, but leaves history\'s own war to its end and its own words', () => {
    const r = RIVALRIES.find((x) => x.id === 'syria_egypt')!;
    const win = r.windows.find((w) => w.from === -170)!;
    const setup = (dated: boolean) => {
      const s = game('hannibal');
      s.year = -169; s.month = 3;
      for (const id of ['seleucids', 'ptolemies']) { const f = foreignOf(s, id); delete f.ruler; delete f.gone; f.attitude = 0; }
      const w: ForeignWar = { id: 'syria_egypt', by: 'seleucids', on: 'ptolemies', started: -170, score: 1 };
      s.foreignWars = [w];
      if (dated) s.flags[datedKey(r, win)] = -170;
      return s;
    };
    const ctx = (s: GameState): Ctx => ({ pid: 'seleucids', ruler: rulerNow(s, 'seleucids')!, foe: 'ptolemies' });
    // history's war: no embassy is sent to stop it, and one that yields leaves it burning
    const d = setup(true);
    expect(isDated(d, d.foreignWars![0])).toBeTruthy();
    expect(embassyTargets(d).some((t) => t.foe === 'ptolemies')).toBe(false);
    expect(EVENTS.elder_embassy.options[0].hint!(d, ctx(d))).not.toMatch(/war on Rome’s friend ends/);
    const dw = rolled(d, circleOdds(d), true);
    EVENTS.elder_embassy.options[0].effect(dw, ctx(dw));
    expect(dw.foreignWars!.map((w) => w.id)).toEqual(['syria_egypt']);
    expect(dw.flags[restKey('syria_egypt')]).toBeUndefined();
    // a war of the game's own: the king yields, takes his army home, and the two peoples rest
    const n = setup(false);
    expect(isDated(n, n.foreignWars![0])).toBeFalsy();
    expect(embassyTargets(n)).toContainEqual({ pid: 'seleucids', foe: 'ptolemies' });
    expect(EVENTS.elder_embassy.options[0].hint!(n, ctx(n))).toMatch(/war on Rome’s friend ends/);
    const nw = rolled(n, circleOdds(n), true);
    const out = EVENTS.elder_embassy.options[0].effect(nw, ctx(nw));
    expect(out).toMatch(/the war ends/);
    expect(nw.foreignWars!.length).toBe(0);
    expect(nw.flags[restKey('syria_egypt')]).toBe(-169);
    expect(EMBASSY.winAtt).toBeGreaterThan(0);
  });

  it('a governor writes only to the kings on his frontier, an exile only to his hosts\' neighbours, and not at all from an island', () => {
    const letter = ACTIONS.find((a) => a.id === 'abroad_letter')!;
    // the governor of Syria
    const g = game('catiline');
    g.year = -50; g.month = 4;
    const pg = player(g); pg.senator = true; pg.exiled = false; pg.birthYear = -95;
    g.player.money = 100_000; g.player.actionsLeft = 3;
    g.player.command = { province: 'syria', legions: 2, loyalty: 50, untilYear: -49, extorted: 0 } as never;
    expect(actionShown(g, letter)).toBe(true);
    const gopts = letter.arg!.options(g);
    expect(gopts.length).toBeGreaterThan(0);
    for (const o of gopts) {
      const near = bordersIn(POWER_DEFS[o.value], g.year).includes('syria');
      if (!near) expect(o.disabled, o.value).toMatch(/^Governing Syria, you write only to the kings on its frontier/);
      else expect(o.disabled ?? '', o.value).not.toMatch(/Governing/);
    }
    expect(actionBlocked(g, letter)).not.toBe('You are governing abroad.');
    // an exile at Smyrna (91 BC): the kings on the frontier of Asia, Pontus and Bithynia, and no others
    const e = game('social');
    const pe = player(e); pe.senator = true; pe.exiled = true; pe.birthYear = e.year - 45;
    e.player.money = 100_000; e.player.actionsLeft = 3;
    e.player.command = undefined;
    e.sflags.exsAt = 'smyrna'; delete e.sflags.refugeCourt;
    const eopts = letter.arg!.options(e);
    for (const id of ['pontus', 'bithynia']) expect(eopts.find((o) => o.value === id)?.disabled ?? '', id).not.toMatch(/In exile/);
    for (const o of eopts) {
      const near = bordersIn(POWER_DEFS[o.value], e.year).includes('asia');
      if (!near) expect(o.disabled, o.value).toMatch(/In exile you can write only to your hosts' neighbours/);
    }
    expect(actionBlocked(e, letter)).not.toBe('You are in exile.');
    // relegated to an island
    e.sflags.exsAt = 'seriphos';
    expect(actionBlocked(e, letter)).toBe('You are relegated to an island: no letter of yours goes to a king.');
    // at the court that took him in: he speaks to his host at table
    e.sflags.exsAt = 'smyrna'; e.sflags.refugeCourt = 'numidia';
    const at = letter.arg!.options(e).find((o) => o.value === 'numidia');
    expect(at?.disabled).toMatch(/^You live among the Numidians: you speak to the king at his own table, not by letter\.$/);
  });
});

// —— A season abroad ——
/** A free man of 30 in Rome in May, with 50,000 denarii and no office, post, candidacy, case or guest-friend. */
function free(scenario = 'social', seed = 7): GameState {
  const s = game(scenario, seed);
  s.month = 4;
  const pc = player(s);
  pc.birthYear = s.year - 30; pc.exiled = false; pc.alive = true; pc.currentOffice = undefined;
  s.player.inRome = true; s.player.money = 50_000; s.player.actionsLeft = 5;
  s.player.command = undefined; s.player.candidacy = undefined; s.player.trial = undefined;
  s.player.post = undefined; s.player.staffPost = undefined; s.player.soldier = undefined;
  s.electedNext = {};
  for (const f of Object.values(s.foreign ?? {})) delete f.friend;
  s.flags.abroadLegatioAt = s.stats.monthsPlayed + 100_000;
  s.flags.abroadHospesYear = s.year;
  return s;
}
const season = ACTIONS.find((a) => a.id === 'abroad_season')!;
const opt = (s: GameState, v: string) => season.arg!.options(s).find((o) => o.value === v);
/** One month as turn.ts runs the abroad chapter, then the calendar. */
function month(s: GameState): void {
  abroadMonthly(s);
  s.month++; s.stats.monthsPlayed++;
  if (s.month > 11) { s.month = 0; s.year = addYears(s.year, 1); s.flags.abroadHospesYear = s.year; }
}
/** A power bordering one of these provinces this year (and none of the others), standing and at peace with Rome, with
 *  a king (or, `chiefs`, any). */
function powerOn(s: GameState, provs: string[], not: string[] = [], chiefs = false): string {
  const d = powersNow(s).find((x) => { const b = bordersIn(x, s.year); return b.some((p) => provs.includes(p)) && !b.some((p) => not.includes(p)) && !atWarWithRome(s, x.id) && (chiefs || !!rulerNow(s, x.id)) && x.id !== 'ptolemies'; });
  if (!d) throw new Error(`no power on ${provs.join(', ')}`);
  return d.id;
}

describe('R465: a season abroad', () => {
  it('is offered to a free man in Rome, with each place\'s months, cost and way stated', () => {
    const s = free();
    expect(actionShown(s, season)).toBe(true);
    expect(actionBlocked(s, season)).toBeNull();
    const opts = season.arg!.options(s);
    for (const [id, p] of Object.entries(PLACES)) {
      const o = opts.find((x) => x.value === id)!;
      expect(o.label).toBe(`${p.name} (${p.months} months, ${p.cost.toLocaleString('en-US')} denarii)`);
      expect(o.detail).toMatch(/\d+%/);
    }
    expect(season.gain!(s)).toMatch(/Alexandria: 6 months, 3,000 denarii/);
    const p = season.odds!(s, 'athens');
    const storm = stormOdds(seaSeason(s.month), false);
    expect(p).toBeCloseTo(1 - (SCENE_CHANCE + storm) / 2, 6);
    // a guest-friend's court joins the list, by its distance
    const id = powerOn(s, ['africa']);
    foreignOf(s, id).friend = 'Nabdalsa';
    const c = opt(s, `court:${id}`)!;
    expect(c.label).toMatch(new RegExp(`^Your guest-friend Nabdalsa .* \\(${courtMonths(id)} months, ${courtCost(id).toLocaleString('en-US')} denarii\\)$`));
    expect(c.detail).toMatch(/By sea from Ostia/);
  });

  it('is hidden from an exile, a boy and the Princeps, and barred by office, election, candidacy, service, a case or absence', () => {
    const hidden: ((s: GameState) => void)[] = [
      (s) => { player(s).exiled = true; },
      (s) => { player(s).birthYear = s.year - 16; },
      (s) => { s.princepsId = s.playerId; },
    ];
    for (const set of hidden) { const s = free(); set(s); expect(actionShown(s, season)).toBe(false); }
    const bars: [(s: GameState) => void, RegExp][] = [
      [(s) => { player(s).currentOffice = 'praetor'; }, /You hold an office/],
      [(s) => { s.electedNext = { praetor: [s.playerId] }; }, /magistrate-designate/],
      [(s) => { s.player.candidacy = { office: 'praetor', year: s.year, effort: 0, spent: 0, endorsements: [] } as never; }, /standing for office/],
      [(s) => { s.player.post = { id: 'trib_lat', since: s.year, until: s.year + 2, merit: 0 } as never; }, /in Rome's service/],
      [(s) => { s.player.trial = {} as never; }, /case before the courts/],
      [(s) => { s.player.inRome = false; }, /away from Rome already/],
    ];
    for (const [set, re] of bars) { const s = free(); set(s); expect(actionBlocked(s, season)).toMatch(re); }
  });

  it('keeps to the sailing season, the purse, the years a place is shut, and Caesar\'s leave for Egypt', () => {
    // winter: no ship sails, but a court beyond the Alps is a ride away
    const w = free();
    w.month = 11;
    const gaul = powerOn(w, ['gallia_transalpina', 'gallia_cisalpina'], ['macedonia', 'asia', 'syria', 'cilicia', 'aegyptus', 'moesia', 'africa'], true);
    foreignOf(w, gaul).friend = 'Diviciacus';
    for (const id of Object.keys(PLACES)) expect(opt(w, id)!.disabled, id).toMatch(/The sea is shut/);
    const road = opt(w, `court:${gaul}`)!;
    expect(road.disabled).toBeUndefined();
    expect(road.detail).toMatch(/^.* By the (Aurelian|Flaminian) Way and over the mountains/);
    expect(actionBlocked(w, season)).toBeNull();
    // the purse
    const poor = free();
    poor.player.money = 1_000;
    expect(opt(poor, 'alexandria')!.disabled).toBe('You need 3,000 denarii for the journey, and you have 1,000 denarii.');
    expect(actionBlocked(poor, season)).toMatch(/You need/);
    // the years
    const y = free();
    for (const [year, id, re] of [[-87, 'athens', /holds for King Mithridates/], [-88, 'rhodes', /besieging Rhodes/], [-86, 'troy', /King Mithridates' hands/], [-85, 'troy', /Fimbria/], [-42, 'rhodes', /Cassius/], [392, 'delphi', /shut by the emperor's law/]] as const) {
      y.year = year;
      expect(opt(y, id)!.disabled, `${id} ${year}`).toMatch(re);
    }
    y.year = -60;
    for (const id of Object.keys(PLACES)) if (id !== 'alexandria') expect(opt(y, id)!.disabled, id).toBeUndefined();
    // Egypt is Caesar's: a senator needs his leave, a knight does not
    const e = free('nero');
    const pr = e.people[e.princepsId!];
    pr.alive = true; pr.opinion = 0;
    player(e).senator = true;
    expect(opt(e, 'alexandria')!.disabled).toMatch(/^Since Egypt became Caesar's, no senator may set foot in it without his leave/);
    pr.opinion = SEASON.egyptLeave;
    expect(opt(e, 'alexandria')!.disabled).toBeUndefined();
    pr.opinion = 0; player(e).senator = false;
    expect(opt(e, 'alexandria')!.disabled).toBeUndefined();
  });

  it('a season at a guest-friend\'s court: the table, his country, a night\'s talk, his hosts in the record, then home', () => {
    const s = free('gracchi');
    const id = powerOn(s, ['africa']);
    const f = foreignOf(s, id);
    f.friend = 'Nabdalsa'; f.you = 30; f.attitude = 10;
    const m0 = s.player.money;
    const out = performAction(s, 'abroad_season', `court:${id}`);
    const months = courtMonths(id);
    expect(out).toMatch(new RegExp(`You will be away ${months} months`));
    expect(out).toMatch(/−[\d,]+ denarii/);
    expect(s.player.money).toBe(m0 - courtCost(id));
    expect(s.player.inRome).toBe(false);
    expect(seasonOn(s)).toBe(true);
    expect(actionBlocked(s, season)).toBe('You are abroad already.');
    expect(declareCandidacy(s, 'quaestor')).toMatch(/You are abroad for the season/);
    const met: string[] = [];
    const away: boolean[] = [];
    for (let i = 0; i <= months; i++) {
      month(s);
      away.push(!s.player.inRome);
      met.push(...answer(s));
    }
    expect(met.filter((e) => e.startsWith('abroad_'))).toEqual([COURT_EVENT.table, VISIT_EVENT.sights, VISIT_EVENT.talk]);
    expect(away.slice(0, months - 1).every(Boolean)).toBe(true);
    expect(s.player.inRome).toBe(true);
    expect(seasonOn(s)).toBe(false);
    expect(texts(s).some((t) => new RegExp(`You are home from .* after ${months} months\\.`).test(t))).toBe(true);
    expect(s.player.houseHistory.some((h) => /spent a season abroad with his guest-friend Nabdalsa among/.test(h))).toBe(true);
    expect(exterus(s, id, 'Nabdalsa')!.notes.some((n) => /took you into his house for a season/.test(n.t))).toBe(true);
    const king = exterus(s, id, rulerNow(s, id)!);
    expect(king?.notes.some((n) => /received you at (his|her) court for a season/.test(n.t))).toBe(true);
    // and a while at home before the next
    expect(actionBlocked(s, season)).toMatch(/You came home from abroad .*wait \d+ more months/);
    s.stats.monthsPlayed += SEASON.gap; s.month = 4; s.player.actionsLeft = 3;
    expect(actionBlocked(s, season)).toBeNull();
  });

  it('a season at a place: its sights in its year, its own outing, and a stranger met through the night who joins the record', () => {
    const s = free('social');
    performAction(s, 'abroad_season', 'athens');
    month(s); // the way out
    s.pending = s.pending.filter((p) => !p.eventId.startsWith('iter_'));
    month(s);
    const pe = s.pending.find((p) => p.eventId === VISIT_EVENT.sights)!;
    expect(pe.ctx.place).toBe('athens');
    const ev = EVENTS[VISIT_EVENT.sights];
    expect(ev.valid!(s, pe.ctx)).toBe(true);
    expect(ev.title(s, pe.ctx)).toBe(PLACES.athens.title);
    expect(ev.text(s, pe.ctx)).toMatch(/Acropolis/);
    expect(ev.text(s, pe.ctx)).toMatch(/free city still/); // before Sulla
    expect(ev.options[0].hint!(s, pe.ctx)).not.toMatch(/regard/);
    // Eleusis, for a man of the old gods while the Mysteries last
    const o = ev.options[2];
    expect(o.hidden!(s, pe.ctx)).toBe(false);
    expect(o.labelFn!(s, pe.ctx)).toMatch(/Eleusis/);
    expect(o.hint!(s, pe.ctx)).toMatch(/−300 denarii; pietas \+3/);
    const m0 = s.player.money;
    expect(o.effect(structuredClone(s), pe.ctx)).toMatch(/Hall of Initiation/);
    s.pending = [pe];
    resolveEvent(s, 2);
    expect(s.player.money).toBe(m0 - SEASON.eleusisFee);
    month(s);
    const talk = s.pending.find((p) => p.eventId === VISIT_EVENT.talk)!;
    expect(talk.ctx.place).toBe('athens');
    const pid = String(talk.ctx.pid), name = String(talk.ctx.name);
    expect(POWER_DEFS[pid]).toBeDefined();
    expect(EVENTS[VISIT_EVENT.talk].text(s, talk.ctx)).toMatch(new RegExp(`you fall in with ${name}, one of ${POWER_DEFS[pid].people}`));
    s.pending = [talk];
    resolveEvent(s, 0);
    const x = exterus(s, pid, name)!;
    expect(x.role).toBe('met');
    expect(x.notes.some((n) => n.t === 'talked with you through a night at Athens')).toBe(true);
    // the place's scenes hold only while he is there
    s.sflags.seasonAt = 'rhodes';
    expect(ev.valid!(s, pe.ctx)).toBe(false);
  });

  it('each place reads its year: the kings or the prefect at Alexandria, Sulla at Athens, Plutarch at Delphi, Caesar at Troy', () => {
    const s = free('social');
    const sights = (y: number, place: string) => { s.year = y; return EVENTS[VISIT_EVENT.sights].text(s, { place, n: 1 }); };
    expect(sights(-120, 'alexandria')).toMatch(/Scipio made their fat king walk/);
    expect(sights(20, 'alexandria')).toMatch(/Roman prefect lives in the palace/);
    expect(sights(250, 'alexandria')).toMatch(/shut since Severus sealed it/);
    expect(sights(-60, 'athens')).toMatch(/Sulla's men sacked it/);
    expect(sights(-150, 'athens')).not.toMatch(/Sulla/);
    expect(sights(110, 'delphi')).toMatch(/Plutarch of Chaeronea/);
    expect(sights(330, 'delphi')).toMatch(/Constantine has carried them off/);
    expect(sights(-45, 'troy')).toMatch(/Hector's ghost/);
    expect(sights(-100, 'troy')).toMatch(/Lucius Scipio/);
    expect(sights(-70, 'rhodes')).toMatch(/Molon taught Cicero/);
    expect(sights(-200, 'rhodes')).toMatch(/fleet keeps the sea clear of pirates/);
    // a second season at the same place opens differently
    s.year = -60;
    expect(EVENTS[VISIT_EVENT.sights].text(s, { place: 'rhodes', n: 2 })).toMatch(/^You are back on Rhodes/);
    // the outings: the Nile with Germanicus, the oracle's prose, and none for a Christian or after the temples close
    s.year = 25; s.sflags.seasonAt = 'alexandria'; s.sflags.seasonWho = s.playerId;
    const nile = EVENTS[VISIT_EVENT.sights].options[2];
    expect(nile.effect(structuredClone(s), { place: 'alexandria' })).toMatch(/Germanicus came this way/);
    s.year = -60;
    expect(nile.effect(structuredClone(s), { place: 'alexandria' })).toMatch(/Lucullus/);
    s.year = 395; s.sflags.seasonAt = 'troy';
    expect(nile.hidden!(s, { place: 'troy' })).toBe(true);
    expect(nile.blocked!(s, { place: 'troy' })).toMatch(/ended by the emperor's law/);
    // the rhetors of Rhodes judge by oratory
    s.year = -60;
    expect(nile.hint!(s, { place: 'rhodes' })).toContain(`${Math.round(rhodesOdds(s) * 100)}% (oratory)`);
  });

  it('Alexandria under its kings is the king\'s table, and he joins the record', () => {
    const s = free('social');
    delete foreignOf(s, 'ptolemies').ruler;
    const king = rulerNow(s, 'ptolemies')!;
    performAction(s, 'abroad_season', 'alexandria');
    const met: string[] = [];
    for (let i = 0; i < 4; i++) { month(s); met.push(...answer(s).filter((e) => e.startsWith('abroad_'))); }
    expect(met).toEqual([COURT_EVENT.table, VISIT_EVENT.sights, VISIT_EVENT.talk]);
    expect(exterus(s, 'ptolemies', king)!.notes.some((n) => /received you at Alexandria for a season/.test(n.t))).toBe(true);
  });

  it('the way out and home are iter.ts\'s crossings, which hold while he is abroad on no post', () => {
    const s = free('social');
    performAction(s, 'abroad_season', 'rhodes');
    let crossed: GameState | undefined;
    for (let k = 1; k < 400 && !crossed; k++) {
      const t = structuredClone(s);
      t.rng = k;
      abroadMonthly(t);
      if (t.pending.some((p) => p.eventId.startsWith('iter_'))) crossed = t;
    }
    expect(crossed).toBeDefined();
    const pe = crossed!.pending.find((p) => p.eventId.startsWith('iter_'))!;
    expect(['iter_tempestas', 'iter_caupona', 'iter_viator']).toContain(pe.eventId);
    expect(pe.ctx.what).toBe('season');
    expect(pe.ctx.prov).toBeUndefined();
    expect(EVENTS[pe.eventId].valid!(crossed!, pe.ctx)).toBe(true);
    if (pe.eventId === 'iter_tempestas') expect(EVENTS.iter_tempestas.text(crossed!, pe.ctx)).toMatch(/Two days out of Brundisium/);
    else expect(EVENTS[pe.eventId].text(crossed!, pe.ctx)).toMatch(/Aricia|Forum Appii|Tarracina|Capua|Beneventum|Canusium/);
    // a new head of the house is not on the road
    crossed!.pending = [];
    expect(EVENTS[pe.eventId].valid!({ ...crossed!, playerId: 'nobody' } as GameState, pe.ctx)).toBe(false);
  });

  it('ends without bringing anyone home when it is no longer his, and early when a charge calls him back', () => {
    // a new head of the house
    const h = free('social');
    performAction(h, 'abroad_season', 'delphi');
    h.sflags.seasonWho = 'someone_else';
    h.player.inRome = true;
    month(h);
    expect(h.sflags.seasonAt).toBeUndefined();
    expect(h.player.inRome).toBe(true);
    // a sentence passed in his absence
    const x = free('social');
    performAction(x, 'abroad_season', 'delphi');
    player(x).exiled = true;
    month(x);
    expect(x.sflags.seasonAt).toBeUndefined();
    expect(x.player.inRome).toBe(false);
    // a charge in Rome
    const t = free('social');
    performAction(t, 'abroad_season', 'troy');
    month(t);
    t.pending = [];
    t.player.trial = {} as never;
    month(t);
    expect(t.sflags.seasonAt).toBeUndefined();
    expect(t.player.inRome).toBe(true);
    expect(texts(t).some((l) => /you are accused in Rome, and you take the first ship home/.test(l))).toBe(true);
  });

  it('the exile\'s chapter keeps its own scenes: the table and the visit still hold for an exile at his refuge', () => {
    const s = free('gracchi');
    const id = powerOn(s, ['africa']);
    foreignOf(s, id).friend = 'Nabdalsa';
    player(s).exiled = true;
    s.sflags.refugeCourt = id;
    const c: Ctx = { pid: id, k: rulerNow(s, id)!, o: 1 };
    expect(EVENTS[COURT_EVENT.table].valid!(s, c)).toBe(true);
    expect(EVENTS[COURT_EVENT.table].text(s, c)).toMatch(/looks the Roman exile over/);
    expect(EVENTS[VISIT_EVENT.sights].text(s, c)).toMatch(/keeps his word/);
    // a guest for the season is looked over as a guest
    const g = free('gracchi');
    foreignOf(g, id).friend = 'Nabdalsa';
    performAction(g, 'abroad_season', `court:${id}`);
    expect(EVENTS[COURT_EVENT.table].valid!(g, c)).toBe(true);
    expect(EVENTS[COURT_EVENT.table].text(g, c)).toMatch(/looks the Roman guest over/);
    expect(EVENTS[VISIT_EVENT.sights].text(g, c)).toMatch(/is as good as his letters/);
  });
});
