// R547: what cycle 4 found in the Republic: a prisoner's months are his captor's; a scene knows who is where, how long ago
// a man died and what has happened by its year.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { cleanPending, EVENTS } from '../src/engine/events';
import { takeCaptive } from '../src/engine/captivitas';
import { isCaptive } from '../src/engine/captiveState';
import { mayMeet } from '../src/engine/whoNow';
import { headHere, headOf } from '../src/engine/rivalState';
import { scenePlace } from '../src/engine/place';
import { freshlyDead, player } from '../src/engine/util';
import { dictatorCaesar } from '../src/engine/rulerWords';
import { enemyHere } from '../src/engine/soldierState';
import { festivalOf } from '../src/engine/religionState';
import { courseBlocked, studyMonthly } from '../src/engine/education';
import { eligibility } from '../src/engine/elections';
import { keepsTreasury } from '../src/engine/moments';
import { tribuneDuty } from '../src/engine/tribunate';
import { warFace } from '../src/data/warfare';
import { KINGS } from '../src/engine/kings';
import '../src/engine/turn';
import { rivalDealsMonthly } from '../src/engine/rivalDeals';
import { girlNames, girlOf } from '../src/data/actresses';
import { RES_AEMULI } from '../src/data/resAmici';
import type { GameState, Person } from '../src/engine/types';

const game = (background = 'nobilis', scenario = 'gracchi', seed = 1, startAge = 30): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario, startAge } as never);
  s.pending = [];
  return s;
};
const text = (s: GameState, id: string, c: Record<string, string | number> = {}): string => EVENTS[id].text(s, c);
const soldier = (s: GameState, province: string, rank = 0): void => {
  s.player.soldier = { province, legion: 'II', rank, bond: 50, regard: 50, renown: 0, campaigns: 1, comrades: ['Marcus Vibius, called the Mule'], wounds: 0, since: 60, lastFight: -1e6 } as never;
  s.player.inRome = false;
};
/** A grown man of another house, in Rome. */
const other = (s: GameState): Person => Object.values(s.people).find((p) => p.alive && p.gender === 'm' && !p.hist && p.familyId !== s.playerFamilyId && s.year - p.birthYear > 30 && s.families[p.familyId]?.headId === p.id)!;

describe('a prisoner of war', () => {
  it('meets nothing by chance but an omen, and no scene of the city, the camp or the house waits for him', () => {
    const s = game('miles', 'hannibal');
    soldier(s, 'italia');
    takeCaptive(s, 'hannibal', 'ranks' as never, 'cannae');
    expect(isCaptive(s)).toBe(true);
    for (const id of ['camp_dice_brawl', 'camp_letter', 'trial_friend', 'theatre_verdict']) if (EVENTS[id]) expect(mayMeet(s, id), id).toBe(false);
    s.pending = [{ eventId: 'contub_home', ctx: {} }, { eventId: 'contub_fallen', ctx: {} }] as never;
    cleanPending(s);
    expect(s.pending).toEqual([]);
  });
  it('was in a battle line, whatever a rival says of him afterwards', () => {
    const s = game('miles', 'hannibal');
    soldier(s, 'italia');
    takeCaptive(s, 'hannibal', 'ranks' as never, 'cannae');
    expect(s.flags.sawBattle).toBe(1);
  });
});

describe('who is where, and since when', () => {
  it('no declared enemy of the state speaks for his house in Rome', () => {
    const s = game();
    const p = headOf(s, s.families[other(s).familyId])!;
    p.exiled = true;
    expect(headHere(s, p.familyId)?.id).not.toBe(p.id);
  });
  it('a man died in the night only in the month he died, or the next', () => {
    const s = game();
    const p = other(s);
    p.alive = false; p.deathYear = s.year; (p as { diedMonth?: number }).diedMonth = s.month;
    expect(freshlyDead(s, p)).toBe(true);
    s.year += 1;
    expect(freshlyDead(s, p)).toBe(false);
  });
  it('the last dinner of an exile is in Rome, though he is already sentenced', () => {
    const s = game();
    player(s).exiled = true; s.player.inRome = false;
    expect(scenePlace(s, 'ver_damno').home || /Rome/.test(JSON.stringify(scenePlace(s, 'ver_damno')))).toBe(true);
  });
  it('a real man leaves no son that this game made for him', () => {
    const s = game('nobilis', 'catiline');
    const caesar = Object.values(s.people).find((p) => p.hist === 'caesar')!;
    const boy = other(s);
    boy.fatherId = caesar.id;
    s.player.bonds = [{ pid: caesar.id, kind: 'gratia', since: s.year, why: 'a loan' }] as never;
    caesar.alive = false;
    return import('../src/engine/officia').then(({ deadBonds }) => {
      deadBonds(s);
      expect(s.log.some((l) => /passes to his son/.test(l.text))).toBe(false);
      expect((s.player.bonds ?? []).some((b) => b.pid === boy.id)).toBe(false);
    });
  });
  it('a childhood shared is for two men who were children together', () => {
    expect(RES_AEMULI.find((r) => r.id === 'name')?.need).toBe('peer');
  });
});

