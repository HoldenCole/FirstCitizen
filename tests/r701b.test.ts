// R701b: what the seventh cycle's reader of the empire (27 BC to AD 455) found. A man in two places at once, a governor
// who writes to the governor, a charge that waited sixteen years, a child who swears oaths in a crowd of men, an army that
// was another man's and a victory that was not. Each check failed before its fix.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { performAction } from '../src/engine/actions';
import type { Command, GameState, Person, War } from '../src/engine/types';
import { player } from '../src/engine/util';
import { POST_BY_ID, yieldPost } from '../src/engine/imperial';
import { endWar } from '../src/engine/military';
import { scheduleTrial, underCharge } from '../src/engine/courts';
import { addFollower, followers } from '../src/engine/followingState';
import { friendRaceMonthly } from '../src/engine/friendRace';
import { addBond } from '../src/engine/bonds';
import { projectRace } from '../src/engine/elections';
import { homeTownMan } from '../src/engine/place';
import { iterMonthly } from '../src/engine/iter';
import { kinWord } from '../src/engine/religionState';
import { luctusGentiumMonthly } from '../src/engine/luctusGentium';
import { releaseHomeScenes } from '../src/engine/homeScenes';
import { ARC_DEFS } from '../src/engine/sui';
import { regiiMonthly } from '../src/engine/regii';
import { magnaMonthly } from '../src/engine/magnaeProvinciae';
import { courtsEveMonthly } from '../src/engine/courtsEve';
import { endMonth } from '../src/engine/turn';
import { godless } from '../src/engine/urbsCapta';
import { ANNI_SERI } from '../src/data/anniSeri';
import type { Late } from '../src/data/serus';

type C = Record<string, string | number>;
const make = (year: number, scenario: string, background = 'nobilis', aged = 40): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background, seed: 11, scenario } as never);
  s.pending = []; s.year = year; s.month = 4; player(s).birthYear = year - aged; player(s).exiled = false;
  s.player.inRome = true; s.player.money = 100_000; s.world.wars = [];
  delete s.player.command; delete s.player.post; delete s.player.staffPost; delete s.player.soldier; delete s.player.trial;
  return s;
};
const command = (s: GameState, province: string, legions: number): Command => {
  s.player.inRome = false;
  return (s.player.command = { province, legions, loyalty: 60, untilYear: s.year + 1, extorted: 0, months: 3, docket: 2, staff: [], roster: [], worksDone: [] } as unknown as Command);
};
const text = (s: GameState, id: string, c: C = {}): string => { const t = EVENTS[id].text; return typeof t === 'function' ? t(s, c as never) : String(t); };
const label = (s: GameState, id: string, i: number, c: C = {}): string => { const o = EVENTS[id].options[i]; return o.labelFn ? o.labelFn(s, c as never) : o.label; };
const other = (s: GameState): Person => Object.values(s.people).find((p) => p.alive && p.gender === 'm' && !p.exiled && p.senator && p.familyId !== s.playerFamilyId && p.id !== s.princepsId)!;

