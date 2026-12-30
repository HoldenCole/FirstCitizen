// Round 601: the Republic from Hannibal to Actium, played through. A state is built for each fault, and looked at.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { checkEra, endCivilWar, throneClaimant } from '../src/engine/era';
import { fated } from '../src/data/contemporaries';
import { candidateScore } from '../src/engine/elections';
import { EVENTS } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { actsAsHistory, heirsHistory, onIdesRoad } from '../src/engine/timeline';
import { dynastsNow } from '../src/engine/dynastState';
import { foreignMonthly } from '../src/engine/foreign';
import { firstContactMonthly } from '../src/engine/firstContact';
import { hingeDaysMonthly, inCity } from '../src/engine/hingeDays';
import { idesFallen } from '../src/engine/triumviri';
import { inTheCity } from '../src/engine/arcs';
import { versuraeMonthly } from '../src/engine/versurae';
import { tiroPatronusMonthly } from '../src/engine/tiroPatronus';
import { orbisMonthly, upheavalDue } from '../src/engine/parvusOrbis';
import { candidateFriend } from '../src/engine/familia';
import { benches } from '../src/engine/courts';
import { pair } from '../src/engine/vitaeState';
import { rivalDealsMonthly } from '../src/engine/rivalDeals';
import { inRomeNow } from '../src/engine/presence';
import { citizenshipMonthly } from '../src/engine/citizenship';
import { eligiblePosts } from '../src/engine/imperial';
import { leaveCamp } from '../src/engine/soldierState';
import { tribuneChoiceCtx } from '../src/engine/season';
import { npcGovernors } from '../src/engine/provstate';
import type { GameState, Person } from '../src/engine/types';

const game = (scenario: string, background = 'nobilis', year?: number, month = 0): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: background as never, seed: 7, scenario } as Parameters<typeof createNewGame>[0]);
  if (year !== undefined) s.year = year;
  s.month = month; s.pending = [];
  return s;
};
const me = (s: GameState): Person => s.people[s.playerId];
/** A man of the game, made over into the one the scene needs. */
const man = (s: GameState, n: number, o: Partial<Person>): Person => Object.assign(Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && !p.hist && p.familyId !== s.playerFamilyId && p.senator)[n], { exiled: false, currentOffice: undefined, ...o });
const famous = (s: GameState, key: string, n = 0): Person => Object.values(s.people).find((p) => p.hist === key) ?? man(s, n, { hist: key });
const ids = (s: GameState): string[] => s.pending.map((p) => p.eventId);
/** 48 BC, August: Caesar has lost his war. */
function lost(year = -48, month = 7): GameState {
  const s = game('catiline', 'nobilis', -48, 7), c = famous(s, 'caesar');
  s.era = 'civil_war'; s.sflags.cwRebel = c.id; s.sflags.cwSide = 'loyalist'; s.princepsId = undefined;
  endCivilWar(s, false);
  s.year = year; s.month = month; s.pending = [];
  return s;
}

