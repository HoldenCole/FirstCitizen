import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import {
  iuventusMonthly, greatMan, SURETY, GIFTS, LOVE_AFTER_MIN, LOVE_AFTER_MAX, LOVE_GIVE_UP, FAVOUR_INF, FAVOUR_DIG, FAVOUR_THANKS,
  SUPPER_JEALOUS, SUPPER_CAUGHT, REFUSE_DIG, REFUSE_COOL, laughOdds, LAUGH_WIN, LAUGH_LOSE, JEALOUS_GIFT, GIFT_SETTLES, JEALOUS_COLD,
  JEALOUS_POP, SURETY_AFTER_MIN, SURETY_AFTER_MAX, SURETY_RISE_WAIT, REPAY_INF, REPAY_BOND_OPINION, REPAY_FRIEND_OPINION, REPAY_DIG,
  mendOdds, MEND_WIN, MEND_LOSE, GRUDGE_GIFT, GIFT_MENDS, GRUDGE_INF, GRUDGE_COLD,
} from '../src/engine/iuventus';
import { bonded } from '../src/engine/bonds';
import { influenceCap } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';

const pct = (p: number) => `${Math.round(p * 100)}%`;

it('a young man loves an actress and stands surety for a friend', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 369, scenario: 'social' });
  s.pending = []; s.player.money = 20_000;
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 18; pc.spouseId = undefined;
  const seen: string[] = [];
  for (let k = 0; k < 6000 && seen.length < 2; k++) { iuventusMonthly(s); if (s.pending.length) { seen.push(s.pending[0].eventId); if (s.pending[0].eventId === 'youth_surety') EVENTS.youth_surety.options[0].effect(s, s.pending[0].ctx); s.pending = []; } }
  expect(seen.sort()).toEqual(['youth_love', 'youth_surety']);
  const m = s.player.money;
  s.stats.monthsPlayed += 18; iuventusMonthly(s);
  expect([m, m - SURETY]).toContain(s.player.money);
  expect(s.flags.suretyAt).toBeUndefined();
  // either way the friend will remember who signed
  expect(['paid', 'cleared']).toContain(s.sflags.suretyWay);
  expect(s.flags.suretyBackAt).toBeDefined();
});

function young(): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 369, scenario: 'social' });
  s.pending = []; s.player.money = 20_000; s.player.inRome = true; s.player.influence = 10;
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 19; pc.spouseId = undefined; pc.dignitas = 30;
  return s;
}
/** Bring the monthly to a given month with nothing else waiting, and return the first event it pushes. */
function at(s: GameState, month: number) {
  s.stats.monthsPlayed = month; s.pending = [];
  iuventusMonthly(s);
  return s.pending.shift();
}
const after = () => EVENTS.youth_love_after;

it('the actress you loved openly comes back 5-10 years later as a great man\'s mistress', () => {
  const s = young();
  expect(EVENTS.youth_love.options[0].hint!(s, { name: 'Cytheris' })).toContain('She will care');
  EVENTS.youth_love.options[0].effect(s, { name: 'Cytheris' });
  expect(s.player.money).toBe(20_000 - GIFTS);
  expect(s.sflags.youthLoveName).toBe('Cytheris');
  expect(s.sflags.youthLoveWay).toBe('open');
  const due = s.flags.youthLoveAfterAt!;
  expect(due - s.stats.monthsPlayed).toBeGreaterThanOrEqual(LOVE_AFTER_MIN);
  expect(due - s.stats.monthsPlayed).toBeLessThanOrEqual(LOVE_AFTER_MAX);
  expect(at(s, due - 1)?.eventId).not.toBe('youth_love_after');
  const g = greatMan(s)!;
  expect(g).toBeDefined();
  expect(g.id).not.toBe(s.playerId);
  const ev = at(s, due)!;
  expect(ev.eventId).toBe('youth_love_after');
  expect(ev.ctx.gid).toBe(g.id);
  expect(ev.ctx.name).toBe('Cytheris');
  expect(['favour', 'jealous']).toContain(ev.ctx.kind);
  expect(s.flags.youthLoveAfterAt).toBeUndefined();
  expect(after().title(s, ev.ctx)).toContain('Cytheris');
  // she is Cytheris herself: no comparison with herself
  expect(after().text(s, ev.ctx)).not.toContain('as Cytheris rode');
  // compared with Cytheris only once Antony has had his lictors (49 BC)
  const y = s.year;
  s.year = -45; expect(after().text(s, { ...ev.ctx, name: 'Dionysia' })).toContain('as Cytheris rode among Antony');
  s.year = -130; expect(after().text(s, { ...ev.ctx, name: 'Dionysia' })).not.toContain('as Cytheris rode');
  s.year = y;
  expect(after().valid!(s, ev.ctx)).toBe(true);
  g.alive = false;
  expect(after().valid!(s, ev.ctx)).toBe(false);
});

