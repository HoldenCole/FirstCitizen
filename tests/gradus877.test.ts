// Actions that change with a man's years (R877): seven to eleven, twelve to fifteen, sixteen to twenty by stages, and from fifty-five.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { ACTIONS, actionBlocked, actionName, actionShown, performAction } from '../src/engine/actions';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { endMonth } from '../src/engine/turn';
import { gradusMonthly, LEARNS_TO, teachOdds, theSon } from '../src/engine/gradus';
import { inStages, laterOn, partGiven, partSon, stagesLeft } from '../src/engine/gradusState';
import { CHILD_ACTIONS, guardianOf, isWard } from '../src/engine/childState';
import { everyDeed } from '../src/engine/ring';
import { BIRD, DOOR_QUARRELS, ORDER, PARTS, STAGES, SWIM_OF, TEACH } from '../src/data/gradus';
import { player } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';

const life = (startAge: number, background = 'patrician', seed = 5): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Duillius', background, scenario: 'gracchi', seed, startAge } as never);
const at = (s: GameState, years: number): GameState => { player(s).birthYear = s.year - years; return s; };
const shown = (s: GameState): string[] => ACTIONS.filter((a) => actionShown(s, a)).map((a) => a.id);
const name = (s: GameState, id: string): string => actionName(s, ACTIONS.find((a) => a.id === id)!);
/** Do it, whatever the month, and clear what it opened. */
const go = (s: GameState, id: string, arg?: string): string => { s.player.actionsLeft = 3; return performAction(s, id, arg); };
const old = (years = 58): GameState => { const s = at(life(17), years); s.pending = []; return s; };
const son = (s: GameState, years = 24): Person => { const p = Object.values(s.people).find((x) => x.id !== s.playerId && x.gender === 'm' && x.alive && x.familyId !== s.playerFamilyId)!; Object.assign(p, { familyId: s.playerFamilyId, birthYear: s.year - years, fatherId: s.playerId, exiled: undefined }); p.stats.stewardship = 5; player(s).childrenIds.push(p.id); return p; };

describe('a boy of seven and a boy of twelve', () => {
  it('has other things to do at each age, and the list is no longer for it', () => {
    const s = life(8); s.pending = [];
    expect(isWard(s)).toBe(true);
    const small = shown(s);
    expect(small).toContain('child_bird'); expect(small).not.toContain('child_nurse'); expect(small).not.toContain('child_atrium');
    expect(name(s, 'child_forum')).toBe('Play at Judges'); expect(name(s, 'child_campus')).toBe('Learn to Swim and Ride'); expect(name(s, 'rest')).toBe('Stay in Bed');
    at(s, 13);
    const big = shown(s);
    expect(big).not.toContain('child_bird'); expect(big.length).toBeLessThanOrEqual(small.length + 1);
    expect(name(s, 'child_forum')).toMatch(/^Sit Beside Your (Father|Guardian) in Court$/); expect(name(s, 'child_campus')).toBe('Ride and Hunt');
    expect(name(s, 'child_salutatio')).toMatch(/Messages$/); expect(name(s, 'child_mischief')).toBe('Go Out at Night with Your Friends'); expect(name(s, 'child_mother')).toBe('Serve at Dinner, and Listen');
  });
  it('learns to swim once, and it is worth something', () => {
    const s = life(8); s.pending = []; player(s).health = 60;
    let last = '';
    for (let i = 0; i < SWIM_OF; i++) { last = go(s, 'child_campus'); s.pending = []; }
    expect(last).toContain('You can swim'); expect(player(s).health).toBeGreaterThanOrEqual(65);
    expect(name(s, 'child_campus')).toBe('Ride, and Fight with Wooden Swords');
  });
  it('teaches a bird the word he chose, and then has done with it', () => {
    const s = life(9); s.pending = []; s.player.money = 100;
    go(s, 'child_bird');
    expect(s.player.money).toBe(100 - BIRD.cost); expect(s.pending[0].eventId).toBe('gra_verbum');
    resolveEvent(s, 1); expect(s.sflags.gra_word).toBe('nomen');
    for (let i = 0; i < 60 && !s.pending.length; i++) go(s, 'child_bird');
    expect(s.pending[0]?.eventId).toBe('gra_avis'); expect(EVENTS.gra_avis.text(s, {})).toContain('Gaius');
    resolveEvent(s, 0); expect(shown(s)).not.toContain('child_bird');
  });
  it('is given the letter with the cracked seal after four errands, once', () => {
    const s = life(13); s.pending = [];
    for (let i = 0; i < 4; i++) go(s, 'child_salutatio');
    expect(s.pending.map((e) => e.eventId)).toEqual(['gra_sigillum']);
    const g = guardianOf(s)!, was = g.opinion; resolveEvent(s, 0); expect(g.opinion).toBeGreaterThan(was); expect(s.pending).toHaveLength(0);
    for (let i = 0; i < 6; i++) go(s, 'child_salutatio');
    expect(s.pending).toHaveLength(0);
  });
  it('has nobody to sit beside if he has nobody', () => {
    const s = life(13); s.pending = []; for (const id of [s.sflags.guardian, player(s).fatherId]) if (id && s.people[id]) s.people[id].alive = false;
    delete s.sflags.guardian; delete s.sflags.heirFather;
    expect(name(s, 'child_forum')).toBe('Get to the Front of the Court'); expect(shown(s)).not.toContain('child_salutatio');
  });
});

