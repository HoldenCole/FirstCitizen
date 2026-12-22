import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { performAction } from '../src/engine/actions';
import { addOpinion } from '../src/engine/util';
import { npcYearly } from '../src/engine/npc';
import { deedsOf, DEEDS_KEPT, fadeByNature, keepsText, likeText, natureOf, rememberDeeds, saysText, tellingDeed, wantText } from '../src/engine/natura';
import { BIRTH_TRAITS } from '../src/data/traits';

const game = () => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 11, scenario: 'social' }); s.pending = []; s.player.inRome = true; return s; };
const man = (s: ReturnType<typeof game>) => Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.senator && !p.hist)!;

it('a hot-tempered man keeps a wrong longer than a calm one, and a generous man a kindness longer than a greedy one', () => {
  const s = game(), p = man(s);
  const after = (traits: string[], v: number, years: number) => {
    p.traits = traits; p.opinion = 0; delete p.opMods; addOpinion(p, v, 'You did it');
    for (let i = 0; i < years; i++) fadeByNature(p);
    return (s.people[p.id].opMods ?? [])[0]?.v ?? 0;
  };
  expect(after(['wrathful'], -40, 5)).toBeLessThan(after(['calm'], -40, 5));
  expect(after(['generous'], 40, 5)).toBeGreaterThan(after(['greedy'], 40, 5));
});

it('his nature moves his opinion itself, through the real yearly turn', () => {
  const run = (traits: string[]) => {
    const s = game(), p = man(s);
    p.traits = traits; p.opinion = 0; delete p.opMods; s.families[p.familyId].relation = 0; p.birthYear = s.year - 35; p.health = 100;
    addOpinion(p, -50, 'You ruined him in court');
    npcYearly(s);
    return p.opinion;
  };
  expect(run(['wrathful'])).toBeLessThan(run(['calm']));
});

it('a great deed is written down with its year and outlives the feeling; small ones and mere calls are not', () => {
  const s = game(), p = man(s), y = s.year;
  p.opinion = 0; delete p.opMods; p.traits = ['calm'];
  addOpinion(p, 30, 'you defended his son'); addOpinion(p, 5, 'You greeted him'); addOpinion(p, 20, 'Pay a Call');
  rememberDeeds(s); rememberDeeds(s);
  expect(deedsOf(p)).toEqual([{ y, r: 'You defended his son', v: 30, to: s.playerId }]);
  s.year += 40; for (let i = 0; i < 40; i++) fadeByNature(p);
  rememberDeeds(s);
  expect(p.opMods).toBeUndefined();
  expect(deedsOf(p)[0].y).toBe(y);
  expect(tellingDeed(s, p)?.r).toBe('You defended his son');
  p.opinion = -30; expect(tellingDeed(s, p)).toBeUndefined(); // a kindness does not explain a hatred
});

it('a person keeps only the heaviest few deeds, so the save stays small', () => {
  const s = game(), p = man(s);
  for (let i = 0; i < 9; i++) { p.opinion = 0; delete p.opMods; addOpinion(p, 15 + i, `You did deed ${i}`); rememberDeeds(s); }
  expect(p.deeds).toHaveLength(DEEDS_KEPT);
  expect(Math.min(...p.deeds!.map((d) => d.v))).toBe(19);
});

it('everyone has a nature, a sentence and a rule of memory, and reading them changes nothing', () => {
  const s = game(), before = JSON.stringify(s);
  for (const p of Object.values(s.people)) {
    expect(natureOf(p)).toBeTruthy(); expect(likeText(p)).toMatch(/^[A-Z].*\.$/); expect(keepsText(p)).toMatch(/\d+%/); wantText(s, p);
    const says = saysText(s, p);
    if (p.familyId === s.playerFamilyId || !p.alive) expect(says).toBeUndefined();
  }
  expect(JSON.stringify(s)).toBe(before);
  const p = man(s);
  for (const t of BIRTH_TRAITS) { p.traits = [t]; expect(likeText(p)).not.toMatch(/undefined/); for (const o of [60, 0, -60]) { p.opinion = o; expect(saysText(s, p)!.length).toBeGreaterThan(8); } }
});

it('ambitious men stand for office, content men seldom, and a call lets you hear him', () => {
  const s = game();
  for (const p of Object.values(s.people)) if (!p.hist && p.id !== s.playerId && p.traits.includes('ambitious')) expect(p.ambition).toBeGreaterThanOrEqual(0.65);
  s.stats.monthsPlayed = 1;
  const born = Array.from({ length: 120 }, () => makePerson(s, { familyId: man(s).familyId, gender: 'm', birthYear: s.year - 30, nomen: 'Furius' }));
  for (const p of born) { if (p.traits.includes('ambitious')) expect(p.ambition).toBeGreaterThanOrEqual(0.65); if (p.traits.includes('content')) expect(p.ambition).toBeLessThanOrEqual(0.35); }
  expect(born.some((p) => p.traits.includes('ambitious'))).toBe(true);
  const p = man(s); s.player.actionsLeft = 3;
  const out = performAction(s, 'befriend', p.id);
  expect(out).toContain(saysText(s, p)!);
});