it('elegies are remembered too, whether or not she laughed at them; with no great man the memory fades', () => {
  const s = young();
  EVENTS.youth_love.options[1].effect(s, { name: 'Origo' });
  expect(s.sflags.youthLoveWay).toBe('poems');
  const due = s.flags.youthLoveAfterAt!;
  // no great man in Rome: she waits, and in the end the memory fades
  for (const p of Object.values(s.people)) if (p.id !== s.playerId && p.familyId !== s.playerFamilyId) p.exiled = true;
  expect(greatMan(s)).toBeUndefined();
  expect(at(s, due)).toBeUndefined();
  expect(s.flags.youthLoveAfterAt).toBe(due);
  at(s, due + LOVE_GIVE_UP + 1);
  expect(s.flags.youthLoveAfterAt).toBeUndefined();
  expect(s.sflags.youthLoveName).toBeUndefined();
});

function scene(kind: 'favour' | 'jealous'): { s: GameState; g: Person; c: Record<string, string | number> } {
  const s = young();
  const g = greatMan(s)!;
  g.opinion = 0; g.opMods = [];
  return { s, g, c: { name: 'Cytheris', way: 'poems', gid: g.id, kind } };
}

it('she asks a favour: each choice shows and applies its numbers, and the jealous choices are hidden', () => {
  const { s, g, c } = scene('favour');
  expect(after().text(s, c)).toContain('for old times');
  const opts = after().options;
  for (const i of [3, 4, 5]) { expect(opts[i].hidden!(s, c)).toBe(true); expect(opts[i].blocked!(s, c)).toBeTruthy(); }
  for (const i of [0, 1, 2]) { expect(opts[i].hidden!(s, c)).toBe(false); expect(opts[i].blocked!(s, c)).toBeNull(); }
  expect(opts[0].hint!(s, c)).toContain(`+${FAVOUR_THANKS}`);
  const inf = s.player.influence, dig = s.people[s.playerId].dignitas;
  opts[0].effect(s, c);
  expect(s.player.influence).toBe(inf - FAVOUR_INF);
  expect(s.people[s.playerId].dignitas).toBe(dig - FAVOUR_DIG);
  expect(g.opinion).toBe(FAVOUR_THANKS);

  expect(opts[1].hint!(s, c)).toContain(pct(SUPPER_CAUGHT));
  const seen = new Set<number>();
  for (let seed = 0; seed < 40; seed++) { s.rng = seed * 7919 + 1; g.opinion = 0; opts[1].effect(s, c); seen.add(g.opinion); }
  expect([...seen].sort((a, b) => a - b)).toEqual([-SUPPER_JEALOUS, 0]);

  g.opinion = 0;
  const dig2 = s.people[s.playerId].dignitas;
  opts[2].effect(s, c);
  expect(s.people[s.playerId].dignitas).toBe(dig2 + REFUSE_DIG);
  expect(g.opinion).toBe(-REFUSE_COOL);
});

