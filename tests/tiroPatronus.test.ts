import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/tiroPatronus';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { candidateScore } from '../src/engine/elections';
import { player } from '../src/engine/util';
import {
  tiroPatronusMonthly, patron, candidates, TASKS, TAKE, ASK_AGAIN, seasonKey, commendGain, letterStanding, letterInfluence,
  STAND_BY, FUNERAL, T, notesOdds, TIRO_END,
} from '../src/engine/tiroPatronus';
import type { GameState, Person } from '../src/engine/types';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const IDS = ['tiro_pick', 'tiro_commend', 'tiro_graduate', 'tiro_funeral', 'tiro_exile', ...TASKS.map((t) => t.id)];

/** The default start: a young knight of sixteen in 140 BC, at home in Rome, nothing waiting. */
function game(seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'novus', seed, scenario: 'gracchi' });
  s.pending = []; s.player.inRome = true;
  return s;
}
/** A month passes (only this module's hook runs). */
function tick(s: GameState): void {
  s.stats.monthsPlayed++; s.month = (s.month + 1) % 12; if (s.month === 0) s.year++;
  tiroPatronusMonthly(s);
}
/** Take the first man offered. */
function take(s: GameState): Person {
  tiroPatronusMonthly(s);
  const e = s.pending[0];
  expect(e?.eventId).toBe('tiro_pick');
  EVENTS.tiro_pick.options[0].effect(s, e.ctx);
  s.pending = [];
  return patron(s)!;
}

it('in the first month after the toga, named great men offer to take the young knight; he chooses one', () => {
  const s = game();
  tiroPatronusMonthly(s);
  const e = s.pending[0];
  expect(e?.eventId).toBe('tiro_pick');
  const m0 = s.people[String(e.ctx.m0)];
  expect(m0.senator && m0.offices.some((o) => o.office === 'consul' || o.office === 'praetor')).toBe(true);
  const text = EVENTS.tiro_pick.text(s, e.ctx);
  expect(text).toContain('oratory');
  expect(text).toContain(m0.nomen);
  const hint = EVENTS.tiro_pick.options[0].hint!(s, e.ctx);
  expect(hint).toContain(`His opinion +${TAKE.opinion}`); expect(hint).toContain(`+${TAKE.standing}`);
  const op = m0.opinion, st = s.player.standing[m0.faction], inf = s.player.influence;
  EVENTS.tiro_pick.options[0].effect(s, e.ctx);
  expect(patron(s)?.id).toBe(m0.id);
  expect(m0.opinion).toBe(Math.min(100, op + TAKE.opinion));
  expect(s.player.standing[m0.faction]).toBe(Math.min(100, st + TAKE.standing));
  expect(s.player.influence).toBe(inf + TAKE.influence);
  // an empty slot is hidden and blocked, for the bots
  expect(EVENTS.tiro_pick.options[2].hidden!(s, { o: 0 })).toBe(true);
  expect(EVENTS.tiro_pick.options[2].blocked!(s, { o: 0 })).toBeTruthy();
});

it('the man you have been following with the monthly action, the one who thinks best of you, is offered first', () => {
  const s = game(8);
  const men = candidates(s);
  const fan = men[men.length - 1];
  fan.opinion = 90;
  s.flags[`tiro${s.year}`] = 3;
  tiroPatronusMonthly(s);
  const e = s.pending[0];
  expect(e.ctx.m0).toBe(fan.id);
  expect(EVENTS.tiro_pick.text(s, e.ctx)).toContain('3 months at a great man\'s heels');
});

it('no offer for a ward, an exile, a man abroad or in the ranks, a senator, when a scene waits, or after AD 284; "not yet" waits a year', () => {
  const cases: ((s: GameState) => void)[] = [
    (s) => { s.sflags.ward = s.playerId; }, (s) => { player(s).exiled = true; }, (s) => { s.player.inRome = false; },
    (s) => { player(s).senator = true; }, (s) => { s.pending = [{ eventId: 'intro', ctx: {} }]; }, (s) => { s.year = TIRO_END + 16; player(s).birthYear = TIRO_END; },
    (s) => { player(s).birthYear = s.year - 24; },
  ];
  for (const f of cases) {
    const s = game(9); f(s);
    for (let k = 0; k < 6; k++) tiroPatronusMonthly(s);
    expect(s.pending.filter((e) => e.eventId === 'tiro_pick').length).toBe(0);
  }
  const s = game(9);
  tiroPatronusMonthly(s);
  EVENTS.tiro_pick.options[3].effect(s, s.pending[0].ctx); s.pending = [];
  for (let k = 0; k < ASK_AGAIN - 1; k++) { tick(s); expect(s.pending.length).toBe(0); }
  tick(s);
  expect(s.pending[0]?.eventId).toBe('tiro_pick');
});

