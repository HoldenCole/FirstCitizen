import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import type { Command, GameState, Property } from '../src/engine/types';
import { RITE_GAP, gamesGiver, omenOf, religionMonthly } from '../src/engine/religion';
import { COMPITALIA_GAP, clubsBanned, compitaliaAtStake, compitaliaMonthly } from '../src/engine/compitalia';
import { GAP as HORSE_GAP, octoberHorseMonthly } from '../src/engine/octoberHorse';
import { RUST_GAP, robigaliaMonthly } from '../src/engine/robigalia';
import { RITE_SURE, rel, religionBattleLost } from '../src/engine/religionState';
import { setStatus } from '../src/engine/faithState';
import { shortName } from '../src/engine/util';

// The yearly rites (QA 25): each festival is a scene the first time, then only every few years or when something is at
// stake, opening a different way each time; the other years it is one line in the log.

type Ctx = Record<string, string | number>;
interface Scene { year: number; text: string; ctx: Ctx }
interface Line { year: number; month: number; text: string }

/** running years: 1 BC is followed by AD 1 */
const run = (y: number) => (y < 0 ? y + 1 : y);
const next = (y: number) => (y === -1 ? 1 : y + 1);

function game(scenario: string, seed: number, ageNow: number): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario });
  s.people[s.playerId].birthYear = s.year - ageNow;
  delete s.sflags.ward;
  s.player.inRome = true;
  s.player.money = 500_000;
  s.player.quietUntil = undefined;
  s.pending = [];
  s.log = [];
  return s;
}

/** Run a monthly hook for `years` years at a fixed age, clearing the queue before each month; scenes are read as
 *  they are queued. `stake` is asked before each month's hook: a scene in a month it held is allowed to come early. */
function live(s: GameState, years: number, hook: (s: GameState) => void, id: string, stake?: (s: GameState) => boolean) {
  const pc = s.people[s.playerId];
  const age0 = s.year - pc.birthYear;
  const scenes: Scene[] = [], lines: Line[] = [], staked = new Set<number>();
  for (let y = 0; y < years; y++) {
    pc.birthYear = s.year - age0;
    for (let m = 0; m < 12; m++) {
      s.month = m; s.pending = [];
      const st = stake?.(s) ?? false;
      hook(s);
      for (const p of s.pending) {
        if (p.eventId !== id) continue;
        scenes.push({ year: s.year, text: EVENTS[id].text(s, p.ctx), ctx: p.ctx });
        if (st) staked.add(s.year);
      }
      for (const l of s.log) lines.push({ year: l.year, month: l.month, text: l.text });
      s.log = [];
    }
    s.year = next(s.year);
  }
  return { scenes, lines, staked };
}

interface Spec { name: string; scenario: string; age: number; id: string; hook: (s: GameState) => void; line: RegExp; gap: number; exact?: boolean; setup?: (s: GameState) => void; stake?: (s: GameState) => boolean; lineYear?: (l: Line) => number; skipLast?: boolean }
const farms = (s: GameState) => { s.player.properties = [{ id: 'f1', type: 'farm', name: 'Farm', condition: 80, boughtYear: s.year } as Property, { id: 'f2', type: 'latifundium', name: 'Estate', condition: 80, boughtYear: s.year } as Property]; };
const SPECS: Spec[] = [
  { name: 'Saturnalia (Republic)', scenario: 'social', age: 40, id: 'fest_saturnalia', hook: religionMonthly, line: /^The Saturnalia:/, gap: RITE_GAP.saturnalia },
  { name: 'Saturnalia (Principate)', scenario: 'trajan', age: 40, id: 'fest_saturnalia', hook: religionMonthly, line: /^The Saturnalia:/, gap: RITE_GAP.saturnalia },
  { name: 'Saturnalia (the Church\'s age)', scenario: 'constantine', age: 40, id: 'fest_saturnalia', hook: religionMonthly, line: /^The Saturnalia:/, gap: RITE_GAP.saturnalia, setup: (s) => setStatus(s, 3) },
  { name: 'Parentalia', scenario: 'gracchi', age: 45, id: 'fest_parentalia', hook: religionMonthly, line: /^The Parentalia:/, gap: RITE_GAP.parentalia, stake: (s) => s.month === 0 && Object.values(s.people).some((p) => !p.alive && (p.deathYear ?? -1e6) >= s.year - 1) },
  { name: 'Lupercalia', scenario: 'gracchi', age: 22, id: 'fest_lupercalia', hook: religionMonthly, line: /^The Lupercalia:/, gap: RITE_GAP.lupercalia },
  { name: 'Megalesia', scenario: 'social', age: 40, id: 'fest_megalesia', hook: religionMonthly, line: /^The Megalesia:/, gap: RITE_GAP.megalesia },
  { name: 'vows for the emperor', scenario: 'trajan', age: 40, id: 'imperial_vows', hook: religionMonthly, line: /vows for the safety of/, gap: RITE_GAP.vows,
    lineYear: (l) => (l.month === 0 ? (l.year === 1 ? -1 : l.year - 1) : l.year), skipLast: true },
  { name: 'Compitalia', scenario: 'social', age: 40, id: 'compitalia', hook: compitaliaMonthly, line: /^The Compitalia:/, gap: COMPITALIA_GAP, stake: (s) => s.month === 0 && compitaliaAtStake(s) },
  { name: 'October Horse', scenario: 'social', age: 40, id: 'october_horse', hook: octoberHorseMonthly, line: /^The October Horse:/, gap: HORSE_GAP, exact: true },
  { name: 'Robigalia', scenario: 'social', age: 40, id: 'robigalia', hook: robigaliaMonthly, line: /^(The Robigalia|April):/, gap: RUST_GAP, setup: farms },
];

