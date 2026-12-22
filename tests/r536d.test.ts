import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { ACTIONS } from '../src/engine/actions';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, optionLabel } from '../src/engine/events';
import { endMonth } from '../src/engine/turn';
import { estranged } from '../src/engine/caristia';
import { doubleJeopardy } from '../src/engine/courts';
import { fatherOf, heirMonthly } from '../src/engine/heir';
import { greatMan } from '../src/engine/prodigy';
import { handOver, inTheField, npcGovernors } from '../src/engine/provstate';
import { ISSUES } from '../src/engine/courtiers';
import { rulerWords } from '../src/engine/rulerWords';
import { makeComrade, enlist } from '../src/engine/soldierState';
import { log, namesApart, noteServed, player, shortName } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';

const game = (seed = 53, over: Record<string, unknown> = {}): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed, scenario: 'social', ...over } as never);
/** Scenes with a day of their own, and the month they must be seen in (0 = January). */
const DAYS: Record<string, number> = { compitalia: 0, caristia: 1, robigalia: 3, october_horse: 9, collega_oath: 11 };
const consulars = (s: GameState): Person[] => Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.offices.some((o) => o.office === 'consul'));

describe('12: a dated feast is seen in its own month', () => {
  it('over sixty years of turns, no such scene is shown in another month', () => {
    const at: Record<string, Set<number>> = {};
    for (const seed of [3, 4, 5]) {
      const s = game(seed);
      player(s).birthYear = s.year - 25;
      for (let i = 0; i < 240 && !s.gameOver; i++) {
        s.pending = [];
        for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId && p.id !== s.playerId) p.opinion = -30;
        player(s).health = 100;
        s.player.inRome = true;
        endMonth(s);
        for (const e of s.pending) (at[e.eventId] ??= new Set()).add(s.month);
      }
    }
    for (const [id, m] of Object.entries(DAYS)) if (at[id]) expect([...at[id]], id).toEqual([m]);
    expect(Object.keys(DAYS).filter((id) => at[id]).length).toBeGreaterThanOrEqual(3);
  }, 120_000);
});

it('10: a father in exile does nothing for his son in Rome', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'heir', seed: 5, scenario: 'gracchi' });
  const f = fatherOf(s)!;
  player(s).birthYear = s.year - 20;
  f.exiled = true;
  for (let m = 0; m < 12; m++) { s.month = m; s.pending = []; heirMonthly(s); expect(s.pending).toEqual([]); }
});

it('13: a man acquitted cannot be tried again on that charge until he has held another office', () => {
  const s = game();
  const p = consulars(s)[0];
  const y = Math.max(...p.offices.map((o) => o.year));
  s.year = y + 2;
  s.flags[`acquit_repetundae_${p.id}`] = s.year;
  expect(doubleJeopardy(s, p)).toMatch(/cannot be tried on that charge again/);
  p.offices.push({ office: 'censor', year: s.year + 1 });
  s.year += 3;
  expect(doubleJeopardy(s, p)).toBeUndefined();
});

it('14: a general handed to the enemy governs nothing for years', () => {
  const s = game();
  const id = Object.values(npcGovernors(s))[0].id;
  handOver(s, id);
  s.month = (s.month + 1) % 12; s.year += 1;
  expect(Object.values(npcGovernors(s)).some((p) => p.id === id)).toBe(false);
});

it('18: a repeal is not called your law, and the tribune\'s fall has a precedent after 133 BC', () => {
  const s = game();
  player(s).currentOffice = 'tribune_plebs';
  s.senate.motion = { kind: 'repeal', lawId: 'lex_ambitus', route: 'tribal' } as never;
  const texts = (c: Record<string, string | number>) => Array.from({ length: 24 }, (_, i) => { s.year = -120 + i; return EVENTS.tribune_veto.text(s, c); });
  for (const t of texts({ law: 'lex_ambitus', repeal: 1 })) { expect(t).toMatch(/[Yy]our repeal of the /); expect(t).toMatch(/Octavius/); expect(t).not.toMatch(/never been done/); }
  s.year = -150;
  expect(EVENTS.tribune_veto.text(s, { law: 'lex_ambitus' })).toMatch(/never been done/);
});

it('18: every matter of council comes in more than one telling, with its odds and costs', () => {
  for (const x of ISSUES) { expect(x.hintA.length && x.hintB.length, x.id).toBeGreaterThan(0); if (x.id !== 'christians') expect((x.more ?? []).length, x.id).toBeGreaterThanOrEqual(2); }
});

