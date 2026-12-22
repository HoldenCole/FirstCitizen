import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { performAction } from '../src/engine/actions';
import { addOpinion, opinionBreakdown, withCause } from '../src/engine/util';
import { fadeByNature } from '../src/engine/natura';
import { kinTie } from '../src/engine/family';
import { player } from '../src/engine/util';

const game = () => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 11 }); s.pending = []; return s; };
const stranger = (s: ReturnType<typeof game>) => Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.senator)!;

it('an opinion remembers why, and the breakdown adds up to the opinion', () => {
  const s = game();
  const p = stranger(s);
  p.opinion = 0; delete p.opMods;
  addOpinion(p, 12, 'You defended his brother');
  withCause('Host a Banquet', () => addOpinion(p, 5));
  addOpinion(p, 3); // no reason: part of "older dealings"
  expect(p.opMods).toEqual(expect.arrayContaining([{ r: 'You defended his brother', v: 12 }, { r: 'Host a Banquet', v: 5 }]));
  const b = opinionBreakdown(p);
  expect(b.reduce((a, m) => a + m.v, 0)).toBe(p.opinion);
  expect(b.some((m) => /older dealings/.test(m.r))).toBe(true);
  // the same reason twice is one line
  addOpinion(p, 4, 'You defended his brother');
  expect(p.opMods!.filter((m) => m.r === 'You defended his brother')).toHaveLength(1);
  // reasons fade, by his nature (natura.ts)
  p.traits = ['generous'];
  fadeByNature(p);
  expect(p.opMods!.find((m) => m.r === 'You defended his brother')!.v).toBeCloseTo(16 * 0.92);
});

it('an action records itself as the reason', () => {
  const s = game();
  const p = stranger(s);
  delete p.opMods;
  s.player.actionsLeft = 3;
  const before = p.opinion;
  performAction(s, 'befriend', p.id);
  if (p.opinion !== before) expect((s.people[p.id].opMods ?? []).some((m) => m.r === 'Pay a Call')).toBe(true);
});

it('kin ties reach across houses through marriage', () => {
  const s = game();
  const pc = player(s);
  const mum = s.people[pc.motherId!];
  expect(kinTie(s, mum)).toBe('mother');
  const p = stranger(s);
  expect(kinTie(s, p)).toBeUndefined();
});