describe('one man in one place', () => {
  it('a post is handed over when an office or a staff takes him elsewhere', () => {
    const s = make(120, 'trajan');
    s.player.post = { id: 'praef_classis', since: s.year * 12, until: s.year * 12 + 30, merit: 20 } as never;
    s.player.staffPost = { governorId: other(s).id, province: 'asia', role: 'quaestor', untilYear: s.year } as never;
    s.player.inRome = false;
    expect(yieldPost(s)).toBe(true);
    expect(s.player.post).toBeUndefined();
    expect(s.player.postsHeld).toContain('praef_classis');
    expect((s.player as { staffPost?: { province: string } }).staffPost?.province).toBe('asia');
  });
  it('a consul\'s first day away from Rome is not on the Capitol', () => {
    const s = make(139, 'trajan'); command(s, 'gallia_transalpina', 0);
    player(s).offices.push({ office: 'consul', year: 139 }); player(s).currentOffice = 'consul';
    expect(text(s, 'consul_year')).toContain('you are not there');
    expect(label(s, 'consul_year', 0)).not.toContain('Capitol');
    s.player.inRome = true; delete s.player.command;
    expect(text(s, 'consul_year')).not.toContain('you are not there');
  });
  it('nobody canvasses house to house at Rome from a province', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 27, scenario: 'social' });
    s.pending = [];
    s.player.candidacy = { office: 'quaestor', year: s.year, effort: 0, spent: 0, endorsements: [] };
    addBond(s, 'amicitia', projectRace(s, 'quaestor').find((r) => !r.isPlayer && s.people[r.id])!.id, 'test');
    s.player.inRome = false; friendRaceMonthly(s);
    expect(s.pending).toEqual([]);
    s.player.inRome = true; friendRaceMonthly(s);
    expect(s.pending[0]?.eventId).toBe('friend_race');
  });
  it('kings\' envoys come to the tomb when the heir is there to stand at it', () => {
    const s = make(130, 'trajan'), dead = other(s);
    s.sflags.luctusGentium = `${dead.id}|${s.stats.monthsPlayed - 6}|2|parthia:90`;
    s.player.inRome = false; luctusGentiumMonthly(s);
    expect(s.pending).toEqual([]);
    expect(s.sflags.luctusGentium).toBeDefined();
  });
  it('the crossing is made in the month he leaves, and in the season of that month', () => {
    for (let k = 0; k < 60; k++) {
      const s = make(130, 'trajan'); s.rng = (s.rng + k * 7919) >>> 0; s.month = 2;
      iterMonthly(s);
      s.player.post = { id: 'praef_alae', since: 0, until: 99_999, merit: 50, province: 'africa' } as never; s.player.inRome = false; s.stats.monthsPlayed++;
      iterMonthly(s);
      expect(s.pending.map((e) => e.eventId)).not.toContain('iter_mare_clausum'); // it will be April
      if (s.pending.length) continue;
      s.stats.monthsPlayed++; s.month = 3; iterMonthly(s);
      expect(s.pending).toEqual([]); // he has been in his province a month
    }
  });
  it('Caesar\'s prefect does not live at home in Pannonia', () => {
    const s = make(286, 'decius', 'provincial'); player(s).senator = false;
    expect(homeTownMan(s)).toBe(true);
    s.player.postsHeld = ['praef_annonae'];
    expect(homeTownMan(s)).toBe(false);
  });
});

describe('your own province', () => {
  const man = (s: GameState): C => {
    const t = s.year * 12 + s.month;
    Object.assign(s.flags, { 'inst:serial': 1, 'inst:1:id': 1, 'inst:1:since': t - 48, 'inst:1:house': s.year, 'inst:1:stake': 20_000, 'inst:1:born': s.year - 40, 'inst:1:regard': 30 });
    Object.assign(s.sflags, { 'inst:1:city': 'ephesus', 'inst:1:name': 'M. Tullius Diocles' });
    return { n: 1, id: 1, o: 1, who: 'Vedius', why: 'for a debt' };
  };
  it('a governor\'s freedman comes to him in person, and the prison is his to open', () => {
    const s = make(130, 'trajan'), c = man(s);
    s.player.inRome = true;
    expect(text(s, 'inst_letter', c)).not.toContain('He stays to dinner');
    const t0 = EVENTS.inst_letter.title;
    command(s, 'asia', 0);
    expect(typeof t0 === 'function' ? t0(s, c as never) : t0).toContain('Comes in Person');
    expect(text(s, 'inst_fellow', c)).toContain('your own prison');
    expect(label(s, 'inst_fellow', 1, c)).not.toContain('Write to the governor');
    expect(EVENTS.inst_fellow.options[1].hint!(s, c as never)).not.toContain('%');
  });
  const war = (province: string): War => ({ id: 'w9', name: 'the Isaurians', province, severity: 1, progress: 50, enemyStrength: 40, startYear: 135 } as unknown as War);
  it('a governor without an army neither wins nor loses the war round him', () => {
    const s = make(135, 'trajan'), w = war('cilicia'); s.world.wars = [w];
    command(s, 'cilicia', 0); endWar(s, w, true);
    expect(s.flags.wonWarAsCommander).toBeUndefined();
    expect(s.log.some((l) => l.text.includes('under your command'))).toBe(false);
    const t = make(135, 'trajan'), v = war('cilicia'); t.world.wars = [v];
    command(t, 'cilicia', 2).war = 'w9'; endWar(t, v, true);
    expect(t.flags.wonWarAsCommander).toBe(1);
  });
  it('the same named man does not bring his case before the house twice while others wait', () => {
    const s = make(330, 'constantine'), seen: string[] = [];
    command(s, 'asia', 0);
    for (let k = 0; k < 12; k++) {
      s.player.command!.docket = 3; s.pending = [];
      s.player.actionsLeft = 3; performAction(s, 'hold_assizes');
      for (const e of s.pending) seen.push(`${e.eventId}:${e.ctx.v}`);
      s.year += 2;
    }
    expect(seen.length).toBeGreaterThan(8);
    expect(new Set(seen).size).toBe(seen.length);
  });
});

