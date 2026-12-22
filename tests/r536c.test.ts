// Round 536: faults a full playing of the Republic starts turned up. One Pompey and one Cicero, every man with a first
// name, a quiet province that stays quiet, one trial at a time, Cicero consul in his own year, scenes set in Rome held
// for a man who is away, the wars of Marius and Sulla on their own terms, deaths in their month, and no comparisons with
// men not yet born.
import { describe, expect, it } from 'vitest';
import { createNewGame, nameTheNameless, seatLaterFigures } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import { migrate } from '../src/engine/game';
import { EVENTS, cleanPending, heldScenesMonthly, pickRandomEvent, resolveEvent } from '../src/engine/events';
import { HOME_SCENES } from '../src/engine/homeScenes';
import { chargeable, scheduleTrial } from '../src/engine/courts';
import { legionPosting } from '../src/engine/soldier';
import { republicBeats } from '../src/engine/republicBeats';
import { contemporariesMonthly } from '../src/engine/contemporaries';
import { npcGovernors } from '../src/engine/provstate';
import { dynastsNow } from '../src/engine/dynastState';
import { sullaInTheEast } from '../src/engine/sullaAway';
import { inaugurate } from '../src/engine/elections';
import { CONTEMPORARIES, figureOf, sameMan } from '../src/data/contemporaries';
import { INTERLUDE_FIGURES } from '../src/data/interludes';
import type { GameState, Person } from '../src/engine/types';

const game = (scenario: string, seed = 3, more: object = {}): GameState => { const s = createNewGame({ scenario, background: 'nobilis', seed, praenomen: 'Lucius', nomen: 'Fabricius', ...more } as Parameters<typeof createNewGame>[0]); s.pending = []; return s; };
const men = (s: GameState, nomen: string, cognomen: string): Person[] => Object.values(s.people).filter((p) => p.gender === 'm' && p.nomen === nomen && p.cognomen === cognomen && p.hist);
const man = (s: GameState, hist: string): Person => Object.values(s.people).find((p) => p.hist === hist)!;
const away = (s: GameState): void => { s.player.inRome = false; };

describe('one man, one person', () => {
  it('Pompey and Cicero, boys of the 91 BC list, take their later keys in 64 BC and are not seated again', () => {
    const s = game('social');
    const [pom] = men(s, 'Pompeius', 'Magnus'), [cic] = men(s, 'Tullius', 'Cicero');
    expect([pom.hist, cic.hist]).toEqual(['pompey', 'cicero_y']);
    s.year = -64;
    seatLaterFigures(s);
    expect(men(s, 'Pompeius', 'Magnus').map((p) => [p.id, p.hist])).toEqual([[pom.id, 'pompey_m']]);
    expect(men(s, 'Tullius', 'Cicero').map((p) => [p.id, p.hist])).toEqual([[cic.id, 'cicero']]);
    // a man who died before his later list came is not replaced
    const d = game('social');
    men(d, 'Pompeius', 'Magnus')[0].alive = false;
    d.year = -64;
    seatLaterFigures(d);
    expect(men(d, 'Pompeius', 'Magnus').length).toBe(1);
  });
  it('an old save with two of him becomes a save with one, and everything points at the one', () => {
    const s = game('social');
    const [pom] = men(s, 'Pompeius', 'Magnus');
    const two = { ...structuredClone(pom), id: 'p999991', hist: 'pompey_m', offices: [{ office: 'consul', year: -70 }], dignitas: 400, childrenIds: [], spouseId: undefined };
    s.people[two.id] = two;
    s.magistrates.consul = [pom.id, two.id];
    s.sflags['fasti_-52'] = `${two.id},`;
    s.sflags[`fastiMan_${two.id}`] = '-52';
    const m = migrate(JSON.parse(JSON.stringify(s)));
    expect(men(m, 'Pompeius', 'Magnus').map((p) => [p.id, p.hist, p.dignitas])).toEqual([[pom.id, 'pompey_m', 400]]);
    expect(m.magistrates.consul).toEqual([pom.id]);
    expect(m.sflags['fasti_-52']).toBe(`${pom.id},`);
    expect(m.sflags[`fastiMan_${pom.id}`]).toBe('-52');
    expect(JSON.stringify(m)).not.toContain('p999991');
  });
  it('the men listed twice are known, and each is one man', () => {
    const all = [...Object.values(CONTEMPORARIES), ...Object.values(INTERLUDE_FIGURES)].flat();
    const twice = all.flatMap((a, i) => all.slice(i + 1).filter((b) => a.key !== b.key && sameMan(a, b)).map((b) => `${a.key}/${b.key}`));
    expect(twice.filter((x) => !['pompey/pompey_m', 'cicero_y/cicero', 'diocletian/diocletian_r', 'constantine_y/constantine', 'maxentius_y/maxentius'].includes(x))).toEqual([]);
  });
});

