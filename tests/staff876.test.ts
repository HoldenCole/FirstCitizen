// R876: life in a general's tent (engine/tabernaculum.ts): who may go and when, what he does there, what becomes of him if the
// general goes, and the post that comes sooner to a man whom the army knows.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { ACTIONS, actionBlocked, actionShown, performAction, upkeepPerMonth } from '../src/engine/actions';
import { isWard, togaScene } from '../src/engine/childState';
import { studied } from '../src/engine/education';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { quitService } from '../src/engine/exsiliumState';
import { migrate } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { placeOf } from '../src/engine/place';
import { npcGovernors } from '../src/engine/provstate';
import { liveSpots } from '../src/engine/ring';
import { tabMonthly } from '../src/engine/tabernaculum';
import { armyName, hisGeneral } from '../src/engine/tabernaculumState';
import { endMonth } from '../src/engine/turn';
import type { Background, GameState } from '../src/engine/types';
import { DUTIES, HANDS, NAME_IS, TENT_AGE } from '../src/data/tabernaculum';

const act = (id: string) => ACTIONS.find((a) => a.id === id)!;
const open = (s: GameState, id: string): boolean => actionShown(s, act(id)) && !actionBlocked(s, act(id));
const start = (age: number, alone = true, bg: Background = 'plebs', scenario = 'gracchi'): GameState => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Duillius', background: bg, scenario, seed: 77, startAge: age, ...(alone ? { origin: { alone: 'fever' as const, took: 'shop' as const } } : {}) }); s.people[s.playerId].birthYear = s.year - age; s.people[s.playerId].birthMonth = 0; s.pending = []; return s; };
/** He asks until somebody says yes. */
const sent = (s: GameState): GameState => { for (let k = 0; k < 60 && !s.player.aide; k++) { s.player.actionsLeft = 4; performAction(s, 'contubernium', act('contubernium').arg!.options(s)[0].value); } expect(s.player.aide).toBeTruthy(); return s; };
const inTent = (age: number, alone = true, bg: Background = 'plebs'): GameState => { const s = sent(start(age, alone, bg)); s.pending = []; return s; };
const offer = (s: GameState): string[] => { s.pending = [{ eventId: 'tab_locus', ctx: {} }]; return EVENTS.tab_locus.options.filter((o) => !o.hidden?.(s, {})).map((o) => o.labelFn!(s, {})); };
const take = (s: GameState, word: RegExp): string => { s.pending = [{ eventId: 'tab_locus', ctx: {} }]; const i = EVENTS.tab_locus.options.findIndex((o) => !o.hidden?.(s, {}) && word.test(o.labelFn!(s, {}))); return resolveEvent(s, i); };

describe('going out to a general', () => {
  it('is open to a boy with nobody at twelve, and to nobody else before seventeen', () => {
    expect(open(start(12), 'contubernium')).toBe(true);
    expect(open(start(11), 'contubernium')).toBe(false);
    expect(actionShown(start(12, false), act('contubernium'))).toBe(false);
    expect(actionShown(start(16, false), act('contubernium'))).toBe(false);
    expect(open(start(17, false), 'contubernium')).toBe(true);
  });
  it('sends him to a real general in a real province, out of Rome, and stops his lessons', () => {
    const s = start(12); s.player.schooling = { course: 'letters', months: 2, startedYear: s.year } as never;
    sent(s);
    expect(npcGovernors(s)[s.player.aide!.province].id).toBe(s.player.aide!.general);
    expect([s.player.inRome, s.player.schooling, placeOf(s).kind, placeOf(s).prov]).toEqual([false, undefined, 'staff', s.player.aide!.province]);
    expect(s.pending.map((e) => e.eventId)).toEqual(['tab_advent']);
    expect(s.flags.tab_abc).toBe(4); // half of Letters is half of the secretary's lessons
    expect(upkeepPerMonth(s)).toBe(0);
    const again = migrate(JSON.parse(JSON.stringify(s)));
    expect([again.player.inRome, again.player.aide]).toEqual([false, s.player.aide]);
  });
  it('leaves a boy in the tent only what can be done there, and gives every deed a place', () => {
    const s = inTent(12), ids = ACTIONS.filter((a) => actionShown(s, a)).map((a) => a.id).sort();
    expect(ids).toEqual(['rest', 'tent_home', 'tent_learn', 'tent_serve']);
    expect(liveSpots(s).size).toBeGreaterThan(0);
  });
});

describe('the work, and the name', () => {
  it('is once a month, and the army remembers it', () => {
    const s = inTent(17); s.player.actionsLeft = 4;
    const was = armyName(s); performAction(s, 'tent_serve', 'equi');
    expect(armyName(s)).toBeGreaterThan(was);
    expect(actionBlocked(s, act('tent_serve'))).toMatch(/this month/);
  });
  it('asks nobody to read who cannot, and teaches him', () => {
    const s = inTent(12), duty = () => act('tent_serve').arg!.options(s).map((o) => o.value);
    s.player.diplomas = []; delete s.flags.tab_abc;
    expect(duty()).toEqual(DUTIES.filter((d) => !d.read && !d.from).map((d) => d.id));
    for (let i = 0; i < 8; i++) { s.player.actionsLeft = 4; performAction(s, 'tent_learn', 'scriba'); }
    expect(studied(s, 'letters')).toBe(true);
    expect(duty()).toContain('litterae');
    expect(duty()).not.toContain('exploratio');
    expect(HANDS.length).toBe(5);
  });
  it('gives him a charge at 45, whose odds are better and which pays', () => {
    const s = inTent(17); s.flags.tab_name = NAME_IS.charge; s.flags.tab_at = -1e6;
    const odds = (): string => act('tent_serve').arg!.options(s).find((o) => o.value === 'horrea')!.detail!.match(/(\d+)%/)![1];
    const was = Number(odds());
    tabMonthly(s); expect(s.pending[0].eventId).toBe('tab_munus');
    const cash = s.player.money; resolveEvent(s, 1);
    expect(Number(odds())).toBeGreaterThan(was);
    tabMonthly(s); expect(s.player.money).toBe(cash + NAME_IS.pay);
  });
});

