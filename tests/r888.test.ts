// Action points that are kept, things that cost different amounts, more put into a thing, and the road of a life (R888).
import { expect, it, describe } from 'vitest';
import { ACTIONS, actionBlocked, performAction, pushedOdds } from '../src/engine/actions';
import { ROADS, ROAD_KEYS, TURNS, OFFERS } from '../src/data/vocatio';
import { apOf, BANK, BOY_MONTH, MONTH, points, PUSH, wouldLose } from '../src/engine/puncta';
import { leans, leaveRoad, roadSteps, takeRoad, vocatioMonthly } from '../src/engine/vocatio';
import { vocOf } from '../src/engine/vocatioState';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { runFocus } from '../src/engine/focus';
import { endMonth } from '../src/engine/turn';
import { passMonth, openStreet } from '../src/engine/vicus';
import { onStreet } from '../src/engine/vicusState';
import { answerDay, dayOf, dealDays, wayShut } from '../src/engine/noti';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const man = (seed = 7, over: object = {}): GameState => { const s = createNewGame({ seed, praenomen: 'Gaius', nomen: 'Gavius', background: 'nobilis', scenario: 'hannibal', ...over } as never); s.pending = []; return s; };
const act = (id: string) => ACTIONS.find((a) => a.id === id)!;
const aged = (s: GameState, n: number) => { player(s).birthYear = s.year - n; };

describe('the bank', () => {
  it('keeps what is not used, up to its measure', () => {
    const s = man(); s.player.actionsLeft = 3; delete s.player.focus; endMonth(s, 'abstain');
    expect(s.player.actionsLeft).toBe(3 + MONTH);
    s.pending = []; s.player.actionsLeft = BANK - 1; expect(points(wouldLose(s))).toBe(4); endMonth(s, 'abstain'); expect(s.player.actionsLeft).toBe(BANK);
  });
  it('charges by the size of the thing, and says so', () => {
    const s = man(); expect(points(apOf(s, act('befriend')))).toBe(1); expect(points(apOf(s, act('rest')))).toBe(2); expect(points(apOf(s, act('plead_case')))).toBe(3); expect(points(apOf(s, act('purple_bid')))).toBe(6);
    s.player.actionsLeft = 0.5; expect(actionBlocked(s, act('rest'))).toBe('Not enough action points: it takes 2, and you have 1.');
    s.player.actionsLeft = 4; s.player.stress = 30; performAction(s, 'rest'); expect(s.player.actionsLeft).toBe(3);
  });
  it('the prices are of things that exist', () => { const all = new Set(ACTIONS.map((a) => a.id)); for (const r of ROAD_KEYS) for (const id of [...ROADS[r].acts, ...ROADS[r].way]) expect(all.has(id), id).toBe(true); });
  it('more put into it makes it likelier, and costs it', () => {
    const s = man(); const a = act('study_rhetoric'), p = a.odds!(s)!; expect(pushedOdds(s, a, undefined, 1)!).toBeCloseTo(Math.min(0.9, p + PUSH));
    s.player.actionsLeft = 6; performAction(s, 'study_rhetoric', undefined, 2); expect(s.player.actionsLeft).toBe(3); expect(a.odds!(s)).toBeLessThan(0.9);
  });
  it('a routine leaves alone what is kept from it', () => { const s = man(); s.player.focus = 'study'; s.player.reserve = 3; s.player.actionsLeft = 5; runFocus(s); expect(s.player.actionsLeft).toBeGreaterThanOrEqual(3); expect(s.player.actionsLeft).toBeLessThan(5); });
});

