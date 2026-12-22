import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { exileNpc, scheduleTrial } from '../src/engine/courts';
import { exilesOf, markExiled, reditusMonthly, SALE_PRICE, GIVE, SHUN, AGAIN } from '../src/engine/reditus';
import type { GameState, Person } from '../src/engine/types';
import { age } from '../src/engine/util';

function setup(scenario = 'social', seed = 7): { s: GameState; foe: Person } {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario });
  s.pending = []; s.player.inRome = true; s.player.money = 50_000; s.people[s.playerId].senator = true;
  const foe = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.senator && !p.exiled && p.familyId !== s.playerFamilyId && age(s, p) >= 30 && age(s, p) <= 55)!;
  return { s, foe };
}
const drive = (s: GameState, id: string, n = 400) => { for (let k = 0; k < n && !s.pending.some((e) => e.eventId === id); k++) { s.stats.monthsPlayed++; reditusMonthly(s); } return s.pending.find((e) => e.eventId === id); };
const trial = (s: GameState) => s.player.trial; // read afresh (TS narrows s.player.trial after we clear it)
const opt = (id: string, label: string) => EVENTS[id].options.find((o) => o.label.startsWith(label))!;

it('your prosecution sends him away, his farm goes under the spear, and he comes home to find it yours', () => {
  const { s, foe } = setup();
  scheduleTrial(s, { charge: 'repetundae', prosecutorId: s.playerId, defendantId: foe.id, playerRole: 'prosecutor', strength: 60 });
  reditusMonthly(s);
  expect(s.sflags.reditusDock).toBe(`${foe.id}|repetundae`);
  // the verdict: condemned (as resolveTrial does on a win)
  s.player.trial = undefined; exileNpc(s, foe);
  const sale = drive(s, 'reditus_sale', 10);
  expect(exilesOf(s).map((k) => k.id)).toContain(foe.id);
  expect(sale?.ctx.pid).toBe(foe.id);
  const money = s.player.money, props = s.player.properties.length;
  opt('reditus_sale', 'Bid').effect(s, sale!.ctx);
  expect(s.player.money).toBe(money - SALE_PRICE);
  expect(s.player.properties.length).toBe(props + 1);
  s.pending = [];
  // recalled by the people (npc.ts does this silently)
  foe.exiled = false; delete foe.exiledUntil;
  const home = drive(s, 'reditus_home');
  expect(home?.ctx.kind).toBe('lex');
  expect(home?.ctx.charge).toBe('repetundae');
  const give = opt('reditus_home', 'Give him back');
  expect(give.blocked!(s, home!.ctx)).toBeNull();
  const op = foe.opinion;
  give.effect(s, home!.ctx);
  expect(s.player.properties.length).toBe(props);
  expect(foe.opinion).toBe(Math.min(100, op + GIVE.opinion));
  expect(exilesOf(s).length).toBe(0);
});

it('a failed prosecution is not remembered; a man who comes home can be charged again or shunned', () => {
  const { s, foe } = setup('social', 11);
  scheduleTrial(s, { charge: 'ambitus', prosecutorId: s.playerId, defendantId: foe.id, playerRole: 'prosecutor', strength: 40 });
  reditusMonthly(s);
  s.player.trial = undefined; // acquitted
  reditusMonthly(s);
  expect(exilesOf(s).length).toBe(0);
  expect(s.sflags.reditusDock).toBeUndefined();
  // a man you did exile comes home: charge him again
  markExiled(s, foe.id, 'ambitus', s.year - 12);
  const home = drive(s, 'reditus_home');
  expect(home?.ctx.yrs).toBe(12);
  expect(opt('reditus_home', 'Give him back').hidden!(s, home!.ctx)).toBe(true);
  const pop = s.player.popularity, rel = s.families[foe.familyId].relation;
  opt('reditus_home', 'Charge him again').effect(s, home!.ctx);
  expect(trial(s)?.defendantId).toBe(foe.id);
  expect(trial(s)?.playerRole).toBe('prosecutor');
  expect(s.player.popularity).toBe(Math.max(0, pop + AGAIN.pop));
  expect(s.families[foe.familyId].relation).toBe(Math.max(-100, rel + AGAIN.house));
  // shunned instead (another game): his house remembers, and he may strike
  const b = setup('social', 12);
  markExiled(b.s, b.foe.id, 'vis', b.s.year - 10);
  const h2 = drive(b.s, 'reditus_home')!;
  const r2 = b.s.families[b.foe.familyId].relation;
  opt('reditus_home', 'Stay away').effect(b.s, h2.ctx);
  expect(b.s.families[b.foe.familyId].relation).toBe(Math.max(-100, r2 + SHUN.house));
});

it('Caesar restores the condemned in 49 BC', () => {
  const { s, foe } = setup('catiline', 5);
  exileNpc(s, foe);
  markExiled(s, foe.id, 'ambitus', -52);
  s.year = -49; s.month = 11; s.era = 'civil_war';
  s.sflags.cwRebel = Object.values(s.people).find((p) => p.hist === 'caesar')!.id; // R536: his war
  reditusMonthly(s);
  expect(foe.exiled).toBe(false);
  expect(s.flags.reditusAmnesty).toBe(1);
  const home = drive(s, 'reditus_home');
  expect(home?.ctx.kind).toBe('venia');
});

it('a new emperor recalls the exiles, and no court will hear a new charge', () => {
  const { s, foe } = setup('trajan', 3);
  s.pending = [];
  const first = s.princepsId!;
  reditusMonthly(s);
  expect(s.sflags.reditusReign).toBe(first);
  exileNpc(s, foe);
  markExiled(s, foe.id, 'maiestas', s.year - 2);
  const heir = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== foe.id && p.id !== first && p.familyId !== s.playerFamilyId)!;
  s.princepsId = heir.id;
  reditusMonthly(s);
  expect(foe.exiled).toBe(false);
  // he may be at the gate in the very month of the recall (a 50% roll), or in a later one
  const home = s.pending.find((e) => e.eventId === 'reditus_home') ?? (() => { s.pending = []; return drive(s, 'reditus_home'); })();
  expect(home?.ctx.kind).toBe('princeps');
  expect(home?.ctx.nova).toBe(1);
  expect(opt('reditus_home', 'Charge him again').blocked!(s, home!.ctx)).toMatch(/forbidden/);
});

it('the man you shunned lays a charge against you', () => {
  const { s, foe } = setup('social', 21);
  foe.opinion = -60;
  s.sflags.reditusFoe = `${foe.id}|0|lex`;
  s.flags.reditusFoeAt = s.stats.monthsPlayed;
  s.player.repetundaeRisk = 40;
  const ev = drive(s, 'reditus_strike', 60);
  expect(ev?.ctx.mode).toBe('charge');
  expect(ev?.ctx.charge).toBe('repetundae');
  opt('reditus_strike', 'Answer the charge').effect(s, ev!.ctx);
  expect(trial(s)?.playerRole).toBe('defendant');
  expect(trial(s)?.prosecutorId).toBe(foe.id);
  expect(s.sflags.reditusFoe).toBeUndefined();
});
