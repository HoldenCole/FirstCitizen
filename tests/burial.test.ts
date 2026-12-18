import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/burial';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { endWar, fightBattle } from '../src/engine/military';
import { rel } from '../src/engine/religionState';
import { reigningPrinceps } from '../src/engine/court';
import { HIST_WARS } from '../src/data/histwars';
import { absMonth } from '../src/engine/courts';
import {
  burialMonthly, recentDefeat, ritesPietas, shakeOdds, CENOTAPH, CENOTAPH_LOYALTY, COOLDOWN, MARCH_LOYALTY, ORDER_LOYALTY, PRINCEPS_FROWN, RITES_LOYALTY, RITES_PIETAS, WINDOW,
} from '../src/engine/burial';
import type { GameState } from '../src/engine/types';

const setup = (seed: number, scenario = 'social') => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Caecina', background: 'nobilis', seed, scenario });
  s.people[s.playerId].birthYear = s.year - 40; s.pending = [];
  s.world.wars = [{ id: 'wb', name: 'the Cherusci', province: 'macedonia', enemyStrength: 95, startedYear: s.year, progress: 0, severity: 2 }];
  s.player.command = { province: 'macedonia', legions: 2, loyalty: 50, untilYear: s.year + 2, extorted: 0, war: 'wb', months: 6, campaign: { supply: 60, advance: 30 } } as unknown as GameState['player']['command'];
  s.player.money = 50_000;
  return s;
};
/** Fight until the legions lose (the odds are poor against a strong enemy). */
const lose = (s: GameState) => { for (let k = 0; k < 50; k++) { if (!fightBattle(s, 'aggressive', -0.5).won) return; } throw new Error('never lost'); };
const drive = (s: GameState, n = 200) => { for (let k = 0; k < n && !s.pending.length; k++) burialMonthly(s); return s.pending[0]; };

it('after a lost battle the centurions ask to bury the dead; the general who lays the turf wins his men', () => {
  const s = setup(11);
  expect(recentDefeat(s)).toBeUndefined();
  for (let k = 0; k < 200; k++) burialMonthly(s);
  expect(s.pending.length).toBe(0); // no defeat, no dead to bury
  lose(s);
  expect(recentDefeat(s)?.how).toBe('battle');
  expect(recentDefeat(s)?.enemy).toBe('the Cherusci');
  const ev = drive(s);
  expect(ev?.eventId).toBe('burial_field');
  expect(Number(ev.ctx.dead)).toBeGreaterThan(0);
  expect(EVENTS.burial_field.text(s, ev.ctx)).toContain('Macedonia');
  // handled: the same defeat is not offered twice, and the cooldown holds
  expect(recentDefeat(s)).toBeUndefined();
  s.pending = [];
  const loy = s.player.command!.loyalty, piety = rel(s).pietas, supply = s.player.command!.campaign!.supply;
  const out = EVENTS.burial_field.options[0].effect(s, ev.ctx);
  expect(s.player.command!.loyalty).toBe(Math.min(100, loy + RITES_LOYALTY));
  expect(rel(s).pietas).toBe(Math.min(100, piety + RITES_PIETAS));
  expect(s.player.command!.campaign!.supply).toBe(supply - 10);
  expect(out.toLowerCase()).toContain(`legions' loyalty +${RITES_LOYALTY}`);
  expect(s.sflags.burialChoice).toBe('rites');
  lose(s);
  for (let k = 0; k < 3; k++) burialMonthly(s);
  expect(s.pending.some((p) => p.eventId === 'burial_field')).toBe(false); // within the cooldown
  expect(COOLDOWN).toBeGreaterThan(WINDOW);
});

it('the dead go unclaimed after the window, and a priest who touches them is polluted', () => {
  const s = setup(12);
  lose(s);
  s.month += WINDOW + 1; if (s.month > 11) { s.month -= 12; s.year += 1; }
  expect(recentDefeat(s)).toBeUndefined();
  const p = setup(13);
  p.people[p.playerId].traits.push('augur');
  expect(ritesPietas(p)).toBeLessThan(0);
  expect(EVENTS.burial_field.text(p, { enemy: 'the Cherusci', how: 'battle', prov: 'macedonia', dead: 2000 })).toContain('an Augur');
  expect(EVENTS.burial_field.options[0].hint!(p, {})).toContain('a priest has touched the dead');
});

it('a war lost in your province, or a lost turning point of a great war, also leaves the dead on the field', () => {
  const s = setup(14);
  endWar(s, s.world.wars[0], false);
  expect(recentDefeat(s)?.how).toBe('war');
  // a war lost somewhere else is not yours to bury
  const o = setup(15);
  o.world.wars.push({ id: 'wx', name: 'the Lusitanians', province: 'hispania_ulterior', enemyStrength: 50, startedYear: o.year, progress: 0, severity: 1 });
  endWar(o, o.world.wars[1], false);
  expect(recentDefeat(o)).toBeUndefined();
  // a great war's turning point that went against you
  const h = setup(16);
  const def = HIST_WARS[0];
  const w = h.world.wars[0];
  w.hist = def.id; w.chapter = 1; w.chapterAt = absMonth(h);
  h.sflags[`hwc_${def.id}_${def.chapters[0].id}`] = 'lost';
  expect(recentDefeat(h)?.how).toBe('chapter');
  h.sflags[`hwc_${def.id}_${def.chapters[0].id}`] = 'won';
  expect(recentDefeat(h)).toBeUndefined();
});

