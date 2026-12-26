// R826: Fabius' way. In Hannibal's war a Roman army beside him may follow him without a battle: his foragers do not come back.
import { expect, it } from 'vitest';
import '../src/ui/conquest';
import '../src/engine/conquest/modules';
import { newConquest } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';
import { near, type Army, type Conquest } from '../src/engine/conquest/state';
import { DOG, dogCost, doOwn, ownDeeds } from '../src/engine/conquest/twists';

const stand = (at = 'capua'): { c: Conquest; a: Army; h: Army } => {
  const c = newConquest('hannibal', 0, 'even', 7), h = c.armies.find((x) => x.side === 1 && x.chief.general)!, a = c.armies.find((x) => x.side === 0)!;
  h.at = at; const next = near(c, at).find((n) => !n.sea)!.to; c.armies = [a, h]; a.at = next; a.steps = 1; c.silver = [20, 20]; return { c, a, h };
};
it('is offered beside Hannibal in Italy, to Rome alone, and says what it costs and does', () => {
  const { c, a, h } = stand(), d = ownDeeds(c, 0, a); expect(d.map((x) => x.id)).toEqual(['shadow']); expect(d[0].to).toBe(h.at); expect(d[0].say).toContain(`${DOG.men} men`); expect(d[0].say).toContain(`${DOG.silver} silver`); expect(d[0].name.split(' ').length + d[0].say.split(' ').length).toBeLessThanOrEqual(14);
  expect(ownDeeds(c, 1, h)).toEqual([]); h.chief = { ...h.chief, general: undefined }; expect(ownDeeds(c, 0, a)).toEqual([]);
  const far = stand('carthago'); expect(ownDeeds(far.c, 0, far.a), 'only in Italy').toEqual([]);
});
it('takes men, his march and silver; costs more each turn running; never breaks the last of his men', () => {
  const { c, a, h } = stand(), was = h.units.map((u) => u.men), silver = c.silver[0]; expect(doOwn(c, 0, a, 'shadow', h.at)).toBe(true);
  expect(h.units.map((u) => u.men)).toEqual(was.map((m) => (m > DOG.floor ? Math.max(DOG.floor, m - DOG.men) : m))); expect([a.steps, c.silver[0]]).toEqual([0, silver - DOG.silver]);
  a.steps = 1; expect(doOwn(c, 0, a, 'shadow', h.at), 'once in a turn').toBe(false); c.turn++; expect(dogCost(c)).toBe(DOG.silver + 1); expect(doOwn(c, 0, a, 'shadow', h.at)).toBe(true); c.turn += 2; expect(dogCost(c), 'forgotten after a turn without it').toBe(DOG.silver);
  for (let i = 0; i < 12; i++) { c.turn += 2; a.steps = 1; c.silver[0] = 20; doOwn(c, 0, a, 'shadow', h.at); } expect(Math.min(...h.units.map((u) => u.men))).toBeGreaterThanOrEqual(Math.min(DOG.floor, ...was)); a.steps = 1; c.turn += 2; expect(ownDeeds(c, 0, a)[0].why).toBeTruthy();
});
it('is kept with the war, and a broken save is refused', () => {
  const { c, a, h } = stand(); doOwn(c, 0, a, 'shadow', h.at); expect(unpack(pack(c))!.own!.dog).toEqual([c.turn, 1]); expect(unpack(pack({ ...c, own: { dog: ['x', 1] as never } }))).toBeUndefined();
});
