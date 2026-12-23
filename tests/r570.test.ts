// The faults a player found in the Republic, 218 to 27 BC (R570): news before the day, a killer of Caesar told of the murder,
// a governor who crossed the Rubicon and went on governing, and men who were somewhere else at the time.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson, seatFigure } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { beginCivilWar, endCivilWar } from '../src/engine/era';
import { figureByKey } from '../src/data/contemporaries';
import { homeNow, withdraw } from '../src/engine/arcs';
import { CAMPS, exileTown, inCampOf } from '../src/engine/exsiliumState';
import { struckOnIdes, thereOnIdes } from '../src/engine/idesHand';
import { upheavalDue } from '../src/engine/parvusOrbis';
import { stands } from '../src/engine/quoted';
import { tellDay } from '../src/engine/dayTell';
import { npcGovernors } from '../src/engine/provstate';
import { feudMonthly } from '../src/engine/houses';
import { tiroPatronusMonthly } from '../src/engine/tiroPatronus';
import { onTheMarch } from '../src/engine/util';
import { DAYS_MORE } from '../src/data/dailyLifeMore';
import { STAFF_DAYS } from '../src/data/staffDays';
import { rulerWords } from '../src/engine/rulerWords';
import { retoldText } from '../src/engine/retold';
import type { GameState, Person } from '../src/engine/types';

function game(scenario: string, year: number, seed = 5): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario } as never);
  s.pending = []; s.year = year; s.month = 5;
  const pc = s.people[s.playerId];
  pc.birthYear = year - 42; delete s.sflags.ward; pc.senator = true; s.player.inRome = true; s.player.money = 200_000;
  return s;
}
const stance = (s: GameState, arc: string, line: string) => { ((s.arcs ??= {})[arc] ??= { stances: [] } as never).stances.push(line); };
const exile = (s: GameState, y: number, m: number) => { s.people[s.playerId].exiled = true; s.player.inRome = false; s.flags.exsExileAt = y * 12 + m; s.flags.exileUntil = y + 9; };
const others = (s: GameState): Person[] => Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.senator && p.id !== s.playerId && !p.hist && p.familyId !== s.playerFamilyId);

describe('the great days, as an exile hears of them', () => {
  it('no triumvirs before November 43 BC', () => {
    const s = game('catiline', -43); exile(s, -46, 0);
    s.month = 1; expect(upheavalDue(s)).not.toBe('tresviri');
  });
  it('a killer of Caesar is not told that Caesar is dead', () => {
    const s = game('catiline', -44); stance(s, 'ides', 'Struck at Caesar, 44 BC'); exile(s, -44, 3);
    expect(struckOnIdes(s)).toBe(true); expect(thereOnIdes(s)).toBe(true);
    expect(upheavalDue(s)).not.toBe('idus');
  });
  it('nor is a man told what had happened before he left Rome', () => {
    const s = game('catiline', -58); s.month = 8; exile(s, -58, 6);
    expect(upheavalDue(s)).not.toBe('cicero');
  });
});

describe('where he is', () => {
  it('a post in the city is not a journey, and a province is', () => {
    const s = game('catiline', -44); expect(homeNow(s)).toBe(true);
    s.player.inRome = false; expect(homeNow(s)).toBe(false);
  });
  it('a man who fled to Brutus is in the camp of Brutus', () => {
    const s = game('catiline', -43); withdraw(s, 3, `town:${CAMPS.brutus}`);
    expect(inCampOf(s, 'brutus')).toBe(true); expect(exileTown(s)).toBe(CAMPS.brutus);
  });
  it('one of the killers cannot give himself up after Philippi, and every way out ends the scene', () => {
    for (const killer of [true, false]) for (const i of [0, 1, 2]) {
      const s = game('catiline', -42); s.month = 10; if (killer) stance(s, 'ides', 'Struck at Caesar, 44 BC');
      withdraw(s, 3, `town:${CAMPS.brutus}`);
      const e = EVENTS.id_philippi, bar = e.options[i].blocked?.(s, {});
      expect(!!bar).toBe(killer && i === 0);
      if (bar) continue;
      s.pending = [{ eventId: 'id_philippi', ctx: {} }];
      expect(resolveEvent(s, i)).not.toMatch(/undefined|NaN/);
      expect(inCampOf(s, 'brutus') && s.people[s.playerId].alive && !s.pending.some((x) => x.eventId === 'exile_ends')).toBe(false);
    }
  });
  it('a deserter to Italia is in the hills until the peace, not in the Treasury at Rome', () => {
    const s = game('social', -91);
    s.player.soldier = undefined;
    const e = EVENTS.socius_rising, i = e.options.findIndex((o) => /Desert/.test(o.label));
    e.options[i].effect!(s, {});
    expect(s.player.inRome).toBe(false); expect(inCampOf(s, 'italia')).toBe(true); expect(s.flags.exileUntil).toBe(-88);
    s.year = -88;
    expect(EVENTS.exile_ends.text(s, {})).not.toMatch(/doorkeeper/);
  });
  it('the man who writes to him of the lists stands in Rome', () => {
    for (let seed = 1; seed < 12; seed++) {
      const s = game('social', -82, seed); s.player.inRome = false;
      if (!Object.values(s.people).some((p) => p.hist === 'sulla' && p.alive)) continue;
      if (!tellDay(s, 'su_lists')) continue;
      const w = String(s.pending.at(-1)!.ctx.w);
      expect(Object.values(npcGovernors(s)).map((p) => p.id)).not.toContain(w);
    }
  });
  it('an exile does not speak at a funeral in Rome', () => {
    const s = game('catiline', -50), p = others(s)[0]; p.alive = false;
    const c = { to: s.playerId, pid: p.id, reg: 'loved' }, o = EVENTS.ex_magister.options[0];
    expect(o.blocked?.(s, c) ?? null).toBeNull();
    exile(s, -50, 1);
    expect(!!o.hidden?.(s, c) || !!o.blocked?.(s, c)).toBe(true);
  });
});