describe('a post sooner', () => {
  it('comes of asking from 60, and is offered at 100', () => {
    const s = inTent(17); s.player.actionsLeft = 4;
    expect(actionBlocked(s, act('tent_ask'))).toMatch(/of 60/);
    s.flags.tab_name = 60; const low = act('tent_ask').odds!(s)!; s.flags.tab_name = 90;
    expect(act('tent_ask').odds!(s)!).toBeGreaterThan(low);
    s.flags.tab_name = 100; s.flags.tab_did_munus = 1; s.flags.tab_at = -1e6; tabMonthly(s);
    expect(s.pending.map((e) => e.eventId)).toEqual(['tab_locus']);
  });
  it('makes him a military tribune before the vote would, and it counts', () => {
    const s = inTent(17); s.flags.tab_name = 100; const gen = s.player.aide!.general;
    expect(take(s, /tribune/)).toMatch(/You are a military tribune/);
    expect([s.player.aide, s.player.staffPost?.role, s.player.staffPost?.governorId, s.player.inRome]).toEqual([undefined, 'tribune', gen, false]);
    expect(s.people[s.playerId].offices.map((o) => o.office)).toEqual(['military_tribune']);
  });
  it('or a centurion, or sends him home with a letter', () => {
    const s = inTent(17); s.flags.tab_name = 100; s.people[s.playerId].stats.martial = 8;
    take(s, /ranks/); expect([s.player.soldier?.rank, s.player.aide, s.player.inRome]).toEqual([3, undefined, false]);
    const h = inTent(17); h.flags.tab_name = 100; const fam = hisGeneral(h)!.familyId, was = h.families[fam].relation;
    take(h, /letter/); expect([h.player.inRome, h.player.aide]).toEqual([true, undefined]); expect(h.families[fam].relation).toBeGreaterThan(was);
  });
  it('does not make an officer of a man who was a slave, nor a soldier of a lord', () => {
    const f = inTent(17); f.sflags.background = 'libertus';
    expect(offer(f).join()).not.toMatch(/tribune|ranks/);
    expect(offer(inTent(17, true, 'patrician')).join()).not.toMatch(/ranks/);
    expect(offer(inTent(17, true, 'patrician')).join()).toMatch(/tribune/);
  });
  it('gives a boy whom the army knows his toga at fourteen, and any other at sixteen, in the camp', () => {
    const s = inTent(14); s.flags.tab_did_munus = 1; s.flags.tab_at = -1e6;
    expect(togaScene(s)).toBe('tab_toga');
    s.flags.tab_name = 100; tabMonthly(s); expect(s.pending[0].eventId).toBe('tab_toga'); resolveEvent(s, 0);
    expect([isWard(s), !!s.player.aide, s.player.ambition?.id]).toEqual([false, true, 'ex_nihilo']);
    expect(actionShown(s, act('tent_ask'))).toBe(true);
    const slow = inTent(15); let toga = 0;
    for (let m = 0; m < 16 && isWard(slow); m++) { if (!slow.player.aide) break; slow.flags.tab_name = 0; endMonth(slow); while (slow.pending.length) { if (slow.pending[0].eventId === 'tab_toga') toga++; const o = EVENTS[slow.pending[0].eventId].options.map((x, i) => (x.hidden?.(slow, slow.pending[0].ctx) || x.blocked?.(slow, slow.pending[0].ctx) ? -1 : i)).filter((i) => i >= 0); resolveEvent(slow, o[o.length - 1] ?? 0); } }
    if (slow.player.aide) { expect(toga).toBe(1); expect(isWard(slow)).toBe(false); }
    expect(TENT_AGE.toga).toBe(14);
  });
});

describe('when the general goes', () => {
  it('he may go home, or serve the next one and keep his name', () => {
    const s = inTent(17); s.flags.tab_name = 30; hisGeneral(s)!.alive = false;
    tabMonthly(s); expect(s.pending.map((e) => e.eventId)).toEqual(['tab_finis']);
    resolveEvent(s, 0); expect([s.player.inRome, s.player.aide, armyName(s)]).toEqual([true, undefined, 30]);
  });
  it('and a sentence, or the throne, takes him out of the tent', () => {
    const s = inTent(17); expect(quitService(s)).toMatch(/tent/); expect(s.player.aide).toBeUndefined();
    const h = inTent(17); h.player.actionsLeft = 4; performAction(h, 'tent_home'); expect([h.player.inRome, h.player.aide]).toEqual([true, undefined]);
    expect(h.player.houseHistory.at(-1)).toMatch(/returned from service as/);
  });
  it('keeps every line whole', () => {
    const lines = [...DUTIES.flatMap((d) => [d.name, d.say, ...d.yes, ...d.no]), ...HANDS.flatMap((h) => [h.name, h.say, ...h.line])];
    expect(new Set(lines).size).toBe(lines.length);
    for (const l of lines) expect(l).not.toMatch(/undefined|\{|!!|  /);
  });
});
