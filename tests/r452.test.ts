// Round 452: kings' wars from the record, and Rome's legates between them (data/rivalries.ts windows, engine/
// foreignWars.ts dated wars and the client rule, data/foreignNews.ts the Parthian invasion of 40 BC and the wars' news,
// engine/legatiRegum.ts). Each test would have caught one of the consultant's defects (I5, I6).
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, seatLaterFigures } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import type { Command, ForeignWar, GameState, Person } from '../src/engine/types';
import { RIVALRIES, type RivalryDef, type WarWindow } from '../src/data/rivalries';
import { POWER_DEFS, powerExists } from '../src/data/powers';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { FIRST_CONTACT } from '../src/data/firstContact';
import { clientOfRome, datedKey, foreignWarsMonthly, heardOf, isDated, warWindow } from '../src/engine/foreignWars';
import { allyIn } from '../src/engine/foreignBonds';
import { foreignMonthly, newsMonth } from '../src/engine/foreign';
import { firstContactMonthly } from '../src/engine/firstContact';
import { visitorsMonthly } from '../src/engine/romeVisitors';
import { foreignOf } from '../src/engine/foreignState';
import { reigningPrinceps } from '../src/engine/court';
import { LEGATE_DAYS, LEGATI_REGUM as L, holds, legatiRegumMonthly, there } from '../src/engine/legatiRegum';
import { checkChance } from '../src/engine/effects';
import { player } from '../src/engine/util';

const game = (scenario: string, seed = 7): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario } as never);
  s.foreignWars = [];
  s.pending = [];
  return s;
};
/** The years after 44 BC in a game begun before: Caesar died on the Ides, and his heirs share the world (R601). */
const idesPast = (s: GameState): GameState => { for (const p of Object.values(s.people)) if (p.hist === 'caesar') { p.alive = false; p.deathYear = -44; } return s; };
const RIV: Record<string, RivalryDef> = Object.fromEntries(RIVALRIES.map((r) => [r.id, r]));
const texts = (s: GameState): string[] => s.log.map((l) => l.text);
const reroll = (s: GameState, k: number) => { s.rng = (k * 2654435761) >>> 0 || 1; };
/** the years from one to another, without a year 0 */
const years = (from: number, to: number): number[] => { const out: number[] = []; for (let y = from; y <= to; y++) if (y !== 0) out.push(y); return out; };
/** Januaries only (the wars are fought and flare in January) */
const januaries = (s: GameState, from: number, to: number, each?: (s: GameState) => void): void => {
  for (const y of years(from, to)) { s.year = y; s.month = 0; foreignWarsMonthly(s); s.pending = []; each?.(s); }
};
/** every month, the world beyond the frontier in the order engine/turn.ts runs it (with the first meetings, if asked) */
const months = (s: GameState, from: number, to: number, opts: { contact?: boolean; news?: boolean } = {}, each?: (s: GameState) => void): void => {
  for (const y of years(from, to)) for (let m = 0; m < 12; m++) {
    s.year = y; s.month = m;
    if (opts.news) foreignMonthly(s);
    if (opts.contact) firstContactMonthly(s);
    foreignWarsMonthly(s);
    s.pending = [];
    each?.(s);
  }
};
const warOf = (s: GameState, id: string): ForeignWar | undefined => (s.foreignWars ?? []).find((w) => w.id === id);
const windowOf = (id: string, from: number): WarWindow => RIV[id].windows.find((w) => w.from === from)!;