describe('the road', () => {
  it('the war turns him first, when there is one', () => {
    const s = man(); aged(s, 12); vocatioMonthly(s); s.voc!.last = -5; s.pending = []; s.world.wars = [{ id: 'w', name: 'A war', province: 'gallia', enemyStrength: 50, startedYear: s.year, progress: 0, severity: 2 } as never];
    s.player.inRome = true; aged(s, 20); vocatioMonthly(s);
    const id = s.pending[0]?.eventId.replace('voc_', ''); expect(TURNS.find((t) => t.id === id)?.war).toBe(1);
    resolveEvent(s, 0); expect(s.voc!.to).toBe(TURNS.find((t) => t.id === id)!.ways[0].to);
    vocatioMonthly(s); expect(s.pending[0].eventId).toBe(`voc_offer_${TURNS.find((t) => t.id === id)!.ways[0].to}`); resolveEvent(s, 0); expect(vocOf(s)!.road).toBeTruthy();
  });
  it('what belongs to it is cheaper, the way in is free once, and a step pays', () => {
    const s = man(); s.player.actionsLeft = 4; const was = apOf(s, act('train_arms')); takeRoad(s, 'arms'); expect(s.player.actionsLeft).toBe(7);
    expect(apOf(s, act('train_arms'))).toBe(0); player(s).health = 90; performAction(s, 'train_arms'); expect(s.player.actionsLeft).toBe(7); expect(apOf(s, act('train_arms'))).toBe(was - 0.5);
    player(s).stats.martial = roadSteps(s)!.steps[0].goal; const d = s.player.actionsLeft; vocatioMonthly(s); expect(roadSteps(s)!.at).toBe(1); expect(s.player.actionsLeft).toBe(d + 3); expect(vocOf(s)!.news).toContain('+6 action points');
  });
  it('he may take another, and it costs him a month', () => { const s = man(); takeRoad(s, 'forum'); s.player.actionsLeft = 4; expect(leaveRoad(s, 'trade')).toBe(true); expect(s.player.actionsLeft).toBe(1); expect(vocOf(s)!.road).toBe('trade'); expect(leaveRoad(s, 'arms')).toBe(false); });
  it('every road can be come to, and every day has its answers', () => {
    for (const r of ROAD_KEYS) { expect(TURNS.filter((t) => t.ages[0] < 14 && t.ways.some((w) => w.to === r)).length).toBeGreaterThan(2); expect(OFFERS[r].text.length).toBeLessThan(520); expect(EVENTS[`voc_offer_${r}`]).toBeTruthy(); }
    for (const t of TURNS) { expect(new Set(t.ways.map((w) => w.to)).size).toBe(t.ways.length); expect(t.text.length).toBeLessThan(420); }
  });
});

it('a boyhood on the street: he saves from month to month, is turned, and is asked at fifteen', () => {
  const s = createNewGame({ seed: 11, praenomen: 'Gaius', nomen: 'Gavius', background: 'plebs', scenario: 'hannibal', startAge: 8 } as never); s.pending = [];
  openStreet(s); expect(onStreet(s)).toBeTruthy(); s.player.actionsLeft = 2; s.player.focus = 'boy_school';
  const seen: string[] = []; let n = 0, first = true;
  while (player(s).alive && s.year - player(s).birthYear < 16 && n++ < 200) {
    while (s.pending.length) { seen.push(s.pending[0].eventId); const e = EVENTS[s.pending[0].eventId]; const i = e.options.findIndex((o) => !o.blocked?.(s, s.pending[0].ctx)); resolveEvent(s, Math.max(0, i)); }
    if (!onStreet(s)) break; const was = s.player.actionsLeft, r = passMonth(s); if (first && r.months) { expect(s.player.actionsLeft).toBe(Math.min(BANK, was + BOY_MONTH)); first = false; } expect(s.player.actionsLeft).toBeLessThanOrEqual(BANK + 6);
  }
  const voc = seen.filter((x) => x.startsWith('voc_')); expect(voc.filter((x) => !x.startsWith('voc_offer')).length).toBeGreaterThanOrEqual(2); expect(voc.some((x) => x.startsWith('voc_offer')), voc.join()).toBe(true); expect(vocOf(s)?.road).toBeTruthy(); expect(leans(s).length).toBeGreaterThan(0);
});

it('a boy can try harder at what may go wrong in his street, for points', () => {
  const s = createNewGame({ seed: 5, praenomen: 'Gaius', nomen: 'Gavius', background: 'plebs', scenario: 'hannibal', startAge: 8 } as never); s.pending = []; const v = openStreet(s)!; let n = 0;
  for (let k = 0; k < 20 && !n; k++) { dealDays(s); for (const a of v.noti?.now ?? []) { const i = dayOf(a.id).ways.findIndex((w) => w.p !== undefined && !wayShut(s, w)); if (a.r || i < 0) continue; s.player.actionsLeft = 3; answerDay(s, a.id, i, 2); expect(s.player.actionsLeft).toBe(1); n++; break; } s.pending = []; passMonth(s); s.pending = []; }
  expect(n).toBe(1);
});