it('19: a purged man leaves a widow and no seat', () => {
  const s = game();
  // (since R541 a new game gives no stranger a consulship history gave another, so a consular with a wife is made here)
  const p = consulars(s).find((q) => q.spouseId && s.people[q.spouseId]?.alive)
    ?? Object.values(s.people).find((q) => q.gender === 'm' && !q.hist && q.senator && q.id !== s.playerId && q.spouseId && s.people[q.spouseId]?.alive)!;
  if (!p.offices.some((o) => o.office === 'consul')) p.offices.push({ office: 'consul', year: s.year - 2 });
  expect(p).toBeTruthy();
  p.opinion = -50;
  const wife = s.people[p.spouseId!];
  ACTIONS.find((a) => a.id === 'proscribe')!.run(s, p.id);
  expect(p.alive).toBe(false);
  expect(wife.spouseId).toBeUndefined();
  expect(s.families[p.familyId].headId).not.toBe(p.id);
  expect(Object.values(s.magistrates).flat()).not.toContain(p.id);
});

it('20: a ruler of another house is not called Caesar', () => {
  const s = game();
  const p = consulars(s).find((q) => q.nomen !== 'Julius')!;
  for (const q of Object.values(s.people)) if (q.hist === 'caesar') q.alive = false;
  s.era = 'principate'; s.princepsId = p.id; s.year = -85;
  expect(rulerWords(s, 'Refer the matter to Caesar. Caesar\'s answer comes; C. Julius Caesar keeps his name.')).toBe('Refer the matter to the Princeps. The Princeps\' answer comes; C. Julius Caesar keeps his name.');
  expect(optionLabel(s, { label: 'Refer the matter to Caesar.', effect: () => '' }, {})).toBe('Refer the matter to the Princeps.');
  log(s, 'You are heard by Caesar.');
  expect(s.log[s.log.length - 1].text).toBe('You are heard by the Princeps.');
  s.year = 20;
  expect(rulerWords(s, 'Refer it to Caesar.')).toBe('Refer it to Caesar.');
});

it('21: nobody asks whether your own wife is coming to your table', () => {
  const s = game();
  for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId) p.opinion = 20;
  const w = Object.values(s.people).find((p) => p.alive && p.gender === 'f' && p.id !== s.playerId && s.year - p.birthYear >= 16)!;
  w.familyId = s.playerFamilyId; w.opinion = -60;
  expect(estranged(s)?.id).toBe(w.id);
  player(s).spouseId = w.id;
  expect(estranged(s)).toBeUndefined();
});

it('24: a governor abroad is known to be abroad', () => {
  const s = game();
  const g = Object.values(npcGovernors(s))[0];
  expect(inTheField(s, g.id)).toBe(true);
  expect(inTheField(s, s.playerId)).toBe(false);
});

it('28, 29: a serving tribune is no mint-master, and his old general does not ask his name', () => {
  const s = game();
  const seek = ACTIONS.find((a) => a.id === 'seek_board')!;
  s.player.inRome = true; s.player.influence = 50;
  expect(seek.blocked!(s)).toBeNull();
  player(s).currentOffice = 'military_tribune';
  expect(seek.blocked!(s)).toMatch(/post/);
  const g = greatMan(s)!;
  noteServed(s, g.id);
  expect(greatMan(s)?.id).not.toBe(g.id);
});

it('33: no two men in a tent share a nickname, and two of one name are told apart', () => {
  const s = game();
  const sol = enlist(s, 'italia');
  for (let i = 0; i < 40; i++) {
    sol.comrades = [sol.comrades[0]];
    for (let k = 0; k < 2; k++) sol.comrades.push(makeComrade(s));
    expect(new Set(sol.comrades.map((c) => c.split(', called ')[1])).size).toBe(3);
  }
  const [a] = consulars(s);
  const b = { ...a, id: 'pX', birthYear: a.birthYear + 20 };
  expect(namesApart(s, [b, a])).toEqual([`${shortName(a)} the younger`, `${shortName(a)} the elder`]);
});

it('33: treasure is not said to be hidden in a war while it is being fought', () => {
  const s = game();
  s.year = -210;
  expect(EVENTS.treasure.text(s, {})).toMatch(/Pyrrhus/);
  s.year = -150;
  expect(EVENTS.treasure.text(s, {})).toMatch(/Hannibal/);
});