describe('who he is', () => {
  it('a boy does not wait among the men at the palace, or speak for Jupiter', () => {
    const s = make(253, 'decius', 'nobilis', 6), c = { pid: s.princepsId!, how: 'general' };
    const open = (id: string, i: number): boolean => !EVENTS[id].options[i].hidden?.(s, c as never);
    expect(open('imperial_succession', 0)).toBe(false);
    expect(open('imperial_succession', 1)).toBe(false);
    expect(open('imperial_succession', 2)).toBe(true);
    expect(label(s, 'imperial_succession', 2, c)).toContain('guardian');
    expect(open('omen', 1)).toBe(false);
    player(s).birthYear = 213;
    expect(open('imperial_succession', 0)).toBe(true);
  });
  it('no certificate of sacrifice is asked of a prisoner of the Goths or of a child', () => {
    const s = make(250, 'decius', 'nobilis', 4);
    expect(EVENTS.decian_libellus.valid!(s, {})).toBe(false);
    player(s).birthYear = 210;
    expect(EVENTS.decian_libellus.valid!(s, {})).toBe(true);
    s.sflags.capt = 'goths'; s.sflags.captId = s.playerId; s.player.inRome = false;
    expect(EVENTS.decian_libellus.valid!(s, {})).toBe(false);
  });
  it('a freedman of the street does not sign the Senate\'s decree or advise Constantine', () => {
    const s = make(312, 'constantine', 'libertus');
    expect(label(s, 'civil_war', 0)).not.toMatch(/decree|Senate/);
    s.sflags.cwRebel = other(s).id;
    expect(EVENTS.civil_war.options[0].effect(s, {})).not.toContain('decree');
    s.sflags.cwSide = 'loyalist'; player(s).senator = false;
    expect(EVENTS.milvian_vision.options[0].blocked!(s, {})).toContain('your station');
  });
  it('an adopted son does not find his real father in his own face', () => {
    const s = make(369, 'constantine'); s.player.money = 500_000;
    const f = other(s); f.alive = false; player(s).fatherId = f.id; delete player(s).adoptedBy;
    const starts = (): string[] => ARC_DEFS.filter((d) => /^arc_(key|flowers|likeness)$/.test(d.key) && d.start(s)).map((d) => d.key);
    expect(starts()).toContain('arc_key');
    player(s).adoptedBy = s.princepsId;
    expect(starts()).toEqual([]);
  });
  it('the prince in his house has a boy for a friend, not a son of thirty-two', () => {
    const s = make(284, 'constantine', 'nobilis', 60);
    const kid = createNewGame({ praenomen: 'Q', nomen: 'Tullius', background: 'nobilis', seed: 3, scenario: 'constantine' } as never), son = { ...player(kid), id: 'kid1', birthYear: 252, familyId: s.playerFamilyId, fatherId: s.playerId, alive: true };
    s.people.kid1 = son; player(s).childrenIds.push('kid1');
    const seen = (): boolean => { for (let k = 0; k < 200; k++) { s.pending = []; s.sflags.regius = 'tiridates'; s.flags.regiusFrom = 272; s.flags.regiusStage = 0; regiiMonthly(s); if (s.pending[0]?.eventId === 'regius_son') return true; } return false; };
    expect(seen()).toBe(false);
    s.year = 271; son.birthYear = 254; s.flags.regiusFrom = 269; // boys of twenty-one and seventeen
    const boys = (): boolean => { for (let k = 0; k < 200; k++) { s.pending = []; s.sflags.regius = 'tiridates'; s.flags.regiusFrom = 269; s.flags.regiusStage = 0; regiiMonthly(s); if (s.pending[0]?.eventId === 'regius_son') return true; } return false; };
    expect(boys()).toBe(true);
    s.player.inRome = false;
    expect(boys()).toBe(false);
  });
  it('he who buried his mother is not told that he was away on the ninth day', () => {
    const s = make(279, 'decius'), m = Object.values(s.people).find((p) => p.gender === 'f' && p.id !== s.playerId)!;
    player(s).motherId = m.id; m.alive = false; m.deathYear = 279; m.diedMonth = 0; s.month = 3;
    (s.player.arcs ??= {}).mater = { st: 'mater_end', w: m.id, at: 0, did: ['brother'] } as never;
    expect(text(s, 'mater_end')).not.toContain('You were not free');
    expect(text(s, 'mater_end')).toContain('months after the funeral');
    s.flags.materFar = 1; // away when she died (suiMater.ts)
    expect(text(s, 'mater_end')).toContain('You were not free');
  });
  it('the son of a guest-friend is not asked to greet his own father at Rome', () => {
    const s = make(147, 'trajan'); s.pending = [];
    s.foreign = { ...s.foreign, germans: { ...(s.foreign?.germans ?? { attitude: 0, might: 50 }), you: 60, friend: 'Deudorix' } } as never;
    const c = { power: 'germans', name: 'Cruptorix', prov: 'pannonia', tie: 'son', of: 'germans|Deudorix', o: 0 };
    expect(text(s, 'vicinus_farewell', c)).not.toContain('and to Deudorix');
    expect(text(s, 'vicinus_farewell', c)).toContain('home to his father');
  });
  it('the man who counted the corn adds him up when he has left the office, not before', () => {
    const s = make(282, 'decius');
    s.sflags.magnaAft = 'ann - own own'; s.flags.magnaAftAt = 0; s.sflags.magnaSeen = 'ann';
    s.player.post = { id: 'praef_annonae', since: s.year * 12 - 30, until: s.year * 12 + s.month + 6, merit: 10 } as never;
    s.stats.monthsPlayed = 200; magnaMonthly(s);
    expect(s.pending).toEqual([]);
    delete s.player.post; magnaMonthly(s);
    expect(s.pending[0]?.eventId).toBe('magna_after');
  });
  it('an adoptive father is a father', () => {
    const s = make(304, 'constantine'), him = other(s);
    player(s).adoptedBy = him.id;
    expect(kinWord(s, him)).toBe('your father');
  });
  it('a man born in Pannonia finds no door in Rome that he was born behind, and a father is not childless', () => {
    const l = { did: () => -1, child: '', parent: true, incomer: true } as unknown as Late;
    const of = (id: string) => ANNI_SERI.find((x) => x.id === id)!;
    expect(of('smallhouse').ok!(l)).toBe(false);
    expect(of('nosons').ok!(l)).toBe(false);
    expect(of('smallhouse').ok!({ ...l, incomer: false, moved: true })).toBe(true);
    expect(of('nosons').ok!({ ...l, parent: false })).toBe(true);
  });
  it('a man who has been consul is not sent to command one legion', () => {
    const s = make(121, 'trajan');
    player(s).offices.push({ office: 'praetor', year: 110 }, { office: 'consul', year: 118 });
    expect(POST_BY_ID.leg_legionis.needs(s)).toContain('consul');
  });
});