describe('every man has a first name', () => {
  it('in play, and in an old save', () => {
    for (const [sc, seed] of [['hannibal', 5], ['gracchi', 6], ['social', 7], ['catiline', 8]] as const) {
      const s = game(sc, seed);
      for (let i = 0; i < 60 && !s.gameOver; i++) { s.pending = []; endMonth(s); }
      expect(Object.values(s.people).filter((p) => p.gender === 'm' && !p.praenomen).map((p) => p.nomen)).toEqual([]);
    }
    const s = game('gracchi');
    const npc = Object.values(s.people).filter((p) => p.gender === 'm' && !p.hist && p.familyId !== s.playerFamilyId).slice(0, 5);
    for (const p of npc) (p as { praenomen?: string }).praenomen = undefined;
    const m = migrate(JSON.parse(JSON.stringify(s)));
    for (const p of npc) expect(m.people[p.id].praenomen).toMatch(/^[A-Z]/);
    const before = JSON.stringify(m); nameTheNameless(m); expect(JSON.stringify(m)).toBe(before);
  });
});

it('a man sent to a quiet province is not ordered to Italy while the war with the allies lasts', () => {
  const s = game('social');
  s.world.wars = [{ id: 'w1', name: 'the Italian allies', province: 'italia', enemyStrength: 50, startedYear: -91, progress: 0, severity: 3, hist: 'social', chapter: 0 }] as unknown as GameState['world']['wars'];
  expect(legionPosting(s, 'hispania_citerior')).toBe('italia');
  s.sflags.alliedChoice = 'away';
  for (let i = 0; i < 20; i++) expect(legionPosting(s, 'hispania_citerior')).not.toBe('italia');
});

describe('one trial at a time, and none for a man who cannot be tried', () => {
  it('no charge in office, abroad, in exile or while a case waits', () => {
    const s = game('gracchi');
    const pc = s.people[s.playerId];
    delete pc.currentOffice;
    s.player.trial = undefined; s.player.inRome = true;
    expect(chargeable(s)).toBe(true);
    pc.currentOffice = 'praetor'; expect(chargeable(s)).toBe(false); delete pc.currentOffice;
    away(s); expect(chargeable(s)).toBe(false); s.player.inRome = true;
    const foe = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
    scheduleTrial(s, { charge: 'ambitus', prosecutorId: foe.id, defendantId: s.playerId, playerRole: 'defendant', strength: 50 });
    expect(chargeable(s)).toBe(false);
    s.pending = [{ eventId: 'prosecuted', ctx: { charge: 'repetundae' } }];
    const id = s.player.trial!.id;
    cleanPending(s);
    expect(s.pending).toEqual([]);
    expect(s.player.trial!.id).toBe(id);
  });
  it('a second accuser is not announced in the words of the first', () => {
    const s = game('gracchi');
    const told = new Set<string>();
    for (let i = 0; i < 4; i++) { s.player.trial = undefined; told.add(EVENTS.prosecuted.text(s, { charge: 'ambitus' })); s.pending = [{ eventId: 'prosecuted', ctx: { charge: 'ambitus' } }]; resolveEvent(s, 0); }
    expect(told.size).toBe(4);
  });
});