describe('a Rome in which Caesar lost his war', () => {
  it('has no heirs of his: no dynasts, no offices from the fasti, no Augustus on the throne', () => {
    const s = lost(-28, 5), o = famous(s, 'octavian', 1), a = famous(s, 'antony', 2);
    for (const p of [o, a]) { p.alive = true; p.exiled = false; }
    expect(heirsHistory(s)).toBe(false);
    expect(actsAsHistory(s, 'octavian')).toBe(false);
    s.year = -40;
    expect(dynastsNow(s)).toEqual([]);
    s.year = -28;
    const heir = throneClaimant(s, false);
    expect(heir?.hist).not.toBe('octavian');
    // and where history held he has them all
    const h = game('catiline', 'nobilis', -40, 5), caesar = famous(h, 'caesar');
    caesar.alive = false; caesar.deathYear = -44;
    const ho = famous(h, 'octavian', 1); ho.alive = true;
    expect(heirsHistory(h)).toBe(true);
    expect(dynastsNow(h).map((p) => p.hist)).toContain('octavian');
    h.year = -28; h.month = 5;
    expect(throneClaimant(h, false)?.hist).toBe('octavian');
  });
  it('gives a man of the fasti no seat for his name', () => {
    const s = lost(-44, 6), o = famous(s, 'octavian', 1);
    expect(fated(o, 'consul', -44)).toBe(true);
    const fame = (g: GameState): boolean => candidateScore(g, g.people[o.id], 'consul').parts.some(([k]) => /his name is on every lip/.test(k));
    expect(fame(s)).toBe(false);
    delete s.flags.hg_salva;
    expect(fame(s)).toBe(true);
  });
  it('hears nothing of Antony\'s East or of Augustus\' embassies', () => {
    const hear = (s: GameState): string => { s.log = []; for (const [y, m] of [[-41, 11], [-40, 3], [-40, 11], [-29, 11], [-26, 11], [-25, 11], [-21, 11], [-20, 11]]) { s.year = y; s.month = m; foreignMonthly(s); firstContactMonthly(s); } return s.log.map((l) => l.text).join('\n'); };
    const EAST = /Pacorus|ridden on Palmyra|Philae|Aelius Gallus|Tarraco|Samos|Syene/;
    expect(hear(lost())).not.toMatch(EAST);
    const h = game('catiline'), c = famous(h, 'caesar');
    c.alive = false; c.deathYear = -44;
    expect(hear(h)).toMatch(EAST);
  });
  it('does not make Calenus and Vatinius consuls of the year after', () => {
    const s = game('catiline', 'nobilis', -48, 7), c = famous(s, 'caesar'), cal = man(s, 1, {}), vat = man(s, 2, {});
    s.sflags['fasti_-47'] = `${cal.id},${vat.id}`; s.electedNext = { consul: [cal.id, vat.id] };
    s.era = 'civil_war'; s.sflags.cwRebel = c.id; s.sflags.cwSide = 'neutral';
    endCivilWar(s, false);
    expect(s.electedNext.consul).toHaveLength(2);
    expect(s.electedNext.consul).not.toContain(cal.id);
    expect(s.electedNext.consul).not.toContain(vat.id);
    expect(s.log.some((l) => /The centuries have voted again/.test(l.text))).toBe(true);
    expect(s.log.some((l) => /head is displayed/.test(l.text))).toBe(false);
  });
});