it('her great man is jealous: laugh it off, pay him off, or let the city enjoy it', () => {
  const { s, g, c } = scene('jealous');
  // Gallus lost his Lycoris about 37 BC: a man of 91 BC cannot be told of it (R541b)
  expect(after().text(s, c)).not.toContain('Lycoris');
  const year = s.year; s.year = -35; expect(after().text(s, c)).toContain('Lycoris'); s.year = year;
  const opts = after().options;
  for (const i of [0, 1, 2]) { expect(opts[i].hidden!(s, c)).toBe(true); expect(opts[i].blocked!(s, c)).toBeTruthy(); }
  for (const i of [3, 4, 5]) expect(opts[i].hidden!(s, c)).toBe(false);
  expect(opts[3].hint!(s, c)).toContain(pct(laughOdds(s)));
  const seen = new Set<number>();
  for (let seed = 0; seed < 40; seed++) { s.rng = seed * 104729 + 3; g.opinion = 0; opts[3].effect(s, c); seen.add(g.opinion); }
  expect([...seen].sort((a, b) => a - b)).toEqual([-LAUGH_LOSE, LAUGH_WIN]);

  g.opinion = 0;
  const m = s.player.money;
  opts[4].effect(s, c);
  expect(s.player.money).toBe(m - JEALOUS_GIFT);
  expect(g.opinion).toBe(GIFT_SETTLES);
  s.player.money = JEALOUS_GIFT - 1;
  expect(opts[4].blocked!(s, c)).toBeTruthy();

  g.opinion = 0; s.player.popularity = 40;
  opts[5].effect(s, c);
  expect(g.opinion).toBe(-JEALOUS_COLD);
  expect(s.player.popularity).toBe(40 + JEALOUS_POP);
});

/** A friend of the player's age, and the surety scene with him. */
function friendOf(s: GameState): Person {
  const f = Object.values(s.people).find((p) => p.alive && !p.exiled && !p.hist && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== s.playerId)!;
  f.senator = false; f.offices = []; f.currentOffice = undefined; f.opinion = 0; f.opMods = [];
  return f;
}

it('a friend you refused rises, and remembers; he waits for his rise, but not for ever', () => {
  const s = young();
  const f = friendOf(s);
  expect(EVENTS.youth_surety.options[1].hint!(s, { pid: f.id })).toContain('−15');
  EVENTS.youth_surety.options[1].effect(s, { pid: f.id });
  expect(s.sflags.suretyWay).toBe('refused');
  const due = s.flags.suretyBackAt!;
  expect(due - s.stats.monthsPlayed).toBeGreaterThanOrEqual(SURETY_AFTER_MIN);
  expect(due - s.stats.monthsPlayed).toBeLessThanOrEqual(SURETY_AFTER_MAX);
  // not risen yet: he waits
  expect(at(s, due)?.eventId).not.toBe('youth_surety_grudge');
  expect(s.flags.suretyBackAt).toBe(due);
  // a seat in the Senate brings him back at once
  f.senator = true;
  const ev = at(s, due + 1)!;
  expect(ev.eventId).toBe('youth_surety_grudge');
  expect(ev.ctx.way).toBe('refused');
  expect(EVENTS.youth_surety_grudge.text(s, ev.ctx)).toContain('sits in the Senate');
  expect(s.flags.suretyBackAt).toBeUndefined();

  const opts = EVENTS.youth_surety_grudge.options;
  expect(opts[0].hint!(s, ev.ctx)).toContain(pct(mendOdds(s)));
  const seen = new Set<number>();
  for (let seed = 0; seed < 40; seed++) { s.rng = seed * 7919 + 9; f.opinion = 0; opts[0].effect(s, ev.ctx); seen.add(f.opinion); }
  expect([...seen].sort((a, b) => a - b)).toEqual([-MEND_LOSE, MEND_WIN]);
  f.opinion = 0;
  const m = s.player.money;
  opts[1].effect(s, ev.ctx);
  expect(s.player.money).toBe(m - GRUDGE_GIFT);
  expect(f.opinion).toBe(GIFT_MENDS);
  f.opinion = 0; s.player.influence = 10;
  opts[2].effect(s, ev.ctx);
  expect(s.player.influence).toBe(10 - GRUDGE_INF);
  expect(f.opinion).toBe(-GRUDGE_COLD);

  // a man told on to his father, who never rises, still comes in the end, with his father's estate
  const t = young();
  const f2 = friendOf(t);
  EVENTS.youth_surety.options[2].effect(t, { pid: f2.id });
  const due2 = t.flags.suretyBackAt!;
  expect(at(t, due2 + SURETY_RISE_WAIT - 1)?.eventId).not.toBe('youth_surety_grudge');
  const ev2 = at(t, due2 + SURETY_RISE_WAIT)!;
  expect(ev2.eventId).toBe('youth_surety_grudge');
  expect(ev2.ctx.way).toBe('told');
  expect(EVENTS.youth_surety_grudge.text(t, ev2.ctx)).toContain("father's estate");
});