it('the heir\'s father does not take Cicero\'s consulship in 63 BC', () => {
  for (let seed = 1; seed <= 4; seed++) {
    const s = createNewGame({ scenario: 'catiline', background: 'heir', seed, praenomen: 'Gaius', nomen: 'Sallustius' } as Parameters<typeof createNewGame>[0]);
    expect(s.magistrates.consul).toContain(man(s, 'cicero').id);
    expect(s.magistrates.consul).toContain(s.sflags.heirFather);
  }
});

describe('scenes set in Rome wait for a man who is away', () => {
  const push = (s: GameState, eventId: string, ctx = {}) => s.pending.push({ eventId, ctx });
  it('held while he is abroad, shown when he is home, one a month', () => {
    const s = game('gracchi');
    const kin = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
    away(s);
    push(s, 'poet_verses', { name: 'Naevius', pid: kin.id, verse: 'x' }); push(s, 'mask_titulus'); push(s, 'birth', { childId: kin.id });
    cleanPending(s);
    expect(s.pending.map((p) => p.eventId)).toEqual(['birth']); // a birth has its own words for a man abroad
    expect(s.held!.map((h) => h.eventId)).toEqual(['poet_verses', 'mask_titulus']);
    s.pending = [];
    s.stats.monthsPlayed += 3;
    heldScenesMonthly(s); expect(s.pending).toEqual([]);
    s.player.inRome = true;
    heldScenesMonthly(s);
    expect(s.pending).toEqual([{ eventId: 'poet_verses', ctx: { name: 'Naevius', pid: kin.id, verse: 'x' } }]);
    heldScenesMonthly(s); expect(s.pending.length).toBe(1);
    s.pending = []; heldScenesMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toEqual(['mask_titulus']);
    expect(s.held).toBeUndefined();
  });
  it('dropped when its time has passed, when its man has died, or when the head of the house has', () => {
    const s = game('gracchi');
    const kin = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId);
    away(s); push(s, 'poet_verses', { name: 'Naevius', pid: kin[0].id, verse: 'x' }); cleanPending(s);
    const dead = structuredClone(s); dead.people[kin[0].id].alive = false; dead.player.inRome = true; heldScenesMonthly(dead);
    expect([dead.pending, dead.held]).toEqual([[], undefined]);
    s.stats.monthsPlayed += HOME_SCENES.get('poet_verses')! + 1;
    heldScenesMonthly(s); // still away: nothing is kept for ever
    expect(s.held).toBeUndefined();
  });
  it('a second of the same kind replaces the first, and the random draw never offers one abroad', () => {
    const s = game('gracchi');
    away(s);
    push(s, 'mask_exposed', { eid: 'a' }); cleanPending(s); push(s, 'mask_exposed', { eid: 'b' }); cleanPending(s);
    expect(s.held!.map((h) => h.ctx.eid)).toEqual(['b']);
    s.player.money = 1e6;
    for (let i = 0; i < 400; i++) { const e = pickRandomEvent(s); if (e) expect(HOME_SCENES.has(e.eventId), e.eventId).toBe(false); s.stats.monthsPlayed++; s.flags = Object.fromEntries(Object.entries(s.flags).filter(([k]) => !k.startsWith('ev'))); }
  });
  it('every scene on the list exists', () => { for (const id of HOME_SCENES.keys()) expect(EVENTS[id], id).toBeDefined(); });
  it('a man abroad reads of his father\'s funeral; he does not speak at it', () => {
    const s = game('gracchi');
    expect(EVENTS.heir_inherits.text(s, {})).toContain('you give the eulogy');
    away(s);
    expect(EVENTS.heir_inherits.text(s, {})).toMatch(/a kinsman gave the eulogy/);
  });
});