it('a task each season, never two months running, none of the last three again, each naming the patron', () => {
  const s = game(11);
  const p = take(s);
  const got: { id: string; at: number; season: number }[] = [];
  for (let k = 0; k < 36; k++) {
    tick(s);
    const e = s.pending[0];
    if (e) {
      expect(e.ctx.pid).toBe(p.id);
      expect(EVENTS[e.eventId].text(s, e.ctx)).toContain(p.nomen);
      got.push({ id: e.eventId, at: s.stats.monthsPlayed, season: seasonKey(s) });
    }
    s.pending = [];
  }
  expect(got.length).toBeGreaterThanOrEqual(11);
  for (let i = 1; i < got.length; i++) {
    expect(got[i].at - got[i - 1].at).toBeGreaterThanOrEqual(2);
    expect(got[i].season).not.toBe(got[i - 1].season);
    expect(got.slice(Math.max(0, i - 3), i).map((g) => g.id)).not.toContain(got[i].id);
  }
  // the Republic's pool: a meeting of the people, never a reading
  expect(got.some((g) => g.id === 'tiro_t_reading')).toBe(false);
});

it('a task applies what its hint states, and a check shows the odds it rolls', () => {
  const s = game(12);
  const p = take(s);
  const ctx = { pid: p.id, o: 1 };
  s.player.stress = 50; p.opinion = 20;
  const hush = EVENTS.tiro_t_dinner.options[2];
  expect(hush.hint!(s, ctx)).toBe(`His opinion +${T.hush.opinion}; Stress −${-T.hush.stress}`);
  hush.effect(s, ctx);
  expect(p.opinion).toBe(20 + T.hush.opinion);
  expect(s.player.stress).toBe(50 + T.hush.stress);
  expect(EVENTS.tiro_t_notes.options[0].hint!(s, ctx)).toContain(`Learning check ${pct(notesOdds(s))}`);
  const before = p.opinion;
  const out = EVENTS.tiro_t_notes.options[0].effect(s, ctx);
  expect([before + T.notes.win, before + T.notes.lose]).toContain(p.opinion);
  expect(out).toContain(p.nomen);
});

it('his house endorses your first candidacy: the score the hint states is the score the election counts', () => {
  const s = game(13);
  const p = take(s);
  p.opinion = 50;
  s.year = -137; s.month = 2; // nineteen: a military tribune for next year
  s.player.candidacy = { office: 'military_tribune', year: s.year, effort: 0, spent: 0, endorsements: [] };
  tiroPatronusMonthly(s);
  const e = s.pending[0];
  expect(e?.eventId).toBe('tiro_commend');
  const g = commendGain(s);
  expect(g.score).toBeGreaterThan(0);
  expect(g.to).toBeGreaterThanOrEqual(g.from);
  expect(EVENTS.tiro_commend.options[0].hint!(s, e.ctx)).toContain(`score in the vote +${g.score} (your chance ${pct(g.from)} to ${pct(g.to)})`);
  const before = candidateScore(s, player(s), 'military_tribune').total;
  EVENTS.tiro_commend.options[0].effect(s, e.ctx);
  expect(s.player.candidacy.endorsements).toContain(p.familyId);
  expect(candidateScore(s, player(s), 'military_tribune').total - before).toBe(g.score);
  // only once in a life
  s.pending = []; s.month = 3;
  tiroPatronusMonthly(s);
  expect(s.pending.some((x) => x.eventId === 'tiro_commend')).toBe(false);
  // the escort to the Forum needs his warm opinion
  p.opinion = 10;
  expect(EVENTS.tiro_commend.options[1].blocked!(s, e.ctx)).toBeTruthy();
});

it('at twenty-four he lets you go with a letter: standing and influence by his opinion, as the hint states', () => {
  const s = game(14);
  const p = take(s);
  p.opinion = 50;
  player(s).birthYear = s.year - 24;
  s.player.influence = 0;
  tiroPatronusMonthly(s);
  const e = s.pending[0];
  expect(e?.eventId).toBe('tiro_graduate');
  const st = letterStanding(p), inf = letterInfluence(p);
  expect(st).toBe(5); expect(inf).toBe(8);
  expect(EVENTS.tiro_graduate.options[0].hint!(s, e.ctx)).toContain(`+${st}, Influence +${inf}`);
  const before = s.player.standing[p.faction];
  EVENTS.tiro_graduate.options[0].effect(s, e.ctx);
  expect(s.player.standing[p.faction]).toBe(Math.min(100, before + st));
  expect(s.player.influence).toBe(inf);
  // no more tasks after the letter
  s.pending = [];
  for (let k = 0; k < 12; k++) { tick(s); expect(s.pending.length).toBe(0); }
  expect(patron(s)?.id).toBe(p.id); // still your old patron, for his fate
});