describe('sixteen to twenty, by stages', () => {
  const young = (): GameState => { const s = life(17); s.pending = []; delete s.player.calling; return s; };
  it('holds a few things back, says what opens each, and forbids nothing', () => {
    const s = young();
    expect(inStages(s)).toBe(true); expect(stagesLeft(s).length).toBeGreaterThanOrEqual(5);
    expect(laterOn(s, 'plead_case')).toBe(true); expect(everyDeed(s).some((d) => d.kind === 'act' && d.a.id === 'plead_case')).toBe(false);
    expect(actionShown(s, ACTIONS.find((a) => a.id === 'plead_case')!)).toBe(true);
    for (const id of ['study_rhetoric', 'tirocinium', 'befriend', 'sacrifice', 'manage_estates', 'take_calling', 'rest']) expect(laterOn(s, id), id).toBe(false);
  });
  it('opens a door by what he does, and tells him so', () => {
    const s = young(); s.player.money = 5000;
    const out = go(s, 'sacrifice');
    expect(out).toContain('New on your list: the seers and the strange gods'); expect(laterOn(s, 'consult_haruspex')).toBe(false); expect(laterOn(s, 'plead_case')).toBe(true);
    expect(go(s, 'sacrifice')).not.toContain('New on your list');
  });
  it('opens the rest by the years, and all of it at twenty-one or when he asks', () => {
    const s = young(); gradusMonthly(s); at(s, 18); const n = s.log.length; gradusMonthly(s);
    expect(s.log.slice(n).some((l) => l.text.includes('the courts and the Rostra'))).toBe(true); expect(laterOn(s, 'plead_case')).toBe(false); expect(laterOn(s, 'prosecute')).toBe(true);
    at(s, 21); expect(stagesLeft(s)).toEqual([]);
    const t = young(); delete t.flags.stagesOn; expect(inStages(t)).toBe(false); expect(laterOn(t, 'plead_case')).toBe(false);
  });
  it('names only things that are there', () => {
    const ids = new Set(ACTIONS.map((a) => a.id));
    for (const id of CHILD_ACTIONS) expect(ids.has(id), id).toBe(true);
    for (const x of STAGES) for (const id of x.ids) expect(ids.has(id), id).toBe(true);
    for (const x of PARTS) for (const id of x.gone) expect(ids.has(id), id).toBe(true);
  });
});