describe('R452: every quarrel has sourced windows of years (data/rivalries.ts)', () => {
  it('each window lies inside its quarrel, in order, with a source, sides of its own quarrel, and a dated war its own words', () => {
    for (const r of RIVALRIES) {
      expect(r.windows.length, r.id).toBeGreaterThan(0);
      expect(r.from, r.id).toBe(Math.min(...r.windows.map((w) => w.from)));
      expect(r.to, r.id).toBe(Math.max(...r.windows.map((w) => w.to)));
      let last = -1e9;
      for (const w of r.windows) {
        expect(w.from < w.to, `${r.id} ${w.from}`).toBe(true);
        expect(w.from >= last, `${r.id} ${w.from}: windows in order, not overlapping`).toBe(true);
        last = w.to;
        expect(w.source.length, `${r.id} ${w.from}`).toBeGreaterThan(5);
        for (const x of [w.by, w.victor, w.ally?.side]) if (x !== undefined) expect([r.a, r.b], `${r.id} ${w.from}`).toContain(x);
        // both powers stand in the window's first year (or in 218 BC, when the game begins, for Antiochus' war of 219)
        const first = Math.max(w.from, -218);
        expect(powerExists(POWER_DEFS[r.a], first) && powerExists(POWER_DEFS[r.b], first), `${r.id} ${w.from}`).toBe(true);
        if (w.chance !== undefined) expect(w.chance > 0 && w.chance <= 0.5, `${r.id} ${w.from}`).toBe(true);
        if (!w.dated) continue;
        expect(w.by, `${r.id} ${w.from}: a dated war names who marched`).toBeDefined();
        expect((w.begin ?? '').length, `${r.id} ${w.from}`).toBeGreaterThan(40);
        expect((w.end ?? '').length, `${r.id} ${w.from}`).toBeGreaterThan(40);
        expect(w.end!.endsWith('.'), `${r.id} ${w.from}: the end line takes its tail`).toBe(false);
        for (const l of w.lines ?? []) expect(l.year > w.from && l.year <= w.to, `${r.id} ${l.year}`).toBe(true);
        if (w.endMonth !== undefined) expect(w.endMonth >= 0 && w.endMonth <= 11).toBe(true);
        if (w.endsWith) expect(FIRST_CONTACT[w.endsWith]?.year, `${r.id} ${w.endsWith}`).toBe(w.from);
        if (w.ally) expect(powerExists(POWER_DEFS[w.ally.power], w.from)).toBe(true);
      }
    }
  });

  it('narrows the unsourced spans: no war of the Nabataeans and the Jews in 70–66 or 59 BC, none of Persia and Armenia in AD 254–336', () => {
    const inWindow = (id: string, y: number) => RIV[id].windows.some((w) => w.from <= y && y < w.to);
    for (const y of [-74, -70, -69, -68, -67, -66, -59, -58]) expect(inWindow('nabataea_judaea', y), String(y)).toBe(false);
    for (const y of years(254, 336)) expect(inWindow('persia_armenia', y), String(y)).toBe(false);
    // Bithynia's wars with Pergamon are 208–205, 186–183 and 156–154 BC: not 198 or 181
    for (const y of [-198, -181]) expect(inWindow('pergamon_bithynia', y), String(y)).toBe(false);
    // Seleucus IV fought no war with Parthia (187–175 BC)
    for (const y of years(-187, -175)) expect(inWindow('syria_parthia', y), String(y)).toBe(false);
  });
});

