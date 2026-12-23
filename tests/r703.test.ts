import { beforeAll, describe, expect, it } from 'vitest';
import '../src/engine/game';
import { cleanPending, EVENTS, resolveEvent } from '../src/engine/events';
import { lisBegin, lisLegacy, lisLine, lisMonthly, lisOdds, lisPrice, lisYields, LIS_KEYS, OF_CLASS } from '../src/engine/lis';
import { keepLis, lisOf, lisRuns, type LisState } from '../src/engine/lisState';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import type { GameState } from '../src/engine/types';
import { age, fullName, player } from '../src/engine/util';
import { placeFor } from '../src/ui/places';

// R703: the one long matter of a life's first two years, with the enemy as a person.
type Birth = 'nobilis' | 'patrician' | 'novus' | 'heir' | 'plebs' | 'libertus' | 'miles' | 'socius' | 'provincial';
const born = (background: Birth, seed: number, scenario = 'gracchi'): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed, scenario } as never);
const open = (s: GameState): number[] => { const pe = s.pending[0], o = EVENTS[pe.eventId].options; return o.map((_x, i) => i).filter((i) => !o[i].hidden?.(s, pe.ctx) && !o[i].blocked?.(s, pe.ctx)); };
const copy = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
const hint = (s: GameState, i: number): string => EVENTS[s.pending[0].eventId].options[i].hint?.(s, s.pending[0].ctx) ?? '';
/** The state in which one scene of the matter lies open. */
function at(bg: Birth, step: number, o: Partial<LisState> = {}, seed = 3): GameState {
  const s = born(bg, seed);
  lisBegin(s);
  const l = { ...lisOf(s)!, step, ...o };
  keepLis(s, l); s.pending = [{ eventId: l.end ? `lis_${l.end}` : `lis_${l.key}_${step + 1}`, ctx: { pid: l.foe } }];
  return s;
}
interface Life { s: GameState; bg: Birth; scenes: { month: number; id: string; beside: string[] }[]; end?: string; endAt?: number; key: string }
function live(bg: Birth, seed: number, scenario: string, months = 28): Life {
  const s = born(bg, seed, scenario), life: Life = { s, bg, scenes: [], key: '' };
  for (let m = 0; m < months && !s.gameOver; m++) {
    cleanPending(s);
    const all = s.pending.map((e) => e.eventId), mine = all.find((id) => id.startsWith('lis_'));
    if (mine) life.scenes.push({ month: m, id: mine, beside: all.filter((id) => id !== mine) });
    for (let g = 0; s.pending.length && g < 20; g++) { const of = open(s); resolveEvent(s, of.length ? of[(seed + m) % of.length] : 0); }
    const l = lisOf(s); if (l) life.key = l.key;
    if (l?.end && !life.end) { life.end = l.end; life.endAt = m; }
    endMonth(s);
  }
  return life;
}

const PLAYED: [Birth, string][] = [['nobilis', 'gracchi'], ['patrician', 'social'], ['novus', 'trajan'], ['heir', 'catiline'], ['plebs', 'hannibal'], ['libertus', 'constantine']];
describe('a first life of each class', () => {
  let lives: Life[] = [];
  beforeAll(() => { lives = PLAYED.flatMap(([bg, sc]) => [1, 2, 4].map((seed) => live(bg, seed, sc))); }, 240_000);

  it('meets the enemy in the first three months, and comes to an end within two years', () => {
    for (const l of lives) {
      if (l.s.gameOver) continue;
      expect(l.scenes[0]?.month, `${l.bg} ${l.key}`).toBeLessThanOrEqual(4);
      expect(l.scenes[0].id).toMatch(/_1$/);
      expect(l.end, `${l.bg} ${l.key}`).toBeTruthy();
      expect(l.endAt!).toBeLessThanOrEqual(25);
    }
    expect(lives.filter((l) => (l.scenes[0]?.month ?? 9) <= 2).length).toBeGreaterThan(lives.length / 2);
    expect(new Set(lives.map((l) => l.end)).size).toBeGreaterThanOrEqual(2);
  });
  it('is one scene a month, and never on a great day of the age', () => {
    for (const l of lives) {
      expect(new Set(l.scenes.map((x) => x.month)).size).toBe(l.scenes.length);
      for (const x of l.scenes) { expect(x.beside.length, x.id).toBeLessThanOrEqual(1); for (const b of x.beside) expect(EVENTS[b]?.arc, `${x.id} beside ${b}`).toBeUndefined(); }
    }
  });
  it('keeps the matters of its class', () => {
    const of = { nobilis: 'noble', patrician: 'noble', novus: 'novus', heir: 'heir', plebs: 'poor', libertus: 'lib' } as const;
    for (const l of lives) expect(OF_CLASS[of[l.bg as keyof typeof of]]).toContain(l.key);
  });
});

