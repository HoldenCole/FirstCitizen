import { it, expect } from 'vitest';
import '../src/engine/game';
import { resolveEvent } from '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { kinAmbitionsMonthly, kinCandidates, kinOdds } from '../src/engine/kinAmbitions';
import { ELECTION_MONTH } from '../src/data/offices';
import { EVENTS } from '../src/engine/events';
import type { GameState, Person } from '../src/engine/types';

function man(seed = 4): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
  s.people[s.playerId].birthYear = s.year - 55;
  s.pending = [];
  s.player.inRome = true;
  s.player.money = 100_000;
  return s;
}

/** a grown son of the house, old enough for the quaestorship */
function son(s: GameState): Person {
  const pc = s.people[s.playerId];
  const existing = pc.childrenIds.map((id) => s.people[id]).find((p) => p?.alive && p.gender === 'm');
  const p = existing ?? makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 31, fatherId: pc.id, nomen: pc.nomen });
  if (!existing) pc.childrenIds.push(p.id);
  p.birthYear = s.year - 31;
  p.alive = true;
  p.exiled = false;
  p.offices = [{ office: 'military_tribune', year: s.year - 6 }];
  p.currentOffice = undefined;
  return p;
}

it('a son of the house asks to stand in the spring, and your backing shows its odds', () => {
  const s = man();
  const p = son(s);
  const c = kinCandidates(s).find((x) => x.p.id === p.id);
  expect(c?.office).toBe('quaestor');
  expect(kinOdds(s, p, 'quaestor', 'full')).toBeGreaterThan(kinOdds(s, p, 'quaestor', 'name'));
  s.month = ELECTION_MONTH - 3;
  for (let i = 0; i < 40 && !s.pending.length; i++) { delete s.flags.kinRunYear; kinAmbitionsMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('kin_stands');
  s.pending[0].ctx.pid = p.id;
  s.pending[0].ctx.office = 'quaestor';
  const money = s.player.money;
  resolveEvent(s, 0);
  expect(s.player.money).toBeLessThan(money);
  expect(s.player.kinRun?.pid).toBe(p.id);
});

it('a backed son who wins takes a seat in next year\'s magistrates, and never yours', () => {
  const s = man();
  const p = son(s);
  s.month = ELECTION_MONTH + 1;
  const others = Object.values(s.people).filter((x) => x.alive && x.gender === 'm' && x.familyId !== s.playerFamilyId).slice(0, 20).map((x) => x.id);
  s.electedNext = { quaestor: [s.playerId, ...others] };
  s.player.kinRun = { pid: p.id, office: 'quaestor', year: s.year, odds: 1, backed: 'full' };
  kinAmbitionsMonthly(s);
  expect(s.electedNext.quaestor).toContain(p.id);
  expect(s.electedNext.quaestor).toContain(s.playerId);
  expect(s.electedNext.quaestor.length).toBe(others.length + 1);
  expect(s.pending[0].eventId).toBe('kin_stands_result');
  resolveEvent(s, 0);
  expect(s.player.kinRun).toBeUndefined();
  // a sure loss leaves the seats alone
  const s2 = man();
  const p2 = son(s2);
  s2.month = ELECTION_MONTH + 1;
  s2.electedNext = { quaestor: [...others] };
  s2.player.kinRun = { pid: p2.id, office: 'quaestor', year: s2.year, odds: 0, backed: 'name' };
  kinAmbitionsMonthly(s2);
  expect(s2.electedNext.quaestor).not.toContain(p2.id);
});

it('every kin ambition scene resolves with every option', () => {
  const ids = ['kin_stands', 'kin_brother_share', 'kin_brother_turns', 'wife_salon_move'];
  for (const id of ids) {
    for (let opt = 0; opt < EVENTS[id].options.length; opt++) {
      for (const kind of ['court', 'quarrel']) {
        const s = man();
        const p = son(s);
        const fam = Object.values(s.families).find((f) => !f.isPlayer)!;
        const pc = s.people[s.playerId];
        if (!pc.spouseId || !s.people[pc.spouseId]?.alive) {
          const w = makePerson(s, { familyId: fam.id, gender: 'f', birthYear: s.year - 45, nomen: fam.nomen });
          pc.spouseId = w.id;
          w.spouseId = pc.id;
        }
        s.pending = [{ eventId: id, ctx: { pid: p.id, office: 'quaestor', fam: fam.id, kind } }];
        const r = resolveEvent(s, opt);
        expect(r).toBeTruthy();
        expect(s.pending.length).toBe(0);
      }
    }
  }
});

it('buying the tribes beats full backing, and lending your clients costs your own elections', () => {
  const s = man();
  const p = son(s);
  expect(kinOdds(s, p, 'quaestor', 'bought')).toBeGreaterThan(kinOdds(s, p, 'quaestor', 'full'));
  s.pending = [{ eventId: 'kin_stands', ctx: { pid: p.id, office: 'quaestor' } }];
  resolveEvent(s, 3);
  expect(s.player.kinRun?.backed).toBe('clients');
  expect(s.flags.kinClientsUntil).toBe(s.year + 1);
});

it('a backed kinsman who wins is still bound by the college rules: never two of one gens in the consulship', () => {
  const s = man();
  const p = son(s);
  s.month = ELECTION_MONTH + 1;
  const others = Object.values(s.people).filter((x) => x.alive && x.gender === 'm' && x.familyId !== s.playerFamilyId && !x.hist && x.nomen !== p.nomen).slice(0, 2).map((x) => x.id);
  const [a, b] = others;
  // one consul-elect of his own gens: he takes that man's seat, not the other's
  s.people[a].nomen = p.nomen;
  s.electedNext = { consul: [a, b] };
  s.player.kinRun = { pid: p.id, office: 'consul', year: s.year, odds: 1, backed: 'full' };
  kinAmbitionsMonthly(s);
  expect(s.electedNext.consul).toEqual([p.id, b]);
  expect(s.pending[0].ctx.won).toBe(1);
  // both seats held by his gens (whatever the cause): the rules pass him over, and the result says so
  const t = man();
  const q = son(t);
  t.month = ELECTION_MONTH + 1;
  t.people[a].nomen = q.nomen;
  t.people[b].nomen = q.nomen;
  t.electedNext = { consul: [a, b] };
  t.player.kinRun = { pid: q.id, office: 'consul', year: t.year, odds: 1, backed: 'full' };
  kinAmbitionsMonthly(t);
  expect(t.electedNext.consul).toEqual([a, b]);
  expect(t.pending[0].ctx.won).toBe(0);
  expect(t.pending[0].ctx.barred).toBe(1);
  expect(EVENTS.kin_stands_result.text(t, t.pending[0].ctx)).toMatch(/refused to return him/);
  expect(s.pending[0].ctx.barred).toBe(0);
});