describe('from fifty-five', () => {
  it('puts down the sword and takes up the bench', () => {
    const s = old(54); expect(shown(s)).toContain('train_arms'); expect(shown(s)).not.toContain('senex_docet');
    at(s, 55); const l = shown(s);
    for (const id of ['train_arms', 'study_rhetoric', 'keep_lupercalia']) expect(l, id).not.toContain(id);
    for (const id of ['senex_docet', 'senex_iudex', 'senex_ordinat']) expect(l, id).toContain(id);
    expect(l).not.toContain('senex_sententia'); player(s).senator = true; expect(shown(s)).toContain('senex_sententia');
  });
  it('teaches what he knows and the young man does not, at the odds that it says', () => {
    expect(teachOdds(2)).toBeLessThan(teachOdds(10)); expect(teachOdds(30)).toBeLessThanOrEqual(0.7);
    const s = old(), p = son(s, 16); player(s).stats.learning = 20; p.stats.learning = 2;
    const a = ACTIONS.find((x) => x.id === 'senex_docet')!, o = a.arg!.options(s).find((x) => x.value === p.id)!;
    expect(o.detail).toContain('learning +1'); const was = p.opinion; go(s, 'senex_docet', p.id); expect(p.opinion).toBeGreaterThan(was);
    expect(a.arg!.options(s).find((x) => x.value === p.id)!.disabled).toBeTruthy();
    for (const k of Object.keys(TEACH)) expect(TEACH[k as keyof typeof TEACH].yes.length).toBeGreaterThan(1);
  });
  it('settles one quarrel a month, and a dozen before it hears the same', () => {
    const s = old(), a = ACTIONS.find((x) => x.id === 'senex_iudex')!, heard = new Set<string>();
    for (let i = 0; i < DOOR_QUARRELS.length; i++) { delete s.flags.gra_at_iudex; const out = go(s, 'senex_iudex'); heard.add(DOOR_QUARRELS.find((q) => out.startsWith(q.q))!.q); expect(actionBlocked(s, a)).toBeTruthy(); }
    expect(heard.size).toBe(DOOR_QUARRELS.length);
  });
  it('gives his son part of the house: it leaves the list, the son learns, and it comes back if he dies', () => {
    const s = old(), p = son(s); expect(theSon(s)?.id).toBe(p.id);
    expect(shown(s)).toContain('manage_estates');
    go(s, 'senex_tradit', 'accounts');
    expect(partGiven(s, 'accounts')).toBe(true); expect(shown(s)).not.toContain('manage_estates'); expect(p.stats.stewardship).toBe(6);
    s.player.stress = 40; s.month = 0; gradusMonthly(s); expect(s.player.stress).toBe(39); expect(p.stats.stewardship).toBe(7);
    p.stats.stewardship = LEARNS_TO; gradusMonthly(s); expect(p.stats.stewardship).toBe(LEARNS_TO);
    const was = p.opinion; go(s, 'senex_tradit', '-accounts'); expect(p.opinion).toBeLessThan(was); expect(shown(s)).toContain('manage_estates');
    go(s, 'senex_tradit', 'accounts'); p.alive = false; expect(partSon(s)).toBeUndefined(); expect(shown(s)).toContain('manage_estates'); gradusMonthly(s); expect(s.flags.gra_p_accounts).toBeUndefined();
  });
  it('puts one thing in order a year, three in all, and the heir has the good of it', () => {
    const s = old(), a = ACTIONS.find((x) => x.id === 'senex_ordinat')!;
    for (const [i] of ORDER.entries()) { expect(actionBlocked(s, a)).toBeNull(); go(s, 'senex_ordinat'); expect(actionBlocked(s, a)).toBeTruthy(); expect(s.flags.memoirHeirDig).toBe(ORDER.slice(0, i + 1).reduce((n, x) => n + x.heir, 0)); s.year++; }
    expect(shown(s)).not.toContain('senex_ordinat');
  });
  it('speaks to the motion if there is one, and is heard once a month', () => {
    const s = old(); player(s).senator = true; s.player.inRome = true; delete s.senate.motion;
    const out = go(s, 'senex_sententia'); expect(out).toMatch(/Influence|Dignitas/); expect(actionBlocked(s, ACTIONS.find((x) => x.id === 'senex_sententia')!)).toBeTruthy();
  });
});

it('a whole life goes by with it, from seven', () => {
  const s = life(7);
  for (let m = 0; m < 180 && !s.gameOver; m++) { for (let k = 0; k < 6 && s.pending.length; k++) resolveEvent(s, 0); s.pending = []; for (const id of ['child_campus', 'child_forum', 'child_bird', 'child_mischief']) { const a = ACTIONS.find((x) => x.id === id)!; if (actionShown(s, a) && !actionBlocked(s, a) && s.player.actionsLeft) performAction(s, id); } endMonth(s); }
  expect(JSON.parse(JSON.stringify(s)).flags.gra_swim).toBe(1);
});