describe('the governor who marches on Rome', () => {
  const march = () => {
    const s = game('catiline', -50);
    s.player.inRome = false;
    s.player.command = { province: 'cilicia', legions: 6, loyalty: 80, untilYear: -48, war: 'w9' } as never;
    s.world.wars.push({ id: 'w9', name: 'Isaurian brigands', province: 'cilicia', enemyStrength: 40, startedYear: -51, progress: 0, severity: 1 } as never);
    beginCivilWar(s, s.playerId, 'senate');
    return s;
  };
  it('leaves the province, its war and its courts', () => {
    const s = march();
    expect(onTheMarch(s)).toBe(true);
    expect(s.player.command!.province).toBe('italia'); expect(s.player.command!.war).toBeUndefined();
    const pe = s.pending.find((e) => e.eventId === 'rubicon')!;
    expect(pe.ctx.from).toBe('cilicia');
    expect(EVENTS.rubicon.text(s, pe.ctx)).not.toMatch(/little river/);
    expect(EVENTS.rubicon.text(s, { from: 'gallia_cisalpina' })).toMatch(/Rubicon|river/);
  });
  it('lays the command down when he has won', () => {
    const s = march(); endCivilWar(s, true);
    expect(s.player.command).toBeUndefined(); expect(s.player.inRome).toBe(true);
  });
});

describe('who he is', () => {
  it('school tablets are kept for a son who was a boy in the house, not for a man adopted at twenty-three', () => {
    const s = game('catiline', -40), d = others(s)[0], me = s.people[s.playerId];
    s.sflags.heresOf = d.id; me.fatherId = d.id;
    expect(EVENTS.heres_novus.text(s, { k: 'desk', v: 0, st: 'Eros' })).toMatch(/such as boys have at school/);
    me.fatherId = undefined; me.adoptedBy = d.id;
    for (const v of [0, 1, 2]) expect(EVENTS.heres_novus.text(s, { k: 'desk', v, st: 'Eros' })).not.toMatch(/at school/);
  });
  it('no killer speaks over the man he killed, and there is no procession', () => {
    const s = game('social', -87), h = s.people[s.playerId];
    const c = { deceased: 'Gaius Tullius', age: 50, heirId: h.id, funeral: 900, deadId: '', cause: 'found in hiding by Marius\' guard and killed' };
    const e = EVENTS.succession;
    expect(e.text(s, c)).not.toMatch(/winds through the Forum/);
    expect(e.options.filter((o) => !o.hidden?.(s, c)).length).toBe(1);
    expect(e.text(s, { ...c, cause: 'of a fever' })).toMatch(/winds through the Forum/);
    expect(e.options.filter((o) => !o.hidden?.(s, { ...c, cause: 'of a fever' })).length).toBe(4);
  });
  it('the house of his own patron does not swear to ruin him', () => {
    const s = game('hannibal', -205), p = others(s).find((x) => s.families[x.familyId].headId === x.id)!;
    s.sflags.tiroPatron = p.id; s.sflags.tiroOf = s.playerId;
    for (const f of Object.values(s.families)) if (!f.isPlayer) f.relation = f.id === p.familyId ? -60 : 0;
    for (let i = 0; i < 40; i++) feudMonthly(s);
    expect(s.sflags.nemesis).toBeUndefined();
  });
  it('a patron who dies while other scenes wait still has his funeral', () => {
    const s = game('catiline', -51), p = others(s)[0];
    s.sflags.tiroPatron = p.id; s.sflags.tiroOf = s.playerId;
    p.alive = false; p.deathYear = s.year; p.diedMonth = s.month;
    s.pending = [{ eventId: 'melancholy', ctx: {} }];
    tiroPatronusMonthly(s);
    expect(s.pending.map((e) => e.eventId)).toContain('tiro_funeral');
  });
  it('only a quaestor is told that the quaestorship enrols him, and only a quaestor in office that he sits as one', () => {
    const s = game('catiline', -62); s.people[s.playerId].senator = false;
    expect(EVENTS.election_won.text(s, { office: 'aedile', place: 1, of: 6 })).not.toMatch(/The quaestorship/);
    expect(EVENTS.election_won.text(s, { office: 'quaestor', place: 1, of: 6 })).toMatch(/The quaestorship/);
    expect(EVENTS.senate_enrolled.text(s, {})).not.toMatch(/As quaestor/);
    s.people[s.playerId].currentOffice = 'quaestor';
    expect(EVENTS.senate_enrolled.text(s, {})).toMatch(/As quaestor/);
  });
  it('a soldier in the ranks does not go home from the news', () => {
    const s = game('social', -91); s.player.soldier = { province: 'italia', rank: 0 } as never; s.player.inRome = false;
    expect(EVENTS.hw_begins.options[0].effect!(s, { hw: 'social' })).not.toMatch(/You go home/);
  });
  it('what a letter away from Rome does not say of an earlier answer', () => {
    const s = game('social', -86), g = others(s)[0], t = EVENTS.dynast_offer.text(s, { pid: g.id });
    for (const n of [1, 2, 3]) expect(retoldText('dynast_offer', t, n)).not.toMatch(/answered the last time/);
  });
  it('his wishes in a dinner story are told by whoever was there', () => {
    const s = game('catiline', -60); expect(stands(s).every((x) => !/Went into exile|Away|In the ranks/.test(JSON.stringify(x)))).toBe(true);
  });
});

