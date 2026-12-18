import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { lawAvailable, makeLawMotion, projectedVotes, resolveMotion } from '../src/engine/senate';
import { LAWS } from '../src/data/laws';
import type { GameState, Person } from '../src/engine/types';
import {
  BILL_DIGNITAS, BILL_INFLUENCE, HARDEN, LICTOR_SPITE, TALK_HEALTH, WALKOUT, WIN_DIGNITAS, YIELD_CALM, bribe, filibusterMonthly, obstruct, talkOdds,
} from '../src/engine/filibuster';

const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s));

/** A senator of forty in Rome in 63 BC, with nothing before the House. */
function senator(seed = 343): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario: 'catiline' });
  const pc = s.people[s.playerId];
  s.pending = []; s.player.inRome = true; pc.senator = true; pc.birthYear = s.year - 40; pc.health = 90; s.player.stress = 20;
  s.player.influence = 20; s.player.money = 50_000;
  s.senate.motion = undefined;
  return s;
}
const enemy = (s: GameState): Person => Object.values(s.people).find((p) => p.alive && p.senator && !p.exiled && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.currentOffice)!;
const anyLaw = (s: GameState) => Object.keys(LAWS).find((id) => lawAvailable(s, id).ok)!;

it('an enemy brings a bill when the House is empty; letting it pass costs influence and raises him', () => {
  const s = senator();
  for (let k = 0; k < 5000 && !s.pending.length; k++) filibusterMonthly(s);
  expect(s.pending[0]?.eventId).toBe('filibuster_day');
  const c = s.pending[0].ctx;
  expect(c.mid).toBe('');
  const e = s.people[String(c.aid)];
  expect(EVENTS.filibuster_day.valid!(s, c)).toBe(true);
  expect(EVENTS.filibuster_day.text(s, c)).toContain('sunset');
  const dig = e.dignitas, inf = s.player.influence, st = s.player.stress;
  EVENTS.filibuster_day.options[1].effect(s, c);
  expect(e.dignitas).toBe(dig + BILL_DIGNITAS);
  expect(s.player.influence).toBe(inf - BILL_INFLUENCE);
  expect(s.player.stress).toBe(st - YIELD_CALM);
});

it('talking out a live motion costs health, and either kills it at the vote or hardens the House', () => {
  const s = senator(7);
  const e = enemy(s);
  const m = makeLawMotion(s, anyLaw(s), e, 'law', 'senate');
  for (const f of ['optimates', 'moderates', 'populares'] as const) m.support[f] = 0.9;
  m.playerStance = 'against';
  s.senate.motion = m;
  for (let k = 0; k < 3000 && !s.pending.length; k++) filibusterMonthly(s);
  expect(s.pending[0]?.eventId).toBe('filibuster_day');
  const c = s.pending[0].ctx;
  expect(c.mid).toBe(m.id);
  expect(c.aid).toBe(e.id);
  expect(EVENTS.filibuster_day.options[0].hint!(s, c)).toContain(`${Math.round(talkOdds(s) * 100)}%`);
  let killed = 0, failed = 0;
  for (let i = 0; i < 40; i++) {
    const t = clone(s); t.rng = i * 7919 + 1;
    const pc = t.people[t.playerId];
    const h = pc.health, dig = pc.dignitas;
    EVENTS.filibuster_day.options[0].effect(t, c);
    expect(pc.health).toBe(h - TALK_HEALTH);
    const tm = t.senate.motion!;
    if (tm.vetoed) {
      killed++;
      expect(pc.dignitas).toBe(dig + WIN_DIGNITAS);
      expect(t.people[e.id].opinion).toBeLessThan(s.people[e.id].opinion);
      // senate.ts lets a blocked motion lapse without a vote
      resolveMotion(t, 'against');
      expect(t.senate.history[0]).toMatchObject({ title: m.title, passed: false, votes: [0, 0] });
    } else {
      failed++;
      expect(tm.support.optimates).toBeCloseTo(Math.min(0.99, 0.9 + HARDEN), 5);
    }
  }
  expect(killed).toBeGreaterThan(0);
  expect(failed).toBeGreaterThan(0);
  // the scene vanishes if the motion is gone
  s.senate.motion = undefined;
  expect(EVENTS.filibuster_day.valid!(s, c)).toBe(false);
});

it('a sick man cannot talk out the day, and the bargain wins a favour or costs dignitas', () => {
  const s = senator(11);
  const e = enemy(s);
  s.senate.motion = makeLawMotion(s, anyLaw(s), e, 'law', 'senate');
  const c = { mid: s.senate.motion.id, aid: e.id, bill: 0 };
  s.people[s.playerId].health = 20;
  expect(EVENTS.filibuster_day.options[0].blocked!(s, c)).toMatch(/too ill/);
  expect(EVENTS.filibuster_day.options[1].blocked).toBeUndefined();
  let owed = 0, shamed = 0;
  for (let i = 0; i < 30; i++) {
    const t = clone(s); t.rng = i * 104729 + 3;
    const dig = t.people[t.playerId].dignitas;
    EVENTS.filibuster_day.options[2].effect(t, c);
    if (t.player.favours.some((f) => f.personId === e.id && f.dir === 'due')) {
      owed++;
      expect(EVENTS.filibuster_day.options[2].blocked!(t, c)).toBe('He already owes you a favour');
    } else { shamed++; expect(t.people[t.playerId].dignitas).toBe(Math.max(0, dig - 3)); }
  }
  expect(owed + shamed).toBe(30);
});