describe('news that has been told, or has not come', () => {
  it('the second day at Philippi is fought before the log tells how it ended', () => {
    const s = game('catiline', 'nobilis', -42, 9), b = famous(s, 'brutus');
    famous(s, 'caesar', 1).alive = false; famous(s, 'caesar').deathYear = -44; b.alive = true;
    s.sflags.triumviri = '1'; me(s).exiled = true; s.player.inRome = false; s.sflags.exsAt = 'town:the camp of Brutus'; s.flags.hgx_ampend = 3;
    s.flags.trv_philippi = -42; s.month = 10; s.log = [];
    s.log.push({ year: -42, month: 10, text: 'In October Antony and the young Caesar fought Brutus and Cassius twice at Philippi.', kind: 'war' } as never, { year: -42, month: 10, text: 'M. Junius Brutus has died, by his own hand after the second battle at Philippi', kind: 'info' } as never);
    hingeDaysMonthly(s);
    expect(ids(s)).toContain('hg_fin_phil2');
    expect(s.log.filter((l) => /Philippi/.test(l.text))).toEqual([]);
    expect(s.pending.find((p) => p.eventId === 'hg_fin_phil2')!.then).toHaveLength(2);
  });
  it('a legate in Syria on the Ides is on the road for two months, and in Rome after that', () => {
    const s = game('catiline', 'nobilis', -44, 1), c = famous(s, 'caesar');
    s.princepsId = c.id; s.era = 'principate'; s.player.inRome = false; me(s).birthYear = -90;
    s.player.post = { id: 'leg_legionis', since: 0, until: 9e9, merit: 50, province: 'syria' };
    idesFallen(s, c.id);
    for (const m of [2, 3]) { s.month = m; expect(onIdesRoad(s)).toBe(true); expect(inCity(s)).toBe(false); expect(inTheCity(s)).toBe(false); }
    s.month = 4;
    expect(inCity(s)).toBe(true);
  });
  it('his patron\'s exile is told once', () => {
    const s = game('catiline', 'nobilis', -58, 3), p = man(s, 0, { exiled: true });
    s.sflags.tiroPatron = p.id; s.flags[`pupil_${p.id}`] = -60; s.sflags.tiroOf = s.playerId; s.player.inRome = false;
    versuraeMonthly(s);
    expect(ids(s)).toContain('ver_ruina');
    s.pending = []; s.player.inRome = true;
    tiroPatronusMonthly(s);
    expect(ids(s)).toEqual([]);
    expect(s.sflags.tiroPatron).toBeUndefined();
  });
  it('the lists of 43 are no news to a man who was in Brutus\' camp when they were posted', () => {
    const s = game('catiline', 'nobilis', -43, 11);
    famous(s, 'caesar').alive = false; famous(s, 'caesar').deathYear = -44; famous(s, 'cicero', 1).alive = false; famous(s, 'cicero').deathYear = -43;
    s.sflags.triumviri = '1'; me(s).exiled = true; s.player.inRome = false; s.flags.exsExileAt = -44 * 12 + 3; s.sflags.exsAt = 'town:the camp of Brutus';
    orbisMonthly(s);
    s.year = -42; s.month = 10; orbisMonthly(s);
    s.sflags.exsAt = 'town:Athens'; s.month = 11;
    expect(upheavalDue(s)).toBeUndefined();
    delete s.flags.orbisCamp;
    expect(upheavalDue(s)).toBe('tresviri');
  });
});

describe('men who are not there', () => {
  it('no candidate, friend on the benches or man in the street is with an army, in office, or master of Rome', () => {
    const s = game('catiline', 'nobilis', -47, 3), c = famous(s, 'caesar');
    for (const p of Object.values(s.people)) if (p.id !== s.playerId) p.opinion = 0;
    Object.assign(c, { alive: true, exiled: false, opinion: 90, senator: true, birthYear: -100 }); s.princepsId = c.id; s.era = 'principate';
    expect(candidateFriend(s)).toBeUndefined();
    const f = man(s, 0, { opinion: 80, birthYear: s.year - 38, offices: [] });
    expect(candidateFriend(s)?.id).toBe(f.id);
    s.player.trial = { playerRole: 'defendant', prosecutorId: 'x' } as never;
    s.player.bonds = [c, f].map((p) => ({ pid: p.id, kind: 'amicitia', why: 'you stood by him', year: s.year })) as never;
    expect(benches(s).forYou.map((p) => p.id)).toEqual([f.id]);
    f.exiled = true;
    expect(benches(s).forYou).toEqual([]);
    const both = JSON.stringify(pair(s));
    expect(both).not.toContain(`${c.id}|`);
  });
  it('Metellus Scipio sends no terms from Pompey\'s army', () => {
    const s = game('catiline', 'nobilis', -49, 4), c = famous(s, 'caesar'), m = man(s, 0, { praenomen: 'Quintus', nomen: 'Caecilius', cognomen: 'Metellus Pius Scipio', birthYear: -95, dignitas: 9999 });
    for (const p of Object.values(s.people)) if (p.familyId === m.familyId && p.id !== m.id) p.alive = false;
    s.era = 'civil_war'; s.sflags.cwRebel = c.id; c.alive = true;
    s.rivals = [{ famId: m.familyId, plan: 'election', progress: 60, since: 1, memory: [] }] as never;
    expect(inRomeNow(s, m)).toBe(false);
    for (let i = 0; i < 40; i++) rivalDealsMonthly(s);
    expect(ids(s)).toEqual([]);
    expect(EVENTS.rival_terms.valid!(s, { fam: m.familyId })).toBe(false);
    s.year = -51;
    expect(inRomeNow(s, m)).toBe(true);
    expect(EVENTS.rival_terms.valid!(s, { fam: m.familyId })).toBe(true);
  });
  it('Cinna\'s Rome sends no tribune to Sulla', () => {
    const s = game('social', 'nobilis', -86, 0), x = famous(s, 'sulla');
    x.alive = true; x.exiled = false; s.flags.sb_march = 1;
    s.world.wars = [{ id: 'm', name: 'Mithridates', province: 'asia', hist: 'mithridates', progress: 10 }] as never;
    if (!x.offices.some((o) => o.office === 'consul')) x.offices.push({ office: 'consul', year: -88 });
    expect(npcGovernors(s).asia?.id).toBe(x.id);
    expect(tribuneChoiceCtx(s)).not.toBeNull();
    s.flags.sb_cinna = 1;
    expect(tribuneChoiceCtx(s)).toBeNull();
  });
});

