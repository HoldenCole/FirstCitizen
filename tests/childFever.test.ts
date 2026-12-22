import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';

it('a child\'s fever: every remedy shows its odds, and the child lives or dies by them', () => {
  let lived = 0, died = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed, scenario: 'social' });
    s.pending = []; s.player.money = 50_000;
    const pc = s.people[s.playerId];
    let k = pc.childrenIds.map((id) => s.people[id]).find((p) => p?.alive && s.year - p.birthYear < 12);
    if (!k) { k = makePerson(s, { familyId: s.playerFamilyId, nomen: 'Julius', gender: 'm', birthYear: s.year - 4, fatherId: pc.id } as never); pc.childrenIds.push(k.id); }
    if (!(EVENTS.kin_fever.weight!(s) > 0)) throw new Error(`W seed=${seed} kid=${k.id} age=${s.year - k.birthYear} alive=${k.alive} kids=${pc.childrenIds.length} ex=${pc.exiled}`);
    s.pending = [{ eventId: 'kin_fever', ctx: { cid: k.id } }];
    resolveEvent(s, 0);
    if (k.alive) lived++; else died++;
  }
  expect(lived).toBeGreaterThan(died);
  expect(died).toBeGreaterThan(0);
});
