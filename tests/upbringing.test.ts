// Raising the children of the house (R871): what home practice can come to, what a grown son goes on learning, and when
// a son can be sent abroad.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { abroadShut, childCourseBlocked, schoolingMonthly } from '../src/engine/education';
import { educationTick, homeCeiling } from '../src/engine/family';
import { npcYearly } from '../src/engine/npc';
import { player, shortName } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';

const game = (scenario = 'gracchi'): GameState => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', scenario, seed: 5, startAge: 30 }); s.pending = []; s.player.money = 1_000_000; return s; };
function son(s: GameState, years: number): Person {
  const p = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - years, birthMonth: 0, nomen: 'Vibius', praenomen: 'Lucius', fatherId: s.playerId, faction: 'moderates' });
  player(s).childrenIds.push(p.id);
  p.stats = { oratory: 3, martial: 3, intrigue: 3, stewardship: 3, learning: 3 };
  return p;
}

describe('raising the children of the house', () => {
  it('a boy taught one thing by the best tutor is the best of his age, and not yet the best in Rome', () => {
    const s = game(), p = son(s, 5);
    p.education = 'oratory';
    (s.player.household ??= []).push({ id: 'sv1', name: 'Tiro', role: 'paedagogus', skill: 9, loyalty: 80, freed: false, since: s.year } as never);
    for (let y = 0; y < 13; y++) { s.year++; educationTick(s); if (y === 5) expect(p.stats.oratory).toBeLessThanOrEqual(homeCeiling(12, 2) + 1); }
    expect(p.stats.oratory).toBeGreaterThanOrEqual(13);
    expect(p.stats.oratory).toBeLessThanOrEqual(16);
  });

  it('a child already past what home can teach loses nothing by it', () => {
    const s = game(), p = son(s, 8);
    p.education = 'learning'; p.stats.learning = 20;
    educationTick(s);
    expect(p.stats.learning).toBeGreaterThanOrEqual(20);
  });

  it('a grown son goes on learning, as the men of other houses do, and the player is left alone', () => {
    const s = game(), p = son(s, 20), sum = (x: Person) => Object.values(x.stats).reduce((a, b) => a + b, 0);
    const was = sum(p), me = sum(player(s));
    for (let y = 0; y < 15; y++) { s.year++; p.alive = true; npcYearly(s); }
    expect(sum(p)).toBeGreaterThan(was + 3);
    expect(sum(player(s))).toBe(me);
  });

  it('nobody is sent to Athens before young Romans went there, nor while a war shuts it', () => {
    const s = game('hannibal'), p = son(s, 17), last = EVENTS.son_toga.options[2];
    expect(last.blocked!(s, { id: p.id })).toMatch(/150 BC/);
    s.year = -140;
    expect(last.blocked!(s, { id: p.id })).toBeNull();
    expect(last.labelFn!(s, { id: p.id })).toBe('Send him to study in Athens.');
    s.year = -100;
    expect(last.labelFn!(s, { id: p.id })).toMatch(/Rhodes/);
    s.year = -87;
    expect(last.blocked!(s, { id: p.id })).toMatch(/Mithridates/);
    p.birthYear = s.year - 18; p.diplomas = ['letters', 'grammar', 'rhetoric'];
    expect(childCourseBlocked(s, p, 'philosophy_stoa')).toBe(abroadShut(s, 'philosophy_stoa'));
  });

  it('a war that shuts the city sends a student home, and the house pays no more fees', () => {
    const s = game(), p = son(s, 18);
    s.year = -88; p.birthYear = -106; p.diplomas = ['letters', 'grammar', 'rhetoric'];
    p.studying = { course: 'philosophy_stoa', months: 4 }; p.schoolPlan = 'none';
    const lines: string[] = [];
    expect(schoolingMonthly(s, lines)).toBe(0);
    expect(p.studying).toBeUndefined();
    expect(lines.join(' ')).toMatch(/Lucius has taken ship for home: The Stoa ends after 4 of 10 months/);
  });

  it('a man who hates you does not take your son into his following', () => {
    const s = game(), p = son(s, 16);
    const label = () => EVENTS.son_toga.options[0].labelFn!(s, { id: p.id });
    const named = /to (.+?), the greatest advocate in Rome/.exec(label())?.[1];
    expect(named).toBeTruthy();
    const him = Object.values(s.people).find((x) => x.alive && shortName(x) === named)!;
    him.opinion = -60;
    expect(label()).not.toContain(named!);
    expect(label()).toMatch(/the best advocate who would have him/);
    for (const x of Object.values(s.people)) x.opinion = -60;
    expect(label()).toBe('Apprentice him to the greatest advocate in Rome (tirocinium fori).');
  });
});