describe('what a man can be asked', () => {
  it('the crisis asks no exile where he stands, and only a senator goes to his place', () => {
    const s = game('social', 'plebs', -90, 3);
    s.era = 'republic'; s.world.stability = 20; me(s).exiled = true;
    checkEra(s);
    expect(ids(s)).not.toContain('crisis_begins');
    expect(s.log.some((l) => /REPUBLIC IS IN CRISIS/.test(l.text))).toBe(true);
    s.era = 'republic'; s.world.stability = 20; me(s).exiled = false; me(s).senator = false;
    checkEra(s);
    expect(ids(s)).toContain('crisis_begins');
    expect(EVENTS.crisis_begins.options[0].effect(s, {})).toMatch(/shop/);
  });
  it('a soldier of Italia is enrolled when he is home', () => {
    const s = game('social', 'socius', -88, 5);
    s.sflags.origin = 'socius'; s.laws = s.laws.filter((l) => l.id !== 'lex_civitate'); s.laws.push({ id: 'lex_civitate', enactedYear: -90, proposerId: '' });
    s.flags.italiaRebel = 1; me(s).exiled = true;
    citizenshipMonthly(s);
    expect(ids(s)).toEqual([]);
    me(s).exiled = false;
    citizenshipMonthly(s);
    expect(ids(s)).toContain('civitas_granted');
  });
  it('a magistrate-designate gets no post abroad', () => {
    const s = game('catiline', 'nobilis', -46, 9), c = famous(s, 'caesar');
    c.alive = true; s.princepsId = c.id; s.era = 'principate'; s.player.influence = 50; me(s).currentOffice = undefined; me(s).birthYear = -90;
    const a = ACTIONS.find((x) => x.id === 'petition_post')!;
    s.electedNext = { praetor: [s.playerId] };
    expect(a.blocked!(s)).toMatch(/designate/);
    expect(eligiblePosts(s)).toEqual([]);
    s.electedNext = {};
    expect(a.blocked!(s)).toBeNull();
  });
  it('the men of the old camp stay there when he follows another general', () => {
    const s = game('gracchi', 'socius');
    s.sflags.prim = 'ager:r:9:told|nomen:r:9:uncle|equus:o:14:'; s.sflags.aevi = 'sexennis:r:12:boots';
    leaveCamp(s);
    expect(s.sflags.prim).toBe('nomen:r:9:uncle|equus:o:14:');
    expect(s.sflags.aevi).toBeUndefined();
  });
  it('a man in flight does not stand for chief priest', () => {
    const s = game('catiline', 'nobilis', -44, 3);
    s.magistrates.pontifex_maximus = []; me(s).senator = true; me(s).traits.push('pontifex'); s.player.inRome = true;
    expect(EVENTS.pm_race.valid!(s, {})).toBe(true);
    me(s).exiled = true; s.player.inRome = false;
    expect(EVENTS.pm_race.valid!(s, {})).toBe(false);
  });
});
