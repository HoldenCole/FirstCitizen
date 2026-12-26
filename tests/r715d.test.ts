import { describe, expect, it } from 'vitest';
import { createNewGame, endMonth, migrate } from '../src/engine/game';
import { ACTIONS } from '../src/engine/actions';
import { exileNpc } from '../src/engine/courts';
import { DECISIONS } from '../src/engine/decisions';
import { applyWill } from '../src/engine/decisionState';
import { hintLine } from '../src/engine/effects';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { petitionOdds } from '../src/engine/faith';
import { christianStatus, setStatus } from '../src/engine/faithState';
import { killPerson, playerDies } from '../src/engine/family';
import { makePeace } from '../src/engine/houses';
import { lisLegacy } from '../src/engine/lis';
import { keepLis } from '../src/engine/lisState';
import { makePerson, nameTheNameless } from '../src/engine/newgame';
import { takeThrone } from '../src/engine/purple';
import type { GameState, Person, Servant } from '../src/engine/types';
import { addYears, player } from '../src/engine/util';
import { bedside } from '../src/engine/valetudoState';
import { dated } from '../src/data/datedThings';

const game = (scenario = 'trajan', seed = 5): GameState => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario }); s.pending = []; return s; };
function son(s: GameState, a = 20): Person {
  const pc = player(s);
  pc.birthYear = Math.min(pc.birthYear, s.year - a - 25);
  for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId && p.gender === 'm' && p.id !== pc.id) p.alive = false;
  const k = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - a, nomen: 'Vibius', cognomen: pc.cognomen, fatherId: pc.id });
  pc.childrenIds.push(k.id);
  return k;
}
/** plays on, taking the first open answer, and never dies */
function on(s: GameState, months: number): void {
  for (let m = 0; m < months && !s.gameOver; m++) {
    for (let g = 0; g < 40 && s.pending.length; g++) {
      const pe = s.pending[0], ev = EVENTS[pe.eventId];
      const i = ev.options.findIndex((o) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx));
      resolveEvent(s, Math.max(0, i));
    }
    player(s).health = 95;
    endMonth(s);
  }
}

describe('an heir who is in exile when the head of the house dies (R715d)', () => {
  it('serves his own term and comes home; he was at neither the bed nor the funeral', () => {
    const s = game(), k = son(s);
    exileNpc(s, k, 3);
    const term = k.exiledUntil!;
    expect(bedside(s, k, 'son').join()).not.toContain(k.praenomen);
    playerDies(s, 'of a fever');
    expect(s.playerId).toBe(k.id);
    expect(s.flags.exileUntil).toBe(term);
    const at = s.pending.findIndex((e) => e.eventId === 'succession'), pe = s.pending[at];
    expect(EVENTS.succession.text(s, pe.ctx)).toContain('still in exile');
    expect(EVENTS.succession.options[1].hidden!(s, pe.ctx)).toBe(true);
    on(s, 50);
    expect(player(s).id).toBe(k.id);
    expect(player(s).exiled).toBeFalsy();
  });
  it('is healed in a save where he was already stuck', () => {
    const s = game(), k = son(s);
    exileNpc(s, k, 3); playerDies(s, 'of a fever');
    k.exiledUntil = s.flags.exileUntil; delete s.flags.exileUntil; s.year += 30; k.birthYear += 25; // as the old game left him
    const t = migrate(JSON.parse(JSON.stringify(s)));
    t.pending = [];
    expect(t.flags.exileUntil).toBeDefined();
    on(t, 14);
    expect(player(t).exiled).toBeFalsy();
  });
});

describe('sums after 371 are all told in gold (R715d)', () => {
  const raw = /(?<![\d,.½])\d{1,3},\d{3}(?!\u2060| ?(?:solidi|nummi))/;
  it('in a hint, wherever the sum stands', () => {
    for (const h of ['+1,000,000 now; −50,000 every January', 'Money −40,000 now, or nothing', 'Costs 3,000; popularity +3']) {
      const t = dated(hintLine(h), 400);
      expect(t).not.toMatch(raw); expect(t).toContain('solidi');
    }
    expect(hintLine('Treasury −300,000; stability +1')).toBe('Treasury −300,000; stability +1');
    expect(hintLine('Popularity +12, clients +40')).toBe('Popularity +12, clients +40');
  });
  it('in the race, and in the month that finds him in debt', () => {
    const s = game('constantine');
    s.year = 400;
    const c = { p: 250, stake: 2000, gain: 8000 };
    for (const o of EVENTS.race_laps.options) for (const t of [o.labelFn?.(s, c) ?? '', o.hint?.(s, c) ?? '']) expect(dated(hintLine(t), 400)).not.toMatch(raw);
    const lines: string[] = []; // it is said once a quarter
    for (let m = 0; m < 3; m++) { s.pending = []; s.player.money = -4_000; lines.push(...endMonth(s).lines.filter((l) => /in debt|into debt/.test(l))); }
    expect(lines.length).toBe(1);
    expect(dated(lines[0], 400)).not.toMatch(/\d(?! ?(?:solid|nummi|%|½|[\d,.]))/);
  });
});