describe('the yearly rites come as scenes only now and then, and never open the same way twice running', () => {
  for (const sp of SPECS) {
    it(`${sp.name}: 30 years`, () => {
      for (const seed of [11, 12, 13]) {
        const s = game(sp.scenario, seed, sp.age);
        sp.setup?.(s);
        const first = s.year;
        const { scenes, lines, staked } = live(s, 30, sp.hook, sp.id, sp.stake);
        const tag = `${sp.name}, seed ${seed}`;
        expect(scenes.length, tag).toBeGreaterThanOrEqual(3);
        // (a) no scene reads the same as the one before it
        for (let i = 1; i < scenes.length; i++) expect(scenes[i].text, `${tag}: ${scenes[i].year}`).not.toBe(scenes[i - 1].text);
        // (b) after the first, a scene only every `gap` years (a year more at most) unless something was at stake
        if (!sp.exact && sp.id !== 'robigalia') expect(scenes[0].year, tag).toBe(first);
        for (let i = 1; i < scenes.length; i++) {
          const gap = run(scenes[i].year) - run(scenes[i - 1].year);
          if (!staked.has(scenes[i].year)) expect(gap, `${tag}: ${scenes[i - 1].year} to ${scenes[i].year}`).toBeGreaterThanOrEqual(sp.gap);
          if (sp.exact) expect(gap, tag).toBe(sp.gap);
          else if (sp.id !== 'robigalia' && !staked.has(scenes[i].year)) expect(gap, tag).toBeLessThanOrEqual(sp.gap + RITE_SURE);
        }
        // (c) the other years, one line in the log once in three years (R545e: it was every year, and stood beside the
        // deaths in the house), dated to the rite's own month; none in a scene year
        const sceneYears = new Set(scenes.map((x) => x.year));
        const lineYears = lines.filter((l) => sp.line.test(l.text)).map((l) => (sp.lineYear ? sp.lineYear(l) : l.year));
        let y = first, told = -9999;
        for (let k = 0; k < 30; k++, y = next(y)) {
          if (sp.skipLast && k === 29) continue;
          const n = lineYears.filter((x) => x === y).length;
          if (sceneYears.has(y)) expect(n, `${tag}: a line in the scene year ${y}`).toBe(0);
          else expect(n, `${tag}: a line in ${y}, last heard of in ${told}`).toBe(run(y) - run(told) >= 3 ? 1 : 0);
          if (n) told = y;
        }
      }
    });
  }

  it('the log lines are dated to the month of the rite, not the month before it', () => {
    const s = game('trajan', 21, 40);
    const { lines } = live(s, 12, religionMonthly, 'none');
    const monthOf = (re: RegExp) => [...new Set(lines.filter((l) => re.test(l.text)).map((l) => l.month))];
    expect(monthOf(/^The Saturnalia:/)).toEqual([11]);
    expect(monthOf(/^The Parentalia:/)).toEqual([1]);
    expect(monthOf(/^The Megalesia:/)).toEqual([3]);
    expect(monthOf(/vows for the safety of/)).toEqual([0]);
  });
});