describe('small things', () => {
  it('a centurion does not lie in the tent and listen to the boy\'s dogs', () => {
    const s = make(72, 'nero'), d = ARC_DEFS.find((x) => x.key === 'tent_boy')!;
    s.player.soldier = { rank: 1, bond: 40, comrades: ['Bigfoot', 'Dagovassus'], province: 'syria', enlistedYear: s.year } as never;
    (s.player.arcs ??= {}).tent = { st: 'x', w: 'Bigfoot', at: 0, did: [] } as never;
    expect(d.start(s)).toBeDefined();
    Object.assign(s.player.soldier as object, { rank: 3 });
    expect(d.start(s)).toBeUndefined();
  });
  it('a town of the Jews has no carved gods to carry off', () => {
    expect(godless('a mountain stronghold held by the Jewish rebels')).toBe(true);
    expect(godless('a fortified village of the Marcomanni')).toBe(false);
  });
  it('a stone that lists his offices lists his provinces and his second consulship', () => {
    const s = make(160, 'trajan');
    player(s).offices.push({ office: 'consul', year: 140 }, { office: 'consul', year: 155 });
    s.player.journeys = [{ y: 145, m: 0, place: 'syria', what: 'command' }];
    EVENTS.epitaph.options[0].effect(s, {});
    expect(s.sflags.epitaph).toContain('governor of Syria');
    expect(s.sflags.epitaph).toContain('consul twice');
  });
  it('a blind man does not chase a thief through the baths', () => {
    const s = make(130, 'trajan'); expect(EVENTS.balneae_fur.options[0].blocked?.(s, {}) ?? null).toBeNull();
    player(s).traits.push('blind');
    expect(EVENTS.balneae_fur.options[0].blocked!(s, {})).toBeTruthy();
  });
});