describe('Marius and Sulla', () => {
  const at = (s: GameState, y: number, m: number) => { s.year = y; s.month = m; republicBeats(s); };
  it('march on nobody while one man already holds Rome', () => {
    const s = game('social');
    s.princepsId = man(s, 'marius').id;
    at(s, -88, 9);
    expect(s.flags.sb_march).toBeUndefined();
    expect(man(s, 'marius').exiled).toBeFalsy();
    at(s, -82, 10); at(s, -81, 2); at(s, -79, 0);
    expect(s.log.some((l) => /Colline Gate|lays down the dictatorship/.test(l.text))).toBe(false);
  });
  it('Sulla in the East holds no receptions and draws no province, then or after his dictatorship', () => {
    const s = game('social');
    const su = man(s, 'sulla');
    at(s, -88, 9);
    expect(sullaInTheEast(s, su)).toBe(true);
    s.year = -86; expect(dynastsNow(s)).not.toContain(su);
    at(s, -82, 10);
    expect(sullaInTheEast(s, su)).toBe(false);
    su.offices.push({ office: 'consul', year: -80 }); s.year = -79;
    expect(Object.values(npcGovernors(s))).not.toContain(su);
  });
  it('Marius names himself consul for 86 BC and dies in January, seventeen days in', () => {
    const s = game('social');
    const ma = man(s, 'marius');
    at(s, -88, 9);
    const other = Object.values(s.people).filter((p) => p.alive && p.senator && !p.hist && p.faction === 'moderates' && p.familyId !== s.playerFamilyId).slice(0, 2);
    s.electedNext.consul = other.map((p) => p.id);
    at(s, -87, 10);
    expect(s.electedNext.consul).toContain(ma.id);
    expect(s.electedNext.consul!.length).toBe(2);
    s.year = -86; s.month = 0; inaugurate(s);
    contemporariesMonthly(s);
    expect(ma.alive).toBe(false);
    expect(s.log.some((l) => l.month === 0 && l.year === -86 && l.text.includes('seventeen days into his seventh consulship'))).toBe(true);
  });
  it('without a seventh consulship he does not die in one', () => {
    const s = game('social');
    s.year = -86; s.month = 0;
    contemporariesMonthly(s);
    const line = s.log.find((l) => /Marius has died/.test(l.text))!.text;
    expect(line).not.toContain('consulship');
  });
});

it('a death history dates to a month does not come before it, and comes in it', () => {
  const s = game('catiline');
  const p = man(s, 'pompey_m');
  s.year = -48;
  s.era = 'civil_war'; s.sflags.cwRebel = man(s, 'caesar').id; // he dies on that beach only if Caesar's war came
  for (let m = 0; m < 8; m++) { s.month = m; contemporariesMonthly(s); expect(p.alive, `month ${m}`).toBe(true); }
  s.month = 8; contemporariesMonthly(s);
  expect(p.alive).toBe(false);
  for (const q of Object.values(s.people)) { const f = figureOf(q); if (f?.deathMonth !== undefined) expect(f.deathMonth).toBeLessThan(12); }
});

it('no one is compared with a man not yet born', () => {
  const s = game('hannibal');
  const pc = s.people[s.playerId];
  const other = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  s.world.wars = [{ id: 'w1', name: 'x', province: 'sicilia', enemyStrength: 1, startedYear: -218, progress: 0, severity: 1 }] as unknown as GameState['world']['wars'];
  s.player.trial = { id: 't', charge: 'repetundae', prosecutorId: pc.id, defendantId: other.id, playerRole: 'prosecutor', strength: 50, month: 1, year: -215, prepared: 0 };
  const later = /Pompey|Aemilianus|Curio|Clodius|Verres|Milo|Caesar|Cicero|Horace|Cato|Crassus|Sulla|AD \d/;
  const said = (id: string, c: Record<string, string | number> = {}) => { const e = EVENTS[id]; return [e.text(s, c), ...e.options.flatMap((o) => [o.labelFn?.(s, c) ?? o.label, o.hint?.(s, c) ?? ''])].join('\n'); };
  expect(said('witness_theirs', { witness: 'Nicanor', tid: 't' })).not.toMatch(later);
  s.player.trial.charge = 'vis';
  expect(said('witness_theirs', { witness: 'Nicanor', tid: 't' })).not.toMatch(later);
  expect(EVENTS.triumph_request.options.map((o) => o.hint?.(s, {}) ?? '').join()).not.toMatch(later);
  expect(said('elder_pupil', { pid: other.id })).not.toMatch(later);
  s.year = -60;
  expect(said('witness_theirs', { witness: 'Nicanor', tid: 't' })).toContain('Clodius');
});