describe('the year and the month', () => {
  it('slaves are bought for the legions, and Nuceria burns, after Cannae', () => {
    for (const id of ['h2_mentor_volones', 'h2_callers_refugee']) { const d = DAYS_MORE.find((x) => x.id === id)!; expect(d.from).toBe(-216); expect(d.since).toBeGreaterThan(7); }
  });
  it('the dictator Caesar is called Caesar, and not the Princeps', () => {
    const s = game('catiline', -46), caesar = Object.values(s.people).find((p) => p.hist === 'caesar')!;
    s.era = 'principate'; s.princepsId = caesar.id;
    expect(rulerWords(s, 'Petition the Princeps for a Post')).toBe('Petition Caesar for a Post');
    expect(rulerWords(s, 'The Princeps\' opinion +3')).toBe('Caesar\'s opinion +3');
    expect(rulerWords(s, 'They name him Princeps Senatus')).toMatch(/Princeps Senatus/);
    s.year = -20; expect(rulerWords(s, 'Petition the Princeps')).toBe('Petition the Princeps');
  });
  it('the hill near Venusia is Marcellus\', whoever he serves', () => {
    const s = game('hannibal', -208), g = others(s)[0], m = Object.values(s.people).find((p) => p.hist === 'marcellus')!;
    s.player.inRome = false; s.player.staffPost = { governorId: g.id, province: 'italia', role: 'tribune', untilYear: -206 } as never;
    if (!s.world.wars.some((w) => w.hist === 'hannibal')) s.world.wars.push({ id: 'h', name: 'Hannibal', province: 'italia', hist: 'hannibal', enemyStrength: 80, startedYear: -218, progress: 0, severity: 3 } as never);
    expect(EVENTS.staff_battle.text(s, { walls: 0, say: 0 })).toMatch(/has lent you to .*Marcellus.*Marcellus wants to look at it himself/s);
    m.alive = false;
    expect(EVENTS.staff_battle.title(s, {})).not.toBe(STAFF_DAYS[-208].title);
  });
  it('Cato draws no province after Carrhae', () => {
    const s = game('catiline', -52);
    const cato = Object.values(s.people).find((p) => p.hist === 'cato') ?? seatFigure(s, figureByKey('cato')!);
    expect(Object.values(npcGovernors(s)).map((p) => p.id)).not.toContain(cato.id);
  });
  it('the fever is the season\'s', () => {
    const s = game('gracchi', -134), me = s.people[s.playerId];
    const mum = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 65, nomen: me.nomen }); me.motherId = mum.id;
    s.month = 0; expect(EVENTS.mater_fever.text(s, {})).not.toMatch(/autumn/);
    s.month = 8; expect(EVENTS.mater_fever.text(s, {})).toMatch(/autumn fever/);
  });
  it('the censor finds what he owns, not a villa that he does not', () => {
    const s = game('catiline', -61); s.player.properties = [];
    const o = EVENTS.lustrum.options[1];
    expect(o.labelFn!(s, {})).not.toMatch(/villa/);
    s.player.properties = [{ type: 'villa', condition: 50 }] as never;
    expect(o.labelFn!(s, {})).toMatch(/villa/);
  });
});