describe('R452: a quarrel flares only inside its windows (I5)', () => {
  it('over many games and every January from 220 BC to AD 360, every war begins inside a window of its quarrel and ends by its end', () => {
    let wars = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const s = game('hannibal', seed);
      s.rules = { ...(s.rules ?? {}), frontiers: 'high' } as GameState['rules'];
      januaries(s, -220, 360, (st) => {
        for (const w of st.foreignWars ?? []) {
          const r = RIV[w.id];
          const win = warWindow(r, w);
          expect(win, `${w.id} begun ${w.started}, seen ${st.year}`).toBeDefined();
          expect(st.year <= win!.to, `${w.id} begun ${w.started} still fought in ${st.year}`).toBe(true);
          // a war in one of history's dated windows is history's own, begun as such; any other flared by chance
          if (win!.dated) expect(isDated(st, w), `${w.id} ${w.started}`).toBe(win);
          else if (w.started === st.year) wars++;
        }
      });
      // history's own wars all came, in their first January
      for (const r of RIVALRIES) for (const win of r.windows) if (win.dated) expect(s.flags[datedKey(r, win)], `seed ${seed}: ${r.id} ${win.from}`).toBe(win.from);
    }
    expect(wars).toBeGreaterThan(20);
  });

  it('no war of the Nabataeans and the Jews but Aretas\' of 65 BC in 75–55 BC: no Salome, no Hyrcanus on Petra in 59 BC', () => {
    for (let seed = 1; seed <= 16; seed++) {
      const s = game('catiline', seed);
      s.rules = { ...(s.rules ?? {}), frontiers: 'high' } as GameState['rules'];
      januaries(s, -75, -55, (st) => {
        const w = warOf(st, 'nabataea_judaea');
        if (w) expect([w.started, w.by, st.year <= -64], `seed ${seed} ${st.year}`).toEqual([-65, 'nabataeans', true]);
      });
      expect(texts(s).some((t) => /Hyrcanus/.test(t) && /Petra|Nabataean|Arab/.test(t) && !/fled to him/.test(t))).toBe(false);
    }
  });

  it('no war of Persia on Armenia from AD 254 until Shapur II is a man, after 337', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = game('diocletian', seed);
      s.rules = { ...(s.rules ?? {}), frontiers: 'high' } as GameState['rules'];
      januaries(s, 254, 336, (st) => expect(warOf(st, 'persia_armenia'), `seed ${seed} ${st.year}`).toBeUndefined());
    }
  });

  it('a client king under a Roman governor opens no war of his own, though his neighbour may march on him', () => {
    const s = game('nero', 11);
    s.year = 61;
    expect(clientOfRome(s, 'armenia')).toBe(true);
    expect(clientOfRome(s, 'parthia')).toBe(false);
    s.year = -32;
    expect(clientOfRome(s, 'judaea')).toBe(true);
    s.year = -90;
    expect(clientOfRome(s, 'judaea')).toBe(false); // no province of Syria yet
    const win = RIV.armenia_parthia.windows.find((w) => w.from === 61)!;
    const saved = win.by;
    const flares = (by: string | undefined) => {
      win.by = by;
      const out: string[] = [];
      for (let k = 0; k < 200; k++) {
        const t = game('nero', 11);
        t.rules = { ...(t.rules ?? {}), frontiers: 'high' } as GameState['rules'];
        reroll(t, k + 1);
        t.world.wars = [];
        t.year = 61; t.month = 0; delete t.flags.fwYear;
        foreignOf(t, 'armenia').might = 90; foreignOf(t, 'parthia').might = 20; // Armenia the stronger
        foreignWarsMonthly(t);
        const w = warOf(t, 'armenia_parthia');
        if (w) out.push(w.by);
      }
      return out;
    };
    try {
      expect(flares('armenia')).toEqual([]);
      const open = flares(undefined);
      expect(open.length).toBeGreaterThan(5);
      expect(open.every((b) => b === 'parthia')).toBe(true);
    } finally {
      win.by = saved;
    }
  });
});