it('a friend you stood surety for rises and repays you: his voice, a favour owed, or his love', () => {
  const s = young();
  const f = friendOf(s);
  EVENTS.youth_surety.options[0].effect(s, { pid: f.id });
  s.stats.monthsPlayed += 18;
  iuventusMonthly(s);
  expect(['paid', 'cleared']).toContain(s.sflags.suretyWay);
  f.currentOffice = 'tribune_plebs';
  const ev = at(s, s.flags.suretyBackAt!)!;
  expect(ev.eventId).toBe('youth_surety_repaid');
  expect(EVENTS.youth_surety_repaid.text(s, ev.ctx)).toContain('tribune of the plebs');
  const opts = EVENTS.youth_surety_repaid.options;

  s.player.influence = 0;
  const cap = influenceCap(s);
  opts[0].effect(s, ev.ctx);
  expect(s.player.influence).toBe(Math.min(REPAY_INF, cap));

  f.opinion = 0;
  expect(opts[1].blocked!(s, ev.ctx)).toBeNull();
  opts[1].effect(s, ev.ctx);
  expect(bonded(s, f.id, 'beneficium')).toBe(true);
  expect(f.opinion).toBe(REPAY_BOND_OPINION);
  expect(opts[1].blocked!(s, ev.ctx)).toBeTruthy();

  f.opinion = 0;
  const dig = s.people[s.playerId].dignitas;
  opts[2].effect(s, ev.ctx);
  expect(f.opinion).toBe(REPAY_FRIEND_OPINION);
  expect(s.people[s.playerId].dignitas).toBe(dig + REPAY_DIG);
});

it('the heir does not inherit his father\'s actress or his father\'s friend; a dead friend comes back to no one', () => {
  const s = young();
  const f = friendOf(s);
  EVENTS.youth_love.options[0].effect(s, { name: 'Arbuscula' });
  EVENTS.youth_surety.options[1].effect(s, { pid: f.id });
  const heir = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.id !== f.id && p.gender === 'm')!;
  heir.exiled = false;
  s.playerId = heir.id;
  iuventusMonthly(s);
  for (const k of ['youthLoveName', 'youthLoveWay', 'suretyOwed', 'suretyWay', 'youthBy']) expect(s.sflags[k]).toBeUndefined();
  expect(s.flags.youthLoveAfterAt).toBeUndefined();
  expect(s.flags.suretyBackAt).toBeUndefined();

  const t = young();
  const f2 = friendOf(t);
  EVENTS.youth_surety.options[1].effect(t, { pid: f2.id });
  f2.alive = false;
  expect(at(t, t.flags.suretyBackAt!)?.eventId).not.toBe('youth_surety_grudge');
  expect(t.flags.suretyBackAt).toBeUndefined();
});