it('when he dies you may speak at his funeral; when he is condemned you stand by him or step away; then the flag is cleared', () => {
  const s = game(15);
  const p = take(s);
  p.alive = false; p.deathYear = s.year;
  tiroPatronusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('tiro_funeral');
  expect(patron(s)).toBeUndefined();
  const d = player(s).dignitas;
  expect(EVENTS.tiro_funeral.options[1].hint!(s, s.pending[0].ctx)).toBe(`Dignitas +${FUNERAL.walk.dignitas}; his house +${FUNERAL.walk.house}`);
  EVENTS.tiro_funeral.options[1].effect(s, s.pending[0].ctx);
  expect(player(s).dignitas).toBe(d + FUNERAL.walk.dignitas);
  s.pending = [];
  // a new man can be found, as Cicero went from one Scaevola to the other
  for (let k = 0; k < 4 && !s.pending.length; k++) tick(s);
  expect(s.pending[0]?.eventId).toBe('tiro_pick');
  expect(EVENTS.tiro_pick.text(s, s.pending[0].ctx)).toContain('Since you lost');
  EVENTS.tiro_pick.options[0].effect(s, s.pending[0].ctx); s.pending = [];
  const q = patron(s)!;
  q.exiled = true;
  tiroPatronusMonthly(s);
  const e = s.pending[0];
  expect(e?.eventId).toBe('tiro_exile');
  expect(patron(s)).toBeUndefined();
  const foe = String(e.ctx.foe) as 'optimates' | 'populares';
  const before = s.player.standing[foe];
  EVENTS.tiro_exile.options[0].effect(s, e.ctx);
  expect(s.player.standing[foe]).toBe(Math.max(-100, before + STAND_BY.foes));
});

it('a new head of the house does not inherit his father\'s patron', () => {
  const s = game(16);
  take(s);
  s.sflags.tiroOf = 'p_someone_else';
  s.flags.tiroDone = 1;
  tiroPatronusMonthly(s);
  expect(s.sflags.tiroPatron === undefined || s.sflags.tiroOf === s.playerId).toBe(true);
  expect(s.flags.tiroDone).toBeUndefined();
});

it('guards: every option hinted with numbers, valid where the premise can vanish, and no dice in text or hints', () => {
  const s = game(17);
  const p = take(s);
  const son = Object.values(s.people).find((x) => x.alive && x.gender === 'm' && x.id !== p.id && x.id !== s.playerId)!;
  s.player.candidacy = { office: 'military_tribune', year: s.year, effort: 0, spent: 0, endorsements: [] };
  const ctx = { pid: p.id, o: 0, son: son.id, cand: son.id, office: 'praetor', m0: p.id, foe: 'populares', n: 3, fol: 0 };
  const TOUCHES = /\.(money|dignitas|popularity|influence|stress|health|clients|standing)\(/;
  const NAMES = '(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)';
  const DICE = new RegExp(`(?:^|[^\\w.])(?:fx\\.)?${NAMES}\\(s\\b|\\.${NAMES}\\)\\(s\\b|__vite_ssr_import_\\d+__\\.${NAMES}\\(s\\b`);
  for (const id of IDS) {
    const ev = EVENTS[id];
    expect(ev, id).toBeDefined();
    expect(ev.options.some((o) => !o.blocked?.(s, ctx)), `${id} has an open option`).toBe(true);
    for (const f of [ev.title, ev.text]) expect(DICE.test(String(f)), id).toBe(false);
    for (const o of ev.options) {
      expect(o.hint, `${id}: ${o.label}`).toBeDefined();
      for (const f of [o.hint, o.labelFn, o.blocked, o.hidden]) if (f) expect(DICE.test(String(f)), `${id}: ${o.label}`).toBe(false);
      if (TOUCHES.test(o.effect.toString())) expect(/\d/.test(o.hint!(s, ctx)), `${id}: ${o.label}`).toBe(true);
    }
    const src = ev.options.map((o) => String(o.effect) + String(o.hint ?? '')).join('\n') + String(ev.text);
    if (src.includes('candidacy!')) expect(ev.valid, id).toBeDefined();
    expect(typeof ev.text(s, ctx)).toBe('string');
  }
});