describe('R452: history\'s wars come in their years, with their sides, kings and endings', () => {
  it('Prusias and Hannibal against Eumenes, 186–183 BC: the jars of snakes, and the Senate\'s peace in June 183', () => {
    const s = game('hannibal', 3);
    months(s, -187, -183);
    const win = windowOf('pergamon_bithynia', -186);
    const begun = s.log.find((l) => l.text === win.begin)!;
    expect([begun.year, begun.month]).toEqual([-186, 0]);
    expect(s.log.some((l) => l.year === -184 && l.month === 0 && /clay jars full of snakes/.test(l.text))).toBe(true);
    const end = s.log.find((l) => l.text.startsWith(win.end!))!;
    expect([end.year, end.month]).toEqual([-183, 5]);
    expect(end.text).toContain('ends in Pergamon\'s favour');
    expect(warOf(s, 'pergamon_bithynia')).toBeUndefined();
  });

  it('Pharnaces against Eumenes and Ariarathes, 183–179 BC, the war the first meeting with Pontus names, closed by the peace of 179', () => {
    const s = game('hannibal', 4);
    months(s, -184, -183, { contact: true });
    const w = warOf(s, 'pontus_pergamon')!;
    expect(w).toBeDefined();
    expect([w.by, w.on, w.started]).toEqual(['pontus', 'pergamon', -183]);
    expect(allyIn(s, w, 'pergamon')).toBe('cappadocia');
    // the envoys "each accusing the other in their war": told in a year that has the war
    const met = s.log.find((l) => l.text === FIRST_CONTACT.pontus.how)!;
    expect(met.year).toBe(-183);
    // before the meeting Rome knows Pharnaces only as "the king of Pontus" (Round 461: a rumour, told in January)
    const begun = s.log.findIndex((l) => l.year === -183 && l.month === 0 && /seized the Greek city of Sinope/.test(l.text));
    expect(begun).toBeGreaterThanOrEqual(0);
    expect(begun).toBeLessThan(s.log.indexOf(met));
    months(s, -182, -179);
    expect(warOf(s, 'pontus_pergamon')).toBeUndefined();
    const end = s.log.find((l) => l.text.startsWith('King Pharnaces of Pontus has made peace'))!;
    expect([end.year, end.month]).toEqual([-179, 0]);
    expect(end.text).toContain('nine hundred talents');
    expect(end.text).toContain('ends in Pergamon\'s favour');
  });

  it('Aretas before Jerusalem, 65 BC: the war comes in January and ends the month Scaurus orders him away, with Papyron', () => {
    let ended = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const s = game('social', seed);
      months(s, -65, -65, { contact: true });
      const order = s.log.find((l) => l.text === FIRST_CONTACT.nabataeans.how);
      const win = windowOf('nabataea_judaea', -65);
      // Rome has not met the Nabataeans in January: the war's opening is told as a rumour of them (Round 461)
      expect(s.log.some((l) => /an Arab king of the desert has marched on Judaea with fifty thousand men/.test(l.text) && l.year === -65 && l.month === 0), `seed ${seed}`).toBe(true);
      expect(s.log.some((l) => l.text === win.begin)).toBe(false);
      if (!order) continue; // the great war in the East went another way in this game
      const end = s.log.find((l) => l.text.startsWith(win.end!))!;
      expect([end.year, end.month]).toEqual([order.year, order.month]);
      expect(s.log.indexOf(end)).toBeGreaterThan(s.log.indexOf(order));
      expect(end.text).toContain('ends in Judaea\'s favour');
      expect(warOf(s, 'nabataea_judaea')).toBeUndefined();
      ended++;
    }
    expect(ended).toBeGreaterThan(0);
  });

  it('Herod\'s Arabian war, 32–31 BC, on Antony\'s orders, won near Philadelphia in July 31', () => {
    const s = idesPast(game('catiline', 5));
    months(s, -33, -31);
    const win = windowOf('nabataea_judaea', -32);
    const begun = s.log.find((l) => l.text === win.begin)!;
    expect([begun.year, begun.month]).toEqual([-32, 0]);
    expect(warOf(s, 'nabataea_judaea')).toBeUndefined();
    const end = s.log.find((l) => l.text.startsWith(win.end!))!;
    expect([end.year, end.month]).toEqual([-31, 6]);
    expect(end.text).toContain('ends in Judaea\'s favour');
  });

  it('the dated wars of the Syrian, Parthian, Numidian, Iberian and Palmyrene quarrels begin in their years with their sides', () => {
    const cases: [string, number, string, string][] = [
      ['syria_egypt', -202, 'hannibal', 'seleucids'], ['syria_egypt', -170, 'hannibal', 'seleucids'], ['syria_egypt', -145, 'gracchi', 'ptolemies'],
      ['syria_parthia', -210, 'hannibal', 'seleucids'], ['syria_parthia', -141, 'gracchi', 'parthia'], ['syria_parthia', -131, 'gracchi', 'seleucids'],
      ['macedon_pergamon', -201, 'hannibal', 'macedon'], ['numidia_carthage', -151, 'gracchi', 'carthage'], ['pergamon_bithynia', -156, 'gracchi', 'bithynia'],
      ['iberia_armenia', 35, 'nero', 'caucasus'], ['iberia_armenia', 51, 'nero', 'caucasus'], ['palmyra_persia', 261, 'decius', 'palmyra'],
    ];
    for (const [id, from, scenario, by] of cases) {
      const s = game(scenario, 2);
      const win = windowOf(id, from);
      januaries(s, from - 1, from);
      const w = warOf(s, id)!;
      expect(w, `${id} ${from}`).toBeDefined();
      expect([w.started, w.by], `${id} ${from}`).toEqual([from, by]);
      // in its own words while Rome knows both kings; while it knows neither, not at all; while it knows one, as a rumour,
      // which may be the same words when they name no king Rome has not met (Antiochus VII's march of 131 BC) (Round 461)
      const heard = heardOf(s, w);
      if (heard !== 'one') expect(s.log.some((l) => l.text === win.begin && l.year === from), `${id} ${from}`).toBe(heard === 'both');
      // fought to its end, in its own words
      januaries(s, from + 1, win.to);
      if (win.endMonth !== undefined) { s.month = win.endMonth; foreignWarsMonthly(s); }
      expect(warOf(s, id), `${id} ${from}: over by ${win.to}`).toBeUndefined();
      const end = s.log.find((l) => l.text.startsWith(win.end!));
      if (heardOf(s, w) !== 'both') { expect(end, `${id} ${from}`).toBeUndefined(); continue; }
      expect(end?.year, `${id} ${from}`).toBe(win.to);
      if (win.victor) expect(end!.text).toContain(`ends in ${POWER_DEFS[win.victor].name}'s favour`);
    }
  });

  it('the late start of 218 BC finds Antiochus\' war for Coele-Syria burning, and it ends at Raphia in July 217', () => {
    const s = game('hannibal', 1);
    months(s, -218, -217);
    const win = windowOf('syria_egypt', -219);
    // Rome had not met the Seleucid king: the war and Raphia are told as word from Alexandria (Round 461)
    expect(s.log.some((l) => l.text === win.begin || l.text.startsWith(win.end!))).toBe(false);
    const begun = s.log.find((l) => l.text.startsWith('Word comes from Alexandria that King Ptolemy of Egypt is at war with the king of Syria'))!;
    expect([begun.year, begun.month]).toEqual([-218, 0]);
    const end = s.log.find((l) => l.text.startsWith('At Raphia'))!;
    expect([end.year, end.month]).toEqual([-217, 6]);
    expect(end.text).toContain('ends in Egypt\'s favour');
    expect(end.text).not.toMatch(/Antiochus/);
  });
});