describe('courts and the House', () => {
  const charge = (s: GameState): Person => {
    const him = other(s);
    scheduleTrial(s, { charge: 'maiestas', prosecutorId: him.id, defendantId: s.playerId, playerRole: 'defendant', strength: 60 });
    return him;
  };
  it('a man under a charge takes no province until he has answered it', () => {
    const s = make(111, 'trajan'); charge(s);
    expect(underCharge(s)).toBe(true);
    expect(EVENTS.proconsul_lot.valid!(s, { province: 'hispania_ulterior', consular: 0 } as never)).toBe(false);
    s.player.trial = undefined;
    expect(EVENTS.proconsul_lot.valid!(s, { province: 'hispania_ulterior', consular: 0 } as never)).toBe(true);
  });
  it('a charge that has waited is heard as soon as he can answer it, and nobody strikes jurors from Baetica', () => {
    const s = make(111, 'trajan'); charge(s);
    s.player.trial!.month = 6; s.player.trial!.waiting = 1;
    s.player.inRome = false; command(s, 'hispania_ulterior', 0);
    for (let k = 0; k < 60; k++) courtsEveMonthly(s);
    expect(s.pending).toEqual([]);
    delete s.player.command; s.player.inRome = true;
    s.player.trial!.year = 113; // put off, and put off again
    endMonth(s);
    expect(s.pending.map((e) => e.eventId)).toContain('trial_day');
  });
  it('the man who accuses you is no longer your man', () => {
    const s = make(111, 'trajan'); addFollower(s, other(s));
    expect(followers(s)).toHaveLength(1);
    charge(s);
    expect(followers(s)).toHaveLength(0);
  });
  it('his first seat in the House comes before the rest of the month', () => {
    const s = make(121, 'trajan');
    s.held = [{ eventId: 'senate_enrolled', ctx: {}, until: s.stats.monthsPlayed + 9, men: [] }] as never;
    s.pending = [{ eventId: 'nundinae', ctx: {} }];
    releaseHomeScenes(s, () => true);
    expect(s.pending[0].eventId).toBe('senate_enrolled');
    expect(s.held).toBeUndefined();
  });
  it('a consul again: she stood there the last time only if he was married to her then', () => {
    const s = make(292, 'constantine'), w = Object.values(s.people).find((p) => p.alive && p.gender === 'f' && p.familyId !== s.playerFamilyId)!;
    player(s).spouseId = w.id; w.spouseId = s.playerId; w.birthYear = 250;
    player(s).offices.push({ office: 'consul', year: 280 }, { office: 'consul', year: 292 });
    s.flags[`wed_${w.id}`] = 288 * 12;
    expect(text(s, 'consul_year')).not.toContain('the last time');
    s.flags[`wed_${w.id}`] = 270 * 12;
    expect(text(s, 'consul_year')).toContain('the last time');
    s.player.post = { id: 'praef_urbi', since: 0, until: 99_999, merit: 10 } as never;
    expect(text(s, 'consul_year')).not.toContain('The prefect of the City will preside');
  });
});