describe('something at stake brings the scene back early', () => {
  it('a death in the house makes the days of the dead a scene, naming the dead', () => {
    const s = game('gracchi', 31, 45);
    const pc = s.people[s.playerId];
    s.month = 0; religionMonthly(s);
    expect(s.pending.some((e) => e.eventId === 'fest_parentalia')).toBe(true); // the first
    s.pending = []; s.year++; pc.birthYear++; religionMonthly(s);
    expect(s.pending.some((e) => e.eventId === 'fest_parentalia')).toBe(false); // a year later: a line
    const kin = Object.values(s.people).find((p) => p.alive && p.id !== pc.id && p.familyId === s.playerFamilyId && s.year - p.birthYear >= 5)!;
    expect(kin).toBeTruthy();
    kin.alive = false; kin.deathYear = s.year;
    s.pending = []; s.year++; pc.birthYear++; religionMonthly(s);
    const ev = s.pending.find((e) => e.eventId === 'fest_parentalia');
    expect(ev?.ctx.dead).toBe(kin.id);
    expect(EVENTS.fest_parentalia.text(s, ev!.ctx)).toContain(shortName(kin));
    s.pending = []; s.year++; pc.birthYear++; religionMonthly(s);
    expect(s.pending.some((e) => e.eventId === 'fest_parentalia')).toBe(false); // mourned once
  });

  it('the magistrate who gives the Great Mother\'s games sees them: an aedile in the Republic, a praetor after 22 BC', () => {
    for (const [scenario, office] of [['social', 'aedile'], ['trajan', 'praetor']] as const) {
      const s = game(scenario, 41, 40);
      s.month = 2; religionMonthly(s);
      expect(s.pending.some((e) => e.eventId === 'fest_megalesia')).toBe(true);
      s.pending = []; s.year++; s.people[s.playerId].birthYear++;
      s.people[s.playerId].currentOffice = office;
      expect(gamesGiver(s)).toBe(true);
      religionMonthly(s);
      const ev = s.pending.find((e) => e.eventId === 'fest_megalesia');
      expect(ev, scenario).toBeTruthy();
      expect(EVENTS.fest_megalesia.text(s, ev!.ctx)).toContain('Megalesian games are yours');
    }
  });

  it('vows: a new reign\'s first, and the consul-elect who pronounces them; the emperor is named', () => {
    const s = game('trajan', 51, 40);
    const pc = s.people[s.playerId];
    const year = () => { s.pending = []; s.year++; pc.birthYear++; };
    s.month = 11; religionMonthly(s);
    let ev = s.pending.find((e) => e.eventId === 'imperial_vows');
    expect(ev).toBeTruthy();
    const old = s.people[s.princepsId!];
    expect(EVENTS.imperial_vows.text(s, ev!.ctx)).toContain(shortName(old));
    year(); religionMonthly(s);
    expect(s.pending.some((e) => e.eventId === 'imperial_vows')).toBe(false);
    const heir = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== pc.id && p.id !== old.id && s.year - p.birthYear > 25)!;
    s.princepsId = heir.id;
    year(); religionMonthly(s);
    ev = s.pending.find((e) => e.eventId === 'imperial_vows');
    expect(ev).toBeTruthy();
    const text = EVENTS.imperial_vows.text(s, ev!.ctx);
    expect(text).toContain('first vows of a new reign');
    expect(text).toContain(shortName(old));
    expect(text).toContain(shortName(heir));
    year(); religionMonthly(s);
    expect(s.pending.some((e) => e.eventId === 'imperial_vows')).toBe(false);
    s.electedNext = { ...s.electedNext, consul: [pc.id, old.id] };
    year(); religionMonthly(s);
    ev = s.pending.find((e) => e.eventId === 'imperial_vows');
    expect(ev).toBeTruthy();
    expect(EVENTS.imperial_vows.text(s, ev!.ctx)).toContain('the vows are yours to pronounce');
  });

  it('before 27 BC a ruler of Rome is prayed for as the First Citizen, not an emperor', () => {
    const s = game('catiline', 61, 40);
    s.era = 'principate';
    const ruler = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId && s.year - p.birthYear > 35)!;
    s.princepsId = ruler.id;
    s.month = 11; religionMonthly(s);
    const ev = s.pending.find((e) => e.eventId === 'imperial_vows');
    expect(ev).toBeTruthy();
    expect(EVENTS.imperial_vows.title(s, ev!.ctx)).toBe('Vows for the Safety of the First Citizen');
    expect(EVENTS.imperial_vows.text(s, ev!.ctx)).not.toMatch(/\bemperors?\b|\bEmpire\b|palace/i);
    s.year = 98;
    expect(EVENTS.imperial_vows.title(s, ev!.ctx)).toBe('Vows for the Emperor\'s Safety');
  });

  it('the Compitalia: the ban years have their own scene, and Augustus\' Lares stand only from 7 BC', () => {
    const s = game('catiline', 71, 40);
    s.year = -64; s.people[s.playerId].birthYear = -104;
    expect(clubsBanned(s)).toBe(true);
    expect(compitaliaAtStake(s)).toBe(true);
    s.month = 0; compitaliaMonthly(s);
    const ev = s.pending.find((e) => e.eventId === 'compitalia')!;
    const t = EVENTS.compitalia.text(s, ev.ctx);
    expect(t).not.toMatch(/Augustus/);
    expect(t).not.toMatch(/officers have come/);
    s.year = -57; s.people[s.playerId].birthYear = -97;
    expect(clubsBanned(s)).toBe(false);
    s.year = -40; expect(clubsBanned(s)).toBe(true); // dissolved again about 46 BC
    s.year = -7; expect(clubsBanned(s)).toBe(false);
    // no scene before 7 BC names the Lares of Augustus
    for (let seed = 1; seed <= 4; seed++) {
      const g = game('catiline', 80 + seed, 40);
      const { scenes, lines } = live(g, 40, compitaliaMonthly, 'compitalia');
      for (const x of scenes) if (x.year < -7) expect(x.text, String(x.year)).not.toMatch(/Augustus/);
      for (const l of lines) if (l.year < -7) expect(l.text, String(l.year)).not.toMatch(/Augustus/);
    }
  });
});