describe('who he is', () => {
  it('is a real man or woman of the inherited house, grown and in Rome; another player, another matter', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) for (const bg of ['nobilis', 'plebs', 'libertus'] as const) {
      const s = born(bg, seed), dice = s.rng;
      lisBegin(s);
      const l = lisOf(s)!, p = s.people[l.foe];
      expect(s.rng).toEqual(dice);
      expect(p.alive).toBe(true); expect(age(s, p)).toBeGreaterThanOrEqual(30); expect(p.opinion).toBeLessThanOrEqual(-30);
      expect(p.familyId).not.toBe(s.playerFamilyId);
      if (s.sflags.inheritedFoe) expect(p.familyId).toBe(s.sflags.inheritedFoe);
      seen.add(l.key);
      if (s.sflags.libPatron) expect(l.foe).not.toBe(s.sflags.libPatron);
    }
    expect([...seen].sort()).toEqual([...LIS_KEYS].sort());
  });
  it('is not given twice to a player who has had it, while there is another', () => {
    const s = born('plebs', 1); s.heard = { lis: 1 << LIS_KEYS.indexOf('servus') };
    lisBegin(s);
    expect(lisOf(s)!.key).toBe('nomen');
    expect(s.heard.lis! & (1 << LIS_KEYS.indexOf('nomen'))).toBeTruthy();
  });
  it('leaves the soldier, the ally and the man of the provinces to their own stories', () => {
    for (const bg of ['miles', 'socius', 'provincial'] as const) { const s = born(bg, 2, bg === 'socius' ? 'social' : 'trajan'); lisBegin(s); expect(lisOf(s), bg).toBeUndefined(); }
  });
});