describe('a Christian emperor (R715d)', () => {
  const late = (): GameState => { const s = game('constantine'); s.year = 424; setStatus(s, 4); s.people[s.princepsId!].hist = 'johannes'; player(s).senator = true; return s; };
  it('is not asked to outlaw the Church', () => {
    const s = late(), a = ACTIONS.find((x) => x.id === 'petition_religion')!;
    expect(petitionOdds(s, 'persecute')).toBe(0);
    expect(a.arg!.options(s).find((o) => o.value === 'persecute')!.disabled).toMatch(/Christian himself/);
    s.people[s.princepsId!].hist = 'julian';
    expect(petitionOdds(s, 'persecute')).toBeGreaterThan(0);
  });
  it('gives back what an old save had taken', () => {
    const s = late();
    s.flags.hbThessalonica = 1; setStatus(s, 1);
    endMonth(s);
    expect(christianStatus(s)).toBe(4);
  });
});

it('a man who went to law past thirty is no boy on his last page', () => {
  const s = game('tiberius'), foe = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  for (const end of ['vici', 'victus', 'pax'] as const) {
    keepLis(s, { key: 'fama', foe: foe.id, step: 9, due: 0, did: [], end, mark: 'x', town: 'Capua' });
    s.flags.lisEndAt = s.stats.monthsPlayed; // the engine marks it in months played (R831)
    player(s).birthYear = addYears(s.year, -31); player(s).birthMonth = s.month;
    expect(lisLegacy(s)).toContain('thirty-one');
    expect(lisLegacy(s)).not.toMatch(/seventeen|eighteen|a boy/);
    player(s).birthYear = addYears(s.year, -17);
    expect(lisLegacy(s)).toMatch(/seventeen|eighteen|a boy/);
  }
});

it('two old servants each keep the boy they were given', () => {
  const s = game();
  const old = (id: string, name: string, role: Servant['role']): Servant => ({ id, name, role, skill: 7, loyalty: 60, freed: false, since: 0, came: 20 });
  s.player.household = [old('sv1', 'Syrus', 'vilicus'), old('sv2', 'Phaedrus', 'dispensator')];
  s.player.money = 50_000;
  for (const [id, boy] of [['sv1', 'Felix'], ['sv2', 'Hilarus']]) { s.pending = [{ eventId: 'verna_tired', ctx: { id, boy } }]; resolveEvent(s, 0); }
  for (const id of ['sv1', 'sv2']) { s.pending = [{ eventId: 'verna_dies', ctx: { id } }]; resolveEvent(s, 1); }
  expect(s.player.household.map((x) => `${x.name} ${x.role}`).sort()).toEqual(['Felix vilicus', 'Hilarus dispensator']);
  expect(s.sflags.vernaBoy).toBeUndefined();
});

it('peace ends the feud at once', () => {
  const s = game(), f = Object.values(s.families).find((x) => !x.isPlayer)!;
  f.relation = -60; s.sflags.nemesis = f.id;
  makePeace(s, f.id);
  expect(ACTIONS.find((a) => a.id === 'feud_terms')!.visible!(s)).toBe(false);
});

it('a dead son is no longer the heir named in the will', () => {
  const s = game(), a = son(s), b = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 18, nomen: 'Vibius', fatherId: s.playerId });
  player(s).childrenIds.push(b.id);
  s.player.heirId = a.id;
  killPerson(s, a);
  expect(s.player.heirId).toBeUndefined();
  const will = DECISIONS.find((d) => d.id === 'make_will')!;
  expect(will.arg!.options(s).map((o) => o.value)).not.toContain(`disinherit:${b.id}`);
});

it('a legacy names a man with no first name, and is not told when there is nothing to pay it', () => {
  const s = game(), f = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  f.praenomen = ''; s.sflags.willLegacies = `${f.id}:5000`; s.player.money = 0;
  const poor = applyWill(s, s.playerId, 0).join(' ');
  expect(poor).not.toMatch(/ {2}|\b0 denarii|\+10/);
});

it('the throne ends a canvass, a dead priest leaves the list, and a resignation is answered', () => {
  const s = game('tiberius');
  s.player.candidacy = { office: 'consul', year: s.year, effort: 0, spent: 0, endorsements: [] };
  takeThrone(s, 'vacant');
  expect(s.player.candidacy).toBeUndefined();
  s.magistrates.pontifex_maximus = [s.playerId];
  const dead = s.playerId; son(s); playerDies(s, 'of a fever');
  expect(Object.values(s.magistrates).flat()).not.toContain(dead);
  const t = game('trajan');
  t.player.post = { id: 'curator_viarum', since: 0, until: 1e6, merit: 50 } as GameState['player']['post'];
  t.princepsId = undefined;
  expect(ACTIONS.find((a) => a.id === 'post_resign')!.run(t)).toMatch(/lay down your post/);
});

it('Petronius Maximus keeps the name he has through a save', () => {
  const s = game('constantine'), p = Object.values(s.people).find((x) => x.alive && x.gender === 'm' && x.id !== s.playerId)!;
  p.hist = 'petronius_maximus'; p.praenomen = '';
  nameTheNameless(s);
  expect(p.praenomen).toBe('');
  p.praenomen = 'Lucius';
  expect(migrate(JSON.parse(JSON.stringify(s))).people[p.id].praenomen).toBe('');
});