describe('the omens before battle', () => {
  const command = (s: GameState): Command => ({ province: 'gallia_cisalpina', legions: 2, loyalty: 60, untilYear: s.year + 2, war: 'w1', extorted: 0 });
  const action = (id: string) => ACTIONS.find((a) => a.id === id)!;
  /** take the auspices again and again with a pious general, keeping the bad omens' scenes */
  function omens(s: GameState, id: string, n: number): { text: string; ctx: Ctx }[] {
    const out: { text: string; ctx: Ctx }[] = [];
    for (let i = 0; i < n; i++) {
      rel(s).auspices = undefined; s.pending = [];
      action(id).run(s);
      const ev = s.pending.find((e) => e.eventId === 'chickens');
      if (ev) out.push({ text: EVENTS.chickens.text(s, ev.ctx), ctx: ev.ctx });
    }
    return out;
  }

  it('the chickens, then the haruspex\'s liver, then for a Christian the sign on the shields; never the same scene twice running', () => {
    const cases: [string, number, boolean, string, string][] = [
      ['social', -91, false, 'chickens', 'The Sacred Chickens Will Not Eat'],
      ['trajan', 150, false, 'fading', 'The Sacred Chickens Will Not Eat'],
      ['decius', 250, false, 'liver', 'The Liver Is Wrong'],
      ['constantine', 320, true, 'sign', 'The Men Will Not Paint the Sign'],
    ];
    for (const [scenario, year, christian, kind, title] of cases) {
      const s = game(scenario, 91, 40);
      s.year = year; s.people[s.playerId].birthYear = year - 40;
      rel(s).cults = christian ? ['christ'] : [];
      s.player.command = command(s);
      expect(omenOf(s)).toBe(kind);
      expect(!!action('take_auspices').visible!(s)).toBe(!christian);
      expect(!!action('paint_sign').visible!(s)).toBe(christian);
      const seen = omens(s, christian ? 'paint_sign' : 'take_auspices', 40);
      expect(seen.length, kind).toBeGreaterThanOrEqual(3);
      for (let i = 1; i < seen.length; i++) expect(seen[i].text, kind).not.toBe(seen[i - 1].text);
      for (const x of seen) {
        expect(x.ctx.kind).toBe(kind);
        expect(EVENTS.chickens.title(s, x.ctx)).toBe(title);
      }
      const c = seen[0].ctx;
      expect(!!EVENTS.chickens.options[2].hidden?.(s, c)).toBe(kind === 'sign');
      if (kind === 'liver') expect(EVENTS.chickens.options[0].labelFn!(s, c)).toMatch(/Sacrifice again/);
    }
  });

  it('a general who lied about the liver is found out when he loses', () => {
    const s = game('decius', 92, 40);
    s.player.command = command(s);
    let ctx: Ctx | undefined;
    for (let i = 0; i < 40 && !ctx; i++) { rel(s).auspices = undefined; s.pending = []; action('take_auspices').run(s); ctx = s.pending.find((e) => e.eventId === 'chickens')?.ctx; }
    expect(ctx?.kind).toBe('liver');
    EVENTS.chickens.options[2].effect(s, ctx!);
    const before = s.people[s.playerId].dignitas;
    expect(religionBattleLost(s)).toMatch(/haruspex/);
    expect(s.people[s.playerId].dignitas).toBe(before - 25);
  });

  it('no sign on the shields before the Milvian Bridge', () => {
    const s = game('constantine', 93, 40);
    s.year = 312; s.month = 5;
    rel(s).cults = ['christ'];
    s.player.command = command(s);
    expect(!!action('paint_sign').visible!(s)).toBe(false);
    s.month = 10;
    expect(!!action('paint_sign').visible!(s)).toBe(true);
  });
});