it('marching on brings the dead back in a dream; pushing the hand away shows its odds', () => {
  const s = setup(17);
  lose(s);
  const ev = drive(s)!;
  s.pending = [];
  const loy = s.player.command!.loyalty;
  EVENTS.burial_field.options[3].effect(s, ev.ctx);
  expect(s.player.command!.loyalty).toBe(Math.max(0, loy + MARCH_LOYALTY));
  expect(s.sflags.burialChoice).toBe('left');
  s.stats.monthsPlayed = s.flags.burialDue!;
  s.player.command = undefined; // home again: the dream finds you anyway
  const d = drive(s)!;
  expect(d.eventId).toBe('burial_dream');
  expect(s.sflags.burialChoice).toBeUndefined();
  expect(EVENTS.burial_dream.options[1].hint!(s, d.ctx)).toContain(`${Math.round(shakeOdds(s) * 100)}%`);
  expect(EVENTS.burial_dream.options[2].blocked!(s, d.ctx)).toBeTruthy(); // no longer commanding there
  const money = s.player.money, stress = s.player.stress;
  EVENTS.burial_dream.options[0].effect(s, d.ctx);
  expect(s.player.money).toBe(money - 1500);
  expect(s.player.stress).toBe(Math.max(0, stress - 8));
});

it('a cenotaph costs money and the men\'s regard, and the bones come home to it later', () => {
  const s = setup(18);
  lose(s);
  const ev = drive(s)!;
  s.pending = [];
  const money = s.player.money, loy = s.player.command!.loyalty;
  EVENTS.burial_field.options[2].effect(s, ev.ctx);
  expect(s.player.money).toBe(money - CENOTAPH);
  expect(s.player.command!.loyalty).toBe(loy + CENOTAPH_LOYALTY);
  s.player.money = 100;
  expect(EVENTS.burial_field.options[2].blocked!(s, ev.ctx)).toBeTruthy();
  s.player.money = 50_000;
  s.stats.monthsPlayed = s.flags.burialDue!;
  s.player.inRome = false;
  for (let k = 0; k < 20; k++) burialMonthly(s);
  expect(s.pending.length).toBe(0); // the bones wait for you in Rome
  s.player.inRome = true; s.player.command = undefined;
  expect(drive(s)?.eventId).toBe('burial_bones');
  const pop = s.player.popularity;
  EVENTS.burial_bones.options[0].effect(s, s.pending[0].ctx);
  expect(s.player.popularity).toBe(Math.min(100, pop + 3));
});

it('ordering the burial keeps a priest clean; in the Republic the men who dug the graves come to your door', () => {
  const s = setup(19);
  lose(s);
  const ev = drive(s)!;
  s.pending = [];
  const loy = s.player.command!.loyalty;
  EVENTS.burial_field.options[1].effect(s, ev.ctx);
  expect(s.player.command!.loyalty).toBe(loy + ORDER_LOYALTY);
  expect(s.sflags.burialChoice).toBeUndefined(); // no consequence to come
  const r = setup(20);
  lose(r);
  const e2 = drive(r)!;
  r.pending = [];
  EVENTS.burial_field.options[0].effect(r, e2.ctx);
  r.stats.monthsPlayed = r.flags.burialDue!;
  r.player.inRome = true; r.player.command = undefined;
  expect(drive(r)?.eventId).toBe('burial_veterans');
  const cl = r.player.clients;
  EVENTS.burial_veterans.options[0].effect(r, r.pending[0].ctx);
  expect(r.player.clients).toBe(cl + 6);
});

it('under an emperor the Princeps frowns on a general who handles the dead, and writes to say so', () => {
  const s = setup(21, 'trajan');
  const pr = reigningPrinceps(s)!;
  expect(pr).toBeTruthy();
  lose(s);
  const ev = drive(s)!;
  expect(EVENTS.burial_field.text(s, ev.ctx)).toContain('Germanicus');
  expect(EVENTS.burial_field.options[0].hint!(s, ev.ctx)).toContain(`the Princeps' opinion −${PRINCEPS_FROWN}`);
  s.pending = [];
  const op = pr.opinion;
  EVENTS.burial_field.options[0].effect(s, ev.ctx);
  expect(pr.opinion).toBe(Math.max(-100, op - PRINCEPS_FROWN));
  s.stats.monthsPlayed = s.flags.burialDue!;
  const l = drive(s)!;
  expect(l.eventId).toBe('burial_palatine');
  const op2 = pr.opinion;
  EVENTS.burial_palatine.options[1].effect(s, l.ctx);
  expect(pr.opinion).toBe(Math.min(100, op2 + 6));
});

it('every burial choice states its numbers, and every event leaves an open choice', () => {
  const s = setup(22);
  s.player.money = 0;
  const c = { enemy: 'the Cherusci', how: 'battle', prov: 'macedonia', dead: 2000, pr: '' };
  for (const id of ['burial_field', 'burial_dream', 'burial_palatine', 'burial_veterans', 'burial_bones']) {
    const e = EVENTS[id];
    for (const o of e.options) expect(/\d/.test(o.hint!(s, c)), `${id}: ${o.label}`).toBe(true);
    expect(e.options.some((o) => !o.blocked?.(s, c)), id).toBe(true);
  }
});