describe('R452: the news tells only wars that are fought', () => {
  it('Panium is told in a year Antiochus\' war burns, and not when the wars beyond the frontier have none', () => {
    const panium = FOREIGN_NEWS.find((n) => n.id === 'panium')!;
    expect(panium.war).toBe('syria_egypt');
    const at = (war: boolean) => {
      const s = game('hannibal', 6);
      s.year = -200; s.month = newsMonth(panium); s.flags.fwYear = -200; s.flags.foreignYear = -200;
      if (war) s.foreignWars = [{ id: 'syria_egypt', by: 'seleucids', on: 'ptolemies', started: -202, score: 1 }];
      foreignMonthly(s);
      return texts(s).includes(panium.text);
    };
    expect(at(true)).toBe(true);
    expect(at(false)).toBe(false);
    // every line that tells a battle of a quarrel names one, and its year lies in a window of it
    for (const n of FOREIGN_NEWS.filter((x) => x.war)) expect(RIV[n.war!].windows.some((w) => w.from <= n.year && n.year <= w.to), n.id).toBe(true);
  });

  it('Herod the fugitive from the Parthians is crowned only after the Parthians have come: Saxa killed in March, Jerusalem taken in July 40 BC (I6)', () => {
    let seen = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const s = idesPast(game('catiline', seed));
      if (!Object.values(s.people).some((p) => p.hist === 'antony' && p.alive)) continue;
      s.player.inRome = false; // away from Rome: the visit is told in a line
      for (let m = 0; m < 12; m++) {
        s.year = -40; s.month = m; s.flags.foreignYear = -40;
        foreignMonthly(s);
        foreignWarsMonthly(s);
        visitorsMonthly(s);
        s.pending = [];
      }
      const all = texts(s);
      const herod = all.findIndex((t) => t.startsWith('Herod the Idumaean, a fugitive from the Parthians'));
      if (herod < 0) continue;
      seen++;
      const saxa = all.findIndex((t) => t.includes('Decidius Saxa, the governor of Syria, has been beaten and killed'));
      const jerusalem = all.findIndex((t) => t.startsWith('The Parthians have taken Jerusalem and made Antigonus'));
      expect(saxa, `seed ${seed}`).toBeGreaterThanOrEqual(0);
      expect(jerusalem).toBeGreaterThan(saxa);
      expect(herod).toBeGreaterThan(jerusalem);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('a player who governs Syria in 40 BC does not read that Decidius Saxa governed it and was killed', () => {
    const n = FOREIGN_NEWS.find((x) => x.id === 'pacorus_syria')!;
    const told = (governor: boolean) => {
      const s = idesPast(game('catiline', 3));
      s.year = -40; s.month = n.month!; s.flags.foreignYear = -40;
      if (governor) s.player.command = { province: 'syria', legions: 2, loyalty: 50, untilYear: -38, extorted: 0, months: 6 } as unknown as Command;
      foreignMonthly(s);
      return texts(s).includes(n.text);
    };
    expect(told(false)).toBe(true);
    expect(told(true)).toBe(false);
  });
});

// —— the legates between the kings ——

const senatorInRome = (s: GameState): GameState => {
  const pc = player(s);
  pc.senator = true; pc.exiled = false; pc.alive = true;
  pc.dignitas = 30; // room to lose some
  s.player.inRome = true;
  s.player.command = undefined; s.player.post = undefined; s.player.staffPost = undefined;
  s.pending = [];
  return s;
};
const day = (id: string) => LEGATE_DAYS.find((d) => d.id === id)!;
/** a fresh copy of the state, for trying one option */
const copy = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
const flam = (s: GameState): Person | undefined => Object.values(s.people).find((p) => p.hist === 'flamininus' && p.alive);

describe('R452: Rome\'s legates between kings at war (engine/legatiRegum.ts)', () => {
  const libyssa = (seed = 7): GameState => {
    const s = senatorInRome(game('hannibal', seed));
    s.year = -183; s.month = 3;
    seatLaterFigures(s); // the men of 200 BC: Flamininus among them
    return s;
  };

  it('183 BC: a senator in Rome rides with Flamininus to Prusias, and each choice does what its hint says', () => {
    const base = libyssa();
    expect(flam(base)).toBeDefined();
    expect(holds(base, day('lr_libyssa'))).toBe(true);
    expect(there(base, day('lr_libyssa'))).toBe(true);
    legatiRegumMonthly(base);
    expect(base.pending.map((p) => p.eventId)).toEqual(['lr_libyssa']);
    const ev = EVENTS.lr_libyssa;
    expect(ev.options[1].hint!(base, {})).toContain(`${Math.round(checkChance(base, 'oratory', L.liSpareDc) * 100)}%`);
    expect(ev.options[2].hint!(base, {})).toContain(`${Math.round(checkChance(base, 'stewardship', L.liTermsDc) * 100)}%`);
    // back Flamininus
    let s = copy(base);
    let f0 = flam(s)!.opinion, d0 = player(s).dignitas;
    let out = resolveEvent(s, 0);
    expect(flam(s)!.opinion - f0).toBe(L.liBackFlam);
    expect(player(s).dignitas - d0).toBe(L.liBackDig);
    expect(out).toContain('seven ways out');
    expect(out).toContain('Let us free the Roman people from their long fear');
    expect(s.sflags.lrLibyssa?.split('|')[0]).toBe('back');
    // speak for the old man: the oratory check moves Dignitas one way or the other
    s = copy(base);
    f0 = flam(s)!.opinion; d0 = player(s).dignitas;
    out = resolveEvent(s, 1);
    expect(flam(s)!.opinion - f0).toBe(L.liSpareFlam);
    expect([L.liSpareDig, L.liSpareFailDig]).toContain(player(s).dignitas - d0);
    // the terms with Eumenes: the stewardship check moves the courts' regard
    s = copy(base);
    const p0 = foreignOf(s, 'pergamon').you ?? 0, b0 = foreignOf(s, 'bithynia').you ?? 0;
    resolveEvent(s, 2);
    const dp = (foreignOf(s, 'pergamon').you ?? 0) - p0, db = (foreignOf(s, 'bithynia').you ?? 0) - b0;
    expect([[L.liTermsPerg, L.liTermsBith], [0, L.liTermsFailBith]]).toContainEqual([dp, db]);
    // once a game
    const again = copy(base);
    legatiRegumMonthly(again);
    again.pending = [];
    legatiRegumMonthly(again);
    expect(again.pending.length).toBe(0);
  });

  it('183 BC: a man away from Rome hears it in a line, and without Flamininus it is the Senate\'s envoys', () => {
    const s = libyssa();
    s.player.inRome = false;
    legatiRegumMonthly(s);
    expect(s.pending.length).toBe(0);
    expect(texts(s).some((t) => t.startsWith('Titus Quinctius Flamininus has gone to King Prusias of Bithynia and asked for Hannibal'))).toBe(true);
    const t = libyssa();
    flam(t)!.alive = false;
    legatiRegumMonthly(t);
    expect(t.pending.length).toBe(0);
    expect(texts(t).some((x) => x.startsWith('The Senate\'s envoys have gone to King Prusias of Bithynia'))).toBe(true);
  });

  it('182 BC: the Senate\'s envoys to Pharnaces and Eumenes, only while their war is fought; the chest and its risk as hinted', () => {
    const base = senatorInRome(game('hannibal', 8));
    base.year = -182; base.month = 3;
    expect(holds(base, day('lr_pharnaces'))).toBe(false); // no war, no embassy
    base.foreignWars = [{ id: 'pontus_pergamon', by: 'pontus', on: 'pergamon', started: -183, score: 0 }];
    expect(holds(base, day('lr_pharnaces'))).toBe(true);
    legatiRegumMonthly(base);
    expect(base.pending.map((p) => p.eventId)).toEqual(['lr_pharnaces']);
    const ev = EVENTS.lr_pharnaces;
    expect(ev.options[1].hint!(base, {})).toContain('+15,000 denarii');
    expect(ev.options[1].hint!(base, {})).toContain(`${Math.round(L.phGiftRisk * 100)}%`);
    expect(ev.options[2].hint!(base, {})).toContain(`${Math.round(checkChance(base, 'oratory', L.phPressDc) * 100)}%`);
    // blame Pharnaces
    let s = copy(base);
    const d0 = player(s).dignitas, pg = foreignOf(s, 'pergamon').you ?? 0, po = foreignOf(s, 'pontus').you ?? 0;
    resolveEvent(s, 0);
    expect(player(s).dignitas - d0).toBe(L.phBlameDig);
    expect((foreignOf(s, 'pergamon').you ?? 0) - pg).toBe(L.phBlamePerg);
    expect((foreignOf(s, 'pontus').you ?? 0) - po).toBe(L.phBlamePontus);
    // the chest: the silver always, and found out about a quarter of the time
    let found = 0;
    for (let k = 1; k <= 200; k++) {
      s = copy(base);
      reroll(s, k);
      const m0 = s.player.money, g0 = player(s).dignitas;
      resolveEvent(s, 1);
      expect(s.player.money - m0).toBe(L.phGift);
      if (player(s).dignitas - g0 === L.phGiftFailDig) found++;
      else expect(player(s).dignitas).toBe(g0);
    }
    expect(found / 200).toBeGreaterThan(L.phGiftRisk - 0.1);
    expect(found / 200).toBeLessThan(L.phGiftRisk + 0.1);
    // the war goes on whatever the envoys do
    expect(warOf(s, 'pontus_pergamon')).toBeDefined();
  });

  it('AD 37: the governor of Syria ordered to march on Aretas chooses how fast; Tiberius dies and the war is called off', () => {
    const base = game('nero', 9);
    const pr = reigningPrinceps(base)!;
    pr.hist = 'tiberius_c';
    base.year = 37; base.month = 1;
    base.flags.fn_aretas_antipas = 36;
    const pc = player(base);
    pc.exiled = false; pc.alive = true;
    pc.dignitas = 30; // room to lose some
    expect(holds(base, day('lr_petra'))).toBe(true);
    expect(there(base, day('lr_petra'))).toBe(false); // not the governor of Syria
    base.player.command = { province: 'syria', legions: 2, loyalty: 50, untilYear: 39, extorted: 0, months: 6 } as unknown as Command;
    expect(there(base, day('lr_petra'))).toBe(true);
    legatiRegumMonthly(base);
    expect(base.pending.map((p) => p.eventId)).toEqual(['lr_petra']);
    const ev = EVENTS.lr_petra;
    expect(ev.text(base, {})).toContain('Tiberius\' letter has come from Capri');
    expect(ev.options[0].hint!(base, {})).toContain(`${Math.round(checkChance(base, 'martial', L.peFastDc) * 100)}%`);
    expect(ev.options[0].hint!(base, {})).toContain('Tiberius\' opinion of you +3');
    // the Great Plain: Vitellius' own way
    const s = copy(base);
    const d0 = player(s).dignitas, n0 = foreignOf(s, 'nabataeans').you ?? 0;
    resolveEvent(s, 1);
    expect(player(s).dignitas - d0).toBe(L.pePlainDig);
    expect((foreignOf(s, 'nabataeans').you ?? 0) - n0).toBe(L.pePlainNab);
    // march at once: Tiberius' favour, and the martial check
    const f = copy(base);
    const o0 = reigningPrinceps(f)!.opinion, g0 = player(f).dignitas;
    resolveEvent(f, 0);
    expect(reigningPrinceps(f)!.opinion - o0).toBe(L.peFastCaesar);
    expect([L.peFastDig, L.peFastFailDig]).toContain(player(f).dignitas - g0);
    // Tiberius dies in March; Gaius reigns; the echo tells the march called off, in the governor's words
    const t = reigningPrinceps(s)!;
    t.alive = false; t.deathYear = 37;
    const heir = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.familyId !== player(s).familyId)!;
    heir.hist = 'caligula';
    s.princepsId = heir.id;
    s.year = 37; s.month = 3;
    legatiRegumMonthly(s);
    const echo = texts(s).find((x) => x.startsWith('Tiberius is dead. You heard of it at Jerusalem on the fourth day of the feast'))!;
    expect(echo).toContain('made the people swear to Gaius');
    expect(echo).toContain('flight of birds');
    // everyone else hears Vitellius' march called off, once
    const o = game('nero', 10);
    o.year = 37; o.month = 1;
    const opr = reigningPrinceps(o)!;
    opr.hist = 'tiberius_c';
    o.flags.fn_aretas_antipas = 36;
    legatiRegumMonthly(o);
    expect(o.pending.length).toBe(0);
    opr.alive = false; opr.deathYear = 37;
    o.month = 3; legatiRegumMonthly(o);
    o.month = 4; legatiRegumMonthly(o);
    expect(texts(o).filter((x) => x.startsWith('Lucius Vitellius, the governor of Syria, was marching on King Aretas')).length).toBe(1);
  });

  it('the order to march on Aretas is told in AD 36 only while Tiberius reigns, and not to a player who is Caesar', () => {
    const n = FOREIGN_NEWS.find((x) => x.id === 'aretas_antipas')!;
    expect([n.year, n.reigns, n.notPrinceps]).toEqual([36, 'tiberius_c', true]);
    expect(n.text).not.toMatch(/tetrarch/i);
  });
});