it('an enemy talks out your bill when you propose it; as consul you can have him dragged out', () => {
  const s = senator(21);
  const pc = s.people[s.playerId];
  pc.currentOffice = 'consul';
  // the bill most likely to pass: no one bothers to talk out a bill that would fail anyway
  const laws = Object.keys(LAWS).filter((id) => lawAvailable(s, id).ok);
  const score = (id: string) => { const [y, n] = projectedVotes(s, makeLawMotion(clone(s), id, pc, 'law', 'senate'), 'for'); return y - n; };
  const law = laws.reduce((a, b) => (score(b) > score(a) ? b : a));
  const propose = ACTIONS.find((a) => a.id === 'propose_law')!;
  for (let k = 0; k < 400 && !s.pending.some((p) => p.eventId === 'filibuster_against'); k++) {
    s.pending = []; s.senate.motion = undefined; s.player.influence = 20; delete s.flags.obstructAt;
    propose.run(s, law); // the hook in actions.ts (proposeHooks) gives an enemy the floor
  }
  const ev = s.pending.find((p) => p.eventId === 'filibuster_against')!;
  expect(ev).toBeDefined();
  const c = ev.ctx;
  const e = s.people[String(c.aid)];
  expect(e.currentOffice === 'consul' || e.currentOffice === 'tribune_plebs').toBe(false);
  expect(EVENTS.filibuster_against.valid!(s, c)).toBe(true);
  expect(EVENTS.filibuster_against.options[0].blocked!(s, c)).toBeNull();
  const before = { ...s.senate.motion!.support };
  let walked = 0, silent = 0;
  for (let i = 0; i < 40; i++) {
    const t = clone(s); t.rng = i * 15485863 + 5;
    const te = t.people[e.id];
    const op = te.opinion, opt = t.player.standing.optimates;
    EVENTS.filibuster_against.options[0].effect(t, c);
    expect(te.opinion).toBe(Math.max(-100, op - LICTOR_SPITE));
    if (t.senate.motion!.support.moderates < before.moderates) {
      walked++;
      expect(t.senate.motion!.support.moderates).toBeCloseTo(Math.max(0.01, before.moderates - WALKOUT), 5);
    } else { silent++; expect(t.player.standing.optimates).toBeLessThan(opt); }
    expect(t.senate.motion!.vetoed).toBeFalsy();
  }
  expect(walked).toBeGreaterThan(0);
  expect(silent).toBeGreaterThan(0);
  // not consul: no lictors; waiting either lets the vote happen or lets the motion lapse
  pc.currentOffice = 'praetor';
  expect(EVENTS.filibuster_against.options[0].blocked!(s, c)).toMatch(/consul/);
  let lapsed = 0;
  for (let i = 0; i < 30; i++) {
    const t = clone(s); t.rng = i * 31 + 9;
    EVENTS.filibuster_against.options[1].effect(t, c);
    if (t.senate.motion!.vetoed) lapsed++;
  }
  expect(lapsed).toBeGreaterThan(0);
  expect(lapsed).toBeLessThan(30);
  // the bribe is paid either way
  const t = clone(s);
  const money = t.player.money;
  EVENTS.filibuster_against.options[2].effect(t, c);
  expect(t.player.money).toBe(money - bribe(t, t.people[e.id]));
  t.player.money = 0;
  expect(EVENTS.filibuster_against.options[2].blocked!(t, c)).toMatch(/denarii/);
});

it('no one talks out the day under the emperors, outside Rome, or on a tribune\'s bill', () => {
  const s = senator(5);
  s.year = 10; s.era = 'principate';
  for (let k = 0; k < 3000; k++) filibusterMonthly(s);
  expect(s.pending.length).toBe(0);
  const r = senator(5);
  r.player.inRome = false;
  for (let k = 0; k < 3000; k++) filibusterMonthly(r);
  expect(r.pending.length).toBe(0);
  const t = senator(5);
  t.senate.motion = makeLawMotion(t, anyLaw(t), t.people[t.playerId], 'law', 'tribal');
  for (let k = 0; k < 300; k++) obstruct(t, 1);
  expect(t.pending.length).toBe(0);
  t.senate.motion.route = 'senate';
  for (const f of ['optimates', 'moderates', 'populares'] as const) t.senate.motion.support[f] = 0.2;
  obstruct(t, 1); // a bill that would fail anyway is not worth a day's talking
  expect(t.pending.length).toBe(0);
  for (const f of ['optimates', 'moderates', 'populares'] as const) t.senate.motion.support[f] = 0.9;
  obstruct(t, 1);
  expect(t.pending[0]?.eventId).toBe('filibuster_against');
});