describe('the last day', () => {
  /** The same day until it falls the way that is asked for. */
  function until(s0: GameState, opt: number, end: string): GameState {
    for (let k = 1; k < 200; k++) { const s = copy(s0); s.rng = (typeof s.rng === 'number' ? k * 7919 : s.rng) as never; resolveEvent(s, opt); if (lisOf(s)!.end === end) return s; }
    throw new Error(`never ${end}`);
  }
  for (const [bg, key] of [['nobilis', 'test'], ['nobilis', 'limes'], ['novus', 'nomen'], ['heir', 'fama'], ['plebs', 'servus'], ['libertus', 'nomen']] as const) it(`can be won, lost or settled: ${key} (${bg})`, () => {
    const s0 = at(bg, 6, { key }); s0.player.clients = Math.max(s0.player.clients, 10); s0.player.influence = 30; player(s0).dignitas = 30; s0.player.money = Math.max(s0.player.money, 600);
    const foe = lisOf(s0)!.foe, fam = s0.people[foe].familyId, worth = (s: GameState): number => s.player.money + 10_000 * s.player.properties.length;
    const won = until(s0, 0, 'vici'), lost = until(s0, 0, 'victus'), peace = until(s0, 2, 'pax');
    // losing is dear, and he is the greater for it
    expect(lost.player.money).toBeLessThan(s0.player.money);
    expect(worth(lost)).toBeLessThan(worth(s0) * 0.95);
    expect(lost.people[foe].dignitas).toBeGreaterThan(s0.people[foe].dignitas);
    expect(lost.player.stress).toBeGreaterThan(s0.player.stress);
    if (key === 'test' || key === 'limes') { expect(lost.player.properties.some((p) => p.type === 'farm')).toBe(false); expect(hint(s0, 0)).toMatch(/you lose the farm/); }
    // winning ruins him
    expect(won.player.money).toBeGreaterThan(s0.player.money);
    expect(won.families[fam].wealth).toBeLessThan(s0.families[fam].wealth);
    expect(won.people[foe].dignitas).toBeLessThan(Math.max(1, s0.people[foe].dignitas));
    // peace ends the old enmity
    expect(peace.families[fam].relation).toBeGreaterThan(0);
    expect(peace.sflags.nemesis).not.toBe(fam);
    for (const s of [won, lost, peace]) { expect(s.player.houseHistory.length).toBe(s0.player.houseHistory.length + 1); expect(lisLegacy(s)).toBeTruthy(); expect(lisLine(s)).toBeUndefined(); }
    expect(new Set([won, lost, peace].map((s) => lisLegacy(s))).size).toBe(3);
  });
  it('is moved by what was answered before, as the hints had said', () => {
    for (const key of LIS_KEYS) for (let step = 0; step < 6; step++) {
      const s0 = at(key === 'servus' ? 'plebs' : 'nobilis', step, { key });
      s0.flags.lisC = 4; s0.flags.lisP = 4;
      for (const i of open(s0)) {
        const h = hint(s0, i); if (/%:/.test(h)) continue;
        const s = copy(s0), c0 = [lisOdds.speak(s), lisOdds.hand(s)]; resolveEvent(s, i);
        if (lisOf(s)!.end) continue;
        const said = (re: RegExp): number => { const m = h.match(re); return m ? Number(m[2]) * (m[1] === '−' ? -1 : 1) : 0; };
        expect(Math.round((lisOdds.speak(s) - c0[0]) * 100), `${key} ${step} ${i} ${h}`).toBe(said(/your case ([+−])(\d+)%/));
        expect(Math.round((lisOdds.hand(s) - c0[1]) * 100), `${key} ${step} ${i} ${h}`).toBe(Math.max(said(/chance of peace ([+−])(\d+)%/), Math.round((0.05 - c0[1]) * 100)));
        expect(lisOf(s)!.step).toBe(step + 1);
      }
    }
  });
  it('can be bought off before it, at the price that is named', () => {
    const s = at('nobilis', 5, { key: 'fama' }), price = lisPrice(s), before = s.player.money;
    expect(hint(s, 0)).toContain(price.toLocaleString('en-US'));
    resolveEvent(s, 0);
    expect(before - s.player.money).toBe(price); expect(lisOf(s)!.end).toBe('pax');
  });
  it('is held before the judges of its age', () => {
    const told = (year: number, bg: Birth, key: LisState['key']): string => { const s = at(bg, 6, { key }); s.year = year; return EVENTS[s.pending[0].eventId].text(s, s.pending[0].ctx); };
    expect(told(-130, 'nobilis', 'limes')).toMatch(/The praetor has given you a judge/);
    expect(told(-130, 'plebs', 'servus')).toMatch(/ten men/);
    expect(told(20, 'nobilis', 'limes')).toMatch(/Caesar's list/);
    expect(told(200, 'nobilis', 'limes')).toMatch(/city prefect/);
    expect(told(330, 'nobilis', 'limes')).toMatch(/bishop/);
    expect(told(330, 'plebs', 'servus')).not.toMatch(/bishop/);
    const s = born('nobilis', 1, 'constantine');
    expect(placeFor(s, { id: 'lis_limes_7', title: 'Do Trees Walk?', text: 'The bishop sits at a table.' } as never)).toBe('church');
  });
});

describe('what stays of it', () => {
  it('has a line in the overview while it runs, and no longer', () => {
    const s = at('nobilis', 3); s.pending = [];
    const l = lisLine(s)!;
    expect(l.pid).toBe(lisOf(s)!.foe); expect(l.text.length).toBeLessThan(220); expect(l.tip).toMatch(/\d+% chance before/);
    keepLis(s, { ...lisOf(s)!, end: 'vici', step: 7 }); expect(lisLine(s)).toBeUndefined();
  });
  it('the first weeks after are remembered', () => {
    for (const end of ['vici', 'victus', 'pax'] as const) { const s = at('nobilis', 7, { end }); expect(EVENTS[`lis_${end}`].valid!(s, {})).toBe(true); resolveEvent(s, 0); expect(lisOf(s)!.step).toBe(8); expect(lisOf(s)!.mark).toBeTruthy(); }
  });
  it('comes up again at his first canvass, and moves votes', () => {
    const s = at('nobilis', 8, { end: 'victus', mark: 'nod' }); s.pending = []; s.stats.monthsPlayed = 60; s.player.inRome = true;
    s.player.candidacy = { office: 'quaestor', year: s.year, effort: 0, spent: 0, endorsements: [] } as never;
    lisMonthly(s);
    expect(s.pending.map((e) => e.eventId)).toEqual(['lis_comitia']);
    resolveEvent(s, 2); expect(s.flags.lisVotes).toBeLessThan(0); expect(s.flags.lisVotesYear).toBe(s.year);
    s.stats.monthsPlayed += 12; lisMonthly(s); expect(s.pending.map((e) => e.eventId)).toEqual([]);
  });
  it('after a peace a grown woman of that house may be offered, never a girl, and never to a boy', () => {
    const s = at('nobilis', 8, { end: 'pax', mark: 'friend' }); s.pending = []; s.stats.monthsPlayed = 80; s.flags.lisEndAt = 18;
    const pc = player(s); pc.spouseId = undefined; pc.betrothedTo = undefined; const y = pc.birthYear;
    pc.birthYear = s.year - 17; lisMonthly(s); expect(s.pending).toEqual([]);
    pc.birthYear = y - 8; lisMonthly(s);
    expect(s.pending[0]?.eventId).toBe('lis_adfinis');
    expect(EVENTS.lis_adfinis.text(s, s.pending[0].ctx).length).toBeGreaterThan(50);
    resolveEvent(s, 0);
    const w = s.people[pc.spouseId ?? '']; expect(w).toBeTruthy(); expect(age(s, w)).toBeGreaterThanOrEqual(20); expect(w.familyId).toBeTruthy();
  });
  it('his death in the middle of it is an end too, and an absence for the state settles it without terms', () => {
    const s = at('nobilis', 3); s.pending = []; s.people[lisOf(s)!.foe].alive = false; s.stats.monthsPlayed = 12; keepLis(s, { ...lisOf(s)!, due: 12 });
    lisMonthly(s); expect(s.pending[0].eventId).toBe('lis_mors'); resolveEvent(s, 0); expect(lisRuns(s)).toBe(false);
    const a = at('nobilis', 3); a.pending = []; a.player.inRome = false; player(a).currentOffice = 'quaestor'; a.stats.monthsPlayed = 40; const rel = a.families[a.sflags.inheritedFoe].relation;
    lisMonthly(a); expect(lisRuns(a)).toBe(false); expect(a.pending).toEqual([]); expect(a.families[a.sflags.inheritedFoe].relation).toBe(rel);
  });
  it('a man who stays away on his own affairs is warned, and then loses', () => {
    const s = at('nobilis', 3); s.pending = []; s.player.inRome = false; const due = lisOf(s)!.due;
    s.stats.monthsPlayed = due + 4; lisMonthly(s); expect(s.log.at(-1)!.text).toMatch(/within 5 months, judgment will be given against you/);
    const money = s.player.money, land = s.player.properties.length;
    s.stats.monthsPlayed = due + 9; lisMonthly(s);
    expect(lisOf(s)!.end).toBe('victus'); expect(s.log.at(-1)!.text).toMatch(/you were not in Rome/); expect(s.log.at(-1)!.text).not.toMatch(/undefined|NaN|\.\./);
    expect(s.player.money < money || s.player.properties.length < land).toBe(true);
  });
  it('gives way to a dated day that has come into the same month', () => {
    const s = at('nobilis', 3), dated = Object.values(EVENTS).find((e) => e.arc && !e.id.startsWith('lis_'))!;
    s.pending.push({ eventId: dated.id, ctx: {} }); lisYields(s);
    expect(s.pending.map((e) => e.eventId)).toEqual([dated.id]);
  });
  it('is told on the evening of the first day', () => {
    const s = at('nobilis', 0); s.pending = [{ eventId: 'inim_mater', ctx: {} }];
    const p = s.people[lisOf(s)!.foe], t = EVENTS.inim_mater.text(s, {});
    expect(t).toContain('who has been asking about you'); expect(t.includes(fullName(p)) || t.includes(p.nomen)).toBe(true);
  });
});