describe('what has happened by the year', () => {
  it('nobody fights Hannibal in Italy before he is over the Alps', () => {
    const s = game('miles', 'hannibal');
    const w = s.world.wars.find((x) => x.hist === 'hannibal')!;
    s.year = -218; s.month = 5;
    expect(enemyHere(s, w)).toBe(false);
    s.month = 10;
    expect(enemyHere(s, w)).toBe(true);
    s.year = -217; s.month = 2;
    expect(enemyHere(s, w)).toBe(true);
  });
  it('the first spring against an enemy is not another season', () => {
    const s = game('miles', 'hannibal');
    soldier(s, 'italia');
    s.year = -217; s.month = 2;
    const w = s.world.wars.find((x) => x.hist === 'hannibal')!, sol = s.player.soldier!;
    sol.warId = w.id; sol.warYear = -217;
    expect(text(s, 'season_muster')).toContain('for a season against');
    s.year = -216;
    expect(text(s, 'season_muster')).toContain('for another season against');
  });
  it('a war of four months was not a year of winter camps', () => {
    const s = game();
    const t = text(s, 'clades_war_end', { name: 'the Dalmatians', role: 'command', won: 1, years: 1, months: 4 });
    expect(t).toContain('4 months of marches, and now');
    expect(t).not.toMatch(/year|winter/);
    expect(text(s, 'clades_war_end', { name: 'the Dalmatians', role: 'command', won: 1, years: 1, months: 13 })).toContain('A year of marches and winter camps');
  });
  it('no list from Cannae is read before Cannae, and Tarentum has not fallen before it falls', () => {
    for (const n of girlNames(-218)!) expect(girlOf(n, -218)!.text, n).not.toMatch(/Cannae|before it fell/);
    expect(girlOf('Hedylium', -214)!.text).toContain('Cannae');
    expect(girlOf('Pamphila', -210)!.text).toContain('before it fell');
  });
  it('the Great Mother has no games before she has come, and none before her temple until it stands', () => {
    expect(festivalOf(-204, 3)).toBeUndefined();
    expect(festivalOf(-203, 3)).toContain('Megalesia');
    const s = game('nobilis', 'hannibal');
    s.year = -200;
    for (let v = 0; v < 7; v++) expect(text(s, 'fest_megalesia', { v })).not.toMatch(/(before|front of) (her|the Great Mother's) temple|undefined|,,/);
    s.year = -180;
    expect(text(s, 'fest_megalesia', { v: 0 })).toContain('in front of her temple');
  });
  it('Athens under Mithridates takes no students, and sends home those it has', () => {
    const s = game('nobilis', 'social');
    s.player.diplomas = ['letters', 'grammar', 'rhetoric'];
    s.year = -90;
    expect(courseBlocked(s, 'philosophy_academy') ?? '').not.toContain('Mithridates');
    s.year = -88;
    expect(courseBlocked(s, 'philosophy_academy')).toContain('Mithridates');
    s.month = 6; // the king's man came in the spring: until then the scene of it has him there (engine/inMedio.ts)
    s.player.schooling = { course: 'philosophy_academy', months: 4 };
    s.sflags.studyAt = 'philosophy_academy'; s.player.inRome = false;
    const lines: string[] = [];
    studyMonthly(s, lines);
    expect(s.player.schooling).toBeUndefined();
    expect(s.player.inRome).toBe(true);
    expect(lines.join()).toContain('4 of 10 months');
  });
  it('no man is consul twice between the law of 151 BC and Marius', () => {
    const s = game();
    const p = other(s);
    p.birthYear = s.year - 55;
    const second = (year: number) => { p.offices = [{ office: 'praetor', year: year - 16 }, { office: 'consul', year: year - 12 }] as never; return eligibility(s, p, 'consul', year).reasons.join(); };
    expect(second(-130)).toContain('second time');
    expect(second(-104)).not.toContain('second time');
  });
  it('Caesar the dictator is called Caesar, and not the First Citizen', () => {
    const s = game('nobilis', 'catiline');
    const c = Object.values(s.people).find((p) => p.hist === 'caesar')!;
    expect(EVENTS.imperial_vows.title(s, {})).not.toContain('Caesar');
    s.year = -46; s.princepsId = c.id;
    expect(dictatorCaesar(s)).toBe(true);
    expect(EVENTS.imperial_vows.title(s, {})).toBe('Vows for the Safety of Caesar');
  });
});

describe('what he is, and what he has done', () => {
  it('only the quaestor who has the treasury is given its key', () => {
    const s = game();
    s.player.inRome = true;
    s.sflags.quaestorPost = 'ostiensis';
    expect(text(s, 'senate_enrolled')).not.toContain('key');
    expect(text(s, 'senate_enrolled')).toContain('Ostia');
    s.sflags.quaestorPost = 'urbanus';
    expect(text(s, 'senate_enrolled')).toContain('key of the treasury');
    s.year = 60;
    expect(keepsTreasury(s)).toBe(false);
    expect(text(s, 'senate_enrolled')).not.toContain('key');
  });
  it('a tribune in Rome has the levy, and one with the army has the camp', () => {
    const got = (inRome: boolean): Set<string> => {
      const s = game(); s.player.inRome = inRome;
      const out = new Set<string>();
      for (let i = 0; i < 120; i++) { s.pending = []; s.flags.tribDutyAt = -1e6; tribuneDuty(s); for (const e of s.pending) out.add(e.eventId); }
      return out;
    };
    expect([...got(true)]).toEqual(['trib_levy']);
    const camp = got(false);
    expect(camp.has('trib_levy')).toBe(false);
    expect(camp.has('trib_watch')).toBe(true);
  });
  it('a king has not heard of victories that were never won', () => {
    const s = game();
    const c = { king: KINGS.find((k) => s.year <= k.to)!.name };
    s.stats.battlesWon = 0;
    expect(text(s, 'king_offer', c)).not.toContain('your victories');
    s.player.triumphs = 1;
    expect(text(s, 'king_offer', c)).toContain('your victories');
  });
  it('a proud man whose house and yours have no pair to marry asks for amends', () => {
    const s = game();
    const p = other(s);
    p.traits = ['proud'];
    for (const id of player(s).childrenIds) s.people[id].alive = false;
    s.rivals = [{ famId: p.familyId, plan: 'prosecution', progress: 60, since: 0, memory: [] }] as never;
    rivalDealsMonthly(s);
    const c = { fam: p.familyId };
    expect(text(s, 'rival_terms', c)).not.toContain('a daughter of yours');
    expect(EVENTS.rival_terms.options[0].blocked?.(s, c) ?? '').not.toContain('daughter');
    expect(EVENTS.rival_terms.options[0].effect(s, c)).not.toContain('undefined');
  });
  it('the cities of Italy send no embassy to a man on a consul\'s staff', () => {
    const s = game();
    s.player.staffPost = { governorId: other(s).id, province: 'italia', role: 'legate', untilYear: s.year + 1 } as never;
    expect(EVENTS.post_embassy.weight!(s)).toBe(0);
    s.player.staffPost = { ...(s.player.staffPost as object), province: 'sicilia' } as never;
    expect(EVENTS.post_embassy.weight!(s)).toBeGreaterThan(0);
  });
  it('a freedman walks behind a third patron in other words than behind the second', () => {
    const s = game('libertus');
    const t = (n: number) => text(s, 'lib_heres', { dead: 'M. Livius', heir: 0, n });
    expect(t(2)).toContain('now there are four');
    expect(t(3)).not.toContain('now there are four');
  });
  it('Carthage and the king of Pontus do not fight like a tribe', () => {
    for (const n of ['Hannibal of Carthage', 'Mithridates of Pontus']) expect(JSON.stringify(warFace(n)), n).not.toMatch(/\btrib(e|al)|chiefs?\b|hill-?fort/i);
  });
});
